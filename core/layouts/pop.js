/* Neo-brutalist pop: a saturated colour-blocked ground, cream cards with a thick ink outline and a hard
   offset shadow, a headline whose key phrase sits on a highlighter block, 3D stickers and a character
   breaking the frame. Built for resilience-braandly, where the dark sets read as text in boxes and the
   brief was "pop and lively". Pair it with a pop-* style (core/style.js), which sets the ground; the
   look itself lives in core/styles/pop.css, scoped to .deco-pop.
   spec.pop = 'versus' | 'grid' | 'steps' | 'chain' picks the body:
     versus  compare.left / compare.right, each {title, sub, items[]}; left is the struck myth
     grid    items[] {title, sub, icon, body, do}, two by two
     steps   items[] {title, body}, a numbered zig-zag
     chain   items[] {title, sub, icon, body, missing?, logos[]}; a missing item is the dashed box with a "?"
     stops   stops[] {title, body, logos[]}: a whole route, numbered, in two columns (backend-one-click)
     cover   pair {from, to: {icon, text, label}}, the carousel's opening claim drawn as two cards; swipe = the closing pill
     code    snippet (or code) {file, lang, body, highlight[]} in an outlined editor; items[] become pills under it,
             shot an inset screenshot, logos[] a row of marks
     shot    shot {src, caption}: a screenshot in a browser frame; snippet / items as for code
     cta     image.src (the video thumbnail), link, action.items: the video card that closes a carousel
   Built for mcp-server-tutorial: cover, code, shot, cta, logos[] (on chain/steps items, versus sides and the spec;
   'brand:x' is an icon, any other string a file in the project's assets/), and spec.slide/slides, which draws the
   N / M tag and sends the render to out/carousel (renderer/batch.js).
   spec.cast {src, name, bubble} adds the character row; spec.emoji the stickers (core/registry.js).
   spec.big: larger cards and type, the body centred in the room the headline leaves (backend-one-click singles);
   spec.source: a small line at the foot, e.g. the full video's link. */
defineLayout({
  name: 'pop',
  families: {
    portrait: { capacity: 5, lines: 12 }, 'portrait-tall': { capacity: 6, lines: 18 },
    square: { capacity: 4, lines: 9 }, landscape: { capacity: 4, lines: 9 },
  },
  fit: { scales: [1, 0.95, 0.9, 0.85, 0.8], degrade: ['tighten'] },
  html(spec, ctx) {
    const H = window.LH, kind = spec.pop || 'grid';
    const no = spec.slide && spec.slides ? '<span class="pop-no">' + spec.slide + ' / ' + spec.slides + '</span>' : '';
    const head = '<div class="pop-head">' + no + '<h1 class="h1 pop-h">' + H.rich(spec.headline) + '</h1>'
      + (spec.kicker ? '<div class="pop-k">' + H.rich(spec.kicker) + '</div>' : '') + '</div>';
    // a brand mark is a filled path; the outline treatment below is for the line-drawn ui: set
    const icon = it => it.icon ? '<i class="pop-ic' + (/^brand:/.test(it.icon) ? ' brand' : '') + '">' + (ctx.icon(it.icon, it.title) || '') + '</i>' : '';
    const X = ctx.icon('ui:x') || '✕', OK = ctx.icon('ui:check') || '✓';
    const img = rel => (window.ASSETS && window.ASSETS['img:' + rel]) || '';
    /* a mark on a cream badge: the logo in its own colours when the brand ships one, else the ink glyph */
    const logo = l => '<i class="pop-lg">' + (/^[a-z]+:/.test(l)
      ? (/^brand:/.test(l) && ctx.icon('brandfull:' + l.slice(6))) || ctx.icon(l) || ''
      : '<img alt="" src="' + img(l) + '">') + '</i>';
    const logos = (list, cls) => list && list.length ? '<div class="pop-lgs' + (cls ? ' ' + cls : '') + '">' + list.map(logo).join('') + '</div>' : '';
    const shot = (sh, sm) => sh && sh.src ? '<div class="pop-card pop-shot' + (sm ? ' sm' : '') + '"><div class="pop-sbar"><u></u><u></u><u></u></div>'
      + '<img alt="" src="' + img(sh.src) + '">' + (sh.caption ? '<span class="pop-tag pop-cap">' + H.esc(sh.caption) + '</span>' : '') + '</div>' : '';
    const code = c => c ? '<div class="pop-code">' + H.codeBlock(c, ctx.cfg.lines) + '</div>' : '';
    const pills = () => ctx.items.length ? '<div class="pop-pills">' + ctx.items.map((it, i) => '<div class="pop-card pop-pill c' + (i % 4) + '">'
      + '<b>' + H.esc(it.title) + '</b>' + (it.body ? '<span>' + H.rich(it.body) + '</span>' : '') + '</div>').join('') + '</div>' : '';
    let body = '';
    if (kind === 'versus') {
      const c = spec.compare || {};
      const side = (s, bad) => '<div class="pop-card pop-vs ' + (bad ? 'bad' : 'good') + '">'
        + '<span class="pop-tag">' + H.esc(s.sub || (bad ? 'Myth' : 'Reality')) + '</span>'
        + '<div class="pop-t">' + H.rich(s.title) + '</div>' + logos(s.logos)
        + (s.items || []).map(r => { const t = typeof r === 'string' ? r : r.text;
          /* an item's own kind wins over its side, as in the comparison layout */
          const no = r && r.kind ? r.kind === 'bad' : bad;
          return '<div class="pop-row' + (no ? ' no' : ' yes') + '"><i class="pop-mk">' + (no ? X : OK) + '</i><span>' + H.rich(t) + '</span></div>'; }).join('')
        + '</div>';
      /* compare.leftIsBad: false keeps the left column straight (two real sides, not a myth and its fix) */
      body = '<div class="pop-versus">' + side(c.left || {}, c.leftIsBad !== false) + side(c.right || {}, false) + '</div>';
    } else if (kind === 'grid') {
      body = '<div class="pop-grid">' + ctx.items.map((it, i) => '<div class="pop-card pop-cell c' + (i % 4) + '">'
        + '<div class="pop-top">' + icon(it) + '<div class="pop-t">' + H.esc(it.title) + '</div></div>'
        + (it.body ? '<div class="pop-d">' + H.rich(it.body) + '</div>' : '')
        + (it.do ? '<div class="pop-do">' + H.rich(it.do) + '</div>' : '') + '</div>').join('') + '</div>';
    } else if (kind === 'steps') {
      body = '<div class="pop-steps">' + ctx.items.map((it, i) => '<div class="pop-card pop-step s' + (i % 2) + '">'
        + '<b class="pop-n">' + (i + 1) + '</b><div><div class="pop-t">' + H.esc(it.title) + '</div>'
        + (it.body ? '<div class="pop-d">' + H.rich(it.body) + '</div>' : '') + '</div>'
        + (it.logo ? logo(it.logo) : '') + '</div>').join('') + '</div>';
    } else if (kind === 'chain') {
      body = '<div class="pop-chain">' + ctx.items.map((it, i) => (i ? '<div class="pop-arw' + (it.missing ? ' miss' : '') + '"></div>' : '')
        + '<div class="pop-card pop-node' + (it.missing ? ' miss' : '') + '">'
        + (it.missing ? '<b class="pop-q">?</b>' : icon(it))
        + '<div class="pop-nx"><div class="pop-t">' + H.esc(it.title) + '</div>'
        + (it.body || it.sub ? '<div class="pop-d">' + H.rich(it.body || it.sub) + '</div>' : '') + '</div>'
        + logos(it.logos) + (it.missing ? '<span class="pop-tag">' + H.esc(it.sub || 'Missing') + '</span>' : '') + '</div>').join('') + '</div>';
    } else if (kind === 'stops') {
      /* a whole route as two columns of numbered rows: the stop, its job, its tools. Read from spec.stops, not items,
         so the family's capacity (5) does not cap a 13-stop route */
      const st = spec.stops || [], half = Math.ceil(st.length / 2);
      const row = (r, i) => '<div class="pop-card pop-stop c' + (i % 4) + '"><b class="pop-n">' + (i + 1) + '</b>'
        + '<div class="pop-sx"><div class="pop-t">' + H.esc(r.title) + '</div>' + (r.body ? '<div class="pop-d">' + H.rich(r.body) + '</div>' : '') + '</div>'
        + logos(r.logos) + '</div>';
      body = '<div class="pop-stops">' + [st.slice(0, half), st.slice(half)]
        .map((l, k) => '<div class="pop-sc">' + l.map((r, j) => row(r, j + k * half)).join('') + '</div>').join('') + '</div>';
    } else if (kind === 'cover') {
      const p = spec.pair || {};
      const card = (r, hot) => '<div class="pop-card pop-pc' + (hot ? ' hot' : '') + '">' + (r.icon ? logo(r.icon) : '')
        + '<div><div class="pop-mono">' + H.esc(r.text) + '</div>' + (r.label ? '<div class="pop-d">' + H.rich(r.label) + '</div>' : '') + '</div></div>';
      body = '<div class="pop-pair">' + card(p.from || {}, false) + '<div class="pop-arw"></div>' + card(p.to || {}, true) + '</div>' + logos(spec.logos);
    } else if (kind === 'code') {
      body = code(spec.snippet || spec.code) + pills() + shot(spec.shot, true) + logos(spec.logos);
    } else if (kind === 'shot') {
      body = shot(spec.shot) + code(spec.snippet) + pills() + logos(spec.logos);
    } else if (kind === 'cta') {
      const th = spec.image && img(spec.image.src);
      body = (th ? '<div class="pop-card pop-vid"><img alt="" src="' + th + '"><i class="pop-play"></i></div>' : '')
        + (spec.link ? '<div class="pop-link"><i></i>' + H.esc(spec.link) + '</div>' : '')
        + (spec.action && spec.action.items ? '<div class="pop-card pop-list">' + spec.action.items.map(t => '<div class="pop-row"><i class="pop-mk ok">' + OK + '</i><span>' + H.rich(t) + '</span></div>').join('') + '</div>' : '');
    }
    const c = spec.cast;
    const cast = c && c.src ? '<div class="pop-cast"><div class="pop-av"><img alt="" src="'
      + ((window.ASSETS && window.ASSETS['img:' + c.src]) || '') + '">' + (c.name ? '<b>' + H.esc(c.name) + '</b>' : '') + '</div>'
      + (c.bubble ? '<div class="pop-bub">' + H.rich(c.bubble) + '</div>' : '') + '</div>' : '';
    const call = spec.callout ? '<div class="pop-call">' + H.rich(spec.callout.text) + '</div>'
      : spec.swipe ? '<div class="pop-call pop-swipe">' + H.esc(spec.swipe) + ' →</div>' : '';
    /* spec.source: one small line under the foot pointing at the full video */
    const src = spec.source ? '<div class="pop-src">' + H.rich(spec.source) + '</div>' : '';
    return '<div class="pop' + (spec.big ? ' big' : '') + '">' + head + body + '<div class="pop-foot">' + cast + call + '</div>' + src + '</div>';
  },
});
