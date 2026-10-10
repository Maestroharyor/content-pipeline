#!/usr/bin/env node
/* Per-platform post copy + alt text, written from content.json and the brand's own limits.
   Markdown on purpose: this gets read and edited before anything is posted. */
const fs = require('fs'), path = require('path');
const { parse } = require('../renderer/args');
const { resolve } = require('../renderer/config');
const { ROOT } = require('../renderer/project');

/* Each platform's real ceiling, and the shape that actually performs there. */
const PLATFORMS = {
  instagram:           { label: 'Instagram',          cap: 2200, hashtags: 10, shape: 'Hook on line one. Short paragraphs. CTA. Hashtags below a separator.' },
  facebook:            { label: 'Facebook',           cap: 2200, hashtags: 3,  shape: 'Same body as Instagram, far fewer hashtags.' },
  linkedin:            { label: 'LinkedIn',           cap: 3000, hashtags: 3,  shape: 'Hook, line break, specifics, a question to close. No hashtag wall.' },
  x:                   { label: 'X',                  cap: 270,  hashtags: 0,  shape: 'One idea, under 270 characters. Thread only if the idea needs it.' },
  'youtube-community': { label: 'YouTube Community',  cap: 1200, hashtags: 2,  shape: 'Short. Poll-shaped when the content suits it.' },
  tiktok:              { label: 'TikTok',             cap: 2200, hashtags: 5,  shape: 'Hook first four words. Casual. Hashtags inline.' },
};

const a = parse(process.argv.slice(2), ['project', 'brand', 'platforms'], []);
const cfg = resolve({ project: a.project, brand: a.brand });
const brand = cfg.brand;
const wanted = (a.platforms ? String(a.platforms).split(',') : brand.platforms || ['instagram'])
  .map(s => s.trim()).filter(p => { if (!PLATFORMS[p]) console.error('skipping unknown platform ' + p); return PLATFORMS[p]; });

const manifestPath = path.join(cfg.projectDir, 'manifest.json');
const manifest = fs.existsSync(manifestPath) ? JSON.parse(fs.readFileSync(manifestPath, 'utf8')) : { renders: [] };
const strip = s => String(s || '').replace(/<\/?(em|code|b)>/g, '');
/* The count renders as a big numeral in the image, so in plain text it has to be put back on the front
   or the headline reads "reasons your Docker image is 1GB".
   Unless the headline already says it. Headlines are written as counted promises now — "6 frameworks,
   6 places to validate" — and blindly prefixing the count turned that into "6 6 frameworks". Put the
   number back only when the words do not already open with it. */
const headlineOf = idea => {
  const text = strip(idea.headline);
  if (!idea.count) return text;
  return new RegExp('^' + idea.count + '\\b').test(text.trim()) ? text : idea.count + ' ' + text;
};

const out = [];
out.push('# ' + (cfg.project.title || cfg.slug) + ' — post copy');
out.push('');
out.push('Brand: **' + brand.name + '** · voice: ' + (brand.voice || '—'));
out.push('');
out.push('> Drafted from `content.json`. Read it, cut it, then post. Character counts are the platform ceiling, not a target.');

for (const idea of cfg.spec.ideas) {
  const files = manifest.renders.filter(r => r.idea === idea.id && r.ok);
  out.push('', '---', '', '## ' + headlineOf(idea));
  if (files.length) {
    out.push('', '**Images**');
    for (const f of files) out.push('- `' + f.png + '` — ' + f.layout + ' · ' + f.ratio);
  }

  const points = (idea.items || []).map(i => {
    const k = Object.keys(i.fields || {});
    return '- ' + strip(i.title) + (i.sub ? ' (' + strip(i.sub) + ')' : '') + (k.length ? ': ' + strip(i.fields[k[0]]) : '');
  });

  out.push('', '**Alt text**');
  const alt = [headlineOf(idea), (idea.items || []).map(i => strip(i.title)).join(', '),
    idea.callout ? strip(idea.callout.text) : '']
    .filter(Boolean).map(s => s.replace(/[.\s]+$/, '')).join('. ') + '.';
  out.push('> ' + alt);

  for (const p of wanted) {
    const P = PLATFORMS[p];
    const tags = P.hashtags ? tagsFor(idea, brand, P.hashtags) : '';
    let body;
    if (p === 'x') {
      body = headlineOf(idea) + '\n\n' + points.slice(0, 3).map(l => l.replace(/^- /, '· ')).join('\n');
      if (body.length > P.cap) body = body.slice(0, P.cap - 1).replace(/\s\S*$/, '') + '…';
    } else if (p === 'linkedin') {
      body = headlineOf(idea) + '\n\n' + strip(idea.kicker || '') + '\n\n' + points.join('\n')
        + (idea.callout ? '\n\n' + strip(idea.callout.text) : '')
        + '\n\nWhich of these has caught you out?' + (tags ? '\n\n' + tags : '');
    } else {
      body = headlineOf(idea) + '\n\n' + strip(idea.kicker || '') + '\n\n' + points.join('\n')
        + (idea.callout ? '\n\n' + strip(idea.callout.text) : '')
        + '\n\n' + ctaFor(brand, p) + (tags ? '\n\n—\n' + tags : '');
    }
    const over = body.length > P.cap;
    out.push('', '### ' + P.label + '  ·  ' + body.length + '/' + P.cap + (over ? '  ⚠ OVER' : ''));
    out.push('_' + P.shape + '_', '', '```', body, '```');
  }
}

/* The caption is read on one network, so it names that network's handle. A brand's handle is not the
   same everywhere — lifetechfacts is @lifetechfacts on YouTube and @lifetechfactsofficial on Instagram
   and Facebook — so signing an Instagram caption with the first handle in the list sent people to an
   account that is not there. Fall back to the first only when the platform has no handle of its own. */
function ctaFor(b, platform) {
  const hs = b.handles || [];
  const net = String(platform || '').replace(/-.*$/, '');      // youtube-community → youtube
  const h = hs.find(x => (x.net || x.icon) === net) || hs[0];
  return (b.chrome && b.chrome.footerTitle ? b.chrome.footerTitle : 'Follow for more')
    + (h ? ' — ' + h.handle : '') + '.';
}
/* Only the topic, the brand and tags the spec declares. Item titles turn into unreadable slugs
   (#nodockerignore) that nobody searches for, so they are deliberately not used. */
function tagsFor(idea, b, n) {
  const seed = [idea.topic, b.slug].concat(idea.tags || []).filter(Boolean);
  const tags = [...new Set(seed.map(s => '#' + String(s).toLowerCase().replace(/[^a-z0-9]/g, '')))]
    .filter(t => t.length > 2);
  if (tags.length < n) tags.push('— add ' + (n - tags.length) + ' more in content.json → tags[]');
  return tags.slice(0, n + 1).join(' ');
}

const file = path.join(cfg.projectDir, 'copy.md');
fs.writeFileSync(file, out.join('\n') + '\n');
console.log('→ ' + path.relative(ROOT, file) + '  (' + cfg.spec.ideas.length + ' idea(s) × ' + wanted.length + ' platform(s))');
