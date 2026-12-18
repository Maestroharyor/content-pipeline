/* Trace: one request followed stop by stop, in the backend-one-click video's own drawing language (a transit map on
   charcoal). Every slide carries the same route strip at the top, so a swipe reads as the train moving one station on;
   under it a headline, a small scene built from the video's pieces (station cards, thick line-coloured arrows, cream
   tickets, chips, stamps, characters) and one line that says what the stop is for.
   Pair it with the `trace` style (core/style.js); the look is core/styles/look-trace.css, scoped to .deco-trace.
     route    [{name, c}]: the stations, in order; c is the line colour b|r|g|a|v|t (blue request path, rose money,
              green async, amber delivery, violet infrastructure, teal watching), as in the video
     stop     index into route of the station this slide is at; -1 = the click, before the first station; 'all' = lit
     eyebrow  the small line over the headline; c the slide's own colour (default: its station's)
     trace    {h, items[], edges[]}: the scene, a fixed h-tall box on the 960px column, items placed by x/y/w/h
              items: {id, k, x, y, w, h?, c?, ...} with k =
                st     station card: icon ('brand:x' | 'ui:x') or who (a project image), label, sub, row (side by side), big (a larger tile)
                tk     ticket: head, tag, lines [{t, ok|no|hl|strike}], code (numbered lines, the inspect look's editor), big (a line's <b> as a huge value), lg (larger body lines)
                win    a browser window: tab, url, cart, product {img, title, sub, btn}, lines, dim
                chip   dark pill: icon, text            badge  outlined pill in its colour: text
                stamp  rotated block capitals: text, rot bub    speech bubble: text
                big    a number: value, label           btn    the yellow checkout button: text
                cursor the pointer, clicking            ring   a dashed station with a question in it: text
                clip   a taped paper clipping: img, cap, rot      tray   a memory tray: cells (o f h x s), cols, head, label
              edges: {a, b, ea, eb, c, label, dash, dy, dx}: a thick arrow from item a's side ea to item b's side eb (l|r|t|b)
     course   {n, name, of, label}: the diner video's course ticket instead of the route strip (COURSE n · name, one dot per course;
              label renames "Course", e.g. the cafe look's "Order #")
     counter  {n, of, term, bug: {c, text}}: the ai-concepts video's term counter tab instead of the route strip, with the bug's status chip
     rings    (item kind) nested circles, outermost first: rings [{label, sub, c}], the innermost hot; drawn inside the item's w x h
     note     the line under the scene; next = the next station's name (a "Next stop" chip, nextLabel to rename it), or swipe on the cover
     parts    [{eyebrow, headline, c, trace, note}]: two stations on one slide (stop = the second), each scene scaled by ps (.6) */
defineLayout({
  name: 'trace',
  families: { portrait: { capacity: 0 } },
  fit: { scales: [1, 0.95, 0.9, 0.85], degrade: [] },
  html(spec, ctx) {
    const H = window.LH, esc = H.esc;
    const route = spec.route || [];
    const at = spec.stop === 'all' ? route.length - 1 : (spec.stop == null ? -1 : spec.stop);
    const lit = spec.stop === 'all';
    const here = route[at] || {};
    const col = spec.c || here.c || 'a';

    /* the route strip: done stations solid in their line's colour, the current one the amber train, the rest dashed */
    const W = 960, SH = 92, Y = 30, x0 = 26, x1 = W - 26;
    const px = i => route.length > 1 ? x0 + (x1 - x0) * i / (route.length - 1) : W / 2;
    let seg = '', dots = '';
    for (let i = 0; i < route.length - 1; i++) {
      const done = lit || i + 1 <= at;
      seg += '<line x1="' + px(i) + '" y1="' + Y + '" x2="' + px(i + 1) + '" y2="' + Y + '" class="' + (done ? 'seg c-' + route[i + 1].c : 'fut') + '"/>';
    }
    if (at < 0) seg = '<line x1="0" y1="' + Y + '" x2="' + x0 + '" y2="' + Y + '" class="seg c-a"/>' + seg;
    route.forEach((r, i) => {
      const cls = lit ? 'done' : i < at ? 'done' : i === at ? 'now' : 'next';
      dots += '<circle cx="' + px(i) + '" cy="' + Y + '" class="stn ' + cls + ' c-' + r.c + '"/>';
    });
    const trainX = at < 0 ? 4 : px(at);
    const train = lit ? '' : '<circle cx="' + trainX + '" cy="' + Y + '" r="26" class="halo"/><circle cx="' + trainX + '" cy="' + Y + '" r="14" class="train"/>';
    /* the station's name under it, kept inside the column at the two ends */
    const lx = at < 0 ? 0 : px(at), anchor = lx < 140 ? 'start' : lx > W - 140 ? 'end' : 'middle';
    const lab = lit ? '' : '<text x="' + Math.max(0, Math.min(W, lx - (anchor === 'start' ? 14 : anchor === 'end' ? -14 : 0))) + '" y="' + (Y + 52) + '" text-anchor="' + anchor + '" class="lab">'
      + esc(at < 0 ? 'Your click' : spec.parts ? at + '-' + (at + 1) + ' / ' + route.length + '  ·  ' + route[at - 1].name + ' + ' + here.name
        : (at + 1) + ' / ' + route.length + '  ·  ' + here.name) + '</text>';
    const C = spec.course, K = spec.counter;
    /* the ai-concepts video's term counter tab ("12 / 40 | Tokens", green when full) and the bug's status chip beside it */
    const counter = K ? '<div class="tr-count"><div class="tr-ctab' + (K.n >= K.of ? ' done' : '') + '"><i></i><b>' + esc(K.n) + '<em>/' + esc(K.of) + '</em></b>'
      + (K.term ? '<span>' + esc(K.term) + '</span>' : '') + '</div>'
      + (K.bug ? '<div class="tr-bug c-' + (K.bug.c || 'r') + '"><i></i>' + H.rich(K.bug.text) + '</div>' : '') + '</div>' : '';
    const strip = K ? counter : C ? '<div class="tr-course"><span>' + esc(C.label || 'Course') + ' ' + esc(C.n) + '</span><b>' + esc(C.name) + '</b><em>'
      + Array.from({ length: C.of || 0 }, (_, i) => '<i class="' + (i + 1 < C.n ? 'done' : i + 1 === C.n ? 'on' : '') + '"></i>').join('') + '</em></div>'
      : route.length ? '<svg class="tr-route" viewBox="0 0 ' + W + ' ' + SH + '" width="' + W + '" height="' + SH + '">'
      + seg + dots + train + lab + '</svg>' : '';

    const head = '<div class="tr-head c-' + col + '">'
      + (spec.eyebrow ? '<div class="tr-eb">' + esc(spec.eyebrow) + '</div>' : '')
      + '<h1 class="tr-h">' + H.rich(spec.headline) + '</h1>'
      + (spec.kicker ? '<div class="tr-k">' + H.rich(spec.kicker) + '</div>' : '') + '</div>';

    const nxt = spec.next ? '<div class="tr-next c-' + col + '"><span>' + esc(spec.nextLabel || 'Next stop') + '</span><b>' + esc(spec.next) + '</b><i>→</i></div>'
      : spec.swipe ? '<div class="tr-next swipe c-' + col + '"><b>' + esc(spec.swipe) + '</b><i>→</i></div>' : '';

    /* parts: two stops on one slide, each its own eyebrow, headline, scene (scaled down by ps) and note */
    if (spec.parts) {
      const ps = spec.ps || .6;
      const body = spec.parts.map(p => {
        const pc = p.c || col;
        return '<div class="tr-part c-' + pc + '"><div class="tr-head c-' + pc + '">'
          + (p.eyebrow ? '<div class="tr-eb">' + esc(p.eyebrow) + '</div>' : '')
          + '<h2 class="tr-h">' + H.rich(p.headline) + '</h2></div>'
          + sceneOf(p.trace || {}, pc, ps)
          + (p.note ? '<div class="tr-note">' + H.rich(p.note) + '</div>' : '') + '</div>';
      }).join('<div class="tr-sep"></div>');
      return strip + body + (nxt ? '<div class="tr-foot c-' + col + '">' + nxt + '</div>' : '');
    }

    const foot = (spec.note || nxt) ? '<div class="tr-foot c-' + col + '">'
      + (spec.note ? '<div class="tr-note">' + H.rich(spec.note) + '</div>' : '') + nxt + '</div>' : '';
    return strip + head + sceneOf(spec.trace || {}, col, 1) + foot;

    /* a scene: a fixed box on the 960px column, scaled as one piece by the fit pass times k */
    function sceneOf(T, col, k) {
    const items = T.items || [], SC = T.h || 520;
    const by = {}; items.forEach(it => { by[it.id] = it; });
    const img = rel => (window.ASSETS && window.ASSETS['img:' + rel]) || '';
    const glyph = (icon, c) => {
      if (!icon) return '';
      /* a project file (logos/x.png) instead of a 'brand:' / 'ui:' mark */
      if (!/^[a-z]+:/.test(icon)) return '<i class="tr-g"><img alt="" src="' + img(icon) + '" style="width:100%;height:100%;object-fit:contain"></i>';
      const svg = ctx.icon(icon) || '';
      const hex = /^brand:/.test(icon) && window.iconHex ? window.iconHex(icon) : null;
      return '<i class="tr-g" style="color:' + (hex || 'var(--lc)') + '">' + svg + '</i>';
    };
    const box = it => 'left:' + it.x + 'px;top:' + it.y + 'px;' + (it.w ? 'width:' + it.w + 'px;' : '') + (it.h ? 'height:' + it.h + 'px;' : '');
    const piece = it => {
      const c = ' c-' + (it.c || col), s = box(it);
      switch (it.k) {
        case 'st': return '<div class="tr-st' + c + (it.row ? ' row' : '') + (it.hot ? ' hot' : '') + (it.big ? ' big' : '') + (it.dim ? ' dim' : '') + '" style="' + s + '">'
          + '<div class="tr-tile' + (it.who ? ' who' : '') + '">' + (it.who ? '<img alt="" src="' + img(it.who) + '">'
            : it.img ? '<img class="lg" alt="" src="' + img(it.img) + '">' : glyph(it.icon)) + '</div>'
          + '<div class="tr-st-t"><b>' + H.rich(it.label || '') + '</b>' + (it.sub ? '<span>' + H.rich(it.sub) + '</span>' : '') + '</div></div>';
        case 'tk': return '<div class="tr-tk' + c + (it.code ? ' code' : '') + (it.big ? ' big' : '') + (it.lg ? ' lg' : '') + '" style="' + s + '"><div class="tr-tk-h"><span>' + esc(it.head || '') + '</span>'
          + (it.tag ? '<span>' + esc(it.tag) + '</span>' : '') + '</div>'
          + (it.lines || []).map(l => { const o = typeof l === 'string' ? { t: l } : l;
            const mk = o.ok ? '<i class="ok">' + (ctx.icon('ui:check') || '') + '</i>' : o.no ? '<i class="no">' + (ctx.icon('ui:x') || '') + '</i>' : '';
            return '<div class="tr-tk-l' + (o.hl ? ' hl' : '') + (o.strike ? ' strike' : '') + '">' + mk + '<span>' + H.rich(o.t) + '</span></div>'; }).join('') + '</div>';
        case 'chip': return '<div class="tr-chip' + c + '" style="' + s + '">' + glyph(it.icon) + '<span>' + H.rich(it.text) + '</span></div>';
        case 'badge': return '<div class="tr-badge' + c + '" style="' + s + '">' + H.rich(it.text) + '</div>';
        case 'stamp': return '<div class="tr-stamp' + c + '" style="' + s + 'transform:rotate(' + (it.rot || -6) + 'deg)">' + esc(it.text) + '</div>';
        case 'bub': return '<div class="tr-bub" style="' + s + '">' + H.rich(it.text) + '</div>';
        case 'big': return '<div class="tr-big' + c + '" style="' + s + '"><b>' + esc(it.value) + '</b><span>' + H.rich(it.label || '') + '</span></div>';
        case 'btn': return '<div class="tr-btn" style="' + s + '">' + esc(it.text) + '</div>';
        case 'cursor': return '<div class="tr-cur" style="' + s + '"><svg viewBox="0 0 120 120">'
          + '<g class="burst"><line x1="40" y1="14" x2="44" y2="34"/><line x1="12" y1="30" x2="30" y2="40"/><line x1="66" y1="16" x2="58" y2="34"/></g>'
          + '<path d="M44 44 L44 108 L60 92 L72 118 L84 112 L72 87 L95 87 Z"/></svg></div>';
        /* the video's thumbnail, with the play badge */
        case 'img': return '<div class="tr-img" style="' + s + '"><img alt="" src="' + img(it.img) + '">' + (it.play ? '<i class="tr-play"></i>' : '') + '</div>';
        /* a paper clipping taped to the desk (the php2shell case file): the crop, its caption, a slight tilt */
        case 'clip': return '<div class="tr-clip" style="' + s + 'transform:rotate(' + (it.rot || 0) + 'deg)"><i class="tape"></i><img alt="" src="' + img(it.img) + '">'
          + (it.cap ? '<div class="cap">' + esc(it.cap) + '</div>' : '') + '</div>';
        /* a memory tray: cells as a string, one letter each (o free, f filled, h half-built, x corrupted, s stale), cols wide */
        case 'tray': return '<div class="tr-tray' + c + '" style="' + s + '">' + (it.head ? '<div class="tr-tray-h">' + esc(it.head) + '</div>' : '')
          + '<div class="tr-tray-g" style="grid-template-columns:repeat(' + (it.cols || 4) + ',1fr)">'
          + (it.cells || '').split('').map(ch => '<i class="' + ch + '"></i>').join('') + '</div>'
          + (it.label ? '<div class="tr-tray-l">' + H.rich(it.label) + '</div>' : '') + '</div>';
        /* the route as a list: a dot in its line's colour (num: numbered; box: each stop on its own card; look: top|outline|tile), the stop, its job, its logos; two columns joined by their line */
        case 'rt': { const st = it.stops || [], half = Math.ceil(st.length / 2);
          /* a stop's tools as small white tiles: a brand in its own colour, an aws: mark, or a project file */
          const mark = l => '<u>' + (/^[a-z]+:/.test(l) ? glyph(l) : '<img alt="" src="' + img(l) + '">') + '</u>';
          const row = (r, n) => '<div class="tr-rt-r c-' + r.c + '"><i>' + (it.num ? n : '') + '</i><b>' + esc(r.name) + '</b><span>' + esc(r.job) + '</span>'
            + (r.logos && r.logos.length ? '<em>' + r.logos.map(mark).join('') + '</em>' : '') + '</div>';
          const col = (list, k) => '<div class="tr-rt-c">' + list.map((r, j) => row(r, j + 1 + k)).join('') + '</div>';
          return '<div class="tr-rt' + (it.num ? ' num' : '') + (it.box ? ' box' : '') + (it.look ? ' look-' + it.look : '') + '" style="' + s + '">' + col(st.slice(0, half), 0) + col(st.slice(half), half) + '</div>'; }
        /* a browser window (the frontend video's Chrome): tab, URL bar with an optional cart count, then a product
           (img, title, sub, btn) and/or text lines; dim greys the page out with a label (not interactive yet) */
        case 'win': { const P = it.product;
          return '<div class="tr-win' + c + (it.hot ? ' hot' : '') + '" style="' + s + '"><div class="tr-win-tb"><i></i><i></i><i></i><span>' + esc(it.tab || 'Store') + '</span></div>'
            + '<div class="tr-win-url"><span>' + esc(it.url || 'shop.com') + '</span>' + (it.cart != null ? '<b>' + (ctx.icon('ui:shopping-cart') || '') + '<em>' + esc(it.cart) + '</em></b>' : '') + '</div>'
            + '<div class="tr-win-b">' + (P ? '<div class="tr-prod">' + (P.img ? '<img alt="" src="' + img(P.img) + '">' : '')
              + '<div><b>' + H.rich(P.title || '') + '</b>' + (P.sub ? '<span>' + H.rich(P.sub) + '</span>' : '') + (P.btn ? '<u>' + esc(P.btn) + '</u>' : '') + '</div></div>' : '')
            + (it.lines || []).map(l => '<div class="tr-win-l">' + H.rich(l) + '</div>').join('')
            + (it.dim ? '<div class="tr-win-dim"><span>' + H.rich(it.dim) + '</span></div>' : '') + '</div></div>'; }
        /* nested fields (AI > ML > DL > LLM): each ring shrinks toward the bottom, so every label sits in its own band at the top */
        case 'rings': { const R = it.rings || [], n = R.length, h = it.h || 600, band = h / (n + 1.4);
          return '<div class="tr-rings" style="' + s + '">' + R.map((r, i) => {
            const t = i * band, x = i * band * .9, last = i === n - 1;
            return '<div class="tr-rg c-' + (r.c || col) + (last ? ' hot' : '') + '" style="left:' + x + 'px;right:' + x + 'px;top:' + t + 'px;bottom:' + (i * band * .35) + 'px">'
              + '<b>' + H.rich(r.label) + '</b>' + (r.sub ? '<span>' + H.rich(r.sub) + '</span>' : '') + '</div>'; }).join('') + '</div>'; }
        case 'ring': return '<div class="tr-ring' + c + '" style="' + s + '"><b>' + esc(it.text || '?') + '</b></div>';
        default: return '';
      }
    };
    /* a side's midpoint and its outward direction */
    const side = (it, e) => {
      const w = it.w || 0, h = it.h || 0;
      return e === 'l' ? [it.x, it.y + h / 2, -1, 0] : e === 'r' ? [it.x + w, it.y + h / 2, 1, 0]
        : e === 't' ? [it.x + w / 2, it.y, 0, -1] : [it.x + w / 2, it.y + h, 0, 1];
    };
    let paths = '', labels = '';
    (T.edges || []).forEach(e => {
      const a = by[e.a], b = by[e.b]; if (!a || !b) return;
      const p = side(a, e.ea || 'r'), q = side(b, e.eb || 'l');
      /* dy / dx: shift both ends, so two arrows between the same sides (a request and its answer) run side by side */
      if (e.dy) { p[1] += e.dy; q[1] += e.dy; }
      if (e.dx) { p[0] += e.dx; q[0] += e.dx; }
      const gap = 14;   // the arrowhead stops short of the card, the line starts just outside it
      const sx = p[0] + p[2] * 4, sy = p[1] + p[3] * 4, ex = q[0] + q[2] * gap, ey = q[1] + q[3] * gap;
      const d = Math.hypot(ex - sx, ey - sy), k = Math.max(36, d * .42);
      const c1 = [sx + p[2] * k, sy + p[3] * k], c2 = [ex + q[2] * k, ey + q[3] * k];
      const c = e.c || col;
      paths += '<path class="edge c-' + c + (e.dash ? ' dash' : '') + '" marker-end="url(#ah-' + c + ')" d="M' + sx + ' ' + sy
        + ' C' + c1[0] + ' ' + c1[1] + ' ' + c2[0] + ' ' + c2[1] + ' ' + ex + ' ' + ey + '"/>';
      if (e.label) {
        const t = e.at == null ? .5 : e.at, u = 1 - t;
        const mx = u * u * u * sx + 3 * u * u * t * c1[0] + 3 * u * t * t * c2[0] + t * t * t * ex;
        const my = u * u * u * sy + 3 * u * u * t * c1[1] + 3 * u * t * t * c2[1] + t * t * t * ey;
        labels += '<div class="tr-ride c-' + c + '" style="left:' + mx + 'px;top:' + my + 'px">' + H.rich(e.label) + '</div>';
      }
    });
    const marks = ['b', 'r', 'g', 'a', 'v', 't'].map(c => '<marker id="ah-' + c + '" class="c-' + c + '" viewBox="0 0 10 10" refX="7" refY="5" '
      + 'markerWidth="3.2" markerHeight="3.2" orient="auto-start-reverse"><path d="M0 0 L10 5 L0 10 Z"/></marker>').join('');
    return items.length ? '<div class="tr-wrap" style="width:calc(' + W * k + 'px * var(--fit));height:calc(' + SC * k + 'px * var(--fit))">'
      + '<div class="tr-scene c-' + col + '" style="height:' + SC + 'px;transform:scale(calc(var(--fit) * ' + k + '))">'
      + '<svg class="tr-edges" viewBox="0 0 ' + W + ' ' + SC + '" width="' + W + '" height="' + SC + '"><defs>' + marks + '</defs>' + paths + '</svg>'
      + items.map(piece).join('') + labels + '</div></div>' : '';
    }
  },
});
