/* The fit suite. Every layout, every ratio it claims to support, with deliberately overlong copy:
   nothing may overflow, and nothing may silently clip. This is the guarantee the whole pipeline
   rests on, so it is checked against the real browser rather than a model of one. */
const { test, before, after } = require('node:test');
const assert = require('node:assert');
const fs = require('fs'), path = require('path'), os = require('os');
const { resolve } = require('../renderer/config');
const { build } = require('../renderer/page');
const { launch, openPage } = require('../renderer/browser');
const { RATIOS, ROOT } = require('../renderer/project');

const LAYOUTS = fs.readdirSync(path.join(ROOT, 'core/layouts'))
  .filter(f => f.endsWith('.js') && f !== '_shared.js').map(f => f.replace(/\.js$/, ''));

let browser, tmp, cfg, idea;

before(async () => {
  cfg = resolve({ project: 'gallery' });
  idea = cfg.spec.ideas[0];
  tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'icp-fit-'));
  browser = await launch();
}, { timeout: 120000 });

after(async () => {
  if (browser) await browser.close();
  if (tmp) fs.rmSync(tmp, { recursive: true, force: true });
});

test('the catalogue is not empty', () => assert.ok(LAYOUTS.length >= 12, 'expected 12+ layouts, got ' + LAYOUTS.length));

for (const layout of LAYOUTS) {
  test('fit: ' + layout, async () => {
    for (const [slug, r] of Object.entries(RATIOS)) {
      const ratio = Object.assign({ slug }, r);
      const file = path.join(tmp, layout + '-' + slug.replace(':', 'x') + '.html');
      fs.writeFileSync(file, build(cfg, idea, layout, slug));
      /* renderSpec throws for a family the layout does not list (trace is 4:5 only): that is an honest decline */
      let opened;
      try { opened = await openPage(browser, 'file://' + file, ratio, 1); }
      catch (e) { if (e.message.startsWith(layout + ' does not support ' + r.family + ' ')) continue; throw e; }
      const { page, fit, errors } = opened;
      const supports = await page.evaluate(l => window.layoutSupports(l, window.CANVAS.family), layout);
      const size = await page.evaluate(() => {
        const s = document.getElementById('stage');
        return { w: s.offsetWidth, h: s.offsetHeight };
      });
      await page.close();

      if (!supports) continue;                       // a layout may honestly decline a family
      assert.deepEqual(errors, [], layout + ' @ ' + slug + ' logged errors');
      assert.ok(fit.ok, layout + ' @ ' + slug + ' does not fit: ' + fit.reason);
      assert.ok(fit.scale >= 0.6, layout + ' @ ' + slug + ' had to shrink to ' + fit.scale + ' — the layout is wrong for this ratio');
      assert.equal(size.w, ratio.w, layout + ' @ ' + slug + ' stage width');
      assert.equal(size.h, ratio.h, layout + ' @ ' + slug + ' stage height');
    }
  }, { timeout: 60000 });
}

/* pop picks its body from spec.pop, so the loop above only ever checks `grid`. Every kind on the gallery's
   overlong copy, at the portrait families the pop sets ship in. */
test('fit: every pop kind', async () => {
  const base = cfg.spec.ideas[0];
  const kinds = {
    grid: {}, steps: {}, chain: {}, versus: {}, cta: { link: 'youtu.be/example' },
    cover: { pair: { from: { icon: 'ui:globe', text: 'GET /tasks', label: 'the endpoint' }, to: { icon: 'ui:wrench', text: 'get_tasks', label: 'the tool' } }, swipe: 'Swipe' },
    code: { snippet: base.code, logos: ['ui:server', 'ui:database'] },
    shot: { snippet: { file: 'a.ts', lang: 'ts', body: 'const a = 1;' } },
  };
  for (const [kind, extra] of Object.entries(kinds)) for (const slug of ['4:5', '9:16']) {
    const ratio = Object.assign({ slug }, RATIOS[slug]);
    const spec = Object.assign({}, base, { pop: kind, style: 'pop-orange', items: (base.items || []).slice(0, 3) }, extra);
    const file = path.join(tmp, 'pop-' + kind + '-' + slug.replace(':', 'x') + '.html');
    fs.writeFileSync(file, build(cfg, spec, 'pop', slug));
    const { page, fit, errors } = await openPage(browser, 'file://' + file, ratio, 1);
    await page.close();
    assert.deepEqual(errors, [], 'pop ' + kind + ' @ ' + slug + ' logged errors');
    assert.ok(fit.ok, 'pop ' + kind + ' @ ' + slug + ' does not fit: ' + fit.reason);
  }
}, { timeout: 120000 });

/* A gate that never fires is not a gate. This proves the detector has teeth: a layout with no room
   left to give must report ok:false rather than quietly shipping clipped text. */
test('the fit gate rejects copy that cannot be made to fit', async () => {
  const wall = 'Supercalifragilistic '.repeat(400);
  const broken = Object.assign({}, cfg.spec.ideas[0], {
    headline: wall, kicker: wall,
    items: Array.from({ length: 12 }, (_, i) => ({ title: wall, sub: wall, icon: 'aws:ec2', body: wall, id: i })),
    callout: { kind: 'warn', text: wall },
  });
  const file = path.join(tmp, 'overflow.html');
  fs.writeFileSync(file, build(cfg, broken, 'list-blocks', '1:1'));
  const { page, fit } = await openPage(browser, 'file://' + file, Object.assign({ slug: '1:1' }, RATIOS['1:1']), 1);
  await page.close();
  assert.equal(fit.ok, false, 'a wall of text must fail the fit gate, not slip through');
  assert.ok(fit.reason, 'a failure must say what overflowed');
}, { timeout: 60000 });

/* Long-but-plausible copy is the common case: it must survive by shrinking, not by failing. */
test('realistic long copy fits by degrading rather than failing', async () => {
  const longish = 'Instance hours accrue while the database sits available with zero connections open, '
    + 'in a region nobody on the team remembers creating, month after month.';
  const heavy = Object.assign({}, cfg.spec.ideas[0], {
    headline: 'Ten AWS resources that keep billing you long after the project ends',
    items: Array.from({ length: 10 }, (_, i) => ({
      title: 'Resource number ' + (i + 1), sub: 'A reasonably long subtitle', icon: 'aws:rds',
      fields: { 'Bills you for': longish, 'Do this': longish },
    })),
  });
  const file = path.join(tmp, 'heavy.html');
  fs.writeFileSync(file, build(cfg, heavy, 'dense-list', '4:5'));
  const { page, fit } = await openPage(browser, 'file://' + file, Object.assign({ slug: '4:5' }, RATIOS['4:5']), 1);
  await page.close();
  assert.ok(fit.ok, 'realistic long copy should still fit: ' + fit.reason);
}, { timeout: 60000 });
