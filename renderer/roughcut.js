/* Rough cut of a raw recording: the pure parts (no ffmpeg, no files), used by scripts/rough-cut.js and unit-tested.
     parseScript(text)                 the spoken lines of a script (headers, on-screen notes and review notes dropped)
     normWords(text)                   lower-case word tokens, symbols spelled the way whisper writes them
     alignIsland(words, scriptWords)   best local alignment of one island's words inside the script
     chooseTakes(islands, script)      which islands to keep: the last complete take of each line, retakes and false starts out
     planSegments(islands, edit)       frame-snapped segments + EDL from the kept islands, with the house pacing caps
   Two videos were cut this way by hand first (kafka-vs-rabbitmq, reverse-proxy-lb-gateway); planSegments is their
   source/edit.js segment code, and chooseTakes encodes the rules applied by hand there (house-rules: "last complete take,
   doubtful ones flagged, the whole list approved before any cut"). */

const DIS = require('./disfluency');

const SECTION_RE = /^\s*\[(\d{1,2}):(\d{2})\]\s*(.*)$/;
const NOTES_RE = /^\s*#*\s*(review notes|production notes|notes)\s*:?\s*$/i;
const DIRECTION_RE = /^\s*[([](?:on[ -]?screen|b-?roll|cut to|sfx|music|graphic|visual|note)\b[^)\]]*[)\]]\s*$/i;

/* the words a line is made of, normalised for matching: case and punctuation dropped, flags and operators spelled out */
function normWords(s) {
  return wordTokens(s).map(w => w.toLowerCase());
}
/* the same tokens with their case kept ("DNS" stays an acronym, said letter by letter), one for one with normWords */
function wordTokens(s) {
  return String(s)
    .replace(/[’‘]/g, "'")
    .replace(/~(\d+)/g, ' $1')                  // HEAD~1 → head 1
    .replace(/--?([a-z])/gi, ' $1')             // --soft → soft, -m → m
    .replace(/&/g, ' and ')
    .replace(/%/g, ' percent ')
    .replace(/[^a-z0-9' ]+/gi, ' ')
    .split(/\s+/)
    .map(w => w.replace(/^'+|'+$/g, ''))
    .filter(Boolean);
}

/* a line that is code, a command or a diagram rather than speech: no sentence punctuation and mostly symbols, flags,
   hashes or short command words (e.g. `git add .`, `A -- B -- C`, `9f2c1ab HEAD@{0}: reset: moving to HEAD~1`) */
function looksLikeCode(line) {
  const t = line.trim();
  if (!t) return false;
  if (/^(\$|>|#!|\/\/|<\w)/.test(t)) return true;
  const words = t.split(/\s+/);
  // a command: starts with a lower-case CLI name, short (`git add .`, `git reset --soft HEAD~1`)
  // (not a sentence that happens to start with one: "git reset moves your branch back to an earlier commit.")
  if (words.length <= 10 && /^(git|npm|npx|node|curl|docker|kubectl|cd|ls|cat|sudo|pip|python|yarn|pnpm|brew)\s/.test(t) && !/[a-z]{2,}[.!?]["')]?$/.test(t)) return true;
  // a diagram or output: code symbols and no sentence ending (`A -- B -- C`, `9f2c1ab HEAD@{0}: reset: moving to HEAD~1`)
  if (/[{}<>@=]|--|->|=>|::|\b[0-9a-f]{7,40}\b|HEAD[~@^]/.test(t) && !/[a-z][.!?]["')]?$/.test(t)) return true;
  return false;
}

/* sentences of a paragraph: split after . ! ? (not inside code-like tokens such as `.env`, `v1.2`, `git add .`) */
function sentences(p) {
  const out = []; let cur = '';
  const parts = p.split(/(?<=[.!?]["')]?)\s+(?=[A-Z0-9"'(])/);
  for (const s of parts) { cur = cur ? cur + ' ' + s : s; if (/[.!?]["')]?$/.test(cur.trim())) { out.push(cur.trim()); cur = ''; } }
  if (cur.trim()) out.push(cur.trim());
  return out;
}

/* The spoken lines of a script. Accepts plain text and Markdown; the usual LifeTech Facts script layout (title, date,
   byline, "YouTube script | …", then [mm:ss] Section markers, (ON SCREEN: …) directions, code lines, and a trailing
   "Review notes" block) is the common case. */
function parseScript(text) {
  const raw = String(text).replace(/\r\n?/g, '\n').split('\n');
  const hasMarkers = raw.some(l => SECTION_RE.test(l));
  const sections = [], lines = [];
  let started = !hasMarkers, section = -1, para = [];
  const flush = () => {
    if (!para.length) return;
    const joined = para.join(' ').replace(/\s+/g, ' ').trim(); para = [];
    if (!joined) return;
    if (section < 0) { sections.push({ title: '', at: null }); section = 0; }
    for (const s of sentences(joined)) {
      const words = normWords(s);
      if (words.length) lines.push({ id: lines.length + 1, section, text: s, words, optional: false });
    }
  };
  for (const l of raw) {
    if (NOTES_RE.test(l)) { flush(); break; }
    const m = SECTION_RE.exec(l);
    if (m) { flush(); started = true; sections.push({ title: m[3].trim(), at: +m[1] * 60 + +m[2] }); section = sections.length - 1; continue; }
    if (!started) continue;
    const t = l.trim();
    if (!t) { flush(); continue; }
    if (!hasMarkers && /^#{1,6}\s/.test(t)) { flush(); sections.push({ title: t.replace(/^#+\s*/, ''), at: null }); section = sections.length - 1; continue; }
    if (DIRECTION_RE.test(t) || /^\(.*\)$/.test(t) || /^\[.*\]$/.test(t)) { flush(); continue; }
    if (/^```/.test(t)) { flush(); continue; }
    const body = t.replace(/^[-*•]\s+/, '').replace(/^#{1,6}\s+/, '');
    if (looksLikeCode(body)) {
      flush();
      const words = normWords(body);
      if (words.length) lines.push({ id: lines.length + 1, section: Math.max(0, section), text: body, words, optional: true });
      if (section < 0) { sections.push({ title: '', at: null }); section = 0; }
      continue;
    }
    // a short heading-like line ("--soft: keep the changes staged", "Option 1: git revert") is spoken as a sub-title
    // or not at all: matched if said, never required
    if (/^[^.!?]{1,60}:\s*\S[^.!?]*$/.test(body) && body.split(/\s+/).length <= 8) {
      flush();
      const words = normWords(body);
      if (words.length) lines.push({ id: lines.length + 1, section: Math.max(0, section), text: body, words, optional: true });
      continue;
    }
    para.push(body);
    // a line that ends a sentence and is followed by a new line is its own paragraph in these scripts
    if (/[.!?]["')]?$/.test(body)) flush();
  }
  flush();
  return { sections, lines };
}

/* Smith-Waterman on word tokens: where in the script (from..to, word indices) one island's words fit best.
   match +2, mismatch -1, gap -1. coverage = matched words / island words. */
const EQ = (a, b) => a === b;
function alignIsland(iw, sw, same = EQ) {
  const n = iw.length, m = sw.length;
  if (!n || !m) return { from: -1, to: -1, score: 0, matched: 0, coverage: 0 };
  let prev = new Float64Array(m + 1), cur = new Float64Array(m + 1);
  const trace = [];
  let best = 0, bi = 0, bj = 0;
  for (let i = 1; i <= n; i++) {
    const row = new Uint8Array(m + 1);
    for (let j = 1; j <= m; j++) {
      const d = prev[j - 1] + (same(iw[i - 1], sw[j - 1]) ? 2 : -1), u = prev[j] - 1, l = cur[j - 1] - 1;
      let v = 0, t = 0;
      if (d > v) { v = d; t = 1; }
      if (u > v) { v = u; t = 2; }
      if (l > v) { v = l; t = 3; }
      cur[j] = v; row[j] = t;
      if (v > best) { best = v; bi = i; bj = j; }
    }
    trace.push(row);
    [prev, cur] = [cur, prev]; cur.fill(0);
  }
  let i = bi, j = bj, matched = 0, from = bj - 1, ifrom = bi - 1;
  while (i > 0 && j > 0) {
    const t = trace[i - 1][j];
    if (t === 0) break;
    if (t === 1) { if (same(iw[i - 1], sw[j - 1])) matched++; from = j - 1; ifrom = i - 1; i--; j--; }
    else if (t === 2) { ifrom = i - 1; i--; }
    else { from = j - 1; j--; }
  }
  return { from, to: bj - 1, score: best, matched, coverage: matched / n, ifrom, ito: bi - 1 };
}

/* The script as it is SAID, for matching the verbatim reading: every word's spoken parts as sound keys ("333" → three
   hundred thirty three, "DNS" → dee en ess), with the word index each key belongs to and each word's key range. */
function scriptSounds(script) {
  const keys = [], word = [], label = [], first = [], last = [];
  let wi = 0;
  script.lines.forEach(l => {
    const cased = wordTokens(l.text);
    l.words.forEach((w, k) => {
      const tok = cased[k] != null && cased[k].toLowerCase() === w ? cased[k] : w;
      const parts = DIS.spellNumber(tok).map(DIS.key).filter(Boolean);
      first.push(keys.length);
      (parts.length ? parts : [DIS.key(w) || w]).forEach(p => { keys.push(p); word.push(wi); label.push(w); });
      last.push(keys.length - 1);
      wi++;
    });
  });
  return { keys, word, label, first, last };
}
const errText = e => e.kind === 'misread' ? `said "${e.said}" for "${e.script}"` : e.kind === 'skipped' ? `skipped "${e.script}"`
  : e.kind === 'added' ? `added "${e.said}"` : `said twice "${e.said}"`;

/* script word index → line, so an alignment can be read as lines */
function scriptIndex(script) {
  const words = [], lineOf = [], starts = [];
  script.lines.forEach((l, k) => { starts.push(words.length); l.words.forEach(w => { words.push(w); lineOf.push(k); }); });
  return { words, lineOf, starts };
}

/* repeated words at an island's start: "the the request", "we, we can" */
function stutterAt(w) {
  for (let k = 1; k <= 3 && 2 * k <= w.length; k++) if (w.slice(0, k).join(' ') === w.slice(k, 2 * k).join(' ')) return k;
  return 0;
}

/* an island with no speech in it ([BLANK_AUDIO], noises) or a take abandoned mid-word or mid-thought ("T-", "First sign
   the request to...") is never kept */
function dropNonSpeech(t, w, runsOn) {
  if (!w.length) { t.keep = false; t.reason = 'no speech'; t.dead = true; return true; }
  if (/(-|\.\.\.|…)\s*["')]?$/.test(t.text.trim()) && !runsOn) { t.keep = false; t.reason = 'cut off'; t.dead = true; return true; }
  return false;
}

/* whisper also writes "..." at a breath: "Your shop can be the best on the street, but if nobody walks in..." then
   "It doesn't matter." 0.22 s later (why-developers-make-content, 2026-12-14) is one line, not an abandoned take. Only
   the script can tell that from a fragment ("So...", "I'm not sure...", "the first half of 20..." then a garbled
   restart), so an island ending in "..." runs on when the next starts within 0.4 s, the two together read as the
   script (≥ 80% of their words matched) and end exactly on a line's last word that the island alone does not reach.
   A dash (a word cut off mid-sound) never runs on. Returns the island indexes that run on. */
function runsOnLine(islands, W, script) {
  const S = scriptIndex(script), out = new Set();
  islands.forEach((x, k) => {
    const n = islands[k + 1];
    if (!n || !W[k].length || !W[k + 1].length || n.a - x.b >= 0.4 || !/(\.\.\.|…)\s*["')]?$/.test(x.text.trim())) return;
    const al = alignIsland(W[k].concat(W[k + 1]), S.words);
    if (al.from < 0 || al.coverage < 0.8) return;
    const line = S.lineOf[al.from], end = (S.starts[line + 1] != null ? S.starts[line + 1] : S.words.length) - 1;
    if (S.lineOf[al.to] === line && al.to === end && alignIsland(W[k], S.words).to < end) out.add(k);
  });
  return out;
}

/* Which islands to keep. islands: [{ i, a, b, text }] in raw order. script: parseScript output, or null (no script: the
   transcript is its own reference). Returns { takes: [{ i, keep, lines, flag, reason, alt }], missing: [line ids] }.
   o.heard = Map(island → verbatim words [{ w, s, e }], scripts/verbatim.py): the PRIMARY reading. Takes are matched to the
   script on its sound keys, and each take's speech errors (DIS.takeErrors: repeats, misread, skipped or added words)
   decide between takes of the same line: whisper tidies a fluffed take into clean text, the verbatim reading does not.
   Whisper's text places a take where the CTC spelling cannot, corroborates word errors (DIS.heardErrors) and is the
   readable text. Flags: speech error (a slip of 1-2 words in a firmly placed take, no clean take of it), reworded (both
   readings off the script on more words: his own wording or a misplaced take). */
function chooseTakes(islands, script, o = {}) {
  const minScore = o.minScore != null ? o.minScore : 4;   // two matched words
  const W = islands.map(x => normWords(x.text.replace(/\[[A-Z_ ]+\]|\([a-z ]+\)/g, ' ')));
  const takes = islands.map((x, k) => ({ i: x.i, a: x.a, b: x.b, text: x.text, keep: true, lines: [], flag: null, reason: '', span: null }));

  const runs = script ? runsOnLine(islands, W, script) : new Set();
  takes.forEach((t, k) => dropNonSpeech(t, W[k], runs.has(k)));
  if (!script) {
    // no script: a retake is an island whose words mostly repeat the next one's (≥ 60% of the shorter), so the earlier goes
    for (let k = 0; k < takes.length - 1; k++) {
      const a = W[k], b = W[k + 1];
      if (!a.length || !b.length) continue;
      const al = alignIsland(a, b), share = al.matched / Math.min(a.length, b.length);
      if (takes[k].keep && share >= 0.6) { takes[k].keep = false; takes[k].reason = `retake of ${takes[k + 1].i}`; }
    }
    takes.forEach((t, k) => { const s = stutterAt(W[k]); if (t.keep && s) t.flag = 'stutter'; });
    return { takes, missing: [] };
  }

  const S = scriptIndex(script);
  const heard = o.heard || null, SK = heard ? scriptSounds(script) : null;
  const SI = heard ? DIS.scriptIndex(DIS.scriptTokens(script)) : null;
  const memo = new Map();
  const same = (a, b) => { const id = a + '|' + b; let v = memo.get(id); if (v === undefined) { v = DIS.sameSound(a, b); memo.set(id, v); } return v; };
  takes.forEach((t, k) => {
    if (dropNonSpeech(t, W[k], runs.has(k))) return;
    let al = alignIsland(W[k], S.words);
    t.wcov = al.coverage;
    if (heard) {
      const hw = heard.get(t.i) || [], hk = hw.map(w => DIS.key(w.w)).filter(Boolean);
      t.heard = hw.map(w => w.w).join(' ');
      const av = hk.length ? alignIsland(hk, SK.keys, same) : null;
      // where the take sits in the script: the reading that places more of it (whisper's real words place a take better
      // than rough CTC spellings; the verbatim one wins where whisper smoothed a stumble into other words)
      const useV = av && av.score >= minScore && av.matched >= 2 && av.coverage >= al.coverage;
      if (useV) {
        // a local alignment stops short of a misread word at either end ("on the netflix" ends at "the"): the script span
        // is widened by the heard words left outside it, so the error is judged against the words he was meant to say
        const kf = Math.max(0, av.from - av.ifrom), kt = Math.min(SK.keys.length - 1, av.to + (hk.length - 1 - av.ito));
        al = { ...av, from: SK.word[kf], to: SK.word[kt] };
      } else if (al.score >= minScore && al.matched >= 2 && al.from >= 0) {
        al = { ...al, from: Math.max(0, al.from - al.ifrom), to: Math.min(S.words.length - 1, al.to + (W[k].length - 1 - al.ito)) };
      }
      if (al.score >= minScore && al.matched >= 2) {
        const span = SK.keys.slice(SK.first[al.from], SK.last[al.to] + 1).map((kk, x) => ({ k: kk, w: SK.label[SK.first[al.from] + x] }));
        const ww = (islands[k].words || []).length ? islands[k].words.map(w => ({ w: w.w.trim(), s: w.s, e: w.e })) : W[k].map((w, x) => ({ w, s: x, e: x + 0.3 }));
        t.err = DIS.heardErrors(DIS.takeErrors(hw, span, { script: SI }), DIS.takeErrors(ww, span));
      }
    }
    if (al.score < minScore || al.matched < 2) {
      t.flag = 'ad-lib';
      if (W[k].length < 4) { t.keep = false; t.reason = 'short off-script'; }
      return;
    }
    t.span = [al.from, al.to];
    t.cov = al.coverage;
    t.lines = Array.from(new Set(S.lineOf.slice(al.from, al.to + 1))).map(li => script.lines[li].id);
  });

  // a later island that covers the same script words makes the earlier one a retake (last take wins); an island whose
  // span is a prefix of the next one's is a false start
  for (let k = 0; k < takes.length; k++) {
    const t = takes[k]; if (!t.span || !t.keep || t.decided) continue;
    for (let q = k + 1; q < takes.length && q <= k + 12; q++) {
      const u = takes[q]; if (!u.span) continue;
      const lo = Math.max(t.span[0], u.span[0]), hi = Math.min(t.span[1], u.span[1]);
      const ov = hi - lo + 1, tl = t.span[1] - t.span[0] + 1;
      if (ov > 0 && ov / tl >= 0.6) {
        /* verbatim: a later take with more speech errors than this one, which says all of it, loses to this one (a clean
           take is never dropped for a fluffed retake whisper tidied up) */
        const ne = x => (x.err || []).length;
        if (heard && ne(t) < ne(u) && t.span[0] <= u.span[0] + 1 && t.span[1] >= u.span[1] - 1) {
          u.keep = false; u.decided = true;
          u.reason = `speech error in retake (${u.err.map(errText).join('; ')}); take ${t.i} ${ne(t) ? 'has fewer' : 'reads clean'}`;
          continue;
        }
        /* the later take is clearly worse (fluffed, or a word so clipped whisper mis-hears it) while this one is clean:
           keep this one and say so (the hand cuts: 131 over 132's clipped "door", 526 over the slurred 527) */
        if (t.cov >= 0.95 && u.cov < t.cov - 0.15 && t.span[0] <= u.span[0] && t.span[1] >= u.span[1]) {
          u.keep = false; u.decided = true; u.reason = `fluffed retake of ${t.i}`;
          t.flag = 'check'; t.alt = u.i; t.reason = `earlier take kept: ${u.i} reads worse`;
          continue;
        }
        t.keep = false;
        t.reason = u.span[0] <= t.span[0] && u.span[1] - t.span[1] >= 2 && tl <= 6 ? `false start, said again in ${u.i}` : `retake, later take ${u.i}`;
        t.laterTake = u.i;
        break;
      }
    }
  }

  /* a pause inside a sentence leaves a short island (often one or two words, often mis-heard: "proxy." came back as
     "Kranzki po!") that matches nothing on its own. One that sits between two kept takes whose script words leave a gap
     it could fill is that gap: kept, given the gap's span (the hand cuts kept every such fragment) */
  const kept = () => takes.filter(t => t.keep && t.span);
  takes.forEach((t, k) => {
    if (t.dead || (t.span && !(t.flag === 'ad-lib'))) return;
    const prev = takes.slice(0, k).reverse().find(u => u.keep && u.span), next = takes.slice(k + 1).find(u => u.keep && u.span);
    if (!prev || !next) return;
    const from = prev.span[1] + 1, to = next.span[0] - 1, gap = to - from + 1;
    const near = takes.indexOf(prev) >= k - 2 && takes.indexOf(next) <= k + 2;
    const shares = W[k].some(w => S.words.slice(from, to + 1).includes(w));
    if (near && gap >= 1 && W[k].length <= gap + 2 && (shares || (W[k].length <= 2 && gap <= 4))) {
      t.keep = true; t.flag = null; t.reason = `fills the gap between ${prev.i} and ${next.i}`; t.span = [from, to];
      t.lines = Array.from(new Set(S.lineOf.slice(from, to + 1))).map(li => script.lines[li].id);
    }
  });

  /* off-script lines get the no-script rule: an ad-lib repeated by the next kept island (≥ 60% of the shorter) is a retake
     of it, and the earlier one goes (smoke test: "right here on this channel we're going to keep…" said twice, both kept) */
  const ks = takes.map((t, k) => k).filter(k => takes[k].keep);
  for (let q = 0; q < ks.length - 1; q++) {
    const k = ks[q], n = ks[q + 1], t = takes[k];
    if (t.flag !== 'ad-lib' || !W[k].length || !W[n].length) continue;
    const al = alignIsland(W[k], W[n]);
    if (al.matched / Math.min(W[k].length, W[n].length) >= 0.6) { t.keep = false; t.reason = `retake, later take ${takes[n].i}`; }
  }

  /* a line is judged on everything kept for it together (a sentence is often split over several islands by his own
     pauses): under 80% of its words covered → the last kept island on it is flagged incomplete, and a whole earlier take
     of it, if one was dropped as a retake, is offered (the hand cuts chose it in such cases: "131 over 132's clipped 'door'") */
  const cover = new Map();
  kept().forEach(t => { for (let w = t.span[0]; w <= t.span[1]; w++) { const li = S.lineOf[w]; cover.set(li, (cover.get(li) || 0) + 1); } });
  const missing = [];
  script.lines.forEach((l, li) => {
    if (l.optional) return;
    const c = (cover.get(li) || 0) / l.words.length;
    if (c === 0) { missing.push(l.id); return; }
    if (c < 0.8) {
      const on = kept().filter(t => S.lineOf[t.span[0]] <= li && S.lineOf[t.span[1]] >= li);
      const last = on[on.length - 1]; if (!last) return;
      last.flag = 'incomplete';
      const lineFrom = S.starts[li], lineTo = lineFrom + l.words.length - 1;
      const whole = takes.filter(e => e.span && !e.keep && e.span[0] <= lineFrom + 1 && e.span[1] >= lineTo - 1);
      if (whole.length) last.alt = whole[whole.length - 1].i;
    }
  });
  takes.forEach((t, k) => { if (t.keep && !t.flag && stutterAt(W[k])) t.flag = 'stutter'; });
  // what is left for his ear: a kept take whose every reading has an error, or one only whisper could place
  takes.forEach(t => {
    if (!t.keep) return;
    const e = (t.err || []).filter(x => x.kind !== 'repeat');   // repeats inside a kept take are cut out at --stage cut
    const len = t.span ? t.span[1] - t.span[0] + 1 : 0;
    // a slip is a word or two in a take both readings place firmly (5+ script words, whisper matching 60%+ of its own);
    // a short fragment is easily placed on the wrong line (2-4 words), so its differences are not judged as slips
    if (e.length && len < 5) { /* fragment: the gap-fill and retake rules decide it */ }
    else if (e.length && e.length <= 2 && e.length <= len * 0.25 && t.wcov >= 0.6) { t.flag = t.flag ? t.flag + ', speech error' : 'speech error'; t.slip = true; t.reason = [t.reason, e.map(errText).join('; ')].filter(Boolean).join('; '); }
    else if (e.length && !t.flag) { t.flag = 'reworded'; t.reason = `both readings differ from the script here (his own wording, or placed on the wrong line): ${e.map(errText).join('; ')}`; }
  });
  return { takes, missing };
}

/* Segments of the cut, from the raw islands, the kept set and the pacing caps. edit = { keep, trim, sections, fps,
   maxGap, minJoin, maxJoin, sectionGap, endTail, pre, joins? }; joins = { "<island>": seconds of pause after it }. Exactly the segment code of the two hand-cut projects'
   source/edit.js: every cut sits in a pause, every edge on the frame grid, pauses are his own and capped. */
function planSegments(I, E) {
  const trim = E.trim || {};
  const joins = E.joins || {};
  const keep = new Set(E.keep);
  const sections = E.sections || [];
  const fr = x => Math.round(x * E.fps) / E.fps;
  const clamp = (x, lo, hi) => Math.max(lo, Math.min(hi, x));
  const byI = new Map(I.map((o, k) => [o.i, k]));
  const prevOf = o => I[byI.get(o.i) - 1], nextOf = o => I[byI.get(o.i) + 1];
  const span = o => ({ a: (trim[o.i] && trim[o.i].a) || o.a, b: (trim[o.i] && trim[o.i].b) || o.b });
  const before = o => (trim[o.i] && trim[o.i].a ? trim[o.i].room : o.a - (prevOf(o) ? prevOf(o).b : 0));
  const after = o => (trim[o.i] && trim[o.i].b ? trim[o.i].room : (nextOf(o) ? nextOf(o).a : o.b + 2) - o.b);
  const K = I.filter(o => keep.has(o.i));
  const segs = [];
  K.forEach((o, k) => {
    const { a, b } = span(o);
    const next = K[k + 1];
    const lead = k === 0 ? Math.min(0.3, before(o)) : segs[k - 1].leadNext;
    let tail, leadNext = 0;
    if (next) {
      const adjacent = byI.get(next.i) === byI.get(o.i) + 1 && !(trim[o.i] && trim[o.i].b) && !(trim[next.i] && trim[next.i].a);
      const room = adjacent ? span(next).a - b : after(o) + before(next) - 0.08;
      // joins: a pause chosen per join (mid-sentence joins run on, sentence joins stay short); never more than the raw has
      const gap = joins[o.i] != null ? Math.min(joins[o.i], room)
        : sections.includes(next.i) ? Math.min(E.sectionGap, room)
        : adjacent ? Math.min(room, E.maxGap)
        : clamp(Math.min(after(o), before(next)), E.minJoin, E.maxJoin);
      tail = Math.min(gap - E.pre, after(o) - 0.03);
      leadNext = Math.min(gap - tail, before(next) - 0.03);
    } else tail = Math.min(E.endTail, after(o));
    segs.push({ i: o.i, s: fr(a - lead), e: fr(b + tail), leadNext, text: o.text });
  });
  for (let k = 1; k < segs.length; k++) if (segs[k].s < segs[k - 1].e) throw new Error(`overlap at island ${segs[k].i}`);
  let t = 0;
  const edl = segs.map(g => { const d = g.e - g.s; const r = { i: g.i, raw: [+g.s.toFixed(4), +g.e.toFixed(4)], cut: [+t.toFixed(4), +(t + d).toFixed(4)], text: g.text }; t += d; return r; });
  return { segs, edl, length: t };
}

/* the island that opens each script section (for the fuller pause before a section): first kept island whose first
   line belongs to a new section */
function sectionStarts(takes, script) {
  if (!script) return [];
  const secOf = new Map(script.lines.map(l => [l.id, l.section]));
  // forward only, confirmed by the next take: a short fragment that fuzzy-matches a line elsewhere ("0.0.0.0") must not
  // flip the section back and forth (localhost: 78 starts for 15 sections, every one a longer pause)
  const K = takes.filter(t => t.keep && t.lines.length), out = [];
  let cur = null;
  K.forEach((t, k) => {
    const s = secOf.get(t.lines[0]), next = K[k + 1];
    if (cur == null) { cur = s; return; }
    if (s > cur && (!next || secOf.get(next.lines[0]) >= s)) { out.push(t.i); cur = s; }
  });
  return out;
}

/* What each kept island's END is, read off the script: 'sentence' when the take reaches the last word of its script line
   (one word of slack: the aligner can miss a swallowed last word), 'section' when the next kept take opens a new
   section, else 'mid' (the sentence goes on in the next take). Whisper's punctuation is never used here: it puts a period
   on every fragment. Returns { "<island>": kind }. */
function joinKinds(takes, script) {
  if (!script) return {};
  const S = scriptIndex(script);
  const lineEnd = li => (li + 1 < S.starts.length ? S.starts[li + 1] : S.words.length) - 1;
  const secs = new Set(sectionStarts(takes, script));
  const K = takes.filter(t => t.keep && t.span);
  const out = {};
  K.forEach((t, k) => {
    const next = K[k + 1];
    if (!next) return;
    if (secs.has(next.i)) out[t.i] = 'section';
    else {
      // whisper may miss the line's last word or two ("Day bug" heard as "debug": the take placed two words short and
      // its join read as mid-sentence, so "bug." ran into the next line); a take ending in sentence punctuation within
      // three words of the line end ends the sentence
      const left = lineEnd(S.lineOf[t.span[1]]) - t.span[1];
      out[t.i] = left <= 1 || (left <= 3 && /[.?!]["')\]]?$/.test(String(t.text || '').trim())) ? 'sentence' : 'mid';
    }
  });
  return out;
}

/* The paced cut (edit.json has `pace`): every pause between two voiced pieces, inside an island or between islands,
   gets his length, not one fixed gap. Pieces are the islands' voiced spans (`v`, from rough-cut's voicing pass; the
   -38 dB island edges keep breath and lip noise that read as pauses). A pause where he simply paused (adjacent in the
   raw) is ranked against the others of its kind in this recording and given his pause at that rank (renderer/pace.js
   rankMap over assets/pace/house.json), so short stays short, long stays a little longer, and the spread is his. A
   join over a cut-out retake has no natural pause to rank: it gets his typical one (house.retake). Hand `joins` win.
   A pause is never longer than the silence the raw has there: the cut only removes. house = loadHouse(); scale = the
   picked variant (tight 0.75, relaxed 1.3). Returns planSegments' shape plus `joins` [{ after, kind, natural, raw, out }]. */
function planPaced(I, E, house, scale = 1) {
  const { rankMap } = require('./pace');
  const trim = E.trim || {}, hand = E.joins || {}, kinds = E.kinds || {};
  const sections = new Set(E.sections || []);
  const fr = x => Math.round(x * E.fps) / E.fps;
  const byI = new Map(I.map((o, k) => [o.i, k]));
  // in the order keep lists them: a passage re-recorded later in the take is cut in where the script has it
  // (race-conditions: the Redis intro re-read at 37:48 goes before the 35:17 transfer lines)
  const K = E.keep.map(i => I[byI.get(i)]).filter(Boolean);
  // the voiced pieces of each kept island, inside its trim and outside its cuts (E.cut[i] = [[x, y], …]: a stretch said
  // twice inside one island, "a tool / a tool that tries", taken out from a dip before it to a dip after it). A trim or
  // cut that falls inside his voice is a hard edge: no lead or tail reaches back into the words it removed (a trim set
  // at the island's own edge keeps the usual room)
  const pieces = [];
  let range = 0;
  K.forEach(o => {
    const v0 = o.v && o.v.length ? o.v : [[o.a, o.b]];
    const lo = (trim[o.i] && trim[o.i].a) || o.a, hi = (trim[o.i] && trim[o.i].b) || o.b;
    const ranges = [{ a: lo, b: hi, hardA: lo > v0[0][0] + 0.02, hardB: hi < v0[v0.length - 1][1] - 0.02 }];
    for (const [x, y] of [...((E.cut || {})[o.i] || [])].sort((m, n) => m[0] - n[0])) {
      const r = ranges[ranges.length - 1];
      if (x <= r.a || y >= r.b) continue;
      ranges.splice(ranges.length - 1, 1, { a: r.a, b: x, hardA: r.hardA, hardB: true }, { a: y, b: r.b, hardA: true, hardB: r.hardB });
    }
    const vk = o.vk || [];
    ranges.forEach((r, ri) => {
      let v = v0.map(([x, y], k) => [Math.max(x, r.a), Math.min(y, r.b), k]).filter(([x, y]) => y - x > 0.02);
      if (!v.length) v = [[r.a, r.b, -1]];
      v.forEach((p, k) => pieces.push({ i: o.i, r: range, a: p[0], b: p[1], innerKind: k + 1 < v.length ? (vk[p[2]] || 'mid') : null,
        last: ri === ranges.length - 1 && k === v.length - 1, text: o.text, bound: [k === 0 && r.hardA ? r.a : null, k === v.length - 1 && r.hardB ? r.b : null] }));
      range++;
    });
  });
  // the raw silence around each piece (how far the cut may reach without taking in other speech)
  const rawPrev = (p, k) => (p.bound[0] != null ? p.bound[0] : k > 0 && pieces[k - 1].i === p.i ? pieces[k - 1].b : (() => { const q = I[byI.get(p.i) - 1]; return q ? (q.v && q.v.length ? q.v[q.v.length - 1][1] : q.b) : 0; })());
  // a hand trim end past the voice still caps the tail: without it the final tail runs on to the next island, which can be
  // a noise (encryption-vs-hashing 174: a thump at 5:45.8 the edge guard then refused, with no edit.json value to fix it)
  const trimCap = p => (p.last && trim[p.i] && trim[p.i].b) || Infinity;
  const rawNext = (p, k) => Math.min(trimCap(p), p.bound[1] != null ? p.bound[1] : k + 1 < pieces.length && pieces[k + 1].i === p.i ? pieces[k + 1].a : (() => { const q = I[byI.get(p.i) + 1]; return q ? (q.v && q.v.length ? q.v[0][0] : q.a) : (E.dur || p.b + 2); })());
  // the joins and their kinds
  const J = [];
  for (let k = 0; k + 1 < pieces.length; k++) {
    const p = pieces[k], q = pieces[k + 1];
    const sameRange = p.r === q.r, sameIsland = p.i === q.i;
    const adjacent = sameRange || (!sameIsland && byI.get(q.i) === byI.get(p.i) + 1 && p.bound[1] == null && q.bound[0] == null && !(trim[p.i] && trim[p.i].b) && !(trim[q.i] && trim[q.i].a));
    const kind = sameRange ? p.innerKind : sameIsland ? 'mid' : sections.has(q.i) ? 'section' : (kinds[p.i] || (q.a - p.b >= 0.5 ? 'sentence' : 'mid'));
    const after = rawNext(p, k) - p.b, before = q.a - rawPrev(q, k + 1);
    // margins keep a retake's edges off other speech; a hard edge (trim or cut) is already in a dip, so it needs none
    const mt = p.bound[1] != null ? 0 : 0.02, ml = q.bound[0] != null ? 0 : 0.02;
    J.push({ after: p.i, kind, natural: adjacent, raw: +(q.a - p.b).toFixed(3), room: adjacent ? q.a - p.b : after + before - 2 * (mt + ml), tailRoom: after - mt, leadRoom: before - ml, hand: !sameIsland ? hand[p.i] : undefined });
  }
  // comma joins rank with the mid pauses, then never fall below house.retake.comma (below)
  for (const kind of ['mid', 'sentence', 'section']) {
    const nat = J.filter(j => j.natural && (j.kind === kind || (kind === 'mid' && j.kind === 'comma')) && j.hand == null);
    rankMap(nat.map(j => j.raw), house[kind], scale).forEach((v, n) => { nat[n].out = v; });
  }
  J.forEach(j => {
    if (j.hand != null) j.out = j.hand;
    else if (j.out == null) j.out = (house.retake[j.kind] || house.retake.sentence) * scale;
    // a comma pause never shrinks below house.retake.comma: ranked with the mid pauses (0.08-0.14 s) his own 0.4-0.5 s
    // comma pauses were cut to nothing ("run them, / and a"); the raw still caps it below
    if (j.hand == null && j.kind === 'comma') j.out = Math.max(j.out, house.retake.comma * scale);
    // the tables are word-edge pauses, the plan is voice-edge pauses (house.edgeBias); hand joins are taken as given
    if (j.hand == null) j.out = Math.max(0.04, j.out - (house.edgeBias || 0));
    j.out = +Math.max(0, Math.min(j.out, j.room)).toFixed(3);
    // continuity: a natural pause already inside his band stays whole (no cut) when trimming it would save only a sliver;
    // every cut is a jump of the head, and many small ones read as cut every second (house.continuity)
    const c = house.continuity;
    if (c && j.natural && j.hand == null && j.raw - j.out < c.minTrim && j.raw + (house.edgeBias || 0) <= (c.keep[j.kind] || c.keep.sentence) * scale) j.out = j.raw;
    // long holds (he looks at the lens between sentences) lose a third, never below the floor (house.longPause)
    const lp = house.longPause;
    if (lp && j.hand == null && j.out > lp.over * scale) j.out = +Math.max(lp.floor * scale, j.out * lp.scale).toFixed(3);
  });
  // segments: a piece runs from its lead to its tail; the pause is split so the next word gets `pre` (or a third)
  const segs = [];
  pieces.forEach((p, k) => {
    const jOut = J[k];
    let lead;
    if (k === 0) lead = Math.min(house.lead, p.a - rawPrev(p, 0));
    else lead = segs[k - 1].leadNext;
    let tail, leadNext = 0;
    if (jOut) {
      const g = jOut.out;
      leadNext = Math.max(0, Math.min(Math.max(house.pre, g / 3), jOut.leadRoom, g));
      tail = Math.max(0, Math.min(g - leadNext, jOut.tailRoom));
      leadNext = Math.max(0, Math.min(g - tail, jOut.leadRoom));
    } else tail = Math.min(k === pieces.length - 1 ? (house.finalTail || house.endTail) : house.endTail, rawNext(p, k) - p.b - 0.02);
    segs.push({ i: p.i, s: fr(p.a - Math.max(0, lead)), e: fr(p.b + Math.max(0, tail)), leadNext, text: p.last ? p.text : '',
      va: p.a, vb: p.b, prev: rawPrev(p, k), next: rawNext(p, k), kindAfter: jOut ? jOut.kind : null });
  });
  // a pause kept at its full raw length leaves the two pieces touching (same island or the next one): one segment, no cut
  // (never across a gain change: the voice's level is set per island range, E.gain)
  const gainAt = i => (E.gain || []).findIndex(r => i >= r.from && i <= r.to);
  const merged = [];
  for (const g of segs) {
    const last = merged[merged.length - 1];
    if (last && g.s <= last.e + 1e-6 && g.s >= last.s && gainAt(g.i) === gainAt(last.i)) { last.e = Math.max(last.e, g.e); last.text = [last.text, g.text].filter(Boolean).join(' '); Object.assign(last, { vb: g.vb, next: g.next, kindAfter: g.kindAfter }); }
    else merged.push({ ...g });
  }
  // overlap only exists going forward in the raw; a jump back to an earlier passage (keep order) is not an overlap
  for (let k = 1; k < merged.length; k++) if (merged[k].s >= merged[k - 1].s && merged[k].s < merged[k - 1].e - 1e-6) merged[k].s = merged[k - 1].e;
  return { ...edlOf(merged), joins: J.map(({ after, kind, natural, raw, out }) => ({ after, kind, natural, raw, out })) };
}

const edlOf = segs => {
  let t = 0;
  const edl = segs.map(g => { const d = g.e - g.s; const r = { i: g.i, raw: [+g.s.toFixed(4), +g.e.toFixed(4)], cut: [+t.toFixed(4), +(t + d).toFixed(4)], text: g.text }; t += d; return r; });
  return { segs, edl, length: t };
};

/* Hard cuts that land on his holds. He records with intent: at a retake he pauses and holds the same posture, so the
   hold before the retake matches the hold after it. The plan places each cut by the audio alone (the incoming side starts
   just before the first word, when he is already leaning in), so the head jumps. For every picture cut (segments that do
   not abut in the raw) this picks the outgoing end x anywhere in the silence after the outgoing voice and the incoming
   start y anywhere in the silence before the incoming voice, where the two frames match best (diffAt(cut)(x, y): the
   last outgoing frame before x against the frame at y), with the pause (x - voice end) + (voice start - y) kept within
   his band (opts.maxPause[kind], voice-edge seconds) and near the planned pause (lambda per second of change). A cut
   moves only when it beats the planned edges by minGain. The voice moves with the picture (same segments): lips stay in
   sync. Measured on the localhost raw: frame jumps 4.5→2.5, 6.1→2.0, 3.4→0.7; a real posture change stays.
   Returns a new plan plus moved: [{ k, before, after, pause }]. */
function matchCuts(plan, diffAt, opts) {
  const { fps, maxPause, lambda = 4, minGain = 0.15, reach = 1.5, only } = opts;
  const fr = x => Math.round(x * fps) / fps;
  const segs = plan.segs.map(g => ({ ...g })), moved = [];
  for (let k = 0; k + 1 < segs.length; k++) {
    const g = segs[k], h = segs[k + 1];
    if (Math.abs(h.s - g.e) < 1e-6 || g.vb == null || h.va == null || (only && !only(g, h))) continue;
    const planned = (g.e - g.vb) + (h.va - h.s);
    const cap = Math.max(planned, (maxPause && maxPause[g.kindAfter]) || planned);
    const diff = diffAt({ k, out: [g.vb, Math.min(g.next, g.e + reach)], in: [Math.max(h.prev, h.s - reach), h.va] });
    const now = diff(g.e, h.s);
    const ordered = h.s >= g.e;   // the incoming take comes later in the raw: never play a stretch twice
    let best = null;
    for (let x = fr(g.vb + 0.03); x <= Math.min(g.next - 0.02, g.e + reach) + 1e-9; x = fr(x + 1 / fps))
      for (let y = fr(Math.max(h.prev + 0.02, h.s - reach)); y <= h.va - 0.04 + 1e-9; y = fr(y + 1 / fps)) {
        if (ordered && y < x) continue;
        const pause = (x - g.vb) + (h.va - y);
        if (pause > cap + 1e-9 || pause < planned - 0.05) continue;
        const score = diff(x, y) + lambda * Math.abs(pause - planned);
        if (!best || score < best.score) best = { x, y, score, d: diff(x, y), pause };
      }
    if (!best || best.score >= now * (1 - minGain)) continue;
    moved.push({ k, i: [g.i, h.i], before: +now.toFixed(2), after: +best.d.toFixed(2), pause: [+planned.toFixed(3), +best.pause.toFixed(3)] });
    g.e = best.x; h.s = best.y;
  }
  return { ...plan, ...edlOf(segs), moved };
}

/* The voice of a cut, spliced in memory. src = raw samples (float, mono), segs = [{s, e, i}] in raw seconds. A join is an
   equal-power crossfade of `xfade` seconds centred on the cut, reading half of it past each edge (still silence: a
   piece's tail always leaves 0.02 s before other speech), so the room tone runs straight through instead of dipping to
   nothing for 16 ms at every cut (xfade 0 restores that dip). Lengths are unchanged (sum of the segments), so the voice stays on the picture. */
function spliceVoice(src, segs, SR, { xfade = 0.03, edgeFade = 0.008, gainOf = () => 1 } = {}) {
  const lens = segs.map(g => Math.round((g.e - g.s) * SR));
  const out = new Float32Array(lens.reduce((m, x) => m + x, 0));
  const half = Math.round(xfade * SR / 2), edgeN = Math.max(1, Math.round(edgeFade * SR));
  let w = 0;
  segs.forEach((g, k) => {
    const a0 = Math.round(g.s * SR), len = lens[k], k0 = gainOf(g.i);
    const fadeIn = k > 0 ? half : 0, fadeOut = k + 1 < segs.length ? half : 0;
    // each segment is written from (start - fadeIn) to (end + fadeOut); its neighbour overlaps those halves
    for (let j = -fadeIn; j < len + fadeOut; j++) {
      const o = w + j;
      if (o < 0 || o >= out.length) continue;
      let amp;
      if (j < fadeIn) amp = Math.sin(Math.PI / 4 * (1 + (j + 0.5) / Math.max(1, fadeIn)));          // rises 0 → 1 across the join
      else if (j >= len - fadeOut) amp = Math.cos(Math.PI / 4 * (1 + (j - len + 0.5) / Math.max(1, fadeOut)));   // falls 1 → 0
      else amp = 1;
      // the ends of the cut, and every join when xfade is 0 (the old 8 ms dip, kept for hand-cut projects)
      if ((k === 0 || !half) && j < edgeN) amp *= j / edgeN;
      if ((k === segs.length - 1 || !half) && j > len - 1 - edgeN) amp *= Math.max(0, len - 1 - j) / edgeN;
      out[o] += (src[a0 + j] || 0) * amp * k0;
    }
    w += len;
  });
  return out;
}

/* the cut plan for an edit.json: paced (his band) when it names a pace, the old fixed caps otherwise (hand-cut projects) */
function planCut(I, E, house) {
  if (!E.pace) return planSegments(I, E);
  const scale = typeof E.pace === 'number' ? E.pace : (house.variants[E.pace] || 1);
  return planPaced(I, E, house, scale);
}

const PACING = { maxGap: 0.6, minJoin: 0.3, maxJoin: 0.55, pre: 0.06, fade: 0.008, sectionGap: 0.85, endTail: 0.3 };

/* Whisper's word times on a long raw smear across silences ("localhost," 16.7-22.8 s), so a word's middle often lands in
   a pause between islands and the word is lost (794 of 2,530 on the localhost raw). Each word goes to the island it
   overlaps most, else the nearest one within 0.5 s. Mutates: sets o.words on every island. */
function assignWords(islands, words) {
  islands.forEach(o => { o.words = []; });
  for (const w of words) {
    let best = null, bo = 0;
    for (const o of islands) { const ov = Math.min(w.e, o.b) - Math.max(w.s, o.a); if (ov > bo) { bo = ov; best = o; } }
    if (!best) { let d = 0.5; for (const o of islands) { const dd = Math.max(o.a - w.e, w.s - o.b); if (dd < d) { d = dd; best = o; } } }
    if (best) best.words.push(w);
  }
  return islands;
}
/* An island to transcribe alone: no words, low confidence, or under 1.5 words a second over 0.6 s (he speaks ~3 a second;
   whisper's full pass skips repeated readings, which are the retakes the match must see). */
function isDoubtful(o) {
  const n = o.words.length, len = o.b - o.a;
  return !n || o.words.reduce((m, w) => m + (w.p || 0), 0) / n < 0.55 || (len >= 0.6 && n / len < 1.5);
}

/* Restarts the take match misses (localhost, 2026-11-22: "Now! / Now, our request…", "Let's get… / Let's test…",
   "and… / and localhost…", "In 2025, Vite patched a bug" twice, "It only answers / it only answers on the doors", "the
   network / the network interface", "with its own small localhost / with its own localhost"). For each pair of kept
   islands in a row, the first is a false start when:
   - it has no words at all (typing, a breath: noise);
   - its sound comes back at the start of the next island (echo: subsequence-DTW cost of MFCCs, scripts/echo.py; whisper
     hears the two readings differently, "the next walk" / "the network interface", and drops repeats, so the ear-level
     test leads): under echo.sure, or under echo.maybe when the script does not explain the pair (the first island cannot
     be placed in the script, or the next one re-reads its words);
   - or its words, fuzzy on characters, are the opening of the next island (minSim), or it trails off and both open on
     the same word.
   Never when both place in the script one after the other (a line that really repeats a phrase: "My localhost is my
   machine. Your localhost is yours."). Measured on localhost: restarts echo 2.08-2.44, neighbours 2.42 and up, the
   lowest of those script-consecutive. Returns [{ i, next, why }]. */
function restarts(keep, textOf, o = {}) {
  const { minSim = 0.6, maxWords = 10, scriptWords = null, echo = {}, sure = 2.25, maybe = 2.5 } = o;
  const lev = (a, b) => {
    const d = Array.from({ length: b.length + 1 }, (_, k) => k);
    for (let x = 1; x <= a.length; x++) {
      let prev = d[0]; d[0] = x;
      for (let y = 1; y <= b.length; y++) { const t = d[y]; d[y] = Math.min(d[y] + 1, d[y - 1] + 1, prev + (a[x - 1] === b[y - 1] ? 0 : 1)); prev = t; }
    }
    return d[b.length];
  };
  // a placement needs three matched words: two ("all … the") land anywhere in a long script
  const place = w => { if (!scriptWords || w.length < 3) return null; const al = alignIsland(w, scriptWords); return al.coverage >= 0.5 && al.matched >= 3 ? al : null; };
  const out = [];
  keep.forEach((i, k) => {
    const raw = (textOf(i) || '').trim(), w = normWords(raw);
    if (!w.length) { out.push({ i, next: keep[k + 1], why: 'no speech' }); return; }
    const j = keep[k + 1];
    if (j == null) return;
    const v = normWords(textOf(j) || '');
    const pa = place(w), pb = place(v);
    if (pa && pb && pb.from >= pa.to - 1 && pb.from - pa.to <= 12) return;   // the script reads them one after the other
    const e = echo[`${i}>${j}`];
    if (e != null && (e < sure || (e < maybe && (!pa || (pb && pb.from < pa.to - 1))))) { out.push({ i, next: j, why: `restart (sounds again in ${j}, echo ${e})` }); return; }
    if (!v.length || w.length > maxWords) return;
    const a = w.join(' '), b = v.join(' ').slice(0, a.length);
    const sim = 1 - lev(a, b) / Math.max(a.length, 1);
    const trails = /(\.\.\.|…|-)\s*$/.test(raw) && w[0] === v[0];
    if (sim >= minSim || trails) out.push({ i, next: j, why: `restart, said again in ${j}` });
  });
  return out;
}

/* The end of one kept take said again at the start of the next. localhost: "and one on 127.0.0. / 127.0.0.3" (he
   stopped mid address and read it again as a new take); restarts() only compares whole takes, so it stayed in.
   wordsOf(i) = the take's words [{ w, s, e }] timed inside its island and trim (each island is transcribed with 0.15 s
   of padding, so whisper reads the neighbours' first or last word: those words are not the take's). The last n words of
   take i sound like the first n of the next (characters, minSim; "127.0.0.0" against "127.0.0.3" is a stopped address)
   and the script does not say them twice there (a word or two may sit between: "the unspecified address, an address").
   One word alone must be a real word (3+ characters, not a stop word). The whole take repeating is restarts()' case.
   Returns [{ i, next, n, from, why }]: from = index in wordsOf(i) of the first repeated word. */
const STOP = new Set('a an the and or but so to of in on at it is be we i you that this its it\'s'.split(' '));
function tailRepeats(keep, wordsOf, o = {}) {
  const { minSim = 0.8, maxN = 6, scriptWords = null } = o;
  const script = scriptWords ? ' ' + scriptWords.join(' ') + ' ' : null;
  const esc = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const lev = (a, b) => {
    const d = Array.from({ length: b.length + 1 }, (_, k) => k);
    for (let x = 1; x <= a.length; x++) {
      let prev = d[0]; d[0] = x;
      for (let y = 1; y <= b.length; y++) { const t = d[y]; d[y] = Math.min(d[y] + 1, d[y - 1] + 1, prev + (a[x - 1] === b[y - 1] ? 0 : 1)); prev = t; }
    }
    return d[b.length];
  };
  const toks = i => (wordsOf(i) || []).map((w, k) => ({ k, t: normWords(w.w).join(' ') })).filter(x => x.t);
  const out = [];
  for (let k = 0; k + 1 < keep.length; k++) {
    const A = toks(keep[k]), B = toks(keep[k + 1]);
    for (let n = Math.min(maxN, A.length - 1, B.length); n >= 1; n--) {
      const sa = A.slice(-n).map(x => x.t).join(' '), pb = B.slice(0, n).map(x => x.t).join(' ');
      if (1 - lev(sa, pb) / Math.max(sa.length, pb.length) < minSim) continue;
      if (n === 1 && (STOP.has(sa) || sa.replace(/\s/g, '').length < 3)) continue;
      if (script && new RegExp(` ${esc(sa)} (\\S+ ){0,2}${esc(pb)} `).test(script)) break;
      out.push({ i: keep[k], next: keep[k + 1], n, from: A[A.length - n].k, why: `"${sa}" said again at the start of ${keep[k + 1]}` });
      break;
    }
  }
  return out;
}

/* A restart heard only when the chunk is transcribed on its own. ci-cd-pipeline review 1 (2026-12-02: "A config is
   repeated twice", "so it's is repeated", "and built, then built"): whisper read "A con- / a config file", "so it's /
   so it works" and "builds / then builds" as ONE phrase over the whole segment, and echo.py did not hear them either.
   chunkWords = a short stretch between two dips, transcribed alone; nextWords = the words that follow it in the cut.
   It is a restart when every word of the chunk starts what follows (from its first word, or after one lead-in word:
   "builds / then builds"), the last chunk word allowed to be cut off ("con" → "config", "it's" → "it"). A line the
   script itself repeats there is not one. Returns { n, offset, why } or null. */
const CONNECT = new Set('and then so but or now because'.split(' '));
function chunkRestart(chunkWords, nextWords, o = {}) {
  const { maxWords = 4, scriptWords = null } = o;
  const a = normWords(chunkWords.join(' ')), b = normWords(nextWords.join(' '));
  if (!a.length || a.length > maxWords || !b.length) return null;
  const base = t => t.replace(/'(s|re|ll|ve|d|m)$/, '');
  const same = (x, y, last) => x === y || base(x) === base(y) || (last && x.length >= 2 && (y.startsWith(x) || y.startsWith(base(x))));
  const script = scriptWords ? ' ' + scriptWords.join(' ') + ' ' : null;
  for (const offset of [0, 1]) {
    // a short word cut off, then said whole after a connective: "It's- / so it works" (ci-cd-pipeline 5:31, review 2)
    const cutShort = offset && a.length === 1 && CONNECT.has(b[0]) && b[1] && a[0] !== b[1] && (base(a[0]) === b[1] || b[1].startsWith(a[0]));
    if (offset && !cutShort && (STOP.has(a[0]) || a[0].length < 3 || a.length > 2)) continue;
    if (b.length < offset + a.length) continue;
    // "and builds" / "then builds": the opening connective swapped on the second try (ci-cd-pipeline 8:16)
    const swapped = (x, y, k) => !offset && k === 0 && a.length >= 2 && x !== y && CONNECT.has(x) && CONNECT.has(y);
    if (!a.every((x, k) => same(x, b[offset + k], k === a.length - 1) || swapped(x, b[offset + k], k))) continue;
    if (a.length === 1 && !offset && STOP.has(a[0]) && b.length > 1 && b[1] === a[0]) continue;
    const said = a.join(' '), then = b.slice(0, offset + a.length).join(' ');
    if (script && script.includes(` ${said} ${then} `)) continue;   // the script says it twice there
    return { n: a.length, offset, why: `"${said}" then "${then}…" (restart inside the take)` };
  }
  return null;
}

// picture chunks: each is one forward read of the raw through a select filter, which keeps frames in raw order and reads from just before its
// first span, so a span that jumps back (keep order puts a later re-recording first) starts a new chunk or its frames are lost
function pictureChunks(spans, max = 40) {
  const out = [];
  for (const g of spans) {
    const c = out[out.length - 1], l = c && c[c.length - 1];
    if (!c || c.length >= max || g.s < l.e - 1e-6) out.push([g]); else c.push(g);
  }
  return out;
}

/* A chunk whisper reads as nothing alone ("A con-" at 3:09 was "(speaking in foreign language)"), read again with the
   words after it as the prompt. Prompted, whisper is unsteady on a fragment ("a co" one run, "a call" the next), so it
   counts as a restart when the read starts like the next words and stops short of them: every word but the last the
   same, the last one different ("a call" / "a config"). A read that repeats the next words whole is the prompt talking. */
function promptedRestart(heard, nextWords, o = {}) {
  const a = normWords(heard.join(' ')), b = normWords(nextWords.join(' '));
  if (!a.length || a.length > b.length) return null;
  const r = chunkRestart(a, b, o), x = a[a.length - 1];
  if (r && x !== b[r.offset + r.n - 1] && b[r.offset + r.n - 1].startsWith(x)) return r;
  if (a.length < 2 || !a.slice(0, -1).every((w, k) => w === b[k]) || x === b[a.length - 1]) return null;
  const said = a.join(' '), then = b.slice(0, a.length).join(' ');
  if (o.scriptWords && (' ' + o.scriptWords.join(' ') + ' ').includes(` ${said} `)) return null;
  return { n: a.length, offset: 0, why: `"${said}" (a fragment whisper reads only with a prompt) then "${then}…" (restart inside the take)` };
}
/* Joins between kept takes that fall on a comma, colon or semicolon in the script ("The runner starts with nothing, /
   so it catches…"). A join over a cut-out retake is planned as mid-sentence, his typical 0.1 s word-edge pause, which
   comes out at no pause at all once voice edges are planned (ci-cd-pipeline review 2: "There should be a slight pause
   between 'The runner starts with nothing' and 'so it catches'"). Matched on the last two words of a take and the first
   two of the next; a take whose words whisper missed is left as it is. Returns the island ids whose join is a comma. */
function commaJoins(I, keep, script) {
  if (!script) return [];
  const words = [], mark = [];
  for (const l of script.lines) {
    const toks = l.text.split(/\s+/), per = toks.map(t => normWords(t));
    if (per.flat().length !== l.words.length) { l.words.forEach(w => { words.push(w); mark.push(false); }); continue; }
    per.forEach((ws, k) => ws.forEach((w, j) => { words.push(w); mark.push(j === ws.length - 1 && /[,;:\u2013\u2014]["'\u201d\u2019)]*$/.test(toks[k])); }));
  }
  const by = new Map(I.map(o => [o.i, o])), out = [];
  for (let k = 0; k + 1 < keep.length; k++) {
    const A = normWords(String((by.get(keep[k]) || {}).text || '')).slice(-2), B = normWords(String((by.get(keep[k + 1]) || {}).text || '')).slice(0, 2);
    if (A.length < 2 || B.length < 2) continue;
    for (let i = 1; i + 2 < words.length; i++) {
      if (words[i - 1] === A[0] && words[i] === A[1] && words[i + 1] === B[0] && words[i + 2] === B[1]) { if (mark[i]) out.push(keep[k]); break; }
    }
  }
  return out;
}
module.exports = { scriptSounds, wordTokens, errText, STOP, commaJoins, promptedRestart, pictureChunks, edlOf, restarts, tailRepeats, chunkRestart, matchCuts, assignWords, isDoubtful, parseScript, normWords, looksLikeCode, alignIsland, chooseTakes, planSegments, planPaced, planCut, spliceVoice, joinKinds, sectionStarts, stutterAt, PACING };
