/* papertill: a navy cut-paper shop where every technical artefact prints on a thermal receipt (core/styles/papertill.css).
   Built for projects/sql-injection-xss: his pick of the look round (projects/sql-injection-xss-looks/renders/looks-v3, M1
   "Paper shop, printed tech", 2026-11-27, after liking papercraft (2) and till receipt (3) from round 2), motion "both, by
   content": paper pieces pop up, fold up from flat and drift in parallax; text, code and clues print line by line, tear off
   and get stamped. A theme ON slate (PROJECT.theme 'papertill', themeBase ['slate']): slate's engine, ON pushes, VS Code /
   Terminal / Chrome, arrows and the docked tracker (restyled as three receipts on pins) all apply; this file adds

   ---------- shop: the cut-paper Keystack shop (one drawing, states on beats)
     {k:'shop', x, y, w, h (keep w:h near 2.0: the drawing is 1640 x 820), b?,
      cust?: {b, out?}            the customer puppet walks in to the counter on b (and leaves on out)
      ask?: {b, text, until?}     the customer's speech bubble
      box?: {b, until?}           the keeper hands a parcel over the counter
      wig?: b                     the stockroom padlock wiggles (the door stays shut)
      door?: b                    the STAFF ONLY door swings open and the gold vault shows
      hood?: {b, out?}            the attacker (a hooded puppet with red eyes) steps up to the door with a key
      api?: 'API' | false, sign?: 'STAFF ONLY'}
     Entrance: the four paper layers rise like a pop-up book (back first), then drift in parallax for as long as it shows.
   ---------- receipt: a thermal receipt printed out of a paper till
     {k:'receipt', x, y, w, b (printing starts), rows: [row], lpl? (.22 s a line), till?: 'LABEL' | false,
      stamps?: [{b, text, x, y, rot?, cls?: 'r'|'b'|'g'|'dk'}] (x, y in the receipt's own px), tear?: {b, dx, dy, rot?, s?},
      pin?: true (a red pin at the top centre once torn)}   h is computed by SL.receipt.
     row: 'text' | {t: 'text', cls?: 'ctr b red big'} | {dots: [left, right]} | {hr: true} | {bar: seed} | {q: html, h} (a block,
     e.g. a query: classes kq-k keyword, kq-d data, kq-x payload turned instruction)
   ---------- paper: a cut-paper label or card that folds up from flat on its beat
     {k:'paper', x, y, html, w?, h?, cls?: 'cream'|'blue'|'red'|'gold'|'teal'|'ink' + ' cx' (x is the centre), axis?: 'X'|'Y'}
   ---------- stamp: a rubber stamp thunking down (overshoot + a short shake)   {k:'stamp', x, y, text, b, rot?, cls?: 'r'|'b'|'g'}
   ---------- ribbon: the paper "Clue N solved" ribbon unfolding, confetti falling   {k:'ribbon', x, y, w, h?, text, b, cls?}
   ---------- puppet: a stick puppet   {k:'puppet', x, y, who: 'cust'|'keeper'|'hood'|'waiter'|'emma'|'lucy'|'owner', b?,
      steps?: [[beat, dx], …] (slides to dx px, eased), bob?: true, flip?: true (faces left), tag?: 'Emma Clarke'} w 200 h 400
   ---------- login: the Keystack admin sign-in in Chrome, pinned on a paper mount
     {k:'login', x, y, w (≥ 640), b?, email?, pw?: {b, text, d? (s to type)}, click?: b, err?: {b, text}, ok?: {b, text},
      url?: 'keystack.dev/admin/login', mount?: true}   h is computed by SL.login
   ---------- the ground: the navy paper board (grain, a lighter paper sheet behind the content, paper scraps and receipt
   strips drifting in the margins at ~6%). */
(function () {
  if (!window.SL) throw new Error('papertill: core/templates/slate.js must load first');
  const ON = !!(window.PROJECT && PROJECT.theme === 'papertill');
  const U = SL.util, f1 = U.f1, cl = U.cl, eo = U.eo;
  const eio = x => { x = cl(x, 0, 1); return x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; };
  const bk = x => { x = cl(x, 0, 1); const c = 1.7; return 1 + (c + 1) * Math.pow(x - 1, 3) + c * Math.pow(x - 1, 2); };
  const HS = n => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
  const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  const SH = 'rgba(0,0,0,.34)';
  const LH = 40;

  /* builders (also when the theme is off, so a slide file loads anywhere) */
  const rowH = r => typeof r === 'object' && r.h ? r.h : (typeof r === 'object' && r.bar != null ? 64 : LH);
  const rcH = rows => 26 + rows.reduce((a, r) => a + rowH(r), 0) + 30;
  const TILL = 96;
  Object.assign(SL, {
    shop: (id, x, y, w, h, o) => Object.assign({ id, k: 'shop', x, y, w, h }, o),
    receipt: (id, x, y, w, rows, o) => { const it = Object.assign({ id, k: 'receipt', x, y, w, rows }, o); it.rh = rcH(rows); it.h = it.rh + (it.till === false ? 0 : TILL - 30); return it; },
    paper: (id, x, y, html, o) => Object.assign({ id, k: 'paper', x, y, html, z: 6 }, o),
    stamp2: (id, x, y, text, b, o) => Object.assign({ id, k: 'rstamp', x, y, text, b, z: 9 }, o),
    ribbon: (id, x, y, w, text, b, o) => Object.assign({ id, k: 'ribbon', x, y, w, h: 130, text, b, z: 9 }, o),
    puppet: (id, x, y, who, o) => Object.assign({ id, k: 'puppet', x, y, w: 200, h: 400, who }, o),
    login: (id, x, y, w, o) => Object.assign({ id, k: 'login', x, y, w, h: 540 + ((o && o.err) ? 56 : 0) }, o),
  });
  /* the kinds and SL.sqlHtml also register for a project that opts in with PROJECT.keepKinds ['papertill']
     (sql-injection-xss moved to glide on 2026-11-27: its slides not yet rebuilt keep building until Phase B replaces them;
     registering them for every slate theme broke another theme's same-named items). The ground below stays papertill's own. */
  if (!ON && !((window.PROJECT && PROJECT.keepKinds) || []).includes('papertill')) return;

  /* the beat clock (twilight's): seconds since a beat, -1 before, 99 on a poster */
  function clock(c, B, it) {
    const t = c.local;
    const atB = b => {
      if (b == null) return null;
      if (typeof b === 'number') return t - b;
      const v = B.at(b, .5, .6, 'enter', { focal: false });
      return v.beat || B.on ? t - v.s : (v.p >= 1 ? 99 : -1);
    };
    const ramp = (b, d = .45, ease = eo) => { const x = atB(b); return x == null ? 0 : ease(cl(x / d, 0, 1)); };
    const r0 = it.__pre ? { s: -99 } : U.enterAt(c, B, it, .6);
    const s0 = it.__pre ? -99 : (r0.beat || B.on ? r0.s : null);
    const since = s0 == null ? (r0.p >= 1 ? 99 : r0.p * 2) : t - s0;
    const T = c.T != null ? c.T : t;
    return { t, T, atB, ramp, since };
  }
  const beatsOf = (...xs) => xs.flat(3).filter(b => b && typeof b === 'string');
  /* a fold in 3D only while it moves: a settled piece is flat (a perspective layer that stays on screen made headless Chrome
     paint whole frames white/black next to the large shop drawing) */
  const fold = (k, axis, from) => Math.abs(1 - k) < .002 ? 'none' : `perspective(900px) rotate${axis || 'X'}(${f1((from == null ? 90 : from) * (1 - k))}deg)`;
  /* a rubber stamp landing: scale 1.7 → 1 with a short shake */
  function thunk(e, x, rot) {
    if (x == null || x < 0) { e.style.visibility = 'hidden'; return; }
    const k = x / .28; e.style.visibility = 'visible';
    const s = 1 + .7 * (1 - eo(cl(k, 0, 1))), sh = k > 1 && k < 1.6 ? Math.sin(k * 40) * 3 * (1.6 - k) : 0;
    e.style.transform = `translate(${f1(sh)}px,0) scale(${s.toFixed(3)}) rotate(${rot || 0}deg)`; e.style.opacity = cl(k * 3, 0, 1).toFixed(3);
  }

  /* ================================ shop ================================ */
  const P = { wall: '#1E2A52', win: '#2D3C6E', winIn: '#0E1430', moon: '#F4ECDC', back: '#4A1C28', shelf: '#B98552', kb: '#2B3557', key: '#EFE6D2',
    head: '#E36B5A', keepBody: '#3B6CF0', skin: '#C98A5A', hair: '#3B2A1E', counter: '#2F6FD6', counterTop: '#5D93F0', door: '#7C2B3B',
    sign: '#D9473C', gold: '#E9B949', floor: '#121933', cust: '#2EC4B6', stick: '#B98552', hood: '#2B2F3F' };
  const pp = (el, fill, d = 8) => `<g transform="translate(${d} ${Math.round(d * 1.3)})" fill="${SH}">${el}</g><g fill="${fill}">${el}</g>`;
  const R = (x, y, w, h, r = 6) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}"/>`;
  function shopSvg(it) {
    const kb = x => pp(R(x, 262, 130, 34, 5), P.kb, 6) + Array.from({ length: 10 }, (_, i) => `<rect x="${x + 10 + i * 12}" y="270" width="7" height="6" rx="1.5" fill="${P.key}"/><rect x="${x + 10 + i * 12}" y="282" width="7" height="6" rx="1.5" fill="${P.key}"/>`).join('');
    const headset = x => `<path d="M${x} 430c0-60 90-60 90 0" fill="none" stroke="${SH}" stroke-width="14" transform="translate(6 8)"/><path d="M${x} 430c0-60 90-60 90 0" fill="none" stroke="${P.head}" stroke-width="14"/>` + pp(R(x - 12, 412, 26, 40, 8), P.head, 6) + pp(R(x + 76, 412, 26, 40, 8), P.head, 6);
    const ask = it.ask ? `<g class="pt-ask"><g transform="translate(330 300)">${pp(`<rect x="0" y="0" width="${Math.max(260, it.ask.text.length * 21 + 60)}" height="82" rx="20"/><path d="M40 78l-10 40l50-40z"/>`, '#F4ECDC', 6)}<text x="30" y="54" class="pt-askt">${esc(it.ask.text)}</text></g></g>` : '';
    return `<svg class="pt-shop" viewBox="80 130 1640 820" preserveAspectRatio="xMidYMid meet">
  <g class="L0">${pp(`<path d="M40 100H1760V830H40Z"/>`, P.wall, 0)}
    ${pp(R(1180, 150, 240, 180, 8), P.win, 8)}${pp(R(1196, 166, 208, 148, 4), P.winIn, 0)}${pp(`<circle cx="1350" cy="214" r="30"/>`, P.moon, 5)}
    ${pp(`<path d="M1420 380h240v450h-240z"/>`, P.back, 10)}</g>
  <g class="L1">${pp(R(130, 300, 600, 22, 4), P.shelf, 8)}${pp(R(130, 470, 600, 22, 4), P.shelf, 8)}${kb(150)}${kb(310)}${kb(470)}${headset(200)}${headset(420)}</g>
  <g class="KP">${pp(`<path d="M860 600c0-110 180-110 180 0z"/>`, P.keepBody, 8)}${pp(`<circle cx="950" cy="460" r="58"/>`, P.skin, 8)}${pp(`<path d="M890 440c0-66 120-66 120 0z"/>`, P.hair, 0)}<circle cx="930" cy="470" r="6" fill="#1B1B1B"/><circle cx="970" cy="470" r="6" fill="#1B1B1B"/>
    <g class="pt-box" opacity="0">${pp(R(700, 470, 120, 84, 6), P.shelf, 7)}<rect x="700" y="500" width="120" height="12" fill="${P.key}"/></g></g>
  <g class="L2">${pp(R(640, 560, 580, 270, 10), P.counter, 12)}${pp(R(630, 548, 600, 36, 8), P.counterTop, 8)}
    ${it.api === false ? '' : `<text x="930" y="740" class="pt-api">${esc(it.api || 'API')}</text>`}
    <g class="pt-vault" opacity="0">${pp(R(1470, 610, 140, 120, 14), P.gold, 8)}<circle cx="1540" cy="670" r="26" fill="#B98A2A"/></g>
    <g class="pt-door">${pp(`<path d="M1432 392h216v438h-216z"/>`, P.door, 0)}<rect x="1452" y="440" width="176" height="80" rx="8" fill="${P.sign}"/>
      <text x="1540" y="474" class="pt-sign">${esc((it.sign || 'STAFF ONLY').split(' ')[0])}</text><text x="1540" y="506" class="pt-sign">${esc((it.sign || 'STAFF ONLY').split(' ').slice(1).join(' '))}</text>
      <circle cx="1620" cy="640" r="10" fill="${P.gold}"/></g>
    <g class="pt-lock">${pp(`<path d="M1560 600a26 26 0 0 1 52 0v20h-12v-20a14 14 0 0 0-28 0v20h-12z"/>`, P.gold, 4)}${pp(R(1548, 618, 76, 60, 8), P.gold, 5)}</g>
    ${pp(R(40, 830, 1720, 140, 0), P.floor, 0)}</g>
  <g class="L3"><g class="pt-cust"><rect x="226" y="700" width="10" height="320" fill="${P.stick}"/>
    ${pp(`<path d="M150 760c0-130 160-130 160 0z"/>`, P.cust, 8)}${pp(`<circle cx="230" cy="560" r="62"/>`, P.skin, 8)}${pp(`<path d="M168 540c0-80 124-80 124 0z"/>`, P.hair, 0)}<circle cx="210" cy="568" r="6" fill="#1B1B1B"/><circle cx="252" cy="568" r="6" fill="#1B1B1B"/></g>
    <g class="pt-hood" opacity="0">${pp(`<path d="M1300 830c0-150 180-150 180 0z"/>`, P.hood, 8)}${pp(`<path d="M1318 650c0-100 144-100 144 0v40h-144z"/>`, P.hood, 6)}<path d="M1340 652c0-70 100-70 100 0v34h-100z" fill="#0B0C10"/><circle cx="1372" cy="664" r="6" fill="#FF5A4E"/><circle cx="1408" cy="664" r="6" fill="#FF5A4E"/>
      ${pp(`<circle cx="1270" cy="730" r="22"/><rect x="1210" y="724" width="60" height="12"/>`, P.gold, 5)}</g>${ask}</g>
</svg>`;
  }
  SL.kind('shop', {
    fx: 'none',
    beats: it => beatsOf(it.b, it.cust && [it.cust.b, it.cust.out], it.ask && [it.ask.b, it.ask.until], it.box && [it.box.b, it.box.until], it.wig, it.door, it.hood && [it.hood.b, it.hood.out]),
    html: it => shopSvg(it),
    frame: (c, B, it, e) => {
      const K = clock(c, B, it), $ = s => e.querySelector(s);
      const drift = Math.sin(K.T * .42) * 22;
      // pop-up rise: back layer first, each .12 s later, overshooting (bk)
      [['.L0', .25], ['.L1', .5], ['.KP', .75], ['.L2', 1], ['.L3', 1.35]].forEach(([s, z], i) => {
        const lift = (1 - bk(cl((K.since - i * .12) / .7, 0, 1))) * 420;
        $(s).setAttribute('transform', `translate(${f1(drift * z)} ${f1(lift * z)})`);
      });
      const cu = it.cust ? K.ramp(it.cust.b, 1.0) * (1 - (it.cust.out ? K.ramp(it.cust.out, .8) : 0)) : 1;
      const cx = it.cust ? (-420 + 420 * cu) : 0, bob = it.cust && cu > 0 && cu < 1 ? Math.sin(K.t * 7) * 6 : Math.sin(K.t * 2) * 2;
      $('.pt-cust').setAttribute('transform', `translate(${f1(cx)} ${f1(bob)})`); $('.pt-cust').setAttribute('opacity', it.cust && cu <= 0 ? 0 : 1);
      if (it.ask) { const a = K.atB(it.ask.b), u = it.ask.until ? K.atB(it.ask.until) : null; const g = $('.pt-ask'); const k = a == null ? 1 : cl(bk(cl(a / .45, 0, 1)), 0, 1.1);
        g.setAttribute('opacity', a != null && a < 0 || (u != null && u >= 0) ? 0 : 1); g.setAttribute('transform', `translate(330 400) scale(${k.toFixed(3)}) translate(-330 -400)`); }
      if (it.box) { const a = K.atB(it.box.b), u = it.box.until ? K.atB(it.box.until) : null, k = a == null ? 0 : eo(cl(a / .6, 0, 1));
        const g = $('.pt-box'); g.setAttribute('opacity', a != null && a >= 0 && !(u != null && u >= 0) ? 1 : 0); g.setAttribute('transform', `translate(${f1(-330 * k)} ${f1(60 * k)})`); }
      const wg = it.wig ? K.atB(it.wig) : null;
      const dr = it.door ? K.ramp(it.door, .6, eio) : 0;
      $('.pt-lock').setAttribute('transform', `rotate(${wg != null && wg > 0 && wg < .8 ? f1(Math.sin(wg * 40) * 6 * (1 - wg / .8)) : 0} 1586 640)`); $('.pt-lock').setAttribute('opacity', dr > 0 ? 0 : 1);
      $('.pt-door').setAttribute('transform', `translate(1432 0) scale(${(1 - 1.15 * dr).toFixed(3)} 1) translate(-1432 0)`);
      $('.pt-vault').setAttribute('opacity', dr > .3 ? 1 : 0);
      if (it.hood) { const k = K.ramp(it.hood.b, .6), o = it.hood.out ? K.ramp(it.hood.out, .5) : 0; $('.pt-hood').setAttribute('opacity', k > 0 && o < 1 ? (1 - o).toFixed(3) : 0); $('.pt-hood').setAttribute('transform', `translate(${f1(80 * (1 - k))} 0)`); }
      e.style.visibility = K.since < 0 && !it.__pre ? 'hidden' : '';
    },
  });

  /* ================================ receipt ================================ */
  const dots = (a, b) => `<span>${a}</span><span class="rc-ld"></span><span>${b}</span>`;
  const bars = (seed, w) => { let x = 0, s = ''; for (let i = 0; x < w; i++) { const bw = 2 + Math.floor(HS(seed + i) * 4) * 2; if (i % 2 === 0) s += `<i style="left:${x}px;width:${bw}px"></i>`; x += bw; } return `<div class="rc-bc" style="width:${w}px">${s}</div>`; };
  const zig = (w, h, s, top, bottom) => {
    const p = [];
    if (top) for (let x = 0; x <= w; x += s) p.push(`${x}px ${(x / s) % 2 ? s * .55 : 0}px`); else p.push('0 0', `${w}px 0`);
    if (bottom) for (let x = Math.floor(w / s) * s; x >= 0; x -= s) p.push(`${x}px ${h - ((x / s) % 2 ? s * .55 : 0)}px`); else p.push(`${w}px ${h}px`, `0 ${h}px`);
    return `polygon(${p.join(',')})`;
  };
  SL.kind('receipt', {
    fx: 'none',
    beats: it => beatsOf(it.b, (it.stamps || []).map(s => s.b), it.tear && it.tear.b),
    html: it => {
      let y = 26; const w = it.w;
      const body = it.rows.map(r => {
        const h = rowH(r); let inner, cls = '';
        if (typeof r === 'string') inner = esc(r);
        else if (r.dots) inner = dots(esc(r.dots[0]), esc(r.dots[1]));
        else if (r.hr) { inner = ''; cls = 'hr'; }
        else if (r.bar != null) { inner = bars(r.bar, Math.min(w - 120, 460)); cls = 'ctr'; }
        else if (r.q != null) { inner = r.q; cls = 'q'; }
        else inner = r.html != null ? r.html : esc(r.t || '');
        const out = `<div class="rc-ln ${cls} ${(typeof r === 'object' && r.cls) || ''}" style="top:${y}px;height:${h}px">${inner}</div>`;
        y += h; return out;
      }).join('');
      const H = it.rh;
      const st = (it.stamps || []).map((s, i) => `<div class="rc-stamp ${s.cls || 'r'}" data-s="${i}" style="left:${s.x}px;top:${s.y}px">${esc(s.text)}</div>`).join('');
      const till = it.till === false ? '' : `<div class="pt-till"><span>${esc(it.till || 'KEYSTACK TILL')}</span></div>`;
      return `<div class="rc-mv"><div class="rc-win"><div class="rc-pp" style="width:${w}px;height:${H}px;clip-path:${zig(w, H, 16, true, false)}">${body}${st}</div></div><i class="rc-pin"></i></div>${till}`;
    },
    frame: (c, B, it, e) => {
      const K = clock(c, B, it), H = it.rh, slot = it.till === false ? H : it.h - (TILL - 30);
      const x0 = K.atB(it.b) != null ? K.atB(it.b) : K.since;
      const lpl = it.lpl || .22, k = x0 / lpl, whole = Math.floor(k), part = eo(cl((k - whole) / .55, 0, 1));
      const h = cl(it.__pre ? H : (whole + cl(part, 0, 1)) * LH + 26, 0, H);
      const win = e.querySelector('.rc-win');
      win.style.top = f1(slot - h) + 'px'; win.style.height = f1(h) + 'px'; win.style.visibility = h > 0 ? 'visible' : 'hidden';
      e.querySelectorAll('.rc-stamp').forEach(s => { const d = it.stamps[+s.dataset.s]; thunk(s, it.__pre ? 1 : K.atB(d.b), d.rot || -6); });
      const tl = e.querySelector('.pt-till'); if (tl) { const ti = it.__pre ? 1 : eo(cl((K.since + .3) / .45, 0, 1)); tl.style.transform = `translateY(${f1(140 * (1 - ti))}px)`; tl.style.opacity = ti.toFixed(3); }
      const mv = e.querySelector('.rc-mv'), pin = e.querySelector('.rc-pin');
      if (it.tear) {
        const tk = K.ramp(it.tear.b, .6, eio), T = it.tear;
        mv.style.transform = `translate(${f1((T.dx || 0) * tk)}px,${f1((T.dy || 0) * tk)}px) rotate(${f1((T.rot || 0) * tk)}deg) scale(${(1 - (1 - (T.s || 1)) * tk).toFixed(3)})`;
        if (tl) tl.style.opacity = (+tl.style.opacity * (1 - K.ramp(it.tear.b, .4))).toFixed(3);
        pin.style.visibility = T.pin !== false && tk > .95 ? 'visible' : 'hidden';
      } else { mv.style.transform = ''; pin.style.visibility = 'hidden'; }
      e.style.visibility = K.since < -.3 && !it.__pre ? 'hidden' : '';
    },
  });

  /* ================================ paper (fold-up label / card) ================================ */
  SL.kind('paper', {
    fx: 'none',
    html: it => `<div class="pt-pp ${it.cls || 'cream'}"${it.w ? ` style="width:${it.w}px${it.h ? `;height:${it.h}px` : ''}"` : ''}>${it.html}</div>`,
    frame: (c, B, it, e) => {
      const K = clock(c, B, it), k = it.__pre ? 1 : cl(bk(cl(K.since / .5, 0, 1)), 0, 1.1);
      e.firstChild.style.transform = fold(k, it.axis, it.from);   // cls cx: cafe centres the wrapper itself (translate -50%)
      e.style.visibility = K.since < 0 && !it.__pre ? 'hidden' : '';
    },
  });

  /* ================================ stamp ================================ */
  SL.kind('rstamp', {
    fx: 'none',
    beats: it => beatsOf(it.b),
    html: it => `<div class="rc-stamp big solo ${it.cls || 'r'}">${esc(it.text)}</div>`,
    frame: (c, B, it, e) => { const K = clock(c, B, it); thunk(e.firstChild, it.__pre ? 1 : K.atB(it.b), it.rot == null ? -7 : it.rot); e.style.visibility = ''; },
  });

  /* ================================ ribbon + confetti ================================ */
  const NCF = 34;
  SL.kind('ribbon', {
    fx: 'none',
    beats: it => beatsOf(it.b),
    html: it => `<div class="pt-rib ${it.cls || 'r'}">${esc(it.text)}</div>` +
      Array.from({ length: NCF }, (_, i) => `<i class="pt-cf" style="width:${14 + Math.floor(HS(i) * 10)}px;height:${8 + Math.floor(HS(i + 5) * 6)}px;background:${['#EFE6D2', '#5D93F0', '#E9B949', '#E36B5A', '#59C38E'][i % 5]}"></i>`).join(''),
    frame: (c, B, it, e) => {
      const K = clock(c, B, it), a = it.__pre ? 2 : K.atB(it.b);
      const rb = e.querySelector('.pt-rib'), rk = a == null ? 1 : cl(bk(cl(a / .5, 0, 1)), 0, 1.1);
      rb.style.transform = `scaleX(${rk.toFixed(3)})`; rb.style.visibility = a != null && a < 0 ? 'hidden' : 'visible';
      e.querySelectorAll('.pt-cf').forEach((cf, i) => {
        const k = (a == null ? 9 : a) - .1 - HS(i + 3) * .5;
        const x = -it.w * .1 + HS(i) * it.w * 1.2 + Math.sin(k * 3 + i) * 30, y = -360 + k * (260 + HS(i + 9) * 180);
        cf.style.transform = `translate(${f1(x)}px,${f1(y)}px) rotate(${f1((k * 220 + i * 40) % 360)}deg)`;
        cf.style.visibility = k > 0 && k < 2.6 && !it.__pre ? 'visible' : 'hidden';
      });
      e.style.visibility = '';
    },
  });

  /* ================================ puppet ================================ */
  const WHO = { cust: ['#2EC4B6', '#3B2A1E'], keeper: ['#3B6CF0', '#3B2A1E'], owner: ['#3B6CF0', '#1B1B1B'], waiter: ['#EFE6D2', '#3B2A1E'],
    emma: ['#E9B949', '#7A3B1E'], lucy: ['#E36B5A', '#1B1B1B'] };
  SL.kind('puppet', {
    fx: 'none',
    beats: it => beatsOf(it.b, (it.steps || []).map(w => w[0])),
    html: it => {
      const tag = it.tag ? `<div class="pt-tag nm">${esc(it.tag)}</div>` : '';
      if (it.who === 'hood') return `<svg class="pt-pup" viewBox="0 0 200 400"><g class="bd">${pp(`<path d="M20 330c0-150 160-150 160 0z"/>`, P.hood, 8)}${pp(`<path d="M36 170c0-110 128-110 128 0v44H36z"/>`, P.hood, 6)}<path d="M56 172c0-76 88-76 88 0v36H56z" fill="#0B0C10"/><circle cx="84" cy="186" r="6" fill="#FF5A4E"/><circle cx="116" cy="186" r="6" fill="#FF5A4E"/></g><rect x="95" y="320" width="10" height="80" fill="${P.stick}"/></svg>${tag}`;
      const [body, hair] = WHO[it.who] || WHO.cust;
      const extra = it.who === 'waiter' ? `<rect x="64" y="236" width="72" height="90" rx="6" fill="#F4ECDC" stroke="#1B2547" stroke-width="3"/><path d="M84 230l16 16 16-16" fill="#1B1B1B"/>` : '';
      return `<svg class="pt-pup" viewBox="0 0 200 400"><rect x="95" y="300" width="10" height="100" fill="${P.stick}"/><g class="bd">${pp(`<path d="M20 330c0-130 160-130 160 0z"/>`, body, 8)}${extra}${pp(`<circle cx="100" cy="132" r="62"/>`, P.skin, 8)}${pp(`<path d="M38 112c0-80 124-80 124 0z"/>`, hair, 0)}<circle cx="80" cy="140" r="6" fill="#1B1B1B"/><circle cx="122" cy="140" r="6" fill="#1B1B1B"/><path d="M86 162q14 10 28 0" stroke="#1B1B1B" stroke-width="4" fill="none" stroke-linecap="round"/></g></svg>${tag}`;
    },
    frame: (c, B, it, e) => {
      const K = clock(c, B, it);
      let dx = 0; (it.steps || []).forEach(([b, x]) => { const a = K.atB(b); if (a != null && a >= 0) dx = dx + (x - dx) * eio(cl(a / .9, 0, 1)); });
      const rise = it.__pre ? 1 : cl(bk(cl(K.since / .55, 0, 1)), 0, 1.1), bob = it.bob === false ? 0 : Math.sin(K.T * 2.2 + (it.x || 0)) * 3;
      const sv = e.querySelector('svg'); sv.style.transform = `translate(${f1(dx)}px,${f1(bob + (1 - rise) * 240)}px)${it.flip ? ' scaleX(-1)' : ''}`;
      const tg = e.querySelector('.pt-tag'); if (tg) { const fd = fold(cl(bk(cl((K.since - .35) / .5, 0, 1)), 0, 1.1)); tg.style.transform = `translateX(${f1(dx)}px)` + (fd === 'none' ? '' : ' ' + fd); }
      e.style.visibility = K.since < 0 && !it.__pre ? 'hidden' : '';
    },
  });

  /* ================================ login: Keystack admin sign-in in Chrome, on a paper mount ================================ */
  const typedOf = (s, x, d) => x == null || x < 0 ? '' : s.slice(0, Math.round(s.length * cl(x / d, 0, 1)));
  SL.kind('login', {
    fx: 'none',
    beats: it => beatsOf(it.b, it.em && it.em.b, it.pw && it.pw.b, it.click, it.err && it.err.b, it.ok && it.ok.b),
    html: it => {
      const u = (it.url || 'keystack.dev/admin/login').split('/');
      return `<div class="pt-mount${it.mount === false ? ' bare' : ''}"><b class="tp a"></b><b class="tp b"></b><b class="tp c"></b><b class="tp d"></b>
<div class="kx-win">
<div class="kx-tabs"><span class="kx-dots"><i></i><i></i><i></i></span><div class="kx-tab"><b class="kx-fav">K</b><span>Keystack · Admin</span><em>×</em></div><span class="kx-plus">+</span></div>
<div class="kx-bar"><span class="kx-nav">‹&nbsp; ›&nbsp; ↻</span><div class="kx-url"><svg width="14" height="16" viewBox="0 0 14 16"><rect x="1.5" y="7" width="11" height="8" rx="1.6" fill="#9AA0A6"/><path d="M4 7V4.8a3 3 0 0 1 6 0V7" stroke="#9AA0A6" stroke-width="1.8" fill="none"/></svg><span>${esc(u[0])}<i>/${esc(u.slice(1).join('/'))}</i></span></div></div>
<div class="kx-page">
  <div class="kx-brand"><b>K</b>Keystack <small>Admin</small></div>
  <div class="kx-h">Sign in to your store</div>
  <label>Email</label><div class="kx-in kx-em"><span class="emt">${it.em ? '' : esc(it.email || 'admin@keystack.dev')}</span></div>
  <label>Password</label><div class="kx-in kx-pw"><span class="pwt"></span><i class="kx-car"></i>
    <svg class="kx-eye" width="22" height="16" viewBox="0 0 22 16"><path d="M1 8s3.6-6.5 10-6.5S21 8 21 8s-3.6 6.5-10 6.5S1 8 1 8z" fill="none" stroke="#8AB4F8" stroke-width="1.8"/><circle cx="11" cy="8" r="3" fill="#8AB4F8"/></svg></div>
  <div class="kx-btn">Log in</div>
  ${it.err ? `<div class="kx-err"><b>!</b>${esc(it.err.text || 'Invalid login')}</div>` : ''}
</div>
<svg class="kx-cur" width="26" height="34" viewBox="0 0 26 34"><path d="M2 2v26l7-6.5 4.6 10 4.3-2-4.5-9.8H23z" fill="#fff" stroke="#111" stroke-width="2" stroke-linejoin="round"/></svg>
</div></div>`;
    },
    frame: (c, B, it, e) => {
      const K = clock(c, B, it), $ = s => e.querySelector(s);
      const mk = it.__pre ? 1 : eo(cl(K.since / .6, 0, 1));
      $('.pt-mount').style.transform = fold(mk, 'Y', -90);
      if (it.em) { const ex = it.__pre ? 99 : K.atB(it.em.b); $('.emt').textContent = typedOf(it.email || 'admin@keystack.dev', ex, it.em.d || 1.0); $('.kx-em').classList.toggle('on', ex != null && ex > -.2 && ex < (it.em.d || 1.0) + .3); }
      const pw = it.pw || {}, px = it.__pre ? 99 : K.atB(pw.b);
      $('.pwt').textContent = typedOf(pw.text || '', px, pw.d || 1.4);
      const ck = it.click ? (it.__pre ? 99 : K.atB(it.click)) : null;
      const typing = px != null && px > -.2 && (ck == null || ck < .3);
      $('.kx-pw').classList.toggle('on', typing);
      $('.kx-car').style.opacity = typing && Math.floor(K.t * 2.2) % 2 === 0 ? 1 : 0;
      const cur = $('.kx-cur');
      if (ck != null) {
        const k = eo(cl((ck + .6) / .5, 0, 1)), press = ck > 0 && ck < .16;
        cur.style.opacity = (cl((ck + .7) / .2, 0, 1) * (1 - cl((ck - .8) / .3, 0, 1))).toFixed(3);
        cur.style.transform = `translate(${f1(140 - 140 * k)}px,${f1(80 - 80 * k)}px) scale(${press ? .9 : 1})`;
        $('.kx-btn').classList.toggle('dn', press);
      } else cur.style.opacity = 0;
      const er = $('.kx-err'); if (er) { const k = it.__pre ? 1 : K.ramp(it.err.b, .35); er.style.opacity = k.toFixed(3); er.style.transform = `translateY(${f1(10 * (1 - k))}px)`; $('.kx-pw').classList.toggle('bad', k > .5); }
      e.style.visibility = K.since < 0 && !it.__pre ? 'hidden' : '';
    },
  });

  /* ================================ the ground ================================ */
  const W = 1920, H = 1080;
  const SCRAPS = [ // [x, y, w, h, rot, kind] in the margins only (x < 170 or x > 1750, or the bottom band)
    [24, 160, 120, 300, -6, 'rc'], [1770, 120, 110, 260, 5, 'rc'], [40, 640, 130, 110, 8, 'pp'], [1760, 600, 140, 120, -7, 'pp'],
    [1790, 860, 90, 180, 4, 'rc'], [30, 900, 150, 90, -4, 'pp'], [600, 1012, 260, 60, 2, 'rc'], [1180, 1018, 220, 56, -3, 'rc']];
  let GN = 0;   // the ground is drawn more than once (stage + every split plate): each copy its own pattern id
  function html() {
    const gid = 'pt-gr' + (GN++);
    const grain = Array.from({ length: 180 }, (_, i) => `<rect x="${Math.floor(HS(i) * 140)}" y="${Math.floor(HS(i + 400) * 140)}" width="2" height="2" fill="${i % 2 ? '#fff' : '#000'}"/>`).join('');
    const sc = SCRAPS.map((s, i) => `<g class="scr" data-i="${i}"><rect x="0" y="0" width="${s[2]}" height="${s[3]}" rx="${s[5] === 'rc' ? 2 : 10}" class="${s[5]}"/>` +
      (s[5] === 'rc' ? Array.from({ length: Math.floor((s[3] - 30) / 22) }, (_, k) => `<rect x="14" y="${18 + k * 22}" width="${f1(s[2] * (.4 + .45 * HS(i * 9 + k)))}" height="6" rx="3" class="ln"/>`).join('') : '') + '</g>').join('');
    return `<div class="pt-g"><svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="none"><defs><pattern id="${gid}" width="140" height="140" patternUnits="userSpaceOnUse">${grain}</pattern></defs>
      <g class="sheet"><rect x="150" y="70" width="1620" height="940" rx="18" class="sh"/><rect x="138" y="58" width="1620" height="940" rx="18" class="pg"/></g>
      ${sc}<rect width="${W}" height="${H}" fill="url(#${gid})" opacity=".06"/></svg></div>`;
  }
  function frame(g, T) {
    const sh = g.querySelector('.pt-g .sheet'); if (!sh) return;
    sh.setAttribute('transform', `translate(${f1(Math.sin(T / 11) * 6)} ${f1(Math.cos(T / 13) * 4)})`);
    g.querySelectorAll('.pt-g .scr').forEach(e => { const i = +e.dataset.i, s = SCRAPS[i];
      e.setAttribute('transform', `translate(${f1(s[0] + Math.sin(T / (17 + i * 3) + i) * 14)} ${f1(s[1] + Math.cos(T / (21 + i * 2) + i * 2) * 12)}) rotate(${f1(s[4] + Math.sin(T / (29 + i)) * 2)})`); });
  }
  /* SQL lines (from window.CODE, never retyped) as receipt markup: keywords bold, quoted values in the data colour;
     o.pay = a substring painted as the attacker's instruction (kq-x) */
  const SQLKW = /^(SELECT|FROM|WHERE|AND|OR|ILIKE|LIKE|INSERT|INTO|VALUES|UPDATE|SET|DELETE|ORDER|BY|LIMIT|AS|ON|JOIN)$/;
  function sqlHtml(lines, o = {}) {
    return lines.map(l => {
      let out = '', i = 0; const src = l.replace(/^ {4}/, '');
      while (i < src.length) {
        const r = src.slice(i); let m;
        if (o.pay && r.startsWith(o.pay)) { out += `<span class="kq-x">${esc(o.pay)}</span>`; i += o.pay.length; continue; }
        if ((m = /^--.*/.exec(r))) { out += `<span class="kq-c">${esc(m[0])}</span>`; i += m[0].length; continue; }
        if ((m = /^'[^']*'/.exec(r))) { out += `<span class="kq-d">${esc(m[0])}</span>`; i += m[0].length; continue; }
        if ((m = /^[A-Za-z_]+/.exec(r))) { out += SQLKW.test(m[0]) ? `<span class="kq-k">${m[0]}</span>` : esc(m[0]); i += m[0].length; continue; }
        out += esc(src[i]); i++;
      }
      return out;
    }).join('<br>');
  }
  SL.sqlHtml = sqlHtml;
  if (!ON) return;
  window.PAPERTILL = { P, pp, R, thunk, fold, clock, eio, bk, HS, LH };
  window.BS_GROUND = { theme: 'papertill', kind: 'papertill', icons: {}, marks: [], routes: [], nodes: [], html, frame };
  if (window.bsInstallGround) window.bsInstallGround();
})();
