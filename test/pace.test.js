const { test } = require('node:test');
const assert = require('node:assert');
const P = require('../renderer/pace');
const RC = require('../renderer/roughcut');

const HOUSE = P.loadHouse();

test('house profile: his reference band (sentence median 0.31 s, 169 wpm sits inside the wpm band)', () => {
  assert.ok(Math.abs(P.interp(HOUSE.sentence, 0.5) - 0.31) < 0.005);
  assert.ok(HOUSE.wpm[0] <= 169 && 169 <= HOUSE.wpm[1]);
  assert.deepStrictEqual(Object.keys(HOUSE.variants).sort(), ['house', 'relaxed', 'tight']);
});

test('rankMap: shortest raw pause gets his shortest, longest his longest, order kept, ties shared', () => {
  const raw = [2.5, 0.3, 0.9, 0.9, 0.5];
  const out = P.rankMap(raw, HOUSE.sentence);
  assert.strictEqual(out[1], P.interp(HOUSE.sentence, 0));
  assert.strictEqual(out[0], P.interp(HOUSE.sentence, 1));
  assert.strictEqual(out[2], out[3]);
  const byRaw = raw.map((r, k) => [r, out[k]]).sort((x, y) => x[0] - y[0]);
  for (let k = 1; k < byRaw.length; k++) assert.ok(byRaw[k][1] >= byRaw[k - 1][1]);
  assert.deepStrictEqual(P.rankMap([1.2], HOUSE.sentence), [+P.interp(HOUSE.sentence, 0.5).toFixed(3)]);
  assert.ok(P.rankMap([0.2, 1], HOUSE.sentence, 0.75)[1] < P.rankMap([0.2, 1], HOUSE.sentence)[1]);
});

test('voicedSpans: breath tails trimmed, a real pause inside an island splits it, soft edges kept', () => {
  const hop = 0.01, db = new Array(300).fill(-60);
  for (let f = 20; f < 100; f++) db[f] = -20;     // a phrase
  for (let f = 100; f < 108; f++) db[f] = -38;    // its soft ending (above edge_db)
  for (let f = 108; f < 160; f++) db[f] = -50;    // a breath / room: a 0.52 s pause
  for (let f = 160; f < 240; f++) db[f] = -18;    // the next phrase
  const v = P.voicedSpans(db, hop, 0, 3, HOUSE.voicing);
  assert.strictEqual(v.length, 2);
  assert.ok(Math.abs(v[0][0] - 0.2) < 0.011 && Math.abs(v[0][1] - 1.08) < 0.011, JSON.stringify(v));
  assert.ok(Math.abs(v[1][0] - 1.6) < 0.011);
  assert.deepStrictEqual(P.voicedSpans(new Array(50).fill(-70), hop, 0.1, 0.4, HOUSE.voicing), [[0.1, 0.4]]);
});

const words = (gaps) => {
  let t = 0; const W = [];
  gaps.forEach(([g, end], k) => { W.push({ w: `w${k}${end ? '.' : ''}`, s: t, e: t + 0.25 }); t += 0.25 + g; });
  return W;
};

test('paceStats + verdict: his band reads in band; long uniform pauses read slow and uniform', () => {
  const mine = [];
  for (let k = 0; k < 400; k++) mine.push(k % 8 === 7 ? [0.2 + (k % 5) * 0.06, true] : [0.06, false]);
  const s = P.paceStats(words(mine));
  assert.ok(P.verdict(s, HOUSE).ok, P.verdict(s, HOUSE).lines.join('\n'));
  const slow = mine.map(([g, e]) => (e ? [0.65, true] : [g, false]));
  const v = P.verdict(P.paceStats(words(slow)), HOUSE);
  assert.ok(!v.ok);
  assert.ok(v.lines.some(l => /^SLOW: sentence/.test(l)) && v.lines.some(l => /^UNIFORM/.test(l)) && v.lines.some(l => /^LONG GAPS/.test(l)));
});

test('paceNote: "a bit faster" tightens a little, "too rushed" loosens, nonsense is null', () => {
  assert.ok(P.paceNote('a bit faster') > 0.9 && P.paceNote('a bit faster') < 1);
  assert.ok(P.paceNote('much faster') < P.paceNote('faster'));
  assert.ok(P.paceNote('too rushed') > 1);
  assert.strictEqual(P.paceNote('make it blue'), null);
});

test('joinKinds: sentence when a take reaches the end of its script line, mid when it stops inside, section at a new section', () => {
  const script = RC.parseScript('[0:00] One\nThe first sentence is here. The second one follows.\n[0:10] Two\nA new section starts now.');
  const takes = [
    { i: 0, keep: true, span: [0, 4], lines: [1] },   // "the first sentence is here" (whole line 1)
    { i: 1, keep: true, span: [5, 6], lines: [2] },   // "the second" (stops inside line 2)
    { i: 2, keep: true, span: [7, 8], lines: [2] },   // "one follows" (ends line 2)
    { i: 3, keep: true, span: [9, 13], lines: [3] },  // section 2
  ];
  assert.deepStrictEqual(RC.joinKinds(takes, script), { 0: 'sentence', 1: 'mid', 2: 'section' });
  assert.deepStrictEqual(RC.joinKinds(takes, null), {});
});

test('planPaced: natural pauses get his spread, never longer than the raw silence; retakes get his typical pause', () => {
  // five islands back to back with raw pauses of 0.3, 1.6, 0.7 and 0.12 s, then a cut-out retake (island 5 dropped)
  const isl = (i, a, b) => ({ i, a, b, text: `island ${i}.`, v: [[a, b]], vk: [] });
  const I = [isl(0, 0, 2), isl(1, 2.3, 4), isl(2, 5.6, 7), isl(3, 7.7, 9), isl(4, 9.12, 10), isl(5, 11, 12), isl(6, 14, 15)];
  const E = { fps: 60, keep: [0, 1, 2, 3, 4, 6], trim: {}, sections: [], kinds: { 0: 'sentence', 1: 'sentence', 2: 'sentence', 3: 'sentence', 4: 'sentence' }, pace: 'house' };
  const plan = RC.planCut(I, E, HOUSE);
  const j = plan.joins;
  const byAfter = Object.fromEntries(j.map(x => [x.after, x]));
  assert.ok(byAfter[1].out > byAfter[0].out, 'the 1.6 s raw pause stays the longest');
  assert.ok(byAfter[3].out <= 0.12 + 1e-9, 'never longer than the raw silence');
  assert.strictEqual(byAfter[4].natural, false);
  assert.ok(Math.abs(byAfter[4].out - (HOUSE.retake.sentence - HOUSE.edgeBias)) < 1e-6);
  for (const x of j) assert.ok(x.out <= 0.6);
  assert.ok(plan.length < 15 && plan.length > 8);
  // tight is shorter than relaxed, the voice itself untouched (segments only ever lose silence)
  const tight = RC.planCut(I, { ...E, pace: 'tight' }, HOUSE).length, relaxed = RC.planCut(I, { ...E, pace: 'relaxed' }, HOUSE).length;
  assert.ok(tight < plan.length && plan.length < relaxed);
  // hand joins still win
  assert.strictEqual(RC.planCut(I, { ...E, joins: { 1: 0.05 } }, HOUSE).joins.find(x => x.after === 1).out, 0.05);
});

test('pictureChunks: a span that jumps back in the raw starts a new chunk; forward spans fill chunks up to the cap', () => {
  const sp = (s, e) => ({ s, e });
  const c = RC.pictureChunks([sp(0, 1), sp(2, 3), sp(10, 11), sp(5, 6), sp(7, 8), sp(12, 13)], 40);
  assert.deepStrictEqual(c.map(x => x.map(g => g.s)), [[0, 2, 10], [5, 7, 12]]);
  for (const ch of c) for (let k = 1; k < ch.length; k++) assert.ok(ch[k].s >= ch[k - 1].e, 'a chunk only reads forward');
  assert.deepStrictEqual(RC.pictureChunks([sp(0, 1), sp(2, 3), sp(4, 5)], 2).map(x => x.length), [2, 1]);
});

test('planPaced: islands are cut in the order keep lists them (a passage re-recorded later goes where the script has it)', () => {
  const isl = (i, a, b) => ({ i, a, b, text: `island ${i}.`, v: [[a, b]], vk: [] });
  const I = [isl(0, 0, 2), isl(1, 3, 5), isl(2, 7, 9), isl(3, 11, 13)];
  const E = { fps: 60, keep: [0, 2, 1, 3], trim: {}, sections: [], kinds: {}, pace: 'house' };
  const plan = RC.planCut(I, E, HOUSE);
  assert.deepStrictEqual(plan.edl.map(x => x.i), [0, 2, 1, 3]);
  for (const x of plan.edl) assert.ok(x.raw[1] > x.raw[0] && x.raw[0] >= I[x.i].a - 0.5, `segment ${x.i} keeps its own raw span`);
  for (let k = 1; k < plan.edl.length; k++) assert.ok(plan.edl[k].cut[0] >= plan.edl[k - 1].cut[1] - 1e-9, 'cut time only moves forward');
  assert.strictEqual(plan.joins.find(x => x.after === 0).natural, false, 'a jump across the take is a retake join');
});

test('planCut: an edit.json without pace keeps its old fixed caps', () => {
  const I = [{ i: 0, a: 0, b: 1, text: 'a' }, { i: 1, a: 3, b: 4, text: 'b' }];
  const E = { fps: 60, keep: [0, 1], trim: {}, sections: [], ...RC.PACING };
  assert.deepStrictEqual(RC.planCut(I, E, HOUSE).edl, RC.planSegments(I, E).edl);
});

test('continuity: a natural pause inside his band that would lose only a sliver stays whole (one segment, no cut)', () => {
  // 0.35 s raw sentence pause (word-edge 0.45, inside his band) between two islands; the plan would trim it by ~0.13 s
  const isl = (i, a, b) => ({ i, a, b, text: `island ${i}.`, v: [[a, b]], vk: [] });
  const I = [isl(0, 0, 2), isl(1, 2.35, 4), isl(2, 6, 8)];
  const E = { fps: 60, keep: [0, 1, 2], trim: {}, sections: [], kinds: { 0: 'sentence', 1: 'sentence' }, pace: 'house' };
  const plan = RC.planCut(I, E, HOUSE);
  const j0 = plan.joins.find(x => x.after === 0), j1 = plan.joins.find(x => x.after === 1);
  assert.strictEqual(j0.out, j0.raw, 'kept at its raw length');
  assert.ok(j1.out < 0.6, 'the 2 s pause is still cut to his band');
  assert.strictEqual(plan.edl.length, 2, 'islands 0 and 1 play as one shot');
  assert.ok(plan.edl[0].raw[0] <= 0 && plan.edl[0].raw[1] >= 4, JSON.stringify(plan.edl));
  // without the rule the same pause is trimmed: a cut every pause
  assert.strictEqual(RC.planCut(I, E, { ...HOUSE, continuity: null }).edl.length, 3);
});

test('spliceVoice: room tone runs through a join (no dip), length is the sum of the segments, xfade 0 keeps the old dip', () => {
  const SR = 1000, src = new Float32Array(5000).fill(0.5);
  const segs = [{ s: 0, e: 1, i: 0 }, { s: 2, e: 3, i: 1 }];
  const out = RC.spliceVoice(src, segs, SR, { xfade: 0.03 });
  assert.strictEqual(out.length, 2000);
  const join = Array.from(out.slice(985, 1015));
  // equal power on uncorrelated room tone; on a constant signal the sum stays within 0.5 .. 0.5 * sqrt(2)
  assert.ok(Math.min(...join) >= 0.49 && Math.max(...join) <= 0.72, join.map(x => x.toFixed(2)).join(' '));
  const dip = RC.spliceVoice(src, segs, SR, { xfade: 0 });
  assert.ok(dip[999] < 0.1 && dip[1000] < 0.1, 'the old fade to silence each side');
});

test('assignWords: a word whose smeared time spans a pause goes to the island it overlaps most; isDoubtful flags sparse islands', () => {
  const I = [{ a: 12.6, b: 14.4 }, { a: 15, b: 16 }];
  RC.assignWords(I, [{ w: 'one', s: 12.7, e: 13.8, p: 0.9 }, { w: 'tool', s: 13.8, e: 15.3, p: 0.9 }, { w: 'says', s: 15.3, e: 16.7, p: 0.9 }, { w: 'far', s: 30, e: 31, p: 0.9 }]);
  assert.deepStrictEqual(I.map(o => o.words.map(w => w.w)), [['one', 'tool'], ['says']]);
  assert.ok(RC.isDoubtful({ a: 0, b: 2, words: [{ p: 0.9 }] }), 'one word in 2 s');
  assert.ok(!RC.isDoubtful({ a: 0, b: 1, words: [{ p: 0.9 }, { p: 0.9 }] }));
  assert.ok(RC.isDoubtful({ a: 0, b: 0.3, words: [] }));
});

test('matchCuts: a hard cut moves onto his holds (frames match), pause stays in his band; no gain leaves it alone', () => {
  const plan = { segs: [
    { i: 0, s: 0, e: 2.1, va: 0.1, vb: 2.0, prev: 0, next: 5, kindAfter: 'sentence', text: 'a' },
    { i: 1, s: 9.9, e: 12, va: 10.0, vb: 11.9, prev: 7, next: 14, kindAfter: null, text: 'b' }] };
  // posture: settling after the outgoing line (5) until he holds (0) from 2.2 s; leaning in (-5) after 9.85 s
  const poseOut = x => (x - 1 / 60 >= 2.2 - 1e-9 ? 0 : 5), poseIn = y => (y <= 9.85 + 1e-9 ? 0 : -5);
  const opts = { fps: 60, maxPause: HOUSE.match.maxPause, lambda: HOUSE.match.lambda, minGain: HOUSE.match.minGain };
  const m = RC.matchCuts(plan, () => (x, y) => Math.abs(poseOut(x) - poseIn(y)), opts);
  assert.strictEqual(m.moved.length, 1);
  const [g, h] = m.segs;
  assert.ok(Math.abs(g.e - (2.2 + 1 / 60)) < 1e-6 && Math.abs(h.s - 9.85) < 1e-6, `${g.e} ${h.s}`);
  const pause = (g.e - g.vb) + (h.va - h.s);
  assert.ok(pause <= HOUSE.match.maxPause.sentence + 1e-9 && pause >= 0.2 - 0.05, String(pause));
  assert.ok(Math.abs(m.length - ((g.e - g.s) + (h.e - h.s))) < 1e-9);
  // the same frames everywhere: nothing to gain, the planned cut stays
  const same = RC.matchCuts(plan, () => () => 3, opts);
  assert.deepStrictEqual(same.moved, []);
  assert.strictEqual(same.segs[0].e, 2.1);
});

test('sectionStarts: forward only, a stray fragment matched to another section does not flip it', () => {
  const script = RC.parseScript('[0:00] One\nFirst line here.\nSecond line here.\n[0:10] Two\nThird line here.\nFourth line here.\n[0:20] Three\nFifth line here.');
  const t = (i, line) => ({ i, keep: true, lines: [line] });
  // 3 strays into section 3 and back; 4 truly opens section 2; 6 opens section 3
  assert.deepStrictEqual(RC.sectionStarts([t(1, 1), t(2, 2), t(3, 5), t(4, 3), t(5, 4), t(6, 5)], script), [4, 6]);
});

test('voicedSpans: a final consonant after a short dip stays with its word; the edge runs through the audible decay', () => {
  const hop = 0.01, db = new Array(200).fill(-66);
  for (let f = 20; f < 80; f++) db[f] = -22;        // "bu-"
  for (let f = 80; f < 84; f++) db[f] = -48;        // the dip before the release
  for (let f = 84; f < 90; f++) db[f] = -36;        // "-g" release
  for (let f = 90; f < 94; f++) db[f] = -47;        // decay, still audible
  const v = P.voicedSpans(db, hop, 0, 2, HOUSE.voicing);
  assert.strictEqual(v.length, 1);
  assert.ok(v[0][1] >= 0.94 - 1e-9, `edge ${v[0][1]}: the release and its decay are inside`);
  assert.ok(v[0][1] <= 0.95, 'room tone is not');
});

test('restarts: by ear (echo), by words, and no speech; a pair the script reads in a row is never one', () => {
  const sw = RC.normWords('my localhost is my machine your localhost is yours in 2025 vite patched a bug that let attackers read files');
  const text = { 1: 'In 2025, VIT patch a bobby.', 2: 'In 2025, Vince patched a box that let attackers read files', 3: '', 4: 'My localhost is my machine.', 5: 'Your localhost is yours.', 6: 'and', 7: 'and localhost works' };
  const echo = { '1>2': 2.2, '4>5': 2.3, '5>6': 3.1 };
  const r = RC.restarts([1, 2, 3, 4, 5, 6, 7], i => text[i], { scriptWords: sw, echo, ...HOUSE.restarts });
  assert.deepStrictEqual(r.map(x => x.i), [1, 3, 6]);
  assert.match(r[1].why, /no speech/);
});

test('longPause: a hold over 0.35 s loses a third, never under 0.3 s; short pauses untouched', () => {
  const isl = (i, a, b) => ({ i, a, b, text: `island ${i}.`, v: [[a, b]], vk: [] });
  // section joins over a cut-out retake get his 0.48 s (minus edgeBias): over 0.35 → two thirds
  const I = [isl(0, 0, 2), isl(1, 3, 5), isl(2, 9, 11), isl(3, 11.2, 12)];
  const E = { fps: 60, keep: [0, 2, 3], trim: {}, sections: [2], kinds: { 0: 'section', 2: 'mid' }, pace: 'house' };
  const on = RC.planCut(I, E, HOUSE), off = RC.planCut(I, E, { ...HOUSE, longPause: null });
  const a = on.joins.find(j => j.after === 0).out, b = off.joins.find(j => j.after === 0).out;
  if (b > HOUSE.longPause.over) assert.ok(Math.abs(a - Math.max(HOUSE.longPause.floor, b * HOUSE.longPause.scale)) < 0.002, `${a} vs ${b}`);
  assert.strictEqual(on.joins.find(j => j.after === 2).out, off.joins.find(j => j.after === 2).out);
  // the last word gets room after it
  assert.ok(on.segs[on.segs.length - 1].e - 12 >= Math.min(HOUSE.finalTail, 0.5));
});

test('tailRepeats: the end of a take said again at the start of the next ("127.0.0. / 127.0.0.3"); script repeats and stop words left alone', () => {
  const W = s => s.split(' ').map((w, k) => ({ w, s: k, e: k + 0.5 }));
  const T = { 130: W('and one on 127.0.0.0'), 131: W('127.0.0.3'), 291: W('officially it\'s the unspecified address.'), 292: W('address that means no particular address.'),
    1: W('it runs on'), 2: W('on your machine'), 3: W('the server listens'), 4: W('the server listens on every door') };
  const scriptWords = RC.normWords('One on 127.0.0.2 and one on 127.0.0.3. Officially, it\'s the unspecified address, an address that means no particular address. It runs on your machine.');
  const r = RC.tailRepeats([130, 131, 291, 292, 1, 2], i => T[i], { scriptWords });
  assert.deepStrictEqual(r.map(x => [x.i, x.n, x.from]), [[130, 1, 3]]);
  // no script: two words alike still count; a whole take repeating is restarts()' case, not this one
  assert.deepStrictEqual(RC.tailRepeats([3, 4], i => T[i]).length, 0);
  assert.deepStrictEqual(RC.tailRepeats([130, 131], i => T[i]).map(x => x.from), [3]);
});

test('joinKinds: a take ending in sentence punctuation a word or two short of its line end (whisper: "Day bug" as "debug") ends the sentence', () => {
  const script = RC.parseScript('[0:00] One\nThey called it the zero day bug. So listen here now.\n[0:10] Two\nA new section starts now.');
  const takes = [{ i: 0, keep: true, span: [0, 4], lines: [1], text: 'They called it the zero debug.' }, { i: 1, keep: true, span: [7, 9], lines: [2], text: 'So listen here' },
    { i: 2, keep: true, span: [10, 10], lines: [2], text: 'now' }, { i: 3, keep: true, span: [11, 15], lines: [3], text: 'A new section starts now.' }];
  assert.deepStrictEqual(RC.joinKinds(takes, script), { 0: 'sentence', 1: 'sentence', 2: 'section' });
  takes[0].text = 'They called it the zero';
  assert.strictEqual(RC.joinKinds(takes, script)[0], 'mid');
});

test('planPaced: a cut inside an island takes a repeat out; trims inside the voice are hard edges (no lead or tail into removed words)', () => {
  const isl = (i, a, b, v) => ({ i, a, b, text: `island ${i}.`, v: v || [[a, b]], vk: [] });
  // island 1 says "a tool | a tool that tries" with a 0.15 s dip: [5.0, 5.4] is the first reading
  const I = [isl(0, 0, 2), isl(1, 5, 8, [[5, 8]]), isl(2, 10, 12)];
  const E = { fps: 60, keep: [0, 1, 2], trim: {}, sections: [], kinds: { 0: 'sentence', 1: 'sentence' }, pace: 'house' };
  const cut = RC.planCut(I, { ...E, cut: { 1: [[5.45, 5.5]] } }, HOUSE);
  // the cut range must sit inside the island: one at its very start is a trim
  assert.ok(cut.segs.some(g => g.i === 1 && g.e <= 5.45 + 1e-9) && cut.segs.some(g => g.i === 1 && g.s >= 5.5 - 1e-9), 'island 1 split around the cut');
  assert.ok(!cut.segs.some(g => g.s < 5.47 && g.e > 5.47), 'nothing plays inside the removed stretch');
  const trimmed = RC.planCut(I, { ...E, trim: { 1: { a: 5.45 } } }, HOUSE);
  const g1 = trimmed.segs.find(g => g.i === 1);
  assert.ok(g1.s >= 5.45 - 1 / 60, 'no lead reaches back into the removed reading');
  assert.strictEqual(g1.prev, 5.45);
  // a trim at the island's own edge keeps the usual room
  const edge = RC.planCut(I, { ...E, trim: { 1: { a: 5 } } }, HOUSE).segs.find(g => g.i === 1);
  assert.ok(edge.s < 5);
});

test('voicedSpans: a plosive release after a 0.10 s dip belongs to the word (localhost review 1: "looked up" lost its p)', () => {
  const db = [];
  const push = (v, s) => { for (let i = 0; i < Math.round(s / 0.01); i++) db.push(v); };
  push(-70, 0.2); push(-20, 0.3); push(-55, 0.10); push(-36, 0.05); push(-62, 0.4);
  const v = P.voicedSpans(db, 0.01, 0, db.length * 0.01, HOUSE.voicing);
  assert.strictEqual(v.length, 1);
  assert.ok(v[0][1] >= 0.64, 'the span ends after the release, got ' + v[0][1]);
  // a breath-length sound after a pause is not a release
  const db2 = [];
  const push2 = (x, s) => { for (let i = 0; i < Math.round(s / 0.01); i++) db2.push(x); };
  push2(-70, 0.2); push2(-20, 0.3); push2(-55, 0.10); push2(-36, 0.25); push2(-62, 0.4);
  assert.ok(P.voicedSpans(db2, 0.01, 0, db2.length * 0.01, HOUSE.voicing)[0][1] < 0.55);
});
