/* The cloned-voice voiceover (scripts/voice.js, npm run voice): the pure parts, unit-tested.
     readEnv(text)                         KEY=VALUE lines of the key file
     stripTags(text)                       ElevenLabs audio tags ("[curious]", "[pause]") out of a script; [0:00] and [SHOT] stay
     dropTagLines(text)                    lines holding only tags removed, inline tags kept (they direct the API's reading)
     chunkLines(lines, max)                parseScript lines grouped into requests, never across a section
     spoken(text)                          the words as they are said: "$1,600" → one thousand six hundred dollars
     scriptErrors(script, heard)           where a generation departs from its script, short words included
     requestBody(profile, text, ctx)       the ElevenLabs text-to-speech body
     pausePlan(words, house, o)            segments that shorten every pause to the house band (never lengthen one)
     mapTimes(t, segs)                     a source time on the spliced clock
   TTS reads clean, so unlike the rough cut's checks (tuned for accent noise in a CTC reading) every word counts here:
   "were" read as "we are" and "To keep" read as "So keep" are both real misreads a generation made. */

const P = require('./pace');
const RC = require('./roughcut');
const D = require('./disfluency');

function readEnv(text) {
  const out = {};
  for (const line of String(text).split(/\r?\n/)) {
    const m = /^\s*(?:export\s+)?([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*?)\s*$/.exec(line);
    if (!m || line.trim().startsWith('#')) continue;
    out[m[1]] = m[2].replace(/^(['"])(.*)\1$/, '$2');
  }
  return out;
}

/* ElevenLabs v3/v4 audio tags are lower-case words in brackets. They direct the reading and are never said, so the word
   check must not count them; section markers ([0:00]) and upper-case shot markers ([SHOT]) do not match. */
const TAG_RE = /\[[a-z][a-z' -]*\]/g;
const TAG_LINE_RE = /^\s*(?:\[[a-z][a-z' -]*\]\s*)+$/;
function stripTags(text) {
  return dropTagLines(text).replace(TAG_RE, ' ').replace(/[ \t]{2,}/g, ' ').replace(/^[ \t]+|[ \t]+$/gm, '');
}
function dropTagLines(text) {
  return String(text).split('\n').filter(l => !TAG_LINE_RE.test(l)).join('\n');
}

/* lines = parseScript(text).lines; each request carries whole sentences up to `max` characters (a longer sentence goes
   alone). Code-like (optional) lines are not spoken. */
function chunkLines(lines, max = 400) {
  const out = [];
  let cur = null;
  for (const l of lines) {
    if (l.optional) continue;
    if (cur && cur.section === l.section && cur.text.length + 1 + l.text.length <= max) {
      cur.text += ' ' + l.text; cur.lines.push(l.id);
    } else {
      cur = { text: l.text, lines: [l.id], section: l.section };
      out.push(cur);
    }
  }
  return out.map((c, i) => ({ ...c, i, sectionStart: i === 0 || out[i - 1].section !== c.section }));
}

const NUMWORDS = new Set('zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen twenty thirty forty fifty sixty seventy eighty ninety hundred thousand million billion point dot dollars dollar percent'.split(' '));

/* lower-case spoken tokens; digits spelled, "$800" → eight hundred dollars, "1,600" one number */
function spoken(text) {
  const t = String(text)
    .replace(/(\d),(?=\d{3}\b)/g, '$1')
    .replace(/\$(\d+(?:\.\d+)?)(\s*(?:k|m|million|billion|thousand)\b)?/gi, (m, n, unit) => `${n}${unit || ''} dollars`);
  // digits only: an acronym stays a word ("SQL" is not "ess cue el" here; whisper writes it either way)
  return RC.wordTokens(t).flatMap(w => (/\d/.test(w) ? D.spellNumber(w) : [w])).map(w => String(w).toLowerCase());
}

const same = (a, b) => a === b || D.key(a) === D.key(b) || a.replace(/s$/, '') === b.replace(/s$/, '');
const isNumberish = w => NUMWORDS.has(w) || w === 'a' || w === 'and';

/* Global word alignment of what was heard against the script; each run of differing words is one error unless it is
   the same words split or joined ("back end" / "backend", "no sql" / "nosql") or only a number said another way
   ("a thousand" / "one thousand"). Returns [{ script, said, at }] (at = script word index where the run starts). */
function scriptErrors(scriptText, heardText) {
  const S = spoken(stripTags(scriptText)), H = spoken(heardText);
  const n = S.length, m = H.length;
  const Dm = Array.from({ length: n + 1 }, () => new Float64Array(m + 1));
  const T = Array.from({ length: n + 1 }, () => new Uint8Array(m + 1));
  for (let i = 1; i <= n; i++) { Dm[i][0] = -i; T[i][0] = 2; }
  for (let j = 1; j <= m; j++) { Dm[0][j] = -j; T[0][j] = 3; }
  for (let i = 1; i <= n; i++) for (let j = 1; j <= m; j++) {
    const d = Dm[i - 1][j - 1] + (same(S[i - 1], H[j - 1]) ? 2 : -1), u = Dm[i - 1][j] - 1, l = Dm[i][j - 1] - 1;
    if (d >= u && d >= l) { Dm[i][j] = d; T[i][j] = 1; } else if (u >= l) { Dm[i][j] = u; T[i][j] = 2; } else { Dm[i][j] = l; T[i][j] = 3; }
  }
  const steps = [];
  for (let i = n, j = m; i > 0 || j > 0;) {
    const t = T[i][j];
    if (t === 1) { steps.push({ s: i - 1, h: j - 1, ok: same(S[i - 1], H[j - 1]) }); i--; j--; }
    else if (t === 2) { steps.push({ s: i - 1, h: -1, ok: false }); i--; }
    else { steps.push({ s: -1, h: j - 1, ok: false }); j--; }
  }
  steps.reverse();
  const out = [];
  for (let k = 0; k < steps.length;) {
    if (steps[k].ok) { k++; continue; }
    let e = k;
    while (e < steps.length && !steps[e].ok) e++;
    const run = steps.slice(k, e);
    const sw = run.filter(x => x.s >= 0).map(x => S[x.s]), hw = run.filter(x => x.h >= 0).map(x => H[x.h]);
    const joined = sw.join('') === hw.join('');   // by letters, not sound keys: "we are" keys like "were"
    const numbers = sw.concat(hw).every(isNumberish) && (sw.some(w => NUMWORDS.has(w)) || hw.some(w => NUMWORDS.has(w)) || near(steps, k, e, S, H));
    if (!joined && !numbers) {
      const firstS = run.find(x => x.s >= 0);
      out.push({ script: sw.join(' '), said: hw.join(' '), at: firstS ? firstS.s : (steps.slice(e).find(x => x.s >= 0) || { s: n }).s });
    }
    k = e;
  }
  return out;
}
// "a" for "one" right next to a number ("a thousand" / "one thousand")
function near(steps, k, e, S, H) {
  const w = x => (x ? (x.s >= 0 ? S[x.s] : H[x.h]) : '');
  return NUMWORDS.has(w(steps[k - 1])) || NUMWORDS.has(w(steps[e]));
}
const errorText = e => !e.said ? `skipped "${e.script}"` : !e.script ? `added "${e.said}"` : `said "${e.said}" for "${e.script}"`;

/* POST /v1/text-to-speech/{voice_id} body. ctx = { previous, next, seed }: the neighbouring text keeps the intonation
   continuous across requests; the seed makes a retry a different reading and a rerun the same one. */
function requestBody(profile, text, ctx = {}) {
  const b = { text, model_id: profile.model_id, voice_settings: { ...profile.voice_settings } };
  if (ctx.previous) b.previous_text = ctx.previous;
  if (ctx.next) b.next_text = ctx.next;
  if (ctx.seed != null) b.seed = ctx.seed;
  return b;
}

/* words = force-aligned [{ w, s, e }] of the raw generation (whisper punctuation on w). Every pause is mapped onto the
   house tables by its rank among pauses of its kind (sentence / mid / section), then cut to that if it is longer; a
   shorter one stays. o = { scale, sectionAfter: Set of word indices that close a section, lead, tail, duration, keep }.
   keep = seconds kept right after a word before the cut (its release), the rest of the pause sits before the next word,
   where a breath is. Returns { segs: [{ s, e }], joins: [{ after, kind, raw, out }] }. */
function pausePlan(words, house, o = {}) {
  const scale = o.scale || 1, lead = o.lead != null ? o.lead : 0.05, tail = o.tail != null ? o.tail : house.endTail;
  const keep = o.keep != null ? o.keep : 0.12, sectionAfter = o.sectionAfter || new Set();
  const W = words.filter(w => w.e > w.s);
  if (!W.length) return { segs: [], joins: [] };
  const kindOf = i => sectionAfter.has(i) ? 'section' : /[.?!]["')\]]?$/.test(String(W[i].w).trim()) ? 'sentence' : 'mid';
  const gaps = [];
  for (let i = 0; i + 1 < W.length; i++) gaps.push({ after: i, kind: kindOf(i), raw: Math.max(0, W[i + 1].s - W[i].e) });
  for (const kind of ['sentence', 'mid', 'section']) {
    const g = gaps.filter(x => x.kind === kind);
    P.rankMap(g.map(x => x.raw), house[kind], scale).forEach((t, k) => { g[k].out = +Math.min(g[k].raw, t).toFixed(3); });
  }
  const segs = [];
  let cur = Math.max(0, W[0].s - lead);
  for (const g of gaps) {
    if (g.raw - g.out < 0.02) continue;
    const a = Math.min(keep, g.out / 2);
    segs.push({ s: cur, e: W[g.after].e + a });
    cur = W[g.after + 1].s - (g.out - a);
  }
  const end = W[W.length - 1].e + tail;
  segs.push({ s: cur, e: o.duration != null ? Math.min(o.duration, end) : end });
  return { segs: segs.map(x => ({ s: +x.s.toFixed(4), e: +x.e.toFixed(4) })), joins: gaps.map(({ after, kind, raw, out }) => ({ after, kind, raw: +raw.toFixed(3), out })) };
}

/* a source time on the spliced clock; inside a cut it lands on the join */
function mapTimes(t, segs) {
  let off = 0;
  for (const g of segs) {
    if (t < g.s) return +off.toFixed(4);
    if (t <= g.e) return +(off + t - g.s).toFixed(4);
    off += g.e - g.s;
  }
  return +off.toFixed(4);
}

module.exports = { readEnv, stripTags, dropTagLines, chunkLines, spoken, scriptErrors, errorText, requestBody, pausePlan, mapTimes };
