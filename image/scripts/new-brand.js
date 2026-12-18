#!/usr/bin/env node
/* Scaffold brands/<slug>/ so a fourth account is a config file, not a code change. */
const fs = require('fs'), path = require('path');
const { parse } = require('../renderer/args');
const { ROOT } = require('../renderer/project');

const a = parse(process.argv.slice(2), ['slug', 'name', 'tagline', 'brand-color', 'handles'], ['force']);
if (!a.slug || !a.name) { console.error('--slug and --name are required'); process.exit(1); }
const dir = path.join(ROOT, 'brands', a.slug);
if (fs.existsSync(dir) && !a.force) { console.error('brands/' + a.slug + ' exists (use --force)'); process.exit(1); }
fs.mkdirSync(path.join(dir, 'assets'), { recursive: true });

const accent = a['brand-color'] || '#3B5A9B';
const handles = (a.handles ? String(a.handles).split(',') : ['instagram:@' + a.slug, 'x:@' + a.slug])
  .map(h => { const [net, handle] = h.split(':'); return { net: net.trim(), icon: net.trim(), handle: (handle || '').trim() }; });

fs.writeFileSync(path.join(dir, 'brand.json'), JSON.stringify({
  slug: a.slug, name: a.name,
  tagline: a.tagline || '', footerTagline: '',
  mark: 'assets/mark.svg',
  tokens: { brand: accent, page: '#F4F6FA', card: '#FFFFFF', ink: '#121826', ink2: '#5A6780', ink3: '#98A2B8',
    accent, ok: '#1E7F4F', line: '#E5E9F0', warnInk: '#9A5B00', warnBg: '#FFF8ED', warnDot: '#F0A020',
    band: accent, bandInk: '#FFFFFF' },
  fonts: { display: 'ID', body: 'Inter', mono: 'JB' },
  handles,
  chrome: { footerTitle: 'Follow for more' },
  defaults: { ratios: ['4:5'], variants: 3, style: 'terminal' },
  platforms: handles.map(h => h.net),
  voice: '',
  TODO: 'Drop a square SVG mark at brands/' + a.slug + '/assets/mark.svg and set the real tokens, tagline and voice.',
}, null, 2) + '\n');

console.log('created brands/' + a.slug + '/brand.json');
console.log('next: add assets/mark.svg, then fill tokens, tagline and voice.');
