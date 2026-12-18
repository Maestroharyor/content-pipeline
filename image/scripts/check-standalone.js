#!/usr/bin/env node
/* Every card is a standalone public post. The reader has watched nothing, seen no other card, and
   does not know a series exists or who spoke.

   This shipped wrong once across 41 projects because the skill told the author to do it: the eyebrow
   was documented as "a series marker (App performance #2)", and 129 strings referred to the person in
   the source video in the third person. Both are now failures, not style notes.

   It shipped wrong a second time in a quieter way. Phase 4 asked "does this point at something the
   reader cannot see?" and fixed that. It never asked "does this card say what it is about?", so 145
   headlines carried their subject in a 22px eyebrow that vanishes at thumbnail size and left the
   headline abstract — "How to make your app feel instant". Posted alone, nobody can tell what it is
   for. That is the `subject` warning below.

   Only `content.json` is scanned. `ideas.md` refers to the source video on purpose: it is the author's
   record of where the material came from, and that is the right place for it. */
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..');

/* Not posts. `gallery` is the layout fixture: it exists to draw one card per layout, so it is the one
   place a `quote` is still legitimate. Mirrors the guard in scripts/export-post.js. */
const FIXTURES = new Set(['gallery']);

/* Keys whose value never reaches the card: layout plumbing, not copy. Everything else is read by
   somebody, including the KEYS of `fields` — "What he does" printed as a label on three cards. */
const SKIP = new Set(['variants', 'ratios', 'style', 'icon', 'icons', 'mark', 'highlight', 'lang',
  'skin', 'kind', 'leftIsBad', 'invert', 'wide', 'cols', 'count', 'slide', 'slides']);

const RULES = [
  { id: 'speaker', why: 'names a third person the reader never met',
    re: /\b(he|him|his|himself|she|her|hers|herself|the speaker|the creator|the guy)\b/i },
  /* Narrow on purpose. "The video you are watching stalls first" is a card ABOUT video playback and
     "The unboxing is the easy part" is a card about unboxing: both read fine cold. Only phrases that
     can only mean the source artifact fail. */
  { id: 'source', why: 'points at the source video, or at itself',
    re: /\b((in|from) the video|the video (ends|says|shows|explains|tests|covers|makes)|this video|either video|make a video about|on camera|this card|link in bio|watch the full)\b/i },
  { id: 'series', why: 'marks an episode in a series the reader cannot see',
    re: /\b(part|episode|ep\.)\s*\d/i },
  /* Ordinary words, which is how these survived Phase 4. "What happened when the first approach did
     not work" names no speaker and no video, and still cannot be posted on its own: the definite
     article points at a setup that only exists on a sibling card. */
  { id: 'backref', why: 'depends on a card the reader has not seen',
    re: /\b(those (three|four|five|six|seven|eight|nine|ten)|two more|the caveat|back to the|as mentioned|as we covered|previous card|earlier card|what happened when|the first approach|the other approach|instead of picking|the other one|as covered above)\b/i },
];
/* `#3` only fails in an eyebrow. Elsewhere it is a CSS hex or an issue number. */
const EYEBROW_HASH = /#\s*\d/;
/* …and in a headline, where it is only legitimate on the lead card of a declared series. */
const HEADLINE_HASH = /#\s*\d/;

/* Walk every string under an idea, remembering the dotted path so a failure names the field to fix. */
function strings(node, at, out) {
  if (typeof node === 'string') { out.push([at, node]); return out; }
  if (Array.isArray(node)) { node.forEach((v, i) => strings(v, at + '[' + i + ']', out)); return out; }
  if (node && typeof node === 'object') {
    for (const [k, v] of Object.entries(node)) {
      if (SKIP.has(k)) continue;
      out.push([at + '.' + k + ' (label)', k]);   // a fields{} key prints beside its value
      strings(v, at + '.' + k, out);
    }
  }
  return out;
}

/* `--project <slug>`, the flag every other script in here takes, or bare slugs, or nothing for all. */
const argv = process.argv.slice(2);
const only = [];
for (let i = 0; i < argv.length; i++) {
  if (argv[i] === '--project') { if (argv[i + 1]) only.push(argv[++i]); }
  else if (!argv[i].startsWith('--')) only.push(argv[i]);
}
const slugs = (only.length ? only : fs.readdirSync(path.join(ROOT, 'projects')))
  .filter(s => fs.existsSync(path.join(ROOT, 'projects', s, 'content.json')));

/* The hook budget. A viewer decides in about 1.3 seconds and the headline is the only thing they
   read in that window; past roughly eight words, every extra word lowers the odds they read the
   first one. This is a WARNING, not a failure: headlines in the library already run longer and
   failing them all would turn the gate into noise. It prints so the budget is visible on every
   render and the worst offenders get tightened as they are touched. */
const HOOK_WORDS = 8;
/* Hooks the feed has stopped believing. From the 2026-10 design research (design-research.md, Hooks): they
   promise a reveal without naming the thing, and a dev audience scrolls past them on sight. A warning. */
const CLICHE = /\b(hot take|unpopular opinion|nobody talks about|most devs don'?t know|this changed everything|game[- ]changer|you won'?t believe)\b|\b(agree|thoughts)\?\s*$|🚨/i;
const cliches = [];
const plain = h => String(h || '').replace(/<[^>]+>/g, '');
const words = h => plain(h).trim().split(/\s+/).filter(Boolean).length;

/* Does the headline name what the card is about, or does it lean on the eyebrow to say it?

   Scoped to `eyebrow` on purpose, and not to `topic`. `topic` is the category in the header lockup
   ("React", "UX", "Request flow") and a headline has no business repeating it: measured against it,
   this warned on 145 cards, most of them concrete ones like "Optimistic updates in TanStack Query".
   An `eyebrow` is different — it is a label the author wrote for this one card, directly above the
   headline, and it existing means the subject was put there instead of in the headline. That is the
   defect, and it is the only thing worth flagging automatically. Whether a headline is CONCRETE is
   read by eye; no keyword test gets it right. */
const STOP = new Set(['the', 'a', 'an', 'and', 'or', 'of', 'to', 'in', 'for', 'on', 'your', 'you', 'it',
  'is', 'are', 'what', 'how', 'that', 'this', 'be', 'with', 'at', 'by', 'one', 'two', 'three', 'four',
  'five', 'six', 'not', 'no', 'never', 'always', 'every', 'most', 'more', 'when', 'which', 'why',
  'does', 'do', 'its', 'has', 'have', 'can', 'will', 'from', 'than', 'into', 'out', 'up', 'off', 'all',
  'own', 'real']);
const terms = s => plain(s).toLowerCase().replace(/[^a-z0-9 ]/g, ' ').split(/\s+/).filter(Boolean);
function namesSubject(idea) {
  const subject = [...new Set(terms(idea.eyebrow).filter(w => !STOP.has(w)))];
  if (!subject.length) return true;                    // no eyebrow, nothing to be hiding behind
  const head = [...new Set(terms(idea.headline))];
  /* Stem at four characters so cache/caching, debounce/debouncing and query/queries all match. */
  const stem = w => (w.length >= 5 ? w.slice(0, 4) : w);
  return subject.some(w => head.some(h => h === w || (h.length >= 4 && h.startsWith(stem(w)))));
}

let fail = 0, scanned = 0, longHeads = [], vague = [];
for (const slug of slugs) {
  let spec;
  try { spec = JSON.parse(fs.readFileSync(path.join(ROOT, 'projects', slug, 'content.json'), 'utf8')); }
  catch { console.log('SKIP  ' + slug + '  (content.json is not valid JSON)'); continue; }
  scanned++;
  const hits = [];
  const fixture = FIXTURES.has(slug);

  /* A declared run: { "series": { "name": "Improve app performance", "n": 2 } }. The marker is data,
     so the lead headline and the ledger cannot drift apart, and so this check knows which single card
     is allowed to carry a number. */
  const series = spec.series;
  if (series && !fixture) {
    const lead = (spec.ideas || [])[0];
    const h = plain(lead && lead.headline);
    if (!series.name || !series.n)
      hits.push(['series', JSON.stringify(series), 'series', 'a series declares both a name and an n']);
    else if (!h.toLowerCase().includes(String(series.name).toLowerCase()) || !h.includes('#' + series.n))
      hits.push(['ideas[0].headline', h, 'series',
        'the lead card of a declared series states where it belongs: "' + series.name + ' #' + series.n + ': …"']);
  }

  (spec.ideas || []).forEach((idea, i) => {
    const where = 'ideas[' + i + ']' + (idea.id ? ' ' + idea.id : '');

    /* A pulled sentence with an attribution teaches nothing and cannot be saved. 26 of them shipped,
       one in almost every project, and they were the cards that most obviously read as an offcut of
       something longer. The layout survives for the gallery fixture; it is not a post. */
    if (!fixture && (idea.variants || []).includes('quote'))
      hits.push([where + '.variants', 'quote', 'quote',
        'a quote card carries no lesson — make the point as a card that teaches it']);

    const n = words(idea.headline);
    if (n > HOOK_WORDS) longHeads.push({ slug, id: idea.id, n, text: idea.headline });
    for (const k of ['headline', 'kicker']) if (CLICHE.test(plain(idea[k])))
      cliches.push({ slug, id: idea.id, text: plain(idea[k]) });
    if (!fixture && idea.headline && !namesSubject(idea))
      vague.push({ slug, id: idea.id, topic: idea.eyebrow, text: idea.headline });

    if (idea.eyebrow && EYEBROW_HASH.test(idea.eyebrow))
      hits.push([where + '.eyebrow', idea.eyebrow, 'series', 'an eyebrow is a topic, never a number in a run']);
    /* Only ideas[0] of a declared series may say "#2". Anywhere else it is the old series marker
       coming back, which is the thing that made a set unpostable one card at a time. */
    if (!fixture && idea.headline && HEADLINE_HASH.test(plain(idea.headline)) && !(series && i === 0))
      hits.push([where + '.headline', plain(idea.headline), 'series',
        series ? 'only the lead card of a series carries the number'
               : 'this project declares no series, so nothing here is episode anything']);

    for (const [at, s] of strings(idea, where, []))
      for (const r of RULES) { const m = s.match(r.re); if (m) hits.push([at, s, r.id, r.why + ': "' + m[0] + '"']); }
  });
  if (!hits.length) continue;
  fail += hits.length;
  console.log('\nFAIL  ' + slug + '  (' + hits.length + ')');
  for (const [at, s, id, why] of hits)
    console.log('  ' + id.padEnd(8) + at + '\n           ' + JSON.stringify(s.length > 110 ? s.slice(0, 110) + '…' : s) + '\n           ' + why);
}

if (longHeads.length) {
  longHeads.sort((a, b) => b.n - a.n);
  const over10 = longHeads.filter(h => h.n > 10);
  console.log('\nWARN  ' + longHeads.length + ' headline(s) over the ' + HOOK_WORDS + '-word hook budget'
    + (over10.length ? ', ' + over10.length + ' of them over 10' : ''));
  for (const h of longHeads.slice(0, 12))
    console.log('  ' + String(h.n).padStart(2) + 'w  ' + h.slug + ' · ' + h.id
      + '\n        ' + plain(h.text));
  if (longHeads.length > 12) console.log('  … and ' + (longHeads.length - 12) + ' more');
}

if (cliches.length) {
  console.log('\nWARN  ' + cliches.length + ' hook(s) on the overused list: name the thing instead of promising a reveal');
  for (const h of cliches) console.log('  ' + h.slug + ' · ' + h.id + '\n        ' + h.text);
}

if (vague.length) {
  console.log('\nWARN  ' + vague.length + ' headline(s) leave their subject in the eyebrow');
  for (const v of vague.slice(0, 12))
    console.log('  ' + v.slug + ' · ' + v.id + '  [' + v.topic + ']\n        ' + plain(v.text));
  if (vague.length > 12) console.log('  … and ' + (vague.length - 12) + ' more');
}

console.log('\nchecked · ' + scanned + ' project(s) · ' + fail + ' failure(s)');
if (fail) {
  console.log('\nEvery card is read by someone who watched nothing and saw no other card.');
  console.log('State the claim as ours, name the subject in the headline, and make the eyebrow a topic.');
}
process.exit(fail ? 1 : 0);
