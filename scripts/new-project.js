#!/usr/bin/env node
/* Scaffold projects/<slug>/ from core/skeleton/. */
const fs = require('fs'), path = require('path');
const { parse } = require('../renderer/args');
const { ROOT, RATIOS, loadBrand } = require('../renderer/project');

const a = parse(process.argv.slice(2), ['slug', 'title', 'brand', 'ratios', 'variants', 'style', 'scale', 'looks', 'font'], ['force']);
if (!a.slug) { console.error('--slug is required'); process.exit(1); }
if (!a.brand) { console.error('--brand is required (brands/<slug>/brand.json)'); process.exit(1); }
const brand = loadBrand(a.brand);

const ratios = (a.ratios ? String(a.ratios).split(',') : (brand.defaults || {}).ratios || ['4:5']).map(s => s.trim());
for (const r of ratios) if (!RATIOS[r]) { console.error('unknown ratio ' + r + ' (' + Object.keys(RATIOS).join(' | ') + ')'); process.exit(1); }

let dir = path.join(ROOT, 'projects', a.slug);
if (fs.existsSync(dir) && !a.force) {
  const d = new Date(), p = n => String(n).padStart(2, '0');
  dir += '-' + d.getFullYear() + p(d.getMonth() + 1) + p(d.getDate()) + '-' + p(d.getHours()) + p(d.getMinutes());
  console.log('projects/' + a.slug + ' exists — using ' + path.basename(dir));
}
const slug = path.basename(dir);

for (const d of ['source', 'assets', 'out']) fs.mkdirSync(path.join(dir, d), { recursive: true });

/* --looks diagram,poster,…: the design directions for this run. The first look's first style is the project
   default; content.json then gives each idea its own style from the chosen looks. */
const { LOOKS, FONTS } = require('../renderer/project');
const looks = String(a.looks || '').split(',').map(x => x.trim()).filter(Boolean);
for (const l of looks) if (!LOOKS[l]) { console.error('unknown look ' + l + ' (have: ' + Object.keys(LOOKS).join(', ') + ')'); process.exit(1); }
/* --font koho|nunito|…: the run's headline and body face; inter (the default) keeps each style's own */
const font = a.font || 'inter';
if (!(font in FONTS)) { console.error('unknown font ' + font + ' (have: ' + Object.keys(FONTS).join(', ') + ')'); process.exit(1); }
const sub = s => s
  .replace(/__SLUG__/g, slug)
  .replace(/__TITLE__/g, (a.title || slug).replace(/'/g, "\\'"))
  .replace(/__BRAND__/g, brand.slug)
  .replace(/__RATIOS__/g, ratios.map(r => "'" + r + "'").join(', '))
  .replace(/__FONT__/g, font)
  .replace(/__LOOKS__/g, looks.map(l => "'" + l + "'").join(', '))
  .replace(/__STYLE__/g, a.style || (looks[0] && LOOKS[looks[0]][0]) || (brand.defaults || {}).style || 'terminal')
  .replace(/__SCALE__/g, a.scale || 2)
  .replace(/__VARIANTS__/g, a.variants || (brand.defaults || {}).variants || 3);

for (const f of ['project.js', 'content.json', 'ideas.md']) {
  const out = path.join(dir, f);
  if (fs.existsSync(out) && !a.force) continue;
  fs.writeFileSync(out, sub(fs.readFileSync(path.join(ROOT, 'core/skeleton', f), 'utf8')));
}

console.log('created projects/' + slug + '\n');
console.log('  1. npm run ingest -- --project ' + slug + ' --input <file|url>   (or --text "…")');
console.log('  2. write ideas.md, pick the ones worth making        ← gate 1');
console.log('  3. write content.json                                ← gate 2');
console.log('  4. npm run review -- --project ' + slug);
