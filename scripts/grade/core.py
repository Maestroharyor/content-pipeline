# Colour maths for npm run grade: frame sampling, face/skin/neutral measurement, the slider model, LUT lattices,
# pair fitting and the review sheet. Runs in assets/.cache/grade-venv (numpy, opencv-python-headless, mediapipe,
# colour-science, scipy); scripts/grade/grade.py is the CLI that scripts/grade.js calls.
#
# Conventions
# - Pixels are display-encoded Rec.709 RGB in [0, 1], full range, decoded from the footage's tv-range YCbCr with the
#   bt709 matrix (never ffmpeg's bt601 default, which tints every colour slightly).
# - Linear light is the BT.1886 EOTF (gamma 2.4), the reference display YouTube's SDR guidance grades for.
# - A grade is a lattice: an (N, N, N, 3) array, indexed [r, g, b], whose value is the output colour. Every stage is
#   a function of RGB, so stages compose by running the identity lattice through them, and the result is one .cube.
# - Vectorscope angle = atan2(Cr, Cb) in degrees: red ~ 103, yellow ~ 167, and the skin (I) line sits at 123.
import json, math, os, subprocess

import numpy as np

SKIN_LINE = 123.0
KR, KB = 0.2126, 0.0722
KG = 1 - KR - KB
MODEL = os.path.join('assets', '.cache', 'gaze-models', 'face_landmarker.task')
# cheekbones, under-eye cheeks, nose bridge: skin that a cap, a beard or a microphone rarely covers
SKIN_POINTS = [50, 280, 205, 425, 6, 197, 117, 346]

# ---------------------------------------------------------------------------------------------------- pixels + spaces

def to_lin(v):
    return np.power(np.clip(v, 0, 1), 2.4)


def to_disp(v):
    return np.power(np.clip(v, 0, None), 1 / 2.4)


def luma(rgb):
    return rgb[..., 0] * KR + rgb[..., 1] * KG + rgb[..., 2] * KB


def ycbcr(rgb):
    y = luma(rgb)
    return y, (rgb[..., 2] - y) / (2 * (1 - KB)), (rgb[..., 0] - y) / (2 * (1 - KR))


def from_ycbcr(y, cb, cr):
    r = y + 2 * (1 - KR) * cr
    b = y + 2 * (1 - KB) * cb
    g = (y - KR * r - KB * b) / KG
    return np.stack([r, g, b], -1)


def hue_deg(cb, cr):
    return np.degrees(np.arctan2(cr, cb))


def lab(rgb):
    import colour
    return colour.XYZ_to_Lab(colour.RGB_to_XYZ(to_lin(rgb), colour.RGB_COLOURSPACES['ITU-R BT.709'], apply_cctf_decoding=False))


def delta_e(a, b):
    import colour
    return colour.delta_E(lab(a), lab(b), method='CIE 2000')

# ---------------------------------------------------------------------------------------------------- ffmpeg

DECODE = 'scale={w}:{h}:flags=area+accurate_rnd:in_color_matrix=bt709:in_range=tv:out_range=pc'   # swscale's default rounding loses 2-3 code values per conversion; area+full_chroma_int is broken (0.2 error on a Hald test)


def probe(src):
    out = subprocess.run(['ffprobe', '-v', 'error', '-select_streams', 'v:0', '-show_entries',
                          'stream=width,height,pix_fmt,color_transfer,color_primaries,r_frame_rate:format=duration',
                          '-of', 'json', src], capture_output=True, text=True, check=True).stdout
    j = json.loads(out)
    s = j['streams'][0]
    return {**s, 'duration': float(j['format']['duration'])}


def frame_at(src, t, w=640, h=None):
    """One frame at t seconds as float RGB [0, 1] (bt709 tv range decoded properly). PNG/JPG stills work too."""
    if h is None:
        p = probe(src)
        h = int(round(p['height'] * w / p['width'] / 2)) * 2
    cmd = ['ffmpeg', '-v', 'error']
    if t is not None: cmd += ['-ss', f'{t:.3f}']
    cmd += ['-i', src, '-frames:v', '1', '-vf', DECODE.format(w=w, h=h), '-f', 'rawvideo', '-pix_fmt', 'rgb48le', '-']
    buf = subprocess.run(cmd, capture_output=True, check=True).stdout
    if len(buf) < w * h * 6: return None
    return np.frombuffer(buf[:w * h * 6], '<u2').reshape(h, w, 3).astype(np.float64) / 65535


def sample_times(duration, n, margin=0.04):
    a, b = duration * margin, duration * (1 - margin)
    return [a + (b - a) * (i + 0.5) / n for i in range(n)]


def audio(src, rate=8000, ss=None, dur=None):
    cmd = ['ffmpeg', '-v', 'error']
    if ss is not None: cmd += ['-ss', f'{ss:.3f}']
    cmd += ['-i', src]
    if dur is not None: cmd += ['-t', f'{dur:.3f}']
    cmd += ['-vn', '-ac', '1', '-ar', str(rate), '-f', 's16le', '-']
    return np.frombuffer(subprocess.run(cmd, capture_output=True, check=True).stdout, '<i2').astype(np.float32) / 32768

# ---------------------------------------------------------------------------------------------------- measurement

class Faces:
    """MediaPipe face landmarker in IMAGE mode (the gaze tools' model file)."""

    def __init__(self, model=MODEL):
        import mediapipe as mp
        from mediapipe.tasks.python import BaseOptions, vision
        self.mp = mp
        self.lm = vision.FaceLandmarker.create_from_options(vision.FaceLandmarkerOptions(
            base_options=BaseOptions(model_asset_path=model), running_mode=vision.RunningMode.IMAGE, num_faces=1))

    def landmarks(self, rgb):
        img = (np.clip(rgb, 0, 1) * 255).astype(np.uint8)
        r = self.lm.detect(self.mp.Image(image_format=self.mp.ImageFormat.SRGB, data=np.ascontiguousarray(img)))
        if not r.face_landmarks: return None
        h, w = rgb.shape[:2]
        return np.array([[p.x * w, p.y * h] for p in r.face_landmarks[0]])


def skin_mask(rgb, P):
    """Discs on the cheeks and nose bridge, kept only where the pixel reads as lit skin (not clipped, not shadow)."""
    import cv2
    h, w = rgb.shape[:2]
    m = np.zeros((h, w), np.uint8)
    fw = P[:, 0].max() - P[:, 0].min()
    rad = max(2, int(fw * 0.055))
    for i in SKIN_POINTS:
        cv2.circle(m, (int(P[i, 0]), int(P[i, 1])), rad, 1, -1)
    y, cb, cr = ycbcr(rgb)
    ang = hue_deg(cb, cr)
    ok = (m > 0) & (y > 0.06) & (y < 0.95) & (cr > 0) & (ang > 80) & (ang < 170)
    return ok


def face_box(P, rgb, grow=1.6):
    h, w = rgb.shape[:2]
    x0, y0 = P.min(0); x1, y1 = P.max(0)
    cx, cy, s = (x0 + x1) / 2, (y0 + y1) / 2, max(x1 - x0, y1 - y0) * grow / 2
    return int(max(0, cx - s)), int(max(0, cy - s * 1.3)), int(min(w, cx + s)), int(min(h, cy + s * 1.6))


def neutral_mask(rgb, box=None):
    """The scene's near-neutral surfaces: bright enough to read, not clipped, the least chromatic third of them, away
    from the face and its body. A uniform cast tints them all the same way, so their median is the cast."""
    y, cb, cr = ycbcr(rgb)
    c = np.hypot(cb, cr) / np.maximum(y, 1e-3)
    ok = (y > 0.40) & (rgb.max(-1) < 0.97)
    if box is not None:
        x0, y0, x1, y1 = box
        ok[y0:, x0:x1] = False         # face, body and chair below it
    if ok.sum() < 200: return ok
    return ok & (c <= np.percentile(c[ok], 33))


def masks(rgb, faces):
    """(skin, neutral) masks for one frame, found on the untouched footage and reused for every graded version of it
    (the geometry does not change). None when the frame is black (a transition) or has no face."""
    if luma(rgb).mean() < 0.04: return None
    P = faces.landmarks(rgb)
    if P is None: return None
    sk = skin_mask(rgb, P)
    nm = neutral_mask(rgb, face_box(P, rgb))
    if sk.sum() < 30 or nm.sum() < 200: return None
    return sk, nm


def metrics(rgb, sk, nm):
    """One frame's numbers, on its skin and neutral masks."""
    y = luma(rgb)
    s_rgb = np.median(rgb[sk], 0)
    n_rgb = np.median(rgb[nm], 0)
    _, scb, scr = ycbcr(rgb[sk])
    yy, cb, cr = ycbcr(rgb)
    L = lab(n_rgb)
    return {
        'neutral_rgb': n_rgb.tolist(), 'neutral_lab': L.tolist(),
        'skin_rgb': s_rgb.tolist(), 'skin_hue': float(hue_deg(np.median(scb), np.median(scr))),
        'skin_chroma': float(np.median(np.hypot(scb, scr))),
        'face_ire': float(np.median(y[sk]) * 100),
        'clip_hi': float((rgb.max(-1) > 0.985).mean() * 100), 'clip_lo': float((y < 0.015).mean() * 100),
        'saturation': float(np.mean(np.hypot(cb, cr))), 'contrast': float(np.percentile(yy, 95) - np.percentile(yy, 5)),
        'mean_ire': float(yy.mean() * 100),
    }


def summarise(rows):
    """Medians across frames + drift (max-min of a 5-frame rolling median) for the numbers that matter."""
    keys = ['face_ire', 'skin_hue', 'skin_chroma', 'clip_hi', 'clip_lo', 'saturation', 'contrast', 'mean_ire']
    s = {k: float(np.median([r[k] for r in rows])) for k in keys}
    s['neutral_rgb'] = np.median([r['neutral_rgb'] for r in rows], 0).tolist()
    s['neutral_lab'] = np.median([r['neutral_lab'] for r in rows], 0).tolist()
    s['skin_rgb'] = np.median([r['skin_rgb'] for r in rows], 0).tolist()
    drift = {}
    for k in ['face_ire', 'skin_hue']:
        v = np.array([r[k] for r in rows])
        if len(v) >= 5:
            rm = np.array([np.median(v[max(0, i - 2):i + 3]) for i in range(len(v))])
            drift[k] = float(rm.max() - rm.min())
    b = np.array([r['neutral_lab'][2] for r in rows])
    if len(b) >= 5:
        rm = np.array([np.median(b[max(0, i - 2):i + 3]) for i in range(len(b))])
        drift['neutral_b'] = float(rm.max() - rm.min())
    s['drift'] = drift
    s['frames'] = len(rows)
    return s


def verdict(s):
    """Plain words for the gate. Thresholds: a neutral wall within ±2 a*/b* reads white; skin within ±6° of the line."""
    out = []
    a, b = s['neutral_lab'][1], s['neutral_lab'][2]
    cast = []
    if b < -2: cast.append(f'blue (b* {b:+.1f})')
    if b > 3: cast.append(f'yellow (b* {b:+.1f})')
    if a > 2: cast.append(f'magenta (a* {a:+.1f})')
    if a < -2: cast.append(f'green (a* {a:+.1f})')
    out.append('cast: ' + (', '.join(cast) + ' on the neutral surfaces' if cast else f'none (a* {a:+.1f}, b* {b:+.1f})'))
    d = s['skin_hue'] - SKIN_LINE
    side = 'toward red/magenta' if d < 0 else 'toward yellow'
    out.append(f'skin: {s["skin_hue"]:.0f}° ({abs(d):.0f}° {side} of the 123° line)' if abs(d) > 6 else
               f'skin: {s["skin_hue"]:.0f}°, on the line')
    out.append(f'face at {s["face_ire"]:.0f} IRE, frame average {s["mean_ire"]:.0f} IRE, contrast {s["contrast"]:.2f}')
    if s['clip_hi'] > 1: out.append(f'clipped highlights: {s["clip_hi"]:.1f}% of pixels')
    if s['clip_lo'] > 2: out.append(f'crushed blacks: {s["clip_lo"]:.1f}% of pixels')
    for k, lim, what in [('face_ire', 8, 'face brightness'), ('skin_hue', 6, 'skin hue'), ('neutral_b', 3, 'white balance')]:
        if s['drift'].get(k, 0) > lim: out.append(f'drift: {what} moves {s["drift"][k]:.1f} across the video (one grade will not fit every part)')
    return out

# ---------------------------------------------------------------------------------------------------- lattices

def identity(n=33):
    g = np.linspace(0, 1, n)
    r, gg, b = np.meshgrid(g, g, g, indexing='ij')
    return np.stack([r, gg, b], -1)


def apply_lattice(L, rgb):
    """Trilinear lookup, the same interpolation ffmpeg's lut3d uses by default."""
    n = L.shape[0]
    x = np.clip(rgb, 0, 1) * (n - 1)
    i0 = np.clip(np.floor(x).astype(int), 0, n - 2)
    f = x - i0
    out = np.zeros_like(rgb)
    for dr in (0, 1):
        for dg in (0, 1):
            for db in (0, 1):
                w = (f[..., 0] if dr else 1 - f[..., 0]) * (f[..., 1] if dg else 1 - f[..., 1]) * (f[..., 2] if db else 1 - f[..., 2])
                out += w[..., None] * L[i0[..., 0] + dr, i0[..., 1] + dg, i0[..., 2] + db]
    return out


def write_cube(path, L, title='vid grade'):
    n = L.shape[0]
    with open(path, 'w') as f:
        f.write(f'TITLE "{title}"\nLUT_3D_SIZE {n}\nDOMAIN_MIN 0 0 0\nDOMAIN_MAX 1 1 1\n')
        for b in range(n):          # .cube order: red changes fastest
            for g in range(n):
                for r in range(n):
                    v = np.clip(L[r, g, b], 0, 1)
                    f.write(f'{v[0]:.6f} {v[1]:.6f} {v[2]:.6f}\n')


def read_cube(path):
    n, rows = None, []
    for line in open(path):
        t = line.strip().split()
        if not t or t[0].startswith('#'): continue
        if t[0] == 'LUT_3D_SIZE': n = int(t[1]); continue
        try: rows.append([float(v) for v in t[:3]])
        except ValueError: continue
    a = np.array(rows).reshape(n, n, n, 3)      # [b, g, r]
    return np.transpose(a, (2, 1, 0, 3)).copy()

# ---------------------------------------------------------------------------------------------------- stages

def stage_wb(rgb, neutral, strength=1.0, target_ab=(0.0, 0.0)):
    """Bradford chromatic adaptation from the measured neutral surface's white to a target white, in linear light, at
    the surface's own luminance (so the wall changes colour, not brightness). The target is D65 (a*=b*=0, a white wall)
    unless target_ab says otherwise: the studio profile's target is where HIS grades leave the wall (slightly cool on
    his postgres edit), so the grade matches his taste rather than a textbook white. strength < 1 keeps part of the
    measured cast."""
    import colour
    cs = colour.RGB_COLOURSPACES['ITU-R BT.709']
    n_xyz = colour.RGB_to_XYZ(to_lin(np.array(neutral)), cs, apply_cctf_decoding=False)
    L = colour.XYZ_to_Lab(n_xyz)
    t_xyz = colour.Lab_to_XYZ(np.array([L[0], target_ab[0], target_ab[1]]))
    src = n_xyz / n_xyz[1]
    dst = t_xyz / t_xyz[1]
    dst = src + (dst - src) * strength
    xyz = colour.RGB_to_XYZ(to_lin(rgb), cs, apply_cctf_decoding=False)
    xyz = colour.adaptation.chromatic_adaptation_VonKries(xyz, src, dst, transform='Bradford')
    return to_disp(colour.XYZ_to_RGB(xyz, cs, apply_cctf_encoding=False))


def _smooth(x, a, b):
    t = np.clip((x - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)


def skin_weight(rgb, centre=SKIN_LINE, width=22.0):
    """How skin-like a colour is: hue near the skin line, some chroma, not near black or white."""
    y, cb, cr = ycbcr(rgb)
    d = (hue_deg(cb, cr) - centre + 180) % 360 - 180
    c = np.hypot(cb, cr)
    return np.exp(-0.5 * (d / width) ** 2) * _smooth(c, 0.01, 0.04) * _smooth(y, 0.04, 0.12) * (1 - _smooth(y, 0.85, 0.98))


def rotate_hue(rgb, deg, weight):
    y, cb, cr = ycbcr(rgb)
    a = np.radians(deg) * weight
    ca, sa = np.cos(a), np.sin(a)
    return from_ycbcr(y, cb * ca - cr * sa, cb * sa + cr * ca)


SLIDERS = ['temp', 'tint', 'saturation', 'vibrance', 'skin_sat', 'exposure', 'contrast', 'highlights', 'shadows', 'whites',
           'blacks', 'brilliance', 'skin_hue', 'split_shadow_hue', 'split_shadow_amt', 'split_hi_hue', 'split_hi_amt', 'skin_shine']


def stage_sliders(rgb, s):
    """A CapCut-like slider model in CapCut's units (-100..100), approximations of those controls, not CapCut's own
    maths: --capcut-import measures his real sliders exactly. Order: white balance, exposure, tone, colour, skin."""
    import colour
    cs = colour.RGB_COLOURSPACES['ITU-R BT.709']
    g = lambda k: float(s.get(k, 0) or 0)
    out = np.clip(rgb, 0, 1)
    # the sheen is found on the colours as they come in: after a cool white balance it reads blue-grey, off the skin hue
    shine_w = shine_weight(out) if g('skin_shine') else None
    t, ti = g('temp'), g('tint')
    if t or ti:
        # temp: ±100 = ±120 mired of adaptation (warmer = positive); tint: ±100 = ±0.02 duv toward magenta
        mired = 1e6 / 6504 + t * 1.2                           # warmer = adapt toward a lower-CCT white
        xy = colour.temperature.CCT_to_xy_CIE_D(1e6 / max(mired, 40)) if 4000 <= 1e6 / max(mired, 40) <= 25000 else \
            colour.temperature.CCT_to_xy_Kang2002(1e6 / max(mired, 40))
        src = colour.xy_to_XYZ(xy)
        d65 = colour.xy_to_XYZ(cs.whitepoint)
        xyz = colour.RGB_to_XYZ(to_lin(out), cs, apply_cctf_decoding=False)
        xyz = colour.adaptation.chromatic_adaptation_VonKries(xyz, d65 / d65[1], src / src[1], transform='Bradford')
        lin = colour.XYZ_to_RGB(xyz, cs, apply_cctf_encoding=False)
        if ti: lin = lin * np.array([1 + ti * 0.0015, 1 - ti * 0.003, 1 + ti * 0.0015])
        out = to_disp(lin)
    e = g('exposure')
    if e: out = to_disp(to_lin(out) * 2 ** (e / 100 * 2))      # ±100 = ±2 stops
    # tone, on luma only, then the colour is scaled with it (keeps hue)
    y = luma(out)
    y2 = np.clip(y, 0, 1)                                    # exposure can push past white; the curves need [0, 1]
    c = g('contrast')
    if c:
        k = 1 + c / 100 * 0.8
        p = 0.42                                               # pivot near mid grey in display terms
        y2 = np.where(y2 < p, p * (y2 / p) ** k, 1 - (1 - p) * ((1 - y2) / (1 - p)) ** k)
    for key, a, b, amt in [('shadows', 0.0, 0.45, 0.18), ('highlights', 0.55, 1.0, 0.18), ('blacks', 0.0, 0.18, 0.10),
                           ('whites', 0.80, 1.0, 0.10), ('brilliance', 0.25, 0.75, 0.08)]:
        v = g(key)
        if not v: continue
        if key in ('shadows', 'blacks'): w = 1 - _smooth(y2, a, b)
        elif key in ('highlights', 'whites'): w = _smooth(y2, a, b)
        else: w = np.exp(-0.5 * ((y2 - 0.5) / 0.18) ** 2)
        d = v / 100 * amt * w
        y2 = np.where(d > 0, y2 + d * (1 - y2), y2 + d * y2)     # lifts move toward white, pulls toward black
    y2 = np.clip(y2, 0, 1)
    ratio = np.where(y > 1e-4, y2 / np.maximum(y, 1e-4), 1)
    out = out * ratio[..., None] + (y2 - y * ratio)[..., None]
    # colour
    sat, vib = g('saturation'), g('vibrance')
    if sat or vib or g('split_shadow_amt') or g('split_hi_amt'):
        yy, cb, cr = ycbcr(out)
        f = 1 + sat / 100
        if vib:
            ch = np.hypot(cb, cr)
            f = f * (1 + vib / 100 * (1 - _smooth(ch, 0.02, 0.18)) * (1 - 0.6 * skin_weight(out)))
        cb, cr = cb * f, cr * f
        for hk, ak, wfun in [('split_shadow_hue', 'split_shadow_amt', lambda v: 1 - _smooth(v, 0.05, 0.5)),
                             ('split_hi_hue', 'split_hi_amt', lambda v: _smooth(v, 0.5, 0.95))]:
            amt = g(ak)
            if amt:
                ang = np.radians(g(hk))
                w = wfun(yy) * amt / 100 * 0.10 * (1 - 0.8 * skin_weight(out))
                cb, cr = cb + w * np.cos(ang), cr + w * np.sin(ang)
        out = from_ycbcr(yy, cb, cr)
    sh = g('skin_hue')
    if sh: out = rotate_hue(out, sh, skin_weight(out))
    ss = g('skin_sat')
    if ss: out = stage_skin_sat(out, 1 + ss / 100)
    sk = g('skin_shine')
    if sk: out = stage_skin_shine(out, sk, shine_w)
    return np.clip(out, 0, 1)


def shine_weight(rgb):
    y, cb, cr = ycbcr(rgb)
    d = (hue_deg(cb, cr) - SKIN_LINE + 180) % 360 - 180
    c = np.hypot(cb, cr)
    return np.exp(-0.5 * (d / 30.0) ** 2) * _smooth(c, 0.006, 0.02) * _smooth(y, 0.38, 0.62) * (1 - _smooth(y, 0.95, 1.0))


def stage_skin_shine(rgb, v, w=None):
    """Pulls the bright end of skin-coloured pixels back toward the face's own tone (v < 0 = less shine). Sheen on a
    forehead, nose and cheeks keeps the skin's hue at low chroma (vertical-vs-horizontal-scaling: hue 122-150, chroma
    .03-.05 at luma .5-.85 against .33 for the skin), so the weight is the skin hue with a looser chroma floor than
    skin_weight and no white cutoff below .95, times how far above mid-skin the pixel sits. A white wall or a blue
    chair is far off the skin hue and keeps its highlights (preview 1: "it glows too much")."""
    if w is None: w = shine_weight(rgb)
    y, cb, cr = ycbcr(rgb)
    k = -v / 100 * 0.6
    y2 = np.clip(y - k * w * (y - 0.38), 0, 1)
    r = np.where(y > 1e-4, y2 / np.maximum(y, 1e-4), 1)
    return np.clip(from_ycbcr(y2, cb * r, cr * r), 0, 1)


def stage_skin_sat(rgb, factor):
    """Scales the chroma of skin-coloured pixels only (weighted by skin_weight), so a face can calm down while the
    shirt, the chair and the wall keep the look's saturation."""
    y, cb, cr = ycbcr(rgb)
    f = 1 + (factor - 1) * skin_weight(rgb)
    return np.clip(from_ycbcr(y, cb * f, cr * f), 0, 1)


def stage_skin_to_line(rgb, measured_hue, strength=0.6, tolerance=4.0, target=SKIN_LINE):
    """Moves skin-coloured hues part of the way onto the target (the 123° line, or where the studio profile puts his
    skin); colours away from skin do not move."""
    d = target - measured_hue
    if abs(d) <= tolerance: return rgb
    return rotate_hue(rgb, d * strength, skin_weight(rgb, centre=measured_hue))


def stage_reference(rgb, src_stats, ref_stats, amount=1.0):
    """Reinhard transfer in Lab: each channel's mean and spread moved to the reference's, skin shielded."""
    import colour
    cs = colour.RGB_COLOURSPACES['ITU-R BT.709']
    L = lab(rgb)
    out = L.copy()
    for i in range(3):
        ms, ss_ = src_stats['mean'][i], max(src_stats['std'][i], 1e-3)
        mr, sr = ref_stats['mean'][i], ref_stats['std'][i]
        out[..., i] = (L[..., i] - ms) * (sr / ss_) + mr
    out = L + (out - L) * amount * (1 - 0.7 * skin_weight(rgb))[..., None]
    return to_disp(colour.XYZ_to_RGB(colour.Lab_to_XYZ(out), cs, apply_cctf_encoding=False))


def lab_stats(rgb_pixels):
    L = lab(rgb_pixels)
    return {'mean': L.reshape(-1, 3).mean(0).tolist(), 'std': L.reshape(-1, 3).std(0).tolist()}

# ---------------------------------------------------------------------------------------------------- fitting

def fit_lattice(src, dst, n=17, smooth=0.5, prior=0.02, iters=3, reject=3.0):
    """A 3D LUT that maps src pixels to dst pixels: trilinear weights solved by least squares, with a Laplacian
    smoothness term and a weak pull toward identity where no pixels land. Outliers (pixels where an overlay, a slide
    or a misalignment makes dst unrelated to src) are dropped by residual and the fit repeats."""
    from scipy import sparse
    from scipy.sparse.linalg import lsqr
    src = np.clip(src.reshape(-1, 3), 0, 1)
    dst = np.clip(dst.reshape(-1, 3), 0, 1)
    N = n ** 3
    idx = lambda r, g, b: (r * n + g) * n + b
    # smoothness: second differences along each axis
    rows, cols, vals, k = [], [], [], 0
    for ax in range(3):
        for r in range(n):
            for g in range(n):
                for b in range(n):
                    p = [r, g, b]
                    if p[ax] == 0 or p[ax] == n - 1: continue
                    lo, hi = p.copy(), p.copy(); lo[ax] -= 1; hi[ax] += 1
                    rows += [k, k, k]; cols += [idx(*lo), idx(*p), idx(*hi)]; vals += [1, -2, 1]; k += 1
    Lap = sparse.csr_matrix((vals, (rows, cols)), shape=(k, N))
    I = identity(n).reshape(-1, 3)
    keep = np.ones(len(src), bool)
    for it in range(iters):
        s, d = src[keep], dst[keep]
        x = s * (n - 1)
        i0 = np.clip(np.floor(x).astype(int), 0, n - 2)
        f = x - i0
        R, C, V = [], [], []
        for dr in (0, 1):
            for dg in (0, 1):
                for db in (0, 1):
                    w = (f[:, 0] if dr else 1 - f[:, 0]) * (f[:, 1] if dg else 1 - f[:, 1]) * (f[:, 2] if db else 1 - f[:, 2])
                    R.append(np.arange(len(s))); C.append(idx(i0[:, 0] + dr, i0[:, 1] + dg, i0[:, 2] + db)); V.append(w)
        W = sparse.csr_matrix((np.concatenate(V), (np.concatenate(R), np.concatenate(C))), shape=(len(s), N))
        lam = smooth * math.sqrt(len(s) / N)
        A = sparse.vstack([W, Lap * lam, sparse.identity(N) * prior * math.sqrt(len(s) / N)]).tocsr()
        out = np.zeros((N, 3))
        for ch in range(3):
            rhs = np.concatenate([d[:, ch], np.zeros(k), I[:, ch] * prior * math.sqrt(len(s) / N)])
            out[:, ch] = lsqr(A, rhs, atol=1e-7, btol=1e-7, iter_lim=4000)[0]
        Lt = out.reshape(n, n, n, 3)
        res = np.linalg.norm(apply_lattice(Lt, src) - dst, axis=1)
        mad = np.median(res[keep]) * 1.4826 + 1e-4
        new = res < max(np.median(res[keep]) + reject * mad, 0.03)       # 0.03 ~ 8 code values: below that it is noise, not an overlay
        if (new == keep).mean() > 0.999: keep = new; break
        keep = new
    return np.clip(Lt, 0, 1), {'pixels': int(len(src)), 'kept': float(keep.mean()), 'rms': float(np.sqrt(np.mean(res[keep] ** 2)))}


def resample(L, n=33):
    return np.clip(apply_lattice(L, identity(n)), 0, 1)


def audio_offset(a, b, rate=8000):
    """Seconds to add to a time in b to land on the same sound in a (cross-correlation by FFT)."""
    m = len(a) + len(b)
    nfft = 1 << (m - 1).bit_length()
    A = np.fft.rfft(a - a.mean(), nfft)
    B = np.fft.rfft(b - b.mean(), nfft)
    cc = np.fft.irfft(A * np.conj(B), nfft)
    lag = int(np.argmax(cc))
    if lag > nfft // 2: lag -= nfft
    # normalised by the energy of the stretch of a it lined up with, not all of a (a is the whole raw recording)
    seg = a[max(0, lag):max(0, lag) + len(b)]
    peak = cc.max() / (np.linalg.norm(seg - seg.mean()) * np.linalg.norm(b - b.mean()) + 1e-9)
    return lag / rate, float(peak)


def align_images(src, dst):
    """Affine warp of src onto dst (ECC on grey, downscaled) for edits that crop or scale; identity if it fails."""
    import cv2
    a = cv2.cvtColor((src * 255).astype(np.uint8), cv2.COLOR_RGB2GRAY).astype(np.float32) / 255
    b = cv2.cvtColor((dst * 255).astype(np.uint8), cv2.COLOR_RGB2GRAY).astype(np.float32) / 255
    if a.shape != b.shape: a = cv2.resize(a, (b.shape[1], b.shape[0]), interpolation=cv2.INTER_AREA)
    M = np.eye(2, 3, dtype=np.float32)
    try:
        cc, M = cv2.findTransformECC(b, a, M, cv2.MOTION_AFFINE, (cv2.TERM_CRITERIA_EPS | cv2.TERM_CRITERIA_COUNT, 200, 1e-6), None, 5)
    except cv2.error:
        return None, 0.0
    h, w = dst.shape[:2]
    s = src if src.shape == dst.shape else cv2.resize(src, (w, h), interpolation=cv2.INTER_AREA)
    warped = cv2.warpAffine(s.astype(np.float32), M, (w, h), flags=cv2.INTER_LINEAR + cv2.WARP_INVERSE_MAP, borderValue=(-1, -1, -1))
    return warped.astype(np.float64), float(cc)

# ---------------------------------------------------------------------------------------------------- the sheet

def vectorscope(rgb, size=300, base=None):
    """Cb/Cr scatter with the skin line; base (optional) drawn first in grey."""
    import cv2
    img = np.full((size, size, 3), 18, np.uint8)
    c = size // 2
    cv2.circle(img, (c, c), int(c * 0.95), (60, 60, 60), 1)
    for ang, name in [(103, 'R'), (167, 'Yl'), (241, 'G'), (283, 'Cy'), (347, 'B'), (61, 'Mg')]:
        a = math.radians(ang)
        cv2.putText(img, name, (int(c + math.cos(a) * c * 0.8) - 6, int(c - math.sin(a) * c * 0.8) + 4), cv2.FONT_HERSHEY_SIMPLEX, 0.35, (110, 110, 110), 1)
    a = math.radians(SKIN_LINE)
    cv2.line(img, (c, c), (int(c + math.cos(a) * c), int(c - math.sin(a) * c)), (90, 160, 230), 1)
    scale = c * 0.95 / 0.5
    for src, col in [(base, (90, 90, 90)), (rgb, None)]:
        if src is None: continue
        px = src[::3, ::3].reshape(-1, 3)
        _, cb, cr = ycbcr(px)
        x = np.clip((c + cb * scale).astype(int), 0, size - 1)
        y = np.clip((c - cr * scale).astype(int), 0, size - 1)
        img[y, x] = col if col is not None else (np.clip(px * 255, 0, 255)).astype(np.uint8)
    return img


def waveform(rgb, w=300, h=150):
    import cv2
    y = luma(rgb)
    ys = cv2.resize(y.astype(np.float32), (w, y.shape[0] // 2), interpolation=cv2.INTER_AREA)
    img = np.full((h, w, 3), 18, np.uint8)
    for lvl in (0, 0.25, 0.5, 0.75, 1.0):
        yy = int((1 - lvl) * (h - 1)); img[yy, :] = (60, 60, 60)
    rows = np.clip(((1 - ys) * (h - 1)).astype(int), 0, h - 1)
    for col in range(w):
        img[rows[:, col], col] = np.minimum(img[rows[:, col], col].astype(int) + 60, 255).astype(np.uint8)
    return img


def sheet(pairs, path, labels=('before', 'after')):
    """One row per frame: before | after | vectorscope (before grey, after colour, skin line) + waveform."""
    import cv2
    rows = []
    for b, a in pairs:
        h = 360
        w = int(round(b.shape[1] * h / b.shape[0]))
        B = cv2.resize((np.clip(b, 0, 1) * 255).astype(np.uint8), (w, h), interpolation=cv2.INTER_AREA)
        A = cv2.resize((np.clip(a, 0, 1) * 255).astype(np.uint8), (w, h), interpolation=cv2.INTER_AREA)
        for im, t in [(B, labels[0]), (A, labels[1])]:
            cv2.putText(im, t, (12, 28), cv2.FONT_HERSHEY_SIMPLEX, 0.8, (0, 0, 0), 4)
            cv2.putText(im, t, (12, 28), cv2.FONT_HERSHEY_SIMPLEX, 0.8, (255, 255, 255), 1)
        V = vectorscope(a, 210, base=b)
        Wv = cv2.resize(waveform(a, 210, 150), (210, 150))
        side = np.vstack([V, Wv])
        side = cv2.resize(side, (int(210 * h / 360), h))
        rows.append(np.hstack([B, np.full((h, 6, 3), 0, np.uint8), A, np.full((h, 6, 3), 0, np.uint8), side]))
    W = max(r.shape[1] for r in rows)
    rows = [np.pad(r, ((0, 6), (0, W - r.shape[1]), (0, 0))) for r in rows]
    os.makedirs(os.path.dirname(path) or '.', exist_ok=True)
    cv2.imwrite(path, cv2.cvtColor(np.vstack(rows), cv2.COLOR_RGB2BGR))

# ---------------------------------------------------------------------------------------------------- the lens clip


LENS_COLS = ['t', 'ok', 'hA', 'hB', 'vA', 'vB', 'openA', 'openB', 'pitch', 'yaw', 'roll', 'lookDown', 'lookUp', 'lookIn',
             'lookOut', 'blink']


def lens_windows(rows, length=30.0, top=3):
    """The `length`-second stretches where he talks to the lens, best first, from gaze_core eye rows (LENS_COLS).
    No trained model and no per-frame verdict: his prompter sits beside the lens, so where the eyes point barely
    differs (localhost vs 0.0.0.0: lookDown 0.166 on the lens vs 0.162 reading). What differs is steadiness: reading
    sweeps the iris along each line and turns the head (iris spread 0.037, yaw spread 3.3°), on the lens both hold
    still (0.016, 2.0°) and the head sits up (pitch 8° vs 11°). Each window is scored on low iris spread, low yaw
    spread, low pitch and a raised iris, z-scored across the video; windows missing his face in >20% of frames lose.
    Returns [(start, end, score)], non-overlapping."""
    R = {k: np.array([np.nan if r[i] is None else r[i] for r in rows], float) for i, k in enumerate(LENS_COLS)}
    t = R['t']
    ok = (R['ok'] > 0) & (R['blink'] < 0.45)
    h, v = (R['hA'] + R['hB']) / 2, (R['vA'] + R['vB']) / 2
    dt = float(np.median(np.diff(t))) if len(t) > 1 else 1.0
    n = max(3, int(round(length / dt)))
    W = []
    for i in range(0, len(t) - n + 1):
        m = ok[i:i + n]
        if m.mean() < 0.8: continue
        W.append((t[i], np.nanstd(h[i:i + n][m]), np.nanstd(R['yaw'][i:i + n][m]), np.nanmean(R['pitch'][i:i + n][m]), np.nanmean(v[i:i + n][m])))
    if not W: return []
    W = np.array(W)
    z = lambda x: (x - np.median(x)) / (np.std(x) + 1e-9)
    score = -z(W[:, 1]) - z(W[:, 2]) - z(W[:, 3]) - z(W[:, 4])
    out = []
    for i in np.argsort(-score):
        if any(abs(W[i, 0] - a) < length for a, _, _ in out): continue
        out.append((float(W[i, 0]), float(W[i, 0] + length), float(score[i])))
        if len(out) == top: break
    return out
