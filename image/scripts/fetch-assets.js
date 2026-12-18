#!/usr/bin/env node
/* Fill assets/icons/ from official sources. Idempotent: an icon already on disk is never re-fetched.
   Every download is recorded in assets/SOURCES.md, so provenance is checkable. */
const fs = require('fs'), path = require('path');
const { execFileSync } = require('child_process');
const { parse } = require('../renderer/args');
const { ROOT, loadProject } = require('../renderer/project');
const { fetchText, fetchBinary, findLinks } = require('../renderer/fetch');

const ICONS = path.join(ROOT, 'assets/icons');
/* The vendor page, not the file. AWS rotates the package URL (a hardcoded one from Q1 2024 now
   returns 403), so the current link is read off the official page at fetch time. */
const AWS_ICONS_PAGE = 'https://aws.amazon.com/architecture/icons/';
const AWS_ZIP = path.join(ROOT, '..', 'assets/.cache/aws-icons.zip');   // one cached zip for both pipelines, at the repo root

const a = parse(process.argv.slice(2), ['project', 'aws', 'brands', 'lucide', 'url'], ['list', 'force']);
const sources = [];

/* ---- simple-icons: rendered straight from the npm package, no network ---- */
function fetchBrands(names) {
  let si;
  try { si = require('simple-icons'); }
  catch { console.error('simple-icons is not installed — run npm install'); process.exit(1); }
  const dir = path.join(ICONS, 'brands');
  fs.mkdirSync(dir, { recursive: true });
  for (const name of names) {
    const file = path.join(dir, name + '.svg');
    if (fs.existsSync(file) && !a.force) { console.log('have   brands/' + name + '.svg'); continue; }
    if (name === 'linkedin') {                       // simple-icons does not ship LinkedIn's mark
      console.log('skip   brands/linkedin.svg — rendered as a typographic "in" tile instead');
      continue;
    }
    const key = 'si' + name.replace(/(^|[-_])(\w)/g, (_, __, c) => c.toUpperCase());
    const icon = si[key] || si.Get && si.Get(name);
    if (!icon) { console.error('miss   ' + name + ' — not in simple-icons'); continue; }
    fs.writeFileSync(file, '<svg role="img" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg"><path d="'
      + icon.path + '"/></svg>\n');
    console.log('fetch  brands/' + name + '.svg');
    sources.push(['brands/' + name + '.svg', 'simple-icons npm package (' + icon.title + ')', icon.source || 'https://simpleicons.org']);
  }
}

/* ---- Lucide: the generic glyphs ----
   Not every row names a product. "Signup", "Fintech" and "Answer time" are ideas, and the rule that a
   mark must BE the thing the item names leaves those rows bare — which costs a dense card most of what
   makes it readable. A lucide glyph is not a trademark, so a cart beside "E-commerce" means e-commerce
   and breaks nothing. Fetched one file at a time rather than vendoring the package: the repo needs
   about twenty of the fifteen hundred. */
const LUCIDE_CDN = 'https://cdn.jsdelivr.net/npm/lucide-static/icons/';
async function fetchLucide(names) {
  const dir = path.join(ICONS, 'lucide');
  fs.mkdirSync(dir, { recursive: true });
  for (const name of names) {
    const file = path.join(dir, name + '.svg');
    if (fs.existsSync(file) && !a.force) { console.log('have   lucide/' + name + '.svg'); continue; }
    const url = LUCIDE_CDN + name + '.svg';
    let svg;
    try { svg = await fetchText(url); }
    catch (e) { console.error('miss   ' + name + ' — ' + e.message); continue; }
    if (!/<svg[\s>]/i.test(svg)) { console.error('miss   ' + name + ' — no such lucide icon'); continue; }
    fs.writeFileSync(file, svg.trim() + '\n');
    console.log('fetch  lucide/' + name + '.svg');
    sources.push(['lucide/' + name + '.svg', 'Lucide (ISC), via jsDelivr', url]);
  }
}

/* ---- AWS Architecture Icons: one zip, cached, unpacked on demand ---- */
let awsZipUrl = AWS_ICONS_PAGE;
async function fetchAws(names) {
  const dir = path.join(ICONS, 'aws');
  fs.mkdirSync(dir, { recursive: true });
  const need = names.filter(n => a.force || !fs.existsSync(path.join(dir, n + '.svg')));
  names.filter(n => !need.includes(n)).forEach(n => console.log('have   aws/' + n + '.svg'));
  if (!need.length) return;

  if (!fs.existsSync(AWS_ZIP)) {
    fs.mkdirSync(path.dirname(AWS_ZIP), { recursive: true });
    console.log('resolving the AWS Architecture Icons package from ' + AWS_ICONS_PAGE + '…');
    const links = await findLinks(AWS_ICONS_PAGE, /Icon-package[^/]*\.zip$/i);
    if (!links.length) throw new Error('no icon package link on ' + AWS_ICONS_PAGE + ' — the page changed');
    console.log('downloading ' + path.basename(links[0]) + ' (one time)…');
    fs.writeFileSync(AWS_ZIP, await fetchBinary(links[0], AWS_ICONS_PAGE));
    awsZipUrl = links[0];
  }
  const listing = execFileSync('unzip', ['-Z1', AWS_ZIP]).toString().split('\n');
  for (const n of need) {
    const want = n.replace(/-/g, '[-_ ]?');
    const re = new RegExp('(Arch|Res)[^/]*' + want + '[^/]*_(48|64)\\.svg$', 'i');
    const hit = listing.find(f => re.test(f));
    if (!hit) { console.error('miss   aws/' + n + ' — no match in the icon package'); continue; }
    const svg = execFileSync('unzip', ['-p', AWS_ZIP, hit]).toString();
    fs.writeFileSync(path.join(dir, n + '.svg'), svg);
    console.log('fetch  aws/' + n + '.svg  ← ' + path.basename(hit));
    sources.push(['aws/' + n + '.svg', 'AWS Architecture Icons — ' + path.basename(hit), awsZipUrl]);
  }
}

/* ---- any other official mark: fetched from a URL through the browser ----
   simple-icons has removed whole vendors on trademark request (Amazon, Microsoft, Tableau and
   others are simply not in the package any more), so a mark the pipeline legitimately needs to
   name a product has to come from the vendor or its trademark record. Pass it explicitly:
     npm run assets -- --url tableau=https://…/tableau.svg
   An explicit URL, never a search: a guessed logo is worse than no logo. */
async function fetchUrls(pairs) {
  const dir = path.join(ICONS, 'brands');
  fs.mkdirSync(dir, { recursive: true });
  for (const pair of pairs) {
    const i = pair.indexOf('=');
    if (i < 0) { console.error('miss   ' + pair + ' — expected <name>=<url>'); continue; }
    const name = pair.slice(0, i).trim(), url = pair.slice(i + 1).trim();
    const file = path.join(dir, name + '.svg');
    if (fs.existsSync(file) && !a.force) { console.log('have   brands/' + name + '.svg'); continue; }
    let svg;
    try { svg = await fetchText(url); }
    catch (e) { console.error('miss   ' + name + ' — ' + e.message); continue; }
    if (!/<svg[\s>]/i.test(svg)) { console.error('miss   ' + name + ' — not an SVG (' + svg.slice(0, 40).replace(/\s+/g, ' ') + '…)'); continue; }
    fs.writeFileSync(file, svg.trim() + '\n');
    console.log('fetch  brands/' + name + '.svg  ' + Math.round(svg.length / 1024) + 'kB');
    sources.push(['brands/' + name + '.svg', 'fetched via headless Chrome from the URL given', url]);
  }
}

/* ---- the official colour of every brand mark ----
   simple-icons carries each mark's brand hex alongside its path. The SVGs on disk are stripped to
   currentColor so a tile can tint them, which is right for a glyph but wrong for a logo: it renders
   PostgreSQL, Snowflake, Laravel and Django as the same flat blue and the reader recognises none of
   them. The hex is recorded here, beside the icons rather than inside them, so the SVG stays a
   tintable glyph and the layout decides whether to use the brand colour.

   The whole directory is rescanned, not just what was fetched this run — an icon pulled down before
   this file existed still needs its colour. A mark simple-icons does not ship (our own, or one pulled
   with --url after a trademark removal) has no entry, and the tile falls back to the brand tint. */
// the most frequent fill in an SVG that is neither near-black nor near-white, as #RRGGBB; null when there is none
function ownHex(svg) {
  const counts = {};
  for (const m of svg.matchAll(/fill(?:=\"|:\s*)#([0-9a-fA-F]{6}|[0-9a-fA-F]{3})\b/g)) {
    let h = m[1].toUpperCase(); if (h.length === 3) h = h.split('').map(c => c + c).join('');
    const [r, g, b] = [0, 2, 4].map(i => parseInt(h.slice(i, i + 2), 16)), mx = Math.max(r, g, b), mn = Math.min(r, g, b);
    if (mx < 40 || mn > 215 || mx - mn < 30) continue;
    counts[h] = (counts[h] || 0) + 1;
  }
  const best = Object.entries(counts).sort((a, b) => b[1] - a[1])[0];
  if (best) return '#' + best[0];
  // a monochrome mark (black, or a dark tile): its most-used fill of any kind is still its colour
  const any = [...svg.matchAll(/fill(?:=\"|:\s*)#([0-9a-fA-F]{6})\b/g)].map(m => m[1].toUpperCase());
  const top = Object.entries(any.reduce((o, h) => (o[h] = (o[h] || 0) + 1, o), {})).sort((a, b) => b[1] - a[1])[0];
  return top ? '#' + top[0] : null;
}
function writeBrandColors() {
  let si;
  try { si = require('simple-icons'); } catch { return; }
  const dir = path.join(ICONS, 'brands');
  if (!fs.existsSync(dir)) return;
  const out = {}, missing = [];
  for (const f of fs.readdirSync(dir).filter(f => f.endsWith('.svg')).sort()) {
    const name = f.replace(/\.svg$/, '');
    const key = 'si' + name.replace(/(^|[-_])(\w)/g, (_, __, c) => c.toUpperCase());
    const icon = si[key] || (si.Get && si.Get(name));
    if (icon && icon.hex) { out[name] = '#' + String(icon.hex).toUpperCase(); continue; }
    /* not in simple-icons (a mark pulled with --url): its own most-used saturated fill is its colour */
    const own = ownHex(fs.readFileSync(path.join(dir, f), 'utf8'));
    if (own) out[name] = own; else missing.push(name);
  }
  fs.writeFileSync(path.join(dir, 'colors.json'), JSON.stringify(out, null, 2) + '\n');
  console.log('colour ' + Object.keys(out).length + ' brand marks → brands/colors.json'
    + (missing.length ? '  (no hex: ' + missing.join(' ') + ')' : ''));
}

function writeSources() {
  if (!sources.length) return;
  const file = path.join(ROOT, 'assets/SOURCES.md');
  const head = '# Asset sources\n\nEvery bundled icon and font, and where it came from.\n'
    + '\n| File | Source | URL |\n|---|---|---|\n';
  const existing = fs.existsSync(file) ? fs.readFileSync(file, 'utf8') : head;
  const rows = sources.filter(([f]) => !existing.includes('| `' + f + '`'))
    .map(([f, s, u]) => '| `' + f + '` | ' + s + ' | ' + u + ' |').join('\n');
  if (rows) fs.writeFileSync(file, existing.trimEnd() + '\n' + rows + '\n');
}

if (a.list) {
  for (const set of ['aws', 'brands', 'lucide']) {
    const dir = path.join(ICONS, set);
    const have = fs.existsSync(dir) ? fs.readdirSync(dir).filter(f => f.endsWith('.svg')).map(f => f.replace(/\.svg$/, '')) : [];
    console.log(set.padEnd(8) + have.length + '  ' + have.join(' '));
  }
  process.exit(0);
}

let aws = a.aws ? String(a.aws).split(',') : [];
let brands = a.brands ? String(a.brands).split(',') : [];
let lucide = a.lucide ? String(a.lucide).split(',') : [];
if (a.project) {
  const { project } = loadProject(a.project);
  aws = aws.concat((project.assets || {}).aws || []);
  brands = brands.concat((project.assets || {}).brands || []);
  lucide = lucide.concat((project.assets || {}).lucide || []);
}
const urls = a.url ? String(a.url).split(',') : [];
if (!aws.length && !brands.length && !lucide.length && !urls.length) {
  console.log('nothing requested. Use --project <slug> (reads project.js → assets), --aws ec2,rds,');
  console.log('--brands docker,python, --lucide database,timer, or --url tableau=https://…/logo.svg');
  console.log('for a mark simple-icons dropped. `--list` shows what is already bundled.');
  process.exit(0);
}
(async () => {
  if (brands.length) fetchBrands(brands.map(s => s.trim()));
  if (lucide.length) await fetchLucide(lucide.map(s => s.trim()));
  if (urls.length) await fetchUrls(urls.map(s => s.trim()));
  if (aws.length) await fetchAws(aws.map(s => s.trim()));
  /* After the fetches, not before. Rescanning the directory first meant a mark downloaded in this
     very run had no recorded colour until somebody happened to run the command again — so the first
     render of every new project drew its new logos in the flat brand tint, which is the exact bug
     the sidecar exists to prevent. */
  writeBrandColors();
  writeSources();
})().catch(e => { console.error(String(e && e.message || e)); process.exit(1); });
