/* Syntax highlighting for the `code` layout.

   Written here rather than pulled in, for the reason everything else in core/ is: a render must touch
   no network and must be byte-stable, so a CDN highlighter is out and a bundled one would be 200KB of
   dependency for two languages. This is a single-pass, line-at-a-time tokenizer. Stateless by design —
   each line is highlighted on its own, which is what lets core/layouts/code.js slice a snippet to the
   family's line budget without the colouring falling apart at the cut.

   The trade that buys: a construct that spans lines is not understood. A block comment, a template
   literal or a heredoc will colour only on the lines where it opens and closes. Social snippets are
   short and flat, so this has not cost anything yet; if it ever does, the fix is a state flag carried
   between lines, not a parser.

   Eight token classes, and core/styles/console.css gives each one a colour. */
(function () {
  const esc = s => String(s == null ? '' : s).replace(/[&<>]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]));

  const set = s => new Set(s.split(' '));

  const LANGS = {
    js: {
      label: 'JavaScript', comment: '//',
      words: set('import export from default const let var function async await return yield if else'
        + ' for while do break continue new class extends super this try catch finally throw typeof'
        + ' instanceof of in delete void static get set null undefined true false'),
    },
    ts: { label: 'TypeScript', comment: '//', alias: 'js' },
    jsx: { label: 'JavaScript', comment: '//', alias: 'js' },
    sql: {
      label: 'SQL', comment: '--', fold: true,
      words: set('select from where group by order as and or not join left right inner outer full on'
        + ' using limit offset insert into values update set delete create alter drop table index view'
        + ' with having distinct case when then else end asc desc union all is null between like exists'
        + ' primary key foreign references default explain analyze'),
    },
    py: {
      label: 'Python', comment: '#',
      words: set('import from as def class return if elif else for while in not and or is with try'
        + ' except finally raise lambda pass break continue global None True False self async await yield'),
    },
    sh: { label: 'Shell', comment: '#', words: set('if then else fi for do done while case esac export echo cd') },
  };

  function langOf(name) {
    const key = String(name || '').toLowerCase();
    const def = LANGS[key];
    if (!def) return null;
    return def.alias ? Object.assign({}, LANGS[def.alias], { label: def.label }) : def;
  }

  /* Ordered rules. First match wins, so comment beats string beats number beats word. */
  function tokens(line, lang) {
    const out = [];
    let i = 0;
    while (i < line.length) {
      const rest = line.slice(i), take = (cls, text) => { out.push([cls, text]); i += text.length; };
      let m;
      if ((m = /^[ \t]+/.exec(rest))) { take('', m[0]); continue; }
      if (rest.startsWith(lang.comment)) { take('c', rest); continue; }
      /* An unterminated quote still colours to end of line: a snippet may be cut mid-string. */
      if ((m = /^(['"`])(?:\\.|(?!\1)[^\\])*(\1|$)/.exec(rest))) { take('s', m[0]); continue; }
      if ((m = /^\d[\d_,]*(?:\.\d+)?/.exec(rest))) { take('n', m[0]); continue; }
      if ((m = /^[A-Za-z_$][\w$]*/.exec(rest))) {
        const w = m[0], after = rest.slice(w.length);
        const probe = lang.fold ? w.toLowerCase() : w;
        /* A name immediately before `(` is being called, whatever it is called. */
        if (lang.words.has(probe)) take('k', w);
        else if (/^\s*\(/.test(after)) take('f', w);
        else take('v', w);
        continue;
      }
      if ((m = /^[{}()[\];,.:]/.exec(rest))) { take('p', m[0]); continue; }
      if ((m = /^[+\-*/%=<>!&|?~^]+/.exec(rest))) { take('o', m[0]); continue; }
      take('v', rest[0]);
    }
    return out;
  }

  /* One line in, HTML out. An unknown language returns escaped text, so `lang` is optional and a
     snippet of config or log output is never mangled by rules written for a real language. */
  function highlight(line, name) {
    const lang = langOf(name);
    if (!lang) return esc(line);
    return tokens(line, lang)
      .map(([cls, text]) => (cls ? '<span class="t-' + cls + '">' + esc(text) + '</span>' : esc(text)))
      .join('');
  }

  const label = name => { const l = langOf(name); return l ? l.label : ''; };

  window.HL = highlight;
  window.HL.label = label;
  window.HL.langs = LANGS;
})();
