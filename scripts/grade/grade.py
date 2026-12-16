# CLI for the colour maths in core.py; scripts/grade.js calls it, one JSON report on stdout per command.
#
#   assets/.cache/grade-venv/bin/python -I scripts/grade/grade.py <command> [--flags]
#     analyze   --src F [--n 24] [--out analysis.json]
#     build     --spec spec.json                 (written by scripts/grade.js: stages, sliders, paths)
#     sheet     --src F --cube C --times a,b,c --out sheet.png
#     learn     --pairs pairs.json --out assets/grade/profiles/studio [--n 16] [--only name,name] [--leave-out name]
#     compare   --a F --b G [--cube C] [--n 12]  (ΔE2000 between two aligned videos, optionally a after the cube)
#     capcut-calibrate --out F.mp4
#     capcut-import    --file F --out C.cube
#
# Setup (once, scripts/setup.js does it): /opt/miniconda3/bin/python3.12 -m venv assets/.cache/grade-venv
#   assets/.cache/grade-venv/bin/pip install numpy scipy opencv-python-headless mediapipe colour-science
# The face model is the gaze tools' assets/.cache/gaze-models/face_landmarker.task.
import json, os, subprocess, sys

import numpy as np

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import core as C  # noqa: E402

args = sys.argv[2:]
opt = lambda k, d=None: args[args.index(k) + 1] if k in args else d
log = lambda m: print(m, file=sys.stderr, flush=True)
APPLY = 'scale=flags=accurate_rnd:in_color_matrix=bt709:in_range=tv,format=gbrp16le,lut3d=file={cube},scale={w}:{h}:flags=area+accurate_rnd:out_range=pc'


def sample(src, n, w=480):
    p = C.probe(src)
    h = int(round(p['height'] * w / p['width'] / 2)) * 2
    out = []
    for t in C.sample_times(p['duration'], n):
        f = C.frame_at(src, t, w, h)
        if f is not None: out.append((t, f))
    return out, p


def measured(frames, faces):
    """[(t, rgb, skin, neutral)] for the frames a face was found in."""
    out = []
    for t, f in frames:
        m = C.masks(f, faces)
        if m: out.append((t, f, *m))
    return out


def stats(frames, L=None):
    rows = []
    for t, f, sk, nm in frames:
        g = f if L is None else C.apply_lattice(L, f)
        rows.append({'t': t, **C.metrics(g, sk, nm)})
    return C.summarise(rows), rows


def hdr_check(p):
    if p.get('color_transfer') in ('arib-std-b67', 'smpte2084'):
        raise SystemExit(f'grade: {p["color_transfer"]} (HDR) footage; convert it to SDR Rec.709 first, this tool grades SDR only')


def cmd_analyze():
    src, n = opt('--src'), int(opt('--n', 24))
    frames, p = sample(src, n)
    hdr_check(p)
    F = measured(frames, C.Faces())
    if len(F) < 3: raise SystemExit(f'grade: a face was found in only {len(F)} of {len(frames)} frames')
    s, rows = stats(F)
    rep = {'src': src, 'probe': p, 'summary': s, 'verdict': C.verdict(s), 'rows': rows}
    if opt('--out'):
        json.dump(rep, open(opt('--out'), 'w'), indent=2)
    return rep


def cmd_build():
    spec = json.load(open(opt('--spec')))
    frames, p = sample(spec['src'], spec.get('n', 16))
    hdr_check(p)
    F = measured(frames, C.Faces())
    if len(F) < 3: raise SystemExit(f'grade: a face was found in only {len(F)} of {len(frames)} frames')
    I = C.identity(33)
    L = I.copy()
    steps = []
    before, _ = stats(F)
    # 1. studio profile: his own grade, learned from his before/after pairs. Its targets (where his grades leave the
    #    wall and the skin) replace the textbook ones below, weighted like the profile itself.
    target_ab, skin_target = (0.0, 0.0), C.SKIN_LINE
    wgt = spec.get('profile_weight', 1.0)
    if spec.get('profile') and wgt > 0:
        P = C.read_cube(spec['profile'])
        L = L + (C.apply_lattice(P, L) - L) * wgt
        meta = spec['profile'][:-5] + '.json'
        tg = json.load(open(meta)).get('targets', {}) if os.path.exists(meta) else {}
        if tg:
            target_ab = (tg['neutral_ab'][0] * wgt, tg['neutral_ab'][1] * wgt)
            skin_target = C.SKIN_LINE + (tg['skin_hue'] - C.SKIN_LINE) * wgt
        steps.append({'stage': 'profile', 'file': spec['profile'], 'weight': wgt, 'targets': tg})
    # 2. white balance from the neutral surfaces, measured after the profile (so only the residual cast is removed)
    s, _ = stats(F, L)
    wb = spec.get('wb_strength', 1.0)
    if wb > 0:
        a, b = s['neutral_lab'][1], s['neutral_lab'][2]
        if abs(a - target_ab[0]) > 1 or abs(b - target_ab[1]) > 1:
            L = C.stage_wb(L, s['neutral_rgb'], wb, target_ab)
            steps.append({'stage': 'white balance', 'neutral_lab_before': s['neutral_lab'], 'target_ab': list(target_ab), 'strength': wb})
    # 3. skin onto the line (or the profile's skin hue)
    s, _ = stats(F, L)
    sk_str = spec.get('skin_strength', 0.6)
    if sk_str > 0 and abs(s['skin_hue'] - skin_target) > 4:
        L = C.stage_skin_to_line(L, s['skin_hue'], sk_str, target=skin_target)
        steps.append({'stage': 'skin to line', 'hue_before': s['skin_hue'], 'target': skin_target, 'strength': sk_str})
    corrected = L.copy()
    # 4. reference match
    if spec.get('ref'):
        rf, rp = sample(spec['ref'], 6) if C.probe(spec['ref']).get('duration', 0) > 1 else ([(0, C.frame_at(spec['ref'], None, 480))], None)
        ref_px = np.concatenate([f.reshape(-1, 3)[::7] for _, f in rf])
        src_px = np.concatenate([C.apply_lattice(L, f).reshape(-1, 3)[::7] for _, f, _, _ in F])
        rs, ss_ = C.lab_stats(ref_px), C.lab_stats(src_px)
        L = C.stage_reference(L, ss_, rs, spec.get('ref_amount', 0.8))
        steps.append({'stage': 'reference', 'file': spec['ref'], 'ref_lab': rs, 'src_lab': ss_, 'amount': spec.get('ref_amount', 0.8)})
    # 5. look + notes, in the slider model
    sl = {k: v for k, v in (spec.get('sliders') or {}).items() if v}
    if sl:
        L = C.stage_sliders(L, sl)
        steps.append({'stage': 'sliders', 'values': sl})
    # intensity scales everything after correction
    k = spec.get('intensity', 1.0)
    if k != 1.0: L = corrected + (L - corrected) * k
    # 5b. skin saturation ceiling: the look may saturate the shirt and the room, but skin ends at most skin_sat_max x
    #     its recorded chroma (his CapCut grades lifted it 1.6x and he found the face too saturated, 2026-11-21)
    cap = spec.get('skin_sat_max', 1.2)
    if cap:
        target = before['skin_chroma'] * cap
        first = None
        for _ in range(3):                         # skin_weight is soft, so one scale undershoots; re-measure
            now, _rows = stats(F, L)
            if first is None: first = now['skin_chroma']
            if now['skin_chroma'] <= target * 1.02: break
            L = C.stage_skin_sat(L, target / now['skin_chroma'])
        if first > target * 1.02:
            steps.append({'stage': 'skin saturation', 'cap': cap, 'raw': before['skin_chroma'], 'before_cap': first})
    # 6. guards
    after, rows = stats(F, L)
    guards = []
    # skin stays within 6° of its target (his profile's skin hue, or the 123° line), and never more than 10° off the line
    if abs(after['skin_hue'] - skin_target) > 6:
        L = C.stage_skin_to_line(L, after['skin_hue'], 0.8, target=skin_target)
        steps.append({'stage': 'skin guard', 'hue_before': after['skin_hue'], 'target': skin_target})
        after, rows = stats(F, L)
    if abs(after['skin_hue'] - skin_target) > 6 or abs(after['skin_hue'] - C.SKIN_LINE) > 10:
        guards.append(f'skin hue {after["skin_hue"]:.0f}° is off its target {skin_target:.0f}° (123° line)')
    if after['clip_hi'] - before['clip_hi'] > 2:
        guards.append(f'highlight clipping rose from {before["clip_hi"]:.1f}% to {after["clip_hi"]:.1f}%')
    if after['clip_lo'] - before['clip_lo'] > 3:
        guards.append(f'crushed blacks rose from {before["clip_lo"]:.1f}% to {after["clip_lo"]:.1f}%')
    # an absolute ceiling, not a ratio: his camera records skin very flat (chroma ~0.08) and his own grades lift it to
    # ~0.13, so a ratio would flag his normal look; past ~0.18 skin reads orange/sunburnt
    if after['skin_chroma'] > 0.18:
        guards.append(f'skin saturation {after["skin_chroma"]:.3f} is past the 0.18 ceiling (skin will read orange)')
    C.write_cube(spec['cube'], L, title=spec.get('title', 'vid grade'))
    de = float(np.mean([np.mean(C.delta_e(f[::4, ::4], C.apply_lattice(L, f[::4, ::4]))) for _, f, _, _ in F]))
    times = [F[int(i)][0] for i in np.linspace(0, len(F) - 1, 3)]
    return {'cube': spec['cube'], 'steps': steps, 'before': before, 'after': after, 'verdict_before': C.verdict(before),
            'verdict_after': C.verdict(after), 'guards': guards, 'mean_delta_e': de, 'sheet_times': times}


def ff_frame(src, t, w, h, cube=None):
    vf = APPLY.format(cube=cube.replace(':', r'\:'), w=w, h=h) if cube else C.DECODE.format(w=w, h=h)
    cmd = ['ffmpeg', '-v', 'error']
    if t is not None: cmd += ['-ss', f'{t:.3f}']
    cmd += ['-i', src, '-frames:v', '1', '-vf', vf, '-f', 'rawvideo', '-pix_fmt', 'rgb48le', '-']
    buf = subprocess.run(cmd, capture_output=True, check=True).stdout
    return np.frombuffer(buf[:w * h * 6], '<u2').reshape(h, w, 3).astype(np.float64) / 65535


def cmd_sheet():
    src, cube, out = opt('--src'), opt('--cube'), opt('--out')
    times = [float(x) for x in opt('--times').split(',')]
    p = C.probe(src)
    w = 960
    h = int(round(p['height'] * w / p['width'] / 2)) * 2
    pairs = [(ff_frame(src, t, w, h), ff_frame(src, t, w, h, cube)) for t in times]
    # the sheet's "after" comes from ffmpeg's own lut3d (what the encode does); check numpy agrees with it
    gap = float(np.mean([np.abs(C.apply_lattice(C.read_cube(cube), b) - a).mean() for b, a in pairs]))
    C.sheet(pairs, out)
    return {'sheet': out, 'times': times, 'numpy_vs_ffmpeg': gap}


def pair_samples(pr, n, faces, w=480):
    """(src_px, dst_px, info) for one before/after pair. exact = same times; audio = each graded frame is found in the
    raw by its sound (edits are cuts), then warped onto it (edits may crop or scale)."""
    raw, graded = pr['raw'], pr['graded']
    pg, pr_ = C.probe(graded), C.probe(raw)
    ar_g, ar_r = pg['width'] / pg['height'], pr_['width'] / pr_['height']
    if abs(ar_g - ar_r) > 0.05: raise SystemExit(f'{pr["name"]}: aspect ratios differ ({ar_r:.2f} vs {ar_g:.2f})')
    h = int(round(pg['height'] * w / pg['width'] / 2)) * 2
    rate = 2000
    A = C.audio(raw, rate) if pr.get('mode', 'exact') == 'audio' else None
    src, dst, used, skipped, looks = [], [], [], [], []
    for t in C.sample_times(pg['duration'], n, 0.06):
        if A is None:
            tr = t + pr.get('offset', 0)
        else:
            clip = C.audio(graded, rate, t - 4, 8)
            if len(clip) < rate * 6 or np.std(clip) < 1e-3: skipped.append([t, 'silent']); continue
            off, peak = C.audio_offset(A, clip, rate)
            if peak < 0.35: skipped.append([t, f'audio match {peak:.2f}']); continue
            tr = off + 4
        g = C.frame_at(graded, t, w, h)
        r = C.frame_at(raw, tr, w, h) if A is None else C.frame_at(raw, tr, w, int(round(pr_['height'] * w / pr_['width'] / 2)) * 2)
        if g is None or r is None: skipped.append([t, 'no frame']); continue
        if A is not None or r.shape != g.shape:
            r, cc = C.align_images(r, g)
            if r is None or cc < 0.97: skipped.append([t, f'alignment {cc:.2f}']); continue
        ok = (r.min(-1) >= 0)
        # drop edges (warp borders, letterboxing) and clipped pixels, which carry no colour information
        ok[:8], ok[-8:], ok[:, :8], ok[:, -8:] = False, False, False, False
        ok &= (r.max(-1) < 0.99) & (g.max(-1) < 0.99)
        idx = np.flatnonzero(ok.ravel())[::5]
        src.append(r.reshape(-1, 3)[idx]); dst.append(g.reshape(-1, 3)[idx]); used.append(round(t, 2))
        m = C.masks(g, faces)
        if m: looks.append(C.metrics(g, *m))
    if not src: raise SystemExit(f'{pr["name"]}: no usable frames ({skipped[:5]})')
    graded = C.summarise(looks) if len(looks) >= 3 else None
    return np.concatenate(src), np.concatenate(dst), {'frames': used, 'skipped': skipped, 'graded': graded}


def slider_readout(L):
    """The slider values (this tool's model) that come closest to a lattice: a sanity check against CapCut's numbers."""
    from scipy.optimize import least_squares
    keys = ['temp', 'tint', 'saturation', 'exposure', 'contrast', 'highlights', 'shadows', 'whites', 'blacks']
    G = C.identity(9).reshape(-1, 3)
    target = C.apply_lattice(L, G)
    fun = lambda x: (C.stage_sliders(G, dict(zip(keys, x))) - target).ravel()
    r = least_squares(fun, np.zeros(len(keys)), bounds=(-100, 100), diff_step=0.05)
    return {k: round(float(v), 1) for k, v in zip(keys, r.x)}, float(np.sqrt(np.mean(r.fun ** 2)))


def cmd_learn():
    pairs = json.load(open(opt('--pairs')))['pairs']
    only = opt('--only')
    if only: pairs = [p for p in pairs if p['name'] in only.split(',')]
    leave = opt('--leave-out')
    if leave: pairs = [p for p in pairs if p['name'] != leave]
    pairs = [p for p in pairs if p.get('use', True)]
    n = int(opt('--n', 16))
    out = opt('--out')
    os.makedirs(os.path.dirname(out) or '.', exist_ok=True)
    allS, allD, per = [], [], []
    faces = C.Faces()
    for pr in pairs:
        log(f'pair {pr["name"]}: sampling')
        s, d, info = pair_samples(pr, n, faces)
        Lp, fit = C.fit_lattice(s, d)
        per.append({'name': pr['name'], 'weight': pr.get('weight', 1.0), 'targets': pr.get('targets', True), **info, **fit, 'lut': Lp})
        wgt = pr.get('weight', 1.0)
        k = max(1, int(round(len(s) / 60000 / wgt)))     # every pair counts about the same, scaled by its weight
        allS.append(s[::k]); allD.append(d[::k])
        log(f'  {len(info["frames"])} frames, rms {fit["rms"]:.4f}, kept {fit["kept"]:.0%}')
    S, D = np.concatenate(allS), np.concatenate(allD)
    L, fit = C.fit_lattice(S, D)
    L33 = C.resample(L)
    # where the pairs disagree: ΔE between each pair's own fit and the combined one, on skin and neutral colours
    probes = np.array([[0.55, 0.38, 0.30], [0.40, 0.27, 0.20], [0.70, 0.52, 0.42], [0.80, 0.80, 0.80], [0.50, 0.50, 0.50], [0.20, 0.20, 0.20]])
    for p in per:
        p['delta_e_vs_profile'] = float(np.mean(C.delta_e(C.apply_lattice(p.pop('lut'), probes), C.apply_lattice(L, probes))))
    C.write_cube(out + '.cube', L33, title='vid studio profile')
    readout, rr = slider_readout(L)
    gs = [(p['graded'], p['weight']) for p in per if p.get('graded') and p['targets']]
    wsum = sum(w for _, w in gs) or 1
    targets = {'neutral_ab': [sum(g['neutral_lab'][1] * w for g, w in gs) / wsum, sum(g['neutral_lab'][2] * w for g, w in gs) / wsum],
               'skin_hue': sum(g['skin_hue'] * w for g, w in gs) / wsum} if gs else {}
    rep = {'targets': targets, 'pairs': per, 'combined': fit, 'sliders': readout, 'slider_fit_rms': rr, 'cube': out + '.cube',
           'disagree': [p['name'] for p in per if p['delta_e_vs_profile'] > 4]}
    json.dump(rep, open(out + '.json', 'w'), indent=2)
    return rep


def cmd_compare():
    a, b, cube, n = opt('--a'), opt('--b'), opt('--cube'), int(opt('--n', 12))
    pa = C.probe(a)
    w = 480
    h = int(round(pa['height'] * w / pa['width'] / 2)) * 2
    L = C.read_cube(cube) if cube else None
    des, walls = [], []
    for t in C.sample_times(pa['duration'], n, 0.06):
        fa, fb = C.frame_at(a, t, w, h), C.frame_at(b, t, w, h)
        if fa is None or fb is None: continue
        if L is not None: fa = C.apply_lattice(L, fa)
        des.append(float(np.mean(C.delta_e(fa, fb))))
    return {'a': a, 'b': b, 'cube': cube, 'mean_delta_e': float(np.mean(des)), 'per_frame': des}


HALD = 6          # level 6 = 36 steps per channel, a 216 x 216 image
BLOCK = 8         # each entry drawn as an 8 x 8 block so 4:2:0 and compression average out inside it


def cmd_capcut_calibrate():
    out = opt('--out')
    n = HALD * HALD * HALD
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'lavfi', '-i', f'haldclutsrc=level={HALD}:rate=30', '-t', '10',
                    '-vf', f'scale={n * BLOCK}:{n * BLOCK}:flags=neighbor,scale=flags=accurate_rnd:out_color_matrix=bt709:out_range=tv,format=yuv420p',
                    '-c:v', 'libx264', '-crf', '4', '-preset', 'slow', '-color_primaries', 'bt709', '-color_trc', 'bt709',
                    '-colorspace', 'bt709', '-movflags', '+faststart', out], check=True)
    return {'file': out, 'size': n * BLOCK}


def cmd_capcut_import():
    f, out = opt('--file'), opt('--cube')
    p = C.probe(f)
    n = HALD * HALD * HALD
    W = n * BLOCK
    img = C.frame_at(f, min(5.0, p['duration'] / 2), W, W)
    c = BLOCK // 2
    cells = img.reshape(n, BLOCK, n, BLOCK, 3)[:, c - 2:c + 2, :, c - 2:c + 2].mean((1, 3))   # block centres
    N = HALD * HALD
    flat = cells.reshape(-1, 3)                                                             # row-major pixel order
    L = np.zeros((N, N, N, 3))
    i = np.arange(N ** 3)
    L[i % N, (i // N) % N, i // (N * N)] = flat
    L33 = C.resample(L)
    C.write_cube(out, L33, title='CapCut sliders (Hald capture)')
    err = float(np.abs(L - C.identity(N)).mean())
    readout, rr = slider_readout(L)
    return {'cube': out, 'mean_change_from_identity': err, 'sliders': readout, 'slider_fit_rms': rr}


def cmd_lens():
    """The stretch where he talks to the lens (for reviewing a grade on his face as viewers see it most), plus an eye
    sheet to confirm it by eye. Eye rows at 1 fps from gaze_core, cached like gaze-model's rows."""
    import hashlib
    sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
    import gaze_core as GZ
    src, length = opt('--src'), float(opt('--len', 30))
    st = os.stat(src)
    key = hashlib.sha1(f'{os.path.realpath(src)}|{st.st_size}|{int(st.st_mtime)}|lens1'.encode()).hexdigest()[:16]
    cache = os.path.join('assets', '.cache', 'gaze-rows', key + '.lens.json')
    if os.path.exists(cache):
        rows, crop = json.load(open(cache)).values()
    else:
        log('lens: reading his eyes at 1 fps (cached after the first run)')
        rows, crop = GZ.extract(src, fps=1, crop='auto', log=log)
        os.makedirs(os.path.dirname(cache), exist_ok=True)
        json.dump({'rows': [[None if (isinstance(v, float) and v != v) else v for v in r] for r in rows], 'crop': crop}, open(cache, 'w'))
    dur = C.probe(src)['duration']
    length = min(length, dur)
    wins = C.lens_windows(rows, length)
    if opt('--at'):
        a = min(float(opt('--at')), max(0.0, dur - length))
        wins = [(a, a + length, None)] + wins
    if not wins: raise SystemExit('grade: no stretch with his face in 80% of the frames; pass --at <seconds>')
    a, b, _ = wins[0]
    sheet = opt('--sheet')
    if sheet:
        os.makedirs(os.path.dirname(sheet), exist_ok=True)
        cw, ch, cx, cy = map(int, crop.split(':'))
        subprocess.run(['ffmpeg', '-nostdin', '-v', 'error', '-y', '-ss', f'{a:.2f}', '-i', src, '-t', f'{b - a:.2f}',
                        '-vf', f'fps=1/3,crop={cw}:{int(ch * 0.75)}:{cx}:{cy},scale=280:{int(280 * 0.75) // 2 * 2},tile=5x2:padding=4',
                        '-frames:v', '1', sheet], check=True)
    return {'windows': [{'start': w[0], 'end': w[1], 'score': w[2]} for w in wins], 'sheet': sheet, 'crop': crop}


def cmd_grid():
    """One frame of every video side by side, labelled with its file name (4 per row)."""
    import cv2
    files, t, out = opt('--files').split('|'), float(opt('--t', 10)), opt('--out')
    tiles = []
    for f in files:
        x = (np.clip(C.frame_at(f, t, 640, 360), 0, 1) * 255).astype(np.uint8).copy()
        lab = os.path.splitext(os.path.basename(f))[0]
        for col, th in [((0, 0, 0), 5), ((255, 255, 255), 2)]:
            cv2.putText(x, lab, (10, 28), cv2.FONT_HERSHEY_SIMPLEX, 0.6, col, th)
        tiles.append(np.pad(x, ((3, 3), (3, 3), (0, 0))))
    while len(tiles) % 4: tiles.append(np.zeros_like(tiles[0]))
    img = np.vstack([np.hstack(tiles[i:i + 4]) for i in range(0, len(tiles), 4)])
    cv2.imwrite(out, cv2.cvtColor(img, cv2.COLOR_RGB2BGR))
    return {'grid': out}


CMDS = {'grid': cmd_grid, 'lens': cmd_lens, 'analyze': cmd_analyze, 'build': cmd_build, 'sheet': cmd_sheet, 'learn': cmd_learn, 'compare': cmd_compare,
        'capcut-calibrate': cmd_capcut_calibrate, 'capcut-import': cmd_capcut_import}

if __name__ == '__main__':
    if len(sys.argv) < 2 or sys.argv[1] not in CMDS: raise SystemExit('usage: grade.py ' + '|'.join(CMDS))
    print(json.dumps(CMDS[sys.argv[1]](), indent=2, default=float))
