/* tracer: built for projects/laravel-rust-go, his pick of the second look round (2026-12-14: "C and D", then "D ground, C on
   data" and "both animations, by scene"). One ground, two families:
     THREAD (D, the base): deep blue-black with faint topographic contour lines that drift slowly, cream Inter Display type,
       slate cards with a hairline, one orange line with right-angle bends and an arrowhead that carries the story scenes.
       Motion: TRACE AND FOLLOW. The thread draws at a steady speed, the camera follows its head (scale never past 1.08)
       and settles; cards UNFOLD away from the line (a mask opening from one edge), nothing appears unattached.
     TICKER (C, data scenes: data.look 'data'): hairline panels with a dark header strip and an amber mono label, figures in
       JetBrains Mono. Motion: TICK. Items slide in from the right and stop dead (no landing flash since
       preview 3: "it's flashing. I don't like that"), figures roll on odometer wheels (slate's counter kind, or a swarm text part with ct).
   A theme ON slate (PROJECT.theme 'tracer', themeBase ['slate']): slate's engine, ON / split / pip, VS Code, Terminal,
   Chrome, chips, cards, arrows and the tracker all apply. Readable first: nothing under 22 px on a card, figures 46+.

   ---------- fx (cafe CF_FX): unfold (rise out of a mask from the bottom edge) · tick (slide in from the right, stop dead)
          · draw (a bar drawn out from its left edge at pen speed) · tl (unfold, or tick on a data.look 'data'
          slide: the default for card chip txt tile logo html sign panel)
   ---------- sign   {html, col?: g (default card) | y (the hype: amber hairline) | w (the fact: cream card, dark type) |
                      o (orange) | R (Rust) | G (Go) | P (PHP) | L (Laravel) | k (plain), size? (font px, 40), icon? | logo?,
                      al?: 'l', w, h?}   a claim card (kept from interchange's API, so its slides carry over)
   ---------- swarm  {w, h, parts: [part]}   kept API: bar parts are drawn out by the pen (left to right, steady), text parts
          unfold (tick on data slides) and count with ct {to, from?, dec?, suf?, pre?, comma?, d?}; data-ct feeds npm run sfx.
          part {b, kind: 'bar' | 'text', x, y, w?, h?, col?: R G P L o w m c g r, html?, text?, size?, weight?, ct?}
   ---------- thread {pts: [[x, y], …] (world px, right angles), b, d? (seconds; default length / 1500 px/s, .35 min),
          cam?: true (the camera follows the head while it draws, then settles), head?: true, w? (stroke, 6), col?: 'o'|'c'|'a'}
          the orange line; build with TRC.thread(id, b, pts, o).
   ---------- panel  {title, right?, html, w, h}   a Ticker panel: header strip (amber mono title, muted right label), body.
   ---------- the ground: blue-black radial, contour rings around two centres drifting slowly (one transform per frame).

   window.TR: palette + builders; window.IX stays as an alias of the palette helpers the interchange-era slides import. */
(function () {
  if (!window.SL) throw new Error('tracer: core/templates/slate.js must load first');
  const ON = !!(window.PROJECT && PROJECT.theme === 'tracer');
  const U = SL.util, f1 = U.f1, cl = U.cl;
  const eo4 = x => 1 - Math.pow(1 - cl(x, 0, 1), 4);
  const eo = x => 1 - Math.pow(1 - cl(x, 0, 1), 3);
  const eio = x => { x = cl(x, 0, 1); return x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; };
  const HS = n => { const s = Math.sin(n * 127.1 + 11.3) * 43758.5453; return s - Math.floor(s); };
  const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  const isBeat = b => b != null && b !== '' && !/^-?[\d.]+$/.test(String(b));

  /* the palette: D's blue-black, cream and orange; C's amber for data; brand hues for the frameworks */
  const C = { bg: '#0A0E17', card: '#121A29', hd: '#172034', bd: '#2A3550', tx: '#F1ECE2', mu: '#A9B3C8', or: '#FF7A1A', am: '#FF9F1C', cy: '#5FD3F0', vi: '#B4A7FF', gr: '#3DDC84', rd: '#FF6B6B' };
  const DOT = { R: '#FF7A1A', G: '#5FD3F0', P: '#B4A7FF', L: '#FF6B5E', o: '#FF7A1A', a: '#FF9F1C', w: '#F1ECE2', c: '#F1ECE2', m: '#8E98AE', g: '#3DDC84', r: '#FF6B6B' };
  const rgb = hex => { const n = parseInt(hex.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255].join(','); };
  const isData = c => !!(c && c.data && c.data.look === 'data');

  /* =========================== entrances (cafe CF_FX) =========================== */
  const unfold = {
    pose: (q, e) => { const k = eo4(q / .85); return { o: q > 0 ? 1 : 0, ty: (1 - k) * 24 }; },
    style: (q, e) => { const k = eo4(q / .85); e.style.clipPath = q >= 1 || k >= 1 ? '' : `inset(${f1((1 - k) * 100)}% -40px -40px -40px)`; },
  };
  /* TICK: in from the right and dead still by 45% of the entrance. The amber landing flash is gone (preview 3 review: "the
     boxes ... it's flashing. I don't like that"): no frame of an entrance is brighter than the box at rest (probe FLASH). */
  const tick = {
    pose: q => { const k = eo4(q / .45); return { o: cl(q / .08, 0, 1), tx: (1 - k) * 120 }; },
    style: (q, e) => { e.style.boxShadow = ''; },
  };
  const draw = {
    pose: q => ({ o: q > 0 ? 1 : 0 }),
    style: (q, e) => { const k = eio(q); e.style.clipPath = q >= 1 || k >= 1 ? '' : `inset(-40px ${f1((1 - k) * 100)}% -40px -40px)`; },
  };
  /* round 3 reveals (preview 2 review: "use a different animation style for the boxes"), picked with --var reveal= or
     PROJECT.tracer.reveal. ASSEMBLE: the box drops in from above and settles, then its rows rise in one after another
     (CSS .tr-asm stagger on --rq). FLIP: the box tips forward about its top edge out of the dark. WIPE: a diagonal edge
     sweeps across and uncovers it left to right. 'unfold' keeps round 2's mask rise. */
  const RV = String((window.VARS && VARS.reveal) || (window.PROJECT && PROJECT.tracer && PROJECT.tracer.reveal) || 'unfold');
  const assemble = {
    // a calm settle: a slow fade over the first 40% with a short 24 px drop (preview 3: the old 0.1 opacity snap read as a flash)
    pose: q => { const k = eo4(q / .6); return { o: eo(cl(q / .4, 0, 1)), ty: (1 - k) * -24 }; },
    style: (q, e) => { if (q >= 1 || q <= 0) { e.classList.remove('tr-asm'); e.style.removeProperty('--rq'); return; }
      e.classList.add('tr-asm'); e.style.setProperty('--rq', q.toFixed(3)); },
  };
  const flip = {
    pose: q => { const k = eo4(q / .7); return { o: cl(q / .18, 0, 1), rx: (1 - k) * -78, ty: (1 - k) * 10 }; },
    style: (q, e) => { e.style.transformOrigin = q >= 1 ? '' : '50% 0'; },
  };
  const wipe = {
    pose: q => ({ o: q > 0 ? 1 : 0, tx: (1 - eo(q / .7)) * -10 }),
    style: (q, e) => { const k = eio(q / .7), X = -30 + 160 * k;
      e.style.clipPath = q >= 1 || k >= 1 ? '' : `polygon(-40px -40px, calc(${f1(X)}% + 40px) -40px, calc(${f1(X - 30)}% + 40px) calc(100% + 40px), -40px calc(100% + 40px))`; },
  };
  const REV = { assemble, flip, wipe, unfold }[RV] || unfold;
  const tl = {
    pose: (q, e, it, c) => (isData(c) && RV === 'unfold' ? tick : REV).pose(q, e, it, c),
    style: (q, e, it, c) => { const f = isData(c) && RV === 'unfold' ? tick : REV; f.style(q, e, it, c);
      if (f !== tick) e.style.boxShadow = ''; else e.style.clipPath = ''; },   // data boxes land like the rest: no flash
  };
  window.CF_FX = Object.assign(window.CF_FX || {}, { unfold, tick, draw, tl, assemble, flip, wipe });

  /* the headline enters whole, in the reveal's own style, never through anim.js's per-line mask (preview 2: the descenders
     were cut for a few frames and the push read as a glitch) */
  if (ON && typeof window.h1In === 'function' && !window.h1In.__tr) {
    const base = window.h1In;
    const h1 = function (id, p) { base(id, p); const e = el(id); if (!e) return;
      e.querySelectorAll('.li').forEach(li => { li.style.transform = ''; li.style.opacity = ''; });
      const sl = e.closest('.slide'), q = sl && sl.classList.contains('xfin') ? 1 : cl(p, 0, 1), k = eo4(q);   // rode in with the push
      e.style.opacity = q > 0 ? (RV === 'wipe' ? 1 : cl(q * 3, 0, 1)).toFixed(3) : '0';
      e.style.clipPath = RV === 'wipe' && q < 1 ? `polygon(-60px -60px, calc(${f1(-30 + 160 * eio(q))}% + 60px) -60px, calc(${f1(-60 + 160 * eio(q))}% + 60px) calc(100% + 60px), -60px calc(100% + 60px))` : '';
      e.style.transformOrigin = '50% 0';
      e.style.transform = q >= 1 ? '' : RV === 'flip' ? `perspective(1200px) rotateX(${f1((1 - k) * -70)}deg)` : RV === 'wipe' ? '' : `translateY(${f1((1 - k) * -26)}px)`;
    };
    h1.__tr = true; window.h1In = h1;
  }
  /* the push: the old slide slides out to the left as the new one slides in from the right on the same ease, so a boundary
     is one horizontal move with no empty frames (registry XF_EXIT / XF_PAIR) */
  if (ON) {
    const PX = 1920;   // a full-frame push: the two slides travel side by side, so their headings never cross
    window.XF_EXIT = (root, type, out, baseExit) => { if (type !== 'push') return baseExit(root, type, out);
      const k = eio(out); root.style.opacity = (1 - .4 * k).toFixed(3); root.style.transform = `translateX(${f1(-PX * k)}px)`; };
    // the next slide, drawn at its first frame beside the leaving one (registry XF_PAIR): same ease, same distance
    window.XF_PAIR = (root, out) => { const k = eio(out);
      root.style.opacity = (.6 + .4 * k).toFixed(3); root.style.transform = `translateX(${f1(PX * (1 - k))}px)`; };
  }
  if (ON) window.CF_FXMAP = Object.assign(window.CF_FXMAP || {}, { card: 'tl', chip: 'tl', txt: 'tl', tile: 'tl', logo: 'tl', html: 'tl', bar: 'draw' });

  /* every box over the face unfolds upward, one after another */
  if (ON) window.SUB_CALM = true;   // the subscribe bar: buttons ease in without the overshoot pop, the bell fills without the wobble
  if (ON) window.SL_OVERFX = (e, raw, op) => {
    const k = eo4(raw / .85);
    e.style.opacity = (op * (raw > 0 ? 1 : 0)).toFixed(3);
    e.style.clipPath = raw >= 1 ? '' : `inset(${f1((1 - k) * 100)}% -30px -30px -30px)`;
    e.style.transform = raw >= 1 ? '' : `translateY(${f1((1 - k) * 24)}px)`;
  };

  /* =========================== sign: a claim card =========================== */
  if (ON) SL.kind('sign', {
    fx: 'tl',
    html: it => {
      const col = it.col || 'g', lg = it.logo ? `<img class="lg" src="${SL.src(it.logo)}" alt="">` : it.icon ? `<i class="ic"><svg viewBox="0 0 24 24"><use href="#i-${it.icon}"/></svg></i>` : '';
      return `<div class="tr-sg c-${col}${it.al ? ' al-' + it.al : ''}" style="--fs:${it.size || 40}px">${lg}<div class="sx">${it.html}</div></div>`;
    },
    frame: () => {},
  });

  /* =========================== swarm: bars drawn by the pen, figures that count =========================== */
  const ctAttr = p => { if (!p.ct || !p.b) return ''; const m = /^([A-Za-z_]\w*)([+-][\d.]+)?$/.exec(p.b); if (!m) return '';
    const off = +(m[2] || 0) + .35;
    return ` data-ct="${m[1]}+${off.toFixed(2)}" data-from="${p.ct.from || 0}" data-to="${p.ct.to}" data-d="${p.ct.d || .9}"${p.ct.dec ? ` data-dec="${p.ct.dec}"` : ''}`; };
  const sinceOf = (c, B) => b => {
    const t = c.local;
    if (b == null || b === '') return 99;
    if (typeof b === 'number' || /^-?[\d.]+$/.test(b)) return t - +b;
    const m = /^(.+?)([+-][\d.]+)$/.exec(b); if (m) { const r = sinceOf(c, B)(m[1]); return r === 99 || r === -1 ? r : r - +m[2]; }
    const v = B.at(b, .5, .6, 'enter', { focal: false });
    return v.beat || B.on ? t - v.s : (v.p >= 1 ? 99 : -1);
  };
  const PEN = 1500;   // px/s: one pen speed for every bar and thread
  if (ON) SL.kind('swarm', {
    fx: 'none',
    beats: it => it.parts.map(p => String(p.b || '').replace(/[+-][\d.]+$/, '')).filter(isBeat),
    html: it => it.parts.map((p, i) => `<div class="tr-sp k-${p.kind} c-${p.col || 'c'}" data-i="${i}"${ctAttr(p)} style="left:${p.x}px;top:${p.y}px;` +
      (p.kind === 'bar' ? `width:${p.w}px;height:${p.h}px;` : `font-size:${p.size || 64}px;font-weight:${p.weight || 800};`) + `">` +
      (p.kind === 'bar' ? '' : p.html != null ? p.html : esc(p.text || '')) + `</div>`).join(''),
    frame: (c, B, it, e) => {
      const since = sinceOf(c, B), data = isData(c), sp = e.querySelectorAll('.tr-sp');
      it.parts.forEach((p, j) => {
        const a = since(p.b), el = sp[j]; if (!el) return;
        if (p.kind === 'bar') {
          const d = Math.max(.35, p.w / PEN), k = a === 99 ? 1 : eio(a / d);
          el.style.opacity = a < 0 ? 0 : 1;
          el.style.clipPath = k >= 1 ? '' : `inset(0 ${f1((1 - k) * 100)}% 0 0)`;
          el.style.boxShadow = '';   // no landing flash (preview 3 review: "it's flashing. I don't like that")
          return;
        }
        const k = a === 99 ? 1 : eo4(a / .4);
        el.style.opacity = a < 0 ? 0 : cl(a / .08, 0, 1).toFixed(3);
        el.style.transform = data ? `translateX(${f1((1 - k) * 90)}px)` : `translateY(${f1((1 - k) * 20)}px)`;
        el.style.clipPath = !data && k < 1 ? `inset(${f1((1 - k) * 100)}% -20px -20px -20px)` : '';
        el.style.backgroundColor = '';
        if (p.ct) { const q = a === 99 ? 1 : eo4((a - .35) / (p.ct.d || .9)), v = (p.ct.from || 0) + (p.ct.to - (p.ct.from || 0)) * q, dec = p.ct.dec || 0;
          const s = p.ct.comma !== false ? v.toLocaleString('en-US', { minimumFractionDigits: dec, maximumFractionDigits: dec }) : v.toFixed(dec);
          const html = (p.ct.pre || '') + s + (p.ct.suf || ''); if (el.__h !== html) { el.innerHTML = html; el.__h = html; } }
      });
    },
  });

  /* =========================== thread: the orange line =========================== */
  const segLen = pts => pts.reduce((s, p, i) => i ? s + Math.hypot(p[0] - pts[i - 1][0], p[1] - pts[i - 1][1]) : 0, 0);
  const at = (pts, l) => { let r = l;
    for (let i = 1; i < pts.length; i++) { const a = pts[i - 1], b = pts[i], L = Math.hypot(b[0] - a[0], b[1] - a[1]);
      if (r <= L || i === pts.length - 1) { const f = L ? cl(r / L, 0, 1) : 1; return { x: a[0] + (b[0] - a[0]) * f, y: a[1] + (b[1] - a[1]) * f, ang: Math.atan2(b[1] - a[1], b[0] - a[0]) * 180 / Math.PI }; }
      r -= L; }
    return { x: pts[0][0], y: pts[0][1], ang: 0 }; };
  const TCOL = { o: C.or, c: C.tx, a: C.am, g: C.cy };
  SL.kind('thread', {
    fx: 'none',
    html: it => { const L = segLen(it.pts), col = TCOL[it.col || 'o'] || it.col, w = it.w || 6;
      return `<svg class="tr-th" width="2" height="2"><path class="ln" d="M${it.pts.map(p => f1(p[0]) + ' ' + f1(p[1])).join('L')}" stroke="${col}" stroke-width="${w}" style="stroke-dasharray:${f1(L)} ${f1(L + 20)}"/>` +
        (it.head === false ? '' : `<path class="hd" d="M-15 -11 L2 0 L-15 11" stroke="${col}" stroke-width="${w}"/>`) + `</svg>`; },
    frame: (c, B, it, e) => {
      const L = segLen(it.pts), d = it.d || Math.max(.35, L / PEN);
      const r = it.__pre ? { s: -9 } : B.at(it.b || it.id, .3, .6, 'enter', { focal: false, len: d });
      const s = c.local - r.s, k = it.__pre ? 1 : (r.beat || B.on ? cl(s / d, 0, 1) : r.p);
      const ln = e.querySelector('.ln'), hd = e.querySelector('.hd');
      ln.style.strokeDashoffset = f1(L * (1 - k));
      const tip = at(it.pts, L * k);
      if (hd) { hd.setAttribute('transform', `translate(${f1(tip.x)} ${f1(tip.y)}) rotate(${f1(tip.ang)})`); hd.style.opacity = k > 0 ? 1 : 0; }
      e.style.opacity = k > 0 || s >= 0 ? 1 : 0;
      // the camera rides the head while it draws, then settles back to the full frame over .8 s
      if (it.cam && !it.__pre) {
        const w = document.getElementById(c.p + 'world'); if (!w) return;
        const W = (c.data.w || 1540), H = (c.data.h || 600), live = s > -0.1 && s < d + .8;
        const base = w.dataset.fitT || '';   // the camera rides on top of cafe's PROJECT.fit transform, never replaces it
        if (!live) { if (w.__cam === it.id) { w.style.transform = base; w.__cam = null; } return; }
        const settle = 1 - eio((s - d) / .8), z = 1 + .06 * settle * eo(s / .3);
        const tx = (W / 2 - tip.x) * .35 * settle, ty = (H / 2 - tip.y) * .2 * settle;
        w.style.transformOrigin = '0 0';
        w.style.transform = `${base} translate(${f1(tx + tip.x)}px,${f1(ty + tip.y)}px) scale(${z.toFixed(4)}) translate(${f1(-tip.x)}px,${f1(-tip.y)}px)`; w.__cam = it.id;
      }
    },
  });

  /* =========================== panel: a Ticker panel =========================== */
  SL.kind('panel', {
    fx: 'tl',
    html: it => `<div class="tr-pn"><div class="hd"><b>${it.title || ''}</b><span>${it.right || ''}</span></div><div class="bd">${it.html || ''}</div></div>`,
    frame: () => {},
  });

  /* =========================== capture: a real page in a browser window, its quoted words highlighted as said ===========================
     {page: name in window.PAGES (npm run capture), w, h, url? (default the capture's), hl: [{b, find: index | phrase, until?}],
      top? (page px the window opens at; default: on its first highlighted phrase, or the page top without one), crop? [x0, x1] (page px shown across the window's
      width; default the full page width, so nothing is cut but blank margins), dark? (a dark page: the highlight is a tint +
      underline, not a multiply), lead? (.7 s: the scroll to a phrase starts this long before its word), stop? (page px the window's bottom never scrolls past:
      keeps what the voice has not reached yet, e.g. a results table, out of view; laravel-rust-go preview 4)}
     The window scrolls to each phrase (it sits 38% down the viewport) ending on its word, then a highlighter sweeps it line
     by line. Probe-safe: the image is never wider than the window. */
  const pageOf = n => (window.PAGES && window.PAGES[n]) || null;
  const findOf = (P, f) => P && (typeof f === 'number' ? P.finds[f] : P.finds.find(x => x.text === f || x.text.toLowerCase().includes(String(f).toLowerCase())));
  const CAPBAR = 48;
  const geo = it => { const P = pageOf(it.page), cr = it.crop || [0, P ? P.w : 1440], sc = it.w / (cr[1] - cr[0]); return { P, cr, sc, vh: it.h - CAPBAR }; };
  SL.kind('capture', {
    fx: 'tl',
    beats: it => (it.hl || []).reduce((n, h) => n.concat(isBeat(h.b) ? [String(h.b).replace(/[+-][\d.]+$/, '')] : [], h.until && isBeat(h.until) ? [h.until] : []), []),
    html: it => {
      const { P, cr, sc } = geo(it), url = it.url || (P ? P.url : '');
      /* the bar always shows the page's link (preview 3: "the URL in the mockup should show the link of the web page"): a long
         link drops to 16 px, then keeps the domain and the last path segment with a middle ellipsis; never cut at the edge (probe CLIP) */
      const full = url.replace(/^https?:\/\//, '').replace(/\/$/, ''), room = Math.floor((it.w - 175) / 9.6), roomS = Math.floor((it.w - 165) / 8.5);
      const seg = full.split('/'), mid = seg.length > 2 ? `${seg[0]}/…/${seg[seg.length - 1]}` : full;
      const host = full.length <= room ? full : full.length <= roomS ? full : mid.length <= roomS ? mid : seg[0];
      const small = full.length > room;
      const marks = (it.hl || []).map((h, i) => { const F = findOf(P, h.find); if (!F) return '';
        return F.rects.map((r, j) => `<i class="hm" data-h="${i}" data-l="${j}" style="left:${f1(r.x * sc - 3)}px;top:${f1(r.y * sc - 2)}px;width:${f1(r.w * sc + 6)}px;height:${f1(r.h * sc + 4)}px"></i>`).join(''); }).join('');
      return `<div class="tr-cap${it.dark ? ' dk' : ''}"><div class="bar"><span class="dots"><i></i><i></i><i></i></span><span class="url${small ? ' sm' : ''}"><svg viewBox="0 0 24 24"><use href="#i-lock"/></svg>${esc(host)}</span></div>` +
        `<div class="vp"><div class="sc" style="width:${f1(P ? P.w * sc : it.w)}px;left:${f1(-cr[0] * sc)}px"><img src="${PASSETS}pages/${it.page}.png" alt="" style="width:100%">${marks}</div></div></div>`;
    },
    frame: (c, B, it, e) => {
      const { P, sc, vh } = geo(it); if (!P) return;
      const since = sinceOf(c, B), lead = it.lead != null ? it.lead : .7, maxY = Math.max(0, (it.stop != null ? Math.min(P.h, it.stop) : P.h) * sc - vh);
      const yOf = h => { const F = findOf(P, h.find); return F && F.rects[0] ? cl(F.rects[0].y * sc - vh * .38, 0, maxY) : 0; };
      // preview 2 ("the screenshot images aren't loading"): a window that opened on a page's banner and whitespace read as
      // broken. Without an explicit top it opens already on its first highlighted phrase
      let y = it.top != null ? cl(it.top * sc, 0, maxY) : (it.hl && it.hl.length ? yOf(it.hl[0]) : 0);
      (it.hl || []).forEach(h => { const a = since(h.b), ty = yOf(h);
        const k = a === 99 ? 1 : a === -1 ? 0 : eio((a + lead) / lead); y += (ty - y) * k; });
      const scr = e.querySelector('.sc'); if (scr) scr.style.transform = `translateY(${f1(-y)}px)`;
      e.querySelectorAll('.hm').forEach(m => { const h = it.hl[+m.dataset.h], a = since(h.b), l = +m.dataset.l;
        const u = h.until ? since(h.until) : -1, gone = u === 99 || u > 0;
        const k = a === 99 ? 1 : a < 0 ? 0 : cl((a - l * .28) / .3, 0, 1);
        m.style.clipPath = `inset(0 ${f1((1 - eo(k)) * 100)}% 0 0)`; m.style.opacity = gone ? .35 : 1; });
    },
  });

  const X = (o, more) => Object.assign(o, more || {});
  window.TRC = {
    C, DOT, rgb, esc, f1, cl, eo4, eio, HS,
    thread: (id, b, pts, o) => X({ id, k: 'thread', b, pts, x: 0, y: 0, w: 2, h: 2, z: 6 }, o),
    panel: (id, x, y, w, h, title, html, o) => X({ id, k: 'panel', x, y, w, h, title, html }, o),
    capture: (id, x, y, w, h, page, hl, o) => X({ id, k: 'capture', x, y, w, h, page, hl }, o),
  };
  if (ON) window.IX = { DOT, SIGN: {}, rgb, esc, f1, cl, eo4, eio, HS };

  if (!ON) return;
  /* =========================== the ground =========================== */
  /* round 3 (preview 2 review: "change and improve the background, check previous videos for ideas"): his past decks he kept
     coming back to were scenic, illustrated grounds (night mountains, a skyline, dunes under stars), never a flat pattern.
     --var ground= / PROJECT.tracer.ground picks one; all keep the content zone (x 100-1820, y 180-870) calm and dark, with
     the scenery low or at the edges, and only slow drift (no line boil on content):
       A archipelago  the script's own picture: a night sea, the old PHP island far off, two new islands (Rust, Go) with lights
       B kitchen      the restaurant analogy: pendant lamps, a tiled wall and the pass counter, steam rising slowly
       C hall         a server hall in perspective: rack rows on both sides, status lights breathing, floor lines converging
       D contour      round 2's contours with depth: two layers at different speeds, a warm glow pooling bottom right */
  const GV = String((window.VARS && VARS.ground) || (window.PROJECT && PROJECT.tracer && PROJECT.tracer.ground) || 'D').toUpperCase();
  const ring = (cx, cy, r, k, sx) => { const n = 64; let d = '';
    for (let i = 0; i <= n; i++) { const a = i / n * Math.PI * 2, rr = r * (1 + .08 * Math.sin(a * 3 + k) + .05 * Math.cos(a * 5 + k * 2));
      d += (i ? 'L' : 'M') + f1(cx + Math.cos(a) * rr * (sx || 1.5)) + ' ' + f1(cy + Math.sin(a) * rr); }
    return '<path d="' + d + 'Z"/>'; };
  const stars = (n, y1, seed) => Array.from({ length: n }, (_, i) => { const x = HS(i + seed) * (window.GRID && GRID.canvas === 'vertical' ? 1080 : 1920), y = HS(i * 3.1 + seed + 7) * y1, r = .8 + HS(i * 7.7 + seed) * 1.6;
    return '<circle class="st" data-k="' + i + '" cx="' + f1(x) + '" cy="' + f1(y) + '" r="' + f1(r) + '"/>'; }).join('');
  const island = (cx, base, w, h, fill, lamp) => { let d = 'M' + f1(cx - w / 2) + ' ' + base;
    for (let i = 0; i <= 24; i++) { const t = i / 24, x = cx - w / 2 + w * t, y = base - h * Math.pow(Math.sin(Math.PI * t), 1.6) * (1 + .12 * Math.sin(t * 19 + cx));
      d += ' L' + f1(x) + ' ' + f1(y); }
    d += ' L' + f1(cx + w / 2) + ' ' + base + 'Z';
    const tower = lamp ? '<rect x="' + f1(cx - 4) + '" y="' + f1(base - h - 46) + '" width="8" height="48" fill="' + fill + '"/><circle class="lamp" cx="' + cx + '" cy="' + f1(base - h - 50) + '" r="7" fill="' + lamp + '"/><circle class="halo" cx="' + cx + '" cy="' + f1(base - h - 50) + '" r="40" fill="url(#trlh' + (lamp === '#FF7A1A' ? 'o' : 'c') + ')"/>' : '';
    return '<path d="' + d + '" fill="' + fill + '"/>' + tower; };
  /* A on the 9:16 stage (the social cut, 2026-12-16): the same picture redrawn on a 1080x1920 viewBox, horizon under the
     content band (1480) so the islands and the sea sit behind the cut's captions, never under a card */
  function gA() {
    const V = !!(window.GRID && GRID.canvas === 'vertical'), W = V ? 1080 : 1920, H = V ? 1920 : 1080, HZ = V ? 1610 : 905;
    const sea = Array.from({ length: 9 }, (_, i) => { const y = HZ + 7 + i * i * (V ? 3.6 : 2.6) + i * 6; return '<path class="wv" data-k="' + i + '" d="M-200 ' + f1(y) + ' Q 160 ' + f1(y - 5) + ' 520 ' + f1(y) + ' T 1240 ' + f1(y) + ' T 1960 ' + f1(y) + ' T 2680 ' + f1(y) + '" style="opacity:' + (.16 + i * .035).toFixed(3) + '"/>'; }).join('');
    const I = V ? [[160, 240, 22], [640, 230, 56], [920, 190, 42]] : [[300, 360, 26], [1310, 300, 58], [1660, 250, 44]];
    const MX = V ? 900 : 1690, MY = V ? 140 : 150;
    const CL = V ? [[80, 300, .8], [520, 200, .7], [900, 460, 1], [300, 620, .8], [1200, 380, .9]] : [[120, 210, 1], [520, 120, .8], [980, 300, 1.2], [1500, 190, .9], [1960, 260, 1.1]];
    const rf = (x, w) => '<path class="refl" d="M' + (x - 10) + ' ' + (HZ + 7) + ' L' + (x + 10) + ' ' + (HZ + 7) + ' L' + (x + 18) + ' ' + H + ' L' + (x - 18) + ' ' + H + 'Z" fill="' + w + '"/>';
    return '<svg viewBox="0 0 ' + W + ' ' + H + '" preserveAspectRatio="none"><defs>' +
      '<linearGradient id="trsky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#070A12"/><stop offset=".7" stop-color="#0E1626"/><stop offset="1" stop-color="#16203A"/></linearGradient>' +
      '<radialGradient id="trmoon"><stop offset="0" stop-color="rgba(241,236,226,.20)"/><stop offset="1" stop-color="rgba(241,236,226,0)"/></radialGradient>' +
      '<radialGradient id="trlho"><stop offset="0" stop-color="rgba(255,122,26,.45)"/><stop offset="1" stop-color="rgba(255,122,26,0)"/></radialGradient>' +
      '<radialGradient id="trlhc"><stop offset="0" stop-color="rgba(95,211,240,.45)"/><stop offset="1" stop-color="rgba(95,211,240,0)"/></radialGradient></defs>' +
      '<rect width="' + W + '" height="' + H + '" fill="url(#trsky)"/><circle cx="' + MX + '" cy="' + MY + '" r="260" fill="url(#trmoon)"/><circle cx="' + MX + '" cy="' + MY + '" r="34" fill="rgba(241,236,226,.16)"/>' +
      '<g class="stars">' + stars(V ? 90 : 70, V ? 1200 : 640, 3) + '</g>' +
      /* "don't make the background static" (2026-12-15): clouds cross the sky, the islands pan, the sea rolls, a boat crosses */
      '<g class="cl">' + CL.map(([x, y, k], i) =>
        '<g class="cld" data-k="' + i + '" data-x="' + x + '"><ellipse cx="0" cy="' + y + '" rx="' + f1(260 * k) + '" ry="' + f1(26 * k) + '" fill="rgba(150,170,210,.055)"/><ellipse cx="' + f1(60 * k) + '" cy="' + f1(y - 14 * k) + '" rx="' + f1(150 * k) + '" ry="' + f1(22 * k) + '" fill="rgba(150,170,210,.045)"/></g>').join('') + '</g>' +
      '<g class="isl">' + island(I[0][0], HZ, I[0][1], I[0][2], '#1A2034') + island(I[1][0], HZ, I[1][1], I[1][2], '#1B1A26', '#FF7A1A') + island(I[2][0], HZ, I[2][1], I[2][2], '#14202A', '#5FD3F0') + '</g>' +
      '<rect y="' + (HZ - 1) + '" width="' + W + '" height="' + (H - HZ + 1) + '" fill="#0B1220"/><g class="sea">' + sea + '</g>' +
      rf(I[1][0], 'rgba(255,122,26,.10)') + rf(I[2][0], 'rgba(95,211,240,.10)') +
      '<g class="boat" data-y="' + (HZ + 31) + '"><path d="M-34 0 L34 0 L24 12 L-24 12Z" fill="#1E2840"/><rect x="-2" y="-40" width="4" height="40" fill="#1E2840"/><path d="M2 -38 L30 -4 L2 -4Z" fill="#26324E"/><circle cx="-26" cy="-6" r="4" fill="#FFB25A"/><circle cx="-26" cy="-6" r="18" fill="url(#trlho)" opacity=".6"/></g></svg>';
  }
  function gB() {
    const tiles = []; for (let y = 0; y < 900; y += 60) for (let x = (y / 60) % 2 ? -60 : 0; x < 1920; x += 120) tiles.push('<rect x="' + x + '" y="' + y + '" width="116" height="56" rx="3"/>');
    const lamp = (x, l) => '<g class="lp" data-x="' + x + '"><line x1="' + x + '" y1="0" x2="' + x + '" y2="' + l + '" stroke="#2A3550" stroke-width="2"/><path d="M' + (x - 46) + ' ' + (l + 40) + ' L' + (x - 18) + ' ' + l + ' L' + (x + 18) + ' ' + l + ' L' + (x + 46) + ' ' + (l + 40) + 'Z" fill="#1E2638"/>' +
      '<ellipse cx="' + x + '" cy="' + (l + 40) + '" rx="46" ry="7" fill="#FFB25A" opacity=".55"/><path class="cone" d="M' + (x - 46) + ' ' + (l + 40) + ' L' + (x - 260) + ' 1080 L' + (x + 260) + ' 1080 L' + (x + 46) + ' ' + (l + 40) + 'Z" fill="url(#trcone)"/></g>';
    const steam = [520, 960, 1400].map((x, i) => '<path class="sm" data-k="' + i + '" d="M' + x + ' 960 C ' + (x - 30) + ' 900, ' + (x + 30) + ' 860, ' + x + ' 800 S ' + (x - 20) + ' 720, ' + (x + 10) + ' 660" />').join('');
    return '<svg viewBox="0 0 1920 1080" preserveAspectRatio="none"><defs><linearGradient id="trcone" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="rgba(255,178,90,.10)"/><stop offset="1" stop-color="rgba(255,178,90,0)"/></linearGradient>' +
      '<linearGradient id="trwall" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0B0F18"/><stop offset="1" stop-color="#111827"/></linearGradient></defs>' +
      '<rect width="1920" height="1080" fill="url(#trwall)"/><g class="tl" fill="none" stroke="rgba(160,175,205,.045)" stroke-width="2">' + tiles.join('') + '</g>' +
      lamp(150, 90) + lamp(1770, 70) + '<g class="steam" fill="none" stroke="rgba(241,236,226,.05)" stroke-width="10" stroke-linecap="round">' + steam + '</g>' +
      '<rect y="958" width="1920" height="14" fill="#2A3550"/><rect y="972" width="1920" height="108" fill="#0C111C"/><rect y="958" width="1920" height="3" fill="rgba(255,178,90,.25)"/></svg>';
  }
  function gC() {
    const VX = 960, VY = 560, racks = [];
    for (const side of [-1, 1]) for (let i = 0; i < 6; i++) {
      const d = Math.pow(.78, i), x0 = VX + side * (960 * d + 40 * d), x1 = VX + side * (960 * d * .78 + 40 * d * .78), top = VY - 560 * d, bot = VY + 520 * d, top2 = VY - 560 * d * .78, bot2 = VY + 520 * d * .78;
      racks.push('<path d="M' + f1(x0) + ' ' + f1(top) + ' L' + f1(x1) + ' ' + f1(top2) + ' L' + f1(x1) + ' ' + f1(bot2) + ' L' + f1(x0) + ' ' + f1(bot) + 'Z" fill="' + (i % 2 ? '#0F1524' : '#111A2B') + '" stroke="#1C2539" stroke-width="1.5"/>');
      for (let j = 0; j < 7; j++) { const t = .12 + j * .12, y = top + (bot - top) * t, y2 = top2 + (bot2 - top2) * t, lx = x0 + (x1 - x0) * .25;
        racks.push('<line x1="' + f1(x0) + '" y1="' + f1(y) + '" x2="' + f1(x1) + '" y2="' + f1(y2) + '" stroke="#1C2539" stroke-width="1"/>');
        racks.push('<circle class="led" data-k="' + (i * 7 + j + (side > 0 ? 50 : 0)) + '" cx="' + f1(lx) + '" cy="' + f1(y + (y2 - y) * .25 + 8 * d) + '" r="' + f1(3.2 * d + .8) + '" fill="' + ((i + j) % 3 ? '#3DDC84' : '#FF7A1A') + '"/>'); } }
    const floor = Array.from({ length: 13 }, (_, i) => { const x = -600 + i * 260; return '<line x1="' + x + '" y1="1080" x2="' + VX + '" y2="' + VY + '"/>'; }).join('') +
      Array.from({ length: 6 }, (_, i) => { const y = VY + 520 * Math.pow(.78, 5 - i); return '<line class="fl" x1="0" y1="' + f1(y) + '" x2="1920" y2="' + f1(y) + '"/>'; }).join('');
    return '<svg viewBox="0 0 1920 1080" preserveAspectRatio="none"><defs><radialGradient id="trhall" cx=".5" cy=".52" r=".7"><stop offset="0" stop-color="#121B2E"/><stop offset="1" stop-color="#080B13"/></radialGradient></defs>' +
      '<rect width="1920" height="1080" fill="url(#trhall)"/><g class="floor" stroke="rgba(120,150,200,.07)" stroke-width="1.5">' + floor + '</g><g class="racks">' + racks.join('') + '</g>' +
      '<rect width="1920" height="1080" fill="url(#trhall)" opacity=".35"/></svg>';
  }
  function gD() {
    const a = [1, 2, 3, 4, 5, 6, 7, 8, 9].map(i => ring(380, 260, i * 84, i)).join(''), b = [1, 2, 3, 4, 5, 6, 7, 8].map(i => ring(1620, 880, i * 92, i + 3)).join(''),
      c = [1, 2, 3, 4, 5].map(i => ring(1100, 120, i * 150, i + 6, 1.8)).join('');
    return '<svg viewBox="-200 -200 2320 1480"><defs><radialGradient id="trglow" cx=".82" cy=".86" r=".5"><stop offset="0" stop-color="rgba(255,122,26,.10)"/><stop offset="1" stop-color="rgba(255,122,26,0)"/></radialGradient></defs>' +
      '<rect x="-200" y="-200" width="2320" height="1480" fill="url(#trglow)"/><g class="gc" style="stroke:rgba(120,150,200,.05);stroke-width:1.5">' + c + '</g><g class="ga">' + a + '</g><g class="gb">' + b + '</g></svg>';
  }
  /* every slide carries its own copy of the ground, so the gradient ids get a per-copy suffix (the registry refuses duplicates) */
  let GN = 0;
  function html() { const u = ++GN, svg = ({ A: gA, B: gB, C: gC, D: gD }[GV] || gD)().replace(/id="(tr\w+)"/g, `id="$1_${u}"`).replace(/url\(#(tr\w+)\)/g, `url(#$1_${u})`);
    return '<div class="tr-g tr-g' + GV + '">' + svg + '</div>'; }
  function frame(g, T) {
    const q = sel => g.querySelectorAll('.tr-g ' + sel);
    if (GV === 'A') {
      q('.wv').forEach(w => { const k = +w.dataset.k; w.setAttribute('transform', 'translate(' + f1(-((T * (30 + k * 6)) % 720)) + ' ' + f1(Math.sin(T * .9 + k) * 3) + ')'); });
      q('.st').forEach(s => { const k = +s.dataset.k; s.style.opacity = (.35 + .35 * (.5 + .5 * Math.sin(T * (.4 + HS(k) * .5) + k))).toFixed(3); });
      q('.halo').forEach((h, i) => { h.style.opacity = (.7 + .3 * Math.sin(T * 1.2 + i * 2)).toFixed(3); });
      q('.isl').forEach(i => i.setAttribute('transform', 'translate(' + f1(Math.sin(T * .12) * 60) + ' 0)'));
      q('.refl').forEach((r, i) => { r.setAttribute('transform', 'translate(' + f1(Math.sin(T * .12) * 60) + ' 0)'); r.style.opacity = (.6 + .4 * Math.sin(T * 2.1 + i * 1.3)).toFixed(3); });
      q('.cld').forEach(c => { const k = +c.dataset.k, x = ((+c.dataset.x + T * (16 + k * 4)) % 2500) - 300; c.setAttribute('transform', 'translate(' + f1(x) + ' ' + f1(Math.sin(T * .2 + k) * 6) + ')'); });
      q('.boat').forEach(b => { const x = ((T * 22) % 2300) - 190; b.setAttribute('transform', 'translate(' + f1(x) + ' ' + f1((+b.dataset.y || 936) + Math.sin(T * 1.4) * 3) + ') rotate(' + (Math.sin(T * 1.1) * 2.5).toFixed(2) + ')'); });
    } else if (GV === 'B') {
      q('.sm').forEach(s => { const k = +s.dataset.k, ph = ((T * .12 + k / 3) % 1); s.setAttribute('transform', 'translate(' + f1(Math.sin(T * .5 + k) * 10) + ' ' + f1(-ph * 120) + ')'); s.style.opacity = Math.sin(Math.PI * ph).toFixed(3); });
      q('.lp').forEach((l, i) => { const x = +l.dataset.x; l.setAttribute('transform', 'rotate(' + (Math.sin(T * .45 + i * 1.7) * 1.2).toFixed(3) + ' ' + x + ' 0)'); });
    } else if (GV === 'C') {
      q('.led').forEach(l => { const k = +l.dataset.k; l.style.opacity = (.25 + .75 * Math.pow(.5 + .5 * Math.sin(T * (.7 + HS(k) * 1.3) + k * 2.1), 3)).toFixed(3); });
      q('.racks').forEach(r => r.setAttribute('transform', 'translate(' + f1(Math.sin(T * .07) * 14) + ' 0)'));
    } else {
      const ga = g.querySelector('.tr-g .ga'), gb = g.querySelector('.tr-g .gb'), gc = g.querySelector('.tr-g .gc'); if (!ga) return;
      ga.setAttribute('transform', 'translate(' + f1(Math.sin(T * .1) * 50) + ' ' + f1(Math.cos(T * .08) * 30) + ') rotate(' + (T * .5 % 360).toFixed(2) + ' 380 260)');
      gb.setAttribute('transform', 'translate(' + f1(Math.cos(T * .09) * -50) + ' ' + f1(Math.sin(T * .07) * 30) + ') rotate(' + (-T * .4 % 360).toFixed(2) + ' 1620 880)');
      gc.setAttribute('transform', 'translate(' + f1(Math.sin(T * .04) * 90) + ' ' + f1(Math.cos(T * .05) * 20) + ')');
    }
  }
  window.BS_GROUND = { theme: 'tracer', kind: 'tracer', icons: {}, marks: [], routes: [], nodes: [], html, frame };
  if (window.bsInstallGround) window.bsInstallGround();
})();
