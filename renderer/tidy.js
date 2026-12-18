/* What npm run tidy deletes from one project, and when a project counts as idle for --all. No deletion happens here;
   scripts/tidy.js prints the list and removes it on --yes. The rules (house rule "Delete what is no longer used",
   sql-injection-xss 2026-11-28) are listed in scripts/tidy.js's header. */
const fs = require('fs'), path = require('path');

const MEDIA = /\.(mp4|mov|m4a|wav)$/i;
const exists = p => fs.existsSync(p);

function size(p) {
  try {
    const s = fs.statSync(p);
    if (!s.isDirectory()) return s.size;
    return fs.readdirSync(p).reduce((n, f) => n + size(path.join(p, f)), 0);
  } catch { return 0; }
}

/* the root media a project still reads: its source, the voiceover vo.json names, and the pauses inputs */
function keepSet(dir, P) {
  const keep = new Set([P.source && path.basename(P.source)].filter(Boolean));
  // npm run pauses rebuilds the paused A-roll and voice from these on every re-run (ci-cd-pipeline 2026-12-03: tidy would have
  // deleted aroll-graded-clean.mp4, the only copy without the holds), so they stay while project.js has a pauses block
  if (P.pauses && P.pauses.from) { keep.add(path.basename(P.pauses.from)); keep.add('vo-unpaused.wav'); keep.add('vo-unpaused.json'); }
  try { const vo = JSON.parse(fs.readFileSync(path.join(dir, 'vo.json'), 'utf8')); if (vo.audio) keep.add(path.basename(vo.audio)); } catch { /* no voiceover */ }
  return keep;
}

/* → { keep, list }: absolute paths that would go. With nothing in keep, root media are left alone (no way to tell the live one). */
function plan(dir, P) {
  const keep = keepSet(dir, P), doomed = [];
  if (keep.size) fs.readdirSync(dir).filter(f => MEDIA.test(f) && !keep.has(f)).forEach(f => doomed.push(path.join(dir, f)));
  const pv = path.join(dir, 'renders/previews');
  if (exists(pv)) {
    fs.readdirSync(pv).filter(f => /\.(mp4|mov|webm)$/i.test(f))
      .map(f => ({ f: path.join(pv, f), t: fs.statSync(path.join(pv, f)).mtimeMs }))
      .sort((a, b) => b.t - a.t).slice(1).forEach(v => doomed.push(v.f));
  }
  const rd = path.join(dir, 'renders');
  if (exists(rd)) fs.readdirSync(rd).filter(f => /^(bg-options|looks.*|pace-review)$/.test(f)).forEach(f => doomed.push(path.join(rd, f)));
  ['renders/grade/review', 'frames/roughcut', 'frames/pace'].map(p => path.join(dir, p)).filter(exists).forEach(p => doomed.push(p));
  return { keep, list: doomed };
}

/* newest mtime (ms) of any file under renders/ or at the project root: the last time the project was worked on */
function lastActivity(dir) {
  let t = 0;
  const walk = p => {
    let s; try { s = fs.lstatSync(p); } catch { return; }
    if (s.isDirectory()) fs.readdirSync(p).forEach(f => walk(path.join(p, f)));
    else t = Math.max(t, s.mtimeMs);
  };
  walk(path.join(dir, 'renders'));
  fs.readdirSync(dir).forEach(f => { const s = fs.lstatSync(path.join(dir, f)); if (s.isFile()) t = Math.max(t, s.mtimeMs); });
  return t;
}

/* "30d" | "2w" | "12h" | "30" (days) → ms */
function parseAge(s) {
  const m = /^(\d+(?:\.\d+)?)([hdw]?)$/.exec(String(s).trim());
  if (!m) throw new Error(`--older takes a number of days or 12h / 30d / 2w, not "${s}"`);
  return +m[1] * { h: 3600e3, d: 86400e3, w: 7 * 86400e3 }[m[2] || 'd'];
}

const mb = n => n >= 1073741824 ? (n / 1073741824).toFixed(1) + ' GB' : (n / 1048576).toFixed(n > 1048576 * 100 ? 0 : 1) + ' MB';

module.exports = { MEDIA, size, keepSet, plan, lastActivity, parseAge, mb };
