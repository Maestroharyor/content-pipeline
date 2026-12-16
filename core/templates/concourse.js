/* concourse: the departures hall at night. Built for projects/race-conditions from his look pick (renders/looks, round 3,
   2026-11-27: "Let's start with a2 first"), look A2 "Departures, improved": an illustrated night terminal (ink outlines,
   KoHo lettering, amber split flaps, runway lights, a plane crossing the window, a polished floor) where every piece of data
   is a row on a split-flap departures board, and the gap is framed in red on the rows themselves. You are teal, Alice is
   amber, a conflict is red, a fix is green; boarding passes print on cream. A theme ON slate (PROJECT.theme 'concourse',
   themeBase ['slate']): slate's engine, views, VS Code, Terminal, chips, arrows and the tracker all apply; folio.js loads
   first for its `scene` kind (one animated SVG or HTML drawing timed by data attributes) and its beat clock.

   ---------- board: the split-flap departures board
     {cols: [chars per column], head?: [labels], rows: [row], tw? 40, th? 58, fs? 36, gap? 30 (between columns, 30), rg? 14
      (between rows), title?, frames?: [{b, r0, r1, cls?, label?}], dots?: true}
     row  {cells: [string], b, cls?: t|a|r|g|w, steps?: [{b, cells: [string|null], cls?}]}
          the row's tiles are blank until b, then each character flips in (left to right, .025 s apart); a step re-flips
          only the characters that change. cls tints the row's lamp (and the row band when the step sets it).
     frames: a red (cls) frame drawn around rows r0..r1 from b, with an optional pill label on its right edge.
     CC.board(id, x, y, o) builds the item with its size: w = sum(cols) x (tw + 4) + gaps + padding, h from the rows.

   ---------- window.CC: drawing helpers for slide authors (SVG strings for `scene` items, HTML for phone screens)
     CC.phone(screen, o)      an iPhone 15 Pro (433 x 892, natural titanium) around a screen's HTML; for a scene item in
                              html mode: SL-free, so its data-* children animate on their beats. o.ink 'dark' for light screens.
     CC.aerly(o)              the Aerly booking screen (LIS → BER, the seat map with 14A, Book now, spinner, Booked sheet)
                              o: {tap, done, sold?, mail?, who?} beats; sold shows "Sold out" instead of the sheet
     CC.tallo(o)              the Tallo banking screen (balance card, Send $800, spinner, Sent sheet / declined)
                              o: {bal: [[beat, '$1,000.00'], …], tap?, done?, fail?, title?, rows?}
     CC.pass(name, col, o)    a boarding pass at the origin (300 x 150)
     CC.stamp(text, b, o)     a rubber stamp that slams on b (o.col, o.w)
     CC.ink(...)              ink-outlined props: desk (the check-in counter = the backend), server, cpu, doc, key, door, car
     CC.flapText(s, x, y, o)  static flap tiles (for drawings: a monitor, a sign)
   ---------- the ground: the terminal's window band (night sky, runway lights drifting, a plane crossing every ~40 s),
     mullions, a faint polished floor in perspective; all low opacity, from absolute time. */
(function () {
  if (!window.SL || !window.FO) throw new Error('concourse: slate.js and folio.js must load first');
  const ON = !!(window.PROJECT && PROJECT.theme === 'concourse');
  const U = SL.util, f1 = U.f1, cl = U.cl, eo = U.eo;
  const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  const HS = n => { const s = Math.sin(n * 127.1 + 11.3) * 43758.5453; return s - Math.floor(s); };
  const C = { ink: '#070B16', amb: '#FFB547', teal: '#5EE0C6', red: '#FF6B5E', grn: '#4BD98C', cream: '#FFF3DE', navy: '#0E1226', blue: '#6CA8FF' };
  const COL = { t: C.teal, a: C.amb, r: C.red, g: C.grn, w: C.cream, b: C.blue };
  let UID = 0;

  /* =========================== board =========================== */
  const bsz = it => { const tw = it.tw || 40, th = it.th || 58, gap = it.gap || 30, rg = it.rg || 14, pad = 24;
    const cw = it.cols.map(n => n * (tw + 4) - 4), w = cw.reduce((a, b) => a + b, 0) + gap * (it.cols.length - 1) + pad * 2 + (it.dots === false ? 0 : 44);
    const hh = it.head ? 40 : 0, tt = it.title ? 52 : 0, h = pad * 2 + tt + hh + it.rows.length * (th + rg) - rg;
    return { tw, th, gap, rg, pad, cw, w, h, hh, tt }; };
  if (ON || !SL.getKind('board')) SL.kind('board', {   // never over another theme's board (quay: docker-vs-kubernetes)
    fx: 'up',
    beats: it => { const s = []; it.rows.forEach(r => { s.push(r.b); (r.steps || []).forEach(q => s.push(q.b)); }); (it.frames || []).forEach(f => s.push(f.b)); return s.filter(FO.isBeat).map(FO.baseBeat); },
    html: it => { const z = bsz(it); let y = z.pad + z.tt;
      // the glyph keeps ~7 px of tile on each side: JetBrains Mono's advance is .6 em
      const fs = Math.min(it.fs || 36, (z.tw - 14) / .6, z.th * .62);
      let o = `<div class="cc-bd" style="width:${z.w}px;height:${z.h}px;--tw:${z.tw}px;--th:${z.th}px;--fs:${fs.toFixed(1)}px">`;
      if (it.title) o += `<div class="tt">${esc(it.title)}</div>`;
      const xs = []; let x = z.pad; z.cw.forEach(w => { xs.push(x); x += w + z.gap; });
      if (it.head) { o += it.head.map((h, i) => `<div class="hd" style="left:${xs[i]}px;top:${y}px">${esc(h)}</div>`).join(''); y += z.hh; }
      it.rows.forEach((r, ri) => {
        o += `<div class="rw" data-r="${ri}" style="top:${y}px;height:${z.th}px"><i class="band"></i>`;
        it.cols.forEach((n, ci) => { for (let k = 0; k < n; k++) o += `<b class="ft" data-c="${ci}" data-k="${k}" style="left:${xs[ci] + k * (z.tw + 4)}px"><s></s><u></u></b>`; });
        if (it.dots !== false) o += `<i class="lamp" style="left:${x - z.gap + 14}px"></i>`;
        o += '</div>'; y += z.th + z.rg; });
      (it.frames || []).forEach((f, fi) => { const y0 = z.pad + z.tt + z.hh + f.r0 * (z.th + z.rg) - 8, y1 = z.pad + z.tt + z.hh + f.r1 * (z.th + z.rg) + z.th + 8;
        o += `<div class="fr ${f.cls || 'r'}" data-f="${fi}" style="top:${y0}px;height:${y1 - y0}px">${f.label ? `<span>${esc(f.label)}</span>` : ''}</div>`; });
      return o + '</div>'; },
    frame: (c, B, it, e) => {
      const K = FO.clock(c, B, it), at = b => (b == null ? K.since : K.atB(b));
      if (!e.__cc) e.__cc = [...e.querySelectorAll('.rw')].map(rw => ({ rw, ft: [...rw.querySelectorAll('.ft')] }));
      it.rows.forEach((r, ri) => {
        const { rw, ft } = e.__cc[ri], a0 = at(r.b), shown = a0 != null && a0 >= 0;
        rw.style.opacity = shown ? 1 : 0; if (!shown) return;
        // the text and the time it last changed, per character
        let cells = r.cells.slice(), cls = r.cls || 'w', tAt = a0; const hist = [{ cells: cells.slice(), a: a0 }];
        (r.steps || []).forEach(q => { const a = at(q.b); if (a != null && a >= 0) { q.cells.forEach((v, i) => { if (v != null) cells[i] = v; }); if (q.cls) cls = q.cls; hist.push({ cells: cells.slice(), a }); } });
        rw.className = 'rw ' + cls + (hist.length > 1 && hist[hist.length - 1].a < .6 ? ' hot' : '');
        ft.forEach(t => { const ci = +t.dataset.c, k = +t.dataset.k, w = it.cols[ci];
          const ch = i => { const s = String(hist[i].cells[ci] || ''); return k < s.length ? s[k] : ' '; };
          let last = 0; for (let i = 1; i < hist.length; i++) if (ch(i) !== ch(i - 1)) last = i;
          const a = hist[last].a - (ci * 3 + k) * .025, q = cl(a / .18, 0, 1), now = ch(hist.length - 1), prev = last ? ch(last - 1) : ' ';
          const txt = q > .5 ? now : prev, s = t.firstChild; if (s.textContent !== txt) s.textContent = txt === ' ' ? '' : txt;
          t.style.transform = q > 0 && q < 1 ? `scaleY(${Math.abs(Math.cos(Math.PI * q)).toFixed(3)})` : '';
          t.classList.toggle('sp', txt === ' ' && w > 0); });
      });
      (it.frames || []).forEach((f, fi) => { const el = e.querySelector(`.fr[data-f="${fi}"]`), a = at(f.b), q = a == null || a < 0 ? 0 : eo(cl(a / .45, 0, 1));
        el.style.opacity = q.toFixed(3); el.style.transform = `scale(${(1.04 - .04 * q).toFixed(4)})`; });
    },
  });

  /* =========================== phone screens (HTML) =========================== */
  const PW = 433, PH = 892, SW = 393, SH = 852;
  function phone(screen, o = {}) {
    const u = 'ccp' + (++UID), ink = o.ink === 'dark' ? '#000' : '#fff';
    const frame = `<svg class="frm" width="${PW + 8}" height="${PH}" viewBox="-4 0 ${PW + 8} ${PH}"><defs><linearGradient id="${u}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#C9C6BF"/><stop offset=".35" stop-color="#8E8B85"/><stop offset=".65" stop-color="#B7B3AC"/><stop offset="1" stop-color="#77746F"/></linearGradient></defs>` +
      `<g fill="url(#${u})"><rect x="-3.5" y="150" width="5" height="34" rx="2"/><rect x="-3.5" y="214" width="5" height="62" rx="2"/><rect x="-3.5" y="290" width="5" height="62" rx="2"/><rect x="${PW - 1.5}" y="238" width="5" height="96" rx="2"/></g>` +
      `<rect width="${PW}" height="${PH}" rx="72" fill="url(#${u})"/><rect x="3" y="3" width="${PW - 6}" height="${PH - 6}" rx="69" fill="#0A0A0A"/></svg>`;
    const sb = `<svg class="sb" viewBox="0 0 ${SW} 54" width="${SW}" height="54"><text x="64" y="35" text-anchor="middle" fill="${ink}" class="tm">${esc(o.time || '9:41')}</text><g fill="${ink}">` +
      '<rect x="291" y="27.5" width="3.2" height="5" rx=".8"/><rect x="296" y="25" width="3.2" height="7.5" rx=".8"/><rect x="301" y="22.5" width="3.2" height="10" rx=".8"/><rect x="306" y="20" width="3.2" height="12.5" rx=".8"/>' +
      '<path d="M323.5 32.4 320.6 29.4a4.2 4.2 0 0 1 5.8 0zM317.8 26.7l1.7 1.7a5.6 5.6 0 0 1 8 0l1.7-1.7a8 8 0 0 0-11.4 0zM315 23.9l1.6 1.7a9.6 9.6 0 0 1 13.8 0l1.6-1.7a12 12 0 0 0-17 0z"/>' +
      `<rect x="338" y="20.5" width="25" height="12" rx="3.6" fill="none" stroke="${ink}" stroke-opacity=".4" stroke-width="1.1"/><rect x="340" y="22.5" width="21" height="8" rx="2"/></g></svg>`;
    const k = (o.w || PW) / PW;
    return `<div class="cc-iph" style="left:${o.x || 0}px;top:${o.y || 0}px;transform:scale(${k.toFixed(5)})"${o.attrs ? ' ' + o.attrs : ''}>${frame}<div class="scr">${screen}${sb}<i class="isl"></i></div></div>`;
  }
  const B_ = (b, fx) => b == null ? '' : ` data-b="${b}"${fx ? ` data-fx="${fx}"` : ''}`;
  const OUT = (b, dim) => b == null ? '' : ` data-out="${b}"${dim != null ? ` data-dim="${dim}"` : ''}`;
  const spin = (from, until) => `<i class="spn" data-spin="1" data-rps="1.4"${from ? ` data-b="${from}" data-fx="fade"` : ''}${until ? ` data-out="${until}"` : ''}></i>`;
  const tapRing = b => b == null ? '' : `<i class="tap" data-b="${b}" data-fx="pop" data-out="${b}" data-dim="0"></i>`;
  /* Review 2 (race-conditions, 2026-11-28): "should look as real as possible... like screenshots from a real phone". Both
     apps follow the structure of real iOS apps of their kind (no brand copied): Aerly is an airline seat-selection screen
     (nav bar, flight summary, legend, cabin map with seat shapes and row numbers in the aisle, a bottom bar with the price
     and the primary button, the home indicator); Tallo is a neobank home (avatar + search, a big balance, round actions,
     a transfer card, today's transactions with merchant icons, the tab bar). Same options as before. */
  const IC = {
    back: '<svg viewBox="0 0 24 24" width="24" height="24"><path d="M15 4 7 12l8 8" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    info: '<svg viewBox="0 0 24 24" width="24" height="24"><circle cx="12" cy="12" r="9.5" fill="none" stroke="currentColor" stroke-width="2"/><path d="M12 11v6M12 7.5v.5" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/></svg>',
    plane: '<svg viewBox="0 0 24 24" width="18" height="18"><path fill="currentColor" d="M21 15.5v-2l-8-5V3.5a1.5 1.5 0 0 0-3 0V8.5l-8 5v2l8-2.5V18l-2 1.5V21l3.5-1 3.5 1v-1.5L13 18v-5z"/></svg>',
    search: '<svg viewBox="0 0 24 24" width="18" height="18"><circle cx="11" cy="11" r="6.5" fill="none" stroke="currentColor" stroke-width="2.2"/><path d="m16 16 4.5 4.5" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/></svg>',
    chart: '<svg viewBox="0 0 24 24" width="22" height="22"><path d="M4 20V10M10 20V4M16 20v-7M22 20H2" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/></svg>',
    card: '<svg viewBox="0 0 24 24" width="22" height="22"><rect x="2.5" y="5" width="19" height="14" rx="3" fill="none" stroke="currentColor" stroke-width="2"/><path d="M2.5 10h19" stroke="currentColor" stroke-width="2"/></svg>',
    plus: '<svg viewBox="0 0 24 24" width="24" height="24"><path d="M12 5v14M5 12h14" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"/></svg>',
    send: '<svg viewBox="0 0 24 24" width="24" height="24"><path d="M7 17 17 7M9 7h8v8" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    down: '<svg viewBox="0 0 24 24" width="24" height="24"><path d="M12 5v13M6 12l6 6 6-6" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    more: '<svg viewBox="0 0 24 24" width="24" height="24"><circle cx="5" cy="12" r="2" fill="currentColor"/><circle cx="12" cy="12" r="2" fill="currentColor"/><circle cx="19" cy="12" r="2" fill="currentColor"/></svg>',
    home: '<svg viewBox="0 0 24 24" width="25" height="25"><path d="M3 11 12 3.5l9 7.5V21h-6v-6H9v6H3z" fill="currentColor"/></svg>',
    invest: '<svg viewBox="0 0 24 24" width="25" height="25"><path d="M3 17 9 11l4 4 8-8M15 7h6v6" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    pay: '<svg viewBox="0 0 24 24" width="25" height="25"><path d="M4 8h14l-3-3M20 16H6l3 3" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    hub: '<svg viewBox="0 0 24 24" width="25" height="25"><rect x="3.5" y="3.5" width="7" height="7" rx="2" fill="none" stroke="currentColor" stroke-width="2"/><rect x="13.5" y="3.5" width="7" height="7" rx="2" fill="none" stroke="currentColor" stroke-width="2"/><rect x="3.5" y="13.5" width="7" height="7" rx="2" fill="none" stroke="currentColor" stroke-width="2"/><rect x="13.5" y="13.5" width="7" height="7" rx="2" fill="none" stroke="currentColor" stroke-width="2"/></svg>',
  };
  const seatSvg = '<svg viewBox="0 0 34 36"><path class="bk" d="M5 4a4 4 0 0 1 4-4h16a4 4 0 0 1 4 4v22H5z"/><rect class="cu" x="1" y="22" width="32" height="12" rx="4"/></svg>';
  /* Aerly: seat selection for LIS → BER, AY214, Fri 12 Dec; every seat taken but 14A */
  /* Aerly after booking (race-conditions review 5: "They've already booked. Shouldn't this be the confirmation screen"):
     the trip page an airline app lands on, a confirmed banner, the trip card with passenger, seat, gate and boarding time,
     the wallet and boarding-pass buttons; o.pax names the passenger, o.ref the booking reference, o.mail the email banner */
  function aerlyConf(o) {
    const g = (k, v) => `<div><small>${k}</small><b>${esc(v)}</b></div>`;
    return `<div class="ae cf"><div class="nav"><i class="ic">${IC.back}</i><b>Your trip</b><i class="ic">${IC.info}</i></div>` +
      `<div class="okb"><i>✓</i><div><b>Booking confirmed</b><span>Ref ${esc(o.ref || 'K7Q2XM')} · Paid $189</span></div></div>` +
      `<div class="tcard"><div class="rt"><div><b>LIS</b><span>07:40</span></div><div class="ln"><i></i>${IC.plane}<i></i><small>3h 45m</small></div><div class="r"><b>BER</b><span>11:25</span></div></div>` +
      `<div class="meta">AY214 · Fri 12 Dec · Economy</div><div class="gr">${g('Passenger', o.pax || 'You')}${g('Seat', '14A')}${g('Gate', 'B12')}${g('Boards', '07:05')}</div>` +
      `<div class="qr">${Array.from({ length: 49 }, (_, i) => `<i${HS(i * 7.3 + [...(o.ref || 'K')].reduce((a, c) => a + c.charCodeAt(0), 0)) > .5 ? ' class="on"' : ''}></i>`).join('')}</div></div>` +
      `<div class="wal"><span></span>Add to Apple Wallet</div><div class="sec">View boarding pass</div><i class="hi"></i>` +
      (o.mail ? `<div class="note"${B_(o.mail, 'drop')}><i>${IC.plane}</i><div><p><b>AERLY</b><small>now</small></p><strong>Booking confirmed</strong><span>Seat 14A on AY214, LIS → BER, Fri 12 Dec</span></div></div>` : '') + '</div>';
  }
  function aerly(o = {}) {
    if (o.conf) return aerlyConf(o);
    const seat = (r, s) => { const free = r === 14 && s === 'A';
      return `<i class="st${free ? ' free' : ''}"${free && o.sold ? ` data-on="${o.sold}"` : ''}>${seatSvg}</i>`; };
    const rows = [11, 12, 13, 14, 15, 16].map(r => `<div class="sr">${['A', 'B', 'C'].map(s => seat(r, s)).join('')}<span>${r}</span>${['D', 'E', 'F'].map(s => seat(r, s)).join('')}</div>`).join('');
    return `<div class="ae"><div class="nav"><i class="ic">${IC.back}</i><b>Select seat</b><i class="ic">${IC.info}</i></div>` +
      `<div class="fl"><div class="rt"><div><b>LIS</b><span>07:40</span></div><div class="ln"><i></i>${IC.plane}<i></i><small>3h 45m</small></div><div class="r"><b>BER</b><span>11:25</span></div></div>` +
      `<div class="meta">AY214 · Fri 12 Dec · Economy · 1 adult</div></div>` +
      `<div class="lg"><span><i class="st free">${seatSvg}</i>Available</span><span><i class="st sel">${seatSvg}</i>Selected</span><span><i class="st">${seatSvg}</i>Taken</span></div>` +
      `<div class="left"${o.left ? B_(o.left, 'pop') : ''}>Only 1 seat left</div>` +
      `<div class="cab"><div class="hd"><span>A</span><span>B</span><span>C</span><em></em><span>D</span><span>E</span><span>F</span></div>${rows}<div class="ex l">EXIT</div><div class="ex r">EXIT</div></div>` +
      `<div class="bar"><div class="pick"><span>Seat 14A · Window</span><b>$189</b></div>` +
      `<div class="btn"${o.tap ? ` data-on="${o.tap}"` : ''}>Book now${o.tap ? spin(o.tap, o.done) : ''}</div>${tapRing(o.tap)}<i class="hi"></i></div>` +
      (o.done && !o.sold ? `<div class="sheet ok"${B_(o.done, 'rise')}><u></u><i>✓</i><b>Booked</b><span>Seat 14A · AY214 · LIS → BER</span><small>Confirmation sent to your email</small></div>` : '') +
      (o.sold ? `<div class="sheet no"${B_(o.sold, 'rise')}><u></u><i>✕</i><b>Sold out</b><span>Seat 14A was just taken</span><small>No charge was made</small></div>` : '') +
      (o.mail ? `<div class="note"${B_(o.mail, 'drop')}><i>${IC.plane}</i><div><p><b>AERLY</b><small>now</small></p><strong>Booking confirmed</strong><span>Seat 14A on AY214, LIS → BER, Fri 12 Dec</span></div></div>` : '') + '</div>';
  }
  /* Tallo: the home screen of a neobank, with a transfer ready to send */
  function tallo(o = {}) {
    const bal = (o.bal || [[null, '$1,000.00']]).map(([b, v], i, a) => `<b class="bv"${i ? B_(b, 'fade') : ''}${i < a.length - 1 ? OUT(a[i + 1][0]) : ''}>${esc(v)}</b>`).join('');
    const MER = { 'Corner Coffee': ['☕', '#6B4A2E'], 'Northwind Payroll': ['💼', '#2F5BD3'], 'Green Grocer': ['🥬', '#1F8A4C'] };
    const rows = (o.rows || [['Corner Coffee', '−$4.80'], ['Northwind Payroll', '+$3,250.00'], ['Green Grocer', '−$62.17']]).map(([m, v], i) => {
      const [g, c] = MER[m] || ['•', '#444']; return `<div class="tx"><i style="background:${c}">${g}</i><div><span>${esc(m)}</span><small>${['Today, 08:14', 'Yesterday', 'Mon 8 Dec'][i] || ''}</small></div><b${v[0] === '+' ? ' class="in"' : ''}>${esc(v)}</b></div>`; }).join('');
    const user = o.user || 'Sam', to = o.to || 'Leo Park', ini = to.split(' ').map(s => s[0]).join('');
    return `<div class="ta"><div class="top"><i class="av">${esc(user[0])}</i><div class="srch">${IC.search}<span>Search</span></div><i class="ic">${IC.chart}</i><i class="ic">${IC.card}</i></div>` +
      `<div class="hero"><span>Personal · USD</span><div class="bals">${bal}</div><i class="pill">Accounts</i></div>` +
      `<div class="acts">${[['plus', 'Add money'], ['send', 'Send'], ['down', 'Withdraw'], ['more', 'More']].map(([k, l]) => `<div><i>${IC[k]}</i><span>${l}</span></div>`).join('')}</div>` +
      `<div class="xfer"><i class="av2">${esc(ini)}</i><div><span>To</span><b>${esc(to)}</b></div><div class="amt">${esc(o.amt || '$800.00')}</div></div>` +
      `<div class="btn"${o.tap ? ` data-on="${o.tap}"` : ''}>${esc(o.cta || 'Send')}${o.tap ? spin(o.tap, o.done || o.fail) : ''}</div>${tapRing(o.tap)}` +
      `<div class="act"><p><b>Transactions</b><span>See all</span></p>${rows}</div>` +
      `<div class="tab">${[['home', 'Home', 1], ['invest', 'Invest'], ['pay', 'Payments'], ['card', 'Cards'], ['hub', 'Hub']].map(([k, l, on]) => `<div${on ? ' class="on"' : ''}>${IC[k]}<span>${l}</span></div>`).join('')}<i class="hi"></i></div>` +
      (o.done ? `<div class="sheet ok"${B_(o.done, 'rise')}><u></u><i>✓</i><b>Sent</b><span>${esc(o.amt || '$800.00')} to ${esc(to)}</span><small>Arrives in seconds</small></div>` : '') +
      (o.fail ? `<div class="sheet no"${B_(o.fail, 'rise')}><u></u><i>✕</i><b>Declined</b><span>Insufficient funds</span><small>Your balance is too low for this transfer</small></div>` : '') + '</div>';
  }

  /* =========================== SVG props (ink outlines, KoHo) =========================== */
  const kt = (x, y, s, size = 30, cls = '', anchor = 'middle') => `<text class="cc-k ${cls}" x="${f1(x)}" y="${f1(y)}" text-anchor="${anchor}" style="font-size:${size}px">${s}</text>`;
  const mt = (x, y, s, size = 26, cls = '', anchor = 'middle') => `<text class="cc-m ${cls}" x="${f1(x)}" y="${f1(y)}" text-anchor="${anchor}" style="font-size:${size}px">${s}</text>`;
  const ir = (x, y, w, h, fill, r = 12, sw = 6) => `<rect x="${f1(x)}" y="${f1(y)}" width="${f1(w)}" height="${f1(h)}" rx="${r}" fill="${fill}" stroke="${C.ink}" stroke-width="${sw}" stroke-linejoin="round"/>`;
  function flapText(s, x, y, o = {}) { const w = o.w || 34, h = o.h || 50, fs = o.fs || 34;
    return [...s].map((ch, i) => `<g transform="translate(${f1(x + i * (w + 4))} ${f1(y)})"><rect width="${w}" height="${h}" rx="4" fill="#15192A" stroke="${C.ink}" stroke-width="3"/><path d="M0 ${h / 2}H${w}" stroke="${C.ink}" stroke-width="2"/>${ch === ' ' ? '' : `<text x="${w / 2}" y="${h * .74}" text-anchor="middle" class="cc-f" style="font-size:${fs}px">${esc(ch)}</text>`}</g>`).join(''); }
  function pass(name, col, o = {}) { const seat = o.seat || '14A', route = o.route || 'AERLY · LIS → BER';
    return `<g class="cc-pass">${ir(0, 0, 300, 150, C.cream, 12, 5)}<rect width="300" height="34" rx="10" fill="${col}" stroke="${C.ink}" stroke-width="5"/>` +
      kt(16, 25, route, 20, '', 'start') + `<path d="M214 40V146" stroke="${C.ink}" stroke-width="3" stroke-dasharray="7 6"/>` +
      kt(16, 76, 'PASSENGER', 20, 'mu', 'start') + kt(16, 120, name, 36, '', 'start') + kt(257, 70, 'SEAT', 18, 'mu') + kt(257, 124, seat, 38) + '</g>'; }
  function stamp(text, b, o = {}) { const w = o.w || 380, col = o.col || C.red;
    return `<g data-b="${b}" data-fx="slam"><rect x="${-w / 2}" y="-44" width="${w}" height="88" rx="10" fill="${C.cream}" fill-opacity=".92" stroke="${col}" stroke-width="9"/>` +
      `<text x="0" y="22" text-anchor="middle" class="cc-st" style="fill:${col};font-size:${o.fs || 60}px">${esc(text)}</text></g>`; }
  /* the check-in counter as the backend: a desk with a monitor (flap text) and a pass printer slot */
  function desk(x, y, o = {}) { const w = o.w || 520;
    return `<g class="cc-desk" transform="translate(${f1(x)} ${f1(y)})"><ellipse cx="${w / 2}" cy="262" rx="${w / 2 + 10}" ry="16" fill="#000" opacity=".25"/>` +
      ir(0, 60, w, 56, '#5568B5', 10, 7) + ir(w * .2, 46, w * .6, 22, '#20284A', 8, 5) + ir(24, 116, w - 48, 140, '#3B4B8F', 0, 7) +
      ir(w / 2 - 120, 150, 240, 64, C.cream, 10, 5) + kt(w / 2, 194, esc(o.label || 'Backend'), 34) +
      (o.monitor ? `<path d="M${w / 2} 46V-6" stroke="${C.ink}" stroke-width="8"/>` + ir(w / 2 - 170, -126, 340, 124, C.navy, 12, 7) : '') + '</g>'; }
  function server(x, y, o = {}) { const w = o.w || 150, h = o.h || 190, n = o.n || 4;
    return `<g transform="translate(${f1(x)} ${f1(y)})">${ir(0, 0, w, h, '#2A3566', 12, 6)}` +
      Array.from({ length: n }, (_, i) => { const yy = 18 + i * ((h - 30) / n); return ir(14, yy, w - 28, (h - 30) / n - 10, '#1B2348', 6, 4) + `<circle cx="${w - 34}" cy="${f1(yy + ((h - 30) / n - 10) / 2)}" r="6" fill="${i ? '#5EE0C6' : C.amb}"/>`; }).join('') +
      (o.label ? kt(w / 2, h + 40, esc(o.label), 28, 'lt') : '') + '</g>'; }
  function cpu(x, y, s = 1, o = {}) { const w = 220 * s;
    return `<g transform="translate(${f1(x)} ${f1(y)}) scale(${s})">` + Array.from({ length: 6 }, (_, i) => `<path d="M${40 + i * 28} -22V0M${40 + i * 28} 220V242M-22 ${40 + i * 28}H0M220 ${40 + i * 28}H242" stroke="#9AA7D6" stroke-width="8" stroke-linecap="round"/>`).join('') +
      ir(0, 0, 220, 220, '#2A3566', 18, 7) + ir(34, 34, 152, 152, '#3B4B8F', 12, 5) + (o.label !== false ? kt(110, 124, esc(o.label || 'CPU'), 40, 'lt') : '') + '</g>'; }
  function doc(x, y, lines, o = {}) { const w = o.w || 300, h = o.h || 40 + lines.length * 40;
    return `<g transform="translate(${f1(x)} ${f1(y)})">${ir(0, 0, w, h, o.fill || C.cream, 14, 6)}<path d="M${w - 44} 0V40H${w}" fill="none" stroke="${C.ink}" stroke-width="5"/>` +
      lines.map((l, i) => `<text class="cc-m dk" x="22" y="${48 + i * 40}" style="font-size:${o.fs || 24}px">${l}</text>`).join('') + '</g>'; }
  function key(x, y, s = 1, col = C.amb) { return `<g transform="translate(${f1(x)} ${f1(y)}) scale(${s})"><circle cx="0" cy="0" r="26" fill="${col}" stroke="${C.ink}" stroke-width="6"/><circle cx="0" cy="0" r="9" fill="${C.navy}" stroke="${C.ink}" stroke-width="4"/>` +
    `<path d="M24 -6H96V8H84V24H72V8H60V20H48V8H24Z" fill="${col}" stroke="${C.ink}" stroke-width="6" stroke-linejoin="round"/></g>`; }
  function person(src, x, y, h, o = {}) { const w = h * (o.ar || 1);
    return `<image href="${esc(window.passet ? passet('avatars/' + src + '.svg') : 'assets/avatars/' + src + '.svg')}" x="${f1(x - w / 2)}" y="${f1(y - h)}" width="${f1(w)}" height="${f1(h)}"${o.flip ? ` transform="translate(${f1(2 * x)} 0) scale(-1 1)"` : ''}/>`; }
  function tag(x, y, text, col, o = {}) { const w = o.w || (text.length * (o.fs || 26) * .55 + 44), h = o.h || 48;
    return `<g transform="translate(${f1(x - w / 2)} ${f1(y - h / 2)})">${ir(0, 0, w, h, col, h / 2, 4)}${kt(w / 2, h / 2 + (o.fs || 26) * .36, esc(text), o.fs || 26)}</g>`; }
  /* an arrowhead on a straight drawn path (house rule: requests move as arrowheads on straight paths) */
  const arrow = (d, b, col = 'w', o = {}) => `<path class="cc-ln ${col}" d="${d}" pathLength="1" data-draw="${b}" data-d="${o.d || .6}" data-arrow="${'tagr'.includes(col) ? col : 'w'}"${o.out ? ` data-out="${o.out}"` : ''}/>`;

  /* a board item with its size computed (x, y = top-left in world coords; o.cx: x is its centre) */
  const board = (id, x, y, o) => { const z = bsz(o); return Object.assign({ id, k: 'board', x: o.cx ? x - z.w / 2 : x, y, w: z.w, h: z.h }, o); };
  window.CC = { C, COL, board, phone, aerly, tallo, pass, stamp, desk, server, cpu, doc, key, person, tag, flapText, kt, mt, ir, arrow, esc, f1, HS };

  if (!ON) return;
  /* =========================== the ground =========================== */
  const W = 1920, H = 1080;
  function html() {
    const lights = Array.from({ length: 28 }, (_, i) => `<circle class="lt${i % 5 ? '' : ' c'}" r="${f1(2.5 + HS(i) * 2.5)}"/>`).join('');
    const tiles = Array.from({ length: 15 }, (_, i) => `<path d="M${960 + (i - 7) * 70} 820L${960 + (i - 7) * 330} 1080"/>`).join('') + [860, 920, 1000].map(y => `<path d="M0 ${y}H1920"/>`).join('');
    const u = 'ccsky' + (++UID);
    return `<div class="cc-g"><svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="none"><defs><linearGradient id="${u}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0A1230"/><stop offset="1" stop-color="#13204A"/></linearGradient></defs>` +
      `<rect class="sky" x="0" y="0" width="${W}" height="250" fill="url(#${u})"/><g class="lts">${lights}</g>` +
      `<g class="plane"><path d="M0 0l120-8 60-34h22l-30 34 90-6 22-18h14l-10 22 10 22h-14l-22-18-90-6 30 34h-22l-60-34-120-8z"/></g>` +
      `<path class="mul" d="M0 250H1920M320 0V250M640 0V250M960 0V250M1280 0V250M1600 0V250"/><g class="tl">${tiles}</g></svg><i class="pool a"></i><i class="pool b"></i></div>`;
  }
  function frame(g, T) {
    const r = g.querySelector('.cc-g'); if (!r) return;
    r.querySelectorAll('.lts circle').forEach((l, i) => { const x = (2200 + HS(i) * 2200 - T * (22 + HS(i + 3) * 18)) % 2200 - 140;
      l.setAttribute('cx', f1(x)); l.setAttribute('cy', f1(212 + HS(i + 9) * 26)); l.style.opacity = (.3 + .5 * Math.abs(Math.sin(T * 1.6 + i))).toFixed(2); });
    const ph = (T % 41) / 41, pl = r.querySelector('.plane');   // one crossing every 41 s, 12 s long
    const k = ph * 41 / 12; pl.style.opacity = k < 1 ? (Math.min(k, 1 - k) * 6 > 1 ? .5 : Math.min(k, 1 - k) * 3).toFixed(2) : 0;
    pl.setAttribute('transform', `translate(${f1(-320 + k * 2560)} ${f1(150 - k * 70)}) scale(.7)`);
    r.querySelectorAll('.pool').forEach((p, i) => { const R = [180, 150][i], P = [97, 131][i], w = 2 * Math.PI * T; p.style.transform = `translate(${f1(R * Math.cos(w / P + i * 2.4))}px,${f1(R * .5 * Math.sin(w / P + i * 2.4))}px)`; });
  }
  window.BS_GROUND = { theme: 'concourse', kind: 'concourse', icons: {}, marks: [], routes: [], nodes: [], html, frame };
  if (window.bsInstallGround) window.bsInstallGround();
})();
