const { test } = require('node:test');
const assert = require('node:assert');
const PF = require('../renderer/pagefind');

test('normalise: curly quotes straight, whitespace collapsed, lower case, zero-width dropped', () => {
  assert.strictEqual(PF.normalise('  It’s “not”\n\tgoing  anywhere  '), 'it\'s "not" going anywhere');
  assert.strictEqual(PF.normalise('soft­hyphen​ here'), 'softhyphen here');
  assert.strictEqual(PF.normalise(''), '');
});

test('indexSegments + findAll: a phrase across inline elements maps back to node offsets', () => {
  const segs = [{ text: 'Laravel PHP is ' }, { text: 'not going' }, { text: ' anywhere.' }];
  const idx = PF.indexSegments(segs);
  assert.strictEqual(idx.flat, 'laravel php is not going anywhere.');
  const [hit] = PF.findAll(idx, 'PHP is not   going anywhere');
  assert.deepStrictEqual(hit.start, [0, 8]);
  assert.deepStrictEqual(hit.end, [2, 9]);
  assert.strictEqual(segs[2].text.slice(0, hit.end[1]), ' anywhere');
});

test('indexSegments: a block break adds one space, collapsed runs keep the first offset', () => {
  const idx = PF.indexSegments([{ text: 'foo' }, { text: 'bar', brk: true }, { text: '  \n baz', brk: true }]);
  assert.strictEqual(idx.flat, 'foo bar baz');
  assert.deepStrictEqual(PF.findAll(idx, 'foobar'), []);
  const [hit] = PF.findAll(idx, 'bar baz');
  assert.deepStrictEqual(hit.start, [1, 0]);
  assert.deepStrictEqual(hit.end, [2, 7]);
});

test('findAll: every occurrence, curly vs straight quotes match, empty phrase finds nothing', () => {
  const idx = PF.indexSegments([{ text: 'Go’s pool. Go\'s pool.' }]);
  assert.strictEqual(PF.findAll(idx, "go's pool").length, 2);
  assert.deepStrictEqual(PF.findAll(idx, '   '), []);
});

test('mergeLineRects: rects on one line become one, lines stay separate, empty rects dropped', () => {
  const rects = [
    { x: 300, y: 100, w: 80, h: 20 }, { x: 100, y: 101, w: 150, h: 18 },   // line 1, two nodes
    { x: 0, y: 0, w: 0, h: 0 },                                            // collapsed
    { x: 100, y: 130, w: 200, h: 20 },                                     // line 2
  ];
  assert.deepStrictEqual(PF.mergeLineRects(rects), [{ x: 100, y: 100, w: 280, h: 20 }, { x: 100, y: 130, w: 200, h: 20 }]);
  assert.deepStrictEqual(PF.mergeLineRects([{ x: 10, y: 10, w: 10, h: 10 }], 2), [{ x: 8, y: 8, w: 14, h: 14 }]);
  // a superscript that only grazes the line above does not merge into it
  assert.strictEqual(PF.mergeLineRects([{ x: 0, y: 0, w: 50, h: 20 }, { x: 0, y: 16, w: 50, h: 20 }]).length, 2);
});
