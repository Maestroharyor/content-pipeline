#!/usr/bin/env node
/* npm run tidy -- --project <slug> [--yes]
   Deletes a project's unused resources and clips (house rule "Delete what is no longer used", sql-injection-xss 2026-11-28:
   "always delete unused resources and clips ... we have aroll, aroll-graded, aroll-graded-cleaned. Only leave the final one").
   Removed:
     - footage and audio at the project root that the project no longer reads: every .mp4/.mov/.m4a/.wav except
       PROJECT.source and the voiceover vo.json names (the raw, the cut, the graded copy once a cleaner one is the source)
     - every preview video in renders/previews/ except the newest one (older drafts, other looks, option clips)
     - option/review clip folders whose pick is made: renders/bg-options, renders/looks*, renders/grade/review,
       renders/pace-review
     - frame caches of finished steps: frames/roughcut, frames/pace
   Kept: PNG stills of reviews (contact sheets, posters, before-after), timelines, cue sheets, code, the master.
   Dry run by default: lists what would go. --yes deletes. */
const fs = require('fs'), path = require('path');
const { resolve } = require('../renderer/config');
const { parseArgs } = require('../renderer/args');

/* --yes is tidy's own flag: keep it out of the shared parser, which refuses flags it does not know */
const yes = process.argv.includes('--yes');
const args = parseArgs(process.argv.slice(2).filter(a => a !== '--yes'));
const cfg = resolve(args);
const dir = cfg.projectDir, P = cfg.project;

const exists = p => fs.existsSync(p);
const size = p => { try { const s = fs.statSync(p); if (!s.isDirectory()) return s.size; return fs.readdirSync(p).reduce((n, f) => n + size(path.join(p, f)), 0); } catch { return 0; } };
const mb = n => (n / 1048576).toFixed(n > 1048576 * 100 ? 0 : 1) + ' MB';

const keep = new Set([P.source && path.basename(P.source)].filter(Boolean));
// npm run pauses rebuilds the paused A-roll and voice from these on every re-run (ci-cd-pipeline 2026-12-03: tidy would have
// deleted aroll-graded-clean.mp4, the only copy without the holds), so they stay while project.js has a pauses block
if (P.pauses && P.pauses.from) { keep.add(path.basename(P.pauses.from)); keep.add('vo-unpaused.wav'); keep.add('vo-unpaused.json'); }
try { const vo = JSON.parse(fs.readFileSync(path.join(dir, 'vo.json'), 'utf8')); if (vo.audio) keep.add(path.basename(vo.audio)); } catch { /* no voiceover */ }
const doomed = [];
const MEDIA = /\.(mp4|mov|m4a|wav)$/i;
fs.readdirSync(dir).filter(f => MEDIA.test(f) && !keep.has(f)).forEach(f => doomed.push(path.join(dir, f)));

const pv = path.join(dir, 'renders/previews');
if (exists(pv)) {
  const vids = fs.readdirSync(pv).filter(f => /\.(mp4|mov|webm)$/i.test(f)).map(f => ({ f: path.join(pv, f), t: fs.statSync(path.join(pv, f)).mtimeMs })).sort((a, b) => b.t - a.t);
  vids.slice(1).forEach(v => doomed.push(v.f));
}
const rd = path.join(dir, 'renders');
if (exists(rd)) fs.readdirSync(rd).filter(f => /^(bg-options|looks.*|pace-review)$/.test(f)).forEach(f => doomed.push(path.join(rd, f)));
['renders/grade/review', 'frames/roughcut', 'frames/pace'].map(p => path.join(dir, p)).filter(exists).forEach(p => doomed.push(p));

if (!keep.size) console.warn('  ! project.js has no source and no vo.json audio: root media are left alone');
const list = keep.size ? doomed : doomed.filter(p => !MEDIA.test(p) || path.dirname(p) !== dir);
if (!list.length) { console.log(`tidy ${cfg.slug}: nothing unused`); process.exit(0); }
let total = 0;
list.forEach(p => { const n = size(p); total += n; console.log(`  ${yes ? 'deleted' : 'would delete'}  ${path.relative(dir, p)}  (${mb(n)})`); if (yes) fs.rmSync(p, { recursive: true, force: true }); });
console.log(`tidy ${cfg.slug}: ${list.length} item(s), ${mb(total)}${yes ? ' freed' : ' (dry run: --yes to delete)'}; kept ${[...keep].join(', ')}`);
