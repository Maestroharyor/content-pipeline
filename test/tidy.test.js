/* npm run tidy's rules on a throwaway project: what goes, what stays, and when --all --older counts a project as idle */
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs'), os = require('os'), path = require('path');
const { plan, lastActivity, parseAge, mb } = require('../renderer/tidy');

function fixture(files) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'tidy-'));
  for (const [rel, t] of Object.entries(files)) {
    const p = path.join(dir, rel);
    fs.mkdirSync(path.dirname(p), { recursive: true });
    fs.writeFileSync(p, 'x');
    if (t) fs.utimesSync(p, t / 1000, t / 1000);
  }
  return dir;
}
const rel = (dir, list) => list.map(p => path.relative(dir, p)).sort();

test('tidy deletes unread root media, older previews, picked options and finished frame caches', () => {
  const dir = fixture({
    'aroll.mp4': 0, 'aroll-graded.mp4': 0, 'aroll-clean.mp4': 0, 'raw.wav': 0, 'vo.wav': 0, 'vo.json': 0,
    'aroll-clean-held.mp4': 0, 'vo-unpaused.wav': 0, 'cover.png': 0,
    'renders/previews/a-preview.mp4': 1e12, 'renders/previews/b-preview.mp4': 2e12, 'renders/previews/still.png': 0,
    'renders/looks-r1/x.mp4': 0, 'renders/bg-options/y.mp4': 0, 'renders/final/slug.mp4': 0, 'renders/grade/review/1.mp4': 0,
    'frames/pace/0001.png': 0, 'frames/main/0001.png': 0,
  });
  fs.writeFileSync(path.join(dir, 'vo.json'), JSON.stringify({ audio: 'vo.wav' }));
  const { keep, list } = plan(dir, { source: 'aroll-clean.mp4', pauses: { from: 'aroll-clean-held.mp4' } });
  assert.deepStrictEqual([...keep].sort(), ['aroll-clean-held.mp4', 'aroll-clean.mp4', 'vo-unpaused.json', 'vo-unpaused.wav', 'vo.wav']);
  assert.deepStrictEqual(rel(dir, list), ['aroll-graded.mp4', 'aroll.mp4', 'frames/pace', 'raw.wav',
    'renders/bg-options', 'renders/grade/review', 'renders/looks-r1', 'renders/previews/a-preview.mp4']);
  fs.rmSync(dir, { recursive: true });
});

test('tidy leaves root media alone when the project names no source and no voiceover', () => {
  const dir = fixture({ 'aroll.mp4': 0, 'frames/roughcut/1.png': 0 });
  const { keep, list } = plan(dir, {});
  assert.strictEqual(keep.size, 0);
  assert.deepStrictEqual(rel(dir, list), ['frames/roughcut']);
  fs.rmSync(dir, { recursive: true });
});

test('tidy --all --older: last activity is the newest render or root file, ages parse', () => {
  const dir = fixture({ 'project.js': 1e12, 'renders/final/a.mp4': 1.5e12, 'frames/main/1.png': 1.9e12 });
  assert.strictEqual(lastActivity(dir), 1.5e12);   // frames/ is a cache, not work
  fs.rmSync(dir, { recursive: true });
  assert.strictEqual(parseAge('30d'), 30 * 86400e3);
  assert.strictEqual(parseAge('2w'), 14 * 86400e3);
  assert.strictEqual(parseAge('12h'), 12 * 3600e3);
  assert.strictEqual(parseAge('7'), 7 * 86400e3);
  assert.throws(() => parseAge('soon'), /--older/);
  assert.throws(() => parseAge(undefined), /--older/);
  assert.strictEqual(mb(3 * 1073741824), '3.0 GB');
});
