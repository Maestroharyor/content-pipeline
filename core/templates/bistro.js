/* bistro: the dark restaurant look (core/styles/bistro.css), built for projects/reverse-proxy-lb-gateway (revision 2,
   replacing the light floor plan the user turned down: "use dark theme", "improve the illustration", "arrows and flips").
   The video explains a reverse proxy, a load balancer and an API gateway with a restaurant, so the story is drawn as an
   illustrated cutaway of that restaurant (street, door, host stand, dining room, order counter, kitchen; later a food hall
   with counters) on a deep night ground. Requests are glowing packets that travel visible paths with arrowheads; a thing
   that changes role flips over (the forward proxy turns into the reverse proxy). Code and commands sit in accurate app
   windows (VS Code Dark Modern, macOS Terminal, Chrome, the AWS console).

   The scene engine is core/templates/cafe.js (items entering on spoken words, moves, swaps, states, counters, edges). This
   template prepares its own kinds into cafe `html` items, then animates what cafe does not know: typing in the editor and
   terminal, packets walking paths, flips, lit parts of an illustration, and the over-the-face overlay.

   data: cafe's {eyebrow, accent, h1, w?, h?, items, edges?, sub?} plus over?
   bistro kinds (item.k):
     svg    {html, lit?: [{b, part, until?}]}       an illustration; parts are elements with data-part="name", lit on beats
     flip   {front, back, b2 (the flip beat)}         a card that turns over on b2 and shows its back
     packet {walk: {b, pts: [[x, y], …], d?, stay?}, label?}   a glowing request travelling a path
     vsc    {file, lang, lines, files?, tabs? (other open files, inactive tabs), title?, pre?, keep?, blocks?, hl?, edits?, fs?, start?, ln?, crumb? (folders between the project and the file in the breadcrumb, e.g. ['.github', 'workflows'])}
            the font fits the longest line to the code column (never clipped): it steps down from fs (22) to a floor
            of 15 px, and a file that still does not fit throws, so it is reformatted (house rule)
            VS Code Dark Modern's vertical scrollbar sits on the code area's right edge (ci-cd-pipeline preview 2: "Always add
            scrollbars where needed"): the overview ruler's border always, the 14 px thumb (#79797966) whenever the file is
            taller than the view or the view does not start at line 1; thumb = visible / total rows, its top = first visible
            row / total, following the live scroll (typing included). total? = the whole file's line count when `lines` is
            an excerpt (default start - 1 + lines.length; rows not typed yet do not count). A caret marker rides the ruler.
            The status bar's "Ln, Col" follows the caret: the row typing, then the last typed row (its real line, start
            included). `ln` is where the caret rests before the first key (default: the last line, or holdRow's end).
            holdRow? (a real line): until the first key the view stays where the previous scene left it (that line near the
            bottom, as the follow scroll puts it), then glides to the typing. above? (a real line): while rows type the view
            never scrolls past that line unless the caret needs it (the end of the previous job stays in view).
            tags?: [{row (a real line), text, b?, d?, cls? ('on' = the lit teal pill)}]: a "← Job 2 of 4" pill beside the
            line, popping in on b (+ d s); without b it is there from the start.
            create: {b, name, dir?, folder?, cps?} or a list of them, plus from?: {file, lines, lang?, ln?}
              VS Code's New File / New Folder flow in the explorer (ci-cd-pipeline review 1: "it looks real like we create a
              new file, type it ... not just that it just appears"). The rows it makes are already in `files` (dir/name
              resolved by depth); they stay hidden until the entry's Enter. On b: the pointer clicks New File (New Folder
              when folder: true) in the PAYMENTS-API header's hover actions (click in window.GL_CLICKS), the parent folder
              (dir) is selected and expands, an inline name box with VS Code's blue focus border opens in the tree at the
              right depth, `name` types into it key by key (window.PL_TYPED, so the sfx clicks; `name` may hold a path:
              '.github/workflows' makes both folders), the icon follows the typed text (blank file until the extension
              matches a Material icon), then Enter: the rows appear, and for a file a tab opens beside `from`'s (inactive),
              the breadcrumb, status bar and code area switch to the new file (`file`/`lines`), empty at line 1 with a
              blinking caret. `blocks` then type `lines` on their own beats; without blocks the file stays empty. `from` is
              the file open before (no `from`: an empty editor group). Entries run in beat order; cps (default 14) climbs
              to 30 to finish before the next entry.
     term  {title?, lines (`$ ` = a command typed at the prompt; the rest print after it), type: {b}}
     chrome {url, title?, html (the page), fav?}
     aws    {spec (awsConsole), s?}
   split: true   inside a split reveal the slide sits in the right two thirds beside the face (dual-render's split window)
   over: {rows?: [{html, icon?, logo?, b?, cls?}], eyebrow?, h1?, term?}   inside an `over` reveal the slide's own content hides
     and the left of the frame darkens under a gradient; the heading sits top-left and every row is its own line with
     its own entrance (projects/backend-one-click's overlay; never a card on the face).
     over.term = a term item's {lines, type? | blocks?, cps?, prompt?, h?}: a small Terminal under the rows that types on the
     same beats as the deck's (undo-git review 2: the key clicks played over the face with nothing typing on screen). */
(function () {
  const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  // a neutral made-up user (house rule: no real names on screen); PROJECT.prompt overrides it per video
  const PROMPT = (window.PROJECT && PROJECT.prompt) || 'josh@MacBook-Pro ~ % ';

  /* ---------- syntax colouring, VS Code Dark+ ---------- */
  function hlConf(line, caddy) {
    const out = []; let i = 0, first = true;
    const push = (cls, s) => out.push(cls ? `<span class="${cls}">${esc(s)}</span>` : esc(s));
    while (i < line.length) {
      const r = line.slice(i); let m;
      if ((m = /^\s+/.exec(r))) { push('', m[0]); i += m[0].length; continue; }
      if ((m = /^#.*/.exec(r))) { push('c', m[0]); i += m[0].length; continue; }
      if ((m = /^("[^"]*"|'[^']*')/.exec(r))) { push('s', m[0]); i += m[0].length; first = false; continue; }
      if ((m = /^\$[\w]+/.exec(r))) { push('v', m[0]); i += m[0].length; first = false; continue; }
      if ((m = /^[{};]/.exec(r))) { push('pu', m[0]); i += 1; first = true; continue; }
      if ((m = /^[^\s{};]+/.exec(r))) {
        const w = m[0];
        if (first) push(caddy && /\./.test(w) ? 's' : 'k', w);
        else if (/^(https?:\/\/|\/|:\d|\d+\.\d+\.\d+\.\d+|[\w-]+\.(com|local|example)\b)/.test(w)) push('s', w);
        else if (/^\d[\w/.]*$/.test(w)) push('n', w);
        else if (/=/.test(w)) { const k = w.indexOf('='); push('at', w.slice(0, k)); push('', '='); push(/^\d/.test(w.slice(k + 1)) ? 'n' : 's', w.slice(k + 1)); }
        else if (/^(on|off|ssl|internal|round_robin|random|least_conn|ip_hash|two)$/.test(w)) push('kc', w);
        else push('', w);
        i += w.length; first = false; continue;
      }
      push('', r[0]); i++;
    }
    return out.join('');
  }
  function hlSh(line) {
    return esc(line).replace(/(^|\s)(-{1,2}[\w-]+)/g, '$1<span class="k">$2</span>').replace(/(https?:\/\/[^\s<]+)/g, '<span class="s">$1</span>')
      .replace(/^(\w[\w-]*)/, '<span class="fn">$1</span>');
  }
  /* SQL in VS Code Dark+ colours (postgres-for-everything: .sql files fell back to the JS tokenizer): keywords blue,
     strings orange, numbers green, -- comments green, function calls yellow, $1 parameters light blue */
  const SQLK = /^(select|from|where|and|or|not|in|is|null|order|by|group|having|limit|offset|insert|into|values|update|set|delete|create|table|index|on|using|as|begin|commit|rollback|for|skip|locked|nowait|join|left|right|inner|outer|desc|asc|distinct|case|when|then|else|end|with|returning|unlogged|materialized|view|refresh|partition|of|range|primary|key|references|default|listen|notify|explain|analyze|extension|if|exists|true|false|text|jsonb|json|int|integer|bigint|numeric|date|timestamptz|vector|serial)$/i;
  function hlSql(line) {
    const out = []; let i = 0;
    const push = (cls, t) => out.push(cls ? `<span class="${cls}">${esc(t)}</span>` : esc(t));
    while (i < line.length) {
      const r = line.slice(i); let m;
      if ((m = /^--.*/.exec(r))) { push('c', m[0]); i += m[0].length; continue; }
      if ((m = /^\$\$[\s\S]*?(\$\$|$)/.exec(r))) { push('s', m[0]); i += m[0].length; continue; }
      if ((m = /^'(?:[^']|'')*'?/.exec(r))) { push('s', m[0]); i += m[0].length; continue; }
      if ((m = /^\$\d+/.exec(r))) { push('v', m[0]); i += m[0].length; continue; }
      if ((m = /^\d+(\.\d+)?/.exec(r))) { push('n', m[0]); i += m[0].length; continue; }
      if ((m = /^[A-Za-z_][\w.]*/.exec(r))) {
        const w = m[0], call = /^\s*\(/.test(line.slice(i + w.length));
        push(SQLK.test(w) ? 'k' : call ? 'fn' : '', w); i += w.length; continue;
      }
      push('', r[0]); i++;
    }
    return out.join('');
  }
  /* Dockerfile and YAML in VS Code Dark+ (docker-vs-kubernetes: both fell back to the JS tokenizer and the status bar said
     JavaScript): a Dockerfile instruction blue, strings orange, numbers green, # comments green; a YAML key blue, its scalar
     value orange (Dark+ colours plain YAML scalars as strings), numbers green, `- ` list dashes plain */
  function hlDocker(line) {
    const m = /^(\s*)([A-Z]+)(\b.*)$/.exec(line);
    if (/^\s*#/.test(line)) return `<span class="c">${esc(line)}</span>`;
    if (!m) return esc(line);
    const rest = esc(m[3]).replace(/(&quot;|")([^"]*?)("|&quot;)/g, '<span class="s">"$2"</span>').replace(/(^|\s)(\d+)(?=\s|$)/g, '$1<span class="n">$2</span>');
    return esc(m[1]) + `<span class="k">${m[2]}</span>` + rest;
  }
  function hlYaml(line) {
    if (/^\s*#/.test(line)) return `<span class="c">${esc(line)}</span>`;
    const m = /^(\s*(?:- )?)([\w.-]+)(:)(\s*)(.*)$/.exec(line);
    const val = v => !v ? '' : /^-?\d+(\.\d+)?$/.test(v) ? `<span class="n">${esc(v)}</span>` : /^(true|false|null)$/.test(v) ? `<span class="k">${esc(v)}</span>` : `<span class="s">${esc(v)}</span>`;
    if (m) return esc(m[1]) + `<span class="k">${esc(m[2])}</span>${m[3]}${m[4]}` + val(m[5]);
    const d = /^(\s*- )(.*)$/.exec(line);
    return d ? esc(d[1]) + val(d[2]) : esc(line);
  }
  function hl(line, lang) {
    if (lang === 'txt' || lang === 'dockerignore' || lang === 'env' || lang === 'ignore') return esc(line);   // plain text: no colouring
    if (lang === 'docker') return hlDocker(line);
    if (lang === 'yaml') return hlYaml(line);
    if (lang === 'sql') return hlSql(line);
    if (lang === 'nginx') return hlConf(line, false);
    if (lang === 'caddy') return hlConf(line, true);
    if (lang === 'sh') return hlSh(line);
    return typeof rlHl === 'function' ? rlHl(line, lang === 'ts' ? 'ts' : 'js') : esc(line);
  }
  const LANG = { json: 'JSON', asm: 'Assembly', c: 'C', make: 'Makefile', docker: 'Dockerfile', yaml: 'YAML', sql: 'SQL', js: 'JavaScript', ts: 'TypeScript', nginx: 'Nginx', caddy: 'Caddyfile', sh: 'Shell Script', txt: 'Plain Text', dockerignore: 'Plain Text', env: 'Plain Text', ignore: 'Ignore' };
  const FI = { docker: ['#2496ED', '◆'], yaml: ['#CB171E', '!'], js: ['#F7DF1E', 'JS'], ts: ['#3178C6', 'TS'], nginx: ['#3CB44A', 'N'], caddy: ['#1F88C0', 'C'], sh: ['#89E051', '$'], json: ['#CBCB41', '{}'], md: ['#519ABA', 'M'] };
  const ext = f => /(^|\/)\.dockerignore$/.test(f) ? 'dockerignore' : /(^|\/)\.env(\..*)?$/.test(f) ? 'env' : /(^|\/)\.gitignore$/.test(f) ? 'ignore' : /\.txt$/.test(f) ? 'txt' : /(^|[./])Dockerfile$/.test(f) ? 'docker' : /\.ya?ml$/.test(f) ? 'yaml' : /\.js$/.test(f) ? 'js' : /\.ts$/.test(f) ? 'ts' : /\.conf$/.test(f) ? 'nginx' : /Caddyfile/.test(f) ? 'caddy' : /\.json$/.test(f) ? 'json' : /\.md$/.test(f) ? 'md' : /\.sh$/.test(f) ? 'sh' : /\.css$/.test(f) ? 'css' : /\.sql$/.test(f) ? 'sql' : /\.(s|asm)$/i.test(f) ? 'asm' : /\.[ch]$/.test(f) ? 'c' : /(^|\/)Makefile$/.test(f) ? 'make' : '';
  /* file icons from Material Icon Theme (material-extensions/vscode-material-icon-theme @ced21b9, MIT; assets/SOURCES.md),
     the icon pack most VS Code setups show (undo-git review 5: "CSS icon is wrong … use material icons for ts, css, md
     etc everywhere"). Inline, so a frame never waits on an image load. A type without one keeps the letter glyph (FI). */
  const MI = {
    docker: '<svg viewBox="0 0 24 24"><path fill="#0288d1" d="M21.81 10.25c-.06-.04-.56-.43-1.64-.43-.28 0-.56.03-.84.08-.21-1.4-1.38-2.11-1.43-2.14l-.29-.17-.18.27c-.24.36-.43.77-.51 1.19-.2.8-.08 1.56.33 2.21-.49.28-1.29.35-1.46.35H2.62c-.34 0-.62.28-.62.63 0 1.15.18 2.3.58 3.38.45 1.19 1.13 2.07 2 2.61.98.6 2.59.94 4.42.94.79 0 1.61-.07 2.42-.22 1.12-.2 2.2-.59 3.19-1.16A8.3 8.3 0 0 0 16.78 16c1.05-1.17 1.67-2.5 2.12-3.65h.19c1.14 0 1.85-.46 2.24-.85.26-.24.45-.53.59-.87l.08-.24zm-17.96.99h1.76c.08 0 .16-.07.16-.16V9.5c0-.08-.07-.16-.16-.16H3.85c-.09 0-.16.07-.16.16v1.58c.01.09.07.16.16.16m2.43 0h1.76c.08 0 .16-.07.16-.16V9.5c0-.08-.07-.16-.16-.16H6.28c-.09 0-.16.07-.16.16v1.58c.01.09.07.16.16.16m2.47 0h1.75c.1 0 .17-.07.17-.16V9.5c0-.08-.06-.16-.17-.16H8.75c-.08 0-.15.07-.15.16v1.58c0 .09.06.16.15.16m2.44 0h1.77c.08 0 .15-.07.15-.16V9.5c0-.08-.06-.16-.15-.16h-1.77c-.08 0-.15.07-.15.16v1.58c0 .09.07.16.15.16M6.28 9h1.76c.08 0 .16-.09.16-.18V7.25c0-.09-.07-.16-.16-.16H6.28c-.09 0-.16.06-.16.16v1.57c.01.09.07.18.16.18m2.47 0h1.75c.1 0 .17-.09.17-.18V7.25c0-.09-.06-.16-.17-.16H8.75c-.08 0-.15.06-.15.16v1.57c0 .09.06.18.15.18m2.44 0h1.77c.08 0 .15-.09.15-.18V7.25c0-.09-.07-.16-.15-.16h-1.77c-.08 0-.15.06-.15.16v1.57c0 .09.07.18.15.18m0-2.28h1.77c.08 0 .15-.07.15-.16V5c0-.1-.07-.17-.15-.17h-1.77c-.08 0-.15.06-.15.17v1.56c0 .08.07.16.15.16m2.46 4.52h1.76c.09 0 .16-.07.16-.16V9.5c0-.08-.07-.16-.16-.16h-1.76c-.08 0-.15.07-.15.16v1.58c0 .09.07.16.15.16"/></svg>',
    yaml: '<svg viewBox="0 0 24 24"><path fill="#ff5252" d="M13 9h5.5L13 3.5zM6 2h8l6 6v12c0 1.1-.9 2-2 2H6c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2m12 16v-2H9v2zm-4-4v-2H6v2z"/></svg>',
    ts: '<svg viewBox="0 0 16 16"><path fill="#0288d1" d="M2 2v12h12V2zm4 6h3v1H8v4H7V9H6zm5 0h2v1h-2v1h1a1.003 1.003 0 0 1 1 1v1a1.003 1.003 0 0 1-1 1h-2v-1h2v-1h-1a1.003 1.003 0 0 1-1-1V9a1.003 1.003 0 0 1 1-1"/></svg>',
    js: '<svg viewBox="0 0 16 16"><path fill="#ffca28" d="M2 2v12h12V2zm6 6h1v4a1.003 1.003 0 0 1-1 1H7a1.003 1.003 0 0 1-1-1v-1h1v1h1zm3 0h2v1h-2v1h1a1.003 1.003 0 0 1 1 1v1a1.003 1.003 0 0 1-1 1h-2v-1h2v-1h-1a1.003 1.003 0 0 1-1-1V9a1.003 1.003 0 0 1 1-1"/></svg>',
    css: '<svg viewBox="0 0 32 32"><path fill="#7e57c2" d="M20 18h-2v-2h-2v2c0 .193 0 .703 1.254 1.033A3.345 3.345 0 0 1 20 22h2v2h2v-2c0-.388-.562-.851-1.254-1.034C20.356 20.34 20 18.84 20 18m-3.254 2.966C14.356 20.34 14 18.84 14 18h-2v-2h-2v8h2v-2h4v2h2v-2c0-.388-.562-.851-1.254-1.034"/><path fill="#7e57c2" d="M24 4H4v20a4 4 0 0 0 4 4h16.16A3.84 3.84 0 0 0 28 24.16V8a4 4 0 0 0-4-4m2 14h-2v-2h-2v2c0 .193 0 .703 1.254 1.033A3.345 3.345 0 0 1 26 22v2a2 2 0 0 1-2 2h-2a2 2 0 0 1-2-2 2 2 0 0 1-2 2h-2a2 2 0 0 1-2-2 2 2 0 0 1-2 2h-2a2 2 0 0 1-2-2v-8a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2 2 2 0 0 1 2-2h2a2 2 0 0 1 2 2 2 2 0 0 1 2-2h2a2 2 0 0 1 2 2Z"/></svg>',
    md: '<svg viewBox="0 0 32 32"><path fill="#42a5f5" d="m14 10-4 3.5L6 10H4v12h4v-6l2 2 2-2v6h4V10zm12 6v-6h-4v6h-4l6 8 6-8z"/></svg>',
    json: '<svg viewBox="0 -960 960 960"><path fill="#f9a825" d="M560-160v-80h120q17 0 28.5-11.5T720-280v-80q0-38 22-69t58-44v-14q-36-13-58-44t-22-69v-80q0-17-11.5-28.5T680-720H560v-80h120q50 0 85 35t35 85v80q0 17 11.5 28.5T840-560h40v160h-40q-17 0-28.5 11.5T800-360v80q0 50-35 85t-85 35zm-280 0q-50 0-85-35t-35-85v-80q0-17-11.5-28.5T120-400H80v-160h40q17 0 28.5-11.5T160-600v-80q0-50 35-85t85-35h120v80H280q-17 0-28.5 11.5T240-680v80q0 38-22 69t-58 44v14q36 13 58 44t22 69v80q0 17 11.5 28.5T280-240h120v80z"/></svg>',
    sh: '<svg viewBox="0 0 16 16"><path fill="#ff7043" d="M2 2a1 1 0 0 0-1 1v10c0 .554.446 1 1 1h12c.554 0 1-.446 1-1V3a1 1 0 0 0-1-1zm0 3h12v8H2zm1 2 2 2-2 2 1 1 3-3-3-3zm5 3.5V12h5v-1.5z"/></svg>',
    nginx: '<svg viewBox="0 0 32 32"><path fill="#43a047" d="M16 0 2 8v16l14 8 14-8V8Zm8 23a1 1 0 0 1-1 1h-2.52a1 1 0 0 1-.78-.375L12 14v9a1 1 0 0 1-1 1H9a1 1 0 0 1-1-1V9a1 1 0 0 1 1-1h2.52a1 1 0 0 1 .78.375L20 18V9a1 1 0 0 1 1-1h2a1 1 0 0 1 1 1Z"/></svg>',
  };
  /* a file type with neither a Material icon nor a letter glyph (hosts, a bare config file) gets Material's plain file icon,
     as VS Code shows it; it used to fall back to a "≡" glyph that read as a stray character (localhost review 6) */
  const MFILE = '<svg viewBox="0 0 24 24"><path fill="#90a4ae" d="M13 9h5.5L13 3.5zM6 2h8l6 6v12a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V4c0-1.11.89-2 2-2m5 2H6v16h12v-9h-7z"/></svg>';
  const ficon = f => { const df = ` data-file="${esc(String(f).split("/").pop())}"`, m = MNAME(f) || MATF(f) || MI[ext(f)]; if (m) return `<i class="fi mi"${df}>${m}</i>`; const e = FI[ext(f)]; if (!e) return `<i class="fi mi" data-generic="1"${df}>${MFILE}</i>`; return `<i class="fi"${df} style="color:${e[0]}">${e[1]}</i>`; };
  // .s / .asm, .c / .h and Makefile (race-conditions review 2: "always show icons for every file type"; .s showed a blank page)
  MI.asm = '<svg viewBox="0 0 16 16"><path fill="#ff6e40" d="M2 1a1 1 0 0 0-1 1v12a1 1 0 0 0 1 1h2v-1H2V2h2V1Zm10 0v1h2v12h-2v1h2a1 1 0 0 0 1-1V2a1 1 0 0 0-1-1ZM6 3c0 1 0 1-1 1v1h1v2h1V3Zm3 0a1 1 0 0 0-1 1v2a1 1 0 0 0 1 1h1a1 1 0 0 0 1-1V4a1 1 0 0 0-1-1Zm0 1h1v2H9ZM6 9a1 1 0 0 0-1 1v2a1 1 0 0 0 1 1h1a1 1 0 0 0 1-1v-2a1 1 0 0 0-1-1Zm4 0c0 1 0 1-1 1v1h1v2h1V9Zm-4 1h1v2H6Z"/></svg>';
  MI.c = '<svg viewBox="0 0 32 32"><path fill="#0288d1" d="M19.563 22A5.57 5.57 0 0 1 14 16.437v-2.873A5.57 5.57 0 0 1 19.563 8H24V2h-4.437A11.563 11.563 0 0 0 8 13.563v2.873A11.564 11.564 0 0 0 19.563 28H24v-6Z"/></svg>';
  MI.make = '<svg viewBox="0 0 32 32"><path fill="#ef5350" d="m29.5 24.02-1.6-.92a4.4 4.4 0 0 0 .09-.9A1.3 1.3 0 0 0 28 22a5.6 5.6 0 0 0-.1-1.1l1.6-.92a.493.493 0 0 0 .18-.68l-1.5-2.6a.45.45 0 0 0-.18-.18V6.01a2.006 2.006 0 0 0-2-2H4a2.006 2.006 0 0 0-2 2V22a2.006 2.006 0 0 0 2 2h10.53l-.03.02a.493.493 0 0 0-.18.68l1.5 2.6a.493.493 0 0 0 .68.18l1.6-.92a5.9 5.9 0 0 0 1.9 1.09v1.85a.495.495 0 0 0 .5.5h3a.495.495 0 0 0 .5-.5v-1.85a5.9 5.9 0 0 0 1.9-1.09l1.6.92a.493.493 0 0 0 .68-.18l1.5-2.6a.493.493 0 0 0-.18-.68M24 22.01a1.99 1.99 0 0 1-.88 1.65l-.18.11a2.04 2.04 0 0 1-1.88 0l-.18-.11a1.99 1.99 0 0 1-.88-1.65V22a2 2 0 0 1 .88-1.66l.18-.11a2.04 2.04 0 0 1 1.88 0l.18.11A2 2 0 0 1 24 22Zm2-4.63-.1.06a5.9 5.9 0 0 0-1.9-1.09V14.5a.495.495 0 0 0-.5-.5h-3a.495.495 0 0 0-.5.5v1.85a5.9 5.9 0 0 0-1.9 1.09l-1.6-.92a.493.493 0 0 0-.68.18l-1.5 2.6a.493.493 0 0 0 .18.68l1.6.92A5.6 5.6 0 0 0 16 22v.01L4 22V10.01h22Z"/></svg>';
  // .sql: Material's "database" icon (its fileIcons.ts maps sql → database; database-indexes review 3: "all sql files should have sql material icon")
  MI.sql = '<svg viewBox="0 0 32 32"><path fill="#ffca28" d="M16 24c-5.525 0-10-.9-10-2v4c0 1.1 4.475 2 10 2s10-.9 10-2v-4c0 1.1-4.475 2-10 2m0-8c-5.525 0-10-.9-10-2v4c0 1.1 4.475 2 10 2s10-.9 10-2v-4c0 1.1-4.475 2-10 2m0-12C10.477 4 6 4.895 6 6v4c0 1.1 4.475 2 10 2s10-.9 10-2V6c0-1.105-4.477-2-10-2"/></svg>';
  // .tsx: Material's react_ts icon (fileIcons.ts maps tsx → react_ts; sql-injection-xss ReviewCard.tsx)
  MI.tsx = '<svg viewBox="0 0 32 32"><path fill="#0288d1" d="M16 12c7.444 0 12 2.59 12 4s-4.556 4-12 4-12-2.59-12-4 4.556-4 12-4m0-2c-7.732 0-14 2.686-14 6s6.268 6 14 6 14-2.686 14-6-6.268-6-14-6"/><path fill="#0288d1" d="M16 14a2 2 0 1 0 2 2 2 2 0 0 0-2-2"/><path fill="#0288d1" d="M10.458 5.507c2.017 0 5.937 3.177 9.006 8.493 3.722 6.447 3.757 11.687 2.536 12.392a.9.9 0 0 1-.457.1c-2.017 0-5.938-3.176-9.007-8.492C8.814 11.553 8.779 6.313 10 5.608a.9.9 0 0 1 .458-.1m-.001-2A2.87 2.87 0 0 0 9 3.875C6.13 5.532 6.938 12.304 10.804 19c3.284 5.69 7.72 9.493 10.74 9.493A2.87 2.87 0 0 0 23 28.124c2.87-1.656 2.062-8.428-1.804-15.124-3.284-5.69-7.72-9.493-10.74-9.493Z"/><path fill="#0288d1" d="M21.543 5.507a.9.9 0 0 1 .457.1c1.221.706 1.186 5.946-2.536 12.393-3.07 5.316-6.99 8.493-9.007 8.493a.9.9 0 0 1-.457-.1C8.779 25.686 8.814 20.446 12.536 14c3.07-5.316 6.99-8.493 9.007-8.493m0-2c-3.02 0-7.455 3.804-10.74 9.493C6.939 19.696 6.13 26.468 9 28.124a2.87 2.87 0 0 0 1.457.369c3.02 0 7.455-3.804 10.74-9.493C25.061 12.304 25.87 5.532 23 3.876a2.87 2.87 0 0 0-1.457-.369"/></svg>';
  /* dotfiles as Material Icon Theme 5.38 draws them (fileExtensions dockerignore → docker, env → tune; languageIds ignore → git);
     stock VS Code has no language for .dockerignore or .env, so the status bar says Plain Text (docker-image-size preview 2) */
  MI.dockerignore = MI.docker;
  MI.env = '<svg viewBox="0 0 32 32"><path fill="#fbc02d" d="M12 10h10v2H12z"/><path fill="#fbc02d" d="M16 4h2v8h-2zm4 18h10v2H20zm4 2h2v4h-2zm0-20h2v14h-2zM2 18h10v2H2z"/><path fill="#fbc02d" d="M6 18h2v10H6zM6 4h2v10H6zm10 12h2v12h-2z"/></svg>';
  MI.ignore = '<svg viewBox="0 0 32 32"><path fill="#e64a19" d="M13.172 2.828 11.78 4.22l1.91 1.91 2 2A2.986 2.986 0 0 1 20 10.81a3.25 3.25 0 0 1-.31 1.31l2.06 2a2.68 2.68 0 0 1 3.37.57 2.86 2.86 0 0 1 .88 2.117 3.02 3.02 0 0 1-.856 2.109A2.9 2.9 0 0 1 23 19.81a2.93 2.93 0 0 1-2.13-.87 2.694 2.694 0 0 1-.56-3.38l-2-2.06a3 3 0 0 1-.31.12V20a3 3 0 0 1 1.44 1.09 2.92 2.92 0 0 1 .56 1.72 2.88 2.88 0 0 1-.878 2.128 2.98 2.98 0 0 1-2.048.871 2.981 2.981 0 0 1-2.514-4.719A3 3 0 0 1 16 20v-6.38a2.96 2.96 0 0 1-1.44-1.09 2.9 2.9 0 0 1-.56-1.72 2.9 2.9 0 0 1 .31-1.31l-3.9-3.9-7.579 7.572a4 4 0 0 0-.001 5.658l10.342 10.342a4 4 0 0 0 5.656 0l10.344-10.344a4 4 0 0 0 0-5.656L18.828 2.828a4 4 0 0 0-5.656 0"/></svg>';
  MI.mjs = MI.cjs = MI.js;   // Material Icon Theme gives ES / CommonJS modules the same JS icon (sessions-vs-jwt review 4)
  /* file names Material Icon Theme gives their own icon (fileIcons.ts @6a3f046: nodejs = package.json, package-lock.json; tsconfig =
     tsconfig*.json; docker = docker-compose.yml/.yaml as an extension). ci-cd-pipeline preview 2: "Icons are wrong" */
  MI.nodejs = '<svg viewBox="0 0 32 32"><path fill="#8bc34a" d="M16 20.003v2h4a2 2 0 0 0 2-2v-2a2 2 0 0 0-2-2h-2v-2h4v-2h-4a2 2 0 0 0-2 2v2a2 2 0 0 0 2 2h2v2Z"/><path fill="#8bc34a" d="m16 3.003-12 7v14l4 2h6v-13.5a.5.5 0 0 0-.5-.5h-1a.5.5 0 0 0-.5.5v11.5H8l-2-1.034V11.15l10-5.833 10 5.833v11.703l-10 5.833-1.745-1.022L13 29.253l3 1.75 12-7v-14Z"/></svg>';
  MI.tsconfig = '<svg viewBox="0 0 32 32"><path fill="#757575" d="M15 2H6a2.006 2.006 0 0 0-2 2v22a2.006 2.006 0 0 0 2 2h6v-4H6v-2h6v-2H6v-2h6v-2H6v-2h6v-2h2V4l8 8h2v-1Z"/><path fill="#0288d1" d="M12 12v18h18V12Zm8 6h-2v8h-2v-8h-2v-2h6Zm8 0h-4v2h2a2.006 2.006 0 0 1 2 2v2a2.006 2.006 0 0 1-2 2h-4v-2h4v-2h-2a2.006 2.006 0 0 1-2-2v-2a2.006 2.006 0 0 1 2-2h4Z"/></svg>';
  /* the full Material Icon Theme map (core/icons/material-files.js, scripts/fetch-file-icons.js): every type VS Code shows an
     icon for gets it (laravel-rust-go preview 1: a .rs tab showed the blank page). MI and the FI glyphs stay as fallbacks. */
  const MATF = f => (window.MATERIAL_FILES && window.MATERIAL_FILES.icon(f)) || null;
  function MNAME(f) { const b = String(f).split('/').pop().toLowerCase();
    return /^package(-lock)?\.json$/.test(b) ? MI.nodejs : /^tsconfig.*\.json$/.test(b) ? MI.tsconfig : /docker-compose\.ya?ml$/.test(b) ? MI.docker : null; }
  window.BS_FILE_ICON = f => MNAME(f) || MATF(f) || MI[ext(f)] || null;   // gitgraph's file chips draw the same icon
  /* folders in a nested explorer (race-conditions review 1: "use a production grade folder structure"): Material Icon
     Theme's default folder / folder-open shapes, tinted the way its named folders are (src green, tests teal, prisma
     indigo, the rest grey) */
  const FOLD = { src: '#4caf50', test: '#00bfa5', tests: '#00bfa5', prisma: '#5c6bc0', docker: '#03a9f4', config: '#03a9f4', modules: '#ff7043', lib: '#c0ca33', common: '#ffb300' };
  /* ci-cd-pipeline preview 2 ("Icons are wrong"): Material Icon Theme's current folder shapes (main @6a3f046: folderGenerator.ts
     folder / folder-open paths, generateOpenFolderIcons.ts for the open variants of named icons) and the named icons with
     their motives (icons/folder-src, folder-test, folder-github, folder-gh-workflows .svg; folderIcons.ts maps src, test(s),
     github, github/workflows; assets/SOURCES.md). Other named folders keep the default shape in their colour. */
  const FSHUT = 'm6.922 3.768-.644-.536A1 1 0 0 0 5.638 3H2a1 1 0 0 0-1 1v8a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V5a1 1 0 0 0-1-1H7.562a1 1 0 0 1-.64-.232';
  const FOPEN = 'M14.483 6H4.721a1 1 0 0 0-.949.684L2 12V5h12a1 1 0 0 0-1-1H7.562a1 1 0 0 1-.64-.232l-.644-.536A1 1 0 0 0 5.638 3H2a1 1 0 0 0-1 1v8a1 1 0 0 0 1 1h11l2.403-5.606A1 1 0 0 0 14.483 6';
  const FMOT = {
    src: ['#4caf50', '#c8e6c9', 'M9.225 15a.5.5 0 0 1-.12-.014.57.568 0 0 1-.414-.661l1.549-7.872a.566.565 0 0 1 .254-.372.53.53 0 0 1 .4-.067.57.57 0 0 1 .415.662l-1.552 7.872a.56.56 0 0 1-.253.371.53.53 0 0 1-.28.081m3.105-1h-.038a.54.54 0 0 1-.382-.206.583.582 0 0 1 .057-.774l2.664-2.483-2.653-2.312a.583.582 0 0 1-.08-.772.54.54 0 0 1 .377-.218.53.53 0 0 1 .406.129l3.126 2.727a.579.578 0 0 1 .002.862l-3.114 2.904a.536.535 0 0 1-.365.144zm-4.661 0a.536.535 0 0 1-.365-.146L4.186 10.95a.58.58 0 0 1-.005-.846l.01-.01 3.128-2.726a.516.515 0 0 1 .4-.13.54.54 0 0 1 .38.218.583.582 0 0 1-.08.773l-2.65 2.31 2.663 2.482a.579.578 0 0 1 .056.774.536.535 0 0 1-.381.206z'],
    test: ['#00bfa5', '#a7ffeb', 'M8 6v1h1v6a2 2 0 0 0 4 0V7h1V6Zm2.5 7a.5.5 0 1 1 .5-.5.5.5 0 0 1-.5.5m1-2a.5.5 0 1 1 .5-.5.5.5 0 0 1-.5.5m.5-2h-2V7h2z'],
    github: ['#546e7a', '#eceff1', 'M11.5 5A4.516 4.516 0 0 0 7 9.532a4.54 4.54 0 0 0 3.079 4.305c.225.036.296-.105.296-.226v-.766c-1.246.272-1.512-.607-1.512-.607a1.2 1.2 0 0 0-.499-.667c-.41-.28.031-.272.031-.272a.95.95 0 0 1 .689.466.963.963 0 0 0 1.31.377.98.98 0 0 1 .283-.607c-1-.114-2.047-.504-2.047-2.23a1.76 1.76 0 0 1 .463-1.228 1.63 1.63 0 0 1 .045-1.196s.377-.123 1.237.462a4.3 4.3 0 0 1 2.25 0c.86-.585 1.239-.462 1.239-.462a1.63 1.63 0 0 1 .044 1.196 1.76 1.76 0 0 1 .464 1.228c0 1.731-1.053 2.112-2.057 2.225a1.1 1.1 0 0 1 .311.839v1.242c0 .122.072.266.301.226A4.54 4.54 0 0 0 11.501 5'],
    workflows: ['#546e7a', '#eceff1', 'M12 11v1h-1a1 1 0 0 1-1-1V9h1V6H8v3h1v2a2 2 0 0 0 2 2h1v1h3v-3ZM9 8V7h1v1zm5 5h-1v-1h1z'],
  };
  FMOT.tests = FMOT.test;
  // path: the folder's path in the tree when known; `workflows` takes the GitHub icon only under .github (Material's 'github/workflows')
  const folderKey = (n, path) => { const b = String(n || '').replace(/^\./, '').toLowerCase();
    if (b === 'workflows') return path == null || /(^|\/)\.?github\/workflows$/.test(path) ? 'workflows' : '';
    return FMOT[b] ? b : ''; };
  const folderIcon = (n, open, path) => { const k = folderKey(n, path), m = k && FMOT[k], c = m ? m[0] : FOLD[n] || '#90a4ae';
    return `<i class="fi mi"><svg viewBox="0 0 16 16"><path fill="${c}" d="${open ? FOPEN : FSHUT}"/>${m ? `<path fill="${m[1]}" d="${m[2]}"/>` : ''}</svg></i>`; };
  const AB = ['M3 4.5h7l2 2h9v13H3z', 'M10.5 4a6.5 6.5 0 1 1 0 13 6.5 6.5 0 0 1 0-13zM15.3 15.3 21 21', 'M6 3v12M6 15a3 3 0 1 0 0 6 3 3 0 0 0 0-6zM18 9a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM18 9c0 5-12 3-12 6',
    'M7 4l12 8-12 8z', 'M4 4h7v7H4zM13 13h7v7h-7zM4 13h7v7H4zM15 3l5 5-5 5-5-5z'];
  const svg = d => `<svg viewBox="0 0 24 24"><path d="${d}"/></svg>`;
  const CHROME = { ab: 52, ex: 230, gut: 64, pad: 26 };

  /* the font that fits the longest line in the code column; a file that cannot fit at 15 px is reformatted, never clipped */
  function fitFont(it) {
    /* it.wrap: the editor wraps long lines (word wrap on, e.g. a phone-width VS Code in a 9:16 cut, glide.css): no line can be
       cut, so the type keeps its size */
    if (it.wrap) return it.fs || 22;
    const want = it.fs || 22, codeW = it.w - CHROME.ab - (it.files ? (it.exw || CHROME.ex) : 0) - CHROME.gut - CHROME.pad;
    const cols = it.lines.reduce((m, l) => Math.max(m, l.length), 0) + 1;
    const fs = Math.min(want, Math.floor(codeW / (cols * .6) * 10) / 10);
    if (fs < 15) throw new Error(`bistro: ${it.file} has a ${cols - 1}-column line; the ${it.w}px editor would need ${fs}px type. Reformat the file (house rule: code is never cut off)`);
    return fs;
  }
  /* status bar items that fit the window: 15 px Inter at ~8.2 px a character, 22 px gaps, 44 px remote chip, 16 px right
     padding. Lowest priority goes first (Spaces, then Ln/Col, then the problems count, then LF), the language mode never
     (docker-image-size preview 2: "Dockerfile" ran into the window's rounded corner in a narrow editor) */
  // the caret's resting place before the first key: `ln`, else holdRow's end, else the last line at column 1
  function restLn(it) {
    if (it.ln) return it.ln;
    const s = it.start || 1, h = it.holdRow, ln = h != null && it.lines[h - s];
    if (ln != null && ln !== false) return 'Ln ' + h + ', Col ' + (ln.length + 1);
    return 'Ln ' + (s + it.lines.length - 1) + ', Col 1';
  }
  // lnId: the id of the "Ln, Col" item, which the frame keeps on the caret
  function sbItems(it, lang, lnId) {
    const L = ['⎇ main', '⊗ 0 ⚠ 0'], R = [restLn(it), 'Spaces: ' + (lang === 'js' || lang === 'ts' || lang === 'yaml' || lang === 'json' ? 2 : 4), 'UTF-8', 'LF', LANG[lang] || lang];
    const keep = new Set([...L, ...R]), w = () => 44 + 40 + [...keep].reduce((a, t) => a + t.length * 8.2 + 22, 0);
    for (const d of [R[1], R[0], L[1], R[3], R[2]]) { if (w() <= it.w) break; keep.delete(d); }
    const sp = t => keep.has(t) ? (t === R[0] && lnId ? `<span id="${lnId}">` : '<span>') + t + '</span>' : '';
    return L.map(sp).join('') + '<span class="sp"></span>' + R.map(sp).join('');
  }
  function vscHtml(p, it) {
    if (it.create) return vscNewHtml(p, it);
    const lang = it.lang || ext(it.file) || 'js', fs = fitFont(it);
    const files = (it.files || [it.file]).map(f => typeof f === 'string' ? { name: f } : f), stk = [];
    const fpath = files.map(f => { const d = f.d || 0; stk.length = d; const P = stk.concat(f.name).join('/'); if (f.dir) stk[d] = f.name; return P; });
    const ex = it.files ? `<div class="ex"${it.exw ? ` style="width:${it.exw}px"` : ''}><div class="eh">EXPLORER<span style="float:right;letter-spacing:.1em">···</span></div><div class="ep">⌄ ${esc(it.title || 'shop-app').toUpperCase()}</div>` +
      files.map((f, fi) => `<div class="ef${!f.dir && f.name === it.file && (f.on !== false) ? ' on' : ''}"${f.d ? ` style="padding-left:${20 + f.d * 14}px"` : ''}>` +
        (f.dir ? `<i class="tw">${f.open === false ? '›' : '⌄'}</i>${folderIcon(f.name, f.open !== false, fpath[fi])}` : (files.some(g => g.dir) ? '<i class="tw"></i>' : '') + ficon(f.name)) +
        `<span>${esc(f.name)}</span></div>`).join('') + '</div>' : '';
    const rows = it.lines.map((ln, i) => `<div class="ln" id="${p}${it.id}-r${i + 1}"><span class="g">${i + (it.start || 1)}</span><span class="t">${hl(ln, lang)}</span>${tagsHtml(p + it.id, it, i + 1)}</div>`).join('');
    return `<div class="bs-vsc" style="--fs:${fs}px">
      <div class="vt"><span class="dots"><i></i><i></i><i></i></span><span class="nv">← →</span><div class="cc">${svg(AB[1])}${esc(it.title || 'shop-app')}</div></div>
      <div class="vm"><div class="ab">${AB.map((d, i) => `<span class="${i === 0 ? 'on' : ''}">${svg(d)}</span>`).join('')}</div>${ex}
        <div class="ea"><div class="tabs"><span class="tab on">${ficon(it.file)}<span>${esc(it.file)}</span><i class="x">×</i></span>${(it.tabs || []).map(t => `<span class="tab">${ficon(t)}<span>${esc(t)}</span></span>`).join('')}</div>
          <div class="bc"><span>${esc(it.title || 'shop-app')}</span><b>›</b>${(it.crumb || []).map(x => '<span>' + esc(x) + '</span><b>›</b>').join('')}${ficon(it.file)}<span>${esc(it.file)}</span></div>
          <div class="cd" id="${p}${it.id}-code">${rows}</div>${VSB(p + it.id)}</div></div>
      <div class="sb"><span class="rm">${svg('M8 7l-5 5 5 5M16 7l5 5-5 5')}</span>${sbItems(it, lang, p + it.id + '-lnc')}</div></div>`;
  }
  /* the scrollbar: VS Code's overview ruler (its left border) with the slider and the caret's marker in it */
  const VSB = id => `<div class="vsb" id="${id}-vsb"><i class="th"></i><i class="cu"></i></div>`;
  // the pills beside a line (tags: row = the file's real line number)
  const tagsHtml = (id, it, i) => (it.tags || []).map((g, k) => g.row - (it.start || 1) + 1 === i ? `<span class="tag ${g.cls || ''}" id="${id}-tg${k}">← ${esc(g.text)}</span>` : '').join('');

  /* ---------- the New File flow (vsc `create`) ---------- */
  /* codicons (microsoft/vscode-codicons @cb0b064, CC BY 4.0; assets/SOURCES.md): the explorer header's hover actions, the official
     src/icons new-file, new-folder, refresh, collapse-all paths (only collapse-all's square is drawn even-odd) */
  const CODI = {
    newFile: 'M5 14C4.448 14 4 13.552 4 13V3C4 2.448 4.448 2 5 2H8V4.5C8 5.328 8.672 6 9.5 6H12V6.025C12.344 6.056 12.677 6.121 13 6.213V5.414C13 5.016 12.842 4.635 12.561 4.353L9.647 1.439C9.366 1.158 8.984 1 8.586 1H5C3.895 1 3 1.895 3 3V13C3 14.105 3.895 15 5 15H7.261C7.008 14.693 6.791 14.357 6.607 14H5ZM9 2.207L11.793 5H9.5C9.224 5 9 4.776 9 4.5V2.207ZM11.5 7C9.015 7 7 9.015 7 11.5C7 13.985 9.015 16 11.5 16C13.985 16 16 13.985 16 11.5C16 9.015 13.985 7 11.5 7ZM14 12H12V14C12 14.276 11.776 14.5 11.5 14.5C11.224 14.5 11 14.276 11 14V12H9C8.724 12 8.5 11.776 8.5 11.5C8.5 11.224 8.724 11 9 11H11V9C11 8.724 11.224 8.5 11.5 8.5C11.776 8.5 12 8.724 12 9V11H14C14.276 11 14.5 11.224 14.5 11.5C14.5 11.776 14.276 12 14 12Z',
    newFolder: 'M2 4.5V6H5.58579C5.71839 6 5.84557 5.94732 5.93934 5.85355L7.29289 4.5L5.93934 3.14645C5.84557 3.05268 5.71839 3 5.58579 3H3.5C2.67157 3 2 3.67157 2 4.5ZM1 4.5C1 3.11929 2.11929 2 3.5 2H5.58579C5.98361 2 6.36514 2.15804 6.64645 2.43934L8.20711 4H12.5C13.8807 4 15 5.11929 15 6.5V7.25716C14.6929 7.00353 14.3578 6.78261 14 6.59971V6.5C14 5.67157 13.3284 5 12.5 5H8.20711L6.64645 6.56066C6.36514 6.84197 5.98361 7 5.58579 7H2V11.5C2 12.3284 2.67157 13 3.5 13H6.20703C6.30564 13.3486 6.43777 13.6832 6.59971 14H3.5C2.11929 14 1 12.8807 1 11.5V4.5ZM16 11.5C16 13.9853 13.9853 16 11.5 16C9.01472 16 7 13.9853 7 11.5C7 9.01472 9.01472 7 11.5 7C13.9853 7 16 9.01472 16 11.5ZM12 9C12 8.72386 11.7761 8.5 11.5 8.5C11.2239 8.5 11 8.72386 11 9V11H9C8.72386 11 8.5 11.2239 8.5 11.5C8.5 11.7761 8.72386 12 9 12H11V14C11 14.2761 11.2239 14.5 11.5 14.5C11.7761 14.5 12 14.2761 12 14V12H14C14.2761 12 14.5 11.7761 14.5 11.5C14.5 11.2239 14.2761 11 14 11H12V9Z',
    refresh: 'M3 8C3 5.23858 5.23858 3 8 3C9.63527 3 11.0878 3.78495 12.0005 5H10C9.72386 5 9.5 5.22386 9.5 5.5C9.5 5.77614 9.72386 6 10 6H12.8904C12.8973 6.00014 12.9041 6.00014 12.911 6H13C13.2761 6 13.5 5.77614 13.5 5.5V2.5C13.5 2.22386 13.2761 2 13 2C12.7239 2 12.5 2.22386 12.5 2.5V4.03138C11.4009 2.78613 9.79253 2 8 2C4.68629 2 2 4.68629 2 8C2 11.3137 4.68629 14 8 14C11.1301 14 13.6999 11.6035 13.9756 8.54488C14.0003 8.26985 13.7975 8.0268 13.5225 8.00202C13.2474 7.97723 13.0044 8.1801 12.9796 8.45512C12.75 11.003 10.6079 13 8 13C5.23858 13 3 10.7614 3 8Z',
    collapse: 'M14 4.27051C14.5999 4.62053 15 5.26009 15 6V11C15 13.21 13.21 15 11 15H6C5.26009 15 4.62053 14.5999 4.27051 14H11C12.65 14 14 12.65 14 11V4.27051ZM9.5 7C9.776 7 10 7.224 10 7.5C10 7.776 9.776 8 9.5 8H5.5C5.224 8 5 7.776 5 7.5C5 7.224 5.224 7 5.5 7H9.5ZM11 2C12.103 2 13 2.897 13 4V11C13 12.103 12.103 13 11 13H4C2.897 13 2 12.103 2 11V4C2 2.897 2.897 2 4 2H11ZM4 3C3.449 3 3 3.449 3 4V11C3 11.552 3.449 12 4 12H11C11.551 12 12 11.552 12 11V4C12 3.449 11.551 3 11 3H4Z',
  };
  const codi = (k, id) => `<span class="ac" id="${id}"><svg class="cdi" viewBox="0 0 16 16"><path fill="currentColor"${k === 'collapse' ? ' fill-rule="evenodd"' : ''} d="${CODI[k]}"/></svg></span>`;
  // the macOS arrow pointer
  const POINTER = '<svg viewBox="0 0 24 24" width="28" height="28"><path d="M5 2.5v17.2l4.3-4.1 2.8 6.4 2.9-1.3-2.8-6.3h6z" fill="#000" stroke="#fff" stroke-width="1.6" stroke-linejoin="round"/></svg>';
  const base = f => String(f).split('/').pop();
  /* the explorer rows with their paths (a row's path = its open ancestors by depth + its name) and the create entries
     resolved against them: the rows each entry reveals, its parent row, where its name box sits */
  function newPlan(it) {
    if (it.__np) return it.__np;
    const files = (it.files || []).map(f => typeof f === 'string' ? { name: f } : f), stack = [];
    files.forEach(f => { const d = f.d || 0; stack.length = d; f.path = stack.concat(f.name).join('/'); if (f.dir) stack[d] = f.name; });
    const entries = [].concat(it.create).map((e, k) => {
      const dir = (e.dir || '').replace(/\/+$/, ''), P = (dir ? dir + '/' : '') + e.name;
      const rows = files.map((f, i) => (f.path === P || (P.startsWith(f.path + '/') && (!dir || f.path.startsWith(dir + '/')))) ? i : -1).filter(i => i >= 0);
      if (!rows.length) throw new Error(`bistro vsc create: ${P} is not in files (list the rows it makes, at their depth)`);
      return Object.assign({}, e, { k, dir, path: P, rows, at: rows[0], depth: files[rows[0]].d || 0, parent: dir ? files.findIndex(f => f.dir && f.path === dir) : -1,
        last: rows[rows.length - 1] });
    });
    const opens = entries.filter(e => !e.folder).pop() || null;
    return (it.__np = { files, entries, opens });
  }
  function vscNewHtml(p, it) {
    const id = p + it.id, np = newPlan(it), from = it.from || null, title = it.title || 'shop-app';
    const lang = it.lang || ext(it.file) || 'js', flang = from ? (from.lang || ext(from.file) || 'js') : lang;
    const fs = Math.min(fitFont(it), from ? fitFont(Object.assign({}, it, { file: from.file, lines: from.lines })) : 99);
    const nested = np.files.some(g => g.dir);
    const rowHtml = (f, i) => `<div class="ef" id="${id}-f${i}"${f.d ? ` style="padding-left:${20 + f.d * 14}px"` : ''}>` +
      (f.dir ? `<i class="tw">${f.open === false ? '›' : '⌄'}</i><span class="fo">${folderIcon(f.name, f.open !== false, f.path)}</span>` : (nested ? '<i class="tw"></i>' : '') + ficon(f.name)) +
      `<span>${esc(f.name)}</span></div>`;
    const inHtml = e => `<div class="ef inp" id="${id}-in${e.k}" style="display:none${e.depth ? `;padding-left:${20 + e.depth * 14}px` : ''}">` +
      `<i class="tw">${e.folder ? '›' : ''}</i><span class="nic" id="${id}-ni${e.k}"></span><span class="box"><span class="tx" id="${id}-nt${e.k}"></span><i class="cu" id="${id}-nc${e.k}"></i></span></div>`;
    const ex = `<div class="ex"${it.exw ? ` style="width:${it.exw}px"` : ''}><div class="eh">EXPLORER<span style="float:right;letter-spacing:.1em">···</span></div>` +
      `<div class="ep"><span>⌄ ${esc(title).toUpperCase()}</span><span class="acts" id="${id}-acts">${codi('newFile', id + '-anf')}${codi('newFolder', id + '-and')}${codi('refresh', id + '-arf')}${codi('collapse', id + '-acl')}</span></div>` +
      np.files.map((f, i) => np.entries.filter(e => e.at === i).map(inHtml).join('') + rowHtml(f, i)).join('') + '</div>';
    const fromRows = from ? from.lines.map((ln, i) => `<div class="ln"><span class="g">${i + 1}</span><span class="t">${hl(ln, flang)}</span></div>`).join('') : '';
    const rows = it.lines.map((ln, i) => `<div class="ln" id="${id}-r${i + 1}"><span class="g">${i + (it.start || 1)}</span><span class="t">${hl(ln, lang)}</span>${tagsHtml(id, it, i + 1)}</div>`).join('') +
      `<div class="ln" id="${id}-r0" style="display:none"><span class="g">1</span><span class="t"></span></div>`;
    const name = base(it.file), segs = np.opens ? np.opens.dir.split('/').filter(Boolean) : [];
    const bcNew = segs.map(s => `<span>${esc(s)}</span><b>›</b>`).join('') + `${ficon(name)}<span>${esc(name)}</span>`;
    const bcFrom = from ? `<span>${esc(title)}</span><b>›</b>${ficon(from.file)}<span>${esc(base(from.file))}</span>` : '';
    const sbNew = sbItems(Object.assign({}, it, { ln: it.ln || 'Ln 1, Col 1' }), lang, id + '-lnc');
    const sbFrom = from ? sbItems(Object.assign({}, it, { lines: from.lines, ln: from.ln || 'Ln ' + from.lines.length + ', Col 1' }), flang) : '';
    const rm = `<span class="rm">${svg('M8 7l-5 5 5 5M16 7l5 5-5 5')}</span>`;
    return `<div class="bs-vsc bs-vnew" style="--fs:${fs}px">
      <div class="vt"><span class="dots"><i></i><i></i><i></i></span><span class="nv">← →</span><div class="cc">${svg(AB[1])}${esc(title)}</div></div>
      <div class="vm"><div class="ab">${AB.map((d, i) => `<span class="${i === 0 ? 'on' : ''}">${svg(d)}</span>`).join('')}</div>${ex}
        <div class="ea"><div class="tabs">${from ? `<span class="tab on" id="${id}-tf">${ficon(from.file)}<span>${esc(base(from.file))}</span><i class="x">×</i></span>` : ''}` +
          `<span class="tab on" id="${id}-tn" style="display:none">${ficon(name)}<span>${esc(name)}</span><i class="x">×</i></span>${(it.tabs || []).map(t => `<span class="tab">${ficon(t)}<span>${esc(t)}</span></span>`).join('')}</div>
          <div class="bc" id="${id}-bf"${from ? '' : ' style="visibility:hidden"'}>${bcFrom}</div><div class="bc" id="${id}-bn" style="display:none">${bcNew}</div>
          <div class="cd" id="${id}-code0">${fromRows}</div><div class="cd" id="${id}-code" style="display:none">${rows}</div>${VSB(id)}</div></div>
      <div class="sb" id="${id}-sf">${rm}${from ? sbFrom : ''}</div><div class="sb" id="${id}-sn" style="display:none">${rm}${sbNew}</div>
      <div class="ptr" id="${id}-ptr">${POINTER}</div></div>`;
  }
  /* the times of each create entry, in slide seconds: the click, the name box, the keys, Enter */
  function newTimes(c, B, it) {
    const np = newPlan(it), exit = (c.exit != null ? c.exit : c.screen) - .45;
    const es = np.entries.map(e => ({ e, s: B.at(e.b, .1, .3, 'enter', { focal: false }).s })).sort((a, b) => a.s - b.s);
    return es.map((x, j) => {
      const L = x.e.name.length, tIn = x.s + .22, tK = tIn + .18;
      const lim = Math.min(es[j + 1] ? es[j + 1].s - .75 : exit, exit) - .2;   // Enter before the next click (and the exit)
      const cps = Math.min(30, Math.max(x.e.cps || 14, L / Math.max(.2, lim - tK)));
      const dur = L / cps;
      return Object.assign({}, x, { L, tIn, tK, dur, tEnter: tK + dur + .18 });
    });
  }
  function newFrame(c, B, it) {
    const p = c.p, id = p + it.id, np = newPlan(it), ts = newTimes(c, B, it), t = c.local;
    const set = (e, k, v) => { if (e && e.dataset[k] !== v) { e.dataset[k] = v; return true; } return false; };
    const show = (eid, on, how) => { const e = el(eid); if (e) { const v = on ? (how || '') : 'none'; if (e.style.display !== v) e.style.display = v; } };
    // rows a create makes stay out of the tree until its Enter
    ts.forEach(x => x.e.rows.forEach(i => show(id + '-f' + i, t >= x.tEnter)));
    // a folder that receives a new row is collapsed until its name box opens inside it
    np.files.forEach((f, i) => {
      if (!f.dir) return;
      const ins = ts.filter(x => x.e.parent === i); if (!ins.length) return;
      const open = t >= ins[0].tIn, r = el(id + '-f' + i);
      if (r && set(r, 'open', String(open))) { r.querySelector('.tw').textContent = open ? '⌄' : '›'; r.querySelector('.fo').innerHTML = folderIcon(f.name, open, f.path); }
    });
    // the name boxes
    ts.forEach(x => {
      const on = t >= x.tIn && t < x.tEnter; show(id + '-in' + x.e.k, on, 'flex'); if (!on) return;
      const n = cl(Math.floor((t - x.tK) / x.dur * x.L + 1e-6), 0, x.L), typed = x.e.name.slice(0, n);
      const tx = el(id + '-nt' + x.e.k); if (tx && tx.textContent !== typed) tx.textContent = typed;
      /* the icon follows the typed name, as VS Code relabels its input row on every key: a folder gets the icon theme's icon for
         the path typed so far (the default closed folder until a name matches, e.g. '.github', then 'workflows' under it), a
         file the blank file icon until its extension (or name) matches */
      const fp = ((x.e.dir ? x.e.dir + '/' : '') + typed).replace(/\/+$/, ''), fn = fp.split('/').pop();
      const ic = el(id + '-ni' + x.e.k), fk = x.e.folder ? 'dir:' + folderKey(fn, fp) : 'f:' + (MNAME(typed) ? base(typed) : ext(typed) || '-');
      if (ic && set(ic, 'k', fk)) ic.innerHTML = x.e.folder ? folderIcon(fn, false, fp) : ficon(typed);
      const done = t >= x.tK + x.dur, cu = el(id + '-nc' + x.e.k);
      if (cu) cu.style.opacity = done && Math.floor((t - x.tK - x.dur) / .53) % 2 === 1 ? '0' : '1';
    });
    // the selection: the open file's row to start, then the parent on each click, then what Enter made
    const fromRow = it.from ? np.files.findIndex(f => !f.dir && (f.path === it.from.file || f.name === base(it.from.file))) : -1;
    const ev = [{ t: -1e9, row: fromRow, k: 'sel2' }];
    // a click at the root (no dir) keeps the selection; inside a folder it selects the folder, which goes inactive once the box has focus
    ts.forEach(x => { if (x.e.parent >= 0) ev.push({ t: x.s, row: x.e.parent, k: 'sel' }, { t: x.tIn, row: x.e.parent, k: 'sel2' });
      ev.push({ t: x.tEnter, row: x.e.last, k: x.e.folder ? 'sel' : 'sel2' }); });
    ev.sort((a, b) => a.t - b.t);
    const cur = ev.filter(e => e.t <= t).pop();
    np.files.forEach((f, i) => { cls(id + '-f' + i, 'sel', cur.row === i && cur.k === 'sel'); cls(id + '-f' + i, 'sel2', cur.row === i && cur.k === 'sel2'); });
    // the header's hover actions and the pointer that presses New File / New Folder
    const first = ts[0], lastIn = ts.length ? ts[ts.length - 1].tEnter : 0;
    const acts = el(id + '-acts'); if (acts) acts.style.opacity = first ? String(cl((t - first.s + .7) / .15, 0, 1) * (t < lastIn + .6 ? 1 : 0)) : '0';
    ts.forEach(x => cls(id + (x.e.folder ? '-and' : '-anf'), 'hov', t >= x.s - .3 && t < x.tIn));
    const ptr = el(id + '-ptr'), root = ptr && ptr.parentNode;
    const live = ts.find(x => t >= x.s - .65 && t < x.tK);
    if (ptr) {
      if (!live) ptr.style.opacity = '0';
      else {
        const btn = el(id + (live.e.folder ? '-and' : '-anf')); let bx = 0, by = 0, n = btn;
        while (n && n !== root) { bx += n.offsetLeft; by += n.offsetTop; n = n.offsetParent; }
        const ex = root.querySelector('.ex'), tx = bx + 6, ty = by + 9;   // the arrow's tip (5.8, 2.9) on the button's centre
        const sx = ex ? ex.offsetLeft + ex.offsetWidth * .55 : tx - 120, sy = ty + 230;
        const q = eio(cl((t - (live.s - .65)) / .5, 0, 1)), down = t >= live.s - .1 && t < live.s;
        ptr.style.opacity = '1';
        ptr.style.transform = `translate(${lerp(sx, tx, q).toFixed(1)}px,${lerp(sy, ty, q).toFixed(1)}px) scale(${down ? .9 : 1})`;
      }
    }
    // the editor: the file that was open, then the new file's tab, breadcrumb, status bar and code once Enter opens it
    const o = np.opens && ts.find(x => x.e === np.opens || x.e.k === np.opens.k), open = !!o && t >= o.tEnter;
    show(id + '-tn', open, 'flex'); cls(id + '-tf', 'on', !open);
    show(id + '-bf', !open, 'flex'); show(id + '-bn', open, 'flex');
    show(id + '-code0', !open); show(id + '-code', open);
    show(id + '-sf', !open, 'flex'); show(id + '-sn', open, 'flex');
    // an empty file shows line 1 with the caret blinking (until blocks type their first row)
    const code = el(id + '-code'), any = code && [...code.querySelectorAll('.ln')].some(r => r.id !== id + '-r0' && r.style.display !== 'none');
    const r0 = el(id + '-r0'); show(id + '-r0', open && !any, 'flex');
    if (r0 && open) { r0.classList.add('typing', 'lnow'); r0.classList.toggle('blink', Math.floor((t - o.tEnter - .25) / .53) % 2 === 1 && t > o.tEnter + .25); }
    const T0 = (c.T != null ? c.T : c.local) - c.local;
    (window.PL_TYPED = window.PL_TYPED || {})[id + '-new'] = ts.map(x => [+(T0 + x.tK).toFixed(3), +x.dur.toFixed(3), x.L]);
    (window.GL_CLICKS = window.GL_CLICKS || {})[id + '-new'] = ts.map(x => +(T0 + x.s - .1).toFixed(3));
  }
  function termHtml(p, it) {
    const rows = it.lines.map((ln, i) => /^\$ /.test(ln)
      ? `<div class="ln cmd" id="${p}${it.id}-r${i + 1}"><span class="pr">${esc(it.prompt || PROMPT)}</span><span class="t">${hlSh(ln.slice(2))}</span></div>`
      : `<div class="ln" id="${p}${it.id}-r${i + 1}"><span class="t">${esc(ln) || '&nbsp;'}</span></div>`).join('');
    return `<div class="bs-term"><div class="tb"><span class="dots"><i></i><i></i><i></i></span><span class="tt">${esc(it.title || 'josh — -zsh — 120×30')}</span></div><div class="bd">${rows}</div></div>`;
  }
  function chromeHtml(p, it) {
    const fav = it.fav ? `<img src="${logo(it.fav, true)}" alt="">` : '<i class="gl"></i>';
    return `<div class="bs-chrome"><div class="tabs"><span class="dots"><i></i><i></i><i></i></span><span class="tab">${fav}<span>${esc(it.title || it.url)}</span><i class="x">×</i></span><span class="nt">+</span></div>
      <div class="tool"><span class="nav">← → ↻</span><span class="omni"><i class="lk">⊙</i>${esc(it.url)}</span><span class="me"></span></div>
      <div class="page">${it.page || ''}</div></div>`;
  }

  function prep(d) {
    if (d.__bs) return; d.__bs = true;
    d.items = (d.items || []).map(it => {
      const o = Object.assign({}, it);
      const wrap = (kind, html) => Object.assign(o, { k: 'html', html, cls: `bs-${kind} ${o.cls || ''}`.trim(), bsk: kind });
      switch (it.k) {
        case 'svg': return wrap('svg', it.html);
        case 'flip': return wrap('flip', `<div class="fl" id="__FL__"><div class="fa">${it.front}</div><div class="fb">${it.back}</div></div>`);
        // a request is an arrow: its line draws along straight segments with the arrowhead at the tip (review 2: no
        // glowing dot easing along a curve). The item sits at 0,0 so the svg draws in world coordinates; `pre` keeps
        // cafe's slide-up entrance off it (that entrance plus the walk made the curved path).
        case 'packet': return Object.assign(wrap('arw', `<svg class="aw" width="2" height="2"><path class="tr" d=""/><path class="hd" d="M-16 -10 L6 0 L-16 10 Z"/></svg>${it.label ? `<span class="lb">${it.label}</span>` : ''}`),
          { x: 0, y: 0, w: 2, h: 2, pre: true });
        case 'vsc': return Object.assign(wrap('vscw', ''), { lines: it.lines, __vsc: true });
        case 'term': return Object.assign(wrap('termw', ''), { lines: it.lines, __term: true });
        case 'chrome': return Object.assign(wrap('chromew', ''), { page: it.html });
        case 'aws': return wrap('awsw', '');
        default: return o;
      }
    });
  }
  function fill(d, p) {
    d.items.forEach(it => {
      if (it.bsk === 'vscw') it.html = vscHtml(p, it);
      else if (it.bsk === 'termw') it.html = termHtml(p, it);
      else if (it.bsk === 'chromew') it.html = chromeHtml(p, it);
      else if (it.bsk === 'awsw') it.html = `<div class="awsbox" style="transform:scale(${it.s || 1});transform-origin:0 0">${awsConsole(Object.assign({ id: p + it.id + '-aws', x: 0, y: 0 }, it.spec))}</div>`;
      else if (it.bsk === 'flip') it.html = it.html.replace('__FL__', p + it.id + '-fl');
      else if (it.bsk === 'svg') {
        // gradient ids are per slide (the same illustration appears on many slides; duplicate ids clash), parts get ids to light
        let h = it.html;
        const defs = [...h.matchAll(/<(?:linearGradient|radialGradient|pattern|filter|clipPath)[^>]*\sid="([\w-]+)"/g)].map(m => m[1]);
        defs.forEach(n => { h = h.split(`id="${n}"`).join(`id="${p}${it.id}-g-${n}"`).split(`url(#${n})`).join(`url(#${p}${it.id}-g-${n})`); });
        it.html = h.replace(/data-part="([\w-]+)"/g, (m, n) => `${m} id="${p}${it.id}-${n}"`);
      }
    });
  }
  /* the overlay: a left-side darkening, the heading top-left, every row its own line */
  // the overlay's subscribe bar: one options object for its markup and its motion (the cursor's targets scale with k)
  const SUB_OV = { x: 0, y: 0, k: .37, name: 'LifeTechFacts', handle: '@lifetechfacts' };
  function overHtml(p, d) {
    const o = d.over === true ? {} : d.over;
    const acc = ACCENT_VAR[o.acc || d.accent] ? `;--acc:var(${ACCENT_VAR[o.acc || d.accent]})` : '';
    const rows = (o.rows || []).map((r, i) => `<div class="row ${r.cls || ''}" id="${p}ovr${i + 1}">${r.logo ? `<img src="${logo(r.logo, true)}" alt="">` : r.img ? `<img src="${r.img}" alt="">` : r.icon ? `<span class="ic"><svg viewBox="0 0 24 24"><use href="#i-${r.icon}"/></svg></span>` : ''}<span>${r.html}</span>${r.side ? `<img class="sd" src="${r.side}" alt="">` : ''}</div>`).join('');
    // o.sub = {b}: the channel's subscribe bar (core/components/subscribe.js) under the rows, its clicks playing from that word
    const sub = o.sub ? `<div class="sbw">${SUB.html(p + 'ov', SUB_OV)}</div>` : '';
    const term = o.term ? `<div class="ovt" id="${p}ovtw" style="height:${o.term.h || 200}px">${termHtml(p, Object.assign({ id: 'ovt' }, o.term))}</div>` : '';
    // o.win = {url, title, html, h, b}: a real browser window in the overlay column (sessions-vs-jwt review 3: the attacker's laptop), rising in on its word
    const win = o.win ? `<div class="ovt ovw" id="${p}ovww" style="height:${o.win.h || 220}px">${chromeHtml(p, Object.assign({ id: 'ovw', page: o.win.html }, o.win))}</div>` : '';
    return `<div class="bs-ov" id="${p}ov" style="${acc}"><div class="shade"></div><div class="col"><span class="eb">${o.eyebrow || d.eyebrow}</span><b class="hd">${o.h1 || d.h1}</b><div class="rows">${rows}</div>${term}${win}${sub}</div></div>`;
  }
  const overTerm = o => o.term ? Object.assign({ id: 'ovt', __term: true }, o.term) : null;
  const overBeats = d => (d.over && d.over !== true ? (d.over.rows || []).map(r => r.b).concat(d.over.sub ? [d.over.sub.b] : [], d.over.win ? [d.over.win.b] : [],
    d.over.term ? blocksOf(overTerm(d.over)).map(b => b.b) : []) : []).filter(Boolean);
  function blocksOf(it) {
    const n = it.lines.length, pre = it.pre || 0;
    if (it.blocks) return it.blocks;
    if (it.create) return [];   // a created file stays empty until blocks type it
    return pre >= n ? [] : [{ b: it.type ? it.type.b : (it.b || it.id), from: pre + 1, to: n }];
  }
  function T() { const C = window.TEMPLATES && window.TEMPLATES.cafe; if (!C) throw new Error('bistro: core/templates/cafe.js must load first'); return C; }

  function typeRows(c, B, it, rowId, outLine) {
    const p = c.p, n = it.lines.length, exit = (c.exit != null ? c.exit : c.screen) - .45;
    const pre = it.pre || 0, sched = [];
    /* a block's `by` (a beat) is when its typing must be done: s36 typed its server block until the slide's exit while the
       view had already scrolled back to the top, so keys sounded over code no one could see (review 7) */
    const blocks = blocksOf(it).map(bk => ({ s: B.at(bk.b, .1, .3, 'enter', { focal: false }).s, from: bk.from, to: bk.to,
      by: bk.by ? B.at(bk.by, .1, .3, 'enter', { focal: false }).s : null }));
    /* a highlight that lights a row of a block is the explanation of that code, so the block's typing must be done before
       it (sessions-vs-jwt review 1: "We didn't finish typing before the explanation already passed. Maybe we type faster"):
       the earliest hl beat after the block starts that lights one of its rows (or a later one) is a deadline like `by`,
       and the speed may climb to 160 chars/s to meet it */
    const hlAt = (it.hl || []).map(h => ({ s: B.at(h.b, .1, .3, 'enter', { focal: false }).s, rows: [].concat(h.rows || h.row || []) }));
    blocks.forEach((bk, k) => {
      const lit = hlAt.filter(h => h.s > bk.s + .2 && h.rows.some(r => r >= bk.from)).map(h => h.s - .15);
      const next = Math.min(blocks[k + 1] ? blocks[k + 1].s - .1 : exit, bk.by != null ? bk.by - .1 : Infinity, ...lit);
      let chars = 0, gaps = 0;
      for (let i = bk.from; i <= bk.to; i++) { chars += outLine(i) ? 0 : it.lines[i - 1].replace(/^\$ /, '').trim().length; gaps += outLine(i) ? .35 : .06; }
      // the per-line pauses below come out of the same budget, or a long block overruns its deadline by n x .06 s
      const cps = Math.min(160, Math.max(it.cps || 24, chars / Math.max(.3, next - bk.s - .3 - gaps)));
      let t = bk.s;
      for (let i = bk.from; i <= bk.to; i++) {
        const L = outLine(i) ? 0 : it.lines[i - 1].replace(/^\$ /, '').trim().length, d = outLine(i) ? .05 : Math.max(.05, L / cps);
        sched[i] = { s: t + (outLine(i) ? .25 : 0), d, L }; t += d + (outLine(i) ? .3 : .06);
      }
    });
    let caret = 0;
    for (let i = 1; i <= n; i++) {
      const r = el(rowId(i)); if (!r) continue;
      const S = sched[i], kept = i <= pre || (it.keep || []).includes(i), shown = kept || !S || c.local >= S.s;
      if (!S && !kept && (blocks.length || it.create)) { r.style.display = 'none'; continue; }
      r.style.display = shown ? '' : 'none';
      if (!S || !shown) continue;
      caret = i;
      if (outLine(i)) continue;
      const q = cl((c.local - S.s) / S.d, 0, 1), k = q >= 1 ? -1 : Math.floor(q * S.L), t = r.querySelector('.t');
      if (t && t.dataset.k !== String(k)) {
        const raw = it.lines[i - 1].replace(/^\$ /, ''), ind = (/^ */.exec(raw) || [''])[0].length, lang = it.lang || ext(it.file);
        t.innerHTML = it.__term ? hlSh(k < 0 ? raw : raw.slice(0, ind + k)) : hl(k < 0 ? raw : raw.slice(0, ind + k), lang);
        t.dataset.k = String(k);
      }
    }
    for (let i = 1; i <= n; i++) { const r = el(rowId(i)); if (r) r.classList.toggle('typing', i === caret && !!sched[i]); }
    /* gutter numbers count the rows on screen, like a real editor: lines not typed yet push nothing down (review 6, the
       gutter read 1 2 3 4 8 9 while rows 5-7 waited to be typed) */
    let num = it.start || 1;
    for (let i = 1; i <= n; i++) {
      const r = el(rowId(i)), g = r && r.querySelector('.g'); if (!g || r.style.display === 'none') continue;
      if (g.textContent !== String(num)) g.textContent = String(num);
      num++;
    }
    const S = sched[caret], done = S && c.local >= S.s + S.d;
    const cr = caret && el(rowId(caret)); if (cr) cr.classList.toggle('blink', !!done && Math.floor((c.local - S.s - S.d) / .53) % 2 === 1);
    const code = el(p + it.id + '-code');
    /* scroll like the real editor: the line being typed stays in view (the view moves only when it has to), and a
       scroll entry ({b, row}) glides the view to that row on its word (revision 3: "the UI should scroll like a normal
       UI", never a top half hidden while it is typed) */
    if (code) {
      // row offsets are measured from the code area's first row (offsetTop counts from the window, header and tabs included)
      const r1 = code.querySelector('.ln'), o0 = r1 ? r1.offsetTop : 0;
      const maxTop = Math.max(0, code.scrollHeight - code.clientHeight);
      /* review 7 ("should scroll down when typing this"): the typed line keeps two rows of room under it, like an editor's
         scroll-off, instead of sitting on the bottom edge; when typing jumps to a line further down the view glides there
         (.45 s from the line's first key) instead of cutting */
      const follow = r => (r ? cl(r.offsetTop - o0 + r.offsetHeight * 3 + 12 - code.clientHeight, 0, maxTop) : 0);
      /* holdRow (ci-cd-pipeline preview 2): until the first key the view stays where the previous scene left it, that line
         near the bottom, instead of snapping to line 1; the first key glides from there */
      const hr = it.holdRow != null ? el(rowId(it.holdRow - (it.start || 1) + 1)) : null, held = hr ? follow(hr) : null;
      let top = cr && S ? follow(cr) : held != null ? held : follow(cr);
      if (cr && S) {
        let pv = 0; for (let i = caret - 1; i >= 1; i--) if (sched[i] && el(rowId(i)) && el(rowId(i)).style.display !== 'none') { pv = i; break; }
        const pr = pv && el(rowId(pv)), from = pr ? follow(pr) : held;
        if (from != null && c.local < S.s + .45) top = lerp(from, top, eio(cl((c.local - S.s) / .45, 0, 1)));
      }
      (it.scroll || []).forEach(sc => {
        const r0 = B.at(sc.b, .3, .6, 'enter', { focal: false }), row = el(rowId(sc.row));
        if (c.local >= r0.s && row) top = lerp(top, Math.min(maxTop, Math.max(0, row.offsetTop - o0 - 8)), eio(cl((c.local - r0.s) / .7, 0, 1)));
      });
      /* while a line is being typed it is always on screen: a scroll entry never takes the view off the caret (review 7: keys
         sounded while the view had moved away, as if typing went on out of sight) */
      if (cr && S && !done && c.local >= S.s) top = cl(top, cr.offsetTop - o0 + cr.offsetHeight + 12 - code.clientHeight, cr.offsetTop - o0 - 8);
      /* above: the view keeps that line in sight while the next job types under it, the caret always whole in view */
      const ar = cr && S && it.above != null ? el(rowId(it.above - (it.start || 1) + 1)) : null;
      if (ar) top = Math.max(Math.min(top, ar.offsetTop - o0), cr.offsetTop - o0 + cr.offsetHeight + 12 - code.clientHeight);
      code.scrollTop = top;
    }
    /* the status bar follows the caret: the row typing (its real line, the gutter's number) and its column, then the last
       typed row; before the first key it rests where `ln` / holdRow put it (ci-cd-pipeline preview 2) */
    const lnc = it.__vsc && el(p + it.id + '-lnc');
    if (lnc) {
      let want = it.create ? it.ln || 'Ln 1, Col 1' : restLn(it);
      if (cr && S && c.local >= S.s) { const g = cr.querySelector('.g'), tt = cr.querySelector('.t'); want = `Ln ${g ? g.textContent : caret}, Col ${(tt ? tt.textContent.length : 0) + 1}`; }
      if (lnc.textContent !== want) lnc.textContent = want;
    }
    const T0 = (c.T != null ? c.T : c.local) - c.local;
    (window.PL_TYPED = window.PL_TYPED || {})[p + it.id] = sched.filter(x => x && x.L).map(x => [+(T0 + x.s).toFixed(3), +x.d.toFixed(3), x.L]);
  }
  /* the editor's scrollbar and its line tags, after typing and scrolling have set this frame's view. VS Code Dark Modern:
     a 14 px vertical scrollbar over the code area's right edge (scrollbarSlider.background #79797966), the overview
     ruler's border (#7f7f7f4d) and the cursor's marker in it, and the scroll shadow under the breadcrumbs once scrolled */
  function vscAfter(c, B, it) {
    const id = c.p + it.id, bar = el(id + '-vsb');
    if (bar) {
      // the create flow shows the file open before (code0, line 1 on) until Enter opens the new one
      const nw = el(id + '-code'), code = nw && nw.style.display === 'none' ? el(id + '-code0') : nw;
      const isNew = code === nw, rows = code ? [...code.querySelectorAll('.ln')].filter(r => r.style.display !== 'none') : [];
      if (code && rows.length) {
        const n = isNew ? it.lines.length : (it.from ? it.from.lines.length : rows.length), s = isNew ? (it.start || 1) : 1;
        const hidden = isNew ? it.lines.length - rows.filter(r => r.id !== id + '-r0').length : 0;
        const total = Math.max(1, (isNew && it.total ? it.total : s - 1 + n) - hidden);
        const rh = rows[0].offsetHeight || 1, H = code.offsetHeight, vis = code.clientHeight / rh;
        const first = s - 1 + code.scrollTop / rh;
        /* VS Code's scrollBeyondLastLine: a file that fills most of the view still scrolls (its last line can go to the top),
           so the slider shows whenever the file reaches 80 % of the view (where-api-keys-live preview 2: a 19-line
           deploy.yml filling its editor had no scrollbar, "Include scrollbar where needed"); short files stay clean */
        const range = total >= vis * .8 ? total + vis - 1 : total;
        const th = Math.max(20, H * Math.min(1, vis / range)), y = cl(H * first / range, 0, Math.max(0, H - th));
        const need = range > vis + .05 || first > .05;
        bar.style.top = code.offsetTop + 'px'; bar.style.height = H + 'px';
        const t = bar.firstChild, cu = bar.lastChild;
        t.style.display = need ? '' : 'none'; t.style.top = y.toFixed(1) + 'px'; t.style.height = th.toFixed(1) + 'px';
        // the caret's marker: the row typing (or the last typed / the resting line) at its place in the whole file
        const cr = code.querySelector('.ln.typing'), g = cr && cr.querySelector('.g');
        const m = isNew && /Ln (\d+)/.exec(g ? 'Ln ' + g.textContent : (el(id + '-lnc') || {}).textContent || ''), line = m ? +m[1] : 0;
        cu.style.display = line && need ? '' : 'none'; if (line) cu.style.top = cl(H * (line - .5) / range - 1, 0, H - 2).toFixed(1) + 'px';
        code.classList.toggle('scr', code.scrollTop > 0);
      }
    }
    (it.tags || []).forEach((g, k) => {
      const e = el(id + '-tg' + k), r = e && e.parentNode; if (!e) return;
      const gu = r.querySelector('.g'), tt = r.querySelector('.t');
      e.style.left = ((gu ? gu.offsetWidth : 0) + (tt ? tt.offsetWidth : 0) + 26) + 'px';
      const k0 = g.b ? cl((c.local - B.at(g.b, .1, .3, 'enter', { focal: false }).s - (g.d || 0)) / .35, 0, 1) : 1;
      e.style.opacity = k0.toFixed(3); e.style.transform = `translateY(-50%) scale(${(.7 + .3 * (1 - Math.pow(1 - k0, 3))).toFixed(3)})`;
    });
  }
  function walkAt(pts, q) {
    const segs = []; let L = 0;
    for (let i = 1; i < pts.length; i++) { const l = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); segs.push(l); L += l; }
    let d = q * L;
    for (let i = 0; i < segs.length; i++) {
      if (d <= segs[i] || i === segs.length - 1) { const f = segs[i] ? cl(d / segs[i], 0, 1) : 1; return [lerp(pts[i][0], pts[i + 1][0], f), lerp(pts[i][1], pts[i + 1][1], f)]; }
      d -= segs[i];
    }
    return pts[pts.length - 1];
  }
  /* the points from the start to the tip at q (the drawn trail), and the direction of the segment the tip is on */
  function trailTo(pts, q) {
    let L = 0; for (let i = 1; i < pts.length; i++) L += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
    const out = [pts[0]]; let d = q * L;
    for (let i = 1; i < pts.length; i++) {
      const l = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
      if (d >= l) { out.push(pts[i]); d -= l; continue; }
      const f = l ? d / l : 0; out.push([lerp(pts[i - 1][0], pts[i][0], f), lerp(pts[i - 1][1], pts[i][1], f)]); break;
    }
    return out;
  }
  function segAt(pts, q) {
    const t = trailTo(pts, q), n = t.length;
    const i = Math.min(Math.max(1, n - 1), pts.length - 1), a = pts[i - 1], b = pts[i];
    return [b[0] - a[0], b[1] - a[1]];
  }

  window.BS_groundFrame = groundFrame;   // slate's ON push draws the same moving ground on its sliding plate
  /* the ground (revision 3, "have elements moving and transparent like the backend video"): grain, faint dashed routes
     with arrows creeping along them, and the story's objects (server, lock, plate, globe, routes) watermarked at ~5%,
     each drifting on its own slow sine so nothing visibly loops. Added to core/bg.js's .bgfx and driven by its bgFrame. */
  const G_ICONS = {
    server: 'M4 3h16v7H4zM4 14h16v7H4zM7 6.5h2M7 17.5h2',
    lock: 'M6 11h12v10H6zM8.5 11V7.5a3.5 3.5 0 0 1 7 0V11',
    cloche: 'M3 18h18M5 18a7 7 0 0 1 14 0M12 9V7M10.5 7h3',
    globe: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18',
    fork: 'M6 3v6a3 3 0 0 0 6 0V3M9 9v12M17 3c-2 2-2 7 0 9v9',
    route: 'M5 5h6v6H5zM13 13h6v6h-6zM8 11v5h5',
  };
  const G_MARKS = [['server', 210, 210, 220], ['lock', 1640, 250, 170], ['cloche', 1500, 820, 240], ['globe', 330, 820, 200],
    ['fork', 960, 140, 150], ['route', 1180, 560, 180], ['server', 720, 900, 150], ['route', 90, 520, 140]];
  const G_ROUTES = ['M-40 300 H700 V620 H1960', 'M-40 860 H420 V180 H1300 V760 H1960', 'M240 -40 V400 H1580 V1120'];
  /* a theme built on bistro brings its own ground objects: window.BS_GROUND = {theme, icons, marks, routes, nodes?}
     (nodes: [[x, y, lane class, r?]] rings drawn on the routes; html() + frame(el, T): a theme's own animated layer)
     (core/templates/gitgraph.js); without it the restaurant's are drawn */
  const GR = () => window.BS_GROUND || { icons: G_ICONS, marks: G_MARKS, routes: G_ROUTES };
  // the ground's markup, by class only (it is drawn twice: once on the stage, once inside every split slide's plate)
  const groundHtml = () => { const g = GR(); return '<i class="grain"></i><svg class="rt" viewBox="0 0 1920 1080" preserveAspectRatio="none">' +
    g.routes.map(d => `<path class="rp" d="${d}"/>`).join('') + g.routes.map(() => '<path class="ah" d="M-12 -8 L6 0 L-12 8 Z"/>').join('') +
    (g.nodes || []).map(n => `<circle class="nd l${n[2] || 0}" cx="${n[0]}" cy="${n[1]}" r="${n[3] || 9}"/>`).join('') + '</svg>' +
    g.marks.map(m => `<svg class="wm" viewBox="0 0 24 24" style="left:${m[1]}px;top:${m[2]}px;width:${m[3]}px;height:${m[3]}px"><path d="${g.icons[m[0]]}"/></svg>`).join('') +
    (g.html ? g.html() : ''); };
  // one deterministic frame of a ground at T seconds of the video
  function groundFrame(g, T) {
    const w = 2 * Math.PI * (T || 0);
    g.querySelectorAll('.wm').forEach((e, i) => {
      e.style.transform = `translate(${(26 * Math.sin(w / (41 + i * 7) + i)).toFixed(1)}px,${(20 * Math.cos(w / (53 + i * 5) + i * 2)).toFixed(1)}px) rotate(${(6 * Math.sin(w / (67 + i * 3) + i)).toFixed(2)}deg)`;
    });
    // g.nodes (a theme's commit rings on its lanes): each breathes on its own slow sine, never in step with its neighbours
    g.querySelectorAll('.nd').forEach((e, i) => { e.style.opacity = (.55 + .45 * Math.sin(w / (9 + (i % 5) * 2.3) + i * 1.7)).toFixed(3); });
    if (GR().frame) GR().frame(g, T || 0);   // a theme's own animated ground (BS_GROUND.frame), drawn in its BS_GROUND.html
    const rp = g.querySelectorAll('.rp'), ah = g.querySelectorAll('.ah');
    rp.forEach((r, i) => {
      const L = r.__len || (r.__len = r.getTotalLength()), d = ((T || 0) * 46 + i * 600) % L, pt = r.getPointAtLength(d), pn = r.getPointAtLength(Math.min(L, d + 2));
      ah[i].setAttribute('transform', `translate(${pt.x.toFixed(1)} ${pt.y.toFixed(1)}) rotate(${(Math.atan2(pn.y - pt.y, pn.x - pt.x) * 180 / Math.PI).toFixed(1)})`);
    });
  }
  /* the ground (revision 3, "have elements moving and transparent like the backend video"): grain, faint dashed routes
     with arrows creeping along them, and the story's objects watermarked at ~5%, each drifting on its own slow sine so
     nothing visibly loops. Added to core/bg.js's .bgfx and driven by its bgFrame. */
  function installGround() {
    if (!window.PROJECT || PROJECT.theme !== (window.BS_GROUND ? window.BS_GROUND.theme : 'bistro')) return;
    const fx = document.querySelector('#stage .bgfx'); if (!fx || fx.querySelector('.bs-ground')) return;
    const g = document.createElement('div'); g.className = 'bs-ground'; g.innerHTML = groundHtml();
    fx.insertBefore(g, fx.querySelector('.vig'));
    const base = window.bgFrame;
    window.bgFrame = function (T) { if (base) base(T); groundFrame(g, T); };
    window.bgFrame(0);
  }
  installGround();
  window.bsInstallGround = installGround;   // a theme that sets BS_GROUND after this file loads installs its ground with this

  defineTemplate('bistro', {
    check: (d, def) => { prep(d); T().check(d, def); },
    beats: d => {
      prep(d);
      const n = T().beats(d);
      d.items.forEach(it => {
        (it.blocks || []).forEach(b => { n.push(b.b); if (b.by) n.push(b.by); }); (it.hl || []).forEach(h => { n.push(h.b); if (h.until) n.push(h.until); });
        (it.edits || []).forEach(e => n.push(e.b)); (it.tags || []).forEach(g => n.push(g.b)); (it.scroll || []).forEach(s => n.push(s.b)); if (it.create) [].concat(it.create).forEach(e => n.push(e.b)); if (it.walk) { n.push(it.walk.b); if (it.walk.until) n.push(it.walk.until); } if (it.b2) n.push(it.b2);
        (it.lit || []).forEach(l => { n.push(l.b); if (l.until) n.push(l.until); });
      });
      return Array.from(new Set(n.concat(overBeats(d)).filter(Boolean)));
    },
    html: (d, c) => { fill(d, c.p); return T().html(d, c) + (d.over ? overHtml(c.p, d) : '') + (d.sweep ? `<div class="bs-sweep" id="${c.p}sweep"></div>` : '') + `<div class="bs-ground bs-sg" id="${c.p}sg">${groundHtml()}</div>`; },
    frame: (t, c) => {
      T().frame(t, c);
      const p = c.p, d = c.data, B = beats(c);
      d.items.forEach(it => {
        const id = p + it.id;
        if (it.__vsc || it.__term) {
          typeRows(c, B, it, i => id + '-r' + i, i => it.__term && !/^\$ /.test(it.lines[i - 1]));
          if (it.create) newFrame(c, B, it);
          (it.hl || []).forEach(h => {
            const on = B.p(h.b, .5, .55, 'pop', { focal: false }) > .3 && !(h.until && B.p(h.until, .9, .95, 'pop', { focal: false }) > .3);
            h.rows.forEach(r => cls(id + '-r' + r, h.cls || 'hl', on));
          });
          /* edits retype a row on screen, so they click like any typing (ci-cd-pipeline review 1: "all typing animations
             should always have typing sound effects"): each is recorded in PL_TYPED for scripts/typed.js */
          if ((it.edits || []).length) (window.PL_TYPED = window.PL_TYPED || {})[id + '-ed'] = it.edits.map(e => {
            const r0 = B.at(e.b, .5, .6, 'enter', { focal: false }), T0 = (c.T != null ? c.T : c.local) - c.local;
            return [+(T0 + r0.s).toFixed(3), .7, e.text.trim().length];
          });
          (it.edits || []).forEach(e => {
            const r0 = B.at(e.b, .5, .6, 'enter', { focal: false }), r = el(id + '-r' + e.row); if (!r || c.local < r0.s) return;
            const t = r.querySelector('.t'), q = cl((c.local - r0.s) / .7, 0, 1);
            const ind = (/^ */.exec(e.text) || [''])[0].length, body = e.text.slice(ind), k = q >= 1 ? -1 : Math.floor(q * body.length);
            const key = 'e' + k; if (t.dataset.k === key) return;
            t.innerHTML = hl(k < 0 ? e.text : e.text.slice(0, ind + k), it.lang || ext(it.file)); t.dataset.k = key;
            r.classList.add('edited');
          });
          if (it.__vsc) vscAfter(c, B, it);
        }
        if (it.walk) {
          const e = el(id); if (!e) return;
          const w = it.walk, r0 = B.at(w.b, .3, .6, 'enter', { focal: false, len: w.d || 1.6 }), d0 = w.d || 1.6;
          // the arrow loops while the slide holds (w.loop): draw, hold .5 s, fade .3 s, draw again
          /* an arrow never starts before the things it joins (review 3, "arrow shows and moves before cards show up"):
             every item whose box holds either end of the path (40 px slack) must have finished entering on its own beat */
          let start = r0.s;
          const ends = [w.pts[0], w.pts[w.pts.length - 1]];
          d.items.forEach(o => {
            if (o === it || o.pre || o.bsk === 'arw' || o.bsk === 'svg' || /ghost/.test(o.cls || '') || o.x == null || !o.w || !o.h) return;
            if (!ends.some(([x, y]) => x >= o.x - 40 && x <= o.x + o.w + 40 && y >= o.y - 40 && y <= o.y + o.h + 40)) return;
            const bt = c.beats && c.beats[o.b || o.id]; if (bt) start = Math.max(start, bt.s + .45);
          });
          start += w.delay || 0;   // the stagger counts from when the cards are in, so arrows in a sequence stay one after another (review 4)
          const el0 = c.local - start, per = d0 + (w.gap || .8), lap = w.loop && el0 > per ? el0 % per : el0;
          const q = 1 - Math.pow(1 - cl(lap / d0, 0, 1), 2);           // steady, easing out only as it arrives
          const fade = w.loop && el0 > 0 ? 1 - cl((lap - d0 - (w.gap || .8) + .3) / .3, 0, 1) : 1;
          const tip = walkAt(w.pts, q), seg = segAt(w.pts, q);
          const trail = trailTo(w.pts, q).map(pt => pt[0].toFixed(1) + ' ' + pt[1].toFixed(1)).join(' L');
          const tr = e.querySelector('.tr'), hd = e.querySelector('.hd'), lb = e.querySelector('.lb');
          if (tr) tr.setAttribute('d', 'M' + trail);
          if (hd) hd.setAttribute('transform', `translate(${tip[0].toFixed(1)} ${tip[1].toFixed(1)}) rotate(${(Math.atan2(seg[1], seg[0]) * 180 / Math.PI).toFixed(1)})`);
          if (lb) { lb.style.left = (tip[0] + 22).toFixed(1) + 'px'; lb.style.top = (tip[1] - 46).toFixed(1) + 'px'; }
          e.style.opacity = el0 < -.02 ? '0' : (w.stay === false && q >= 1 ? String(1 - cl((lap - d0) / .3, 0, 1)) : fade.toFixed(3));
          if (w.until && c.beats && c.beats[w.until] && c.local >= c.beats[w.until].s && lap < 0.05) e.style.opacity = '0';
          if (w.until && c.beats && c.beats[w.until] && c.local >= c.beats[w.until].s + d0) e.style.opacity = '0';
        }
        if (it.b2) {
          const f = el(id + '-fl'), q = eio(B.p(it.b2, .5, .7, 'enter', { len: .9, focal: false }));
          if (f) f.style.transform = `rotateY(${(q * 180).toFixed(2)}deg)`;
        }
        // every part's classes are decided across all its entries first, so two words lighting one part never cancel
        if ((it.lit || []).length) {
          const want = {}, all = {};
          it.lit.forEach(l => {
            const on = B.p(l.b, .5, .55, 'pop', { focal: false }) > .3 && !(l.until && B.p(l.until, .9, .95, 'pop', { focal: false }) > .3);
            [].concat(l.part).forEach(pt => (l.cls || 'lit').split(' ').forEach(k => { (all[pt] = all[pt] || new Set()).add(k); if (on) (want[pt] = want[pt] || new Set()).add(k); }));
          });
          Object.keys(all).forEach(pt => all[pt].forEach(k => cls(id + '-' + pt, k, want[pt] && want[pt].has(k))));
        }
      });
      // data.sweep: a band of light crosses the frame as a new part of the video opens (0.05-0.95 s); the tracker pulses with it
      if (d.sweep && d.sec && c.local > .36) { const q = seg(c.local, .36, 1.5), k = Math.sin(Math.PI * q); st(p + 'sec', { transform: `scale(${(1 + .18 * k).toFixed(3)})`, transformOrigin: '0 50%', boxShadow: k > .01 ? `0 0 ${(28 * k).toFixed(1)}px rgba(255,255,255,${(.25 * k).toFixed(3)})` : '' }); }
      if (d.sweep) { const q = seg(c.local, .05, .95); st(p + 'sweep', { transform: `translateX(${(-40 + 180 * eio(q)).toFixed(1)}%)`, opacity: String(q > 0 && q < 1 ? 1 : 0) }); }
      /* split (revision 3, "still no split view"): inside a split reveal the whole slide shrinks into the right two thirds
         on its own plate and dual-render lays the face crop on the left (bistro.css .slide.split). Wins over `over`. */
      /* the layout follows the face window the frame is in (review 4: a split window that ran into a slide not flagged split
         drew it full width over the face). PROJECT.reveals decides: a split window shrinks any slide into the right two
         thirds with the moving ground on its plate; an over window lays the slide's overlay rows on the face (a slide with no
         overlay rows goes split instead). Outside a render (posters, preview) the slide's own data.split / data.over decide. */
      const RV = (window.PROJECT && Array.isArray(window.PROJECT.reveals)) ? window.PROJECT.reveals : [];
      const win = (c.timed != null ? c.timed : c.T != null && c.T !== c.local) ? RV.find(r => c.T >= r.at - (r.in || 0) - .001 && c.T < r.to + (r.out || 0)) : null;
      /* inside an over window's ramps (before `at`, after `to`) a slide with no overlay rows is the plain deck fading over
         the face (undo-git review 2: s18, first slide after the s17 window, drew as a split for the 0.3 s fade out) */
      const ramp = win && (c.T < win.at || c.T >= win.to);
      const asSplit = win ? (!!win.split || (!!win.over && !d.over && !ramp)) : !!d.split;
      const asOver = win ? (!asSplit && !!win.over && !!d.over) : (!d.split && !!d.over);
      const root0 = el(c.id);
      if (root0) { root0.classList.toggle('split', asSplit); root0.classList.toggle('ovs', asOver); root0.classList.remove('wiping'); }
      /* the split ramp is a wipe (review 6: crossfading the split and full layouts showed two half-opaque editors): over the
         window's `in` seconds the plate shrinks from full frame to the right two thirds, over its `out` seconds it grows back
         over the face. dual-render lays this capture on the face third with no dissolve (scripts/dual-render.js, split.wipe). */
      // the wipe is the default (postgres review 3: "the split view transition should be the default in the pipeline"); split.wipe: false opts out
      if (root0 && asSplit && win && win.split && win.split.wipe !== false) {
        let k = 1;
        if (win.in && c.T < win.at) k = (c.T - (win.at - win.in)) / win.in;
        else if (win.out && c.T >= win.to) k = 1 - (c.T - win.to) / win.out;
        k = eio(cl(k, 0, 1));
        // only the alpha capture wipes; the deck-only master (version A, opaque) keeps every slide's exit
        root0.classList.toggle('wiping', k < 1 && document.getElementById('stage').classList.contains('transparent'));
        root0.style.setProperty('--spk', (1 - .2 * k).toFixed(4)); root0.style.setProperty('--spx', (320 * k).toFixed(2) + 'px'); root0.style.setProperty('--spq', k.toFixed(4));
      }
      if (asSplit) { const sg = el(p + 'sg'); if (sg) groundFrame(sg, c.T != null ? c.T : c.local); }
      else if (asOver) {
        const root = el(c.id); if (root) root.classList.add('ovs');
        const o = d.over === true ? {} : d.over;
        // over.from: the second of the slide its window opens (the overlay fades in from there, not from the slide's start)
        const o0 = o.from || 0;
        st(p + 'ov', { opacity: String(eo(seg(c.local, o0, o0 + .6))) });
        // a row enters on its word (b), at a set second of the slide (at), or staggered; it rises 24px as it fades in
        // o.sub.lead: start the tour that many seconds before the word, so its Subscribe click (SUB.CLICK) lands on it
        if (o.sub) { const sb = o.sub.b && c.beats && c.beats[o.sub.b], t0 = (sb ? sb.s : o.sub.at != null ? o.sub.at : 1) - (o.sub.lead || 0); st(p + 'ovsb', { opacity: String(eo(seg(c.local, t0 - .3, t0))) }); SUB.frame(p + 'ov', Math.max(0, c.local - t0), SUB_OV, ((c.T != null ? c.T : c.local) - c.local) + t0); }
        (o.rows || []).forEach((r, i) => { const rb = r.b && c.beats && c.beats[r.b], s = rb ? rb.s : r.at != null ? r.at : .5 + i * .35; up(p + 'ovr' + (i + 1), seg(c.local, s, s + BEAT.enter * 1.4), 24); });
        if (o.win) { const wb = o.win.b && c.beats && c.beats[o.win.b], s0 = wb ? wb.s : o.win.at != null ? o.win.at : .5; up(p + 'ovww', seg(c.local, s0, s0 + BEAT.enter * 1.4), 24); }
        // over.term: the window rises in just before its first command types, then types on the deck's own beats
        if (o.term) { const ti = overTerm(o), b0 = c.beats && c.beats[blocksOf(ti)[0].b], s0 = (b0 ? b0.s : .5) - .35;
          up(p + 'ovtw', seg(c.local, s0, s0 + BEAT.enter * 1.4), 24); typeRows(c, B, ti, i => p + 'ovt-r' + i, i => !/^\$ /.test(ti.lines[i - 1])); }
      }
    },
  });
})();
