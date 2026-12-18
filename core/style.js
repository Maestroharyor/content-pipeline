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
    /* the tailwind-motion video's utility theme (video-content-pipeline/core/styles/utility.css): Tailwind's slate,
       a sky glow top-left and a violet one bottom-right */
    utility:   { ground: 'dark', tone: 'black', deco: 'sky',    accent: '#38BDF8', accent2: '#A78BFA', chrome: 'full',
                 page: '#020617', card: '#0F172A', tokens: { line: '#1E293B', ink: '#F8FAFC', ink2: '#94A3B8', ink3: '#64748B' } },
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
    /* backend-one-click's route list: the video's violet (its infrastructure line), white ink, the yellow highlighter */
    'pop-violet': { ground: 'dark', tone: 'mid', deco: 'pop', accent: '#FFD23F', accent2: '#FFD23F', chrome: 'full',
                    page: '#7C4DFF', card: '#5A2FD6', tokens: { ink: '#FFFFFF', ink2: '#EDE5FF', ink3: '#D9CCFF', line: '#111111' } },
    tape:      { ground: 'dark', tone: 'mid',   deco: 'tape',   accent: A.orange, accent2: A.sky,    chrome: 'full',
                 page: '#24282D', card: '#31363D', tokens: { line: '#454B54' } },
    /* the mcp-server-tutorial video's wire theme: packet-trace black, orange request packets, blue responses */
    wire:      { ground: 'dark', tone: 'black', deco: 'beam',   accent: '#FF8A3D', accent2: '#5CC8FF', chrome: 'full',
                 page: '#07090D', card: '#0E1218', tokens: { line: '#2E3746' } },
    /* the backend-one-click video's metro theme (video-content-pipeline/core/styles/metro.css): a transit map on
       charcoal, the request is the amber train dot, the request path is the blue line. ink3 lifted from the
       video's #727C8B, which is 3.6:1 on this card */
    metro:     { ground: 'dark', tone: 'black', deco: 'glow',   accent: '#FFC23D', accent2: '#2F80FF', chrome: 'full',
                 page: '#101317', card: '#1E242C', tokens: { line: '#333B46', ink: '#F3F5F8', ink2: '#AEB6C2', ink3: '#8A93A1' } },
    /* the same transit map as `metro`, drawn by core/layouts/trace.js + core/styles/look-trace.css: the video's own
       faces (Inter Display, JetBrains Mono), its line colours, station cards, tickets and stamps */
    trace:     { ground: 'dark', tone: 'black', deco: 'trace',  accent: '#FFC23D', accent2: '#2F80FF', chrome: 'full',
                 page: '#101317', card: '#1B2029', fonts: { display: 'ID', body: 'Inter', mono: 'JB' },
                 tokens: { line: '#2A3039', ink: '#F3F5F8', ink2: '#AEB6C2', ink3: '#8A93A1' } },
    /* the mcp-vs-api video's diner theme (video-content-pipeline/core/styles/diner.css), drawn by core/layouts/trace.js
       + core/styles/look-diner.css: a kitchen pass, cream order tickets, enamel stations, rubber stamps, the course ticket */
    diner:     { ground: 'dark', tone: 'black', deco: 'diner',  accent: '#FFB547', accent2: '#4FD8C6', chrome: 'full',
                 page: '#13100D', card: '#1E1915', fonts: { display: 'ID', body: 'Inter', mono: 'JB' },
                 tokens: { line: '#3A3028', ink: '#FFF7EA', ink2: '#DCCDB8', ink3: '#A8967F' } },
    /* the kafka-vs-rabbitmq video's cafe theme (video-content-pipeline/core/styles/cafe.css), drawn by core/layouts/trace.js
       + core/styles/look-cafe.css: behind the counter, oat menu cards, the register's receipt tape, bookmarks, rubber stamps */
    cafe:      { ground: 'dark', tone: 'black', deco: 'cafe',   accent: '#6CC0FF', accent2: '#FF9A4D', chrome: 'full',
                 page: '#1F1510', card: '#2B1D16', fonts: { display: 'ID', body: 'Inter', mono: 'JB' },
                 tokens: { line: '#4A3528', ink: '#FFF6E9', ink2: '#E9D9C4', ink3: '#BCA58C' } },
    /* the reverse-proxy-lb-gateway video's bistro theme (video-content-pipeline/core/styles/bistro.css), drawn by
       core/layouts/trace.js + core/styles/look-bistro.css: a restaurant at night, ink-blue ground with a dot grid and the
       warm light pooling low, dark glass cards with a role-colour bar, mono eyebrows with a glowing dot */
    bistro:    { ground: 'dark', tone: 'black', deco: 'bistro', accent: '#FF6B57', accent2: '#4DB5FF', chrome: 'full',
                 page: '#090D18', card: '#121829', fonts: { display: 'ID', body: 'Inter', mono: 'JB' },
                 tokens: { line: '#2A3350', ink: '#F3F5FA', ink2: '#AEB8CD', ink3: '#7C88A1' } },
    /* the how-llms-are-trained video's studio theme (video-content-pipeline/core/styles/studio.css), drawn by
       core/layouts/trace.js + core/styles/look-studio.css: a mixing desk, charcoal brushed metal, rack ears with screws,
       faint knobs and LED ladders, the lamp's amber glow up top, the red on-air lamp on every eyebrow */
    studio:    { ground: 'dark', tone: 'black', deco: 'studio', accent: '#F2A33A', accent2: '#5CB8FF', chrome: 'full',
                 page: '#141518', card: '#1C1D21', fonts: { display: 'ID', body: 'Inter', mono: 'JB' },
                 tokens: { line: '#34373D', ink: '#EEE9DE', ink2: '#BDB6A8', ink3: '#948E82' } },
    /* the undo-git-mistakes video's gitgraph theme (video-content-pipeline/core/styles/gitgraph.css), drawn by
       core/layouts/trace.js + core/styles/look-gitgraph.css: a dark Git client, GitHub-dark ground with commit lanes in
       the margins, dark panels with a role-colour bar, HEAD orange, mono eyebrows with a glowing dot */
    gitgraph:  { ground: 'dark', tone: 'black', deco: 'gitgraph', accent: '#FF8A3D', accent2: '#3FB950', chrome: 'full',
                 page: '#0D1117', card: '#161B22', fonts: { display: 'ID', body: 'Inter', mono: 'JB' },
                 tokens: { line: '#30363D', ink: '#E6EDF3', ink2: '#9EA7B3', ink3: '#7D8590' } },
    /* the php2shell video's case file (look B, video-content-pipeline/projects/php2shell/looks.css), drawn by
       core/layouts/trace.js + core/styles/look-casefile.css: a dark desk, taped paper clippings, manila cards and tags,
       red rubber stamps, the case tab as the topic chip and the exhibit label as the eyebrow */
    casefile:  { ground: 'dark', tone: 'black', deco: 'casefile', accent: '#FF5A4E', accent2: '#E8C77A', chrome: 'full',
                 page: '#14110E', card: '#221D17', fonts: { display: 'ID', body: 'Inter', mono: 'JB' },
                 tokens: { line: '#3A3229', ink: '#F5EFE4', ink2: '#D9CDB8', ink3: '#A8987F' } },
    /* the frontend-one-click video's Inspect look (video-content-pipeline/projects/frontend-one-click/looks/inspect.css),
       drawn by core/layouts/trace.js + core/styles/look-inspect.css: Chrome's light grey, Google blue, station cards as
       small browser windows, tickets as VS Code panes, the DevTools inspector box as the highlight */
    inspect:   { ground: 'light', tone: 'light', deco: 'inspect', accent: '#1a73e8', accent2: '#f9ab00', chrome: 'full',
                 page: '#e8eaed', card: '#ffffff', fonts: { display: 'ID', body: 'Inter', mono: 'JB' },
                 tokens: { line: '#dadce0', ink: '#202124', ink2: '#5f6368', ink3: '#6b7075' } },
    /* the ai-concepts video's debugger theme (video-content-pipeline/core/styles/debugger.css), drawn by
       core/layouts/trace.js + core/styles/look-debugger.css: one debugging session in an IDE, editor panes with a
       gutter, the breakpoint red, the term counter tab. ink3 lifted from the video's #6F7D93 (4.1:1 on the card) */
    /* the sessions-vs-jwt video's signed theme (video-content-pipeline/core/styles/signed.css), drawn by core/layouts/trace.js
       + core/styles/look-signed.css: a token's three parts as the palette (header rose, payload violet, signature cyan),
       a near-black ink ground with a faint dot grid and token segments drifting in the margins, dark glass cards */
    signed:    { ground: 'dark', tone: 'black', deco: 'signed', accent: '#FB4B7E', accent2: '#3CC7F5', chrome: 'full',
                 page: '#0D0C14', card: '#15131F', fonts: { display: 'ID', body: 'Inter', mono: 'JB' },
                 tokens: { line: '#2A2640', ink: '#F3F1FA', ink2: '#B4ADCF', ink3: '#8A83A8' } },
    /* the localhost-vs-0000 video's twilight theme (video-content-pipeline/core/styles/twilight.css), drawn by core/layouts/trace.js
       + core/styles/look-twilight.css: a dusk sky with stars, clouds and a lit skyline, chunky inked cards, mint key phrases;
       the video's drawn scenes (the building, the devices) come in as project images (k: 'img') */
    twilight:  { ground: 'dark', tone: 'black', deco: 'twilight', accent: '#7CF2B8', accent2: '#FFC98B', chrome: 'full',
                 page: '#140F2E', card: '#1E1846', fonts: { display: 'ID', body: 'Inter', mono: 'JB' },
                 tokens: { line: '#3A3270', ink: '#FFF4DC', ink2: '#D6CDF2', ink3: '#A79ED4' } },
    debugger:  { ground: 'dark', tone: 'black', deco: 'debugger', accent: '#FFD166', accent2: '#7BA7FF', chrome: 'full',
                 page: '#0E1116', card: '#151A22', fonts: { display: 'ID', body: 'Inter', mono: 'JB' },
                 tokens: { line: '#2C3646', ink: '#E6EDF7', ink2: '#A3AFC2', ink3: '#8592A8' } },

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
  /* the run's chosen font (renderer/project.js FONTS) beats the style's display and body faces */
  { const ff = window.PROJECT && window.PROJECT.fontFamily;
    /* no Inter fallback in the list: an @font-face that is listed but never needed stays unloaded, and
       document.fonts.check() (the probe's font gate) then reports the whole stack as not loaded */
    if (ff) for (const k of ['display', 'body']) stage.style.setProperty('--f-' + k, ff + ',sans-serif'); }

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
    if (def.deco === 'sky') inner = '<i class="g1"></i><i class="g2"></i>';
    if (def.deco === 'bloom') inner = '<i class="crt"></i><i class="crt2"></i>';
    if (def.deco === 'beam') inner = '<i class="b1"></i><i class="b2"></i>';
    if (def.deco === 'ember') inner = '<i class="e1"></i><i class="e2"></i>';
    if (def.deco === 'panels') inner = panels();
    if (def.deco === 'blobs') inner = '<i class="bl1"></i><i class="bl2"></i><i class="bl3"></i>';
    /* trace: the video's map ground, faint dashed lines and two roundels (look-trace.css) */
    if (def.deco === 'trace') inner = '<svg class="map" viewBox="0 0 1080 1350" preserveAspectRatio="none">'
      + '<path d="M-40 250 C 300 180, 520 420, 1120 300"/><path d="M-40 1020 C 380 900, 640 1160, 1120 980"/>'
      + '<path d="M210 -40 C 160 400, 330 900, 240 1390"/><path d="M880 -40 C 960 500, 760 900, 900 1390"/>'
      + '<circle cx="930" cy="160" r="120"/><rect x="780" y="140" width="300" height="42"/>'
      + '<circle cx="140" cy="1180" r="120"/><rect x="-10" y="1160" width="300" height="42"/></svg>';
    /* diner: the video's tiled backsplash, three heat lamps and the chrome order rail (look-diner.css) */
    if (def.deco === 'diner') inner = '<i class="bsp"></i><i class="lamp l1"></i><i class="lamp l2"></i><i class="lamp l3"></i>'
      + '<i class="rail"><b style="left:16%"></b><b style="left:50%"></b><b style="left:84%"></b></i>';
    /* cafe: the video's chalkboard grain, a pendant-light pool and the wooden counter edge (look-cafe.css) */
    if (def.deco === 'cafe') inner = '<i class="grain"></i><i class="pend"></i><i class="counter"></i>';
    /* bistro: the video's dot grid, the restaurant's warm glow low in the frame, a cool wash top left (look-bistro.css) */
    if (def.deco === 'bistro') inner = '<i class="grid"></i><i class="warm"></i><i class="cool"></i>';
    /* studio: the video's desk: brushed metal, rack ears with screws, a few faint knobs and LED ladders, the lamp glow (look-studio.css) */
    if (def.deco === 'studio') {
      const screws = [60, 360, 680, 1000, 1290].map(y => `<i style="top:${y}px"></i>`).join('');
      const knob = (x, y, s, r) => `<i class="gk" style="left:${x}px;top:${y}px;--s:${s}px"><b style="rotate:${r}deg"></b></i>`;
      const lad = (x, y, n) => `<i class="gl" style="left:${x}px;top:${y}px">` + Array.from({ length: 12 }, (_, k) => `<i class="${k < n ? (k > 9 ? 'on r' : k > 7 ? 'on w' : 'on') : ''}"></i>`).join('') + '</i>';
      inner = '<i class="brush"></i><i class="lamp"></i>' + knob(70, 210, 90, -40) + knob(930, 1060, 110, 60) + knob(960, 520, 70, 120)
        + lad(76, 980, 7) + lad(990, 260, 9) + `<i class="ear l">${screws}</i><i class="ear r">${screws}</i>`;
    }
    /* gitgraph: the video's `lanes` ground: a commit lane down each margin with rings, one branch out and back on the left
       (look-gitgraph.css), the content darkened, HEAD's orange glow up top */
    if (def.deco === 'gitgraph') {
      const ring = (x, y, c) => `<circle cx="${x}" cy="${y}" r="13" stroke="${c}"/>`;
      inner = '<i class="grid"></i><svg class="lanes" viewBox="0 0 1080 1350" preserveAspectRatio="none">'
        + '<path d="M44 -20V1370" stroke="#58A6FF"/><path d="M44 420C44 470 96 480 96 530V760C96 810 44 820 44 870" stroke="#3FB950"/>'
        + '<path d="M1036 -20V1370" stroke="#BC8CFF"/>'
        + [120, 300, 640, 1000, 1180].map(y => ring(44, y, '#58A6FF')).join('') + [560, 700].map(y => ring(96, y, '#3FB950')).join('')
        + [200, 470, 820, 1100].map(y => ring(1036, y, '#BC8CFF')).join('') + '</svg><i class="dim"></i><i class="head"></i>';
    }
    /* casefile: the video's desk, a warm lamp pool and a fine paper grain (look-casefile.css) */
    /* signed: the video's dot grid, a rose wash top right, a cyan pool low, and three-part token segments in the margins (look-signed.css) */
    if (def.deco === 'signed') inner = '<i class="grid"></i><i class="rose"></i><i class="cyan"></i>'
      + [[64, 150, -8], [790, 1080, 6], [700, 70, 4], [40, 1230, -5]].map(([x, y, r]) => '<i class="tok" style="left:' + x + 'px;top:' + y + 'px;rotate:' + r + 'deg"><b class="h"></b><u></u><b class="p"></b><u></u><b class="s"></b></i>').join('');
    /* twilight: the video's dusk ground, aurora, stars, two clouds and a skyline of lit windows along the bottom (look-twilight.css) */
    if (def.deco === 'twilight') {
      const B = [[0, 120, 150], [92, 70, 210], [150, 110, 120], [246, 90, 180], [326, 130, 140], [440, 80, 230], [508, 120, 160], [612, 100, 200],
        [700, 140, 130], [826, 90, 190], [904, 110, 150], [1000, 80, 220]];
      let rects = '';
      B.forEach(([x, w, h], i) => { rects += '<rect x="' + x + '" y="' + (260 - h) + '" width="' + w + '" height="' + h + '"/>';
        for (let r = 0; r < Math.floor((h - 30) / 34); r++) for (let c = 0; c < Math.floor((w - 20) / 26); c++)
          if ((i * 7 + r * 3 + c * 5) % 4 !== 0) rects += '<rect class="w" x="' + (x + 14 + c * 26) + '" y="' + (260 - h + 20 + r * 34) + '" width="10" height="14"/>'; });
      inner = '<i class="aur"></i><i class="stars"></i><i class="cloud" style="left:70px;top:150px;width:230px"></i><i class="cloud" style="left:760px;top:90px;width:260px"></i>'
        + '<svg class="sky" viewBox="0 0 1080 260" preserveAspectRatio="none">' + rects + '</svg>';
    }
    if (def.deco === 'casefile') inner = '<i class="desk"></i><i class="grain"></i>';
    /* inspect: the video's light wash and its ghosts: faint frontend shapes and dashed routes at the edges (look-inspect.css) */
    if (def.deco === 'inspect') inner = '<i class="wash"></i>'
      + '<svg class="rt" viewBox="0 0 1080 1350" preserveAspectRatio="none"><path d="M-40 1180 C 220 1110, 420 1250, 640 1190 S 980 1120, 1120 1200"/>'
      + '<path d="M1120 300 C 900 340, 820 270, 600 300 S 200 260, -40 320"/><circle cx="268" cy="1172" r="7"/><circle cx="840" cy="292" r="7"/></svg>'
      + '<b class="gh win" style="left:-70px;top:470px"><i></i></b><b class="gh tx" style="left:870px;top:610px">&lt;/&gt;</b>'
      + '<b class="gh tx" style="left:-14px;top:880px">{ }</b><b class="gh comp" style="left:880px;top:880px"><span>&lt;Cart /&gt;</span></b>'
      + '<b class="gh sw" style="left:70px;top:1150px"><i></i><i></i><i></i><i></i></b>'
      + '<svg class="gh cur" style="left:990px;top:330px" viewBox="0 0 24 24"><path d="M5 3l14 8-6.2 1.6L16 20l-2.6 1.2-3.2-7.4L5 18z"/></svg>';
    /* debugger: the video's IDE ground: a faint line-number gutter down the left, breakpoint dots on it, a current-line
       wash, and code ghosts ({ }, //, $, =>) at the edges (look-debugger.css) */
    if (def.deco === 'debugger') {
      let gut = '';
      for (let i = 1; i <= 34; i++) gut += '<span' + (i === 9 || i === 23 ? ' class="bp"' : '') + '>' + i + '</span>';
      inner = '<i class="glow"></i><i class="cur"></i><b class="gut">' + gut + '</b>'
        + '<b class="gh" style="left:900px;top:560px">{ }</b><b class="gh sm" style="left:960px;top:1010px">//</b>'
        + '<b class="gh sm" style="left:110px;top:1190px">$_</b><b class="gh sm" style="left:930px;top:250px">=&gt;</b>';
    }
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
