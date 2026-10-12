/* The third axis. Layout owns structure, brand owns palette, STYLE owns ground, decoration,
   accent and chrome. Any layout can wear any style, which is what makes "same content, genuinely
   different designs" cheap rather than ten hand-built files.

   Modelled on video-content-pipeline's endscreen, which keeps ten looks in one STYLES table, and on
   its lf-logo THEMES table: a theme is a row of semantic colour roles, not a stylesheet. That matters
   here because core/brand.js writes tokens as INLINE properties on #stage, and an inline custom
   property beats any CSS class — so a dark ground has to be applied the same way, in JS, after it. */
(function () {
  const stage = document.getElementById('stage');

  /* Deterministic "randomness", lifted from lf-logo.js: seeded by index, identical every render.
     Scatter that never moves between builds is the only kind this pipeline allows. */
  const hash = i => { const x = Math.sin(i * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };

  /* --- colour maths, so contrast is computed rather than hoped for --- */
  const hex2rgb = h => { h = String(h).replace('#', ''); if (h.length === 3) h = h.split('').map(c => c + c).join('');
    return [0, 2, 4].map(i => parseInt(h.slice(i, i + 2), 16)); };
  const rgb2hex = c => '#' + c.map(v => Math.round(Math.max(0, Math.min(255, v))).toString(16).padStart(2, '0')).join('');
  const lum = h => { const s = hex2rgb(h).map(v => { v /= 255; return v <= .03928 ? v / 12.92 : Math.pow((v + .055) / 1.055, 2.4); });
    return .2126 * s[0] + .7152 * s[1] + .0722 * s[2]; };
  const contrast = (a, b) => { const l1 = lum(a), l2 = lum(b); return (Math.max(l1, l2) + .05) / (Math.min(l1, l2) + .05); };
  const mix = (a, b, p) => { const x = hex2rgb(a), y = hex2rgb(b); return rgb2hex(x.map((v, i) => v + (y[i] - v) * p)); };
  /* Push a colour away from the ground until it clears `target`. A brand colour chosen for white paper
     is usually unreadable on near-black: LifeTech Facts' #3B5A9B on #0A0E18 is 2.1:1.

     The direction is decided by the ground, not fixed. This used to always mix toward white, which is
     only correct on a dark ground — on light stock it drives a pale colour further into the paper, and
     twenty iterations of that ends at pure white. It never bit because every light style's accent was
     already dark enough to skip the loop, but the first icon in its own brand colour walks straight into
     it: Linux yellow #FCC624 is 1.7:1 on white and would have been "fixed" to something lighter still. */
  const readable = (col, ground, target) => {
    const toward = lum(ground) > .5 ? '#000000' : '#FFFFFF';
    let c = col;
    for (let i = 0; i < 20 && contrast(c, ground) < (target || 4.5); i++) c = mix(c, toward, .08);
    return c;
  };

  /* The dark ramp is not invented: it is video-content-pipeline/core/styles/tokens.css, which has been
     rendering finished video for months. bg0/bg1/bg2 · bd · tx/tx2/tx3, mapped onto our 14 --c-* roles. */
  const DARK = {
    page: '#0A0E18', card: '#111A2B',
    ink: '#F2F6FF', ink2: '#A8B6D1', ink3: '#6E7F9E', line: '#23304A',
    ok: '#34D399', bad: '#F87171', warnInk: '#F59E0B', warnBg: '#1E1705', warnDot: '#F59E0B',
  };
  /* The light ramp, for the bright directions added after the Deno set was judged "too dark, samey". A light
     style starts here instead of from DARK; its own page/card/tokens are folded in the same way. */
  const LIGHT = {
    page: '#FFFFFF', card: '#F3F4F8',
    ink: '#0F1222', ink2: '#3D4357', ink3: '#5F6680', line: '#D5D9E4',
    ok: '#12805C', bad: '#D7263D', warnInk: '#7A4B00', warnBg: '#FFF1CC', warnDot: '#D98E04',
  };
  /* `band` and `bandInk` are deliberately NOT in the ramp. They used to be (#111A2B), which made the
     footer the same colour as a card: an invisible band that read as part of the page. The brand's own
     #3B5A9B therefore survives on every card, and on near-black stock that bar is the only saturated
     colour in the frame — the one thing that says whose post this is at thumbnail size. */

  /* Its accent set, so the two repos stay visually related. */
  const A = { teal: '#2DD4BF', violet: '#8B5CF6', green: '#34D399', rose: '#FB7185',
              amber: '#F59E0B', blue: '#38BDF8', sky: '#5B8CFF', ink: '#111827',
              /* added for the mid-tone family, so ten styles still mean ten accents */
              indigo: '#818CF8', cyan: '#22D3EE', orange: '#FB923C' };

  /* ---- ten looks, all dark, in two tonal families ----------------------------------------------
     Five of these were light stock until the whole library went dark: white cards read as documents
     in a feed, and a dev audience screenshots a dark card and sends it on. Going dark everywhere
     risks the opposite problem, five cards in a set that look like one card five times, so the ex-
     light five keep their identity as a MID-TONE family: same ramp, their own stock, noticeably
     lighter than near-black. A set still alternates tone; it just never goes back to paper.

     The names are looks, not materials. `paper` is warm graphite now, not paper. They were kept
     because 129 cards name them, `wash` is the hardcoded default below, and two tests use them as
     fixtures — a rename buys the reader nothing.

     `tokens` patches the dark ramp for a stock that needs it: --c-line at #23304A disappears on a
     #2A303A card, so each mid-tone style lifts its own keyline. ---- */
  const STYLES = {
    // near-black
    blueprint: { ground: 'dark', tone: 'black', deco: 'beam',   accent: A.blue,   accent2: A.amber,  chrome: 'full' },
    terminal:  { ground: 'dark', tone: 'black', deco: 'bloom',  accent: A.green,  accent2: A.amber,  chrome: 'full' },
    eclipse:   { ground: 'dark', tone: 'black', deco: 'glow',   accent: A.sky,    accent2: A.rose,   chrome: 'full' },
    matrix:    { ground: 'dark', tone: 'black', deco: 'ember',  accent: A.amber,  accent2: A.blue,   chrome: 'full' },
    mesh:      { ground: 'dark', tone: 'black', deco: 'mesh',   accent: A.teal,   accent2: A.violet, chrome: 'full' },
    // mid-tone
    paper:     { ground: 'dark', tone: 'mid',   deco: 'grain',  accent: A.rose,   accent2: A.amber,  chrome: 'full',
                 page: '#26231F', card: '#332E28', tokens: { line: '#47403A', ink2: '#D6CCBD', ink3: '#9A9082' } },
    editorial: { ground: 'dark', tone: 'mid',   deco: 'rules',  accent: A.violet, accent2: A.teal,   chrome: 'mark',
                 page: '#262B33', card: '#333A45', tokens: { line: '#48505C' } },
    bento:     { ground: 'dark', tone: 'mid',   deco: 'panels', accent: A.indigo, accent2: A.rose,   chrome: 'full',
                 page: '#1F2440', card: '#2C3257', tokens: { line: '#3E4670' } },
    wash:      { ground: 'dark', tone: 'mid',   deco: 'wash',   accent: A.cyan,   accent2: A.green,  chrome: 'full',
                 page: '#1C2740', card: '#28364F', tokens: { line: '#3A4B69' } },
    /* the ai-context-window video's ground: warm brown, wood-toned cards, amber then blue */
    desk:      { ground: 'dark', tone: 'mid',   deco: 'ember',  accent: A.amber,  accent2: A.blue,   chrome: 'full',
                 page: '#2C2219', card: '#3A2E23', tokens: { line: '#504133', ink2: '#DCCFBC', ink3: '#A09380' } },
    /* the js-runtimes video's periodic table: graphite, JS yellow for runtimes, coral for package managers */
    lab:       { ground: 'dark', tone: 'black', deco: 'glow',   accent: '#F7DF1E', accent2: '#FF6B57', chrome: 'full',
                 page: '#121316', card: '#1B1D22', tokens: { line: '#33363E' } },
    /* the resilience-braandly video's incident room: monitor black, Braandly blue for healthy, alarm red for failure */
    incident:  { ground: 'dark', tone: 'black', deco: 'glow',   accent: '#4D8EFF', accent2: '#FF4D6A', chrome: 'full',
                 page: '#060A12', card: '#0D1424', tokens: { line: '#1E2B47' } },
    /* neo-brutalist pop (core/layouts/pop.js, core/styles/pop.css): one saturated ground per card, built for
       resilience-braandly. Light grounds carry dark ink, so each declares its own ink ramp. `card` is what any OTHER layout
       paints a card with; pop.js's own cards are cream with #111 ink whatever the ground. */
    'pop-blue':   { ground: 'dark', tone: 'mid', deco: 'pop', accent: '#FFD23F', accent2: '#FFD23F', chrome: 'full',
                    page: '#2F5BFF', card: '#1E3BB3', tokens: { ink: '#FFFFFF', ink2: '#DCE4FF', ink3: '#C7D2FF', line: '#111111' } },
    'pop-yellow': { ground: 'dark', tone: 'mid', deco: 'pop', accent: '#111111', accent2: '#2F5BFF', chrome: 'full',
                    page: '#FFD23F', card: '#FFF7E8', tokens: { ink: '#111111', ink2: '#3A3000', ink3: '#5C4D00', line: '#111111' } },
    'pop-mint':   { ground: 'dark', tone: 'mid', deco: 'pop', accent: '#111111', accent2: '#2F5BFF', chrome: 'full',
                    page: '#3DDC97', card: '#FFF7E8', tokens: { ink: '#111111', ink2: '#0C3D27', ink3: '#1F5A3E', line: '#111111' } },
    'pop-coral':  { ground: 'dark', tone: 'mid', deco: 'pop', accent: '#111111', accent2: '#FFD23F', chrome: 'full',
                    page: '#FF6B57', card: '#FFF7E8', tokens: { ink: '#111111', ink2: '#3D0F08', ink3: '#5E1F14', line: '#111111' } },
    /* the mcp-server-tutorial video's orange, so that set opens on its own colour; the yellow highlighter on ink */
    'pop-orange': { ground: 'dark', tone: 'mid', deco: 'pop', accent: '#111111', accent2: '#FFD23F', chrome: 'full',
                    page: '#FF8A3D', card: '#FFF7E8', tokens: { ink: '#111111', ink2: '#3D1A05', ink3: '#5E2D10', line: '#111111' } },
    tape:      { ground: 'dark', tone: 'mid',   deco: 'tape',   accent: A.orange, accent2: A.sky,    chrome: 'full',
                 page: '#24282D', card: '#31363D', tokens: { line: '#454B54' } },
    /* the mcp-server-tutorial video's wire theme: packet-trace black, orange request packets, blue responses */
    wire:      { ground: 'dark', tone: 'black', deco: 'beam',   accent: '#FF8A3D', accent2: '#5CC8FF', chrome: 'full',
                 page: '#07090D', card: '#0E1218', tokens: { line: '#2E3746' } },

    /* ---- the light directions (core/styles/look-*.css), one per reference look from the 2026-10 design
       research (skills/new-image/references/design-research.md). Each names its own faces; the look file
       owns the signature device. Bright grounds stop the scroll that a feed of near-black cards does not. ---- */
    /* ByteByteGo lane: white, pastel boxes, coloured connectors. The picture is the explanation. */
    diagram:    { ground: 'light', tone: 'light', deco: 'dots',     accent: '#2563EB', accent2: '#D9480F', chrome: 'full',
                  page: '#FFFFFF', card: '#EEF3FF', fonts: { display: 'Plex', body: 'Plex', mono: 'PlexMono' },
                  tokens: { line: '#C9D6F5' } },
    /* poster: one solid ground, one huge condensed headline (Anton), the key phrase on a highlighter block.
       A family like pop-*: the palette is the row, the look is core/styles/look-poster.css (scoped .deco-poster).
       The first cut paired #FFD60A with an orange sun and was rejected as "horrendous": each palette now keeps
       its shape tonal (a deeper shade of its own ground) and spends contrast only on the highlighter. */
    'poster-cobalt': { ground: 'light', tone: 'light', deco: 'poster', accent: '#FFFFFF', accent2: '#FFE45C', chrome: 'full',
                       page: '#2B44D9', card: '#FFFFFF', fonts: { display: 'Anton' },
                       tokens: { ink: '#FFFFFF', ink2: '#EEF1FF', ink3: '#E3E8FF', line: '#111111' } },
    'poster-red':    { ground: 'light', tone: 'light', deco: 'poster', accent: '#111111', accent2: '#111111', chrome: 'full',
                       page: '#EE3B2B', card: '#FFFFFF', fonts: { display: 'Anton' },
                       tokens: { ink: '#111111', ink2: '#1A0503', ink3: '#1A0503', line: '#111111' } },
    'poster-cream':  { ground: 'light', tone: 'light', deco: 'poster', accent: '#D7301F', accent2: '#111111', chrome: 'full',
                       page: '#F2EBDD', card: '#FFFFFF', fonts: { display: 'Anton' },
                       tokens: { ink: '#141414', ink2: '#3A352C', ink3: '#5A5346', line: '#141414' } },
    'poster-mint':   { ground: 'light', tone: 'light', deco: 'poster', accent: '#0F2A1F', accent2: '#0F2A1F', chrome: 'full',
                       page: '#86E3BE', card: '#FFFFFF', fonts: { display: 'Anton' },
                       tokens: { ink: '#0F2A1F', ink2: '#1E4434', ink3: '#2D5A46', line: '#0F2A1F' } },
    /* off-white dot grid, cards as rotated sticky notes, marker-red handwriting for the key phrase */
    whiteboard: { ground: 'light', tone: 'light', deco: 'dotgrid',  accent: '#C92A2A', accent2: '#1864AB', chrome: 'full',
                  page: '#FAFAF7', card: '#FFF2A8', tokens: { line: '#E3D98A', ink2: '#3A3A30', ink3: '#5A5A48' } },
    /* cream paper, a serif headline, one red: the magazine cover */
    magazine:   { ground: 'light', tone: 'light', deco: 'folio',    accent: '#C1121F', accent2: '#1D3557', chrome: 'full',
                  page: '#F4EFE6', card: '#FFFDF8', fonts: { display: 'Fraunces' },
                  tokens: { ink: '#16130F', ink2: '#3E3830', ink3: '#5E564B', line: '#D8CDBA' } },
    /* off-white, blurred colour blobs, frosted cards */
    glow:       { ground: 'light', tone: 'light', deco: 'blobs',    accent: '#7C3AED', accent2: '#DB2777', chrome: 'full',
                  page: '#F6F5FB', card: '#FFFFFF', fonts: { display: 'Jakarta', body: 'Jakarta' },
                  tokens: { line: '#E2DEF2' } },
    /* the Windows 95 desktop: teal ground, silver dialogs. Ink is white on the desktop; look-retro.css
       re-declares the ramp inside each dialog, where the ink is black. */
    retro:      { ground: 'dark',  tone: 'mid',   deco: 'desktop',  accent: '#FFFF66', accent2: '#FFFFFF', chrome: 'full',
                  page: '#006D6D', card: '#C0C0C0', fonts: { display: 'VT323' },
                  tokens: { ink: '#FFFFFF', ink2: '#E6FFFF', ink3: '#BFEFEF', line: '#808080' } },
    /* white, black, one signal orange, flush-left giant type */
    swiss:      { ground: 'light', tone: 'light', deco: 'hairline', accent: '#E03A00', accent2: '#1F3FFF', chrome: 'full',
                  page: '#FFFFFF', card: '#F1F1EF', fonts: { display: 'ArchivoBlack' },
                  tokens: { ink: '#0A0A0A', ink2: '#2E2E2E', ink3: '#555555', line: '#0A0A0A' } },
  };

  const name = (window.PROJECT && window.PROJECT.style) || 'wash';
  const base = STYLES[name] || STYLES.wash;
  /* Chrome is the one part of a style the content overrules. The rule the brand runs on: handles on
     every standalone design and on a carousel's closing slide, so nothing can circulate untraceable.
     A bare `none` therefore only survives mid-carousel. */
  const idea = window.IDEA || {};
  const isCarousel = window.LAYOUT === 'carousel';
  const chrome = (isCarousel && idea.role === 'cta') ? 'full'
    : (base.chrome === 'none' && !isCarousel) ? 'mark'
    : base.chrome;
  const def = Object.assign({}, base, { chrome: chrome });
  /* the style's name on the stage, so a style can scope a CSS rule to itself ([data-style=lab] …) */
  { const st0 = document.getElementById('stage'); if (st0 && st0.dataset) st0.dataset.style = STYLES[name] ? name : 'wash'; }
  const B = window.BRAND || {};
  const brandCol = (B.tokens && B.tokens.brand) || '#3B5A9B';

  /* 1. ground — re-declare the tokens, inline, so they beat brand.js. Every style is dark, so this
        is unconditional now; a style's own stock and token patch are folded in FIRST, because
        --c-brand has to be lifted against the page this card actually renders on, not against the
        family default. Lifting it against #0A0E18 and then painting it on #2A303A was the bug this
        ordering avoids. */
  /* A light ground starts from the LIGHT ramp. The brand's own light tokens are not folded in: they were
     written for one look (page #F2F5FC) and would flatten eight directions back into one. */
  const dark = def.ground === 'light'
    ? Object.assign({}, LIGHT, def.tokens || {})
    : Object.assign({}, DARK, B.tokensDark || {}, def.tokens || {});
  if (def.page) dark.page = def.page;
  if (def.card) dark.card = def.card;
  for (const k in dark) stage.style.setProperty('--c-' + k, dark[k]);
  stage.style.setProperty('--c-brand', readable(brandCol, dark.page, 4.5));
  const ground = dark.page;
  /* a style's own faces beat the brand's: Anton is what makes `poster` a poster */
  if (def.fonts) for (const k of ['display', 'body', 'mono']) if (def.fonts[k]) stage.style.setProperty('--f-' + k, def.fonts[k]);

  /* 2. accent — 'brand' follows the brand, a literal is used as given; either way it must be readable
        on this ground, because an accent is what <em> and every callout dot are painted with. */
  /* --c-brand stays the BRAND (lifted only as far as this ground needs to keep it legible) and
     --c-accent is the STYLE. Collapsing the two turned the header wordmark amber on `matrix`:
     the accent should drive emphasis and decoration, never the brand mark itself. */
  const resolveCol = c => readable(c === 'brand' ? brandCol : c, ground, 4.5);
  const accent = resolveCol(def.accent);
  /* A second accent, so a headline can colour two phrases rather than one. Every strong card in the
     reference set segments its title with two or three colours; one <em> can only ever mark one idea.
     A style that declares none reuses the first, which degrades to today's single-colour headline. */
  const accent2 = resolveCol(def.accent2 || def.accent);
  stage.style.setProperty('--c-accent', accent);
  stage.style.setProperty('--c-accent2', accent2);
  stage.style.setProperty('--d-accent', accent);

  /* 2b. geometry — the bands are reserved in core/canvas.js before a style is known, so a style that
        drops them has to hand the space back or every design gets a void where the header was. */
  const MARK = 64;                                   // the corner mark's box, matched in deco.css
  if (def.chrome !== 'full') {
    const C = window.CANVAS;
    /* The band must clear the mark, not merely shrink: at gx*1.9 the mark's bottom edge landed
       inside the headline. Reserve the mark plus a gap. */
    C.hdr = def.chrome === 'mark' ? C.gx + MARK + C.gap : C.gx;
    /* Only a mid-carousel slide gives the footer band back. `mark` drops the header band and keeps
       the follow row, because the handles are not decoration — they are the only route from a
       screenshot back to the account. */
    if (def.chrome === 'none') C.ftr = C.gx;
    C.cy = C.hdr;
    C.ch = C.h - C.hdr - C.ftr;
    stage.style.setProperty('--hdr', C.hdr + 'px');
    stage.style.setProperty('--ftr', C.ftr + 'px');
    stage.style.setProperty('--cy', C.cy + 'px');
    stage.style.setProperty('--ch', C.ch + 'px');
  }

  /* 3. classes — core/canvas.js used to write .theme-<x>, which no stylesheet ever selected */
  stage.classList.add('style-' + name, 'ground-' + def.ground, 'tone-' + (def.tone || 'black'),
    'deco-' + def.deco, 'chrome-' + def.chrome);

  /* 4. the decoration layer: one out-of-flow div, first child, pointer-events none. Being out of flow
        is what keeps core/fit.js honest — decoration can never push content around.
        renderSpec() replaces the whole of #stage.innerHTML, so this has to be re-mountable rather
        than inserted once at load; core/registry.js calls it after every render. */
  function mount() {
    const old = stage.querySelector(':scope > .deco');
    if (old) old.remove();
    const deco = document.createElement('div');
    deco.className = 'deco';
    let inner = '';
    if (def.deco === 'grain') inner = grainSvg();
    if (def.deco === 'mesh') inner = '<i class="m1"></i><i class="m2"></i><i class="m3"></i>';
    if (def.deco === 'glow') inner = '<i class="g1"></i><i class="g2"></i>';
    if (def.deco === 'bloom') inner = '<i class="crt"></i><i class="crt2"></i>';
    if (def.deco === 'beam') inner = '<i class="b1"></i><i class="b2"></i>';
    if (def.deco === 'ember') inner = '<i class="e1"></i><i class="e2"></i>';
    if (def.deco === 'panels') inner = panels();
    if (def.deco === 'blobs') inner = '<i class="bl1"></i><i class="bl2"></i><i class="bl3"></i>';
    deco.innerHTML = inner + '<i class="vig"></i>';
    stage.insertBefore(deco, stage.firstChild);
    return deco;
  }
  mount();

  /* An SVG turbulence at very low opacity: the 2026 grain look, generated rather than a bitmap,
     so the render stays byte-stable and needs no asset. */
  function grainSvg() {
    return '<svg class="grain" xmlns="http://www.w3.org/2000/svg"><filter id="gn">'
      + '<feTurbulence type="fractalNoise" baseFrequency="0.8" numOctaves="3" stitchTiles="stitch"/>'
      + '<feColorMatrix type="saturate" values="0"/></filter>'
      + '<rect width="100%" height="100%" filter="url(#gn)"/></svg>';
  }
  /* Bento: a few tinted panels behind the content, placed from the seeded hash so they are varied
     but identical on every build. */
  function panels() {
    let s = '';
    for (let i = 0; i < 4; i++) {
      const x = Math.round(hash(i * 3 + 1) * 70), y = Math.round(hash(i * 3 + 2) * 70);
      const w = 18 + Math.round(hash(i * 3 + 3) * 26);
      s += '<i class="pn" style="left:' + x + '%;top:' + y + '%;width:' + w + '%;height:' + w + '%"></i>';
    }
    return s;
  }

  window.STYLE = { name: name, def: def, accent: accent, accent2: accent2, ground: def.ground,
                   tone: def.tone || 'black', chrome: def.chrome, mount: mount,
                   hash: hash, contrast: contrast, readable: readable, DARK: DARK, LIGHT: LIGHT, ACCENTS: A, STYLES: STYLES };
})();
