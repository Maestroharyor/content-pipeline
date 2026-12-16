/* quay: a container port at night. Built for projects/docker-vs-kubernetes, his pick of four rendered looks (2026-11-22):
   "i like control room and harbour". One theme, two families: Harbour draws every analogy (a flat inked port, KoHo
   lettering, warm sodium lights, water that moves), Control room carries the tech (rounded dark monitors with header bars
   and LEDs, JetBrains Mono, a live cluster status board, a log ticker). A theme ON slate (PROJECT.theme 'quay', themeBase
   ['slate']): slate's engine, ON / split pushes, VS Code, Terminal, Chrome, chips, cards, arrows and the tracker all apply.

   Every kind times itself from beats ([beat, value] lists switch states; a beat is a cue-sheet name or seconds).

   ---------- hb: a harbour drawing (viewBox vb = [1600, 700] by default, or [x, y, w, h] to frame part of it, scaled to the item box; keep the ratio)
     {k:'hb', props: [prop], water?: true (a moving water band along the bottom), sky?: false}
     prop {t, id, x, y (the prop's bottom-centre in the viewBox), s? (scale), b? (enters: pops up), out? (fades),
           kf?: [[beat, {x?, y?, s?, o?, r?}], …] (moves to each pose over .7 s), st?: [[beat, state], …], …}
       container {col: o|t|y|v|b|r, w? 240, h? 116, stamp?: {b, text}, tag?}   a corrugated box; stamp thumps on its side
       truck     {cols: [3 colours]}        a cab + flatbed with three boxes; wheels turn while a kf moves it
       ship      {cols: [[row0…], [row1…]]} a hull with stacked boxes
       crane     {hook?: {col, b, from: [dx, dy], to: [dx, dy]} (a box rides the hook between the two offsets), sign?}
       port      {}                         two cranes + a ship (the hook's "a whole port")
       warehouse {label, logo?}             a shed with a big door (Docker Hub)
       tower     {rows: [labels], lit?: [beats]}   the control tower: a lit cab + a sign "Control plane"
       berth     {label}                    a dock platform with a small crane: one worker node
       pod       {col}                      a dashed rounded wrapper around a box (a Pod)
       thermo    {set: 22, reads: [[beat, n]], flame: [[beat, true|false]]}   a room: thermostat, heater with a flame
       desk      {st: [[beat, 'sleep'|'awake']], who?, whoSleep?}   a night operator at a terminal; asleep shows zZ. who: a cast
                 character (assets/avatars/<who>.svg from npm run kit) instead of the flat figure
       img       {src, w, h?}               an image (an emoji png, a logo)
       q         {r?}                       a ? badge that wobbles while it waits
       panel     {w, h, title?}             a framed inset with a title tab (the restaurant beside the port)
       frame     {w, h, label?}             a dashed boundary round a group (the cluster)
       berth     … load?: [[colours]], loadB?   containers stacked on the dock, popping on in turn
       vs        {st: [[beat, 'x']]}        a "vs" badge, struck left to right on 'x'
       stamp     {text, col?}               a rubber stamp that thumps in at b
       bubble    {text, w?}                 a speech bubble (tail at its bottom-left)
       txt       {text, cls?: 'big'|'sub'|'tag'}   KoHo lettering
   ---------- mon: a control-room monitor  {title, sub?, st?: [[beat, 'ok'|'bad'|'off'|'warn']], led?: true, rec?}
     a rounded dark panel with a header bar (LED + mono title); the body is empty: place items over it (z above).
   ---------- board: the cluster status board, one canvas whose states animate (rows 21-30)
     {cp?: {title?, rows: [labels], lit?: [beat per row]}, nodes: [{name, b?, st?: [[beat, 'ok'|'down']], kl?: beat,
       pods: [{name, b?, out?, st?: [[beat, 'ok'|'bad'|'new'|'gone']], ver?: [[beat, 'v1.1']]}]}],
      want?: {b, steps: [[beat, n]]}, have?: {steps: [[beat, n]]}, log?: [[beat, text]], clock?: {b, text}, cpw? (px)}
   ---------- stack: the Docker stack, built top down
     {layers: [{label, sub?, b, cls?}], desk?: {b, label?, lift?: beat}, kube?: {b, label?}, flow?: beat}
     desk brackets the top two layers ("front desk"); on lift they rise and fade; kube slides in where they were and an
     arrow joins it straight to the third layer (containerd). flow: true: a request pill (flowLabel) hops down the layers, one
     hop per layer beat, each layer lighting as it lands (not `walk`: bistro reads that as a packet path).
   ---------- steps: a numbered top-down list, ? until each row's beat  {rows: [{label, b}]}
   ---------- balance: a beam scale  {left: {label, chips: [text], b, step?}, right: {label, b, text?}}: parts drop left, the
     right pan's container grows on right.b and tips it back
   ---------- socket: the kubelet's CRI socket and plugs  {plugs: [{name, b, fit: true|false, logo?}], label?}
   ---------- tmap: the three-row tool map  {compact? (the narrow over-the-face column), rows: [{label, b, chips: [{name, b, logo?, tag?, tb?}]}], under?: {b, label}}
   ---------- gauge: a CPU gauge {label?, steps: [[beat, 0..100]]}     loop: Desired → Observe → Compare → Act {b, labels?}
   ---------- the ground: a night port that moves: stars, a far skyline of gantry cranes with blinking aircraft lights,
   water along the bottom with drifting wave lines, a searchlight sweep. Margins and low opacity: never behind a word. */
(function () {
  if (!window.SL) throw new Error('quay: core/templates/slate.js must load first');
  const ON = !!(window.PROJECT && PROJECT.theme === 'quay');
  if (!ON) return;
  const U = SL.util, f1 = U.f1, cl = U.cl, eo = U.eo;
  const eio = x => { x = cl(x, 0, 1); return x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; };
  const bk = x => { x = cl(x, 0, 1); const c = 1.7; return 1 + (c + 1) * Math.pow(x - 1, 3) + c * Math.pow(x - 1, 2); };
  const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  const INK = '#0B0F24';
  const PA = s => (typeof passet === 'function' ? passet(s) : 'assets/' + s);
  const COL = { o: '#E8743B', t: '#2BB3A3', y: '#F2C14E', v: '#8B7CF6', b: '#4C7DFF', r: '#E0525A', g: '#3FBF7F', w: '#E8ECF8' };
  const C = { g: '#55D6A0', b: '#6EA8FF', a: '#FFC94D', r: '#FF6B6B', v: '#B49CFF', o: '#FF9A5C', t: '#5FE0EA', mute: '#5B6B88' };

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
    const state = (list, d = .4) => {
      let cur = null, prev = null, k = 1, since = 0;
      (list || []).forEach(([b, v]) => { const x = atB(b); if (x != null && x >= 0) { prev = cur; cur = v; k = eo(cl(x / d, 0, 1)); since = x; } });
      return { v: cur, prev, k, since };
    };
    // pre: already on screen from the slide's first frame (the same canvas continuing from the slide before, xf 'cut')
    const pre = it.__pre || it.pre;
    const r0 = pre ? { s: -99 } : U.enterAt(c, B, it, .6);
    const s0 = pre ? -99 : (r0.beat || B.on ? r0.s : null);
    const since = s0 == null ? (r0.p >= 1 ? 99 : r0.p * 2) : t - s0;
    return { t, atB, ramp, state, since };
  }
  const beatsOf = (...lists) => lists.flat().filter(b => b && typeof b === 'string');
  const stB = st => (st || []).map(s => s[0]);

  /* ================================ harbour drawings ================================ */
  const ribs = (x, y, w, h, n) => Array.from({ length: n }, (_, i) => `<path class="rib" d="M${f1(x + (i + 1) * w / (n + 1))} ${f1(y + 8)}v${f1(h - 16)}"/>`).join('');
  const boxD = (w, h, col, n) => `<rect x="${-w / 2}" y="${-h}" width="${w}" height="${h}" rx="6" fill="${COL[col] || col}" class="ol"/>${ribs(-w / 2, -h, w, h, n)}`;
  const DRAW = {
    container: p => { const w = p.w || 240, h = p.h || 116;
      return boxD(w, h, p.col || 'o', 6) + `<rect x="${w / 2 - 40}" y="${-h + 12}" width="26" height="${h - 24}" rx="4" class="door"/>` +
        (p.tag ? `<text class="hb-tag" x="-14" y="${f1(-h / 2 + h * .08)}" style="font-size:${f1(Math.max(26, h * .2))}px">${esc(p.tag)}</text>` : '') +
        (p.stamp ? (() => { const sw = w * .78, sh = h * .4, fs = Math.min(sh * .62, sw / (p.stamp.text.length * .78)); return `<g class="hb-st"><rect x="${f1(-sw / 2 - 14)}" y="${f1(-h / 2 - sh / 2)}" width="${f1(sw)}" height="${f1(sh)}" rx="8"/><text x="-14" y="${f1(-h / 2 + fs * .36)}" style="font-size:${f1(fs)}px">${esc(p.stamp.text)}</text></g>`; })() : ''); },
    truck: p => { const cols = p.cols || ['o', 't', 'y'];
      return cols.map((c, i) => `<g transform="translate(${-150 + i * 96} -40)">${boxD(88, 60, c, 2)}</g>`).join('') +
        `<rect x="-200" y="-40" width="300" height="26" rx="6" class="bed ol"/><path d="M100 -14V-92h58l44 48v30z" class="cab ol"/><path d="M114 -80h38l28 30h-66z" class="win ol"/>` +
        [-150, -20, 150].map(x => `<g class="wh" transform="translate(${x} 0)"><circle r="26" class="tyre ol"/><path d="M-14 0H14M0 -14V14" class="hub"/></g>`).join(''); },
    ship: p => { const rows = p.cols || [['t', 'o', 'y', 'v'], ['y', 'v', 't']];
      return `<path d="M-210 0h420l-40 46h-340z" class="hull ol" transform="translate(0 -46)"/>` +
        rows.map((r, j) => r.map((c, i) => `<g transform="translate(${-r.length * 37 + 37 + i * 74} ${-46 - j * 44})">${boxD(70, 44, c, 2)}</g>`).join('')).join(''); },
    crane: p => `<path d="M-50 0V-300M50 0V-300M-50 -300H50M-50 -170L50 -300M50 -170L-50 -300M-150 -300H240" class="gantry"/><path d="M-150 -300V-270H240V-300" class="boom ol"/>` +
      (p.hook ? `<path class="rope" d="M0 0V0"/><g class="hook">${boxD(92, 56, p.hook.col || 'o', 2)}</g>` : '') +
      (p.sign ? `<g transform="translate(45 -330)"><rect x="-110" y="-30" width="220" height="48" rx="10" class="sign ol"/><text class="hb-sg" x="0" y="4">${esc(p.sign)}</text></g>` : ''),
    port: () => `<g transform="translate(-120 0) scale(.82)">${DRAW.crane({})}</g><g transform="translate(110 0) scale(.95)">${DRAW.crane({})}</g><g transform="translate(0 0)">${DRAW.ship({})}</g>`,
    warehouse: p => `<path d="M-220 0V-190L0 -280L220 -190V0z" class="shed ol"/><rect x="-90" y="-150" width="180" height="150" rx="6" class="shdoor ol"/>` +
      Array.from({ length: 5 }, (_, i) => `<path class="slat" d="M-86 ${-130 + i * 28}h172"/>`).join('') +
      `<g transform="translate(0 -222)"><rect x="-130" y="-30" width="260" height="52" rx="12" class="sign ol"/><text class="hb-sg" x="0" y="6">${esc(p.label || 'Registry')}</text></g>`,
    tower: p => `<rect x="-90" y="-420" width="180" height="420" rx="10" class="twr ol"/><rect x="-130" y="-480" width="260" height="96" rx="14" class="cab2 ol"/>` +
      [0, 1, 2, 3].map(i => `<rect class="twin" data-i="${i}" x="${-110 + i * 56}" y="-464" width="44" height="54" rx="6"/>`).join('') +
      `<circle class="beacon" cx="0" cy="-504" r="16"/><g transform="translate(0 -350)"><rect x="-130" y="-30" width="260" height="56" rx="12" class="sign ol"/><text class="hb-sg" x="0" y="8">${esc(p.label || 'Control plane')}</text></g>` +
      (p.rows || []).map((r, i) => `<g class="trow" data-i="${i}"><rect x="-80" y="${-276 + i * 58}" width="160" height="44" rx="8" class="trw"/><text class="hb-tr" x="0" y="${-247 + i * 58}">${esc(r)}</text></g>`).join(''),
    // load: rows of box colours stacked on the dock (the containers this node runs), bottom row first
    berth: p => `<rect x="-160" y="-30" width="320" height="40" class="dock ol"/><path d="M-120 -30V-250M0 -30V-250M-120 -250H130" class="gantry"/>` +
      (p.load || []).map((row, j) => row.map((c, i) => `<g class="ld" data-j="${j}" transform="translate(${f1(-row.length * 38 + 38 + i * 76 + 40)} ${-34 - j * 48})">${boxD(70, 46, c, 2)}</g>`).join('')).join('') +
      `<g transform="translate(-30 -6)"><rect x="-110" y="-46" width="220" height="50" rx="10" class="sign2 ol"/><text class="hb-sg2" x="0" y="-12">${esc(p.label || 'Worker node')}</text></g>`,
    pod: p => `<rect x="-70" y="-100" width="140" height="100" rx="24" class="podw"/><g transform="translate(0 -18)">${boxD(96, 58, p.col || 't', 2)}</g><text class="hb-pod" x="0" y="34">Pod</text>`,
    thermo: p => `<rect x="-420" y="-360" width="840" height="360" rx="18" class="room ol"/><rect x="-360" y="-300" width="200" height="140" rx="10" class="rwin ol"/>` +
      `<g transform="translate(160 -230)"><rect x="-90" y="-80" width="180" height="160" rx="26" class="tdev ol"/><text class="hb-rd" x="0" y="10">${p.set || 22}°</text><text class="hb-set" x="0" y="52">set ${p.set || 22}°</text></g>` +
      `<g transform="translate(-140 -20)"><rect x="-120" y="-90" width="240" height="90" rx="10" class="heater ol"/>${[0, 1, 2, 3, 4].map(i => `<path class="fin" d="M${-90 + i * 45} -80v70"/>`).join('')}<g class="flame"><path d="M0 -150c-30 -30 -10 -60 0 -80c10 20 30 50 0 80z" class="fl1"/><path d="M0 -124c-14 -14 -4 -30 0 -40c4 10 14 26 0 40z" class="fl2"/></g></g>`,
    /* the night desk. who: a cast character (assets/avatars/<who>.svg, DiceBear Notionists; review 1: "Use character set
       for this") seated behind the desk; whoSleep: the one shown asleep (tilted, zZ). Without who: the old flat figure. */
    desk: p => (p.who ? `<g class="op" transform="translate(-150 -60)"><image class="who aw" href="${PA('avatars/' + p.who + '.svg')}" x="-125" y="-262" width="250" height="250"/>` +
        `<image class="who sl" href="${PA('avatars/' + (p.whoSleep || p.who) + '.svg')}" x="-125" y="-262" width="250" height="250" opacity="0"/></g>`
      : `<g class="op" transform="translate(-130 -80)"><circle cx="0" cy="-150" r="30" class="skin ol"/><path d="M-30 -158q30 -36 60 0" class="hair"/><rect x="-40" y="-118" width="80" height="100" rx="30" class="shirt ol"/>` +
        `<g class="eyes"><circle cx="-10" cy="-150" r="3.5" class="ink"/><circle cx="10" cy="-150" r="3.5" class="ink"/></g><path class="lids" d="M-16 -150h12M4 -150h12"/></g>`) +
      `<rect x="-230" y="-80" width="460" height="80" rx="8" class="dsk ol"/><rect x="-30" y="-230" width="220" height="150" rx="10" class="scr ol"/><rect x="-16" y="-216" width="192" height="122" rx="6" class="scrg"/>` +
      `<g class="zz"><text class="hb-z" x="-110" y="-300">z</text><text class="hb-z s2" x="-80" y="-340">z</text><text class="hb-z s3" x="-50" y="-385">Z</text></g>`,
    // an image (an emoji from npm run kit, a logo), bottom-centred like every prop
    img: p => `<image href="${p.src}" x="${-(p.w || 120) / 2}" y="${-(p.h || p.w || 120)}" width="${p.w || 120}" height="${p.h || p.w || 120}"/>`,
    // a question badge (the hook's "where does one stop?"): an amber disc with a ?, it wobbles while it waits
    q: p => `<g class="qb"><circle r="${p.r || 44}" cy="${-(p.r || 44)}" class="qd ol"/><text class="hb-q" x="0" y="${-(p.r || 44) + (p.r || 44) * .42}" style="font-size:${f1((p.r || 44) * 1.3)}px">?</text></g>`,
    // a framed inset (the restaurant beside the harbour): rounded panel + a title tab at its top-left
    panel: p => `<rect x="${-p.w / 2}" y="${-p.h}" width="${p.w}" height="${p.h}" rx="24" class="pnl"/>${p.title ? `<g transform="translate(${-p.w / 2 + 30} ${-p.h})"><rect x="0" y="-26" width="${f1(p.title.length * 17 + 44)}" height="52" rx="26" class="pnt"/><text class="hb-pt" x="22" y="10">${esc(p.title)}</text></g>` : ''}`,
    // a dashed boundary around a group (the cluster), its label in a tab at the top-left
    frame: p => `<rect x="${-p.w / 2}" y="${-p.h}" width="${p.w}" height="${p.h}" rx="28" class="frm"/>${p.label ? `<g transform="translate(${-p.w / 2 + 40} ${-p.h})"><rect x="0" y="-28" width="${f1(p.label.length * 15.6 + 48)}" height="56" rx="28" class="frt"/><text class="hb-ft" x="24" y="9">${esc(p.label)}</text></g>` : ''}`,
    vs: () => `<circle r="46" cy="-46" class="vsb ol"/><text class="hb-vs" x="0" y="-30">vs</text><path class="vsx" d="M-52 -98L52 6" pathLength="1"/>`,
    stamp: p => `<g class="stp" transform="rotate(-8)"><rect x="${-(p.w || 300) / 2}" y="-70" width="${p.w || 300}" height="70" rx="10" style="stroke:${COL[p.col] || p.col || '#FF6B6B'}"/><text x="0" y="-22" style="fill:${COL[p.col] || p.col || '#FF6B6B'}">${esc(p.text)}</text></g>`,
    bubble: p => { const w = p.w || 320; return `<g class="bub"><rect x="0" y="-86" width="${w}" height="74" rx="22" class="bbg ol"/><path d="M28 -14l-6 28l30 -20" class="bbt"/><text class="hb-bb" x="${w / 2}" y="-40">${esc(p.text)}</text></g>`; },
    txt: p => `<text class="hb-t ${p.cls || ''}" x="0" y="0">${esc(p.text)}</text>`,
  };
  const mono = l => /^aws:|^p:|\//.test(l) ? '' : ' class="mono"';
  const pB = p => beatsOf([p.b, p.out, p.loadB],(p.kf || []).map(k => k[0]), stB(p.st), stB(p.reads), stB(p.flame), p.hook ? [p.hook.b] : [], p.stamp ? [p.stamp.b] : [], p.lit || []);

  SL.kind('hb', {
    fx: 'none',
    beats: it => (it.props || []).flatMap(pB),
    html: it => {
      const vb = it.vb || [1600, 700];
      const water = !it.water ? '' : `<g class="hb-water"><rect x="-50" y="${vb[1] - 70}" width="${vb[0] + 100}" height="120" class="sea"/>${[0, 1, 2].map(i => `<path class="wv" data-i="${i}" d="${Array.from({ length: 30 }, (_, k) => `${k ? '' : 'M-200 ' + (vb[1] - 48 + i * 22) + ' '}q40 -10 80 0`).join(' ')}"/>`).join('')}</g>`;
      const props = (it.props || []).map(p => `<g class="hp hp-${p.t}" data-p="${p.id}" transform="translate(${p.x} ${p.y}) scale(${p.s || 1})"><g class="in">${DRAW[p.t](p)}</g></g>`).join('');
      return `<svg class="qy-hb" viewBox="${vb.length === 4 ? vb.join(' ') : '0 0 ' + vb[0] + ' ' + vb[1]}" preserveAspectRatio="xMidYMid meet">${water}<g>${props}</g></svg>`;
    },
    frame: (c, B, it, e) => {
      const K = clock(c, B, it), t = K.t;
      e.querySelectorAll('.hb-water .wv').forEach((w, i) => w.setAttribute('transform', `translate(${f1(-((t * (22 + i * 9)) % 80))} 0)`));
      (it.props || []).forEach(p => {
        const g = e.querySelector(`.hp[data-p="${p.id}"]`); if (!g) return;
        const a = p.b != null ? K.atB(p.b) : K.since;
        const k = a == null ? 1 : a < 0 ? 0 : bk(a / .5), vis = a == null ? 1 : a < 0 ? 0 : cl(a / .18, 0, 1);
        // pose: the base, then each keyframe reached, tweened over .7 s
        let x = p.x, y = p.y, s = p.s || 1, o = 1, r = 0, moving = false;
        (p.kf || []).forEach(([b, q]) => {
          const d = K.atB(b); if (d == null || d < 0) return;
          const m = eio(d / (q.d || .7));
          if (m < 1) moving = true;
          if (q.x != null) x = x + (q.x - x) * m; if (q.y != null) y = y + (q.y - y) * m; if (q.s != null) s = s + (q.s - s) * m;
          if (q.o != null) o = o + (q.o - o) * m; if (q.r != null) r = r + (q.r - r) * m;
        });
        const gone = p.out ? K.ramp(p.out, .35) : 0;
        g.setAttribute('transform', `translate(${f1(x)} ${f1(y + (1 - k) * 40)}) rotate(${f1(r)}) scale(${(s * (.7 + .3 * k)).toFixed(3)})`);
        g.style.opacity = (vis * o * (1 - gone)).toFixed(3);
        const st = K.state(p.st);
        if (p.t === 'truck') g.querySelectorAll('.wh').forEach(w => w.setAttribute('transform', `translate(${w.getAttribute('transform').match(/translate\(([-\d.]+)/)[1]} 0) rotate(${moving ? f1(t * 400) : 0})`));
        if (p.t === 'vs') { const x2 = st.v === 'x' ? st.k : 0; g.querySelector('.vsx').style.strokeDashoffset = (1 - x2).toFixed(3); }
        if (p.t === 'container' && p.stamp) { const q2 = K.ramp(p.stamp.b, .25), sg = g.querySelector('.hb-st'); sg.style.opacity = q2.toFixed(3); sg.style.transform = `scale(${(1.5 - .5 * q2).toFixed(3)})`; }
        if (p.t === 'stamp') { const q2 = a == null ? 1 : cl(a / .25, 0, 1); g.querySelector('.stp').setAttribute('transform', `rotate(-8) scale(${(1.6 - .6 * eo(q2)).toFixed(3)})`); }
        if (p.t === 'crane' && p.hook) {
          const h = p.hook, q2 = eio(cl((K.atB(h.b) ?? -1) / 1.2, 0, 1)), fx = h.from || [180, -120], tx = h.to || [180, -10];
          const hx = fx[0] + (tx[0] - fx[0]) * q2, hy = fx[1] + (tx[1] - fx[1]) * q2;
          g.querySelector('.hook').setAttribute('transform', `translate(${f1(hx)} ${f1(hy)})`);
          g.querySelector('.rope').setAttribute('d', `M${f1(hx)} -270V${f1(hy - 56)}`);
        }
        if (p.t === 'tower') {
          g.querySelectorAll('.twin').forEach((w, i) => { w.style.opacity = (.55 + .45 * Math.abs(Math.sin(t * .8 + i * 1.7))).toFixed(2); });
          g.querySelector('.beacon').style.opacity = Math.sin(t * 4) > 0 ? 1 : .3;
          g.querySelectorAll('.trow').forEach((w, i) => { const lb = (p.lit || [])[i]; const q2 = lb ? K.ramp(lb, .3) : 0; w.classList.toggle('on', q2 > .5); w.style.opacity = (.35 + .65 * q2).toFixed(3); });
        }
        if (p.t === 'thermo') {
          const rd = K.state(p.reads), fl = K.state(p.flame);
          const tx2 = g.querySelector('.hb-rd'), from = rd.prev != null ? rd.prev : (p.set || 22), to = rd.v != null ? rd.v : (p.set || 22);
          tx2.textContent = Math.round(from + (to - from) * cl(rd.since / 1.2, 0, 1)) + '°';
          tx2.classList.toggle('cold', to < (p.set || 22));
          const on = fl.v === true ? fl.k : fl.prev === true ? 1 - fl.k : 0;
          const f = g.querySelector('.flame'); f.style.opacity = on.toFixed(3); f.setAttribute('transform', `scale(${(1 + .06 * Math.sin(t * 9)).toFixed(3)} ${(1 + .1 * Math.sin(t * 7)).toFixed(3)})`);
          g.querySelector('.heater').style.filter = on > .5 ? 'drop-shadow(0 0 18px rgba(255,140,60,.7))' : '';
        }
        if (p.t === 'q') { const w = a == null || a < 0 ? 0 : Math.sin(t * 3.2 + p.x) * 7; g.querySelector('.qb').setAttribute('transform', `rotate(${f1(w)} 0 -40)`); }
        if (p.t === 'berth' && p.load) g.querySelectorAll('.ld').forEach((l, i) => { const lb = p.loadB != null ? K.atB(p.loadB) : a, d = lb == null ? 99 : lb - i * .12, q2 = d < 0 ? 0 : bk(cl(d / .4, 0, 1));
          const tr = l.getAttribute('transform').match(/translate\(([-\d.]+) ([-\d.]+)\)/); l.setAttribute('transform', `translate(${tr[1]} ${tr[2]}) translate(0 ${f1((1 - q2) * -60)})`); l.style.opacity = cl(d / .15, 0, 1).toFixed(2); });
        if (p.t === 'desk') {
          const sl = st.v === 'sleep' ? st.k : 0;
          if (p.who) {
            g.querySelector('.op').setAttribute('transform', `translate(-150 -60) rotate(${f1(sl * 12)} 0 -40) translate(0 ${f1(Math.sin(t * 1.6) * 2)})`);
            g.querySelector('.who.aw').setAttribute('opacity', (1 - sl).toFixed(2)); g.querySelector('.who.sl').setAttribute('opacity', sl.toFixed(2));
          } else {
            g.querySelector('.op').setAttribute('transform', `translate(-130 -80) rotate(${f1(sl * 14)} 0 -20)`);
            g.querySelector('.eyes').style.opacity = (1 - sl).toFixed(2); g.querySelector('.lids').style.opacity = sl.toFixed(2);
          }
          g.querySelectorAll('.hb-z').forEach((z, i) => { const ph = (t * .6 + i * .33) % 1; z.style.opacity = (sl * (ph < .8 ? ph / .8 : (1 - ph) / .2)).toFixed(2); z.setAttribute('transform', `translate(0 ${f1(-ph * 30)})`); });
          g.querySelector('.scrg').style.opacity = (.6 + .25 * Math.sin(t * 3)).toFixed(2);
        }
      });
      e.style.visibility = K.since < 0 && !it.__pre && !(it.props || []).some(p => p.b) ? 'hidden' : '';
    },
  });

  /* ================================ control room ================================ */
  SL.kind('mon', {
    fx: 'none',
    beats: it => stB(it.st),
    html: it => `<div class="qy-mon"><div class="hd"><i class="led"></i><span>${esc(it.title || '')}</span>${it.sub ? `<em>${esc(it.sub)}</em>` : ''}${it.rec ? '<b class="rec">● REC</b>' : ''}</div><div class="bd"></div></div>`,
    frame: (c, B, it, e) => {
      const K = clock(c, B, it), k = K.since < 0 ? 0 : eo(cl(K.since / .45, 0, 1)), st = K.state(it.st);
      e.style.opacity = k.toFixed(3); e.style.transform = `translateY(${f1((1 - k) * 24)}px)`;
      const m = e.querySelector('.qy-mon'); ['ok', 'bad', 'off', 'warn'].forEach(s => m.classList.toggle(s, st.v === s));
      const led = e.querySelector('.led'); led.style.opacity = st.v === 'off' ? .25 : (Math.sin(K.t * 5) > 0 ? 1 : .35);
      const rec = e.querySelector('.rec'); if (rec) rec.style.opacity = Math.sin(K.t * 4) > 0 ? 1 : .3;
      e.style.visibility = K.since < 0 ? 'hidden' : '';
    },
  });

  SL.kind('board', {
    fx: 'none',
    beats: it => beatsOf(it.cp ? it.cp.lit || [] : [], (it.nodes || []).flatMap(n => [n.b, n.kl, ...stB(n.st), ...(n.pods || []).flatMap(p => [p.b, p.out, ...stB(p.st), ...stB(p.ver)])]),
      it.want ? [it.want.b, ...stB(it.want.steps)] : [], it.have ? stB(it.have.steps) : [], stB(it.log), it.clock ? [it.clock.b] : [], it.timer ? [it.timer.b] : []),
    html: it => {
      const cpw = it.cp ? (it.cpw || 470) : 0, n = (it.nodes || []).length, gap = 18, nh = (it.h - 70 - gap * (n - 1)) / Math.max(1, n);
      const cp = it.cp ? `<div class="qy-cp" style="width:${cpw}px"><div class="hd"><i class="led on"></i><span>${esc(it.cp.title || 'CONTROL PLANE')}</span></div>` +
        it.cp.rows.map((r, i) => `<div class="row" data-i="${i}"><i class="dot"></i><b>${esc(r)}</b><em>ready</em></div>`).join('') +
        (it.want ? `<div class="cnt"><span>desired <b class="wn">0</b></span><span>running <b class="hv">0</b></span></div>` : '') + `</div>` : '';
      const nodes = (it.nodes || []).map((nd, j) => `<div class="qy-node" data-j="${j}" style="height:${f1(nh)}px"><div class="hd"><i class="led"></i><span>${esc(nd.name || 'WORKER NODE ' + (j + 1))}</span><em class="cpu">cpu 0%</em></div>` +
        `<div class="nb"><span class="kl"><b>kubelet</b><i class="dot"></i></span><span class="pods">${(nd.pods || []).map((p, q) => `<span class="pod" data-q="${q}"><i></i><b>${esc(p.name)}</b><em class="ver"></em></span>`).join('')}</span></div><div class="down">offline</div></div>`).join('');
      return `<div class="qy-board">${cp}<div class="qy-nodes" style="left:${cpw ? cpw + 24 : 0}px">${nodes}</div>` +
        `<div class="qy-log"><span class="pr">$</span><span class="lgt"></span><i class="crs"></i>${it.clock ? `<b class="clk">${esc(it.clock.text || '03:00')}</b>` : ''}${it.timer ? `<b class="tmr">0:00</b>` : ''}</div></div>`;
    },
    frame: (c, B, it, e) => {
      const K = clock(c, B, it), t = K.t, k = K.since < 0 ? 0 : eo(cl(K.since / .45, 0, 1));
      e.style.opacity = k.toFixed(3);
      if (it.cp) e.querySelectorAll('.qy-cp .row').forEach((r, i) => { const lb = (it.cp.lit || [])[i]; const on = lb ? K.ramp(lb, .3) : 1; r.classList.toggle('on', on > .5); r.style.opacity = (.35 + .65 * on).toFixed(3); });
      (it.nodes || []).forEach((nd, j) => {
        const el = e.querySelector(`.qy-node[data-j="${j}"]`); if (!el) return;
        const a = nd.b ? K.atB(nd.b) : K.since, q = a == null || a >= 99 ? 1 : a < 0 ? 0 : eo(cl(a / .45, 0, 1));
        el.style.opacity = q.toFixed(3); el.style.transform = `translateX(${f1((1 - q) * 30)}px)`;
        const st = K.state(nd.st), down = st.v === 'down' ? st.k : st.prev === 'down' ? 1 - st.k : 0;
        el.style.filter = down ? `grayscale(${down.toFixed(2)}) brightness(${(1 - .45 * down).toFixed(2)})` : '';
        el.querySelector('.down').style.opacity = down.toFixed(2);
        el.querySelector('.led').classList.toggle('on', down < .5);
        const kl = nd.kl ? K.ramp(nd.kl, .3) : 1; el.querySelector('.kl .dot').classList.toggle('on', kl > .5 && down < .5);
        let live = 0;
        (nd.pods || []).forEach((p, qi) => {
          const pe = el.querySelector(`.pod[data-q="${qi}"]`); if (!pe) return;
          const pa = p.b ? K.atB(p.b) : -0.5 + (a == null ? 99 : a), pin = pa == null ? 1 : pa < 0 ? 0 : bk(pa / .4), gone = p.out ? K.ramp(p.out, .35) : 0;
          const ps = K.state(p.st), bad = ps.v === 'bad' ? 1 : 0, ver = K.state(p.ver);
          pe.style.opacity = (cl(pin, 0, 1) * (1 - gone)).toFixed(3); pe.style.transform = `scale(${(.6 + .4 * pin).toFixed(3)})`;
          pe.classList.toggle('bad', !!bad && Math.sin(t * 10) > -.2); pe.classList.toggle('new', ps.v === 'new' && ps.since < 1.2);
          const ve = pe.querySelector('.ver'); ve.textContent = ver.v || ''; pe.classList.toggle('v2', !!ver.v);
          if (pin > .5 && gone < .5 && !bad && down < .5) live++;
        });
        el.querySelector('.cpu').textContent = 'cpu ' + (down > .5 || !live ? 0 : Math.round(14 + 6 * live + 7 * Math.sin(t * 1.7 + j * 2))) + '%';
      });
      const sv = (s, d) => { const v = K.state(s && s.steps); return v.v != null ? v.v : d; };
      if (it.want) { e.querySelector('.wn').textContent = sv(it.want, 0); e.querySelector('.cnt').style.opacity = K.ramp(it.want.b, .3).toFixed(2); }
      if (it.have) { const hv = e.querySelector('.hv'); const w = sv(it.want, 0), h2 = sv(it.have, 0); hv.textContent = h2; hv.classList.toggle('miss', h2 < w); }
      const lg = K.state(it.log), lt = e.querySelector('.lgt'), txt = lg.v || '';
      lt.textContent = txt.slice(0, Math.ceil(txt.length * cl(lg.since / .7, 0, 1)));
      e.querySelector('.crs').style.opacity = Math.sin(t * 8) > 0 ? 1 : 0;
      if (it.clock) e.querySelector('.clk').style.opacity = K.ramp(it.clock.b, .3).toFixed(2);
      if (it.timer) { const a = K.atB(it.timer.b), s = a == null || a < 0 ? 0 : Math.min(it.timer.to || 300, a * (it.timer.rate || 60)); e.querySelector('.tmr').textContent = Math.floor(s / 60) + ':' + String(Math.floor(s % 60)).padStart(2, '0'); e.querySelector('.tmr').style.opacity = a == null || a < 0 ? 0 : 1; }
      e.style.visibility = K.since < 0 ? 'hidden' : '';
    },
  });

  SL.kind('stack', {
    fx: 'none',
    beats: it => beatsOf((it.layers || []).map(l => l.b), it.desk ? [it.desk.b, it.desk.lift] : [], it.kube ? [it.kube.b] : [], [it.flow]),
    html: it => {
      const n = it.layers.length, lh = 96, gap = 34, top = it.kube ? 0 : 0;
      const ls = it.layers.map((l, i) => `<div class="qy-ly ${l.cls || ''}" data-i="${i}" style="top:${top + i * (lh + gap)}px;height:${lh}px"><b>${l.label}</b>${l.sub ? `<em>${l.sub}</em>` : ''}</div>`).join('');
      const ar = Array.from({ length: n - 1 }, (_, i) => `<i class="qy-la" data-i="${i}" style="top:${top + i * (lh + gap) + lh}px;height:${gap}px"></i>`).join('');
      const desk = it.desk ? `<div class="qy-desk" style="top:${top - 14}px;height:${2 * lh + gap + 28}px"><span>${esc(it.desk.label || 'front desk')}</span></div>` : '';
      const kube = it.kube ? `<div class="qy-ly kube" style="top:${top}px;height:${lh}px"><b>${esc(it.kube.label || 'kubelet')}</b><em>on every node</em></div><i class="qy-ka" style="top:${top + lh}px;height:${2 * (lh + gap) - lh}px"></i>` : '';
      return `<div class="qy-stack${it.flow ? ' flow' : ''}">${it.flow ? '<i class="qy-lane"></i>' : ''}${desk}${ls}${ar}${kube}<div class="qy-pk"><i></i><b>${esc(it.flowLabel || 'docker run')}</b></div></div>`;
    },
    frame: (c, B, it, e) => {
      const K = clock(c, B, it);
      const lift = it.desk && it.desk.lift ? K.ramp(it.desk.lift, .8) : 0;
      it.layers.forEach((l, i) => {
        const el = e.querySelector(`.qy-ly[data-i="${i}"]`), q = l.b ? K.ramp(l.b, .4) : 1, up = i < 2 ? lift : 0;
        el.style.opacity = (q * (1 - up)).toFixed(3); el.style.transform = `translateY(${f1(-(1 - q) * 30 - up * 160)}px)`;
        if (i < it.layers.length - 1) { const a = e.querySelector(`.qy-la[data-i="${i}"]`); const nb = it.layers[i + 1].b; a.style.opacity = ((nb ? K.ramp(nb, .3) : 1) * (i < 1 ? 1 - lift : i < 2 ? 1 - lift : 1)).toFixed(3); }
      });
      const d = e.querySelector('.qy-desk'); if (d) { const q = K.ramp(it.desk.b, .4); d.style.opacity = (q * (1 - lift)).toFixed(3); d.style.transform = `translateY(${f1(-lift * 160)}px)`; }
      if (it.kube) { const q = K.ramp(it.kube.b, .5); const kb = e.querySelector('.qy-ly.kube'), ka = e.querySelector('.qy-ka'); kb.style.opacity = q.toFixed(3); kb.style.transform = `translateY(${f1(-(1 - q) * 40)}px)`; ka.style.opacity = q.toFixed(3); ka.style.transform = `scaleY(${q.toFixed(3)})`; }
      /* flow (review 1: "the circle dot just moves down and not animated well"): a request pill appears on the first layer's
         beat and hops to each next layer on that layer's own beat (.7 s, eased), the connector drawing under it as it
         travels; a layer flashes as the request lands and stays lit; on the last layer the pill turns green. */
      const pk = e.querySelector('.qy-pk');
      if (it.flow) {
        const n = it.layers.length, cy = i => i * 130 + 48, arr = it.layers.map(l => K.atB(l.b));
        let at = -1; arr.forEach((v, i) => { if (v != null && v >= 0) at = i; });
        let y = at < 0 ? cy(0) : cy(at), q = 1;
        if (at > 0) { q = eio(cl(arr[at] / .7, 0, 1)); y = cy(at - 1) + (cy(at) - cy(at - 1)) * q; }
        const vis = at < 0 ? 0 : at === 0 ? cl(arr[0] / .25, 0, 1) : 1;
        pk.style.opacity = vis.toFixed(3); pk.style.top = f1(y) + 'px';
        pk.style.transform = `translate(-50%,-50%) scale(${(at === 0 ? .6 + .4 * bk(cl(arr[0] / .4, 0, 1)) : 1 + .08 * Math.sin(q * Math.PI)).toFixed(3)})`;
        pk.classList.toggle('done', at === n - 1 && q >= 1);
        it.layers.forEach((l, i) => {
          const el = e.querySelector(`.qy-ly[data-i="${i}"]`), v = arr[i], land = i === 0 ? v : v != null ? v - .7 : null;
          el.classList.toggle('lit', at >= i && land != null && land >= 0); el.classList.toggle('hit', land != null && land >= 0 && land < .6);
          if (i < n - 1) { const ar = e.querySelector(`.qy-la[data-i="${i}"]`); const nv = arr[i + 1]; ar.style.transform = `scaleY(${(nv == null || nv < 0 ? 0 : eio(cl(nv / .7, 0, 1))).toFixed(3)})`; }
        });
      } else pk.style.opacity = 0;
      e.style.visibility = K.since < 0 && !it.layers.some(l => l.b) ? 'hidden' : '';
    },
  });

  SL.kind('socket', {
    fx: 'none',
    beats: it => beatsOf((it.plugs || []).flatMap(p => [p.b, p.out])),
    html: it => `<div class="qy-sock"><div class="kb"><b>${esc(it.label || 'kubelet')}</b><span class="hole">CRI</span></div>` +
      (it.plugs || []).map((p, i) => `<div class="plug ${p.fit === false ? 'nofit' : ''}" data-i="${i}" style="top:${i * 120}px">${p.logo ? `<img src="${SL.src(p.logo)}"${mono(p.logo)} alt="">` : ''}<b>${esc(p.name)}</b><i class="pin"></i><em class="mk">${p.fit === false ? '✗' : '✓'}</em></div>`).join('') + `</div>`,
    frame: (c, B, it, e) => {
      const K = clock(c, B, it);
      (it.plugs || []).forEach((p, i) => {
        const el = e.querySelector(`.plug[data-i="${i}"]`), a = K.atB(p.b), q = a == null ? 1 : a < 0 ? 0 : eio(a / 1);
        const out = p.out ? K.ramp(p.out, .4) : 0, x = p.fit === false ? 380 - 120 * Math.sin(Math.min(q, 1) * Math.PI) * (q < 1 ? 1 : 0) : 380 * (1 - q);
        el.style.opacity = (cl((a == null ? 1 : a) / .2, 0, 1) * (1 - out)).toFixed(3);
        el.style.transform = `translateX(${f1(p.fit === false ? 380 - 260 * Math.min(1, q * 1.4) + (q > .7 ? 260 * (q - .7) / .3 * .5 : 0) : x)}px)`;
        el.querySelector('.mk').style.opacity = q >= 1 ? 1 : 0;
      });
      e.style.visibility = K.since < 0 ? 'hidden' : '';
    },
  });

  SL.kind('tmap', {
    fx: 'none',
    beats: it => beatsOf((it.rows || []).flatMap(r => [r.b, ...(r.chips || []).flatMap(ch => [ch.b, ch.tb])]), it.under ? [it.under.b] : []),
    html: it => `<div class="qy-tmap${it.compact ? ' cmp' : ''}">${(it.rows || []).map((r, i) => `<div class="tr" data-i="${i}"><b class="tl">${r.label}</b><span class="cs">${(r.chips || []).map((ch, j) =>
      `<span class="ch" data-j="${j}">${ch.logo ? `<img src="${SL.src(ch.logo)}"${mono(ch.logo)} alt="">` : ''}<b>${esc(ch.name)}</b>${ch.tag ? `<em>${esc(ch.tag)}</em>` : ''}<i>?</i></span>`).join('')}</span></div>`).join('')}` +
      (it.under ? `<div class="und"><b>${esc(it.under.label)}</b></div>` : '') + `</div>`,
    frame: (c, B, it, e) => {
      const K = clock(c, B, it);
      (it.rows || []).forEach((r, i) => {
        const re = e.querySelector(`.tr[data-i="${i}"]`), q = r.b ? K.ramp(r.b, .4) : 1;
        re.style.opacity = q.toFixed(3); re.style.transform = `translateY(${f1((1 - q) * 20)}px)`;
        (r.chips || []).forEach((ch, j) => {
          const ce = re.querySelector(`.ch[data-j="${j}"]`), a = ch.b ? K.atB(ch.b) : 99, named = a != null && a >= 0;
          ce.classList.toggle('named', named); ce.style.transform = named && a < .4 ? `scale(${(1 + .12 * Math.sin(a / .4 * Math.PI)).toFixed(3)})` : '';
          const tg = ce.querySelector('em'); if (tg) tg.style.opacity = ch.tb ? K.ramp(ch.tb, .3).toFixed(2) : named ? 1 : 0;
        });
      });
      const u = e.querySelector('.und'); if (u) { const q = K.ramp(it.under.b, .7); u.style.opacity = q.toFixed(3); u.style.transform = `translateY(${f1((1 - q) * 60)}px)`; }
      e.style.visibility = K.since < 0 && !(it.rows || []).some(r => r.b) ? 'hidden' : '';
    },
  });

  SL.kind('gauge', {
    fx: 'none',
    beats: it => stB(it.steps),
    html: it => `<div class="qy-gauge"><svg viewBox="-120 -120 240 140"><path class="trk" d="M-100 0A100 100 0 0 1 100 0"/><path class="val" d="M-100 0A100 100 0 0 1 100 0" pathLength="100"/><g class="ndl"><path d="M0 0L0 -86" /><circle r="10"/></g></svg><b class="pc">0%</b><em>${esc(it.label || 'CPU')}</em></div>`,
    frame: (c, B, it, e) => {
      const K = clock(c, B, it), s = K.state(it.steps), from = s.prev != null ? s.prev : 0, to = s.v != null ? s.v : 0, v = from + (to - from) * eio(s.since / 1);
      const jit = v + 2 * Math.sin(K.t * 3);
      e.querySelector('.val').style.strokeDasharray = `${f1(cl(jit, 0, 100))} 100`;
      e.querySelector('.ndl').setAttribute('transform', `rotate(${f1(-90 + 180 * cl(jit, 0, 100) / 100)})`);
      e.querySelector('.pc').textContent = Math.round(cl(jit, 0, 100)) + '%'; e.querySelector('.qy-gauge').classList.toggle('hot', v > 65);
      const q = K.since < 0 ? 0 : eo(cl(K.since / .4, 0, 1)); e.style.opacity = q.toFixed(3);
    },
  });

  SL.kind('loop', {
    fx: 'none',
    html: it => { const L = it.labels || ['Desired', 'Observe', 'Compare', 'Act'];
      return `<div class="qy-loop"><svg viewBox="-160 -160 320 320"><circle r="118" class="ring"/><circle r="118" class="run" pathLength="100"/></svg>${L.map((l, i) => `<b data-i="${i}" style="--a:${i * 90}deg">${esc(l)}</b>`).join('')}</div>`; },
    frame: (c, B, it, e) => {
      const K = clock(c, B, it), q = K.since < 0 ? 0 : eo(cl(K.since / .5, 0, 1)), ph = Math.max(0, K.since) * .5 % 1;
      e.style.opacity = q.toFixed(3);
      e.querySelector('.run').style.strokeDashoffset = f1(-ph * 100);
      e.querySelectorAll('.qy-loop b').forEach((b, i) => b.classList.toggle('on', Math.floor(ph * 4) === i));
    },
  });

  /* steps: a numbered list read top down (review 1: the agenda "should be top down"). Every row shows its number and a ?
     from the list's entrance (curiosity gap); on its beat the label flips in and the row lights; earlier rows tick ✓.
     {rows: [{label, b}], b} */
  SL.kind('steps', {
    fx: 'none',
    beats: it => beatsOf((it.rows || []).map(r => r.b)),
    html: it => `<div class="qy-steps">${(it.rows || []).map((r, i) => `<div class="st" data-i="${i}"><b class="n">${i + 1}</b><span class="lb"><i>?</i><em>${r.label}</em></span><u>✓</u></div>`).join('')}</div>`,
    frame: (c, B, it, e) => {
      const K = clock(c, B, it), rows = it.rows || [], ats = rows.map(r => K.atB(r.b));
      let cur = -1; ats.forEach((v, i) => { if (v != null && v >= 0) cur = i; });
      rows.forEach((r, i) => {
        const el = e.querySelector(`.st[data-i="${i}"]`), q = K.since < 0 ? 0 : eo(cl((K.since - i * .09) / .35, 0, 1)), a = ats[i], on = a != null && a >= 0;
        el.style.opacity = q.toFixed(3); el.style.transform = `translateY(${f1((1 - q) * -14)}px)`;
        const f = on ? cl(a / .35, 0, 1) : 0;
        el.querySelector('i').style.opacity = (1 - f).toFixed(3); const em = el.querySelector('em'); em.style.opacity = f.toFixed(3); em.style.transform = `translateY(${f1((1 - eo(f)) * 16)}px)`;
        el.classList.toggle('now', i === cur); el.classList.toggle('done', on && i < cur);
      });
      e.style.visibility = K.since < 0 ? 'hidden' : '';
    },
  });

  /* balance: Kubernetes' cost on a beam scale (review 1: "A lot of complexity … Redesign"). The parts drop one by one into
     the left pan and the beam tips that way; on right.b "your problems" (a container) grows in the right pan until the beam
     tips back past level: worth paying for. {left: {label, chips: [text], b, step?}, right: {label, b, text?}} */
  SL.kind('balance', {
    fx: 'none',
    beats: it => beatsOf([it.left && it.left.b, it.right && it.right.b]),
    html: it => {
      // review 4: the pan hangs from the beam end by two strings to the rims of its dish (a hook ring at the top), not a
      // short stub that stops in mid-air
      const STR = '<svg class="strs" viewBox="0 0 460 342"><path d="M230 6L14 332M230 6L446 332"/><circle cx="230" cy="6" r="7"/></svg>';
      const ch = (it.left.chips || []).map((t, i) => `<span class="bc ${['b', 'g', 'v', 'a'][i % 4]}" data-i="${i}">${esc(t)}</span>`).join('');
      return `<div class="qy-bal"><i class="post"></i><i class="base"></i><div class="beam"><i class="piv"></i></div>` +
        `<div class="pan l">${STR}<div class="dish"></div><div class="pile">${ch}</div><b class="pl r">${esc(it.left.label)}</b></div>` +
        `<div class="pan r">${STR}<div class="dish"></div><div class="crate"><span>${esc(it.right.text || 'Your problems')}</span></div><b class="pl g">${esc(it.right.label)}</b></div></div>`;
    },
    frame: (c, B, it, e) => {
      const K = clock(c, B, it), W = it.w, cx = W / 2, cy = 120, L = Math.min(W * .36, 380, (W - 470) / 2), n = (it.left.chips || []).length, step = it.left.step || .14;
      const la = K.atB(it.left.b), ra = K.atB(it.right.b);
      let landed = 0;
      e.querySelectorAll('.bc').forEach((b, i) => {
        const d = la == null ? 99 : la - i * step, q = d < 0 ? 0 : cl(d / .45, 0, 1), y = d < 0 ? -110 : -110 * (1 - q * q) + (q >= 1 ? 0 : 0);
        const bounce = q >= 1 ? Math.max(0, Math.sin(Math.min(1, (d - .45) / .25) * Math.PI) * 8 * (d < .7 ? 1 : 0)) : 0;
        const col = i % 3, row = Math.floor(i / 3);
        b.style.left = f1(14 + col * 140) + 'px'; b.style.bottom = f1(6 + row * 50) + 'px';
        b.style.transform = `translateY(${f1(y - bounce)}px) rotate(${f1(((i * 37) % 9 - 4) * (1 - q * .6))}deg)`; b.style.opacity = d < 0 ? 0 : cl(d / .1, 0, 1).toFixed(2);
        if (q >= 1) landed++;
      });
      const grow = ra == null || ra < 0 ? 0 : eio(cl(ra / 1.1, 0, 1));
      const th = -11 * (landed / Math.max(1, n)) * (1 - grow) + 7 * grow + Math.sin(K.t * 1.3) * .6;
      const rad = th * Math.PI / 180, ends = [-1, 1].map(s => [cx + s * L * Math.cos(rad), cy + s * L * Math.sin(rad)]);
      const beam = e.querySelector('.beam'); beam.style.left = f1(cx - L - 20) + 'px'; beam.style.width = f1(2 * L + 40) + 'px'; beam.style.top = f1(cy - 9) + 'px'; beam.style.transform = `rotate(${f1(th)}deg)`;
      e.querySelector('.post').style.cssText = `left:${f1(cx - 9)}px;top:${cy}px;height:${f1(it.h - cy - 40)}px`;
      e.querySelector('.base').style.cssText = `left:${f1(cx - 110)}px;top:${f1(it.h - 46)}px`;
      ['l', 'r'].forEach((s, j) => { const p = e.querySelector('.pan.' + s); p.style.left = f1(ends[j][0] - 230) + 'px'; p.style.top = f1(ends[j][1]) + 'px'; });
      const cr = e.querySelector('.crate'); cr.style.transform = `scale(${(.3 + .7 * grow).toFixed(3)})`; cr.style.opacity = ra == null || ra < 0 ? 0 : cl(ra / .2, 0, 1).toFixed(2);
      e.querySelectorAll('.pl').forEach((p, j) => { p.style.opacity = (j ? (ra == null || ra < 0 ? 0 : cl(ra / .3, 0, 1)) : la == null || la < 0 ? 0 : 1).toString(); });
      const q0 = K.since < 0 ? 0 : eo(cl(K.since / .4, 0, 1)); e.style.opacity = q0.toFixed(3);
    },
  });

  /* tstat: reconciliation as a real thermostat (review 2: "a better more realistic diagram for the thermostat part"). Left: a
     round smart thermostat (bezel, a tick ring over 10-30°, the room reading big, SET 22°; the ticks between the reading
     and the set point glow orange and it says HEATING while it closes the gap). Right: the room temperature over time,
     the desired value as a dashed line, the actual value tracing in live; on `drift` it falls to 20° (the gap shades in),
     on `fix` it climbs back. {b (enters), chartB? (the chart starts tracing; default b), setB (the dashed line), drift, fix, span? (s of chart, 10)} */
  SL.kind('tstat', {
    fx: 'none',
    beats: it => beatsOf([it.b, it.chartB, it.setB, it.drift, it.fix]),
    html: it => {
      const W = it.w - 600, H = it.h - 64, ticks = Array.from({ length: 61 }, (_, i) => { const a = (-135 + 270 * i / 60) * Math.PI / 180, r1 = i % 5 ? 196 : 188;
        return `<path class="tk" data-i="${i}" d="M${f1(Math.sin(a) * r1)} ${f1(-Math.cos(a) * r1)}L${f1(Math.sin(a) * 212)} ${f1(-Math.cos(a) * 212)}"/>`; }).join('');
      const yv = v => f1(H - 40 - (v - 19) * ((H - 80) / 4));
      const grid = [19, 20, 21, 22, 23].map(v => `<path class="gl" d="M64 ${yv(v)}H${W - 16}"/><text class="ax" x="54" y="${+yv(v) + 8}">${v}°</text>`).join('');
      return `<div class="qy-ts"><div class="wall"><div class="dial"><svg viewBox="-260 -260 520 520"><defs><linearGradient id="${it.id}-bz" x1="0" y1="0" x2="1" y2="1">` +
        `<stop offset="0" stop-color="#F2F5FA"/><stop offset=".5" stop-color="#8D97A8"/><stop offset="1" stop-color="#E4E8EF"/></linearGradient><radialGradient id="${it.id}-fc" cx=".5" cy=".4" r=".7">` +
        `<stop offset="0" stop-color="#1B2433"/><stop offset="1" stop-color="#05080F"/></radialGradient></defs><circle r="252" fill="url(#${it.id}-bz)"/><circle r="230" fill="url(#${it.id}-fc)"/>${ticks}</svg>` +
        `<div class="rd"><b class="rdv">22</b><i>°</i></div><span class="mode">Heating</span><span class="set">Set 22°</span></div><span class="cap">Thermostat</span></div>` +
        `<div class="chart" style="width:${W}px"><div class="hd"><b>Room temperature</b><span class="lg w">Desired</span><span class="lg a">Actual</span><span class="ht">Heater off</span></div>` +
        `<svg class="pl" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">${grid}<path class="gapf" d=""/><path class="want" d="M64 ${yv(22)}H${W - 16}"/><text class="wl" x="${W - 22}" y="${+yv(22) - 14}">Desired 22°</text>` +
        `<path class="act" d=""/><circle class="now" r="10"/><text class="gt" x="0" y="0">The gap</text></svg></div></div>`;
    },
    frame: (c, B, it, e) => {
      const K = clock(c, B, it), t = K.t, W = it.w - 600, H = it.h - 64, span = it.span || 10;
      const yv = v => H - 40 - (v - 19) * ((H - 80) / 4), x0 = 64, x1 = W - 16;
      const loc = b => { const a = K.atB(b); return a == null ? null : a >= 99 ? -1e6 : t - a; };   // the beat's own slide time
      const T0 = loc(it.chartB || it.b) ?? 0, Dl = it.drift ? loc(it.drift) : null, Fl = it.fix ? loc(it.fix) : null;
      const vAt = s => { let v = 22; if (Dl != null && s >= Dl) v = 22 - 2 * eio(cl((s - Dl) / .9, 0, 1)); if (Fl != null && s >= Fl) v = 20 + 2 * eio(cl((s - Fl) / 1.8, 0, 1)); return v + .05 * Math.sin(s * 2.3); };
      const heat = s => Dl != null && s >= Dl + .45 && !(Fl != null && s >= Fl + 2.1);
      const now = Math.max(T0, Math.min(t, T0 + span)), xs = s => x0 + (x1 - x0) * cl((s - T0) / span, 0, 1);
      const pts = []; for (let s = T0; s <= now + 1e-6; s += .05) pts.push([xs(s), yv(vAt(s))]);
      const shown = t >= T0;
      e.querySelector('.act').setAttribute('d', shown && pts.length ? 'M' + pts.map(p => f1(p[0]) + ' ' + f1(p[1])).join('L') : '');
      const gp = pts.filter(p => p[1] > yv(22) + 2);
      e.querySelector('.gapf').setAttribute('d', gp.length > 1 ? `M${f1(gp[0][0])} ${f1(yv(22))}L` + gp.map(p => f1(p[0]) + ' ' + f1(p[1])).join('L') + `L${f1(gp[gp.length - 1][0])} ${f1(yv(22))}Z` : '');
      const lo = gp.reduce((m, p) => !m || p[1] > m[1] ? p : m, null), gt = e.querySelector('.gt');
      gt.style.opacity = lo ? 1 : 0; if (lo) { gt.setAttribute('x', f1(lo[0] + 18)); gt.setAttribute('y', f1((yv(22) + lo[1]) / 2 + 9)); }
      const nw = e.querySelector('.now'), vn = vAt(now); nw.setAttribute('cx', f1(xs(now))); nw.setAttribute('cy', f1(yv(vn))); nw.style.opacity = shown ? 1 : 0;
      const sb = it.setB ? K.ramp(it.setB, .5) : 1; e.querySelector('.want').style.opacity = sb; e.querySelector('.wl').style.opacity = sb;
      const vr = vAt(Math.min(t, T0 + span)), on = heat(t);
      e.querySelector('.rdv').textContent = Math.round(vr);
      e.querySelector('.qy-ts').classList.toggle('heat', on);
      e.querySelector('.ht').textContent = on ? 'Heater on' : 'Heater off';
      e.querySelectorAll('.tk').forEach((k, i) => { const tv = 10 + 20 * i / 60;
        k.setAttribute('class', 'tk' + (Math.abs(tv - 22) < .2 ? ' setk' : on && tv >= vr - .17 && tv <= 22 ? ' hot' : Math.abs(tv - vr) < .2 ? ' rdk' : '')); });
      const q = K.since < 0 ? 0 : eo(cl(K.since / .45, 0, 1)); e.style.opacity = q.toFixed(3);
      e.querySelector('.chart').style.opacity = shown ? cl((t - T0) / .4, 0, 1).toFixed(3) : 0;
    },
  });

  /* strike: a card whose text is struck left to right on its beat (house rule: strikes draw, never fade in) */
  SL.kind('strike', {
    fx: 'none',
    beats: it => beatsOf([it.x2, it.out]),
    html: it => `<div class="qy-strike ${it.cls || ''}"><span class="tx">${it.html}<i class="sk"></i></span>${it.sub ? `<em>${it.sub}</em>` : ''}</div>`,
    frame: (c, B, it, e) => {
      const K = clock(c, B, it), q = K.since < 0 ? 0 : eo(cl(K.since / .4, 0, 1)), x = it.x2 ? eio(cl((K.atB(it.x2) ?? -1) / .35, 0, 1)) : 0;
      e.style.opacity = (q * (1 - (it.out ? K.ramp(it.out, .3) : 0))).toFixed(3); e.style.transform = `translateY(${f1((1 - q) * 18)}px)`;
      e.querySelector('.sk').style.transform = `scaleX(${x.toFixed(3)})`; e.querySelector('.qy-strike').classList.toggle('struck', x > .99);
      e.style.visibility = K.since < 0 ? 'hidden' : '';
    },
  });

  /* a checked code file's lines (npm run check-code → code.js); '$ ' marks them as typed commands for a Terminal */
  if (!window.CF) window.CF = f => { const l = (window.CODE || {})[f]; if (!l) throw new Error('code/' + f + ' missing: run npm run check-code'); return l.slice(); };
  // a continued line (leading spaces after a trailing backslash) stays part of the command above it, not a new prompt
  window.CMD = f => CF(f).map((l, i, a) => i && /\\$/.test(a[i - 1]) ? l : '$ ' + l);

  /* builders for slide authors (world coords, like SL's) */
  const X = (o, extra) => Object.assign(o, extra || {});
  window.QY = {
    C, COL, clock,
    hb: (id, x, y, w, h, props, o) => X({ id, k: 'hb', x, y, w, h, props }, o),
    mon: (id, x, y, w, h, title, o) => X({ id, k: 'mon', x, y, w, h, title }, o),
    board: (id, x, y, w, h, o) => X({ id, k: 'board', x, y, w, h }, o),
    stack: (id, x, y, w, h, layers, o) => X({ id, k: 'stack', x, y, w, h, layers }, o),
    socket: (id, x, y, w, h, plugs, o) => X({ id, k: 'socket', x, y, w, h, plugs }, o),
    tmap: (id, x, y, w, h, rows, o) => X({ id, k: 'tmap', x, y, w, h, rows }, o),
    gauge: (id, x, y, w, h, steps, o) => X({ id, k: 'gauge', x, y, w, h, steps }, o),
    loop: (id, x, y, w, h, o) => X({ id, k: 'loop', x, y, w, h }, o),
    strike: (id, x, y, w, h, html, o) => X({ id, k: 'strike', x, y, w, h, html }, o),
    steps: (id, x, y, w, h, rows, o) => X({ id, k: 'steps', x, y, w, h, rows }, o),
    balance: (id, x, y, w, h, left, right, o) => X({ id, k: 'balance', x, y, w, h, left, right }, o),
  };

  /* ================================ the ground ================================ */
  const HS = n => { const s = Math.sin(n * 127.1 + 11.3) * 43758.5453; return s - Math.floor(s); };
  const W = 1920, H = 1080;
  function html() {
    const stars = Array.from({ length: 64 }, (_, i) => `<circle class="star" cx="${f1(HS(i) * W)}" cy="${f1(HS(i + 99) * 420)}" r="${f1(1 + HS(i + 7) * 1.6)}"/>`).join('');
    const cr = (x, s) => `<g transform="translate(${x} ${H - 120}) scale(${s})"><path class="gc" d="M-40 0V-260M40 0V-260M-40 -260H40M-40 -150L40 -260M-130 -260H210V-238H-130z"/><circle class="al" cx="210" cy="-262" r="5"/></g>`;
    const cranes = [70, 230, 1690, 1850].map((x, i) => cr(x, .3 + HS(i + 40) * .12)).join('');
    const waves = [0, 1, 2, 3].map(i => `<path class="wv" data-i="${i}" d="${Array.from({ length: 34 }, (_, k) => `${k ? '' : 'M-200 ' + (H - 96 + i * 26) + ' '}q40 -9 80 0`).join(' ')}"/>`).join('');
    return `<div class="qy-g"><div class="glow"></div><svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="none">${stars}<g class="cr">${cranes}</g><rect class="sea" x="0" y="${H - 120}" width="${W}" height="120"/>${waves}<path class="beam" d="M1780 ${H - 400}L2400 -200L2600 -60z"/></svg></div>`;
  }
  function frame(g, T) {
    const r = g.querySelector('.qy-g'); if (!r) return;
    g.querySelectorAll('.qy-g .star').forEach((s, i) => { s.style.opacity = (.2 + .55 * Math.abs(Math.sin(T * (.5 + (i % 7) * .15) + i))).toFixed(2); });
    g.querySelectorAll('.qy-g .al').forEach((a, i) => { a.style.opacity = Math.sin(T * 2.2 + i * 1.3) > .4 ? 1 : .15; });
    g.querySelectorAll('.qy-g .wv').forEach((w, i) => w.setAttribute('transform', `translate(${f1(-((T * (14 + i * 6)) % 80))} 0)`));
    const b = g.querySelector('.qy-g .beam'); if (b) b.setAttribute('transform', `rotate(${f1(Math.sin(T / 7) * 9)} 1780 ${H - 400})`);
    const gl = g.querySelector('.qy-g .glow'); if (gl) gl.style.transform = `translate(${f1(Math.sin(T / 11) * 120)}px,${f1(Math.cos(T / 13) * 30)}px)`;
  }
  window.BS_GROUND = { theme: 'quay', kind: 'quay', icons: {}, marks: [], routes: [], nodes: [], html, frame };
  if (window.bsInstallGround) window.bsInstallGround();
})();
