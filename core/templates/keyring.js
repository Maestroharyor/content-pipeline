/* keyring: the where-api-keys-live theme (core/styles/keyring.css), his look pick of 2026-12-03 (projects/
   where-api-keys-live-looks): a MIX of look A "Locksmith bench" (animation CUT AND SWING) and look B "Hotel night desk"
   (animation SWIPE AND CLICK), both looks and both motion languages, split by the story. A theme ON slate
   (PROJECT.theme 'keyring', themeBase ['slate']): slate's engine, views, VS Code, Terminal, Chrome, iPhone, chips, cards,
   counters, arrows, the tracker and the ON overlay all apply; folio.js loads first for its `scene` kind (one animated SVG
   drawing timed by data attributes), which draws every keyring analogy and diagram.

   ---------- the two grounds: data.ground = 'shop' (default) | 'lobby', per slide
   (where-api-keys-live preview 3: PROJECT.ground 'shop' pins every slide to the pegboard: no lobby, no doors, every
   headline cut in by the wheel; the lobby's slot feed below only runs for a deck that still mixes grounds)
   shop   look A: a forest-green pegboard wall at night, a work lamp at the top left throwing a warm pool, spare keys and
          paper tags hanging on hooks in the left and right margins (~8%, each swaying slowly on its own clock), a walnut
          bench along the bottom band with a strip of key blanks creeping left, a seamless marquee edge to edge (preview 1),
          a vignette. The copy-the-key world: .env, env vars, CI secrets, git leaks, sprawl.
   lobby  look B (the night desk, his preview-1 pick): a flat navy wall with two faint panel seams, a soft overhead glow
          that drifts slowly across it and breathes, a polished floor band at the bottom (a bright floor line, a sheen and
          the glow's reflection following it). No plum cast, no key racks in the margins (preview 1: clutter).
          The managed world: Secrets Manager, IAM, Vault, dynamic secrets.
   Theme entrances (preview 1): KR boxes (.kr-bx: pill, paperTag, cabinet, keyCard, door, errorSlip, masked) trace
   their border over .35 s and fill behind it; icon chips (.kr-ic, always circles) pop with a small overshoot; KR.arrow
   draws tail to head over .45 s and its head pops in as the shaft lands.
   Both are drawn in absolute time (window.bgFrame), never behind a word, no SVG filters; alpha captures clear them
   (keyring.css). The ground a frame shows is the ground of the slide on screen (or of the slide whose plate it is).

   ---------- the crossing: an elevator-door wipe where the story changes ground
   When the next slide's ground differs from this one's, this slide's push exit is replaced by two brushed-steel doors
   that meet in the middle over the exit seconds (the registry's exit transform is skipped: class `wiping`), and the next
   slide opens with the doors parting over its first .5 s. The ground swaps behind the closed doors. Not drawn inside a
   face window (ON / split / pip), at a face-window edge, or in an untimed poster past .5 s. data.doors: false opts a slide
   out of both halves; data.doors: true forces the opening on a slide (a deck's first slide, say).

   ---------- the headline entrance
   shop: the h1 is cut in left to right by the cutting wheel (a small spinning wheel rides the wipe edge, sparks behind it).
   lobby: the h1 is fed up out of a slot under it (a brass slot line shows while it feeds). The eyebrow rises as slate's.
   Both: Inter Display 800, sentence case; <em> takes the amber accent and its underline draws as slate draws it.

   ---------- scene fx (data-fx on a scene part, with data-b = its entrance beat), on top of folio's rise | pop | fade |
   drop | slam | tune | pour | draw (all still work):
     cut    revealed by a cutting-wheel wipe along its length (~.5 s; data-dc seconds). data-dir 'l' (left → right,
            default) | 'r' | 'd' (top → bottom, a hanging key) | 'u'. The wheel rides the wipe edge at data-wx / data-wy
            (0..1 across the part, default .5) scaled by data-ws (1 = 20 px radius); sparks trail it.
     swing  rotates about its top centre on a damped pendulum, starting at data-amp degrees (18) and settling in ~1.2 s.
            data-origin overrides the pivot ('50% 0%'; px from the part's box, e.g. '12px 0px'). data-swing="beat,…"
            on any part kicks it swinging again on each beat (a badge jolted by a denial).
     feed   slides out of a slot (clip-revealed), ~.45 s (data-dd seconds): data-dir 'u' (rises out of a slot at its
            bottom edge: a card from an encoder, default) | 'd' (drops out of a slot at its top edge: paper from a
            dispenser) | 'r' (out to the right of a slot at its left edge) | 'l'.
     tap    a quick press-in (scale .94, toward data-px / data-py px if given) + an LED ring pulse at the contact point,
            green by default, red with data-tone="r". data-tap="beat,beat" presses an already visible part on each beat,
            data-tone="g,r" colours each press. The ring sits at data-cx / data-cy (scene coordinates) or the part's box
            centre moved by its data-mv / data-mv2 offsets.
   TRAP (folio): a part animated by data attributes gets a CSS transform, which replaces its SVG transform attribute:
   never put data-b / data-mv / data-out / data-tap on a <g transform=…>; wrap it (KR helpers already do).

   ---------- window.KR: SVG string builders for scene items (scene coordinates). Every builder takes a trailing o:
     o.b        entrance beat (a cue-sheet name, "name+0.4", or seconds); o.fx overrides the builder's default fx
     o.out      fade-out beat (o.dim: opacity left, default 0) · o.on: class `on` from that beat · o.attr: raw attributes
     o.mv/o.dx/o.dy/o.dmv, o.mv2/o.dx2/o.dy2/o.d2: folio moves · o.tap/o.tapTone: presses (see tap) · o.swing: re-swings
     o.dir/o.amp/o.origin: passed to the fx · o.id: an id on the outer <g> (prefix it yourself: unique across the deck)
     o.sfx 'err' (o.sfxAt beat): the part shows an error or a refusal, so npm run sfx plays the error sound there, not a pop.
                errorSlip, a red reader LED and a red door display set it themselves (a lock plate's red: o.redSfx 'err'). A red X pill does
                not: most state a rule ("Never share"); give the ones that report a failure o.sfx 'err' ("DATABASE_URL not set").
   KR.brassKey(x, y, s, o)      a brass key hanging by its bow: (x, y) = bow centre, s scale (1 = 60 x 218 px, bow to tip).
                                o.rot degrees (0 = blade down), o.tone 'brass' | 'silver' | 'copper' (a leaked copy),
                                o.hook: true draws the pegboard hook through the bow, o.label: mono text under the tip,
                                o.tag: {text, logo?, icon?, w?, b?, len?} a paper tag tied to the bow, hanging under the
                                tip (enters on tag.b, default o.b + .45, swinging). Default fx: cut, dir 'd'.
   KR.paperTag(x, y, text, o)   a paper tag on a string: (x, y) = where the string is tied (the pivot); o.dx offsets the
                                tag sideways, o.len string length (30), o.w width (from the text), o.h (64), o.logo
                                (image url, a KR.logo round chip), o.icon (KR.ICONS name). Default fx: swing.
   KR.cabinet(x, y, w, h, o)    a wooden key cabinet: walnut body, dark title bar with the Pennyloop mark (o.mark: false
                                hides it) and o.title (Inter 800), o.sub (mono, right), an inner panel at (x + 20, y + 80,
                                w - 40, h - 100) with o.hooks small hooks along its top. Default fx: rise.
   KR.lockPlate(x, y, o)        a brass lock plate centred on (x, y), 64 x 72; o.state 'ok' (green rim) | 'r' (red);
                                o.red: beat it flashes red and stays; o.glow: beat it glows amber (a key turned).
   KR.keyCard(x, y, text, o)    a white plastic hotel key card centred on (x, y), 220 x 110 at o.s 1 (label 22 px: keep s ≥ .75): tone stripe
                                (o.tone a | t | g | r | b), the Pennyloop mark, a printed mono label, a mag stripe.
                                Default fx: feed, dir 'u' (put its bottom edge on the slot line: y = slotY - 55 s).
   KR.reader(x, y, o)           a wall card reader, (x, y) = its top centre, 64 x 112; o.led: [{b, tone: 'g' | 'r'}]
                                the LED turns that colour from b (a red X shows on 'r'). KR.tapAt(x, y) = its contact point.
   KR.door(x, y, w, h, o)       a hotel room door: frame, navy leaf with two panels, a brass number plate (o.num or o.name),
                                lever handle (o.handle 'r' | 'l', at .74 h), o.disp: [{b, text, tone}] a display strip at
                                .52 h that changes text on each beat (o.idle: its first text, 'no key yet'). Keep the
                                upper panel (.17-.47 h) for a badge, the lower (.67-.94 h) for a pill. Default fx: rise.
   KR.desk(x, y, w, o)          the front desk: counter top at y, o.h (150) tall; neon o.sign ('RECEPTION'), a brass plaque
                                o.plaque with o.logo; o.encoder: true puts a card encoder on the counter, its slot at
                                KR.slotOf(x, y, w) = [x + w / 2, y - 70]. Draw the encoder front after the cards
                                (o.encoder: 'front' draws only it) so a card feeds out of the slot. Default fx: rise.
   KR.cubbies(x, y, cols, rows, o)  a pigeon-hole key rack (o.cw 58, o.ch 46, gaps 7 / 8), brass room numbers (top row
                                rows*100 + 1 …), some hooks holding keys; o.lit: [{i (0-based, top-left first), b, tone}] stay
                                lit from b; o.sweep: beat the rack lights floor by floor like an elevator indicator.
   KR.badge(x, y, text, o)      an IAM role lanyard badge hanging from (x, y): strap, clip, white card 236 x 98 with a tone
                                header (o.head 'IAM role') and the role in mono. o.kind 'brass': a stamped brass tag instead
                                (look A). Default fx: swing.
   KR.pl(s) / KR.plSvg(x, y, s) / KR.plWord(s, fs)   the Pennyloop mark: an amber rounded square with a coin inside a
                                looping arrow (html <svg> / inside an SVG / mark + wordmark html).
   KR.arrow(a, z, o)            a straight arrow [x, y] → [x, y] with a filled arrowhead; o.cls a | b (brass) | t | g | r |
                                w | mu, o.dash, o.w stroke width (5); with o.b it draws on over o.d (.5 s) and the head lands.
   KR.pill(x, y, text, o)       a solid chip centred on (x, y): a filled tone circle with a glyph (o.icon, KR.ICONS) or a
                                logo (o.logo url, a KR.logo round chip, r 22 on a 52 px pill) + the text. No left accent border. o.tone, o.w, o.fs (22), o.mono.
   KR.errorSlip(x, y, w, lines, o)   a red-bordered dark panel of real error text in JetBrains Mono, 19 px (o.fs);
                                the text before the first ':' of a line is brighter. Height = 28 + 30 x lines. Default fx: feed 'd'.
   KR.masked(x, y, o)           a '••••' value chip centred on (x, y); o.label before the dots, o.n dots (4), o.tone (a).
   KR.logo(cx, cy, r, href, o)  a logo as a full round chip, never on a white disc or tile (preview 3; the rule is at the
                                helper): AWS service icons clipped to the circle, marks white on a brand-colour circle,
                                .env a yellow circle with a bold ".env". o.bg overrides the circle. KR.logoHtml(href, px) = the same as html.
   KR.cursor(x, y, o)           the macOS pointer, 24 px, hotspot at (x, y); o.hover [[on, off?], …] shows the pointing hand
                                while it rests on something clickable (instant swap). Wrap it in the group that moves it.
   KR.t(x, y, s, o)             text: o.cls (kr-lab | kr-sub | kr-m | kr-big …), o.a anchor, o.fs size, o.fill.
   KR.icon(name, x, y, s, col)  a 24-unit glyph from KR.ICONS (key lock check x server db shield user card msg jwt
                                phone cloud) centred on (x, y) at s px.
   KR.esc, KR.f1, KR.C (the palette), KR.TONE, KR.g(o, inner, fx) (wrap any markup in the beat attributes),
   KR.plus(beat, s) (a beat shifted by s seconds, one suffix: plus('tw', .45) → 'tw+0.45').
   Gradients for any scene: url(#kr-brass) url(#kr-wood) url(#kr-door) url(#kr-steel) url(#kr-desk) url(#kr-card). */
(function () {
  if (!window.SL || !window.FO) throw new Error('keyring: slate.js and folio.js must load first');
  const ON = !!(window.PROJECT && PROJECT.theme === 'keyring');
  const U = SL.util, cl = U.cl, eo = U.eo, f1 = U.f1;
  const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  const HS = n => { const s = Math.sin(n * 127.1 + 11.3) * 43758.5453; return s - Math.floor(s); };
  const SM = x => { x = cl(x, 0, 1); return x * x * (3 - 2 * x); };
  const EIO = x => { x = cl(x, 0, 1); return x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; };
  const BK = x => { x = cl(x, 0, 1); const c = 1.5; return 1 + (c + 1) * Math.pow(x - 1, 3) + c * Math.pow(x - 1, 2); };   // back-out, ~8% overshoot
  const isBeat = FO.isBeat, baseBeat = FO.baseBeat;

  /* the palette (keyring.css carries the same values as tokens) */
  const C = { amb: '#FFB347', brass: '#D4A752', brassD: '#7A5A22', brassL: '#F3D58A', paper: '#EFE6D2', paperD: '#B9AA88',
    ink: '#2A1E08', red: '#FF6B6B', grn: '#3DDC97', neon: '#7FE7FF', teal: '#5ED3E6', blue: '#7AB8FF', violet: '#C3A6FF',
    cream: '#F5F0E3', mute: '#B9C0CC', peg: '#0F1A15', navy: '#0B1330' };
  const TONE = { a: C.amb, t: C.teal, g: C.grn, r: C.red, b: C.blue, v: C.violet, w: C.cream, brass: C.brass };

  /* gradients shared by every scene (outside the ground: alpha captures hide the ground) */
  if (ON && typeof document !== 'undefined' && !document.getElementById('kr-defs')) {
    const lg = (id, stops, v = true) => `<linearGradient id="${id}" x1="0" y1="0" x2="${v ? 0 : 1}" y2="${v ? 1 : 0}">${stops.map(([o, c]) => `<stop offset="${o}" stop-color="${c}"/>`).join('')}</linearGradient>`;
    const d = document.createElement('div'); d.id = 'kr-defs'; d.style.cssText = 'position:absolute;width:0;height:0;overflow:hidden';
    d.innerHTML = '<svg width="0" height="0"><defs>' + lg('kr-brass', [[0, '#EBC777'], [1, '#C39A48']]) + lg('kr-wood', [[0, '#7A5530'], [1, '#4C3219']]) +
      lg('kr-door', [[0, '#22305A'], [1, '#161D3B']]) + lg('kr-steel', [[0, '#2E3858'], [.5, '#4A5680'], [1, '#2A3352']], false) +
      lg('kr-desk', [[0, '#4A2F1E'], [1, '#2A1A10']]) + lg('kr-card', [[0, '#F6F8FC'], [1, '#DCE3EE']]) + lg('kr-silver', [[0, '#E3E7EC'], [1, '#9EA6B2']]) +
      lg('kr-copper', [[0, '#F0A27A'], [1, '#B4603C']]) + '</defs></svg>';
    (document.body || document.documentElement).appendChild(d);
  }

  /* =========================== beat attributes =========================== */
  const A = (o, fx) => { let s = '';
    if (o.b != null) s += ` data-b="${o.b}" data-fx="${o.fx || fx || 'rise'}"`;
    if (o.out != null) s += ` data-out="${o.out}"${o.dim != null ? ` data-dim="${o.dim}"` : ''}`;
    if (o.on != null) s += ` data-on="${o.on}"${o.off != null ? ` data-off="${o.off}"` : ''}`;
    if (o.mv != null) s += ` data-mv="${o.mv}" data-dx="${o.dx || 0}" data-dy="${o.dy || 0}"${o.dmv ? ` data-dmv="${o.dmv}"` : ''}`;
    if (o.mv2 != null) s += ` data-mv2="${o.mv2}" data-dx2="${o.dx2 || 0}" data-dy2="${o.dy2 || 0}"${o.d2 ? ` data-d2="${o.d2}"` : ''}`;
    if (o.tap != null) s += ` data-tap="${[].concat(o.tap).join(',')}"`;
    if (o.tapTone != null) s += ` data-tone="${[].concat(o.tapTone).join(',')}"`;
    if (o.swing != null) s += ` data-swing="${[].concat(o.swing).join(',')}"`;
    ['dir', 'amp', 'origin', 'px', 'py', 'cx', 'cy', 'wx', 'wy', 'ws', 'dc', 'dd'].forEach(k => { if (o[k] != null) s += ` data-${k}="${o[k]}"`; });
    if (o.sfx) s += ` data-sfx="${o.sfx}"${o.sfxAt != null ? ` data-sfx-at="${o.sfxAt}"` : ''}`;   // scripts/typed.js → sfx-marks.json (o.sfx 'err': the error sound)
    if (o.id) s += ` id="${o.id}"`;
    if (o.attr) s += ' ' + o.attr;
    return s; };
  const g = (o, inner, fx) => `<g${A(o || {}, fx)}>${inner}</g>`;
  // a drawn prop (a key card, a door): its parts sit flush by design, so the probe's NEST padding check skips it
  const ill = o => Object.assign({}, o, { attr: ((o && o.attr) || '') + ' data-ill="1"' });
  /* a beat shifted by s seconds: 'tw' → 'tw+0.45', 'tw+0.2' → 'tw+0.65', 1.5 → 1.95 (one suffix, so beat lists stay clean) */
  const plus = (b, s) => { if (b == null) return undefined; if (typeof b === 'number' || /^-?[\d.]+$/.test(b)) return +(+b + s).toFixed(3);
    const m = /^(.+?)([+-][\d.]+)?$/.exec(String(b)), v = +((m[2] ? +m[2] : 0) + s).toFixed(3); return v ? `${m[1]}${v > 0 ? '+' : ''}${v}` : m[1]; };

  /* =========================== Pennyloop (the made-up fintech) ===========================
     An amber rounded square; inside, a coin (a dark disc with a slot) in a looping arrow that almost closes on itself:
     money that goes round. The wordmark is "Penny" in cream, "loop" in amber, Inter Display 800. */
  const PL = '<rect width="48" height="48" rx="13" fill="#FFB347"/><rect x="1.5" y="1.5" width="45" height="45" rx="11.5" fill="none" stroke="#FFD69A" stroke-width="1.5" opacity=".7"/>' +
    '<path d="M33.2 13.4A14 14 0 1 0 37.6 27.4" fill="none" stroke="#2A1606" stroke-width="3.8" stroke-linecap="round"/>' +
    '<path d="M39.6 21.2L37.9 31.6L31.1 25.4Z" fill="#2A1606"/><circle cx="24" cy="24" r="8" fill="#2A1606"/><circle cx="24" cy="24" r="5" fill="none" stroke="#FFB347" stroke-width="1.8"/>' +
    '<path d="M22 24h4" stroke="#FFB347" stroke-width="1.8" stroke-linecap="round"/>';
  const pl = (s = 40) => `<svg width="${s}" height="${s}" viewBox="0 0 48 48">${PL}</svg>`;
  const plSvg = (x, y, s = 48) => `<g transform="translate(${f1(x)} ${f1(y)}) scale(${(s / 48).toFixed(4)})">${PL}</g>`;
  const plWord = (s = 40, fs) => `<span class="kr-pl" style="font-size:${fs || Math.round(s * .78)}px">${pl(s)}<span>Penny<em>loop</em></span></span>`;

  /* =========================== glyphs =========================== */
  const ICONS = {
    key: 'M4 12a4 4 0 1 0 8 0a4 4 0 1 0-8 0M12 12h9M17 12v3.5M20.5 12v3.5', lock: 'M6 11h12v9H6zM8.5 11V8a3.5 3.5 0 0 1 7 0v3',
    check: 'M5 12.5l4.5 4.5L19 7.5', x: 'M6 6l12 12M18 6L6 18', server: 'M4 4h16v6H4zM4 14h16v6H4zM7.5 7h2M7.5 17h2',
    db: 'M4 6c0-1.7 3.6-3 8-3s8 1.3 8 3-3.6 3-8 3-8-1.3-8-3zM4 6v12c0 1.7 3.6 3 8 3s8-1.3 8-3V6M4 12c0 1.7 3.6 3 8 3s8-1.3 8-3',
    shield: 'M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z', user: 'M12 4a4 4 0 1 0 .01 0M4 21c1-4 4-6 8-6s7 2 8 6', card: 'M3 6h18v12H3zM3 10h18M6 15h4',
    msg: 'M4 5h16v11H9l-5 4z', jwt: 'M12 3l7 4v10l-7 4-7-4V7zM12 8v8M8.5 10l7 4M15.5 10l-7 4',
    phone: 'M8 2h8a2 2 0 0 1 2 2v16a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2zM11 18h2', cloud: 'M7 18a4.5 4.5 0 0 1-.5-9 6 6 0 0 1 11.5 1.5A3.75 3.75 0 0 1 17.5 18z',
  };
  const icon = (n, x, y, s = 24, col = '#0B0F14', sw = 2.2) => `<g transform="translate(${f1(x - s / 2)} ${f1(y - s / 2)}) scale(${(s / 24).toFixed(4)})"><path d="${ICONS[n]}" fill="none" stroke="${col}" stroke-width="${sw}" stroke-linecap="round" stroke-linejoin="round"/></g>`;

  /* =========================== logos in round chips ===========================
     where-api-keys-live preview 3 ("VERY" visible): a logo in a chip is a full circle with NO white disc or white tile behind
     it, and the mark fills it, readable at 960 x 540. One rule, decided by the file:
       aws    an AWS service icon (logos/aws/*, not the aws-logo wordmarks): the icon itself clipped to the circle at full
              size, its own orange / red / pink square becomes the round badge.
       env    the dotenv mark (logos/brands/dotenv): a yellow #F1D33C circle with a bold dark ".env" sized to fill it.
       own    a mark that is already round (Azure Key Vault): drawn at full size, nothing behind it.
       mark   everything else (GitHub, Vault, Stripe, Docker, the AWS wordmark...): a circle in the brand's colour (BRAND
              below; unknown marks on dark #0B0F14) with a thin light rim, the mark at 60 % of the circle in white (or in its
              own colour where BRAND says keep: Vault's yellow on black).
     KR.logo(cx, cy, r, href, o) draws one inside an SVG scene; KR.logoHtml(href, px) is the same chip as html (rows, cards).
     keyring.css + the style injected below apply the same rule to slate's own logo tiles (.sl-ov .lt, chips, cf-chip). */
  const BRAND = { github: ['#0B0F14'], githubactions: ['#2088FF'], git: ['#F03C2E'], stripe: ['#635BFF'], vault: ['#000000', 1],
    hashicorp: ['#000000'], docker: ['#2496ED'], kubernetes: ['#326CE5'], postgresql: ['#4169E1'], twilio: ['#F22F46'],
    nextdotjs: ['#000000'], vite: ['#9135FF'], typescript: ['#3178C6'], jenkins: ['#D24939'], nodedotjs: ['#5FA04E'],
    npm: ['#CB3837'], googlecloud: ['#4285F4'], 'google-secret-manager': ['#4285F4'], 'aws-logo-dark': ['#232F3E'],
    'aws-logo-white': ['#232F3E'], youtube: ['#FF0000'], instagram: ['#E4405F'], facebook: ['#0866FF'], dotenv: ['#F1D33C'] };
  const OWN = ['azure-key-vault'];
  const lgName = h => String(h).replace(/[?#].*$/, '').split('/').pop().replace(/\.svg$/, '');
  const lgKind = h => { const n = lgName(h); return /\/logos\/aws\//.test(h) && !/^aws-logo/.test(n) ? 'aws' : n === 'dotenv' ? 'env' : OWN.includes(n) ? 'own' : 'mark'; };
  const RIM = 'rgba(245,240,227,.38)';
  const lgChip = (cx, cy, r, href, o = {}) => { const k = lgKind(href), n = lgName(href), b = BRAND[n] || [o.bg || '#0B0F14'];
    if (k === 'aws') return `<g class="kr-ic"><image href="${href}" x="${f1(cx - r)}" y="${f1(cy - r)}" width="${f1(2 * r)}" height="${f1(2 * r)}" style="clip-path:circle(50%)"/></g>`;
    if (n === 'azure-key-vault') return `<g class="kr-ic"><circle cx="${f1(cx)}" cy="${f1(cy)}" r="${f1(r)}" fill="#0078D4" stroke="${RIM}" stroke-width="${f1(Math.max(1.5, r / 14))}"/>` + icon('key', cx, cy, r * 1.3, '#FFC83D', 3) + '</g>';
    if (n === 'twilio') { const R = r * .5, d = r * .12, q = r * .17;   // twilio.svg is a wordmark: the round mark (ring + four dots), white on Twilio red
      return `<g class="kr-ic"><circle cx="${f1(cx)}" cy="${f1(cy)}" r="${f1(r)}" fill="#F22F46" stroke="${RIM}" stroke-width="${f1(Math.max(1.5, r / 14))}"/>` +
        `<circle cx="${f1(cx)}" cy="${f1(cy)}" r="${f1(R)}" fill="none" stroke="#FFFFFF" stroke-width="${f1(r * .1)}"/>` +
        [[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([a, b]) => `<circle cx="${f1(cx + a * q)}" cy="${f1(cy + b * q)}" r="${f1(d)}" fill="#FFFFFF"/>`).join('') + '</g>'; }
    if (k === 'own') return `<g class="kr-ic"><image href="${href}" x="${f1(cx - r)}" y="${f1(cy - r)}" width="${f1(2 * r)}" height="${f1(2 * r)}"/></g>`;
    if (k === 'env') return `<g class="kr-ic"><circle cx="${f1(cx)}" cy="${f1(cy)}" r="${f1(r)}" fill="#F1D33C"/>` +
      `<text x="${f1(cx)}" y="${f1(cy + r * .26)}" text-anchor="middle" style="font:900 ${f1(r * .74)}px Inter,sans-serif;fill:#1A1406;letter-spacing:-.02em">.env</text></g>`;
    const s = r * (/^aws-logo/.test(n) ? 1.7 : 1.2), src = n === 'aws-logo-dark' ? href.replace('aws-logo-dark', 'aws-logo-white') : href;
    return `<g class="kr-ic"><circle cx="${f1(cx)}" cy="${f1(cy)}" r="${f1(r)}" fill="${o.bg || b[0]}" stroke="${RIM}" stroke-width="${f1(Math.max(1.5, r / 14))}"/>` +
      `<image href="${src}" x="${f1(cx - s / 2)}" y="${f1(cy - s / 2)}" width="${f1(s)}" height="${f1(s)}"${b[1] || /aws-logo/.test(n) ? '' : ' style="filter:brightness(0) invert(1)"'}/></g>`; };
  const logoHtml = (href, px = 52) => { const k = lgKind(href), n = lgName(href), b = BRAND[n] || ['#0B0F14'];
    const box = `display:inline-grid;place-items:center;flex:none;width:${px}px;height:${px}px;border-radius:50%;overflow:hidden;vertical-align:middle;`;
    if (k === 'aws' || k === 'own') return `<span class="kr-lg" style="${box}"><img src="${href}" alt="" style="width:100%;height:100%;display:block"></span>`;
    if (n === 'azure-key-vault') return `<span class="kr-lg" style="${box}background:#0078D4;box-shadow:inset 0 0 0 2px ${RIM}"><svg viewBox="0 0 24 24" width="${Math.round(px * .65)}" height="${Math.round(px * .65)}"><path d="${ICONS.key}" fill="none" stroke="#FFC83D" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg></span>`;
    if (n === 'twilio') return `<span class="kr-lg" style="${box}background:#F22F46"><svg viewBox="-10 -10 20 20" width="${px}" height="${px}"><circle r="5" fill="none" stroke="#fff" stroke-width="1"/>${[[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([a, b]) => `<circle cx="${a * 1.7}" cy="${b * 1.7}" r="1.2" fill="#fff"/>`).join('')}</svg></span>`;
    if (k === 'env') return `<span class="kr-lg" style="${box}background:#F1D33C;font:900 ${Math.round(px * .37)}px Inter,sans-serif;color:#1A1406;letter-spacing:-.02em">.env</span>`;
    const src = n === 'aws-logo-dark' ? href.replace('aws-logo-dark', 'aws-logo-white') : href;
    return `<span class="kr-lg" style="${box}background:${b[0]};box-shadow:inset 0 0 0 2px ${RIM}"><img src="${src}" alt="" style="width:${/^aws-logo/.test(n) ? 85 : 60}%;height:${/^aws-logo/.test(n) ? 85 : 60}%;display:block;${b[1] || /aws-logo/.test(n) ? '' : 'filter:brightness(0) invert(1)'}"></span>`; };
  /* slate's own html logo tiles (.sl-ov .lt rows, .k-chips, .cf-chip, the bistro rows) follow the same rule: one style from the table */
  if (ON && typeof document !== 'undefined' && !document.getElementById('kr-logo-css')) {
    // .lt (an over row's tile) is the circle itself; the chip images (.k-chips, .cf-chip) are their own circles (padding)
    const S = '#stage.theme-keyring ', LT = S + '.sl-ov .lt', IM = [LT + ' img', S + '.k-chips .ch img', S + '.cf-chip img'];
    const all = q => IM.map(i => i + q).join(','), isAws = '[src*="/logos/aws/"]:not([src*="aws-logo"])';
    let css = `${LT}{border-radius:50%;background:#0B0F14;box-shadow:inset 0 0 0 2px ${RIM};overflow:hidden}` +
      `${LT} img{width:60%;height:60%;object-fit:contain;filter:brightness(0) invert(1)}` +
      `${S}.k-chips .ch img,${S}.cf-chip img{background:#0B0F14;border-radius:50%;padding:20%;box-sizing:border-box;object-fit:contain;filter:brightness(0) invert(1)}` +
      `${LT}:has(img${isAws}){background:none;box-shadow:none}${all(isAws)}{width:100%;height:100%;padding:0;background:none;filter:none}`;
    Object.keys(BRAND).forEach(n => { const q = `[src$="/${n}.svg"]`;
      css += `${LT}:has(img${q}){background:${BRAND[n][0]}}${S}.k-chips .ch img${q},${S}.cf-chip img${q}{background:${BRAND[n][0]}}`;
      if (BRAND[n][1] || /aws-logo/.test(n)) css += `${all(q)}{filter:none}`; });
    OWN.forEach(n => { const q = `[src$="/${n}.svg"]`; css += `${LT}:has(img${q}){background:none;box-shadow:none}${all(q)}{width:100%;height:100%;padding:0;background:none;filter:none}`; });
    // the dotenv mark is a yellow square with a tiny ".ENV": on its own yellow circle, at full size so the word reads
    css += `${all('[src$="/dotenv.svg"]')}{width:100%;height:100%;padding:0;filter:none}`;
    // the AWS wordmark tile: the dark-ink variant reads only on white, so it goes white on its navy circle
    css += `${all('[src$="/aws-logo-dark.svg"]')}{filter:brightness(0) invert(1)}${LT} img[src*="/aws-logo"]{width:88%;height:88%}${S}.k-chips .ch img[src*="/aws-logo"],${S}.cf-chip img[src*="/aws-logo"]{padding:4%}`;
    // the AWS wordmark files carry wide margins: drawn bigger so the smile reads
    const st = document.createElement('style'); st.id = 'kr-logo-css'; st.textContent = css; (document.head || document.documentElement).appendChild(st);
  }

  /* =========================== text =========================== */
  const t = (x, y, s, o = {}) => `<text class="${o.cls || 'kr-lab'}" x="${f1(x)}" y="${f1(y)}" text-anchor="${o.a || 'middle'}"${o.fs || o.fill || o.w ? ` style="${o.fs ? `font-size:${o.fs}px;` : ''}${o.fill ? `fill:${o.fill};` : ''}${o.w ? `font-weight:${o.w};` : ''}"` : ''}>${s}</text>`;
  const textW = (s, fs, mono) => String(s).replace(/<[^>]+>/g, '').replace(/&[a-z]+;/g, 'x').length * fs * (mono ? .6 : .56);

  /* =========================== look A props =========================== */
  const KEY = (fill, stroke, hi) => `<circle r="30" fill="${fill}" stroke="${stroke}" stroke-width="3"/><circle r="9" fill="#0B120E"/>` +
    `<circle r="22" fill="none" stroke="${hi}" stroke-opacity=".45" stroke-width="2"/>` +
    `<rect x="-10" y="26" width="20" height="146" fill="${fill}" stroke="${stroke}" stroke-width="2.5"/>` +
    `<path d="M10 88L24 96V106L14 112L24 120V132L14 138L24 146V158L10 166Z" fill="${fill}" stroke="${stroke}" stroke-width="2.5" stroke-linejoin="round"/>` +
    `<path d="M-10 172H10L0 188Z" fill="${fill}" stroke="${stroke}" stroke-width="2.5" stroke-linejoin="round"/>` +
    `<path d="M-3 32V166" stroke="${hi}" stroke-opacity=".55" stroke-width="3"/>`;
  const KTONE = { brass: ['url(#kr-brass)', C.brassD, C.brassL], silver: ['url(#kr-silver)', '#5F6773', '#FFFFFF'], copper: ['url(#kr-copper)', '#6E2E18', '#FFD2BC'] };
  const brassKey = (x, y, s = 1, o = {}) => {
    const tn = KTONE[o.tone || 'brass'] || KTONE.brass, rot = o.rot || 0;
    const body = `<g transform="translate(${f1(x)} ${f1(y)}) rotate(${rot}) scale(${s})">${KEY(...tn)}</g>`;
    const hook = o.hook ? `<path d="M${f1(x)} ${f1(y - 46 * s)}V${f1(y - 4 * s)}q0 ${f1(8 * s)} ${f1(8 * s)} ${f1(8 * s)}" fill="none" stroke="#9AA59F" stroke-width="${f1(Math.max(3, 5 * s))}" stroke-linecap="round"/>` +
      `<circle cx="${f1(x)}" cy="${f1(y - 46 * s)}" r="${f1(5 * s)}" fill="#2B3A33" stroke="#9AA59F" stroke-width="2"/>` : '';
    const ko = Object.assign({ dir: rot ? (Math.abs(rot) === 90 ? (rot > 0 ? 'r' : 'l') : 'd') : 'd', wx: .78 }, o);
    let out = g(Object.assign({}, ko, { b: o.b, fx: o.fx || (o.b != null ? 'cut' : undefined) }), body) + hook;
    if (o.label) out += g({ b: plus(o.b, .35), fx: 'fade' }, t(x, y + 214 * s, esc(o.label), { cls: 'kr-sub' }));
    if (o.tag) { const tg = typeof o.tag === 'string' ? { text: o.tag } : o.tag, len = tg.len || 178 * s;
      out += paperTag(x - 22 * s, y + 10 * s, tg.text, Object.assign({ dx: 22 * s, len, b: tg.b != null ? tg.b : plus(o.b, .45), amp: tg.amp || 12 }, tg)); }
    return out; };
  const paperTag = (x, y, text, o = {}) => {
    const fs = o.fs || 22, mark = o.logo || o.icon, w = o.w || Math.round(textW(text, fs, true) + 40 + (mark ? 50 : 0)), h = o.h || 64, len = o.len != null ? o.len : 30, dx = o.dx || 0;
    const L = dx - w / 2, hole = len + 13, ty = len + h - 17;
    const tx = mark ? L + 66 : dx, anc = mark ? 'start' : 'middle';
    const logo = o.logo ? lgChip(L + 32, len + 39, 21, o.logo)
      : o.icon ? `<g class="kr-ic"><circle cx="${f1(L + 32)}" cy="${f1(len + 39)}" r="19" fill="${TONE[o.tone || 'a']}"/>${icon(o.icon, L + 32, len + 39, 20, '#1A1206', 2.4)}</g>` : '';
    const inner = `<path d="M0 0L${f1(dx)} ${f1(hole)}" stroke="#E8DCC0" stroke-width="2.5" fill="none"/>` +
      `<rect class="kr-bx" pathLength="1" x="${f1(L)}" y="${f1(len)}" width="${w}" height="${h}" rx="9" fill="${C.paper}" stroke="${C.paperD}" stroke-width="2"/>` +
      `<path d="M${f1(L + 10)} ${f1(len + 4)}H${f1(L + w - 10)}" stroke="#FFFFFF" stroke-opacity=".5" stroke-width="2"/>` +
      `<circle cx="${f1(dx)}" cy="${f1(hole)}" r="6" fill="#1A2620" stroke="${C.paperD}" stroke-width="3"/>` + logo +
      `<text class="kr-tag" x="${f1(tx)}" y="${f1(ty)}" text-anchor="${anc}"${o.fs ? ` style="font-size:${fs}px"` : ''}>${esc(text)}</text>`;
    // the pivot (where the string is tied) is the top of the part's box: the swing turns about it
    const ox = -Math.min(0, L);
    return g(Object.assign({ origin: `${f1(ox)}px 0px` }, o, { b: o.b, fx: o.fx || 'swing' }), `<g transform="translate(${f1(x)} ${f1(y)})">${inner}</g>`, 'swing'); };
  const cabinet = (x, y, w, h, o = {}) => {
    const hooks = o.hooks ? Array.from({ length: o.hooks }, (_, k) => { const hx = x + 40 + (k + .5) * (w - 80) / o.hooks;
      return `<path d="M${f1(hx)} ${y + 94}V${y + 106}q0 6 6 6" stroke="#6B5A45" stroke-width="4" fill="none" stroke-linecap="round"/>`; }).join('') : '';
    const inner = `<rect class="kr-bx" pathLength="1" x="${x}" y="${y}" width="${w}" height="${h}" rx="16" fill="url(#kr-wood)" stroke="#2A1A0E" stroke-width="4"/>` +
      `<path d="M${x + 16} ${y + 4}H${x + w - 16}" stroke="#A0784A" stroke-width="2" opacity=".6"/>` +
      `<path d="M${x} ${y + 64}V${y + 16}a16 16 0 0 1 16-16H${x + w - 16}a16 16 0 0 1 16 16V${y + 64}Z" fill="#2E1D10"/>` +
      (o.mark === false ? '' : plSvg(x + 18, y + 10, 44)) +
      t(o.mark === false ? x + 22 : x + 76, y + 43, esc(o.title || 'Pennyloop'), { cls: 'kr-cab', a: 'start' }) +
      (o.sub ? t(x + w - 22, y + 41, esc(o.sub), { cls: 'kr-cabs', a: 'end' }) : '') +
      `<rect x="${x + 20}" y="${y + 80}" width="${w - 40}" height="${h - 100}" rx="10" fill="#1B130C" stroke="#3A2716" stroke-width="3"/>` + hooks +
      `<circle cx="${x + 10}" cy="${y + h / 2}" r="3.5" fill="#2A1A0E"/><circle cx="${x + w - 10}" cy="${y + h / 2}" r="3.5" fill="#2A1A0E"/>`;
    return g(o, inner, 'rise'); };
  const lockPlate = (x, y, o = {}) => {
    const rim = o.state === 'ok' ? C.grn : o.state === 'r' ? C.red : C.brassD;
    const body = `<rect x="-32" y="-36" width="64" height="72" rx="14" fill="url(#kr-brass)" stroke="${rim}" stroke-width="${o.state ? 4 : 3}"/>` +
      `<circle cy="-6" r="9" fill="#120D06"/><path d="M-5 -2H5L7 18H-7Z" fill="#120D06"/><circle cx="-22" cy="-26" r="3" fill="${C.brassD}"/><circle cx="22" cy="26" r="3" fill="${C.brassD}"/>`;
    const glow = o.glow != null ? g({ b: o.glow, fx: 'fade', out: plus(o.glow, .7) }, `<rect x="-32" y="-36" width="64" height="72" rx="14" fill="#FFD27A" opacity=".75"/>`) : '';
    const red = o.red != null ? g({ b: o.red, fx: 'fade', sfx: o.redSfx }, `<rect x="-32" y="-36" width="64" height="72" rx="14" fill="${C.red}" opacity=".7"/><circle cy="-6" r="9" fill="#2A0A0A"/><path d="M-5 -2H5L7 18H-7Z" fill="#2A0A0A"/>`) : '';
    return g(o, `<g transform="translate(${f1(x)} ${f1(y)})">${body}${glow}${red}</g>`, 'pop'); };

  /* =========================== look B props =========================== */
  const keyCard = (x, y, text, o = {}) => {
    const s = o.s || 1, col = TONE[o.tone || 'a'] || o.tone;
    const body = `<rect class="kr-bx" pathLength="1" x="-110" y="-55" width="220" height="110" rx="11" fill="url(#kr-card)" stroke="#C3CCDD" stroke-width="1.5"/>` +
      `<path d="M-110 -32V-44a11 11 0 0 1 11-11H99a11 11 0 0 1 11 11V-32Z" fill="${col}"/>` + plSvg(-101, -53, 19) +
      `<text class="kr-card" x="0" y="${o.sub ? -2 : 7}" text-anchor="middle">${esc(text)}</text>` +
      (o.sub ? `<text class="kr-cards" x="0" y="18" text-anchor="middle">${esc(o.sub)}</text>` : '') +
      `<rect x="-110" y="24" width="220" height="17" fill="#1A1F2E"/>`;
    return g(ill(Object.assign({ dir: 'u' }, o)), `<g transform="translate(${f1(x)} ${f1(y)}) scale(${s})">${body}</g>`, 'feed'); };
  const tapAt = (x, y) => [x, y + 66];
  const reader = (x, y, o = {}) => {
    const leds = (o.led || []).map((l, i, all) => { const col = l.tone === 'r' ? C.red : C.grn, nx = all[i + 1];
      return g({ b: l.b, fx: 'fade', out: nx ? nx.b : undefined, sfx: l.tone === 'r' ? 'err' : undefined }, `<circle cx="${f1(x)}" cy="${f1(y + 24)}" r="11" fill="${col}"/><circle cx="${f1(x - 3)}" cy="${f1(y + 21)}" r="3.5" fill="#FFFFFF" opacity=".6"/>` +
        (l.tone === 'r' ? `<rect x="${f1(x - 22)}" y="${f1(y + 46)}" width="44" height="54" rx="6" fill="#3A0E18"/><path d="M${f1(x - 10)} ${f1(y + 63)}l20 20M${f1(x + 10)} ${f1(y + 63)}l-20 20" stroke="${C.red}" stroke-width="5" stroke-linecap="round"/>` : '')); }).join('');
    const body = `<rect x="${f1(x - 32)}" y="${f1(y)}" width="64" height="112" rx="12" fill="#121A2E" stroke="#3A4A72" stroke-width="2.5"/>` +
      `<circle cx="${f1(x)}" cy="${f1(y + 24)}" r="11" fill="#3A4562" stroke="#0A0F1C" stroke-width="3"/>` +
      `<rect x="${f1(x - 22)}" y="${f1(y + 46)}" width="44" height="54" rx="6" fill="#1B2540"/>` +
      `<path d="M${f1(x - 9)} ${f1(y + 64)}a12 12 0 0 1 18 0M${f1(x - 14)} ${f1(y + 58)}a19 19 0 0 1 28 0" fill="none" stroke="#8090B0" stroke-width="2.5" stroke-linecap="round"/>` +
      `<circle cx="${f1(x)}" cy="${f1(y + 72)}" r="3" fill="#8090B0"/>` + leds;
    return g(o, body, 'fade'); };
  const door = (x, y, w, h, o = {}) => {
    const cx = x + w / 2, hr = o.handle === 'l' ? x + 34 : x + w - 34;
    // the lever sits under the display strip, clear of it (it overlapped a short door's "Expired" strip)
    const hy = o.disp ? Math.max(h * .74, h * .52 + 52 + 20) : h * .74;
    const disp = o.disp ? (() => { const st = [{ b: null, text: o.idle || 'no key yet', tone: null }].concat(o.disp);
      return `<rect x="${f1(x + 18)}" y="${f1(y + h * .52)}" width="${w - 36}" height="52" rx="8" fill="#050913" stroke="#2B3760" stroke-width="2"/>` +
        st.map((d, i) => { const nx = st[i + 1], col = d.tone ? TONE[d.tone] : '#A3ACC4';
          const tx = `<text class="kr-disp" x="${f1(cx)}" y="${f1(y + h * .52 + 34)}" text-anchor="middle" style="fill:${col}">${esc(d.text)}</text>`;
          return d.b == null ? g({ out: nx ? nx.b : undefined }, tx) : g({ b: d.b, fx: 'fade', out: nx ? nx.b : undefined, sfx: d.tone === 'r' ? 'err' : undefined }, tx); }).join(''); })() : '';
    const plate = o.num || o.name || '';
    const body = `<rect x="${x - 16}" y="${y - 16}" width="${w + 32}" height="${h + 24}" rx="8" fill="#141A31" stroke="#2C2A4E" stroke-width="3"/>` +
      `<rect class="kr-bx" pathLength="1" x="${x}" y="${y}" width="${w}" height="${h}" rx="5" fill="url(#kr-door)" stroke="#3A4874" stroke-width="2"/>` +
      `<rect x="${x + 22}" y="${f1(y + h * .17)}" width="${w - 44}" height="${f1(h * .3)}" rx="6" fill="none" stroke="#33406C" stroke-width="2"/>` +
      `<rect x="${x + 22}" y="${f1(y + h * .67)}" width="${w - 44}" height="${f1(h * .27)}" rx="6" fill="none" stroke="#33406C" stroke-width="2"/>` +
      (plate ? `<rect x="${x + 18}" y="${y + 16}" width="${w - 36}" height="44" rx="6" fill="url(#kr-brass)" stroke="${C.brassD}" stroke-width="1.5"/>` +
        t(cx, y + 45, esc(plate), { cls: 'kr-plate' }) : '') +
      `<circle cx="${f1(hr)}" cy="${f1(y + hy)}" r="12" fill="url(#kr-brass)"/>` +
      `<rect x="${f1(o.handle === 'l' ? hr - 6 : hr - 46)}" y="${f1(y + hy - 7)}" width="52" height="14" rx="7" fill="url(#kr-brass)"/>` +
      `<rect x="${x + 12}" y="${y + h - 20}" width="${w - 24}" height="8" rx="3" fill="${C.brass}" opacity=".5"/>` + disp;
    return g(ill(o), body, 'rise'); };
  const slotOf = (x, y, w) => [x + w / 2, y - 70];
  const encoder = (cx, top) => `<rect x="${f1(cx - 84)}" y="${f1(top)}" width="168" height="70" rx="10" fill="#222C4C" stroke="#46548A" stroke-width="2"/>` +
    `<rect x="${f1(cx - 68)}" y="${f1(top - 3)}" width="136" height="8" rx="4" fill="#05070F"/>` +
    `<circle cx="${f1(cx + 62)}" cy="${f1(top + 24)}" r="6" fill="#3A4562"/>` + t(cx - 12, top + 30, 'card encoder', { cls: 'kr-enc' }) +
    `<rect x="${f1(cx - 68)}" y="${f1(top + 44)}" width="136" height="14" rx="4" fill="#141B33"/>`;
  const desk = (x, y, w, o = {}) => {
    const h = o.h || 150, cx = x + w / 2, sign = o.sign != null ? o.sign : 'RECEPTION';
    const plq = o.plaque ? (() => { const pw = Math.round(textW(o.plaque, 23) + 48 + (o.logo ? 46 : 0));
      return `<rect x="${f1(cx - pw / 2)}" y="${y + h - 58}" width="${pw}" height="44" rx="6" fill="url(#kr-brass)" stroke="${C.brassD}" stroke-width="1.5"/>` +
        (o.logo ? lgChip(cx - pw / 2 + 27, y + h - 36, 18, o.logo) : '') +
        t(o.logo ? cx + 23 : cx, y + h - 28, esc(o.plaque), { cls: 'kr-plq' }); })() : '';
    const body = `<rect x="${x}" y="${y + 10}" width="${w}" height="${h - 10}" fill="url(#kr-desk)" stroke="#5E3D26" stroke-width="2"/>` +
      `<rect x="${x - 14}" y="${y}" width="${w + 28}" height="16" rx="5" fill="#6B4630"/><path d="M${x - 8} ${y + 3}H${x + w + 8}" stroke="#B88A5E" stroke-width="2" opacity=".6"/>` +
      `<path d="M${x + 24} ${y + 26}V${y + h - 10}M${x + w - 24} ${y + 26}V${y + h - 10}" stroke="#3A2416" stroke-width="2"/>` +
      (sign ? `<ellipse cx="${f1(cx)}" cy="${y + 48}" rx="${f1(Math.min(w * .46, 320))}" ry="30" fill="${C.neon}" opacity=".045"/>` +
        `<text class="kr-neon kr-neon-g" x="${f1(cx)}" y="${y + 62}" text-anchor="middle">${esc(sign)}</text>` +
        `<text class="kr-neon" x="${f1(cx)}" y="${y + 62}" text-anchor="middle">${esc(sign)}</text>` : '') + plq;
    const enc = o.encoder === true ? encoder(cx, y - 70) : '';
    if (o.encoder === 'front') return g(o, encoder(cx, y - 70), 'fade');
    return g(o, body + enc, 'rise'); };
  const cubbies = (x, y, cols, rows, o = {}) => {
    const cw = o.cw || 58, ch = o.ch || 46, gx = o.gx != null ? o.gx : 7, gy = o.gy != null ? o.gy : 8, W = cols * (cw + gx) - gx, H = rows * (ch + gy) - gy;
    let cells = '';
    for (let r = 0; r < rows; r++) for (let k = 0; k < cols; k++) {
      const cx = x + k * (cw + gx), cy = y + r * (ch + gy), i = r * cols + k, order = ((rows - 1 - r) * cols + k) / (rows * cols);
      const key = (i * 7) % 5 < 3 ? `<rect x="${cx + cw / 2 - 15}" y="${cy + ch - 13}" width="30" height="5" rx="2" fill="#2A3556"/>` : '';
      cells += `<g class="kr-cell" data-i="${order.toFixed(4)}"><rect x="${cx}" y="${cy}" width="${cw}" height="${ch}" rx="4" fill="#070B18" stroke="#26304F" stroke-width="2"/>` +
        `<rect class="lt" x="${cx}" y="${cy}" width="${cw}" height="${ch}" rx="4"/>${key}<text class="kr-num" x="${cx + cw / 2}" y="${cy + 22}" text-anchor="middle">${rows - r}0${k + 1}</text></g>`;
    }
    const lit = (o.lit || []).map(l => { const r = Math.floor(l.i / cols), k = l.i % cols, cx = x + k * (cw + gx), cy = y + r * (ch + gy);
      return g({ b: l.b, fx: 'fade' }, `<rect x="${cx}" y="${cy}" width="${cw}" height="${ch}" rx="4" fill="${TONE[l.tone || 'a']}" opacity=".92"/>` +
        `<text class="kr-num on" x="${cx + cw / 2}" y="${cy + 22}" text-anchor="middle">${rows - r}0${k + 1}</text><rect x="${cx + cw / 2 - 15}" y="${cy + ch - 13}" width="30" height="5" rx="2" fill="#1A1206"/>`); }).join('');
    const body = `<rect x="${x - 14}" y="${y - 12}" width="${W + 28}" height="${H + 24}" rx="8" fill="#0D1226" stroke="#6A5434" stroke-width="3"/>` +
      `<g${o.sweep != null ? ` data-sweep="${o.sweep}" data-d="${o.sd || 1.2}"` : ''}>${cells}</g>` + lit;
    return g(o, body, 'fade'); };
  const badge = (x, y, text, o = {}) => {
    const col = TONE[o.tone || 't'] || o.tone;
    let body;
    if (o.kind === 'brass') { const w = o.w || Math.round(textW(text, 22, true) + 56);
      body = `<path d="M0 0V10" stroke="${C.brassD}" stroke-width="3"/><circle r="6" fill="#120D06" stroke="${C.brass}" stroke-width="3"/>` +
        `<rect x="${f1(-w / 2)}" y="10" width="${w}" height="48" rx="8" fill="url(#kr-brass)" stroke="${C.brassD}" stroke-width="2.5"/>` +
        `<circle cx="${f1(-w / 2 + 16)}" cy="34" r="4" fill="${C.brassD}"/><circle cx="${f1(w / 2 - 16)}" cy="34" r="4" fill="${C.brassD}"/>` +
        `<text class="kr-role" y="42" text-anchor="middle">${esc(text)}</text>`; }
    else { const w = o.w || Math.max(236, Math.round(textW(text, 22, true) + 44));
      body = `<path d="M${f1(-w * .3)} 44L0 0L${f1(w * .3)} 44" fill="none" stroke="${col}" stroke-width="6" stroke-linejoin="round"/>` +
        `<circle r="6" fill="${C.brass}"/>` +
        `<rect x="${f1(-w / 2)}" y="42" width="${w}" height="98" rx="10" fill="#F4F1EA"/>` +
        `<path d="M${f1(-w / 2)} 72V52a10 10 0 0 1 10-10H${f1(w / 2 - 10)}a10 10 0 0 1 10 10V72Z" fill="${col}"/>` +
        `<rect x="-16" y="36" width="32" height="12" rx="4" fill="#8E97AE"/>` +
        `<text class="kr-bh" y="65" text-anchor="middle">${esc(o.head || 'IAM role')}</text>` +
        `<text class="kr-role" y="113" text-anchor="middle">${esc(text)}</text>`; }
    return g(Object.assign({ origin: '50% 0%' }, o), `<g transform="translate(${f1(x)} ${f1(y)})">${body}</g>`, 'swing'); };

  /* =========================== shared parts =========================== */
  const AH = { a: C.amb, b: C.brass, t: C.teal, g: C.grn, r: C.red, w: C.cream, mu: '#7D8798', v: C.violet };
  const arrow = (a, z, o = {}) => { const [x1, y1] = a, [x2, y2] = z, ang = Math.atan2(y2 - y1, x2 - x1), sw = o.w || 5, L = 12 + sw * 2.4, Wd = 6 + sw * 1.3;
    const bx = x2 - Math.cos(ang) * L, by = y2 - Math.sin(ang) * L;   // the shaft stops under the head
    const head = `M${f1(x2)} ${f1(y2)}L${f1(bx + Math.sin(ang) * Wd)} ${f1(by - Math.cos(ang) * Wd)}L${f1(bx - Math.sin(ang) * Wd)} ${f1(by + Math.cos(ang) * Wd)}Z`;
    const cls = o.cls || 'a', ad = o.d ? +o.d : .45, at = o.b != null && !o.dash ? ` data-draw="${o.b}" pathLength="1" data-d="${ad}"` : '';
    if (o.b != null && o.dash) { const dir = Math.abs(x2 - x1) >= Math.abs(y2 - y1) ? (x2 >= x1 ? 'l' : 'r') : (y2 >= y1 ? 'd' : 'u');
      return g({ b: o.b, fx: 'cut', dir, ws: 0, dc: o.d || .5, attr: o.g }, arrow(a, z, Object.assign({}, o, { b: null, g: null }))); }
    return `<g${o.g ? ' ' + o.g : ''}><path class="kr-ln ${cls}${o.dash ? ' dash' : ''}" style="stroke-width:${sw}px" d="M${f1(x1)} ${f1(y1)}L${f1(bx)} ${f1(by)}"${at}/>` +
      `<path class="kr-ah" fill="${AH[cls] || cls}" d="${head}"${o.b != null ? ` data-b="${plus(o.b, +(ad * .82).toFixed(3))}" data-fx="pop"` : ''}/></g>`; };
  const pill = (x, y, text, o = {}) => {
    /* never narrower than its content: an o.w below the text's width ran the text into the right border (where-api-keys-live
       master review, "Stops at checkout": "more padding right and not touch border"). Measured: Inter 700 runs .39-.58 em a
       character, textW assumes .56, so x .93 leaves >= ~10 px in the worst case and ~30 px typically */
    const fs = o.fs || 22, h = o.h || 52, mk = o.icon || o.logo, need = Math.round(textW(text, fs, o.mono) * (o.mono ? 1 : .93) + (mk ? 56 + 30 : 60)), w = Math.max(o.w || 0, need), L = x - w / 2, col = TONE[o.tone || 'a'] || o.tone;
    /* the icon circle fits the pill: centred h/2 in from the left end, 5 px clear top and bottom (a 34 px pill drew a 36 px
       circle that spilled over its edge, where-api-keys-live preview 2: "icons should come to the left a bit"); 52 px pills unchanged */
    const ir = o.logo ? Math.min(22, h / 2 - 4) : Math.min(18, h / 2 - 5), icx = L + Math.min(26, h / 2), ik = ir / 18;
    const chip = o.logo ? lgChip(icx, y, ir, o.logo)
      : o.icon ? `<g class="kr-ic"><circle cx="${f1(icx)}" cy="${f1(y)}" r="${f1(ir)}" fill="${col}"/>${icon(o.icon, icx, y, 20 * ik, '#0B0F14', 2.4)}</g>` : '';
    const body = `<rect class="kr-bx" pathLength="1" x="${f1(L)}" y="${f1(y - h / 2)}" width="${w}" height="${h}" rx="${o.rx != null ? o.rx : h / 2}" fill="${o.fill || '#151A22'}" stroke="${o.stroke || 'rgba(245,240,227,.22)'}" stroke-width="2"/>` + chip +
      `<text class="kr-pill${o.mono ? ' mono' : ''}" x="${f1(mk ? icx + ir + 12 : x)}" y="${f1(y + fs * .36)}" text-anchor="${mk ? 'start' : 'middle'}" style="font-size:${fs}px${o.ink ? ';fill:' + o.ink : ''}">${text}</text>`;
    return g(o, body, 'pop'); };
  const errorSlip = (x, y, w, lines, o = {}) => {
    const fs = o.fs || 19, lh = Math.round(fs * 1.58), h = 28 + lh * lines.length;
    const body = `<rect class="kr-bx" pathLength="1" x="${x}" y="${y}" width="${w}" height="${h}" rx="10" fill="#1E0B12" stroke="${C.red}" stroke-width="2.5"/>` +
      lines.map((ln, i) => { const m = /^([^:]*:)(.*)$/.exec(ln);
        return `<text class="kr-err" x="${x + 26}" y="${f1(y + 14 + lh * (i + .5) + fs * .36)}" style="font-size:${fs}px">${m && i === 0 ? `<tspan class="k">${esc(m[1])}</tspan>${esc(m[2])}` : esc(ln)}</text>`; }).join('');
    return g(Object.assign({ dir: 'd', sfx: 'err' }, o), body, 'feed'); };
  const masked = (x, y, o = {}) => {
    const n = o.n || 4, dots = '•'.repeat(n), fs = o.fs || 22, w = o.w || Math.round(textW((o.label ? o.label + ' ' : '') + dots, fs, true) + 36), h = 44, col = TONE[o.tone || 'a'] || o.tone;
    const body = `<rect class="kr-bx" pathLength="1" x="${f1(x - w / 2)}" y="${f1(y - h / 2)}" width="${w}" height="${h}" rx="22" fill="#0E1318" stroke="${col}" stroke-width="2.5"/>` +
      `<text class="kr-mask" x="${f1(x)}" y="${f1(y + fs * .36)}" text-anchor="middle" style="font-size:${fs}px">${o.label ? `<tspan class="l">${esc(o.label)} </tspan>` : ''}<tspan style="fill:${col}">${dots}</tspan></text>`;
    return g(o, body, 'pop'); };
  /* the macOS pointer at real size: (x, y) = its hotspot (the arrow's tip, the hand's fingertip). o.hover = [[on, off?], …]
     beats it rests on something clickable (a button, a tab, a link): there it is the pointing hand, as the OS draws it,
     swapped in on the frame it arrives, never faded (where-api-keys-live master review: "Cursor should be smaller and
     pointer on hover"). o.s scales it (1 = 24 px tall, the size of the pointer beside 13-14 px console text at 1.6x).
     Put it inside the group that moves it. */
  const cursor = (x, y, o = {}) => {
    const k = (o.s || 1) * 24 / 34;
    const arrow = `<path d="M0 0V34L9 25L16 41L23 38L16 23H29Z" fill="#FFFFFF" stroke="#0F141A" stroke-width="${f1(2.2 / k)}" stroke-linejoin="round"/>`;
    const hand = `<g transform="scale(${f1(34 / 23)})"><path d="M-2 2A2 2 0 0 1 2 2V9.5A1.8 1.8 0 0 1 5.6 9.5V10.3A1.8 1.8 0 0 1 9.2 10.3V11.2A1.6 1.6 0 0 1 12.4 11.2V16C12.4 20 10 22.6 6.5 22.6H1.5C-.5 22.6-2 21.6-3 20.2L-7.2 14.3C-8 13.2-7.7 11.9-6.7 11.4C-5.8 10.9-4.8 11.2-4.2 11.9L-2 14.4Z" fill="#FFFFFF" stroke="#0F141A" stroke-width="${f1(1.5 / k)}" stroke-linejoin="round"/>` +
      `<path d="M2 9.5V14M5.6 10.3V14.4M9.2 11.2V14.8" stroke="#0F141A" stroke-width="${f1(1.1 / k)}" stroke-linecap="round" fill="none"/></g>`;
    let inner = `<g class="ar">${arrow}</g><g class="hd">${hand}</g>`;
    (o.hover || []).forEach(([on, off]) => { inner = g({ on, off, attr: 'class="kr-cur"' }, inner); });
    return `<g transform="translate(${f1(x)} ${f1(y)}) scale(${k.toFixed(4)})">${(o.hover || []).length ? inner : `<g class="ar">${arrow}</g>`}</g>`; };
  window.KR = { cursor, logo: lgChip, logoHtml, logoKind: lgKind, BRAND, plus, brassKey, paperTag, cabinet, lockPlate, keyCard, reader, tapAt, door, desk, slotOf, cubbies, badge, pl, plSvg, plWord,
    arrow, pill, errorSlip, masked, t, icon, ICONS, esc, f1, C, TONE, g, HS };

  if (!ON) return;

  /* =========================== which ground a slide stands on =========================== */
  /* PROJECT.ground pins every slide to one ground (where-api-keys-live preview 3: "we should use same background throughout"); no doors then */
  const gOf = id => { const P = window.PROJECT; if (P && (P.ground === 'shop' || P.ground === 'lobby')) return P.ground; const s = id && window.slideFor && window.slideFor(id); return s && s.data && s.data.ground === 'lobby' ? 'lobby' : 'shop'; };
  const order = () => (window.LAYOUT || window.SLIDES || []).map(e => e.id);
  const isTr = () => { const s = document.getElementById('stage'); return !!(s && s.classList.contains('transparent')); };

  /* =========================== the extra scene fx: cut, swing, feed, tap =========================== */
  const SC = SL.getKind('scene');
  const KSEL = '[data-fx="cut"],[data-fx="swing"],[data-fx="feed"],[data-fx="tap"],[data-tap],[data-swing]';
  const list = v => v == null ? [] : String(v).split(',').map(s => s.trim()).filter(Boolean);
  const b0 = SC.beats, f0 = SC.frame, h0 = SC.html;
  /* icon chips are circles deck-wide (preview 1: "icon boxes rounded full"): a slide's own square, rounded chip rect
     (24-60 px a side, rx >= 4: the icon / logo tile inside a row, pill or tag) is drawn as a circle */
  const roundChips = s => String(s).replace(/<rect\b[^>]*>/g, r => {
    const a = k => { const m = new RegExp(`\\s${k}="([\\d.]+)"`).exec(r); return m ? +m[1] : null; };
    const w = a('width'), h = a('height'), rx = a('rx');
    return w != null && w === h && w >= 24 && w <= 60 && rx != null && rx >= 4 && rx < w / 2 ? r.replace(/\srx="[\d.]+"/, ` rx="${w / 2}"`) : r; });
  SC.html = it => h0(it.svg ? Object.assign({}, it, { svg: roundChips(it.svg) }) : it);
  SC.beats = it => { const s = new Set(b0(it)); const re = /data-(tap|swing)="([^"]+)"/g; let m;
    while ((m = re.exec((it.svg || '') + (it.html || '')))) list(m[2]).forEach(b => { if (isBeat(b)) s.add(baseBeat(b)); });
    return [...s]; };
  const SVGNS = 'http://www.w3.org/2000/svg';
  const WHEEL = '<circle r="20" fill="#2B3A33" stroke="#C8CDC9" stroke-width="3"/>' +
    Array.from({ length: 12 }, (_, i) => { const a = i * Math.PI / 6; return `<path d="M${f1(19 * Math.cos(a - .12))} ${f1(19 * Math.sin(a - .12))}L${f1(25 * Math.cos(a))} ${f1(25 * Math.sin(a))}L${f1(19 * Math.cos(a + .12))} ${f1(19 * Math.sin(a + .12))}" fill="#C8CDC9"/>`; }).join('') +
    '<path d="M0 -15V15M-15 0H15M-10.6 -10.6L10.6 10.6M-10.6 10.6L10.6 -10.6" stroke="#9AA59F" stroke-width="2.5"/><circle r="5" fill="#C8CDC9"/>';
  const bbox = o => { if (!o.bb || !o.bb.width) { try { o.bb = o.el.getBBox(); } catch (e) { o.bb = null; } } return o.bb && o.bb.width ? o.bb : null; };
  const moved = (o, K) => { const d = o.d; let x = 0, y = 0;
    [['mv', 'dx', 'dy', 'dmv'], ['mv2', 'dx2', 'dy2', 'd2']].forEach(([m, kx, ky, kd]) => { if (d[m] == null) return; const a = K.atB(d[m]); if (a == null || a < 0) return;
      const k = EIO(a / +(d[kd] || .7)); x += +(d[kx] || 0) * k; y += +(d[ky] || 0) * k; });
    return [x, y]; };
  function krFx(o, K, root) {
    const { el, d } = o; let extra = '', clip = '', origin = null;
    const ent = d.b != null ? K.atB(d.b) : null;
    if (d.fx === 'cut') {
      const q = ent == null || ent < 0 ? 0 : cl(ent / +(d.dc || .5), 0, 1), k = SM(q), dir = d.dir || 'l', p = f1((1 - k) * 100);
      if (q < 1) clip = { l: `inset(-6% ${p}% -6% -6%)`, r: `inset(-6% -6% -6% ${p}%)`, d: `inset(-6% -6% ${p}% -6%)`, u: `inset(${p}% -6% -6% -6%)` }[dir];
      const bb = bbox(o);
      if (!o.wh && bb && el.parentNode && d.ws !== '0') { o.wh = document.createElementNS(SVGNS, 'g'); o.wh.setAttribute('class', 'kr-wheel');
        o.wh.innerHTML = `<g class="sk"></g><g class="sp">${WHEEL}</g>`; el.parentNode.insertBefore(o.wh, el.nextSibling); }
      if (o.wh) { const on = q > 0 && q < 1 && bb;
        o.wh.style.display = on ? '' : 'none';
        if (on) { const hz = dir === 'l' || dir === 'r', kk = dir === 'r' || dir === 'u' ? 1 - k : k;
          const wx = hz ? bb.x + bb.width * kk : bb.x + bb.width * +(d.wx || .5), wy = hz ? bb.y + bb.height * +(d.wy || .5) : bb.y + bb.height * kk;
          o.wh.setAttribute('transform', `translate(${f1(wx)} ${f1(wy)}) scale(${+(d.ws || 1)})`);
          o.wh.querySelector('.sp').setAttribute('transform', `rotate(${f1((ent * 1100) % 360)})`);
          // sparks trail behind the wheel, away from the cut
          const back = { l: Math.PI, r: 0, d: -Math.PI / 2, u: Math.PI / 2 }[dir], n = Math.floor(ent * 40);
          o.wh.querySelector('.sk').innerHTML = [0, 1, 2, 3].map(i => { const a = back + (HS(n * 4 + i) - .5) * 1.4, r0 = 24, r1 = 34 + HS(n * 7 + i) * 26;
            return `<path d="M${f1(r0 * Math.cos(a))} ${f1(r0 * Math.sin(a))}L${f1(r1 * Math.cos(a))} ${f1(r1 * Math.sin(a))}" stroke="${i % 2 ? '#FFD27A' : '#FFB347'}" stroke-width="3" stroke-linecap="round"/>`; }).join(''); } }
    }
    if (d.fx === 'feed') {
      const q = ent == null || ent < 0 ? 0 : eo(cl(ent / +(d.dd || .45), 0, 1)), s = 1 - q, bb = bbox(o), dir = d.dir || 'u';
      if (bb && q < 1) { const h = bb.height, w = bb.width, p = f1(s * 100);
        extra += { u: ` translate(0px,${f1(s * h)}px)`, d: ` translate(0px,${f1(-s * h)}px)`, r: ` translate(${f1(-s * w)}px,0px)`, l: ` translate(${f1(s * w)}px,0px)` }[dir];
        clip = { u: `inset(-6% -6% ${p}% -6%)`, d: `inset(${p}% -6% -6% -6%)`, r: `inset(-6% -6% -6% ${p}%)`, l: `inset(-6% ${p}% -6% -6%)` }[dir]; }
    }
    if (d.fx === 'swing' || d.swing != null) {
      const amp = +(d.amp || 18); let th = 0;
      if (d.fx === 'swing' && ent != null && ent >= 0) th += amp * Math.exp(-3 * ent) * Math.cos(7.5 * ent);
      list(d.swing).forEach(b => { const a = K.atB(b); if (a != null && a >= 0) th += amp * .8 * Math.exp(-3 * a) * Math.sin(9 * a); });
      if (th) extra += ` rotate(${th.toFixed(2)}deg)`;
      origin = d.origin || '50% 0%';
    }
    const taps = (d.fx === 'tap' && d.b != null ? [d.b] : []).concat(list(d.tap));
    if (taps.length) {
      const tones = list(d.tone); let last = -1, la = null;
      taps.forEach((b, i) => { const a = K.atB(b); if (a != null && a >= 0 && (la == null || a < la)) { la = a; last = i; } });
      if (la != null && la < .5) { const k = la < .1 ? eo(la / .1) : 1 - eo((la - .1) / .4);
        extra += ` translate(${f1(+(d.px || 0) * k)}px,${f1(+(d.py || 0) * k)}px) scale(${(1 - .06 * k).toFixed(4)})`; if (!origin) origin = 'center'; }
      if (!o.rg) { const svg = root.querySelector('svg.fo-sc'); if (svg) { o.rg = document.createElementNS(SVGNS, 'g'); o.rg.setAttribute('class', 'kr-ring'); o.rg.innerHTML = '<circle r="10"/><circle r="10"/>'; svg.appendChild(o.rg); } }
      if (o.rg) { const on = la != null && la < .7;
        o.rg.style.display = on ? '' : 'none';
        if (on) { const bb = bbox(o), mv = moved(o, K);
          const cx = d.cx != null ? +d.cx : bb ? bb.x + bb.width / 2 + mv[0] : 0, cy = d.cy != null ? +d.cy : bb ? bb.y + bb.height / 2 + mv[1] : 0;
          const col = (tones[last] || tones[0] || 'g') === 'r' ? C.red : C.grn;
          o.rg.setAttribute('transform', `translate(${f1(cx)} ${f1(cy)})`);
          [...o.rg.children].forEach((c, j) => { const a = la - j * .12, f = cl(a / .55, 0, 1);
            c.setAttribute('r', f1(10 + 52 * eo(f))); c.setAttribute('stroke', col); c.style.opacity = a < 0 || f >= 1 ? 0 : (1 - f).toFixed(3); }); } }
    }
    if (extra || clip || origin) {
      el.style.transformBox = 'fill-box';
      if (origin) el.style.transformOrigin = origin; else if (!el.style.transformOrigin) el.style.transformOrigin = 'center';
      if (extra) el.style.transform = ((el.style.transform || '') + extra).trim();
    }
    el.style.clipPath = clip;
  }
  SC.frame = (c, B, it, e) => {
    if (!e.__kr) e.__kr = [...e.querySelectorAll(KSEL)].map(el => ({ el, d: el.dataset }));
    // folio rewrites the transform of the parts it animates; ours append to it, so start every frame from a clean one
    e.__kr.forEach(o => { o.el.style.transform = ''; });
    f0(c, B, it, e);
    const K = FO.clock(c, B, it);
    e.__kr.forEach(o => krFx(o, K, e));
    // theme entrances on the KR helpers' own parts, on the clock of the part that holds them (no beat: drawn as is):
    // a box (.kr-bx) traces its border over .35 s and its fill comes up behind the trace; an icon chip (.kr-ic) pops
    // with a small overshoot. Text is untouched, so every word still lands on its beat.
    if (!e.__krb) e.__krb = [...e.querySelectorAll('.kr-bx,.kr-ic')].map(el => { const pt = el.closest('[data-b]');
      return pt && pt.dataset.fx !== 'drawup' ? { el, b: pt.dataset.b, ic: el.classList.contains('kr-ic') } : null; }).filter(Boolean);
    e.__krb.forEach(({ el, b, ic }) => { const a = K.atB(b), on = a != null && a >= 0;
      if (ic) { const q = on ? cl((a - .06) / .34, 0, 1) : 0;
        el.style.transformBox = 'fill-box'; el.style.transformOrigin = 'center';
        el.style.transform = q >= 1 ? '' : `scale(${BK(q).toFixed(4)})`; return; }
      const q = on ? EIO(cl(a / .35, 0, 1)) : 0, w = on ? cl((a - .1) / .3, 0, 1) : 0, done = on && a >= .4;
      el.style.strokeDasharray = done ? '' : '1'; el.style.strokeDashoffset = done ? '' : (1 - q).toFixed(4);
      el.style.fillOpacity = done ? '' : SM(w).toFixed(3); });
  };

  /* =========================== the headline: cut in (shop) or fed up out of a slot (lobby) =========================== */
  if (typeof window.h1In === 'function' && !window.h1In.__kr) {
    const base = window.h1In;
    const krH1 = function (id, p) {
      const e = el(id); if (!e) return;
      const root = e.closest('.slide'); if (!root || !root.querySelector('.kr-hd')) { base(id, p); return; }
      base(id, p > 0 ? 1 : 0);
      e.style.setProperty('--ul', eo(cl((p - .6) / .4, 0, 1)).toFixed(3));
      const hw = root.querySelector('.kr-hw'), hs = root.querySelector('.kr-hs');
      if (p <= 0 || p >= 1) { e.style.maskImage = e.style.webkitMaskImage = ''; e.style.transform = ''; hw.style.display = 'none'; hs.style.display = 'none'; return; }
      // the text's own extent inside the (full-width, centred) heading box, in stage px
      const R = e.getBoundingClientRect(), z = R.width / (e.offsetWidth || 1) || 1, rg = document.createRange(); rg.selectNodeContents(e);
      let L = Infinity, Rr = -Infinity; [...rg.getClientRects()].forEach(r => { if (r.width) { L = Math.min(L, r.left); Rr = Math.max(Rr, r.right); } });
      const tl = isFinite(L) ? (L - R.left) / z - 10 : 0, tr = isFinite(Rr) ? (Rr - R.left) / z + 10 : e.offsetWidth, H = e.offsetHeight;
      if (gOf(root.id) === 'lobby') {
        const k = eo(p), s = (1 - k) * H, m = `linear-gradient(180deg,#000 ${f1(H - s)}px,transparent ${f1(H - s)}px)`;
        e.style.transform = `translateY(${f1(s)}px)`; e.style.maskImage = e.style.webkitMaskImage = m; hw.style.display = 'none';
        hs.style.display = 'block'; hs.style.left = f1(e.offsetLeft + tl - 20) + 'px'; hs.style.width = f1(tr - tl + 40) + 'px'; hs.style.top = f1(e.offsetTop + H - 2) + 'px';
        hs.style.opacity = (1 - SM((p - .75) / .25)).toFixed(3);
      } else {
        const k = SM(p), X = tl + (tr - tl) * k, m = `linear-gradient(90deg,#000 ${f1(X)}px,transparent ${f1(X + 2)}px)`;
        e.style.transform = ''; e.style.maskImage = e.style.webkitMaskImage = m; hs.style.display = 'none';
        hw.style.display = 'block'; hw.style.left = f1(e.offsetLeft + X) + 'px'; hw.style.top = f1(e.offsetTop + H / 2) + 'px';
        hw.querySelector('.sp').setAttribute('transform', `rotate(${f1(p * 900)})`);
        const n = Math.floor(p * 60);
        hw.querySelector('.sk').innerHTML = [0, 1, 2, 3, 4].map(i => { const a = Math.PI + (HS(n * 5 + i) - .5) * 1.5, r1 = 36 + HS(n * 3 + i) * 34;
          return `<path d="M${f1(26 * Math.cos(a))} ${f1(26 * Math.sin(a))}L${f1(r1 * Math.cos(a))} ${f1(r1 * Math.sin(a))}" stroke="${i % 2 ? '#FFD27A' : '#FFB347'}" stroke-width="3.5" stroke-linecap="round"/>`; }).join('');
      }
    };
    krH1.__kr = true; window.h1In = krH1;
  }

  /* =========================== the template: grounds, heading props, the elevator doors =========================== */
  const T0 = window.TEMPLATES && window.TEMPLATES.slate;
  if (!T0) throw new Error('keyring: the slate template must be defined first');
  const reveals = () => (window.PROJECT && Array.isArray(PROJECT.reveals)) ? PROJECT.reveals : [];
  const nearEdge = v => reveals().some(r => [r.at, r.to, r.at - (r.in || 0), r.to + (r.out || 0)].some(x => Math.abs(x - v) < .05));
  const DOOR_IN = .5;
  defineTemplate('slate', Object.assign({}, T0, {
    html: (d, c) => T0.html(d, c) + `<div class="kr-hd"></div><i class="kr-hw"><svg viewBox="-80 -80 160 160" width="160" height="160"><g class="sk"></g><g class="sp">${WHEEL}</g></svg></i><i class="kr-hs"></i>` +
      `<div class="kr-doors" id="${c.p}krd"><i class="l"></i><i class="r"></i></div>`,
    frame: (t, c) => {
      T0.frame(t, c);
      const root = document.getElementById(c.id), dr = document.getElementById(c.p + 'krd'); if (!root || !dr) return;
      root.classList.toggle('kr-on-lobby', gOf(c.id) === 'lobby');
      let k = 0;
      const ids = order(), i = ids.indexOf(c.id), me = gOf(c.id), face = root.classList.contains('ovs') || root.classList.contains('split') || root.classList.contains('onwipe');
      // slate's xhold says how a slide ENDS (on a face-window edge): it bars the closing doors, never the opening ones
      // (s45 ends on the outro's window and so lost its opening: s44's doors shut, then a cut to an open lobby)
      const xhold = root.classList.contains('xhold');
      if (c.data.doors !== false && !face && i >= 0) {
        const T0s = (c.T != null ? c.T : c.local) - c.local;
        const opens = c.data.doors === true || (i > 0 && gOf(ids[i - 1]) !== me && !(c.timed && nearEdge(T0s)));
        if (opens && c.local < DOOR_IN) k = Math.max(k, 1 - EIO(c.local / DOOR_IN));
        const closes = !xhold && i < ids.length - 1 && gOf(ids[i + 1]) !== me && c.out > 0 && !(c.timed && nearEdge(T0s + c.screen));
        if (closes) { k = Math.max(k, EIO(c.out)); root.classList.add('wiping'); root.style.opacity = ''; root.style.transform = '';
          // the hero pulse ring (core/anim.js ring) keeps pulsing on a slide held for the doors: with no push to carry it
          // off, it read as a red frame around the hero (s44's Chrome window). It stops while the doors close.
          if (c.out > 0) root.querySelectorAll('.ring').forEach(r => { r.style.opacity = '0'; }); }
      }
      dr.style.display = k > 0 ? 'block' : 'none';
      if (k > 0) { const x = f1(960 * (1 - k)); dr.children[0].style.transform = `translateX(${-x}px)`; dr.children[1].style.transform = `translateX(${x}px)`; dr.classList.toggle('shut', k > .985); }
    },
  }));

  /* =========================== the grounds =========================== */
  const W = 1920, H = 1080;
  const TAGS = ['spare', 'van', 'shed', 'unit 4B', 'office', 'back door', 'master', 'garage', 'gate', 'locker 12', 'store', 'flat 3'];
  // a hanging prop in the shop's margins, drawn about its hook at (0, 0): a key, a tag, or a ring of keys
  const HANG = [
    n => `<path d="M0 0v14q0 6 6 6"/><g transform="translate(0 30) scale(.42)"><circle r="30"/><circle r="9"/><path d="M-10 26V172H10V26M10 88L24 96V106L14 112L24 120V132L14 138L24 146V158L10 166M-10 172L0 188L10 172"/></g>`,
    n => `<path d="M0 0v14q0 6 6 6"/><path d="M0 18L0 40"/><rect x="-44" y="40" width="88" height="40" rx="7"/><circle cx="0" cy="49" r="4"/><text x="0" y="72" text-anchor="middle">${TAGS[n % TAGS.length]}</text>`,
    n => `<path d="M0 0v14q0 6 6 6"/><circle cx="0" cy="34" r="14"/>` + [-.5, 0, .5].map((a, i) => `<g transform="translate(0 34) rotate(${f1(a * 40)}) translate(0 14) scale(.3)"><circle r="30"/><path d="M-10 26V172H10V26M10 88L24 96V106L14 112L24 120V132L14 138L24 146V158L10 166"/></g>`).join(''),
    n => `<path d="M0 0v14q0 6 6 6"/><g transform="translate(0 30) scale(.42)"><circle r="30"/><circle r="9"/><path d="M-10 26V172H10V26M10 88L24 96V106L14 112L24 120V132L14 138L24 146V158L10 166M-10 172L0 188L10 172"/></g><path d="M8 34L34 70"/><rect x="10" y="70" width="60" height="30" rx="6" transform="rotate(-8 40 85)"/>`,
  ];
  const HANGS = [[56, 250], [132, 330], [64, 470], [140, 560], [58, 690], [1786, 260], [1860, 350], [1792, 490], [1866, 590], [1786, 700]];
  const BLANK = '<g transform="rotate(-90) scale(.36)"><circle r="30"/><circle r="9"/><path d="M-10 26V172H10V26M10 88L24 96V106L14 112L24 120V132L14 138L24 146V158L10 166M-10 172L0 188L10 172"/></g>';
  // the bench's key strip: a seamless marquee, KN slots of KPITCH px covering the full width plus one off each edge
  const KPITCH = 160, KN = Math.ceil(W / KPITCH) + 3, KSPD = 12;
  function html() {
    return '<div class="kr-g">' +
      // shop: the pegboard wall, the lamp pool, hanging spares, the bench
      '<div class="kr-shop"><i class="peg"></i><i class="pool"></i>' +
      `<svg class="kr-sv" viewBox="0 0 ${W} ${H}" preserveAspectRatio="none">` +
      '<g class="lamp"><path class="cord" d="M210 -40V8"/><path class="shade" d="M150 8H270L310 66H110Z"/><ellipse class="bulb" cx="210" cy="66" rx="92" ry="9"/></g>' +
      `<g class="hang">${HANGS.map((h, i) => `<g class="hg">${HANG[i % HANG.length](i * 5 + 3)}</g>`).join('')}</g>` +
      '<g class="bench"><rect class="top" x="0" y="944" width="1920" height="136"/><path class="edge" d="M0 945H1920"/>' +
      `<g class="blanks">${Array.from({ length: KN }, () => '<g class="bl"></g>').join('')}</g></g></svg></div>` +
      // lobby (look B, the night desk): flat navy wall, a soft overhead glow, faint panel seams, the polished floor line
      '<div class="kr-lobby"><i class="glow"></i><i class="glow g2"></i>' +
      `<svg class="kr-lv" viewBox="0 0 ${W} ${H}" preserveAspectRatio="none">` +
      '<g class="seams"><path d="M480 0V880M1440 0V880"/></g>' +
      '<g class="floor"><rect class="fl" x="0" y="880" width="1920" height="200"/><g class="persp">' +
      [-6, -5, -4, -3, -2, -1, 0, 1, 2, 3, 4, 5, 6].map(i => `<path d="M${960 + i * 150} 882L${960 + i * 330} 1080"/>`).join('') + '<path d="M0 945H1920M0 1018H1920"/></g>' +
      '<rect class="sheen" x="0" y="882" width="1920" height="110"/><ellipse class="refl" cx="960" cy="912" rx="420" ry="14"/>' +
      '<rect class="hl" x="0" y="879" width="1920" height="3"/></g>' +
      '</svg></div><i class="vg"></i></div>';
  }
  function frame(gEl, T) {
    const r = gEl.querySelector('.kr-g'); if (!r) return;
    const host = gEl.closest('.slide') || document.querySelector('#stage > .slide.on');
    const lobby = gOf(host && host.id) === 'lobby';
    r.classList.toggle('lob', lobby);
    const w = 2 * Math.PI * T;
    if (!lobby) {
      // the lamp sways a degree or so, its pool follows and breathes; the hanging spares sway on their own slow clocks
      const la = 1.1 * Math.sin(w / 17);
      r.querySelector('.lamp').setAttribute('transform', `rotate(${la.toFixed(3)} 210 -40)`);
      const pool = r.querySelector('.pool'); pool.style.transform = `translateX(${f1(la * 14)}px)`; pool.style.opacity = (.86 + .14 * Math.sin(w / 11)).toFixed(3);
      r.querySelectorAll('.hang .hg').forEach((e, i) => { const [x, y] = HANGS[i], P = 7 + (i * 2.3) % 6;
        e.setAttribute('transform', `translate(${f1(x + 6 * Math.sin(w / 41 + i))} ${y}) rotate(${(2.6 * Math.sin(w / P + i * 1.7)).toFixed(2)})`); });
      // key blanks creep left along the bench, edge to edge: slot k sits at k * pitch - off, so a key leaving the left
      // edge is always matched by one entering at the right (the strip never starts partway across)
      const off = T * KSPD, k0 = Math.floor(off / KPITCH) - 1;
      r.querySelectorAll('.blanks .bl').forEach((e, i) => { const k = k0 + i, x = k * KPITCH - off + 40;
        if (e.dataset.k !== String(k)) { e.innerHTML = BLANK; e.dataset.k = String(k); }
        e.setAttribute('transform', `translate(${f1(x)} ${f1(996 + 16 * HS(k))}) rotate(${f1((HS(k * 3) - .5) * 14)})`); });
    } else {
      // the overhead glow drifts slowly across the wall and breathes; a second, fainter pool drifts against it; the
      // floor's reflection follows the main glow
      const gx = 150 * Math.sin(w / 47), g2 = r.querySelector('.g2');
      const gl = r.querySelector('.glow'); gl.style.transform = `translate(${f1(gx)}px,${f1(18 * Math.sin(w / 31))}px)`;
      gl.style.opacity = (.86 + .14 * Math.sin(w / 13)).toFixed(3);
      g2.style.transform = `translate(${f1(-220 * Math.sin(w / 61 + 1))}px,0px)`; g2.style.opacity = (.7 + .3 * Math.sin(w / 17 + 2)).toFixed(3);
      r.querySelector('.refl').setAttribute('transform', `translate(${f1(gx * .8)} 0)`);
      r.querySelector('.refl').style.opacity = (.8 + .2 * Math.sin(w / 13)).toFixed(3);
    }
  }
  window.BS_GROUND = { theme: 'keyring', kind: 'keyring', icons: {}, marks: [], routes: [], nodes: [], html, frame };
  if (window.bsInstallGround) window.bsInstallGround();
})();
