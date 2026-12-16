/* doorway: the moving grounds of the doorway theme (core/styles/doorway.css), one per look. A theme on slate + drafting
   (PROJECT.themeBase ['slate', 'drafting']): drafting.js supplies the plan kind and the ruled box, slate everything else.
   The look comes from --var look= (review renders) or PROJECT.look (the build). Every ground is a pure function of T
   (BS_GROUND.frame(g, T)), so any worker renders the same frame. No grid lines anywhere (review 1). */
(function () {
  if (!window.PROJECT || PROJECT.theme !== 'doorway') return;
  const LOOKS = ['iso', 'neon', 'paper', 'aurora'];
  const look = LOOKS.includes(window.VARS && VARS.look) ? VARS.look : LOOKS.includes(PROJECT.look) ? PROJECT.look : 'aurora';
  const st = document.getElementById('stage');
  if (st) { LOOKS.forEach(l => st.classList.remove('look-' + l)); st.classList.add('look-' + look); }
  const HS = n => { const s = Math.sin(n * 127.1 + 11.3) * 43758.5453; return s - Math.floor(s); };
  const W = 1920, H = 1080;

  /* ---------- iso: isometric blocks drifting right to left along two bands, windows switching on and off ---------- */
  const ISO = (() => {
    const N = 16, PITCH = 190, SPD = 9;
    const block = (k) => {
      const w = 60 + Math.round(HS(k) * 50), d = 40 + Math.round(HS(k + 3) * 30), h = 50 + Math.round(HS(k + 7) * 150);
      const c = .5, sx = w, sy = w * c, dx = -d, dy = d * c;   // iso axes
      const top = `M0 ${-h}l${sx} ${sy}l${dx} ${dy}l${-sx} ${-sy}z`;
      const left = `M${dx} ${dy - h}l${sx} ${sy}v${h}l${-sx} ${-sy}z`, right = `M${sx + dx} ${sy + dy - h}l${-dx} ${-dy}v${h}l${dx} ${dy}z`;
      let win = '';
      for (let r = 0; r < Math.floor(h / 26); r++) for (let q = 0; q < 3; q++) {
        const x = dx + 10 + q * (sx - 20) / 3, y = dy - h + 16 + r * 26 + (q * (sx - 20) / 3) * c;
        win += `<rect class="w" data-n="${k * 97 + r * 7 + q}" x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="7" height="10" transform="skewY(26.5)"/>`;
      }
      return `<path class="t" d="${top}"/><path class="l" d="${left}"/><path class="r" d="${right}"/>${win}`;
    };
    return {
      html: () => `<div class="dw-g"><svg viewBox="0 0 ${W} ${H}"><path class="road" d="M-40 1010L1960 1010"/><path class="road" d="M-40 140L1960 140"/>` +
        [0, 1].map(b => `<g class="band" data-b="${b}">${Array.from({ length: N }, () => '<g class="blk"></g>').join('')}</g>`).join('') + '</svg></div>',
      frame: (g, T) => g.querySelectorAll('.dw-g g.band').forEach(band => {
        const b = +band.dataset.b, off = T * SPD * (b ? .7 : 1), span = N * PITCH, base = b ? 130 : 1040;
        [...band.children].forEach((e, i) => {
          const m = off - i * PITCH + b * 95, cyc = Math.floor(m / span), x = span - (m - cyc * span) - 260, k = i + cyc * N + b * 1000;
          if (e.dataset.k !== String(k)) { e.innerHTML = block(k); e.dataset.k = String(k); }
          e.setAttribute('transform', `translate(${x.toFixed(1)} ${base}) scale(${b ? .55 : .8})`);
          e.style.opacity = b ? .6 : .85;
          e.querySelectorAll('.w').forEach(w => { const n = +w.dataset.n; w.style.opacity = HS(n + Math.floor(T / (2 + HS(n) * 4))) > .55 ? .9 : .08; });
        });
      }),
    };
  })();

  /* ---------- neon: network paths with light trails running along them ---------- */
  const NEON = (() => {
    const C = ['#39F5A6', '#4DB2FF', '#FFC24A', '#3FF0FF', '#C49BFF', '#FF7048'];
    const paths = Array.from({ length: 11 }, (_, i) => {
      const y = 70 + i * 92 + (HS(i) - .5) * 40, y2 = y + (HS(i + 5) - .5) * 260, xm = 500 + HS(i + 9) * 900;
      return `M-60 ${y.toFixed(0)}H${(xm - 120).toFixed(0)}L${xm.toFixed(0)} ${y2.toFixed(0)}H1980`;
    });
    return {
      html: () => `<div class="dw-g"><svg viewBox="0 0 ${W} ${H}">` + paths.map((d, i) =>
        `<path class="bed" d="${d}"/><path class="tr" d="${d}" pathLength="1000" style="color:${C[i % 6]};stroke:${C[i % 6]}"/><path class="tr hd" d="${d}" pathLength="1000" style="color:${C[i % 6]};stroke:${C[i % 6]}"/>`).join('') + '</svg></div>',
      frame: (g, T) => {
        const trs = g.querySelectorAll('.dw-g path.tr');
        for (let i = 0; i < trs.length; i += 2) {
          const k = i / 2, spd = 60 + HS(k + 2) * 90, ph = HS(k + 4) * 1000, len = 90 + HS(k + 6) * 120;
          const p = (T * spd + ph) % 1300 - 150;
          trs[i].style.strokeDasharray = `${len} 2000`; trs[i].style.strokeDashoffset = (-p + len * .1).toFixed(1);
          trs[i + 1].style.strokeDasharray = `14 2000`; trs[i + 1].style.strokeDashoffset = (-(p + len - 14)).toFixed(1);
          trs[i].style.opacity = trs[i + 1].style.opacity = (p > -100 && p < 1100 ? .55 : 0);
        }
      },
    };
  })();

  /* ---------- paper: three torn-paper layers drifting at different speeds (parallax) ---------- */
  const PAPER = (() => {
    const L = [{ c: '#261F1A', y: 760, a: 70, s: 6 }, { c: '#2F2620', y: 860, a: 55, s: 11 }, { c: '#3A2F27', y: 960, a: 40, s: 17 }];
    const top = [{ c: '#241D18', y: 150, a: 60, s: 5 }];
    const wave = (l, k, flip) => {
      let d = `M-200 ${flip ? -10 : H + 10}`;
      for (let x = -200; x <= W + 400; x += 80) {
        const y = l.y + Math.sin(x / 210 + k) * l.a * .6 + (HS(x + k * 31) - .5) * l.a * .5;
        d += `L${x} ${y.toFixed(1)}`;
      }
      return d + `L${W + 400} ${flip ? -10 : H + 10}Z`;
    };
    return {
      html: () => `<div class="dw-g"><svg viewBox="0 0 ${W} ${H}">` + top.map((l, i) => `<g class="ly" data-t="1" data-i="${i}"><path d="${wave(l, i, 1)}" fill="${l.c}"/></g>`).join('') +
        L.map((l, i) => `<g class="ly" data-i="${i}"><path d="${wave(l, i + 2)}" fill="${l.c}"/></g>`).join('') + '</svg></div>',
      frame: (g, T) => g.querySelectorAll('.dw-g g.ly').forEach(e => {
        const i = +e.dataset.i, l = e.dataset.t ? top[i] : L[i];
        const x = -((T * l.s) % 160), y = Math.sin(T / (7 + i * 2)) * 8;
        e.setAttribute('transform', `translate(${x.toFixed(1)} ${y.toFixed(1)})`);
      }),
    };
  })();

  /* ---------- aurora: four blurred colour fields orbiting slowly ---------- */
  const AURORA = (() => {
    const B = [{ c: '#3B2A8F', w: 1100, x: 300, y: 200, r: 260, p: 46 }, { c: '#0F6D7A', w: 900, x: 1400, y: 300, r: 220, p: 58 },
      { c: '#6A2C7E', w: 800, x: 1100, y: 850, r: 240, p: 52 }, { c: '#1D4FA0', w: 1000, x: 500, y: 900, r: 200, p: 64 }];
    return {
      html: () => '<div class="dw-g">' + B.map((b, i) => `<i class="ab" data-i="${i}" style="width:${b.w}px;height:${b.w * .7}px;background:${b.c};left:${b.x - b.w / 2}px;top:${b.y - b.w * .35}px"></i>`).join('') + '</div>',
      frame: (g, T) => g.querySelectorAll('.dw-g .ab').forEach(e => {
        const b = B[+e.dataset.i], a = T / b.p * Math.PI * 2 + +e.dataset.i;
        e.style.transform = `translate(${(Math.cos(a) * b.r).toFixed(1)}px,${(Math.sin(a * 1.3) * b.r * .6).toFixed(1)}px) scale(${(1 + Math.sin(a * .7) * .12).toFixed(3)})`;
      }),
    };
  })();

  const G = { iso: ISO, neon: NEON, paper: PAPER, aurora: AURORA }[look];
  window.BS_GROUND = { theme: 'doorway', kind: 'doorway', icons: {}, marks: [], routes: [], nodes: [], html: G.html, frame: G.frame };
  if (window.bsInstallGround) window.bsInstallGround();
})();
