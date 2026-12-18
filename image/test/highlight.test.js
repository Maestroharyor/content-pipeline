/* core/highlight.js runs in the page, not in Node, so it is loaded here the way the page loads it:
   evaluated against a stand-in `window`. That keeps one copy of the tokenizer rather than a Node port
   that could drift from the one that actually paints. */
const { test } = require('node:test');
const assert = require('node:assert');
const fs = require('fs'), path = require('path'), vm = require('vm');

const ctx = { window: {} };
vm.createContext(ctx);
vm.runInContext(fs.readFileSync(path.join(__dirname, '../core/highlight.js'), 'utf8'), ctx);
const HL = ctx.window.HL;

const classesOf = html => (html.match(/class="t-(\w)"/g) || []).map(s => s.slice(9, -1));

test('an unknown language comes back escaped and unstyled', () => {
  const out = HL('<script>alert(1)</script>', 'klingon');
  assert.equal(out, '&lt;script&gt;alert(1)&lt;/script&gt;');
  assert.equal(classesOf(out).length, 0);
});

test('a language is optional', () => {
  assert.equal(HL('a < b', undefined), 'a &lt; b');
});

/* The whole reason this file exists: a snippet is author-supplied text that lands in innerHTML. */
test('every branch escapes, so a snippet can never inject markup', () => {
  for (const lang of ['js', 'sql', 'py', 'plain', undefined]) {
    const out = HL('const x = "<img src=x onerror=1>" // <b>note</b>', lang);
    assert.ok(!/<(img|b)\b/.test(out), 'raw tag survived in ' + lang);
    assert.ok(out.includes('&lt;img'), 'not escaped in ' + lang);
  }
});

test('javascript: keyword, string, number, call', () => {
  const out = HL("const n = z.string().min(12) // note", 'js');
  assert.ok(out.includes('<span class="t-k">const</span>'), 'const is a keyword');
  assert.ok(out.includes('<span class="t-f">string</span>'), 'a name before ( is a call');
  assert.ok(out.includes('<span class="t-n">12</span>'), 'number');
  assert.ok(out.includes('<span class="t-c">// note</span>'), 'comment runs to end of line');
});

test('sql keywords match whatever case they are written in', () => {
  const upper = HL('SELECT id FROM orders', 'sql');
  const lower = HL('select id from orders', 'sql');
  assert.deepEqual(classesOf(upper), classesOf(lower));
  assert.ok(upper.includes('<span class="t-k">SELECT</span>'));
  assert.ok(lower.includes('<span class="t-k">select</span>'));
});

test('sql comments use -- and javascript comments do not', () => {
  assert.ok(HL('-- 40,000,000 rows', 'sql').includes('class="t-c"'), 'sql -- is a comment');
  assert.ok(!HL('a -- b', 'js').includes('class="t-c"'), 'js has no -- comment');
  assert.ok(HL('# note', 'py').includes('class="t-c"'), 'python # is a comment');
});

/* A snippet is sliced to the family's line budget before it reaches the tokenizer, so a line may end
   mid-string. Colouring to end of line is right; throwing or losing the rest of the line is not. */
test('an unterminated string still colours to the end of the line', () => {
  const out = HL("const s = 'half a str", 'js');
  assert.ok(out.includes('<span class="t-s">&#39;half a str</span>')
    || out.includes(">'half a str<"), 'string ran to end of line: ' + out);
});

test('no text is dropped or duplicated', () => {
  const lines = ["router.post('/signup', validate(signup), createUser)",
    'SELECT date_trunc(\'month\', created_at) AS month,', '  return { ...x, y: 1 }', ''];
  for (const l of lines) for (const lang of ['js', 'sql']) {
    const text = HL(l, lang).replace(/<[^>]+>/g, '')
      .replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');
    assert.equal(text, l, lang + ': ' + l);
  }
});

test('every class the tokenizer emits has a colour in console.css', () => {
  const css = fs.readFileSync(path.join(__dirname, '../core/styles/console.css'), 'utf8');
  const emitted = new Set();
  for (const l of ["const a = f(1) // c", "SELECT a FROM t -- c", "a + b", "{x}"])
    for (const lang of ['js', 'sql']) classesOf(HL(l, lang)).forEach(c => emitted.add(c));
  for (const c of emitted)
    assert.match(css, new RegExp('\\.codeblock \\.t-' + c + '\\{'), 'no colour for .t-' + c);
});

test('a declared language names itself in the window bar', () => {
  assert.equal(HL.label('sql'), 'SQL');
  assert.equal(HL.label('ts'), 'TypeScript');
  assert.equal(HL.label('js'), 'JavaScript');
  assert.equal(HL.label('klingon'), '');
  assert.equal(HL.label(undefined), '');
});
