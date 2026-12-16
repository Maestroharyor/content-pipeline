/* Natural cut pacing, measured on his own edits (assets/pace/house.json). Pure functions: the rank mapping that gives a cut
   his pause spread, the voiced spans of an island (where his voice really starts and stops), pacing stats of any word
   list and the verdict against his band. scripts/rough-cut.js cuts with it; scripts/pace.js reports with it. */
const fs = require('fs');
const path = require('path');

const HOUSE_FILE = path.join(__dirname, '..', 'assets', 'pace', 'house.json');
const loadHouse = (file = HOUSE_FILE) => JSON.parse(fs.readFileSync(file, 'utf8'));

/* table = [[rank, seconds], …] ascending; linear in between */
function interp(table, r) {
  if (r <= table[0][0]) return table[0][1];
  for (let k = 1; k < table.length; k++) {
    const [r1, v1] = table[k], [r0, v0] = table[k - 1];
    if (r <= r1) return v0 + (v1 - v0) * (r - r0) / (r1 - r0 || 1);
  }
  return table[table.length - 1][1];
}

/* his pause for each of these raw pauses: ranked within the recording, then read off his table, scaled (tight/relaxed).
   Ties share a rank; one pause alone gets the median. Order is kept: a longer raw pause never gets a shorter one. */
function rankMap(raw, table, scale = 1) {
  const n = raw.length;
  if (!n) return [];
  const order = raw.map((v, k) => [v, k]).sort((x, y) => x[0] - y[0]);
  const out = new Array(n);
  let k = 0;
  while (k < n) {
    let j = k;
    while (j + 1 < n && order[j + 1][0] === order[k][0]) j++;
    const r = n === 1 ? 0.5 : ((k + j) / 2) / (n - 1);
    for (let q = k; q <= j; q++) out[order[q][1]] = +(interp(table, r) * scale).toFixed(3);
    k = j + 1;
  }
  return out;
}

/* Voiced spans of one island from a dB envelope (db[f] = level of frame f, hop seconds a frame): the core is above
   core_db, runs closer than `merge` are one, each run is extended outward while the level stays above edge_db (soft
   onsets and endings: s, f, h). Gaps between runs of at least `split` seconds are real pauses inside the island (breath,
   a thinking pause) that the -38 dB island detection left in; shorter ones are not pauses. Returns [[a, b], …] in
   seconds, or [[a, b]] when nothing is voiced (keep the island as it is). */
function voicedSpans(db, hop, a, b, cfg) {
  const f0 = Math.max(0, Math.floor(a / hop)), f1 = Math.min(db.length - 1, Math.ceil(b / hop));
  const runs = [];
  let s = null;
  for (let f = f0; f <= f1; f++) {
    if (db[f] > cfg.core_db) { if (s == null) s = f; }
    else if (s != null) { runs.push([s, f - 1]); s = null; }
  }
  if (s != null) runs.push([s, f1]);
  if (!runs.length) return [[a, b]];
  const merged = [runs[0].slice()];
  for (const r of runs.slice(1)) {
    const last = merged[merged.length - 1];
    if ((r[0] - last[1]) * hop < cfg.merge) last[1] = r[1]; else merged.push(r.slice());
  }
  // edges reach out while the voice is above edge_db, across dips up to `bridge` long (a final "g" after a short dip
  // belongs to its word: localhost "bug" lost its release), then on through the audible decay down to decay_db
  // ("server" still sounds at -47 dB; cut at -42 the next word lands 0.1 s after it and reads as clipped)
  const bridge = Math.round((cfg.bridge || 0) / hop), decay = cfg.decay_db ?? cfg.edge_db;
  const reach = (r, dir) => {
    let f = dir > 0 ? r[1] : r[0];
    for (;;) {
      let k = 1;
      while (k <= bridge + 1 && f + dir * k >= f0 && f + dir * k <= f1 && !(db[f + dir * k] > cfg.edge_db)) k++;
      const g = f + dir * k;
      if (k > bridge + 1 || g < f0 || g > f1) break;
      f = g;
    }
    while (f + dir >= f0 && f + dir <= f1 && db[f + dir] > decay) f += dir;
    // a plosive release after a longer dip ("looked up": the p bursts 0.10 s after the vowel, review 1 heard "up"
    // clipped): a short burst above edge_db within release.gap of the end, quiet after it, belongs to the word
    const rl = cfg.release;
    if (dir > 0 && rl) {
      const gap = Math.round(rl.gap / hop), len = Math.round(rl.len / hop), quiet = Math.round((rl.quiet || 0.1) / hop);
      for (let k = 1; k <= gap && f + k <= f1; k++) {
        if (!(db[f + k] > cfg.edge_db)) continue;
        let e = f + k; while (e + 1 <= f1 && db[e + 1] > cfg.edge_db) e++;
        let q = 0; while (e + 1 + q <= f1 && q < quiet && !(db[e + 1 + q] > cfg.edge_db)) q++;
        if (e - (f + k) + 1 <= len && (q >= quiet || e + 1 + q > f1)) { f = e; while (f + 1 <= f1 && db[f + 1] > decay) f++; }
        break;
      }
    }
    if (dir > 0) r[1] = f; else r[0] = f;
  };
  for (const r of merged) { reach(r, -1); reach(r, 1); }
  const out = [];
  for (const r of merged) {
    const sa = r[0] * hop, sb = (r[1] + 1) * hop;
    const last = out[out.length - 1];
    if (last && sa - last[1] < cfg.split) last[1] = sb; else out.push([sa, sb]);
  }
  return out.map(([x, y]) => [+Math.max(a, x).toFixed(3), +Math.min(b, y).toFixed(3)]);
}

const quant = (a, p) => { if (!a.length) return null; const b = [...a].sort((x, y) => x - y); return b[Math.min(b.length - 1, Math.floor(p * b.length))]; };
const SENT_END = /[.?!]["')\]]?$/;

/* pacing numbers of a word list [{w, s, e}] (force-aligned words: whisper's own word times butt words together and
   report most gaps as 0) */
function paceStats(words) {
  const W = words.filter(w => w.e > w.s);
  if (W.length < 30) throw new Error('pace: fewer than 30 timed words');
  const within = [], sentence = [], runs = [];
  let runStart = W[0].s;
  for (let i = 0; i + 1 < W.length; i++) {
    const g = W[i + 1].s - W[i].e;
    if (g < -0.05) continue;
    (SENT_END.test(W[i].w.trim()) ? sentence : within).push(Math.max(0, g));
    if (g >= 0.2) { runs.push(W[i].e - runStart); runStart = W[i + 1].s; }
  }
  runs.push(W[W.length - 1].e - runStart);
  const dur = W[W.length - 1].e - W[0].s;
  const all = within.concat(sentence);
  const r2 = x => (x == null ? null : +x.toFixed(2));
  const sd = a => { const m = a.reduce((x, y) => x + y, 0) / a.length; return Math.sqrt(a.reduce((x, y) => x + (y - m) ** 2, 0) / a.length); };
  return {
    words: W.length, minutes: +(dur / 60).toFixed(1), wpm: Math.round(W.length / dur * 60),
    sentence: { n: sentence.length, p10: r2(quant(sentence, 0.1)), p50: r2(quant(sentence, 0.5)), p90: r2(quant(sentence, 0.9)), spread: sentence.length > 4 ? r2(sd(sentence)) : null },
    mid: { p50: r2(quant(within, 0.5)), p90: r2(quant(within, 0.9)) },
    pausesPerMin: +(all.filter(g => g >= 0.12).length / (dur / 60)).toFixed(1),
    over06: +(100 * all.filter(g => g > 0.6).length / all.length).toFixed(1),
    over10: +(100 * all.filter(g => g > 1.0).length / all.length).toFixed(1),
    runOns: runs.filter(x => x > 12).length,
    longestRun: r2(Math.max(...runs)),
  };
}

/* his band, read off the house tables: what the verdict compares to */
function band(house) {
  return {
    sentence: { p10: interp(house.sentence, 0.1), p50: interp(house.sentence, 0.5), p90: interp(house.sentence, 0.9) },
    wpm: house.wpm,
  };
}

/* plain words, one line per finding; ok=false when anything is out of his band */
function verdict(s, house) {
  const B = band(house), out = [];
  let ok = true;
  const sp = s.sentence;
  if (sp.n >= 5) {
    if (sp.p50 < B.sentence.p50 * 0.75) { ok = false; out.push(`TIGHT: sentence pauses ${sp.p50} s median, your edits ${B.sentence.p50.toFixed(2)} s; it will feel rushed`); }
    else if (sp.p50 > B.sentence.p50 * 1.3) { ok = false; out.push(`SLOW: sentence pauses ${sp.p50} s median, your edits ${B.sentence.p50.toFixed(2)} s; it will drag`); }
    else out.push(`sentence pauses ${sp.p50} s median (your edits ${B.sentence.p50.toFixed(2)} s), 90% under ${sp.p90} s (yours ${B.sentence.p90.toFixed(2)} s)`);
    if (sp.spread != null && sp.spread < 0.04) { ok = false; out.push(`UNIFORM: every sentence pause is about the same length (spread ${sp.spread} s); natural speech varies (yours ~0.1 s)`); }
  } else out.push('too few sentence ends found to judge sentence pauses (no punctuation in the words?)');
  if (s.over06 > 1.5) { ok = false; out.push(`LONG GAPS: ${s.over06}% of pauses are over 0.6 s (your edits: under 1%)`); }
  if (s.wpm < B.wpm[0]) { ok = false; out.push(`SLOW: ${s.wpm} words/min (your edits ${B.wpm[0]}-${B.wpm[1]})`); }
  else if (s.wpm > B.wpm[1]) { ok = false; out.push(`FAST: ${s.wpm} words/min (your edits ${B.wpm[0]}-${B.wpm[1]})`); }
  else out.push(`${s.wpm} words/min (your edits ${B.wpm[0]}-${B.wpm[1]})`);
  if (s.runOns) { ok = false; out.push(`BREATHLESS: ${s.runOns} stretch(es) of more than 12 s with no pause (longest ${s.longestRun} s)`); }
  return { ok, lines: out };
}

/* "a bit faster" → a scale on his pauses (never on the voice) */
function paceNote(text) {
  const t = String(text || '').toLowerCase();
  const soft = /\b(a (little )?bit|slightly|a touch|a little)\b/.test(t), hard = /\b(much|way|a lot|really|very)\b/.test(t);
  const k = soft ? 0.5 : hard ? 1.6 : 1;
  if (/faster|tighter|quicker|too slow|drag|too many pauses|less pause/.test(t)) return 1 - 0.15 * k;
  if (/slower|looser|more pause|too fast|rushed|breath/.test(t)) return 1 + 0.15 * k;
  return null;
}

module.exports = { HOUSE_FILE, loadHouse, interp, rankMap, voicedSpans, paceStats, band, verdict, paceNote };
