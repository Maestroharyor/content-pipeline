/* glass: the ci-cd-pipeline theme (core/styles/glass.css), his look pick of 2026-12-02 (D "Glass & flow", animation FLOW;
   "improve it especially the background"; projects/ci-cd-pipeline-looks). A theme ON slate (PROJECT.theme 'glass',
   themeBase ['slate']): slate's engine, views, VS Code, Terminal, Chrome, iPhone, chips, cards, counters, arrows, the
   tracker and the ON overlay all apply; folio.js loads first for its `scene` kind (one animated SVG drawing timed by
   data attributes), which draws every glass analogy and diagram here.

   FLOW: headlines pour in from the left behind a soft liquid edge; cafe items with fx 'pour' fill in the same way;
   scene parts with data-fx="pour" rise from their bottom edge like a filling level. Chambers fill with a moving surface,
   valves turn a quarter turn open, the test filter catches a red bug bubble, production fizzes.
   The ground (absolute time, never behind a word; preview review 1 "take inspiration from the postgres background"): a
   teal-tinted charcoal, even top to bottom, three very soft colour pools orbiting slowly, faint CI/CD schematics (~7%:
   workflow YAML, test → build → deploy, a commit log, a branch graph, a step log, an image tag) rising up the margins,
   a tape of workflow runs creeping left along the bottom band, a soft vignette. No SVG filters.

   ---------- kinds (item.k), on top of slate's
   line   {w, h, stages: [stage], cw? (190 chamber width), chH? (230), inlet?: {text, steps?: [{b, text}]},
           bug?: {b, stage (index), gone}, fizz?: true (the last stage fizzes once it passes), ty? (tube y; default .62 chH)}
          the pipeline as glass chambers on one tube. stage = {label, sub?, steps: [{b, s: 'run'|'pass'|'fail'|'idle',
          txt?, to? (level 0..1)}]}. On a 'run' step the tube segment into the chamber pours (.35 s) and its level rises
          (to .85, or `to`) until the next step; 'pass' turns the valve after it open (.4 s, a quarter turn) and the
          status green; 'fail' glows the glass red and holds the valve shut. bug: a red bubble rides the pour into
          stage `stage`, is caught there (pulsing) and dissolves on `gone`. The first stage carries filter mesh when bug is set.

   window.GL: SVG helpers for scene items (strings): chamber, tube, valve, bug, flask, server, laptop, cloud, browser,
   pill, arrow, t, bp (the Brookpay mark, html), bpSvg (mark in an SVG), bpWord (mark + wordmark, html), esc, f1.
   Liquid fills use class gl-liq (cyan) / gl-liq g|r|a|v; the gradients are global (#gl-liq…), injected once below.

   TRAP (folio): a scene part animated by data attributes gets a CSS transform, which replaces its SVG transform
   attribute: never put data-b / data-mv / data-out on a <g transform=…>; wrap it (<g data-b=…><g transform=…>…</g></g>). */
(function () {
  if (!window.SL || !window.FO) throw new Error('glass: slate.js and folio.js must load first');
  const ON = !!(window.PROJECT && PROJECT.theme === 'glass');
  const U = SL.util, cl = U.cl, eo = U.eo, f1 = U.f1;
  const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  const HS = n => { const s = Math.sin(n * 127.1 + 11.3) * 43758.5453; return s - Math.floor(s); };
  const SM = x => { x = cl(x, 0, 1); return x * x * (3 - 2 * x); };
  const clock = FO.clock, isBeat = FO.isBeat, baseBeat = FO.baseBeat;

  /* the liquid gradients, global so any scene can use class gl-liq (never inside the ground: alpha captures hide it) */
  if (ON && typeof document !== 'undefined' && !document.getElementById('gl-defs')) {
    const g = (id, a, b) => `<linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient>`;
    const d = document.createElement('div'); d.id = 'gl-defs'; d.style.cssText = 'position:absolute;width:0;height:0;overflow:hidden';
    d.innerHTML = `<svg width="0" height="0"><defs>${g('gl-liq', '#4FE3E0', '#1B8FB8')}${g('gl-liq-g', '#7CF0B4', '#1E9E6A')}${g('gl-liq-r', '#FF8C96', '#B8323F')}` +
      `${g('gl-liq-a', '#FFD27A', '#B9821E')}${g('gl-liq-v', '#CBB8FF', '#6A4FD0')}</defs></svg>`;
    (document.body || document.documentElement).appendChild(d);
  }

  /* =========================== Brookpay (the made-up payments company) ===========================
     A rounded tile, deep teal to blue, with a white "b" whose bowl is a stream: the stem, then a wave line that curls into
     the bowl (a brook). */
  let BPN = 0;
  const bp = (s = 40) => { const u = 'bpg' + (++BPN);
    return `<svg width="${s}" height="${s}" viewBox="0 0 48 48"><defs><linearGradient id="${u}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#2FD6C9"/><stop offset="1" stop-color="#1F6FE0"/></linearGradient></defs>` +
      `<rect width="48" height="48" rx="12" fill="url(#${u})"/><path d="M15 9.5v24.5" stroke="#fff" stroke-width="5" stroke-linecap="round"/>` +
      `<path d="M15 25.5c3.2-4.6 9.4-6.2 13.6-3.2 4.4 3.1 4.6 9.7.4 12.9-3.6 2.8-9 2.6-14-1.2" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round"/>` +
      `<path d="M11 39.5c3-1.6 5.6-1.6 8.6 0s5.6 1.6 8.6 0 5.6-1.6 8.6 0" fill="none" stroke="#BFF6FF" stroke-width="2.6" stroke-linecap="round"/></svg>`; };
  const bpWord = (s = 40, fs) => `<span class="gl-bp" style="font-size:${fs || Math.round(s * .78)}px">${bp(s)}<span>Brook<em>pay</em></span></span>`;
  const bpSvg = (x, y, s = 48) => `<g transform="translate(${f1(x)} ${f1(y)}) scale(${(s / 48).toFixed(4)})">${bp(48).replace(/^<svg[^>]*>|<\/svg>$/g, '')}</g>`;

  /* =========================== drawing helpers (SVG strings for scene items) =========================== */
  const t = (x, y, s, cls = 'gl-lab', a = 'middle', extra = '') => `<text class="${cls}" x="${f1(x)}" y="${f1(y)}" text-anchor="${a}"${extra}>${s}</text>`;
  /* a glass chamber (x, y = top-left), with liquid at `level` (0..1) in colour cls; o.b pours the liquid in (data-fx pour) */
  const chamber = (x, y, w, h, o = {}) => { const lv = o.level != null ? o.level : 0, ly = y + h - (h - 16) * lv - 8, liq = o.cls ? `gl-liq ${o.cls}` : 'gl-liq';
    const fillAt = o.b ? ` data-b="${o.b}" data-fx="pour"` : '';
    return `<g${o.id ? ` id="${o.id}"` : ''}>` + (lv > 0 ? `<g${fillAt}><rect x="${f1(x + 8)}" y="${f1(ly)}" width="${f1(w - 16)}" height="${f1(y + h - 8 - ly)}" rx="${Math.min(28, w / 4)}" class="${liq}"/></g>` : '') +
      `<rect x="${f1(x)}" y="${f1(y)}" width="${f1(w)}" height="${f1(h)}" rx="${Math.min(36, w / 4)}" class="gl-glass${o.glass ? ' ' + o.glass : ''}"/>` +
      `<path d="M${f1(x + 20)} ${f1(y + 36)}V${f1(y + h - 50)}" class="gl-sheen"/>` +
      (o.label ? t(x + w / 2, y + h + 46, esc(o.label), 'gl-lab sm') : '') + (o.sub ? t(x + w / 2, y + h + 76, esc(o.sub), 'gl-sub') : '') + '</g>'; };
  /* a glass tube from x1 to x2 at y (height 40); o.b pours the cyan through it from left to right */
  const tube = (x1, x2, y, o = {}) => `<rect x="${f1(x1)}" y="${f1(y - 20)}" width="${f1(x2 - x1)}" height="40" rx="20" class="gl-glass" style="stroke-width:3"/>` +
    (o.b ? `<path d="M${f1(x1 + 12)} ${f1(y)}H${f1(x2 - 12)}" class="gl-ln t" style="stroke-width:22" pathLength="1" data-draw="${o.b}" data-d="${o.d || .5}"/>` : o.full ? `<path d="M${f1(x1 + 12)} ${f1(y)}H${f1(x2 - 12)}" class="gl-ln t" style="stroke-width:22"/>` : '');
  /* a valve on a tube at (x, y): o.open = beat on which its handle turns a quarter turn (data-turn is folio's card turn,
     so the handle swaps two drawn states: closed (vertical) → open (horizontal)) */
  const valve = (x, y, o = {}) => `<g transform="translate(${f1(x)} ${f1(y)})"><circle r="30" class="gl-valve"/>` +
    (o.open ? `<g data-out="${o.open}"><rect x="-6" y="-26" width="12" height="52" rx="6" class="gl-handle"/></g><g data-b="${o.open}" data-fx="fade"><rect x="-26" y="-6" width="52" height="12" rx="6" class="gl-handle"/></g>`
      : `<rect x="${o.closed === false ? -26 : -6}" y="${o.closed === false ? -6 : -26}" width="${o.closed === false ? 52 : 12}" height="${o.closed === false ? 12 : 52}" rx="6" class="gl-handle"/>`) + '</g>';
  /* a bug bubble at (x, y); o.b enters (pop), o.gone fades it */
  const bug = (x, y, o = {}) => `<g${o.b ? ` data-b="${o.b}" data-fx="pop"` : ''}${o.gone ? ` data-out="${o.gone}"` : ''}><g transform="translate(${f1(x)} ${f1(y)}) scale(${o.s || 1})">` +
    `<circle r="22" class="r" style="filter:drop-shadow(0 0 14px rgba(255,107,120,.7))"/><circle r="22" fill="none" stroke="#FFD0D4" stroke-width="3"/><circle cx="-7" cy="-7" r="5" fill="rgba(255,255,255,.6)"/></g></g>`;
  /* a round-bottom flask (labs, mixing): neck at top centre (x, y = top-left of the w x h box) */
  const flask = (x, y, w, h, o = {}) => { const cx = x + w / 2, nw = w * .28, by = y + h * .38, lv = o.level != null ? o.level : .5;
    const body = `M${f1(cx - nw / 2)} ${f1(y)}V${f1(by)}C${f1(x - 10)} ${f1(by + h * .18)} ${f1(x)} ${f1(y + h)} ${f1(cx)} ${f1(y + h)}C${f1(x + w)} ${f1(y + h)} ${f1(x + w + 10)} ${f1(by + h * .18)} ${f1(cx + nw / 2)} ${f1(by)}V${f1(y)}`;
    const u = 'flk' + (++BPN);
    return `<g><clipPath id="${u}"><path d="${body}Z"/></clipPath><g clip-path="url(#${u})"${o.b ? ` data-b="${o.b}" data-fx="pour"` : ''}><rect x="${f1(x - 20)}" y="${f1(y + h - h * .62 * lv)}" width="${f1(w + 40)}" height="${f1(h)}" class="gl-liq${o.cls ? ' ' + o.cls : ''}"/></g>` +
      `<path d="${body}" class="gl-glass"/>${o.label ? t(cx, y + h + 44, esc(o.label), 'gl-lab sm') : ''}</g>`; };
  /* a server rack: w x h panel with n blades and status lamps */
  const server = (x, y, o = {}) => { const w = o.w || 170, h = o.h || 200, n = o.n || 4, rh = (h - 28) / n, c = o.cls || 't';
    return `<g transform="translate(${f1(x)} ${f1(y)})"><rect width="${w}" height="${h}" rx="16" class="gl-panel ${c}"/>` +
      Array.from({ length: n }, (_, i) => { const yy = 14 + i * rh; return `<rect x="16" y="${f1(yy)}" width="${w - 32}" height="${f1(rh - 10)}" rx="6" fill="#12303E"/><circle cx="${w - 36}" cy="${f1(yy + (rh - 10) / 2)}" r="6" class="${i ? 'g' : 'a'}"/>` +
        `<path d="M32 ${f1(yy + (rh - 10) / 2)}H${w - 64}" stroke="#2F6A80" stroke-width="5" stroke-linecap="round"/>`; }).join('') +
      (o.label ? t(w / 2, h + 40, esc(o.label), 'gl-lab sm') : '') + (o.sub ? t(w / 2, h + 68, esc(o.sub), 'gl-sub') : '') + '</g>'; };
  /* a laptop (front view): screen with an editor sketch, hinge, base */
  const laptop = (x, y, o = {}) => { const s = o.s || 1;
    return `<g transform="translate(${f1(x)} ${f1(y)}) scale(${s})"><rect x="-130" y="-170" width="260" height="170" rx="12" fill="#10242F" stroke="#3B6A80" stroke-width="3"/>` +
      `<rect x="-116" y="-156" width="232" height="142" rx="4" fill="#071520"/><rect x="-104" y="-144" width="70" height="10" rx="5" fill="#4FE3E0"/>` +
      `<rect x="-104" y="-120" width="180" height="10" rx="5" fill="#24485A"/><rect x="-90" y="-100" width="150" height="10" rx="5" fill="#24485A"/><rect x="-90" y="-80" width="120" height="10" rx="5" fill="#B7A2FF" opacity=".7"/>` +
      `<path d="M-160 0H160L146 16H-146Z" fill="#3B6A80"/>` + (o.label ? t(0, 56, esc(o.label), 'gl-lab sm') : '') + (o.sub ? t(0, 84, esc(o.sub), 'gl-sub') : '') + '</g>'; };
  /* a cloud */
  const cloud = (x, y, o = {}) => { const s = o.s || 1, c = o.cls || 'b';
    return `<g transform="translate(${f1(x)} ${f1(y)}) scale(${s})"><path d="M-110 40a46 46 0 0 1 8-90 64 64 0 0 1 120-14 50 50 0 0 1 84 44 44 44 0 0 1-10 60z" class="gl-panel ${c}"/>` +
      (o.label ? t(0, 22, esc(o.label), 'gl-lab sm') : '') + '</g>'; };
  /* a small browser window (dark Chrome) with inner html-free content area */
  const browser = (x, y, w, h, o = {}) => `<g transform="translate(${f1(x)} ${f1(y)})"><rect width="${w}" height="${h}" rx="14" fill="#202124" stroke="#3C4043" stroke-width="2"/>` +
    `<path d="M0 14a14 14 0 0 1 14-14H${w - 14}a14 14 0 0 1 14 14V40H0z" fill="#35363A"/><circle cx="20" cy="20" r="6" fill="#FF5F57"/><circle cx="40" cy="20" r="6" fill="#FEBC2E"/><circle cx="60" cy="20" r="6" fill="#28C840"/>` +
    `<rect x="84" y="9" width="${w - 100}" height="22" rx="11" fill="#202124"/>` + bpSvg(92, 12, 16) + `<text x="114" y="26" style="font:500 15px Inter,sans-serif;fill:#E3E6EB">${esc(o.url || 'brookpay.com')}</text>` +
    `<rect x="0" y="40" width="${w}" height="${h - 40}" fill="#0B1620"/>` + (o.inner || '') + (o.label ? t(w / 2, h + 40, esc(o.label), 'gl-lab sm') : '') + '</g>';
  /* a chip on the drawing: rounded pill with mono text */
  const pill = (x, y, s, o = {}) => { const fs = o.fs || 22, w = o.w || Math.max(80, String(s).replace(/<[^>]+>/g, '').length * fs * .62 + 40), h = o.h || fs + 26;
    return `${o.attr ? `<g ${o.attr}>` : ''}<g transform="translate(${f1(x)} ${f1(y)})"><rect x="${f1(-w / 2)}" y="${f1(-h / 2)}" width="${f1(w)}" height="${h}" rx="${o.rx != null ? o.rx : h / 2}" class="gl-panel ${o.cls || 't'}"/>` +
      `<text y="${f1(fs * .36)}" text-anchor="middle" style="font:700 ${fs}px ${o.font || 'JB,monospace'};fill:${o.ink || '#EAF8FF'}">${s}</text></g>${o.attr ? '</g>' : ''}`; };
  /* a straight arrow from a to z with a head; cls colour; draw beat optional */
  const arrow = (a, z, o = {}) => { const [x1, y1] = a, [x2, y2] = z, ang = Math.atan2(y2 - y1, x2 - x1), L = 20;
    const hx = x2 - Math.cos(ang) * 2, hy = y2 - Math.sin(ang) * 2;
    const h = `M${f1(hx - L * Math.cos(ang - .45))} ${f1(hy - L * Math.sin(ang - .45))}L${f1(hx)} ${f1(hy)}L${f1(hx - L * Math.cos(ang + .45))} ${f1(hy - L * Math.sin(ang + .45))}`;
    const at = o.b ? ` data-draw="${o.b}" pathLength="1"${o.d ? ` data-d="${o.d}"` : ''}` : '';
    return `<g${o.g ? ' ' + o.g : ''}><path class="gl-ln ${o.cls || 't'}${o.thin ? ' thin' : ''}${o.dash ? ' dash' : ''}" d="M${f1(x1)} ${f1(y1)}L${f1(x2)} ${f1(y2)}"${at}/>` +
      `<path class="gl-ln ${o.cls || 't'}${o.thin ? ' thin' : ''}" d="${h}"${o.b ? ` data-b="${o.b}+${o.d ? (+o.d * .85).toFixed(2) : '.5'}" data-fx="fade"` : ''}/></g>`; };
  if (ON || !window.GL) window.GL = { chamber, tube, valve, bug, flask, server, laptop, cloud, browser, pill, arrow, t, bp, bpWord, bpSvg, esc, f1, HS };

  /* =========================== pour: headlines fill in from the left behind a soft liquid edge =========================== */
  if (ON && typeof window.h1In === 'function' && !window.h1In.__gl) {
    const base = window.h1In;
    const poured = function (id, p) { base(id, p); const e = el(id); if (!e) return; const k = eo(cl(p * 1.15, 0, 1));
      const m = k < 1 ? `linear-gradient(90deg,#000 ${f1(-14 + 128 * k)}%,transparent ${f1(-2 + 128 * k)}%)` : '';
      e.style.maskImage = m; e.style.webkitMaskImage = m; };
    poured.__gl = true; window.h1In = poured;
  }

  /* =========================== line: the pipeline as glass chambers on one tube =========================== */
  const lineGeo = it => { const n = it.stages.length, cw = it.cw || 190, chH = it.chH || 230, x0 = it.inlet ? 150 : 30, x1 = it.w - 30;
    const gap = n > 1 ? (x1 - x0 - n * cw) / (n - 1) : 0, top = 10, ty = top + (it.ty != null ? it.ty : chH * .62);
    return { n, cw, chH, x0, x1, gap, top, ty, X: i => x0 + i * (cw + gap) }; };
  const stateAt = (K, steps) => { let cur = { s: 'idle' }, a = null, prev = null; (steps || []).forEach(s => { const q = K.atB(s.b); if (q != null && q >= 0) { prev = cur; cur = s; a = q; } }); return { cur, a, prev }; };
  let LNN = 0;
  SL.kind('line', {
    fx: 'pour',
    beats: it => [].concat(...it.stages.map(s => (s.steps || []).map(x => x.b)), it.bug ? [it.bug.b, it.bug.gone] : [], it.inlet && it.inlet.steps ? it.inlet.steps.map(s => s.b) : []).filter(isBeat).map(baseBeat),
    html: it => { const G = lineGeo(it), u = 'glln' + (++LNN);   // clip ids unique per built copy (two slides may both use item id 'ln')
      let s = `<div class="gl-line"><svg viewBox="0 0 ${it.w} ${it.h}">`;
      // tube segments between chambers (and from the inlet), drawn under the chambers
      const segs = [[it.inlet ? 20 : G.x0, G.X(0) + 4]].concat(Array.from({ length: G.n - 1 }, (_, i) => [G.X(i) + G.cw - 4, G.X(i + 1) + 4]));
      s += segs.map(([a, b], i) => `<rect class="tube" x="${f1(a)}" y="${f1(G.ty - 20)}" width="${f1(b - a)}" height="40" rx="${i === 0 && it.inlet ? 20 : 0}"/>`).join('');
      s += `<g class="flows">${segs.map(() => '<rect class="flow" rx="12" height="24"/>').join('')}</g>`;
      it.stages.forEach((st, i) => { const x = G.X(i);
        s += `<clipPath id="${u}cp${i}"><rect x="${f1(x + 8)}" y="${f1(G.top + 8)}" width="${f1(G.cw - 16)}" height="${f1(G.chH - 16)}" rx="30"/></clipPath>` +
          `<path class="liq" data-i="${i}" clip-path="url(#${u}cp${i})" fill="url(#gl-liq)"/>` +
          (it.bug && it.bug.stage === i ? Array.from({ length: 7 }, (_, k) => `<path class="mesh" d="M${f1(x + 22 + k * (G.cw - 44) / 6)} ${f1(G.top + 26)}V${f1(G.top + G.chH - 26)}"/>`).join('') : '') +
          `<rect class="ch" data-i="${i}" x="${f1(x)}" y="${G.top}" width="${G.cw}" height="${G.chH}" rx="36"/>` +
          `<path class="sheen" d="M${f1(x + 22)} ${G.top + 40}V${f1(G.top + G.chH - 60)}"/>` +
          `<text class="lab" x="${f1(x + G.cw / 2)}" y="${f1(G.top + G.chH + 48)}" text-anchor="middle">${esc(st.label)}</text>` +
          `<text class="st" data-i="${i}" x="${f1(x + G.cw / 2)}" y="${f1(G.top + G.chH + 84)}" text-anchor="middle"></text>`;
        if (i < G.n - 1) { const vx = G.X(i) + G.cw + G.gap / 2;
          s += `<g transform="translate(${f1(vx)} ${f1(G.ty)})"><circle r="30" class="vlv"/><g class="hd" data-i="${i}"><rect x="-6" y="-26" width="12" height="52" rx="6" class="hdl"/></g></g>`; }
      });
      if (it.bug) s += `<g class="bug"><circle class="b0" r="22"/><circle class="b1" r="22"/><circle class="b2" cx="-7" cy="-7" r="5"/></g>`;
      if (it.fizz) s += `<g class="fzz">${Array.from({ length: 14 }, (_, i) => `<circle class="fz" r="${4 + (i % 3) * 3}"/>`).join('')}</g>`;
      if (it.inlet) s += `<g class="inl"><rect x="-74" y="-24" width="148" height="48" rx="24"/><text y="8" text-anchor="middle">${esc(it.inlet.text || '')}</text></g>`;
      return s + '</svg></div>'; },
    frame: (c, B, it, e) => {
      const K = clock(c, B, it), G = lineGeo(it), t = c.local;
      const states = it.stages.map(st => stateAt(K, st.steps));
      // the pours: the segment into chamber i fills over .35 s from its first run step
      const firstRun = it.stages.map(st => { const r = (st.steps || []).find(s => s.s === 'run'); return r ? K.atB(r.b) : null; });
      const segs = [[it.inlet ? 20 : G.x0, G.X(0) + 4]].concat(Array.from({ length: G.n - 1 }, (_, i) => [G.X(i) + G.cw - 4, G.X(i + 1) + 4]));
      e.querySelectorAll('.flows rect').forEach((r, i) => { const a = firstRun[i], k = a == null || a < 0 ? 0 : SM(a / .35); const [x0, x1] = segs[i];
        r.setAttribute('x', f1(x0 + 12)); r.setAttribute('y', f1(G.ty - 12)); r.setAttribute('width', f1(Math.max(0, (x1 - x0 - 24) * k)));
        const failing = states[i] && states[i].cur.s === 'fail'; r.style.opacity = failing ? .45 : .9; });
      // levels: rise during a run (to .85 or `to`), hold on pass / fail
      it.stages.forEach((st, i) => {
        const S = states[i], x = G.X(i), steps = st.steps || [];
        let lv = 0; steps.forEach((s, j) => { const a = K.atB(s.b); if (a == null || a < 0) return;
          const next = steps[j + 1] ? K.atB(steps[j + 1].b) : null, until = next != null && next >= 0 ? a - next : a;
          if (s.s === 'run') { const to = s.to != null ? s.to : .85, dur = s.d || 1.2; lv = lv + (to - lv) * SM(until / dur); }
          if (s.s === 'pass' && lv < .85) lv = lv + (.9 - lv) * SM(a / .4); });
        const y = G.top + G.chH - (G.chH - 16) * lv - 8, amp = lv > 0 ? 6 : 0;
        let d = `M${f1(x)} ${G.top + G.chH}L${f1(x)} ${f1(y)}`;
        for (let q = 0; q <= 20; q++) { const xx = x + q * G.cw / 20; d += `L${f1(xx)} ${f1(y + amp * Math.sin(q * .9 + t * 5 + i))}`; }
        const lq = e.querySelector(`.liq[data-i="${i}"]`); lq.setAttribute('d', lv > 0 ? d + `L${f1(x + G.cw)} ${G.top + G.chH}Z` : '');
        lq.setAttribute('fill', S.cur.s === 'fail' ? 'url(#gl-liq-r)' : 'url(#gl-liq)');
        const ch = e.querySelector(`.ch[data-i="${i}"]`); ch.setAttribute('class', 'ch' + (S.cur.s !== 'idle' ? ' ' + S.cur.s : ''));
        const sl = e.querySelector(`.st[data-i="${i}"]`), txt = S.cur.txt != null ? S.cur.txt : { idle: '', run: 'RUNNING', pass: 'PASSED', fail: 'FAILED' }[S.cur.s];
        if (sl.textContent !== txt) sl.textContent = txt; sl.setAttribute('class', 'st ' + S.cur.s);
        if (i < G.n - 1) { const hd = e.querySelector(`.hd[data-i="${i}"]`); const pa = steps.find(s => s.s === 'pass'), a = pa ? K.atB(pa.b) : null;
          hd.setAttribute('transform', `rotate(${f1(90 * eo(a == null || a < 0 ? 0 : cl(a / .4, 0, 1)))})`); }
      });
      // the bug bubble: rides the pour from the inlet into its stage, is caught (pulse), dissolves on gone
      if (it.bug) { const g = e.querySelector('.bug'), a = K.atB(it.bug.b), z = it.bug.gone ? K.atB(it.bug.gone) : null;
        const cx = G.X(it.bug.stage) + G.cw / 2, sx = it.inlet ? 20 : G.x0, k = a == null || a < 0 ? 0 : SM(a / 1.4);
        const bx = sx + (cx - sx) * k, by = G.ty - 60 * SM(((a || 0) - 1.0) / .5);
        const gone = z == null || z < 0 ? 1 : 1 - SM(z / .6), pulse = k >= 1 && gone === 1 ? 1 + .14 * Math.sin((a - 1.4) * 14) : 1;
        g.setAttribute('transform', `translate(${f1(bx)} ${f1(by)}) scale(${(pulse * gone).toFixed(3)})`); g.style.opacity = a == null || a < 0 ? 0 : gone.toFixed(3); }
      // fizz in the last chamber once it passes
      if (it.fizz) { const last = it.stages[G.n - 1], pa = (last.steps || []).find(s => s.s === 'pass'), a = pa ? K.atB(pa.b) : null, X = G.X(G.n - 1);
        e.querySelectorAll('.fz').forEach((z, i) => { if (a == null || a < 0) { z.style.opacity = 0; return; } const l = (a * .8 + i / 14) % 1;
          z.style.opacity = (.8 * (1 - l)).toFixed(2); z.setAttribute('cx', f1(X + 30 + (i * 37) % (G.cw - 60) + 6 * Math.sin(l * 9 + i))); z.setAttribute('cy', f1(G.top + G.chH - 20 - l * (G.chH - 60))); }); }
      // the inlet chip: the change waiting to pour in
      if (it.inlet) { const g = e.querySelector('.inl'); let txt = it.inlet.text || ''; (it.inlet.steps || []).forEach(s => { const q = K.atB(s.b); if (q != null && q >= 0) txt = s.text; });
        g.setAttribute('transform', `translate(80 ${f1(G.ty - 64)})`); const tx = g.querySelector('text'); if (tx.textContent !== txt) tx.textContent = txt; }
    },
  });

  if (!ON) return;
  /* =========================== the ground: a calm ink ground with the pipeline's paperwork drifting in the margins ===========================
     (preview review 1, 2026-12-03: "Check the postgres for everything video and take inspiration from the background"). A teal-tinted
     charcoal, even from top to bottom, two very soft colour pools orbiting slowly, and faint CI/CD schematics (~7%) rising up the left
     and right margins: workflow YAML, the test → build → deploy chain, a commit log, a branch graph, a run's step log, an image tag.
     A tape of workflow runs creeps left along the bottom band (under y 870, where no content sits). The markup carries no ids, so every copy (deck + capture plates) is safe. Everything is a pure function of
     T; the slots are refilled only when their glyph changes, so a frame costs a few transforms. No SVG filters, no blur. */
  const W = 1920, H = 1080;
  const hex = n => Math.floor(HS(n) * 0xfffffff).toString(16).padStart(7, '0');
  const gt = (x, y, s, c) => `<text x="${x}" y="${y}"${c ? ` class="${c}"` : ''}>${esc(s)}</text>`;
  const gr = (x, y, w, h, c) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${Math.min(8, h / 3)}"${c ? ` class="${c}"` : ''}/>`;
  const OK = (x, y) => `<path class="g" d="M${x} ${y + 6}l4 4 8-9"/>`, NO = (x, y) => `<path class="r" d="M${x + 1} ${y + 1}l10 10M${x + 11} ${y + 1}l-10 10"/>`;
  const ARW = (x, y, h) => `<path d="M${x} ${y}v${h}M${x - 5} ${y + h - 6}l5 6 5-6"/>`;
  const MSG = ['fix: pricing total', 'feat: refunds', 'test: totals', 'chore: bump deps', 'ci: cache npm', 'fix: rounding', 'feat: webhooks'];
  const GLYPH = [
    // a workflow file
    n => gt(0, 12, '.github/workflows/ci.yml', 'mu') + ['name: ci', 'on: [push]', 'jobs:', '  test:', '    runs-on: ubuntu', '    steps:', '      - run: npm ci', '      - run: npm test']
      .map((s, i) => gt(0, 38 + i * 20, s, i === 2 || i === 3 ? 't' : '')).join(''),
    // the chain: test → build → deploy
    n => ['test', 'build', 'deploy'].map((s, i) => gr(0, i * 58, 132, 32) + (i < 2 || n % 3 ? OK(10, i * 58 + 10) : NO(10, i * 58 + 10)) + gt(32, i * 58 + 21, s) +
      (i < 2 ? ARW(66, i * 58 + 34, 22) : '')).join('') + gt(0, 194, 'run #' + (4800 + n % 97), 'mu'),
    // a commit log
    n => gt(0, 12, '$ git log --oneline', 'mu') + [0, 1, 2, 3, 4].map(i => gt(0, 38 + i * 22, hex(n + i), 't') + gt(66, 38 + i * 22, MSG[(n + i) % MSG.length])).join(''),
    // a branch graph: a feature branch leaves main and merges back
    n => '<path d="M10 0V170"/><path d="M10 34C10 56 58 50 58 72V104C58 126 10 120 10 142"/>' +
      [0, 34, 88, 142, 170].map(y => `<circle cx="10" cy="${y}" r="6"/>`).join('') + [72, 104].map(y => `<circle class="t" cx="58" cy="${y}" r="6"/>`).join('') +
      gt(26, 6, 'main') + gt(74, 76, 'feat/') + gt(74, 94, 'refunds') + gt(26, 160, hex(n * 3), 'mu'),
    // a run's step log
    n => gt(0, 12, 'test · ' + (n % 4 ? 'passed' : 'failed'), n % 4 ? 'g' : 'r') + ['checkout', 'setup node', 'npm ci', 'npm test'].map((s, i) => gr(0, 24 + i * 36, 170, 28) +
      (i === 3 && !(n % 4) ? NO(10, 32 + i * 36) : OK(8, 32 + i * 36)) + gt(30, 43 + i * 36, s) + gt(140, 43 + i * 36, (3 + (n * 7 + i * 11) % 40) + 's', 'mu')).join(''),
    // an image: layers and its tag
    n => [0, 1, 2].map(i => gr(10 + i * 6, i * 26, 140 - i * 12, 22)).join('') + gt(0, 100, 'ghcr.io/brookpay/', 'mu') + gt(0, 120, 'payments-api') + gt(0, 140, ':sha-' + hex(n + 9), 't'),
  ];
  const GCOLS = [{ x: 24, spd: 7, o: 0 }, { x: 1700, spd: 9, o: 3 }], GPITCH = 260, GS = 7;
  const TW = 360, TGAP = 22, TN = 8, OPS = ['ci', 'deploy staging', 'ci', 'deploy production', 'ci', 'ci'];
  function html() {
    return '<div class="gl-g"><i class="pool a"></i><i class="pool b"></i><i class="pool c"></i>' +
      `<svg class="gl-gs" viewBox="0 0 ${W} ${H}" preserveAspectRatio="none">` +
      GCOLS.map(() => `<g class="gc">${Array.from({ length: GS }, () => '<g class="gy"></g>').join('')}</g>`).join('') +
      `<g class="tape">${Array.from({ length: TN }, () => '<g class="tr"></g>').join('')}</g></svg></div>`;
  }
  function frame(g, T) {
    const r = g.querySelector('.gl-g'); if (!r) return;
    const w = 2 * Math.PI * T;
    // pools orbit on incommensurate periods (minutes, not seconds): a slow shift of colour, never a pulse
    r.querySelectorAll('.pool').forEach((p, i) => { const R = [200, 170, 150][i], P = [101, 127, 89][i];
      p.style.transform = `translate(${f1(R * Math.cos(w / P + i * 2.1))}px,${f1(R * .6 * Math.sin(w / P + i * 2.1))}px)`; });
    r.querySelectorAll('svg.gl-gs g.gc').forEach((col, ci) => {
      const cc = GCOLS[ci], off = T * cc.spd, k0 = Math.ceil((off - 1300) / GPITCH);
      [...col.children].forEach((e, i) => {
        const k = k0 + i, y = 1140 + k * GPITCH - off;
        if (e.dataset.k !== String(k)) { const n = ((k + cc.o) % 6 + 6) % 6; e.innerHTML = GLYPH[n](Math.abs(k * 13 + ci * 7) + 3); e.dataset.k = String(k); }
        e.setAttribute('transform', `translate(${f1(cc.x + 5 * Math.sin(w / 59 + k))} ${f1(y)})`);
        // a few glyphs brighten a touch now and then, on their own slow clock
        const hi = HS(k * 3.3 + ci) > .78 ? Math.max(0, Math.sin((T / 9 + HS(k)) * 6.28)) : 0;
        // the margins hand over to the runs tape: a glyph fades out as it nears the bottom band and at the top edge
        const edge = SM((980 - y) / 120) * SM((y + 150) / 120);
        e.style.opacity = ((.075 + .05 * hi) * edge).toFixed(3);
      });
    });
    // the runs tape along the bottom band, creeping left
    const pitch = TW + TGAP, off = T * 12, k0 = Math.floor(off / pitch);
    r.querySelectorAll('svg.gl-gs g.tape g.tr').forEach((e, i) => {
      const k = k0 + i, x = k * pitch - off;
      if (e.dataset.k !== String(k)) {
        const bad = HS(k * 2.7) > .8;
        e.innerHTML = gr(0, 0, TW, 32) + (bad ? NO(12, 10) : OK(10, 10)) + gt(34, 21, '#' + (4700 + k) + ' ' + OPS[((k % 6) + 6) % 6]) + gt(276, 21, hex(k + 40), 't');
        e.dataset.k = String(k);
      }
      e.setAttribute('transform', `translate(${f1(x)} 1012)`);
    });
  }
  window.BS_GROUND = { theme: 'glass', kind: 'glass', icons: {}, marks: [], routes: [], nodes: [], html, frame };
  if (window.bsInstallGround) window.bsInstallGround();
})();
