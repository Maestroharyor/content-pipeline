/* glide: real UIs on glass screens in a dark 3D space (core/styles/glide.css, UI kit core/templates/glide-kit.js = window.GL).
   Built for projects/sql-injection-xss after the user's pick of look round v4 (2026-11-27): look = B "Depth" + A "Desktop",
   animation = all three (A's Screen-Studio camera zoom + cursor, B's 3D camera glide between screens, C's moving slanted
   divider + straight arrows), logo = the Keycap K (option 2, orange). A theme ON slate (PROJECT.theme 'glide',
   themeBase ['slate']): slate's engine (beats, items, moves, VS Code / Terminal / Chrome kinds, the ON overlay, split / pip
   layouts, ON pushes, xhold) runs unchanged; this file turns slate's world box into the SLAB and adds the rest.

   ---------- the world
     The ground (BS_GROUND, stage level, continuous across slides): near-black space, a glossy floor under a warm orange
     horizon glow (the logo's colours), drifting dust, and an arc of fogged, angled screens (skeleton UIs) standing in depth.
     The SLAB = slate's world box (data.w x data.h, default 1600 x 900), drawn as a glass screen (rim, contact shadow,
     floor reflection) at x 160, y 124 of the frame (PROJECT.grid cx/cy/cw/ch). Items sit on it in slab px, exactly like
     slate items in its world box. data.slab: 'glass' (default, dark screen) | 'clear' (no screen: items stand in the space).
     The heading is a pill pair at the top centre (eyebrow y 14, headline y 52, 46 px), outside the slab, never zoomed; the
     slab is seen through a view that starts at y 112 (home y - 12), so zoomed UI never runs behind the heading.

   ---------- between slides: the 3D camera glide (deterministic, from the deck clock)
     Over the last xfDur (.4 s) of a slide its slab recedes along the arc to the left (rotateY, back in z, fog), over the
     first GLIDE.in (.55 s) of the next its slab flies in from the right and lands flat; the ground's arc of screens turns
     with it, so the space reads as one continuous camera move. Slides still change on their timeline boundaries.
     The transition is the slide's own choice, defineSlide({ xf }) for the boundary INTO it (preview 2: "some places don't
     need the 3D transition"): xf 'glide' = this 3D glide, only where the scene changes (a new place, app or story beat);
     no xf = the deck's 'push', a flat push (the slab slides off left by the boundary, the next slides in from the right,
     no rotation, no fog, the ground stands still: the arc only turns on glides); xf 'cut' = in place, for a slide that
     continues the same screen. Never a dissolve. No glide
     (the slab is flat from frame 0 / holds to the last frame) when the slide's xf is 'cut' (continuity: same window on
     consecutive slides), when a boundary sits on a PROJECT.reveals edge (the window cuts, slate xhold), and on posters.
     At rest the slab's transform is a plain 2D translate (integers) + the camera scale: text stays crisp.

   ---------- camera (Screen-Studio zoom; data.cam0, data.cam)
     data.cam0 = {to, z}   the opening pose (default the whole slab at z 1)
     data.cam  = [{b | at, to, z?, d?, dy?}]   from beat b (or `at` seconds) the camera eases (smootherstep, d s, .8) to frame
                 `to` at zoom z. to: 'home' (the whole slab, z 1) · an item id (its box) · an element id suffix inside the
                 slide (c.p + suffix, e.g. 'lg-spw' = the password box of win 'lg' built with GL.signIn(p + 's')) · [x, y] slab
                 px · a function (c) => [x, y]. z: a number, or 'fit' (the target fills ~1500 x 760 frame px, never < 1).
                 The target lands at frame (960, 574 + dy). The slab never leaves more margin than at home (clamped), so a
                 zoom fills the frame. READABILITY: every reading pose zooms the part being read to >= ~75% of the frame
                 width (or z 'fit'); text >= 16 px at z >= 1 (GL UIs are drawn at 16 px minimum).
   ---------- cursor (data.cur)
     {from, path: [{b, to, click?, d? (.45), dx?, dy?}], show?: b, hide?: b}   a macOS pointer in slab px, on eased arcs. A
     move with click arrives ON its beat and presses (scale + ripple) there; a plain move leaves on its beat. Targets as for
     the camera (element centre, dx/dy offset). Press times are written to window.GL_CLICKS[c.p] (deck seconds) for the
     click sfx (PROJECT.sfx.clicks). A click on a button (GL.BTN: the kit's buttons, any .gl-btn or [data-btn]; the target, its
     ancestor, or its only button) shows that button pressed for .14 s on its own. Shown .35 s before its first move unless show is given.
   ---------- act (data.act = (c, A) => {})   per-frame UI state, pure in c.local; A:
     A.t                        seconds into the slide        A.$(suffix) element c.p + suffix
     A.at(name, frac?)          a beat's start (slide s; frac = fallback fraction of the motion window when the row has no beat)
     A.k(name, d?, ease?)       0..1 progress over d (.4) s from the beat (eased, eo)       A.on(name) beat reached
     A.since(name)              seconds since the beat (negative before)
     A.type(suffix, text, name, d, o?)   types text into an element (o.mask dots, o.ph placeholder, o.caret = caret suffix,
                                o.cps instead of d); records window.PL_TYPED for key clicks; returns progress 0..1
     A.press(suffix, name | [names], len?)   a UI press: the button's pressed state (.dn + .gl-prs) for len (.14) s from
                                each beat, and the press recorded in window.GL_CLICKS for the click sfx. Use it for every
                                press the cursor does not make (a tap on a phone, a key-driven Send); never style a press by hand
     A.show(suffix, k, dy?)      GL.show (fade + rise)       A.cls(suffix, cls, on)        A.txt(suffix, text)
     A.pt(target)                [x, y] slab px of a target (as for the camera)
     A.GL                        the UI kit (window.GL)
     Beats used only inside act must be listed in data.uses: ['em', 'pw'] (timeline --check validates them).

   ---------- kinds (item.k), on top of slate's (box arrow page iphone bubble scan counter chip card logo txt vsc term chrome …)
   desk     SL.desk(id, o) · 1600 x 900, pre   the macOS desktop: wallpaper (wall 'night' | 'dawn'), menu bar with the active
            app (app, apps: [{b, app}]), date and a CLOCK that carries story time (clock '2:14 AM', clocks: [{b, t}] flips),
            an optional dock (dock: ['finder','chrome','mail','term','vscode','keystack','mirror','trash'], run: [names
            with the running dot], bounce: [{b, app}]). Windows sit above it at y >= 34 (menu bar), above the dock top
            (y 790) when there is one.
   win      SL.win(id, x, y, w, h, ui, o)   a real app window: ui = p => GL.chromeWin(p + 'c', {…}) (p = slide id + item id
            + '-', so ids inside are stable: A.$(id + '-c' + 'url')); natural size w x h. o: fx ('up' default), pre, moves,
            focus: [{b, on}] (false = unfocused: grey traffic lights, softer shadow), open: {b, from: [x, y] | target}
            (scales up out of a dock icon over .5 s), side: 'o' | 'a' (clipped to that side of a duo divider).
   duo      SL.duo(id, o) · 1600 x 900, pre   C's two points of view: the shop's pane (left, slate blue) and the attacker's
            (right, near-black, red), split by a slanted divider (lean 60) with a bright edge. o: at (divider x at mid
            height, 800), keys: [{b, x, d? (.5)}], jolt: [beats] (a short kick when a beam lands), labels: {o, a} or false.
            Items with side 'o' | 'a' are clipped to their pane as the divider moves.
   beam     SL.beam(id, b, from, to, o)   a straight arrow with an arrowhead drawn from `from` to `to` (targets as for the
            camera) over d (.45 s) from beat b; o: fromEdge / toEdge ('l' 'r' 't' 'b' 'c'; default the facing edges),
            until (beat: the tail follows the head in and it is gone), cls ('r' default | 'o' | 'g' | 'b'), label (a pill
            beside the middle, off the line; labelSide 'l' | 'r' of the travel, default the upper side), gap (px kept clear at both ends, 14).
   incident SL.incident(id, x, y, w, o)   the clue tracker as a real UI: an incident ticket panel ("INC-214 · Keystack
            store compromised", status chip, one row per clue). o.rows: [{label, sub?, b? (row appears), done?: {b, text}}],
            o.title, o.ref, o.state ('Investigating'). h = 92 + 64 x rows (two-line header: ref · sub + state, then the title; padded 24 px).
   callout  SL.callout(id, x, y, html, o)   a glass label for annotating a UI (16-30 px text): o.cls ('r' 'o' 'g' 'b' 'v'),
            o.to (target: a straight pointer with an arrowhead from the label to it; o.toEdge 'b' | 't' | 'l' | 'r' aims at
            that edge, so the head never covers the text), o.w (wraps), o.b. Lay several out in the order of their targets so
            the pointers fan out and never cross. cx class: x is the centre.
   tiles    (ON overlay only) {k: 'tiles', items: [{b, src, label}], cols?: 3}   photo tiles popping in one by one in the
            left overlay column (row 01's PC gear).

   ---------- views (PROJECT.reveals, core/views.js): slate's own. ON (overlay-fade) shows data.over in the left column (x 60-
   620) on a dense fade (glide.css: rgba(6,7,10,.9) to x 640, 0 by x 900: AA over the bright blinds); split-left puts the
   slab in the right two thirds (it fills x 640-1920 exactly); pip eases nothing (scale 1 by project): keep the bottom-right
   corner (x > 1560, y > 700 of the frame) free on pip slides. */
(function () {
  if (!window.SL) throw new Error('glide: core/templates/slate.js must load first');
  const ON = !!(window.PROJECT && PROJECT.theme === 'glide');
  const U = SL.util, cl = U.cl, f1 = U.f1;
  const eo = x => 1 - Math.pow(1 - cl(x, 0, 1), 3);
  const ez = x => { x = cl(x, 0, 1); return x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; };
  const smooth = x => { x = cl(x, 0, 1); return x * x * x * (x * (6 * x - 15) + 10); };
  const bk = x => { x = cl(x, 0, 1); const c = 1.7; return 1 + (c + 1) * Math.pow(x - 1, 3) + c * Math.pow(x - 1, 2); };
  const lerp = (a, b, k) => a + (b - a) * k;
  const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  const HS = n => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
  const X = (base, o) => Object.assign(base, o || {});
  const SW = 1600, SH = 900;
  /* the glide: arc angle per slot, arc radius, perspective, the mid-transit pull-back, the entrance length */
  const GLIDE = { in: .55, deg: 30, R: 2600, D: 1800, bump: 520 };
  /* the flat push (xf 'push'): how far the slab travels, frame px (past the frame edge with the slab's 160 px margin) */
  const PUSH = 2080;
  /* the frame point a camera target lands on, and the slab's home box in the frame (PROJECT.grid) */
  const FOC = [960, 574];
  const home = () => { const G = window.GRID || {}; return { x: G.cx != null ? G.cx : 160, y: G.cy != null ? G.cy : 124 }; };
  /* ---------- portrait (the 9:16 canvas: a social cut of a glide deck, sql-injection-xss/social 2026-11-29, the user's pick
     "portrait camera"). The slab keeps its 1600 x 900 slab px and its 16:9 layout; the camera frames a phone-sized window
     of it under the heading, the band y top..bot, and follows what is being said: the slide's own camera targets, each
     item as it enters on its beat, each cursor click (pcamAt). The zoom never drops under z (1.75): glide UIs are drawn
     at >= 16 px, so every word reads at >= 28 px on the phone. The focus lands at x fx (500, the middle of the posting
     apps' safe column x 60-940), framed to w (880) px. A slide can script its own portrait path with data.v.vcam
     ([{b | at, to, z?, d?}], as data.cam; data.v.vcam0 the opening target). PROJECT.glidePortrait overrides the numbers. */
  const VERT = () => !!(window.GRID && GRID.canvas === 'vertical');
  const PV = () => Object.assign({ fx: 500, top: 440, bot: 1500, w: 880, z: 1.75, zMax: 2.4, d: .8, lead: .3, merge: .6 }, (window.PROJECT && PROJECT.glidePortrait) || {});
  /* ground options (sql-injection-xss preview 2: "change overall background design", "too much space on the right and
     left"). --var bg=N (window.VARS) or PROJECT.glideBg picks a ground and the slab's home box on the frame; none = '0', the
     original arc of fogged screens with the 1600 px slab at (160, 124). An option's slab keeps its 1600 x 900 slab px and is
     shown at scale s from frame (x, 112): the camera's home pose is z = s (a zoom below s rests at s), the view clips it at
     y 112 as before, and what falls past the frame's foot is framed out like any zoom. */
  const BG_OPT = { '0': { s: 1 }, '1': { s: 1.1 }, '2': { s: 1.125 }, '3': { s: 1.1 }, '4': { s: 1.125 } };
  const BGK = (() => { const v = String((window.VARS && window.VARS.bg) || (window.PROJECT && PROJECT.glideBg) || '0'); return BG_OPT[v] ? v : '0'; })();
  const homeF = () => { const s = BG_OPT[BGK].s; if (s === 1) return Object.assign(home(), { s }); return { x: Math.round((1920 - SW * s) / 2), y: 112, s }; };

  /* ================= builders (always defined, so a slide file loads under any theme) ================= */
  Object.assign(SL, {
    desk: (id, o) => X({ id, k: 'desk', x: 0, y: 0, w: SW, h: SH, pre: true, z: 0 }, o),
    win: (id, x, y, w, h, ui, o) => X({ id, k: 'win', x, y, w, h, ui }, o),
    duo: (id, o) => X({ id, k: 'duo', x: 0, y: 0, w: SW, h: SH, pre: true, z: 0 }, o),
    beam: (id, b, from, to, o) => X({ id, k: 'beam', b, from, to, x: 0, y: 0, w: SW, h: SH, pre: true, z: 40 }, o),
    incident: (id, x, y, w, o) => { const it = X({ id, k: 'incident', x, y, w: w || 520, z: 20 }, o); it.h = VERT() ? 104 + 76 * (it.rows || []).length : 92 + 64 * (it.rows || []).length; return it; },   // portrait: glide.css sets its type >= 22 px
    callout: (id, x, y, html, o) => X({ id, k: 'callout', x, y, html, z: 30, fx: 'pop' }, o),
    /* a split slide's own layout (house rule "splits that fill the panel", sql-injection-xss preview 2): CSS that applies
       only while slide `id` plays in a split window of the alpha capture (and in the probe's split pass), so the deck-only
       master keeps the full-frame layout. '&' in css = the slide root in split. Restate item boxes with !important (the
       engine writes left/top inline every frame). Injected once per slide. */
    splitCss: (id, css) => {
      if (typeof document === 'undefined' || document.getElementById('gl-split-' + id)) return;
      const s = document.createElement('style'); s.id = 'gl-split-' + id;
      s.textContent = css.split('&').join(`#stage.theme-glide.transparent.canvas-horizontal .slide.split#${id}`);
      document.head.appendChild(s);
    },
  });
  if (!ON) return;
  if (!window.GL) throw new Error('glide: core/templates/glide-kit.js must load first');

  const el = id => document.getElementById(id);
  const stageEl = () => el('stage');
  const transparent = () => { const s = stageEl(); return !!(s && s.classList.contains('transparent')); };
  const RV = () => (window.PROJECT && Array.isArray(PROJECT.reveals)) ? PROJECT.reveals : [];
  const onEdge = t => RV().some(r => [r.at, r.to, r.at - (r.in || 0), r.to + (r.out || 0)].some(e => Math.abs(e - t) < .05));

  /* ================= measuring: slab px of a target ================= */
  /* an element's centre (or edge) in slab px, from its bounding box relative to the world box: inner scroll transforms count,
     the camera and the root's split/pip scale divide out. Call with the slab's own transform reset (frame() does). */
  function box(c, e) {
    const w = el(c.p + 'world'); if (!w || !e) return null;
    const R = w.getBoundingClientRect(), k = R.width / (c.data.w || SW) || 1, r = e.getBoundingClientRect();
    return { l: (r.left - R.left) / k, t: (r.top - R.top) / k, w: r.width / k, h: r.height / k };
  }
  /* a list of element suffixes: their union box */
  const union = (c, list) => list.map(s => box(c, el(c.p + s))).filter(b => b && (b.w || b.h)).reduce((u, b) => !u ? b
    : { l: Math.min(u.l, b.l), t: Math.min(u.t, b.t), w: Math.max(u.l + u.w, b.l + b.w) - Math.min(u.l, b.l), h: Math.max(u.t + u.h, b.t + b.h) - Math.min(u.t, b.t) }, null);
  function pt(c, tgt, edge) {
    if (tgt == null || tgt === 'home') return [(c.data.w || SW) / 2, (c.data.h || SH) / 2];
    if (typeof tgt === 'function') return tgt(c);
    if (Array.isArray(tgt) && typeof tgt[0] === 'string') { const u = union(c, tgt); return u ? [u.l + u.w / 2, u.t + u.h / 2] : null; }
    if (Array.isArray(tgt)) return tgt.slice(0, 2);
    const it = (c.data.items || []).find(i => i.id === tgt);
    const b = box(c, el(c.p + tgt));
    if (!b) { if (it) return [it.x + (it.w || 0) / 2, it.y + (it.h || 0) / 2]; return null; }
    const ex = { l: [b.l, b.t + b.h / 2], r: [b.l + b.w, b.t + b.h / 2], t: [b.l + b.w / 2, b.t], b: [b.l + b.w / 2, b.t + b.h] };
    return ex[edge] || [b.l + b.w / 2, b.t + b.h / 2];
  }
  const sizeOf = (c, tgt) => {
    if (Array.isArray(tgt) && typeof tgt[0] === 'string') return union(c, tgt);
    if (tgt == null || tgt === 'home' || Array.isArray(tgt) || typeof tgt === 'function') return null;
    return box(c, el(c.p + tgt));
  };

  /* ================= presses (preview 4: "all button clicks should play sound effects with a pressed state like a UI")
     Every press is a UI press: the button takes .dn + .gl-prs (darker, scale .97) for PRESS s and its time goes into
     window.GL_CLICKS[c.p] for the click sfx. A.press does both; a cursor click on a target that is a button (GL.BTN), sits
     inside one, or holds exactly one gets the same pressed state on its own. Collected per frame, applied once (OR of all). */
  const PRESS = .14;
  const pressMark = (c, e, on) => { if (!e) return; const m = c.__pr.els; m.set(e, m.get(e) || !!on); };
  const pressRec = (c, a) => c.__pr.t.push(a);
  const btnOf = (c, tgt) => {
    if (typeof tgt !== 'string') return null;
    const e = el(c.p + tgt); if (!e) return null;
    if (e.matches(GL.BTN)) return e;
    const up = e.closest(GL.BTN); if (up && el(c.id) && el(c.id).contains(up)) return up;
    const inner = e.querySelectorAll(GL.BTN); return inner.length === 1 ? inner[0] : null;
  };

  /* ================= the beat clock ================= */
  function api(c, B) {
    const t = c.local;
    const at = (name, frac) => { if (typeof name === 'number') return name; const r = B.at(name, frac != null ? frac : .5, (frac != null ? frac : .5) + .1, 'enter', { focal: false }); return r.s; };
    const A = {
      t, c, B, GL: window.GL,
      $: s => el(c.p + s),
      at, since: (name, frac) => t - at(name, frac),
      on: (name, frac) => t >= at(name, frac),
      k: (name, d, ease) => (ease || eo)(cl((t - at(name)) / (d || .4), 0, 1)),
      pt: (tgt, edge) => pt(c, tgt, edge),
      show: (s, k, dy) => GL.show(el(c.p + s), k, dy),
      cls: (s, k, on) => { const e = el(c.p + s); if (e) e.classList.toggle(k, !!on); },
      txt: (s, text) => { const e = el(c.p + s); if (e && e.textContent !== text) e.textContent = text; },
      /* a UI press: the button's pressed state for len s from each beat, and the press recorded for the click sfx */
      press: (s, names, len) => { const e = el(c.p + s); [].concat(names).forEach(name => { const a = at(name); pressMark(c, e, t >= a && t < a + (len || PRESS)); pressRec(c, a); }); },
      type: (s, text, name, d, o) => {
        o = o || {}; const n = [...text].length, a = at(name), dur = o.cps ? n / o.cps : (d || Math.max(.3, n / 18));
        const k = cl((t - a) / dur, 0, 1), e = el(c.p + s);
        if (e) {
          const want = (o.mask ? 'm' : 't') + Math.round(n * k);
          if (e.dataset.gk !== want) { GL.type(e, text, k, { mask: o.mask, ph: o.ph }); e.dataset.gk = want; }
        }
        if (o.caret) { const ce = el(c.p + o.caret); if (ce) ce.style.opacity = t >= a - .3 && (k < 1 || Math.floor((t - a - dur) * 2.1) % 2 === 0) && (o.until == null || t < at(o.until)) ? 1 : 0; }
        const T0 = (c.T != null ? c.T : t) - t;
        (window.PL_TYPED = window.PL_TYPED || {})[c.p + s] = [[+(T0 + a).toFixed(3), +dur.toFixed(3), n]];
        return k;
      },
    };
    return A;
  }

  /* ================= kinds ================= */
  const APPLE = 'M12.152 6.896c-.948 0-2.415-1.078-3.96-1.04-2.04.027-3.91 1.183-4.961 3.014-2.117 3.675-.546 9.103 1.519 12.09 1.013 1.454 2.208 3.09 3.792 3.039 1.52-.065 2.09-.987 3.935-.987 1.831 0 2.35.987 3.96.948 1.637-.026 2.676-1.48 3.676-2.948 1.156-1.688 1.636-3.325 1.662-3.415-.039-.013-3.182-1.221-3.22-4.857-.026-3.04 2.48-4.494 2.597-4.559-1.429-2.09-3.623-2.324-4.39-2.376-2-.156-3.675 1.09-4.61 1.09zM15.53 3.83c.843-1.012 1.4-2.427 1.245-3.83-1.207.052-2.662.805-3.532 1.818-.78.896-1.454 2.338-1.273 3.714 1.338.104 2.715-.688 3.559-1.701';
  const CHROME = s => `<svg width="${s}" height="${s}" viewBox="-1 -1 26 26"><circle cx="12" cy="12" r="12" fill="#fff"/><path fill="#EA4335" d="M12 0C8.21 0 4.831 1.757 2.632 4.501l3.953 6.848A5.454 5.454 0 0 1 12 6.545h10.691A12 12 0 0 0 12 0z"/><path fill="#34A853" d="M1.931 5.47A11.943 11.943 0 0 0 0 12c0 6.012 4.42 10.991 10.189 11.864l3.953-6.847a5.45 5.45 0 0 1-6.865-2.29z"/><path fill="#FBBC04" d="M15.273 7.636a5.446 5.446 0 0 1 1.45 7.09l.002.001h-.002l-5.344 9.257c.206.01.413.016.621.016 6.627 0 12-5.373 12-12 0-1.54-.29-3.011-.818-4.364z"/><path fill="#4285F4" d="M12 16.364a4.364 4.364 0 1 1 0-8.728 4.364 4.364 0 0 1 0 8.728Z"/></svg>`;
  const tile = (bg, inner) => `<div class="gl-tile" style="background:${bg}">${inner}</div>`;
  /* dock icons drawn after the real apps (Chrome's mark from assets/logos/brands/googlechrome.svg; the rest are drawn tiles) */
  const DOCK = {
    finder: ['Finder', () => tile('linear-gradient(90deg,#1E6FE0 50%,#D8E9FB 50%)', '<svg width="40" height="40" viewBox="0 0 46 46"><path d="M15 15v5M31 15v5" stroke="#0C2A55" stroke-width="3.2" stroke-linecap="round"/><path d="M11 29c7 6 17 6 24 0" stroke="#0C2A55" stroke-width="3.2" fill="none" stroke-linecap="round"/><path d="M23 6c-3 9-4 15-3 22h4" stroke="#0C2A55" stroke-width="3" fill="none" stroke-linecap="round"/></svg>')],
    chrome: ['Google Chrome', () => `<div class="gl-bare">${CHROME(56)}</div>`],
    mail: ['Mail', () => tile('linear-gradient(180deg,#3DA2FF,#1467E0)', `<span style="color:#fff">${GL.ic('mail', 38)}</span>`)],
    term: ['Terminal', () => tile('linear-gradient(180deg,#3A3A3E,#1C1C1F)', '<span class="gl-gt">&gt;_</span>')],
    vscode: ['Visual Studio Code', () => tile('linear-gradient(180deg,#2A9DF4,#1066B9)', '<svg width="36" height="36" viewBox="0 0 24 24"><path fill="#fff" d="M17.6 2.2 9.3 9.8 4.6 6.3 3 7.1v9.8l1.6.8 4.7-3.5 8.3 7.6L21 20.6V3.4zM4.8 14.6V9.4L7.6 12zm12.6 1.5L12.6 12l4.8-4.1z"/></svg>')],
    keystack: ['Keystack Admin', p => tile('linear-gradient(180deg,#22262E,#12151A)', GL.logo(p, 2, { size: 40, mark: true }))],
    mirror: ['iPhone Mirroring', () => tile('linear-gradient(180deg,#5A5F69,#2D3037)', '<svg width="26" height="40" viewBox="0 0 30 46"><rect x="2" y="2" width="26" height="42" rx="6" fill="none" stroke="#fff" stroke-width="3"/><rect x="10" y="6" width="10" height="3" rx="1.5" fill="#fff"/></svg>')],
    trash: ['Trash', () => tile('linear-gradient(180deg,#4A4D55,#2A2C31)', '<svg width="30" height="36" viewBox="0 0 34 40"><path d="M3 8h28M12 8V4h10v4M6 8l2 29h18l2-29" fill="none" stroke="#E6E8EC" stroke-width="3" stroke-linejoin="round"/></svg>')],
  };
  let NK = 0;   // kind html has no slide prefix: inner svg ids get a running number
  SL.kind('desk', {
    fx: 'none',
    beats: it => [].concat((it.clocks || []).map(x => x.b), (it.apps || []).map(x => x.b), (it.bounce || []).map(x => x.b)).filter(Boolean),
    html: it => {
      const n = 'gk' + (NK++), apps = it.dock === false || !it.dock ? [] : (it.dock === true ? ['finder', 'chrome', 'mail', 'term', 'keystack', 'trash'] : it.dock);
      const clocks = [it.clock || '2:14 AM'].concat((it.clocks || []).map(x => x.t));
      const dock = apps.length ? `<div class="gl-dock">${apps.map(a => a === '|' ? '<i class="gl-sep"></i>' : `<div class="gl-slot" data-app="${a}"><div class="gl-ico">${DOCK[a] ? DOCK[a][1](n + a) : ''}</div><i class="gl-run${(it.run || ['finder', 'chrome']).includes(a) ? ' on' : ''}"></i></div>`).join('')}</div>` : '';
      return `<div class="gl-wall ${it.wall || 'night'}"><svg width="1700" height="1000" viewBox="0 0 1700 1000"><defs><filter id="${n}b" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="34"/></filter>
<linearGradient id="${n}g" x1="0" x2="1"><stop offset="0" stop-color="#3F56C9"/><stop offset=".55" stop-color="#7A3FA6"/><stop offset="1" stop-color="#E0703A"/></linearGradient></defs>
<g filter="url(#${n}b)" opacity=".5"><path d="M-60 700C280 540 540 820 860 650S1400 360 1760 480" fill="none" stroke="url(#${n}g)" stroke-width="130"/><path d="M-60 300C320 150 610 400 950 250S1450 100 1760 190" fill="none" stroke="#2D3E9A" stroke-width="95" opacity=".7"/></g></svg></div>
<div class="gl-menu"><svg width="17" height="19" viewBox="0 0 24 24"><path d="${APPLE}" fill="#fff"/></svg><b class="gl-app">${esc(it.app || 'Google Chrome')}</b><span>File</span><span>Edit</span><span>View</span><span>Window</span><span>Help</span>
<div class="gl-mr"><svg width="21" height="15" viewBox="0 0 22 16"><path d="M11 15l3-3.6a4.6 4.6 0 0 0-6 0zM4.6 7.4l1.9 2.2a7 7 0 0 1 9 0l1.9-2.2a10 10 0 0 0-12.8 0zM1 3.6l1.9 2.2a12.4 12.4 0 0 1 16.2 0L21 3.6a15.4 15.4 0 0 0-20 0z" fill="#fff"/></svg>
<svg width="28" height="14" viewBox="0 0 30 15"><rect x=".75" y=".75" width="25" height="13.5" rx="4" fill="none" stroke="#fff" stroke-opacity=".55" stroke-width="1.2"/><rect x="2.6" y="2.6" width="17" height="9.8" rx="2.2" fill="#fff"/><path d="M27.5 5v5a2.4 2.4 0 0 0 0-5z" fill="#fff" fill-opacity=".55"/></svg>
<span>${esc(it.date || 'Fri 27 Nov')}</span><span class="gl-clk">${clocks.map((s, i) => `<i data-i="${i}">${esc(s)}</i>`).join('')}</span></div></div>${dock}`;
    },
    frame: (c, B, it, e) => {
      const t = c.local, at = b => B.at(b, .5, .6, 'enter', { focal: false }).s;
      /* the clock flips to each new time (rolls up .4 s) */
      const ks = (it.clocks || []).map(x => at(x.b));
      e.querySelectorAll('.gl-clk i').forEach((s, i) => {
        const a = i ? ks[i - 1] : -99, z = i < ks.length ? ks[i] : 1e9;
        const qi = i ? ez(cl((t - a) / .4, 0, 1)) : 1, qo = ez(cl((t - z) / .4, 0, 1));
        s.style.transform = `translateY(${f1(34 * (1 - qi) - 34 * qo)}px)`; s.style.opacity = (qi * (1 - qo)).toFixed(3);
      });
      let app = it.app || 'Google Chrome'; (it.apps || []).forEach(x => { if (t >= at(x.b)) app = x.app; });
      const ap = e.querySelector('.gl-app'); if (ap && ap.textContent !== app) ap.textContent = app;
      e.querySelectorAll('.gl-slot').forEach(sl => {
        const bo = (it.bounce || []).find(x => x.app === sl.dataset.app), ic = sl.querySelector('.gl-ico');
        let h = 0; if (bo) { const q = cl((t - at(bo.b)) / .6, 0, 1); h = Math.abs(Math.sin(Math.PI * q * 2)) * (1 - q) * 24; if (t >= at(bo.b) + .2) sl.querySelector('.gl-run').classList.add('on'); }
        ic.style.transform = h ? `translateY(${f1(-h)}px)` : '';
      });
      const wl = e.querySelector('.gl-wall'); if (wl) wl.style.transform = `translate(${f1(-10 * Math.sin((c.T || t) * .21))}px,${f1(7 * Math.sin((c.T || t) * .17 + 1))}px)`;
    },
  });

  /* duo: the two panes and the slanted divider (C). The divider position at time t is kept on the slide for side clipping. */
  const divAt = (c, B, it) => {
    let x = it.at != null ? it.at : SW / 2;
    (it.keys || []).forEach(k => { const a = B.at(k.b, .5, .6, 'enter', { focal: false }).s, q = ez(cl((c.local - a) / (k.d || .5), 0, 1)); x = lerp(x, k.x, q); });
    const jolt = (it.jolt || []).reduce((s, b) => { const d = c.local - B.at(b, .5, .6, 'enter', { focal: false }).s; return s + (d < 0 || d > .5 ? 0 : Math.sin(d * 22) * Math.exp(-d * 9) * 14); }, 0);
    return x - jolt;
  };
  const LEAN = 60;
  const leftOf = (x, l) => `polygon(-400px -10px,${f1(x - l)}px -10px,${f1(x + l)}px ${SH + 10}px,-400px ${SH + 10}px)`;
  const rightOf = (x, l) => `polygon(${f1(x - l)}px -10px,${SW + 400}px -10px,${SW + 400}px ${SH + 10}px,${f1(x + l)}px ${SH + 10}px)`;
  SL.kind('duo', {
    fx: 'none',
    beats: it => [].concat((it.keys || []).map(k => k.b), it.jolt || []).filter(Boolean),
    html: it => {
      const L = it.labels === false ? null : Object.assign({ o: 'Your shop', a: 'The attacker' }, it.labels || {});
      return `<div class="gl-pane o"></div><div class="gl-pane a"><i class="gl-scan"></i></div>
<svg class="gl-div" width="${SW}" height="${SH}" viewBox="0 0 ${SW} ${SH}"><line class="go"/><line class="ga"/><line class="dl"/></svg>
${L ? `<div class="gl-lab o">${GL.logo('gduo' + (NK++), 2, { size: 24, mark: true })}<span>${esc(L.o)}</span></div><div class="gl-lab a">${GL.ic('laptop', 24)}<span>${esc(L.a)}</span></div>` : ''}`;
    },
    frame: (c, B, it, e) => {
      const D = divAt(c, B, it), l = it.lean != null ? it.lean : LEAN;
      (c.__gl = c.__gl || {}).div = { x: D, lean: l };
      e.querySelector('.gl-pane.o').style.clipPath = leftOf(D, l);
      e.querySelector('.gl-pane.a').style.clipPath = rightOf(D, l);
      e.querySelector('.gl-scan').style.transform = `translateY(${f1(((c.T || c.local) * 6) % 4)}px)`;
      const kick = (it.jolt || []).reduce((m, b) => { const d = c.local - B.at(b, .5, .6, 'enter', { focal: false }).s; return Math.max(m, d >= 0 && d < .6 ? Math.exp(-d * 6) : 0); }, 0);
      [['dl', 0], ['go', -8], ['ga', 8]].forEach(([k, dx]) => { const ln = e.querySelector('.' + k);
        ln.setAttribute('x1', f1(D - l + dx)); ln.setAttribute('y1', -20); ln.setAttribute('x2', f1(D + l + dx)); ln.setAttribute('y2', SH + 20); });
      e.querySelector('.dl').setAttribute('stroke-width', f1(3 + 2.5 * kick));
      e.querySelector('.ga').setAttribute('opacity', (.5 + .45 * kick).toFixed(3));
    },
  });

  /* beam: a straight arrow drawn head first from one thing to another (C), the head a filled triangle at the tip */
  SL.kind('beam', {
    fx: 'none',
    beats: it => [it.b, it.until].filter(Boolean),
    html: it => `<svg class="gl-beam ${it.cls || 'r'}" width="${SW}" height="${SH}" viewBox="0 0 ${SW} ${SH}"><line class="gw"/><line class="ln"/><path class="hd" d="M0,-14 L28,0 L0,14 Z"/></svg>${it.label ? `<span class="gl-bl ${it.cls || 'r'}">${it.label}</span>` : ''}`,
    frame: (c, B, it, e) => {
      const a = B.at(it.b, .5, .6, 'enter', { focal: false }).s, d = it.d || .45, t = c.local;
      const hk = ez(cl((t - a) / d, 0, 1)), z = it.until ? B.at(it.until, .9, .95, 'enter', { focal: false }).s : null;
      const tk = z != null ? ez(cl((t - z) / .35, 0, 1)) : 0;
      const sv = e.querySelector('svg'), lb = e.querySelector('.gl-bl');
      if (hk <= 0 || tk >= 1) { sv.style.visibility = 'hidden'; if (lb) lb.style.visibility = 'hidden'; return; }
      const P0 = pt(c, it.from, it.fromEdge || null), P1 = pt(c, it.to, it.toEdge || null);
      if (!P0 || !P1) { sv.style.visibility = 'hidden'; return; }
      let dx = P1[0] - P0[0], dy = P1[1] - P0[1]; const L0 = Math.hypot(dx, dy) || 1; dx /= L0; dy /= L0;
      const g = it.gap != null ? it.gap : 14, A0 = [P0[0] + dx * g, P0[1] + dy * g], A1 = [P1[0] - dx * g, P1[1] - dy * g];
      const H = [lerp(A0[0], A1[0], hk), lerp(A0[1], A1[1], hk)], T0 = [lerp(A0[0], A1[0], tk), lerp(A0[1], A1[1], tk)];
      const Hb = [H[0] - dx * 22, H[1] - dy * 22];
      sv.style.visibility = Math.hypot(H[0] - T0[0], H[1] - T0[1]) > 30 ? 'visible' : 'hidden';
      ['ln', 'gw'].forEach(k => { const ln = sv.querySelector('.' + k); ln.setAttribute('x1', f1(T0[0])); ln.setAttribute('y1', f1(T0[1])); ln.setAttribute('x2', f1(Hb[0])); ln.setAttribute('y2', f1(Hb[1])); });
      sv.querySelector('.hd').setAttribute('transform', `translate(${f1(H[0] - dx * 26)},${f1(H[1] - dy * 26)}) rotate(${f1(Math.atan2(dy, dx) * 180 / Math.PI)})`);
      if (lb) { const m = [(A0[0] + A1[0]) / 2, (A0[1] + A1[1]) / 2], q = eo(cl((t - a - d * .6) / .3, 0, 1)) * (1 - tk);
        /* beside the line, never on it (preview 4: the POST /reviews pill sat on a steep beam): pushed off the midpoint along the
           normal by half the pill's extent that way + 12 px; labelSide 'l' | 'r' of the direction of travel, default the upper side */
        let n = [dy, -dx]; if (it.labelSide === 'r' || (!it.labelSide && (n[1] > 0 || (n[1] === 0 && n[0] < 0)))) n = [-dy, dx];
        const off = (lb.offsetWidth / 2) * Math.abs(n[0]) + (lb.offsetHeight / 2) * Math.abs(n[1]) + 12;
        lb.style.left = f1(m[0] + n[0] * off) + 'px'; lb.style.top = f1(m[1] + n[1] * off) + 'px'; lb.style.opacity = q.toFixed(3); lb.style.visibility = q > 0 ? 'visible' : 'hidden'; }
    },
  });

  /* incident: the clue tracker as a real UI (an incident ticket in the admin's tracker) */
  SL.kind('incident', {
    fx: 'up',
    beats: it => [].concat(...(it.rows || []).map(r => [r.b, r.done && r.done.b])).filter(Boolean),
    html: it => `<div class="gl-inc"><div class="gi-h"><div class="gi-h1"><span class="gi-dot"></span><span class="gi-ref">${esc(it.ref || 'INC-214')}<span class="gi-sub"> · ${esc(it.sub || 'Opened Fri 27 Nov · 3 clues')}</span></span><span class="gi-st">${esc(it.state || 'Investigating')}</span></div><b class="gi-t">${esc(it.title || 'Keystack store compromised')}</b></div>
${(it.rows || []).map((r, i) => `<div class="gi-r" data-i="${i}"><span class="gi-ck">${GL.ic('check', 20)}</span><span class="gi-q">?</span><span class="gi-l"><b>${esc(r.label)}</b>${r.sub ? `<small>${esc(r.sub)}</small>` : ''}</span><span class="gi-v">${esc(r.done ? r.done.text : '')}</span></div>`).join('')}</div>`,
    frame: (c, B, it, e) => {
      const t = c.local;
      e.querySelectorAll('.gi-r').forEach(r => {
        const R = it.rows[+r.dataset.i], a = R.b ? B.at(R.b, .3, .4, 'enter', { focal: false }).s : -1, k = R.b ? eo(cl((t - a) / .4, 0, 1)) : 1;
        r.style.opacity = k.toFixed(3); r.style.transform = `translateY(${f1(12 * (1 - k))}px)`;
        const dn = R.done ? B.at(R.done.b, .8, .9, 'pop', { focal: false }).s : null, dk = dn != null ? cl((t - dn) / .3, 0, 1) : 0;
        r.classList.toggle('done', dk > 0);
        const v = r.querySelector('.gi-v'); v.style.transform = `scale(${(dk > 0 ? .7 + .3 * bk(dk) : 1).toFixed(3)})`; v.style.opacity = dk.toFixed(3);
      });
    },
  });

  /* callout: a glass label, optionally pointing at a target with a short straight arrow */
  SL.kind('callout', {
    fx: 'pop',
    html: it => `<div class="gl-co ${it.cls || 'o'}"${it.w ? ` style="width:${it.w}px"` : ''}>${it.html}</div>${it.to ? `<svg class="gl-cop ${it.cls || 'o'}" width="2" height="2"><line/><path d="M0,-9 L18,0 L0,9 Z"/></svg>` : ''}`,
    frame: (c, B, it, e) => {
      const sv = e.querySelector('svg.gl-cop'); if (!sv) return;
      const P0 = pt(c, it.to, it.toEdge || null); if (!P0) return;
      const P = [P0[0], P0[1] + (it.toEdge === 'b' ? 4 : it.toEdge === 't' ? -4 : 0)];
      const co = e.querySelector('.gl-co'), bx = e.offsetLeft, by = e.offsetTop, w = co.offsetWidth, h = co.offsetHeight;
      const cx = w / 2, cy = h / 2, tx = P[0] - bx, ty = P[1] - by;
      // leave from the label's edge facing the target
      const dx = tx - cx, dy = ty - cy, sx = Math.abs(dx) / (w / 2 + 1e-3), sy = Math.abs(dy) / (h / 2 + 1e-3), s = Math.max(sx, sy, 1e-3);
      const a = [cx + dx / s, cy + dy / s], L = Math.hypot(tx - a[0], ty - a[1]) || 1, ux = (tx - a[0]) / L, uy = (ty - a[1]) / L;
      const tip = [tx - ux * 6, ty - uy * 6], base = [tip[0] - ux * 16, tip[1] - uy * 16];
      const ln = sv.querySelector('line'); ln.setAttribute('x1', f1(a[0] + ux * 6)); ln.setAttribute('y1', f1(a[1] + uy * 6)); ln.setAttribute('x2', f1(base[0])); ln.setAttribute('y2', f1(base[1]));
      sv.querySelector('path').setAttribute('transform', `translate(${f1(base[0])},${f1(base[1])}) rotate(${f1(Math.atan2(uy, ux) * 180 / Math.PI)})`);
    },
  });

  /* tiles (ON overlay only): photo tiles popping in one by one */
  SL.kind('tiles', {
    fx: 'none',
    beats: it => (it.items || []).map(x => x.b).filter(Boolean),
    html: it => `<div class="gl-tiles" style="--cols:${it.cols || 3}">${(it.items || []).map((x, i) => `<div class="gt" data-i="${i}"><img src="${x.src}" alt=""><b>${esc(x.label)}</b></div>`).join('')}</div>`,
    frame: (c, B, it, e) => {
      e.querySelectorAll('.gt').forEach(g => {
        const x = it.items[+g.dataset.i], a = c.beats && c.beats[x.b] ? c.beats[x.b].s : B.at(x.b, .2 + .1 * +g.dataset.i, .3 + .1 * +g.dataset.i, 'pop', { focal: false }).s;
        const q = cl((c.local - a) / .35, 0, 1), k = bk(q);
        g.style.opacity = cl(q * 2.4, 0, 1).toFixed(3); g.style.transform = `scale(${(.82 + .18 * k).toFixed(4)})`;
      });
    },
  });

  /* ================= the template ================= */
  const SLATE = () => { const t = window.TEMPLATES && window.TEMPLATES.slate; if (!t) throw new Error('glide: the slate template must be defined first'); return t; };
  /* win items become slate html items with their UI built under the slide's prefix (kind html has no prefix) */
  function prep(d, p) {
    if (d.__glp) return; d.__glp = true;
    d.w = d.w || SW; d.h = d.h || SH;
    d.items = (d.items || []).map(it => {
      if (it.k !== 'win') return it;
      const ui = typeof it.ui === 'function' ? it.ui(p + it.id + '-') : (it.ui || it.html || '');
      return Object.assign({}, it, { k: 'html', fx: it.fx || (it.open ? 'none' : 'up'), cls: ('gl-winw ' + (it.cls || '')).trim(), html: `<div class="gl-win">${ui}</div>`, __glw: true });
    });
  }
  const camBeats = d => [].concat((d.cam || []).map(k => k.b), d.cur ? [d.cur.show, d.cur.hide].concat((d.cur.path || []).map(m => m.b)) : [],
    (d.items || []).filter(i => i.__glw || i.k === 'win').map(i => [].concat((i.focus || []).map(f => f.b), i.open ? [i.open.b] : [])), d.uses || []).flat().filter(b => typeof b === 'string');

  /* the camera pose (slab px centre + zoom) at slide time t */
  function camAt(c, B) {
    const d = c.data, t = c.local;
    const pose = k => {
      const P = pt(c, k.to) || [SW / 2, SH / 2];
      let z = k.z == null ? (k.to == null || k.to === 'home' ? 1 : 1.3) : k.z;
      if (z === 'fit') { const b = sizeOf(c, k.to); z = b ? Math.max(1, Math.min(1500 / b.w, 760 / b.h)) : 1.3; }
      /* PROJECT.glideZoom {drop, max}: a project-wide calmer camera (sql-injection-xss preview 3, "some zoom effects are
         much"): a nudge under `drop` stays home, a deep push is held at `max`; k.keep opts one pose out */
      const ZP = window.PROJECT && PROJECT.glideZoom;
      if (ZP && !k.keep && z > 1) z = z < (ZP.drop || 0) ? 1 : Math.min(z, ZP.max || z);
      return { x: P[0] + (k.dx || 0), y: P[1], z, dy: k.dy || 0 };
    };
    let cur = pose(d.cam0 || { to: 'home', z: 1 }), moving = false;
    (d.cam || []).forEach(k => {
      const a = k.at != null ? k.at : B.at(k.b, .5, .6, 'enter', { focal: false }).s, dd = k.d || .8;
      if (t <= a) return;
      const nx = pose(k), q = smooth((t - a) / dd);
      if (q < 1) moving = true;
      cur = { x: lerp(cur.x, nx.x, q), y: lerp(cur.y, nx.y, q), z: Math.exp(lerp(Math.log(cur.z), Math.log(nx.z), q)), dy: lerp(cur.dy, nx.dy, q) };
    });
    return Object.assign(cur, { moving });
  }
  /* the portrait camera pose at slide time t (VERT): a list of focus events, each framed at the readable zoom, eased
     one into the next. Kinds that are the scene itself (the desktop, the duo panes, beams, arrows, anything slab-sized)
     are never a focus. Events closer than `merge` s frame together (their union). */
  const PBG = { desk: 1, duo: 1, beam: 1, arrow: 1 };
  function pcamAt(c, B) {
    const d = c.data, t = c.local, P = Object.assign({}, PV(), d.vz ? { z: d.vz } : {}), band = P.bot - P.top - 40;   // data.v.vz: a slide drawn large reads at a lower zoom
    /* a slide rebuilt for 9:16 (data.v.portrait, the user 2026-11-30: "Rebuild for vertical"): its own portrait world, shown
       whole (z = fit in the safe column and the band); the camera holds there unless data.v.vcam zooms in */
    if (d.portrait) {
      const W = d.w || SW, Hh = d.h || SH, zf = Math.min(P.w / W, (P.bot - P.top) / Hh);
      let cur = { x: W / 2, y: Hh / 2, z: zf }, moving = false;
      (d.vcam || []).forEach(k => {
        const a = k.at != null ? k.at : B.at(k.b, .5, .6, 'enter', { focal: false }).s; if (t <= a) return;
        const p = k.to == null || k.to === 'home' ? [W / 2, Hh / 2] : pt(c, k.to) || [W / 2, Hh / 2], z = k.z || zf, q = smooth((t - a) / (k.d || .8));
        if (q < 1) moving = true;
        cur = { x: lerp(cur.x, p[0], q), y: lerp(cur.y, p[1], q), z: Math.exp(lerp(Math.log(cur.z), Math.log(z), q)) };
      });
      return Object.assign(cur, { dy: 0, moving });
    }
    const at = k => k.at != null ? k.at : B.at(k.b, .5, .6, 'enter', { focal: false }).s;
    const itemBox = id => { const it = (d.items || []).find(i => i.id === id); return it && it.w && it.h && !(it.k === 'arrow') ? { l: it.x, t: it.y, w: it.w, h: it.h } : null; };
    const boxOf = tgt => {
      const list = Array.isArray(tgt) && typeof tgt[0] === 'string' ? tgt : typeof tgt === 'string' ? [tgt] : null;
      if (list) {
        const bs = list.map(s => itemBox(s) || box(c, el(c.p + s))).filter(b => b && b.w > 4 && b.h > 4);
        if (!bs.length) return null;
        return bs.reduce((u, b) => ({ l: Math.min(u.l, b.l), t: Math.min(u.t, b.t), w: Math.max(u.l + u.w, b.l + b.w) - Math.min(u.l, b.l), h: Math.max(u.t + u.h, b.t + b.h) - Math.min(u.t, b.t) }));
      }
      const p = pt(c, tgt); return p ? { l: p[0] - 220, t: p[1] - 160, w: 440, h: 320 } : null;
    };
    /* a target's pose: its box at the zoom that fits it in the window (never under z); a box wider than the window shows
       its left part (lines start there), a taller one its top */
    const pose = (tgt, z0) => {
      if (Array.isArray(tgt) && tgt.length === 1 && typeof tgt[0] !== 'string') tgt = tgt[0];   // [[x, y]]: one point
      const b = boxOf(tgt); if (!b) return null;
      const z = z0 != null && z0 !== 'fit' ? cl(z0, P.z, P.zMax) : cl(Math.min(P.w / b.w, band / b.h), P.z, P.zMax), vw = P.w / z, vh = band / z;
      return { x: b.w > vw ? b.l + vw / 2 - 12 : b.l + b.w / 2, y: b.h > vh ? b.t + vh / 2 - 12 : b.t + b.h / 2, z };
    };
    let ev = [];
    if (d.vcam) d.vcam.forEach(k => ev.push({ a: at(k), to: k.to, z: k.z, d: k.d, cam: true }));
    else {
      (d.items || []).forEach(it => {
        const kd = it.__sl || it.k;
        if (PBG[kd] || (it.w >= SW * .95 && it.h >= SH * .95)) return;
        /* a callout frames with what it points at */
        const to = kd === 'callout' && typeof it.to === 'string' ? [it.id, it.to] : [it.id];
        if (it.b) ev.push({ a: at({ b: it.b }) - P.lead, to });
        else if (it.pre) ev.push({ a: -1, to });
      });
      (d.cam || []).forEach(k => { if (k.to != null && k.to !== 'home') ev.push({ a: at(k), to: k.to, z: null, d: k.d, cam: true }); });
      if (d.cur) (d.cur.path || []).forEach(m => { if (m.click) ev.push({ a: at({ b: m.b }) - (m.d || .45) - P.lead, to: m.to }); });
    }
    if (d.vcam0) ev.push({ a: -2, to: d.vcam0, solo: true, cam: true });
    ev.sort((x, y) => x.a - y.a);
    /* group: the opening (a <= 0) is one frame; later events within `merge` s of a group's start join it (a camera
       target overrides the items it lands with: the slide meant that framing) */
    const tl = x => Array.isArray(x) && typeof x[0] === 'number' ? [x] : [].concat(x);   // a target list; an [x, y] point stays whole
    const G = [];
    ev.forEach(e => {
      const g = G[G.length - 1], a = Math.max(0, e.a);
      if (g && (a - g.a < P.merge || (g.a === 0 && a === 0))) { const et = tl(e.to); if (g.solo) return; if (e.cam && !g.cam) { g.to = et; g.cam = true; g.z = e.z; } else if (!g.cam || e.cam) g.to.push(...et); return; }
      G.push({ a, to: tl(e.to), z: e.z, d: e.d, cam: !!e.cam, solo: !!e.solo });
    });
    const poseOf = list => { const s = list.filter(x => typeof x === 'string'); return pose(s.length === list.length ? s : list[list.length - 1], null); };
    /* sticky: an item that still fits beside what is framed (at the reading zoom) joins the framing instead of moving the
       camera; a camera target of the slide starts a new framing */
    const fits = list => { const b = list.every(x => typeof x === 'string') ? boxOf(list) : null; return b && b.w <= P.w / P.z && b.h <= band / P.z; };
    let cur = null, moving = false, acc = [];
    for (const g of G) {
      const cand = acc.concat(g.to); let list = !g.cam && acc.length && fits(cand) ? cand : g.to;
      /* fill: a small framing takes in the nearest items already on screen while all of it still fits, so a lone label
         is shown with what it labels (sql-injection-xss social: "Escaping" alone in an empty frame) */
      if (!g.cam && list.every(x => typeof x === 'string')) {
        const b0 = boxOf(list), on = it => { const kd = it.__sl || it.k; if (PBG[kd] || (it.w >= SW * .95 && it.h >= SH * .95) || list.includes(it.id)) return false;
          const a0 = it.b ? at({ b: it.b }) : (it.pre ? -1 : 1e9), o = it.out && it.out.b ? at({ b: it.out.b }) : 1e9; return a0 <= g.a + .6 && o > g.a + .6; };
        if (b0) (d.items || []).filter(on).map(it => { const b = boxOf([it.id]); return b ? { id: it.id, dd: Math.hypot(b.l + b.w / 2 - b0.l - b0.w / 2, b.t + b.h / 2 - b0.t - b0.h / 2) } : null; })
          .filter(Boolean).sort((x, y) => x.dd - y.dd).forEach(x => { const c2 = list.concat(x.id); if (fits(c2)) list = c2; });
      }
      acc = list;
      const nx = g.z != null ? pose(list, g.z) : poseOf(list); if (!nx) continue;
      if (!cur) { cur = nx; continue; }
      if (t <= g.a) break;
      const q = smooth((t - g.a) / (g.d || P.d)); if (q < 1) moving = true;
      cur = { x: lerp(cur.x, nx.x, q), y: lerp(cur.y, nx.y, q), z: Math.exp(lerp(Math.log(cur.z), Math.log(nx.z), q)) };
    }
    if (!cur) cur = { x: SW / 2, y: SH / 2, z: P.z };
    return Object.assign(cur, { dy: 0, moving });
  }
  /* slab px → the camera's 2D transform on .content (origin 0 0): the pose centre lands on FOC, clamped so the slab never
     shows more margin than at home */
  /* this frame plays in a split window of the alpha capture (slate's layoutOf, restated): the split panel is the slab's
     own 1600 px box at the split scale, so a ground option's bigger home (glideBg s 1.1) must not apply there, or the
     slab overflows the panel onto the face (sql-injection-xss preview 2, s48) */
  const inSplit = c => {
    const st = el('stage'); if (!st || !st.classList.contains('transparent')) return false;
    const timed = c.timed != null ? c.timed : c.T != null && c.T !== c.local;
    if (!timed) return !!c.data.split;
    const RV = (window.PROJECT && Array.isArray(PROJECT.reveals)) ? PROJECT.reveals : [];
    const w = RV.find(r => c.T >= r.at - (r.in || 0) - .001 && c.T < r.to + (r.out || 0));
    return !!(w && w.split);
  };
  function camXf(c, cam) {
    /* portrait: the focus lands at (fx, the band's middle); the slab always covers the window, never a margin inside it */
    if (VERT()) {
      const P = PV(), FW = (window.GRID && GRID.w) || 1080, W = c.data.w || SW, Hh = c.data.h || SH, z = cam.z, H = home();
      let tx = P.fx - z * (H.x + cam.x), ty = (P.top + P.bot) / 2 - z * (H.y + cam.y);
      tx = W * z >= FW ? cl(tx, FW - z * (H.x + W), -z * H.x) : W * z <= P.w + 2 ? P.fx - W * z / 2 - z * H.x : (FW - W * z) / 2 - z * H.x;   // a portrait world sits in the safe column
      ty = Hh * z >= P.bot - P.top ? cl(ty, P.bot - z * (H.y + Hh), P.top - z * H.y) : (P.top + P.bot - Hh * z) / 2 - z * H.y;
      if (!cam.moving) { tx = Math.round(tx); ty = Math.round(ty); }
      return { tx, ty, z, zb: z };
    }
    const H = home(), F = inSplit(c) ? Object.assign(home(), { s: 1 }) : homeF(), W = c.data.w || SW, Hh = c.data.h || SH, zb = cam.z, z = F.s === 1 ? zb : Math.max(zb, F.s);
    /* the wrapper is full frame with origin 0 0: slab point (x, y) lands at tx + z (H.x + x) */
    let tx = FOC[0] - z * (H.x + cam.x), ty = FOC[1] + cam.dy - z * (H.y + cam.y);
    // the slab's left edge on the frame (tx + z H.x) stays within [1920 - F.x - W z, F.x] (F = the home box); same vertically
    const l0 = 1920 - F.x - W * z - z * H.x, l1 = F.x - z * H.x, t0 = (F.y + Hh * F.s) - Hh * z - z * H.y, t1 = F.y - z * H.y;
    tx = cl(tx, Math.min(l0, l1), Math.max(l0, l1)); ty = cl(ty, Math.min(t0, t1), Math.max(t0, t1));
    if (!cam.moving) { tx = Math.round(tx); ty = Math.round(ty); }
    return { tx, ty, z, zb };
  }

  /* the cursor: position + press at slide time t */
  function curAt(c, B, cur) {
    const t = c.local, P0 = pt(c, cur.from) || [SW * .66, SH * .7];
    let pos = P0, press = 1, clicks = [], first = null;
    for (const m of cur.path || []) {
      const bt = B.at(m.b, .5, .6, 'enter', { focal: false }).s, d = m.d || .45;
      const a = m.click ? bt - d - .08 : bt, b = a + d;
      if (first == null) first = a;
      let to = pt(c, m.to) || pos; to = [to[0] + (m.dx || 0), to[1] + (m.dy || 0)];
      if (m.click) clicks.push({ t: bt, at: to, tgt: m.to });
      if (t >= b) { pos = to; continue; }
      if (t <= a) break;
      const k = ez((t - a) / d), dx = to[0] - pos[0], dy = to[1] - pos[1], bow = .1 * Math.sin(Math.PI * k);
      pos = [pos[0] + dx * k - dy * bow, pos[1] + dy * k + dx * bow]; break;
    }
    // later clicks (the loop breaks at the move in flight) still count for the record and their ripples
    (cur.path || []).forEach(m => { if (!m.click) return; const bt = B.at(m.b, .5, .6, 'enter', { focal: false }).s; if (!clicks.some(x => Math.abs(x.t - bt) < 1e-6)) clicks.push({ t: bt, at: null, tgt: m.to }); });
    clicks.forEach(k => { const q = cl((t - k.t + .04) / .2, 0, 1); if (q > 0 && q < 1) press = Math.min(press, 1 - .16 * Math.sin(Math.PI * q)); });
    const show = cur.show ? B.at(cur.show, .1, .2, 'enter', { focal: false }).s : (first != null ? first - .35 : 0);
    const hide = cur.hide ? B.at(cur.hide, .9, .95, 'enter', { focal: false }).s : null;
    const vis = eo(cl((t - show) / .25, 0, 1)) * (hide != null ? 1 - cl((t - hide) / .25, 0, 1) : 1);
    return { pos, press, vis, clicks };
  }

  /* the glide: where the slab is on the arc. rel 0 = flat at home; > 0 = arriving from the right; < 0 = leaving left.
     flat: the boundary is a plain push (xf 'push', the deck default), not the 3D glide (xf 'glide') */
  function glideRel(c, root) {
    const L = window.LAYOUT, i = L ? L.findIndex(x => x.id === c.id) : -1, e = i >= 0 ? L[i] : null;
    if (!e || !window.TIMELINE) return { rel: 0, G: 0 };
    const T0 = (c.T != null && c.timed ? c.T - c.local : e.start);
    const X0 = e.xfDur || 0, inOk = e.xfType !== 'cut' && X0 > 0 && !onEdge(T0) && !c.data.headPre;
    /* a push is two halves, not one camera move: the slab accelerates off to the left by the boundary (ease-in), the next
       decelerates in from the right (ease-out); the ground stands still (arcAt counts glide boundaries only) */
    if (inOk && c.local < GLIDE.in) {
      if (e.xfType !== 'glide') return { rel: 1 - eo(c.local / GLIDE.in), G: 0, flat: true };
      const G = smooth((X0 + c.local) / (X0 + GLIDE.in)); return { rel: 1 - G, G };
    }
    const X1 = e.xfOut || 0, n = L[i + 1];
    if (c.out > 0 && X1 > 0 && !(root && root.classList.contains('xhold'))) {
      if (!n || n.xfType !== 'glide') return { rel: -Math.pow(cl(c.out, 0, 1), 3), G: 0, flat: true };
      const G = smooth(X1 * c.out / (X1 + GLIDE.in)); return { rel: -G, G };
    }
    return { rel: 0, G: 0 };
  }
  const arcXf = (rel, G) => {
    const th = rel * GLIDE.deg * Math.PI / 180, x = GLIDE.R * Math.sin(th), z = GLIDE.R * (Math.cos(th) - 1) - GLIDE.bump * Math.sin(Math.PI * G);
    return { x, z, deg: rel * GLIDE.deg };
  };
  const fog = rel => Math.min(.78, Math.abs(rel) * .95);

  /* the slab's extras: rim, fog, contact shadow and floor reflection, the cursor and its ripples (all inside .content) */
  const slabHtml = () => { const H = home(); return `<div class="gl-sfx" style="left:${H.x}px;top:${H.y}px"><i class="gl-cs"></i><i class="gl-refl"></i></div>`; };
  defineTemplate('glide', {
    check: (d, def) => { prep(d, def.id + '-'); SLATE().check(d, def); },
    /* "name+0.4" shifted beats name their cue-sheet beat */
    beats: d => Array.from(new Set(SLATE().beats(d).concat(camBeats(d)).map(b => String(b).replace(/[+-][\d.]+$/, '')))),
    html: (d, c) => {
      prep(d, c.p);
      let h = SLATE().html(d, c);
      h = h.replace('<div class="content">', `<div class="content gl-slab${d.slab === 'clear' ? ' clear' : ''}" id="${c.p}slab">`);
      const cur = d.cur ? `<div class="gl-curw" id="${c.p}glcw">${GL.cursor(c.p + 'gl')}</div>${Array.from({ length: (d.cur.path || []).filter(m => m.click).length }, (_, i) => `<i class="gl-rip" id="${c.p}glrp${i}"></i>`).join('')}` : '';
      h = h.replace(new RegExp(`(<div class="cf-world" id="${c.p}world"[^>]*>)`), `$1${cur}`);
      // the heading band: darkens the top of the frame behind the pills while the camera is zoomed in
      return h + `<div class="gl-hb" id="${c.p}hb"></div>`;
    },
    /* the camera lives on a full-frame wrapper around .content (core/components/fx.js writes .content's own transform every
       frame for shake / drift), with the slab's contact shadow and reflection beside it */
    setup: (root, d, c) => {
      const ct = el(c.p + 'slab'); if (!ct || ct.parentNode.classList.contains('gl-cam')) return;
      /* the view: a window from just under the heading (home y - 12) to the frame's foot, so a zoomed slab never runs
         behind the heading pills; the camera wrapper inside it keeps frame coordinates */
      /* it cuts only at the top: left, right and below it runs far past the frame, so what the camera frames out is not
         "clipped" text to the probe, while a line half under the heading is (frame so it never is) */
      const v = document.createElement('div'); v.className = 'gl-view'; const VP = VERT() ? PV() : null, top = VP ? VP.top - 24 : home().y - 12, M = VP ? 0 : 4000;
      if (VP) Object.assign(v.style, { left: '0px', top: top + 'px', width: ((window.GRID && GRID.w) || 1080) + 'px', height: (VP.bot - top + 24) + 'px' });
      else Object.assign(v.style, { left: -M + 'px', top: top + 'px', width: (1920 + 2 * M) + 'px', height: (1080 - top + M) + 'px' });
      if (VP) v.classList.add('gl-pv');
      const w = document.createElement('div'); w.className = 'gl-cam'; w.id = c.p + 'cam'; w.style.top = -top + 'px'; w.style.left = M + 'px';
      ct.parentNode.insertBefore(v, ct); v.appendChild(w);
      if (VERT()) { w.style.setProperty('--cw', (d.w || SW) + 'px'); w.style.setProperty('--ch', (d.h || SH) + 'px'); }   // the slab is the slide's own world (a portrait one when rebuilt for 9:16)
      if (d.slab !== 'clear') w.insertAdjacentHTML('beforeend', slabHtml());
      w.appendChild(ct);
    },
    frame: (t, c) => {
      const d = c.data, slab = el(c.p + 'cam');
      if (slab) slab.style.transform = 'none';            // measure in the slab's own frame
      SLATE().frame(t, c);
      c.__pr = { els: new Map(), t: [] };
      const B = beats(c), A = api(c, B), root = el(c.id);
      if (d.act) d.act(c, A);
      /* windows: focus and the open-from-the-dock entrance */
      d.items.forEach(it => {
        if (!it.__glw) return;
        const e = el(c.p + it.id); if (!e) return;
        let on = true; (it.focus || []).forEach(f => { if (c.local >= B.at(f.b, .5, .6, 'enter', { focal: false }).s) on = f.on !== false; });
        if (it.focus) e.classList.toggle('unf', !on);
        if (it.open) {
          const a = B.at(it.open.b, .3, .4, 'enter', { focal: false }).s, k = cl((c.local - a) / .5, 0, 1), q = eo(k);
          const F = pt(c, it.open.from) || [it.x + it.w / 2, SH - 40], s0 = .06, sc = lerp(s0, 1, q);
          const cx = lerp(F[0], it.x + it.w / 2, q), cy = lerp(F[1], it.y + it.h / 2, q);
          e.style.transformOrigin = '0 0';
          e.style.transform = `translate(${f1(cx - it.w * sc / 2 - it.x)}px,${f1(cy - it.h * sc / 2 - it.y)}px) scale(${sc.toFixed(4)})`;
          e.style.opacity = Math.min(1, k * 3).toFixed(3); e.style.visibility = k > 0 ? 'visible' : 'hidden';
        }
        /* side: clipped to its pane of the duo divider (the divider's x in this item's own px) */
        if (it.side && c.__gl && c.__gl.div) {
          const D = c.__gl.div.x - (e.offsetLeft || it.x), l = c.__gl.div.lean, oy = (e.offsetTop || it.y);
          // the divider leans: at the item's top it is D - l * (1 - 2 oy / SH) … approximate with the slab's lean line
          const xa = D - l + 2 * l * (oy / SH), xb = D - l + 2 * l * ((oy + (it.h || SH)) / SH);
          e.style.clipPath = it.side === 'o' ? `polygon(-60px -60px,${f1(xa)}px -60px,${f1(xb)}px ${(it.h || SH) + 60}px,-60px ${(it.h || SH) + 60}px)`
            : `polygon(${f1(xa)}px -60px,${(it.w || SW) + 60}px -60px,${(it.w || SW) + 60}px ${(it.h || SH) + 60}px,${f1(xb)}px ${(it.h || SH) + 60}px)`;
        }
      });
      /* the cursor (slab px; it zooms with the camera, a little less than the slab does) */
      let cam = VERT() ? pcamAt(c, B) : camAt(c, B);
      const cx = camXf(c, cam);
      if (d.cur) {
        const K = curAt(c, B, d.cur), ce = el(c.p + 'glcw');
        if (ce) { ce.style.transform = `translate(${f1(K.pos[0] - 3)}px,${f1(K.pos[1] - 3)}px) scale(${(K.press / Math.sqrt(cx.z)).toFixed(4)})`; ce.style.opacity = K.vis.toFixed(3); }
        K.clicks.forEach((k, i) => { const r = el(c.p + 'glrp' + i); if (!r) return; const q = cl((c.local - k.t) / .45, 0, 1), P = k.at || K.pos;
          r.style.transform = `translate(${f1(P[0])}px,${f1(P[1])}px) scale(${((.35 + 1.1 * eo(q)) / Math.sqrt(cx.z)).toFixed(3)})`; r.style.opacity = q > 0 && q < 1 ? (.9 * (1 - q)).toFixed(3) : 0; });
        K.clicks.forEach(k => { pressMark(c, btnOf(c, k.tgt), c.local >= k.t && c.local < k.t + PRESS); pressRec(c, k.t); });
      }
      /* the presses of this frame: one pressed state per button, every press time once (deck seconds) for the click sfx */
      c.__pr.els.forEach((on, e) => { e.classList.toggle('dn', on); e.classList.toggle('gl-prs', on); });
      {
        const T0 = (c.T != null ? c.T : c.local) - c.local, ts = [];
        c.__pr.t.slice().sort((a, b) => a - b).forEach(a => { if (!ts.length || a - ts[ts.length - 1] > .03) ts.push(a); });
        if (ts.length) (window.GL_CLICKS = window.GL_CLICKS || {})[c.p] = ts.map(a => +(T0 + a).toFixed(3));
      }
      /* the camera, then the glide on top of it */
      if (slab) {
        const g = glideRel(c, root), camS = `translate(${cam.moving ? f1(cx.tx) : cx.tx}px,${cam.moving ? f1(cx.ty) : cx.ty}px) scale(${cx.z.toFixed(5)})`;
        const camT = cx.z === 1 && !cx.tx && !cx.ty ? '' : camS;
        if (g.rel && VERT()) {   // portrait: every boundary is a flat push, sized so the zoomed slab clears the frame
          const FW = (window.GRID && GRID.w) || 1080, sh = g.rel > 0 ? FW - cx.tx + 40 : cx.tx + cx.z * ((c.data.w || SW) + home().x) + 40;
          slab.style.transform = `translate(${f1(g.rel * sh)}px,0px) ${camT}`;
        } else if (g.rel && g.flat) slab.style.transform = `translate(${f1(g.rel * PUSH)}px,0px) ${camT}`;
        else if (g.rel) {
          const a = arcXf(g.rel, g.G);
          slab.style.transform = `translate(960px,540px) perspective(${GLIDE.D}px) translate3d(${f1(a.x)}px,0px,${f1(a.z)}px) rotateY(${a.deg.toFixed(3)}deg) translate(-960px,-540px) ${camT}`;
        } else slab.style.transform = camT || 'none';
        slab.style.setProperty('--fog', g.flat || VERT() ? '0' : fog(g.rel).toFixed(3));
        const hb = el(c.p + 'hb'); if (hb) hb.style.opacity = VERT() ? '1' : cl((cx.zb - 1) / .15, 0, 1).toFixed(3);
        // the duo's side labels orient the wide shot; zoomed in past 1.2 they step aside
        if (root) root.querySelectorAll('.gl-lab').forEach(l => { l.style.opacity = cl((1.3 - cx.zb) / .1, 0, 1).toFixed(3); });
        if (root) root.classList.toggle('wiping', root.classList.contains('wiping') || (c.out > 0 && !root.classList.contains('xhold')));
      }
    },
  });

  /* ================= the ground: space, floor, horizon glow, dust and the arc of screens ================= */
  const NG = 6, ND = 34;
  const DUST = Array.from({ length: ND }, (_, i) => [lerp(-200, 2120, HS(i)), lerp(80, 1000, HS(i + 50)), lerp(1.5, 4, HS(i + 7)), HS(i + 3) * 6.28, lerp(.4, 1.2, HS(i + 21))]);
  /* a fogged skeleton UI for the screens standing in depth (browser, mail, editor, terminal) */
  const SKEL = [
    '<div class="sk-tb"><i></i><i></i><i></i><b></b></div><div class="sk-side"></div><div class="sk-rows">' + '<u></u>'.repeat(9) + '</div>',
    '<div class="sk-tb"><i></i><i></i><i></i></div><div class="sk-side w"></div><div class="sk-rows m">' + '<u></u>'.repeat(10) + '</div>',
    '<div class="sk-tb"><i></i><i></i><i></i></div><div class="sk-code">' + Array.from({ length: 14 }, (_, i) => `<u style="width:${30 + Math.round(HS(i * 3) * 55)}%;margin-left:${(i % 4) * 4}%"></u>`).join('') + '</div>',
    '<div class="sk-tb t"><i></i><i></i><i></i></div><div class="sk-code t">' + Array.from({ length: 12 }, (_, i) => `<u style="width:${20 + Math.round(HS(i * 5 + 2) * 60)}%"></u>`).join('') + '</div>',
  ];
  function groundHtml() {
    if (BGK !== '0') return altHtml();
    return `<div class="gl-g"><div class="gl-hz"></div><div class="gl-fl"><i></i></div>
<div class="gl-arc">${Array.from({ length: NG }, (_, i) => `<div class="gl-gh" data-n="${i}"><div class="gl-ghi"></div><i class="gl-ghd"></i></div>`).join('')}</div>
<div class="gl-du">${DUST.map(() => '<i></i>').join('')}</div></div>`;
  }
  /* the camera's place on the arc at deck time T: o (slot), and the slot the live slide owns (its own slab draws it) */
  function arcAt(T) {
    const L = window.LAYOUT;
    if (!L || !window.TL || !window.TIMELINE) return { o: 0, own: 0 };
    /* slots count the 3D glides only: across a push or a cut the camera (and so the arc of screens) stays where it is */
    const glides = x => x && x.xfType === 'glide' && x.xfDur > 0 && !onEdge(x.start);
    if (!L.__glSlot) { let k = 0; L.__glSlot = L.map((x, j) => (k += j > 0 && glides(x) ? 1 : 0)); }
    const i = TL.slideAt(L, T), e = L[i], n = L[i + 1], S = L.__glSlot[i];
    if (glides(n) && T > e.end - n.xfDur) return { o: S + smooth((T - (e.end - n.xfDur)) / (n.xfDur + GLIDE.in)), own: S, G: 1 };
    if (i > 0 && glides(e) && T < e.start + GLIDE.in) return { o: S - 1 + smooth((T - e.start + e.xfDur) / (e.xfDur + GLIDE.in)), own: S, G: 1 };
    return { o: S, own: S };
  }
  function groundFrame(g, T) {
    if (BGK !== '0') return altFrame(g, T || 0);
    const A = arcAt(T || 0), base = Math.floor(A.o);
    const hz = g.querySelector('.gl-hz'); if (hz) hz.style.transform = `translateX(${f1(140 * Math.sin(A.o * 1.3) + 30 * Math.sin((T || 0) / 9))}px)`;
    const fl = g.querySelector('.gl-fl i'); if (fl) fl.style.transform = `translateX(${f1(120 * Math.sin(A.o * 1.3))}px)`;
    g.querySelectorAll('.gl-gh').forEach((e, j) => {
      const k = base - 2 + j, rel = k - A.o;
      if (k === A.own || Math.abs(rel) > 2.6) { e.style.visibility = 'hidden'; return; }
      const a = arcXf(rel, A.o - Math.floor(A.o));
      e.style.visibility = 'visible';
      e.style.transform = `translate(960px,540px) perspective(${GLIDE.D}px) translate3d(${f1(a.x)}px,0px,${f1(a.z)}px) rotateY(${a.deg.toFixed(3)}deg) translate(-960px,-540px)`;
      const kind = ((k % SKEL.length) + SKEL.length) % SKEL.length, inner = e.firstChild;
      if (inner.dataset.k !== String(kind)) { inner.innerHTML = SKEL[kind]; inner.dataset.k = String(kind); }
      e.lastChild.style.opacity = Math.min(.9, .35 + Math.abs(rel) * .25).toFixed(3);
      e.style.zIndex = String(100 - Math.round(Math.abs(rel) * 10));
    });
    g.querySelectorAll('.gl-du i').forEach((e, i) => {
      const q = DUST[i], x = q[0] + Math.sin((T || 0) * .05 * q[4] + q[3]) * 40 - 60 * Math.sin(A.o * 1.3) * q[4], y = q[1] + Math.cos((T || 0) * .04 * q[4] + q[3]) * 26;
      e.style.transform = `translate(${f1(x)}px,${f1(y)}px)`; e.style.width = e.style.height = f1(q[2] * 2) + 'px';
      e.style.opacity = (.14 + .1 * Math.sin((T || 0) * 1.1 + q[3])).toFixed(3);
    });
  }
  /* ================= ground options 1-4 (BG_OPT, --var bg=N; glide.css .gb*) =================
     1 studio   a clean deep blue-black gradient, one soft key light top left, film grain; nothing else
     2 aurora   the A-desktop wallpaper's blurred ribbons (blue → violet → orange) under a dark scrim, drifting
     3 stage    a product-launch stage: a perspective grid floor to a faint cool horizon, a spotlight from above
     4 ambient  the slide's own accent colour glows out from behind the slab onto a fine dot field (Ambilight),
                cross-fading as the camera glides to the next slide
     All move with the deck clock and pan with the glide (A.o), like the arc does. */
  const ACC = { b: [70, 130, 255], r: [240, 64, 80], g: [40, 200, 130], a: [255, 176, 48], v: [150, 105, 255], o: [255, 118, 46], t: [30, 200, 180] };
  const accMemo = {}; let altN = 0;
  const accOf = e => {
    if (!e) return ACC.b; if (accMemo[e.id]) return accMemo[e.id];
    const r = el(e.id), eb = r && r.querySelector('.eyebrow');
    const k = eb ? (Array.from(eb.classList).find(x => ACC[x]) || 'b') : null;
    return k ? (accMemo[e.id] = ACC[k]) : ACC.b;
  };
  function altHtml() {
    const N = '<i class="gb-noise"></i>', st = document.getElementById('stage');
    if (st) st.classList.add('gbg' + BGK);   // the slab's surfaces follow the option (glide.css #stage.gbgN)
    if (BGK === '1') return `<div class="gl-g gb gb1"><i class="gb-key"></i><i class="gb-fill"></i>${N}</div>`;
    if (BGK === '2') { const u = 'gb' + (altN++);   // the ground is built once per slide: ids stay unique
      return `<div class="gl-g gb gb2"><svg class="gb-rib" width="2400" height="1400" viewBox="0 0 2400 1400"><defs>
<filter id="${u}bl" x="-20%" y="-40%" width="140%" height="180%"><feGaussianBlur stdDeviation="46"/></filter>
<linearGradient id="${u}g1" x1="0" x2="1"><stop offset="0" stop-color="#3F56C9"/><stop offset=".55" stop-color="#7A3FA6"/><stop offset="1" stop-color="#E0703A"/></linearGradient>
<linearGradient id="${u}g2" x1="0" x2="1"><stop offset="0" stop-color="#1F3A9A"/><stop offset=".6" stop-color="#3A2F8F"/><stop offset="1" stop-color="#2A6FB0"/></linearGradient></defs>
<g filter="url(#${u}bl)"><g class="gb-r1" opacity=".62"><path d="M-100 1010C340 800 700 1150 1150 930S1900 520 2500 700" fill="none" stroke="url(#${u}g1)" stroke-width="190"/></g>
<g class="gb-r2" opacity=".55"><path d="M-100 420C420 210 820 560 1300 360S2000 150 2500 280" fill="none" stroke="url(#${u}g2)" stroke-width="140"/></g>
<g class="gb-r3" opacity=".35"><path d="M-100 700C500 620 900 760 1400 640S2100 560 2500 600" fill="none" stroke="#C2410C" stroke-width="70"/></g></g></svg>
<i class="gb-scrim"></i>${N}</div>`; }
    if (BGK === '3') return `<div class="gl-g gb gb3"><i class="gb-sky"></i><div class="gb-floor"><i class="gb-grid"></i></div><i class="gb-hz"></i><i class="gb-spot"></i>${N}</div>`;
    return `<div class="gl-g gb gb4"><i class="gb-glow"></i><i class="gb-dots"></i><i class="gb-bounce"></i>${N}</div>`;
  }
  function altFrame(g, T) {
    const A = arcAt(T), o = A.o, pan = Math.sin(o * 1.3);
    const q = s => g.querySelector(s), tr = (s, v) => { const e = q(s); if (e) e.style.transform = v; };
    if (BGK === '1') {
      tr('.gb-key', `translate(${f1(70 * Math.sin(T / 11) - 110 * pan)}px,${f1(36 * Math.cos(T / 13))}px)`);
      tr('.gb-fill', `translate(${f1(-50 * Math.sin(T / 15) + 70 * pan)}px,0px)`);
    } else if (BGK === '2') {
      tr('.gb-rib', `translate(${f1(-240 - 60 * Math.sin(T * .045) - 160 * pan)}px,${f1(-160 + 24 * Math.sin(T * .037 + 1))}px)`);
      tr('.gb-r1', `translate(${f1(50 * Math.sin(T * .06))}px,${f1(30 * Math.sin(T * .05 + 2))}px)`);
      tr('.gb-r2', `translate(${f1(-60 * Math.sin(T * .05 + 1))}px,${f1(26 * Math.cos(T * .043))}px)`);
      tr('.gb-r3', `translate(${f1(40 * Math.sin(T * .07 + 3))}px,${f1(-20 * Math.sin(T * .055))}px)`);
    } else if (BGK === '3') {
      const gr = q('.gb-grid'); if (gr) gr.style.backgroundPosition = `${f1(-o * 320 - T * 6)}px ${f1(T * 22)}px`;
      tr('.gb-hz', `translateX(${f1(-90 * pan + 20 * Math.sin(T / 9))}px)`);
      tr('.gb-spot', `translateX(${f1(-60 * pan)}px)`);
    } else {
      const L = window.LAYOUT; let c = ACC.b;
      if (L && L.length) { const i = Math.max(0, Math.min(L.length - 1, Math.floor(o))), f = o - Math.floor(o), a = accOf(L[i]), b = accOf(L[Math.min(L.length - 1, i + 1)]);
        c = a.map((v, j) => Math.round(lerp(v, b[j], f))); }
      else { const r = document.querySelector('#stage .slide .eyebrow'); if (r) c = ACC[Array.from(r.classList).find(x => ACC[x])] || c; }
      g.style.setProperty('--gc', c.join(','));
      const stg = document.getElementById('stage'); if (stg) stg.style.setProperty('--gc', c.join(','));   // the slab's rim glow
      const br = 1 + .035 * Math.sin(T * .55);
      tr('.gb-glow', `translateX(${f1(-80 * pan)}px) scale(${br.toFixed(4)})`);
      const d = q('.gb-dots'); if (d) d.style.backgroundPosition = `${f1(-o * 140 + T * 3)}px ${f1(T * 2)}px`;
    }
  }
  window.GLIDE = { GLIDE, arcAt, glideRel, camAt, pcamAt, camXf, curAt, pt, api, FOC, SW, SH };
  window.BS_GROUND = { theme: 'glide', kind: 'glide', icons: {}, marks: [], routes: [], nodes: [], html: groundHtml, frame: groundFrame };
  if (window.bsInstallGround) window.bsInstallGround();
})();
