const { test } = require('node:test');
const assert = require('node:assert');
const fs = require('fs'), path = require('path');
const { ROOT, RATIOS, loadBrand } = require('../renderer/project');
const { icons, brandAssets, clean, hasOwnBackground } = require('../renderer/assets');

test('every brand config parses and carries what the chrome needs', () => {
  const brands = fs.readdirSync(path.join(ROOT, 'brands'))
    .filter(b => fs.existsSync(path.join(ROOT, 'brands', b, 'brand.json')));
  assert.ok(brands.length >= 3, 'expected at least lifetechfacts, personal, braandly');
  for (const slug of brands) {
    const b = loadBrand(slug);
    assert.equal(b.slug, slug, slug + ': slug must match its folder');
    assert.ok(b.name, slug + ': needs a name');
    assert.ok(b.tokens && b.tokens.brand && b.tokens.page && b.tokens.band,
      slug + ': needs brand, page and band tokens');
    assert.ok(Array.isArray(b.handles), slug + ': handles must be an array');
    /* A brand may legitimately have no handles yet, but then it must say so — a silently empty
       footer is how a placeholder brand ends up rendering something that looks finished. */
    if (!b.handles.length) assert.ok(b.TODO, slug + ': no handles and no TODO explaining why');
    for (const h of b.handles) assert.ok(h.net && h.handle, slug + ': every handle needs a net and a handle');
    if (b.socialpilot) {
      for (const acc of b.socialpilot.accounts || [])
        assert.ok(Number.isInteger(acc.loginId), slug + ': ' + acc.platform + ' needs a numeric loginId');
      if (!(b.socialpilot.accounts || []).length)
        assert.ok(b.socialpilot.note, slug + ': no connected accounts and no note saying so');
    }
    for (const [k, v] of Object.entries(b.tokens))
      assert.match(v, /^#[0-9A-Fa-f]{6}$/, slug + '.' + k + ' must be a 6-digit hex colour, got ' + v);
  }
});

test('every ratio is a known family and a sane size', () => {
  const families = new Set(['portrait', 'portrait-tall', 'square', 'landscape']);
  for (const [slug, r] of Object.entries(RATIOS)) {
    assert.ok(families.has(r.family), slug + ': unknown family ' + r.family);
    assert.ok(r.w >= 600 && r.h >= 600, slug + ': suspiciously small');
    const [a, b] = slug.split(':').map(Number);
    assert.ok(Math.abs((r.w / r.h) - (a / b)) < 0.01, slug + ': dimensions do not match the ratio');
  }
});

test('icons inline, and the two AWS families are told apart', () => {
  const { icons: map, bleed } = icons();
  assert.ok(Object.keys(map).length > 20, 'expected a populated icon map');
  for (const [id, svg] of Object.entries(map)) {
    assert.match(svg, /^<svg/, id + ' must start with <svg');
    assert.doesNotMatch(svg, /<\?xml/, id + ' still has an XML prologue');
  }
  // ec2 is an Architecture icon: it brings its own background square
  assert.ok(bleed['aws:ec2'], 'aws:ec2 should be flagged as full-bleed');
  // nat-gateway is a Resource icon: a bare glyph that needs a tinted tile
  assert.ok(!bleed['aws:nat-gateway'], 'aws:nat-gateway should not be full-bleed');
});

test('clean() keeps a mono glyph visible by dropping the group fill', () => {
  const svg = '<?xml version="1.0"?><svg viewBox="0 0 48 48"><g fill="none"><path d="M0 0h10v10H0z"/></g></svg>';
  const out = clean(svg, true);
  assert.doesNotMatch(out, /<g[^>]*fill="none"/, 'a group fill="none" would hide every path inside it');
  assert.match(out, /<svg fill="currentColor"/, 'the root should inherit the tile colour');
});

test('clean() leaves a path\'s own fill="none" alone', () => {
  const svg = '<svg viewBox="0 0 48 48"><path fill="none" stroke="#000" d="M0 0h10"/></svg>';
  assert.match(clean(svg, true), /<path fill="none"/, 'stroke-only paths need their fill="none"');
});

test('hasOwnBackground spots a full-bleed background square', () => {
  assert.ok(hasOwnBackground('<svg viewBox="0 0 80 80"><g id="Icon-Architecture-BG/64/Compute"><rect/></g></svg>'));
  assert.ok(hasOwnBackground('<svg viewBox="0 0 80 80"><rect x="0" y="0" width="80" height="80"/></svg>'));
  assert.ok(!hasOwnBackground('<svg viewBox="0 0 48 48"><path d="M0 0"/></svg>'));
});

test('brand marks inline as real SVG', () => {
  const b = loadBrand('lifetechfacts');
  const assets = brandAssets(b);
  assert.match(assets[b.mark], /^<svg/, 'the brand mark should inline as SVG markup');
});

test('braandly carries the real product palette and both marks', () => {
  const b = loadBrand('braandly');
  assert.equal(b.tokens.brand, '#1266F1', 'primary from braandly-app/tailwind.config.js');
  assert.equal(b.tokens.warnDot, '#FFA900', 'secondary/warning from the same config');
  assert.equal(b.tokens.ok, '#00B74A', 'success from the same config');
  const a = brandAssets(b);
  assert.match(a[b.mark], /^<svg/, 'the square mark should inline');
  assert.match(a[b.markLight], /^<svg/, 'a white mark is needed for the coloured footer band');
  assert.notEqual(a[b.mark], a[b.markLight], 'the footer mark must differ from the header one');
});

test('a brand may legitimately have no mark', () => {
  /* convertquestion is a placeholder with no assets at all. brandAssets must not invent one. */
  const b = loadBrand('convertquestion');
  assert.equal(b.mark, undefined, 'this brand has no mark');
  assert.deepEqual(brandAssets(b), {}, 'no mark means no inlined asset');
});

test("personal uses its own site's mark", () => {
  const b = loadBrand('personal');
  assert.equal(b.mark, 'assets/mark.svg');
  const svg = brandAssets(b)[b.mark];
  assert.match(svg, /^<svg/, 'the mark should inline');
  assert.match(svg, /#42489E/i, 'it is the rounded square in the brand indigo from ayomideodewale.com');
});

test('every handle names an icon the renderer can actually draw', () => {
  const { icons: map } = icons();
  for (const slug of fs.readdirSync(path.join(ROOT, 'brands'))
    .filter(b => fs.existsSync(path.join(ROOT, 'brands', b, 'brand.json')))) {
    for (const h of loadBrand(slug).handles) {
      // LinkedIn is the documented exception: simple-icons ships no mark, so it renders as an "in" tile
      if (h.net === 'linkedin' || h.icon === 'linkedin') continue;
      assert.ok(map['brand:' + (h.icon || h.net)],
        slug + ': no icon for ' + (h.icon || h.net) + ' — run `npm run assets -- --brands ' + (h.icon || h.net) + '`');
    }
  }
});

test("personal's end card set is exactly the four specified, Facebook excluded", () => {
  const b = loadBrand('personal');
  assert.deepEqual(b.handles.map(h => h.net), ['instagram', 'x', 'linkedin', 'tiktok'],
    'the end card set is Instagram, X, LinkedIn, TikTok — in that order');
  assert.equal(b.handles.find(h => h.net === 'instagram').handle, '@maestroharyor',
    'Instagram is @maestroharyor, not the maestroharyorjoshua that SocialPilot displays');
  assert.ok(!b.handles.some(h => h.net === 'facebook'), 'Facebook is deliberately excluded');
  assert.ok(b.excluded && b.excluded.facebook, 'and the exclusion is recorded, so it is not re-added by accident');
  assert.match(b.commonHandle, /braandly\.bio\/ayomideodewale/, 'the bio link belongs on the end card');
});

test('no brand drops a handle it was given', () => {
  /* The footer caps how many pills it draws. If a brand lists more than the widest family can show,
     the extras vanish from every render — so the cap must not be lower than any brand's handle count. */
  const CAP = { portrait: 5, square: 5, 'portrait-tall': 5, landscape: 6 };
  const tightest = Math.min(...Object.values(CAP));
  for (const slug of fs.readdirSync(path.join(ROOT, 'brands'))
    .filter(b => fs.existsSync(path.join(ROOT, 'brands', b, 'brand.json')))) {
    const n = loadBrand(slug).handles.length;
    assert.ok(n <= tightest,
      slug + ' lists ' + n + ' handles but the narrowest family shows ' + tightest);
  }
});
