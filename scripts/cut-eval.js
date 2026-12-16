#!/usr/bin/env node
/* How well the rough cut's checks hear what he heard: every review note he gave (projects/<slug>/source/review-notes.json,
   raw seconds) is read verbatim and run through renderer/disfluency.js. Each repeat must be found, each ok span must not
   be flagged, each clipped edge must read as clipped, each pause label must measure on the right side of the band.
     npm run cut-eval [-- --project <slug>] [--fixture]
   --fixture also writes test/fixtures/cut-eval/<slug>.json (the words, not the audio), so npm test checks the same
   labels without the recordings. Exit code 1 when a label fails. */
const fs = require('fs');
const path = require('path');
const { ROOT, projectDir } = require('../renderer/project');
const V = require('../renderer/verbatim');
const D = require('../renderer/disfluency');
const RC = require('../renderer/roughcut');

const a = process.argv.slice(2), val = k => { const i = a.indexOf(k); return i >= 0 ? a[i + 1] : undefined; };
const slugs = val('--project') ? [val('--project')]
  : fs.readdirSync(path.join(ROOT, 'projects')).filter(s => fs.existsSync(path.join(ROOT, 'projects', s, 'source', 'review-notes.json')));

/* The verdict on one label, from its words (reel seconds) and joins: shared with test/disfluency.test.js. */
const judge = require('../renderer/disfluency').judge;

let failed = 0, misses = 0;
for (const slug of slugs) {
  const dir = projectDir(slug), src = path.join(dir, 'source');
  const notes = JSON.parse(fs.readFileSync(path.join(src, 'review-notes.json'), 'utf8')).notes;
  const E = JSON.parse(fs.readFileSync(path.join(src, 'edit.json'), 'utf8'));
  const work = path.join(dir, 'frames', 'roughcut', 'eval');
  fs.mkdirSync(work, { recursive: true });
  const rawWav = fs.existsSync(path.join(dir, 'frames', 'roughcut', 'raw16.wav')) ? path.join(dir, 'frames', 'roughcut', 'raw16.wav') : E.raw;
  const scriptFile = E.script && path.join(dir, E.script);
  const scriptWords = scriptFile && fs.existsSync(scriptFile) && /\.(md|txt)$/i.test(scriptFile) ? D.scriptTokens(RC.parseScript(fs.readFileSync(scriptFile, 'utf8'))) : null;
  const items = notes.map(n => ({ ranges: n.kind === 'clipped' ? [[n.edge - 1.2, n.edge + 1.2]] : n.ranges.map(([x, y]) => [x - 0.3, y + 0.3]) }));
  // pauses are what the cut played: no padding
  notes.forEach((n, k) => { if (/^pause/.test(n.kind)) items[k].ranges = n.ranges.map(r => r.slice()); });
  const wav = path.join(work, 'reel.wav'), placed = V.reel(rawWav, items, wav);
  const heard = V.read(wav, placed.map((p, k) => [String(k), p.at, p.end]), work);
  const fixture = [];
  console.log(`${slug}: ${notes.length} labels`);
  notes.forEach((n, k) => {
    const p = placed[k], words = (heard[String(k)] || []).map(w => ({ ...w, s: +(w.s - p.at).toFixed(3), e: +(w.e - p.at).toFixed(3) }));
    const joins = p.joins.map(t => +(t - p.at).toFixed(3)), edge = n.kind === 'clipped' ? 1.2 : null;
    const item = { kind: n.kind, ok: !!n.ok, check: n.check, note: n.note, side: n.side, edge, joins, words };
    const v = judge(item, D.scriptIndex(scriptWords));
    // a label marked check: "sweep" is one the verbatim read cannot hear (a one-word stutter it merges, "on, on-"): the
    // whisper chunk sweep in verify covers it, so a miss here is reported but not failed
    // check: "ear" = no check hears it yet (a known miss, kept visible in every run)
    const sweep = n.check === 'sweep' && !v.pass, ear = n.check === 'ear' && !v.pass;
    if (!v.pass && !sweep && !ear) failed++;
    if (ear) misses++;
    console.log(`  ${v.pass ? 'pass' : sweep ? 'sweep' : ear ? 'MISS' : 'FAIL'}  ${n.kind}${n.ok ? ' (ok)' : ''}  ${n.note}  ${v.why}`);
    fixture.push(item);
  });
  if (a.includes('--fixture')) {
    const f = path.join(ROOT, 'test', 'fixtures', 'cut-eval', `${slug}.json`);
    fs.mkdirSync(path.dirname(f), { recursive: true });
    fs.writeFileSync(f, JSON.stringify({ slug, scriptWords, labels: fixture }, null, 1) + '\n');
    console.log(`  fixture → ${path.relative(ROOT, f)}`);
  }
}
console.log((failed ? `cut-eval: ${failed} label(s) failed` : 'cut-eval: every label passes') + (misses ? ` (${misses} known miss(es): no check hears them yet)` : ''));
process.exit(failed ? 1 : 0);
