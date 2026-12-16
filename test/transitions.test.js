const { test } = require('node:test');
const assert = require('node:assert');
const { transitionCues, handPlaced } = require('../renderer/transitions');

const S = (id, start, extra) => Object.assign({ id, slug: id + '-x', start }, extra);

test('ten-layers-of-caching-2: the rules land on every whoosh he approved by hand', () => {
  // its timeline slide starts and reveals (2026-11-30), the whooshes from its sfx.extra
  const starts = [0, 3.26, 7.61, 16.84, 23.85, 34.59, 39.44, 49.67, 55.56, 65.13, 71.84, 85.48, 90.84, 93.37, 105.87, 115.77];
  const slides = starts.map((t, i) => S('s' + String(i + 1).padStart(2, '0'), t));
  const o = (at, to, inR, out) => ({ at, to, in: inR, out, over: true });
  const reveals = [o(0, 7.61, 0, .25), o(16.84, 23.85, .25, .25), o(34.59, 39.44, .25, .25), o(49.67, 55.56, .25, .25),
    o(65.13, 71.84, .25, .25), o(90.84, 93.37, .25, 0), { at: 93.37, to: 105.87, view: 'pip', pip: { ramp: .3 } }, o(105.87, 115.77, 0, .25)];
  const got = transitionCues(slides, reveals, { xfDur: .25, total: 121.27 });
  const whoosh = got.filter(c => /ltf-whoosh/.test(c.f)).map(c => c.t);
  assert.deepStrictEqual(whoosh, [7.58, 16.56, 23.82, 34.31, 39.41, 49.39, 55.53, 64.85, 71.81, 85.2, 90.56, 93.34, 105.54, 115.74]);
  // the s01 -> s02 card swap over the face gets the soft arrow, 210 ms before the push so its swish lands on the move
  assert.deepStrictEqual(got.filter(c => /arrow/.test(c.f)).map(c => [c.t, c.v]), [[2.8, .3]]);
});

test('silent where nothing moves: first frame, cuts, continuations, the end', () => {
  const slides = [S('s01', 0), S('s02', 5, { xf: 'cut' }), S('s03', 10), S('s04', 15)];
  const got = transitionCues(slides, [{ at: 0, to: 20, view: 'pip', pip: { ramp: .3 } }], { noRise: ['s03'], total: 20 });
  assert.deepStrictEqual(got.map(c => c.t), [14.72]);   // only s04's push (15 - .25 - .03); the pip spans the whole video
});

test('an edge without a ramp moves with the slide push; one gesture, one sound', () => {
  const slides = [S('s01', 0), S('s02', 10), S('s03', 10.1)];
  const got = transitionCues(slides, [{ at: 10, to: 20, view: 'overlay-box', in: 0, out: 0 }], { xfDur: .25, total: 30 });
  assert.deepStrictEqual(got.map(c => [c.t, c.why]), [[9.72, 'deck -> face'], [19.72, 'face -> deck']]);
});

test('projects that place their own whooshes keep them', () => {
  assert.ok(handPlaced([{ s: 'sample', f: 'whoosh.wav', t: 1 }]));
  assert.ok(!handPlaced([{ s: 'type', t: 1 }]));
  assert.ok(!handPlaced(undefined));
});
