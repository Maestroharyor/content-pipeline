#!/usr/bin/env node
/* Colour-grade a project's A-roll by measurement, toward the look he asks for, starting from what his own edits do.
     npm run grade -- --project <slug> --review [--at m:ss] [--len 30] finds a stretch where he talks to the lens, renders the
                                                                       house grade (recommended) + 7 variants on it for review
     npm run grade -- --project <slug> --pick <n> [--note "…"]        approve variant n (with --note: re-render n with the note, not approved yet)
     npm run grade -- --project <slug> --analyze                      what is wrong: cast, skin vs the 123° line, exposure, drift
     npm run grade -- --project <slug> --stills [--look natural] [--note "too blue"] [--ref still.png] [--set temp=5]
                                                                       build the LUT, write the before/after sheet; no encode
     npm run grade -- --project <slug>                                the full A-roll in the approved grade → <stem>-graded.mp4
                                                                       (refuses until --pick approved one; --force skips the review)
     npm run grade -- --project <slug> --approve                      log this grade as approved; adds its pair to the training list
     npm run grade -- --learn [--only a,b] [--leave-out a] [--n 16]   refit the studio profile from assets/grade/pairs.json
     npm run grade -- --compare <a> <b> [--cube c]                    mean ΔE2000 between two aligned videos
     npm run grade -- --capcut-calibrate | --capcut-import <export>    exact LUT of his CapCut sliders via a Hald test video
   Flags that change the grade are saved in projects/<slug>/grade/grade.json, so the next run starts from them:
     --look neutral|natural|warm|clean-bright|cinematic|moody   (assets/grade/looks; neutral = correction only)
     --note "<plain words>"   appended (e.g. "too blue", "skin a bit too orange", "more contrast"); --reset-notes clears
     --ref <image|video>      match a reference's colour (skin shielded); --ref none clears
     --set k=v,k=v            manual sliders in CapCut units (temp tint saturation vibrance exposure contrast highlights
                              shadows whites blacks brilliance skin_hue); --set none clears
     --intensity 0..1.5       how much of the creative part (look, notes, reference) applies; correction is always full
     --no-profile / --profile skip / use the studio profile (assets/grade/profiles/studio.cube)
     --restore off|light|medium|strong   lens restore after the LUT (dehaze + luma sharpen) for a smudged/soft take
     --restore-review         append variants 9-11 (house grade + light / medium / strong restore) to the review on disk
     --input <file>           grade this file instead of the one PROJECT.source points at
   Output: grade/grade.cube (drag into Resolve or CapCut), grade/build.json (every number), renders/grade/before-after.png,
   and <stem>-graded.mp4 beside the footage: lut3d in one re-encode, bt709 in and out, audio stream copied. project.js
   is not edited; the last line says what to set source to. */
const fs = require('fs');
const path = require('path');
const { execFileSync, spawnSync } = require('child_process');
const { ROOT, projectDir, loadProject } = require('../renderer/project');
const G = require('../renderer/grade');

const PY = path.join(ROOT, 'assets', '.cache', 'grade-venv', 'bin', 'python');
const CORE = path.join(ROOT, 'scripts', 'grade', 'grade.py');
const LOOKS = path.join(ROOT, 'assets', 'grade', 'looks');
const PROFILE = path.join(ROOT, 'assets', 'grade', 'profiles', 'studio');
const PAIRS = path.join(ROOT, 'assets', 'grade', 'pairs.json');
const HOUSE = G.loadHouse(path.join(ROOT, 'assets', 'grade', 'house.json'));
const GRADE_FLAGS = ['--look', '--note', '--ref', '--set', '--intensity', '--no-profile', '--profile', '--reset-notes', '--restore'];
/* LUT, then the optional lens restore (renderer/grade.js restoreGraph), as one -filter_complex ending in [v] */
const ENCODE = (cube, restore, height) => {
  const lut = `[0:v]scale=flags=accurate_rnd:in_color_matrix=bt709:in_range=tv,format=gbrp16le,lut3d=file='${cube.replace(/'/g, "'\\''")}',scale=flags=accurate_rnd:out_color_matrix=bt709:out_range=tv`;
  const r = G.restoreGraph(restore, height);
  return r ? `${lut}[g];${r};[r]format=yuv420p[v]` : `${lut},format=yuv420p[v]`;
};

const a = process.argv.slice(2);
const val = k => { const i = a.indexOf(k); return i >= 0 ? a[i + 1] : undefined; };
const has = k => a.includes(k);
const rel = f => path.relative(ROOT, f);

function py(cmd, args) {
  if (!fs.existsSync(PY)) throw new Error('grade: no assets/.cache/grade-venv. Set it up once:\n  /opt/miniconda3/bin/python3.12 -m venv assets/.cache/grade-venv\n  assets/.cache/grade-venv/bin/pip install numpy scipy opencv-python-headless mediapipe colour-science');
  const r = spawnSync(PY, ['-I', CORE, cmd, ...args], { cwd: ROOT, encoding: 'utf8', maxBuffer: 1 << 28,
    env: { ...process.env, GLOG_minloglevel: '3', TF_CPP_MIN_LOG_LEVEL: '3' } });
  // MediaPipe/TFLite chatter is noise; our own progress lines are kept
  const err = (r.stderr || '').split('\n').filter(l => l && !/^(W0000|I0000|INFO: |WARNING: All log messages)/.test(l));
  if (r.status !== 0) throw new Error(`grade.py ${cmd} failed:\n${err.join('\n')}`);
  err.forEach(l => console.log('  ' + l));
  return JSON.parse(r.stdout);
}

function loadState(dir) {
  const f = path.join(dir, 'grade', 'grade.json');
  return fs.existsSync(f) ? JSON.parse(fs.readFileSync(f, 'utf8')) : G.freshState(HOUSE);
}
function saveState(dir, s) {
  fs.mkdirSync(path.join(dir, 'grade'), { recursive: true });
  fs.writeFileSync(path.join(dir, 'grade', 'grade.json'), JSON.stringify(s, null, 2) + '\n');
}

/* this run's flags folded into the saved state */
function applyFlags(state, dir) {
  const s = { ...state, notes: [...(state.notes || [])], sliders: { ...(state.sliders || {}) } };
  if (val('--look')) s.look = val('--look');
  if (has('--reset-notes')) s.notes = [];
  if (val('--note')) {
    const n = G.parseNotes(val('--note'));
    if (n.unmatched.length) console.log(`grade: notes not understood (say them another way or use --set): ${n.unmatched.map(u => `"${u}"`).join(', ')}`);
    if (n.matched.length) s.notes.push(val('--note'));
  }
  if (val('--ref')) s.ref = val('--ref') === 'none' ? null : path.resolve(val('--ref'));
  if (val('--set')) s.sliders = val('--set') === 'none' ? {} : G.clampSliders({ ...s.sliders, ...Object.fromEntries(val('--set').split(',').map(kv => kv.split('=')).map(([k, v]) => [k.trim(), +v])) });
  if (val('--intensity')) s.intensity = +val('--intensity');
  if (val('--restore')) { G.restoreGraph(val('--restore'), 1080); s.restore = val('--restore') === 'off' ? null : val('--restore'); }
  if (has('--no-profile')) s.profile = false;
  if (has('--profile')) s.profile = true;
  if (val('--input')) s.input = path.relative(dir, path.resolve(val('--input')));
  return s;
}

function footage(dir, state) {
  if (state.input) {
    const input = path.resolve(dir, state.input);
    return { input, output: path.join(path.dirname(input), G.stem(input) + '-graded.mp4') };
  }
  const P = loadProject(dir).project || {};
  if (!P.source) throw new Error('grade: project.js has no source (the A-roll); pass --input <file>');
  return G.gradeFiles(dir, P.source);
}

function probe(f) {
  const j = JSON.parse(execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'stream=codec_type,bit_rate,r_frame_rate,nb_frames,height:format=duration,bit_rate', '-of', 'json', f], { encoding: 'utf8' }));
  const v = j.streams.find(s => s.codec_type === 'video');
  return { duration: +j.format.duration, bitrate: +(v.bit_rate || j.format.bit_rate || 0), fps: v.r_frame_rate, height: +v.height, audio: j.streams.some(s => s.codec_type === 'audio') };
}

function encode(input, cube, output, restore = null) {
  const p = probe(input);
  // at least the source's own bitrate (a grade must not cost detail), 20 M floor
  const rate = Math.max(20e6, Math.round(p.bitrate * 1.1));
  const venc = process.platform === 'darwin' ? ['-c:v', 'hevc_videotoolbox', '-b:v', String(rate), '-tag:v', 'hvc1'] : ['-c:v', 'libx264', '-crf', '14', '-preset', 'medium'];
  const tmp = output.replace(/\.mp4$/, '.part.mp4');
  execFileSync('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-stats', '-y', '-i', input,
    '-filter_complex', ENCODE(cube, restore, p.height), '-map', '[v]', ...(p.audio ? ['-map', '0:a:0', '-c:a', 'copy'] : []),
    ...venc, '-pix_fmt', 'yuv420p', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-colorspace', 'bt709', '-color_range', 'tv',
    '-fps_mode', 'passthrough', '-movflags', '+faststart', tmp], { stdio: 'inherit' });
  const q = probe(tmp);
  if (Math.abs(q.duration - p.duration) > 0.1) throw new Error(`grade: graded file is ${q.duration}s, source ${p.duration}s; kept as ${rel(tmp)}`);
  fs.renameSync(tmp, output);
  return output;
}

function printBuild(r) {
  console.log('before: ' + r.verdict_before.join(' · '));
  for (const s of r.steps) console.log(`  ${s.stage}${s.stage === 'sliders' ? ': ' + Object.entries(s.values).map(([k, v]) => `${k} ${v > 0 ? '+' : ''}${v}`).join(', ') : ''}`);
  console.log('after:  ' + r.verdict_after.join(' · '));
  console.log(`mean change ΔE2000 ${r.mean_delta_e.toFixed(1)}`);
  if (r.guards.length) console.log('GUARDS:\n  ' + r.guards.join('\n  '));
}

function grade(dir) {
  const looks = G.loadLooks(LOOKS);
  const saved = loadState(dir);
  const changing = GRADE_FLAGS.filter(has);
  if (!has('--stills') && !has('--force')) {
    G.approvedOrThrow(saved);
    if (changing.length) throw new Error(`grade: ${changing.join(' ')} would change the approved grade; review it first (--review, then --pick)`);
  }
  const state = applyFlags(saved, dir);
  const { input, output } = footage(dir, state);
  const work = path.join(dir, 'grade');
  fs.mkdirSync(work, { recursive: true });
  const profileFile = state.profile !== false && fs.existsSync(PROFILE + '.cube') ? PROFILE + '.cube' : null;
  const spec = G.buildSpec({ ...state, profileFile }, looks, { src: input, cube: path.join(work, 'grade.cube'), n: +(val('--n') || 16), title: `${path.basename(dir)} ${state.look || 'natural'}` });
  fs.writeFileSync(path.join(work, 'spec.json'), JSON.stringify(spec, null, 2));
  console.log(`grade: ${rel(input)} · look ${spec.look}${state.restore ? ' · restore ' + state.restore : ''}${state.notes.length ? ' · notes: ' + state.notes.join(' / ') : ''}${spec.ref ? ' · ref ' + path.basename(spec.ref) : ''}${spec.profile ? ' · studio profile' : ' · no profile'}`);
  const r = py('build', ['--spec', path.join(work, 'spec.json')]);
  fs.writeFileSync(path.join(work, 'build.json'), JSON.stringify(r, null, 2) + '\n');
  printBuild(r);
  if (r.guards.length && !has('--force')) { saveState(dir, state); throw new Error('grade: a guard tripped (above); change the look/notes, or --force to accept it'); }
  const sheet = path.join(dir, 'renders', 'grade', 'before-after.png');
  const sh = py('sheet', ['--src', input, '--cube', spec.cube, '--times', r.sheet_times.map(t => t.toFixed(2)).join(','), '--out', sheet]);
  if (sh.numpy_vs_ffmpeg > 0.01) console.log(`grade: warning: numpy and ffmpeg disagree by ${sh.numpy_vs_ffmpeg.toFixed(4)} on the stills`);
  console.log(`sheet → ${rel(sheet)}`);
  state.last = { at: new Date().toISOString(), cube: rel(spec.cube), spec: { ...spec, src: rel(input) }, after: r.verdict_after };
  saveState(dir, state);
  if (has('--stills')) return;
  console.log(`grade: encoding ${rel(output)} …`);
  encode(input, spec.cube, output, state.restore);
  state.last.output = rel(output);
  saveState(dir, state);
  const P = loadProject(dir).project || {};
  console.log(`grade: done → ${rel(output)}\n${P.source === path.relative(dir, output) ? 'project.js already points at it.' : `project.js → source: '${path.relative(dir, output)}'`}`);
}

const toSec = x => (String(x).includes(':') ? String(x).split(':').reduce((m, p) => m * 60 + +p, 0) : +x);
const profileFile = state => (state.profile !== false && fs.existsSync(PROFILE + '.cube') ? PROFILE + '.cube' : null);

/* one variant on the lens clip: build its LUT (kept in grade/variants), encode the clip through it */
function renderVariant(dir, state, v, n, clip, looks, suffix = '') {
  const work = path.join(dir, 'grade', 'variants'), out = path.join(dir, 'renders', 'grade', 'review');
  fs.mkdirSync(work, { recursive: true }); fs.mkdirSync(out, { recursive: true });
  const name = `${n}-${v.name}${suffix}`;
  const st = { ...v.state, notes: v.notes || state.notes || [], skinSatMax: state.skinSatMax ?? HOUSE.skinSatMax, profile: state.profile, profileFile: profileFile(state) };
  const spec = G.buildSpec(st, looks, { src: clip, cube: path.join(work, name + '.cube'), n: 12, title: name });
  const specFile = path.join(work, name + '.json');
  fs.writeFileSync(specFile, JSON.stringify(spec, null, 2));
  const r = py('build', ['--spec', specFile]);
  const video = encode(clip, spec.cube, path.join(out, name + '.mp4'), v.state.restore);
  // the clarity pass moves mid-tones after the LUT, so a restored variant is measured on its own encode
  const A = v.state.restore ? { ...r.after, ...py('analyze', ['--src', video, '--n', '12']).summary } : r.after;
  // extra = the variant's own sliders (the look's and the notes' are added again by buildSpec), sliders = the sum, for reading
  return { n, name, look: v.state.look, restore: v.state.restore || null, extra: v.state.sliders || {}, sliders: spec.sliders, notes: st.notes, cube: rel(spec.cube), video: rel(path.join(out, name + '.mp4')),
    wall_ab: A.neutral_lab.slice(1).map(x => +x.toFixed(1)), skin_hue: +A.skin_hue.toFixed(0), skin_sat: +A.skin_chroma.toFixed(3),
    face_ire: +A.face_ire.toFixed(0), guards: r.guards };
}

function printVariants(list, raw) {
  console.log(`  ${'variant'.padEnd(44)} wall a*/b*    skin      face   guards`);
  if (raw) console.log(`  ${'0-original'.padEnd(44)} ${raw.neutral_lab.slice(1).map(x => x.toFixed(1)).join('/').padEnd(12)}  ${raw.skin_hue.toFixed(0)}° ${raw.skin_chroma.toFixed(3)}  ${raw.face_ire.toFixed(0)} IRE`);
  for (const v of list) console.log(`  ${v.name.padEnd(44)} ${v.wall_ab.join('/').padEnd(12)}  ${v.skin_hue}° ${v.skin_sat.toFixed(3)}  ${v.face_ire} IRE  ${v.guards.join('; ') || '-'}`);
}

function review(dir) {
  const looks = G.loadLooks(LOOKS);
  const state = applyFlags(loadState(dir), dir);
  const { input } = footage(dir, state);
  const len = +(val('--len') || 30);
  const out = path.join(dir, 'renders', 'grade', 'review'), work = path.join(dir, 'grade', 'review');
  fs.mkdirSync(out, { recursive: true }); fs.mkdirSync(work, { recursive: true });
  // 1. the clip: where he talks to the lens (or --at), confirmed on an eye sheet
  const L = py('lens', ['--src', input, '--len', String(len), '--sheet', path.join(out, 'lens.png'), ...(val('--at') ? ['--at', String(toSec(val('--at')))] : [])]);
  const w = L.windows[0];
  const mmss = s => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
  console.log(`grade: lens clip ${mmss(w.start)}-${mmss(w.end)}${val('--at') ? ' (--at)' : ''}; other lens stretches: ${L.windows.slice(1).map(x => mmss(x.start)).join(', ') || 'none'}`);
  const clip = path.join(work, 'clip.mp4');
  execFileSync('ffmpeg', ['-nostdin', '-v', 'error', '-y', '-ss', w.start.toFixed(2), '-i', input, '-t', String(w.end - w.start), '-map', '0:v:0', '-map', '0:a:0?',
    '-c:v', 'libx264', '-crf', '10', '-preset', 'fast', '-c:a', 'copy', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-colorspace', 'bt709', '-color_range', 'tv', clip]);
  fs.copyFileSync(clip, path.join(out, '0-original.mp4'));
  // 2. the variants, house default first
  const raw = py('analyze', ['--src', clip, '--n', '12']).summary;
  const list = G.reviewVariants(HOUSE).map((v, i) => { console.log(`grade: ${i + 1}/8 ${v.name}`); return renderVariant(dir, state, v, i + 1, clip, looks); });
  // 3. the sheets: every variant on one frame, and the recommended one with scopes
  py('grid', ['--files', [path.join(out, '0-original.mp4'), ...list.map(v => path.resolve(ROOT, v.video))].join('|'), '--t', String(Math.min(len / 2, 14)), '--out', path.join(out, 'all-looks.png')]);
  const t3 = [0.15, 0.5, 0.85].map(f => (len * f).toFixed(2)).join(',');
  py('sheet', ['--src', clip, '--cube', path.resolve(ROOT, list[0].cube), '--times', t3, '--out', path.join(out, 'recommended-before-after.png')]);
  state.review = { at: new Date().toISOString(), window: w, clip: rel(clip), variants: list };
  delete state.approved;
  saveState(dir, state);
  fs.writeFileSync(path.join(work, 'review.json'), JSON.stringify({ window: w, others: L.windows.slice(1), raw, variants: list }, null, 2) + '\n');
  printVariants(list, raw);
  if (state.restore || has('--restore-review')) restoreReview(dir);
  console.log(`grade: review → ${rel(out)} (lens.png first: is he looking at the lens?, then 1 = recommended). Approve with --pick <n>.`);
  if (process.platform === 'darwin') spawnSync('pbcopy', { input: out });
}

/* variants 9-11: the house grade at each lens-restore level, on the review's own clip, appended to it (a smudged lens) */
function restoreReview(dir) {
  const state = loadState(dir);
  if (!state.review) throw new Error('grade: no review yet; run --review first');
  const looks = G.loadLooks(LOOKS);
  const out = path.join(dir, 'renders', 'grade', 'review');
  const clip = path.resolve(ROOT, state.review.clip);
  const keep = state.review.variants.filter(v => !v.restore || v.from);
  const base = Math.max(...G.reviewVariants(HOUSE).map((_, i) => i + 1));
  const list = G.restoreVariants(HOUSE).map((v, i) => { console.log(`grade: restore ${i + 1}/3 ${v.name}`); return renderVariant(dir, state, v, base + i + 1, clip, looks); });
  py('grid', ['--files', [path.join(out, '0-original.mp4'), path.resolve(ROOT, keep[0].video), ...list.map(v => path.resolve(ROOT, v.video))].join('|'), '--t', '14', '--out', path.join(out, 'all-restore.png')]);
  state.review.variants = [...keep, ...list];
  saveState(dir, state);
  printVariants(list);
  console.log(`grade: restore variants → ${rel(out)} (all-restore.png: original, 1, then light / medium / strong). Approve with --pick <n>.`);
  if (process.platform === 'darwin') spawnSync('pbcopy', { input: out });
}

function pick(dir) {
  const state = loadState(dir);
  if (!state.review) throw new Error('grade: no review yet; run --review first');
  const n = +val('--pick');
  const v = state.review.variants.find(x => x.n === n);
  if (!v) throw new Error(`grade: no variant ${n} (have 1-${state.review.variants.length})`);
  if (val('--note')) {
    const note = G.parseNotes(val('--note'));
    if (note.unmatched.length) console.log(`grade: notes not understood: ${note.unmatched.map(u => `"${u}"`).join(', ')}`);
    if (!note.matched.length) throw new Error('grade: nothing in the note was understood; say it another way or use --set');
    const tries = state.review.variants.filter(x => x.from === n).length + 1;
    const nv = renderVariant(dir, state, { name: v.name.replace(/-RECOMMENDED$/, ''), state: { look: v.look, sliders: v.extra, restore: v.restore || null }, notes: [...(v.notes || []), val('--note')] },
      n, path.resolve(ROOT, state.review.clip), G.loadLooks(LOOKS), `-note${tries}`);
    nv.n = 100 * n + tries; nv.from = n;
    state.review.variants.push(nv);
    saveState(dir, state);
    printVariants([nv]);
    console.log(`grade: ${nv.video} rendered with the note; approve it with --pick ${nv.n}`);
    return;
  }
  state.look = v.look; state.sliders = v.extra || {}; state.notes = v.notes || []; state.restore = v.restore || null;
  state.approved = { variant: n, name: v.name, look: v.look, sliders: state.sliders, notes: state.notes, restore: state.restore, at: new Date().toISOString() };
  saveState(dir, state);
  console.log(`grade: approved ${v.name}. npm run grade -- --project ${path.basename(dir)} grades the full A-roll with it.`);
}

function approve(dir) {
  const state = loadState(dir);
  if (!state.last || !state.last.output) throw new Error('grade: nothing encoded to approve yet');
  state.history = [...(state.history || []), { ...state.last, approved: new Date().toISOString() }];
  saveState(dir, state);
  const pairs = fs.existsSync(PAIRS) ? JSON.parse(fs.readFileSync(PAIRS, 'utf8')) : { pairs: [] };
  const name = `${path.basename(dir)}-approved`;
  pairs.pairs = pairs.pairs.filter(p => p.name !== name);
  // weighted below his own CapCut grades: these are the tool's output, his notes on it are what is new
  pairs.pairs.push({ name, raw: path.resolve(ROOT, state.last.spec.src), graded: path.resolve(ROOT, state.last.output), mode: 'exact', weight: 0.5, source: 'npm run grade --approve' });
  fs.writeFileSync(PAIRS, JSON.stringify(pairs, null, 2) + '\n');
  console.log(`grade: approved; ${name} added to ${rel(PAIRS)}. npm run grade -- --learn refits the studio profile with it.`);
  // his approval of the grade is the approval to delete the review that led to it (localhost, 2026-11-22: "delete the
  // previous review clips … once previous step is approved"): the eight review clips, their LUTs and the lens clip
  const gone = [path.join(dir, 'renders', 'grade', 'review'), path.join(dir, 'grade', 'review'), path.join(dir, 'grade', 'variants')].filter(p => fs.existsSync(p));
  gone.forEach(p => fs.rmSync(p, { recursive: true, force: true }));
  if (gone.length) console.log(`grade: review deleted (${gone.map(rel).join(', ')})`);
}

function learn() {
  // --out writes the fit elsewhere (leave-one-out checks), so the live profile is not replaced
  const args = ['--pairs', PAIRS, '--out', val('--out') ? path.resolve(val('--out')) : PROFILE, '--n', val('--n') || '16'];
  if (val('--only')) args.push('--only', val('--only'));
  if (val('--leave-out')) args.push('--leave-out', val('--leave-out'));
  const r = py('learn', args);
  for (const p of r.pairs) console.log(`  ${p.name.padEnd(28)} ${String(p.frames.length).padStart(3)} frames, fit rms ${p.rms.toFixed(4)}, kept ${(p.kept * 100).toFixed(0)}%, ΔE vs profile ${p.delta_e_vs_profile.toFixed(1)}${p.skipped.length ? `, ${p.skipped.length} skipped` : ''}`);
  console.log(`profile → ${rel(r.cube)} (combined rms ${r.combined.rms.toFixed(4)})`);
  if (r.targets && r.targets.neutral_ab) console.log(`his targets: wall a*/b* ${r.targets.neutral_ab.map(v => v.toFixed(1)).join('/')}, skin ${r.targets.skin_hue.toFixed(0)}°`);
  console.log('closest sliders (this tool\'s model): ' + Object.entries(r.sliders).map(([k, v]) => `${k} ${v > 0 ? '+' : ''}${v}`).join(', '));
  if (r.disagree.length) console.log(`pairs that disagree with the rest (ΔE > 4): ${r.disagree.join(', ')}`);
}

try {
  if (has('--learn')) learn();
  else if (has('--compare')) {
    const i = a.indexOf('--compare');
    const r = py('compare', ['--a', path.resolve(a[i + 1]), '--b', path.resolve(a[i + 2]), ...(val('--cube') ? ['--cube', path.resolve(val('--cube'))] : []), '--n', val('--n') || '12']);
    console.log(`mean ΔE2000 ${r.mean_delta_e.toFixed(2)} over ${r.per_frame.length} frames`);
  } else if (has('--capcut-calibrate')) {
    const out = path.resolve(val('--out') || path.join(ROOT, 'assets', 'grade', 'capcut-hald.mp4'));
    py('capcut-calibrate', ['--out', out]);
    console.log(`grade: ${rel(out)} written. In CapCut: drop it on a timeline, apply your preset (sliders only; switch Auto adjust and\n  Color correction OFF, they react to picture content), export at the same size, then:\n  npm run grade -- --capcut-import <export.mp4>`);
  } else if (val('--capcut-import')) {
    const out = path.resolve(val('--out') || path.join(ROOT, 'assets', 'grade', 'profiles', 'capcut.cube'));
    const r = py('capcut-import', ['--file', path.resolve(val('--capcut-import')), '--cube', out]);
    console.log(`grade: CapCut sliders → ${rel(r.cube)} (mean change ${r.mean_change_from_identity.toFixed(4)}); closest sliders: ${JSON.stringify(r.sliders)}`);
  } else {
    const dir = projectDir(val('--project') || val('-p'));
    if (has('--analyze')) {
      const { input } = footage(dir, applyFlags(loadState(dir), dir));
      fs.mkdirSync(path.join(dir, 'grade'), { recursive: true });
      const r = py('analyze', ['--src', input, '--n', val('--n') || '24', '--out', path.join(dir, 'grade', 'analysis.json')]);
      console.log(`grade: ${rel(input)} (${r.summary.frames} frames with a face)\n  ` + r.verdict.join('\n  '));
    } else if (has('--approve')) approve(dir);
    else if (has('--review')) review(dir);
    else if (has('--restore-review')) restoreReview(dir);
    else if (val('--pick')) pick(dir);
    else grade(dir);
  }
} catch (e) { console.error(e.message); process.exit(1); }
