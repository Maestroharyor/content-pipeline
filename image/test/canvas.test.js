/* Geometry and config layering — the parts that are pure and cheap to check. */
const { test } = require('node:test');
const assert = require('node:assert');
const { parse } = require('../renderer/args');
const { resolve } = require('../renderer/config');
const { plan } = require('../renderer/batch');
const fs = require('fs'), path = require('path');
const { ROOT } = require('../renderer/project');

test('args: values, repeats, inline = and positionals', () => {
  const o = parse(['--project', 'p', '--var', 'a=1', '--var', 'b=2', '--ratio=1:1', '--force', 'extra'],
    ['project', 'var', 'ratio'], ['force']);
  assert.equal(o.project, 'p');
  assert.deepEqual(o.var, ['a=1', 'b=2']);
  assert.equal(o.ratio, '1:1');
  assert.equal(o.force, true);
  assert.deepEqual(o._, ['extra']);
});

test('args: an unknown flag is an error, not a silent no-op', () => {
  assert.throws(() => parse(['--typo', 'x'], ['project'], []), /unknown flag --typo/);
});

test('args: a value flag with no value is an error', () => {
  assert.throws(() => parse(['--project'], ['project'], []), /needs a value/);
});

test('config layers CLI over project over brand defaults', () => {
  const base = resolve({ project: 'gallery' });
  assert.equal(base.brand.slug, 'lifetechfacts');
  assert.deepEqual(base.ratios, ['4:5', '1:1', '9:16', '16:9'], 'project.js should win over brand defaults');
  const over = resolve({ project: 'gallery', ratios: ['1:1'], scale: 1 });
  assert.deepEqual(over.ratios, ['1:1'], 'a CLI ratio should win over project.js');
  assert.equal(over.scale, 1);
});

test('config rejects an unknown ratio and an absurd scale', () => {
  assert.throws(() => resolve({ project: 'gallery', ratios: ['3:7'] }), /unknown ratio/);
  assert.throws(() => resolve({ project: 'gallery', scale: 9 }), /--scale/);
});

test('config parses --var into window.VARS', () => {
  const cfg = resolve({ project: 'gallery', vars: ['theme=dark', 'x=1'] });
  assert.deepEqual(cfg.vars, { theme: 'dark', x: '1' });
  assert.throws(() => resolve({ project: 'gallery', vars: ['nope'] }), /needs key=value/);
});

test('plan builds the ideas x layouts x ratios matrix and filters it', () => {
  const cfg = resolve({ project: 'gallery' });
  const all = plan(cfg).jobs;
  assert.equal(all.length, cfg.spec.ideas.length * 4, 'one job per idea per ratio');
  const one = plan(cfg, { ratio: '1:1' }).jobs;
  assert.ok(one.length && one.every(j => j.ratio.slug === '1:1'));
  const byIdea = plan(cfg, { idea: 'quote' }).jobs;
  assert.ok(byIdea.length && byIdea.every(j => j.idea.id === 'quote'));
});

test('out/ is two folders: a design bucket and an ordered carousel bucket', () => {
  const cfg = resolve({ project: 'gallery' });
  const j = plan(cfg, { idea: 'quote', ratio: '4:5' }).jobs[0];
  assert.match(j.dir, /out[/\\]design$/, 'a non-carousel layout is a design');
  assert.equal(j.base, 'quote--quote--4x5', 'the flat name still carries idea, layout and ratio');
  assert.ok(!j.base.includes(':'), 'a colon is not safe in a filename');

  const c = plan(cfg, { idea: 'carousel', ratio: '4:5' }).jobs[0];
  assert.match(c.dir, /out[/\\]carousel$/);
  assert.match(c.base, /^\d\d--/, 'carousel slides are zero-padded so 10 sorts after 2');
});

test('plan refuses to let two renders write the same file', () => {
  const cfg = resolve({ project: 'gallery' });
  const dup = { id: 'quote', variants: ['quote'], ratios: ['4:5'] };
  cfg.spec = { ideas: [dup, Object.assign({}, dup)] };
  assert.throws(() => plan(cfg), /same file/);
});

/* A filtered render (`--idea x`) used to replace the manifest with only what it ran, orphaning every
   other PNG. Downstream that is not cosmetic: the contact sheet drops them and a stale-file sweep
   deletes them. The merge lives in renderer/cli.js, so it is exercised through the real CLI. */
test('a filtered render keeps the renders it did not run in the manifest', () => {
  const { execFileSync } = require('child_process');
  const file = path.join(ROOT, 'projects/gallery/manifest.json');
  const before = JSON.parse(fs.readFileSync(file, 'utf8'));
  const key = r => r.idea + '|' + r.layout + '|' + r.ratio;
  assert.ok(before.renders.length > 3, 'the fixture needs a full manifest to start from');

  execFileSync(process.execPath, [path.join(ROOT, 'renderer/cli.js'),
    '--project', 'gallery', '--idea', 'code', '--layout', 'code', '--ratio', '4:5'], { stdio: 'pipe' });

  const after = JSON.parse(fs.readFileSync(file, 'utf8'));
  assert.equal(after.renders.length, before.renders.length,
    'a one-idea render must not shrink the manifest to one entry');
  const gone = before.renders.map(key).filter(k => !after.renders.some(r => key(r) === k));
  assert.deepEqual(gone, [], 'these records were dropped: ' + gone.join(', '));
  assert.ok(after.renders.some(r => r.idea === 'code' && r.layout === 'code' && r.ratio === '4:5'),
    'the render that did run must be recorded');
});
