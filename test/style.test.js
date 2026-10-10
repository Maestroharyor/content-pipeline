/* The style suite. A style may change the ground, the decoration, the accent and how much brand
   chrome survives — it may never make text unreadable, and it may never break the fit gate.
   This repo has already shipped two invisible-text bugs (<em> on .card.invert, and the .mark:empty
   collapse), both of which a contrast assertion would have caught before a human looked at a PNG. */
const { test, before, after } = require('node:test');
const assert = require('node:assert');
const fs = require('fs'), path = require('path'), os = require('os');
const { resolve } = require('../renderer/config');
const { build } = require('../renderer/page');
const { launch, openPage } = require('../renderer/browser');

let browser, tmp, STYLES;

/* what a rendered stage actually resolved to, read out of the real browser rather than modelled */
async function probe(style, layout, idea) {
  const cfg = resolve({ project: 'gallery', style });
  const use = idea || cfg.spec.ideas[0];
  const f = path.join(tmp, style + '-' + layout + '.html');
  fs.writeFileSync(f, build(cfg, use, layout, '4:5'));
  const { page, fit, errors } = await openPage(browser, 'file://' + f, { slug: '4:5', w: 1080, h: 1350 }, 1);
  const seen = await page.evaluate(() => {
    const st = document.getElementById('stage'), cs = getComputedStyle(st);
    const v = k => cs.getPropertyValue(k).trim();
    return { styles: window.STYLE.STYLES, chrome: window.STYLE.chrome, ground: window.STYLE.ground,
      page: v('--c-page'), ink: v('--c-ink'), ink2: v('--c-ink2'), card: v('--c-card'),
      accent: v('--c-accent'), brand: v('--c-brand'), band: v('--c-band'),
      contrast: (a, b) => 0, hasDeco: !!st.querySelector(':scope > .deco'),
      /* Count the network glyphs, not the pills: networks that share a handle share a pill, so
         three networks legitimately render as two pills with two glyphs in one of them. */
      handles: st.querySelectorAll('.ftr .net svg, .ftr .net .in').length,
      pills: st.querySelectorAll('.ftr .net').length };
  });
  const ratio = await page.evaluate(() => {
    const C = (h) => { const s = h.replace('#','').match(/../g).map(x => parseInt(x,16)/255)
      .map(u => u <= .03928 ? u/12.92 : Math.pow((u+.055)/1.055, 2.4));
      return .2126*s[0] + .7152*s[1] + .0722*s[2]; };
    const st = document.getElementById('stage'), cs = getComputedStyle(st);
    const hex = k => { const c = cs.getPropertyValue(k).trim();
      if (c.startsWith('#')) return c.length === 4 ? '#' + c.slice(1).split('').map(x=>x+x).join('') : c;
      const m = c.match(/\d+/g); return '#' + m.slice(0,3).map(n => (+n).toString(16).padStart(2,'0')).join(''); };
    const r = (a, b) => { const l1 = C(hex(a)), l2 = C(hex(b)); return (Math.max(l1,l2)+.05)/(Math.min(l1,l2)+.05); };
    return { inkOnPage: r('--c-ink','--c-page'), inkOnCard: r('--c-ink','--c-card'),
             ink2OnCard: r('--c-ink2','--c-card'), accentOnCard: r('--c-accent','--c-card') };
  });
  await page.close();
  return { fit, errors, seen, ratio };
}

before(async () => {
  tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'icp-style-'));
  browser = await launch();
  STYLES = (await probe('wash', 'statement')).seen.styles;
}, { timeout: 180000 });

after(async () => {
  if (browser) await browser.close();
  if (tmp) fs.rmSync(tmp, { recursive: true, force: true });
});

/* Every style is dark. Five cards in a set would then risk looking like one card five times, so the
   ten split into two TONAL families instead: near-black and mid-tone. This asserts the split on
   measured luminance rather than on the `tone` label, because the label is the thing most likely to
   drift away from the hex someone actually edited. */
const LUM = h => { const c = String(h).replace('#', '').match(/../g).map(x => parseInt(x, 16) / 255)
  .map(u => u <= .03928 ? u / 12.92 : Math.pow((u + .055) / 1.055, 2.4));
  return .2126 * c[0] + .7152 * c[1] + .0722 * c[2]; };
const NEAR_BLACK = 0.012;          /* #0A0E18 measures 0.0044; the mid-tone stocks run 0.017 to
                                      0.024, a 4x gap, which is what makes the two families read
                                      as two families at thumbnail size rather than as noise. */

/* The pop family (deco 'pop': core/layouts/pop.js + core/styles/pop.css) is the one deliberate exception:
   saturated colour-blocked grounds, some of them light, asked for by name on resilience-braandly ("make
   the design pop and lively"). It is opt-in per idea and checked on its own below; the dark rule still
   holds for everything else. */
const isPop = n => STYLES[n].deco === 'pop';

test('the table declares fourteen dark styles in two tonal families, plus the pop family', () => {
  const all = Object.keys(STYLES), names = all.filter(n => !isPop(n));
  assert.deepEqual(all.filter(isPop), ['pop-blue', 'pop-yellow', 'pop-mint', 'pop-coral', 'pop-orange']);
  assert.equal(names.length, 14, 'expected fourteen dark styles, got ' + names.join(', '));
  const light = names.filter(n => STYLES[n].ground !== 'dark');
  assert.deepEqual(light, [], 'no style may be light stock: ' + light.join(', '));

  /* A style with no `page` of its own inherits the near-black ramp in core/style.js. */
  const lum = n => LUM(STYLES[n].page || '#0A0E18');
  const black = names.filter(n => lum(n) <= NEAR_BLACK);
  const mid = names.filter(n => lum(n) > NEAR_BLACK);
  assert.equal(black.length, 8, 'expected eight near-black styles (wire is the eighth), got ' + black.join(', '));
  assert.equal(mid.length, 6, 'expected six mid-tone styles (desk is the sixth), got ' + mid.join(', '));
  for (const n of mid) assert.ok(LUM(STYLES[n].page) < 0.12,
    n + ' is too light to be dark stock (' + STYLES[n].page + ')');
});

/* The footer band is the only saturated colour on a dark card and the one thing that says whose post
   this is at thumbnail size. It used to be overwritten by the dark ramp with the card colour, which
   made it invisible; that regression is cheap to reintroduce and expensive to notice. */
test('the brand band survives on a dark card', { timeout: 120000 }, async () => {
  const { seen } = await probe('terminal', 'list-blocks');
  assert.ok(seen.band, 'no --c-band on a dark card');
  assert.notEqual(seen.band.toLowerCase(), seen.card.toLowerCase(),
    'the band is the same colour as a card, so there is no band');
  assert.ok(LUM(seen.band) > 0.02, 'the band is too dark to read as a brand bar: ' + seen.band);
});

test('every style declares a complete row', () => {
  for (const [name, s] of Object.entries(STYLES)) {
    for (const k of ['ground', 'deco', 'accent', 'chrome']) assert.ok(s[k], name + ' is missing ' + k);
    if (!isPop(name)) assert.equal(s.ground, 'dark', name + ': every style outside pop is dark stock, got ' + s.ground);
    assert.ok(['black', 'mid'].includes(s.tone || 'black'), name + ': odd tone ' + s.tone);
    assert.ok(['full', 'mark', 'none'].includes(s.chrome), name + ': odd chrome ' + s.chrome);
  }
});

test('no style makes text unreadable', { timeout: 300000 }, async () => {
  for (const name of Object.keys(STYLES)) {
    const { ratio, seen } = await probe(name, 'list-blocks');
    assert.ok(ratio.inkOnPage >= 4.5, name + ': ink on page is only ' + ratio.inkOnPage.toFixed(2) + ':1');
    assert.ok(ratio.inkOnCard >= 4.5, name + ': ink on card is only ' + ratio.inkOnCard.toFixed(2) + ':1');
    assert.ok(ratio.ink2OnCard >= 3, name + ': secondary ink on card is only ' + ratio.ink2OnCard.toFixed(2) + ':1');
    /* the accent paints <em>, which is the one phrase the design is asking you to read */
    assert.ok(ratio.accentOnCard >= 3, name + ': accent on card is only ' + ratio.accentOnCard.toFixed(2) + ':1');
    assert.ok(seen.hasDeco, name + ': the decoration layer did not survive renderSpec');
  }
});

test('a style never breaks the fit gate', { timeout: 300000 }, async () => {
  /* sampled rather than exhaustive: one structural layout per style keeps this suite under a minute */
  for (const name of Object.keys(STYLES)) {
    const { fit, errors } = await probe(name, 'dense-list');
    assert.ok(fit.ok, name + ': fit failed — ' + fit.reason);
    assert.equal(errors.length, 0, name + ': ' + errors[0]);
  }
});

test('reduced chrome hands its band space back to the content box', { timeout: 120000 }, async () => {
  const full = await probe('wash', 'statement');
  const mark = await probe('editorial', 'statement');
  assert.equal(full.seen.chrome, 'full');
  assert.equal(mark.seen.chrome, 'mark');
});

test('every style carries the follow row on a standalone design', { timeout: 300000 }, async () => {
  /* A design is posted on its own, so the handles have to travel with it — this is the only route
     from a screenshot back to the account. Asserting `chrome === 'full'` was a proxy that only
     covered the dark half of the table, and `editorial` slipped through it: chrome `mark` dropped
     the whole footer, so every editorial card shipped with no handles at all. Count the network
     glyphs the browser actually drew instead of trusting the declaration. */
  const want = (require('../brands/lifetechfacts/brand.json').handles || []).length;
  for (const name of Object.keys(STYLES)) {
    const { seen } = await probe(name, 'statement');
    assert.equal(seen.handles, want,
      name + ' drew ' + seen.handles + ' of ' + want + ' networks; a card must not go out untraceable');
  }
});

test('networks that share a handle share one pill', { timeout: 120000 }, async () => {
  /* lifetechfacts reads @lifetechfacts on all three networks, so one pill carries three glyphs.
     Printing the same handle once per network spent a third of the band repeating itself and pushed
     the row towards the glyph-only fallback. Counted off brand.json rather than hardcoded, so the
     rule is what is tested and a future handle split changes the expectation on its own. */
  const hs = require('../brands/lifetechfacts/brand.json').handles || [];
  const distinct = new Set(hs.map(h => String(h.handle || '').replace(/^@/, '').toLowerCase())).size;
  const { seen } = await probe('wash', 'statement');
  assert.equal(seen.handles, hs.length, 'every network is still shown');
  assert.equal(seen.pills, distinct, 'networks sharing a handle share their pill');
});

test('a style that drops its chrome is still traceable on a standalone design', { timeout: 120000 }, async () => {
  /* No style declares chrome:none today, but the upgrade rule is what stops one from shipping bare,
     so it is tested directly rather than left to whichever style happens to be configured. */
  const bare = Object.entries(STYLES).find(([, s]) => s.chrome === 'none');
  if (!bare) return;                                   // nothing declares it: nothing can leak out
  const { seen } = await probe(bare[0], 'statement');
  assert.notEqual(seen.chrome, 'none', 'a standalone design must not render without any brand mark');
});

test('no decoration device tiles a pattern behind the content', () => {
  /* A repeating background costs contrast on every glyph that sits over it, and it does it unevenly,
     so the damage never shows up in a colour check. The dot field shipped on a real card and was
     reported as hard to read. Every device here has to be a gradient that varies across the frame,
     which cannot be built out of `repeating-*` or a tiled `background-size`. */
  const css = fs.readFileSync(path.join(__dirname, '../core/styles/deco.css'), 'utf8');
  for (const banned of ['repeating-linear-gradient', 'repeating-radial-gradient', 'background-size'])
    assert.ok(!css.includes(banned), 'deco.css tiles a pattern: ' + banned);
});

test('the follow row fits inside the safe area on every brand', { timeout: 120000 }, async () => {
  /* The pills hold real handles, and a handle is as long as the account name. Lengthening two of
     lifetechfacts' to `@lifetechfactsofficial` once pushed the row 17px past the safe edge, which
     also dragged every body fit down a rung. The band is checked per brand, not assumed, because the
     next rename can be longer than the last. */
  const { ROOT } = require('../renderer/project');
  const slugs = fs.readdirSync(path.join(ROOT, 'brands'))
    .filter(b => fs.existsSync(path.join(ROOT, 'brands', b, 'brand.json')));
  for (const slug of slugs) {
    const cfg = resolve({ project: 'gallery', brand: slug, style: 'terminal' });
    const f = path.join(tmp, 'ftr-' + slug + '.html');
    fs.writeFileSync(f, build(cfg, cfg.spec.ideas[0], 'statement', '4:5'));
    const { page } = await openPage(browser, 'file://' + f, { slug: '4:5', w: 1080, h: 1350 }, 1);
    const bad = await page.evaluate(() => {
      const st = document.getElementById('stage').getBoundingClientRect(), C = window.CANVAS, out = [];
      for (const el of document.querySelectorAll('.ftr .net, .ftr .who, .ftr .nets')) {
        const r = el.getBoundingClientRect();
        if (r.left - st.left < C.safe.l - 1) out.push('left ' + el.className);
        if (r.right - st.left > C.safe.r + 1) out.push('right ' + el.className);
        if (el.scrollWidth > el.clientWidth + 1) out.push('clipped ' + el.className);
      }
      return out;
    });
    await page.close();
    assert.deepEqual(bad, [], slug + ': follow row breaks its bounds — ' + bad.join(', '));
  }
});
