/* The probe's UI rules (laravel-rust-go preview 1): Material icons on every file shown, photo avatars, and no layout shift
   between a slide and the one that continues it. Fixture: test/fixtures/ui-rules. */
const test = require('node:test');
const assert = require('node:assert');
const path = require('path');
const { spawnSync } = require('child_process');
const MF = require('../core/icons/material-files.js');

test('Material map: every type this channel shows resolves to its icon', () => {
  const want = { 'store_post.rs': 'rust', 'main.go': 'go', 'index.php': 'php', 'Cargo.toml': 'toml', 'notes.txt': 'document',
    'go.mod': 'go-mod', 'welcome.blade.php': 'laravel', 'index.d.ts': 'typescript-def', 'app.ts': 'typescript', 'Makefile': 'makefile' };
  for (const [f, n] of Object.entries(want)) assert.strictEqual(MF.iconName(f), n, f);
  assert.ok(/^<svg/.test(MF.icon('a.rs')));
  assert.strictEqual(MF.iconName('cloud'), null);
});

test('probe: FILEICON, AVATAR and SHIFT fire on the bad slides and stay quiet on the good one', () => {
  const dir = path.join(__dirname, 'fixtures', 'ui-rules');
  const r = spawnSync('node', [path.join(__dirname, '..', 'scripts', 'probe.js'), '--project', dir], { encoding: 'utf8' });
  const lines = r.stdout.split('\n').filter(l => /FILEICON|AVATAR|SHIFT/.test(l));
  const on = (slug, kind) => lines.some(l => l.startsWith(slug) && l.includes(kind));
  assert.ok(on('01-bad', 'FILEICON store_post.rs'), lines.join('\n'));
  assert.ok(on('01-bad', 'FILEICON main.go'), lines.join('\n'));
  assert.ok(on('01-bad', 'AVATAR'), lines.join('\n'));
  assert.ok(on('03-grows', 'SHIFT box'), lines.join('\n'));
  assert.ok(!lines.some(l => l.startsWith('02-good')), lines.join('\n'));
  assert.strictEqual(r.status, 1);
});

/* laravel-rust-go preview 2: "a glitch at transitions" (an empty frame between slides) and "the screenshots are not
   loading" (a browser window opened on the page's banner). Fixture: test/fixtures/xf-rules. */
test('probe: XFBLANK, CAPBLANK, FLASH, ICONALIGN and VIEWPIP fire on the bad slides and stay quiet on the good one', () => {
  const dir = path.join(__dirname, 'fixtures', 'xf-rules');
  const r = spawnSync('node', [path.join(__dirname, '..', 'scripts', 'probe.js'), '--project', dir], { encoding: 'utf8' });
  const lines = r.stdout.split('\n').filter(l => /XFBLANK|CAPBLANK|FLASH|ICONALIGN|VIEWPIP/.test(l));
  const on = (slug, kind) => lines.some(l => l.startsWith(slug) && l.includes(kind));
  assert.ok(on('02-late-words', 'XFBLANK'), lines.join('\n'));
  assert.ok(on('01-first', 'CAPBLANK s01-far opens away'), lines.join('\n'));
  assert.ok(on('01-first', 'CAPBLANK s01-blank'), lines.join('\n'));
  assert.ok(!lines.some(l => l.includes('s01-ok')), lines.join('\n'));
  assert.ok(on('02-late-words', 'FLASH s02-card'), lines.join('\n'));
  assert.ok(on('02-late-words', 'ICONALIGN s02-sg icon above'), lines.join('\n'));
  assert.ok(on('02-late-words', 'VIEWPIP s02-bar box under the face box'), lines.join('\n'));
  assert.ok(!lines.some(l => l.startsWith('03-good')), lines.join('\n'));
  assert.strictEqual(r.status, 1);
});
