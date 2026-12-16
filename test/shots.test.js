const { test } = require('node:test');
const assert = require('node:assert');
const S = require('../renderer/shots');

const W = (txt, t0 = 0, d = 0.5) => txt.split(' ').map((w, i) => ({ w, s: +(t0 + i * d).toFixed(3), e: +(t0 + i * d + d * 0.9).toFixed(3) }));

test('shots: Visual cues classify FULL / SPLIT / ON (review 1: lines highlighted side by side are not a split)', () => {
  assert.strictEqual(S.classify('A terminal. Two lines highlighted side by side'), 'FULL');
  assert.strictEqual(S.classify('A split screen — a laptop on one side, a rack on the other'), 'SPLIT');
  assert.strictEqual(S.classify('Two laptops side by side, each with its own label'), 'SPLIT');
  assert.strictEqual(S.classify('Side-by-side cards — IPv4 and IPv6'), 'SPLIT');
  assert.strictEqual(S.classify('A title card — "Two places"'), 'ON');
  assert.strictEqual(S.classify('A subscribe button drawn as a door'), 'ON');
});

test('shots: parseScript pairs each cue with the next Voiceover line; [SHOT:] markers win', () => {
  const md = '(Visual: A split screen)\nVoiceover: hello there world.\n\n[SHOT: ON CAMERA]\nVoiceover: second line here.';
  const e = S.parseScript(md);
  assert.strictEqual(e.length, 2);
  assert.strictEqual(e[0].vo, 'hello there world.');
  assert.strictEqual(e[1].k, 'ON');
});

test('shots: a (VISUAL:) cue under a [SHOT:] marker keeps the marker\'s kind', () => {
  const e = S.parseScript('[SHOT: SPLIT]\n(VISUAL: Two stat cards slide in.)\nAccording to the survey, about fourteen percent said yes.');
  assert.strictEqual(e.length, 1);
  assert.strictEqual(e[0].k, 'SPLIT');
  assert.strictEqual(e[0].cue, 'Two stat cards slide in.');
});

test('shots: anchors by whole-script alignment, so a misheard line does not push later cues off', () => {
  const entries = S.parseScript('(Visual: a diagram)\nVoiceover: the first line is here.\n(Visual: Two laptops side by side)\nVoiceover: localhost is personal to you.\n(Visual: a chart)\nVoiceover: and the third line ends it.');
  // whisper misheard "localhost" as "lookaost"; the cue still lands on its line
  const words = W('the first line is here lookaost is personal to you and the third line ends it');
  const { shots, missing } = S.anchor(entries, words, [], 8, 0);
  assert.strictEqual(missing.length, 0);
  assert.deepStrictEqual(shots.map(s => [s.k, s.at]), [['FULL', 0], ['SPLIT', 2.5], ['FULL', 5]]);
});

test('shots: overrides with an end resume the shot they interrupt; short shots fold into the next', () => {
  const entries = S.parseScript('(Visual: a diagram)\nVoiceover: one two three four five six seven eight nine ten.');
  const words = W('one two three four five six seven eight nine ten');
  const { shots } = S.anchor(entries, words, [{ from: 'three four', k: 'ON', until: 'five six' }], 5, 0);
  assert.deepStrictEqual(shots.map(s => s.k), ['FULL', 'ON', 'FULL']);
  assert.strictEqual(shots[1].to, words[5].e);
  const folded = S.anchor(entries, words, [{ from: 'three four', k: 'ON', until: 'five six' }], 5, 4).shots;
  assert.ok(folded.every(s => s.to - s.at >= 1 || s === folded[folded.length - 1]));
});

test('shots: preview ↔ deck time across the spliced intro (his 9:47 is 583.00 in deck time)', () => {
  const sp = { at: 50.2, head: 4 };
  assert.strictEqual(S.toDeck(S.parseMss('9:47'), sp), 583);
  assert.strictEqual(S.toPreview(583, sp), 587);
  assert.strictEqual(S.toPreview(20, sp), 20);
  assert.strictEqual(S.toDeck(52, sp), 50.2);   // inside the intro: the splice point
});

test('shots: a [SHOT: PIP] marker is its own kind, not FULL', () => {
  const e = S.parseScript('[SHOT: PIP]\nAnd honestly, my read is that this is an admission.\n[SHOT: FULL ANIMATION]\nTen years ago, PHP ran the web.');
  assert.deepEqual(e.map(x => x.k), ['PIP', 'FULL']);
});
