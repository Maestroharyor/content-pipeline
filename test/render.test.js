/* End-to-end: the renderer must produce real PNGs at exactly the right pixel size,
   keep the editable HTML beside them, and write a manifest that records the fit result. */
const { test, before, after } = require('node:test');
const assert = require('node:assert');
const fs = require('fs'), path = require('path'), os = require('os');
const { resolve } = require('../renderer/config');
const { run } = require('../renderer/batch');

let outDir;
before(() => { outDir = fs.mkdtempSync(path.join(os.tmpdir(), 'icp-render-')); });
after(() => { if (outDir) fs.rmSync(outDir, { recursive: true, force: true }); });

/* PNG dimensions live in the IHDR chunk: bytes 16-24 of the file. */
function pngSize(file) {
  const b = fs.readFileSync(file);
  assert.equal(b.toString('ascii', 1, 4), 'PNG', file + ' is not a PNG');
  return { w: b.readUInt32BE(16), h: b.readUInt32BE(20) };
}

test('renders a PNG at the exact ratio, scaled by deviceScaleFactor', async () => {
  const cfg = resolve({ project: 'gallery', outDir, scale: 2, jobs: 2 });
  const res = await run(cfg, { idea: 'list-blocks', ratio: '4:5' });
  assert.equal(res.length, 1);
  const r = res[0];
  assert.ok(r.ok, 'render failed: ' + r.reason);
  const file = path.join(cfg.root, r.png);
  assert.deepEqual(pngSize(file), { w: 2160, h: 2700 }, '4:5 at scale 2 is 2160x2700');
  assert.ok(!fs.existsSync(file.replace(/\.png$/, '.html')), 'out/ holds PNGs only unless --html is passed');
  assert.ok(r.fit && r.fit.ok, 'the manifest record should carry the fit result');
}, { timeout: 120000 });

test('scale changes pixels, never the layout', async () => {
  const one = await run(resolve({ project: 'gallery', outDir: path.join(outDir, 's1'), scale: 1 }), { idea: 'quote', ratio: '1:1' });
  const two = await run(resolve({ project: 'gallery', outDir: path.join(outDir, 's2'), scale: 2 }), { idea: 'quote', ratio: '1:1' });
  const a = resolve({ project: 'gallery' });
  assert.deepEqual(pngSize(path.join(a.root, one[0].png)), { w: 1080, h: 1080 });
  assert.deepEqual(pngSize(path.join(a.root, two[0].png)), { w: 2160, h: 2160 });
  assert.equal(one[0].fit.scale, two[0].fit.scale, 'the same content must fit identically at either scale');
}, { timeout: 120000 });

test('every ratio produces its declared size', async () => {
  const cfg = resolve({ project: 'gallery', outDir: path.join(outDir, 'all'), scale: 1, jobs: 4 });
  const res = await run(cfg, { idea: 'steps' });
  const want = { '4:5': [1080, 1350], '1:1': [1080, 1080], '9:16': [1080, 1920], '16:9': [1920, 1080] };
  assert.equal(res.length, 4);
  for (const r of res) {
    assert.ok(r.ok, r.ratio + ': ' + r.reason);
    const [w, h] = want[r.ratio];
    assert.deepEqual(pngSize(path.join(cfg.root, r.png)), { w, h }, r.ratio);
  }
}, { timeout: 120000 });

/* The capacity cap silently drops items. If the headline states a count, the image then contradicts
   itself — and every headline states one now, so this fails the render rather than warning. A warning
   among ten cards is a warning nobody reads. */
test('a headline that promises more than the layout shows fails the render', async () => {
  const cfg = resolve({ project: 'gallery', outDir: path.join(outDir, 'warn'), scale: 1 });
  // the `counted` idea has 10 items and count 6; list-blocks holds 3 at 4:5, so 6 cannot be honoured
  const res = await run(cfg, { idea: 'counted', layout: 'list-blocks', ratio: '4:5' });
  const r = res[0];
  assert.equal(r.ok, false, 'a count the image cannot honour must fail, not ship');
  assert.ok(r.shown < r.total, 'the layout should have capped the item list');
  assert.match(r.reason || '', /headline promises 6 but the image shows/,
    'the reason must name the promise it could not keep');
}, { timeout: 120000 });

/* `comparison` draws two prose columns and an optional feature table — it never draws spec.items at
   all, so measuring its count promise against items was measuring the wrong thing. The gallery's
   list-blocks idea carries 10 items and a 3-row table; the count must follow the table. */
test('comparison counts its feature table, not spec.items', async () => {
  const cfg = resolve({ project: 'gallery', outDir: path.join(outDir, 'cmp'), scale: 1 });
  const res = await run(cfg, { idea: 'list-blocks', layout: 'comparison', ratio: '4:5' });
  const r = res[0];
  assert.ok(r.ok, r.reason);
  assert.equal(r.total, 3, 'the promise is about the table rows the reader can count');
}, { timeout: 120000 });

/* A six-line config does not fill a 4:5 card on its own, so `code` takes an optional supporting row
   under the snippet. It is easy to break by touching ctx.items, and a silently missing row just looks
   like a design that did not fill. */
test('a code card draws its supporting row when the spec has items', async () => {
  const cfg = resolve({ project: 'gallery', outDir: path.join(outDir, 'codesup'), scale: 1, keepHtml: true });
  const res = await run(cfg, { idea: 'code', layout: 'code', ratio: '4:5' });
  const r = res[0];
  assert.ok(r.ok, r.reason);
  const html = fs.readFileSync(path.join(cfg.root, r.png).replace(/\.png$/, '.html'), 'utf8');
  assert.ok(html.includes('aws-cli'), 'the snippet is still there');
  assert.ok(r.shown > 0, 'the supporting row reports the items it drew');
}, { timeout: 120000 });

test('a render that shows everything carries no warning', async () => {
  const cfg = resolve({ project: 'gallery', outDir: path.join(outDir, 'nowarn'), scale: 1 });
  const res = await run(cfg, { idea: 'dense-list', layout: 'dense-list', ratio: '9:16' });
  const r = res[0];
  assert.ok(r.ok, r.reason);
  assert.equal(r.shown, r.total, '9:16 dense-list holds all ten');
  assert.equal(r.warning, undefined);
}, { timeout: 120000 });
