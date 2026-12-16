const { test } = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { spawnSync } = require('child_process');
const G = require('../renderer/grade');

const ROOT = path.resolve(__dirname, '..');
const LOOKS = G.loadLooks(path.join(ROOT, 'assets', 'grade', 'looks'));

test('notes: the postgres review words map to warmer + more cast removed', () => {
  const n = G.parseNotes('the aroll is too blueish');
  assert.deepStrictEqual(n.unmatched, []);
  assert.ok(n.wb > 0 && n.sliders.temp > 0);
});

test('notes: skin phrases win over colour words, and never double count', () => {
  const n = G.parseNotes('skin is too orange');
  assert.deepStrictEqual(n.sliders, { skin_hue: -4 });
  assert.strictEqual(n.wb, 0);
});

test('notes: several clauses, softeners and intensifiers', () => {
  const n = G.parseNotes('a bit more contrast, much brighter and less saturated');
  assert.strictEqual(n.sliders.contrast, 5);
  assert.strictEqual(n.sliders.exposure, 8 * 1.6);
  assert.strictEqual(n.sliders.saturation, -10);
});

test('notes: warm vs too warm vs cooler', () => {
  assert.ok(G.parseNotes('make it warm').sliders.temp > 0);
  assert.ok(G.parseNotes('too warm').sliders.temp < 0);
  assert.ok(G.parseNotes('cooler').sliders.temp < 0);
  assert.ok(G.parseNotes('more blue').sliders.temp < 0);
});

test('notes: what is not understood is reported, not guessed', () => {
  const n = G.parseNotes('make it pop like a marvel movie');
  assert.deepStrictEqual(n.matched, []);
  assert.strictEqual(n.unmatched.length, 1);
});

test('sliders: clamped to their ranges, unknown names refused', () => {
  assert.deepStrictEqual(G.clampSliders({ temp: 140, skin_hue: -40, tint: 0 }), { temp: 100, skin_hue: -15 });
  assert.throws(() => G.clampSliders({ warmth: 5 }), /unknown slider/);
});

test('looks: every look file loads and uses known sliders', () => {
  for (const name of ['neutral', 'natural', 'warm', 'clean-bright', 'cinematic', 'moody']) {
    assert.ok(LOOKS[name], name);
    G.clampSliders(LOOKS[name].sliders);
  }
  assert.strictEqual(LOOKS.neutral.profile_weight, 0);
});

test('spec: look + notes + manual sliders add up; notes raise white balance up to 1', () => {
  const s = G.buildSpec({ look: 'warm', notes: ['too blue', 'too blue'], sliders: { temp: -2 }, profileFile: '/p.cube', wb: 0.8 }, LOOKS);
  assert.strictEqual(s.sliders.temp, 12 + 5 + 5 - 2);
  assert.strictEqual(s.wb_strength, 1);
  assert.strictEqual(s.profile, '/p.cube');
  const off = G.buildSpec({ look: 'natural', profile: false, profileFile: '/p.cube' }, LOOKS);
  assert.strictEqual(off.profile, null);
  assert.throws(() => G.buildSpec({ look: 'vaporwave' }, LOOKS), /no look/);
});

test('files: the stem drops -clean and -graded; input prefers the clean audio copy', () => {
  assert.strictEqual(G.stem('aroll-clean.mp4'), 'aroll');
  assert.strictEqual(G.stem('aroll-graded-clean.mp4'), 'aroll');
  assert.strictEqual(G.stem('aroll-v3.mp4'), 'aroll-v3');
  const have = new Set(['/p/aroll-clean.mp4', '/p/aroll.mp4']);
  const f = G.gradeFiles('/p', 'aroll-graded.mp4', x => have.has(x));
  assert.strictEqual(f.input, '/p/aroll-clean.mp4');
  assert.strictEqual(f.output, '/p/aroll-graded.mp4');
  assert.throws(() => G.gradeFiles('/p', 'nothing.mp4', () => false), /no ungraded footage/);
});

/* the colour maths, when the grade venv exists (it is optional, like the align venv) */
const PY = path.join(ROOT, 'assets', '.cache', 'grade-venv', 'bin', 'python');
test('core.py: slider directions, white balance, cube round trip, lattice fit', { skip: !fs.existsSync(PY) && 'no grade venv' }, () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'grade-'));
  const code = `
import sys, json; sys.path.insert(0, ${JSON.stringify(path.join(ROOT, 'scripts', 'grade'))})
import numpy as np, core as C
px = np.array([[0.5, 0.5, 0.5], [0.55, 0.38, 0.30], [0.9, 0.9, 0.9]])
S = lambda k, v: C.stage_sliders(px, {k: v})
out = {}
out['warm'] = bool(S('temp', 30)[0, 0] > S('temp', 30)[0, 2])
out['cool'] = bool(S('temp', -30)[0, 0] < S('temp', -30)[0, 2])
out['bright'] = bool(C.luma(S('exposure', 40))[0] > 0.55)
out['sat'] = bool(np.ptp(S('saturation', 50)[1]) > np.ptp(px[1]))
out['grey_kept'] = float(np.ptp(S('saturation', 50)[0]))
wb = C.stage_wb(np.array([[0.70, 0.72, 0.80]]), [0.70, 0.72, 0.80])
out['wb_ptp'] = float(np.ptp(wb))
y, cb, cr = C.ycbcr(np.array([0.55, 0.38, 0.30])); out['skin_hue'] = float(C.hue_deg(cb, cr))
I = C.identity(9); C.write_cube(${JSON.stringify(path.join(tmp, 'i.cube'))}, I)
out['cube'] = float(np.abs(C.read_cube(${JSON.stringify(path.join(tmp, 'i.cube'))}) - I).max())
rng = np.random.default_rng(1); src = rng.random((20000, 3))
dst = np.clip(src * [1.05, 1.0, 0.88], 0, 1); dst[:500] = rng.random((500, 3))     # 2.5% junk, like an overlay
L, fit = C.fit_lattice(src, dst, n=9)
out['fit_err'] = float(np.abs(C.apply_lattice(L, src[500:]) - dst[500:]).mean())
out['kept'] = fit['kept']
print(json.dumps(out))`;
  const r = spawnSync(PY, ['-I', '-c', code], { encoding: 'utf8' });
  assert.strictEqual(r.status, 0, r.stderr);
  const o = JSON.parse(r.stdout);
  assert.ok(o.warm && o.cool && o.bright && o.sat, JSON.stringify(o));
  assert.ok(o.grey_kept < 1e-6, 'saturation leaves greys grey');
  assert.ok(o.wb_ptp < 0.003, 'the measured neutral comes out neutral');
  assert.ok(Math.abs(o.skin_hue - 123) < 3, 'a typical skin colour sits near the 123° line');
  assert.strictEqual(o.cube, 0);
  assert.ok(o.fit_err < 0.01, 'fit recovers the grade: ' + o.fit_err);
  assert.ok(o.kept > 0.9 && o.kept < 0.99, 'junk pixels rejected: ' + o.kept);
  fs.rmSync(tmp, { recursive: true, force: true });
});

test('house default: a new project starts from his pick, and it is the recommended review variant', () => {
  const house = G.loadHouse(path.join(ROOT, 'assets', 'grade', 'house.json'));
  assert.deepStrictEqual(house.sliders, { temp: -20, tint: 7 });
  const fresh = G.freshState(house);
  assert.strictEqual(fresh.look, 'natural');
  const spec = G.buildSpec({ ...fresh, profileFile: '/p.cube' }, LOOKS);
  assert.strictEqual(spec.sliders.temp, -20);
  assert.strictEqual(spec.skin_sat_max, 1.2);
  const v = G.reviewVariants(house);
  assert.strictEqual(v.length, 8);
  assert.match(v[0].name, /RECOMMENDED$/);
  assert.deepStrictEqual(v[0].state.sliders, { temp: -20, tint: 7 });
  for (const x of v) assert.ok(LOOKS[x.state.look], x.name);
});

test('gate: the full grade needs an approved pick unless forced', () => {
  assert.throws(() => G.approvedOrThrow({}), /no approved grade/);
  assert.strictEqual(G.approvedOrThrow({}, true), null);
  assert.deepStrictEqual(G.approvedOrThrow({ approved: { variant: 1 } }), { variant: 1 });
});

test('notes: "my face is kinda too saturated" calms the skin only', () => {
  assert.deepStrictEqual(G.parseNotes('my face is kinda too saturated').sliders, { skin_sat: -12 });
});

test('notes: "it glows too much" takes the skin shine down', () => {
  assert.deepStrictEqual(G.parseNotes('his face is shiny').sliders, { skin_shine: -50 });
  assert.deepStrictEqual(G.parseNotes('it glows too much').sliders, { skin_shine: -80 });   // 'too much' is the 1.6x intensifier
  assert.deepStrictEqual(G.clampSliders({ skin_shine: -130 }), { skin_shine: -100 });
});

/* vertical-vs-horizontal-scaling preview 1: sheen on dark skin (hue ~140°, low chroma, luma .5-.85) comes down; the skin's
   mid tones, a white wall and a blue chair keep their values */
test('core.py: skin_shine pulls skin highlights only', { skip: !fs.existsSync(PY) && 'no grade venv' }, () => {
  const code = `
import sys, json; sys.path.insert(0, ${JSON.stringify(path.join(ROOT, 'scripts', 'grade'))})
import numpy as np, core as C
def px(y, hue, ch):
    a = np.radians(hue); return C.from_ycbcr(np.array([y]), np.array([ch * np.cos(a)]), np.array([ch * np.sin(a)]))[0]
cases = {'shine': px(0.75, 140, 0.03), 'skin': px(0.32, 118, 0.05), 'wall': px(0.85, 300, 0.04), 'grey': px(0.80, 0, 0.0)}
rgb = np.array(list(cases.values()))
out = C.stage_sliders(rgb, {'skin_shine': -70})
print(json.dumps({k: [float(C.luma(rgb[i])), float(C.luma(out[i]))] for i, k in enumerate(cases)}))`;
  const r = spawnSync(PY, ['-I', '-c', code], { encoding: 'utf8' });
  assert.strictEqual(r.status, 0, r.stderr);
  const m = JSON.parse(r.stdout);
  assert.ok(m.shine[1] < m.shine[0] - 0.1, `shine ${m.shine}`);
  for (const k of ['skin', 'wall', 'grey']) assert.ok(Math.abs(m[k][1] - m[k][0]) < 0.01, `${k} ${m[k]}`);
});

test('core.py: lens windows prefer steady eyes and a raised head', { skip: !fs.existsSync(PY) && 'no grade venv' }, () => {
  const code = `
import sys, json; sys.path.insert(0, ${JSON.stringify(path.join(ROOT, 'scripts', 'grade'))})
import numpy as np, core as C
rng = np.random.default_rng(3); rows = []
for t in range(300):
    lens = 120 <= t < 160                       # 40 s on the lens: iris and head hold still, head up
    h = 0.5 + rng.normal(0, 0.01 if lens else 0.04); yaw = rng.normal(-3, 1 if lens else 3.5)
    pitch = rng.normal(8 if lens else 11, 1.5); v = rng.normal(-0.055 if lens else -0.043, 0.008)
    ok = 0 if 200 <= t < 215 else 1              # 15 s with no face must never win
    rows.append([t, ok, h, h, v, v, 0.3, 0.3, pitch, yaw, 0, 0.16, 0.08, 0.1, 0.1, 0.0])
w = C.lens_windows(rows, 30)
print(json.dumps(w))`;
  const r = spawnSync(PY, ['-I', '-c', code], { encoding: 'utf8' });
  assert.strictEqual(r.status, 0, r.stderr);
  const [best] = JSON.parse(r.stdout);
  assert.ok(best[0] >= 115 && best[1] <= 165, 'best window inside the lens run: ' + best);
});

test('restore: off is empty, each level carries its own strength, chroma untouched', () => {
  assert.strictEqual(G.restoreGraph('off', 1080), '');
  assert.strictEqual(G.restoreGraph(null, 1080), '');
  for (const [level, p] of Object.entries(G.RESTORE)) {
    const g = G.restoreGraph(level, 1080);
    assert.ok(g.includes(`A+${p.haze}*(A-B)`), level);
    assert.ok(g.includes(`la=${p.sharpen}:`), level);
    assert.ok(g.includes('c1_expr=A:c2_expr=A') && g.includes(':ca=0'), level);
    assert.ok(g.startsWith('[g]') && g.endsWith('[r]'), level);
  }
  assert.ok(G.RESTORE.light.haze < G.RESTORE.medium.haze && G.RESTORE.medium.haze < G.RESTORE.strong.haze);
  assert.throws(() => G.restoreGraph('max', 1080), /restore must be/);
});

test('restore: blur radius and unsharp size follow the frame height, unsharp stays odd', () => {
  const g1 = G.restoreGraph('medium', 1080), g4 = G.restoreGraph('medium', 2160);
  assert.ok(g1.includes('sigma=60:') && g1.includes('lx=5:ly=5'));
  assert.ok(g4.includes('sigma=120:') && g4.includes('lx=9:ly=9'));
  for (const h of [720, 1080, 1440, 1920, 2160, 4320]) {
    const size = +G.restoreGraph('light', h).match(/lx=(\d+)/)[1];
    assert.ok(size % 2 === 1 && size >= 3 && size <= 23, `${h}: ${size}`);
  }
});

test('restore: review variants are the house grade at each level', () => {
  const house = G.loadHouse(path.join(ROOT, 'assets', 'grade', 'house.json'));
  const base = G.reviewVariants(house)[0];
  const r = G.restoreVariants(house);
  assert.deepStrictEqual(r.map(v => v.state.restore), Object.keys(G.RESTORE));
  for (const v of r) {
    assert.match(v.name, /-restore-(light|medium|strong)$/);
    assert.doesNotMatch(v.name, /RECOMMENDED/);
    assert.strictEqual(v.state.look, base.state.look);
    assert.deepStrictEqual(v.state.sliders, base.state.sliders);
  }
});

test('restore: ffmpeg runs every level and raises contrast', () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'restore-'));
  const src = path.join(tmp, 'src.png');
  // a soft, low-contrast frame: the test pattern blurred and lifted, like a smudged lens
  const made = spawnSync('ffmpeg', ['-v', 'error', '-y', '-f', 'lavfi', '-i', 'testsrc2=s=1920x1080', '-vf', 'gblur=sigma=3,eq=contrast=0.6', '-frames:v', '1', src]);
  if (made.status !== 0) return;
  const sd = f => {
    const raw = spawnSync('ffmpeg', ['-v', 'error', '-i', f, '-vf', 'format=gray,scale=192:108', '-f', 'rawvideo', '-'], { maxBuffer: 1 << 24 });
    const px = [...raw.stdout], m = px.reduce((a, b) => a + b, 0) / px.length;
    return Math.sqrt(px.reduce((a, b) => a + (b - m) ** 2, 0) / px.length);
  };
  const before = sd(src);
  for (const level of Object.keys(G.RESTORE)) {
    const out = path.join(tmp, `${level}.png`);
    const graph = `[0:v]null[g];${G.restoreGraph(level, 1080)};[r]format=yuv420p[v]`;
    const r = spawnSync('ffmpeg', ['-v', 'error', '-y', '-i', src, '-filter_complex', graph, '-map', '[v]', '-frames:v', '1', out], { encoding: 'utf8' });
    assert.strictEqual(r.status, 0, `${level}: ${r.stderr}`);
    assert.ok(sd(out) >= before, `${level}: contrast ${sd(out).toFixed(1)} < ${before.toFixed(1)}`);
  }
  fs.rmSync(tmp, { recursive: true, force: true });
});
