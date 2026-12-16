/* folio: storage you can see. Built for projects/database-indexes, his pick of four rendered looks (2026-11-24: "I like a
   and b. Can we incorporate both? I like how it shows the rows read for both"). One theme, two families on one ground:
   Stacks (A) draws every analogy as a library after hours (ink-outlined props, KoHo lettering inside the drawings, a
   lamp pool of warm light), Isoblocks (B) draws the data as physical storage in an isometric view (every 8 kB page a
   block, the table a floor of blocks, the B-tree floating tiers, JetBrains Mono readouts in electric blue). A theme ON
   slate (PROJECT.theme 'folio', themeBase ['slate']): slate's engine, ON / split pushes, VS Code, Terminal, psql,
   chips, cards, arrows and the tracker all apply.

   ---------- bphone: an iPhone 15 Pro running the banking app's Transactions screen (iOS dark)
     {w (h computed), app: {name, color}, tap?: beat (a touch ring on "Transactions"), load: beat (the list cascades in),
      spin?: beat (the spinner turns from here until load; default: from the entrance), q?: beat (a ? over the empty list)}
   ---------- readout: the live rows-read + time readout (his favourite part of look B)
     {rows: {b, to, d?, from?}, time?: {b, to, d?, dec? (4), suf? ' s'}, label? 'rows read', plan?: [[beat, text]], cls?: b|r|g}
     rows rolls from `from` (0) to `to` over d (default: instant), time the same; plan swaps a mono label.
   ---------- scene: one animated SVG drawing, every part timed by data attributes (beats are cue-sheet names or seconds):
     {svg, vb?: [w, h] (default the item box)}. On any element (use a <g> without its own transform for the moving ones):
       data-b="beat"      enters on the beat (data-fx: rise (default) | pop | fade | drop | slam: a stamp landing from 1.7x)
       data-out="beat"    fades out on the beat, down to data-dim (0)
       data-on="beat"     gets class `on` from the beat (data-off="beat" takes it off again)
       data-draw="beat"   a path drawn on from the beat (needs pathLength="1"), over data-d (.6 s)
       data-ct="beat"     its text counts from data-from (0) to data-to over data-d (1.2 s); data-dec, data-pre, data-suf, data-comma
       data-mv="beat"     moves by data-dx / data-dy over data-d (.7 s); several moves: data-mv2 / data-dx2 / data-dy2
       data-sweep="beat"  its children with data-i (0..1, their order) light (class lit) one after another over data-d (2 s)
       data-flip="beat"    a page turning over: scaleX swings n times (data-n 8) over data-d (3 s), hinged on data-origin
       data-spin="1"      turns continuously (a spinner, a stopwatch hand: data-rps)
       data-turn="beat"    a card turns over (scaleX |cos|; [data-side=back|face] children swap halfway) over data-dt (.5 s)
       data-zm="beat"      scales to data-z over data-dz (.8 s), about data-origin
   ---------- the ground: B's navy void with iso particles drifting up, a soft blue pool that wanders. A scenes carry their own lamp pool (FO.lamp). Margins and low opacity: never behind a word.

   window.FO: drawing helpers for slide authors (SVG strings): iso(x, y, z) projection, block, floor, slab, ink props. */
(function () {
  if (!window.SL) throw new Error('folio: core/templates/slate.js must load first');
  const ON = !!(window.PROJECT && PROJECT.theme === 'folio');
  const U = SL.util, f1 = U.f1, cl = U.cl, eo = U.eo;
  const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  const bk = x => { x = cl(x, 0, 1); const c = 1.7; return 1 + (c + 1) * Math.pow(x - 1, 3) + c * Math.pow(x - 1, 2); };
  const eio = x => { x = cl(x, 0, 1); return x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; };
  const HS = n => { const s = Math.sin(n * 127.1 + 11.3) * 43758.5453; return s - Math.floor(s); };

  /* beat clock: seconds since a beat (or since `b` seconds into the slide); -1 before; 99 on a poster past it */
  function clock(c, B, it) {
    const t = c.local;
    const atB = b => {
      if (b == null || b === '') return null;
      if (typeof b === 'number' || /^-?[\d.]+$/.test(b)) return t - +b;
      // "name+0.4" / "name-0.2": that beat shifted by seconds (race-conditions: staggers that follow a spoken word)
      const m = /^(.+?)([+-][\d.]+)$/.exec(b); if (m) { const r = atB(m[1]); return r == null || r === 99 ? r : r - +m[2]; }
      const v = B.at(b, .5, .6, 'enter', { focal: false });
      return v.beat || B.on ? t - v.s : (v.p >= 1 ? 99 : -1);
    };
    const pre = it.__pre || it.pre;
    const r0 = pre ? { s: -99 } : U.enterAt(c, B, it, .6);
    const s0 = pre ? -99 : (r0.beat || B.on ? r0.s : null);
    const since = s0 == null ? (r0.p >= 1 ? 99 : r0.p * 2) : t - s0;
    return { t, atB, since };
  }
  const isBeat = b => b != null && b !== '' && !/^-?[\d.]+$/.test(String(b));
  const baseBeat = b => String(b).replace(/[+-][\d.]+$/, '');   // "tw+.3" → "tw"

  /* =========================== bphone =========================== */
  const PW = 433, PH = 892, SW = 393;
  let UID = 0;
  /* review 3: "UI should be real bank UI mockup built", "use real icons, images instead of letters, time and date like a real
     UI", "transaction history of the two apps should be different". Each app carries its own history (app.rows, kit.js) as
     {m: merchant, sub: detail line with the time, amt, ic: glyph, c: tile colour, day: section header}; this is the fallback. */
  const ROWS = [
    { m: 'Corner Coffee', sub: '8:42 AM · Card ··4821', amt: '−$4.80', ic: 'coffee', c: '#C8814B', day: 'Today' },
    { m: 'Northwind Payroll', sub: '6:00 AM · Direct deposit', amt: '+$3,250.00', ic: 'briefcase', c: '#30A46C', day: 'Today' },
    { m: 'Green Grocer', sub: '6:31 PM · Card ··4821', amt: '−$62.17', ic: 'cart', c: '#2FA7BF', day: 'Yesterday' },
    { m: 'Metro Transit', sub: '8:15 AM · Card ··4821', amt: '−$2.75', ic: 'train', c: '#5E5CE6', day: 'Yesterday' },
    { m: 'Riverside Rentals', sub: '9:00 AM · Transfer', amt: '−$1,400.00', ic: 'home', c: '#E8890C', day: 'Sat, Nov 22' },
    { m: 'City Power', sub: '7:12 AM · Autopay', amt: '−$71.45', ic: 'bolt', c: '#C9A400', day: 'Sat, Nov 22' },
    { m: 'Pulse Gym', sub: '6:05 AM · Card ··4821', amt: '−$35.00', ic: 'dumbbell', c: '#E5484D', day: 'Sat, Nov 22' },
    { m: 'Flick Stream', sub: '12:00 AM · Subscription', amt: '−$15.99', ic: 'play', c: '#8E4EC6', day: 'Sat, Nov 22' },
  ];
  /* 24-unit line glyphs (stroke 2, round): merchant categories, the account screen's actions and the tab bar */
  const GL = {
    coffee: 'M5 9h11v5a5 5 0 0 1-5 5h-1a5 5 0 0 1-5-5zM16 10h2a2.5 2.5 0 0 1 0 5h-2M8 3v3M11 3v3M14 3v3',
    briefcase: 'M4 8h16v11H4zM9 8V5h6v3M4 13h16', cart: 'M3 4h3l2.4 10.5h10L21 7H7M9.5 19.5h.01M17 19.5h.01',
    train: 'M7 3h10a2 2 0 0 1 2 2v9a3 3 0 0 1-3 3H8a3 3 0 0 1-3-3V5a2 2 0 0 1 2-2zM5 10h14M8 21l2-4M16 21l-2-4M9 14h.01M15 14h.01',
    home: 'M3 11l9-7 9 7M5 10v10h14V10M10 20v-6h4v6', bolt: 'M13 2L4 14h7l-1 8 9-12h-7z', dumbbell: 'M6 7v10M3 9v6M18 7v10M21 9v6M6 12h12',
    book: 'M4 5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2zM4 21V5M8 7h7', play: 'M5 4h14a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2zM10 9v6l5-3z',
    fuel: 'M4 21V5a2 2 0 0 1 2-2h6a2 2 0 0 1 2 2v16M3 21h12M4 10h10M14 8l3 2v7a1.5 1.5 0 0 0 3 0V9l-3-3', food: 'M7 3v8M5 3v5a2 2 0 0 0 4 0V3M7 11v10M17 3c-2 1-3 4-3 7h3v11',
    phone: 'M8 2h8a2 2 0 0 1 2 2v16a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2zM11 18h2', car: 'M5 11l2-5h10l2 5M4 11h16v6H4zM7 17v2M17 17v2M7.5 14h.01M16.5 14h.01',
    drop: 'M12 3c3 4 6 7 6 11a6 6 0 0 1-12 0c0-4 3-7 6-11z', bag: 'M5 8h14l-1 13H6zM9 8V6a3 3 0 0 1 6 0v2', transfer: 'M4 8h14M14 4l4 4-4 4M20 16H6M10 12l-4 4 4 4',
    list: 'M9 6h11M9 12h11M9 18h11M4.5 6h.01M4.5 12h.01M4.5 18h.01', doc: 'M6 3h8l4 4v14H6zM14 3v4h4M9 12h6M9 16h6',
    target: 'M12 3a9 9 0 1 0 .01 0M12 7.5a4.5 4.5 0 1 0 .01 0M12 11.5h.01', send: 'M4 12l16-8-6 16-3-7z', bill: 'M6 3h12v18l-3-2-3 2-3-2-3 2zM9 8h6M9 12h6',
    card: 'M3 6h18v12H3zM3 10h18M6 15h4', grid: 'M5 5h5v5H5zM14 5h5v5h-5zM5 14h5v5H5zM14 14h5v5h-5z', bell: 'M6 16v-5a6 6 0 0 1 12 0v5l2 2H4zM10 20.5a2 2 0 0 0 4 0',
    search: 'M11 4a7 7 0 1 0 .01 0M20 20l-4-4', user: 'M12 4a4 4 0 1 0 .01 0M4 21c1-4 4-6 8-6s7 2 8 6', eye: 'M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12zM12 9a3 3 0 1 0 .01 0',
    filter: 'M4 6h16M7 12h10M10 18h4', check: 'M5 12.5l4.5 4.5L19 7.5',
  };
  const ic = (n, s = 22, col = '#fff', sw = 2) => `<svg viewBox="0 0 24 24" width="${s}" height="${s}" fill="none" stroke="${col}" stroke-width="${sw}" stroke-linecap="round" stroke-linejoin="round"><path d="${GL[n]}"/></svg>`;
  /* the bank's own mark (home icon, balance card): Fern a leaf, Crest a shield */
  const LOGO = {
    leaf: col => `<path d="M31 11c13 4 19 15 15 30-15 3-26-5-25-19 1-5 4-9 10-11z" fill="#fff"/><path d="M19 49c5-9 12-17 21-24" stroke="${col}" stroke-width="3.4" stroke-linecap="round" fill="none"/>`,
    shield: col => `<path d="M31 9l17 6v13c0 11-7 18-17 23-10-5-17-12-17-23V15z" fill="#fff"/><path d="M23 30l8-7 8 7M23 38l8-7 8 7" stroke="${col}" stroke-width="3.6" stroke-linecap="round" stroke-linejoin="round" fill="none"/>`,
  };
  const status = ink => `<svg class="fo-sb" viewBox="0 0 ${SW} 54" width="${SW}" height="54"><text x="64" y="35" text-anchor="middle" fill="${ink}" class="tm">9:41</text>` +
    `<g fill="${ink}"><rect x="291" y="27.5" width="3.2" height="5" rx=".8"/><rect x="296" y="25" width="3.2" height="7.5" rx=".8"/><rect x="301" y="22.5" width="3.2" height="10" rx=".8"/><rect x="306" y="20" width="3.2" height="12.5" rx=".8"/>` +
    `<path d="M323.5 32.4 320.6 29.4a4.2 4.2 0 0 1 5.8 0zM317.8 26.7l1.7 1.7a5.6 5.6 0 0 1 8 0l1.7-1.7a8 8 0 0 0-11.4 0zM315 23.9l1.6 1.7a9.6 9.6 0 0 1 13.8 0l1.6-1.7a12 12 0 0 0-17 0z"/>` +
    `<rect x="338" y="20.5" width="25" height="12" rx="3.6" fill="none" stroke="${ink}" stroke-opacity=".4" stroke-width="1.1"/><rect x="340" y="22.5" width="21" height="8" rx="2"/><path d="M364.6 24.4v4.2a2.2 2.2 0 0 0 0-4.2z" opacity=".45"/></g></svg>`;
  const tabs = (app, on) => `<div class="fo-tabs">${[['home', 'Home'], ['transfer', 'Payments'], ['card', 'Cards'], ['user', 'Profile']].map(([g, l], i) =>
    `<span${i === on ? ` style="color:${app.color || '#64D2FF'}"` : ''}>${ic(g, 24, i === on ? app.color || '#64D2FF' : '#8E8E93')}${l}</span>`).join('')}<i class="hb"></i></div>`;
  /* the Transactions screen: title, search, filter chips, the day-grouped list (merchant tile, name, time line, amount), and
     the skeleton that stands in for it while the request is in flight */
  function bankScreen(app) {
    const rows = app.rows || ROWS, days = [];
    rows.forEach((r, i) => { let d = days.find(x => x.day === r.day); if (!d) days.push(d = { day: r.day, rs: [] }); d.rs.push([r, i]); });
    const list = days.map(d => `<div class="fo-day">${esc(d.day)}</div><div class="fo-grp">${d.rs.map(([r, i]) =>
      `<div class="fo-row" data-r="${i}"><i style="background:${r.c}">${ic(r.ic, 22)}<u class="bd"></u></i><b>${esc(r.m)}<small>${esc(r.sub)}</small></b><span class="${r.amt[0] === '+' ? 'in' : ''}">${esc(r.amt)}</span></div>`).join('')}</div>`).join('');
    const skel = days.map(d => `<div class="fo-day"><u></u></div><div class="fo-grp">${d.rs.map(() => '<div class="sk"><i></i><b><u></u><u></u></b><s></s></div>').join('')}</div>`).join('');
    return `<div class="fo-app"><div class="fo-top"><span class="fo-back" style="color:${app.color || '#64D2FF'}">‹ Home</span><span class="fo-dots">${ic('filter', 22, app.color || '#64D2FF')}</span></div>` +
      `<div class="fo-title">Transactions</div><div class="fo-search">${ic('search', 17, '#8E8E93')}<span>Search transactions</span></div>` +
      `<div class="fo-chips"><span class="on" style="background:${app.color || '#64D2FF'}">All</span><span>Income</span><span>Spending</span><span>Pending</span></div>` +
      `<div class="fo-list" style="--hc:${app.color || '#64D2FF'}">${list}</div><div class="fo-skel">${skel}<em class="sh"></em></div>${tabs(app, 0)}</div>`;
  }
  /* the account screen an app opens on: greeting, balance card, quick actions, the account rows ("Transactions" is tapped) */
  function acctScreen(app) {
    const col = app.color || '#64D2FF', mark = LOGO[app.logo || 'leaf'];
    return `<div class="fo-acct"><div class="fo-top"><span class="av" style="background:${col}">L</span><span class="gr"><small>Good morning</small>Leo</span><span class="fo-dots">${ic('search', 22)}${ic('bell', 22)}</span></div>` +
      `<div class="bal" style="background:linear-gradient(135deg,${app.card ? app.card[0] : '#1F3B73'},${app.card ? app.card[1] : '#0E1E40'})"><svg class="lg" viewBox="0 0 62 62" width="38" height="38">${mark(app.card ? app.card[0] : '#1F3B73')}</svg>` +
      `<small>Everyday Checking ··4821</small><b>$4,213.58</b><span>Available balance</span><em>${ic('eye', 20, '#fff', 1.8)}</em><p>Savings ··7730<i>$12,480.00</i></p></div>` +
      `<div class="qa">${[['send', 'Send'], ['bill', 'Pay bills'], ['card', 'Cards'], ['grid', 'More']].map(([g, q]) => `<span><i>${ic(g, 24, col)}</i>${q}</span>`).join('')}</div>` +
      `<div class="sec">Your accounts</div><div class="rows">` +
      [['list', 'Transactions', 'All activity, newest first', '#2F6FED'], ['doc', 'Statements', 'Monthly PDFs', '#8E4EC6'], ['target', 'Savings goals', '2 goals on track', '#30A46C']].map(([g, t, s, c], i) =>
        `<div class="rw${i ? '' : ' tx'}"><i style="background:${c}">${ic(g, 20)}</i><b>${t}<small>${s}</small></b><em>›</em>${i ? '' : '<i class="fo-tapr"></i>'}</div>`).join('') + `</div>` +
      `<div class="ins"><small>Spent in November</small><b>$1,642.30</b><span>of $2,400 budget</span><u><i style="width:68%;background:${col}"></i></u></div>${tabs(app, 0)}</div>`;
  }
  /* bank app icons on the home grid (the two banks sit in the first row's last two slots, the stock icons there left out) */
  const BANKS = window.DI_BANKS || [{ name: 'Fern Bank', label: 'Fern', color: '#64D2FF', grad: ['#2E9BD6', '#0E4F8A'], logo: 'leaf', slot: 2 }, { name: 'Crest Bank', label: 'Crest', color: '#FF9F0A', grad: ['#FFB23F', '#C25E00'], logo: 'shield', slot: 3 }];
  const HOME_APPS = ['FaceTime', 'Calendar', 'Photos', 'Camera', 'Mail', 'Notes', 'Reminders', 'Clock', 'Maps', 'Weather', 'App Store', 'Health', 'Wallet', 'Calculator', 'Settings'];
  const bankIcon = (bk, G, u) => { const x = G.COLX[bk.slot % 4], y = G.ROW0 + Math.floor(bk.slot / 4) * G.PITCH;
    return `<g transform="translate(${x} ${y})"><defs><linearGradient id="${u}bk${bk.slot}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${bk.grad[0]}"/><stop offset="1" stop-color="${bk.grad[1]}"/></linearGradient></defs>` +
      `<rect width="${G.IC}" height="${G.IC}" rx="14" fill="url(#${u}bk${bk.slot})"/>${LOGO[bk.logo](bk.grad[1])}<text class="lbl" x="31" y="80" text-anchor="middle">${esc(bk.label)}</text></g>`; };
  /* timing of a tap into Transactions: the ring (0-.4 s), the screen pushes in (.1-.4 s), then the request leaves (REQ): the
     skeleton holds `lag` s from there ("no api calls are instant"); a load-time readout starts on the same REQ */
  const REQ = .4;
  SL.kind('bphone', {
    fx: 'up',
    /* {app, home?: true (starts on the home screen), open?: beat (the app icon is tapped, the app zooms open on its account
        screen), tap?: beat (Transactions is tapped, the list screen pushes in), lag?: s from the request (tap + .4 s) to the
        list, load?: beat (instead of lag), find?: {row, q, ok} (that row asks "?" on q, turns green with a tick on ok),
        screen?: html (any other app), feed?: {b, n, step, d}, readB?: beat (the list lights: these are the rows a query reads)}
       Database-indexes review 2: "should be from the home screen to transactions, there should be a click"; the skeleton
       never blinks back once the list is in. Review 3: the zoom and the taps slowed so each step reads. */
    beats: it => [it.tap, it.open, it.load, it.readB, it.feed && it.feed.b, it.find && it.find.q, it.find && it.find.ok].filter(isBeat),
    html: it => {
      const k = it.w / PW, u = 'fot' + (++UID), G = SL.HOMEGEO;
      const btn = `<rect x="-3.5" y="150" width="5" height="34" rx="2"/><rect x="-3.5" y="214" width="5" height="62" rx="2"/><rect x="-3.5" y="290" width="5" height="62" rx="2"/><rect x="${PW - 1.5}" y="238" width="5" height="96" rx="2"/>`;
      const me = BANKS.find(bk => bk.name === (it.app || {}).name) || BANKS[0];
      const apps = HOME_APPS.map((a, i) => BANKS.some(bk => bk.slot === i) ? null : a);
      const home = it.home ? `<div class="fo-home">${SL.homeSvg(apps)}<svg class="bk" width="${G.SW}" height="${G.SH}" viewBox="0 0 ${G.SW} ${G.SH}">${BANKS.map(bk => bankIcon(bk, G, u)).join('')}</svg>` +
        `<i class="fo-tap ti" style="left:${G.COLX[me.slot % 4] + G.IC / 2 - 45}px;top:${G.ROW0 + Math.floor(me.slot / 4) * G.PITCH + G.IC / 2 - 45}px"></i></div>` : '';
      const ox = G.COLX[me.slot % 4] + G.IC / 2, oy = G.ROW0 + Math.floor(me.slot / 4) * G.PITCH + G.IC / 2;
      const app = it.screen ? it.screen : `<div class="fo-appw" style="transform-origin:${ox}px ${oy}px">${it.home || it.open ? acctScreen(it.app || {}) : ''}<div class="fo-txw">${bankScreen(it.app || {})}</div></div>`;
      return `<div class="fo-iph" style="transform:scale(${k.toFixed(5)})"><svg class="frm" width="${PW + 8}" height="${PH}" viewBox="-4 0 ${PW + 8} ${PH}"><defs><linearGradient id="${u}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#C9C6BF"/><stop offset=".35" stop-color="#8E8B85"/><stop offset=".65" stop-color="#B3AFA8"/><stop offset="1" stop-color="#77746F"/></linearGradient></defs>` +
        `<g fill="url(#${u})">${btn}</g><rect x="0" y="0" width="${PW}" height="${PH}" rx="72" fill="url(#${u})"/><rect x="3" y="3" width="${PW - 6}" height="${PH - 6}" rx="69" fill="#0A0A0A"/></svg>` +
        `<div class="scr">${app}${home}${status('#fff')}<i class="isl"></i></div></div>`;
    },
    frame: (c, B, it, e) => {
      const K = clock(c, B, it), t = K.t;
      if (it.feed) { const a = K.atB(it.feed.b), per = it.feed.d / it.feed.n, fd = e.querySelector('.fo-feed');
        const pos = a == null || a < 0 ? 0 : Math.min(it.feed.n, Math.floor(a / per) + eio(cl((a % per) / Math.min(.45, per * .6), 0, 1)));
        if (fd) fd.style.transform = `translateY(${f1(-pos * it.feed.step)}px)`; }
      if (it.screen) return;
      // the home screen: the icon's tap ring (.45 s), then the app zooms open from its icon (.5 s) and the home grid fades behind it
      const op = it.open != null ? K.atB(it.open) : (it.home ? null : 99), opened = op != null && op >= .12;
      const hm = e.querySelector('.fo-home'), aw = e.querySelector('.fo-appw');
      if (hm) { const ti = hm.querySelector('.ti'), tk = op == null || op < 0 ? 0 : cl(op / .45, 0, 1);
        ti.style.opacity = tk > 0 && tk < 1 ? (1 - tk * tk).toFixed(3) : 0; ti.style.transform = `scale(${(.5 + .9 * eo(tk)).toFixed(3)})`;
        hm.style.opacity = opened ? (1 - cl((op - .2) / .35, 0, 1)).toFixed(3) : 1; hm.style.visibility = +hm.style.opacity <= 0 ? 'hidden' : ''; }
      if (aw) { const z = !it.home ? 1 : opened ? eo(cl((op - .12) / .5, 0, 1)) : 0; aw.style.transform = `scale(${(.12 + .88 * z).toFixed(4)})`; aw.style.opacity = (it.home ? cl(z * 2.5, 0, 1) : 1).toFixed(3); aw.style.visibility = z <= 0 && it.home ? 'hidden' : ''; }
      // the Transactions tap: the ring on its row, then the list screen pushes in from the right (.1-.4 s)
      const tp = it.tap != null ? K.atB(it.tap) : null, tapped = tp != null && tp >= 0 || (!it.home && !it.open);
      const ac = e.querySelector('.fo-acct'), tw = e.querySelector('.fo-txw');
      if (ac) { const r = ac.querySelector('.tx'); r.classList.toggle('pr', tp != null && tp >= 0 && tp < .3); }
      if (tw) { const pk = !ac ? 1 : tapped && tp != null ? eio(cl((tp - .1) / .3, 0, 1)) : (tapped ? 1 : 0); tw.style.transform = `translateX(${f1(393 * (1 - pk))}px)`; tw.style.visibility = pk <= 0 ? 'hidden' : ''; if (ac) ac.style.visibility = pk >= 1 ? 'hidden' : ''; }
      const tr = e.querySelector('.fo-tapr'); if (tr) { const tk = tp == null || tp < 0 ? 0 : cl(tp / .45, 0, 1); tr.style.opacity = tk > 0 && tk < 1 ? (1 - tk * tk).toFixed(3) : 0; tr.style.transform = `scale(${(.5 + .9 * eo(tk)).toFixed(3)})`; }
      // the list: lag s after the request leaves (tap + REQ), or on its load beat; the skeleton (shimmering) until then
      const ld = it.lag != null && it.tap != null ? (tp == null ? null : tp - REQ - it.lag) : K.atB(it.load), loaded = ld != null && ld >= 0;
      const waiting = !loaded && (it.tap != null ? tp != null && tp >= .1 : K.since >= 0);
      const sk = e.querySelector('.fo-skel'), fade = loaded ? cl(1 - ld / .18, 0, 1) : (waiting ? 1 : 0);
      sk.style.opacity = fade.toFixed(3); sk.style.visibility = fade <= 0 ? 'hidden' : ''; sk.querySelector('.sh').style.transform = `translateX(${f1(((t * .8) % 1) * 760 - 380)}px) rotate(12deg)`;
      const lst = e.querySelector('.fo-list'); lst.style.visibility = loaded || ld == null ? '' : 'hidden';
      e.querySelectorAll('.fo-row').forEach((r, i) => { const k = ld == null ? 1 : (ld > 5 ? 1 : eo(cl((ld - i * .035) / .22, 0, 1))); r.style.opacity = k.toFixed(3); r.style.transform = `translateY(${f1(12 * (1 - k))}px)`; });
      // readB: the list lights in the bank's colour (review 3: the rows the query on screen reads are these)
      if (it.readB != null) { const h = K.atB(it.readB); lst.classList.toggle('q', h != null && h >= 0); }
      // find: the row he is looking for asks "?" (amber), then turns green with a tick
      if (it.find) { const q = K.atB(it.find.q), ok = K.atB(it.find.ok), row = e.querySelector(`.fo-row[data-r="${it.find.row}"]`);
        if (row) { const okd = ok != null && ok >= 0; row.classList.toggle('ask', q != null && q >= 0 && !okd); row.classList.toggle('found', okd);
          const bd = row.querySelector('.bd'), qk = okd ? bk(cl(ok / .4, 0, 1)) : q == null || q < 0 ? 0 : bk(cl(q / .4, 0, 1));
          bd.innerHTML = okd ? ic('check', 14, '#0A0E1C', 3) : '?'; bd.style.transform = `scale(${cl(qk, 0, 1.2).toFixed(3)})`; } }
    },
  });

  /* =========================== readout =========================== */
  const fmt = (v, dec, comma) => { const s = v.toFixed(dec); return comma ? (+s).toLocaleString('en-US', { minimumFractionDigits: dec, maximumFractionDigits: dec }) : s; };
  SL.kind('readout', {
    fx: 'up',
    beats: it => [it.rows && it.rows.b, it.time && it.time.b].concat((it.plan || []).map(p => p[0])).filter(isBeat),
    html: it => `<div class="fo-ro ${it.cls || 'b'}"><div class="n"><b class="rv">0</b> <span>${esc(it.label || 'rows read')}</span></div>` +
      (it.time ? `<div class="tv">0 s</div>` : '') + (it.plan ? `<div class="pl"></div>` : '') + '</div>',
    frame: (c, B, it, e) => {
      const K = clock(c, B, it);
      const roll = (o, dec, comma) => { if (!o) return null; const a = K.atB(o.b); const from = o.from || 0; if (a == null || a < 0) return fmt(from, dec, comma);
        const k = o.d ? cl(a / o.d, 0, 1) : 1; return fmt(from + (o.to - from) * k, dec, comma); };
      e.querySelector('.rv').textContent = roll(it.rows, it.rows.dec || 0, true);
      const tv = e.querySelector('.tv'); if (tv) tv.textContent = roll(it.time, it.time.dec != null ? it.time.dec : 4, false) + (it.time.suf != null ? it.time.suf : ' s');
      const pl = e.querySelector('.pl'); if (pl) { let txt = ''; (it.plan || []).forEach(([b, s]) => { const a = K.atB(b); if (a != null && a >= 0) txt = s; }); pl.textContent = txt; pl.style.opacity = txt ? 1 : 0; }
    },
  });

  /* =========================== scene =========================== */
  const ATTRS = ['b', 'out', 'on', 'off', 'draw', 'ct', 'mv', 'mv2', 'sweep', 'flip', 'turn', 'zm'];
  SL.kind('scene', {
    fx: 'none',
    beats: it => { const s = new Set(); const re = /data-(b|out|on|off|draw|ct|mv2?|sweep|flip|turn|zm)="([^"]+)"/g; let m; while ((m = re.exec((it.svg || '') + (it.html || '')))) if (isBeat(m[2])) s.add(baseBeat(m[2])); return [...s]; },
    /* data-arrow="r|a|b|g|w" on a path: an arrowhead at its end in that colour (review 2: "Lines should have arrows to
       indicate directions"), shown once a data-draw line has finished drawing */
    html: it => { if (it.html) return `<div class="fo-hs">${it.html}</div>`; const vb = it.vb || [it.w, it.h]; const u = 'fa' + (++UID);
      const AC = { r: '#FF7B72', a: '#F2B84B', b: '#6CA8FF', g: '#56D364', w: '#EDE3D0', t: '#5EE0C6', v: '#B49CFF' };
      const svg = it.svg.replace(/data-arrow="([a-z])"/g, (m, c) => `data-arrow="url(#${u}${c})"`);
      const defs = /data-arrow/.test(it.svg) ? `<defs>${Object.keys(AC).map(c => `<marker id="${u}${c}" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="5" markerHeight="5" orient="auto-start-reverse" markerUnits="strokeWidth"><path d="M0 0L10 5L0 10z" fill="${AC[c]}"/></marker>`).join('')}</defs>` : '';
      // vb [x, y, w, h] crops the drawing: a 9:16 data.v shows one part of a wide 16:9 scene, or stacks two crops of it
      const box = vb.length === 4 ? vb.join(' ') : `0 0 ${vb[0]} ${vb[1]}`;
      return `<svg class="fo-sc" viewBox="${box}" preserveAspectRatio="xMidYMid meet"${vb.length === 4 ? ' style="overflow:hidden"' : ''}>${defs}${svg}</svg>`; },
    frame: (c, B, it, e) => {
      const K = clock(c, B, it), t = K.t;
      if (!e.__fo) { e.__fo = [...e.querySelectorAll(ATTRS.map(a => `[data-${a}]`).join(',') + ',[data-spin],[data-arrow]')].map(el => ({ el, d: el.dataset })); }
      e.__fo.forEach(({ el, d }) => {
        let op = 1, tx = 0, ty = 0, sc = 1, rot = 0, has = false;
        /* drawup (ci-cd-pipeline preview 2: "the transitions for boxes and diagrams should be fade up but like drawing it",
           after postgres-for-everything's chalk boxes): the outline draws itself on over .55 s, the fills, text and images fade
           in from .2 s, the part rises 14 px. PROJECT.entrance = 'draw' turns every SVG 'rise', 'pour' or 'drop' part (preview 3: "from some point the boxes revert to fade up": s30 on used pour) that holds a stroked
           shape into a drawup; data-fx="drawup" asks for it anywhere. Dashed strokes (placeholders) only fade. */
        if (d.b != null && el instanceof SVGElement && (d.fx === 'drawup' || (['rise', 'pour', 'drop'].includes(d.fx || 'rise') && window.PROJECT && PROJECT.entrance === 'draw'))) {
          if (!el.__du) { el.__du = { st: [], fl: [] };
            el.querySelectorAll('rect,path,circle,ellipse,line,polyline,polygon').forEach(sh => { const cs = getComputedStyle(sh);
              const stroked = cs.stroke !== 'none' && parseFloat(cs.strokeWidth) > 0 && (cs.strokeDasharray === 'none' || !cs.strokeDasharray) && !sh.hasAttribute('data-draw');
              if (stroked) { sh.setAttribute('pathLength', '1'); el.__du.st.push(sh); }
              if (cs.fill !== 'none') el.__du.fl.push(sh); });
            el.querySelectorAll('text,image,foreignObject,use').forEach(x => el.__du.fl.push(x));
            el.__du.ok = el.__du.st.length > 0; }
          if (el.__du.ok) { const a = K.atB(d.b), on = a != null && a >= 0, q = on ? eio(cl(a / .55, 0, 1)) : 0, w = on ? cl((a - .2) / .4, 0, 1) : 0, done = on && a >= .6;
            el.__du.st.forEach(sh => { sh.style.strokeDasharray = done ? '' : '1'; sh.style.strokeDashoffset = done ? '' : (1 - q).toFixed(4); });
            el.__du.fl.forEach(x => { if (el.__du.st.includes(x)) x.style.fillOpacity = done ? '' : w.toFixed(3); else x.style.opacity = done ? '' : w.toFixed(3); });
            let ty0 = on ? 14 * (1 - eo(cl(a / .6, 0, 1))) : 0;
            el.style.opacity = on && a > 0 ? '1' : '0'; el.style.transformBox = 'fill-box'; el.style.transformOrigin = 'center';
            let tx1 = 0, ty1 = ty0;
            if (d.out != null) { const o = K.atB(d.out); if (o != null && o >= 0) { const dim = d.dim != null ? +d.dim : 0; el.style.opacity = String((on ? 1 : 0) * (1 - (1 - dim) * eo(cl(o / .4, 0, 1)))); } }
            ['mv', 'mv2'].forEach((m, j) => { if (d[m] == null) return; const t2 = K.atB(d[m]); if (t2 == null || t2 < 0) return; const k = eio(t2 / (+(d[j ? 'd2' : 'dmv'] || .7))); tx1 += +(d[j ? 'dx2' : 'dx'] || 0) * k; ty1 += +(d[j ? 'dy2' : 'dy'] || 0) * k; });
            el.style.transform = `translate(${f1(tx1)}px,${f1(ty1)}px)`;
            if (d.on != null) { const a2 = K.atB(d.on), b2 = d.off != null ? K.atB(d.off) : null; el.classList.toggle('on', a2 != null && a2 >= 0 && !(b2 != null && b2 >= 0)); }
            return; } }
        if (d.b != null) { const a = K.atB(d.b), fx = d.fx || 'rise';
          if (a == null || a < 0) op = 0; else { const k = fx === 'pop' ? bk(a / .45) : eo(cl(a / .45, 0, 1)); op = cl(a / .2, 0, 1);
            if (fx === 'rise') ty += 24 * (1 - k); else if (fx === 'drop') ty -= 40 * (1 - k); else if (fx === 'pop') sc = .6 + .4 * k; else if (fx === 'slam') { const q = cl(a / .22, 0, 1); sc = 1.7 - .7 * eo(q); op = q > 0 ? 1 : 0; }
            else if (fx === 'tune') { const q = cl(a / .55, 0, 1); op = cl(q * 1.8, 0, 1); sc = 1.04 - .04 * eo(q); }
            else if (fx === 'pour') op = cl(a / .12, 0, 1); }
          if (d.fx === 'tune') { const q = a == null || a < 0 ? 0 : cl(a / .55, 0, 1); el.style.filter = q < 1 ? `blur(${(9 * (1 - eo(q))).toFixed(1)}px)` : ''; }
          // glass: a part fills from its bottom up like a rising level (.6 s)
          if (d.fx === 'pour') { const q = a == null || a < 0 ? 0 : cl(a / .6, 0, 1); el.style.clipPath = q < 1 ? `inset(${(100 * (1 - eo(q))).toFixed(1)}% -4% -4% -4%)` : ''; }
          has = true; }
        if (d.out != null) { const a = K.atB(d.out); if (a != null && a >= 0) { const dim = d.dim != null ? +d.dim : 0; op *= 1 - (1 - dim) * eo(cl(a / .4, 0, 1)); } has = true; }
        ['mv', 'mv2'].forEach((m, j) => { if (d[m] == null) return; const a = K.atB(d[m]); if (a == null || a < 0) return; const k = eio(a / (+(d[j ? 'd2' : 'dmv'] || .7)));
          tx += +(d[j ? 'dx2' : 'dx'] || 0) * k; ty += +(d[j ? 'dy2' : 'dy'] || 0) * k; has = true; });
        let sx = 1;
        if (d.flip != null) { const a = K.atB(d.flip), dur = +(d.d || 3), n = +(d.n || 8); if (a != null && a >= 0 && a < dur) { const ph = (a / (dur / n)) % 1; sx = Math.cos(ph * Math.PI); } has = true; }
        /* data-turn: a card turning over (review 3, the index-type cards): scaleX |cos|, its [data-side=back] child shown for the
           first half, [data-side=face] for the second, over data-dt (.5 s). data-zm: scales to data-z over data-dz (.8 s). */
        if (d.turn != null) { const a = K.atB(d.turn), k = a == null || a < 0 ? 0 : cl(a / +(d.dt || .5), 0, 1); sx *= Math.max(.02, Math.abs(Math.cos(Math.PI * k)));
          el.querySelectorAll('[data-side]').forEach(ch => { ch.style.opacity = (ch.dataset.side === 'face') === (k >= .5) ? 1 : 0; }); has = true; }
        if (d.zm != null) { const a = K.atB(d.zm); if (a != null && a >= 0) sc *= 1 + (+(d.z || 1) - 1) * eio(cl(a / +(d.dz || .8), 0, 1)); has = true; }
        if (d.spin) { const a = d.spinFrom ? K.atB(d.spinFrom) : t, u = d.spinUntil ? K.atB(d.spinUntil) : null;
          const run = a == null || a < 0 ? 0 : (u != null && u >= 0 ? a - u : a); rot = run * 360 * +(d.rps || 1); has = true; }
        if (has) { el.style.opacity = op.toFixed(3); el.style.transformBox = 'fill-box'; el.style.transformOrigin = d.origin || 'center';
          el.style.transform = `translate(${f1(tx)}px,${f1(ty)}px) scale(${(sc * sx).toFixed(3)}, ${sc.toFixed(3)}) rotate(${f1(rot)}deg)`; }
        if (d.on != null) { const a = K.atB(d.on), b2 = d.off != null ? K.atB(d.off) : null; el.classList.toggle('on', a != null && a >= 0 && !(b2 != null && b2 >= 0)); }
        if (d.draw != null) { const a = K.atB(d.draw), q = a == null || a < 0 ? 0 : eio(a / +(d.d || .6)); el.style.strokeDasharray = '1'; el.style.strokeDashoffset = (1 - q).toFixed(4);
          /* a round cap paints a dot at q 0 (ci-cd-pipeline review 1, the mid-build glitches): nothing shows before the line starts */
          el.style.visibility = q <= .002 ? 'hidden' : '';
          if (d.arrow) el.setAttribute('marker-end', q > .97 ? d.arrow : 'none'); }
        else if (d.arrow) el.setAttribute('marker-end', d.arrow);
        if (d.ct != null) { const a = K.atB(d.ct), from = +(d.from || 0), to = +d.to, k = a == null || a < 0 ? 0 : eo(cl(a / +(d.d || 1.2), 0, 1));
          const v = from + (to - from) * k, dec = +(d.dec || 0), s = d.comma ? v.toLocaleString('en-US', { minimumFractionDigits: dec, maximumFractionDigits: dec }) : v.toFixed(dec);
          const txt = (d.pre || '') + s + (d.suf || ''); if (el.textContent !== txt) el.textContent = txt; }
        if (d.sweep != null) { const a = K.atB(d.sweep), dur = +(d.d || 2);
          el.querySelectorAll('[data-i]').forEach(ch => { const at = a == null ? -1 : a - +ch.dataset.i * dur; ch.classList.toggle('lit', at >= 0 && at < .35); ch.classList.toggle('done', at >= .35); }); }
      });
    },
  });

  /* =========================== FO: drawing helpers =========================== */
  const C30 = Math.cos(Math.PI / 6);
  const iso = (ox, oy, x, y, z = 0) => [ox + (x - y) * C30, oy + (x + y) * .5 - z];
  const pts = a => a.map(q => f1(q[0]) + ',' + f1(q[1])).join(' ');
  /* an iso box: top centred at (ox, oy), footprint w x d, height h; cls on the <g> (fo-blk default) */
  function block(ox, oy, w, d, h, cls, attrs) {
    const A = iso(ox, oy, -w / 2, -d / 2), Bq = iso(ox, oy, w / 2, -d / 2), Cq = iso(ox, oy, w / 2, d / 2), D = iso(ox, oy, -w / 2, d / 2), dn = q => [q[0], q[1] + h];
    return `<g class="${cls || 'fo-blk'}"${attrs ? ' ' + attrs : ''}><polygon class="l" points="${pts([D, Cq, dn(Cq), dn(D)])}"/><polygon class="r" points="${pts([Cq, Bq, dn(Bq), dn(Cq)])}"/><polygon class="t" points="${pts([A, Bq, Cq, D])}"/></g>`;
  }
  /* a floor of n x m page blocks centred at (ox, oy); each block gets data-i (scan order) for a sweep; hit: [[i, j]] get class hit */
  function floor(ox, oy, n, m, s, o = {}) {
    let out = ''; const hits = (o.hit || []).map(h => h.join(','));
    for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) { const [x, y] = iso(ox, oy, (i - (n - 1) / 2) * s, (j - (m - 1) / 2) * s);
      out += block(x, y, s - 5, s - 5, o.h || 14, 'fo-blk' + (hits.includes(i + ',' + j) ? ' hit' : ''), `data-i="${((j * n + i) / (n * m)).toFixed(4)}"`); }
    return out;
  }
  const isoAt = (ox, oy, n, m, s, i, j) => iso(ox, oy, (i - (n - 1) / 2) * s, (j - (m - 1) / 2) * s);
  /* ink (A) props: a rounded ink rect, KoHo text */
  const inkRect = (x, y, w, h, fill, r = 10, sw = 5) => `<rect x="${f1(x)}" y="${f1(y)}" width="${f1(w)}" height="${f1(h)}" rx="${r}" fill="${fill}" class="fo-ink" stroke-width="${sw}"/>`;
  const kt = (x, y, s, size = 30, cls = '', anchor = 'middle') => `<text class="fo-k ${cls}" x="${f1(x)}" y="${f1(y)}" text-anchor="${anchor}" style="font-size:${size}px">${s}</text>`;
  const mt = (x, y, s, size = 26, cls = '', anchor = 'middle') => `<text class="fo-m ${cls}" x="${f1(x)}" y="${f1(y)}" text-anchor="${anchor}" style="font-size:${size}px">${s}</text>`;
  const ln = (d, cls = 'fo-ln', extra = '') => `<path class="${cls}" d="${d}" ${extra}/>`;
  const lamp = (cx, cy, rx, ry, b) => `<g${b != null ? ` data-b="${b}" data-fx="fade"` : ""}><ellipse class="fo-lamp" cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}"/></g>`;   // b: lights with the first prop (alone it reads as fog)
  /* a checked code file's lines (npm run check-code → code.js); '$ ' marks them as typed commands for a Terminal */
  if (!window.CF) window.CF = f => { const l = (window.CODE || {})[f]; if (!l) throw new Error('code/' + f + ' missing: run npm run check-code'); return l.slice(); };
  if (!window.CMD) window.CMD = f => CF(f).map((l, i, a) => i && /\\$/.test(a[i - 1]) ? l : '$ ' + l);
  window.FO = { iso, block, floor, isoAt, inkRect, kt, mt, ln, lamp, bankScreen, ROWS, ic, esc, f1, clock, isBeat, baseBeat };   // clock + isBeat: concourse's kinds share the beat clock

  if (!ON) return;
  /* =========================== the ground: the stacks after hours ===========================
     Preview 1 note ("redesign the background ... check the postgresql replace tech stack video and do something similar but
     unique"): slate's charcoal + margin schematics, made this video's own. Review 2 dropped the ruled lines ("I dont like the horizontal lines"); chalk sketches of library things drift up the margins (an index card with its tab, a book
     index page, a catalogue drawer, a small B-tree, a page "8 kB", a shelf of spines); a shelf of book spines slides left
     along the bottom band; a warm lamp pool and a cool one orbit slowly. Margins and low opacity only: never behind a word. */
  const W = 1920, H = 1080;
  const jr = (x, y, w, h, n, r = 6) => { const j = k => ((HS(n * 7.3 + k) - .5) * 2.2).toFixed(1);
    return `<path d="M${x + r} ${y}H${x + w - r}Q${x + w} ${y} ${x + w} ${y + r}V${y + h - r}Q${x + w} ${y + h} ${x + w - r} ${y + h}H${x + r}Q${x} ${y + h} ${x} ${y + h - r}V${y + r}Q${x} ${y} ${x + r} ${y}Z" transform="translate(${j(1)} ${j(2)})"/>`; };
  const gt = (x, y, t, c) => `<text x="${x}" y="${y}"${c ? ` class="${c}"` : ''}>${esc(t)}</text>`;
  const GLY = [
    // an index card with a tab: a heading and ruled lines
    n => jr(0, 18, 150, 100, n) + jr(14, 0, 46, 22, n + 1, 4) + gt(22, 15, String.fromCharCode(65 + n % 20)) + '<path class="rd" d="M8 40H142"/>' +
      [56, 72, 88, 104].map(y => `<path d="M10 ${y}H${120 - (y % 3) * 14}"/>`).join('') + gt(10, 52, ['user_id', 'email', 'status', 'created_at'][n % 4], 'mu'),
    // a book index page: entries and page numbers
    n => jr(0, 0, 150, 176, n) + gt(12, 22, 'Index') + ['Pages', 'Planner', 'PostgreSQL', 'Queries', 'Rows', 'Scans'].map((w, i) => { const y = 48 + i * 22, p = String(100 + ((n + i) * 37) % 800);
      return gt(12, y, w, i === 2 ? 'hi' : 'mu') + `<path class="ld" d="M${f1(16 + w.length * 7.8)} ${y - 3}H${f1(134 - p.length * 7.8)}"/>` + `<text x="138" y="${y}" text-anchor="end" class="${i === 2 ? 'hi' : 'mu'}">${p}</text>`; }).join(''),
    // a catalogue drawer: front, label plate, pull ring, cards peeking
    n => [0, 1, 2].map(i => `<path d="M${18 + i * 12} 4V22"/>`).join('') + jr(0, 20, 150, 92, n) + jr(45, 38, 60, 24, n + 2, 3) +
      gt(52, 55, ['A-F', 'G-M', 'N-S', 'T-Z'][n % 4]) + '<circle cx="75" cy="86" r="9"/>' + gt(0, 136, 'drawer ' + (n % 9 + 1), 'mu'),
    // a small B-tree: root, two branches, leaves
    n => jr(52, 0, 46, 24, n) + gt(64, 17, String(40 + n % 9)) + '<path d="M66 24L30 56M84 24L120 56"/>' + jr(8, 56, 46, 22, n + 1) + jr(96, 56, 46, 22, n + 2) +
      '<path d="M22 78L8 108M40 78L52 108M110 78L96 108M128 78L140 108"/>' + [0, 1, 2, 3].map(i => jr([-6, 38, 82, 126][i], 108, 30, 18, n + 3 + i, 3)).join('') + gt(0, 150, 'btree · 3 levels', 'mu'),
    // a page: header, slots, "8 kB"
    n => jr(0, 0, 130, 160, n) + gt(10, 18, 'page ' + (300 + n * 13 % 600)) + '<path d="M6 26H124"/>' + [0, 1, 2, 3, 4].map(i => jr(10, 36 + i * 22, 110, 14, n + i, 3)).join('') + gt(10, 150, '8 kB', 'mu'),
    // a shelf of spines
    n => '<path d="M0 120H160"/>' + [0, 1, 2, 3, 4, 5, 6].map(i => { const h = 70 + HS(n + i) * 40, w = 14 + HS(n * 3 + i) * 10, x = 4 + i * 22; return jr(x, 120 - h, w, h, n + i, 2) + `<path d="M${x + 3} ${130 - h}H${x + w - 3}"/>`; }).join(''),
  ];
  const GCOLS = [{ x: 22, spd: 6, o: 0 }, { x: 1738, spd: 8, o: 3 }], GPITCH = 240, GN = 7;
  /* review 3 ("we should still have slight elements in the background after the lines was removed"): a far layer of the same
     sketches, 2.6x, drifting slowly up across the middle at 2.5% (texture, never read), and a fine paper grain over it all */
  const FX = [300, 760, 1220, 1640], FPITCH = 520, FN = 12;
  function html() {
    const nz = 'fonz' + (++UID);
    return `<div class="fo-g"><i class="pl a"></i><i class="pl b"></i>` +
      `<svg class="nz" viewBox="0 0 ${W} ${H}" preserveAspectRatio="none"><filter id="${nz}"><feTurbulence type="fractalNoise" baseFrequency=".85" numOctaves="2" seed="7"/><feColorMatrix values="0 0 0 0 .93 0 0 0 0 .89 0 0 0 0 .82 0 0 0 .55 0"/></filter><rect width="${W}" height="${H}" filter="url(#${nz})"/></svg>` +
      `<svg class="sk" viewBox="0 0 ${W} ${H}" preserveAspectRatio="none"><g class="far">${'<g class="fl"></g>'.repeat(FN)}</g>${GCOLS.map(() => `<g class="gc">${'<g class="gl"></g>'.repeat(GN)}</g>`).join('')}<g class="shelf">${'<g class="sp"></g>'.repeat(26)}</g></svg></div>`;
  }
  function frame(g, T) {
    const r = g.querySelector('.fo-g'); if (!r) return;
    const w = 2 * Math.PI * T;
    r.querySelectorAll('.pl').forEach((p, i) => { const R = [200, 170][i], P = [109, 137][i]; p.style.transform = `translate(${f1(R * Math.cos(w / P + i * 2.4))}px,${f1(R * .6 * Math.sin(w / P + i * 2.4))}px)`; });
    r.querySelectorAll('svg.sk g.gc').forEach((col, ci) => {
      const cc = GCOLS[ci], off = T * cc.spd, k0 = Math.ceil((off - 1300) / GPITCH);
      [...col.children].forEach((e, i) => {
        const k = k0 + i, y = 1120 + k * GPITCH - off;
        if (e.dataset.k !== String(k)) { const n = ((k + cc.o) % 6 + 6) % 6; e.innerHTML = GLY[n](Math.abs(k * 13 + ci * 7) + 3); e.dataset.k = String(k); e.setAttribute('class', 'gl' + (HS(k * 1.7 + ci) > .74 ? ' tint' + (HS(k + ci * 3) > .5 ? ' a' : '') : '')); }
        e.setAttribute('transform', `translate(${f1(cc.x + 6 * Math.sin(w / 53 + k))} ${f1(y)})`);
        const hi = HS(k * 3.3 + ci) > .8 ? Math.max(0, Math.sin((T / 7 + HS(k)) * 6.28)) : 0;
        e.style.opacity = (.07 + .06 * hi).toFixed(3);
      });
    });
    r.querySelectorAll('svg.sk g.far g.fl').forEach((e, i) => {
      const col = i % FX.length, row = Math.floor(i / FX.length), off = T * 4, k0 = Math.ceil((off - 1600) / FPITCH);
      const k = k0 + row, y = 1100 + k * FPITCH - off - col * 170;
      const key = k + ':' + col; if (e.dataset.k !== key) { e.innerHTML = GLY[((k * 5 + col * 2) % 6 + 6) % 6](Math.abs(k * 11 + col * 5) + 1); e.dataset.k = key; }
      e.setAttribute('transform', `translate(${f1(FX[col] - 190 + 30 * Math.sin(w / 61 + k + col))} ${f1(y)}) scale(2.6) rotate(${f1(((k + col) % 3 - 1) * 4)})`);
    });
    // the bottom shelf: spines of varied height and width slide slowly left on one shelf line
    const off = T * 11, pitch = 74, k0 = Math.floor(off / pitch);
    r.querySelectorAll('svg.sk g.shelf g.sp').forEach((e, i) => {
      const k = k0 + i, x = k * pitch - off;
      if (e.dataset.k !== String(k)) { let o = ''; for (let j = 0; j < 3; j++) { const h = 34 + HS(k * 5 + j) * 30, ww = 16 + HS(k * 3 + j) * 6, xx = j * 24;
          o += jr(xx, 60 - h, ww, h, k * 3 + j, 2) + `<path d="M${f1(xx + 3)} ${f1(66 - h)}H${f1(xx + ww - 3)}"/>`; }
        e.innerHTML = o + '<path d="M-2 60H74"/>'; e.dataset.k = String(k); }
      e.setAttribute('transform', `translate(${f1(x)} 994)`);
    });
  }
  window.BS_GROUND = { theme: 'folio', kind: 'folio', icons: {}, marks: [], routes: [], nodes: [], html, frame };
  if (window.bsInstallGround) window.bsInstallGround();
})();
