/* The shot map: which stretches of a talking-head video are FULL (deck only), SPLIT (face beside the animation) or ON
   (the face, with at most overlay cards), read off his script and anchored on the CUT voiceover's words.

   Why: localhost-vs-0000 review 1 ("Follow the script to reveal my face accordingly but dont forget to factor in the intro
   added"; "there are no split views at all which is wrong"). His scripts mark shots two ways:
     [SHOT: ON CAMERA | SPLIT | FULL ANIMATION]   explicit, each holding until the next (postgres-for-everything)
     (Visual: …)                                  a description of the picture before each Voiceover line (localhost)
   A Visual cue is FULL unless it describes two sides ("split screen", "side by side") → SPLIT, or a title card / a
   subscribe moment → ON. Overrides (source/shots.override.json) settle the lines he says to the viewer.
   Times: vo.json is the cut (deck) time; every time he reads in a preview is MASTER time, which adds the spliced intro after
   splice.at (toMaster in renderer/socialcut.js). Both are printed, and his times convert back with toDeck. */
const { toMaster } = require('./socialcut');

const norm = s => String(s).toLowerCase().replace(/0\.0\.0\.0/g, 'zeros').replace(/[^a-z0-9']/g, '');

/* script text → [{k?, cue, vo}] in order: a cue (Visual or SHOT marker) followed by the first Voiceover line after it */
function parseScript(md) {
  const out = [];
  let pend = null;
  // a script with no "Voiceover:" prefixes (networking-one-tap: [SHOT:] markers, "(ON SCREEN: …)" notes, prose): a
  // sentence of prose is a spoken line; headings, notes, code and terminal lines are not
  const prose = !/^\s*Voiceover:/im.test(String(md));
  const spoken = l => /^[A-Z0-9"'“]/.test(l) && /[a-z]{3,}.*[.?!"”]$/.test(l) && !/^(\(|\[|#|\$|POST |GET |HTTP\/|Host:|Content-)/.test(l) && !/\s#\s/.test(l);
  for (const raw of String(md).split(/\r?\n/)) {
    const line = raw.trim();
    const shot = line.match(/^\[SHOT:\s*([^\]]+)\]/i);
    const vis = line.match(/^\(Visual:\s*(.*)\)\s*$/i);
    const vo = line.match(/^Voiceover:\s*(.*)$/i) || (prose && !shot && spoken(line) ? [line, line] : null);
    if (shot) pend = { k: kindOfShot(shot[1]), cue: line };
    // a Visual cue right under a [SHOT:] marker describes that shot: it never overrides the marker's kind
    // (why-developers-make-content, 2026-12-14: every [SHOT: SPLIT] + (VISUAL: …) pair read FULL)
    else if (vis) pend = { k: pend && pend.k || null, cue: vis[1] };
    else if (vo && pend) { out.push({ ...pend, vo: vo[1] }); pend = null; }
    else if (vo && out.length) out.push({ k: null, cue: null, vo: vo[1], cont: true });
  }
  return out;
}
// PIP = the face in a corner box over the full deck (laravel-rust-go 2026-12-14: [SHOT: PIP] read FULL)
const kindOfShot = s => /split/i.test(s) ? 'SPLIT' : /\bpip\b|picture[- ]in[- ]picture/i.test(s) ? 'PIP' : /on\s*camera|face/i.test(s) ? 'ON' : 'FULL';

/* a Visual cue's shot kind */
function classify(cue) {
  if (!cue) return null;
  // two sides of a comparison (a split screen, devices or cards side by side); not "two lines highlighted side by side"
  if (/split[- ]screen/i.test(cue) || /\b(laptops?|phones?|devices|computers?|cards?|machines?)\b[^.;]{0,40}side[- ]by[- ]side|side[- ]by[- ]side cards/i.test(cue)) return 'SPLIT';
  if (/title card|subscribe button|on camera|to camera/i.test(cue)) return 'ON';
  return 'FULL';
}

/* first word index in `words` (vo.json words) at or after `from` where `phrase` starts (whole words, normalised) */
function find(words, phrase, from = 0) {
  const W = words.map(w => norm(w.w)), p = String(phrase).split(/\s+/).map(norm).filter(Boolean);
  for (let n = Math.min(p.length, 4); n >= Math.min(p.length, 3); n--) {   // never two words: "if this" matched the wrong line (review 1)
    for (let i = from; i + n <= W.length; i++) if (p.slice(0, n).every((x, k) => W[i + k] === x)) return i;
  }
  return -1;
}

/* the whole script against the whole transcript, word by word (edit-distance alignment): script word index → vo word
   index. One misheard or cut line can't push every later cue off (the first version searched line by line and cascaded) */
function align(sw, vw) {
  const n = sw.length, m = vw.length, W = m + 1;
  const D = new Uint32Array((n + 1) * W), B = new Uint8Array((n + 1) * W);   // B: 0 diag, 1 up (skip script), 2 left (skip vo)
  for (let i = 1; i <= n; i++) { D[i * W] = i; B[i * W] = 1; }
  for (let j = 1; j <= m; j++) { D[j] = j; B[j] = 2; }
  for (let i = 1; i <= n; i++) for (let j = 1; j <= m; j++) {
    const d = D[(i - 1) * W + j - 1] + (sw[i - 1] === vw[j - 1] ? 0 : 2), u = D[(i - 1) * W + j] + 1, l = D[i * W + j - 1] + 1;
    if (d <= u && d <= l) { D[i * W + j] = d; B[i * W + j] = 0; } else if (u <= l) { D[i * W + j] = u; B[i * W + j] = 1; } else { D[i * W + j] = l; B[i * W + j] = 2; }
  }
  const map = new Int32Array(n).fill(-1);
  for (let i = n, j = m; i > 0 || j > 0;) {
    const k = B[i * W + j];
    if (i > 0 && j > 0 && k === 0) { if (sw[i - 1] === vw[j - 1]) map[i - 1] = j - 1; i--; j--; } else if (i > 0 && (k === 1 || j === 0)) i--; else j--;
  }
  return map;
}

/* cues + overrides → shots [{k, at, to, from, cue}] in deck time; every shot holds until the next one */
function anchor(entries, words, overrides = [], dur, minLen = 4) {
  const shots = [];
  const vw = words.map(w => norm(w.w)), sw = [], starts = [];
  entries.forEach((e, n) => { starts[n] = sw.length; String(e.vo).split(/\s+/).map(norm).filter(Boolean).forEach(x => sw.push(x)); });
  const map = align(sw, vw);
  entries.forEach((e, n) => {
    if (e.cont) return;
    const end = n + 1 < entries.length ? starts[n + 1] : sw.length;
    let k = -1;   // the first of the line's words that aligned exactly (a misheard first word falls through to the next)
    for (let q = starts[n]; q < Math.min(end, starts[n] + 8); q++) if (map[q] >= 0) { k = map[q] - (q - starts[n]); break; }
    const from = String(e.vo).split(/\s+/).slice(0, 4).join(' ');
    if (k < 0) { shots.push({ k: e.k || classify(e.cue), at: null, from, cue: e.cue, missing: true }); return; }
    shots.push({ k: e.k || classify(e.cue), at: words[Math.max(0, k)].s, from, cue: e.cue });
  });
  // overrides: {from: 'phrase', k, until?: 'phrase' (ends after its last word)} — inserted as their own shot
  for (const o of overrides) {
    const i = find(words, o.from);
    if (i < 0) throw new Error('shots override: phrase not found: ' + o.from);
    let to = null;
    if (o.until) { const j = find(words, o.until, i); if (j < 0) throw new Error('shots override: until not found: ' + o.until); to = words[j + o.until.split(/\s+/).length - 1].e; }
    shots.push({ k: o.k, at: words[i].s, to, from: o.from, cue: o.note || 'override', override: true });
  }
  const ovAt = shots.filter(s => s.override).map(s => s.at);
  const ok = shots.filter(s => s.at != null && (s.override || !ovAt.some(a => Math.abs(a - s.at) < 0.05))).sort((a, b) => a.at - b.at);
  // an override with an end resumes the shot it interrupted
  const out = [];
  ok.forEach((s, n) => {
    out.push(s);
    if (s.to != null) { const prev = [...out].reverse().find(x => x !== s && !x.override); const next = ok[n + 1]; if (prev && (!next || next.at > s.to + 0.05)) out.push({ k: prev.k, at: s.to, from: '(resume)', cue: prev.cue, resumed: true }); }
  });
  out.forEach((s, n) => { s.to = n + 1 < out.length ? out[n + 1].at : dur; });
  // no split-second shots (house rule): one shorter than minLen folds into the next shot, which starts where it did
  const res = [];
  out.filter(s => s.to - s.at > 0.01).forEach(s => {
    const last = res[res.length - 1];
    if (last && last.to - last.at < minLen && !last.override) { res.pop(); s.at = last.at; }
    res.push(s);
  });
  // the same kind twice in a row is one shot
  const merged = [];
  res.forEach(s => { const l = merged[merged.length - 1]; if (l && l.k === s.k && !s.override && !l.override) l.to = s.to; else merged.push(s); });
  return { shots: merged, missing: shots.filter(s => s.missing) };
}

/* deck ↔ master (preview) time */
const toPreview = (t, splice) => toMaster(t, splice);
const toDeck = (t, splice) => (splice && t >= splice.at + splice.head ? +(t - splice.head).toFixed(3) : splice && t > splice.at ? splice.at : +t.toFixed(3));
const mss = t => `${Math.floor(t / 60)}:${(t % 60).toFixed(2).padStart(5, '0')}`;
const parseMss = s => { const m = String(s).match(/^(\d+):(\d+(?:\.\d+)?)$/); return m ? +m[1] * 60 + +m[2] : +s; };

module.exports = { parseScript, classify, find, align, anchor, toPreview, toDeck, mss, parseMss, norm };
