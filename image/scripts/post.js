#!/usr/bin/env node
/* Prepare a SocialPilot draft payload. This script never sends anything: a Node process cannot call
   the SocialPilot MCP tools, and more importantly the decision to put something in front of an
   audience should not be a side effect of a build step.

   It resolves the brand's connected accounts, pairs each with the right copy block and image, and
   writes post-payload.json. The /new-image skill (step 5) reads that file and makes the MCP calls.

   npm run post -- --project <slug> [--platforms instagram,x] [--layout quad-grid] [--ratio 4:5] */
const fs = require('fs'), path = require('path');
const { parse } = require('../renderer/args');
const { resolve } = require('../renderer/config');
const { ROOT } = require('../renderer/project');

const a = parse(process.argv.slice(2), ['project', 'brand', 'platforms', 'layout', 'ratio', 'idea', 'image-base'], ['quiet']);
const cfg = resolve({ project: a.project, brand: a.brand });
const brand = cfg.brand;
/* The rendered PNGs carry the project's brand chrome — its logo, its handles in the footer. Posting
   them from a different brand's accounts publishes one brand's artwork under another's name. */
if (a.brand && a.brand !== cfg.project.brand) {
  console.error('Refusing to post: projects/' + cfg.slug + ' was rendered for brand "' + cfg.project.brand
    + '", but --brand is "' + a.brand + '".');
  console.error('Those images show ' + cfg.project.brand + "'s logo and handles in the footer.");
  console.error('Re-render the project for ' + a.brand + ', or drop --brand to post as ' + cfg.project.brand + '.');
  process.exit(1);
}

const sp = brand.socialpilot || {};
const accounts = sp.accounts || [];

if (!accounts.length) {
  console.error('No SocialPilot account is mapped for brand "' + brand.slug + '".');
  console.error(sp.note || 'Add brands/' + brand.slug + '/brand.json → socialpilot.accounts with loginIds from SocialPilot.');
  process.exit(1);
}

const manifestPath = path.join(cfg.projectDir, 'manifest.json');
if (!fs.existsSync(manifestPath)) { console.error('no manifest.json — run `npm run render` first'); process.exit(1); }
const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));

const copyPath = path.join(cfg.projectDir, 'copy.md');
if (!fs.existsSync(copyPath)) { console.error('no copy.md — run `npm run copy` first'); process.exit(1); }
const copyMd = fs.readFileSync(copyPath, 'utf8');

/* Pull each platform's block back out of copy.md, so what gets posted is the text that was reviewed,
   not a second generation of it. */
function blocksFor(headline) {
  const section = copyMd.split(/^## /m).find(s => s.startsWith(headline));
  if (!section) return {};
  const out = {};
  for (const m of section.matchAll(/^### (.+?)\s+·\s+(\d+)\/(\d+)(.*)\n(?:_.*_\n)?\n```\n([\s\S]*?)\n```/gm)) {
    out[m[1].trim().toLowerCase()] = { text: m[5], len: +m[2], cap: +m[3], over: /OVER/.test(m[4]) };
  }
  return out;
}
const LABEL = { instagram: 'instagram', facebook: 'facebook', linkedin: 'linkedin', x: 'x',
  tiktok: 'tiktok', 'youtube-community': 'youtube community' };

const wanted = a.platforms ? String(a.platforms).split(',').map(s => s.trim()) : null;
const picked = accounts.filter(acc => !wanted || wanted.includes(acc.platform));
if (!picked.length) { console.error('no account matches --platforms ' + a.platforms); process.exit(1); }

const strip = s => String(s || '').replace(/<\/?(em|code)>/g, '');
const drafts = [];
const problems = [];

for (const idea of cfg.spec.ideas) {
  if (a.idea && idea.id !== a.idea) continue;
  const headline = (idea.count ? idea.count + ' ' : '') + strip(idea.headline);
  const blocks = blocksFor(headline);

  let renders = manifest.renders.filter(r => r.ok && r.idea === idea.id);
  if (a.layout) renders = renders.filter(r => r.layout === a.layout);
  if (a.ratio) renders = renders.filter(r => r.ratio === a.ratio);
  if (!renders.length) { problems.push(idea.id + ': no rendered image matches'); continue; }
  // one image per draft: the widest-reach ratio unless told otherwise
  const pick = renders.find(r => r.ratio === '4:5') || renders[0];

  for (const acc of picked) {
    const block = blocks[LABEL[acc.platform]] || blocks[acc.platform];
    if (!block) { problems.push(idea.id + ' / ' + acc.platform + ': no copy block in copy.md (add it with `npm run copy -- --platforms ' + acc.platform + '`)'); continue; }
    if (block.over) problems.push(idea.id + ' / ' + acc.platform + ': copy is ' + block.len + '/' + block.cap + ' — over the limit');
    drafts.push({
      idea: idea.id, platform: acc.platform, account: acc.account, loginId: acc.loginId,
      text: block.text, chars: block.len, cap: block.cap,
      image: pick.png, imageAbs: path.join(ROOT, pick.png),
      imageUrl: a['image-base'] ? String(a['image-base']).replace(/\/$/, '') + '/' + path.basename(pick.png) : null,
      layout: pick.layout, ratio: pick.ratio,
      alt: headline,
    });
  }
}

const payload = {
  project: cfg.slug, brand: brand.slug,
  generated: new Date().toISOString(),
  mode: 'draft',
  /* SocialPilot's image drafts take URLs, not local files. Without a public URL the skill creates a
     text draft and tells the user which PNG to attach by hand. */
  imagesAreHosted: drafts.every(d => d.imageUrl),
  drafts,
  problems,
};
const out = path.join(cfg.projectDir, 'post-payload.json');
fs.writeFileSync(out, JSON.stringify(payload, null, 2) + '\n');

console.log('brand: ' + brand.name + '  ·  ' + drafts.length + ' draft(s), none sent\n');
for (const d of drafts) {
  console.log('  ' + d.platform.padEnd(10) + d.account.padEnd(28)
    + d.chars + '/' + d.cap + '  ' + d.layout + ' ' + d.ratio);
}
if (problems.length) {
  console.log('\nproblems:');
  for (const p of problems) console.log('  - ' + p);
}
if (!payload.imagesAreHosted) {
  console.log('\nThe images are local files. SocialPilot drafts take image URLs, so either:');
  console.log('  · pass --image-base <public-url-prefix> if you host them, or');
  console.log('  · let the skill create text drafts and attach the PNGs in SocialPilot by hand.');
}
console.log('\n→ ' + path.relative(ROOT, out));
console.log('Nothing has been sent. Run /new-image --post to create the drafts, or send them yourself.');
