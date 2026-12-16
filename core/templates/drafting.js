/* drafting: the dark architectural-drawing look (core/styles/drafting.css), built for projects/localhost-vs-0000
   (he picked the floor plan, 2026-11-22: the video's analogy is a building: the IP is the building, a port is an office,
   127.0.0.1 is the staff-only door at the back, the Wi-Fi address is the main entrance, Ethernet a side door).
   Graphite ground under a drafting grid, chalk-white ruled linework, JetBrains Mono lettering, one colour per door.

   A theme ON slate (PROJECT.theme 'drafting', PROJECT.themeBase 'slate'): slate's engine, face windows, tracker, VS Code /
   Terminal / Chrome / iPhone and arrows all apply; this file only
     - replaces slate's hand-drawn chalk box with a crisp ruled one (same timing: the outline plots on, then the text),
     - adds the `plan` kind (below),
     - brings its own ground (margins only, ~5%): plan sheets, hosts-file lines, a routing table, door symbols, drifting.

   ---------- plan {k:'plan', x, y, w, h, pad?, walls, doors?, rooms?, desk?, server?, plot?}   (coords inside the drawing)
     pad     {t, r, b, l}: room around the drawing for the door labels (the item box includes it, so the probe sees the
             labels inside their item); x/y/w/h are the padded box, wall coordinates start at the drawing's corner
     walls   [[x1, y1, x2, y2], …]    straight wall runs (a gap between two runs is a door opening); with plot (default
             true) they draw on one after another from the item's entrance (.5 s each, .05 s apart); plot: false = drawn
     doors   [{id, x, y, r, swing: 'dr'|'dl'|'ur'|'ul'|'rd'|'ru'|'ld'|'lu', c: 'lo'|'wifi'|'eth'|'mute'|'r', label?, lp? [x, y],
              open?: beat, close?: beat, lit?: beat, dim?: beat, no?: beat}]
             a door in plan: the hinge at (x, y), a leaf of length r and its swing arc. swing = which way the leaf lies when
             closed + which way it opens (first letter: the leaf's direction along the wall, d/u/l/r; second: the side it
             swings into). open/close turn the leaf 90° on their words; lit makes it glow; dim greys it (a door that is not
             answered); no crosses it out (refused). label = a filled pill beside it (lp = its top-left).
     rooms   [{id, x, y, w, h, tag, sub?, c?, lit?: beat, dim?: beat, b?}]   a room tag (tag big mono, sub small caps) at its
             top-left inside the walls; lit fills the room faintly in its colour; dim greys it
     desk    {x, y, w, h, tag?, sub?, b?, lit?}   the reception desk (the operating system)
     server  {x, y, b?, on?, off?}               a small server in an office: LEDs breathe while it listens (from on,
                                                 default its entrance, until off) */
(function () {
  if (!window.SL) throw new Error('drafting: core/templates/slate.js must load first');
  const ON = !!(window.PROJECT && (PROJECT.theme === 'drafting' || [].concat(PROJECT.themeBase || []).includes('drafting')));   // doorway builds on drafting
  const U = SL.util, f1 = U.f1;
  const DOORC = { lo: '#3FD68F', wifi: '#4EA1FF', eth: '#F2A640', mute: '#8A939E', r: '#FF5D6C', o: '#FF6B4A', v: '#B99CFF', t: '#5CD6E0' };
  const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

  /* ---------- the ruled box (replaces slate's chalk box on drafting slides) ---------- */
  if (ON) {
    const chalk = SL.getKind('box');
    const ruled = (w, h, r) => `M${r} 1H${w - r}Q${w - 1} 1 ${w - 1} ${r}V${h - r}Q${w - 1} ${h - 1} ${w - r} ${h - 1}H${r}Q1 ${h - 1} 1 ${h - r}V${r}Q1 1 ${r} 1Z`;
    SL.kind('box', Object.assign({}, chalk, {
      html: it => {
        const w = it.w, h = it.h, r = Math.min(10, h * .18), d = ruled(w, h, r);
        return `<svg class="ck dr" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">${it.fill === false ? '' : `<path class="fl" d="${d}"/>`}` +
          `<path class="s1" pathLength="1" d="${d}"/><path class="s2" pathLength="1" d="${d}"/></svg><div class="in f-${it.font === 'marker' ? 'sans' : it.font || 'sans'}">${it.html || ''}</div>`;
      },
    }));
  }

  /* ---------- plan ---------- */
  // a door's closed leaf direction and the quadrant it swings into, from its swing code
  const DIR = { d: [0, 1], u: [0, -1], l: [-1, 0], r: [1, 0] };
  function doorGeo(dr) {
    const a = DIR[dr.swing[0]], s = DIR[dr.swing[1]];
    const end = [dr.x + a[0] * dr.r, dr.y + a[1] * dr.r], open = [dr.x + s[0] * dr.r, dr.y + s[1] * dr.r];
    const sweep = (a[0] * s[1] - a[1] * s[0]) > 0 ? 1 : 0;
    return { end, open, sweep, ang: Math.atan2(a[1], a[0]), ang2: Math.atan2(s[1], s[0]) };
  }
  const wallLen = w => Math.hypot(w[2] - w[0], w[3] - w[1]);
  SL.kind('plan', {
    fx: 'none',
    beats: it => [].concat(...(it.doors || []).map(d => [d.open, d.close, d.lit, d.dim, d.no]), ...(it.rooms || []).map(r => [r.lit, r.dim, r.b]),
      it.desk ? [it.desk.b, it.desk.lit] : [], it.server ? [it.server.b, it.server.on, it.server.off] : []).filter(b => b && typeof b !== 'number'),
    html: it => {
      const walls = (it.walls || []).map((w, i) => `<line class="pw" data-i="${i}" x1="${w[0]}" y1="${w[1]}" x2="${w[2]}" y2="${w[3]}" style="stroke-dasharray:${f1(wallLen(w))};stroke-dashoffset:0"/>`).join('');
      const rooms = (it.rooms || []).map(r => `<g class="pr" data-id="${r.id}" style="--c:${DOORC[r.c] || '#E9E6DF'}"><rect class="rf" x="${r.x}" y="${r.y}" width="${r.w}" height="${r.h}"/>` +
        `<text class="rt" x="${r.x + 28}" y="${r.y + 52}">${esc(r.tag)}</text>${r.sub ? `<text class="rs" x="${r.x + 30}" y="${r.y + 82}">${esc(r.sub)}</text>` : ''}</g>`).join('');
      const doors = (it.doors || []).map(dr => {
        const g = doorGeo(dr), c = DOORC[dr.c] || DOORC.mute;
        const arc = `M${f1(g.end[0])} ${f1(g.end[1])}A${dr.r} ${dr.r} 0 0 ${g.sweep} ${f1(g.open[0])} ${f1(g.open[1])}`;
        return `<g class="pd" data-id="${dr.id}" style="--c:${c}"><path class="pa" d="${arc}"/><line class="pl" x1="${dr.x}" y1="${dr.y}" x2="${f1(g.end[0])}" y2="${f1(g.end[1])}" style="transform-origin:${dr.x}px ${dr.y}px"/>` +
          `<path class="px" d="M${dr.x - 18} ${dr.y - 18}L${dr.x + 18} ${dr.y + 18}M${dr.x + 18} ${dr.y - 18}L${dr.x - 18} ${dr.y + 18}" transform="translate(${f1((g.end[0] - dr.x) / 2)} ${f1((g.end[1] - dr.y) / 2)})"/></g>`;
      }).join('');
      const P = Object.assign({ t: 0, r: 0, b: 0, l: 0 }, it.pad || {});
      const labels = (it.doors || []).filter(d => d.label).map(dr => `<span class="pp" data-id="${dr.id}" style="left:${dr.lp[0] + P.l}px;top:${dr.lp[1] + P.t}px;background:${DOORC[dr.c] || DOORC.mute}">${dr.label}</span>`).join('');
      const dk = it.desk ? `<g class="pk"><rect x="${it.desk.x}" y="${it.desk.y}" width="${it.desk.w}" height="${it.desk.h}" rx="6"/></g>` +
        `<text class="rt pk-t" x="${it.desk.x}" y="${it.desk.y + it.desk.h + 44}">${esc(it.desk.tag || 'OS')}</text><text class="rs pk-s" x="${it.desk.x + 2}" y="${it.desk.y + it.desk.h + 74}">${esc(it.desk.sub || 'reception desk')}</text>` : '';
      const sv = it.server ? `<g class="ps" transform="translate(${it.server.x} ${it.server.y})"><rect width="50" height="80" rx="4"/>${[0, 1, 2].map(i => `<rect class="led" x="10" y="${12 + i * 18}" width="30" height="7" rx="2"/>`).join('')}</g>` : '';
      const pw = it.w - P.l - P.r, ph = it.h - P.t - P.b;
      return `<svg class="plan" style="left:${P.l}px;top:${P.t}px" width="${pw}" height="${ph}" viewBox="0 0 ${pw} ${ph}">${rooms}<g class="pws">${walls}</g>${doors}${dk}${sv}</svg>${labels}`;
    },
    frame: (c, B, it, e) => {
      const t = c.local;
      const r0 = it.__pre ? { s: -99 } : U.enterAt(c, B, it, .6);
      const s0 = it.__pre ? -99 : (r0.beat || B.on ? r0.s : null);
      const p0 = s0 == null ? r0.p : null;                    // fraction fallback (posters without a timeline)
      const since = s0 == null ? (p0 >= 1 ? 99 : p0 * 2) : t - s0;
      // a beat name, or seconds into the slide (a door already open on a scene that cuts in)
      const atB = b => { if (!b) return null; if (typeof b === 'number') return t - b; const v = B.at(b, .5, .6, 'enter', { focal: false }); return v.beat || B.on ? t - v.s : (v.p >= 1 ? 99 : -1); };
      const ramp = (b, d = .45) => { const x = atB(b); return x == null ? 0 : eo(cl(x / d, 0, 1)); };
      // walls plot on
      const plot = it.plot !== false && !it.__pre;
      e.querySelectorAll('.pw').forEach(w => {
        const i = +w.dataset.i, L = +w.style.strokeDasharray.split(' ')[0] || wallLen((it.walls || [])[i] || [0, 0, 0, 0]);
        const q = plot ? eo(cl((since - i * .05) / .5, 0, 1)) : 1;
        w.style.strokeDashoffset = f1(L * (1 - q));
      });
      const settle = plot ? eo(cl((since - (it.walls || []).length * .05 - .2) / .45, 0, 1)) : 1;
      (it.rooms || []).forEach(r => {
        const g = e.querySelector(`.pr[data-id="${r.id}"]`); if (!g) return;
        const inQ = r.b ? ramp(r.b) : settle;
        g.style.opacity = (inQ * (1 - .55 * ramp(r.dim))).toFixed(3);
        g.querySelector('.rf').style.opacity = (.16 * ramp(r.lit)).toFixed(3);
      });
      (it.doors || []).forEach(dr => {
        const g = e.querySelector(`.pd[data-id="${dr.id}"]`); if (!g) return;
        const geo = doorGeo(dr);
        let turn = ramp(dr.open, .55); if (dr.close) turn *= 1 - ramp(dr.close, .55);
        const deg = (geo.ang2 - geo.ang) * 180 / Math.PI;
        const dd = ((deg + 540) % 360) - 180;
        g.querySelector('.pl').style.transform = `rotate(${f1(dd * turn)}deg)`;
        g.style.opacity = settle.toFixed(3);
        g.classList.toggle('lit', ramp(dr.lit) > .5);
        g.style.filter = dr.dim && ramp(dr.dim) > 0 ? `grayscale(${ramp(dr.dim).toFixed(2)}) brightness(${(1 - .45 * ramp(dr.dim)).toFixed(2)})` : '';
        g.querySelector('.px').style.opacity = ramp(dr.no, .3).toFixed(3);
        const pp = e.querySelector(`.pp[data-id="${dr.id}"]`);
        if (pp) { const q = dr.lb ? ramp(dr.lb) : settle; pp.style.opacity = (q * (1 - .5 * ramp(dr.dim))).toFixed(3); pp.style.transform = `translateY(${f1((1 - q) * 8)}px)`; }
      });
      const dk = e.querySelectorAll('.pk,.pk-t,.pk-s'); const dq = it.desk && it.desk.b ? ramp(it.desk.b) : settle;
      dk.forEach(x => { x.style.opacity = dq.toFixed(3); });
      const pkr = e.querySelector('.pk'); if (pkr) pkr.classList.toggle('lit', it.desk && ramp(it.desk.lit) > .5);
      const sv = e.querySelector('.ps');
      if (sv) {
        const sq = it.server.b ? ramp(it.server.b) : settle, onq = it.server.on ? ramp(it.server.on) : sq, offq = ramp(it.server.off);
        sv.style.opacity = sq.toFixed(3);
        sv.querySelectorAll('.led').forEach((l, i) => { const live = onq * (1 - offq); l.style.opacity = (.25 + .75 * live * (.55 + .45 * Math.sin(t * 7 + i * 1.9))).toFixed(3); });
      }
      e.style.visibility = since < 0 && !it.__pre ? 'hidden' : '';
    },
  });

  /* ---------- omni: Chrome whose address bar types ----------
     {k:'omni', x, y, w, h, url, b (typing starts), cps? (14 chars/s), enter?: beat (the page loads; default typing end + .35 s),
      page: html, title?, fav?}   the URL types character by character (keys recorded in PL_TYPED for the click sounds), the
     caret blinks while it waits, the page appears on enter. Bistro's Chrome chrome (classes bs-chrome) */
  const escH = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  SL.kind('omni', {
    fx: 'none',
    beats: it => [it.b, it.enter].filter(Boolean),
    html: it => `<div class="bs-chrome dr-omni"><div class="tabs"><span class="dots"><i></i><i></i><i></i></span><span class="tab"><i class="gl"></i><span class="tt">New Tab</span><i class="x">×</i></span><span class="nt">+</span></div>` +
      `<div class="tool"><span class="nav">← → ↻</span><span class="omni"><i class="lk">⊙</i><span class="ty"></span><i class="cr"></i></span><span class="me"></span></div>` +
      `<div class="page"><div class="pg0"></div><div class="pg1">${it.page || ''}</div></div></div>`,
    frame: (c, B, it, e) => {
      const t = c.local, cps = it.cps || 14;
      const bt = B.at(it.b || it.id, .2, .3, 'enter', { focal: false });
      const s0 = it.__pre ? -99 : (bt.beat || B.on ? bt.s : (bt.p >= 1 ? -99 : 99));
      const n = Math.max(0, Math.min(it.url.length, Math.floor((t - s0) * cps)));
      const tEnd = s0 + it.url.length / cps;
      const en = it.enter ? B.at(it.enter, .8, .9, 'enter', { focal: false }) : null;
      const sEnter = it.__pre ? -99 : en ? (en.beat || B.on ? en.s : (en.p >= 1 ? -99 : 99)) : tEnd + .35;
      e.querySelector('.ty').textContent = it.url.slice(0, n);
      const loaded = t >= sEnter;
      e.querySelector('.cr').style.opacity = loaded ? 0 : (Math.floor(t * 2.2) % 2 ? .15 : 1);
      e.querySelector('.pg1').style.opacity = loaded ? 1 : 0;
      e.querySelector('.tt').textContent = loaded ? (it.title || it.url) : 'New Tab';
      const T0 = (c.T != null ? c.T : c.local) - c.local;
      if (s0 > -50 && s0 < 50) (window.PL_TYPED = window.PL_TYPED || {})[c.p + it.id] = [[+(T0 + s0).toFixed(3), +(it.url.length / cps).toFixed(3), it.url.length]];
    },
  });

  /* ---------- the ground: margins only (x 18-168 and 1752-1902), ~5% ---------- */
  if (!ON || PROJECT.theme !== 'drafting') return;   // a theme built on drafting brings its own ground
  const gt = (x, y, s, k) => `<text x="${x}" y="${y}"${k ? ` class="${k}"` : ''}>${esc(s)}</text>`;
  const GLYPH = [
    // a small plan sheet: rooms, a door swing
    n => `<rect x="0" y="0" width="150" height="110"/><path d="M0 50H60V0M60 50H150M100 50V110"/><path class="ds" d="M60 80A30 30 0 0 1 90 110"/>` + gt(4, 128, 'SHEET ' + (n % 9 + 1), 'mu'),
    // hosts file lines
    n => gt(0, 14, '# /etc/hosts', 'mu') + gt(0, 38, '127.0.0.1 localhost') + gt(0, 60, '::1 localhost') + gt(0, 82, '127.0.0.1 shop.test'),
    // a routing table
    n => gt(0, 14, 'Destination  Gateway', 'mu') + gt(0, 38, '0.0.0.0/0  192.168.1.1') + gt(0, 60, '127.0.0.0/8  lo0') + gt(0, 82, '192.168.1.0/24  en0'),
    // a door symbol with its tag
    n => `<path d="M0 0H40M90 0H130"/><path d="M40 0V50"/><path class="ds" d="M40 50A50 50 0 0 0 90 0"/>` + gt(0, 80, ':' + [3000, 5432, 8080, 5173, 80, 443][n % 6]),
    // a socket list
    n => gt(0, 14, 'LISTEN', 'mu') + gt(0, 38, '127.0.0.1:5432') + gt(0, 60, '*:3000') + gt(0, 82, '0.0.0.0:8080'),
  ];
  const GCOLS = [{ x: 18, spd: 6, o: 0 }, { x: 1752, spd: 8, o: 2 }], PITCH = 230, GN = 7;
  const HS = n => { const s = Math.sin(n * 127.1 + 11.3) * 43758.5453; return s - Math.floor(s); };
  function html() {
    return '<svg class="dr-gs" viewBox="0 0 1920 1080" preserveAspectRatio="none">' +
      GCOLS.map(() => `<g class="gc">${Array.from({ length: GN }, () => '<g class="gl"></g>').join('')}</g>`).join('') + '</svg>';
  }
  function frame(g, T) {
    g.querySelectorAll('svg.dr-gs g.gc').forEach((col, ci) => {
      const cc = GCOLS[ci], off = T * cc.spd, k0 = Math.ceil((off - 1300) / PITCH);
      [...col.children].forEach((e, i) => {
        const k = k0 + i, y = 1150 + k * PITCH - off;
        if (e.dataset.k !== String(k)) { e.innerHTML = GLYPH[((k + cc.o) % 5 + 5) % 5](Math.abs(k * 13 + ci * 7) + 3); e.dataset.k = String(k); e.setAttribute('class', 'gl' + (HS(k * 1.7 + ci) > .75 ? ' tint' : '')); }
        e.setAttribute('transform', `translate(${cc.x} ${y.toFixed(1)})`);
        e.style.opacity = '.07';
      });
    });
  }
  window.BS_GROUND = { theme: 'drafting', kind: 'drafting', icons: {}, marks: [], routes: [], nodes: [], html, frame };
  if (window.bsInstallGround) window.bsInstallGround();
})();
