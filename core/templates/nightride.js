/* nightride: the networking-one-tap theme (core/styles/nightride.css), his look pick of 2026-12-08 (projects/
   networking-one-tap/looks): a MIX of look A "Night city, isometric" (animation BUILD UP) and look C "Ride map" (animation
   FLY-TO). A theme ON slate (PROJECT.theme 'nightride', themeBase ['slate']): slate's engine, views, VS Code, Terminal,
   Chrome, iPhone, chips, cards, counters, arrows and the ON overlay all apply; folio's `scene` kind (one animated SVG
   timed by data attributes: data-b / data-fx rise|pop|fade|drop|slam, data-draw, data-mv, data-zm, data-ct, data-on …,
   see core/templates/folio.js) draws every analogy, map and diagram.

   ---------- one ground on every slide (house rule): the RideNow night map
   A dark indigo street map (city blocks, streets, avenues, a river, parks) panning slowly on a diagonal, seamless (a
   tile repeated), with a few car lights gliding along the avenues; a soft indigo glow wanders, a vignette. Low contrast:
   never competes with a word. Drawn in absolute time (window.bgFrame); alpha captures clear it (nightride.css).

   ---------- the term counter (the 75 concepts): a stage layer, not part of a slide
   PROJECT.terms = [label × 75] in speech order; the times are the cue sheet's `cnt` beats (cnt, cnt2 … on a slide)
   read from the injected timeline. On each one the term pops big and bold in the band under the content ("Concept n / 75"
   over it), holds, then flies into the counter tab at the top right, whose number rolls up; a progress line along the
   top edge fills 1/75 per term. Hidden in alpha captures (face windows) and on slides with data.noHud.
   Before the first term (the hook) the tab is not shown.

   ---------- scene fx added to folio's (data-fx on a part, data-b its beat)
     build  BUILD UP (look A): the part extrudes up out of its base on a spring (scaleY 0 → 1 with ~6% overshoot, origin
            bottom centre, .6 s or data-d). Use on iso blocks, towers, houses, racks: anything that stands up.
     lite   windows (children with class `nr-win`) light one after another from the beat, in data-i order (0..1) over
            data-d (.8 s): a wave of lit windows after a building lands.
   ---------- camera: data-fly on an inner <g> (FLY-TO, look C): the map flies between framings
     data-fly="b1|b2|…"  beats; data-to="fx,fy,z|fx,fy,z|…" the framing reached at each (focus point in scene coords + zoom,
     z <= 1.5 house rule); data-from="fx,fy,z" the framing before the first beat; data-c="cx,cy" the scene point the focus
     lands on (default the scene centre); data-d seconds per flight (1.2). The <g> gets an SVG transform attribute (never
     put data-b on the same <g>: wrap it). Pins and chips meant to stay the same size go outside the flying <g> and use
     data-pin: a pin outside the camera follows a world point: data-pin="wx,wy" (scene coords before the camera) on a
     part whose own drawing is centred on (0,0); data-cam="id" names the flying <g> (its id attribute).

   ---------- the box entrance (both looks): NR boxes (.nr-bx) trace their border over .35 s and fill behind it, icon
   chips (.nr-ic, circles) pop with a small overshoot, on the clock of the part that holds them.

   ---------- window.NR: SVG string builders (scene coordinates); every builder takes a trailing o with
     o.b entrance beat · o.fx (fx override) · o.out fade-out beat (o.dim) · o.on class `on` from a beat · o.id · o.attr raw
     o.mv/o.dx/o.dy/o.d · o.mv2/o.dx2/o.dy2/o.d2 (folio moves)
   Builders: g(o, inner) · t(x, y, s, o) text · iso(ox, oy, x, y, z) · block(ox, oy, w, d, h, o) an iso block (tone
   o.tone: city|house|router|dc|tower|glass|r|g|a|t|v|b; o.win windows) · house(ox, oy, o) · router(ox, oy, o) · rack(ox, oy, o) ·
   dc(ox, oy, o) a data centre · tower(ox, oy, o) (in these iso builders o.d is the depth; o.dur the build time) · road(pts, o) an iso road · car(x, y, o) · phone(x, y, o) a small
   flat phone glyph · pin(x, y, o) a map pin (o.kind home|router|srv|rn|dot; o.label/o.sub) · chip(x, y, text, o) a solid
   tinted pill (o.tone, o.icon, o.logo, o.w, o.fs, o.mono) · box(x, y, w, h, o) a solid tinted card (o.tone, o.title,
   o.lines [string], o.fs) · arrow(a, z, o) a straight arrow drawn tail to head (o.tone, o.w, o.dash, o.d) · route(pts, o)
   a map route that draws (o.tone) · packet(x, y, text, o) an address tag · mark(x, y, s) the RideNow mark ·
   map(w, h, o) a street-map plate (blocks, streets, river, park) to fly over · label(x, y, s, o) a map label ·
   ic(name, x, y, s, col) a line icon · logo(href, x, y, s) a brand mark in a white circle (an AWS icon: its own tile, rounded). */
(function () {
  if (!window.SL || !window.FO) throw new Error('nightride: slate.js and folio.js must load first');
  const ON = !!(window.PROJECT && PROJECT.theme === 'nightride');
  if (!ON) return;
  const U = SL.util, cl = U.cl, eo = U.eo, f1 = U.f1;
  const HS = n => { const s = Math.sin(n * 127.1 + 11.3) * 43758.5453; return s - Math.floor(s); };
  const SM = x => { x = cl(x, 0, 1); return x * x * (3 - 2 * x); };
  const EIO = x => { x = cl(x, 0, 1); return x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; };
  const BK = x => { x = cl(x, 0, 1); const c = 1.5; return 1 + (c + 1) * Math.pow(x - 1, 3) + c * Math.pow(x - 1, 2); };
  const SPR = s => s <= 0 ? 0 : 1 - Math.exp(-6.5 * s) * Math.cos(11 * s);     // spring, s seconds
  const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

  /* ---------- palette ---------- */
  const C = { ink: '#0A0D22', bg: '#0A0D27', panel: '#161B3D', panel2: '#1E2450', bd: '#323A72', tx: '#F4F6FF', tx2: '#C3C9EA', tx3: '#8F97C4',
    blue: '#6EA8FF', rn: '#2F6BFF', rnL: '#9EC2FF', amber: '#FFC85C', win: '#FFD27A', teal: '#4FE0D0', green: '#46E39A', red: '#FF6B7A',
    violet: '#B79CFF', orange: '#FF9D5C', road: '#2A3166', roadL: '#3B4486' };
  const TONE = { b: C.blue, a: C.amber, t: C.teal, g: C.green, r: C.red, v: C.violet, o: C.orange, w: C.tx, rn: C.rn };
  // solid tinted fills (house rule: diagrams solid and colourful): [fill, edge, text]
  const FILL = { b: ['#16295A', '#6EA8FF', '#DCE8FF'], a: ['#3A2C10', '#FFC85C', '#FFE7B0'], t: ['#0F3A3E', '#4FE0D0', '#CFFBF5'],
    g: ['#113A2A', '#46E39A', '#C9F7DF'], r: ['#43161F', '#FF6B7A', '#FFD3D8'], v: ['#2B1F55', '#B79CFF', '#E7DEFF'],
    o: ['#43230F', '#FF9D5C', '#FFDCC4'], w: ['#1E2450', '#8F97C4', '#F4F6FF'], rn: ['#1A3A9A', '#9EC2FF', '#FFFFFF'] };
  // iso block faces: [top, left, right]
  const FACE = { city: ['#2C3470', '#171C48', '#20275C'], house: ['#3D3F7E', '#22245C', '#2D3070'], router: ['#47518A', '#262C58', '#343C70'],
    dc: ['#2D3B7C', '#172154', '#1F2C68'], tower: ['#2A3268', '#161B44', '#1F2656'], glass: ['#2B4A86', '#16284F', '#1E3768'],
    b: ['#3B66C9', '#1C3478', '#28479E'], a: ['#D9A53E', '#7A5414', '#A0741F'], t: ['#3BBFB2', '#16605A', '#208178'],
    g: ['#38C283', '#166444', '#1F8659'], r: ['#E0566A', '#7A1F2C', '#A32D3E'], v: ['#9A80E6', '#45307F', '#5E45A8'], rn: ['#3B78FF', '#173C9E', '#2453CC'] };

  /* ---------- attribute helper (folio data attributes) ---------- */
  const A = (o, fx) => { o = o || {}; let s = '';
    if (o.id) s += ` id="${o.id}"`;
    if (o.b != null) s += ` data-b="${o.b}" data-fx="${o.fx || fx || 'rise'}"`;
    if (o.d != null && o.b != null && !o.mv) s += ` data-d="${o.d}"`;
    if (o.out != null) s += ` data-out="${o.out}"${o.dim != null ? ` data-dim="${o.dim}"` : ''}`;
    if (o.on != null) s += ` data-on="${o.on}"`;
    if (o.off != null) s += ` data-off="${o.off}"`;
    if (o.mv != null) s += ` data-mv="${o.mv}" data-dx="${o.dx || 0}" data-dy="${o.dy || 0}"${o.d != null ? ` data-d="${o.d}"` : ''}`;
    if (o.mv2 != null) s += ` data-mv2="${o.mv2}" data-dx2="${o.dx2 || 0}" data-dy2="${o.dy2 || 0}"${o.d2 != null ? ` data-d2="${o.d2}"` : ''}`;
    if (o.sfx) s += ` data-sfx="${o.sfx}"${o.sfxAt ? ` data-sfx-at="${o.sfxAt}"` : ''}`;
    if (o.attr) s += ' ' + o.attr;
    return s; };
  const g = (o, inner, fx) => `<g${A(o, fx)}>${inner}</g>`;
  const t = (x, y, s, o = {}) => `<text class="${o.cls || 'nr-lab'}" x="${f1(x)}" y="${f1(y)}" text-anchor="${o.a || 'middle'}"` +
    `${o.fs || o.fill || o.w ? ` style="${o.fs ? `font-size:${o.fs}px;` : ''}${o.fill ? `fill:${o.fill};` : ''}${o.w ? `font-weight:${o.w};` : ''}"` : ''}>${s}</text>`;
  const textW = (s, fs, mono) => String(s).replace(/<[^>]+>/g, '').replace(/&[a-z]+;/g, 'x').length * fs * (mono ? .61 : .55);

  /* ---------- icons (24-unit line icons) ---------- */
  const ICONS = {
    phone: 'M8 2h8a2 2 0 0 1 2 2v16a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2zM11 18h2',
    laptop: 'M5 5h14v10H5zM2 19h20',
    tv: 'M3 5h18v12H3zM8 21h8',
    router: 'M3 14h18v6H3zM7 17h.01M11 17h.01M8 14l-2-6M16 14l2-6',
    server: 'M4 3h16v7H4zM4 14h16v7H4zM8 6.5h.01M8 17.5h.01',
    globe: 'M12 2a10 10 0 1 0 0 20a10 10 0 1 0 0-20M2 12h20M12 2c3 3 3 17 0 20M12 2c-3 3-3 17 0 20',
    lock: 'M5 11h14v10H5zM8 11V7a4 4 0 0 1 8 0v4',
    unlock: 'M5 11h14v10H5zM8 11V7a4 4 0 0 1 7.5-2',
    shield: 'M12 2l8 3v6c0 5-3.5 9-8 11c-4.5-2-8-6-8-11V5z',
    wifi: 'M2 9a15 15 0 0 1 20 0M5 12.5a10 10 0 0 1 14 0M8.5 16a5 5 0 0 1 7 0M12 19.5h.01',
    cable: 'M7 2v6M17 2v6M5 8h14v5a7 7 0 0 1-14 0zM12 20v2',
    chip: 'M7 7h10v10H7zM10 2v3M14 2v3M10 19v3M14 19v3M2 10h3M2 14h3M19 10h3M19 14h3',
    check: 'M4 12l5 5L20 6',
    x: 'M5 5l14 14M19 5L5 19',
    clock: 'M12 2a10 10 0 1 0 0 20a10 10 0 1 0 0-20M12 6v6l4 2',
    search: 'M10 3a7 7 0 1 0 0 14a7 7 0 1 0 0-14M15 15l6 6',
    car: 'M3 13l2-5h14l2 5v5H3zM7 18v2M17 18v2M6.5 14.5h.01M17.5 14.5h.01',
    pin: 'M12 22s7-7 7-12a7 7 0 0 0-14 0c0 5 7 12 7 12zM12 7.5a2.5 2.5 0 1 0 0 5a2.5 2.5 0 1 0 0-5',
    user: 'M12 3a4 4 0 1 0 0 8a4 4 0 1 0 0-8M4 21a8 8 0 0 1 16 0',
    key: 'M8 14a4 4 0 1 0 0-8a4 4 0 0 0 0 8zM11 10h10M18 10v3M15 10v2',
    bolt: 'M13 2L4 14h7l-1 8l9-12h-7z',
    wave: 'M2 12c3-6 5-6 8 0s5 6 8 0s3-3 4-2',
    house: 'M3 11l9-8l9 8M5 9.5V21h14V9.5M10 21v-6h4v6',
    box: 'M3 7l9-4l9 4v10l-9 4l-9-4zM3 7l9 4l9-4M12 11v10',
    alert: 'M12 3L2 21h20zM12 10v5M12 18h.01',
    arrowR: 'M4 12h16M14 6l6 6l-6 6',
    terminal: 'M3 4h18v16H3zM7 9l3 3l-3 3M12 15h5',
    gauge: 'M12 14l4-4M3 18a9 9 0 1 1 18 0',
    list: 'M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01',
    layers: 'M12 2l10 5l-10 5L2 7zM2 12l10 5l10-5M2 17l10 5l10-5',
    door: 'M5 21V4l9-2v19M14 4h5v17M11 12h.01M3 21h18',
  };
  const ic = (n, x, y, s = 24, col = C.ink, sw = 2.2) => `<g transform="translate(${f1(x - s / 2)} ${f1(y - s / 2)}) scale(${(s / 24).toFixed(4)})"><path d="${ICONS[n] || ICONS.box}" fill="none" stroke="${col}" stroke-width="${sw}" stroke-linecap="round" stroke-linejoin="round"/></g>`;
  /* a brand mark in a white circle (logos readable on dark): href = a logo path (logo('x', true) / passet).
     An AWS service icon is already a coloured tile, so it is drawn whole with rounded corners instead, never sat in a
     circle (networking-one-tap preview 2: "Icon itself should be rounded and not inside a circle"). */
  let logoN = 0;
  const logo = (href, x, y, s = 48) => {
    if (/\/aws\//.test(href)) {
      const id = 'nrlg' + (++logoN), r = s * .22, x0 = f1(x - s / 2), y0 = f1(y - s / 2);
      return `<g class="nr-ic"><clipPath id="${id}"><rect x="${x0}" y="${y0}" width="${f1(s)}" height="${f1(s)}" rx="${f1(r)}"/></clipPath>` +
        `<image href="${href}" x="${x0}" y="${y0}" width="${f1(s)}" height="${f1(s)}" clip-path="url(#${id})" preserveAspectRatio="xMidYMid slice"/></g>`;
    }
    return `<g class="nr-ic"><circle cx="${f1(x)}" cy="${f1(y)}" r="${f1(s / 2)}" fill="#FFFFFF"/>` +
      `<image href="${href}" x="${f1(x - s * .32)}" y="${f1(y - s * .32)}" width="${f1(s * .64)}" height="${f1(s * .64)}"/></g>`;
  };

  /* ---------- the RideNow mark (fictional brand, designed for this video; also assets/logos/ridenow.svg) ---------- */
  const MARK = '<rect width="64" height="64" rx="18" fill="#2F6BFF"/><path d="M32 12C21 12 14 20 14 29C14 40 32 52 32 52S50 40 50 29C50 20 43 12 32 12Z" fill="#fff"/>' +
    '<circle cx="32" cy="29" r="7" fill="#2F6BFF"/><path d="M16 56Q32 46 48 56" stroke="#9EC2FF" stroke-width="3.5" fill="none" stroke-linecap="round"/>';
  const mark = (x, y, s = 64) => `<g transform="translate(${f1(x)} ${f1(y)}) scale(${(s / 64).toFixed(4)})">${MARK}</g>`;

  /* ---------- iso (look A) ---------- */
  const C30 = Math.cos(Math.PI / 6);
  const iso = (ox, oy, x, y, z = 0) => [ox + (x - y) * C30, oy + (x + y) * .5 - z];
  const pts = a => a.map(q => f1(q[0]) + ',' + f1(q[1])).join(' ');
  /* an iso block standing on (ox, oy) = the centre of its footprint on the ground; o.win: rows of lit windows on both faces */
  function block(ox, oy, w, d, h, o = {}) {
    const F = FACE[o.tone || 'city'] || FACE.city;
    const P = (x, y, z) => iso(ox, oy, x - w / 2, y - d / 2, z);
    const top = pts([P(0, 0, h), P(w, 0, h), P(w, d, h), P(0, d, h)]),
      l = pts([P(0, d, 0), P(w, d, 0), P(w, d, h), P(0, d, h)]), r = pts([P(w, 0, 0), P(w, d, 0), P(w, d, h), P(w, 0, h)]);
    let win = '';
    if (o.win) { let n = 0; const rows = Math.max(1, Math.floor((h - 24) / 30)), cw = Math.max(1, Math.floor(w / 34)), cd = Math.max(1, Math.floor(d / 34));
      for (let k = 0; k < rows; k++) {
        const z = 18 + k * 30;
        for (let i = 0; i < cw; i++) { const x0 = (i + .5) * w / cw; const q = [P(x0 - 6, d, z), P(x0 + 6, d, z), P(x0 + 6, d, z + 14), P(x0 - 6, d, z + 14)];
          win += `<polygon class="nr-win" data-i="${HS(++n + ox).toFixed(3)}" points="${pts(q)}"/>`; }
        for (let j = 0; j < cd; j++) { const y0 = (j + .5) * d / cd; const q = [P(w, y0 - 6, z), P(w, y0 + 6, z), P(w, y0 + 6, z + 14), P(w, y0 - 6, z + 14)];
          win += `<polygon class="nr-win" data-i="${HS(++n + oy).toFixed(3)}" points="${pts(q)}"/>`; } } }
    const body = `<polygon points="${l}" fill="${F[1]}"/><polygon points="${r}" fill="${F[2]}"/><polygon points="${top}" fill="${F[0]}"/>` +
      `<polyline points="${pts([P(0, d, h), P(w, d, h), P(w, 0, h)])}" fill="none" stroke="rgba(255,255,255,.18)" stroke-width="1.5"/>` + win;
    const lite = o.win && o.b != null ? ` data-lite="${o.lite || o.b + '+0.5'}"` : '';
    return `<g${A(Object.assign({}, o, { d: o.dur, attr: (o.attr || '') + lite }), 'build')}>${body}</g>`;   // o.d is the depth here: the build time is o.dur
  }
  /* Ivy's house: a block with a pitched roof and a lit window */
  function house(ox, oy, o = {}) {
    const w = o.w || 150, d = o.d || 140, h = o.h || 90, rh = 60;
    const P = (x, y, z) => iso(ox, oy, x - w / 2, y - d / 2, z);
    const F = FACE.house;
    const roofL = pts([P(0, d, h), P(w, d, h), P(w, d / 2, h + rh), P(0, d / 2, h + rh)]), roofR = pts([P(w, 0, h), P(w, d / 2, h + rh), P(w, d, h)]);
    const winq = (x0, z) => pts([P(x0 - 14, d, z), P(x0 + 14, d, z), P(x0 + 14, d, z + 26), P(x0 - 14, d, z + 26)]);
    const door = pts([P(w * .72 - 12, d, 0), P(w * .72 + 12, d, 0), P(w * .72 + 12, d, 46), P(w * .72 - 12, d, 46)]);
    const body = `<polygon points="${pts([P(0, d, 0), P(w, d, 0), P(w, d, h), P(0, d, h)])}" fill="${F[1]}"/>` +
      `<polygon points="${pts([P(w, 0, 0), P(w, d, 0), P(w, d, h), P(w, 0, h)])}" fill="${F[2]}"/>` +
      `<polygon points="${roofR}" fill="#4A2E62"/><polygon points="${roofL}" fill="#6B3F7E"/>` +
      `<polygon class="nr-win" data-i=".2" points="${winq(w * .28, 30)}"/><polygon class="nr-win" data-i=".6" points="${winq(w * .5, 30)}"/>` +
      `<polygon points="${door}" fill="#14163A"/>`;
    return `<g${A(Object.assign({}, o, { d: o.dur, attr: (o.attr || '') + (o.b != null ? ` data-lite="${o.b}+0.5"` : '') }), 'build')}>${body}</g>`;
  }
  const router = (ox, oy, o = {}) => block(ox, oy, o.w || 44, o.d || 44, o.h || 40, Object.assign({ tone: 'router' }, o)) +
    // the antennas + LED land once the block has finished rising (+0.3 had them floating over a half-built box: preview 1)
    g({ b: o.b != null ? o.b + '+' + ((+(o.dur || .6)) + .05).toFixed(2) : undefined, fx: 'pop' }, (() => { const [x, y] = iso(ox, oy, 0, 0, (o.h || 40));
      return `<path d="M${f1(x - 12)} ${f1(y)}V${f1(y - 34)}M${f1(x + 12)} ${f1(y)}V${f1(y - 34)}" stroke="#9AA4E0" stroke-width="4" stroke-linecap="round"/>` +
        `<circle class="nr-led" cx="${f1(x)}" cy="${f1(y + 16)}" r="4" fill="${C.green}"/>`; })());
  const rack = (ox, oy, o = {}) => block(ox, oy, o.w || 60, o.d || 60, o.h || 150, Object.assign({ tone: 'dc', win: true }, o));
  const tower = (ox, oy, o = {}) => block(ox, oy, o.w || 100, o.d || 100, o.h || 250, Object.assign({ tone: 'tower', win: true }, o));
  const dc = (ox, oy, o = {}) => block(ox, oy, o.w || 170, o.d || 150, o.h || 120, Object.assign({ tone: 'dc', win: true }, o)) +
    (o.mark !== false ? g({ b: o.b != null ? o.b + '+0.45' : undefined, fx: 'pop' }, (() => { const [x, y] = iso(ox, oy, 0, 0, (o.h || 120));
      return mark(x - 28, y - 70, 56); })()) : '');
  /* an iso road through ground points [[x, y], …] (ground coords around (ox, oy)), drawn as a band with a dashed centre line */
  const road = (ox, oy, ptsG, o = {}) => { const P = ptsG.map(q => iso(ox, oy, q[0], q[1])), d = 'M' + P.map(q => f1(q[0]) + ' ' + f1(q[1])).join('L');
    return g(o, `<path d="${d}" stroke="${C.road}" stroke-width="${o.w || 30}" fill="none" stroke-linejoin="round" stroke-linecap="round"/>` +
      `<path d="${d}" stroke="#5F6AB0" stroke-width="2" stroke-dasharray="10 12" fill="none" opacity=".7"/>`, 'fade'); };

  /* ---------- map pieces (look C) ---------- */
  const car = (x, y, o = {}) => g(o, `<g transform="translate(${f1(x)} ${f1(y)}) rotate(${o.ang || 0})"><rect x="-22" y="-12" width="44" height="24" rx="9" fill="#F4F7FF" stroke="#0E1420" stroke-width="2"/>` +
    `<rect x="-6" y="-9" width="16" height="18" rx="4" fill="${C.rn}"/><rect x="12" y="-9" width="5" height="18" rx="2" fill="#AFC3E8"/></g>`, 'pop');
  const phone = (x, y, o = {}) => g(o, `<g transform="translate(${f1(x)} ${f1(y)}) scale(${o.s || 1})"><rect x="-22" y="-40" width="44" height="80" rx="9" fill="#0B0E22" stroke="#C3C9EA" stroke-width="3"/>` +
    `<rect x="-17" y="-32" width="34" height="62" rx="4" fill="#1A3A9A"/><g transform="translate(-10 -16) scale(.32)">${MARK}</g></g>`, 'pop');
  const PINK = { home: ['house', C.blue], router: ['wifi', C.teal], srv: ['server', C.violet], dot: [null, C.rn], rn: [null, C.rn], user: ['user', C.amber] };
  /* a map pin standing on (x, y): o.kind, o.label + o.sub (a callout chip to the right, o.side 'l' for the left) */
  function pin(x, y, o = {}) {
    const k = o.kind || 'home', [icn, col] = PINK[k] || PINK.home;
    let s = '';
    if (k === 'dot') s = `<circle cx="${f1(x)}" cy="${f1(y)}" r="26" fill="${C.rn}" opacity=".25"/><circle cx="${f1(x)}" cy="${f1(y)}" r="14" fill="#fff"/><circle cx="${f1(x)}" cy="${f1(y)}" r="10" fill="${C.rn}"/>`;
    else s = `<ellipse cx="${f1(x)}" cy="${f1(y)}" rx="14" ry="5" fill="#000" opacity=".45"/>` +
      `<path d="M${f1(x)} ${f1(y)}L${f1(x - 11)} ${f1(y - 20)}A28 28 0 1 1 ${f1(x + 11)} ${f1(y - 20)}Z" fill="#F4F7FF"/>` +
      (k === 'rn' ? mark(x - 20, y - 64, 40) : `<circle cx="${f1(x)}" cy="${f1(y - 44)}" r="20" fill="${col}"/>${ic(icn, x, y - 44, 22, C.ink, 2.4)}`);
    if (o.label) { const fs = o.fs || 24, sub = o.sub || '', w = Math.max(textW(o.label, fs), textW(sub, fs * .8, true)) + 36, h = sub ? 70 : 46;
      const lx = o.side === 'l' ? x - 40 - w : x + 40, ly = (k === 'dot' ? y : y - 44) - h / 2;
      s += `<rect class="nr-bx" x="${f1(lx)}" y="${f1(ly)}" width="${f1(w)}" height="${h}" rx="12" fill="${C.panel}" stroke="${C.bd}" stroke-width="2" pathLength="1"/>` +
        t(lx + 18, ly + (sub ? 30 : 31), o.label, { cls: 'nr-lab', a: 'start', fs }) + (sub ? t(lx + 18, ly + 58, sub, { cls: 'nr-m', a: 'start', fs: fs * .78 }) : ''); }
    return g(o, s, k === 'dot' ? 'pop' : 'drop');
  }
  /* a solid tinted pill: o.tone, o.icon | o.logo, o.w, o.h, o.fs, o.mono; centred on (x, y) */
  function chip(x, y, text, o = {}) {
    const tn = FILL[o.tone || 'b'] || FILL.b, fs = o.fs || 26, h = o.h || 58, hasI = o.icon || o.logo;
    const w = o.w || textW(text, fs, o.mono) + 44 + (hasI ? h - 8 : 0), x0 = x - w / 2, y0 = y - h / 2;
    let s = `<rect class="nr-bx" x="${f1(x0)}" y="${f1(y0)}" width="${f1(w)}" height="${h}" rx="${h / 2}" fill="${tn[0]}" stroke="${tn[1]}" stroke-width="2.5" pathLength="1"/>`;
    let tx = x0 + 22;
    if (o.icon) { s += `<g class="nr-ic"><circle cx="${f1(x0 + h / 2)}" cy="${f1(y)}" r="${f1(h / 2 - 8)}" fill="${tn[1]}"/>${ic(o.icon, x0 + h / 2, y, (h - 16) * .62, C.ink, 2.6)}</g>`; tx = x0 + h; }
    else if (o.logo) { s += logo(o.logo, x0 + h / 2, y, h - 14); tx = x0 + h; }
    s += t(o.center ? (hasI ? tx + (x0 + w - tx) / 2 - 11 : x) : tx, y + fs * .36, text, { cls: o.mono ? 'nr-m' : 'nr-lab', a: o.center ? 'middle' : 'start', fs, fill: tn[2] });
    return g(o, s, 'pop');
  }
  /* a solid tinted card: o.title (bold), o.lines (mono rows), o.tone, o.fs, o.icon in the title */
  function box(x, y, w, h, o = {}) {
    const tn = FILL[o.tone || 'w'] || FILL.w, fs = o.fs || 26;
    let s = `<rect class="nr-bx" x="${f1(x)}" y="${f1(y)}" width="${f1(w)}" height="${f1(h)}" rx="${o.r || 18}" fill="${tn[0]}" stroke="${tn[1]}" stroke-width="2.5" pathLength="1"/>`;
    let yy = y + fs + 18;
    if (o.title) { const ix = o.icon ? 40 : 0;
      if (o.icon) s += `<g class="nr-ic"><circle cx="${f1(x + 38)}" cy="${f1(y + 36)}" r="20" fill="${tn[1]}"/>${ic(o.icon, x + 38, y + 36, 24, C.ink, 2.6)}</g>`;
      s += t(x + 22 + ix + (o.icon ? 8 : 0), y + 36 + fs * .36, o.title, { cls: 'nr-lab', a: 'start', fs: fs * 1.08, fill: C.tx, w: 800 }); yy = y + 72 + fs * .5; }
    (o.lines || []).forEach((l, i) => { s += t(x + 24, yy + i * fs * 1.45, l, { cls: o.mono === false ? 'nr-lab' : 'nr-m', a: 'start', fs, fill: tn[2] }); });
    return g(o, s, 'rise');
  }
  /* a straight arrow drawn tail to head (path with pathLength 1, data-draw on o.b) */
  function arrow(a, z, o = {}) {
    const [x1, y1] = a, [x2, y2] = z, ang = Math.atan2(y2 - y1, x2 - x1), sw = o.w || 5, L = 12 + sw * 2.4, Wd = 6 + sw * 1.3, col = TONE[o.tone || 'b'] || C.blue;
    const ex = x2 - Math.cos(ang) * L * .8, ey = y2 - Math.sin(ang) * L * .8;
    const head = `<path d="M${f1(x2)} ${f1(y2)}L${f1(x2 - Math.cos(ang) * L + Math.sin(ang) * Wd)} ${f1(y2 - Math.sin(ang) * L - Math.cos(ang) * Wd)}L${f1(x2 - Math.cos(ang) * L - Math.sin(ang) * Wd)} ${f1(y2 - Math.sin(ang) * L + Math.cos(ang) * Wd)}Z" fill="${col}"/>`;
    const b = o.b;
    const shaft = `<path d="M${f1(x1)} ${f1(y1)}L${f1(ex)} ${f1(ey)}" stroke="${col}" stroke-width="${sw}" stroke-linecap="round" fill="none"${o.dash ? ` stroke-dasharray="${o.dash}"` : ''} pathLength="1"${b != null ? ` data-draw="${b}" data-d="${o.d || .45}"` : ''}/>`;
    const hd = b != null ? `<g data-b="${b}+${((o.d || .45) - .05).toFixed(2)}" data-fx="pop">${head}</g>` : head;
    return `<g${A(Object.assign({}, o, { b: undefined }))}>${shaft}${hd}</g>`;
  }
  /* a map route that draws on its beat (blue RideNow line with a glow band under it) */
  function route(ptsL, o = {}) {
    const d = 'M' + ptsL.map(q => f1(q[0]) + ' ' + f1(q[1])).join('L'), col = TONE[o.tone || 'rn'] || C.rn, b = o.b;
    const dr = b != null ? ` data-draw="${b}" data-d="${o.d || .9}"` : '';
    return `<g${A(Object.assign({}, o, { b: undefined }))}><path d="${d}" stroke="${col}" stroke-width="${(o.w || 9) * 2.2}" opacity=".28" fill="none" stroke-linejoin="round" stroke-linecap="round" pathLength="1"${dr}/>` +
      `<path d="${d}" stroke="${col}" stroke-width="${o.w || 9}" fill="none" stroke-linejoin="round" stroke-linecap="round" pathLength="1"${dr}/></g>`;
  }
  /* an address tag (the packet's address), white fare-chip style: o.pre 'from' | 'to' */
  function packet(x, y, text, o = {}) {
    const fs = o.fs || 22, pre = o.pre ? `<tspan class="nr-pre">${o.pre} </tspan>` : '', w = textW((o.pre ? o.pre + ' ' : '') + text, fs, true) + 34;
    return g(o, `<rect x="${f1(x - w / 2)}" y="${f1(y - 23)}" width="${f1(w)}" height="46" rx="23" fill="#F4F7FF"/>` +
      `<text class="nr-m" x="${f1(x)}" y="${f1(y + fs * .36)}" text-anchor="middle" style="font-size:${fs}px;fill:#0E1420">${pre}${text}</text>`, 'pop');
  }
  /* a street-map plate w x h (look C), deterministic from o.seed: blocks, minor streets, two avenues, a river, a park */
  function map(w, h, o = {}) {
    const sd = o.seed || 3, R = k => HS(sd * 31 + k);
    let s = `<rect x="${-w}" y="${-h}" width="${w * 3}" height="${h * 3}" fill="#121735"/>`;
    for (let i = 0; i < 260; i++) { const bx = Math.floor(i % 26) * 120 - w, by = Math.floor(i / 26) * 110 - h * .6, bw = 40 + R(i) * 50, bh = 30 + R(i + 99) * 45;
      s += `<rect x="${f1(bx + 18 + R(i + 7) * (90 - bw))}" y="${f1(by + 18 + R(i + 13) * (80 - bh))}" width="${f1(bw)}" height="${f1(bh)}" rx="4" fill="#1A2046"/>`; }
    s += `<path d="M${-w} ${h * .78}C${w * .2} ${h * .62} ${w * .45} ${h * .95} ${w * .7} ${h * .6}S${w * 1.4} ${h * .4} ${w * 2} ${h * .45}" stroke="#14294F" stroke-width="70" fill="none"/>`;
    for (let x = -w; x < w * 2; x += 120) s += `<path d="M${x} ${-h}V${h * 2}" stroke="#20275A" stroke-width="12"/>`;
    for (let y = -h * .6; y < h * 2; y += 110) s += `<path d="M${-w} ${f1(y)}H${w * 2}" stroke="#20275A" stroke-width="12"/>`;
    (o.avenues || [[-w, h * .3, w * 2, h * .3], [w * .42, -h, w * .42, h * 2]]).forEach(a => s += `<path d="M${a[0]} ${a[1]}L${a[2]} ${a[3]}" stroke="#0B0E22" stroke-width="34"/><path d="M${a[0]} ${a[1]}L${a[2]} ${a[3]}" stroke="#2E3670" stroke-width="24"/>`);
    s += `<rect x="${f1(w * .62)}" y="${f1(h * .06)}" width="${f1(w * .14)}" height="${f1(h * .2)}" rx="14" fill="#142B2A"/>`;
    return `<g class="nr-map">${s}</g>`;
  }
  const label = (x, y, s, o = {}) => t(x, y, s, Object.assign({ cls: 'nr-maplab', a: 'middle' }, o));

  /* the 9:16 re-layout of a wide scene (a slide's data.v): place one drawn part, whose own top-left in the 16:9 scene is
     (ox, oy), at (x, y) of the portrait scene, scaled by s. The part's beats and fx are untouched (they sit on inner
     groups), so one timeline serves both canvases. Not for parts holding data-pin (the pins read scene coords) */
  const at = (svg, ox, oy, x, y, s = 1) => `<g transform="translate(${f1(x - ox * s)} ${f1(y - oy * s)})${s !== 1 ? ` scale(${s})` : ''}">${svg}</g>`;
  const V = () => !!(window.GRID && window.GRID.canvas === 'vertical');
  window.NR = { C, TONE, FILL, FACE, g, t, textW, ic, logo, mark, MARK, iso, block, house, router, rack, tower, dc, road, car, phone, pin, chip, box, arrow, route, packet, map, label, esc, at, V };

  /* =========================== scene fx: build, lite, fly, pin, box entrances =========================== */
  const SC = SL.getKind('scene');
  const b0 = SC.beats, f0 = SC.frame;
  const list = v => v == null ? [] : String(v).split('|').map(s => s.trim()).filter(Boolean);
  SC.beats = it => { const s = new Set(b0(it)); const re = /data-(fly|lite)="([^"]+)"/g; let m;
    while ((m = re.exec((it.svg || '') + (it.html || '')))) list(m[2]).forEach(b => { if (FO.isBeat(b)) s.add(FO.baseBeat(b)); });
    return [...s]; };
  const num = v => String(v).split(',').map(Number);
  SC.frame = (c, B, it, e) => {
    if (!e.__nr) e.__nr = {
      build: [...e.querySelectorAll('[data-fx="build"]')], lite: [...e.querySelectorAll('[data-lite]')],
      fly: [...e.querySelectorAll('[data-fly]')], pins: [...e.querySelectorAll('[data-pin]')],
      bx: [...e.querySelectorAll('.nr-bx,.nr-ic')].map(el => { const pt = el.closest('[data-b]'); return pt ? { el, b: pt.dataset.b, ic: el.classList.contains('nr-ic') } : null; }).filter(Boolean) };
    const N = e.__nr;
    N.build.forEach(el => { el.style.transform = ''; });
    f0(c, B, it, e);
    const K = FO.clock(c, B, it);
    // BUILD UP: extrude from the base on a spring (folio set the opacity; we own the transform)
    N.build.forEach(el => { const a = K.atB(el.dataset.b); const d = +(el.dataset.d || .6);
      if (a == null) return;
      const k = a < 0 ? 0 : a >= 3 ? 1 : SPR(a * .9 / d);
      if (a < 0) el.style.opacity = 0; else if (!el.dataset.out) el.style.opacity = 1;   // a data-out part keeps folio's fade-out opacity
      el.style.transformBox = 'fill-box'; el.style.transformOrigin = '50% 100%';
      el.style.transform = k >= 1 && a > 1 ? '' : `scaleY(${Math.max(0, k).toFixed(4)})`; });
    N.lite.forEach(el => { const a = K.atB(el.dataset.lite), d = +(el.dataset.ld || .8);
      el.querySelectorAll('.nr-win').forEach(w => { const i = +(w.dataset.i || 0); w.classList.toggle('lit', a != null && a >= i * d); }); });
    // FLY-TO: the camera <g> eases between framings
    N.fly.forEach(el => { const bs = list(el.dataset.fly), tos = list(el.dataset.to).map(num), from = num(el.dataset.from || tos[0] || '0,0,1');
      // the focus lands on the middle of what is shown: a cropped viewBox [x, y, w, h] (a 9:16 data.v) has its own middle
      const vb = it.vb || [it.w, it.h], mid = vb.length === 4 ? [vb[0] + vb[2] / 2, vb[1] + vb[3] / 2] : [vb[0] / 2, vb[1] / 2];
      const [cx, cy] = el.dataset.c ? num(el.dataset.c) : mid, d = +(el.dataset.d || 1.2);
      let cur = from;
      bs.forEach((b, i) => { const a = K.atB(b); if (a == null || a < 0) return; const f = EIO(a / d), p = cur, q = tos[i] || p;
        cur = [p[0] + (q[0] - p[0]) * f, p[1] + (q[1] - p[1]) * f, Math.exp(Math.log(p[2]) + (Math.log(q[2]) - Math.log(p[2])) * f)]; });
      el.__cam = { cx, cy, fx: cur[0], fy: cur[1], z: Math.min(1.5, cur[2]) };
      el.setAttribute('transform', `translate(${f1(cx)} ${f1(cy)}) scale(${el.__cam.z.toFixed(4)}) translate(${f1(-cur[0])} ${f1(-cur[1])})`); });
    N.pins.forEach(el => { const cam = el.dataset.cam ? e.querySelector('#' + CSS.escape(el.dataset.cam)) : N.fly[0]; const cm = cam && cam.__cam; if (!cm) return;
      const [wx, wy] = num(el.dataset.pin), x = cm.cx + (wx - cm.fx) * cm.z, y = cm.cy + (wy - cm.fy) * cm.z;
      el.setAttribute('transform', `translate(${f1(x)} ${f1(y)})`); });
    // boxes trace their border then fill; icon chips pop
    N.bx.forEach(({ el, b, ic: isIc }) => { const a = K.atB(b), on = a != null && a >= 0;
      if (isIc) { const q = on ? cl((a - .06) / .34, 0, 1) : 0; el.style.transformBox = 'fill-box'; el.style.transformOrigin = 'center';
        el.style.transform = q >= 1 ? '' : `scale(${BK(q).toFixed(4)})`; return; }
      const q = on ? EIO(cl(a / .35, 0, 1)) : 0, w = on ? cl((a - .1) / .3, 0, 1) : 0, done = on && a >= .4;
      el.style.strokeDasharray = done ? '' : '1'; el.style.strokeDashoffset = done ? '' : (1 - q).toFixed(4);
      el.style.fillOpacity = done ? '' : SM(w).toFixed(3); });
  };

  /* =========================== the ground: the RideNow night map =========================== */
  const W = 1920, H = 1080, TW = 960, TH = 640;
  function tile(k) {
    const R = i => HS(k * 97 + i);
    let s = '';
    for (let i = 0; i < 48; i++) { const bx = (i % 8) * 120, by = Math.floor(i / 8) * 107, bw = 52 + R(i) * 44, bh = 40 + R(i + 50) * 44;
      s += `<rect x="${f1(bx + 16 + R(i + 9) * (96 - bw))}" y="${f1(by + 14 + R(i + 17) * (86 - bh))}" width="${f1(bw)}" height="${f1(bh)}" rx="5" class="b${R(i + 33) > .86 ? ' p' : ''}"/>`; }
    for (let x = 0; x < TW; x += 120) s += `<path class="st" d="M${x} 0V${TH}"/>`;
    for (let y = 0; y < TH; y += 107) s += `<path class="st" d="M0 ${f1(y)}H${TW}"/>`;
    s += `<path class="av" d="M0 ${TH * .5}H${TW}"/><path class="av" d="M${TW * .5} 0V${TH}"/>`;
    return s;
  }
  const CARS = Array.from({ length: 9 }, (_, i) => ({ hz: i % 2 === 0, lane: i, spd: 18 + HS(i) * 26, off: HS(i + 5) * 2000 }));
  function html() {
    // the stage's own size (1080x1920 on the vertical canvas): the same map, unstretched, with rows enough to cover it
    const G = window.GRID || {}, gw = G.w || W, gh = G.h || H, rows = Math.ceil(gh / TH) + 1;
    let tiles = '';
    for (let j = -1; j < rows; j++) for (let i = -1; i < 3; i++) tiles += `<g transform="translate(${i * TW} ${j * TH})">${tile(0)}</g>`;
    return `<div class="nr-g"><svg class="nr-sv" viewBox="0 0 ${gw} ${gh}" preserveAspectRatio="none">` +
      `<g class="pan">${tiles}<path class="riv" d="M-1000 1500C-300 1180 300 1420 900 1060S2200 620 3000 720"/><g class="cars">${CARS.map(() => '<circle r="3.5"/>').join('')}</g></g>` +
      '</svg><i class="glow"></i><i class="vg"></i></div>';
  }
  function frame(gEl, T) {
    const r = gEl.querySelector('.nr-g'); if (!r) return;
    T = T || 0;
    // the map pans on a slow diagonal (seamless: the tile repeats), never faster than a few px a second
    const px = (T * 7) % TW, py = (T * 3.2) % TH;
    r.querySelector('.pan').setAttribute('transform', `translate(${f1(-px)} ${f1(-py)})`);
    r.querySelectorAll('.cars circle').forEach((c, i) => { const k = CARS[i], s = (k.off + T * k.spd);
      if (k.hz) { c.setAttribute('cx', f1(-TW + (s % (TW * 3)))); c.setAttribute('cy', f1(TH * .5 + TH * ((k.lane % 3) - 1))); }
      else { c.setAttribute('cx', f1(TW * .5 + TW * ((k.lane % 3) - 1))); c.setAttribute('cy', f1(-TH + (s % (TH * 3)))); } });
    const gl = r.querySelector('.glow'), w = 2 * Math.PI * T;
    gl.style.transform = `translate(${f1(260 * Math.sin(w / 53))}px,${f1(90 * Math.sin(w / 37))}px)`;
    gl.style.opacity = (.8 + .2 * Math.sin(w / 19)).toFixed(3);
  }
  window.BS_GROUND = { theme: 'nightride', kind: 'nightride', icons: {}, marks: [], routes: [], nodes: [], html, frame };
  if (window.bsInstallGround) window.bsInstallGround();

  /* =========================== the term counter (75 concepts) =========================== */
  /* the cnt beats belong to this stage layer, not to a slide element: declared as a slide fx layer so the timeline's
     beat check accepts them on every slide (it draws nothing per slide) */
  (window.SLIDE_FX = window.SLIDE_FX || []).push({ beats: () => ['cnt', 'cnt2', 'cnt3', 'cnt4', 'cnt5', 'cnt6', 'cnt7', 'cnt8'], html: () => '', frame: () => {} });
  const LEAD = .10, HOLD = 2.6;
  let TERMS = null;
  /* a term pins (.28 s), holds until the next one is near (.3-1.1 s), then flies .45 s into the tab: it lands at termLand */
  const termHold = (TT, i) => Math.min(1.1, Math.max(.3, (i + 1 < TT.length ? TT[i + 1][0] : 1e9) - TT[i][0] - .6));
  const termLand = (TT, i) => TT[i][0] + .28 + termHold(TT, i) + .45;
  const terms = () => {
    if (TERMS) return TERMS;
    const tl = window.TIMELINE, sl = tl ? (tl.slides || tl) : null, labels = PROJECT.terms || [];
    if (!sl || !labels.length) return null;
    // a social cut that asks for no counter (cuts.json deckData {terms: false}, e.g. a best-of that jumps across the video)
    if (tl.cut && tl.cut.terms === false) return (TERMS = []);
    const ck = k => (+(k.slice(3)) || 1), cnts = keys => keys.filter(k => /^cnt\d*$/.test(k)).sort((a, b) => ck(a) - ck(b));
    /* a cut's subset timeline keeps only some slides: each cnt beat keeps its number in the whole video (slide order,
       then cnt, cnt2 …), so part 5 counts "Concept 25 / 75", never restarts at 1 with the wrong label */
    let glob = null;
    if (tl.subset && window.slideDefs) { glob = {}; let i = 0; window.slideDefs().forEach(d => cnts(d.beats || []).forEach(k => { glob[d.id + ':' + k] = i++; })); }
    const ts = [];
    sl.forEach(s => { const bs = s.beats || {}; cnts(Object.keys(bs))
      .forEach(k => { const v = bs[k], sv = Array.isArray(v) ? v[0] : v && v.s != null ? v.s : v; if (typeof sv === 'number') ts.push([sv, glob ? glob[s.id + ':' + k] : null]); }); });
    ts.sort((a, b) => a[0] - b[0]);
    // [time, label, its number in the video]
    TERMS = ts.map(([s, g], i) => { const j = g != null ? g : i; return [s, labels[j] || '', j + 1]; });
    return TERMS;
  };
  const stage = document.getElementById('stage');
  if (stage) {
    const hud = document.createElement('div');
    hud.className = 'nr-hud';
    hud.innerHTML = `<div class="nr-tab" id="nr-tab"><span class="nr-tic">${'<svg viewBox="0 0 64 64" width="34" height="34">' + MARK + '</svg>'}</span>` +
      `<span class="nr-n"><span class="nr-clip"><span class="nr-roll" id="nr-roll"><b id="nr-a">0</b><b id="nr-b">0</b></span></span><em>/${(PROJECT.terms || []).length || 75}</em></span>` +
      `<span class="nr-cap">concepts</span></div><div class="nr-bar"><i id="nr-fill"></i></div>` +
      '<div class="nr-flash" id="nr-fl"><em id="nr-fn"></em><b id="nr-ft"></b></div>';
    stage.appendChild(hud);
    const $ = id => document.getElementById(id);
    const bg0 = window.bgFrame;
    window.bgFrame = function (T) {
      if (bg0) bg0(T);
      T = T || 0;
      const TT = terms();
      const on = document.querySelector('#stage .slide.on'), sd = on && window.slideFor && window.slideFor(on.id);
      const hide = !TT || !TT.length || stage.classList.contains('transparent') || !!(sd && sd.data && sd.data.noHud);
      /* m = terms said so far (the big flash), n = terms that have flown into the tab: the tab counts a term only when it
         lands (preview 4: "the count moves before the animation finishes"). scripts/sfx.js ticks on the same landing clock. */
      let m = 0; if (TT) while (m < TT.length && TT[m][0] - LEAD <= T) m++;
      let n = 0; if (TT) while (n < TT.length && termLand(TT, n) - LEAD <= T) n++;
      const vis = hide ? 0 : cl((T - (TT[0][0] - LEAD - .6)) / .5, 0, 1);
      hud.style.display = vis > 0 ? '' : 'none';
      if (!vis) return;
      hud.style.opacity = vis.toFixed(3);
      const since = n ? T - (termLand(TT, n - 1) - LEAD) : 99;
      const k = eo(cl(since / .32, 0, 1));
      // the numbers are each term's own in the video (a cut's first term may be number 25)
      const num = i => i > 0 ? TT[i - 1][2] : TT[0][2] - 1, ALL = (PROJECT.terms || []).length || TT.length;
      $('nr-a').textContent = String(Math.max(0, num(n - 1))); $('nr-b').textContent = String(num(n));
      $('nr-roll').style.transform = `translateY(${(-k * 50).toFixed(2)}%)`;
      const pop = since < .5 ? Math.sin(cl(since / .5, 0, 1) * Math.PI) * .08 : 0;
      $('nr-tab').style.transform = `scale(${(1 + pop).toFixed(4)})`;
      $('nr-tab').classList.toggle('done', num(n) >= ALL);
      $('nr-fill').style.transform = `scaleX(${((n ? num(n - 1) + eo(cl(since / .5, 0, 1)) * (num(n) - num(n - 1)) : 0) / ALL).toFixed(4)})`;
      // the term itself, big and bold, in the band under the content; then it flies into the tab
      const fl = $('nr-fl');
      const said = m ? T - (TT[m - 1][0] - LEAD) : 99;
      if (m && said < 2.4) {
        const hold = termHold(TT, m - 1), s = said;
        const pin = BK(cl(s / .28, 0, 1)), fly = EIO(cl((s - .28 - hold) / .45, 0, 1));
        $('nr-fn').textContent = 'Concept ' + TT[m - 1][2] + ' / ' + ALL; $('nr-ft').textContent = TT[m - 1][1];
        fl.style.display = '';
        /* 16:9: the band under the content, flying to the tab at the top right. 9:16: over the headline (the content
           fills the column down to 1480 and the captions sit under it, so the only free band is the heading's; the
           heading names the same concept), then up to the tab where the vertical CSS puts it */
        const V = window.GRID && window.GRID.canvas === 'vertical', tb = $('nr-tab');
        const X0 = V ? window.GRID.w / 2 : 960, Y0 = V ? 340 : 952, X1 = V ? tb.offsetLeft + tb.offsetWidth / 2 : 1736, Y1 = V ? tb.offsetTop + tb.offsetHeight / 2 : 44;
        const fit = Math.min(1, (V ? 880 : 1600) / (fl.offsetWidth || 1));
        const x = X0 + (X1 - X0) * fly, y = Y0 + (Y1 - Y0) * fly, kk = ((.55 + .45 * pin) * fit) + (.2 - (.55 + .45 * pin) * fit) * fly;
        fl.style.opacity = (cl(s / .12, 0, 1) * (1 - cl((fly - .7) / .3, 0, 1))).toFixed(3);
        fl.style.transform = `translate(${f1(x)}px,${f1(y)}px) translate(-50%,-50%) scale(${kk.toFixed(4)})`;
      } else fl.style.display = 'none';
    };
  }
})();
