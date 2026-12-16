// renderer/roughcut.js: script parsing, take choice and segment planning for `npm run rough-cut` (pure, no ffmpeg)
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const RC = require('../renderer/roughcut');

const FIX = path.join(__dirname, 'fixtures', 'roughcut');
const script = RC.parseScript(fs.readFileSync(path.join(FIX, 'git-undo-script.md'), 'utf8'));
const texts = script.lines.map(l => l.text);

test('script: the usual layout parses to its spoken lines (header, byline, on-screen notes and review notes dropped)', () => {
  assert.deepStrictEqual(script.sections.map(s => s.at), [0, 40, 105, 320, 430]);
  assert.strictEqual(script.sections[1].title, 'Part 1: The three places your code lives');
  assert.ok(!texts.some(t => /@josh|YouTube script|Oct 31/.test(t)), 'header and byline are not spoken');
  assert.ok(!texts.some(t => /ON SCREEN/i.test(t)), 'on-screen directions are not spoken');
  assert.ok(!texts.some(t => /Accuracy fixes|e4f5g6h wasn/.test(t)), 'review notes are not spoken');
  assert.strictEqual(texts[0], 'Have you ever committed something to Git, only to realise a few seconds later that you made a mistake?');
  assert.ok(texts.includes('See you in the next one.'));
});

test('script: commands, diagrams and sub-headings are optional; sentences that start with a command word are not', () => {
  const opt = t => script.lines.find(l => l.text === t).optional;
  for (const t of ['git add .', 'A -- B -- C', 'git reset --soft HEAD~1', '9f2c1ab HEAD@{0}: reset: moving to HEAD~1', '--soft: keep the changes staged']) assert.strictEqual(opt(t), true, t);
  for (const t of ['HEAD is the commit you\'re on.', 'Let\'s get into it.', 'C is your latest commit, and it\'s wrong.']) assert.strictEqual(opt(t), false, t);
  assert.strictEqual(RC.looksLikeCode('git reset moves your branch back to an earlier commit.'), false);
});

test('normWords spells flags and operators the way whisper writes them', () => {
  assert.deepStrictEqual(RC.normWords('git reset --soft HEAD~1'), ['git', 'reset', 'soft', 'head', '1']);
  assert.deepStrictEqual(RC.normWords('Don\'t memorise the names.'), ["don't", 'memorise', 'the', 'names']);
});

// a recording of four script lines: a false start, a retake, a cut-off take, a stutter, an ad-lib and silence noise
const S2 = RC.parseScript('[00:00] Intro\nThe working directory is the files you are editing.\nThe staging area is your cart.\n[00:20] Part 1\nGit keeps a private diary called the reflog.\nSo it is a safety net, not a backup.\n');
const isl = (i, a, text) => ({ i, a, b: a + 2, text });
const I = [
  isl(0, 0, 'The working'),                                            // false start
  isl(1, 3, 'The working directory is the files you are editing.'),
  isl(2, 6, 'The staging area is your car.'),                          // retake, later one wins
  isl(3, 9, 'The staging area is your cart.'),
  isl(4, 12, '[BLANK_AUDIO]'),                                         // no speech
  isl(5, 15, 'Git keeps a private diary called the-'),                 // cut off
  isl(6, 18, 'Git keeps a private diary called the reflog.'),
  isl(7, 21, 'Oh wait, hold on a second there.'),                      // ad-lib, kept and flagged
  isl(8, 24, 'So so it is a safety net, not a backup.'),                // stutter
];

test('takes: the last complete take of each line, retakes, false starts, cut-offs and silence out, doubts flagged', () => {
  const { takes, missing } = RC.chooseTakes(I, S2);
  const keep = takes.filter(t => t.keep).map(t => t.i);
  assert.deepStrictEqual(keep, [1, 3, 6, 7, 8]);
  const by = i => takes.find(t => t.i === i);
  assert.match(by(0).reason, /false start|retake/);
  assert.match(by(2).reason, /retake/);
  assert.strictEqual(by(4).reason, 'no speech');
  assert.strictEqual(by(5).reason, 'cut off');
  assert.strictEqual(by(7).flag, 'ad-lib');
  assert.strictEqual(by(8).flag, 'stutter');
  assert.deepStrictEqual(missing, []);
  assert.deepStrictEqual(RC.sectionStarts(takes, S2), [6]);
});

test('takes: a line nobody said is reported missing', () => {
  const { missing } = RC.chooseTakes(I.filter(o => o.i !== 3 && o.i !== 2), S2);
  assert.deepStrictEqual(missing, [2]);
});

test('takes: "..." at a breath before the rest of the line is no cut-off; "..." then a start-over still is', () => {
  const S4 = RC.parseScript('Your shop can be the best on the street, but if nobody walks in, it doesn\'t matter.\nFirst sign the request to the server.\n');
  const { takes } = RC.chooseTakes([
    { i: 0, a: 0, b: 3.5, text: 'Your shop can be the best on the street, but if nobody walks in...' },
    { i: 1, a: 3.72, b: 4.7, text: 'It doesn\'t matter.' },                    // 0.22 s later: the same line
    { i: 2, a: 8, b: 9.5, text: 'First sign the request to...' },
    { i: 3, a: 9.7, b: 12, text: 'First sign the request to the server.' },  // starts over: 2 stays cut off
  ], S4);
  assert.deepStrictEqual(takes.filter(t => t.keep).map(t => t.i), [0, 1, 3]);
  assert.strictEqual(takes.find(t => t.i === 2).reason, 'cut off');
});

test('takes without a script: a take repeated by the next island is the one that goes', () => {
  const { takes } = RC.chooseTakes([isl(0, 0, 'The staging area is your car.'), isl(1, 3, 'The staging area is your cart.'), isl(2, 6, 'Git keeps a diary.')], null);
  assert.deepStrictEqual(takes.filter(t => t.keep).map(t => t.i), [1, 2]);
});

test('segments: pauses are his own, capped, edges on the frame grid', () => {
  const E = Object.assign({ fps: 60, keep: [1, 3, 6], trim: {}, sections: [6] }, RC.PACING);
  const { segs, edl } = RC.planSegments(I, E);
  segs.forEach(g => { assert.strictEqual(Math.round(g.s * 60), +(g.s * 60).toFixed(6)); assert.strictEqual(Math.round(g.e * 60), +(g.e * 60).toFixed(6)); });
  for (let k = 1; k < edl.length; k++) assert.ok(Math.abs(edl[k].cut[0] - edl[k - 1].cut[1]) < 1e-3, 'the cut is continuous');
  const pause = k => (I.find(o => o.i === segs[k].i).a - segs[k].s) + (segs[k - 1].e - I.find(o => o.i === segs[k - 1].i).b);
  assert.ok(pause(1) <= RC.PACING.maxJoin + 1 / 60 + 1e-6, 'a join between non-adjacent islands is capped');
  assert.ok(pause(2) <= RC.PACING.sectionGap + 1 / 60 + 1e-6, 'a section change gets at most the section gap');
});

test('segments: a per-join pause overrides the caps, never past the raw silence', () => {
  const E = Object.assign({ fps: 60, keep: [1, 3, 6], trim: {}, sections: [6], joins: { 1: 0.12, 3: 9 } }, RC.PACING);
  const { segs } = RC.planSegments(I, E);
  const isl = k => I.find(o => o.i === segs[k].i);
  const pause = k => (isl(k).a - segs[k].s) + (segs[k - 1].e - isl(k - 1).b);
  assert.ok(Math.abs(pause(1) - 0.12) <= 2 / 60, 'the join after island 1 is the one asked for');
  assert.ok(pause(2) <= isl(2).a - isl(1).b + 1e-6, 'a join longer than the raw silence is held to it');
});

// regression: the shared planner reproduces the hand cut of reverse-proxy-lb-gateway exactly (skipped where that
// project's sources are not on this machine: projects/* is git-ignored)
const RP = path.join(__dirname, '..', 'projects', 'reverse-proxy-lb-gateway', 'source');
test('segments: identical to the hand-cut reverse-proxy edit (352 segments)', { skip: !fs.existsSync(path.join(RP, 'edl.json')) }, () => {
  const rd = f => JSON.parse(fs.readFileSync(path.join(RP, f), 'utf8'));
  const { edl } = RC.planSegments(rd('islands.json'), rd('edit.json'));
  assert.deepStrictEqual(edl.map(x => [x.i, x.raw, x.cut]), rd('edl.json').map(x => [x.i, x.raw, x.cut]));
});

test('chunk restarts: the repeats whisper hears once over a whole segment (ci-cd-pipeline review 1)', () => {
  const w = s => s.split(' ');
  // a cut-off first try, then the full phrase
  assert.ok(RC.chunkRestart(w('A con-'), w('a config file lists the steps')));
  assert.ok(RC.chunkRestart(w("so it's"), w('so it works on my machine')));
  // one lead-in word before the repeat
  assert.strictEqual(RC.chunkRestart(w('builds'), w('then builds and pushes the image')).offset, 1);
  // natural pauses inside a line are not restarts
  assert.strictEqual(RC.chunkRestart(w('real users,'), w('real money.')), null);
  assert.strictEqual(RC.chunkRestart(w('then 50,'), w('then 100%.')), null);
  assert.strictEqual(RC.chunkRestart(w('Why?'), w("Because it's simple.")), null);
  assert.strictEqual(RC.chunkRestart(w('So,'), w('change databases in small steps')), null);
  // a stop word as the lead-in never counts ("the / and the")
  assert.strictEqual(RC.chunkRestart(w('the'), w('and the image')), null);
  // a repeat the script makes
  const scriptWords = RC.normWords('Same idea. Same idea, just stricter.');
  assert.strictEqual(RC.chunkRestart(w('Same idea.'), w('Same idea, just stricter.'), { scriptWords }), null);
});

test('chunk restarts: connective swapped, and fragments whisper reads only with a prompt (ci-cd-pipeline review 1)', () => {
  const w = s => s.split(' ');
  // "and builds" / "then builds": the opening connective swapped on the second try
  assert.ok(RC.chunkRestart(w('and builds.'), w('then builds and pushes the image.')));
  assert.strictEqual(RC.chunkRestart(w('and then'), w('so we ship it')), null);
  // a short word cut off, then said whole after "so": "It's- / so it works" (5:31, review 2)
  assert.strictEqual(RC.chunkRestart(w("It's-"), w('so it works on my machine')).offset, 1);
  assert.strictEqual(RC.chunkRestart(w('it'), w('so it works')), null);
  const next = w('A config file lists the steps.');
  // prompted, whisper reads the cut-off "A con-" as "a co" one run and "a call" the next: both start like the next words
  assert.ok(RC.promptedRestart(w('a co'), next));
  assert.ok(RC.promptedRestart(w('a call'), next));
  // the prompt read back whole, a lone word, or nothing are not restarts
  assert.strictEqual(RC.promptedRestart(w('A config file lists the steps'), next), null);
  assert.strictEqual(RC.promptedRestart(w('a'), next), null);
  assert.strictEqual(RC.promptedRestart([], next), null);
  assert.strictEqual(RC.promptedRestart(w('we build'), next), null);
});

test('comma joins: a join over a cut retake on a script comma gets a pause (ci-cd-pipeline review 2)', () => {
  const script = RC.parseScript('The runner starts with nothing, so it catches anything that only works on your laptop. The steps run from the top to the bottom.');
  const I = [
    { i: 1, text: 'The runner starts with nothing' },
    { i: 2, text: 'so it catches anything that only works on your laptop.' },
    { i: 3, text: 'The steps run from the top to the bottom.' },
  ];
  assert.deepStrictEqual(RC.commaJoins(I, [1, 2, 3], script), [1]);
  // a take whisper heard no words in is left alone
  assert.deepStrictEqual(RC.commaJoins([{ i: 1, text: '' }, I[1]], [1, 2], script), []);
});

// the verbatim reading picks the takes: whisper writes both takes clean, the verbatim reading hears the second one fluffed
const heardOf = (o, text) => { let t = o.a; return text.split(/\s+/).map(w => { const x = { w, s: +t.toFixed(3), e: +(t + 0.25).toFixed(3) }; t += 0.3; return x; }); };
const S3 = RC.parseScript('[00:00] Intro\n\nNobody can read the message on the network.\n\nThat needs about 170 copies.\n');

test('chooseTakes heard: a retake with a restart whisper tidied away loses to the clean take', () => {
  // whisper writes both takes clean; the verbatim reading hears the second one restart ("nobody can read | nobody can read")
  const I = [{ i: 0, a: 0, b: 3, text: 'Nobody can read the message on the network.' }, { i: 1, a: 5, b: 9, text: 'Nobody can read the message on the network.' }];
  const heard = new Map([[0, heardOf(I[0], 'nobody can read the message on the network')], [1, heardOf(I[1], 'nobody can read nobody can read the message on the network')]]);
  const { takes } = RC.chooseTakes(I, S3, { heard });
  assert.strictEqual(takes[0].keep, true);
  assert.strictEqual(takes[1].keep, false);
  assert.match(takes[1].reason, /speech error in retake \(said twice .*\); take 0 reads clean/);
  // whisper alone keeps the last take, as before
  assert.deepStrictEqual(RC.chooseTakes(I, S3).takes.map(t => t.keep), [false, true]);
});

test('chooseTakes heard: with no clean take the error is flagged for his ear; numbers said in words match', () => {
  // both readings hear "server": a misread stands only when whisper hears it too (the CTC model alone reads his accent roughly)
  const I = [{ i: 0, a: 0, b: 3, text: 'Nobody can read the message on the server.' }, { i: 1, a: 5, b: 8, text: 'That needs about 170 copies.' }];
  const heard = new Map([[0, heardOf(I[0], 'nobody can read the message on the server')], [1, heardOf(I[1], 'that needs about one hundred seventy copies')]]);
  const { takes } = RC.chooseTakes(I, S3, { heard });
  assert.strictEqual(takes[0].keep, true);
  assert.match(takes[0].flag, /speech error/);
  assert.match(takes[0].reason, /said "server" for "network"/);
  assert.strictEqual(takes[1].keep, true);
  assert.strictEqual(takes[1].flag, null);
  assert.deepStrictEqual(takes[1].lines, [2]);
});

test('chooseTakes heard: a misread only the verbatim reading hears is CTC spelling noise, not an error', () => {
  const I = [{ i: 0, a: 0, b: 3, text: 'Nobody can read the message on the network.' }];
  const { takes } = RC.chooseTakes(I, S3, { heard: new Map([[0, heardOf(I[0], 'nobody can read the massage on the netflix')]]) });
  assert.strictEqual(takes[0].keep, true);
  assert.strictEqual(takes[0].flag, null);
});
