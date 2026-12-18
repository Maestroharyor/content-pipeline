#!/usr/bin/env node
/* Posting-size copies of a project's cards.

   The masters in out/design/ are 2160x2700 (scale 2). Everything downstream shrinks them again:
   SocialPilot caps Instagram at 1440px wide and Instagram resamples once more to about 1080px.
   Two uncontrolled resamples of fine type is how a code card goes soft, so the reduction happens
   here instead, once, at an exact 2:1 with Lanczos.

   Output goes OUTSIDE the project, into the delivery folder that already holds each slug's cards:
   ~/Downloads/lifetechfacts-posts/<slug>/post-1080/. That keeps out/ at exactly two folders, and
   keeps these files out of contact-sheet.js, which walks out/ recursively and would otherwise tile
   every card twice.

   Not a second render at --scale 1: batch.js names files <idea>--<layout>--<ratio>.png with no
   scale token, so a second pass would overwrite the master and its manifest entry. */
const fs = require('fs'), path = require('path'), os = require('os');
const { execFileSync } = require('child_process');
const { parse } = require('../renderer/args');

const a = parse(process.argv.slice(2), ['project', 'out'], ['all', 'force']);
const ROOT = path.join(__dirname, '..');
const DEST = a.out || path.join(os.homedir(), 'Downloads', 'lifetechfacts-posts');
const W = 1080, H = 1350;

const slugs = a.all
  ? fs.readdirSync(path.join(ROOT, 'projects'))
      .filter(s => s !== 'gallery' && fs.existsSync(path.join(ROOT, 'projects', s, 'out', 'design')))
  : [a.project];
if (!slugs[0]) { console.error('need --project <slug> or --all'); process.exit(1); }

let made = 0, skipped = 0;
/* `gallery` is the layout fixture: one spec rendered through every layout at every ratio, so the
   suite has something to assert against. It is not a post and must never reach the delivery folder.
   It did once, as 56 files, because a --all sweep does not know the difference: every non-4:5 render
   was squashed to 1080x1350 on the way out. */
const FIXTURES = new Set(['gallery']);

for (const slug of slugs) {
  if (FIXTURES.has(slug)) { console.log(slug + ': fixture, not delivered'); continue; }
  const src = path.join(ROOT, 'projects', slug, 'out', 'design');
  if (!fs.existsSync(src)) { console.error('no out/design for ' + slug); process.exitCode = 1; continue; }
  const dir = path.join(DEST, slug, 'post-1080');
  fs.mkdirSync(dir, { recursive: true });
  const cards = fs.readdirSync(src).filter(f => f.endsWith('.png') && f !== 'contact-sheet.png').sort();
  for (const f of cards) {
    const to = path.join(dir, f);
    /* A master is only re-exported when it is newer than its copy, so a re-run over the whole
       library costs nothing. --force overrides. */
    if (!a.force && fs.existsSync(to) && fs.statSync(to).mtimeMs >= fs.statSync(path.join(src, f)).mtimeMs) {
      skipped++; continue;
    }
    execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', path.join(src, f),
      '-vf', `scale=${W}:${H}:flags=lanczos`, to]);
    made++;
  }
  /* The delivery folder is also where the masters, the contact sheet and the caption file live, so
     one command finishes a project rather than three. Names beginning with _ sort above the cards. */
  const proj = path.join(ROOT, 'projects', slug);
  for (const f of cards) fs.copyFileSync(path.join(src, f), path.join(DEST, slug, f));
  const extras = [['out/contact-sheet.png', '_all-cards.png'], ['copy.md', '_captions.md']];
  for (const [from, to] of extras) {
    const at = path.join(proj, from);
    if (fs.existsSync(at)) fs.copyFileSync(at, path.join(DEST, slug, to));
  }
  console.log(`${slug}: ${cards.length} card${cards.length === 1 ? '' : 's'} -> ${path.relative(os.homedir(), path.join(DEST, slug))}`);
}
console.log(`\n${made} exported, ${skipped} already current (${W}x${H})`);
