/* The console mock is the one component with two visually different things competing for the same
   class names, so its structure is asserted in a real browser rather than by eye. */
const { test, before, after } = require('node:test');
const assert = require('node:assert');
const fs = require('fs'), path = require('path'), os = require('os');
const { resolve } = require('../renderer/config');
const { build } = require('../renderer/page');
const { launch, openPage } = require('../renderer/browser');
const { RATIOS } = require('../renderer/project');

let browser, tmp, cfg;
before(async () => {
  cfg = resolve({ project: 'gallery' });
  tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'icp-console-'));
  browser = await launch();
}, { timeout: 120000 });
after(async () => { if (browser) await browser.close(); if (tmp) fs.rmSync(tmp, { recursive: true, force: true }); });

async function render(idea, layout, ratio = '4:5') {
  const file = path.join(tmp, layout + '-' + Math.random().toString(36).slice(2) + '.html');
  fs.writeFileSync(file, build(cfg, idea, layout, ratio));
  return openPage(browser, 'file://' + file, Object.assign({ slug: ratio }, RATIOS[ratio]), 1);
}

const base = () => JSON.parse(JSON.stringify(cfg.spec.ideas.find(i => i.id === 'console-hero')));

test('window chrome keeps three distinctly coloured traffic lights', async () => {
  /* Regression: the cost-bar row and the window chrome were both `.console .bar`, so the later
     rule flattened the dots in any console that also had bars. */
  const idea = base();
  idea.console = Object.assign({}, idea.console, {
    skin: 'aws', chrome: 'browser',
    bars: [{ l: 'EC2', v: '$412', w: 1 }, { l: 'RDS', v: '$180', w: 0.4 }],
  });
  const { page } = await render(idea, 'console-hero');
  const dots = await page.evaluate(() => [...document.querySelectorAll('.console .bar u')]
    .map(u => { const s = getComputedStyle(u); return { bg: s.backgroundColor, w: u.getBoundingClientRect().width }; }));
  await page.close();
  assert.equal(dots.length, 3, 'expected three traffic lights');
  assert.equal(new Set(dots.map(d => d.bg)).size, 3, 'the three dots must stay distinct: ' + JSON.stringify(dots));
  for (const d of dots) assert.ok(d.w > 4, 'a traffic light collapsed to ' + d.w + 'px');
});

test('the flag tab is not clipped by the console shell', async () => {
  const idea = base();
  const { page } = await render(idea, 'console-hero');
  const ok = await page.evaluate(() => {
    const flag = document.querySelector('.console .flag');
    if (!flag) return 'no flag';
    const f = flag.getBoundingClientRect(), c = document.querySelector('.console').getBoundingClientRect();
    // the tab deliberately overhangs the top edge; the shell must not clip it
    return f.top < c.top - 2 && f.height > 10 ? true : 'flag clipped: ' + JSON.stringify({ f: f.top, c: c.top, h: f.height });
  });
  await page.close();
  assert.equal(ok, true, String(ok));
});

test('a flash sentence is one text run, not spaced-out flex items', async () => {
  const idea = base();
  idea.console = Object.assign({}, idea.console, { flash: { kind: 'warn', text: 'These are <em>still billing</em> here.' } });
  const { page } = await render(idea, 'console-hero');
  const display = await page.evaluate(() => getComputedStyle(document.querySelector('.console .flash')).display);
  await page.close();
  assert.notEqual(display, 'flex', 'flex turns every text node into its own item and spaces out the <em>');
});

test('skins change the palette but never the structure', async () => {
  const shape = async skin => {
    const idea = base();
    idea.console = Object.assign({}, idea.console, { skin });
    const { page } = await render(idea, 'console-hero');
    const out = await page.evaluate(() => ({
      rows: document.querySelectorAll('.console tbody tr').length,
      chrome: getComputedStyle(document.querySelector('.console .bar')).backgroundColor,
    }));
    await page.close();
    return out;
  };
  const aws = await shape('aws'), plain = await shape('plain'), dark = await shape('dark');
  assert.equal(aws.rows, plain.rows, 'a skin must not change how much content renders');
  assert.equal(aws.rows, dark.rows);
  assert.equal(new Set([aws.chrome, plain.chrome, dark.chrome]).size, 3, 'each skin should look different');
});

test('the left rail is dropped where it would not fit', async () => {
  const idea = base();
  idea.console = Object.assign({}, idea.console, { nav: ['Instances', 'Volumes', 'Snapshots'], product: 'EC2' });
  const wide = await render(idea, 'console-hero', '16:9');
  const railWide = await wide.page.evaluate(() => !!document.querySelector('.console .crail'));
  await wide.page.close();
  const square = await render(idea, 'console-hero', '1:1');
  const railSquare = await square.page.evaluate(() => !!document.querySelector('.console .crail'));
  await square.page.close();
  assert.ok(railWide, 'landscape has room for the rail');
  assert.ok(!railSquare, 'a 210px rail eats a square card and should be dropped');
});

test('a brand with no mark emits no mark element at all', async () => {
  /* Regression: hiding the empty mark with CSS left a zero-size element at 0,0 that the safe-area
     check read as content outside the stage, failing every render for that brand.
     The header used to carry the brand name beside the mark and no longer does — it opens with the
     topic instead, and the brand is carried by the footer. What still matters here is that a missing
     mark is omitted rather than rendered empty, and that the card still passes the gate. */
  const cq = resolve({ project: 'gallery', brand: 'convertquestion' });
  const idea = cq.spec.ideas.find(i => i.id === 'list-blocks');
  const file = path.join(tmp, 'nomark.html');
  fs.writeFileSync(file, build(cq, idea, 'list-blocks', '4:5'));
  const { page, fit, errors } = await openPage(browser, 'file://' + file, Object.assign({ slug: '4:5' }, RATIOS['4:5']), 1);
  const marks = await page.evaluate(() => document.querySelectorAll('.hdr .mark, .ftr .mark').length);
  const topic = await page.evaluate(() => (document.querySelector('.hdr.slim > b') || {}).textContent);
  await page.close();
  assert.equal(marks, 0, 'no mark element should be emitted at all');
  assert.equal(topic, 'AWS', 'the slim header still names the topic');
  assert.deepEqual(errors, []);
  assert.ok(fit.ok, 'a markless brand must still pass the fit gate: ' + fit.reason);
}, { timeout: 60000 });

test('a brand with a mark renders it in both header and footer', async () => {
  const personal = resolve({ project: 'gallery', brand: 'personal' });
  const idea = personal.spec.ideas.find(i => i.id === 'list-blocks');
  const file = path.join(tmp, 'withmark.html');
  fs.writeFileSync(file, build(personal, idea, 'list-blocks', '4:5'));
  const { page, fit } = await openPage(browser, 'file://' + file, Object.assign({ slug: '4:5' }, RATIOS['4:5']), 1);
  const sizes = await page.evaluate(() => [...document.querySelectorAll('.hdr .mark svg, .ftr .mark svg')]
    .map(s => s.getBoundingClientRect().width));
  await page.close();
  assert.equal(sizes.length, 2, 'the mark belongs in both bands');
  for (const w of sizes) assert.ok(w > 20, 'a mark collapsed to ' + w + 'px');
  assert.ok(fit.ok, fit.reason);
}, { timeout: 60000 });
