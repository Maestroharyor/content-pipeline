/* market: the why-developers-make-content theme (core/styles/market.css), his look pick of 2026-12-14 (projects/
   why-developers-make-content/looks): a MIX of look B "Night market" (animation SHUTTERS) and look D "Riso zine"
   (animation SLAP AND STAMP), split as "B for scenes, D for data". A theme ON slate (PROJECT.theme 'market',
   themeBase ['slate']): slate's engine, views (overlay-box, split-left/right, pip, deck), VS Code, Terminal, Chrome,
   iPhone, chips, cards, counters, the tracker, the sub bar and the ON overlay all apply; folio.js loads first for its
   `scene` kind (one animated SVG timed by data attributes: data-b / data-fx rise|pop|fade|drop|slam, data-draw,
   data-mv, data-ct, data-on, data-out ..., see core/templates/folio.js), which draws every scene and data card.

   Write a slide as template 'slate' with data.items of k 'scene' (svg built with MK below) and, for ON windows,
   data.over (left column x 60-620, solid boxes). Exemplars: projects/why-developers-make-content/slides/01-the-question.js
   (ON overlay-box), 08-stack-overflow.js (SPLIT split-left, the panel), 24-shop-street.js (FULL, the street scene).

   ---------- one ground on every slide (house rule "one background"): the night market at dusk
   An indigo-to-teal dusk sky (stars twinkle slowly), a far skyline with a few lit windows drifting left (3 px/s, seamless),
   tall vertical neon blade signs in the left and right margins (x < 110, x > 1810; they hum and, every ~20 s, one
   flickers), a terrace of shopfronts along the bottom band (awnings, lit windows, small neon signs, y 884-1000), the wet
   pavement under it (y 1000-1080) with the shop lights reflected and shimmering, and a handful of walker silhouettes
   drifting along it. Low contrast; nothing moves inside the content box. Drawn in absolute time (window.bgFrame), no SVG
   filters; alpha captures clear it (market.css). Content box: y 188-870, x 120-1800 (PROJECT.grid cx 120, cw 1680).

   ---------- the headline
   KoHo Bold, sentence case, cream. Its <em> is the neon accent (pink #FF5C8A with a soft tube glow) and FLICKERS ON like a
   neon tube striking (two quick flickers, then steady) 0.2 s after the heading lands. The eyebrow is a small JB Mono
   neon line in the slide's accent (data.accent a | t | g | r | b | v | o | p), sentence case as written.

   ---------- scene fx (data-fx on a scene part, data-b = its entrance beat), on top of folio's rise | pop | fade | drop |
   slam | tune | pour | draw (all still work):
     shutter  B's ROLLER SHUTTER: a ribbed steel shutter hangs over the part's box (with its housing bar 14 px ABOVE the
              box: leave 16 px clear above a shuttered part) from data-pre seconds before the beat (default .3;
              data-pre="all" = from the slide's start: a shop that stays shut until its word) and rolls up from the beat
              on a spring (small overshoot, settles on its lip, ~.6 s). data-housing="0" removes the housing bar once open.
              The part itself is fully visible under the shutter (no fade). Use for: signs, shop windows, panels, scene parts.
     neon     the part flickers on like a neon tube (on .05, off, on, off, then steady by .26 s). Children with class
              `mk-glow` (MK.neonSign draws one) hum softly afterwards; the text itself stays steady.
     slap     D's SLAP: the part drops from 70 px above, a small spin (o.spin degrees, written as data-mkspin, default 8; sign alternates by
              position) settles on a spring with a squash on landing (~.5 s). Children with class `mk-tape` (MK.tape and
              every MK.flyer tape) tear on .3 s after it lands (scaleX from their left end). Cards, flyers, posters, notes.
     stamp    D's STAMP: scale 1.3 to 1 with an ink blur clearing (.2 s); children with class `mk-ghost` (the second,
              misregistered ink pass: MK.bigNum, MK.stamp) come in .08 s later to data-gm (.55). Numbers, verdicts.
     walk     (no beat) a walker loops along a line: data-x0 / data-x1 the span (scene px, the part drawn at x 0),
              data-v px per second (negative walks left), data-ph a phase offset in px; legs with class mk-leg-l /
              mk-leg-r swing. Fades at the span's ends. MK.walker sets these from o.walk.
   TRAP (folio): an animated part gets a CSS transform, which replaces its SVG transform attribute: never put data-b /
   data-fx / data-walk on a <g transform=...>; wrap it (every MK builder already does, and draws its own tilt inside).

   ---------- window.MK: SVG string builders (scene coordinates). Every builder takes a trailing o:
     o.b        entrance beat (a cue-sheet name, "name+0.4", or seconds); o.fx overrides the builder's default fx
     o.out      fade-out beat (o.dim: opacity left, default 0) · o.on: class `on` from that beat (o.off) · o.attr: raw attributes
     o.mv/o.dx/o.dy/o.dmv, o.mv2/o.dx2/o.dy2/o.d2: folio moves · o.pre / o.housing (shutter) · o.spin (slap) · o.gm (stamp)
     o.id: an id on the outer <g> (prefix it yourself: unique across the deck)
     o.sfx 'err' (o.sfxAt beat): the part shows an error or a refusal, so npm run sfx plays the error sound, not a pop
              (MK.stamp with o.tone 'r' sets it itself unless o.sfx === false).
   Text in builders accepts <em> (the tone colour) and <b> (bold); '|' splits lines where a builder takes lines.
   -- B: scenes (painted night market) --
   MK.shopfront(x, y, w, h, o)   a shop: (x, y) top-left of its sign band; o.sign 'Text' (a cream sign box) or o.neon 'Text'
                                 (a neon sign on a dark board), o.awn 'p' | 't' | 'l' | 'r' | 'b' (awning stripes; pink,
                                 teal, lamp, red, blue), o.wall colour, o.door 'empty' (dark, nobody) | 'open' (warm light
                                 spills onto the pavement) | 'shut', o.goods false hides the window goods, o.seed varies
                                 them. The shop rises on o.b; its window + door sit behind a shutter that rolls up on o.open
                                 (default o.b + .25; o.open false: no shutter). o.signOn: beat the sign lights (neon fx).
                                 Layout: sign band .2 h, awning .14 h, window .5 w and door .26 w below. Min sensible 240 x 280.
   MK.terrace(x, y, n, o)        a row (or rows) of small shops, look B's street: o.cols (n), o.pitch (44), o.s scale (1 =
                                 40 x 58 per shop), o.rowH (72), o.from (index offset for seeds), o.b first beat and o.st stagger
                                 seconds between shops (.02), or o.beats(i) => beat. Each shop drops in (fx slap, spin 0) and
                                 its mini shutter rolls up .1 s later. o.ghost true draws dashed empty plots under them.
   MK.awning(x, y, w, h, o)      striped awning with a scalloped edge; o.tone p | t | l | r | b.
   MK.neonSign(x, y, text, o)    a neon sign centred on (x, y): tube text (KoHo, o.fs 40) in o.tone p | t | l | g | b | v, a soft
                                 glow layer, on a dark board (o.board false: no board; o.w board width). Default fx neon.
   MK.signBox(x, y, w, h, text, o)  a cream shop-sign box (look B's plaque): dark top band, ink KoHo text (o.fs 34, lines split
                                 by '|'), o.sub a smaller Inter line, o.hang true: a brass rod + two chains above it (30 px).
                                 Default fx shutter.
   MK.litWindow(x, y, w, h, o)   a lit shop window with shelves and goods (o.seed), o.glow false hides the warm spill.
   MK.door(x, y, w, h, o)        a door: o.state 'empty' | 'open' | 'shut'; o.label (a cream 'Open' card by default on open).
   MK.walker(x, y, s, o)         a walker silhouette standing at foot point (x, y), s scale (1 = 64 px tall), o.tone (ink
                                 #070915, rim #3A4A80); o.walk {x0, x1, v, ph} makes it loop along the street (fx walk).
   MK.street(x, y, w, h, o)      the wet pavement: kerb line, joints, o.refl [[x, w, tone]] light reflections fading down.
   MK.lanterns(x1, x2, y, o)     a sagging string of lanterns (o.n 6, o.sag 40, o.tone l).
   -- D: data (riso print) --
   MK.flyer(x, y, w, h, o)       a riso-printed flyer: o.paper 'cream' (default, ink text) | 'dark' | 'pink' | 'blue'; torn
                                 edges o.torn 'b' (default) | 't' | 'tb' | 'none'; a misregistered second-ink copy behind it
                                 (o.ink2 'p' | 'b' | false); a halftone patch o.ht {at: 'br'|'tl'|'tr'|'bl', tone, w, h};
                                 tape o.tape ['tl', 'tr', 't', 'bl', 'br'] (default ['t']); resting tilt o.rot degrees (0);
                                 o.inner: SVG drawn in the card's OWN coordinates (0, 0 = its top-left). Default fx slap.
   MK.statCard(x, y, w, h, o)    a flyer with a stamped Anton number + label + source: o.num '13.95%' (or o.ct {to, from, dec,
                                 pre, suf, d}: the number counts up from its stamp), o.tone p | b | r | g, o.label (lines by '|'),
                                 o.src (JB, small), o.logo (href: a round chip top-right), o.numB (default o.b + .3), o.dashed
                                 true: a dashed empty card (for "not on the list"), o.paper, o.rot, o.tape.
   MK.bigNum(x, y, text, o)      a big Anton number, baseline at y: o.fs (150), o.tone (p), o.ink2 (the ghost ink, default the
                                 other one), o.a anchor ('start'), o.ct {to, from, dec, pre, suf, d} counts up. Default fx stamp.
   MK.stamp(x, y, text, o)       a rubber stamp centred on (x, y): double border, Anton caps (o.fs 44), o.tone r | p | b | g,
                                 o.rot (-8). Default fx stamp. Red stamps play the error sound unless o.sfx === false.
   MK.tape(x, y, w, rot, o)      a strip of tape (its left end at (x, y)); inside a slapped part it tears on after the landing.
   MK.halftone(x, y, w, h, o)    a riso halftone dot field: o.tone p | b | k (ink, on paper) | c (cream, on dark), o.fade
                                 'br' | 'tl' | 'tr' | 'bl' | 'none' (the dots thin out from that corner), o.op (.55).
   MK.personCard(x, y, w, h, o)  a riso people card: o.img photo (square, top), o.name (KoHo), o.role, o.tag (a pink pill
                                 under it), o.imgH (w - 40). Avatars on light cards: the paper is cream. Default fx slap.
   MK.reasons(x, y, w, o)        the six-reason tracker as a riso flyer: slots in o.cols (3) x rows; o.done ['Enjoy creating',
                                 ...] slots already filled (shown filled from the start), o.fill {i (0-based), label, b} the slot
                                 that fills on this slide (its '?' leaves and the label is stamped in on b), every later slot
                                 shows '?'. o.title (default 'Six reasons'). Height: 58 + rows x 76.
   MK.pill(x, y, text, o)        a solid chip centred on (x, y) (o.a 'start': x = left edge): a filled tone circle with o.icon
                                 (MK.ICONS) or o.logo, then the text; o.paper 'cream' (default) | 'dark'; o.tone; o.fs (22).
                                 Sentence case, no left accent border.
   MK.takeaway(x, y, w, text, o) the framed takeaway: a cream torn strip taped at both ends, KoHo text (o.fs 34, '|' lines),
                                 <em> in pink; height from the lines. Default fx slap.
   MK.strike(x1, x2, y, o)       one strike-through line drawn on (o.b; one per text line), o.tone r, o.w 6.
   -- shared --
   MK.arrow(a, z, o)             a straight arrow [x, y] -> [x, y], filled head; o.tone l|p|t|b|g|r|c, o.w (5), o.dash; with o.b
                                 it draws on over o.d (.5 s) and the head lands at the end.
   MK.logo(cx, cy, r, href, o)   a brand mark in a round chip: simple-icons marks (assets/logos/brands) white on the brand's
                                 colour (MK.BRAND); other files (project logos) on a cream disc at full colour. MK.logoHtml(href, px).
   MK.avatar(cx, cy, r, href, o) a round photo or DiceBear avatar on a light (cream) disc with an ink rim.
   MK.t(x, y, s, o)              text: o.cls (mk-lab cream Inter 700 · mk-ink ink Inter 700 · mk-src small JB · mk-srci small JB
                                 ink · mk-sign KoHo · mk-num Anton), o.a anchor, o.fs, o.fill, o.w weight, o.ls letter-spacing.
   MK.icon(name, x, y, s, col, sw)  a 24-unit line glyph (MK.ICONS: check x user users phone mail play heart chat cam
                                 code money cart star eye door book bolt q) centred on (x, y).
   MK.g(o, inner, fx), MK.plus(beat, s), MK.esc, MK.rich, MK.f1, MK.C (palette), MK.TONE, MK.INK (dark text tones for cream).
   Shared paint ids (any scene): url(#mk-rib) url(#mk-ribs) shutter slats · url(#mk-ht-p|b|k|c) halftones · url(#mk-aw-p|t|l|r|b)
   awnings · url(#mk-brick) · url(#mk-win) lit window · url(#mk-door) · url(#mk-pave); masks url(#mk-m-dn|tl|tr|bl|br).

   ---------- palette: night ink #0E1430 · cream #F6EBD2 · lamp #FFB547 · teal #3FE0D0 · neon pink #FF5C8A · riso pink
   #FF4F9A · riso blue #3D7BFF · paper #F2EEE6 · print ink #17161A · green #46E39A · red #FF6B6B · violet #B79CFF.
   On cream paper use MK.INK tones for coloured text (contrast >= 4.5:1).

   ---------- the four new-theme traps (house-rules.md), all handled in market.css / here:
   1 alpha captures: #stage.theme-market.transparent is transparent and hides the ground. 2 .caps width:max-content.
   3 cast + fx CSS: the project links lanes.css (index.html) before market.css. 4 no borrowed theme CSS (only lanes, cafe,
   bistro, slate, market are linked), so nothing hides the over-face cards. */
(function () {
  if (!window.SL || !window.FO) throw new Error('market: slate.js and folio.js must load first');
  const ON = !!(window.PROJECT && PROJECT.theme === 'market');
  if (!ON) return;
  const U = SL.util, cl = U.cl, eo = U.eo, f1 = U.f1;
  const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  const HS = n => { const s = Math.sin(n * 127.1 + 11.3) * 43758.5453; return s - Math.floor(s); };
  const EIO = x => { x = cl(x, 0, 1); return x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; };
  const EO4 = x => 1 - Math.pow(1 - cl(x, 0, 1), 4);
  const SPR = (s, w = 13, z = 6.5) => s <= 0 ? 0 : 1 - Math.exp(-z * s) * Math.cos(w * s);   // damped spring 0 -> 1, s seconds
  /* a neon tube striking: on, off, on, off, then steady */
  const flick = s => s < 0 ? 0 : s < .05 ? 1 : s < .11 ? .12 : s < .16 ? 1 : s < .26 ? .18 : 1;

  /* ---------- palette ---------- */
  const C = { night: '#0E1430', ink: '#17161A', cream: '#F6EBD2', paper: '#F2EEE6', lamp: '#FFB547', teal: '#3FE0D0', neon: '#FF5C8A',
    pink: '#FF4F9A', blue: '#3D7BFF', green: '#46E39A', red: '#FF6B6B', violet: '#B79CFF', orange: '#FF9D5C', dark: '#232128',
    board: '#120F24', wall: '#2A2346', brass: '#D9B36A' };
  const TONE = { p: C.neon, t: C.teal, l: C.lamp, a: C.lamp, g: C.green, r: C.red, b: C.blue, v: C.violet, o: C.orange, c: C.cream, k: C.ink };
  // the same roles, dark enough for text on cream paper (>= 4.5:1 on #F2EEE6)
  const INK = { p: '#B3104A', t: '#0B6B63', l: '#8A4B00', a: '#8A4B00', g: '#14713C', r: '#B3261E', b: '#1F4FBF', v: '#5B3FB0', o: '#9A4300', c: C.ink, k: C.ink };
  // riso inks (fills on paper, not text)
  const RISO = { p: C.pink, b: C.blue, r: '#F2544B', g: '#2DBE7A', l: C.lamp, t: C.teal };
  const other = k => (k === 'b' ? 'p' : 'b');

  /* ---------- look round 2 (review 2: "the glow, unreadability, texts touching the border. Just redesign"): --var look=a|b|c
     restyles the whole theme through these tokens; with no look var nothing below changes a pixel.
       a "Quiet night"   deep navy ground, slow soft drift · light cards, no border, soft shadow · Inter Display · amber
       b "Ink and paper" charcoal ground, slow ink washes · off-white paper, 2 px ink rule, hard offset shadow · Newsreader · red
       c "Studio glass"  near-black ground, a slow colour field far behind · dark solid cards, 1 px border · KoHo + JetBrains Mono · lime
     One card surface (paper) + its text (ink, ink2), text on the ground (txt, txt2), ONE primary accent (acc on the ground,
     accInk on a card) for the hero, one secondary (sec / secInk), semantic red and green. ramp = the only colours a drawn
     illustration may use (neutrals, dark to light). No glow, no ghost ink, no halftone, no tape, no torn edges. */
  const LOOKS = {
    a: { name: 'Quiet night', ground: '#0B1324', paper: '#F4F6FA', ink: '#0F1A2E', ink2: '#4A5872', line: '#D6DDE8', txt: '#EEF2F8', txt2: '#AEB9CC',
      acc: '#F5A524', accInk: '#A65800', sec: '#8DB8FF', secInk: '#1F4FB0', red: '#FF7B72', redInk: '#B42318', green: '#5BD68A', greenInk: '#14733A',
      ramp: ['#0D1628', '#16223A', '#22314F', '#34466A', '#56688C', '#8796B2', '#BCC6D8', '#E3E8F0'], rx: 18, num: .78, stampK: .62, onAcc: '#0F1A2E' },
    b: { name: 'Ink and paper', ground: '#161514', paper: '#F3EFE6', ink: '#151412', ink2: '#57524A', line: '#151412', txt: '#F3EFE6', txt2: '#BDB6A8',
      acc: '#F0484B', accInk: '#C1121F', sec: '#9DB8D6', secInk: '#2C4F7C', red: '#F0484B', redInk: '#C1121F', green: '#86C98B', greenInk: '#2F6B3A',
      ramp: ['#151412', '#24221F', '#36332E', '#4D4942', '#6E6960', '#9A948A', '#C9C3B7', '#EAE5DA'], rx: 4, num: .92, numDy: -.14, stampK: .62, onAcc: '#151412' },
    c: { name: 'Studio glass', ground: '#07080B', paper: '#15171D', ink: '#F2F4F8', ink2: '#A3AAB8', line: '#2C313C', txt: '#F2F4F8', txt2: '#A3AAB8',
      acc: '#C5F82A', accInk: '#C5F82A', sec: '#8EA6FF', secInk: '#8EA6FF', red: '#FF6B6B', redInk: '#FF7A7A', green: '#3DDC84', greenInk: '#3DDC84',
      ramp: ['#101218', '#1A1D25', '#262A35', '#363C4A', '#4E5566', '#717A8E', '#A2AABA', '#D3D8E2'], rx: 14, num: .9, stampK: .6, onAcc: '#0B0D10' },
    /* d "Studio night": his pick 2026-12-14 ("A and C but more on C"). C's dark cards, 1 px border, lime, KoHo + mono, on A's
       navy-black ground; the slide's one takeaway card (flyer/card { hero: true }) is A's light card, so it reads first. */
    d: { name: 'Studio night', ground: '#080D18', paper: '#141B29', ink: '#F2F4F8', ink2: '#A7B0C2', line: '#2A3446', txt: '#F2F4F8', txt2: '#A7B0C2',
      acc: '#C5F82A', accInk: '#C5F82A', sec: '#8EB4FF', secInk: '#8EB4FF', red: '#FF6B6B', redInk: '#FF7A7A', green: '#3DDC84', greenInk: '#3DDC84',
      ramp: ['#0E1422', '#172034', '#222D45', '#33405C', '#4D5B78', '#717F9A', '#A3AEC2', '#D4DAE5'], rx: 14, num: .9, stampK: .6, onAcc: '#0B0D10',
      hero: { paper: '#F4F6FA', ink: '#0F1A2E', ink2: '#4A5872', line: '#D6DDE8', accInk: '#1F4FB0', secInk: '#1F4FB0', redInk: '#B42318', greenInk: '#14733A' } },
  };
  // --var look=x wins; else the project's own pick (PROJECT.look)
  const LOOK0 = String((window.VARS && window.VARS.look) || (window.PROJECT && window.PROJECT.look) || '').toLowerCase();
  const LOOK = LOOKS[LOOK0] ? LOOK0 : null;
  const LK = LOOK ? LOOKS[LOOK] : null;
  let MK_CARD = null;   // the look's card painter (set in the look block below)
  // hex helpers for the illustration repaint
  const hx = h => { h = String(h).replace('#', ''); if (h.length === 3) h = h.split('').map(c => c + c).join(''); return [0, 2, 4].map(i => parseInt(h.slice(i, i + 2), 16)); };
  const toHex = a => '#' + a.map(v => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('').toUpperCase();
  const mix = (a, b, k) => { const A = hx(a), B = hx(b); return toHex(A.map((v, i) => v + (B[i] - v) * k)); };
  const hsl = h => { const [r, g2, b] = hx(h).map(v => v / 255), mx = Math.max(r, g2, b), mn = Math.min(r, g2, b), l = (mx + mn) / 2, d = mx - mn;
    if (!d) return [0, 0, l]; const s = d / (1 - Math.abs(2 * l - 1)); let H;
    if (mx === r) H = ((g2 - b) / d) % 6; else if (mx === g2) H = (b - r) / d + 2; else H = (r - g2) / d + 4; return [(H * 60 + 360) % 360, s, l]; };
  const rampAt = l => { const R = LK.ramp, x = Math.max(0, Math.min(1, l)) * (R.length - 1), i = Math.min(R.length - 2, Math.floor(x)); return mix(R[i], R[i + 1], x - i); };
  if (LK) {
    // the old roles, re-pointed: pink/neon/blue data ink -> the one accent; teal/violet -> the secondary; lamp/orange -> neutral
    Object.assign(C, { night: LK.ground, ink: LK.ink, cream: LK.paper, paper: LK.paper, lamp: LK.ramp[6], teal: LK.sec, neon: LK.acc, pink: LK.acc,
      blue: LK.sec, green: LK.green, red: LK.red, violet: LK.sec, orange: LK.txt2, dark: LK.paper, board: LK.paper, wall: LK.ramp[2], brass: LK.ramp[5] });
    Object.assign(TONE, { p: LK.acc, t: LK.sec, l: LK.acc, a: LK.acc, g: LK.green, r: LK.red, b: LK.sec, v: LK.sec, o: LK.txt2, c: LK.paper, k: LK.ink });
    Object.assign(INK, { p: LK.accInk, t: LK.secInk, l: LK.accInk, a: LK.accInk, g: LK.greenInk, r: LK.redInk, b: LK.secInk, v: LK.secInk, o: LK.ink2, c: LK.ink, k: LK.ink });
    Object.assign(RISO, { p: LK.accInk, b: LK.secInk, r: LK.redInk, g: LK.greenInk, l: LK.accInk, t: LK.secInk });
  }
  /* MK.paint(hex): a drawn illustration's colour in the look (identity with no look). Known market roles map by name; any
     other colour becomes a neutral of the look's ramp at its own lightness, pinks lean to the accent and teals/mints to the
     secondary, so a drawing keeps its shading but uses the palette only. MK.repaint(svg) does it to every #hex and the two
     market rgba inks in a string: wrap DRAWINGS with it, never a UI mockup (a real app keeps its real colours). */
  const ROLE = LK ? { '#FF5C8A': LK.acc, '#FF4F9A': LK.acc, '#FF7AA0': LK.acc, '#B3104A': LK.accInk, '#F7D3E3': mix(LK.paper, LK.accInk, .14),
    '#3D7BFF': LK.sec, '#1F4FBF': LK.secInk, '#8FB2FF': LK.sec, '#3FE0D0': LK.sec, '#0B6B63': LK.secInk, '#FFB547': LK.acc, '#8A4B00': LK.accInk,
    '#F6EBD2': LK.paper, '#F2EEE6': LK.paper, '#17161A': LK.ink, '#45414E': LK.ink2, '#F2544B': LK.redInk, '#FF6B6B': LK.red, '#B3261E': LK.redInk,
    '#46E39A': LK.green, '#14713C': LK.greenInk, '#2DBE7A': LK.green } : {};
  const paint = h => { if (!LK) return h; const k = String(h).toUpperCase(); if (ROLE[k]) return ROLE[k];
    const [H, s, l] = hsl(k), n = rampAt(l);
    if (s < .3) return n;
    if (H >= 10 && H < 45 && s < .8 && l > .3 && l < .85) return rampAt(.58 + (l - .3) * .45);   // skin: a light neutral, faces never go dark
    if (H >= 320 || H < 8) return mix(n, LK.acc, l > .82 ? .25 : .6);
    if (H >= 150 && H < 200) return mix(n, LK.sec, l > .82 ? .3 : .5);
    return n; };
  const inkRgb = LK ? hx(LK.ink).join(',') : '', txtRgb = LK ? hx(LK.txt).join(',') : '';
  const repaint = s => !LK ? s : String(s).replace(/#[0-9A-Fa-f]{6}\b/g, m => paint(m))
    .replace(/rgba\(\s*23\s*,\s*22\s*,\s*26\s*,/g, `rgba(${inkRgb},`).replace(/rgba\(\s*246\s*,\s*235\s*,\s*210\s*,/g, `rgba(${txtRgb},`);
  if (LK && typeof document !== 'undefined') { const st = document.getElementById('stage'); if (st) st.classList.add('mk-look', 'mk-look-' + LOOK); }

  /* ---------- fonts: start loading the two display faces SVG text uses, so no frame falls back ---------- */
  if (typeof document !== 'undefined' && !document.getElementById('mk-fontwarm')) {
    const d = document.createElement('div'); d.id = 'mk-fontwarm'; d.setAttribute('aria-hidden', 'true');
    d.style.cssText = 'position:absolute;left:-9999px;top:0;opacity:0;pointer-events:none';
    d.innerHTML = '<span style="font:400 20px Anton">0+%</span><span style="font:700 20px KoHo">Aa</span>' +
      (LK ? '<span style="font:600 20px Newsreader">Aa0</span><span style="font:700 20px Newsreader">0%</span>' : '');
    (document.body || document.documentElement).appendChild(d);
    if (document.fonts && document.fonts.load) { document.fonts.load('400 40px Anton'); document.fonts.load('700 40px KoHo');
      if (LK) { document.fonts.load('600 40px Newsreader'); document.fonts.load('700 40px Newsreader'); } }
  }

  /* ---------- shared paints (outside the ground: alpha captures hide the ground) ---------- */
  if (typeof document !== 'undefined' && !document.getElementById('mk-defs')) {
    const lg = (id, stops, v = true) => `<linearGradient id="${id}" x1="0" y1="0" x2="${v ? 0 : 1}" y2="${v ? 1 : 0}">${stops.map(([o, c, a]) => `<stop offset="${o}" stop-color="${c}"${a != null ? ` stop-opacity="${a}"` : ''}/>`).join('')}</linearGradient>`;
    const dots = (id, col, r, p, op = 1) => `<pattern id="${id}" width="${p}" height="${p}" patternUnits="userSpaceOnUse"><circle cx="${p / 2}" cy="${p / 2}" r="${r}" fill="${col}" opacity="${op}"/></pattern>`;
    const awn = (id, col) => LK ? `<pattern id="${id}" width="28" height="10" patternUnits="userSpaceOnUse"><rect width="28" height="10" fill="${col}"/></pattern>`   // a look: one flat colour, no stripes
      : `<pattern id="${id}" width="28" height="10" patternUnits="userSpaceOnUse"><rect width="28" height="10" fill="${C.cream}"/><rect width="14" height="10" fill="${col}"/></pattern>`;
    const fade = (id, cx, cy) => `<radialGradient id="${id}g" cx="${cx}" cy="${cy}" r="1"><stop offset="0" stop-color="#fff"/><stop offset=".75" stop-color="#000"/></radialGradient>` +
      `<mask id="${id}" maskContentUnits="objectBoundingBox"><rect width="1" height="1" fill="url(#${id}g)"/></mask>`;
    const d = document.createElement('div'); d.id = 'mk-defs'; d.style.cssText = 'position:absolute;width:0;height:0;overflow:hidden';
    d.innerHTML = '<svg width="0" height="0"><defs>' +
      '<pattern id="mk-rib" width="12" height="12" patternUnits="userSpaceOnUse"><rect width="12" height="12" fill="#8E95A9"/><rect y="9" width="12" height="1" fill="#666C81"/><rect y="10" width="12" height="2" fill="#545A6E"/></pattern>' +
      '<pattern id="mk-ribs" width="4" height="4" patternUnits="userSpaceOnUse"><rect width="4" height="4" fill="#7E8599"/><rect y="3" width="4" height="1" fill="#4E5367"/></pattern>' +
      dots('mk-ht-p', C.pink, 3.2, 14) + dots('mk-ht-b', C.blue, 3.2, 14) + dots('mk-ht-k', C.ink, 2.4, 10, .5) + dots('mk-ht-c', C.cream, 2.2, 12, .5) +
      (LK ? awn('mk-aw-p', LK.acc) + ['t', 'l', 'r', 'b'].map(k => awn('mk-aw-' + k, LK.ramp[4])).join('') +
        `<pattern id="mk-brick" width="48" height="24" patternUnits="userSpaceOnUse"><rect width="48" height="24" fill="${LK.ramp[2]}"/></pattern>` +
        lg('mk-win', [[0, LK.ramp[6]], [1, LK.ramp[6]]]) + lg('mk-door', [[0, LK.ramp[2]], [1, LK.ramp[2]]]) + lg('mk-pave', [[0, LK.ramp[1]], [1, LK.ramp[1]]])
      : awn('mk-aw-p', C.neon) + awn('mk-aw-t', C.teal) + awn('mk-aw-l', C.lamp) + awn('mk-aw-r', '#E8584A') + awn('mk-aw-b', C.blue) +
      '<pattern id="mk-brick" width="48" height="24" patternUnits="userSpaceOnUse"><rect width="48" height="24" fill="#2B2342"/><path d="M0 12H48M0 0H48M24 0V12M0 12V24M48 12V24" stroke="#241D38" stroke-width="2"/></pattern>' +
      lg('mk-win', [[0, '#FFD089'], [1, '#E9902F']]) + lg('mk-door', [[0, '#4A3524'], [1, '#2A1D16']]) + lg('mk-pave', [[0, '#1D2846'], [1, '#0A1022']])) +
      lg('mk-spill', [[0, C.lamp, .32], [1, C.lamp, 0]]) +
      lg('mk-dng', [[0, '#fff'], [1, '#000']]) + '<mask id="mk-m-dn" maskContentUnits="objectBoundingBox"><rect width="1" height="1" fill="url(#mk-dng)"/></mask>' +
      fade('mk-m-tl', 0, 0) + fade('mk-m-tr', 1, 0) + fade('mk-m-bl', 0, 1) + fade('mk-m-br', 1, 1) +
      '</defs></svg>';
    (document.body || document.documentElement).appendChild(d);
  }

  /* =========================== beat attributes =========================== */
  const A = (o, fx) => { let s = '';
    if (o.b != null) s += ` data-b="${o.b}" data-fx="${o.fx || fx || 'rise'}"`;
    if (o.out != null) s += ` data-out="${o.out}"${o.dim != null ? ` data-dim="${o.dim}"` : ''}`;
    if (o.on != null) s += ` data-on="${o.on}"${o.off != null ? ` data-off="${o.off}"` : ''}`;
    if (o.mv != null) s += ` data-mv="${o.mv}" data-dx="${o.dx || 0}" data-dy="${o.dy || 0}"${o.dmv ? ` data-dmv="${o.dmv}"` : ''}`;
    if (o.mv2 != null) s += ` data-mv2="${o.mv2}" data-dx2="${o.dx2 || 0}" data-dy2="${o.dy2 || 0}"${o.d2 ? ` data-d2="${o.d2}"` : ''}`;
    ['pre', 'housing', 'gm', 'origin'].forEach(k => { if (o[k] != null) s += ` data-${k}="${o[k]}"`; });
    if (o.spin != null) s += ` data-mkspin="${o.spin}"`;   // never data-spin: folio reads that as a continuous spin in deg/s
    if (o.sfx) s += ` data-sfx="${o.sfx}"${o.sfxAt != null ? ` data-sfx-at="${o.sfxAt}"` : ''}`;
    if (o.id) s += ` id="${o.id}"`;
    if (o.attr) s += ' ' + o.attr;
    return s; };
  const g = (o, inner, fx) => `<g${A(o || {}, fx)}>${inner}</g>`;
  const ill = o => Object.assign({}, o, { attr: ((o && o.attr) || '') + ' data-ill="1"' });   // a drawn prop: the probe's NEST padding check skips it
  /* a beat shifted by s seconds: 'tw' -> 'tw+0.45', 'tw+0.2' -> 'tw+0.65', 1.5 -> 1.95 */
  const plus = (b, s) => { if (b == null) return undefined; if (typeof b === 'number' || /^-?[\d.]+$/.test(b)) return +(+b + s).toFixed(3);
    const m = /^(.+?)([+-][\d.]+)?$/.exec(String(b)), v = +((m[2] ? +m[2] : 0) + s).toFixed(3); return v ? `${m[1]}${v > 0 ? '+' : ''}${v}` : m[1]; };

  /* =========================== text =========================== */
  // <em> takes the tone colour, <b> bold, inside SVG text
  const rich = (s, em) => String(s).replace(/<em>/g, `<tspan class="em"${em ? ` fill="${em}"` : ''}>`).replace(/<\/em>/g, '</tspan>')
    .replace(/<b>/g, '<tspan font-weight="800">').replace(/<\/b>/g, '</tspan>');
  const t = (x, y, s, o = {}) => { const st = (o.fs ? `font-size:${o.fs}px;` : '') + (o.fill ? `fill:${o.fill};` : '') + (o.w ? `font-weight:${o.w};` : '') + (o.ls != null ? `letter-spacing:${o.ls};` : '');
    return `<text class="${o.cls || 'mk-lab'}" x="${f1(x)}" y="${f1(y)}" text-anchor="${o.a || 'middle'}"${st ? ` style="${st}"` : ''}>${rich(s, o.em)}</text>`; };
  const plain = s => String(s).replace(/<[^>]+>/g, '').replace(/&[a-z]+;/g, 'x');
  const textW = (s, fs, k = .56) => plain(s).length * fs * k;

  /* =========================== glyphs =========================== */
  const ICONS = {
    check: 'M5 12.5l4.5 4.5L19 7.5', x: 'M6 6l12 12M18 6L6 18', user: 'M12 4a4 4 0 1 0 .01 0M4 21c1-4 4-6 8-6s7 2 8 6',
    users: 'M9 5a3.5 3.5 0 1 0 .01 0M2.5 20c.8-3.5 3.3-5.5 6.5-5.5s5.7 2 6.5 5.5M16 5.2a3.2 3.2 0 0 1 0 6.3M18 14.8c2 .7 3.2 2.5 3.6 5.2',
    phone: 'M8 2h8a2 2 0 0 1 2 2v16a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2zM11 18h2', mail: 'M3 6h18v12H3zM3 7l9 7 9-7',
    play: 'M8 5.5v13l11-6.5z', heart: 'M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z', chat: 'M4 5h16v11H9l-5 4z',
    cam: 'M3 7h4l2-2.5h6L17 7h4v12H3zM12 10a3.5 3.5 0 1 0 .01 0', code: 'M8.5 7L3.5 12l5 5M15.5 7l5 5-5 5', money: 'M3 7h18v10H3zM12 9.5a2.5 2.5 0 1 0 .01 0M6 12h.01M18 12h.01',
    cart: 'M3 4h3l2.4 10.5h10L21 7H7M9.5 19.5h.01M17 19.5h.01', star: 'M12 3.5l2.6 5.4 5.9.8-4.3 4.1 1 5.8L12 16.9 6.8 19.6l1-5.8-4.3-4.1 5.9-.8z',
    eye: 'M2.5 12s3.5-6.5 9.5-6.5 9.5 6.5 9.5 6.5-3.5 6.5-9.5 6.5S2.5 12 2.5 12zM12 9a3 3 0 1 0 .01 0', door: 'M6 3h12v18H6zM14.5 12h.01M3 21h18',
    book: 'M4 5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2zM8 7h7', bolt: 'M13 2L5 13.5h6L10 22l8-11.5h-6z', q: 'M9 9a3 3 0 1 1 4.5 2.6c-1 .6-1.5 1.2-1.5 2.4M12 18h.01',
  };
  const icon = (n, x, y, s = 24, col = C.ink, sw = 2.2) => `<g transform="translate(${f1(x - s / 2)} ${f1(y - s / 2)}) scale(${(s / 24).toFixed(4)})"><path d="${ICONS[n] || ICONS.q}" fill="none" stroke="${col}" stroke-width="${sw}" stroke-linecap="round" stroke-linejoin="round"/></g>`;

  /* =========================== logos and avatars =========================== */
  const BRAND = { youtube: '#FF0000', x: '#000000', tiktok: '#000000', linkedin: '#0A66C2', github: '#181717', stackoverflow: '#F58025',
    indeed: '#003A9B', newyorktimes: '#000000', instagram: '#E4405F', facebook: '#0866FF', braandly: '#1266F1' };
  const lgName = h => String(h).replace(/[?#].*$/, '').split('/').pop().replace(/\.(svg|png|jpg)$/, '');
  const isMark = h => /\/logos\/brands\//.test(h);
  const RIM = 'rgba(246,235,210,.45)';
  let logo = (cx, cy, r, href, o = {}) => {
    if (!isMark(href)) return `<g class="mk-ic"><circle cx="${f1(cx)}" cy="${f1(cy)}" r="${f1(r)}" fill="${o.bg || C.paper}" stroke="${o.rim || C.ink}" stroke-width="${f1(Math.max(1.5, r / 16))}"/>` +
      `<image href="${href}" x="${f1(cx - r * .7)}" y="${f1(cy - r * .7)}" width="${f1(r * 1.4)}" height="${f1(r * 1.4)}" preserveAspectRatio="xMidYMid meet"/></g>`;
    const s = r * 1.15;
    return `<g class="mk-ic"><circle cx="${f1(cx)}" cy="${f1(cy)}" r="${f1(r)}" fill="${o.bg || BRAND[lgName(href)] || '#0B0F14'}" stroke="${RIM}" stroke-width="${f1(Math.max(1.5, r / 14))}"/>` +
      `<image href="${href}" x="${f1(cx - s / 2)}" y="${f1(cy - s / 2)}" width="${f1(s)}" height="${f1(s)}" style="filter:brightness(0) invert(1)"/></g>`; };
  const logoHtml = (href, px = 52) => { const box = `display:inline-grid;place-items:center;flex:none;width:${px}px;height:${px}px;border-radius:50%;overflow:hidden;vertical-align:middle;`;
    if (!isMark(href)) return `<span class="mk-lg" style="${box}background:${C.paper};box-shadow:inset 0 0 0 2px ${C.ink}"><img src="${href}" alt="" style="width:70%;height:70%;object-fit:contain;display:block"></span>`;
    return `<span class="mk-lg" style="${box}background:${BRAND[lgName(href)] || '#0B0F14'};box-shadow:inset 0 0 0 2px ${RIM}"><img src="${href}" alt="" style="width:58%;height:58%;display:block;filter:brightness(0) invert(1)"></span>`; };
  let CLIP = 0;
  let avatar = (cx, cy, r, href, o = {}) => { const id = 'mkav' + (++CLIP);
    return `<g class="mk-ic"><clipPath id="${id}"><circle cx="${f1(cx)}" cy="${f1(cy)}" r="${f1(r - 3)}"/></clipPath>` +
      `<circle cx="${f1(cx)}" cy="${f1(cy)}" r="${f1(r)}" fill="${o.bg || C.paper}" stroke="${o.rim || C.ink}" stroke-width="3"/>` +
      `<image href="${href}" x="${f1(cx - r + 3)}" y="${f1(cy - r + 3)}" width="${f1(2 * r - 6)}" height="${f1(2 * r - 6)}" preserveAspectRatio="xMidYMid slice" clip-path="url(#${id})"/></g>`; };

  /* =========================== B: scenes =========================== */
  let awning = (x, y, w, h, o = {}) => { const tn = o.tone || 'p', col = { p: C.neon, t: C.teal, l: C.lamp, r: '#E8584A', b: C.blue }[tn] || C.neon;
    const n = Math.max(2, Math.round(w / 28)), sw = w / n, r = sw / 2;
    let sc = ''; for (let k = 0; k < n; k++) sc += `<path d="M${f1(x + k * sw)} ${f1(y + h)}a${f1(r)} ${f1(r * .8)} 0 0 0 ${f1(sw)} 0Z" fill="${k % 2 ? C.cream : col}"/>`;
    return g(o, `<rect x="${f1(x)}" y="${f1(y)}" width="${f1(w)}" height="${f1(h)}" fill="url(#mk-aw-${tn})"/>${sc}<rect x="${f1(x)}" y="${f1(y)}" width="${f1(w)}" height="5" fill="#2B2D40" opacity=".6"/>`, 'fade'); };
  let litWindow = (x, y, w, h, o = {}) => { const sd = o.seed || 1, rows = Math.max(1, Math.floor((h - 20) / 40));
    let goods = ''; for (let s = 0; s < rows; s++) { let gx = x + 10; for (let k = 0; gx < x + w - 24; k++) { const gw = 16 + Math.floor(HS(sd * 9 + s * 5 + k) * 14), gh = 14 + Math.floor(HS(sd * 7 + s * 3 + k) * 16);
      if (o.goods !== false) goods += `<rect x="${f1(gx)}" y="${f1(y + 16 + (s + 1) * 40 - 8 - gh)}" width="${gw}" height="${gh}" rx="3" fill="${[C.teal, C.neon, '#2A2346', '#6A4BC4', C.cream][(s + k + sd) % 5]}" opacity=".92"/>`;
      gx += gw + 8; }
      goods += `<rect x="${f1(x + 6)}" y="${f1(y + 16 + (s + 1) * 40 - 8)}" width="${f1(w - 12)}" height="4" fill="#6B4320"/>`; }
    return g(ill(o), `<rect x="${f1(x)}" y="${f1(y)}" width="${f1(w)}" height="${f1(h)}" fill="url(#mk-win)" stroke="#1B1A2E" stroke-width="6"/>${goods}`, 'fade'); };
  let door = (x, y, w, h, o = {}) => { const st = o.state || 'empty';
    let s = `<rect x="${f1(x - 8)}" y="${f1(y - 8)}" width="${f1(w + 16)}" height="${f1(h + 8)}" fill="#1B1A2E"/>`;
    if (st === 'open') s += `<rect x="${f1(x)}" y="${f1(y)}" width="${f1(w)}" height="${f1(h)}" fill="#FFD9A0"/><rect x="${f1(x)}" y="${f1(y + h - 24)}" width="${f1(w)}" height="24" fill="#E9A24A"/>`;
    else s += `<rect x="${f1(x)}" y="${f1(y)}" width="${f1(w)}" height="${f1(h)}" fill="${st === 'shut' ? 'url(#mk-door)' : '#0B0A12'}"/>`;
    const lab = o.label != null ? o.label : st === 'open' ? 'Open' : '';
    if (lab) { const lw = Math.max(64, textW(lab, 20, .6) + 22); s += `<rect x="${f1(x + w / 2 - lw / 2)}" y="${f1(y + 16)}" width="${f1(lw)}" height="32" rx="4" fill="${C.cream}"/>` + t(x + w / 2, y + 39, lab, { cls: 'mk-ink', fs: 20 }); }
    return g(ill(o), s, 'fade'); };
  let neonSign = (x, y, text, o = {}) => { const fs = o.fs || 40, col = TONE[o.tone || 'p'], lines = String(text).split('|'), lh = fs * 1.12;
    const w = o.w || Math.max(...lines.map(l => textW(l, fs, .5))) + fs * 1.1, h = lines.length * lh + fs * .55;
    const y0 = y - h / 2 + fs * .28 + fs * .82;
    const tx = (cls, extra) => lines.map((l, i) => `<text class="mk-sign ${cls}" x="${f1(x)}" y="${f1(y0 + i * lh)}" text-anchor="middle" style="font-size:${fs}px;${extra}">${esc(plain(l))}</text>`).join('');
    const board = o.board === false ? '' : `<rect x="${f1(x - w / 2)}" y="${f1(y - h / 2)}" width="${f1(w)}" height="${f1(h)}" rx="8" fill="${C.board}" stroke="#3B2F5C" stroke-width="4"/>`;
    return g(ill(o), board + `<g class="mk-glow">${tx('', `fill:none;stroke:${col};stroke-width:${f1(fs * .28)};stroke-opacity:.22;stroke-linejoin:round`)}</g>` +
      tx('', `fill:#FFF1F5;stroke:${col};stroke-width:${f1(Math.max(2, fs * .06))};paint-order:stroke`), 'neon'); };
  let signBox = (x, y, w, h, text, o = {}) => { const fs = o.fs || 34, lines = String(text).split('|'), lh = fs * 1.12, sub = o.sub ? 26 : 0;
    const y0 = y + 10 + (h - 10 - lines.length * lh - sub) / 2 + fs * .91;
    const hang = o.hang ? `<rect x="${f1(x + 10)}" y="${f1(y - 30)}" width="${f1(w - 20)}" height="5" rx="3" fill="${C.brass}"/><path d="M${f1(x + 28)} ${f1(y - 25)}V${f1(y)}M${f1(x + w - 28)} ${f1(y - 25)}V${f1(y)}" stroke="${C.brass}" stroke-width="3" stroke-dasharray="4 3"/>` : '';
    return (hang ? g({ b: o.b, fx: 'fade', out: o.out }, hang) : '') + g(ill(o), `<rect x="${f1(x)}" y="${f1(y + 6)}" width="${f1(w)}" height="${f1(h)}" rx="6" fill="#CDBF9E"/>` +
      `<rect x="${f1(x)}" y="${f1(y)}" width="${f1(w)}" height="${f1(h)}" rx="6" fill="${C.cream}"/><rect x="${f1(x)}" y="${f1(y)}" width="${f1(w)}" height="10" rx="3" fill="#2B2D40"/>` +
      lines.map((l, i) => t(x + w / 2, y0 + i * lh, l, { cls: 'mk-sign mk-on-paper', fs, em: INK[o.tone || 'p'] })).join('') +
      (o.sub ? t(x + w / 2, y0 + (lines.length - 1) * lh + 30, o.sub, { cls: 'mk-ink', fs: 20, w: 600 }) : ''), 'shutter'); };
  let shopfront = (x, y, w, h, o = {}) => { const sh = h * .2, ah = h * .14, fy = y + sh + ah, fh = h - sh - ah, sd = o.seed || 1;
    const wall = o.wall || ['#2A2346', '#22304F', '#33284A', '#1E2B44'][sd % 4];
    const ww = w * .5, dw = w * .26, wx = x + w * .07, dx = x + w * .67, wy = fy + fh * .14, wh = fh * .72, dy = fy + fh * .12;
    const sign = o.neon ? neonSign(x + w / 2, y + sh / 2, o.neon, { fs: Math.min(sh * .52, (w - 30) / (plain(o.neon).length * .5 + 1)), tone: o.signTone || 'p', w: w - 16, b: o.signOn }) :
      o.sign ? signBox(x + 8, y + 6, w - 16, sh - 12, o.sign, { fs: Math.min(sh * .46, (w - 40) / (plain(o.sign).length * .52)), fx: o.signOn != null ? 'neon' : undefined, b: o.signOn }) : '';
    const front = litWindow(wx, wy, ww, wh, { seed: sd, goods: o.goods }) + door(dx, dy, dw, fh - fh * .12, { state: o.door || 'shut', label: o.doorLabel });
    const shut = o.open === false ? front : g({ b: o.open != null ? o.open : plus(o.b, .25), fx: 'shutter', pre: 'all', housing: 0 }, front);
    const spill = o.door === 'open' ? `<polygon points="${f1(dx)},${f1(y + h)} ${f1(dx + dw)},${f1(y + h)} ${f1(dx + dw + 40)},${f1(y + h + 60)} ${f1(dx - 40)},${f1(y + h + 60)}" fill="url(#mk-spill)"/>` : '';
    return g(ill(o), `<rect x="${f1(x)}" y="${f1(y)}" width="${f1(w)}" height="${f1(h)}" fill="${wall}"/><rect x="${f1(x)}" y="${f1(fy)}" width="${f1(w)}" height="${f1(fh)}" fill="url(#mk-brick)" opacity=".55"/>` +
      `<rect x="${f1(x)}" y="${f1(y)}" width="${f1(w)}" height="${f1(sh)}" fill="#1A1530"/>` + sign + awning(x, y + sh, w, ah, { tone: o.awn || 'p' }) + shut + spill, 'rise'); };
  let terrace = (x, y, n, o = {}) => { const cols = o.cols || n, P = o.pitch || 44, s = o.s || 1, RH = o.rowH || 72, from = o.from || 0;
    const beat = i => o.beats ? o.beats(i) : plus(o.b, +(i * (o.st != null ? o.st : .02)).toFixed(3));
    const WALLS = ['#2A2346', '#22304F', '#33284A', '#1E2B44', '#2D2A3F'], AW = ['p', 't', 'l', 'r'];
    let out = '';
    for (let i = 0; i < n; i++) { const k = i + from, px = x + (k % cols) * P, py = y + Math.floor(k / cols) * RH, sd = HS(k + 3);
      const wall = WALLS[Math.floor(HS(k) * WALLS.length)], aw = AW[Math.floor(HS(k + 300) * 4)], neon = HS(k + 900);
      const sign = neon < .22 ? `<rect x="5" y="3" width="30" height="4" rx="2" fill="${neon < .11 ? C.teal : C.neon}"/>` : `<rect x="2" y="1" width="36" height="8" rx="1" fill="#D9CBA8"/><rect x="7" y="4" width="${12 + Math.floor(HS(k + 50) * 14)}" height="2" fill="#4A4258"/>`;
      const ghost = o.ghost ? `<rect x="${f1(px + .5)}" y="${f1(py + .5)}" width="${f1(40 * s - 1)}" height="${f1(58 * s - 1)}" rx="2" fill="none" stroke="#33446F" stroke-width="1.5" stroke-dasharray="4 4"/>` : '';
      const b = beat(i);
      const win = `<rect x="3" y="24" width="20" height="25" fill="${C.lamp}" opacity="${(.55 + .4 * sd).toFixed(2)}"/><rect x="26" y="27" width="11" height="31" fill="#120F22"/>`;
      out += ghost + `<g${A({ b, fx: 'slap', spin: 0 })}><g transform="translate(${f1(px)} ${f1(py)}) scale(${s})"><rect width="40" height="58" fill="${wall}"/>${sign}` +
        `<rect y="10" width="40" height="9" fill="url(#mk-aw-${aw})"/><g${A({ b: plus(b, .1), fx: 'shutter', pre: .2, housing: 0 })}>${win}</g></g></g>`; }
    return `<g data-ill="1">${out}</g>`; };
  let walker = (x, y, s = 1, o = {}) => { const k = s * 64 / 64, ink = o.tone || '#070915', rim = o.rim || '#3A4A80';
    const body = `<g transform="translate(${f1(x)} ${f1(y)}) scale(${k})" fill="${ink}" stroke="${rim}" stroke-width="1.5">` +
      `<circle cx="0" cy="-55" r="8"/><path d="M-9 -44Q0 -49 9 -44L8 -20L-8 -20Z"/>` +
      `<g><line class="mk-leg-l" x1="-3" y1="-21" x2="-4" y2="0" stroke-width="6" stroke-linecap="round" stroke="${ink}"/></g>` +
      `<g><line class="mk-leg-r" x1="3" y1="-21" x2="4" y2="0" stroke-width="6" stroke-linecap="round" stroke="${ink}"/></g></g>`;
    if (!o.walk) return g(o, body, 'fade');
    const w = o.walk;
    return g(o, `<g data-walk="1" data-x0="${w.x0}" data-x1="${w.x1}" data-v="${w.v || 40}" data-ph="${w.ph || 0}" data-wx="${x}">${body}</g>`, 'fade'); };
  let street = (x, y, w, h, o = {}) => { const refl = (o.refl || []).map(([rx, rw, tn]) => `<rect x="${f1(rx)}" y="${f1(y + 6)}" width="${f1(rw)}" height="${f1(h - 10)}" fill="${TONE[tn || 'l']}" opacity=".2" mask="url(#mk-m-dn)"/>`).join('');
    let joints = ''; for (let jx = x + 30; jx < x + w - 20; jx += 70) joints += `<rect x="${f1(jx)}" y="${f1(y + h * .55)}" width="28" height="3" fill="#2A385E"/>`;
    return g(ill(o), `<rect x="${f1(x)}" y="${f1(y)}" width="${f1(w)}" height="${f1(h)}" fill="url(#mk-pave)"/><rect x="${f1(x)}" y="${f1(y)}" width="${f1(w)}" height="3" fill="#3C4D7C"/>` + refl + joints, 'fade'); };
  let lanterns = (x1, x2, y, o = {}) => { const n = o.n || 6, sag = o.sag || 40, col = TONE[o.tone || 'l'];
    const yAt = x => y + sag * (1 - Math.pow((2 * (x - x1) / (x2 - x1)) - 1, 2));
    let s = `<path d="M${f1(x1)} ${f1(y)}Q${f1((x1 + x2) / 2)} ${f1(y + sag * 2)} ${f1(x2)} ${f1(y)}" fill="none" stroke="#0A0E20" stroke-width="3"/>`;
    for (let i = 0; i < n; i++) { const lx = x1 + (i + .5) * (x2 - x1) / n, ly = yAt(lx);
      s += `<circle cx="${f1(lx)}" cy="${f1(ly + 12)}" r="20" fill="${col}" opacity=".18"/><rect x="${f1(lx - 7)}" y="${f1(ly + 2)}" width="14" height="18" rx="6" fill="${col}"/>`; }
    return g(ill(o), s, 'fade'); };

  /* =========================== D: data (riso) =========================== */
  // a torn edge along a side: a jagged polyline between two points, seeded
  const jag = (x1, y1, x2, y2, sd, amp = 4, step = 14) => { const L = Math.hypot(x2 - x1, y2 - y1), n = Math.max(2, Math.round(L / step)), nx = -(y2 - y1) / L, ny = (x2 - x1) / L, p = [];
    for (let i = 1; i <= n; i++) { const f = i / n, a = i === n ? 0 : (HS(sd * 13 + i) - .5) * 2 * amp; p.push(`${f1(x1 + (x2 - x1) * f + nx * a)} ${f1(y1 + (y2 - y1) * f + ny * a)}`); }
    return 'L' + p.join('L'); };
  const paperPath = (w, h, torn, sd) => { const T = /t/.test(torn), B = /b/.test(torn);
    return `M0 0${T ? jag(0, 0, w, 0, sd) : `L${w} 0`}L${w} ${h}${B ? jag(w, h, 0, h, sd + 7) : `L0 ${h}`}Z`; };
  const PAPER = { cream: [C.paper, C.ink], dark: [C.dark, C.cream], pink: [C.pink, C.ink], blue: [C.blue, '#FFFFFF'] };
  const tapeAt = (pos, w, h) => ({ tl: [-18, 8, 84, -28], tr: [w - 66, -14, 84, 28], t: [w / 2 - 60, -14, 120, -3], bl: [-20, h - 6, 84, -24], br: [w - 64, h + 8, 84, -20] }[pos]);
  let tape = (x, y, w, rot = 0, o = {}) => `<g transform="translate(${f1(x)} ${f1(y)}) rotate(${rot})"><rect class="mk-tape" x="0" y="-14" width="${f1(w)}" height="28" fill="rgba(236,232,222,.68)" stroke="rgba(255,255,255,.3)" stroke-width="1"/></g>`;
  let halftone = (x, y, w, h, o = {}) => { const fd = o.fade || 'br';
    return `<rect x="${f1(x)}" y="${f1(y)}" width="${f1(w)}" height="${f1(h)}" fill="url(#mk-ht-${o.tone || 'p'})" opacity="${o.op != null ? o.op : .55}"${fd !== 'none' ? ` mask="url(#mk-m-${fd})"` : ''}/>`; };
  let SEED = 0;
  let flyer = (x, y, w, h, o = {}) => { const sd = o.seed || (++SEED), [bg] = PAPER[o.paper || 'cream'] || PAPER.cream, torn = o.torn || 'b';
    const ink2 = o.ink2 === false ? '' : `<path d="${paperPath(w, h, torn === 'none' ? '' : torn, sd)}" transform="translate(6 5)" fill="${RISO[o.ink2 || 'p']}" opacity=".85"/>`;
    const ht = o.ht ? (() => { const hw = o.ht.w || w * .45, hh = o.ht.h || h * .45, at = o.ht.at || 'br';
      const hx = /r/.test(at) ? w - hw : 0, hy = /b/.test(at) ? h - hh : 0; return halftone(hx, hy, hw, hh, { tone: o.ht.tone || (o.paper === 'dark' ? 'c' : 'k'), fade: at, op: o.ht.op }); })() : '';
    const tapes = (o.tape || ['t']).map(p => { const a = tapeAt(p, w, h); return a ? tape(a[0], a[1], a[2], a[3]) : ''; }).join('');
    const inner = `<g transform="translate(${f1(x)} ${f1(y)})${o.rot ? ` rotate(${o.rot} ${f1(w / 2)} ${f1(h / 2)})` : ''}">` + ink2 +
      `<path d="${paperPath(w, h, torn === 'none' ? '' : torn, sd)}" fill="${bg}"/>` + ht + (o.inner || '') + tapes + '</g>';
    return g(Object.assign({ spin: o.spin }, ill(o)), inner, 'slap'); };
  let bigNum = (x, y, text, o = {}) => { const fs = o.fs || 150, tn = o.tone || 'p', col = o.fill || RISO[tn] || TONE[tn], gc = RISO[o.ink2 || other(tn)];
    const ct = o.ct ? ` data-ct="${o.ct.b || o.b}" data-from="${o.ct.from || 0}" data-to="${o.ct.to}" data-d="${o.ct.d || 1.1}"${o.ct.dec ? ` data-dec="${o.ct.dec}"` : ''}${o.ct.pre ? ` data-pre="${o.ct.pre}"` : ''}${o.ct.suf ? ` data-suf="${esc(o.ct.suf)}"` : ''}` : '';
    const txt = (fill, dx, dy, cls) => `<text class="mk-num${cls}" x="${f1(x + dx)}" y="${f1(y + dy)}" text-anchor="${o.a || 'start'}" style="font-size:${fs}px;fill:${fill}"${ct}>${esc(text)}</text>`;
    return g(ill(Object.assign({ gm: o.gm }, o)), `<g class="mk-ghost">${txt(gc, fs * .03, -fs * .022, '')}</g>` + txt(col, 0, 0, ''), 'stamp'); };
  let stamp = (x, y, text, o = {}) => { const fs = o.fs || 44, tn = o.tone || 'r', col = tn === 'r' ? '#F2544B' : RISO[tn] || TONE[tn], lines = String(text).split('|');
    const w = o.w || Math.max(...lines.map(l => textW(l, fs, .46))) + fs * 1.2, lh = fs * 1.04, h = o.h || lines.length * lh + fs * .66;   // one <text>, one <tspan> per line: a tilted stamp never reads as two overlapping labels
    const body = (dx, dy, c) => `<g transform="translate(${f1(x + dx)} ${f1(y + dy)}) rotate(${o.rot != null ? o.rot : -8})">` +
      `<rect x="${f1(-w / 2)}" y="${f1(-h / 2)}" width="${f1(w)}" height="${f1(h)}" rx="10" fill="${o.bg || 'rgba(23,22,26,.88)'}" stroke="${c}" stroke-width="5"/>` +
      `<rect x="${f1(-w / 2 + 8)}" y="${f1(-h / 2 + 8)}" width="${f1(w - 16)}" height="${f1(h - 16)}" rx="6" fill="none" stroke="${c}" stroke-width="2"/>` +
      `<text class="mk-num" x="0" y="${f1(-h / 2 + fs * .28 + fs * .86)}" text-anchor="middle" style="font-size:${fs}px;fill:${c};letter-spacing:.02em">` +
        lines.map((l, i) => `<tspan x="0"${i ? ` dy="${f1(lh)}"` : ''}>${esc(plain(l).toUpperCase())}</tspan>`).join('') + '</text>' + '</g>';
    const oo = Object.assign({}, o); if (tn === 'r' && o.sfx !== false && !o.sfx) oo.sfx = 'err'; if (o.sfx === false) delete oo.sfx;
    return g(ill(oo), `<g class="mk-ghost">${body(2, -2, RISO[other(tn === 'b' ? 'b' : 'p')])}</g>` + body(0, 0, col), 'stamp'); };
  const statCard = (x, y, w, h, o = {}) => { const tn = o.tone || 'p', paper = o.paper || 'cream', ink = PAPER[paper][1], lab = String(o.label || '').split('|');
    const nb = o.numB != null ? o.numB : plus(o.b, .3), fs = o.fs || Math.min(120, h * .42);
    const num = o.num != null || o.ct ? bigNum(28, 26 + fs * .86, o.num != null ? o.num : (o.ct.pre || '') + (o.ct.from || 0) + (o.ct.suf || ''), { fs, tone: tn, b: nb, ct: o.ct ? Object.assign({ b: nb }, o.ct) : null }) : '';
    const ly = 26 + fs * .86 + fs * .26 + 34;
    const inner = num + lab.map((l, i) => t(30, ly + i * 34, l, { cls: paper === 'cream' ? 'mk-ink' : 'mk-lab', a: 'start', fs: 28, em: paper === 'cream' ? INK[tn] : TONE[tn] })).join('') +
      (o.src ? t(30, h - 24, o.src, { cls: paper === 'cream' ? 'mk-srci' : 'mk-src', a: 'start', fs: 18 }) : '') + (o.logo ? logo(w - 46, 46, 28, o.logo) : '') + (o.extra || '');
    if (o.dashed) return g(ill(o), `<g transform="translate(${f1(x)} ${f1(y)})${o.rot ? ` rotate(${o.rot} ${f1(w / 2)} ${f1(h / 2)})` : ''}"><rect x="2" y="2" width="${f1(w - 4)}" height="${f1(h - 4)}" rx="6" fill="rgba(23,22,26,.6)" stroke="${C.cream}" stroke-width="3" stroke-dasharray="14 10"/>${o.inner || inner.replace(/mk-ink/g, 'mk-lab').replace(/mk-srci/g, 'mk-src')}</g>`, 'slap');
    return flyer(x, y, w, h, Object.assign({}, o, { inner: (o.inner || '') + inner, ink2: o.ink2 != null ? o.ink2 : other(tn), ht: o.ht !== undefined ? o.ht : { at: 'br', tone: paper === 'cream' ? 'k' : 'c', w: w * .4, h: h * .5, op: .35 } })); };
  const personCard = (x, y, w, h, o = {}) => { const ih = o.imgH || w - 40, id = 'mkpc' + (++CLIP);
    const inner = `<clipPath id="${id}"><rect x="20" y="20" width="${f1(w - 40)}" height="${f1(ih)}" rx="6"/></clipPath>` +
      (o.img ? `<image href="${o.img}" x="20" y="20" width="${f1(w - 40)}" height="${f1(ih)}" preserveAspectRatio="xMidYMid slice" clip-path="url(#${id})"/>` : '') +
      `<rect x="20" y="20" width="${f1(w - 40)}" height="${f1(ih)}" rx="6" fill="none" stroke="${C.ink}" stroke-width="3"/>` +
      t(24, ih + 62, o.name || '', { cls: 'mk-sign mk-on-paper', a: 'start', fs: 34 }) + (o.role ? t(24, ih + 94, o.role, { cls: 'mk-ink', a: 'start', fs: 20, w: 600 }) : '') +
      (o.tag ? pill(24, ih + 132, o.tag, { a: 'start', paper: 'pink', fs: 18, icon: o.tagIcon }) : '');
    return flyer(x, y, w, h, Object.assign({ tape: ['t'], ink2: 'b' }, o, { inner })); };
  let pill = (x, y, text, o = {}) => { const fs = o.fs || 22, tn = o.tone || 'p', H = fs * 2.1, r = H / 2 - 6, mk = o.icon || o.logo, tw = textW(text, fs, .54);
    const w = o.w || tw + (mk ? r * 2 + 22 : 0) + 34, x0 = o.a === 'start' ? x : x - w / 2;
    const [bg, fg] = o.paper === 'dark' ? [C.dark, C.cream] : o.paper === 'pink' ? [C.pink, C.ink] : [C.paper, C.ink];
    const chip = o.logo ? logo(x0 + 6 + r, y, r, o.logo) : o.icon ? `<circle cx="${f1(x0 + 6 + r)}" cy="${f1(y)}" r="${f1(r)}" fill="${o.paper === 'pink' ? C.ink : RISO[tn] || TONE[tn]}"/>` + icon(o.icon, x0 + 6 + r, y, r * 1.2, o.paper === 'pink' ? C.paper : C.ink, 2.6) : '';
    return g(ill(o), `<rect x="${f1(x0)}" y="${f1(y - H / 2)}" width="${f1(w)}" height="${f1(H)}" rx="${f1(H / 2)}" fill="${bg}" stroke="${o.paper === 'dark' ? 'rgba(246,235,210,.5)' : C.ink}" stroke-width="2"/>` + chip +
      `<text class="mk-pill" x="${f1(x0 + (mk ? r * 2 + 20 : 17))}" y="${f1(y + fs * .36)}" style="font-size:${fs}px;fill:${fg}">${rich(text, o.paper === 'dark' ? TONE[tn] : INK[tn])}</text>`, 'pop'); };
  const takeaway = (x, y, w, text, o = {}) => { const fs = o.fs || 34, lines = String(text).split('|'), lh = fs * 1.18, h = lines.length * lh + 44;
    const inner = lines.map((l, i) => t(w / 2, 22 + fs * .86 + i * lh, l, { cls: 'mk-sign mk-on-paper', fs, em: INK[o.tone || 'p'] })).join('');
    return flyer(x, y, w, h, Object.assign({ tape: ['tl', 'tr'], torn: 'tb', ink2: 'p', rot: -.6 }, o, { inner })); };
  const reasons = (x, y, w, o = {}) => { const cols = o.cols || 3, n = o.n || 6, gap = 10, sw = (w - 40 - gap * (cols - 1)) / cols, sh = 66, rows = Math.ceil(n / cols), h = 58 + rows * (sh + gap);
    const done = o.done || [], fill = o.fill;
    /* one size for the whole tracker: fitted to the longest label it will ever hold (o.fit, every label of the series, so the
       size never changes from slide to slide), .55 em a character (Inter 800), 14 px clear of the cell border */
    const LABS = done.concat(fill ? [fill.label] : [], o.fit || []).map(l => String(l).replace(/\s*\|\s*/g, ' ')), room = sw - 44 - 14;
    const LFS = Math.max(17, Math.min(o.fs || 22, ...LABS.map(l => room / (l.length * .55))));
    let s = t(20, 40, o.title || 'Six reasons', { cls: 'mk-ink', a: 'start', fs: 22, w: 800 });
    for (let i = 0; i < n; i++) { const sx = 20 + (i % cols) * (sw + gap), sy = 56 + Math.floor(i / cols) * (sh + gap);
      const isDone = i < done.length, isNew = fill && fill.i === i;
      const lab = isDone ? done[i] : isNew ? fill.label : null;
      const box = (bgc, stc) => `<rect x="${f1(sx)}" y="${f1(sy)}" width="${f1(sw)}" height="${sh}" rx="6" fill="${bgc}" stroke="${stc}" stroke-width="2"/>`;
      const num = (c, tc) => `<circle cx="${f1(sx + 23)}" cy="${f1(sy + sh / 2)}" r="15" fill="${c}"/><text class="mk-num" x="${f1(sx + 23)}" y="${f1(sy + sh / 2 + 8)}" text-anchor="middle" style="font-size:23px;fill:${tc || C.paper}">${i + 1}</text>`;
      // review 5: every label on one line ('|' is read as a space), one size for the whole tracker, fitted to the cell with room to the border
      const labTxt = (l, col) => t(sx + 44, sy + sh / 2 + 7, String(l).replace(/\s*\|\s*/g, ' '), { cls: 'mk-ink', a: 'start', fs: LFS, w: 800, fill: col });
      const qBox = LK ? box('none', LK.line) + `<text class="mk-num" x="${f1(sx + sw / 2)}" y="${f1(sy + sh / 2 + 14)}" text-anchor="middle" style="font-size:38px;fill:${LK.ink2}">?</text>` : box('rgba(23,22,26,.06)', 'rgba(23,22,26,.45)') + `<text class="mk-num" x="${f1(sx + sw / 2)}" y="${f1(sy + sh / 2 + 14)}" text-anchor="middle" style="font-size:38px;fill:rgba(23,22,26,.55)">?</text>`;
      /* under a look (review 2): done = a quiet neutral cell on the card's own line, new = the one accent cell with dark text */
      const newLab = l => labTxt(l, LK ? LK.onAcc : undefined);
      if (isDone) s += (LK ? box(LK.ramp[2], LK.line) + num(LK.ink2) : box('#F7D3E3', C.ink) + num(C.ink)) + labTxt(lab);
      else if (isNew) s += g({ out: fill.b, dim: 0 }, qBox) + g({ b: fill.b, fx: 'stamp' }, (LK ? box(LK.acc, LK.acc) + num(LK.onAcc, LK.acc) : box(C.pink, C.ink) + num(C.ink)) + newLab(lab));
      else s += qBox; }
    // o.fill is the stamped slot, not the card's fill (it rendered fill="[object Object]", a black card)
    return flyer(x, y, w, h, Object.assign({ tape: ['tl'], ink2: 'b', torn: 'b' }, o, { inner: s, fill: undefined })); };
  let strike = (x1, x2, y, o = {}) => `<path d="M${f1(x1)} ${f1(y)}L${f1(x2)} ${f1(y)}" stroke="${o.fill || '#F2544B'}" stroke-width="${o.w || 6}" stroke-linecap="round" pathLength="1"${o.b != null ? ` data-draw="${o.b}" data-d="${o.d || .35}"` : ''}/>`;
  const AH = { l: C.lamp, a: C.lamp, p: C.neon, t: C.teal, b: C.blue, g: C.green, r: C.red, c: C.cream, k: C.ink, v: C.violet };
  if (LK) Object.assign(AH, { c: LK.txt2, k: LK.ink2 });   // under a look C.cream is the dark card: 'c' arrows were invisible
  const arrow = (a, z, o = {}) => { const [x1, y1] = a, [x2, y2] = z, ang = Math.atan2(y2 - y1, x2 - x1), sw = o.w || 5, L = 12 + sw * 2.4, Wd = 6 + sw * 1.3, col = AH[o.tone || 'l'] || o.tone;
    const ex = x2 - Math.cos(ang) * L * .8, ey = y2 - Math.sin(ang) * L * .8;
    const head = `<path d="M${f1(x2)} ${f1(y2)}L${f1(x2 - Math.cos(ang) * L - Math.sin(ang) * Wd)} ${f1(y2 - Math.sin(ang) * L + Math.cos(ang) * Wd)}L${f1(x2 - Math.cos(ang) * L + Math.sin(ang) * Wd)} ${f1(y2 - Math.sin(ang) * L - Math.cos(ang) * Wd)}Z" fill="${col}"/>`;
    const line = `<path d="M${f1(x1)} ${f1(y1)}L${f1(ex)} ${f1(ey)}" fill="none" stroke="${col}" stroke-width="${sw}" stroke-linecap="round"${o.dash ? ' stroke-dasharray="14 11"' : ''} pathLength="1"${o.b != null ? ` data-draw="${o.b}" data-d="${o.d || .5}"` : ''}/>`;
    return line + (o.b != null ? g({ b: plus(o.b, (o.d || .5) - .08), fx: 'pop' }, head) : head); };

  /* =========================== look round 2: the calm builders (only with --var look=a|b|c) =========================== */
  if (LK) {
    [LK.acc, LK.accInk, LK.sec, LK.secInk, LK.red, LK.redInk, LK.green, LK.greenInk, LK.paper, LK.ink, LK.ink2, LK.txt, LK.txt2].concat(LK.ramp)
      .concat(Object.values(BRAND), ['#FFFFFF', '#000000']).forEach(h => { ROLE[h.toUpperCase()] = h; });   // brand marks and pure white/black stay   // the look's own colours are fixed points of the repaint
    const R = LK.ramp, B = LOOK === 'b', CL = LOOK === 'c' || LOOK === 'd';
    /* the one card: solid paper, the look's corner, its own edge (a: a soft stepped shadow, b: a 2 px ink rule and a hard
       offset shadow, c: a 1 px border). Everything inside is wrapped in .mk-card so text classes take the card's ink. */
    const cardBg = (w, h, o = {}) => { const rx = o.rx != null ? o.rx : LK.rx;
      const sh = LOOK === 'a' ? [[0, 14, .10], [0, 9, .14], [0, 4, .18]].map(([dx, dy, a]) => `<rect x="${dx}" y="${dy}" width="${f1(w)}" height="${f1(h)}" rx="${rx}" fill="#000" opacity="${a}"/>`).join('')
        : B ? `<rect x="6" y="6" width="${f1(w)}" height="${f1(h)}" rx="${rx}" fill="#000" opacity=".6"/>` : '';
      const edge = B ? ` stroke="${LK.line}" stroke-width="2"` : CL ? ` stroke="${LK.line}" stroke-width="1.5"` : '';
      if (o.hero && LK.hero) return [[0, 14, .10], [0, 9, .14], [0, 4, .18]].map(([dx, dy, a]) => `<rect x="${dx}" y="${dy}" width="${f1(w)}" height="${f1(h)}" rx="${rx}" fill="#000" opacity="${a}"/>`).join('') +
        `<rect x="0" y="0" width="${f1(w)}" height="${f1(h)}" rx="${rx}" fill="${LK.hero.paper}"/>`;
      return sh + `<rect x="0" y="0" width="${f1(w)}" height="${f1(h)}" rx="${rx}" fill="${o.fill || LK.paper}"${edge}/>`; };
    /* a hero card's inner drawing: the dark look's inks swapped for the light card's (lime text on white is unreadable) */
    const heroInk = s => { if (!LK.hero) return s; const H = LK.hero, m = { [LK.ink]: H.ink, [LK.ink2]: H.ink2, [LK.line]: H.line, [LK.accInk]: H.accInk,
      [LK.secInk]: H.secInk, [LK.redInk]: H.redInk, [LK.greenInk]: H.greenInk, [LK.paper]: H.paper };
      return String(s).replace(/#[0-9A-Fa-f]{6}\b/g, c => m[c.toUpperCase()] || c); };
    MK_CARD = cardBg;
    tape = () => '';
    halftone = () => '';
    flyer = (x, y, w, h, o = {}) => g(Object.assign({}, ill(o), { spin: 0 }),
      `<g transform="translate(${f1(x)} ${f1(y)})">${cardBg(w, h, o)}<g class="mk-card${o.hero && LK.hero ? ' mk-hero' : ''}">${o.hero ? heroInk(repaint(o.inner || '')) : repaint(o.inner || '')}</g></g>`, 'slap');
    const NUMC = { p: 'p', l: 'p', a: 'p', b: 's', t: 's', v: 's', r: 'r', g: 'g' };
    bigNum = (x, y, text, o = {}) => { const fs = (o.fs || 150) * LK.num, tn = NUMC[o.tone || 'p'] || 'p';
      const ct = o.ct ? ` data-ct="${o.ct.b || o.b}" data-from="${o.ct.from || 0}" data-to="${o.ct.to}" data-d="${o.ct.d || 1.1}"${o.ct.dec ? ` data-dec="${o.ct.dec}"` : ''}${o.ct.pre ? ` data-pre="${o.ct.pre}"` : ''}${o.ct.suf ? ` data-suf="${esc(o.ct.suf)}"` : ''}` : '';
      const fill = o.fill ? `fill:${paint(o.fill)};` : '';
      return g(ill(o), `<text class="mk-num mk-tn-${tn}" x="${f1(x)}" y="${f1(y + (LK.numDy || 0) * fs)}" text-anchor="${o.a || 'start'}" style="font-size:${f1(fs)}px;${fill}"${ct}>${esc(text)}</text>`, 'stamp'); };
    // a stamp is a clean label badge now: paper fill, a 3 px rule in its tone, caps in the label face, level (no tilt)
    stamp = (x, y, text, o = {}) => { const fs = Math.round((o.fs || 44) * LK.stampK), tn = o.tone || 'r', col = INK[tn] || LK.accInk, lines = String(text).split('|');
      const w = Math.max(...lines.map(l => textW(plain(l).toUpperCase(), fs, .7))) + fs * 1.8, lh = fs * 1.3, h = lines.length * lh + fs * 1.1;
      const body = `<g transform="translate(${f1(x)} ${f1(y)})"><rect x="${f1(-w / 2)}" y="${f1(-h / 2)}" width="${f1(w)}" height="${f1(h)}" rx="${Math.min(10, LK.rx)}" fill="${LK.paper}" stroke="${col}" stroke-width="3"/>` +
        `<text class="mk-stp" x="0" y="${f1(-(lines.length - 1) * lh / 2 + fs * .36)}" text-anchor="middle" style="font-size:${fs}px;fill:${col}">` +
        lines.map((l, i) => `<tspan x="0"${i ? ` dy="${f1(lh)}"` : ''}>${esc(plain(l).toUpperCase())}</tspan>`).join('') + '</text></g>';
      const oo = Object.assign({}, o); if (tn === 'r' && o.sfx !== false && !o.sfx) oo.sfx = 'err'; if (o.sfx === false) delete oo.sfx;
      return g(ill(oo), body, 'stamp'); };
    pill = (x, y, text, o = {}) => { const fs = o.fs || 22, tn = o.tone || 'p', H = fs * 2.1, r = H / 2 - 6, mk = o.icon || o.logo, tw = textW(text, fs, .54);
      const w = o.w || tw + (mk ? r * 2 + 22 : 0) + 38, x0 = o.a === 'start' ? x : x - w / 2, hot = o.paper === 'pink';
      const bg = hot ? LK.accInk : LK.paper, fg = hot ? LK.paper : LK.ink, chipC = hot ? LK.paper : (INK[tn] || LK.accInk);
      const chip = o.logo ? logo(x0 + 6 + r, y, r, o.logo) : o.icon ? `<circle cx="${f1(x0 + 6 + r)}" cy="${f1(y)}" r="${f1(r)}" fill="${chipC}"/>` + icon(o.icon, x0 + 6 + r, y, r * 1.2, hot ? LK.accInk : LK.paper, 2.6) : '';
      return g(ill(o), `<rect x="${f1(x0)}" y="${f1(y - H / 2)}" width="${f1(w)}" height="${f1(H)}" rx="${f1(H / 2)}" fill="${bg}" stroke="${hot ? bg : LK.line}" stroke-width="${B ? 2 : 1.5}"/>` + chip +
        `<text class="mk-pill" x="${f1(x0 + (mk ? r * 2 + 20 : 19))}" y="${f1(y + fs * .36)}" style="font-size:${fs}px;fill:${fg}">${rich(text, hot ? LK.paper : INK[tn])}</text>`, 'pop'); };
    strike = (x1, x2, y, o = {}) => `<path d="M${f1(x1)} ${f1(y)}L${f1(x2)} ${f1(y)}" stroke="${o.fill ? paint(o.fill) : LK.red}" stroke-width="${o.w || 6}" stroke-linecap="round" pathLength="1"${o.b != null ? ` data-draw="${o.b}" data-d="${o.d || .35}"` : ''}/>`;
    const av0 = avatar;
    avatar = (cx, cy, r, href, o = {}) => av0(cx, cy, r, href, Object.assign({ bg: CL ? R[7] : LK.paper, rim: CL ? R[5] : LK.ink }, o.bg ? { bg: paint(o.bg) } : {}, o.rim ? { rim: paint(o.rim) } : {}));
    // scenes: flat, palette only
    awning = (x, y, w, h, o = {}) => { const col = (o.tone || 'p') === 'p' ? LK.acc : R[4], n = Math.max(2, Math.round(w / 28)), sw = w / n, r = sw / 2;
      let sc = ''; for (let k = 0; k < n; k++) sc += `<path d="M${f1(x + k * sw)} ${f1(y + h)}a${f1(r)} ${f1(r * .8)} 0 0 0 ${f1(sw)} 0Z" fill="${col}"/>`;
      return g(o, `<rect x="${f1(x)}" y="${f1(y)}" width="${f1(w)}" height="${f1(h)}" fill="${col}"/>${sc}`, 'fade'); };
    const lw0 = litWindow, door0 = door, walker0 = walker, street0 = street;
    litWindow = (x, y, w, h, o = {}) => repaint(lw0(x, y, w, h, o).replace(/fill="(#[0-9A-F]{6})" opacity="\.92"/gi, (m, c) => `fill="${[R[3], R[4], R[2], R[5], R[3]][hx(c)[0] % 5]}" opacity=".92"`));
    door = (x, y, w, h, o = {}) => repaint(door0(x, y, w, h, o));
    walker = (x, y, s = 1, o = {}) => walker0(x, y, s, Object.assign({}, o, { tone: o.tone ? paint(o.tone) : R[1], rim: o.rim ? paint(o.rim) : R[4] }));
    street = (x, y, w, h, o = {}) => repaint(street0(x, y, w, h, Object.assign({}, o, { refl: [] })));
    lanterns = (x1, x2, y, o = {}) => { const n = o.n || 6, sag = o.sag || 40, yAt = x => y + sag * (1 - Math.pow((2 * (x - x1) / (x2 - x1)) - 1, 2));
      let s = `<path d="M${f1(x1)} ${f1(y)}Q${f1((x1 + x2) / 2)} ${f1(y + sag * 2)} ${f1(x2)} ${f1(y)}" fill="none" stroke="${R[1]}" stroke-width="3"/>`;
      for (let i = 0; i < n; i++) { const lx = x1 + (i + .5) * (x2 - x1) / n, ly = yAt(lx); s += `<rect x="${f1(lx - 6)}" y="${f1(ly + 2)}" width="12" height="16" rx="5" fill="${R[6]}"/>`; }
      return g(ill(o), s, 'fade'); };
    // signs: a flat plaque (no tube, no glow), the word in the tone's ink
    neonSign = (x, y, text, o = {}) => { const fs = o.fs || 40, lines = String(text).split('|'), lh = fs * 1.12, tn = o.tone || 'p';
      const w = o.w || Math.max(...lines.map(l => textW(l, fs, .5))) + fs * 1.1, h = lines.length * lh + fs * .55, y0 = y - h / 2 + fs * .28 + fs * .82;
      const board = o.board === false ? '' : `<rect x="${f1(x - w / 2)}" y="${f1(y - h / 2)}" width="${f1(w)}" height="${f1(h)}" rx="${Math.min(8, LK.rx)}" fill="${LK.paper}"${CL || B ? ` stroke="${LK.line}" stroke-width="${B ? 2 : 1.5}"` : ''}/>`;
      const col = o.board === false ? (TONE[tn] || LK.acc) : (tn === 'p' || tn === 'l' ? LK.accInk : LK.ink);
      return g(Object.assign({}, ill(o), o.b != null ? { fx: o.fx || 'fade' } : {}), board + lines.map((l, i) => `<text class="mk-sign" x="${f1(x)}" y="${f1(y0 + i * lh)}" text-anchor="middle" style="font-size:${fs}px;fill:${col}">${esc(plain(l))}</text>`).join(''), 'fade'); };
    signBox = (x, y, w, h, text, o = {}) => { const fs = o.fs || 34, lines = String(text).split('|'), lh = fs * 1.12, sub = o.sub ? 26 : 0, y0 = y + (h - lines.length * lh - sub) / 2 + fs * .86;
      const hang = o.hang ? `<path d="M${f1(x + 28)} ${f1(y - 26)}V${f1(y)}M${f1(x + w - 28)} ${f1(y - 26)}V${f1(y)}" stroke="${R[5]}" stroke-width="3"/>` : '';
      return (hang ? g({ b: o.b, fx: 'fade', out: o.out }, hang) : '') + g(ill(o), `<rect x="${f1(x)}" y="${f1(y)}" width="${f1(w)}" height="${f1(h)}" rx="${Math.min(8, LK.rx)}" fill="${LK.paper}"${CL || B ? ` stroke="${LK.line}" stroke-width="${B ? 2 : 1.5}"` : ''}/>` +
        lines.map((l, i) => t(x + w / 2, y0 + i * lh, l, { cls: 'mk-sign mk-on-paper', fs, em: INK[o.tone || 'p'] })).join('') +
        (o.sub ? t(x + w / 2, y0 + (lines.length - 1) * lh + 30, o.sub, { cls: 'mk-ink', fs: 20, w: 600 }) : ''), 'shutter'); };
    const shop0 = shopfront;
    shopfront = (x, y, w, h, o = {}) => repaint(shop0(x, y, w, h, Object.assign({ wall: R[2] }, o)));
    // the far terrace: small flat shops in two neutrals, no neon, no striped awnings
    terrace = (x, y, n, o = {}) => { const cols = o.cols || n, P = o.pitch || 44, s = o.s || 1, RH = o.rowH || 72, from = o.from || 0;
      const beat = i => o.beats ? o.beats(i) : plus(o.b, +(i * (o.st != null ? o.st : .02)).toFixed(3));
      let out = '';
      for (let i = 0; i < n; i++) { const k = i + from, px = x + (k % cols) * P, py = y + Math.floor(k / cols) * RH, b = beat(i), wall = HS(k) < .5 ? R[2] : R[3];
        const ghost = o.ghost ? `<rect x="${f1(px + .5)}" y="${f1(py + .5)}" width="${f1(40 * s - 1)}" height="${f1(58 * s - 1)}" rx="2" fill="none" stroke="${R[3]}" stroke-width="1.5" stroke-dasharray="4 4"/>` : '';
        out += ghost + `<g${A({ b, fx: 'slap', spin: 0 })}><g transform="translate(${f1(px)} ${f1(py)}) scale(${s})"><rect width="40" height="58" fill="${wall}"/><rect y="10" width="40" height="9" fill="${R[4]}"/>` +
          `<g${A({ b: plus(b, .1), fx: 'shutter', pre: .2, housing: 0 })}><rect x="3" y="24" width="20" height="25" fill="${R[6]}" opacity=".8"/><rect x="26" y="27" width="11" height="31" fill="${R[0]}"/></g></g></g>`; }
      return `<g data-ill="1">${out}</g>`; };
  }

  /* a window's page area: square under the toolbar, rounded at the bottom like its frame (review 7: "the bottom corners
     overflow the border radius"); use it for the page's clip and its fill */
  const rb = (x, y, w, h, r, fill) => { const n = v => Math.round(v * 10) / 10; x = n(x); y = n(y); w = n(w); h = n(h); r = n(+r);   // r may arrive as an f1() string: "2" + "12.2" broke the path into a diagonal (review 8, s45)
    return `<path d="M${x} ${y}H${n(x + w)}V${n(y + h - r)}a${r} ${r} 0 0 1 ${-r} ${r}H${n(x + r)}a${r} ${r} 0 0 1 ${-r} ${-r}Z"${fill ? ` fill="${fill}"` : ''}/>`; };
  /* a slide's data.v for the 9:16 canvas (the social best-of): its portrait items in an 880-wide block, the block as tall
     as its lowest item, so slate lays it out at that size and vfit scales it into the band (with data.w/h still the 16:9
     block, slate shrank the portrait items to fit 1680 x 640 first) */
  const vblock = (items, o) => Object.assign({ w: 880, h: Math.max(...items.map(i => i.y + i.h)), items }, o);
  window.MK = { rb, vblock, C, TONE, INK, RISO, ICONS, BRAND, f1, esc, rich, plus, g, ill, t, icon, logo, logoHtml, avatar, textW,
    LOOK, LK, paint, repaint, mix, card: (w, h, o) => MK_CARD ? MK_CARD(w, h, o) : '',
    shopfront, terrace, awning, neonSign, signBox, litWindow, door, walker, street, lanterns,
    flyer, statCard, bigNum, stamp, tape, halftone, personCard, reasons, pill, takeaway, strike, arrow };

  /* =========================== the scene fx: shutter, neon, slap, stamp, walk =========================== */
  const SC = SL.getKind('scene');
  const MSEL = '[data-fx="shutter"],[data-fx="neon"],[data-fx="slap"],[data-fx="stamp"],[data-walk]';
  const SVGNS = 'http://www.w3.org/2000/svg';
  const b0 = SC.frame;
  const bbox = o => { if (!o.bb || !o.bb.width) { try { o.bb = o.el.getBBox(); } catch (e) { o.bb = null; } } return o.bb && o.bb.width ? o.bb : null; };
  const shutH = (H, k) => Math.max(0, H * (1 - k));
  function mkFx(o, K) {
    const { el, d } = o, a = d.b != null ? K.atB(d.b) : null; let extra = '', origin = null, op = null;
    if (d.fx === 'shutter') {
      const bb = bbox(o);
      if (!o.sh && bb && el.parentNode) { o.sh = document.createElementNS(SVGNS, 'g'); o.sh.setAttribute('class', 'mk-shut'); o.sh.setAttribute('data-ill', '1');
        const x = bb.x, y = bb.y, w = bb.width;
        o.sh.innerHTML = `<rect class="hs" x="${f1(x - 4)}" y="${f1(y - 14)}" width="${f1(w + 8)}" height="14" rx="3" fill="#2B2D40"/><rect class="hs" x="${f1(x - 4)}" y="${f1(y - 14)}" width="${f1(w + 8)}" height="3" fill="#4A4F68"/>` +
          `<rect class="sl" x="${f1(x)}" y="${f1(y)}" width="${f1(w)}" height="0" fill="url(#${bb.height < 70 ? 'mk-ribs' : 'mk-rib'})"/><rect class="lp" x="${f1(x)}" y="${f1(y)}" width="${f1(w)}" height="6" fill="#3A3E52"/>` +
          `<rect class="hd" x="${f1(x + w / 2 - Math.min(40, w * .15))}" y="${f1(y)}" width="${f1(Math.min(80, w * .3))}" height="5" rx="2.5" fill="#C9CEDC"/>`;
        el.parentNode.insertBefore(o.sh, el.nextSibling); }
      const pre = d.pre === 'all' ? 1e3 : d.pre != null ? +d.pre : .3;
      const shown = a != null && a >= -pre;
      if (a != null && a < .25) op = shown ? 1 : 0;
      if (o.sh && bb) { const k = a == null || a < 0 ? 0 : SPR(a), h = shutH(bb.height, cl(k, 0, 1.08)), open = a != null && a > 1.2;
        let vis = shown ? 1 : 0;
        if (d.out != null) { const ob = K.atB(d.out); if (ob != null && ob >= 0) vis *= 1 - eo(cl(ob / .4, 0, 1)); }
        o.sh.style.opacity = vis.toFixed(3); o.sh.style.display = vis > 0 ? '' : 'none';
        const sl = o.sh.querySelector('.sl'), lp = o.sh.querySelector('.lp'), hd = o.sh.querySelector('.hd');
        sl.setAttribute('height', f1(h)); lp.setAttribute('y', f1(bb.y + Math.max(0, h - 6))); hd.setAttribute('y', f1(bb.y + Math.max(0, h - 10)));
        const sh = h > 1; lp.style.display = sh ? '' : 'none'; hd.style.display = h > 14 ? '' : 'none'; sl.style.display = sh ? '' : 'none';
        o.sh.querySelectorAll('.hs').forEach(e => { e.style.display = d.housing === '0' && open ? 'none' : ''; }); }
    }
    if (d.fx === 'neon') {
      if (a == null || a < 0) op = 0; else if (a < .3) op = flick(a);
      if (!o.gl) o.gl = [...el.querySelectorAll('.mk-glow')];
      const hum = a != null && a >= .3 ? .85 + .15 * Math.sin(K.t * 2.3 + (o.i || 0)) : (a != null && a >= 0 ? flick(a) : 0);
      o.gl.forEach(e => { e.style.opacity = hum.toFixed(3); });
    }
    if (d.fx === 'slap') {
      if (a == null || a < 0) op = 0;
      else { const s = SPR(a, 14, 6.5), q = 1 - cl(s, 0, 1.2), sp = d.mkspin != null ? +d.mkspin : 8 * ((o.i || 0) % 2 ? -1 : 1);
        const sq = .035 * Math.exp(-Math.pow((a - .13) / .05, 2));
        op = cl(a / .07, 0, 1);
        if (a < 1.2) { extra += ` translate(0px,${f1(-70 * Math.max(0, q))}px) rotate(${(sp * (1 - s)).toFixed(2)}deg) scale(${(1 + .07 * Math.max(0, q) + sq).toFixed(3)},${(1 + .07 * Math.max(0, q) - sq).toFixed(3)})`; origin = 'center'; } }
      if (!o.tp) o.tp = [...el.querySelectorAll('.mk-tape')];
      o.tp.forEach(e => { const tf = a == null ? 0 : EO4((a - .3) / .22); e.style.transformBox = 'fill-box'; e.style.transformOrigin = '0 50%';
        e.style.transform = tf >= 1 ? '' : `scaleX(${tf.toFixed(3)})`; e.style.opacity = tf > 0 ? '' : '0'; });
    }
    if (d.fx === 'stamp') {
      if (a == null || a < 0) op = 0;
      else { const f = cl(a / .2, 0, 1), k = eo(f); op = cl(f * 4, 0, 1);
        if (f < 1) { extra += ` scale(${(1.3 - .3 * k).toFixed(3)})`; origin = 'center'; }
        el.style.filter = f < 1 ? `blur(${(5 * (1 - k)).toFixed(2)}px)` : ''; }
      if (a == null || a < 0) el.style.filter = '';
      if (!o.gh) o.gh = [...el.querySelectorAll('.mk-ghost')];
      const gm = d.gm != null ? +d.gm : .55, gq = a == null ? 0 : cl((a - .08) / .16, 0, 1);
      o.gh.forEach(e => { e.style.opacity = (gq * gm).toFixed(3); });
    }
    if (d.walk != null) {
      const x0 = +d.x0, x1 = +d.x1, v = +d.v, span = x1 - x0, wx = +(d.wx || 0);
      const raw = (((+(d.ph || 0) + v * K.t) % span) + span) % span, x = x0 + raw;
      const edge = cl(Math.min(raw, span - raw) / 40, 0, 1);
      el.style.transform = `translate(${f1(x - wx)}px,0px)`; el.style.opacity = edge.toFixed(3);
      if (!o.lg) o.lg = [el.querySelector('.mk-leg-l'), el.querySelector('.mk-leg-r')];
      const sw = 22 * Math.sin(K.t * Math.abs(v) / 9 + (o.i || 0) * 2);
      o.lg.forEach((e, j) => { if (e) { e.style.transformBox = 'fill-box'; e.style.transformOrigin = '50% 0%'; e.style.transform = `rotate(${(j ? -sw : sw).toFixed(1)}deg)`; } });
      return;
    }
    if (op != null) el.style.opacity = op.toFixed(3);
    if (extra) { el.style.transformBox = 'fill-box'; el.style.transformOrigin = origin || 'center'; el.style.transform = ((el.style.transform || '') + extra).trim(); }
  }
  SC.frame = (c, B, it, e) => {
    if (!e.__mk) e.__mk = [...e.querySelectorAll(MSEL)].map((el, i) => ({ el, d: el.dataset, i }));
    e.__mk.forEach(o => { if (o.d.fx === 'slap' || o.d.fx === 'stamp') o.el.style.transform = ''; });
    b0(c, B, it, e);
    const K = FO.clock(c, B, it);
    e.__mk.forEach(o => mkFx(o, K));
    // icon / logo chips inside an entering part pop with a small overshoot on the part's own clock
    if (!e.__mki) e.__mki = [...e.querySelectorAll('.mk-ic')].map(el => { const pt = el.closest('[data-b]'); return pt ? { el, b: pt.dataset.b } : null; }).filter(Boolean);
    e.__mki.forEach(({ el, b }) => { const a = K.atB(b), q = a == null || a < 0 ? 0 : cl((a - .08) / .32, 0, 1), c0 = 1.5;
      const k = 1 + (c0 + 1) * Math.pow(q - 1, 3) + c0 * Math.pow(q - 1, 2);
      el.style.transformBox = 'fill-box'; el.style.transformOrigin = 'center'; el.style.transform = q >= 1 ? '' : `scale(${k.toFixed(4)})`; });
  };

  /* =========================== the template: headline neon, over-row shutters =========================== */
  const T0 = window.TEMPLATES && window.TEMPLATES.slate;
  if (!T0) throw new Error('market: the slate template must be defined first');
  const NOT_SHUT = ['k-scene', 'k-sub', 'k-img', 'k-iphone', 'k-bubble', 'k-term', 'k-tracker'];
  defineTemplate('slate', Object.assign({}, T0, {
    frame: (t, c) => {
      T0.frame(t, c);
      const root = document.getElementById(c.id); if (!root) return;
      // the headline's <em> strikes like a neon tube .2 s after the heading lands (steady on a heading that is up from the start)
      const h1 = document.getElementById(c.p + 'h1');
      if (h1 && LK) h1.querySelectorAll('em').forEach(e => { e.style.opacity = '1'; });   // a look: the key phrase is simply the accent, steady
      else if (h1) { const timed = c.timed != null ? c.timed : c.T != null && c.T !== c.local, s = timed && !c.data.headPre ? c.local - .38 : 99, k = flick(s);
        h1.querySelectorAll('em').forEach(e => { e.style.opacity = (.22 + .78 * k).toFixed(3); e.classList.toggle('lit', k >= 1); }); }
      // ON rows: a roller shutter over each solid box rolls up as it enters (from slate's own entrance clock: opacity eo4 over .5 s)
      if (root.classList.contains('ovs')) root.querySelectorAll('.sl-ov .ovi').forEach(e => {
        if (NOT_SHUT.some(k => e.classList.contains(k))) return;
        let s = e.querySelector(':scope > .mk-osh'); if (!s) { s = document.createElement('i'); s.className = 'mk-osh'; e.appendChild(s); }
        const q = +(e.style.opacity || 0), x = 1 - Math.pow(1 - cl(q, 0, 1), .25), k = q <= 0 ? 0 : SPR(x * .5 + .02);
        const H = Math.max(0, e.offsetHeight - 10), h = shutH(H, cl(k, 0, 1));
        s.style.height = f1(h) + 'px'; s.style.display = h > 1 ? '' : 'none'; });
    },
  }));

  /* =========================== the ground: the night market at dusk =========================== */
  const W = 1920, H = 1080;
  // the far skyline: blocks with a few lit windows, two copies side by side so it drifts seamlessly
  const skyline = () => { let s = ''; for (let i = 0, x = 0; x < W; i++) { const w = 70 + Math.floor(HS(i + 40) * 110), h = 90 + Math.floor(HS(i + 70) * 150);
    s += `<rect x="${x}" y="${884 - h}" width="${w}" height="${h}" fill="${i % 2 ? '#17163E' : '#1C1B4A'}"/>`;
    for (let k = 0; k < 3; k++) { const wx = x + 8 + Math.floor(HS(i * 7 + k) * (w - 16)), wy = 884 - h + 10 + Math.floor(HS(i * 11 + k) * (h - 30));
      s += `<rect x="${wx}" y="${wy}" width="5" height="7" fill="${C.lamp}" opacity=".32"/>`; }
    x += w + 6; } return s; };
  // the street-level terrace along the bottom band
  const SHOPW = 160;
  const shopsRow = () => { let s = ''; for (let i = 0; i * SHOPW < W; i++) { const x = i * SHOPW, sd = i + 5, aw = ['p', 't', 'l', 'r'][i % 4];
    s += `<rect x="${x}" y="884" width="${SHOPW - 6}" height="118" fill="${['#2A2346', '#22304F', '#33284A', '#1E2B44'][i % 4]}"/>` +
      `<rect x="${x}" y="884" width="${SHOPW - 6}" height="22" fill="#1A1530"/><rect x="${x + 14}" y="890" width="${40 + Math.floor(HS(sd) * 60)}" height="10" rx="5" fill="${HS(sd + 1) < .5 ? C.neon : C.teal}" class="ns"/>` +
      `<rect x="${x}" y="906" width="${SHOPW - 6}" height="14" fill="url(#mk-aw-${aw})"/>` +
      `<rect x="${x + 12}" y="930" width="${76}" height="52" fill="${C.lamp}" opacity="${(.4 + .3 * HS(sd + 2)).toFixed(2)}" class="lw"/>` +
      `<rect x="${x + 100}" y="934" width="40" height="68" fill="#0B0A12"/>`; } return s; };
  const BLADES = [[50, 270, 'OPEN', 'p'], [62, 560, 'EAT', 't'], [1870, 250, 'SHOP', 'l'], [1856, 560, '24H', 'p']];
  /* review 1 ("we still have OPEN EAT even after the restaurant analogy"): a project names the words per stretch of the video,
     PROJECT.mkBlades = [{from: s, words: ['OPEN', 'EAT', 'SHOP', '24H']}]; each set re-strikes like a neon tube when it takes over */
  const BSETS = () => { const P = (window.PROJECT && window.PROJECT.mkBlades) || null;
    return P && P.length ? P.map(p => ({ from: p.from, set: BLADES.map((b, i) => [b[0], b[1], p.words[i] || '', (p.tones || [])[i] || b[3]]) })) : [{ from: -1e9, set: BLADES }]; };
  const blade = ([x, y, txt, tn]) => { if (!txt) return '<g class="bl"></g>'; const ls = txt.split('|').join('').split(''), h = ls.length * 34 + 30, col = TONE[tn];
    return `<g class="bl"><rect x="${x - 22}" y="${y}" width="44" height="${h}" rx="6" fill="${C.board}" stroke="#2B2450" stroke-width="3"/>` +
      `<path d="M${x} ${y - 40}V${y}" stroke="#2B2450" stroke-width="3"/>` +
      ls.map((ch, i) => `<text x="${x}" y="${y + 40 + i * 34}" text-anchor="middle" style="font:700 26px KoHo,sans-serif;fill:#FFF1F5;stroke:${col};stroke-width:1.6;paint-order:stroke">${esc(ch)}</text>`).join('') + '</g>'; };
  const NW = 6;
  function html() {
    let stars = ''; for (let i = 0; i < 30; i++) { const sx = Math.floor(HS(i + 200) * 1900), sy = 14 + Math.floor(HS(i + 230) * 150);
      if (sx > 300 && sx < 1620) continue; stars += `<circle class="st" cx="${sx}" cy="${sy}" r="${(1 + HS(i + 260) * 1.2).toFixed(1)}" fill="#DCE6FF"/>`; }
    const refl = Array.from({ length: Math.ceil(W / SHOPW) }, (_, i) => `<rect class="rf" x="${i * SHOPW + 14}" y="1004" width="72" height="76" fill="${C.lamp}" mask="url(#mk-m-dn)"/>` +
      `<rect class="rf" x="${i * SHOPW + 18}" y="1004" width="40" height="60" fill="${HS(i + 6) < .5 ? C.neon : C.teal}" mask="url(#mk-m-dn)"/>`).join('');
    let walk = ''; for (let i = 0; i < NW; i++) walk += `<g class="wk"><circle cx="0" cy="-48" r="7"/><path d="M-8 -38Q0 -42 8 -38L7 -17L-7 -17Z"/>` +
      `<line class="ll" x1="-3" y1="-18" x2="-5" y2="0" stroke-width="5" stroke-linecap="round"/><line class="lr" x1="3" y1="-18" x2="5" y2="0" stroke-width="5" stroke-linecap="round"/></g>`;
    return '<div class="mk-g"><i class="sky"></i>' +
      `<svg class="mk-gs" viewBox="0 0 ${W} ${H}" preserveAspectRatio="none">` +
      `<g class="stars">${stars}</g><g class="moon"><circle cx="1830" cy="132" r="26" fill="#F3EBCF"/><circle cx="1843" cy="124" r="23" fill="#0F1736"/></g>` +
      `<g class="sky1">${skyline()}</g><g class="sky2" transform="translate(${W} 0)">${skyline()}</g>` +
      BSETS().map((p, k) => `<g class="blades" data-from="${p.from}">${p.set.map(blade).join('')}</g>`).join('') +
      `<g class="row">${shopsRow()}</g>` +
      `<rect x="0" y="1002" width="${W}" height="78" fill="url(#mk-pave)"/><rect x="0" y="1002" width="${W}" height="3" fill="#3C4D7C"/>` +
      `<g class="refl">${refl}</g><g class="walk" fill="#070915" stroke="#33406E" stroke-width="1.5">${walk}</g>` +
      '</svg><i class="vg"></i></div>';
  }
  function frame(gEl, T) {
    const r = gEl.querySelector('.mk-g'); if (!r) return;
    const w = 2 * Math.PI * T;
    if (!r.__q) r.__q = { bs: [...r.querySelectorAll('.blades')].map(e => ({ e, from: +e.dataset.from, bl: [...e.querySelectorAll('.bl')] })), st: [...r.querySelectorAll('.st')], bl: [...r.querySelectorAll('.bl')], ns: [...r.querySelectorAll('.ns')], lw: [...r.querySelectorAll('.lw')],
      rf: [...r.querySelectorAll('.rf')], wk: [...r.querySelectorAll('.wk')], s1: r.querySelector('.sky1'), s2: r.querySelector('.sky2'), refl: r.querySelector('.refl') };
    const q = r.__q;
    q.st.forEach((e, i) => { e.setAttribute('opacity', (.4 + .3 * Math.sin(w / (9 + i % 5) + i * 1.7)).toFixed(2)); });
    // the skyline drifts left 3 px/s, two copies end to end
    const off = (T * 3) % W;
    q.s1.setAttribute('transform', `translate(${f1(-off)} 0)`); q.s2.setAttribute('transform', `translate(${f1(W - off)} 0)`);
    // blade signs hum; one strikes again every ~20 s (deterministic)
    let cur = 0; q.bs.forEach((s, k) => { if (T >= s.from) cur = k; });
    q.bs.forEach((s, k) => { s.e.style.display = k === cur ? '' : 'none'; if (k !== cur) return;
      const since = T - s.from;   // a new set strikes on, sign by sign, like the tubes warming up
      s.bl.forEach((e, i) => { const per = 19 + i * 3.7, ph = (T + i * 5.3) % per, st = since - i * .12, k2 = since < 2 && k > 0 ? flick(st) : ph < .3 ? flick(ph) : 1;
        e.style.opacity = ((.78 + .06 * Math.sin(w / (3.1 + i * .7) + i)) * k2).toFixed(3); }); });
    q.ns.forEach((e, i) => { e.style.opacity = (.75 + .2 * Math.sin(w / (2.7 + (i % 4) * .6) + i * 2.1)).toFixed(3); });
    q.lw.forEach((e, i) => { e.style.opacity = (.42 + .12 * Math.sin(w / (13 + (i % 5) * 2) + i)).toFixed(3); });
    // reflections on the wet pavement shimmer and drift a few px
    q.refl.setAttribute('transform', `translate(${f1(6 * Math.sin(w / 17))} 0)`);
    q.rf.forEach((e, i) => { e.style.opacity = (.12 + .06 * Math.sin(w / (4.3 + (i % 6) * .9) + i * 1.3)).toFixed(3); });
    // a handful of walkers drift along the pavement, a constant small count
    q.wk.forEach((e, i) => { const dir = i % 3 === 1 ? -1 : 1, v = 30 + HS(i + 700) * 20, x0 = HS(i + 720) * 2080;
      const x = ((x0 + dir * v * T) % 2080 + 2080) % 2080 - 80, sc = .9 + HS(i + 740) * .25, sw = Math.sin(T * v / 9 + i * 2) * 6;
      e.setAttribute('transform', `translate(${f1(x)} ${1062 + (i % 2) * 8}) scale(${(dir * sc).toFixed(3)} ${sc.toFixed(3)})`);
      e.querySelector('.ll').setAttribute('x2', f1(-3 + sw)); e.querySelector('.lr').setAttribute('x2', f1(3 - sw)); });
  }
  /* look round 2: the ground recedes. Dark, low contrast, three huge soft fields (radial gradients in market.css, no filter)
     drifting on slow loops (60-110 s periods, <= 140 px): no skyline, no blade signs, no shop street, no walkers, no grid. */
  /* review 3 ("the background is too static"): the three fields now travel (periods 22-38 s, up to ~300 px), a slow light
     band sweeps across every ~26 s, and a few faint motes rise. All behind the cards, low contrast, pure function of T. */
  const MOTES = Array.from({ length: 28 }, (_, i) => { const h = (n) => { const x = Math.sin(i * 127.1 + n * 311.7) * 43758.5453; return x - Math.floor(x); };
    return { x: h(1) * 1920, y: h(2) * 1080, r: 1.5 + h(3) * 2.5, v: 8 + h(4) * 14, a: .10 + h(5) * .16, w: 20 + h(6) * 40, p: h(7) * 6.28 }; });
  const htmlL = () => '<div class="mk-g mk-gl"><i class="f1"></i><i class="f2"></i><i class="f3"></i><i class="sw"></i>' +
    MOTES.map(m => `<i class="mt" style="width:${f1(m.r * 2)}px;height:${f1(m.r * 2)}px;opacity:${f1(m.a)}"></i>`).join('') + '<i class="vg"></i></div>';
  const DRIFT = [[300, 170, 31, 23, 0], [260, 200, 27, 37, 2.1], [240, 150, 22, 29, 4.2]];
  function frameL(gEl, T) {
    const r = gEl.querySelector('.mk-gl'); if (!r) return;
    if (!r.__f) { r.__f = [...r.querySelectorAll('.f1,.f2,.f3')]; r.__m = [...r.querySelectorAll('.mt')]; r.__s = r.querySelector('.sw'); }
    r.__f.forEach((e, i) => { const [ax, ay, px, py, ph] = DRIFT[i];
      e.style.transform = `translate(${f1(ax * Math.sin(2 * Math.PI * T / px + ph))}px,${f1(ay * Math.cos(2 * Math.PI * T / py + ph))}px) scale(${f1(1 + .08 * Math.sin(2 * Math.PI * T / (px * 1.3) + ph))})`; });
    const sp = (T % 26) / 26; r.__s.style.transform = `translateX(${f1(-900 + sp * 3700)}px) rotate(18deg)`;
    r.__m.forEach((e, i) => { const m = MOTES[i]; const y = ((m.y - m.v * T) % 1180 + 1180) % 1180 - 50;
      e.style.transform = `translate(${f1(m.x + m.w * Math.sin(T / 6 + m.p))}px,${f1(y)}px)`; });
  }
  window.BS_GROUND = LK ? { theme: 'market', kind: 'market', icons: {}, marks: [], routes: [], nodes: [], html: htmlL, frame: frameL }
    : { theme: 'market', kind: 'market', icons: {}, marks: [], routes: [], nodes: [], html, frame };
  if (window.bsInstallGround) window.bsInstallGround();
})();
