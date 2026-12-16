/* interchange: built for projects/laravel-rust-go, his pick of twelve rendered looks (2026-12-14: B Grid, H Swarm and I Road,
   all three looks and all three animations, "Mix"). One theme, three families on one ground, read as a motorway interchange
   at night seen from above:
     GRID (B, the base): deep ink-blue ground with a 12-column hairline grid, cream type in Inter Display Black, one signal
       orange used as a solid block. Diagrams, timelines, code and checklists. Motion: MASK AND SNAP (type rises from behind
       a hard baseline, blocks wipe out along the grid at one fast ease-out speed and lock). fx 'snap' and 'wipe'.
     ROAD (I): claims and verdicts are motorway sign panels (green with a white inset border, a yellow warning sign for the
       hype, a white sign for the fact, brand-coloured panels). Motion: DRIVE-BY (a sign grows in from the vanishing point
       above the content, as if the camera drives towards it). fx 'drive'; every box over the face drives in the same way.
     SWARM (H): numbers. Bars and figures fly in as request dots and settle into SOLID bars and SOLID type (his readability
       note: "not that I have to squint my eyes"), so no figure is ever read as dots.
   A theme ON slate (PROJECT.theme 'interchange', themeBase ['slate']): slate's engine, ON / split / pip, VS Code, Terminal,
   Chrome, chips, cards, arrows and the tracker all apply. Readable first: nothing under 26 px, labels 30+, figures 56+.

   ---------- sign   {html, col?: g (green, default) | y (warning yellow, black type) | w (white, black type) | o (orange) |
                      R (Rust) | G (Go) | P (PHP) | L (Laravel) | k (dark), size? (font px, 40), icon? | logo?, w, h?}
          a sign panel; enters by DRIVE-BY on its beat (fx 'drive').
   ---------- swarm  {w, h, parts: [part]}   one canvas over the item box; each part flies in as dots on its beat and settles
          into its solid self over ~1 s, the dots fading as the solid lands.
          part {b, kind: 'bar' | 'text', x, y (item px), w?, h? (bar), col?: R G P L o w m (muted) c (cream), html? (text: what
                the solid shows), text? (what the dots draw; default html without tags), size? (text px, 64), weight? (900),
                ct?: {to, from?, dec?, suf?, pre?, comma?, d?} (the solid figure counts up once it lands)}
   ---------- fx (cafe CF_FX): snap (rise from a baseline mask) · wipe (clip from the left) · drive (from the vanishing point)
   ---------- the ground: B's ink-blue with the 12-column hairline grid; request dots stream down the two margin columns and
          along the bottom band (never behind a word); a faint orange lane line at the bottom.

   window.IX: palette + helpers for slide authors. */
(function () {
  if (!window.SL) throw new Error('interchange: core/templates/slate.js must load first');
  const ON = !!(window.PROJECT && PROJECT.theme === 'interchange');
  const U = SL.util, f1 = U.f1, cl = U.cl;
  const eo4 = x => 1 - Math.pow(1 - cl(x, 0, 1), 4);
  const eio = x => { x = cl(x, 0, 1); return x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; };
  const HS = n => { const s = Math.sin(n * 127.1 + 11.3) * 43758.5453; return s - Math.floor(s); };
  const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  const isBeat = b => b != null && b !== '' && !/^-?[\d.]+$/.test(String(b));

  /* the palette: dots and bars (light, on the ink) and sign panels (dark enough for white type, 4.5:1+) */
  const DOT = { R: '#FF7A1A', G: '#2FD3FF', P: '#A98BFF', L: '#FF5A4E', o: '#FF5B1F', w: '#F3EDE1', c: '#F3EDE1', m: '#8C93AE', g: '#3DDC84', r: '#FF5A4E' };
  const SIGN = { g: '#0B6B3A', y: '#FFC83D', w: '#FFFFFF', o: '#E2480F', R: '#C2410C', G: '#0369A1', P: '#5B4BB7', L: '#C81E1E', k: '#141B33' };
  const rgb = hex => { const n = parseInt(hex.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255].join(','); };

  /* the vanishing point of a drive-by, in world px: above the middle of the content box */
  const VP = c => [((c && c.data && c.data.w) || 1540) / 2, -300];

  /* =========================== entrances (cafe CF_FX) =========================== */
  window.CF_FX = Object.assign(window.CF_FX || {}, {
    // MASK AND SNAP: the item rises from behind its own bottom edge and locks
    snap: {
      pose: (q, e) => { const k = eo4(q / .8); return { o: q > 0 ? 1 : 0, ty: (1 - k) * Math.min(e.offsetHeight || 80, 90) }; },
      style: (q, e) => { const k = eo4(q / .8); e.style.clipPath = q >= 1 || k >= 1 ? '' : `inset(-40px -40px ${f1((1 - k) * 100)}% -40px)`; },
    },
    // a block or bar wipes out from its left edge and locks
    wipe: {
      pose: q => ({ o: q > 0 ? 1 : 0 }),
      style: (q, e) => { const k = eo4(q / .8); e.style.clipPath = q >= 1 || k >= 1 ? '' : `inset(-40px ${f1((1 - k) * 100)}% -40px -40px)`; },
    },
    // DRIVE-BY: grows in from the vanishing point
    drive: {
      pose: q => { const k = eo4(q); return { o: cl(q * 3, 0, 1), s: .16 + .84 * k }; },
      style: (q, e, it, c) => { const v = VP(c); e.style.transformOrigin = q >= 1 ? '' : `${f1(v[0] - (it.x || 0))}px ${f1(v[1] - (it.y || 0))}px`; },
    },
  });
  window.CF_FXMAP = Object.assign(window.CF_FXMAP || {}, ON ? { card: 'snap', chip: 'snap', txt: 'snap', tile: 'snap', logo: 'snap', html: 'snap', bar: 'wipe' } : {});

  /* every box over the face drives in from above his head, one after another */
  if (ON) window.SL_OVERFX = (e, raw, op, it) => {
    const k = eo4(raw), col = e.parentElement;
    const x = (col ? col.offsetLeft : 0) + e.offsetLeft, y = (col ? col.offsetTop : 0) + e.offsetTop;
    e.style.opacity = (op * cl(raw * 3, 0, 1)).toFixed(3);
    e.style.transformOrigin = raw >= 1 ? '' : `${f1(900 - x)}px ${f1(-120 - y)}px`;
    e.style.transform = raw >= 1 ? '' : `scale(${(.16 + .84 * k).toFixed(4)})`;
  };

  /* =========================== sign =========================== */
  SL.kind('sign', {
    fx: 'drive',
    html: it => {
      const col = it.col || 'g', lg = it.logo ? `<img class="lg" src="${SL.src(it.logo)}" alt="">` : it.icon ? `<i class="ic"><svg viewBox="0 0 24 24"><use href="#i-${it.icon}"/></svg></i>` : '';
      return `<div class="ix-sg c-${col}${it.al ? ' al-' + it.al : ''}" style="--fs:${it.size || 40}px">${lg}<div class="sx">${it.html}</div></div>`;
    },
    frame: () => {},
  });

  /* =========================== swarm =========================== */
  /* a counting swarm figure tells npm run sfx when it counts (data-ct, read by scripts/typed.js): the count starts .8 s
     after the part's beat, once the dots have landed, and runs ct.d seconds (frame below) */
  const ctAttr = p => { if (!p.ct || !p.b) return ''; const m = /^([A-Za-z_]\w*)([+-][\d.]+)?$/.exec(p.b); if (!m) return '';
    const off = +(m[2] || 0) + .8;
    return ` data-ct="${m[1]}+${off.toFixed(2)}" data-from="${p.ct.from || 0}" data-to="${p.ct.to}" data-d="${p.ct.d || .9}"${p.ct.dec ? ` data-dec="${p.ct.dec}"` : ''}`; };
  const sinceOf = (c, B) => b => {
    const t = c.local;
    if (b == null || b === '') return 99;
    if (typeof b === 'number' || /^-?[\d.]+$/.test(b)) return t - +b;
    const m = /^(.+?)([+-][\d.]+)$/.exec(b); if (m) { const r = sinceOf(c, B)(m[1]); return r === 99 || r === -1 ? r : r + +m[2] * -1 + 0; }
    const v = B.at(b, .5, .6, 'enter', { focal: false });
    return v.beat || B.on ? t - v.s : (v.p >= 1 ? 99 : -1);
  };
  const strip = s => String(s).replace(/<[^>]+>/g, '').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>');
  function points(it) {
    return it.parts.map(p => {
      const pts = [];
      if (p.kind === 'bar') {
        const st = p.h >= 40 ? 7 : 6;
        for (let y = st / 2; y < p.h; y += st) for (let x = st / 2; x < p.w; x += st) pts.push([p.x + x, p.y + y]);
      } else {
        const size = p.size || 64, txt = p.text || strip(p.html || ''), cv = document.createElement('canvas');
        const g0 = cv.getContext('2d'); g0.font = `${p.weight || 900} ${size}px ID, Inter, sans-serif`;
        const w = Math.ceil(g0.measureText(txt).width) + 8, h = Math.ceil(size * 1.25);
        cv.width = w; cv.height = h; const g = cv.getContext('2d');
        g.font = `${p.weight || 900} ${size}px ID, Inter, sans-serif`; g.textBaseline = 'top'; g.fillStyle = '#fff'; g.fillText(txt, 0, Math.round(size * .06));
        const d = g.getImageData(0, 0, w, h).data, st = size >= 60 ? 5 : 4;
        for (let y = 0; y < h; y += st) for (let x = 0; x < w; x += st) if (d[(y * w + x) * 4 + 3] > 140) pts.push([p.x + x, p.y + y]);
      }
      return pts;
    });
  }
  const FLY = .75, SPREAD = .35, PAD = 280;   // the canvas overhangs the item box so dots fly in from outside it
  SL.kind('swarm', {
    fx: 'none',
    beats: it => it.parts.map(p => String(p.b || '').replace(/[+-][\d.]+$/, '')).filter(isBeat),
    html: it => `<canvas class="ix-cv" width="${(it.w + 2 * PAD) * 2}" height="${(it.h + 2 * PAD) * 2}" style="left:${-PAD}px;top:${-PAD}px;width:${it.w + 2 * PAD}px;height:${it.h + 2 * PAD}px"></canvas>` +
      it.parts.map((p, i) => `<div class="ix-sp k-${p.kind} c-${p.col || 'c'}" data-i="${i}"${ctAttr(p)} style="left:${p.x}px;top:${p.y}px;` +
        (p.kind === 'bar' ? `width:${p.w}px;height:${p.h}px;` : `font-size:${p.size || 64}px;font-weight:${p.weight || 900};`) + `">` +
        (p.kind === 'bar' ? '' : p.html != null ? p.html : esc(p.text || '')) + `</div>`).join(''),
    frame: (c, B, it, e) => {
      const since = sinceOf(c, B), cv = e.querySelector('canvas.ix-cv'); if (!cv) return;
      const fontsOk = !document.fonts || document.fonts.status === 'loaded';
      if (!e.__ix || (!e.__ix.ok && fontsOk)) e.__ix = { pts: points(it), ok: fontsOk };
      const g = cv.getContext('2d'); g.setTransform(2, 0, 0, 2, 0, 0); g.clearRect(0, 0, it.w + 2 * PAD, it.h + 2 * PAD); g.translate(PAD, PAD);
      const sp = e.querySelectorAll('.ix-sp');
      it.parts.forEach((p, j) => {
        const a = since(p.b), el = sp[j];
        // the solid lands as the dots arrive, then the dots go
        const solid = a === 99 ? 1 : cl((a - .8) / .28, 0, 1), dots = a === 99 ? 0 : 1 - cl((a - .9) / .3, 0, 1);
        el.style.opacity = solid.toFixed(3);
        if (p.ct && el) { const k = a === 99 ? 1 : eo4((a - .8) / (p.ct.d || .9)), v = (p.ct.from || 0) + (p.ct.to - (p.ct.from || 0)) * k, dec = p.ct.dec || 0;
          const s = p.ct.comma !== false ? v.toLocaleString('en-US', { minimumFractionDigits: dec, maximumFractionDigits: dec }) : v.toFixed(dec);
          const html = (p.ct.pre || '') + s + (p.ct.suf || ''); if (el.__h !== html) { el.innerHTML = html; el.__h = html; } }
        if (a < 0 || dots <= 0) return;
        const col = rgb(DOT[p.col || 'c'] || DOT.c), pts = e.__ix.pts[j], salt = 31 + j * 977;
        const r = p.kind === 'bar' ? 2.6 : (p.size || 64) >= 60 ? 2.2 : 1.8;
        g.fillStyle = `rgba(${col},1)`;
        pts.forEach((pt, i) => {
          const f = eio((a - HS(i + salt) * SPREAD) / FLY); if (f <= 0) return;
          const sx = pt[0] + (HS(i * 3 + salt) - .5) * 900, sy = pt[1] + (HS(i * 7 + salt) - .22) * 520;
          const bow = (HS(i + 5 + salt) - .5) * 220 * Math.sin(Math.PI * f);
          const x = sx + (pt[0] - sx) * f + bow, y = sy + (pt[1] - sy) * f;
          g.globalAlpha = Math.min(1, .25 + f) * dots;
          g.beginPath(); g.arc(x, y, r, 0, 6.2832); g.fill();
        });
        g.globalAlpha = 1;
      });
    },
  });

  window.IX = { DOT, SIGN, rgb, esc, f1, cl, eo4, eio, HS };

  if (!ON) return;
  /* =========================== the ground =========================== */
  const W = 1920, H = 1080, COLX = i => 120 + i * 140;
  const STREAMS = [{ x: COLX(0), v: 34, o: 0, c: 'c' }, { x: COLX(0), v: 34, o: .5, c: 'o' }, { x: COLX(12), v: 28, o: .2, c: 'c' }, { x: COLX(12), v: 28, o: .7, c: 'G' }];
  function html() {
    const lines = Array.from({ length: 13 }, (_, i) => `<i class="gl" style="left:${COLX(i)}px"></i>`).join('');
    const st = STREAMS.map(() => `<b class="st">${'<i></i>'.repeat(7)}</b>`).join('');
    return `<div class="ix-g">${lines}<i class="ln"></i><b class="lane">${'<i></i>'.repeat(18)}</b>${st}</div>`;
  }
  function frame(g, T) {
    const r = g.querySelector('.ix-g'); if (!r) return;
    r.querySelectorAll('b.st').forEach((s, i) => {
      const S = STREAMS[i], y = ((T * S.v / H + S.o) % 1) * (H + 240) - 160;
      s.style.transform = `translate(${f1(S.x - 4)}px,${f1(y)}px)`; s.className = 'st c-' + S.c;
    });
    // the bottom lane: dashes creep left like a road seen from above
    const off = (T * 22) % 120;
    r.querySelectorAll('b.lane i').forEach((d, i) => { d.style.transform = `translateX(${f1(i * 120 - off)}px)`; });
  }
  window.BS_GROUND = { theme: 'interchange', kind: 'interchange', icons: {}, marks: [], routes: [], nodes: [], html, frame };
  if (window.bsInstallGround) window.bsInstallGround();
})();
