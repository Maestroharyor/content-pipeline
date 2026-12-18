/* Inline every SVG the page can reach, so a render touches no network and is byte-stable.
   window.ICONS is keyed "<set>:<name>"; window.ASSETS is keyed by the brand-relative path in brand.json. */
const fs = require('fs'), path = require('path');
const { ROOT } = require('./project');

const SETS = { aws: 'assets/icons/aws', brand: 'assets/icons/brands', ui: 'assets/icons/lucide' };

/* strip XML prologue + comments; force currentColor so a tile tints its glyph */
function clean(svg, mono) {
  let s = svg.replace(/<\?xml[\s\S]*?\?>/g, '').replace(/<!--[\s\S]*?-->/g, '').trim();
  if (!mono) return s;
  /* A stroke icon is already a tintable monochrome glyph: its outline is currentColor and its
     interior is deliberately empty. Forcing fill="currentColor" onto one turns every shape into a
     solid blob — lucide ships this way, so the generic glyphs arrived as filled lozenges. Leave it
     as it came. */
  if (/<svg[^>]*stroke="currentColor"/i.test(s) && /<svg[^>]*fill="none"/i.test(s)) return s;
  // AWS resource icons wrap their paths in <g fill="none">, so the paths inherit "none" and vanish
  // once we drop their own colours. Strip fill from group tags only; a path's own fill="none" is
  // load-bearing (stroke-only shapes) and stays.
  s = s.replace(/<g\b[^>]*>/g, tag => tag.replace(/\sfill="[^"]*"/g, ''));
  s = s.replace(/<(path|circle|rect|polygon|polyline|ellipse)\b([^>]*)>/g,
    (m, el, attrs) => '<' + el + attrs.replace(/\sfill="(?!none)[^"]*"/g, '') + '>');
  return s.replace(/<svg /, '<svg fill="currentColor" ');
}

/* AWS ships two icon families and they need opposite treatment:
   Architecture icons carry their own full-bleed coloured background square and a white glyph —
   they ARE the tile. Resource icons are bare dark glyphs that need a tinted tile behind them. */
function hasOwnBackground(svg) {
  if (/Icon-Architecture-BG/.test(svg)) return true;
  const m = /viewBox="0 0 (\d+) (\d+)"/.exec(svg);
  if (!m) return false;
  const w = m[1], h = m[2];
  return new RegExp('<rect[^>]*width="' + w + '"[^>]*height="' + h + '"').test(svg)
      || new RegExp('<rect[^>]*height="' + h + '"[^>]*width="' + w + '"').test(svg);
}

/* The brand hex of each mark, written beside the SVGs by `npm run assets`. Kept out of the SVG on
   purpose: the file stays a currentColor glyph a tile can tint any way it likes, and the layout
   decides whether this particular card wants the official colour or the brand one. */
function brandHex() {
  const file = path.join(ROOT, SETS.brand, 'colors.json');
  if (!fs.existsSync(file)) return {};
  try { return JSON.parse(fs.readFileSync(file, 'utf8')); }
  catch { return {}; }                       // a corrupt sidecar costs colour, never the render
}

function icons() {
  const out = {}, bleed = {}, hex = {};
  const brandColours = brandHex();
  for (const [set, rel] of Object.entries(SETS)) {
    const dir = path.join(ROOT, rel);
    if (!fs.existsSync(dir)) continue;
    for (const f of fs.readdirSync(dir).filter(f => f.endsWith('.svg'))) {
      const name = f.replace(/\.svg$/, ''), id = set + ':' + name;
      const raw = fs.readFileSync(path.join(dir, f), 'utf8');
      const own = set === 'aws' && hasOwnBackground(raw);
      // an icon with its own background keeps its colours; everything else inherits so the tile can tint it
      out[id] = clean(raw, !own);
      if (own) bleed[id] = true;
      if (set === 'brand' && brandColours[name]) hex[id] = brandColours[name];
      /* the same mark in its own colours, for a place that shows the logo rather than tinting a glyph
         (the element tile's white badge): Nub, aube and vlt are several colours, and flattening them to one
         left a solid square. A single-colour simple-icons mark has no fills of its own and still takes the tint. */
      if (set === 'brand') out['brandfull:' + name] = clean(raw, false);
    }
  }
  return { icons: out, bleed, hex };
}

function brandAssets(brand) {
  const out = {};
  for (const key of ['mark', 'markLight', 'wordmark', 'lockup']) {
    const rel = brand[key];
    if (!rel) continue;
    const file = path.join(brand.dir, rel);
    if (!fs.existsSync(file)) { out[rel] = ''; continue; }
    out[rel] = clean(fs.readFileSync(file, 'utf8'), false);
  }
  return out;
}

/* A raster a spec names by `image` (a file in the project's own assets/), inlined as a data URI so the
   page stays self-contained and a render still touches no network. Keyed 'img:<file>' beside the brand
   marks in window.ASSETS. A missing file is an error, not a blank card: an absent thumbnail is exactly
   the kind of hole the probe cannot see. */
const MIME = { '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.png': 'image/png', '.webp': 'image/webp', '.svg': 'image/svg+xml' };
/* Every project file an idea names: the video thumbnail (image.src), emoji stickers (emoji[].e →
   emoji/<e>.png), the character (cast.src) and a scene's own figure (scene.who). One list, so a new
   field that points at a file is one line here rather than another inliner. */
function projectRefs(idea) {
  const refs = [];
  if (idea.image && idea.image.src) refs.push(idea.image.src);
  (idea.emoji || []).forEach(m => refs.push('emoji/' + m.e + '.png'));
  if (idea.cast && idea.cast.src) refs.push(idea.cast.src);
  if (idea.scene && idea.scene.who) refs.push(idea.scene.who);
  // pop: a screenshot, and logo rows that name a project file (a bare 'brand:x' is an icon, not a file)
  if (idea.shot && idea.shot.src) refs.push(idea.shot.src);
  const files = l => (l || []).filter(x => typeof x === 'string' && !/^[a-z]+:/.test(x)).forEach(x => refs.push(x));
  files(idea.logos);
  (idea.items || []).forEach(it => it && (files(it.logos), it.logo && files([it.logo])));
  if (idea.compare) [idea.compare.left, idea.compare.right].forEach(s => s && files(s.logos));
  (idea.stops || []).forEach(s => s && files(s.logos));
  // trace: a scene item's character or picture
  [idea.trace, ...(idea.parts || []).map(p => p.trace)].filter(Boolean)
    .forEach(t => (t.items || []).forEach(it => { if (it.who) refs.push(it.who); if (it.img) refs.push(it.img); if (it.product && it.product.img) refs.push(it.product.img);
      if (it.icon && !/^[a-z]+:/.test(it.icon)) refs.push(it.icon);
      (it.stops || []).forEach(r => (r.logos || []).filter(l => !/^[a-z]+:/.test(l)).forEach(l => refs.push(l))); }));
  return refs;
}
function projectImages(projectDir, idea) {
  const out = {};
  for (const rel of projectRefs(idea || {})) {
    const file = path.join(projectDir, 'assets', rel);
    const mime = MIME[path.extname(file).toLowerCase()];
    if (!mime) throw new Error('image ' + rel + ': expected .jpg, .png, .webp or .svg');
    if (!fs.existsSync(file)) throw new Error('image not found: ' + path.relative(ROOT, file));
    out['img:' + rel] = 'data:' + mime + ';base64,' + fs.readFileSync(file).toString('base64');
  }
  return out;
}

module.exports = { icons, brandAssets, brandHex, clean, hasOwnBackground, projectImages };
