/* Helpers every layout uses. Kept tiny on purpose: markup lives in the layouts, text lives in the spec. */
(function () {
  const esc = s => String(s == null ? '' : s).replace(/[&<>]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]));
  /* Spec copy may carry <em> for the key phrase; nothing else. */
  /* <em> paints the style's first accent, <b> its second, <code> is a mono chip. Three tags, and the
     whitelist stays a whitelist: spec copy is author-written but it still lands in innerHTML. */
  const rich = s => esc(s).replace(/&lt;em&gt;/g, '<em>').replace(/&lt;\/em&gt;/g, '</em>')
                          .replace(/&lt;b&gt;/g, '<b>').replace(/&lt;\/b&gt;/g, '</b>')
                          .replace(/&lt;code&gt;/g, '<code>').replace(/&lt;\/code&gt;/g, '</code>');
  const pad2 = n => String(n).padStart(2, '0');

  /* The headline block: optional big count, headline, optional kicker.
     The numeral is dropped when the headline already opens with that number. Headlines are written as
     counted promises now, so "6 ways to split analytics…" beside a big 6 rendered as "6 6 ways to
     split analytics". The count still does its job — the renderer checks the card really shows that
     many — it just stops being said twice. */
  function head(spec, ctx, o) {
    o = o || {};
    /* Headlines are a plain promise now — "How to make your app feel faster" — with the count on the
       second line: "5 apps, same rule". The numeral is the count's visual home only when the words
       have not already claimed it. Saying five three times over (numeral, headline, kicker) is the
       "6 6 ways" bug wearing a different hat, so the kicker suppresses the numeral exactly as the
       headline does. */
    /* Spelled-out numbers count as saying it too. "The four things every rate limiter makes you
       decide" beside a big 4 is the "6 6 ways" bug wearing words instead of digits, and the digit
       test alone walked straight past it. Twelve is as high as a card's count ever usefully goes. */
    const WORDS = ['', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten',
      'eleven', 'twelve'];
    const said = t => {
      if (!spec.count) return false;
      const forms = [String(spec.count)].concat(WORDS[spec.count] ? [WORDS[spec.count]] : []);
      return new RegExp('\\b(' + forms.join('|') + ')\\b', 'i').test(String(t || ''));
    };
    const saidInWords = said(spec.headline) || said(spec.kicker);
    const n = o.showCount !== false && spec.count && !saidInWords
      ? '<div class="n">' + esc(spec.count) + '</div>' : '';
    /* The eyebrow was declared in the spec reference but only `statement` ever drew it, so a series
       marker on any other layout silently vanished. Episode 2 of a ten-part series needs it on all
       five cards or the set is unplaceable, and every layout routes its header through here. */
    const eb = spec.eyebrow ? '<div class="eyebrow">' + esc(spec.eyebrow) + '</div>' : '';
    /* `hero: true` from a layout whose real entry point is something else — a code window, a console
       mock, a number. design-rules.md § Hierarchy: "the headline is the entry point, unless there is
       a hero — then the headline is the second thing read and should be shorter". It became load-
       bearing when the base headline went 62px -> 76px for the hook: the snippet is what a reader
       came for on a `code` card, and a headline sized to dominate it pushed nine of them under the
       0.8 fit floor. `.head.hero` sizes back to where it was. */
    return '<div class="head' + (o.hero ? ' hero' : '') + '">' + n + '<div class="txt">' + eb
      + '<h1 class="h1">' + rich(spec.headline) + '</h1>'
      + (spec.kicker ? '<div class="kicker">' + rich(spec.kicker) + '</div>' : '')
      + '</div></div>';
  }

  /* An element tile, for a set drawn as a periodic table (js-runtimes): item.el = {n, s, g} gives the atomic
     number, a one- or two-letter symbol and the group (eg1 = the style's accent; not g1, which deco-glow owns, 2 = its second accent, 12 = both,
     split on the diagonal). The item's own mark rides on a white badge in the corner, so a dark logo (Bun, Deno)
     still reads on a coloured tile. Opt-in: an item without `el` gets the icon tile below, unchanged. */
  function elTile(item, ctx, sm) {
    const e = item.el, g = String(e.g || 1);
    const svg0 = item.icon ? ctx.icon(item.icon, item.title) : '';
    const hex = svg0 ? window.iconHex(item.icon, item.title) : null;
    // the badge shows the logo in its own colours when the mark has them (brandfull:), else the tinted glyph
    const full = /^brand:/.test(item.icon || '') ? ctx.icon('brandfull:' + item.icon.slice(6)) : '';
    const svg = full || svg0;
    /* g: 'own' paints the tile in the brand's colour (e.bg, else the mark's recorded hex), with ink picked for
       contrast and a hairline so a black or white brand still has an edge on the card */
    let own = '';
    if (g === 'own') {
      const bg = e.bg || hex || '#F7DF1E', h = bg.replace('#', ''), n = parseInt(h.length === 3 ? h.replace(/./g, '$&$&') : h, 16);
      const lum = (0.2126 * ((n >> 16) & 255) + 0.7152 * ((n >> 8) & 255) + 0.0722 * (n & 255)) / 255;
      own = ' style="background:' + bg + ';color:' + (lum > .55 ? '#14151A' : '#FFFFFF') + '"';
    }
    return '<div class="tile el eg' + g + (sm ? ' sm' : '') + '"' + own + '>'
      + '<b class="en">' + esc(String(e.n == null ? '' : e.n)) + '</b><b class="es">' + esc(e.s || '') + '</b>'
      + (svg ? '<i class="eb"' + (hex ? ' style="--tint:' + hex + '"' : '') + '>' + svg + '</i>' : '') + '</div>';
  }

  function tile(item, ctx, sm) {
    if (item.el) return elTile(item, ctx, sm);
    /* item.size 'lg': the logo as the card's picture rather than a bullet, at pop's .pop-lg scale. A 56px
       tile is a list marker; a 104px one is something a reader recognises from across a feed. */
    const lg = item.size === 'lg' && !sm ? ' lg' : '';
    /* item.badge: a brand mark shown as a logo, in its own colours on a white square, instead of a tinted
       glyph in a faint well. For dark or multi-colour marks (Bun, JSPM, Rush) that the well washes out. */
    if (item.badge && /^brand:/.test(item.icon || '')) {
      const logo = ctx.icon('brandfull:' + item.icon.slice(6)) || ctx.icon(item.icon, item.title);
      const hx = window.iconHex(item.icon, item.title);
      if (logo) return '<div class="tile badge' + (sm ? ' sm' : '') + lg + '"' + (hx ? ' style="--tint:' + hx + '"' : '') + '>' + logo + '</div>';
    }
    /* The title only, never the subtitle. A sub is prose ("The cost of being late") and the keyword
       matcher happily turned that into an AWS billing icon on a card about validation. An icon must
       be the thing the item names, so only the name gets a vote. */
    const hint = item.title;
    const svg = ctx.icon(item.icon, hint);
    if (!svg) return '';
    const bleed = window.iconBleeds(item.icon, hint);
    /* A mark in its own colour, when we know it. This is the difference between a reader recognising
       PostgreSQL and reading the word: tinting every glyph to one brand blue made the elephant, the
       snowflake and the Laravel mark the same lavender square. An AWS Architecture icon already IS a
       coloured tile and is left alone. */
    const hex = bleed ? null : window.iconHex(item.icon, hint);
    const cls = 'tile' + (sm ? ' sm' : '') + lg + (bleed ? ' bleed' : '') + (hex ? ' own' : '');
    const style = bleed ? ''
      : ' style="--tint:' + (hex || ctx.tint(item.icon, item.title)) + '"';
    return '<div class="' + cls + '"' + style + '>' + svg + '</div>';
  }

  function callout(c, ctx) {
    if (!c) return '';
    const tip = c.kind === 'tip';
    const glyph = ctx.icon(tip ? 'ui:bulb' : 'ui:alert') || '';
    return '<div class="callout' + (tip ? ' tip' : '') + '"><div class="dot">' + glyph + '</div>'
      + '<div class="d">' + rich(c.text) + '</div></div>';
  }

  /* A check row is either a plain string, or { text, kind } where kind is 'good' or 'bad'.
     design-rules.md already bans repeating one icon down a card, and a column of twelve identical
     ticks was breaking it on our own comparison card: the glyph was decoration, so it said nothing
     twelve times. A tick against a cross carries the meaning the words otherwise have to repeat. */
  function checks(list, ctx, cols) {
    const row = t => {
      const o = (t && typeof t === 'object') ? t : { text: t };
      const bad = o.kind === 'bad';
      const glyph = ctx.icon(bad ? 'ui:x' : 'ui:check') || '';
      return '<div class="check' + (bad ? ' bad' : o.kind === 'good' ? ' good' : '') + '">'
        + '<i>' + glyph + '</i><div class="d">' + rich(o.text) + '</div></div>';
    };
    return '<div class="checks"' + (cols ? ' style="--ccols:' + cols + '"' : '') + '>'
      + list.map(row).join('') + '</div>';
  }

  /* The console window: mac chrome, a filename, the language tag, numbered and coloured lines.
     Lives here rather than in code.js because `bento` puts the same block on a mixed card, and two
     implementations of a code block is how the two drift apart. `lines` is the family's budget. */
  function codeBlock(c, lines) {
    c = c || {};
    const all = String(c.body || '').split('\n');
    /* Silently slicing to the family's budget shipped a snippet that ended mid-statement: the last
       line was `await db.query('UPDATE ...',` with its arguments cut off, and the probe reported the
       card clean because nothing overflowed. A snippet that does not fit is the same class of problem
       as a count the card cannot honour, so it fails the render instead of being trimmed. */
    if (all.length > lines) {
      throw new Error('code snippet is ' + all.length + ' lines, budget is ' + lines
        + (c.file ? ' (' + c.file + ')' : '') + ' — shorten the snippet, never raise the budget');
    }
    const rows = all.slice(0, lines);
    const hl = new Set(c.highlight || []);
    /* window.HL escapes as it tokenizes; a language it does not know comes back escaped and plain. */
    const body = rows.map((l, i) =>
      '<div class="ln' + (hl.has(i + 1) ? ' on' : '') + '">'
      + '<span class="no">' + (i + 1) + '</span><span class="tx">' + window.HL(l || ' ', c.lang) + '</span></div>').join('');
    const tag = window.HL.label(c.lang);
    const bar = (c.file || tag)
      ? '<div class="bar"><u></u><u></u><u></u>'
        + (c.file ? '<div class="url">' + esc(c.file) + '</div>' : '<div class="grow"></div>')
        + (tag ? '<div class="lang">' + esc(tag) + '</div>' : '') + '</div>'
      : '';
    return '<div class="console skin-' + (c.skin || 'aws') + '"><div class="cshell">'
      + bar + '<div class="codeblock">' + body + '</div></div></div>';
  }

  /* The DNS hop diagram, ported as a still from video-content-pipeline/core/templates/hop.js so a post
     reads as the same picture the video walks around. The resolver is a hub, not a stage in a pipeline:
     it asks root, TLD and the authoritative server in turn and each answers back, so every exchange is a
     pair of bowed arcs (query out, answer back on the other side of the chord). A left-to-right row of
     arrow glyphs cannot show the return path, which is why this is SVG and not the `diagram` flow.
     Drawn in one viewBox, so it scales with its box and with --fit as a single unit.
     hop: {active, seen?, lit?: [[from, to], ...] | 'all', pk?: {text, back?, on?: [from, to], at?: [x, y]}, nodes?: [{label, sub, icon}]}
     `lit` is directed: [1,2] is the resolver asking root, [2,1] is root answering. The last entry is the
     exchange the card is about (full strength); earlier ones are history (dimmed, colour kept). */
  const HOP_NODES = [
    { label: 'You', sub: 'browser', icon: 'ui:app-window' },
    { label: 'Resolver', sub: 'local DNS', icon: 'ui:network' },
    { label: 'Root', sub: 'the dot', icon: 'ui:globe' },
    { label: 'TLD', sub: '.com', icon: 'ui:database' },
    { label: 'Authoritative', sub: 'source of truth', icon: 'ui:server' },
    { label: 'Web server', sub: 'example.com', icon: 'ui:cloud' },
  ];
  /* The video's arrangement folded into a portrait box: You and Resolver share a line, Root high, TLD on
     the resolver's line, Authoritative low, all three in the right column; Web server under You. */
  const HOP = { w: 960, h: 548, nw: 236, nh: 128, am: 12 };
  const HOP_AT = [[0, 210], [318, 210], [724, 0], [724, 210], [724, 420], [0, 420]];
  /* Bows keep the video's signs (the topology is the same) at magnitudes scaled to shorter chords. */
  const HOP_LINKS = [
    { a: 0, b: 1, qb: -26, ab: 26 }, { a: 1, b: 2, qb: -40, ab: 24 }, { a: 1, b: 3, qb: -56, ab: 40 },
    { a: 1, b: 4, qb: 64, ab: 58 }, { a: 0, b: 5, qb: -26, ab: 26 },
  ];
  const hopC = i => ({ x: HOP_AT[i][0] + HOP.nw / 2, y: HOP_AT[i][1] + HOP.nh / 2 });
  function hopAnchor(i, b) {
    const a = hopC(i), dx = b.x - a.x, dy = b.y - a.y;
    const sx = dx ? (HOP.nw / 2 + HOP.am) / Math.abs(dx) : Infinity;
    const sy = dy ? (HOP.nh / 2 + HOP.am) / Math.abs(dy) : Infinity;
    const s = Math.min(sx, sy);
    return { x: a.x + dx * s, y: a.y + dy * s };
  }
  function hopArc(from, to, bow) {
    const a = hopAnchor(from, hopC(to)), b = hopAnchor(to, hopC(from));
    const dx = b.x - a.x, dy = b.y - a.y, L = Math.hypot(dx, dy) || 1, nx = -dy / L, ny = dx / L;
    const c1 = { x: a.x + dx * .28 + nx * bow, y: a.y + dy * .28 + ny * bow };
    const c2 = { x: a.x + dx * .72 + nx * bow, y: a.y + dy * .72 + ny * bow };
    const at = q => { const m = 1 - q, w = [m * m * m, 3 * m * m * q, 3 * m * q * q, q * q * q];
      return { x: w[0] * a.x + w[1] * c1.x + w[2] * c2.x + w[3] * b.x, y: w[0] * a.y + w[1] * c1.y + w[2] * c2.y + w[3] * b.y }; };
    const f = v => Math.round(v * 10) / 10;
    return { d: 'M' + f(a.x) + ' ' + f(a.y) + 'C' + f(c1.x) + ' ' + f(c1.y) + ' ' + f(c2.x) + ' ' + f(c2.y) + ' ' + f(b.x) + ' ' + f(b.y), at: at };
  }
  /* 'q' is the query arc (a asks b), 'a' the answer arc (b replies to a) */
  function hopKey(e) {
    for (let i = 0; i < HOP_LINKS.length; i++) {
      const l = HOP_LINKS[i];
      if (l.a === e[0] && l.b === e[1]) return i + 'q';
      if (l.a === e[1] && l.b === e[0]) return i + 'a';
    }
    return null;
  }
  /* an icon string from ctx.icon, re-rooted as a positioned child svg */
  const place = (svg, x, y, s) => String(svg || '')
    .replace(/<svg\b([^>]*)>/, (m, attrs) => '<svg' + attrs.replace(/\s(width|height|class)="[^"]*"/g, '')
      + ' x="' + x + '" y="' + y + '" width="' + s + '" height="' + s + '">');
  function hop(h, ctx) {
    h = h || {};
    const nodes = h.nodes || HOP_NODES, act = h.active == null ? -1 : h.active;
    const seen = h.seen == null ? act : h.seen, all = h.lit === 'all';
    const trail = all ? [] : (h.lit || []).map(hopKey).filter(k => k !== null);
    const live = new Set(all ? [] : trail.slice(-1)), past = new Set(trail.slice(0, -1));
    let chip = null;
    const arcs = HOP_LINKS.map((l, i) => {
      const q = hopArc(l.a, l.b, l.qb), a = hopArc(l.b, l.a, -l.ab);
      return [['q', q], ['a', a]].map(([k, arc]) => {
        const key = i + k, on = all || live.has(key), was = past.has(key);
        /* the chip rides the arc it names (pk.on, a directed edge), else the live one */
        const named = h.pk && h.pk.on && hopKey(h.pk.on) === key;
        if (named || (!chip && live.has(key))) chip = arc.at(.5);
        const cls = 'hop-arc' + (k === 'a' ? ' back' : '') + (on ? ' live' : was ? ' seen' : '');
        const mk = on || was ? ' marker-end="url(#hop-m' + k + (on ? '' : 's') + ')"' : '';
        return '<path class="' + cls + '" d="' + arc.d + '"' + mk + '/>';
      }).join('');
    }).join('');
    const ns = nodes.map((n, i) => {
      const x = HOP_AT[i][0], y = HOP_AT[i][1], cls = 'hop-node' + (i === act ? ' hot' : i < seen ? ' seen' : '');
      return '<g class="' + cls + '"><rect x="' + x + '" y="' + y + '" width="' + HOP.nw + '" height="' + HOP.nh + '" rx="22"/>'
        + place(ctx.icon(n.icon, n.label), x + HOP.nw / 2 - 19, y + 16, 38)
        + '<text class="rn" x="' + (x + HOP.nw / 2) + '" y="' + (y + 86) + '">' + esc(n.label) + '</text>'
        + '<text class="rs" x="' + (x + HOP.nw / 2) + '" y="' + (y + 112) + '">' + esc(n.sub) + '</text></g>';
    }).join('');
    let pk = '';
    if (h.pk && h.pk.text) {
      const p = h.pk.at ? { x: h.pk.at[0], y: h.pk.at[1] } : chip;
      if (p) {
        const w = Math.round(String(h.pk.text).length * 12.6 + 34);    // JetBrains Mono: .6em at 21px, plus padding
        const x = Math.max(0, Math.min(HOP.w - w, p.x - w / 2)), y = p.y - 21;
        pk = '<g class="hop-pk' + (h.pk.back ? ' back' : '') + '"><rect x="' + x + '" y="' + y + '" width="' + w + '" height="42" rx="11"/>'
          + '<text x="' + (x + w / 2) + '" y="' + (y + 28) + '">' + esc(h.pk.text) + '</text></g>';
      }
    }
    const marker = (id, cls) => '<marker id="' + id + '" viewBox="0 0 10 10" refX="8.5" refY="5" markerWidth="4.6" markerHeight="4.6" orient="auto">'
      + '<path class="' + cls + '" d="M0 1L9 5L0 9Z"/></marker>';
    return '<svg class="hop" viewBox="-6 -6 ' + (HOP.w + 12) + ' ' + (HOP.h + 12) + '" preserveAspectRatio="xMidYMid meet">'
      + '<defs>' + marker('hop-mq', 'mq') + marker('hop-ma', 'ma') + marker('hop-mqs', 'mq s') + marker('hop-mas', 'ma s') + '</defs>'
      + arcs + ns + pk + '</svg>';
  }

  /* The web storage map with its limit bars, ported from the "two kinds of limit" slide of
     video-content-pipeline/projects/where-app-stores-data (s55 + s57) so a post reads as the video's
     picture. Fixed-limit rows fill in the accent and stop at one shared ceiling line; quota rows fill in
     the second accent to the end of the track, because their only limit is the origin's whole budget.
     limits: {active?: row index or [indexes], lit?: 'all' | 'none', rows?: [{name, role, value, kind: 'fixed'|'quota'}]}
     `active` lights one row and dims the others, the way LH.hop lights one server. */
  const LIMIT_ROWS = [
    { name: 'Cookies', role: 'HTTP state', value: '~4 KB each', kind: 'fixed' },
    { name: 'sessionStorage', role: 'Per tab', value: '~5 MB', kind: 'fixed' },
    { name: 'localStorage', role: 'Key-value', value: '~5 MB', kind: 'fixed' },
    { name: 'IndexedDB', role: 'Local database', value: 'origin quota', kind: 'quota' },
    { name: 'Cache API', role: 'Requests', value: 'origin quota', kind: 'quota' },
    { name: 'OPFS', role: 'Files', value: 'origin quota', kind: 'quota' },
  ];
  function limits(l) {
    l = l || {};
    const rows = l.rows || LIMIT_ROWS, all = l.lit === 'all', none = l.lit === 'none';
    /* `active` is one row or several: Cache API and OPFS share a slide */
    const act = [].concat(l.active == null ? [] : l.active);
    return '<div class="lim' + (all ? ' all' : '') + '">' + rows.map((r, i) => {
      const on = all || act.includes(i), dim = !all && !none && act.length && !act.includes(i);
      return '<div class="lim-row ' + r.kind + (on ? ' on' : '') + (dim ? ' dim' : '') + '">'
        + '<div class="lim-n">' + esc(r.name) + '</div>'
        + '<div class="lim-r">' + esc(r.role) + '</div>'
        + '<div class="lim-t"><i' + (none ? ' style="width:0"' : '') + '></i>'
        + (r.kind === 'fixed' && (all || on) ? '<u></u>' : '') + '</div>'
        + '<div class="lim-v">' + esc(r.value) + '</div></div>';
    }).join('') + '</div>';
  }

  /* The context budget bar, ported from the "everything competes for the same room" slide of
     video-content-pipeline/projects/ai-context-window (s10) so a post reads as the video's picture: six
     segments in the video's own colours run edge to edge into a red limit line, with a legend under the
     bar because 4:5 has no room for the video's staggered labels.
     budget: {active?: index or [indexes], lit?: 'all' | 'none', over?: label, segs?: [{name, w, c}]}
     `active` lights segments and dims the rest, like LH.limits; `none` draws the empty track; `over`
     adds one more segment past the limit line, the thing that no longer fits. */
  const BUDGET_SEGS = [
    { name: 'Your prompt', w: 10, c: '#8A6220' },
    { name: 'Previous messages', w: 21, c: '#8F5608' },
    { name: 'System instructions', w: 11, c: '#614E8A' },
    { name: 'Documents', w: 26, c: '#475E78' },
    { name: 'Tool results', w: 16, c: '#3D6E64' },
    { name: 'Generated output', w: 16, c: '#6DC28E' },
  ];
  function budget(b) {
    b = b || {};
    const segs = b.segs || BUDGET_SEGS, all = b.lit === 'all' || (b.lit == null && b.active == null), none = b.lit === 'none';
    const act = [].concat(b.active == null ? [] : b.active);
    const state = i => all ? ' on' : (act.includes(i) ? ' on' : (act.length ? ' dim' : ''));
    const bar = segs.map((g, i) => '<i class="bud-s' + state(i) + '" style="flex:' + g.w + ' 0 0;background:'
      + (none ? 'transparent' : g.c) + '"></i>').join('');
    const legend = segs.map((g, i) => '<div class="bud-l' + state(i) + '"><i style="background:' + g.c + '"></i>'
      + '<span>' + esc(g.name) + '</span></div>').join('');
    return '<div class="card bud' + (b.over ? ' over' : '') + '" style="flex:none">'
      + '<div class="bud-h"><span>The context budget</span><span class="lim">The limit</span></div>'
      + '<div class="bud-w"><div class="bud-b">' + bar + '</div><u></u>'
      + (b.over ? '<div class="bud-o"><span>' + esc(b.over) + '</span></div>' : '') + '</div>'
      + '<div class="bud-g">' + legend + '</div></div>';
  }

  /* ---- the alive kit, ported from video-content-pipeline (core/components/cast.js, fx.js and the desk
     and cabinet templates of projects/ai-context-window) as still pictures: no beats, no motion, the frame
     the video would show once everything has landed. Files come from the project's assets/ via
     window.ASSETS['img:<rel>'] (renderer/assets.js projectRefs). */
  const asset = rel => (window.ASSETS && window.ASSETS['img:' + rel]) || '';

  /* Emoji stickers over the whole card. emoji: [{e, x, y, size?, tilt?}], x/y in % of the stage, size in
     stage px. A layer of its own (pointer-free, above #body) so no layout has to make room for them. */
  function stickers(list) {
    return '<div class="stk">' + (list || []).map(m => '<img class="stk-i" alt="" src="' + asset('emoji/' + m.e + '.png') + '"'
      + (m.at ? ' data-at="' + esc(m.at) + '"' : '')
      + ' style="left:' + (m.x == null ? 86 : m.x) + '%;top:' + (m.y == null ? 17 : m.y) + '%;width:' + (m.size || 120) + 'px;transform:translate(-50%,-50%) rotate(' + (m.tilt || 0) + 'deg)">').join('') + '</div>';
  }

  /* emoji[].at: 'headline' places the sticker from the headline as it finally rendered, after the fit
     pass: beside its widest line when the space to the right holds it, otherwise above its top-right
     corner. Fixed x/y went stale every time the type size or the copy changed, and the sticker landed on
     the words. x/y stay the fallback when neither spot has room. Runs after window.fit(). */
  function placeStickers() {
    const st = document.getElementById('stage'), h1 = st && st.querySelector('#body .h1, #body .tr-h');
    if (!h1) return;
    const C = window.CANVAS, sr = st.getBoundingClientRect(), hb = h1.getBoundingClientRect();
    const rg = document.createRange(); rg.selectNodeContents(h1);
    const right = Math.max(...[...rg.getClientRects()].map(r => r.right - sr.left));
    const top = hb.top - sr.top, bottom = hb.bottom - sr.top;
    const hdr = st.querySelector('.hdr'), floor = hdr ? hdr.getBoundingClientRect().bottom - sr.top : C.hdr;
    /* every line of text on the card, so a spot is taken only when the sticker clears all of them */
    const words = [], walk = document.createTreeWalker(st.querySelector('#body') || st, NodeFilter.SHOW_TEXT);
    for (let n; (n = walk.nextNode());) {
      if (!n.textContent.trim()) continue;
      const r = document.createRange(); r.selectNodeContents(n);
      for (const b of r.getClientRects()) words.push({ l: b.left - sr.left, r: b.right - sr.left, t: b.top - sr.top, b: b.bottom - sr.top });
    }
    const clear = (x, y, w, h) => words.every(b => b.r <= x - w / 2 || b.l >= x + w / 2 || b.b <= y - h / 2 || b.t >= y + h / 2);
    for (const el of st.querySelectorAll('.stk-i[data-at="headline"]')) {
      const box = el.getBoundingClientRect(), w = box.width, h = box.height, gap = 16;
      const spots = [
        [(right + C.safe.r) / 2, Math.max((top + bottom) / 2, floor + h / 2 + gap)],   // beside the headline
        [C.safe.r - w / 2 - 8, top - gap - h / 2],                                     // above its right end
      ].filter(([x, y]) => x - w / 2 >= right - 1 || y + h / 2 <= top);
      /* neither spot free (a full-width headline right under the header): walk down the right edge for the
         first place that clears every word, usually the empty end of a card */
      for (let y = floor + h / 2; y + h / 2 <= C.h - C.ftr; y += 12) spots.push([C.safe.r - w / 2 - 8, y]);
      spots.splice(0, spots.length, ...spots.filter(([x, y]) => x + w / 2 <= C.safe.r + 1 && y - h / 2 >= floor && clear(x, y, w, h)));
      if (!spots.length) continue;
      const [x, y] = spots[0];
      el.style.left = (x / C.w * 100) + '%'; el.style.top = (y / C.h * 100) + '%';
    }
  }

  /* The character on a light sticker card (line art loses its outline on a dark ground), a name tag in
     the ring colour, and a speech bubble of 3-7 words beside it. cast: {src, name?, bubble?, side?: 'l'|'r'} */
  function cast(c) {
    if (!c || !c.src) return '';
    return '<div class="cast' + (c.side === 'r' ? ' r' : '') + '">'
      + '<div class="cst"><div class="cst-card"><img alt="" src="' + asset(c.src) + '"></div>'
      + (c.name ? '<b>' + esc(c.name) + '</b>' : '') + '</div>'
      + (c.bubble ? '<div class="bub">' + rich(c.bubble) + '</div>' : '') + '</div>';
  }

  /* The desk: wood surface and front edge, the cream notebook of pages, loose pages piled on it, and pages
     going over the right edge (what gets pushed off). desk: {title?, pages: [str | {t, hot}], pile?: n,
     off?: [str], label?} */
  function desk(d) {
    d = d || {};
    const pages = (d.pages || []).map(p => typeof p === 'string' ? { t: p } : p);
    const nb = pages.length ? '<div class="dsk-nb' + (d.off ? ' left' : '') + '"><div class="nh">' + esc(d.title || 'On the desk') + '</div>'
      + pages.map(p => '<div class="pg' + (p.hot ? ' hot' : '') + '"><b>' + rich(p.t) + '</b></div>').join('') + '</div>' : '';
    /* deterministic scatter: the same spec always draws the same pile */
    const pile = Array.from({ length: d.pile || 0 }, (_, i) => {
      const x = 6 + ((i * 37) % 80), y = 8 + ((i * 53) % 62), r = ((i * 29) % 34) - 17;
      return '<i class="lp" style="left:' + x + '%;top:' + y + '%;transform:rotate(' + r + 'deg)"></i>';
    }).join('');
    const off = (d.off || []).map((t, i) => '<div class="off" style="top:' + (10 + i * 27) + '%;transform:rotate(' + (8 + i * 9) + 'deg)"><b>' + rich(t) + '</b></div>').join('');
    return '<div class="dsk"><div class="dsk-top">' + pile + nb + off + '</div><div class="dsk-front"></div>'
      + (d.label ? '<div class="scn-cap">' + esc(d.label) + '</div>' : '') + '</div>';
  }

  /* Desk beside the filing cabinet (the video's s22): the small desk is context, the cabinet with its open
     drawer of folders is memory. cabinet: {folders: [str], hot?: index, context?, memory?} */
  function cabinet(c) {
    c = c || {};
    const f = (c.folders || []).map((t, i) => '<div class="fold' + (i === c.hot ? ' hot' : '') + '"><b>' + rich(t) + '</b></div>').join('');
    return '<div class="cab">'
      + '<div class="cab-l"><div class="dsk mini"><div class="dsk-top"><div class="dsk-nb"><div class="nh">This chat</div>'
      + '<div class="pg"><b>Messages</b></div><div class="pg"><b>Docs</b></div></div></div><div class="dsk-front"></div></div>'
      + '<div class="scn-cap">' + esc(c.context || 'Context window') + '</div></div>'
      + '<div class="cab-r"><div class="cab-body"><div class="cab-open">' + f + '</div><div class="cab-dr"><i></i></div><div class="cab-dr"><i></i></div></div>'
      + '<div class="scn-cap acc">' + esc(c.memory || 'Memory') + '</div></div></div>';
  }

  /* A chat app, the relatable artefact (cloud-vs-devops draws a code editor, a browser and a bill the same
     way). chat: {title?, msgs: [{from: 'you'|'ai', text, mark?} | {divider: text}], note?} */
  function chat(c, ctx) {
    c = c || {};
    const row = m => m.divider != null
      ? '<div class="cht-div"><span>' + esc(m.divider) + '</span></div>'
      : '<div class="cht-m ' + (m.from === 'you' ? 'you' : 'ai') + '">'
        + (m.from === 'you' ? '' : '<div class="cht-av">AI</div>')
        + '<div class="cht-b">' + (m.mark ? '<span class="cht-mk">' + (ctx.icon(m.mark) || '') + '</span>' : '') + rich(m.text) + '</div></div>';
    return '<div class="cht"><div class="cht-bar"><i></i><i></i><i></i><span>' + esc(c.title || 'Chat') + '</span></div>'
      + '<div class="cht-body">' + (c.msgs || []).map(row).join('') + '</div>'
      + (c.note ? '<div class="cht-note">' + esc(c.note) + '</div>' : '') + '</div>';
  }

  /* One picture per card: spec.scene = {kind: 'desk' | 'cabinet' | 'chat' | 'budget', ...that helper's fields} */
  function scene(sc, ctx) {
    if (!sc) return '';
    const inner = sc.kind === 'desk' ? desk(sc) : sc.kind === 'cabinet' ? cabinet(sc)
      : sc.kind === 'chat' ? chat(sc, ctx) : sc.kind === 'budget' ? budget(sc) : '';
    return '<div class="scn" style="flex:none">' + inner + '</div>';
  }

  /* The feature table under a comparison: one row per attribute, a tick, a cross or a phrase per side.
     table: {label?, rows: [{label, left, right}]}, with the column titles from left/right. */
  function ftable(t, left, right, ctx) {
    if (!t || !t.rows || !t.rows.length) return '';
    const mark = v => v === true ? '<i class="yes">' + (ctx.icon('ui:check') || '') + '</i>'
      : v === false ? '<i class="no">' + (ctx.icon('ui:x') || '') + '</i>'
      : '<span>' + rich(v == null ? '' : v) + '</span>';
    return '<div class="ftable" data-trim><div class="fr fh">'
      + '<div class="fc">' + esc(t.label || 'Feature') + '</div>'
      + '<div class="fv">' + esc(left || '') + '</div><div class="fv">' + esc(right || '') + '</div></div>'
      + t.rows.map(r => '<div class="fr"><div class="fc">' + rich(r.label || '') + '</div>'
        + '<div class="fv">' + mark(r.left) + '</div><div class="fv">' + mark(r.right) + '</div></div>').join('')
      + '</div>';
  }

  /* The video's opening cards: one per platform, an optional struck-out row under them for what the
     piece is not about. trio: {items: [{icon, title, sub}], strike?: {label, text, note}} */
  function trio(t, ctx) {
    t = t || {};
    const cards = (t.items || []).map(it => '<div class="trio-c">'
      + '<div class="trio-i">' + (ctx.icon(it.icon, it.title) || '') + '</div>'
      + '<div class="t sm">' + esc(it.title) + '</div>'
      + (it.sub ? '<div class="trio-s">' + esc(it.sub) + '</div>' : '') + '</div>').join('');
    const s = t.strike ? '<div class="trio-x"><span class="trio-s">' + esc(t.strike.label) + '</span>'
      + '<s>' + esc(t.strike.text) + '</s><span class="trio-s">' + esc(t.strike.note || '') + '</span></div>' : '';
    return '<div class="trio"><div class="trio-row">' + cards + '</div>' + s + '</div>';
  }

  /* Questions with their answers held back: the video's checklist slide with every answer slot left
     open. ask: ['Is it a setting?', ...] */
  function ask(list) {
    return '<div class="card ask" style="flex:none">' + list.map(q => '<div class="ask-r">'
      + '<div class="ask-q">' + rich(q) + '</div><div class="ask-a">?</div></div>').join('') + '</div>';
  }

  /* The published video as a compact card under a standalone design: the live thumbnail with a play
     badge on the left, the label and the short link on the right, so a single image carries the video it
     came from without becoming an end card. Reads the image the same way the carousel CTA does
     (spec.image.src, inlined as 'img:<file>'). video: {label, title, url} */
  function video(v, spec, ctx) {
    const src = spec.image && window.ASSETS && window.ASSETS['img:' + spec.image.src];
    if (!v || !src) return '';
    const s = n => 'calc(' + n + 'px * var(--fit))';
    return '<div class="card vid" style="flex:none;display:flex;align-items:center;gap:' + s(26) + ';padding:' + s(18) + '">'
      + '<div style="position:relative;flex:none;width:44%;border-radius:' + s(14) + ';overflow:hidden;box-shadow:0 0 0 2px var(--c-line)">'
      + '<img src="' + src + '" alt="" style="display:block;width:100%;aspect-ratio:16/9;object-fit:cover">'
      + '<div style="position:absolute;' + (spec.image.play === 'corner' ? 'right:4%;bottom:6%' : 'left:50%;top:50%;transform:translate(-50%,-50%)') + ';width:' + s(74) + ';height:' + s(52) + ';border-radius:' + s(14)
      + ';background:#FF0033;display:grid;place-items:center;box-shadow:0 6px 20px rgba(0,0,0,.4)">'
      + '<div style="width:0;height:0;border-style:solid;border-width:' + s(12) + ' 0 ' + s(12) + ' ' + s(20)
      + ';border-color:transparent transparent transparent #fff;margin-left:' + s(4) + '"></div></div></div>'
      + '<div style="min-width:0;flex:1;display:flex;flex-direction:column;gap:' + s(8) + '">'
      + (v.label ? '<div class="sub" style="text-transform:uppercase;letter-spacing:.08em;font-weight:700;color:var(--c-ink3)">' + esc(v.label) + '</div>' : '')
      + (v.title ? '<div class="t sm">' + rich(v.title) + '</div>' : '')
      + (v.url ? '<div style="font-family:var(--f-mono);font-weight:700;color:var(--c-accent);font-size:calc(24px * var(--ts) * var(--fit))">' + esc(v.url) + '</div>' : '')
      + '</div></div>';
  }

  window.LH = { esc, rich, pad2, head, tile, callout, checks, codeBlock, hop, limits, budget, trio, ask, video,
    stickers, placeStickers, cast, desk, cabinet, chat, scene, ftable };
})();
