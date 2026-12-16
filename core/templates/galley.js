/* galley: the ten-layers-of-caching theme (core/styles/galley.css). One template, one `kind` per scene.
   Over the face (kind 'over', laid on the footage by dual's `over` windows) the slide draws only the chest card and the
   layer ladder on the left edge; the full graphics ('orbit', 'ssd', 'db', 'code') draw on the dark-teal ground.

   data (every kind): {kind, eyebrow, h1, lad?: {cur, upto, div?: true|'bk'}}
     lad: the 1-10 ladder. Slots up to `upto` show their number, `cur` glows, the rest stay "?" (nothing named before it is
          said). div: a gold "backend" divider between 3 and 4 (true = already there, 'bk' = drawn on beat bk).
   kind 'over': {body?: {type, ...}}  the card's foot sits at PROJECT.grid.footY (1440), captions drop to 1470 in the window
     body.type 'chips'  {items: [{src?|icon?, text, k?: true (kitchen sticker)}], stamp?: text}   beats k1..kn, st
     body.type 'rings'  {chip: text}                                  beats n (ladder slot), cl (chip)
     body.type 'kitchen' (layer 1, chef = CPU)                        beats l1 l2 l3 use ins dat ram
     body.type 'ramfile' (layer 2, warehouse → pantry → chef)         beats os fl rm fast
     body.type 'appbox' {items: [{icon, text}]}                       beats box k1..k3
     body.type 'reuse'                                                beats k1 (+ fx burst)
   kind 'orbit'  ten dashed rings around the core, "?" on each        beats r q rd bk fp
   kind 'ssd'    the drive opened: controller, buffer, four flash chips beats n ctl buf blk fl
   kind 'db'     logos, the RAM pantry of pages, the SSD warehouse    beats k1..k3 pg ssd ram
   kind 'code'   VS Code with CODE[file] + a Chrome network strip    beats lg c1 net
   Every element id is the slide prefix + its beat name where it has one. */
(function () {
  const IC = {
    cpu: '<rect x="6" y="6" width="12" height="12" rx="2"/><path d="M9 2v4M15 2v4M9 18v4M15 18v4M2 9h4M2 15h4M18 9h4M18 15h4"/>',
    os: '<rect x="3" y="4" width="18" height="13" rx="2"/><path d="M8 21h8M12 17v4"/>',
    ssd: '<rect x="3" y="6" width="18" height="12" rx="2"/><path d="M7 10h4M7 14h2"/><circle cx="17" cy="12" r="1.2"/>',
    db: '<ellipse cx="12" cy="6" rx="7" ry="3"/><path d="M5 6v12c0 1.7 3.1 3 7 3s7-1.3 7-3V6"/><path d="M5 12c0 1.7 3.1 3 7 3s7-1.3 7-3"/>',
    web: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18"/>',
    more: '<path d="M12 5v14M5 12h14"/>',
    calc: '<rect x="5" y="3" width="14" height="18" rx="2"/><path d="M8 7h8M8 12h2M14 12h2M8 16h2M14 16h2"/>',
    down: '<path d="M12 4v11M7 10l5 5 5-5M5 20h14"/>',
    reply: '<path d="M4 6h16v10H9l-5 4z"/>',
    box: '<path d="M3 8l9-5 9 5v8l-9 5-9-5z"/><path d="M3 8l9 5 9-5M12 13v8"/>',
  };
  const ic = n => `<svg viewBox="0 0 24 24">${IC[n] || ''}</svg>`;
  const lin = (t, a, b) => cl((t - a) / (b - a), 0, 1);
  const fade = (id, p) => st(id, { opacity: cl(p, 0, 1).toFixed(3) });

  /* ---------- ladder ---------- */
  function ladHtml(p, L) {
    if (!L) return '';
    let s = '';
    for (let i = 1; i <= 10; i++) {
      if (i === 4 && L.div) s += `<span class="dv" id="${p}dv"></span>`;   // the backend divider only where it is asked for (part 2 dropped it: it read as a marker on 3)
      const cls = i === L.cur ? 'now' : i <= L.upto ? 'done' : '';
      s += `<i class="${cls}" id="${p}ld${i}">${i <= L.upto ? i : '?'}</i>`;
    }
    return `<div class="gl-lad" id="${p}lad">${s}<span class="dvl" id="${p}dvl" style="top:${3 * 56 - 18}px">backend</span></div>`;
  }
  function ladFrame(B, p, L, c) {
    if (!L) return;
    fade(p + 'lad', lin(c.local, 0, .35));
    if (L.cur) {   // the current slot lands on the slide's `n` beat ("Number one", "Second" …), "?" until then
      const q = B.at('n', .05, .2, 'pop'), on = q.p > 0;
      const e = el(p + 'ld' + L.cur);
      if (e) { e.textContent = on || !B.M || !B.M.n ? L.cur : '?'; e.className = on || !B.M || !B.M.n ? 'now' : ''; e.style.transform = `scale(${(1 + .35 * Math.sin(Math.PI * q.p)).toFixed(3)})`; }
    }
    const dv = L.div === 'bk' ? B.p('bk', .05, .2, 'draw') : L.div ? 1 : 0;
    fade(p + 'dv', dv); fade(p + 'dvl', dv);
  }

  /* ---------- the chest card ---------- */
  function chip(p, it, i) {
    const t = it.src ? `<img src="${it.src}" alt="">` : ic(it.icon);
    return `<span class="gl-chip ${it.k ? 'k' : ''} ${it.q ? 'q' : ''} ${it.alt ? 'alt' : ''}" id="${p}k${i + 1}"><span class="t">${t}</span>${it.text}</span>`;
  }
  const KIT = {   // the kitchen strip, 812 x 230 inside the card
    kitchen: p => `<div class="gl-kit">
      <svg width="812" height="230" viewBox="0 0 812 230">
        <g id="${p}chef"><circle cx="70" cy="78" r="38" fill="#F2C9A0" stroke="#2A1D14" stroke-width="5"/>
          <path d="M36 52 q34-56 68 0 z" fill="#fff" stroke="#2A1D14" stroke-width="5"/>
          <rect x="32" y="118" width="76" height="66" rx="16" fill="#2EE6C8" stroke="#2A1D14" stroke-width="5"/>
          <text x="70" y="160" text-anchor="middle" font-family="GLK" font-size="26" fill="#04211C">CPU</text></g>
        <g class="g" id="${p}l1"><rect x="140" y="150" width="130" height="40" rx="10" fill="#E8B46A" stroke="#2A1D14" stroke-width="5"/>
          <circle id="${p}ins" cx="178" cy="140" r="14" fill="#E2463B" stroke="#2A1D14" stroke-width="4" opacity="0"/>
          <rect id="${p}dat" x="208" y="124" width="30" height="30" rx="6" fill="#7CC46B" stroke="#2A1D14" stroke-width="4" opacity="0"/></g>
        <g class="g" id="${p}l2"><rect x="300" y="96" width="130" height="16" fill="#B07A45" stroke="#2A1D14" stroke-width="5"/>
          <rect x="314" y="58" width="32" height="38" rx="6" fill="#fff" stroke="#2A1D14" stroke-width="4"/><rect x="364" y="64" width="28" height="32" rx="6" fill="#FFD36B" stroke="#2A1D14" stroke-width="4"/></g>
        <g class="g" id="${p}l3"><rect x="462" y="40" width="96" height="150" rx="14" fill="#DFF4F1" stroke="#2A1D14" stroke-width="5"/>
          <line x1="462" y1="96" x2="558" y2="96" stroke="#2A1D14" stroke-width="5"/><line x1="540" y1="58" x2="540" y2="80" stroke="#2A1D14" stroke-width="6" stroke-linecap="round"/></g>
        <g class="g" id="${p}ram"><path d="M640 190 V70 l70 -40 70 40 V190 z" fill="#FFF6E6" stroke="#2A1D14" stroke-width="5"/>
          <rect x="676" y="120" width="68" height="70" fill="#C9A27A" stroke="#2A1D14" stroke-width="5"/>
          <circle cx="710" cy="76" r="22" fill="#fff" stroke="#2A1D14" stroke-width="4"/><path id="${p}hand" d="M710 76 V62" stroke="#E2463B" stroke-width="4" stroke-linecap="round"/>
          <path d="M600 210 H120" stroke="#2A1D14" stroke-width="4" stroke-dasharray="12 10" fill="none"/><path d="M120 210 l18 -9 v18z" fill="#2A1D14"/></g>
      </svg>
      <span class="kl hot" id="${p}l1t" style="left:205px;top:196px">L1</span><span class="kl" id="${p}l2t" style="left:365px;top:196px">L2</span>
      <span class="kl" id="${p}l3t" style="left:510px;top:196px">L3</span><span class="kl" id="${p}ramt" style="left:690px;top:196px">RAM</span>
      <span class="kn" id="${p}uset" style="left:140px;top:-10px">used most, kept closest</span></div>`,
    ramfile: p => `<div class="gl-kit">
      <svg width="812" height="230" viewBox="0 0 812 230">
        <g class="g" id="${p}os"><path d="M20 196 V92 l100 -58 100 58 V196 z" fill="#CFD8DC" stroke="#2A1D14" stroke-width="5"/>
          <rect x="90" y="120" width="60" height="76" fill="#7D8B91" stroke="#2A1D14" stroke-width="5"/>
          <rect x="300" y="48" width="200" height="148" rx="16" fill="#FFF6E6" stroke="#2A1D14" stroke-width="5"/>
          <line x1="300" y1="122" x2="500" y2="122" stroke="#2A1D14" stroke-width="5"/>
          <circle cx="700" cy="84" r="34" fill="#F2C9A0" stroke="#2A1D14" stroke-width="5"/><path d="M670 62 q30 -50 60 0 z" fill="#fff" stroke="#2A1D14" stroke-width="5"/>
          <rect x="664" y="120" width="72" height="62" rx="14" fill="#2EE6C8" stroke="#2A1D14" stroke-width="5"/></g>
        <g id="${p}fl" opacity="0"><rect x="96" y="58" width="48" height="58" rx="6" fill="#fff" stroke="#2A1D14" stroke-width="4"/><path d="M106 76h28M106 88h28M106 100h18" stroke="#2A1D14" stroke-width="3"/></g>
        <g id="${p}rm" opacity="0"><rect x="0" y="0" width="48" height="58" rx="6" fill="#fff" stroke="#2A1D14" stroke-width="4"/><path d="M10 18h28M10 30h28M10 42h18" stroke="#2A1D14" stroke-width="3"/></g>
        <g id="${p}fast" opacity="0"><path d="M512 150 H640" stroke="#2EE6C8" stroke-width="8" stroke-linecap="round"/><path d="M640 150 l-22 -14 v28z" fill="#2EE6C8"/>
          <path d="M228 150 H292" stroke="#9AA9B0" stroke-width="5" stroke-dasharray="10 8"/></g>
      </svg>
      <span class="kl" id="${p}ost" style="left:120px;top:196px">SSD · storage</span><span class="kl hot" id="${p}rmt" style="left:400px;top:196px">RAM</span>
      <span class="kl" id="${p}fastt" style="left:700px;top:196px;background:#FFD36B">fast</span></div>`,
  };
  function bodyHtml(p, b) {
    if (!b) return '';
    if (b.type === 'chips') return `<div class="ovb gl-chips" ${b.orbit ? `style="min-height:${b.minH || 190}px"` : ''}>${b.items.map((it, i) => chip(p, it, i)).join('')}</div>${b.orbit ? miniHtml(p + 'ho', 10, 0, 170, 'Redis: one layer') : ''}`;
    if (b.type === 'appbox') return `<div class="ovb gl-chips">${b.items.map((it, i) => chip(p, Object.assign({ k: true }, it), i)).join('')}<span class="gl-chip k q" id="${p}box"><span class="t">${ic('box')}</span>cache · <span id="${p}bxn">0</span> kept</span></div>`;
    if (b.type === 'reuse') return `<div class="ovb" style="height:150px">
      <span class="gl-chip k" id="${p}k1" style="position:absolute;left:0;top:30px"><span class="t">${ic('box')}</span>result</span>
      <svg style="position:absolute;left:300px;top:0;overflow:visible" width="480" height="150" viewBox="0 0 480 150">
        <path id="${p}lp" d="M10 75 C 120 -20, 360 -20, 440 60 M440 60 C 360 150, 120 150, 30 90" fill="none" stroke="#2EE6C8" stroke-width="7" stroke-linecap="round" pathLength="1" stroke-dasharray="1" stroke-dashoffset="1"/>
        <path id="${p}lph" d="M30 90 l22 -4 -8 20z" fill="#2EE6C8" opacity="0"/></svg>
      <span class="gl-chip k q" id="${p}lpt" style="position:absolute;right:0;top:44px"><span class="t">${ic('down')}</span>reuse</span></div>`;
    return KIT[b.type] ? `<div class="ovb">${KIT[b.type](p)}</div>` : '';
  }
  function overHtml(p, d, c) {
    const foot = (c.grid.footY || 1440), b = d.body || {};
    const head = `<span class="eb" id="${p}eb">${d.eyebrow}</span><b id="${p}h1">${d.h1}</b>`;
    const top = b.type === 'rings'
      ? `<div class="row"><div class="gl-rings" id="${p}rg"><span style="width:100px;height:100px;opacity:.35"></span><span style="width:72px;height:72px;opacity:.65"></span><span style="width:46px;height:46px"></span><div class="gl-core sm"></div></div><div>${head}</div></div>`
      : head;
    const body = b.type === 'rings' ? (b.chip ? `<div class="gl-chips"><span class="gl-chip" id="${p}cl"><span class="t">${ic('cpu')}</span>${b.chip}</span></div>` : '') : bodyHtml(p, b);
    return `${ladHtml(p, d.lad)}<div class="gl-ov" id="${p}ov" style="top:1000px">${top}</div>${body ? `<div class="gl-ovb" id="${p}ovb" style="top:1170px">${body}${b.stamp ? `<span class="gl-stamp" id="${p}st">${b.stamp}</span>` : ''}</div>` : ''}`;
  }
  function popIn(id, q, from) { pp(id, q, from == null ? .7 : from); }
  /* low shots (PROJECT.shots.low, [from, to] in footage seconds): his face sits low in the frame, so the header card
     rides at the top (y 220) instead of on his chest (review 1: "When my face is low like this the box should be at the
     top"). The card glides between the two places over .3 s from each angle cut. 0 = chest, 1 = top */
  function lowK(T) {
    const L = (window.PROJECT && PROJECT.shots && PROJECT.shots.low) || [];
    if (T == null) return 0;
    let k = 0; L.forEach(([a, b]) => { k += lin(T, a, a + .3) - lin(T, b, b + .3); });
    return cl(k, 0, 1);
  }
  const eio2 = q => q < .5 ? 2 * q * q : 1 - Math.pow(-2 * q + 2, 2) / 2;
  /* a slide that ends on a face-window edge holds: the next full graphic pushes in over it (no fade, no ghost) */
  function endsOnEdge(c) {
    const RV = (window.PROJECT && PROJECT.reveals) || [];
    if (c.T == null) return false;
    const end = c.T - c.local + c.screen;
    return RV.some(r => [r.at, r.to].some(e => Math.abs(e - end) < .06));
  }
  /* the slide starts strictly inside a face window, so the card before it was on screen */
  function continues(c) {
    if (c.T == null || c.T === c.local) return false;
    const s0 = c.T - c.local;
    return ((window.PROJECT && PROJECT.reveals) || []).some(r => r.over && s0 > r.at + .05 && s0 < r.to - .05);
  }
  function prevHadBody(c) {
    const S = window.SLIDES || [], i = S.findIndex(x => x.id === c.id), pv = i > 0 ? S[i - 1] : null;
    const ps = pv && window.slideFor ? window.slideFor(pv.id) : null, b = ps && ps.ctx && ps.ctx.data && ps.ctx.data.body;   // SLIDES rows carry no data; the slide object does
    return !!(b && (b.type !== 'rings' || b.chip));
  }
  function overFrame(B, p, d, c) {
    const b = d.body || {};
    /* fixed places (review 2, "shifts down and blinks"): the headline card's top is 1000 on the chest (clear of the chin,
       max 986 in the high shots) or 220 in the low shots; the illustration box's top is always 1170. Every header is the
       same height, so a card change inside a face window never moves a box. */
    const hd = el(p + 'ov'), k = eio2(lowK(c.T));
    if (hd) hd.style.top = (1000 + (220 - 1000) * k).toFixed(1) + 'px';
    const lad = el(p + 'lad'); if (lad) lad.style.top = '416px';
    /* in: the cards slide in from the right; out: they slide off to the left (a card swap, never a fade over the face) */
    /* the body box arrives with its first item (an empty glass box on his chest read as a glitch, preview 2) */
    const FIRST = { chips: 'k1', rings: 'cl', kitchen: 'l1', ramfile: 'os', appbox: 'box', reuse: 'k1' }[b.type];
    const fb = FIRST && B.M && B.M[FIRST] ? B.M[FIRST].s : .08;
    /* a card that follows another inside the same face window stays put: only its words change (no slide-out, blink,
       slide-in). The box follows too when the card before it had one. A window's first card slides in from the right. */
    const cont = continues(c), prevBody = cont && prevHadBody(c);
    const qi = cont ? 1 : eo(lin(c.local, 0, .38));
    const qb = prevBody ? 1 : eo(lin(c.local, fb - .3, fb + .08));
    st(p + 'ov', { opacity: (qi > 0 ? 1 : 0), transform: `translateX(${((1 - qi) * 1100).toFixed(1)}px)` });
    if (el(p + 'ovb')) st(p + 'ovb', { opacity: (qb > 0 ? 1 : 0), transform: `translateX(${((1 - qb) * 1100).toFixed(1)}px)` });
    const h1s = d.h1At && B.M && B.M[d.h1At] ? B.M[d.h1At].s : .12;
    up(p + 'eb', lin(c.local, .05, .4), 14);
    if (d.h1Pre) {
      const pre = c.local < h1s, he = el(p + 'h1'), want = pre ? d.h1Pre : d.h1;
      if (he && he.dataset.v !== want) { he.innerHTML = want; he.dataset.v = want; }
      up(p + 'h1', pre ? lin(c.local, .12, .6) : lin(c.local, h1s, h1s + .3), 18);
    } else up(p + 'h1', lin(c.local, h1s, h1s + .48), 18);
    if (b.type === 'chips' || b.type === 'appbox') {
      const k1s = B.at('k1', .2, .3, 'pop').s;
      b.items.forEach((it, i) => popIn(p + 'k' + (i + 1), it.alt ? lin(c.local, k1s + .35 + i * .15, k1s + .7 + i * .15) : B.p('k' + (i + 1), .2 + i * .1, .3 + i * .1, 'pop')));
      if (b.type === 'appbox') {
        popIn(p + 'box', B.p('box', .1, .2, 'pop'));
        /* each chip, once landed, is counted into the box (the chips stay readable in the end pose) */
        let kept = 0;
        b.items.forEach((_, i) => { const a = B.at('k' + (i + 1), .2 + i * .1, .3 + i * .1, 'pop', { focal: false }); if (c.local >= a.s + .5) kept++; });
        txt(p + 'bxn', String(kept));
      }
      if (b.orbit) {
        /* the chips shrink into the outermost ring while the ten rings draw on: caching is the whole map, not one tool */
        const q = B.at('st', .6, .7, 'enter', { len: .9 }), m = eio2(q.p);
        miniFrame(p + 'ho', c, q.s, 0, null);
        b.items.forEach((_, i) => { const e = el(p + 'k' + (i + 1)); if (e && m > 0) { e.style.transform = `translate(${(m * (600 - i * 200)).toFixed(1)}px,${(m * 40).toFixed(1)}px) scale(${(1 - .5 * m).toFixed(3)})`; e.style.opacity = String((1 - m).toFixed(3)); } });
      }
      if (b.stamp) { const s = B.p('st', .6, .7, 'pop'); st(p + 'st', { opacity: cl(s * 3, 0, 1).toFixed(3), transform: `rotate(-6deg) scale(${(s < 1 ? 1.8 - .8 * eo(s) : 1).toFixed(3)})` }); }
    }
    if (b.type === 'rings') popIn(p + 'cl', B.p('cl', .5, .6, 'pop'));
    if (b.type === 'kitchen') {
      ['l1', 'l2', 'l3', 'ram'].forEach((k, i) => { const q = B.p(k, .2 + i * .15, .3 + i * .15, 'pop'); st(p + k, { opacity: cl(q * 2, 0, 1).toFixed(3) }); popIn(p + k + 't', q); });
      fade(p + 'uset', B.p('use', .5, .6));
      fade(p + 'ins', B.p('ins', .55, .65, 'pop')); fade(p + 'dat', B.p('dat', .6, .7, 'pop'));
      const r = B.at('ram', .8, .9, 'pop'), ang = Math.max(0, c.local - r.s) * 240;   // the pantry clock ticks while the chef waits
      st(p + 'hand', { transform: `rotate(${ang.toFixed(1)}deg)`, transformOrigin: '710px 76px' });
    }
    if (b.type === 'ramfile') {
      const o = B.p('os', .1, .2, 'pop'); st(p + 'os', { opacity: cl(o * 2, 0, 1).toFixed(3) }); popIn(p + 'ost', o); popIn(p + 'rmt', o);
      const f = B.p('fl', .3, .4, 'pop'); st(p + 'fl', { opacity: cl(f * 2, 0, 1).toFixed(3) });
      /* the file copies from the warehouse door to the pantry shelf (a straight path, house rule) */
      const m = eo(B.p('rm', .5, .7, 'enter', { len: .8 })), x = 96 + (330 - 96) * m, y = 58 + (60 - 58) * m;
      const re = el(p + 'rm'); if (re) { re.setAttribute('transform', `translate(${x.toFixed(1)},${y.toFixed(1)})`); re.setAttribute('opacity', m > 0 ? 1 : 0); }
      const fs = B.p('fast', .75, .85, 'pop'); st(p + 'fast', { opacity: cl(fs * 2, 0, 1).toFixed(3) }); popIn(p + 'fastt', fs);
    }
    if (b.type === 'reuse') {
      popIn(p + 'k1', B.p('k1', .1, .2, 'pop'));
      const lq = B.p('burst', .5, .7, 'draw', { len: .7 });
      st(p + 'lp', { strokeDashoffset: (1 - eo(lq)).toFixed(3) }); fade(p + 'lph', lq >= .95 ? 1 : 0); popIn(p + 'lpt', lin(lq, .6, 1));
    }
  }

  /* ---------- the mini map (ten rings, the named layers lit) ---------- */
  function miniHtml(id, n, lit, size, label) {
    let r = '';
    for (let i = 0; i < n; i++) r += `<circle id="${id}c${i}" cx="80" cy="80" r="${(14 + i * 6.4).toFixed(1)}" fill="none" stroke="#2EE6C8" stroke-width="${i < lit ? 3.5 : 2.2}" stroke-dasharray="${i < lit ? '' : '5 4'}" opacity="${i < lit ? 1 : .7}"/>`;
    return `<div class="gl-mini" id="${id}" style="width:${size}px"><svg viewBox="0 0 160 160" width="${size}" height="${size}">${r}<rect x="72" y="72" width="16" height="16" rx="3" fill="#2EE6C8"/></svg>${label ? `<span class="ml" id="${id}l">${label}</span>` : ''}</div>`;
  }
  /* rings draw on from s0 (null: already there); ring `cur` (0-based) lights at `on` seconds */
  function miniFrame(id, c, s0, cur, on) {
    const box = el(id); if (!box) return;
    box.style.opacity = s0 == null ? 1 : lin(c.local, s0, s0 + .3).toFixed(3);
    for (let i = 0; i < 10; i++) {
      const e = el(id + 'c' + i); if (!e) continue;
      if (s0 != null) e.setAttribute('opacity', (lin(c.local, s0 + i * .05, s0 + i * .05 + .25) * (i < cur ? 1 : .7)).toFixed(3));
      if (on != null && i === cur) { const q = lin(c.local, on, on + .35); e.setAttribute('stroke-width', (2.2 + 1.3 * q).toFixed(2)); e.setAttribute('opacity', (.7 + .3 * q).toFixed(3)); e.setAttribute('stroke-dasharray', q > .5 ? '' : '4 4'); }
    }
  }
  function miniFull(p, d) { return d.mini ? miniHtml(p + 'mm', 10, d.mini.lit, 150, `${d.mini.lit + (d.mini.on ? 1 : 0)} of 10`) : ''; }
  function miniFullFrame(B, p, d, c) {
    if (!d.mini) return;
    const on = d.mini.on && B.M && B.M[d.mini.on] ? B.M[d.mini.on].s : (d.mini.on ? .2 : null);
    miniFrame(p + 'mm', c, null, d.mini.lit, on);
    st(p + 'mm', { opacity: lin(c.local, 0, .35).toFixed(3) });
  }

  /* ---------- full graphics ---------- */
  function headHtml(p, d) { return `${miniFull(p, d)}<div class="gl-hd${d.mini ? ' mini' : ''}"><div class="gl-eb" id="${p}eb">${d.eyebrow}</div><div class="gl-h1" id="${p}h1">${d.h1}</div></div>`; }
  function headFrame(p, c) { up(p + 'eb', lin(c.local, 0, .35), 14); up(p + 'h1', lin(c.local, .1, .6), 22); if (c.data.mini) miniFullFrame(beats(c), p, c.data, c); }
  const RAD = i => 96 + i * 36;   // ring i (0 = L1 side) radius, 10 rings out to 488
  function orbitHtml(p, d) {
    let r = '';
    for (let i = 0; i < 10; i++) {
      const R = RAD(i), a = -Math.PI / 2 + i * (2 * Math.PI / 10) + .3;
      r += `<div class="r" id="${p}r${i}" style="width:${2 * R}px;height:${2 * R}px"></div><div class="q" id="${p}q${i}" style="left:${(Math.cos(a) * R).toFixed(0)}px;top:${(Math.sin(a) * R).toFixed(0)}px">?</div>`;
    }
    const tag = d.tag ? `<div class="gl-tag" id="${p}rd" style="left:${(Math.cos(2.3) * RAD(7)).toFixed(0)}px;top:${(Math.sin(2.3) * RAD(7)).toFixed(0)}px"><span class="t"><img src="${d.tag.src}" alt=""></span>${d.tag.text}</div>` : '';
    return `${headHtml(p, d)}<div class="gl-orb" id="${p}r">${r}<div class="gl-core core" id="${p}core">CPU</div>${tag}</div>
      <div class="gl-note" id="${p}fp" style="top:1352px">${d.note || ''}</div>`;
  }
  function orbitFrame(B, p, d, c) {
    headFrame(p, c);
    const r = B.at('r', .1, .3, 'enter', { len: 1.4 });
    pp(p + 'core', lin(c.local, .1, .5), .5);
    for (let i = 0; i < 10; i++) { const q = lin(c.local, r.s + i * .1, r.s + i * .1 + .4); st(p + 'r' + i, { opacity: q.toFixed(3), transform: `translate(-50%,-50%) scale(${(.85 + .15 * eo(q)).toFixed(3)})` }); }
    const q = B.at('q', .4, .5, 'pop');
    for (let i = 0; i < 10; i++) pp(p + 'q' + i, lin(c.local, q.s + i * .06, q.s + i * .06 + .3), .5);
    if (d.tag) {
      const t = B.p('rd', .55, .65, 'pop'), dim = B.p('bk', .7, .8, 'dim');
      pp(p + 'rd', t, .6); if (t > 0) { const e = el(p + 'rd'); e.style.opacity = String((cl(t * 2, 0, 1) * (1 - .55 * dim)).toFixed(3)); e.style.filter = `saturate(${(1 - dim).toFixed(2)})`; }
    }
    /* "fundamental part": every ring lights in a ripple out from the core */
    const f = B.at('fp', .85, .95, 'enter');
    for (let i = 0; i < 10; i++) {
      const l = lin(c.local, f.s + i * .07, f.s + i * .07 + .35), e = el(p + 'r' + i); if (!e) continue;
      e.style.borderStyle = l > .5 ? 'solid' : 'dashed'; e.style.borderColor = l > 0 ? `rgba(46,230,200,${(.35 + .65 * l).toFixed(2)})` : '';
      e.style.boxShadow = l > 0 ? `0 0 ${(30 * l).toFixed(0)}px rgba(46,230,200,${(.3 * l).toFixed(2)})` : '';
    }
    up(p + 'fp', f.p, 20);
    const h = c.hold > 0 ? c.hold : 0; st(p + 'core', { boxShadow: `0 0 ${(30 + 16 * Math.sin(h * 3)).toFixed(0)}px #2EE6C8` });
  }

  function ssdHtml(p, d) {
    const X = 90, Y = 600;
    const fl = [0, 1, 2, 3].map(i => `<div class="chip fl" id="${p}f${i}" style="left:${X + 80 + i * 190}px;top:${Y + 330}px;width:150px;height:200px">NAND<span class="fill" id="${p}ff${i}"></span></div>`).join('');
    const blk = [0, 1, 2, 3, 4, 5].map(i => `<div class="gl-blk" id="${p}b${i}"></div>`).join('');
    return `${headHtml(p, d)}<div class="gl-ssd"><div class="pcb" style="left:${X}px;top:${Y}px;width:900px;height:620px;opacity:1"></div>
      <div class="chip ctl" id="${p}ctl" style="left:${X + 80}px;top:${Y + 60}px;width:300px;height:200px">controller</div>
      <div class="chip buf" id="${p}buf" style="left:${X + 450}px;top:${Y + 60}px;width:370px;height:200px">fast memory<br><span style="font-size:28px;color:#9CC9C1">cache</span></div>
      ${fl}</div>${blk}
      <span class="gl-lbl" id="${p}blkt" style="left:${X + 90}px;top:${Y - 56}px">recently written · frequently read</span>
      ${d.tag2 ? `<span class="gl-atag" id="${p}at1" style="left:${X + 640}px;top:${Y + 548}px">${d.tag2}</span>` : ''}
      <span class="gl-lbl hot" id="${p}flt" style="left:${X + 80}px;top:${Y + 560}px">→ the actual flash storage</span>`;
  }
  function ssdFrame(B, p, d, c) {
    headFrame(p, c);
    const pcb = document.querySelector('#' + c.id + ' .pcb'); if (pcb) st(pcb, { opacity: lin(c.local, .1, .5).toFixed(3) });
    popIn(p + 'ctl', B.p('ctl', .2, .3, 'pop')); popIn(p + 'buf', B.p('buf', .35, .45, 'pop'));
    [0, 1, 2, 3].forEach(i => popIn(p + 'f' + i, lin(c.local, .2 + i * .08, .6 + i * .08)));
    const a = B.at('blk', .5, .6, 'enter'), f = B.at('fl', .75, .85, 'enter', { len: 1.2 });
    fade(p + 'blkt', a.p); fade(p + 'flt', f.p); popIn(p + 'at1', lin(c.local, .6, 1));
    const X = 90, Y = 600;
    for (let i = 0; i < 6; i++) {
      // arrive from above into the buffer, park in a 3x2 grid, then drop straight down into a flash chip
      const ia = lin(c.local, a.s + i * .15, a.s + i * .15 + .45), id = lin(c.local, f.s + i * .12, f.s + i * .12 + .5);
      const px = X + 490 + (i % 3) * 100, py = Y + 90 + Math.floor(i / 3) * 70;
      const tx = X + 130 + (i % 4) * 190, ty = Y + 420;
      const x = px + (tx - px) * eo(id), y = (py - 260 * (1 - eo(ia))) + (ty - py) * eo(id);
      st(p + 'b' + i, { left: x.toFixed(1) + 'px', top: y.toFixed(1) + 'px', opacity: (ia > 0 ? cl(ia * 3, 0, 1) * (1 - lin(id, .85, 1)) : 0).toFixed(3) });
    }
    [0, 1, 2, 3].forEach(i => st(p + 'ff' + i, { height: (lin(c.local, f.s + .4 + i * .12, f.s + 1 + i * .12) * (i < 2 ? 60 : 40)).toFixed(1) + 'px' }));
  }

  function dbHtml(p, d) {
    const logos = d.logos.map((l, i) => `<div class="gl-tag" id="${p}k${i + 1}" style="left:${215 + i * 300}px;top:560px"><span class="t"><img src="${l.src}" alt=""></span>${l.text}</div>`).join('');
    const pages = ['p.7', 'p.12', 'p.42'].map((t, i) => `<div class="chip" id="${p}pg${i}" style="position:absolute;left:${130 + i * 120}px;top:860px;width:96px;height:120px;border-radius:10px;background:#DFFCF6;border:3px solid #2EE6C8;font:700 28px GLM;color:#04211C;display:flex;align-items:center;justify-content:center;opacity:0">${t}</div>`).join('');
    return `${headHtml(p, d)}${logos}
      <div class="gl-panel" id="${p}ramp" style="left:90px;top:700px;width:440px;height:360px"></div>
      <span class="gl-lbl hot" id="${p}ramt" style="left:110px;top:720px">RAM · buffer pool</span>${pages}
      <div class="gl-panel" id="${p}ssdp" style="left:620px;top:1040px;width:340px;height:300px;border-color:#3A4A4E"></div>
      <span class="gl-lbl" id="${p}ssdt" style="left:650px;top:1060px">SSD · ≈ 10-100 µs</span>
      <span class="gl-atag" id="${p}at1" style="left:340px;top:1086px">the pantry · ≈ 100 ns</span><span class="gl-atag" id="${p}at2" style="left:700px;top:1330px">the warehouse</span>
      <div id="${p}disk" style="position:absolute;left:660px;top:1120px;width:260px;height:190px;opacity:0">${Array.from({ length: 12 }, (_, i) => `<i style="position:absolute;left:${(i % 6) * 42}px;top:${Math.floor(i / 6) * 90}px;width:34px;height:76px;border-radius:6px;background:#2B3438;border:2px solid #4A5A5E"></i>`).join('')}</div>
      <svg style="position:absolute;left:0;top:0;overflow:visible" width="1080" height="1920">
        <path id="${p}ssd" d="M500 1140 H612" stroke="#7D8B91" stroke-width="6" stroke-dasharray="14 10" fill="none" opacity="0"/>
        <path id="${p}ssdh" d="M612 1140 l-20 -12 v24z" fill="#7D8B91" opacity="0"/>
        <path id="${p}ram" d="M310 1260 V990" stroke="#2EE6C8" stroke-width="8" stroke-linecap="round" fill="none" pathLength="1" stroke-dasharray="1" stroke-dashoffset="1"/>
        <path id="${p}ramh" d="M310 990 l-14 24 h28z" fill="#2EE6C8" opacity="0"/></svg>
      <span class="gl-lbl" id="${p}qt" style="left:200px;top:1280px">query</span>
      <span class="gl-lbl hot" id="${p}okt" style="left:360px;top:1180px">served from RAM</span>`;
  }
  function dbFrame(B, p, d, c) {
    headFrame(p, c);
    d.logos.forEach((_, i) => pp(p + 'k' + (i + 1), B.p('k' + (i + 1), .1 + i * .1, .2 + i * .1, 'pop'), .6));
    const pnl = lin(c.local, .3, .8); popIn(p + 'at1', lin(c.local, .6, 1)); popIn(p + 'at2', lin(c.local, .7, 1.1)); fade(p + 'disk', pnl); fade(p + 'ramp', pnl); fade(p + 'ramt', pnl); fade(p + 'ssdp', pnl); fade(p + 'ssdt', pnl);
    const pg = B.at('pg', .4, .5, 'pop');
    for (let i = 0; i < 3; i++) pp(p + 'pg' + i, lin(c.local, pg.s + i * .12, pg.s + i * .12 + .35), .6);
    /* the trip to the SSD: drawn, then greyed out as the route not taken once the answer comes from RAM */
    const s = B.p('ssd', .6, .7, 'draw'), r = B.at('ram', .8, .9, 'draw', { len: .6 });
    const sOn = cl(s * 2, 0, 1) * (1 - .6 * eo(r.p));
    el(p + 'ssd') && el(p + 'ssd').setAttribute('opacity', sOn.toFixed(3)); el(p + 'ssdh') && el(p + 'ssdh').setAttribute('opacity', sOn.toFixed(3));
    st(p + 'ram', { strokeDashoffset: (1 - eo(r.p)).toFixed(3) }); el(p + 'ramh') && el(p + 'ramh').setAttribute('opacity', r.p >= .95 ? 1 : 0);
    fade(p + 'qt', lin(c.local, pg.s, pg.s + .4)); pp(p + 'okt', lin(c.local, r.e, r.e + .3), .7);
    const hot = el(p + 'pg1'); if (hot) hot.style.boxShadow = r.p >= .95 ? '0 0 30px rgba(46,230,200,.9)' : '';
  }

  /* code: the file comes from window.CODE (npm run check-code), never retyped here. Tokens are coloured by a small
     TS highlighter; the lines named in d.hl light up on c1 */
  const KW = /\b(import|from|export|function|const|return|async|await|type|if|throw|new)\b/g;
  function hiTs(line) {
    const esc = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');
    if (/^\s*\/\//.test(line)) return `<span class="tk-cm">${esc(line)}</span>`;
    return line.split(/("[^"]*")/).map((part, i) => i % 2 ? `<span class="tk-s">${esc(part)}</span>`
      : esc(part).replace(KW, '<span class="tk-c">$1</span>').replace(/\b(useQuery|fetch|getTodos|getItems|json)\b/g, '<span class="tk-f">$1</span>')
        .replace(/\b(Todo|Item|Error|Promise|number|string)\b/g, '<span class="tk-t">$1</span>').replace(/\b(\d[\d_]*)\b/g, '<span class="tk-n">$1</span>')
        .replace(/\b(queryKey|queryFn|staleTime|next|revalidate|statusText|ok)\b/g, '<span class="tk-v">$1</span>')).join('');
  }
  function codeHtml(p, d) {
    const src = (window.CODE && window.CODE[d.file]) || [];
    const lines = Array.isArray(src) ? src : String(src).replace(/\n$/, '').split('\n');
    const T = d.type || [];
    const rows = lines.map((l, i) => `<div class="${(d.hl || []).includes(i + 1) ? 'hl' : ''}" id="${p}ln${i}" style="opacity:0"><span class="ln">${i + 1}</span>${T.includes(i + 1) ? `<span class="ty" id="${p}ty${i}"></span><i class="caret" id="${p}cr${i}"></i>` : hiTs(l)}</div>`).join('');
    d._lines = lines;
    const net = (d.net || []).map((r, i) => `<div class="nr" id="${p}nr${i}"><span class="s">${r.s}</span><span class="n">${r.n}</span>${r.ch ? `<span class="ch">${r.ch}</span>` : ''}<span class="tm">${r.t}</span></div>`).join('');
    return `${headHtml(p, d)}${d.tag ? `<div class="gl-tag" id="${p}lg" style="left:560px;top:252px"><span class="t"><img src="${d.tag.src}" alt=""></span>${d.tag.text}</div>` : ''}
      <div class="gl-vsc" id="${p}ed" style="top:${d.edTop || 420}px"><div class="bar"><i style="background:#FF5F57"></i><i style="background:#FEBC2E"></i><i style="background:#28C840"></i>
      <span class="tab"><img src="${d.fileIcon || ''}" alt="">${d.file}</span></div><pre${d.fs ? ` style="font-size:${d.fs}px"` : ''}>${rows}</pre></div>
      ${d.net ? `<div class="gl-net" id="${p}net" style="top:${d.netY || 1124}px"><div class="nh"><b>Network</b><span>Name</span><span>Status</span><span>Time</span></div>${net}</div>` : ''}`;
  }
  function codeFrame(B, p, d, c) {
    headFrame(p, c);
    pp(p + 'lg', B.p('lg', .1, .2, 'pop'), .6);
    up(p + 'ed', lin(c.local, .15, .6), 30);
    const n = document.querySelectorAll('#' + c.id + ' .gl-vsc pre > div').length;
    for (let i = 0; i < n; i++) fade(p + 'ln' + i, lin(c.local, .3 + i * .05, .5 + i * .05));
    /* typing (house rule: code types character by character): CPS characters a second from c1; the highlight follows */
    const T = d.type || [], CPS = 30, ty = B.at('c1', .4, .5, 'enter');
    let left = Math.max(0, (c.local - ty.s) * CPS);
    T.forEach(ln => {
      const i = ln - 1, src = d._lines[i] || '', k = cl(Math.floor(left), 0, src.length); left -= src.length;
      const e = el(p + 'ty' + i); if (e && e.dataset.k !== String(k)) { e.innerHTML = hiTs(src.slice(0, k)); e.dataset.k = String(k); }
      const typing = c.local >= ty.s && k < src.length && left + src.length >= 0;   // the caret sits on the line being typed
      st(p + 'cr' + i, { opacity: typing ? 1 : 0 });
    });
    /* a line still to be typed is not on screen yet, and the gutter numbers the rows that are (like a real editor) */
    let acc = Math.max(0, (c.local - ty.s) * CPS), num = 0;
    (d._lines || []).forEach((src, i) => {
      const row = el(p + 'ln' + i); if (!row) return;
      let shown = true;
      if (T.includes(i + 1)) { shown = c.local >= ty.s && acc > 0; acc -= src.length; }
      row.style.display = shown ? '' : 'none';
      if (shown) { num++; const g = row.querySelector('.ln'); if (g && g.textContent !== String(num)) g.textContent = String(num); }
    });
    const typedEnd = ty.s + T.reduce((a, ln) => a + (d._lines[ln - 1] || '').length, 0) / CPS;
    const h = lin(c.local, typedEnd, typedEnd + .4);
    document.querySelectorAll('#' + c.id + ' .gl-vsc .hl').forEach(e => { e.style.background = `rgba(46,230,200,${(.14 * h).toFixed(3)})`; e.style.boxShadow = `inset ${(4 * h).toFixed(1)}px 0 0 #2EE6C8`; });
    const nt = B.at('net', .6, .7, 'enter');
    up(p + 'net', lin(c.local, Math.max(.6, nt.s - 1.4), Math.max(1, nt.s - 1)), 20);
    (d.net || []).forEach((r, i) => { const a = i === 0 ? nt.s - 1 : nt.s + (i - 1) * .5; up(p + 'nr' + i, lin(c.local, a, a + .35), 12); });
  }


  /* ================= part 2 (ten-layers-of-caching-2, 2026-11-30): layers 6-10 ================= */
  Object.assign(IC, {
    server: '<rect x="4" y="3" width="16" height="7" rx="1.5"/><rect x="4" y="14" width="16" height="7" rx="1.5"/><circle cx="8" cy="6.5" r="1" fill="#04211C"/><circle cx="8" cy="17.5" r="1" fill="#04211C"/>',
    user: '<circle cx="12" cy="8" r="4"/><path d="M4 21c0-4.4 3.6-8 8-8s8 3.6 8 8"/>',
    doc: '<path d="M6 3h9l4 4v14H6z"/><path d="M15 3v4h4M9 12h6M9 16h6"/>',
    route: '<circle cx="6" cy="18" r="2.5"/><circle cx="18" cy="6" r="2.5"/><path d="M8 16 16 8"/>',
    pin: '<path d="M12 21s-6-6.2-6-11a6 6 0 0 1 12 0c0 4.8-6 11-6 11z"/><circle cx="12" cy="10" r="2.2"/>',
    phone: '<rect x="7" y="2" width="10" height="20" rx="2.5"/><path d="M11 18h2"/>',
    zap: '<path d="M13 2 4 14h7l-1 8 9-12h-7z"/>',
    skip: '<path d="M4 12a8 8 0 1 1 3 6.2"/><path d="M4 20v-5h5"/><path d="M8 8l8 8M16 8l-8 8"/>',
  });
  const tile = it => it.src ? `<img src="${it.src}" alt="">` : ic(it.icon);
  const ltag = (id, x, y, l) => `<div class="gl-tag${l.alt ? ' alt' : ''}" id="${id}" style="left:${x}px;top:${y}px"><span class="t"><img src="${l.src}" alt=""></span>${l.text}</div>`;
  const XS = n => n === 4 ? [165, 390, 615, 840] : n === 3 ? [200, 520, 830] : n === 2 ? [330, 750] : [540];
  /* a drawn arrow: a straight line that draws from its tail, the head shows once it arrives (house rule: arrows, straight) */
  function arw(id, x1, y1, x2, y2, c) {
    const a = Math.atan2(y2 - y1, x2 - x1), L = 22, W = 12, cs = Math.cos(a), sn = Math.sin(a);
    const ex = x2 - L * cs * .7, ey = y2 - L * sn * .7, f = n => n.toFixed(1);
    return `<path id="${id}" d="M${f(x1)} ${f(y1)} L${f(ex)} ${f(ey)}" stroke="${c || '#2EE6C8'}" stroke-width="7" stroke-linecap="round" fill="none" pathLength="1" stroke-dasharray="1" stroke-dashoffset="1" opacity="0"/>`
      + `<path id="${id}h" d="M${f(x2)} ${f(y2)} L${f(x2 - L * cs + W * sn)} ${f(y2 - L * sn - W * cs)} L${f(x2 - L * cs - W * sn)} ${f(y2 - L * sn + W * cs)}Z" fill="${c || '#2EE6C8'}" opacity="0"/>`;
  }
  /* q: 0..1 drawn; m: 0..1 muted (a route not taken stays drawn, dashed and grey) */
  function arwFrame(id, q, m) {
    const e = el(id), h = el(id + 'h'); if (!e) return;
    m = m || 0; const on = q > 0 ? 1 - .5 * m : 0;
    if (m > .5) { e.style.strokeDasharray = '.035 .025'; e.style.strokeDashoffset = '0'; e.style.stroke = '#5E7378'; if (h) h.style.fill = '#5E7378'; }
    else { e.style.strokeDasharray = '1'; e.style.strokeDashoffset = (1 - eo(q)).toFixed(3); e.style.stroke = ''; if (h) h.style.fill = ''; }
    e.style.opacity = on.toFixed(3); if (h) h.style.opacity = (q >= .95 ? on : 0).toFixed(3);
  }
  const svgL = inner => `<svg class="gl-svg" width="1080" height="1920" viewBox="0 0 1080 1920">${inner}</svg>`;
  const sta = (id, x, y, w, h, it, label) => `<div class="gl-sta" id="${id}" style="left:${x}px;top:${y}px;width:${w}px;height:${h}px"><span class="t" id="${id}t">${tile(it)}</span><b id="${id}l">${label}</b></div>`;
  const pill = (id, x, y, text, cls) => `<span class="gl-pill ${cls || ''}" id="${id}" style="left:${x}px;top:${y}px">${text}</span>`;
  function typeInto(id, s, t0, cps, t) { const n = cl(Math.floor((t - t0) * cps), 0, s.length); const e = el(id); if (e && e.dataset.k !== String(n)) { e.textContent = s.slice(0, n); e.dataset.k = String(n); } return t >= t0 && n < s.length; }

  /* layer 6: three app servers, one shared Redis.  beats k1 k2 (logos) one sh fast */
  function sharedHtml(p, d) {
    const logos = d.logos.map((l, i) => ltag(`${p}k${i + 1}`, (d.xs || XS(d.logos.length))[i], 500, l)).join('');
    const srv = [0, 1, 2].map(i => sta(`${p}sv${i}`, 60 + i * 315, 590, 250, 200, { icon: 'server' }, `App server ${i + 1}`)
      + pill(`${p}lc${i}`, 185 + i * 315, 812, i === 0 ? 'Own cache' : 'No copy', i === 0 ? 'hot cx' : 'mute cx')).join('');
    const keys = ['user:42', 'cart:42', 'page:/home'].map((k, i) => `<span class="gl-key" id="${p}ky${i}">${k}</span>`).join('');
    const ar = [0, 1, 2].map(i => arw(`${p}a${i}`, 185 + i * 315, 872, 340 + i * 200, 952)).join('');   // from under the cache pills, never through them
    return `${headHtml(p, d)}${logos}${srv}
      <div class="gl-panel gl-rbox" id="${p}rb" style="left:240px;top:960px;width:600px;height:220px"><div class="rh"><span class="t"><img src="${d.logos[0].src}" alt=""></span>Redis · shared cache</div><div class="ks">${keys}</div></div>
      ${svgL(ar)}<div class="gl-note" id="${p}nt" style="top:1200px">one copy, every server</div>
      ${d.tag2 ? `<span class="gl-atag" id="${p}at1" style="left:540px;top:1258px">${d.tag2}</span>` : ''}`;
  }
  function sharedFrame(B, p, d, c) {
    headFrame(p, c);
    const fa = B.at('fast', .75, .85, 'pop');
    d.logos.forEach((l, i) => pp(p + 'k' + (i + 1), l.alt ? lin(c.local, fa.s + .2, fa.s + .55) : B.p('k' + (i + 1), .1 + i * .1, .2 + i * .1, 'pop'), .6));
    [0, 1, 2].forEach(i => popIn(p + 'sv' + i, lin(c.local, .25 + i * .12, .6 + i * .12)));
    const one = B.at('one', .3, .4, 'pop'), sh = B.at('sh', .5, .6, 'enter', { len: .6 });
    const gone = lin(c.local, sh.s, sh.s + .5);
    [0, 1, 2].forEach(i => { pp(p + 'lc' + i, lin(c.local, one.s + i * .12, one.s + .35 + i * .12), .6); const e = el(p + 'lc' + i); if (e && gone > 0) e.style.opacity = String((1 - .75 * gone).toFixed(3)); });
    const rq = eo(sh.p); st(p + 'rb', { opacity: cl(sh.p * 3, 0, 1).toFixed(3), transform: `translateY(${(-(1 - rq) * 180).toFixed(1)}px)` });
    [0, 1, 2].forEach(i => arwFrame(p + 'a' + i, lin(c.local, sh.s + .45 + i * .15, sh.s + .85 + i * .15)));
    const f = B.at('fast', .75, .85, 'pop');
    [0, 1, 2].forEach(i => pp(p + 'ky' + i, lin(c.local, Math.min(f.s, sh.s + .9) + i * .12, Math.min(f.s, sh.s + .9) + .35 + i * .12), .6));
    up(p + 'nt', lin(c.local, f.s, f.s + .4), 16); popIn(p + 'at1', lin(c.local, f.s + .3, f.s + .7));
  }

  /* layer 7: framework logos, the checked Next.js file (one line types), four things dropping into the framework cache.
     beats k1..k4 (logos) c1 (types + chip 1) p1 p2 p3 */
  function fwHtml(p, d) {
    const X = [165, 390, 615, 840];
    const logos = d.logos.map((l, i) => ltag(`${p}k${i + 1}`, X[i], 482, l)).join('')
      + (d.also || []).map((l, i) => ltag(`${p}al${i}`, X[i + 1], 546, Object.assign({ alt: true }, l))).join('')
      + (d.also ? `<span class="gl-lbl" id="${p}alt" style="left:60px;top:528px">also</span>` : '');
    const by = d.boxY || 1088, P = [[90, by + 58], [500, by + 58], [90, by + 142], [500, by + 142]];
    const chips = d.chips.map((it, i) => `<span class="gl-chip" id="${p}ch${i}" style="position:absolute;left:${P[i][0]}px;top:${P[i][1]}px"><span class="t">${ic(it.icon)}</span>${it.text}</span>`).join('');
    return `${codeHtml(p, d)}${logos}<div class="gl-panel" id="${p}cb" style="left:60px;top:${by}px;width:880px;height:${1320 - by}px"></div>
      <span class="gl-lbl" id="${p}cbt" style="left:90px;top:${by + 14}px">framework cache</span>${chips}`;
  }
  function fwFrame(B, p, d, c) {
    codeFrame(B, p, d, c);
    d.logos.forEach((_, i) => pp(p + 'k' + (i + 1), B.p('k' + (i + 1), .1 + i * .08, .2 + i * .08, 'pop'), .6));
    const c1 = B.at('c1', .4, .5, 'enter');
    const k4 = B.at('k' + d.logos.length, .3, .4, 'pop'); (d.also || []).forEach((_, i) => pp(p + 'al' + i, lin(c.local, k4.s + .5 + i * .15, k4.s + .85 + i * .15), .6)); fade(p + 'alt', lin(c.local, k4.s + .4, k4.s + .7));
    fade(p + 'cb', lin(c.local, c1.s - .4, c1.s)); fade(p + 'cbt', lin(c.local, c1.s - .4, c1.s));
    ['c1', 'p1', 'p2', 'p3'].forEach((k, i) => { const q = B.p(k, .45 + i * .1, .55 + i * .1, 'pop'); st(p + 'ch' + i, { opacity: cl(q * 2.2, 0, 1).toFixed(3), transform: `translateY(${(-(1 - eo(q)) * 70).toFixed(1)}px)` }); });
  }

  /* layer 8: the request lane twice (first request all the way, second answered at Nginx), a Terminal with curl.
     beats req ng ca hit un */
  const PX = [60, 390, 720], PW = 220;
  function laneHtml(p, r, y, d) {
    return sta(`${p}${r}0`, PX[0], y, PW, 150, { icon: 'web' }, 'Browser') + sta(`${p}${r}1`, PX[1], y, PW, 150, { src: d.nginx }, 'Nginx')
      + sta(`${p}${r}2`, PX[2], y, PW, 150, { icon: 'server' }, 'Your app');
  }
  function proxyHtml(p, d) {
    const yA = 505, yB = 725, gx = [[280, 390], [610, 720]];
    let ar = '';
    [['A', yA], ['B', yB]].forEach(([r, y]) => {
      ar += arw(`${p}${r}q0`, gx[0][0] + 8, y + 55, gx[0][1] - 8, y + 55) + arw(`${p}${r}q1`, gx[1][0] + 8, y + 55, gx[1][1] - 8, y + 55);
      ar += arw(`${p}${r}s1`, gx[1][1] - 8, y + 100, gx[1][0] + 8, y + 100) + arw(`${p}${r}s0`, gx[0][1] - 8, y + 100, gx[0][0] + 8, y + 100);
    });
    const cmd = 'curl -sI https://shop.dev/ | grep X-Cache';
    d._cmd = cmd;
    const ln = (i, inner) => `<div id="${p}tl${i}" style="opacity:0">${inner}</div>`;
    return `${headHtml(p, d)}
      <span class="gl-lbl" id="${p}lA" style="left:60px;top:468px">1st request</span>${laneHtml(p, 'A', yA, d)}
      ${pill(p + 'cached', 500, 668, 'Response cached', 'hot cx')}
      <span class="gl-lbl" id="${p}lB" style="left:60px;top:688px">2nd request</span>${laneHtml(p, 'B', yB, d)}
      ${pill(p + 'hitp', 500, 888, 'HIT · answered here', 'hot cx')}${pill(p + 'unp', 830, 888, 'Not touched', 'mute cx')}
      ${svgL(ar)}
      <div class="gl-term" id="${p}term" style="top:966px"><div class="tb"><i style="background:#FF5F57"></i><i style="background:#FEBC2E"></i><i style="background:#28C840"></i><span>${d.user || 'mia'} — zsh — 80×24</span></div>
        <div class="tx">${ln(0, `<span class="pr">${d.user || 'mia'}@MacBook-Pro ~ %</span> <span id="${p}c0"></span><i class="caret" id="${p}k0"></i>`)}${ln(1, 'X-Cache-Status: <b class="miss">MISS</b>')}${ln(2, `<span class="pr">${d.user || 'mia'}@MacBook-Pro ~ %</span> <span id="${p}c1"></span><i class="caret" id="${p}k1"></i>`)}${ln(3, 'X-Cache-Status: <b class="hit">HIT</b>')}</div></div>
      ${(d.also || []).map((l, i) => ltag(`${p}al${i}`, 300 + i * 220, 1252, Object.assign({ alt: true }, l))).join('')}${d.also ? `<span class="gl-lbl" id="${p}alt" style="left:60px;top:1234px">also</span>` : ''}
      ${d.tag2 ? `<span class="gl-atag" id="${p}at1" style="left:${d.also ? 720 : 540}px;top:${d.also ? 1226 : 1262}px">${d.tag2}</span>` : ''}`;
  }
  function proxyFrame(B, p, d, c) {
    headFrame(p, c);
    const req = B.at('req', .05, .15, 'enter'), ng = B.at('ng', .3, .4, 'pop'), ca = B.at('ca', .45, .55, 'pop'), hit = B.at('hit', .65, .75, 'pop'), un = B.at('un', .8, .9, 'pop');
    const t = c.local, L = (a, b) => lin(t, a, b);
    fade(p + 'lA', L(.1, .4)); [0, 1, 2].forEach(i => popIn(p + 'A' + i, L(.15 + i * .1, .5 + i * .1)));
    /* the station names Nginx on its word: "Proxy" until then */
    const named = t >= ng.s; ['A1', 'B1'].forEach(k => { txt(p + k + 'l', named ? 'Nginx' : 'Proxy'); const ti = el(p + k + 't'); if (ti) ti.style.opacity = named ? 1 : .25; });
    if (named) pp(p + 'A1t', L(ng.s, ng.s + .35), .6);
    arwFrame(p + 'Aq0', L(req.s, req.s + .4)); arwFrame(p + 'Aq1', L(req.s + .5, req.s + .9));
    arwFrame(p + 'As1', L(ca.s - .6, ca.s - .2)); pp(p + 'cached', L(ca.s, ca.s + .35), .6); arwFrame(p + 'As0', L(ca.s + .2, ca.s + .6));
    const b0 = hit.s - 1.1; fade(p + 'lB', L(b0, b0 + .3)); [0, 1, 2].forEach(i => popIn(p + 'B' + i, L(b0 + i * .08, b0 + .35 + i * .08)));
    arwFrame(p + 'Bq0', L(hit.s - .6, hit.s - .2)); arwFrame(p + 'Bq1', L(hit.s - .3, hit.s), 1);   // the hop to the app: drawn, never taken
    pp(p + 'hitp', L(hit.s, hit.s + .35), .6); arwFrame(p + 'Bs0', L(hit.s + .25, hit.s + .65));
    const dim = L(un.s, un.s + .4), ab = el(p + 'B2'); if (ab && dim > 0) { ab.style.opacity = String((1 - .6 * dim).toFixed(3)); ab.style.filter = `saturate(${(1 - dim).toFixed(2)})`; }
    pp(p + 'unp', L(un.s, un.s + .35), .6);
    /* the Terminal: the first curl types as the request leaves, its MISS lands with the cache, the second types before the HIT */
    up(p + 'term', L(.3, .7), 20);
    const t0 = req.s + .2, t1 = hit.s - 1.2;
    fade(p + 'tl0', t >= t0 - .2 ? 1 : 0); st(p + 'k0', { opacity: typeInto(p + 'c0', d._cmd, t0, 45, t) ? 1 : 0 });
    fade(p + 'tl1', L(ca.s, ca.s + .2));
    fade(p + 'tl2', t >= t1 - .2 ? 1 : 0); st(p + 'k1', { opacity: typeInto(p + 'c1', d._cmd, t1, 45, t) ? 1 : 0 });
    fade(p + 'tl3', L(hit.s, hit.s + .2));
    popIn(p + 'at1', L(un.s + .2, un.s + .6));
    (d.also || []).forEach((_, i) => pp(p + 'al' + i, L(un.s + .5 + i * .15, un.s + .85 + i * .15), .6)); fade(p + 'alt', L(un.s + .4, un.s + .7));
    (window.GL_TYPED = window.GL_TYPED || {})[c.id] = [[t0, d._cmd.length / 45], [t1, d._cmd.length / 45]];
  }

  /* layer 9: the dotted world map, your server far away, edge servers near the viewers.  beats far dc near */
  const MAPX = 60, MAPY = 545, MAPW = 880;
  function wpt(lon, lat) { const W = window.WORLD || { w: 960, h: 357, lat0: 78, lat1: -56 }, k = MAPW / W.w; return [MAPX + (lon + 180) / 360 * W.w * k, MAPY + (W.lat0 - lat) / (W.lat0 - W.lat1) * W.h * k]; }
  function edgeHtml(p, d) {
    const W = window.WORLD || { w: 960, h: 357, dots: [] }, H = MAPW * W.h / W.w;
    const dots = W.dots.map(([x, y]) => `<circle cx="${x}" cy="${y}" r="4.4"/>`).join('');
    const [ox, oy] = wpt(d.origin[0], d.origin[1]);
    let ov = `<circle id="${p}og" cx="${ox.toFixed(1)}" cy="${oy.toFixed(1)}" r="14" fill="#FFB454" stroke="#04211C" stroke-width="4" opacity="0"/>`;
    d.edges.forEach((e, i) => { const [x, y] = wpt(e[0], e[1]); ov += `<circle id="${p}eg${i}" cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="11" fill="#2EE6C8" stroke="#04211C" stroke-width="3" opacity="0"/><circle id="${p}er${i}" cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="11" fill="none" stroke="#2EE6C8" stroke-width="3" opacity="0"/>`; });
    d.users.forEach((u, i) => {
      const [x, y] = wpt(u.at[0], u.at[1]), [ex, ey] = wpt(d.edges[u.edge][0], d.edges[u.edge][1]);
      ov += `<circle id="${p}us${i}" cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="9" fill="#FFFFFF" stroke="#04211C" stroke-width="3" opacity="0"/>`;
      const dx = ex - x, dy = ey - y, n = Math.hypot(dx, dy);
      ov += arw(`${p}na${i}`, x + dx / n * 12, y + dy / n * 12, ex - dx / n * 14, ey - dy / n * 14);
    });
    const u0 = d.users[d.far], [fx, fy] = wpt(u0.at[0], u0.at[1]), fdx = ox - fx, fdy = oy - fy, fn = Math.hypot(fdx, fdy);
    ov += arw(`${p}fa`, fx + fdx / fn * 12, fy + fdy / fn * 12, ox - fdx / fn * 18, oy - fdy / fn * 18, '#FFB454');
    const card = (id, icon, h, s, cls) => `<div class="gl-card ${cls}" id="${id}"><span class="t">${ic(icon)}</span><div><b>${h}</b><span>${s}</span></div></div>`;
    const cdns = d.cdns || [{ src: d.cf, text: 'Cloudflare' }];
    return `${headHtml(p, d)}${cdns.map((l, i) => ltag(i ? `${p}cd${i}` : `${p}cf`, (d.xs || XS(cdns.length))[i], 482, l)).join('')}
      <svg class="gl-map" id="${p}map" style="left:${MAPX}px;top:${MAPY}px" width="${MAPW}" height="${H.toFixed(0)}" viewBox="0 0 ${W.w} ${W.h}">${dots}</svg>
      ${svgL(ov)}${pill(p + 'ogt', ox, oy - 62, 'Your server', 'warn cx')}
      ${d.tag2 ? `<span class="gl-atag" id="${p}at1" style="left:715px;top:880px">${d.tag2}</span>` : ''}
      <div style="position:absolute;left:60px;top:962px;width:880px">${card(p + 'c1', 'route', 'Without a CDN', 'every request travels to your server', 'warn')}${card(p + 'c2', 'pin', 'With a CDN', 'answered by the edge nearest you', 'hot')}</div>`;
  }
  function edgeFrame(B, p, d, c) {
    headFrame(p, c);
    const t = c.local, L = (a, b) => lin(t, a, b);
    pp(p + 'cf', L(.2, .55), .6); fade(p + 'map', L(.1, .6));
    { const dc0 = B.at('dc', .5, .6, 'pop').s; (d.cdns || []).forEach((_, i) => { if (i) pp(p + 'cd' + i, L(dc0 + .2 + i * .15, dc0 + .55 + i * .15), .6); }); }
    st(p + 'og', { opacity: L(.4, .7).toFixed(3) }); const og = el(p + 'og'); if (og) og.setAttribute('opacity', L(.4, .7).toFixed(3));
    pp(p + 'ogt', L(.5, .85), .6);
    const far = B.at('far', .2, .3, 'draw', { len: .9 }), dc = B.at('dc', .5, .6, 'pop'), near = B.at('near', .7, .8, 'draw');
    const fu = el(p + 'us' + d.far); if (fu) fu.setAttribute('opacity', L(far.s - .3, far.s).toFixed(3));
    arwFrame(p + 'fa', far.p, L(dc.s, dc.s + .4) > .5 ? 1 : 0);
    up(p + 'c1', L(far.s, far.s + .4), 16);
    const c1 = el(p + 'c1'); if (c1 && t > near.s) c1.style.opacity = String((1 - .5 * L(near.s, near.s + .4)).toFixed(3));
    d.edges.forEach((_, i) => {
      const q = L(dc.s + i * .14, dc.s + .3 + i * .14), e = el(p + 'eg' + i), r = el(p + 'er' + i);
      if (e) e.setAttribute('opacity', cl(q * 2, 0, 1).toFixed(3));
      if (r) { const k = q > 0 ? ((t - dc.s - i * .14) % 1.6) / 1.6 : 0; r.setAttribute('r', (11 + 26 * k).toFixed(1)); r.setAttribute('opacity', (q > 0 ? .8 * (1 - k) : 0).toFixed(3)); }
    });
    d.users.forEach((_, i) => { if (i === d.far) return; const u = el(p + 'us' + i); if (u) u.setAttribute('opacity', L(near.s - .3 + i * .1, near.s + i * .1).toFixed(3)); });
    d.users.forEach((_, i) => arwFrame(p + 'na' + i, L(near.s + i * .15, near.s + .4 + i * .15)));
    up(p + 'c2', L(near.s, near.s + .4), 16); popIn(p + 'at1', L(near.s + .4, near.s + .8));
  }

  /* layer 10a: Chrome with DevTools' Network panel, rebuilt.  beats k1 k2 k3 (rows) sw web st fc */
  function devHtml(p, d) {
    const rows = d.rows.map((r, i) => `<div class="r" id="${p}k${i + 1}"><span class="n"><i class="fi ${r.cls}"></i>${r.name}</span><span class="ty">${r.type}</span><span class="sz" id="${p}sz${i}">${r.size}</span><span class="tm">${r.time}</span></div>`).join('');
    const svg = (dd, w) => `<svg viewBox="0 0 24 24" width="${w || 22}" height="${w || 22}" fill="none" stroke="#C4C7C5" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${dd}</svg>`;
    return `${headHtml(p, d)}<div class="gl-chr" id="${p}chr" style="top:470px">
      <div class="tabs"><span class="tab"><i class="fav"></i>${d.tabTitle}<b>✕</b></span><span class="plus">+</span></div>
      <div class="tool">${svg('<path d="M19 12H5M11 6l-6 6 6 6"/>')}${svg('<path d="M5 12h14M13 6l6 6-6 6"/>')}<span id="${p}rl" style="display:inline-flex">${svg('<path d="M20 12a8 8 0 1 1-2.3-5.6M20 4v5h-5"/>')}</span>
        <div class="omni">${svg('<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>', 18)}<span id="${p}url"></span><i class="caret" id="${p}uc"></i></div></div>
      <div class="page"><div class="ph"><b>shop<em>.dev</em></b><span>New</span><span>Men</span><span>Women</span></div>
        <div class="hero"><img src="${d.hero}" alt=""><div><span class="kk">Spring sale</span><b>Runner 2</b><span class="pr">$120</span></div>
          <span class="gl-pill warn si" id="${p}stp">Stale image</span><span class="gl-pill warn sd" id="${p}std">Stale data</span></div></div>
      <div class="dt"><div class="dtt"><span>Elements</span><span>Console</span><span>Sources</span><span class="on">Network</span></div>
        <div class="dth"><span class="n">Name</span><span class="ty">Type</span><span class="sz">Size</span><span class="tm">Time</span></div>${rows}
        <div class="dtf" id="${p}ft">3 requests · 0 B transferred · <b>served from cache</b></div></div></div>
      ${d.tag2 ? `<span class="gl-atag" id="${p}at1" style="left:540px;top:1262px">${d.tag2}</span>` : ''}`;
  }
  function devFrame(B, p, d, c) {
    headFrame(p, c);
    const t = c.local, L = (a, b) => lin(t, a, b);
    up(p + 'chr', L(.1, .5), 26);
    d.rows.forEach((_, i) => up(p + 'k' + (i + 1), B.p('k' + (i + 1), .1 + i * .08, .2 + i * .08), 10));
    const sw = B.at('sw', .3, .4, 'pop'), web = B.at('web', .4, .5, 'enter'), stl = B.at('st', .55, .65, 'pop'), fc = B.at('fc', .8, .9, 'pop');
    /* the address types on "visit a website", the page reloads */
    const ty = typeInto(p + 'url', d.url, web.s, 22, t) || false; st(p + 'uc', { opacity: ty ? 1 : 0 });
    if (t < web.s) txt(p + 'url', d.url);   // the page was open before the reload
    const rl = el(p + 'rl'); if (rl) rl.style.transform = `rotate(${(360 * eo(L(sw.s, sw.s + .6))).toFixed(1)}deg)`;
    pp(p + 'stp', L(stl.s, stl.s + .35), .6); pp(p + 'std', L(stl.s + .25, stl.s + .6), .6);
    const hl = L(fc.s, fc.s + .35);
    d.rows.forEach((_, i) => { const e = el(p + 'sz' + i); if (e) { e.style.color = hl > .5 ? '#04211C' : ''; e.style.background = hl > .5 ? 'var(--gt)' : ''; } });
    up(p + 'ft', hl, 8); popIn(p + 'at1', L(fc.s + .3, fc.s + .7));
    (window.GL_TYPED = window.GL_TYPED || {})[c.id] = [[web.s, d.url.length / 22]];
  }

  /* layer 10b: the DNS cache answers, the resolver is never asked.  beats dn ip no */
  function dnsHtml(p, d) {
    const rows = d.rows.map((r, i) => `<div class="r${i === 0 ? ' hot' : ''}" id="${p}r${i}"><span class="n">${r[0]}</span><span class="a">${r[1]}</span><span class="tt" id="${p}tt${i}">${r[2]} s</span></div>`).join('');
    const ar = arw(`${p}a0`, 288, 1085, 382, 1085) + arw(`${p}a1`, 618, 1085, 712, 1085);
    return `${headHtml(p, d)}<div class="gl-dq" id="${p}dq" style="top:470px">${d.q} → <span id="${p}dqa">?</span></div>
      <div class="gl-dns" id="${p}tb" style="top:580px"><div class="th"><b>DNS cache</b><span>on your computer</span></div>
        <div class="hd"><span class="n">Name</span><span class="a">Address</span><span class="tt">TTL</span></div>${rows}</div>
      ${sta(p + 's0', 60, 1010, 220, 150, { icon: 'web' }, 'Browser')}${sta(p + 's1', 390, 1010, 220, 150, { icon: 'zap' }, 'DNS cache')}${sta(p + 's2', 720, 1010, 220, 150, { icon: 'route' }, 'DNS resolver')}
      ${svgL(ar)}${pill(p + 'np', 795, 1180, 'Not asked again', 'mute cx')}${pill(p + 'ok', 500, 1180, 'Answered here', 'hot cx')}`;
  }
  function dnsFrame(B, p, d, c) {
    headFrame(p, c);
    const t = c.local, L = (a, b) => lin(t, a, b);
    const dn = B.at('dn', .05, .15, 'pop'), ip = B.at('ip', .4, .5, 'pop'), no = B.at('no', .7, .8, 'pop');
    pp(p + 'dq', L(Math.min(dn.s, .4), Math.min(dn.s, .4) + .35), .7);
    txt(p + 'dqa', t >= ip.s ? d.rows[0][1] : '?'); const qa = el(p + 'dqa'); if (qa) qa.style.color = t >= ip.s ? 'var(--gt)' : '';
    up(p + 'tb', L(.3, .7), 20); d.rows.forEach((_, i) => up(p + 'r' + i, L(.45 + i * .1, .75 + i * .1), 10));
    d.rows.forEach((r, i) => txt(p + 'tt' + i, Math.max(0, r[2] - Math.floor(t)) + ' s'));   // the TTL counts down
    const r0 = el(p + 'r0'); if (r0) r0.style.boxShadow = t >= ip.s ? 'inset 0 0 0 3px #2EE6C8' : '';
    [0, 1, 2].forEach(i => popIn(p + 's' + i, L(dn.s + .2 + i * .1, dn.s + .55 + i * .1)));
    arwFrame(p + 'a0', L(ip.s, ip.s + .4)); pp(p + 'ok', L(ip.s + .3, ip.s + .65), .6);
    arwFrame(p + 'a1', L(no.s - .2, no.s + .2), 1); pp(p + 'np', L(no.s, no.s + .35), .6);
    const rs = el(p + 's2'); if (rs && t > no.s) { rs.style.opacity = String((1 - .55 * L(no.s, no.s + .4)).toFixed(3)); rs.style.filter = 'saturate(0)'; }
  }

  /* the whole stack: part 1's orbit, each term he lists flashed big, then landing on its ring.  beats st k1..k10 */
  const RAD2 = i => 90 + i * 25;
  function stackHtml(p, d) {
    let r = '';
    d.terms.forEach((tm, i) => {
      const R = RAD2(i), a = -Math.PI / 2 + i * (2 * Math.PI / 10) + .3;
      r += `<div class="r" id="${p}r${i}" style="width:${2 * R}px;height:${2 * R}px"></div><div class="q" id="${p}q${i}" style="left:${(Math.cos(a) * R).toFixed(0)}px;top:${(Math.sin(a) * R).toFixed(0)}px"><span id="${p}qt${i}">?</span></div>`;
    });
    const fl = d.terms.map((tm, i) => `<div class="gl-flash" id="${p}fl${i}">${tm.big}</div>`).join('');
    return `${headHtml(p, d)}${fl}<div class="gl-orb" id="${p}r" style="top:${d.cy || 860}px">${r}<div class="gl-core core sm2" id="${p}core">CPU</div></div>`;
  }
  function stackFrame(B, p, d, c) {
    headFrame(p, c);
    const t = c.local, s0 = B.at('st', .02, .1, 'enter').s;
    pp(p + 'core', lin(t, .05, .4), .5);
    const at = d.terms.map((_, i) => B.at('k' + (i + 1), .15 + i * .07, .2 + i * .07, 'pop').s);
    d.terms.forEach((tm, i) => {
      const q = lin(t, .05 + i * .04, .35 + i * .04);
      st(p + 'r' + i, { opacity: q.toFixed(3), transform: `translate(-50%,-50%) scale(${(.85 + .15 * eo(q)).toFixed(3)})` });
      const lit = lin(t, at[i] + .12, at[i] + .4), e = el(p + 'r' + i);
      if (e) { e.style.borderStyle = lit > .5 ? 'solid' : 'dashed'; e.style.borderColor = lit > 0 ? `rgba(46,230,200,${(.35 + .65 * lit).toFixed(2)})` : ''; e.style.boxShadow = lit > 0 ? `0 0 ${(24 * lit).toFixed(0)}px rgba(46,230,200,${(.3 * lit).toFixed(2)})` : ''; }
      pp(p + 'q' + i, lin(t, Math.min(s0, .3) + i * .05, Math.min(s0, .3) + .3 + i * .05), .5);
      txt(p + 'qt' + i, t >= at[i] + .12 ? tm.t : '?'); const qe = el(p + 'q' + i); if (qe) qe.classList.toggle('on', t >= at[i] + .12);
      /* the flash: big and bold the moment it is said, until the next term (counted terms shown big) */
      const end = i + 1 < at.length ? at[i + 1] : at[i] + 1.4, f = el(p + 'fl' + i);
      if (f) { const on = t >= at[i] && t < end; const k = eo(lin(t, at[i], at[i] + .18)); f.style.opacity = on ? '1' : '0'; f.style.transform = `translateX(-50%) scale(${(1.25 - .25 * k).toFixed(3)})`; }
    });
    const h = c.hold > 0 ? c.hold : 0; st(p + 'core', { boxShadow: `0 0 ${(30 + 16 * Math.sin(h * 3)).toFixed(0)}px #2EE6C8` });
  }

  const K = { over: [overHtml, overFrame], orbit: [orbitHtml, orbitFrame], ssd: [ssdHtml, ssdFrame], db: [dbHtml, dbFrame], code: [codeHtml, codeFrame],
    shared: [sharedHtml, sharedFrame], fw: [fwHtml, fwFrame], proxy: [proxyHtml, proxyFrame], edge: [edgeHtml, edgeFrame], devtools: [devHtml, devFrame], dns: [dnsHtml, dnsFrame], stack: [stackHtml, stackFrame] };
  defineTemplate('galley', {
    check: d => { req(d, ['kind', 'eyebrow', 'h1'], 'galley'); if (!K[d.kind]) throw new Error('galley: unknown kind ' + d.kind); },
    beats: d => {
      const b = d.body || {}, n = (b.items || d.logos || d.terms || d.rows || []).length;
      return ['n', 'bk', 'st', 'cl', 'l1', 'l2', 'l3', 'use', 'ins', 'dat', 'ram', 'os', 'fl', 'rm', 'fast', 'box', 'r', 'q', 'rd', 'fp',
        'ctl', 'buf', 'blk', 'pg', 'ssd', 'lg', 'c1', 'net',
        /* part 2 */ 'h1', 'one', 'sh', 'p1', 'p2', 'p3', 'req', 'ng', 'ca', 'hit', 'un', 'far', 'dc', 'near', 'sw', 'web', 'fc', 'dn', 'ip', 'no'].concat(seqN('k', Math.max(n, 1)));
    },
    html: (d, c) => {
      const p = c.p;
      const wm = d.kind === 'over' ? '' : `<div class="gl-wm">${[260, 420, 600, 800].map(r => `<i style="width:${2 * r}px;height:${2 * r}px"></i>`).join('')}</div>`;
      return wm + K[d.kind][0](p, d, c);
    },
    setup: (root, d) => { if (d.kind === 'over') root.classList.add('gl-over', 'xhold'); },
    frame: (t, c) => {
      const p = c.p, d = c.data, B = beats(c);
      K[d.kind][1](B, p, d, c);
      if (d.kind === 'over') ladFrame(B, p, d.lad, c);
      const wm = document.querySelector('#' + c.id + ' .gl-wm'); if (wm) wm.style.transform = `rotate(${(c.local * 2).toFixed(2)}deg)`;
    }
  });

  function isTransparentStage() { const s = document.getElementById('stage'); return !!(s && s.classList.contains('transparent')); }
  /* outro tease (review 3): layers still to come as "?" slots, the curiosity gap for part 2 */
  (window.SLIDE_FX = window.SLIDE_FX || []).push({
    beats: () => [],
    html: (d, c) => d.tease ? `<div class="gl-tease${d.tease.done ? ' done' : ''}" id="${c.p}tz" style="top:${d.tease.y}px">${Array.from({ length: d.tease.to - d.tease.from + 1 }, (_, i) => `<span id="${c.p}tz${i}"><b>${d.tease.from + i}</b>${d.tease.done ? '' : '?'}</span>`).join('')}</div>` : '',   // done: every slot filled (the series' last part)
    frame: c => { const d = c.data; if (!d.tease) return; for (let i = 0; i <= d.tease.to - d.tease.from; i++) pp(c.p + 'tz' + i, lin(c.local, .35 + i * .08, .65 + i * .08), .5); st(c.p + 'tz', { opacity: 1 }); },
  });
  (window.SLIDE_FX = window.SLIDE_FX || []).push({
    beats: () => [], html: () => '',
    frame: c => {
      if (!window.PROJECT || PROJECT.theme !== 'galley') return;
      const root = el(c.id); if (!root || root.classList.contains('gl-over')) return;
      const RV = PROJECT.reveals || [], T = c.T;
      root.classList.toggle('xhold', endsOnEdge(c));
      root.classList.remove('gl-plate', 'wiping'); root.style.translate = '';
      if (T == null || T === c.local || !isTransparentStage()) return;
      const w = RV.find(r => r.over && ((T >= r.at - (r.in || 0) && T < r.at) || (T >= r.to && T < r.to + (r.out || 0))));
      if (!w) return;
      const into = T < w.at;
      const k = eio2(cl(into ? (w.at - T) / (w.in || 1) : (T - w.to) / (w.out || 1), 0, 1));   // 1 = covers the frame
      root.classList.add('gl-plate', 'wiping');
      root.style.translate = ((into ? -1 : 1) * 1080 * (1 - k)).toFixed(1) + 'px 0px';
    },
  });
})();
