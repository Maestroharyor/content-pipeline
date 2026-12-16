/* twilight: illustrated analogy scenes + clean tech diagrams on one moving dusk sky (core/styles/twilight.css). Built for
   projects/localhost-vs-0000 review 1, his pick of the four redesign families: "I lke illustrated and tech", with an iso
   switch "when needed to show clearer diagram". A theme ON slate (PROJECT.theme 'twilight', themeBase ['slate', 'drafting']):
   slate's engine, split / ON pushes, VS Code / Terminal / Chrome / iPhone, arrows and the tracker all apply; this file adds

   ---------- bld: the building, one slide whose states animate on beats (review 1: "the image transitions several times
   instead of animating in or out the changes since we're using same diagram")
     {k:'bld', x, y, w, h, b?, offices: [{port, b?, lit?, dim?, robot?: {b, out?, sign?: [[beat, text], …], c?}}],
      doors: {main?, staff?, side?}: {ip, label, b?, st?: [[beat, 'lit'|'dim'|'no'|'on'], …]},
      desk?: {b?, st?}, env?: {tag, b, path: [[beat, point, opts?], …]}, bubbles?: [{id, b, until?, at: point, text, c?}],
      wires?: [{office, b, doors: ['staff', …], until?}], stamp?: {b, text}}
     The drawing is 1600 x 820 (viewBox), scaled to the item box (keep w:h at 1.95 for no letterbox).
     Points: 'street-l' 'main' 'lobby' 'desk' 'stairs' 'up' 'o0'… (in front of office n) 'staff' 'street-r' 'side-out' 'side'.
     A path entry's opts: {bad: true} tints the envelope red (a refused bounce), {tag: 'text'} relabels it.
   ---------- flow: numbered tech nodes, flowing arrows, a packet that hops on beats, an optional iso tilt
     {k:'flow', x, y, w, h, nodes: [{icon, h, s, c, b?}], hops?: [beat, …] (hop i = node i → i+1), back?: {b, from, to}
      (a red bounce from node `from` back to `to`), iso?: [beatOn, beatOff?], layers?: [label per node], pk?: 'GET /'}
   ---------- the ground: a dusk sky that moves (stars twinkle, clouds drift, an aurora band sweeps, a far skyline with
   windows switching on and off). No grid lines (review 1). */
(function () {
  if (!window.SL) throw new Error('twilight: core/templates/slate.js must load first');
  const ON = !!(window.PROJECT && PROJECT.theme === 'twilight');
  if (!ON) return;
  const U = SL.util, f1 = U.f1, cl = U.cl, eo = U.eo;
  const eio = x => { x = cl(x, 0, 1); return x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; };
  const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  const INK = '#1A1238';
  const C = { lo: '#7CF2B8', g: '#7CF2B8', wifi: '#6EC1FF', b: '#6EC1FF', eth: '#FFC98B', a: '#FFC98B', o: '#FF8A5C', r: '#FF6B81', t: '#5FE0EA', v: '#B896FF', mute: '#8E86B8' };
  const DOORC = { main: C.wifi, staff: C.lo, side: C.eth };

  /* beat clock shared by the kinds: seconds since a beat (or since `b` seconds into the slide), -1 before, 99 on a poster */
  function clock(c, B, it) {
    const t = c.local;
    const atB = b => {
      if (b == null) return null;
      if (typeof b === 'number') return t - b;
      const v = B.at(b, .5, .6, 'enter', { focal: false });
      return v.beat || B.on ? t - v.s : (v.p >= 1 ? 99 : -1);
    };
    const ramp = (b, d = .45) => { const x = atB(b); return x == null ? 0 : eo(cl(x / d, 0, 1)); };
    // [[beat, value], …] → {v: the latest value reached, prev, k: its ramp}
    const state = (list, d = .4) => {
      let cur = null, prev = null, k = 1;
      (list || []).forEach(([b, v]) => { const x = atB(b); if (x != null && x >= 0) { prev = cur; cur = v; k = eo(cl(x / d, 0, 1)); } });
      return { v: cur, prev, k };
    };
    const r0 = it.__pre ? { s: -99 } : U.enterAt(c, B, it, .6);
    const s0 = it.__pre ? -99 : (r0.beat || B.on ? r0.s : null);
    const since = s0 == null ? (r0.p >= 1 ? 99 : r0.p * 2) : t - s0;
    return { t, atB, ramp, state, since };
  }

  /* ================================ the building ================================ */
  const VB = { w: 1600, h: 790, y: 30 };   // the sidewalk is a 10px lip under the base (review 4: "wasted space at the bottom")
  /* env (one walker) or envs (several: review 3 "This just disappears": the refused case walks a second envelope instead of
     teleporting the first one back out of the office it just reached) */
  const envsOf = it => [].concat(it.envs || (it.env ? [it.env] : []));
  const STW = 220;
  const L = { x0: 260, x1: 1340, wall: 22, eave: 150, apex: 36, top0: 172, top1: 452, slab: 474, gnd1: 758, base: 780 };
  const officeX = (n, i) => { const a = L.x0 + L.wall, b = L.x1 - L.wall - STW, w = (b - a) / n; return a + w * i + w / 2; };   // the right STW px hold the stairs well
  const POINTS = n => {
    const p = { 'street-l': [70, 742], main: [200, 742], lobby: [380, 742], desk: [570, 742], stairs: [1090, 742], up: [1220, 434],
      staff: [1440, 742], 'street-r': [1560, 742], 'side-out': [240, 434], side: [340, 434], 'staff-in': [1240, 742], 'desk-r': [1000, 742] };   // desk-r: beside the desk coming from the staff door, never through it
    for (let i = 0; i < n; i++) p['o' + i] = [officeX(n, i), 434];
    return p;
  };
  const envelope = tag => `<g class="dk-env"><g class="bd"><rect x="-38" y="-30" width="76" height="52" rx="8" class="ep"/>
    <path d="M-36 -26L0 4L36 -26" class="ef"/><circle cx="-12" cy="-2" r="4" class="ink"/><circle cx="12" cy="-2" r="4" class="ink"/>
    <path class="lg l1" d="M-14 22v16"/><path class="lg l2" d="M14 22v16"/></g>
    <g class="tg" transform="translate(0 -66)"><rect class="tgr" x="-110" y="-24" width="220" height="44" rx="22"/><text class="tgt" x="0" y="8">${esc(tag || '')}</text></g></g>`;
  const robot = () => `<g class="dk-rb"><rect x="-38" y="-86" width="76" height="86" rx="14" class="rbb"/><rect x="-26" y="-73" width="52" height="28" rx="8" class="rbf"/>
    <circle class="eye" cx="-11" cy="-59" r="6"/><circle class="eye" cx="11" cy="-59" r="6"/><rect x="-22" y="-32" width="44" height="6" rx="3" class="eye" opacity=".7"/>
    <rect x="-22" y="-20" width="44" height="6" rx="3" class="eye" opacity=".4"/><path d="M0 -86v-14" class="ant"/><circle cx="0" cy="-104" r="6" class="eye"/></g>`;
  const person = col => `<g class="dk-ps"><circle cx="0" cy="-116" r="28" class="skin"/><path d="M-28 -124q28 -38 56 0" class="hair"/>
    <rect x="-36" y="-86" width="72" height="80" rx="28" fill="${col}" class="ol"/><circle cx="-9" cy="-116" r="3.5" class="ink"/><circle cx="9" cy="-116" r="3.5" class="ink"/>
    <path d="M-8 -103q8 6 16 0" class="mouth"/></g>`;
  // a door in a side wall (x = the wall's inner edge), y = its top; the leaf swings out as a scaleX
  const wallDoor = (id, x, y, hgt, c) => `<g class="dk-door" data-d="${id}" style="--c:${c}"><rect class="fr" x="${x}" y="${y}" width="${L.wall}" height="${hgt}"/>
    <rect class="lf" x="${x}" y="${y}" width="${L.wall}" height="${hgt}" style="transform-origin:${x}px ${y}px"/><rect class="glow" x="${x - 6}" y="${y - 6}" width="${L.wall + 12}" height="${hgt + 12}" rx="6"/>
    <path class="nx" d="M${x - 20} ${y + hgt / 2 - 32}l${L.wall + 40} 64M${x + L.wall + 20} ${y + hgt / 2 - 32}l${-L.wall - 40} 64"/></g>`;
  const pill = (id, x, y, w, c, a, b) => `<g class="dk-pill" data-p="${id}" transform="translate(${x} ${y})"><rect x="${-w / 2}" y="0" width="${w}" height="86" rx="16" fill="${c}" class="ol"/>
    <text class="pa" x="0" y="36">${esc(a)}</text><text class="pb" x="0" y="68">${esc(b)}</text></g>`;

  SL.kind('bld', {
    fx: 'none',
    beats: it => {
      const out = [it.b];
      (it.offices || []).forEach(o => { out.push(o.b, o.lit, o.dim); if (o.robot) { out.push(o.robot.b, o.robot.out); (o.robot.sign || []).forEach(s => out.push(s[0])); } });
      Object.values(it.doors || {}).forEach(d => { out.push(d.b); (d.st || []).forEach(s => out.push(s[0])); });
      if (it.desk) { out.push(it.desk.b); (it.desk.st || []).forEach(s => out.push(s[0])); }
      envsOf(it).forEach(v => { out.push(v.b, v.until); v.path.forEach(s => out.push(s[0])); });
      (it.cam || []).forEach(k => out.push(k[0]));
      (it.bubbles || []).forEach(q => out.push(q.b, q.until));
      (it.wires || []).forEach(q => out.push(q.b, q.until));
      if (it.stamp) out.push(it.stamp.b, it.stamp.until);
      if (it.fake) out.push(it.fake.b, it.fake.no);
      return out.filter(b => b && typeof b !== 'number');
    },
    html: it => {
      const n = (it.offices || []).length, D = it.doors || {};
      const offs = (it.offices || []).map((o, i) => {
        const x = officeX(n, i);
        return `<g class="dk-off" data-o="${i}"><rect class="ofl" x="${x - 120}" y="${L.top0}" width="240" height="${L.top1 - L.top0}"/>
          <g transform="translate(${x - 70} ${L.top0 + 14})"><rect width="140" height="50" rx="10" class="plate"/><text class="pt" x="70" y="36">${esc(o.port)}</text></g>
          <g class="od"><rect x="${x - 92}" y="${L.top1 - 150}" width="100" height="150" rx="8" class="odf"/><rect class="odl" x="${x - 92}" y="${L.top1 - 150}" width="100" height="150" rx="8" style="transform-origin:${x - 92}px 0"/><circle cx="${x - 10}" cy="${L.top1 - 74}" r="7" class="knob"/></g>
          ${o.robot ? `<g class="rbw" data-x="${x + 62}">${robot()}</g><g transform="translate(${x} ${L.top1 - 178})"><g class="sg"><rect class="sgr" x="-100" y="-22" width="200" height="42" rx="10"/><text class="sgt" x="0" y="8"></text></g></g>` : ''}</g>`;
      }).join('');
      const parts = (n ? (L.x1 - L.wall - STW - L.x0 - L.wall) / n : 0);
      const walls = Array.from({ length: Math.max(0, n - 1) }, (_, i) => `<rect class="cr" x="${L.x0 + L.wall + parts * (i + 1) - 8}" y="${L.top0}" width="16" height="${L.top1 - L.top0}"/>`).join('');
      const stairs = `<path class="st" d="M${L.x1 - L.wall - STW + 10} ${L.gnd1}${Array.from({ length: 7 }, (_, k) => `v${-(L.gnd1 - L.slab) / 7}h${(STW - 30) / 7}`).join('')}"/>`;
      const doors = (D.main ? wallDoor('main', L.x0, L.gnd1 - 180, 180, DOORC.main) : '') + (D.staff ? wallDoor('staff', L.x1 - L.wall, L.gnd1 - 180, 180, DOORC.staff) : '') +
        (D.side ? wallDoor('side', L.x0, L.top1 - 176, 176, DOORC.side) : '');
      const sideSt = D.side ? `<path class="fe" d="M${L.x0 - 40} ${L.base}V${L.top1 - 30}M${L.x0 - 12} ${L.base}V${L.top1 - 30}${Array.from({ length: 11 }, (_, k) => `M${L.x0 - 40} ${L.base - 16 - k * 30}h28`).join('')}"/><rect class="fe2" x="${L.x0 - 54}" y="${L.top1 - 4}" width="54" height="10"/>` : '';
      const pills = (D.main ? pill('main', 112, 560, 200, DOORC.main, D.main.label || 'main entrance', D.main.ip || '') : '') +
        (D.staff ? pill('staff', 1478, 560, 200, DOORC.staff, D.staff.label || 'staff only', D.staff.ip || '') : '') +
        (D.side ? pill('side', 112, 280, 200, DOORC.side, D.side.label || 'side door', D.side.ip || '') : '');
      const desk = it.desk ? `<g class="dk-desk"><g transform="translate(${L.x0 + 560} ${L.gnd1})">${person('#7CB8FF')}</g>
        <rect class="dsk" x="${L.x0 + 440}" y="${L.gnd1 - 92}" width="240" height="92" rx="12"/><text class="dskt" x="${L.x0 + 560}" y="${L.gnd1 - 36}">${esc(it.desk.label || 'OS · reception')}</text></g>` : '';
      const wires = (it.wires || []).map((w, i) => {
        const x = officeX(n, w.office);
        return w.doors.map(d => {
          /* review 6 ("should be readable … dashes and not straight lines … the color contrast is bad"): every wire runs in its
             own lane over the dark room, never on the cream floor. The staff and main wires drop through the floor into the lower
             room (staff in the top lane, main 20 px under it); the side door's wire stays in the upper room, just above the floor.
             A second office's wires run 8 px further out. */
          const o = w.office * 8, wl = L.x0 + L.wall + 18 + o, wr = L.x1 - L.wall - 18 - o;
          const path = d === 'side' ? `M${x} ${L.top1 - 4}V${L.top1 - 18 - o}H${wl}V${L.top1 - 88}`
            : d === 'main' ? `M${x} ${L.top1}V${L.slab + 40 + o}H${wl}V${L.gnd1 - 90}`
            : `M${x} ${L.top1}V${L.slab + 20 + o}H${wr}V${L.gnd1 - 90}`;
          return `<path class="dk-wireu" data-w="${i}" d="${path}"/><path class="dk-wire" data-w="${i}" d="${path}" style="--c:${DOORC[d]}"/>`;
        }).join('');
      }).join('');
      const bubbles = (it.bubbles || []).map(q => `<g class="dk-bub" data-q="${q.id}"><rect class="br" x="0" y="-52" width="10" height="64" rx="22"/><path class="bt" d="M30 12l14 18l8 -18z"/><text class="bx" x="24" y="-10">${esc(q.text)}</text></g>`).join('');
      const fk = it.fake ? (() => { const x = L.x1 - L.wall - 4, y = L.top1 - 160; return `<g class="dk-fake"><path class="fd" d="M${x} ${y + 160}V${y}h-110V${y + 160}" pathLength="1000"/>` +
        `<g class="mk"><rect x="-10" y="-70" width="20" height="60" rx="4" transform="rotate(30)"/><path d="M0 0l-6-12h12z" transform="rotate(30)"/></g>` +
        `<path class="fx" d="M${x - 95} ${y + 40}l80 80M${x - 15} ${y + 40}l-80 80"/></g>`; })() : '';
      const stamp = it.stamp ? `<g class="dk-stamp" transform="translate(${it.stamp.x || 800} ${it.stamp.y || 330}) rotate(-6)"><rect x="-330" y="-58" width="660" height="104" rx="16"/><text x="0" y="18">${esc(it.stamp.text)}</text></g>` : '';
      return `<svg class="dk-bld" viewBox="0 ${VB.y} ${VB.w} ${VB.h - VB.y}" preserveAspectRatio="xMidYMid meet"><g class="dk-cam">
        <rect class="sw" x="0" y="${L.base}" width="${VB.w}" height="${VB.h - L.base}"/>
        <g class="shell"><rect class="in2" x="${L.x0}" y="${L.top0 - 22}" width="${L.x1 - L.x0}" height="${L.base - L.top0 + 22}"/>
        <rect class="in0" x="${L.x0 + L.wall}" y="${L.top0}" width="${L.x1 - L.x0 - 2 * L.wall}" height="${L.top1 - L.top0}"/>
        <rect class="in1" x="${L.x0 + L.wall}" y="${L.slab}" width="${L.x1 - L.x0 - 2 * L.wall}" height="${L.gnd1 - L.slab}"/>
        <path class="roof" d="M${L.x0 - 40} ${L.eave}L800 ${L.apex}L${L.x1 + 40} ${L.eave}Z"/>
        ${walls}${offs}
        <rect class="cr" x="${L.x0}" y="${L.top1}" width="${L.x1 - L.x0}" height="${L.slab - L.top1}"/>${stairs}
        <rect class="cr" x="${L.x0}" y="${L.eave}" width="${L.wall}" height="${L.base - L.eave}"/><rect class="cr" x="${L.x1 - L.wall}" y="${L.eave}" width="${L.wall}" height="${L.base - L.eave}"/>
        <rect class="cr" x="${L.x0}" y="${L.gnd1}" width="${L.x1 - L.x0}" height="${L.base - L.gnd1}"/>
        <g transform="translate(800 112)"><rect x="-150" y="-30" width="300" height="56" rx="12" class="addr" data-fit="1"/><text class="addrt" x="0" y="10">${esc(it.address || 'your computer')}</text></g></g>
        ${sideSt}${doors}${wires}${fk}${desk}${pills}${stamp}${bubbles}
        ${envsOf(it).map((v, i) => `<g class="dk-envw" data-v="${i}">${envelope(v.tag)}</g>`).join('')}</g></svg>`;
    },
    frame: (c, B, it, e) => {
      const K = clock(c, B, it), t = K.t, n = (it.offices || []).length, PT = POINTS(n);
      const svg = e.querySelector('svg.dk-bld');
      const ad = svg.querySelector('.addr'), at = svg.querySelector('.addrt'); if (ad && at) { const w = at.getComputedTextLength() + 48; ad.setAttribute('x', f1(-w / 2)); ad.setAttribute('width', f1(w)); }
      const inQ = it.__pre ? 1 : eo(cl(K.since / .6, 0, 1));
      svg.style.opacity = inQ.toFixed(3);
      svg.style.transform = `translateY(${f1((1 - inQ) * 30)}px)`;
      // offices: lit / dim, door open, robot in (bob while listening), its sign
      (it.offices || []).forEach((o, i) => {
        const g = e.querySelector(`.dk-off[data-o="${i}"]`); if (!g) return;
        const q = o.b ? K.ramp(o.b) : 1;
        g.style.opacity = q.toFixed(3);
        g.querySelector('.ofl').style.opacity = (.55 * K.ramp(o.lit) * (1 - K.ramp(o.dim))).toFixed(3);
        g.classList.toggle('dim', K.ramp(o.dim) > .5);
        g.querySelector('.odl').style.transform = `scaleX(${(1 - .75 * K.ramp(o.open)).toFixed(3)})`;
        const rw = g.querySelector('.rbw');
        if (rw && o.robot) {
          const rin = K.ramp(o.robot.b, .5) * (1 - K.ramp(o.robot.out, .5)), x = +rw.dataset.x;
          rw.style.opacity = rin.toFixed(3);
          rw.setAttribute('transform', `translate(${x} ${f1(L.top1 - Math.abs(Math.sin(t * 4 + i)) * 6 * rin + (1 - rin) * 40)})`);
          const sg = g.querySelector('.sg'), s = K.state(o.robot.sign);
          if (s.v) {
            const tx = sg.querySelector('.sgt'); if (tx.textContent !== s.v) { tx.textContent = s.v; }
            const wd = Math.max(120, tx.getComputedTextLength() + 40), r = sg.querySelector('.sgr');
            r.setAttribute('x', f1(-wd / 2)); r.setAttribute('width', f1(wd));
            r.style.fill = o.robot.c ? C[o.robot.c] : (s.v.startsWith('0.0.0.0') || s.v.startsWith('*') ? C.eth : s.v.startsWith('127') ? C.lo : C.wifi);
            sg.style.opacity = s.k.toFixed(3); sg.style.transform = `translateY(${f1((1 - s.k) * 10)}px)`;
          } else sg.style.opacity = 0;
        }
      });
      // doors: lit / dim / no (crossed out) / on; the pill outside follows the door
      const D = it.doors || {};
      Object.keys(D).forEach(id => {
        const d = D[id], g = e.querySelector(`.dk-door[data-d="${id}"]`), p = e.querySelector(`.dk-pill[data-p="${id}"]`); if (!g) return;
        const q = d.b ? K.ramp(d.b) : 1, s = K.state(d.st);
        const lit = s.v === 'lit' ? s.k : s.prev === 'lit' ? 1 - s.k : 0, dim = s.v === 'dim' ? s.k : s.prev === 'dim' ? 1 - s.k : 0, no = s.v === 'no' ? s.k : 0;
        g.style.opacity = q.toFixed(3);
        g.querySelector('.glow').style.opacity = (lit * (.55 + .25 * Math.sin(t * 5))).toFixed(3);
        g.querySelector('.lf').style.filter = lit ? `brightness(${(1 + .35 * lit).toFixed(2)})` : '';
        g.querySelector('.nx').style.opacity = no.toFixed(3);
        g.style.filter = dim ? `grayscale(${dim.toFixed(2)}) brightness(${(1 - .5 * dim).toFixed(2)})` : '';
        if (p) { p.style.opacity = (q * (1 - .55 * dim)).toFixed(3); p.style.filter = dim ? `grayscale(${dim.toFixed(2)})` : ''; }
      });
      // the desk (the OS): fades in, lit while it asks
      const dk = e.querySelector('.dk-desk');
      if (dk) { dk.style.opacity = (it.desk.b ? K.ramp(it.desk.b) : 1).toFixed(3); const s = K.state(it.desk.st); dk.classList.toggle('lit', s.v === 'lit'); }
      // wires: draw on from the office, dashes flow toward the door, fade at until
      (it.wires || []).forEach((w, i) => e.querySelectorAll(`.dk-wire[data-w="${i}"], .dk-wireu[data-w="${i}"]`).forEach(p => {
        // dashes in drawing px (a pathLength made short wires' dashes tiny); the dark casing carries the same dashes, so each
        // dash is outlined and the gaps show the room, never a solid bar
        const q = K.ramp(w.b, .7), gone = K.ramp(w.until, .35), Lp = p.getTotalLength();
        p.style.strokeDasharray = q < 1 ? `${f1(q * Lp)} ${f1(Lp + 40)}` : '24 16';
        p.style.strokeDashoffset = q < 1 ? '0' : f1(-t * 60);
        p.style.opacity = (q > 0 ? 1 - gone : 0).toFixed(3);
      }));
      // bubbles: pop on, hold, pop off
      (it.bubbles || []).forEach(q => {
        const g = e.querySelector(`.dk-bub[data-q="${q.id}"]`); if (!g) return;
        const a = K.atB(q.b), k = a == null ? 0 : eo(cl(a / .3, 0, 1)), off = K.ramp(q.until, .25);
        const tx = g.querySelector('.bx'), wd = tx.getComputedTextLength() + 48;
        g.querySelector('.br').setAttribute('width', f1(wd));
        const at = Array.isArray(q.at) ? q.at : PT[q.at] || [800, 400], dx = q.dx || 0, dy = q.dy || -150;
        const bx = cl(at[0] + dx, 10, VB.w - wd - 10);
        g.setAttribute('transform', `translate(${f1(bx)} ${f1(at[1] + dy)}) scale(${(.6 + .4 * k + Math.sin(cl(a / .3, 0, 1) * Math.PI) * .1).toFixed(3)})`);
        g.style.transformOrigin = '30px 20px';
        g.style.opacity = (k * (1 - off)).toFixed(3);
      });
      // the stamp (a verdict across the drawing)
      const st = e.querySelector('.dk-stamp');
      if (st) { const k = K.ramp(it.stamp.b, .3) * (1 - K.ramp(it.stamp.until, .3)); st.style.opacity = k.toFixed(3); st.style.scale = (1.4 - .4 * k).toFixed(3); st.style.transformBox = 'fill-box'; st.style.transformOrigin = '50% 50%'; }
      const fkg = e.querySelector('.dk-fake');
      if (fkg) {
        const a = K.atB(it.fake.b), k = a == null || a < 0 ? 0 : eio(a / 1.4), no = K.ramp(it.fake.no, .35), fd = fkg.querySelector('.fd');
        fd.style.strokeDasharray = k < 1 ? `${f1(k * 1000)} 1000` : '18 14';
        fd.style.opacity = (a == null || a < 0 ? 0 : 1 - .7 * no).toFixed(3);
        const L2 = fd.getTotalLength(), p = fd.getPointAtLength(L2 * k), mk = fkg.querySelector('.mk');
        mk.setAttribute('transform', `translate(${f1(p.x)} ${f1(p.y)})`); mk.style.opacity = (a == null || a < 0 ? 0 : 1 - no).toFixed(3);
        fkg.querySelector('.fx').style.opacity = no.toFixed(3);
      }
      /* the envelopes walk their paths. A leg starts on its beat or when the previous leg arrives, whichever is later, so a
         fast run of beats never snaps the envelope ahead (review 3: it jumped from the stairs and vanished); d: .01 = a cut */
      envsOf(it).forEach((v, vi) => {
        const ew = e.querySelector(`.dk-envw[data-v="${vi}"]`); if (!ew) return;
        let pos = Array.isArray(v.path[0][1]) ? v.path[0][1] : PT[v.path[0][1]], bad = false, tag = v.tag, moving = false, free = -Infinity, gone = false;
        v.path.forEach(([b, pt, o0], i) => {
          const o = o0 || {}, a = K.atB(b); if (a == null) return;
          const to = Array.isArray(pt) ? pt : PT[pt], from = pos;
          const begin = Math.max(K.t - a, free), dur = o.d || (i ? Math.min(1.6, .35 + Math.hypot(to[0] - from[0], to[1] - from[1]) / 700) : .01);
          const el0 = K.t - begin; if (el0 < 0) { free = begin + dur; return; }
          const k = eio(cl(el0 / dur, 0, 1));
          pos = [from[0] + (to[0] - from[0]) * k, from[1] + (to[1] - from[1]) * k];
          moving = k < 1; bad = !!o.bad; if (o.tag) tag = o.tag; gone = !!o.hide && k >= 1; free = begin + dur;
        });
        const vis = K.atB(v.b), hideAt = v.until ? K.ramp(v.until, .3) : 0;
        ew.style.opacity = vis == null || vis < 0 || gone ? 0 : (eo(cl(vis / .3, 0, 1)) * (1 - hideAt)).toFixed(3);
        const bob = moving ? Math.abs(Math.sin(t * 14)) * 9 : 0;
        ew.setAttribute('transform', `translate(${f1(pos[0])} ${f1(pos[1] - bob)})`);
        ew.classList.toggle('bad', bad);
        const tt = ew.querySelector('.tgt'); if (tt.textContent !== tag) tt.textContent = tag;
        const tw = tt.getComputedTextLength() + 40, tr = ew.querySelector('.tgr'); tr.setAttribute('x', f1(-tw / 2)); tr.setAttribute('width', f1(tw));
        ew.querySelectorAll('.lg').forEach((l, i) => l.setAttribute('transform', moving ? `rotate(${f1(Math.sin(t * 14 + i * Math.PI) * 18)} ${i ? 14 : -14} 22)` : ''));
      });
      /* cam: [[beat, cx, cy, z], …] in drawing units: the view pushes in on the part being talked about (an office, the desk,
         a door) and back out, each move eased over .9 s from its beat (react-to-solid's camera; review 3 "make it interactive").
         Clamped so the drawing never leaves a gap at its edges. */
      const cg = e.querySelector('.dk-cam');
      if (cg && it.cam) {
        let x = VB.w / 2, y = VB.y + (VB.h - VB.y) / 2, z = 1;
        it.cam.forEach(([b, cx, cy, cz]) => { const a = K.atB(b); if (a == null || a < 0) return; const q = eio(cl(a / .9, 0, 1)); x += (cx - x) * q; y += (cy - y) * q; z += (cz - z) * q; });
        const H = VB.h - VB.y, tx = cl(VB.w / 2 - z * x, VB.w * (1 - z), 0), ty = cl(VB.y + H / 2 - z * y, VB.y + H - z * (VB.y + H), VB.y - z * VB.y);
        cg.setAttribute('transform', Math.abs(z - 1) < 1e-4 ? '' : `translate(${f1(tx)} ${f1(ty)}) scale(${z.toFixed(4)})`);
        // zoomed, the drawing is cropped to its own box (never over the heading or the tracker); at 1x the pills may overhang
        cg.ownerSVGElement.style.overflow = z > 1.001 ? 'hidden' : '';
      }
      e.style.visibility = K.since < 0 && !it.__pre ? 'hidden' : '';
    },
  });

  /* ================================ flow ================================ */
  const IC = {
    browser: '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M3 9h18M6.5 6.5h.01M9 6.5h.01"/>',
    file: '<path d="M6 3h8l4 4v14H6z"/><path d="M14 3v4h4M9 12h6M9 16h6"/>',
    door: '<path d="M6 21V4h12v17M3 21h18"/><circle cx="15" cy="13" r="1"/>',
    os: '<rect x="4" y="4" width="16" height="16" rx="3"/><path d="M9 9h6v6H9z"/>',
    server: '<rect x="4" y="4" width="16" height="7" rx="2"/><rect x="4" y="13" width="16" height="7" rx="2"/><path d="M8 7.5h.01M8 16.5h.01"/>',
    laptop: '<rect x="5" y="5" width="14" height="10" rx="1.5"/><path d="M2 19h20"/>',
    phone: '<rect x="7" y="2.5" width="10" height="19" rx="2.5"/><path d="M11 18.5h2"/>',
    globe: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c3 3.5 3 14.5 0 18M12 3c-3 3.5-3 14.5 0 18"/>',
    router: '<rect x="3" y="13" width="18" height="7" rx="2"/><path d="M7 16.5h.01M11 16.5h.01M8 13l-2-6M16 13l2-6M9 8.5a4.5 4.5 0 0 1 6 0"/>',
    wifi: '<path d="M2 9a15 15 0 0 1 20 0M5.5 12.5a10 10 0 0 1 13 0M9 16a5 5 0 0 1 6 0"/><circle cx="12" cy="19" r="1"/>',
    loop: '<path d="M17 2l3 3-3 3"/><path d="M4 11V9a4 4 0 0 1 4-4h12M7 22l-3-3 3-3"/><path d="M20 13v2a4 4 0 0 1-4 4H4"/>',
    dns: '<circle cx="12" cy="12" r="9"/><path d="M8 12h8M12 8v8"/>',
    container: '<path d="M12 2l9 5v10l-9 5-9-5V7z"/><path d="M3 7l9 5 9-5M12 12v10"/>',
    shield: '<path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z"/>',
    lock: '<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>',
    cloud: '<path d="M7 18h10a4 4 0 0 0 .5-8A6 6 0 0 0 6 9.5 4.3 4.3 0 0 0 7 18z"/>',
    eth: '<path d="M5 4h14v10H5zM8 14v6h8v-6M9 7v3M12 7v3M15 7v3"/>',
  };
  const icon = (k, c) => `<svg viewBox="0 0 24 24" class="ic" style="stroke:${c}">${IC[k] || IC.os}</svg>`;
  SL.kind('flow', {
    fx: 'none',
    beats: it => [].concat((it.nodes || []).map(nd => nd.b), it.hops || [], it.iso || [], it.back ? [it.back.b] : []).filter(b => b && typeof b !== 'number'),
    html: it => {
      const n = it.nodes.length, gap = it.gap || 70, nw = Math.min(330, (it.w - gap * (n - 1)) / n), nh = it.nh || 230, y0 = Math.round((it.h - nh) / 2) - 20;
      const X = i => Math.round(i * (nw + gap));
      const arr = it.nodes.slice(1).map((_, i) => { const d = `M${X(i) + nw + 6} ${y0 + nh / 2}H${X(i + 1) - 14}`; return `<path class="bed" d="${d}"/><path class="fl" data-a="${i}" d="${d}"/><path class="hd" data-a="${i}" d="M${X(i + 1) - 22} ${y0 + nh / 2 - 11}l12 11l-12 11"/>`; }).join('');
      const back = it.back ? `<path class="bk" d="M${X(it.back.from) + nw / 2} ${y0 + nh + 10}V${y0 + nh + 64}H${X(it.back.to) + nw / 2}V${y0 + nh + 18}" pathLength="1000"/><path class="bkh" d="M${X(it.back.to) + nw / 2 - 12} ${y0 + nh + 30}l12 -12l12 12"/>` : '';
      const nodes = it.nodes.map((nd, i) => `<div class="nd" data-n="${i}" style="left:${X(i)}px;top:${y0}px;width:${nw}px;height:${nh}px;--c:${C[nd.c] || nd.c || C.t}"><i class="num">${i + 1}</i>${icon(nd.icon, C[nd.c] || nd.c || C.t)}<b>${nd.h}</b>${nd.s ? `<span>${nd.s}</span>` : ''}</div>`).join('');
      const lyr = (it.layers || []).map((l, i) => `<div class="lyr" data-l="${i}" style="left:${X(i)}px;top:${y0 + nh + 26}px;width:${nw}px">${esc(l)}</div>`).join('');
      return `<div class="dk-flow"><div class="pl"><svg class="ar" width="${it.w}" height="${it.h}">${arr}${back}</svg>${nodes}${lyr}<div class="pk">${esc(it.pk || 'request')}</div></div></div>`;
    },
    frame: (c, B, it, e) => {
      const K = clock(c, B, it), t = K.t, n = it.nodes.length, gap = it.gap || 70, nw = Math.min(330, (it.w - gap * (n - 1)) / n), nh = it.nh || 230, y0 = Math.round((it.h - nh) / 2) - 20;
      const X = i => Math.round(i * (nw + gap));
      const ins = it.nodes.map((nd, i) => nd.b ? K.ramp(nd.b, .45) : eo(cl((K.since - i * .12) / .45, 0, 1)));
      // the packet's progress: hops reached so far, eased between beats
      let hop = 0, hk = 1;
      (it.hops || []).forEach((b, i) => { const x = K.atB(b); if (x != null && x >= 0) { hop = i + 1; hk = eio(x / .7); } });
      const at = hop ? hop - 1 + hk : 0;
      e.querySelectorAll('.nd').forEach((nd, i) => {
        nd.style.opacity = ins[i].toFixed(3);
        nd.classList.toggle('on', (it.hops ? at >= i - .02 : ins[i] > .9) && ins[i] > .5);
        nd.style.setProperty('--ty', f1((1 - ins[i]) * 30) + 'px');
      });
      e.querySelectorAll('.fl').forEach(p => { const i = +p.dataset.a; p.style.strokeDashoffset = f1(-t * 60); p.style.opacity = (it.hops ? cl(at - i, 0, 1) : ins[i + 1]).toFixed(3); });
      e.querySelectorAll('.hd').forEach(p => { const i = +p.dataset.a; p.style.opacity = (it.hops ? cl(at - i, 0, 1) : ins[i + 1]).toFixed(3); });
      const pk = e.querySelector('.pk');
      if (it.hops && it.hops.length) {
        const i = Math.min(n - 1, Math.floor(at)), fr = at - i, x0 = X(i) + nw / 2, x1 = i + 1 < n ? X(i + 1) + nw / 2 : x0;
        const show = K.atB(it.hops[0]);
        pk.style.opacity = show == null || show < -.3 ? 0 : 1;
        pk.style.left = f1(x0 + (x1 - x0) * fr) + 'px'; pk.style.top = f1(y0 - 62) + 'px';
      } else pk.style.opacity = 0;
      const bk = e.querySelector('.bk');
      if (bk) { const k = K.ramp(it.back.b, .8); bk.style.strokeDasharray = `${f1(k * 1000)} 1000`; e.querySelector('.bkh').style.opacity = k > .95 ? 1 : 0; }
      // the iso switch: the flow tilts into stacked layers (layer labels show), and back
      const iso = it.iso ? K.ramp(it.iso[0], .9) * (1 - K.ramp(it.iso[1], .8)) : 0;
      e.querySelector('.pl').style.transform = iso ? `perspective(2400px) rotateX(${f1(iso * 50)}deg) rotateZ(${f1(-iso * 22)}deg) translateY(${f1(iso * 40)}px)` : '';
      e.querySelectorAll('.nd').forEach((nd, i) => nd.style.setProperty('--tz', f1(iso * i * 36) + 'px'));
      e.querySelectorAll('.lyr').forEach(l => { l.style.opacity = iso.toFixed(3); });
      e.style.visibility = K.since < 0 && !it.__pre ? 'hidden' : '';
    },
  });
  window.DUSK = { C, icon, IC, clock, eio };

  /* ================================ the ground ================================ */
  const HS = n => { const s = Math.sin(n * 127.1 + 11.3) * 43758.5453; return s - Math.floor(s); };
  const W = 1920, H = 1080, NSTAR = 70, NB = 26;
  const cloud = 'M0 0q20-40 60-24q20-36 66-10q44-6 44 34z';
  function html() {
    const stars = Array.from({ length: NSTAR }, (_, i) => `<circle class="star" cx="${f1(HS(i) * W)}" cy="${f1(HS(i + 99) * 520)}" r="${f1(1 + HS(i + 7) * 1.8)}"/>`).join('');
    const sky = Array.from({ length: NB }, () => '<g class="blk"></g>').join('');
    return `<div class="dk-g"><div class="aur"></div><svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="none">${stars}
      <g class="cl" data-s="9" data-y="170"><path d="${cloud}" transform="scale(2.2)"/></g><g class="cl" data-s="14" data-y="300"><path d="${cloud}" transform="scale(1.4)"/></g><g class="cl" data-s="6" data-y="90"><path d="${cloud}" transform="scale(1.7)"/></g>
      <g class="sky">${sky}</g></svg></div>`;
  }
  // a skyline block k: width, height and its windows (some lit) from the hash
  const block = k => {
    const w = 70 + Math.round(HS(k) * 90), h = 60 + Math.round(HS(k + 3) * 170);
    let win = '';
    for (let r = 0; r < Math.floor((h - 20) / 26); r++) for (let q = 0; q < Math.floor((w - 16) / 22); q++) win += `<rect class="w" data-n="${k * 131 + r * 17 + q}" x="${10 + q * 22}" y="${-h + 14 + r * 26}" width="9" height="12"/>`;
    return `<rect class="b" x="0" y="${-h}" width="${w}" height="${h}"/>${win}`;
  };
  function frame(g, T) {
    const a = g.querySelector('.dk-g .aur'); if (!a) return;
    a.style.transform = `translate(${f1(Math.sin(T / 9) * 260)}px,${f1(Math.cos(T / 13) * 40)}px) rotate(${f1(Math.sin(T / 17) * 6)}deg)`;
    g.querySelectorAll('.dk-g .star').forEach((s, i) => { s.style.opacity = (.25 + .65 * Math.abs(Math.sin(T * (.5 + (i % 7) * .17) + i))).toFixed(2); });
    g.querySelectorAll('.dk-g .cl').forEach(c => { const s = +c.dataset.s, x = (T * s + s * 97) % 2400 - 300; c.setAttribute('transform', `translate(${f1(x)} ${c.dataset.y})`); });
    // the skyline drifts right to left; a block's windows switch on and off slowly
    const PITCH = 150, span = NB * PITCH, off = T * 7;
    [...g.querySelectorAll('.dk-g g.sky > g.blk')].forEach((e, i) => {
      const m = off - i * PITCH, cyc = Math.floor(m / span), x = span - (m - cyc * span) - 200, k = i + cyc * NB;
      if (e.dataset.k !== String(k)) { e.innerHTML = block(k); e.dataset.k = String(k); }
      e.setAttribute('transform', `translate(${f1(x)} ${H})`);
      e.querySelectorAll('.w').forEach(w => { const n = +w.dataset.n; w.style.opacity = HS(n + Math.floor(T / (3 + HS(n) * 5))) > .62 ? .45 : .04; });
    });
  }
  window.BS_GROUND = { theme: 'twilight', kind: 'twilight', icons: {}, marks: [], routes: [], nodes: [], html, frame };
  if (window.bsInstallGround) window.bsInstallGround();
})();
