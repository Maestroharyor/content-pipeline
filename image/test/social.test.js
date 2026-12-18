const { test } = require('node:test');
const assert = require('node:assert');
const fs = require('fs'), path = require('path');

const SCRIPT = path.join(__dirname, '..', 'scripts', 'social.js');

/* post.js parses copy.md with this literal. social.md keeps the same heading contract, so it is copied
   here verbatim: if the format ever drifts, it fails in this test and not silently at posting time. */
const BLOCK_RE = /^### (.+?)\s+·\s+(\d+)\/(\d+)(.*)\n(?:_.*_\n)?\n```\n([\s\S]*?)\n```/gm;

/* The rendering, counts and gates are tested once, in the root's test/social.test.js, against shared/social.js
   and both entries. What is left here is specific to the image pipeline. */

/* Image-specific: the social path and the older copy.md path have to coexist. post.js parses copy.md
   with the same regex, so a real copy.md is checked against it here too. */
test('social.js leaves copy.md alone, and post.js can still parse one', () => {
  for (const file of [SCRIPT, path.join(__dirname, '..', '..', 'shared', 'social.js')]) {
    const src = fs.readFileSync(file, 'utf8');
    assert.ok(!/copy\.md['"]/.test(src.replace(/^.*?\*\//s, '')), path.basename(file) + ' must never write copy.md');
  }

  const projects = path.join(__dirname, '..', 'projects');
  const withCopy = fs.readdirSync(projects).find(d => fs.existsSync(path.join(projects, d, 'copy.md')));
  if (!withCopy) return;                                  /* nothing to check against yet */
  const copy = fs.readFileSync(path.join(projects, withCopy, 'copy.md'), 'utf8');
  const blocks = [...copy.matchAll(BLOCK_RE)];
  assert.ok(blocks.length, withCopy + '/copy.md: post.js would find no blocks in it');
  for (const m of blocks) assert.ok(+m[3] > 0, 'every block heading carries its cap');
});
