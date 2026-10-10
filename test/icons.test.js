/* Brand marks carry their own colour now, which introduces a way for an icon to go invisible that the
   token palette cannot catch: the colour comes from simple-icons, not from brand.json, so no amount of
   care in a brand file protects it. Django is #092E20 and Express is #0A0A0A — both are very nearly
   the dark ground they would be drawn on. */
const { test } = require('node:test');
const assert = require('node:assert');
const fs = require('fs'), path = require('path'), vm = require('vm');
const { ROOT } = require('../renderer/project');
const { icons, brandHex } = require('../renderer/assets');

/* core/style.js runs in the page. Only its colour maths is wanted here, so it is evaluated against a
   stand-in window rather than reimplemented — a second copy of `readable` would be the thing that
   silently disagrees with the one that paints. */
function styleApi() {
  const stage = { style: { setProperty() {}, getPropertyValue: () => '' }, classList: { add() {} },
    querySelector: () => null, insertBefore() {}, firstChild: null };
  const ctx = {
    window: { PROJECT: { style: 'blueprint' }, BRAND: { tokens: { brand: '#3B5A9B' } }, CANVAS: {} },
    document: { getElementById: () => stage, createElement: () => ({ style: {}, classList: { add() {} } }) },
    getComputedStyle: () => ({ getPropertyValue: () => '#0A0E18' }),
  };
  ctx.window.document = ctx.document;
  vm.createContext(ctx);
  vm.runInContext(fs.readFileSync(path.join(ROOT, 'core/style.js'), 'utf8'), ctx);
  return ctx.window.STYLE;
}

const S = styleApi();
const LIGHT = '#FAF6F0', DARK = '#0A0E18';

test('every brand mark records the colour it is meant to be drawn in', () => {
  const colours = brandHex();
  const files = fs.readdirSync(path.join(ROOT, 'assets/icons/brands'))
    .filter(f => f.endsWith('.svg')).map(f => f.replace(/\.svg$/, ''));
  /* Two are known to have none: our own mark, and one simple-icons dropped on trademark request.
     They fall back to the brand tint, which is why this asserts a ceiling rather than zero. */
  const missing = files.filter(f => !colours[f]);
  assert.ok(missing.length <= 2, 'marks with no recorded colour: ' + missing.join(' '));
  for (const [name, hex] of Object.entries(colours))
    assert.match(hex, /^#[0-9A-F]{6}$/, name + ' must be a 6-digit hex, got ' + hex);
});

test('a brand mark stays visible on both grounds', () => {
  /* 3:1, the WCAG floor for a graphic. A logo held to the 4.5:1 text ratio washes out past the point
     where it is still recognisably that logo. */
  for (const [name, hex] of Object.entries(brandHex())) {
    for (const ground of [LIGHT, DARK]) {
      const lifted = S.readable(hex, ground, 3);
      assert.ok(S.contrast(lifted, ground) >= 2.99,
        name + ' (' + hex + ') is ' + S.contrast(lifted, ground).toFixed(2) + ':1 on ' + ground);
    }
  }
});

test('readable() moves away from the ground, not always toward white', () => {
  /* The bug this replaced: mixing toward white unconditionally. On light stock that drives a pale
     colour further into the paper, and twenty iterations of it end at #FFFFFF. */
  const yellow = '#FCC624';                                   // Linux: 1.7:1 on white
  assert.ok(S.contrast(yellow, LIGHT) < 3, 'the fixture must actually start too close to the ground');
  const onLight = S.readable(yellow, LIGHT, 3);
  assert.ok(S.contrast(onLight, LIGHT) >= 2.99, 'it must clear the floor on light stock');
  assert.ok(S.contrast(onLight, '#FFFFFF') > S.contrast(yellow, '#FFFFFF'), 'it must have darkened');

  const nearBlack = '#0A0A0A';                                // Express on near-black
  const onDark = S.readable(nearBlack, DARK, 3);
  assert.ok(S.contrast(onDark, DARK) >= 2.99, 'it must clear the floor on a dark ground');
  assert.ok(S.contrast(onDark, '#FFFFFF') < S.contrast(nearBlack, '#FFFFFF'), 'it must have lightened');
});

test('every icon a spec names resolves to markup', () => {
  const { icons: map, hex } = icons();
  const named = new Set();
  for (const slug of ['oltp-vs-olap', 'validation-layers', 'aws-forgotten']) {
    const file = path.join(ROOT, 'projects', slug, 'content.json');
    if (!fs.existsSync(file)) continue;
    JSON.stringify(JSON.parse(fs.readFileSync(file, 'utf8')), (k, v) => {
      if ((k === 'icon' || k === 'mark') && typeof v === 'string' && v.includes(':')) named.add(v);
      return v;
    });
  }
  assert.ok(named.size > 0, 'the fixtures should name some icons');
  for (const id of named) assert.ok(map[id], 'no markup for ' + id + ' — run npm run assets');
  /* Not an assertion, a record: these are the marks that will render in the brand tint, not their own. */
  const noColour = [...named].filter(id => id.startsWith('brand:') && !hex[id]);
  if (noColour.length) console.log('    (brand tint, no recorded colour: ' + noColour.join(' ') + ')');
});
