/* copy.md is what actually gets posted, so its two silent-failure modes are covered:
   a headline that loses its count, and hashtags nobody would ever search for. */
const { test } = require('node:test');
const assert = require('node:assert');
const fs = require('fs'), path = require('path'), os = require('os');
const { execFileSync } = require('child_process');
const { ROOT, BRANDS } = require('../renderer/project');

function runCopy(platforms) {
  execFileSync(process.execPath, [path.join(ROOT, 'scripts/copy.js'),
    '--project', 'gallery', '--platforms', platforms], { stdio: 'pipe' });
  return fs.readFileSync(path.join(ROOT, 'projects/gallery/copy.md'), 'utf8');
}

test('a headline that states its own count is not given a second one', () => {
  /* Headlines are counted promises now, so the number is usually already in the words. Prefixing
     spec.count unconditionally turned "6 AWS resources…" into "6 6 AWS resources…". */
  const md = runCopy('instagram');
  assert.match(md, /## 6 AWS resources quietly billing you right now/);
  assert.doesNotMatch(md, /## 6 6 /, 'the count was added twice');
});

test('hashtags come from the topic and brand, not from mangled item titles', () => {
  const md = runCopy('instagram');
  assert.match(md, /#aws/);
  assert.match(md, /#lifetechfacts/);
  assert.doesNotMatch(md, /#ec2instances|#ebsvolumes|#natgateways/,
    'item titles make unsearchable hashtags');
});

test('X copy stays inside its character limit', () => {
  const md = runCopy('x');
  const blocks = [...md.matchAll(/### X\s+·\s+(\d+)\/(\d+)/g)];
  assert.ok(blocks.length, 'expected at least one X block');
  for (const [, len, cap] of blocks) assert.ok(+len <= +cap, 'X copy is ' + len + '/' + cap);
});

test('every platform block reports a length against its real ceiling', () => {
  const md = runCopy('instagram,linkedin,x');
  for (const p of ['Instagram', 'LinkedIn', 'X'])
    assert.match(md, new RegExp('### ' + p + '\\s+·\\s+\\d+/\\d+'), p + ' block missing');
  assert.match(md, /\*\*Alt text\*\*/, 'alt text is required for accessibility');
});

test('a caption is signed with the handle of the network it is written for', () => {
  /* A brand's handle is not the same on every network. Signing every caption with handles[0] sent
     Instagram readers to a YouTube handle that does not exist there. */
  const md = fs.readFileSync(path.join(ROOT, 'projects/oltp-vs-olap/copy.md'), 'utf8');
  const brand = JSON.parse(fs.readFileSync(path.join(BRANDS, 'lifetechfacts/brand.json'), 'utf8'));
  const want = net => (brand.handles.find(h => h.net === net) || {}).handle;
  const sections = md.split(/^### /m).slice(1);
  for (const s of sections) {
    const net = s.startsWith('Instagram') ? 'instagram'
      : s.startsWith('Facebook') ? 'facebook'
      : s.startsWith('YouTube') ? 'youtube' : null;
    if (!net) continue;
    const cta = (s.match(/Follow for more — (\S+)\./) || [])[1];
    if (!cta) continue;
    assert.equal(cta, want(net), net + ' caption signed with the wrong handle');
  }
});
