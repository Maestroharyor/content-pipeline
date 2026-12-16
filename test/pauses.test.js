const { test } = require('node:test');
const assert = require('node:assert');
const PZ = require('../renderer/pauses');

const gaps = PZ.normalise([[10, 3], [4, 2]]);

test('normalise sorts gaps and rejects bad ones', () => {
  assert.deepStrictEqual(gaps, [{ at: 4, dur: 2 }, { at: 10, dur: 3 }]);
  assert.throws(() => PZ.normalise([[5, 0]]), /bad pause/);
  assert.throws(() => PZ.normalise([[5, 1], [5, 2]]), /two pauses/);
});

test('shiftTime adds every gap at or before t', () => {
  assert.strictEqual(PZ.shiftTime(3.9, gaps), 3.9);
  assert.strictEqual(PZ.shiftTime(4, gaps), 6);          // a word on the gap moves after it
  assert.strictEqual(PZ.shiftTime(9, gaps), 11);
  assert.strictEqual(PZ.shiftTime(12, gaps), 17);
});

test('shiftVo keeps word lengths, stretches a straddling segment, extends the duration', () => {
  const vo = { duration: 20, words: [{ w: 'a', s: 3, e: 3.5 }, { w: 'b', s: 4.2, e: 4.6 }],
    segments: [{ s: 3, e: 4.6, text: 'a b' }, { s: 11, e: 12, text: 'c' }] };
  const out = PZ.shiftVo(vo, gaps);
  assert.strictEqual(out.duration, 25);
  assert.deepStrictEqual(out.words.map(w => [w.s, w.e]), [[3, 3.5], [6.2, 6.6]]);
  assert.deepStrictEqual(out.segments.map(g => [g.s, g.e]), [[3, 6.6], [16, 17]]);
  assert.strictEqual(vo.words[1].s, 4.2);                // input untouched
});

test('pieces cover the recording with each gap padded onto the piece before it', () => {
  assert.deepStrictEqual(PZ.pieces(gaps), [{ from: 0, to: 4, pad: 2 }, { from: 4, to: 10, pad: 3 }, { from: 10, to: null, pad: 0 }]);
});

test('a filled gap carries its fill into pieces and its words into vo.json at the gap start', () => {
  const g = PZ.normalise([[10, 3, { audio: 'x.wav' }], [4, 2]]);
  assert.deepStrictEqual(PZ.pieces(g)[1], { from: 4, to: 10, pad: 3, fill: { audio: 'x.wav' } });
  assert.strictEqual(PZ.gapStart(g[1], g), 12);
  const out = PZ.shiftVo({ words: [{ w: 'a', s: 3, e: 3.5 }, { w: 'z', s: 10, e: 10.4 }] }, g, [[], [{ w: 'fill', s: 0.5, e: 0.9 }]]);
  assert.deepStrictEqual(out.words.map(w => [w.w, w.s, w.e]), [['a', 3, 3.5], ['fill', 12.5, 12.9], ['z', 15, 15.4]]);
});

test('a word aligned early across a gap moves after it when most of it lies after the gap', () => {
  const g = PZ.normalise([[10, 1]]);
  // aligned 9.9-10.3 with the gap at 10: 0.1 s before, 0.3 s after → it starts after the gap, keeping its 0.3 s after
  assert.deepStrictEqual(PZ.shiftWord({ s: 9.9, e: 10.3 }, g), { s: 11, e: 11.3 });
  // aligned 9.6-10.1: mostly before the gap → it keeps its start (the gap sits in its tail)
  assert.deepStrictEqual(PZ.shiftWord({ s: 9.6, e: 10.1 }, g), { s: 9.6, e: 10.1 });
  assert.deepStrictEqual(PZ.shiftWord({ s: 10.2, e: 10.5 }, g), { s: 11.2, e: 11.5 });
});

test('a negative length cuts that much silence out of the recording', () => {
  const g = PZ.normalise([[4, 2], [10, -0.5]]);
  assert.deepStrictEqual(PZ.pieces(g), [{ from: 0, to: 4, pad: 2 }, { from: 4, to: 10, pad: 0 }, { from: 10.5, to: null, pad: 0 }]);
  assert.strictEqual(PZ.shiftTime(9, g), 11);        // after the hold, before the cut
  assert.strictEqual(PZ.shiftTime(10.2, g), 12);     // inside the cut: on the cut point
  assert.strictEqual(PZ.shiftTime(11, g), 12.5);     // after both: +2 - 0.5
});
test('unshiftTime inverts shiftTime; retimeCueSheet moves VO windows from one hold list to another', () => {
  const P = require('../renderer/pauses');
  const g = P.normalise([[10, 1], [20, .5]]);
  for (const t of [5, 10, 10.5, 15, 20, 30]) assert.strictEqual(+P.unshiftTime(P.shiftTime(t, g), g).toFixed(6), t);
  assert.strictEqual(P.unshiftTime(10.4, g), 10);   // inside a hold → the hold's recording time
  const md = '| # | File | VO window |\n| 05 | 05-a | =0:57.47-1:10.88 |\n| 06 | 06-b | 1:10.88-1:20.00 |';
  const out = P.retimeCueSheet(md, g, P.normalise([[10, .2]]));
  assert.match(out, /\| 05 \| 05-a \| =0:56\.17-1:09\.58 \|/);
  assert.match(out, /\| 06 \| 06-b \| 1:09\.58-1:18\.70 \|/);
});
