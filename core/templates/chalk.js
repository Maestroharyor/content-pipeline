/* chalk: the dark sketchbook. Built for projects/race-conditions from his look pick (projects/race-conditions-looks, round 7,
   look 8c "Doodle · Chalk schematic", 2026-11-27: "Let's go with doodle chalk and see"). A charcoal page with a faint chalk
   dot grid; every drawn outline is white chalk that boils (redrawn at 8 fps by a displacement filter, so lines never sit
   still); headlines in Caveat, notes in amber marker; data rows are readable chalk writing, "?" until their beat. Real
   screens (iPhone, VS Code, Terminal) stay crisp: only drawings, boards and cards boil.
   A theme ON slate + concourse (PROJECT.theme 'chalk', themeBase ['slate', 'concourse']): slate's engine, views, editors and
   tracker; concourse's CC kit (phones, Aerly, Tallo, props) and its board geometry, re-registered here as chalk rows. */
(function () {
  if (!window.SL || !window.FO || !window.CC) throw new Error('chalk: slate.js, folio.js and concourse.js must load first');
  if (!(window.PROJECT && PROJECT.theme === 'chalk')) return;
  const U = SL.util, f1 = U.f1, cl = U.cl, eo = U.eo, esc = CC.esc, HS = CC.HS;

  /* =========================== board: chalk rows =========================== */
  // the same geometry as concourse's split-flap board (CC.board sizes the item with it), drawn as written rows
  const bsz = it => { const tw = it.tw || 40, th = it.th || 58, gap = it.gap || 30, rg = it.rg || 14, pad = 24;
    const cw = it.cols.map(n => n * (tw + 4) - 4), w = cw.reduce((a, b) => a + b, 0) + gap * (it.cols.length - 1) + pad * 2 + (it.dots === false ? 0 : 44);
    const hh = it.head ? 40 : 0, tt = it.title ? 52 : 0, h = pad * 2 + tt + hh + it.rows.length * (th + rg) - rg;
    return { tw, th, gap, rg, pad, cw, w, h, hh, tt }; };
  // sentence case for the written rows: the boards were authored in flap capitals
  const KEEP = /^(ID|SQL|API|CPU|OK|USD|TX|NO|YES|TTL|POST|GET|UPDATE|SELECT|FOR|AY\d+|\d+[A-Z]?)$/;
  const soft = s => { s = String(s || ''); if (/[a-z]/.test(s) || !/[A-Z]{2}/.test(s)) return s;
    const o = s.replace(/[A-Z][A-Z0-9]*/g, m => KEEP.test(m) ? m : m === 'ALICE' ? 'Alice' : m.toLowerCase());
    return o.replace(/^([^A-Za-z]*)([a-z])/, (m, p, c) => p + c.toUpperCase()); };
  SL.kind('board', {
    fx: 'up',
    beats: it => { const s = []; it.rows.forEach(r => { s.push(r.b); (r.steps || []).forEach(q => s.push(q.b)); }); (it.frames || []).forEach(f => s.push(f.b)); return s.filter(FO.isBeat).map(FO.baseBeat); },
    html: it => { const z = bsz(it); let y = z.pad + z.tt;
      const fs = Math.min((it.fs || 36) * .9, z.th * .62);
      let o = `<div class="ck-bd" style="width:${z.w}px;height:${z.h}px;--th:${z.th}px;--fs:${fs.toFixed(1)}px"><i class="ck-box"></i>`;
      if (it.title) o += `<div class="tt">${esc(soft(it.title))}</div>`;
      const xs = []; let x = z.pad; z.cw.forEach(w => { xs.push(x); x += w + z.gap; });
      if (it.head) { o += it.head.map((h, i) => `<div class="hd" style="left:${xs[i]}px;top:${y}px">${esc(soft(h))}</div>`).join(''); y += z.hh;
        o += `<i class="ck-rule" style="top:${y - 8}px"></i>`; }
      it.rows.forEach((r, ri) => {
        o += `<div class="rw" data-r="${ri}" style="top:${y}px;height:${z.th}px"><i class="band"></i>`;
        it.cols.forEach((n, ci) => { o += `<span class="cel" data-c="${ci}" style="left:${xs[ci]}px;width:${z.cw[ci] + z.gap - 6}px"><b class="nw"></b><b class="od"></b><i class="sk"></i><i class="qm">?</i></span>`; });
        if (it.dots !== false) o += `<i class="lamp" style="left:${x - z.gap + 16}px"></i>`;
        o += '</div>'; y += z.th + z.rg; });
      (it.frames || []).forEach((f, fi) => { const y0 = z.pad + z.tt + z.hh + f.r0 * (z.th + z.rg) - 8, y1 = z.pad + z.tt + z.hh + f.r1 * (z.th + z.rg) + z.th + 8;
        o += `<div class="fr ${f.cls || 'r'}" data-f="${fi}" style="top:${y0}px;height:${y1 - y0}px">${f.label ? `<span>${esc(f.label)}</span>` : ''}</div>`; });
      return o + '</div>'; },
    frame: (c, B, it, e) => {
      const K = FO.clock(c, B, it), at = b => (b == null ? K.since : K.atB(b));
      if (!e.__ck) e.__ck = [...e.querySelectorAll('.rw')].map(rw => ({ rw, cel: [...rw.querySelectorAll('.cel')] }));
      it.rows.forEach((r, ri) => {
        const { rw, cel } = e.__ck[ri], a0 = at(r.b), shown = a0 != null && a0 >= 0;
        let cells = r.cells.slice(), cls = r.cls || 'w'; const hist = [{ cells: cells.slice(), a: a0 }];
        if (shown) (r.steps || []).forEach(q => { const a = at(q.b); if (a != null && a >= 0) { q.cells.forEach((v, i) => { if (v != null) cells[i] = v; }); if (q.cls) cls = q.cls; hist.push({ cells: cells.slice(), a }); } });
        rw.className = 'rw ' + (shown ? cls : 'wait') + (hist.length > 1 && hist[hist.length - 1].a < .8 ? ' hot' : '');
        cel.forEach((el, ci) => {
          const v = i => String(hist[i].cells[ci] || '');
          let last = 0; for (let i = 1; i < hist.length; i++) if (v(i) !== v(i - 1)) last = i;
          const now = soft(v(hist.length - 1)), prev = last ? soft(v(last - 1)) : '';
          const nw = el.children[0], od = el.children[1], sk = el.children[2], qm = el.children[3];
          // before the row's beat: a faint "?" in the first cell (the curiosity gap), nothing else
          qm.style.opacity = !shown && ci === 0 ? .55 : 0;
          if (!shown) { nw.style.clipPath = 'inset(0 100% 0 0)'; od.style.opacity = 0; sk.style.opacity = 0; return; }
          if (nw.textContent !== now) nw.textContent = now;
          if (od.textContent !== prev) od.textContent = prev;
          // review 3 ("I don't like... line crosses and the text transitions"): no left-to-right write-on, no strike line.
          // A value fades up into place (cells .1 s apart); a changed value cross-fades: the old one lifts away as the new rises.
          const a = hist[last].a - ci * .1, q = eo(cl(a / .4, 0, 1));
          nw.style.clipPath = 'none'; sk.style.opacity = 0;
          nw.style.opacity = q.toFixed(3); nw.style.transform = `translateY(${f1(14 * (1 - q))}px)`;
          od.style.opacity = last && prev ? (1 - q).toFixed(3) : 0; od.style.transform = `translateY(${f1(-14 * q)}px)`;
        });
      });
      (it.frames || []).forEach((f, fi) => { const el = e.querySelector(`.fr[data-f="${fi}"]`), a = at(f.b), q = a == null || a < 0 ? 0 : eo(cl(a / .45, 0, 1));
        el.style.opacity = q.toFixed(3); el.style.clipPath = `inset(0 ${f1(100 - 100 * q)}% 0 0)`; });
    },
  });

  /* =========================== props: outline-only chalk drawings =========================== */
  // Look 8c draws every actor as a white chalk outline on the page with a handwritten label: no filled navy furniture, no
  // flap tiles. The scenes call these through CC at html time, so replacing them here redraws every scene in the deck.
  const PG = '#141416', CH = '#F2EEE6', MUC = '#ABA59A', AMB = '#FFB547';
  const CK = { [CC.C.teal]: '#7FE3D0', [CC.C.amb]: AMB, [CC.C.red]: '#FF7B72', [CC.C.grn]: '#7EE2A0', [CC.C.cream]: CH, [CC.C.blue]: '#8FB8FF' };
  const ck = c => CK[c] || c;
  // review 4 (race-conditions: "make all diagrams colorful, solid and non chalk"): a drawn box is a solid tinted fill with a
  // bright edge in its colour; an uncoloured one is solid slate with a slate edge, never a white chalk outline on the page
  const HU = { n: { f: '#1A2233', s: '#3B4A6B' }, '#7FE3D0': { f: '#0F2F2B', s: '#2FC4A6' }, [AMB]: { f: '#33270F', s: '#F2A93B' },
    '#FF7B72': { f: '#3A1719', s: '#F0625A' }, '#7EE2A0': { f: '#10301F', s: '#3CC47A' }, '#8FB8FF': { f: '#14254A', s: '#4C8DF6' }, '#C3B1FF': { f: '#241B45', s: '#8F6BFF' } };
  const hu = c => HU[c] || HU.n;
  const ol = (x, y, w, h, r = 14, col = CH, sw = 4.5) => { const H = hu(col), n = col === CH;
    return `<rect x="${f1(x)}" y="${f1(y)}" width="${f1(w)}" height="${f1(h)}" rx="${r}" fill="${H.f}" stroke="${HU[col] || n ? H.s : col}" stroke-width="${n ? 3 : Math.min(sw, 4)}" stroke-linejoin="round"/>`; };
  // review 3: "make everything more readable": drawn labels in Inter (handwriting stays on headlines only); MK stays for stamps
  const hw = (x, y, s, size, col = CH, anchor = 'middle', font = 'Inter') => font === 'MK' ? `<text x="${f1(x)}" y="${f1(y)}" text-anchor="${anchor}" style="font:400 ${size}px MK,cursive;fill:${col}">${s}</text>` : `<text x="${f1(x)}" y="${f1(y)}" text-anchor="${anchor}" style="font:600 ${f1(size * .78)}px Inter,sans-serif;fill:${col}">${s}</text>`;
  CC.flapText = (s, x, y, o = {}) => { const fs = (o.fs || 34) * 1.25, h = o.h || 50;
    // "YOU  YES" on a flap monitor becomes a written note, "You: yes"
    const w = String(s).trim().split(/\s+/), txt = w.length === 2 ? soft(w[0]) + ': ' + w[1].toLowerCase() : soft(w.join(' '));
    return hw(x, y + h * .74, esc(txt), fs, CH, o.mid ? 'middle' : 'start'); };
  CC.desk = (x, y, o = {}) => { const w = o.w || 520;
    return `<g class="cc-desk" transform="translate(${f1(x)} ${f1(y)})">` + ol(0, 60, w, 128, 16, '#8FB8FF') + hw(w / 2, 142, esc(o.label || 'Backend'), 52) +
      (o.monitor ? `<path d="M${w / 2} 60V-6" stroke="#3B4A6B" stroke-width="4" stroke-linecap="round"/>` + ol(w / 2 - 190, -140, 380, 138, 16) : '') + '</g>'; };
  /* review 3: "Design like real actual tickets": a paper boarding pass, not an outline card. Same 300 x 150 footprint. The
     airline band, LIS ✈ BER, the passenger, flight and date, a barcode, and a perforated stub with seat, gate and boarding
     time; the passenger colour runs down the left edge so You (teal) and Alice (amber) still read apart. */
  CC.pass = (name, col, o = {}) => { const c = ck(col), seat = o.seat || '14A', INK = '#141826', MU2 = '#6B7080', BL = '#0B5FD9';
    const t = (x, y, v, sz, w = 600, fill = INK, a = 'start', fam = 'Inter') => `<text x="${x}" y="${y}" text-anchor="${a}" style="font:${w} ${sz}px ${fam},sans-serif;fill:${fill};letter-spacing:${sz < 11 ? '.06em' : 0}">${v}</text>`;
    const bars = Array.from({ length: 46 }, (_, i) => { const w = HS(i * 3.1 + seat.length) > .55 ? 2.4 : 1.2; return `<rect x="${f1(14 + i * 4.1)}" y="128" width="${w}" height="14" fill="${INK}"/>`; }).join('');
    return `<g class="cc-pass"><rect width="300" height="150" rx="12" fill="#FBFAF7"/><rect width="300" height="30" rx="12" fill="${BL}"/><rect y="18" width="300" height="12" fill="${BL}"/>` +
      `<rect x="0" y="30" width="6" height="108" fill="${c}"/>` +
      t(14, 21, 'AERLY', 14, 800, '#fff') + t(286, 20, 'BOARDING PASS', 9, 700, 'rgba(255,255,255,.85)', 'end') +
      t(16, 66, 'LIS', 28, 800) + `<path transform="translate(80 46) scale(.9)" fill="${BL}" d="M21 15.5v-2l-8-5V3.5a1.5 1.5 0 0 0-3 0V8.5l-8 5v2l8-2.5V18l-2 1.5V21l3.5-1 3.5 1v-1.5L13 18v-5z"/>` + t(110, 66, 'BER', 28, 800) +
      t(16, 82, 'Lisbon → Berlin', 10, 500, MU2) +
      t(16, 102, 'PASSENGER', 8, 700, MU2) + t(16, 117, esc(soft(name)), 13, 700) +
      t(112, 102, 'FLIGHT', 8, 700, MU2) + t(112, 117, 'AY214', 13, 700) + t(164, 102, 'DATE', 8, 700, MU2) + t(164, 117, '12 DEC', 13, 700) + bars +
      `<path d="M220 34V146" stroke="#C9CCD5" stroke-width="2" stroke-dasharray="4 4"/><circle cx="220" cy="30" r="7" fill="#141416"/><circle cx="220" cy="150" r="7" fill="#141416"/>` +
      t(260, 50, 'SEAT', 8, 700, MU2, 'middle') + t(260, 80, seat, 26, 800, INK, 'middle') +
      t(260, 104, 'GATE B12', 10, 700, INK, 'middle') + t(260, 122, 'BOARDS 07:05', 9, 600, MU2, 'middle') +
      `<rect x="242" y="128" width="14" height="14" fill="${INK}"/><rect x="262" y="128" width="14" height="14" fill="${INK}"/><rect x="246" y="132" width="6" height="6" fill="#FBFAF7"/><rect x="266" y="132" width="6" height="6" fill="#FBFAF7"/></g>`; };
  CC.stamp = (text, b, o = {}) => { const w = o.w || 380, col = ck(o.col || CC.C.red);
    return `<g data-b="${b}" data-fx="slam">${ol(-w / 2, -44, w, 88, 12, col, 6)}` + hw(0, 20, esc(soft(text)), (o.fs || 60) * .9, col, 'middle', 'MK') + '</g>'; };
  CC.tag = (x, y, text, col, o = {}) => { const c = ck(col), fs = (o.fs || 26) * 1.15, w = o.w || (String(text).length * fs * .48 + 44), h = o.h || 52;
    return `<g transform="translate(${f1(x - w / 2)} ${f1(y - h / 2)})"><rect width="${f1(w)}" height="${h}" rx="${h / 2}" fill="${hu(c).f}" stroke="${HU[c] ? HU[c].s : c === CH ? HU.n.s : c}" stroke-width="3"/>` +
      hw(w / 2, h / 2 + fs * .34, esc(text), fs, c) + '</g>'; };
  CC.server = (x, y, o = {}) => { const w = o.w || 150, h = o.h || 190, n = o.n || 4, rh = (h - 30) / n;
    return `<g transform="translate(${f1(x)} ${f1(y)})">${ol(0, 0, w, h, 14)}` +
      Array.from({ length: n }, (_, i) => { const yy = 18 + i * rh; return `<path d="M16 ${f1(yy + rh - 6)}H${w - 16}" stroke="${CH}" stroke-width="3" stroke-linecap="round" opacity=".55"/><circle cx="${w - 32}" cy="${f1(yy + rh / 2)}" r="6" fill="${i ? '#7FE3D0' : AMB}"/>`; }).join('') +
      (o.label ? hw(w / 2, h + 44, esc(o.label), 36) : '') + '</g>'; };
  CC.cpu = (x, y, s = 1, o = {}) => `<g transform="translate(${f1(x)} ${f1(y)}) scale(${s})">` +
    Array.from({ length: 6 }, (_, i) => `<path d="M${40 + i * 28} -22V0M${40 + i * 28} 220V242M-22 ${40 + i * 28}H0M220 ${40 + i * 28}H242" stroke="${CH}" stroke-width="4" stroke-linecap="round"/>`).join('') +
    ol(0, 0, 220, 220, 20, '#C3B1FF') + ol(36, 36, 148, 148, 12, CH, 3) + (o.label !== false ? hw(110, 126, esc(o.label || 'CPU'), 50) : '') + '</g>';
  CC.doc = (x, y, lines, o = {}) => { const w = o.w || 300, h = o.h || 40 + lines.length * 40;
    return `<g transform="translate(${f1(x)} ${f1(y)})">${ol(0, 0, w, h, 14)}<path d="M${w - 44} 4V40H${w - 4}" fill="none" stroke="#3B4A6B" stroke-width="3" stroke-linejoin="round"/>` +
      lines.map((l, i) => `<text x="22" y="${48 + i * 40}" style="font:600 ${o.fs || 24}px JB,monospace;fill:${CH}">${l}</text>`).join('') + '</g>'; };
  CC.key = (x, y, s = 1, col = CC.C.amb) => { const c = ck(col);
    return `<g transform="translate(${f1(x)} ${f1(y)}) scale(${s})" fill="${hu(c).f}" stroke="${c}" stroke-width="5" stroke-linejoin="round"><circle r="26"/><circle r="9"/><path d="M24 -6H96V8H84V24H72V8H60V20H48V8H24Z"/></g>`; };

  /* =========================== the ground: moving, never wiggling =========================== */
  // Review 2 (2026-11-28): "I don't like the polka dots... let's have something moving at the background" (backend-one-click
  // and postgres-for-everything as the reference) and no boil ("distracting... eyesight issues"). Three soft colour pools
  // orbit slowly; faint chalk drawings of this story drift up the side margins (x 18-168, 1752-1902, outside the content
  // box); a request log creeps left along the bottom band. Every line is still: only positions move, from absolute time.
  const gt = (x, y, s, c) => `<text x="${x}" y="${y}"${c ? ` class="${c}"` : ''}>${esc(s)}</text>`;
  const gr = (x, y, w, h, r = 6, c) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}"${c ? ` class="${c}"` : ''}/>`;
  const GLYPH = [
    // a seat map with one seat left
    n => gt(0, 14, 'AY214 · row 12-15', 'mu') + Array.from({ length: 16 }, (_, i) => gr(4 + (i % 4) * 34 + (i % 4 > 1 ? 12 : 0), 26 + Math.floor(i / 4) * 32, 26, 24, 5, i === 9 ? 'hi' : '')).join(''),
    // a request on the wire
    n => gr(0, 0, 150, 40, 10) + gt(12, 26, 'POST /bookings') + '<path d="M0 64H130M130 64L116 56M130 64L116 72"/>' + gt(0, 100, n % 2 ? 'alice · 14A' : 'you · 14A', 'mu'),
    // two threads on a time axis, overlapping
    n => gt(0, 14, 'thread A', 'mu') + gr(0, 22, 110, 18, 4) + gt(0, 64, 'thread B', 'mu') + gr(40, 72, 110, 18, 4) + '<path class="ds" d="M40 14V100M110 14V100"/>' + gt(48, 122, 'the gap', 'mu'),
    // a padlock
    n => '<path d="M40 52V34a30 30 0 0 1 60 0V52"/>' + gr(24, 52, 92, 70, 12) + '<circle cx="70" cy="82" r="8"/><path d="M70 90V104"/>' + gt(30, 146, 'mutex', 'mu'),
    // a database row
    n => gt(0, 14, 'tickets', 'mu') + gr(0, 22, 150, 30, 6) + gt(10, 43, 'id 101') + gr(0, 56, 150, 30, 6) + gt(10, 77, 'seats ' + (n % 2)) + gr(0, 90, 150, 30, 6) + gt(10, 111, 'version ' + (n % 5 + 1)),
    // read, check, write
    n => ['read', 'check', 'write'].map((s, i) => gr(0, i * 46, 120, 32, 8) + gt(12, i * 46 + 22, s) + (i < 2 ? `<path d="M60 ${i * 46 + 32}V${i * 46 + 46}"/>` : '')).join(''),
  ];
  const GCOLS = [{ x: 18, spd: 7, o: 0 }, { x: 1752, spd: 9, o: 3 }], GPITCH = 230, GN = 7;
  function html() {
    return '<div class="ck-g"><div class="ck-pools"><i class="pl a"></i><i class="pl b"></i><i class="pl c"></i></div>' +
      '<svg class="ck-gs" viewBox="0 0 1920 1080" preserveAspectRatio="none">' +
      GCOLS.map(() => `<g class="gc">${Array.from({ length: GN }, () => '<g class="gl"></g>').join('')}</g>`).join('') +
      `<g class="tape">${Array.from({ length: 12 }, () => '<g class="tr"><rect width="230" height="30" rx="8"/><text x="12" y="21"></text></g>').join('')}</g></svg></div>`;
  }
  const LOG = ['POST /bookings 201', 'GET /flights/AY214 200', 'POST /transfers 201', 'UPDATE tickets 1', 'SELECT seats → 1', 'POST /bookings 409'];
  function frame(g, T) {
    const r = g.querySelector('.ck-g'); if (!r) return;
    const w = 2 * Math.PI * T;
    r.querySelectorAll('.ck-pools .pl').forEach((p, i) => { const R = [190, 160, 220][i], P = [97, 131, 113][i];
      p.style.transform = `translate(${f1(R * Math.cos(w / P + i * 2.1))}px,${f1(R * .6 * Math.sin(w / P + i * 2.1))}px)`; });
    r.querySelectorAll('svg.ck-gs g.gc').forEach((col, ci) => {
      const cc = GCOLS[ci], off = T * cc.spd, k0 = Math.ceil((off - 1300) / GPITCH);
      [...col.children].forEach((e, i) => { const k = k0 + i, y = 1150 + k * GPITCH - off;
        if (e.dataset.k !== String(k)) { e.innerHTML = GLYPH[((k + cc.o) % 6 + 6) % 6](Math.abs(k * 13 + ci * 7) + 3); e.dataset.k = String(k); }
        e.setAttribute('transform', `translate(${f1(cc.x + 6 * Math.sin(w / 53 + k))} ${f1(y)})`); });
    });
    const pitch = 250, off = T * 13, k0 = Math.floor(off / pitch);
    r.querySelectorAll('svg.ck-gs g.tape g.tr').forEach((e, i) => { const k = k0 + i;
      if (e.dataset.k !== String(k)) { e.querySelector('text').textContent = LOG[((k % 6) + 6) % 6]; e.dataset.k = String(k); }
      e.setAttribute('transform', `translate(${f1(k * pitch - off)} 1030)`); });
  }
  window.BS_GROUND = { theme: 'chalk', kind: 'chalk', icons: {}, marks: [], routes: [], nodes: [], html, frame };
  if (window.bsInstallGround) window.bsInstallGround();
})();
