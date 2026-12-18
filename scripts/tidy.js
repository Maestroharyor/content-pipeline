#!/usr/bin/env node
/* npm run tidy -- --project <slug> [--yes]
   npm run tidy -- --all [--older 30d] [--yes]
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
   --all runs the same rules over every project in projects/ (nested ones such as <slug>/social are not visited);
   --older skips any project touched (a render or a root file) more recently than that age: 30d, 2w, 12h.
   Dry run by default: lists what would go. --yes deletes. Rules in renderer/tidy.js. */
const fs = require('fs'), path = require('path');
const { resolve } = require('../renderer/config');
const { parseArgs } = require('../renderer/args');
const { listProjects, loadProject } = require('../renderer/project');
const { plan, lastActivity, parseAge, size, mb } = require('../renderer/tidy');

/* --yes, --all and --older are tidy's own flags: keep them out of the shared parser, which refuses flags it does not know */
const argv = process.argv.slice(2);
const yes = argv.includes('--yes'), all = argv.includes('--all');
const oi = argv.indexOf('--older');
const older = oi < 0 ? 0 : parseAge(argv[oi + 1]);
const rest = argv.filter((a, i) => a !== '--yes' && a !== '--all' && (oi < 0 || (i !== oi && i !== oi + 1)));

/* → { items, bytes } listed (and deleted with --yes) */
function tidy(dir, P, quiet) {
  const { keep, list } = plan(dir, P);
  if (!keep.size && !quiet) console.warn('  ! project.js has no source and no vo.json audio: root media are left alone');
  if (!list.length) { if (!quiet) console.log(`tidy ${P.slug}: nothing unused`); return { items: 0, bytes: 0 }; }
  let total = 0;
  if (quiet) console.log(P.slug);
  list.forEach(p => {
    const n = size(p); total += n;
    console.log(`  ${yes ? 'deleted' : 'would delete'}  ${path.relative(dir, p)}  (${mb(n)})`);
    if (yes) fs.rmSync(p, { recursive: true, force: true });
  });
  console.log(`${quiet ? '  =' : 'tidy ' + P.slug + ':'} ${list.length} item(s), ${mb(total)}${yes ? ' freed' : quiet ? '' : ' (dry run: --yes to delete)'}; kept ${[...keep].join(', ') || '(root media untouched)'}`);
  return { items: list.length, bytes: total };
}

if (!all) {
  if (older) throw new Error('--older goes with --all');
  const cfg = resolve(parseArgs(rest));
  tidy(cfg.projectDir, cfg.project, false);
  process.exit(0);
}

if (rest.length) throw new Error('--all takes only --older and --yes, not ' + rest.join(' '));
const now = Date.now();
let total = 0, n = 0, skipped = 0, failed = [];
for (const slug of listProjects()) {
  let dir, P;
  try { ({ dir, project: P } = loadProject(slug)); } catch (e) { failed.push(`${slug} (${e.message.split('\n')[0]})`); continue; }
  if (older && now - lastActivity(dir) < older) { skipped++; continue; }
  const t = tidy(dir, P, true);
  if (t.items) n++;
  total += t.bytes;
}
console.log(`\ntidy --all: ${n} project(s), ${mb(total)}${yes ? ' freed' : ' (dry run: --yes to delete)'}` +
  (older ? `; ${skipped} touched within ${argv[oi + 1]} left alone` : '') +
  (failed.length ? `\n  ! not loaded, left alone: ${failed.join(', ')}` : ''));
