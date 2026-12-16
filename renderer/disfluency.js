/* Repeats, clipped words and pauses, read from a VERBATIM transcript (scripts/verbatim.py: a CTC acoustic model that
   prints what was said, restarts included, with 20 ms word times). Whisper tidies speech, so every check built on its
   text missed "so no / so nobody", "A T- / A TCP header" and "long polling keeps each / long polling keeps each"
   (networking-one-tap review, 2026-12-05). Pure functions: words are [{ w, s, e }] in one timeline (raw or cut).
   CTC spellings are rough ("nopolin kips ichs"), so words are compared by a sound key, never letter for letter. */

const DEFAULTS = {
  maxN: 10,         // longest run (words) that can be said twice ("so your backend doesn't need the database IP" is 9)
  maxGap: 1.5,      // seconds between the end of the first run and the start of the second
  minChars: 4,      // a run shorter than this (sound key) only counts through the first-word rule
  sure: 0.8,        // key similarity for a sure repeat of 2+ words
  maybe: 0.62,      // key similarity worth a look
  part: 0.66,       // a cut-off word ("four- | four oh three", "it's go- | it's also going"): its key opens the later word this well
  firstGap: 0.15,   // first-word restart ("so no | so nobody"): the stop he makes before restarting
  scriptSim: 0.72,  // a run counts as in the script at this key similarity…
  saidSim: 0.8,    // the whole stretch as said (both runs) must match the script this closely to count as meant
  scriptMin: 8,     // …and only runs of this many key characters are looked up (a short key matches anywhere)
  lead: 0.06,       // a start edge closer than this before a word's first spike clips its onset
  tail: 0.05,       // an end edge closer than this after a word's last spike clips its release
  pauseLong: 0.5,   // a join pause (word edge to word edge) he hears as dead air…
  pauseShort: 0.25, // …and a sentence join he hears as rushed
  holdGap: 0.4,     // a gap between two words inside one voiced span over this is a hold (he looks at the lens), paced like a pause
  holdSentence: 0.6, // …and a hold this long is paced as a sentence pause, a shorter one as mid-sentence
  planLead: 0.08,   // the paced plan's voice edge before a word's first spike…
  planTail: 0.12,   // …and after its last spike
};

// a sound key: spellings a CTC model mixes up ("pollen"/"polling", "kips"/"keeps", "intenit"/"internet") read alike.
// His accent is non-rhotic ("sauce IP", "pots" for source, ports): an r before a consonant or at the end is dropped
function key(w) {
  let s = String(w).toLowerCase().replace(/[^a-z]/g, '').replace(/^kn/, 'n').replace(/(?<=[aeiou])r(?![aeiouy])/g, '');
  s = s.replace(/ph/g, 'f').replace(/ck|q|c(?=[aou])|c$/g, 'k').replace(/c/g, 's').replace(/z/g, 's').replace(/x/g, 'ks')
    .replace(/ng$/, 'n').replace(/[aeiouy]+/g, '*').replace(/(.)\1+/g, '$1').replace(/^h/, '').replace(/(?<=.)h/g, '');
  return s;
}

function lev(a, b) {
  const m = a.length, n = b.length;
  if (!m) return n;
  if (!n) return m;
  let prev = Array.from({ length: n + 1 }, (_, j) => j);
  for (let i = 1; i <= m; i++) {
    const cur = [i];
    for (let j = 1; j <= n; j++) cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    prev = cur;
  }
  return prev[n];
}

// how well `a` matches the start of `b` (free end in b): 1 = b opens with a
function prefixSim(a, b) {
  if (!a.length) return 0;
  let prev = Array.from({ length: b.length + 1 }, (_, j) => j), best = prev[0] === 0 && !b.length ? a.length : Infinity;
  for (let i = 1; i <= a.length; i++) {
    const cur = [i];
    for (let j = 1; j <= b.length; j++) cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    prev = cur;
  }
  best = Math.min(...prev);
  return 1 - best / a.length;
}

// approximate substring search (Sellers): every end position in `text` where `pat` matches with similarity >= sim
function fuzzyFind(pat, text, sim) {
  const k = Math.floor(pat.length * (1 - sim)), hits = [];
  let prev = Array.from({ length: pat.length + 1 }, (_, i) => i);
  for (let j = 1; j <= text.length; j++) {
    const cur = [0];
    for (let i = 1; i <= pat.length; i++) cur[i] = Math.min(prev[i] + 1, cur[i - 1] + 1, prev[i - 1] + (pat[i - 1] === text[j - 1] ? 0 : 1));
    if (cur[pat.length] <= k) hits.push(j);
    prev = cur;
  }
  return hits;
}

/* A script token as it is said: "3000" → three thousand, "443" → four hundred forty three, "192.168.1.20" → one nine two
   dot one six eight dot one dot twenty (an address is read digit by digit), so a number the script writes in digits can
   still match what the verbatim read hears. Anything else passes through. */
const ONES = 'zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen'.split(' ');
const TENS = ' ten twenty thirty forty fifty sixty seventy eighty ninety'.split(' ');
function sayInt(n) {
  if (n < 20) return [ONES[n]];
  if (n < 100) return [TENS[Math.floor(n / 10)], ...(n % 10 ? [ONES[n % 10]] : [])];
  if (n < 1000) return [ONES[Math.floor(n / 100)], 'hundred', ...(n % 100 ? sayInt(n % 100) : [])];
  if (n < 1e6) return [...sayInt(Math.floor(n / 1000)), 'thousand', ...(n % 1000 ? sayInt(n % 1000) : [])];
  return String(n).split('').map(d => ONES[+d]);
}
// an acronym with no vowel ("DNS", "TCP", "SSH") or of two letters ("IP") is said letter by letter: "dee en ess"
const LETTERS = { a: 'ay', b: 'bee', c: 'see', d: 'dee', e: 'ee', f: 'ef', g: 'jee', h: 'aitch', i: 'eye', j: 'jay', k: 'kay', l: 'el', m: 'em', n: 'en', o: 'oh', p: 'pee', q: 'cue', r: 'ar', s: 'ess', t: 'tee', u: 'you', v: 'vee', w: 'doubleyou', x: 'ex', y: 'why', z: 'zed' };
function spellNumber(w) {
  const raw = String(w).replace(/[^A-Za-z0-9.]/g, '');
  if (/^[A-Z]{2,5}s?$/.test(raw) && (raw.replace(/s$/, '').length === 2 || !/[AEIOU]/.test(raw))) return raw.replace(/s$/, '').toLowerCase().split('').map(c => LETTERS[c]);
  const t = String(w).replace(/[^0-9.]/g, '');
  if (!/\d/.test(t) || /[a-z]/i.test(String(w).replace(/[0-9.,:/%-]/g, ''))) return [w];
  const parts = t.split('.').filter(Boolean);
  if (parts.length > 1) return parts.flatMap((p, k) => [...(k ? ['dot'] : []), ...(p.length <= 2 ? sayInt(+p) : p.split('').map(d => ONES[+d]))]);
  return sayInt(+parts[0]);
}

/* The script as one sound-key string, with lookups: is a run (fuzzily) in it, and does it say a run twice in a row
   ("Nobody can read it. Nobody can change it", "layer by layer"), so the repeat is meant. */
function scriptIndex(scriptWords, cfg = DEFAULTS) {
  if (!scriptWords || !scriptWords.length) return null;
  const text = scriptWords.flatMap(spellNumber).map(key).join('');
  const cache = new Map();
  const find = (pat, sim = cfg.scriptSim) => { const id = pat + '@' + sim; if (!cache.has(id)) cache.set(id, pat.length >= cfg.scriptMin ? fuzzyFind(pat, text, sim) : []); return cache.get(id); };
  // the script in loose keys (th/d, t/d, wr/r, a plural s) for fit(): CTC spellings of his accent still land on it
  const looseText = scriptWords.flatMap(spellNumber).map(loose).join(' '), lcache = new Map();
  // edit distance from these words to the closest stretch of the script (letters, accents folded). Words keep a space
  // between them: keys are mostly consonants and vowel marks, so joined end to end a word lines up across a boundary
  const S_fit = words => {
    const pat = words.map(loose).join(' '), id = '#' + pat;
    if (!lcache.has(id)) {
      let prev = Array.from({ length: pat.length + 1 }, (_, i) => i), best = pat.length;
      for (let j = 1; j <= looseText.length; j++) {
        const cur = [0];
        for (let i = 1; i <= pat.length; i++) cur[i] = Math.min(prev[i] + 1, cur[i - 1] + 1, prev[i - 1] + (pat[i - 1] === looseText[j - 1] ? 0 : 1));
        if (cur[pat.length] < best) best = cur[pat.length];
        prev = cur;
      }
      lcache.set(id, best);
    }
    return lcache.get(id);
  };
  return {
    has: (pat, sim) => find(pat, sim).length > 0,
    fit: S_fit,
    // words i..j-1 heard as a first attempt: the script keeps them when the stretch reads closer to the script with them
    // than without ("that's active, active is faster" is the script; "honestly that's fine for thousands, honestly that's
    // fine for thousands of users" is a repeat). A boolean "reads as the script" at 0.7 cleared real repeats too.
    keeps: (words, i, j) => {
      const from = Math.max(0, i - 4), to = Math.min(words.length, j + (j - i) + 4);
      return S_fit(words.slice(from, to)) < S_fit([...words.slice(from, i), ...words.slice(j, to)]);
    },
    twice: (pat, within, sim) => { const h = find(pat, sim); for (let x = 0; x < h.length; x++) for (let y = x + 1; y < h.length; y++) { const d = h[y] - h[x]; if (d >= pat.length * 0.6 && d <= within) return true; } return false; },
  };
}

/* Runs said twice: a run of 1..maxN words, then (within maxGap s) a run that opens with the same sounds. Three ways in:
   echo   : 2+ words whose key opens the next words (sim >= maybe; sure at >= sure)
   word   : one word of minChars+ said again straight after it
   first  : a short run (1-2 words) stopped after a pause, the next run opening on the same first word ("so no | so nobody";
            "four | and four oh three" allows one word between)
   The script decides doubtful ones: a repeat it makes is skipped; a first run it lacks before a second run it has is a
   restart for sure. Returns [{ i, n, j, a, b, kind, sim, sure, text }]: words i..i+n-1 are the run said first (cut a..b). */
// one word heard twice: the same key, or "is"/"it's" (letters within one edit of the shorter)
// (a word under four letters must match exactly, apart from an apostrophe: "is" / "it's" yes, "it" / "in" no)
const wordLike = (x, y) => !!y && ((x.k === y.k && (x.k.length >= 2 || x.w === y.w))
  || (x.w[0] === y.w[0] && lev(x.w.replace(/'/g, ''), y.w.replace(/'/g, '')) <= 1 && (Math.min(x.w.length, y.w.length) >= 4 || /'/.test(x.w + y.w))));

// the opening words of two runs: the same word, or one heard short ("so" / "s", "back end" / "bac end")
const headLike = (x, y) => !!y && (wordLike(x, y) || (x.k[0] === y.k[0] && x.k[0] !== '*' && (x.k.startsWith(y.k) || y.k.startsWith(x.k) || prefixSim(x.k, y.k) >= 0.6)));

function restarts(words, o = {}) {
  const cfg = { ...DEFAULTS, ...o };
  const W = words.map(w => ({ ...w, k: key(w.w) }));
  const S = o.script || null, cands = [];
  for (let i = 0; i < W.length; i++) {
    for (let n = 1; n <= cfg.maxN && i + n < W.length; n++) {
      const A = W.slice(i, i + n), a = A.map(w => w.k).join('');
      for (const skip of [0, 1]) {
        const j = i + n + skip;
        if (j >= W.length || W[j].s - A[n - 1].e > cfg.maxGap) continue;
        const B = W.slice(j, j + n + 2), b = B.map(w => w.k).join('');
        let kind = null, sim = 0;
        // both runs open on the same word, or the cut drops a word ("is an encrypted remote which is | an encrypted…" is a
        // rotation of the real repeat, and cutting it would take "is" out)
        if (!skip && a.length >= cfg.minChars && headLike(A[0], B[0])) {
          // at the end of what was read, b can be shorter than a: compare what there is
          const end = b.length < a.length && j + B.length >= W.length && b.length >= Math.max(6, a.length * 0.7);
          sim = prefixSim(end ? a.slice(0, b.length) : a, b);
          if (sim >= cfg.maybe) kind = n === 1 ? 'word' : 'echo';
        }
        if (!kind && n <= 2 && A[0].k.length >= 1 && wordLike(A[0], B[0]) && W[j].s - A[n - 1].e >= cfg.firstGap && B.length > n
          && !(skip && n > 1)) { kind = 'first'; sim = prefixSim(a, b); }
        // a word cut off and said whole within the next two words: "four- | and four oh three", "it's go- | it's also going"
        if (!kind && n <= 2 && A[n - 1].k.length >= 2) {
          // a short cut-off (3 key chars or fewer) must open the whole word exactly, unless the run before it restarts too
          const ctx = n === 2 && wordLike(A[0], B[0]), cut = A[n - 1].k;
          const whole = W.slice(j, j + 3).find(x => x.k.length > cut.length && prefixSim(cut, x.k) >= (cut.length <= 3 && !ctx ? 1 : cfg.part));
          if (whole && (n === 1 || ctx) && W[j].s - A[n - 1].e >= cfg.firstGap / 2) { kind = 'part'; sim = prefixSim(cut, whole.k); }
        }
        // an acronym said letter by letter and started again ("HTTP- | HTTP/3"): CTC breaks the letters into different
        // words each time ("ich te b | cht to be three"), so compare the joined sound, a leading vowel dropped (review 3)
        if (!kind && !skip && n >= 2 && A.every(w => w.k.length <= 3) && W[j].s - A[n - 1].e >= cfg.firstGap) {
          const strip = x => x.replace(/^\*/, ''), sa = strip(a), sb = strip(b);
          const sp = sa.length >= 3 ? prefixSim(sa, sb) : 0;
          if (sp >= 0.75) { kind = 'spelled'; sim = sp; }
        }
        if (!kind) continue;
        // the stretch as said (first run, any word between, the second run) and the second run alone
        const said = W.slice(i, j + n).map(w => w.k).join(''), second = W.slice(j, j + n + 1).map(w => w.k).join('');
        if (S && S.twice(a, a.length + 40)) continue;                          // the script says it twice
        // the script says these words this way (a short stretch matches loosely almost anywhere among the spelled
        // acronyms: "ichte b ichte to" read as script at 0.8, so under 14 sounds it must match at 0.9; review 3)
        const saidSim = said.length < 14 ? Math.max(cfg.saidSim, 0.9) : cfg.saidSim;
        if (S && S.has(said, saidSim)) continue;
        // a numeral the script spells in digits is no evidence either way (CTC hears "one nine two")
        const digits = /\b(one|two|three|four|for|five|six|seven|eight|nine|ten|zero|oh|dot|twenty|thirty|forty|fifty|hundred|thousand)\b/.test(A.concat(B).map(w => w.w).join(' '));
        // sure by the script: the second run is in it and the stretch as said is not (the first run is extra)
        const scriptRestart = !digits && S && S.has(second) && !S.has(said, cfg.saidSim) && (kind !== 'echo' || sim >= 0.7);
        if (digits && sim < 0.75) continue;                                     // "one six eight dot one" sounds alike everywhere
        // sure = safe to cut without his ear: a phrase heard twice, a long word heard twice, or a two-word start stopped and
        // restarted that the script confirms ("so no | so nobody"). One-word and cut-off-word matches are only listed: on a
        // whole recording they fire on ordinary speech ("it | in", "the | replay that's the"), the dry run of 2026-12-05
        // the restart shape, whatever matched it ("so lo | so nobody" also reads as a weak echo): the first try stops on a
        // cut-off word ("lo" 0.10 s); a list ("or ISP, | or a public one", ISP 0.28 s) ends on a whole one
        const restartShape = n >= 2 && n <= 3 && !skip && sim >= 0.6 && wordLike(A[0], B[0]) && A[n - 1].e - A[n - 1].s <= 0.15 && W[j].s - A[n - 1].e >= 0.3 && !!scriptRestart;
        if (restartShape) kind = 'first';
        const sure = !digits && ((kind === 'echo' && sim >= cfg.sure && a.length >= 6)
          || (kind === 'word' && sim >= 0.9 && a.length >= 6)
          || restartShape);
        const cand = { i, n, j, a: A[0].s, b: W[j].s, kind, sim: +sim.toFixed(2), sure, text: `${A.map(w => w.w).join(' ')} | ${B.slice(0, n + 2).map(w => w.w).join(' ')}` };
        cands.push(cand);
      }
    }
  }
  // strongest first (sure, then closest, then longest), never two over the same words
  cands.sort((x, y) => (y.sure - x.sure) || (y.sim - x.sim) || (y.n - x.n) || (x.i - y.i));
  const used = new Set(), found = [];
  for (const c of cands) {
    let free = true;
    for (let x = c.i; x < c.j + c.n && free; x++) if (used.has(x)) free = false;
    if (!free) continue;
    found.push(c);
    for (let x = c.i; x < c.j + c.n; x++) used.add(x);
  }
  return found.sort((x, y) => x.i - y.i);
}

/* Runs said again, matched word by word (why-developers-make-content, 2026-12-12: he heard seven repeats in a cut that
   verified clean). restarts() needs the whole first run to open the second, so it misses a first attempt that wanders
   off ("that audience became the launch pad for their products | that audience became the launch channel"), one whose
   CTC spelling drifts ("a so on weisinto | as someone who is into"), and one ending on a cut-off word ("sharing kno- |
   sharing knowledge"). Here the first attempt W[i..j) is aligned with what follows W[j..] word by word (each word by its
   own sound key, a cut-off word by the word it opens), and it is sure when
     ear   : 3+ of its words come back in order, they are 60%+ of it, and it starts after a stop (he restarted), or
     script: the second run is in the script and so is the text the cut leaves (the words before the attempt run
             straight into the second run), while the stretch as said is not.
   A repeat the script makes (said twice there, or the stretch as said is in it) and runs with numerals are skipped.
   Returns [{ i, j, matched, sure, why, a, b, text }]: words i..j-1 are the first attempt (cut a..b). */
const NUMWORD = /^(one|two|three|four|for|five|six|seven|eight|nine|ten|zero|oh|dot|twenty|thirty|forty|fifty|sixty|hundred|thousand|million|percent)$/;
function echoRuns(words, o = {}) {
  const cfg = { ...DEFAULTS, ...o }, S = o.script || null, ahead = o.ahead || 4, maxLen = o.maxLen || 12;
  const W = words.map(w => ({ ...w, k: key(w.w) }));
  // the same word heard twice, spelled apart by the CTC read ("feelt" / "feet"): same opening sound, keys 70%+ alike
  // (a short word heard one letter short: "ye" / "yet", "th" / "the")
  const like = (x, y) => wordLike(x, y) || (x.w.length >= 2 && y.w.length === x.w.length + 1 && y.w.toLowerCase().startsWith(x.w.toLowerCase())) || (x.k.length >= 3 && y.k.length >= 3 && x.k[0] === y.k[0] && x.w[0].toLowerCase() === y.w[0].toLowerCase() && 1 - lev(x.k, y.k) / Math.max(x.k.length, y.k.length) >= 0.7);
  // a cut-off word opens the whole one ("no" / "knowledge", "peoe" / "person")
  const opens = (x, y) => x.k.length >= 1 && x.k.length < y.k.length && x.k[0] === y.k[0] && (x.k[0] !== "*" || x.w[0].toLowerCase() === y.w[0].toLowerCase()) && prefixSim(x.k, y.k) >= cfg.part;
  const keys = (a, b) => W.slice(Math.max(0, a), Math.max(0, b)).map(w => w.k).join('');
  const cands = [];
  for (let i = 0; i < W.length; i++) {
    for (let j = i + 1; j < W.length && j - i <= maxLen && W[j].s - W[i].s <= ahead; j++) {
      if (!(like(W[i], W[j]) || (j === i + 1 && opens(W[i], W[j])))) continue;
      const A = W.slice(i, j), B = W.slice(j, j + A.length + 2);
      // longest in-order match of A in B (a word, or a cut-off word as the last one heard)
      const m = Array.from({ length: A.length + 1 }, () => new Array(B.length + 1).fill(0));
      for (let x = 1; x <= A.length; x++) for (let y = 1; y <= B.length; y++) {
        const hit = like(A[x - 1], B[y - 1]) || (x === A.length && opens(A[x - 1], B[y - 1]));
        m[x][y] = Math.max(m[x - 1][y], m[x][y - 1], hit ? m[x - 1][y - 1] + 1 : 0);
      }
      const matched = m[A.length][B.length];
      let head = 0; while (head < A.length && head < B.length && (like(A[head], B[head]) || (head === A.length - 1 && opens(A[head], B[head])))) head++;
      // how much comes back: the sounds of every word of A heard again in B
      const chars = A.filter((w, x) => B.some(v => like(w, v) || (x === A.length - 1 && opens(w, v)))).map(w => w.k).join('').length;
      // numerals sound alike everywhere ("twenty twenty five | twenty twenty six"): only the repeated words themselves count
      if (A.slice(0, Math.max(head, 1)).some(w => NUMWORD.test(w.w.toLowerCase()))) continue;
      // one long word said again a word later ("deeper and | deeper"; "sharing kno- | sharing"): whole words, not openings,
      // and the same word, not a look-alike ("loved de | lave" was "loved the Laravel", laravel-rust-go 369)
      const one = A.length <= 2 && W[i].k.length >= 4 && A[0].w.length >= 4 && B[0].w.length >= 4 && wordLike(A[0], B[0]) && !(A[1] && B[1] && like(A[1], B[1]));
      if (!(matched >= 2 && (chars >= 5 || (matched >= 3 && chars >= 4))) && !one) continue;
      const said = keys(i, j + head), second = keys(j, j + Math.max(head, 3));
      // short keys match fuzzily almost anywhere in a script, so the script's own repeats are looked up strictly
      // ("sharing o sharing" matched "presence sharing" at 0.8: under 16 sounds the stretch must match almost exactly)
      if (S && (S.twice(keys(i, i + Math.max(head, 2)), said.length + 40, 0.9) || S.has(said, said.length < 16 ? 0.95 : 0.8))) continue;
      const left = keys(i - 1, i) + second, stop = i === 0 ? 1 : W[i].s - W[i - 1].e;
      // a restart of several words begins after a stop; mid-phrase ("what you understand, how deeply you understand them")
      // it is his wording, even where the second run reads like the script; one word in common ("explain complex topics … |
      // explain how") is a new sentence on the same verb, so several words must open both runs
      const byScript = !!S && second.length >= cfg.scriptMin && S.has(second, 0.8) && S.has(left, 0.8)
        && (one || (head >= 2 && stop >= 0.12 && matched / A.length >= 0.5));
      const byEar = !one && matched >= 3 && matched / A.length >= 0.6 && stop >= 0.12;
      cands.push({ i, j, matched, head, sure: byScript || byEar, why: byScript ? 'script' : byEar ? 'ear' : 'maybe',
        a: W[i].s, b: W[j].s, text: `${A.map(w => w.w).join(' ')} | ${B.slice(0, Math.max(head, 3)).map(w => w.w).join(' ')}` });
    }
  }
  // strongest first, never two over the same words
  cands.sort((x, y) => (y.sure - x.sure) || (y.matched - x.matched) || (x.i - y.i));
  const used = new Set(), found = [];
  for (const c of cands) {
    let free = true;
    for (let x = c.i; x < c.j + c.head && free; x++) if (used.has(x)) free = false;
    if (!free) continue;
    found.push(c);
    for (let x = c.i; x < c.j + c.head; x++) used.add(x);
  }
  return found.sort((x, y) => x.i - y.i);
}

/* Two sound keys heard as the same word: equal, or (same opening sound, both 3+ long) within `sim` of each other by
   letters. CTC spellings drift ("pollen" / "polling" read alike as keys), so take matching compares keys, not letters. */
function sameSound(a, b, sim = DEFAULTS.scriptSim) {
  if (a === b) return true;
  if (!a || !b || a[0] !== b[0] || Math.min(a.length, b.length) < 3) return false;
  return 1 - lev(a, b) / Math.max(a.length, b.length) >= sim;
}
const isNum = w => /\d/.test(w) || NUMWORD.test(String(w).toLowerCase());
/* A looser sound key for judging a misread, folding what both readings hear the same way in his speech and in English
   spelling: homophones ("rights" / "writes", "rows" / "rules" by vowel), th said d or t ("dis", "de"), a silent w or gh
   ("write", "right"), an h dropped ("whole" / "old"), t and d alike, a plural s. Only used to decide that two words differ;
   the take match and the repeat checks keep key(). */
function loose(w) {
  const v = String(w).toLowerCase().replace(/[^a-z]/g, '').replace(/^wr/, 'r').replace(/^wh(?=o)/, 'h').replace(/^wh/, 'w')
    .replace(/gh/g, '').replace(/th/g, 'd');
  return key(v).replace(/t/g, 'd').replace(/(?<=.)s$/, '').replace(/l(?=d$)/, 'l');
}
const looseSame = (a, b, sim) => { const x = loose(a), y = loose(b); return x === y || (!!x && !!y && 1 - lev(x, y) / Math.max(x.length, y.length) >= sim); };

/* Speech errors in one take, from its VERBATIM words (scripts/verbatim.py), against the script words it was matched to.
   Whisper writes clean text, so a take with a stumble, a misread word or a restart reads as clean there and could win
   the take match ("Add to the pipeline, use the other option as primary. There should be no repeats or speech errors",
   2026-12-13). words = [{ w, s, e }] heard; span = [{ w, k }] the script's words for the take as said (one entry per
   spoken part: "333,000" → three hundred thirty three thousand; DIS key in k). Returns [{ kind, at, said, script, si }] (si: the span index it sits on; an added word, the next one):
     repeat  : a run said twice (restarts(), sure only; a repeat the script makes is not one)
     misread : a script word heard as a clearly different word (keys under `misread` alike, 0.66: "netflix" for "network" is 0.63)
     skipped : a script word of 4+ sounds not said
     added   : a word of 4+ sounds said mid-take that the script does not have (and no repeat explains)
   Numerals are never errors here (spoken numbers vary: "ninety nine point nine" for 99.9%), nor are CTC splits and merges
   ("back end" for "backend"). */
function takeErrors(words, span, o = {}) {
  const cfg = { ...DEFAULTS, ...o }, misread = o.misread != null ? o.misread : 0.66, minK = o.minKey || 4;
  const W = words.map(w => ({ ...w, k: key(w.w) })).filter(w => w.k);
  const out = [];
  const reps = restarts(W, { ...cfg, script: o.script || null }).filter(r => r.sure);
  const inRep = new Set();
  for (const r of reps) { out.push({ kind: 'repeat', at: r.a, said: r.text, script: '' }); for (let x = r.i; x < r.j; x++) inRep.add(x); }
  if (!W.length || !span.length) return out;
  // global alignment of what was heard with the script span: +2 same sound, -1 different, -1 a word on one side only
  const n = W.length, m = span.length, D = Array.from({ length: n + 1 }, (_, i) => new Float64Array(m + 1).fill(0)), T = Array.from({ length: n + 1 }, () => new Uint8Array(m + 1));
  for (let i = 1; i <= n; i++) { D[i][0] = -i; T[i][0] = 2; }
  for (let j = 1; j <= m; j++) { D[0][j] = -j; T[0][j] = 3; }
  for (let i = 1; i <= n; i++) for (let j = 1; j <= m; j++) {
    const d = D[i - 1][j - 1] + (sameSound(W[i - 1].k, span[j - 1].k) ? 2 : -1), u = D[i - 1][j] - 1, l = D[i][j - 1] - 1;
    if (d >= u && d >= l) { D[i][j] = d; T[i][j] = 1; } else if (u >= l) { D[i][j] = u; T[i][j] = 2; } else { D[i][j] = l; T[i][j] = 3; }
  }
  const steps = [];
  for (let i = n, j = m; i > 0 || j > 0;) {
    const t = T[i][j];
    if (t === 1) { steps.push({ h: i - 1, s: j - 1 }); i--; j--; } else if (t === 2) { steps.push({ h: i - 1, s: -1 }); i--; } else { steps.push({ h: -1, s: j - 1 }); j--; }
  }
  steps.reverse();
  const firstHit = steps.findIndex(x => x.h >= 0 && x.s >= 0), lastHit = steps.length - 1 - [...steps].reverse().findIndex(x => x.h >= 0 && x.s >= 0);
  // a CTC split or merge: the heard word plus its neighbour sounds like the script word, or the other way round
  const joins = (st, k) => {
    const near = [steps[k - 1], steps[k + 1]].filter(Boolean);
    if (st.h >= 0 && st.s >= 0) return near.some(x => (x.h >= 0 && sameSound(x.h < st.h ? W[x.h].k + W[st.h].k : W[st.h].k + W[x.h].k, span[st.s].k)) || (x.s >= 0 && sameSound(W[st.h].k, x.s < st.s ? span[x.s].k + span[st.s].k : span[st.s].k + span[x.s].k)));
    if (st.h >= 0) return near.some(x => x.s >= 0 && x.h >= 0 && sameSound(x.h < st.h ? W[x.h].k + W[st.h].k : W[st.h].k + W[x.h].k, span[x.s].k));
    return near.some(x => x.h >= 0 && x.s >= 0 && sameSound(W[x.h].k, x.s < st.s ? span[x.s].k + span[st.s].k : span[st.s].k + span[x.s].k));
  };
  steps.forEach((st, k) => {
    const h = st.h >= 0 ? W[st.h] : null, s = st.s >= 0 ? span[st.s] : null;
    if ((h && isNum(h.w)) || (s && isNum(s.w)) || (h && inRep.has(st.h)) || joins(st, k)) return;
    const at = h ? h.s : (steps.slice(k).find(x => x.h >= 0) ? W[steps.slice(k).find(x => x.h >= 0).h].s : (W[n - 1] || {}).e);
    if (h && s) {
      if (sameSound(h.k, s.k) || h.k.length < 3 || s.k.length < 3) return;
      if (sameSound(h.k, s.k, misread) || (h.k[0] === s.k[0] && 1 - lev(h.k, s.k) / Math.max(h.k.length, s.k.length) >= misread)) return;
      if (looseSame(h.w, s.w, misread)) return;
      out.push({ kind: 'misread', at, said: h.w, script: s.w, si: st.s });
    } else if (s) {
      if (s.k.length >= minK) out.push({ kind: 'skipped', at, said: '', script: s.w, si: st.s });
    } else if (h && k > firstHit && k < lastHit && h.k.length >= minK) {
      const next = steps.slice(k).find(x => x.s >= 0);
      out.push({ kind: 'added', at, said: h.w, script: '', si: next ? next.s : m });
    }
  });
  return out.sort((x, y) => x.at - y.at);
}

/* The speech errors of a take that both readings hear. The CTC model reads his accent roughly ("kick" for click, "dis" for
   this, "afisecond"): on its own it flagged 433 of 1105 takes of system-design-one-click, nearly all spelling noise. A
   word error therefore stands only when whisper's reading of the same take is off at the same script word (whisper writes
   real words, so it mis-hears rarely, but it never invents a restart); a repeat stands on the verbatim reading alone.
   verbatim, whisper = takeErrors() of each reading against the same span. */
function heardErrors(verbatim, whisper) {
  return verbatim.filter(e => e.kind === 'repeat' || whisper.some(x => x.kind !== 'repeat'
    && (e.kind === 'added' ? x.kind === 'added' && Math.abs(x.si - e.si) <= 1 : x.kind !== 'added' && x.si === e.si)));
}

/* An edge (raw seconds) that cuts into a word: the word's first spike sits less than `lead` after a start edge, or its
   last spike less than `tail` before an end edge. edges = [{ t, side: 'start'|'end', ...anything }]. */
function clippedEdges(edges, words, o = {}) {
  const cfg = { ...DEFAULTS, ...o };
  const out = [];
  for (const g of edges) {
    const w = words.find(x => g.side === 'start' ? (x.s - cfg.lead < g.t && x.e > g.t + 0.02) : (x.s < g.t - 0.02 && x.e + cfg.tail > g.t));
    if (w) out.push({ ...g, word: w.w, ws: w.s, we: w.e });
  }
  return out;
}

/* The pause at each join of a cut, measured on the words (a breath or a click is no word, so it never shortens a pause
   the way a level threshold lets it): joins = cut times of segment boundaries. Returns [{ t, pause, before, after }]. */
function joinPauses(joins, words) {
  const out = [];
  for (const t of joins) {
    let p = -1;
    for (let k = 0; k < words.length && words[k].s < t; k++) p = k;
    const q = p + 1;
    if (p < 0 || q >= words.length) continue;
    out.push({ t, pause: +(words[q].s - words[p].e).toFixed(3), before: words[p].w, after: words[q].w });
  }
  return out;
}

/* Holds inside voiced spans: room tone near the voice level (~-40 dB, vertical-vs-horizontal-scaling 2026-12-15) reads as
   voice, so a 2 s look at the lens between two words stayed inside one span and the paced plan never saw a pause there.
   Each span [a, b] is split wherever its words leave a gap over holdGap; the new pause gets a kind (sentence when the
   gap is at least holdSentence). v = spans, vk = kinds of the pauses between them, words = [{ w, s, e }] (raw seconds).
   Returns { v, vk, split } with new arrays. */
function holdSplits(v, vk, words, o = {}) {
  const cfg = { ...DEFAULTS, ...o }, nv = [], nk = [];
  let split = 0;
  v.forEach(([a, b], k) => {
    const ws = words.filter(w => (w.s + w.e) / 2 > a && (w.s + w.e) / 2 < b);
    let lo = a;
    for (let j = 1; j < ws.length; j++) {
      const p = ws[j - 1], n = ws[j], gap = n.s - p.e;
      if (gap <= cfg.holdGap) continue;
      const end = Math.min(b, p.e + cfg.planTail), start = Math.max(lo, n.s - cfg.planLead);
      if (!(start > end + 0.05)) continue;
      nv.push([+lo.toFixed(3), +end.toFixed(3)]); nk.push(gap >= cfg.holdSentence ? 'sentence' : 'mid');
      lo = start; split++;
    }
    nv.push([+lo.toFixed(3), b]);
    if (k < v.length - 1) nk.push((vk || [])[k] || 'mid');
  });
  return { v: nv, vk: nk, split };
}

/* One review label's verdict (npm run cut-eval and test/disfluency.test.js): item = { kind, ok, side, edge, joins, words }
   in the label's own seconds. */
function judge(item, script, o = {}) {
  const cfg = { ...DEFAULTS, ...o };
  if (item.kind === 'repeat') {
    const r = restarts(item.words, { ...o, script });
    const desc = r.map(x => `${x.sure ? 'sure' : 'maybe'} ${x.kind} "${x.text}"`).join('; ') || 'nothing heard';
    return item.ok ? { pass: !r.length, why: desc } : { pass: r.length > 0, sure: r.some(x => x.sure), why: desc };
  }
  if (item.kind === 'clipped') {
    const c = clippedEdges([{ t: item.edge, side: item.side }], item.words, o);
    return { pass: c.length > 0, why: c.length ? `"${c[0].word}" ${c[0].ws.toFixed(2)}-${c[0].we.toFixed(2)} across the edge` : 'no word across the edge' };
  }
  const j = joinPauses(item.joins, item.words)[0];
  if (!j) return { pass: false, why: 'no words either side of the join' };
  const pass = item.kind === 'pause-long' ? j.pause > cfg.pauseLong : j.pause < cfg.pauseShort;
  return { pass, why: `"${j.before} | ${j.after}" ${j.pause.toFixed(2)} s` };
}

// the script's tokens as written (case and digits kept, so "DNS" and "3000" are spelled as said): parseScript lines
const scriptTokens = script => (script ? script.lines.flatMap(l => l.text.split(/[\s:/]+/).map(t => t.replace(/^[^A-Za-z0-9]+|[^A-Za-z0-9]+$/g, '')).filter(Boolean)) : null);

module.exports = { DEFAULTS, judge, scriptTokens, spellNumber, key, lev, prefixSim, fuzzyFind, scriptIndex, restarts, echoRuns, clippedEdges, joinPauses, holdSplits, sameSound, takeErrors, heardErrors };
