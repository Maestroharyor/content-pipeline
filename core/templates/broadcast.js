/* broadcast: the websockets-sse-polling theme (core/styles/broadcast.css), his look pick of 2026-12-02 (B "Radio night" +
   C "DevTools after dark", animation "Tune in" + "Waterfall clock"; projects/websockets-sse-polling-looks).
   A theme ON slate (PROJECT.theme 'broadcast', themeBase ['slate']): slate's engine, views, VS Code, Terminal, iPhone,
   chips, cards, counters and the ON overlay all apply; folio.js loads first for its `scene` kind (one animated SVG drawing
   timed by data attributes), which draws every radio-night analogy and diagram here.

   TUNE IN: an element entering with fx 'tune' (cafe items) or data-fx="tune" (scene parts) arrives out of blur with its
   letters spread, then locks sharp; every headline tunes in the same way. The ground: a navy night with a slow aurora,
   faint static and a frequency scale gliding along the foot (margins only, never behind a word).

   ---------- kinds (item.k), on top of slate's
   tuner    {w, h? (150), from? (95), wander?: true, steps?: [{b, f, text?}], marks?: [{f, label, cls?, b?}], text?}
            the glass tuning band, 88-108 MHz. The red needle wanders until the first step, then sweeps (.8 s) to each
            step's frequency; text = the station readout under the band ("LOCKED · 101.5 · text/event-stream").
            marks = station flags above the band (Polling 91.0, SSE 101.5, WebSockets 105.9), each on its beat.
   devtools {w, h, url, tab, fav?, page (html), ph? (page height, 200), span? (waterfall seconds, 10), clock? (beat: t = 0
            of the waterfall; default the entrance), rows: [{b?, at?, name, st, ty, d?, open?, cls?, size?}],
            dtab? ('Network'), es?: {b, sel? (row index), rows: [{b, id, type, data, time}]}, sum?: true}
            Chrome (dark) with DevTools docked under the page on the Network panel. THE WATERFALL CLOCK: the playhead sweeps
            the waterfall at real time from `clock`; a row appears when its request starts (its beat b, or `at` seconds
            on the waterfall clock) and its bar grows while it runs (d seconds; open: true never stops: a pending stream).
            es: on its beat the panel switches to the selected request's EventStream tab and its messages land on their
            beats, one row each.

   TRAP: a scene part animated by data attributes gets a CSS transform, which replaces its SVG transform attribute: never put
   data-b / data-mv / data-out on a <g transform=…>; wrap it (<g data-b=…><g transform=…>…</g></g>).

   window.BC: SVG helpers for slide authors (strings, for scene items): radio, mast, server, browser, laptop, phoneMini,
   student, car, counter, cloud, gate, clock, pill, say (a speech bubble: body + tail as one outline), sh (the StudyHub mark), shWord (mark + wordmark, html). */
(function () {
  if (!window.SL || !window.FO) throw new Error('broadcast: slate.js and folio.js must load first');
  const ON = !!(window.PROJECT && PROJECT.theme === 'broadcast');
  const U = SL.util, cl = U.cl, eo = U.eo, f1 = U.f1;
  const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  const HS = n => { const s = Math.sin(n * 127.1 + 11.3) * 43758.5453; return s - Math.floor(s); };
  const ease = x => { x = cl(x, 0, 1); return x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; };
  const clock = FO.clock, isBeat = FO.isBeat, baseBeat = FO.baseBeat;

  /* =========================== the StudyHub mark (Maya's made-up study app) ===========================
     A rounded blue tile with an open book whose right page carries a small speech spark (the AI tutor). */
  let SHN = 0;
  const sh = (s = 40) => { const u = 'shg' + (++SHN);
    return `<svg width="${s}" height="${s}" viewBox="0 0 48 48"><defs><linearGradient id="${u}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#6FB4FF"/><stop offset="1" stop-color="#2F62E0"/></linearGradient></defs>` +
      `<rect width="48" height="48" rx="12" fill="url(#${u})"/><path d="M9 15.5c4.6-1.6 9.6-1.2 14 1.3v19c-4.4-2.5-9.4-2.9-14-1.3z" fill="#fff"/>` +
      `<path d="M39 15.5c-4.6-1.6-9.6-1.2-14 1.3v19c4.4-2.5 9.4-2.9 14-1.3z" fill="#DCEBFF"/><path d="M29 22.5h6.4a1.6 1.6 0 0 1 1.6 1.6v3.6a1.6 1.6 0 0 1-1.6 1.6h-3.2l-2.6 2.2v-2.2a1.6 1.6 0 0 1-1.6-1.6v-3.6a1.6 1.6 0 0 1 1.6-1.6z" fill="#2F62E0"/></svg>`; };
  const shWord = (s = 40, fs) => `<span class="bc-sh" style="font-size:${fs || Math.round(s * .78)}px">${sh(s)}<span>Study<em>Hub</em></span></span>`;
  const shSvg = (x, y, s = 48) => `<g transform="translate(${f1(x)} ${f1(y)}) scale(${(s / 48).toFixed(4)})">${sh(48).replace(/^<svg[^>]*>|<\/svg>$/g, '')}</g>`;

  /* =========================== drawing helpers (SVG strings for scene items) =========================== */
  const t = (x, y, s, cls = 'bc-lab', a = 'middle', extra = '') => `<text class="${cls}" x="${f1(x)}" y="${f1(y)}" text-anchor="${a}"${extra}>${s}</text>`;
  /* the browser as a desk radio (B): body, speaker grille, a display, two knobs; label under it. disp = the display's id. */
  const radio = (x, y, o = {}) => { const s = o.s || 1, id = o.id ? ` id="${o.id}"` : '';
    return `<g transform="translate(${f1(x)} ${f1(y)}) scale(${s})"><rect x="-150" y="-80" width="300" height="170" rx="26" class="bc-dev"/>` +
      `<circle cx="-80" cy="10" r="52" class="bc-dev2"/>${[0, 1, 2, 3, 4].map(i => `<circle cx="-80" cy="10" r="${10 + i * 9}" fill="none" stroke="#2A3A60" stroke-width="2"/>`).join('')}` +
      `<rect x="-10" y="-50" width="140" height="60" rx="8" class="bc-scr"/><text${id} x="60" y="-12" text-anchor="middle" class="bc-m t">${o.disp || '--.-'}</text>` +
      `<circle cx="20" cy="52" r="14" fill="#3B4E7A"/><circle cx="100" cy="52" r="14" fill="#3B4E7A"/>` +
      (o.label === false ? '' : t(0, 132, esc(o.label || 'Browser')) + (o.sub ? t(0, 160, esc(o.sub), 'bc-sub') : '')) + '</g>'; };
  /* the server as a broadcast mast; the tip lamp is red (lit class on air) */
  const mast = (x, y, o = {}) => { const s = o.s || 1;
    return `<g transform="translate(${f1(x)} ${f1(y)}) scale(${s})"><path d="M-70 90L0 -170L70 90" fill="none" stroke="#8FA3C8" stroke-width="6" stroke-linejoin="round"/>` +
      `<path d="M-48 10L48 10M-30 -60L30 -60M-58 50L58 50M-44 10L30 -60M44 10L-30 -60" stroke="#8FA3C8" stroke-width="4"/><rect x="-90" y="88" width="180" height="14" rx="7" fill="#3B4E7A"/>` +
      `<circle cy="-178" r="13" fill="#FF5A6A" style="filter:drop-shadow(0 0 10px rgba(255,90,106,.8))"/>` +
      (o.label === false ? '' : t(0, 140, esc(o.label || 'Server')) + (o.sub ? t(0, 168, esc(o.sub), 'bc-sub') : '')) + '</g>'; };
  /* a server rack: w x h panel with n blades and status lamps */
  const server = (x, y, o = {}) => { const w = o.w || 170, h = o.h || 200, n = o.n || 4, rh = (h - 28) / n, c = o.cls || 'b';
    return `<g transform="translate(${f1(x)} ${f1(y)})"><rect width="${w}" height="${h}" rx="16" class="bc-panel ${c}"/>` +
      Array.from({ length: n }, (_, i) => { const yy = 14 + i * rh; return `<rect x="16" y="${f1(yy)}" width="${w - 32}" height="${f1(rh - 10)}" rx="6" fill="#13284F"/><circle cx="${w - 36}" cy="${f1(yy + (rh - 10) / 2)}" r="6" class="${i ? 'g' : 'a'}"/>` +
        `<path d="M32 ${f1(yy + (rh - 10) / 2)}H${w - 64}" stroke="#2F5596" stroke-width="5" stroke-linecap="round"/>`; }).join('') +
      (o.label ? t(w / 2, h + 40, esc(o.label), 'bc-lab sm') : '') + (o.sub ? t(w / 2, h + 68, esc(o.sub), 'bc-sub') : '') + '</g>'; };
  /* a small browser window (dark Chrome): title bar, url, and an inner area for page content */
  /* review 2 ("all boxes like this have border issues"): the page fill used to cover the frame's outline at the bottom; now
     the page is the frame's own rounded fill and the outline is drawn LAST, over the page and its content */
  const browser = (x, y, w, h, o = {}) => `<g transform="translate(${f1(x)} ${f1(y)})"><rect width="${w}" height="${h}" rx="14" fill="#0F1420"/>` +
    `<path d="M0 14a14 14 0 0 1 14-14H${w - 14}a14 14 0 0 1 14 14V40H0z" fill="#35363A"/><circle cx="20" cy="20" r="6" fill="#FF5F57"/><circle cx="40" cy="20" r="6" fill="#FEBC2E"/><circle cx="60" cy="20" r="6" fill="#28C840"/>` +
    `<g data-ill="1"><rect x="80" y="8" width="${w - 94}" height="24" rx="12" fill="#202124"/></g>` + `<g data-ill="1">${shSvg(92, 12, 16)}</g>` + `<text x="118" y="26" style="font:500 16px Inter,sans-serif;fill:#E3E6EB">${esc(o.url || 'studyhub.app')}</text>` +
    (o.inner || '') + `<rect x="1" y="1" width="${w - 2}" height="${h - 2}" rx="13.5" fill="none" stroke="#3C4043" stroke-width="2"/>` +
    (o.label ? t(w / 2, h + 40, esc(o.label), 'bc-lab sm') : '') + '</g>';
  /* a laptop (front view): screen with StudyHub, hinge, base; lid: 0..1 closing (a scaleY on the screen) */
  const laptop = (x, y, o = {}) => { const s = o.s || 1;
    return `<g transform="translate(${f1(x)} ${f1(y)}) scale(${s})"><rect x="-130" y="-170" width="260" height="170" rx="12" fill="#1A2440" stroke="#3B4E7A" stroke-width="3"/>` +
      `<rect x="-116" y="-156" width="232" height="142" rx="4" fill="#0F1420"/>${shSvg(-104, -146, 26)}<rect x="-70" y="-140" width="90" height="10" rx="5" fill="#2F5596"/>` +
      `<rect x="-104" y="-108" width="208" height="12" rx="6" fill="#20304F"/><rect x="-104" y="-86" width="160" height="12" rx="6" fill="#20304F"/>` +
      `<path d="M-160 0H160L146 16H-146Z" fill="#3B4E7A"/>` + (o.label ? t(0, 56, esc(o.label), 'bc-lab sm') : '') + '</g>'; };
  /* a small phone (front): frame, island, StudyHub screen */
  const phoneMini = (x, y, o = {}) => { const s = o.s || 1;
    return `<g transform="translate(${f1(x)} ${f1(y)}) scale(${s})"><rect x="-56" y="-110" width="112" height="220" rx="20" fill="#1A2440" stroke="#8FA3C8" stroke-width="3"/>` +
      `<rect x="-48" y="-102" width="96" height="204" rx="14" fill="#0F1420"/><rect x="-16" y="-96" width="32" height="9" rx="4.5" fill="#000"/>${shSvg(-38, -76, 24)}` +
      `<rect x="-38" y="-40" width="76" height="9" rx="4.5" fill="#2F5596"/><rect x="-38" y="-24" width="56" height="9" rx="4.5" fill="#20304F"/>` +
      (o.label ? t(0, 150, esc(o.label), 'bc-lab sm') : '') + '</g>'; };
  /* a cloud (the model / OpenAI side) */
  const cloud = (x, y, o = {}) => { const s = o.s || 1, c = o.cls || 'v';
    return `<g transform="translate(${f1(x)} ${f1(y)}) scale(${s})"><path d="M-110 40a46 46 0 0 1 8-90 64 64 0 0 1 120-14 50 50 0 0 1 84 44 44 44 0 0 1-10 60z" class="bc-panel ${c}"/>` +
      (o.label ? t(0, 22, esc(o.label), 'bc-lab sm') : '') + '</g>'; };
  /* a gate (closed bars; data-on opens it by sliding the bars up) */
  const gate = (x, y, o = {}) => `<g transform="translate(${f1(x)} ${f1(y)})"><rect x="-8" y="-90" width="16" height="200" rx="6" fill="#3B4E7A"/><rect x="92" y="-90" width="16" height="200" rx="6" fill="#3B4E7A"/>` +
    `<g${o.open ? ` data-mv="${o.open}" data-dy="-150"` : ''}>${[0, 1, 2, 3].map(i => `<rect x="${12 + i * 22}" y="-80" width="10" height="180" rx="5" fill="#FF6B7A"/>`).join('')}</g></g>`;
  /* an analogue clock face with a sweeping hand (data-spin) */
  const clockFace = (x, y, r, o = {}) => `<g transform="translate(${f1(x)} ${f1(y)})"><circle r="${r}" class="bc-panel ${o.cls || 'a'}"/>` +
    Array.from({ length: 12 }, (_, i) => { const a = i * Math.PI / 6; return `<path d="M${f1(Math.sin(a) * r * .78)} ${f1(-Math.cos(a) * r * .78)}L${f1(Math.sin(a) * r * .9)} ${f1(-Math.cos(a) * r * .9)}" stroke="#8FA3C8" stroke-width="3"/>`; }).join('') +
    `<g data-spin="1" data-rps="${o.rps || .5}"${o.from ? ` data-spin-from="${o.from}"` : ''}${o.until ? ` data-spin-until="${o.until}"` : ''} data-origin="center"><path d="M0 0V${-r * .72}" stroke="#F2C46D" stroke-width="5" stroke-linecap="round"/><circle r="${r}" fill="none" stroke="none"/></g><circle r="7" fill="#F2C46D"/></g>`;
  /* a chip on the drawing: rounded pill with mono text */
  const pill = (x, y, s, o = {}) => { const fs = o.fs || 22, w = o.w || Math.max(80, String(s).replace(/<[^>]+>/g, '').length * fs * .62 + 40), h = o.h || fs + 26;
    return `${o.attr ? `<g ${o.attr}>` : ''}<g transform="translate(${f1(x)} ${f1(y)})"><rect x="${f1(-w / 2)}" y="${f1(-h / 2)}" width="${f1(w)}" height="${h}" rx="${o.rx != null ? o.rx : h / 2}" class="bc-panel ${o.cls || 'b'}"/>` +
      `<text y="${f1(fs * .36)}" text-anchor="middle" style="font:700 ${fs}px ${o.font || 'JB,monospace'};fill:${o.ink || '#EAF2FF'}">${s}</text></g>${o.attr ? '</g>' : ''}`; };
  /* a speech bubble: the pill and its tail as ONE closed path (one fill, one stroke), so the outline runs unbroken from the
     body down the tail and back (review 5: a pill with a separate stroked tail on top showed a seam where they met).
     x, y = the body's centre; o.tail = [tx, ty] the tip (below the body: the tail leaves the bottom edge; above: the top);
     o.bx = where the tail's base sits on that edge (default: under the tip, kept clear of the rounded ends); o.tw = half the
     base (12). Text and sizing as BC.pill (fs, w, h, rx, cls, font, ink, attr). */
  const say = (x, y, s, o = {}) => { const fs = o.fs || 22, w = o.w || Math.max(80, String(s).replace(/<[^>]+>/g, '').length * fs * .62 + 40), h = o.h || fs + 26;
    const r = Math.min(o.rx != null ? o.rx : h / 2, h / 2), L = -w / 2, R = w / 2, T = -h / 2, Bt = h / 2, tw = o.tw || 12;
    let top = '', bot = '';
    if (o.tail) { const tx = o.tail[0] - x, ty = o.tail[1] - y, bx = cl(o.bx != null ? o.bx - x : tx, L + r + tw, R - r - tw);
      if (ty > 0) bot = `H${f1(bx + tw)}L${f1(tx)} ${f1(ty)}L${f1(bx - tw)} ${f1(Bt)}`;
      else top = `H${f1(bx - tw)}L${f1(tx)} ${f1(ty)}L${f1(bx + tw)} ${f1(T)}`; }
    const d = `M${f1(L + r)} ${f1(T)}${top}H${f1(R - r)}A${f1(r)} ${f1(r)} 0 0 1 ${f1(R)} ${f1(T + r)}V${f1(Bt - r)}A${f1(r)} ${f1(r)} 0 0 1 ${f1(R - r)} ${f1(Bt)}` +
      `${bot}H${f1(L + r)}A${f1(r)} ${f1(r)} 0 0 1 ${f1(L)} ${f1(Bt - r)}V${f1(T + r)}A${f1(r)} ${f1(r)} 0 0 1 ${f1(L + r)} ${f1(T)}Z`;
    return `${o.attr ? `<g ${o.attr}>` : ''}<g transform="translate(${f1(x)} ${f1(y)})"><path d="${d}" class="bc-panel ${o.cls || 'b'}" stroke-linejoin="round"/>` +
      `<text y="${f1(fs * .36)}" text-anchor="middle" style="font:700 ${fs}px ${o.font || 'Inter,sans-serif'};fill:${o.ink || '#EAF2FF'}">${s}</text></g>${o.attr ? '</g>' : ''}`; };
  /* a straight arrow from a to z with a head; cls colour; draw beat optional */
  const arrow = (a, z, o = {}) => { const [x1, y1] = a, [x2, y2] = z, ang = Math.atan2(y2 - y1, x2 - x1), L = 20;
    const hx = x2 - Math.cos(ang) * 2, hy = y2 - Math.sin(ang) * 2;
    const h = `M${f1(hx - L * Math.cos(ang - .45))} ${f1(hy - L * Math.sin(ang - .45))}L${f1(hx)} ${f1(hy)}L${f1(hx - L * Math.cos(ang + .45))} ${f1(hy - L * Math.sin(ang + .45))}`;
    const at = o.b ? ` data-draw="${o.b}" pathLength="1"${o.d ? ` data-d="${o.d}"` : ''}` : '';
    return `<g${o.g ? ' ' + o.g : ''}><path class="bc-ln ${o.cls || 'b'}${o.thin ? ' thin' : ''}${o.dash ? ' dash' : ''}" d="M${f1(x1)} ${f1(y1)}L${f1(x2)} ${f1(y2)}"${at}/>` +
      `<path class="bc-ln ${o.cls || 'b'}${o.thin ? ' thin' : ''}" d="${h}"${o.b ? ` data-b="${o.b}+${o.d ? (+o.d * .85).toFixed(2) : '.5'}" data-fx="fade"` : ''}/></g>`; };
  window.BC = { radio, mast, server, browser, laptop, phoneMini, cloud, gate, clock: clockFace, pill, say, arrow, t, sh, shWord, shSvg, esc, f1, HS };

  /* =========================== tune in: blur + spread letters, locking sharp ===========================
     Headlines (h1In) and cafe items with fx 'tune' (cafe.js), scene parts with data-fx="tune" (folio.js). */
  if (ON && typeof window.h1In === 'function' && !window.h1In.__bc) {
    const base = window.h1In;
    const tuned = function (id, p) { base(id, p); const e = el(id); if (!e) return; const k = eo(cl(p * 1.25, 0, 1));
      e.style.filter = k < 1 ? `blur(${f1(9 * (1 - k))}px)` : ''; e.style.letterSpacing = k < 1 ? `${((1 - k) * .22 - .02).toFixed(3)}em` : ''; };
    tuned.__bc = true; window.h1In = tuned;
  }

  /* =========================== tuner =========================== */
  const FMIN = 88, FMAX = 108;
  SL.kind('tuner', {
    fx: 'tune',
    beats: it => [].concat((it.steps || []).map(s => s.b), (it.marks || []).map(m => m.b)).filter(isBeat).map(baseBeat),
    html: it => { const w = it.w, x0 = 34, x1 = w - 34, X = f => x0 + (f - FMIN) / (FMAX - FMIN) * (x1 - x0);
      let tk = ''; for (let i = 0; i <= 60; i++) { const f = FMIN + i / 3, x = X(f), big = i % 6 === 0;
        tk += `<path class="tk${big ? ' big' : ''}" d="M${f1(x)} ${big ? 34 : 48}V70"/>` + (big ? `<text class="fq" x="${f1(x)}" y="96" text-anchor="middle">${Math.round(f)}</text>` : ''); }
      const mk = (it.marks || []).map((m, i) => `<g class="mkg" data-i="${i}" transform="translate(${f1(X(m.f))} 0)"><path d="M0 22V10" stroke="currentColor" stroke-width="3" class="mk ${m.cls || ''}" style="stroke:currentColor"/><circle cy="6" r="5" class="mkd mk ${m.cls || ''}"/>` +
        `<text class="mk ${m.cls || ''}" y="-8" text-anchor="middle">${esc(m.label)}</text></g>`).join('');
      return `<div class="bc-tu"><svg viewBox="0 0 ${w} ${it.h}"><rect class="gl" x="0" y="20" width="${w}" height="96" rx="14"/>${tk}${mk}` +
        `<g class="nd"><rect x="-3" y="10" width="6" height="116" rx="2"/><circle cy="10" r="8"/></g><text class="st" x="${w / 2}" y="${it.h - 2}" text-anchor="middle"></text></svg></div>`; },
    frame: (c, B, it, e) => {
      const K = clock(c, B, it), w = it.w, x0 = 34, x1 = w - 34, X = f => x0 + (f - FMIN) / (FMAX - FMIN) * (x1 - x0);
      let f = it.from != null ? it.from : 95, txt = it.text || '', last = null, prevF = f;
      (it.steps || []).forEach(s => { const a = K.atB(s.b); if (a == null || a < 0) return; prevF = f; last = { s, a }; f = s.f; if (s.text != null) txt = s.text; });
      let nf;
      if (!last) nf = it.wander === false ? f : f + 1.1 * Math.sin(c.local * 1.6) + .4 * Math.sin(c.local * 3.7);
      else { const k = ease(last.a / .8); const from = last === null ? f : prevF; nf = from + (f - from) * k + (k < 1 ? .25 * Math.sin(last.a * 40) * (1 - k) : 0); }
      const nd = e.querySelector('.nd'); nd.setAttribute('transform', `translate(${f1(X(nf))} 0)`);
      const st = e.querySelector('.st'); if (st.textContent !== txt) st.textContent = txt;
      const lockK = last ? cl((last.a - .6) / .3, 0, 1) : 1; st.style.opacity = txt ? (last ? lockK : 1).toFixed(3) : 0;
      st.style.filter = last && lockK < 1 ? `blur(${f1(5 * (1 - lockK))}px)` : '';
      e.querySelectorAll('.mkg').forEach(g => { const m = it.marks[+g.dataset.i], a = m.b ? K.atB(m.b) : 99, k = a == null || a < 0 ? 0 : eo(cl(a / .45, 0, 1));
        g.style.opacity = k.toFixed(3); g.style.filter = k < 1 ? `blur(${f1(6 * (1 - k))}px)` : ''; });
    },
  });

  /* =========================== rings: a broadcast, waves leaving a source ===========================
     {b, until?, ox, oy (origin in the item box), r0? (20), r1? (300), n? (5), rate? (.8 waves/s), arc?: [a0, a1] degrees
      (default the full circle; 0 = right, 180 = left), cls? 't'}   rings expand from b on and fade as they grow */
  SL.kind('rings', {
    fx: 'none',
    beats: it => [it.b, it.until].filter(isBeat).map(baseBeat),
    html: it => `<svg class="fo-sc" viewBox="0 0 ${it.w} ${it.h}">${Array.from({ length: it.n || 5 }, () => '<path fill="none" stroke-width="4" stroke-linecap="round"/>').join('')}</svg>`,
    frame: (c, B, it, e) => {
      const K = clock(c, B, it), a = K.atB(it.b), u = it.until ? K.atB(it.until) : null, n = it.n || 5, r0 = it.r0 || 20, r1 = it.r1 || 300;
      const col = { t: '#7FF5FF', b: '#5AA8FF', g: '#5FD38D', a: '#F2C46D', r: '#FF6B7A', v: '#B49CFF' }[it.cls || 't'];
      const [a0, a1] = it.arc || [0, 360], full = a1 - a0 >= 359;
      const fadeOut = u != null && u >= 0 ? 1 - cl(u / .5, 0, 1) : 1;
      e.querySelectorAll('path').forEach((p, i) => {
        if (a == null || a < 0) { p.setAttribute('d', ''); return; }
        const l = (a * (it.rate || .8) + i / n) % 1, born = a * (it.rate || .8) - i / n; if (born < 0) { p.setAttribute('d', ''); return; }
        const r = r0 + (r1 - r0) * l, R = d => d * Math.PI / 180;
        const d = full ? `M${f1(it.ox + r)} ${f1(it.oy)}A${f1(r)} ${f1(r)} 0 1 1 ${f1(it.ox + r - .01)} ${f1(it.oy)}` :
          `M${f1(it.ox + r * Math.cos(R(a0)))} ${f1(it.oy - r * Math.sin(R(a0)))}A${f1(r)} ${f1(r)} 0 0 0 ${f1(it.ox + r * Math.cos(R(a1)))} ${f1(it.oy - r * Math.sin(R(a1)))}`;
        p.setAttribute('d', d); p.setAttribute('stroke', col); p.style.opacity = (.7 * (1 - l) * fadeOut).toFixed(3);
      });
    },
  });

  /* =========================== devtools: dark Chrome + DevTools on the waterfall clock =========================== */
  const NAV = '<svg viewBox="0 0 24 24"><path fill="none" stroke="currentColor" stroke-width="2" d="M15 5l-7 7 7 7"/></svg><svg viewBox="0 0 24 24"><path fill="none" stroke="currentColor" stroke-width="2" d="M9 5l7 7-7 7"/></svg>' +
    '<svg viewBox="0 0 24 24"><path fill="none" stroke="currentColor" stroke-width="2" d="M19 12a7 7 0 1 1-2-5M19 4v4h-4"/></svg>';
  const LOCK = '<svg class="lk" viewBox="0 0 24 24"><path fill="currentColor" d="M7 10V8a5 5 0 0 1 10 0v2h1a1 1 0 0 1 1 1v9a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1v-9a1 1 0 0 1 1-1zm2 0h6V8a3 3 0 0 0-6 0z"/></svg>';
  const DTABS = ['Elements', 'Console', 'Sources', 'Network', 'Performance', 'Application'];
  const NCOLS = w => `${Math.round(w * .30)}px 80px 120px 80px 1fr`;
  const dtGeo = it => { const ph = it.ph != null ? it.ph : 200, top = 90 + ph, wfW = it.w - Math.round(it.w * .30) - 80 - 120 - 80 - 18 - 14; return { ph, top, wfW }; };
  SL.kind('devtools', {
    fx: 'up',
    beats: it => [it.clock].concat((it.rows || []).map(r => r.b), it.es ? [it.es.b].concat(it.es.rows.map(r => r.b)) : []).filter(isBeat).map(baseBeat),
    html: it => { const G = dtGeo(it), url = esc(it.url || 'studyhub.app'), dm = url.indexOf('/');
      const fav = it.fav || sh(20);
      const tabs = (it.tabs || [{ title: it.tab || 'StudyHub', on: true }]).map(tb => `<div class="tab${tb.on ? ' on' : ''}"><span class="fav">${tb.fav || fav}</span>${esc(tb.title)}</div>`).join('');
      const span = it.span || 10, n = Math.max(1, Math.round(span / (span > 20 ? 10 : span > 8 ? 2 : 1)));
      const ticks = Array.from({ length: n }, (_, i) => `<span class="tick" style="left:${f1(G.wfW * i / n)}px">${f1(span * i / n)} s</span>`).join('');
      const head = `<div class="hd" style="grid-template-columns:${NCOLS(it.w)}"><span>Name</span><span>Status</span><span>Type</span><span>Size</span><span class="wf" style="border:0">${ticks}</span></div>`;
      const esTab = it.es ? `<div class="esp" style="top:38px;opacity:0"><div class="dtabs" style="padding-left:${Math.round(it.w * .30) + 18}px"><span>Headers</span><span>Payload</span><span>Preview</span><span>Response</span><span class="on">EventStream</span><span>Timing</span></div>` +
        `<div class="hd" style="grid-template-columns:90px 160px 1fr 150px"><span>Id</span><span>Type</span><span>Data</span><span>Time</span></div><div class="esr"></div></div>` : '';
      return `<div class="bc-dt"><div class="dots"><i style="background:#FF5F57"></i><i style="background:#FEBC2E"></i><i style="background:#28C840"></i></div>` +
        `<div class="tabs">${tabs}</div><div class="bar"><span class="nav">${NAV}</span><div class="url">${LOCK}<span>${dm > 0 ? url.slice(0, dm) + '<span class="dm">' + url.slice(dm) + '</span>' : url}</span></div></div>` +
        `<div class="page" style="height:${G.ph}px">${it.page || ''}</div>` +
        `<div class="dev" style="top:${G.top}px"><div class="dtabs">${DTABS.map(d => `<span${d === (it.dtab || 'Network') ? ' class="on"' : ''}>${d}</span>`).join('')}</div>` +
        `<div class="net">${head}<div class="rows"></div></div>${esTab}<div class="ph" style="top:38px;bottom:30px"></div>` +
        `<div class="sum"><span><b class="nreq">0</b> requests</span><span><b class="nkb">0 kB</b> transferred</span><span class="fin">Finish: 0 ms</span></div></div></div>`; },
    frame: (c, B, it, e) => {
      const K = clock(c, B, it), G = dtGeo(it), span = it.span || 10, wx = Math.round(it.w * .30) + 80 + 120 + 80 + 18;
      const t0 = it.clock ? K.atB(it.clock) : K.since;   // seconds on the waterfall clock
      const now = t0 == null ? -1 : t0;
      const px = s => cl(s / span, 0, 1) * G.wfW;
      // the rows: each starts at its beat (converted to waterfall time) or at `at`
      const rows = (it.rows || []).map((r, i) => { let a = r.at;
        if (r.b != null) { const q = K.atB(r.b); a = q == null ? null : (q === 99 ? -99 : now - q); }
        return Object.assign({ i, a }, r); }).filter(r => r.a != null && now >= r.a);
      const ph = e.querySelector('.ph'); ph.style.left = f1(wx + px(Math.max(0, now))) + 'px'; ph.style.opacity = now >= 0 && now <= span ? 1 : 0;
      const html = rows.map(r => { const end = r.open ? now : Math.min(now, r.a + (r.d || .4)), done = !r.open && now >= r.a + (r.d || .4);
        const k = eo(cl((now - r.a) / .3, 0, 1)), bc = (r.cls || '') + (r.open ? ' open' : '');
        const stt = done || r.open ? r.st : '(pending)', sc = !done && !r.open ? 's p' : 's' + (/^[45]/.test(String(r.st)) ? ' r' : String(r.st) === '101' ? ' a' : '');
        return `<div class="rw${r.sel ? ' sel' : ''}" style="grid-template-columns:${NCOLS(it.w)};opacity:${k.toFixed(3)};transform:translateY(${f1(-10 * (1 - k))}px)">` +
          `<span class="nm"><i class="${r.cls || ''}"></i>${esc(r.name)}</span><span class="${sc}">${esc(stt)}</span><span class="ty">${esc(r.ty)}</span><span class="ty">${done ? esc(r.size || '0.3 kB') : r.open ? esc(r.size || '…') : ''}</span>` +
          `<span class="wf"><b class="${bc}" style="left:${f1(px(r.a))}px;width:${f1(Math.max(4, px(end) - px(r.a)))}px"></b></span></div>`; }).join('');
      const box = e.querySelector('.rows'); if (box.__h !== html) { box.innerHTML = html; box.__h = html; }
      e.querySelector('.nreq').textContent = rows.length;
      e.querySelector('.nkb').textContent = (rows.length * .3).toFixed(1) + ' kB';
      e.querySelector('.fin').textContent = 'Finish: ' + (now > 0 ? (now < 60 ? now.toFixed(2) + ' s' : Math.floor(now / 60) + '.' + String(Math.floor(now % 60)).padStart(2, '0') + ' min') : '0 ms');
      if (it.es) { const a = K.atB(it.es.b), k = a == null || a < 0 ? 0 : eo(cl(a / .3, 0, 1)), es = e.querySelector(".esp");
        es.style.opacity = k.toFixed(3); es.style.transform = `translateY(${f1(14 * (1 - k))}px)`;
        e.querySelector('.net').style.opacity = (1 - k).toFixed(3);
        const dt = e.querySelectorAll('.dev>.dtabs span'); dt.forEach(s => { s.classList.toggle('on', s.textContent === (k > .5 ? 'Network' : (it.dtab || 'Network'))); });
        const shown = it.es.rows.filter(r => { const q = K.atB(r.b); return q != null && q >= 0; });
        const eh = shown.map(r => { const q = K.atB(r.b), kk = eo(cl(q / .3, 0, 1));
          return `<div class="rw${q < 1 ? ' new' : ''}" style="grid-template-columns:90px 160px 1fr 150px;opacity:${kk.toFixed(3)};transform:translateY(${f1(-12 * (1 - kk))}px)"><span>${esc(r.id)}</span><span>${esc(r.type)}</span><span class="d">${esc(r.data)}</span><span class="tm">${esc(r.time)}</span></div>`; }).join('');
        const eb = e.querySelector('.esr'); if (eb.__h !== eh) { eb.innerHTML = eh; eb.__h = eh; }
        ph.style.opacity = k > .5 ? 0 : ph.style.opacity; }
    },
  });

  if (!ON) return;
  /* =========================== the ground: radio night =========================== */
  const W = 1920, H = 1080, NST = 70;
  let GID = 0;
  function html() { const gid = ++GID;
    let stc = ''; for (let i = 0; i < NST; i++) stc += `<circle r="${f1(.8 + HS(i * 3.1) * 1.3)}"/>`;
    /* review 4 ("background elements shouldn't overflow"): the waves and the frequency scale run edge to edge, so a mask fades
       both out over the outer 110 px of each side; nothing scrolls across the frame edge at full strength */
    const fade = `<defs><linearGradient id="bcgFade${gid}" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="${W}" y2="0"><stop offset="0" stop-color="#fff" stop-opacity="0"/>` +
      `<stop offset="${(110 / W).toFixed(4)}" stop-color="#fff"/><stop offset="${(1 - 110 / W).toFixed(4)}" stop-color="#fff"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>` +
      `<mask id="bcgMask${gid}" maskUnits="userSpaceOnUse" x="0" y="0" width="${W}" height="${H}"><rect width="${W}" height="${H}" fill="url(#bcgFade${gid})"/></mask></defs>`;
    return `<div class="bc-g"><i class="au a"></i><i class="au b"></i><i class="au c"></i><svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="none">${fade}` +
      `<g class="stc">${stc}</g><g class="wave" mask="url(#bcgMask${gid})"><path class="w1"/><path class="w2"/></g><g class="scale" mask="url(#bcgMask${gid})"></g>` +
      GCOLS.map(() => `<g class="gc">${Array.from({ length: GN }, () => '<g class="gl"></g>').join('')}</g>`).join('') +
      `<g class="tape">${Array.from({ length: 12 }, () => '<g class="tr"><rect height="26" rx="7"/><text x="10" y="18"></text></g>').join('')}</g></svg></div>`;
  }
  /* review 2 ("in the background add elements like the Postgres for everything video"): the subject's own sketches drift up
     the margins (x 10-130 left, 1790-1910 right; the content box is x 140-1780), about 6 % opacity, one in four tinted, and
     a request log creeps left above the carrier waves (y 966-992). All from absolute time, nothing read sits on them. */
  const gt = (x, y, s, c) => `<text x="${x}" y="${y}"${c ? ` class="${c}"` : ''}>${esc(s)}</text>`;
  const gr = (x, y, w, h, c) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="5"${c ? ` class="${c}"` : ''}/>`;
  const GLYPH = [
    n => gr(0, 0, 120, 92) + gt(8, 18, 'GET /api/events') + '<path d="M0 26H120"/>' + gt(8, 44, 'Accept:', 'mu') + gt(8, 60, 'text/event-stream') + gt(8, 80, 'keep-alive', 'mu'),
    n => gt(0, 12, 'id: ' + (40 + n % 50)) + gt(0, 30, 'event: notification') + gt(0, 48, 'data: {"text":…}') + '<path class="ds" d="M0 60H112"/>' + gt(0, 76, 'id: ' + (41 + n % 50)) + gt(0, 94, 'data: …'),
    n => [0, 1, 2, 3].map(i => gr(i * 30, 0, 26, 22)) .join('') + gt(4, 15, 'FIN') + gt(34, 15, '0x1') + gt(62, 15, 'M') + gt(92, 15, String(18 + n % 60)) + gr(0, 30, 116, 26) + gt(6, 48, '{"type":"answer"}') + gt(0, 76, 'ws frame', 'mu'),
    n => gt(0, 12, 'Name     Waterfall', 'mu') + [0, 1, 2, 3, 4].map(i => gt(0, 32 + i * 18, ['notifications', 'events', 'ask', 'quiz', 'app.js'][(i + n) % 5]) + gr(70 + (i * 9 + n * 5) % 30, 23 + i * 18, 10 + ((i * 17 + n * 11) % 40), 10, i === 1 ? 'f' : '')).join(''),
    n => gt(0, 12, 'HTTP/1.1 101') + gt(0, 30, 'Switching Protocols', 'mu') + gt(0, 50, 'Upgrade: websocket') + gt(0, 70, 'Connection: Upgrade'),
    n => '<path d="M0 14H100M92 8L100 14L92 20"/>' + gt(0, 8, 'ping', 'mu') + '<path d="M110 44H10M18 38L10 44L18 50"/>' + gt(60, 38, 'pong', 'mu') + gt(0, 74, (n % 3 ? '30 s' : '25 s') + ' heartbeat', 'mu'),
    n => '<circle cx="26" cy="26" r="22"/><path d="M26 26V10M26 26L38 32"/>' + gt(56, 22, 'every 5 s') + gt(56, 42, '200 []', 'mu') + gt(0, 72, 'GET ?since=' + (n % 90)),
  ];
  /* review 4: every glyph stays whole inside the frame. Each column is a 112 px lane (x 14-126 left, 1790-1902 right, sway
     +-4 px); a glyph wider than its lane is scaled down to fit (measured once, when its slot is rebuilt), and the columns fade
     out before a glyph reaches the top edge or the request log at the foot (visible band y 24-930). */
  const GCOLS = [{ x: 14, spd: 7, o: 0 }, { x: 1790, spd: 9, o: 3 }], GPITCH = 210, GN = 7, GLANE = 112, GTOP = 24, GBOT = 930;
  const LOG = ['GET /api/notifications 200 []', 'event: notification', 'POST /api/ask 200', 'PING', 'PONG', '101 Switching Protocols', 'data: " sunlight"', 'GET /api/updates (held)', 'text/event-stream'];
  function frame(g, T) {
    const r = g.querySelector('.bc-g'); if (!r) return;
    const au = r.querySelectorAll('.au');
    au.forEach((a, i) => { const P = [41, 53, 67][i], A = [120, 140, 90][i]; a.style.transform = `translate(${f1(A * Math.sin(2 * Math.PI * T / P + i))}px,${f1(A * .4 * Math.cos(2 * Math.PI * T / P + i * 2))}px)`; });
    // faint static: specks drift slowly and twinkle (margins weighted: x away from the centre column)
    r.querySelectorAll('.stc circle').forEach((s, i) => {
      const side = HS(i * 1.7) > .5, bx = side ? 1400 + HS(i * 2.3) * 500 : HS(i * 2.3) * 500, by = (HS(i * 4.1) * H + T * (6 + HS(i) * 10)) % H;
      s.setAttribute('cx', f1(bx + 14 * Math.sin(T * .3 + i))); s.setAttribute('cy', f1(H - by));
      s.style.opacity = (.05 + .14 * Math.max(0, Math.sin(T * (1 + HS(i * 5)) + i))).toFixed(3);
    });
    // two slow carrier waves along the foot (below the safe line, behind nothing that is read)
    const wv = (ph, amp, y) => { let d = ''; for (let x = 0; x <= W; x += 24) d += (x ? 'L' : 'M') + x + ' ' + f1(y + amp * Math.sin(x / 150 + ph) * Math.sin(x / 610 + ph * .3)); return d; };
    const w1 = r.querySelector('.w1'), w2 = r.querySelector('.w2');
    w1.setAttribute('d', wv(T * .6, 16, 1010)); w1.style.opacity = .10;
    w2.setAttribute('d', wv(T * .45 + 2, 11, 1030)); w2.style.opacity = .06;
    // the frequency scale gliding left along the bottom edge
    const sc = r.querySelector('.scale'), off = (T * 14) % 120;
    if (!sc.__b) { let s = ''; for (let i = 0; i < 20; i++) { const x = i * 120; s += `<path d="M${x} 1060V1074"/><path d="M${x + 40} 1066V1074"/><path d="M${x + 80} 1066V1074"/><text x="${x + 4}" y="1056">${(88 + i * 1.2).toFixed(1)}</text>`; } sc.innerHTML = `<g>${s}</g>`; sc.__b = 1; }
    sc.firstChild.setAttribute('transform', `translate(${f1(-off)} 0)`);
    // the margin sketches: each column climbs slowly; a glyph is rebuilt only when its slot changes
    r.querySelectorAll('g.gc').forEach((col, ci) => {
      const cc = GCOLS[ci], o2 = T * cc.spd, k0 = Math.ceil((o2 - 1300) / GPITCH);
      [...col.children].forEach((e, i) => {
        const k = k0 + i, y = 1150 + k * GPITCH - o2;
        if (e.dataset.k !== String(k) || e.__s == null) { const n = ((k + cc.o) % GLYPH.length + GLYPH.length) % GLYPH.length; e.innerHTML = GLYPH[n](Math.abs(k * 13 + ci * 7) + 3); e.dataset.k = String(k); e.setAttribute('class', 'gl' + (HS(k * 1.7 + ci) > .74 ? ' tint' : ''));
          let bw = 150, bh = 100; try { const bb = e.getBBox(); if (bb.width) { bw = bb.x + bb.width + 1; bh = bb.y + bb.height + 1; } } catch (_) { /* not laid out: the widest glyph */ }
          e.__s = Math.min(1, GLANE / bw); e.__h = bh * e.__s; e.__o = /tint/.test(e.getAttribute('class')) ? .11 : .075; }
        const gx = cc.x + 4 * Math.sin(T / 9 + k);
        e.setAttribute('transform', `translate(${f1(gx)} ${f1(y)})${e.__s < 1 ? ` scale(${e.__s.toFixed(3)})` : ''}`);
        const vis = cl((y - GTOP) / 110, 0, 1) * cl((GBOT - (y + e.__h)) / 110, 0, 1);
        e.style.opacity = (e.__o * vis).toFixed(4);
      });
    });
    // the request log creeping left above the carrier waves
    const pitch = 260, o3 = T * 16, k1 = Math.floor(o3 / pitch);
    r.querySelectorAll('g.tape g.tr').forEach((e, i) => {
      const k = k1 + i, x = k * pitch - o3;
      if (e.dataset.k !== String(k) || e.__w == null) { const s0 = LOG[((k * 5) % LOG.length + LOG.length) % LOG.length]; e.__w = Math.round(s0.length * 7.9 + 20); e.querySelector('text').textContent = s0; e.querySelector('rect').setAttribute('width', String(e.__w)); e.dataset.k = String(k); }
      e.setAttribute('transform', `translate(${f1(x)} 966)`);
      // review 4: a pill fades out before it reaches either edge (whole pills only: never cut by the frame)
      e.style.opacity = (cl((x - 16) / 140, 0, 1) * cl((W - 16 - (x + e.__w)) / 140, 0, 1)).toFixed(3);
    });
  }
  window.BS_GROUND = { theme: 'broadcast', kind: 'broadcast', icons: {}, marks: [], routes: [], nodes: [], html, frame };
  if (window.bsInstallGround) window.bsInstallGround();
})();
