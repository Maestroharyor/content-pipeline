#!/usr/bin/env node
/* No two projects published near each other may open on the same layout + style pair. The lead card
   is the one that scrolls past, and a repeated pair makes two posts look like the same post.

   The constraint is per wave, not per library: ten layouts times ten styles is a hundred pairs, but
   `statement` alone can only ever serve ten, and forty projects would exhaust it. Two `statement +
   eclipse` leads months apart on unrelated topics are not the failure this rule is for. Two of them
   in the same wave are. Cross-wave repeats are printed as information, not as failures. */
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..');
const WAVES = {
  'pilot + pre-existing': ['app-ux-01-queues', 'hot-takes-1', 'favorite-terminal', 'starlink-unboxing',
    'oltp-vs-olap', 'validation-layers', 'aws-forgotten'],
  '1 · app ux series': ['app-ux-02-optimistic-ui', 'app-ux-03-caching', 'app-ux-04-debounce-throttle',
    'app-ux-05-cursor-pagination', 'app-ux-06-rate-limiting', 'app-ux-07-n-plus-one',
    'app-ux-08-code-splitting', 'app-ux-09-idempotency', 'app-ux-10-realtime'],
  '2 · technical explainers': ['mcp-servers', 'queue-vs-stream', 'npm-supply-chain',
    'rag-vs-finetuning-vs-mcp', 'file-storage-cost', 'what-is-an-llm', 'why-tiktok-loads-instantly',
    'how-airplay-works', 'supabase-vs-firebase', 'least-privilege', 'aws-pricing-anxiety',
    'tech-stack-choice', 'monolith-vs-microservices', 'managed-vs-hosted-redis', 'seat-pricing-tax'],
  '3 · opinion': ['ai-hype-take', 'ai-only-coding-cost', 'ai-capability-rant', 'vibe-coding-vs-products',
    'no-solutions-only-tradeoffs', 'underrated-learning-advice', 'hot-takes-2', 'user-acquisition',
    'cancelling-chatgpt'],
  '4 · builds and tools': ['home-storage-server', 'plex-home-streaming', 'braandly-docs-build',
    'braandly-docs-choice', 'pr-kit', 'ai-design-workflow'],
  '5 · reviews and buying': ['mx-mechanical-review', 'temu-order', 'laptop-for-cs-students', 'google-ai-plus'],
};
/* What a set has to alternate is TONE: near-black, mid-tone and, since the light directions, light.
   Read straight out of core/style.js so a new style is counted the day it lands; the hardcoded map
   this replaced knew ten of twenty-seven styles and silently dropped the rest. core/style.js is a
   browser file, so its STYLES rows are read as text: `name: { ground: 'x', tone: 'y'`. */
const TONE = {};
for (const m of fs.readFileSync(path.join(ROOT, 'core/style.js'), 'utf8')
  .matchAll(/^\s+'?([a-z-]+)'?:\s*\{\s*ground:\s*'(\w+)',\s*tone:\s*'(\w+)'/gm)) TONE[m[1]] = m[3];

/* projects/<slug>/project.js is a browser file (`window.PROJECT = {...}`), so it is read as text
   rather than required. Only the style is needed here. */
function projectStyle(slug) {
  const f = path.join(ROOT, 'projects', slug, 'project.js');
  if (!fs.existsSync(f)) return null;
  const m = fs.readFileSync(f, 'utf8').match(/style:\s*'([a-z-]+)'/);
  return m ? m[1] : null;
}

function read(slug) {
  const f = path.join(ROOT, 'projects', slug, 'content.json');
  if (!fs.existsSync(f)) return null;
  try { return JSON.parse(fs.readFileSync(f, 'utf8')); } catch { return null; }
}

let fail = 0;
const everywhere = new Map();
for (const [wave, slugs] of Object.entries(WAVES)) {
  const seen = new Map();
  for (const slug of slugs) {
    const j = read(slug); if (!j) continue;
    const lead = (j.ideas || [])[0]; if (!lead || !lead.variants) continue;
    const pair = lead.variants[0] + ' + ' + (lead.style || '(default)');
    if (seen.has(pair)) { console.log('FAIL  same wave, same lead pair: ' + pair + '  ' + seen.get(pair) + ' / ' + slug); fail++; }
    else seen.set(pair, slug);
    (everywhere.get(pair) || everywhere.set(pair, []).get(pair)).push(wave + ':' + slug);
    /* every set should mix tone: two families with at least two cards each on a five-card set, one each
       on a short one. An idea with no `style` inherits the project default, which is a real style and
       counts: dropping it read aws-forgotten as a one-card set and failed a project that is balanced. */
    const g = j.ideas.map(i => TONE[i.style || projectStyle(slug)]).filter(Boolean);
    const per = { black: 0, mid: 0, light: 0 }; for (const t of g) per[t] = (per[t] || 0) + 1;
    const need = j.ideas.length >= 5 ? 2 : 1;
    if (Object.values(per).filter(n => n >= need).length < 2) {
      console.log('FAIL  ' + slug + ' tone: ' + per.black + ' near-black / ' + per.mid + ' mid-tone / ' + per.light
        + ' light (needs ' + need + ' in at least two families)'); fail++; }
  }
}
const cross = [...everywhere.entries()].filter(([, v]) => v.length > 1);
for (const [pair, where] of cross) console.log('note  reused across waves: ' + pair + '  ' + where.join(', '));
console.log(everywhere.size + ' distinct lead pairs, ' + cross.length + ' reused across waves, ' + fail + ' failure(s)');
process.exit(fail ? 1 : 0);
