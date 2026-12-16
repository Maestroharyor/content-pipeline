/* glide-kit: window.GL, the real-UI kit of the glide theme (core/templates/glide.js, core/styles/glide.css: every class k4-*).
   Ported from projects/sql-injection-xss-looks/kit4.js (KX4, look round 4, 2026-11-27), unchanged except: the Keystack logo
   defaults to option 2 (the Keycap K the user picked), logos come from window.KX4_LOGOS (a project file, e.g.
   projects/sql-injection-xss/keystack-logos.js, loaded after code.js), and window.KX4 stays as an alias.
   Each builder returns an HTML string; every id inside is the caller's prefix p + a fixed suffix, so two slides (or two
   copies on one slide) never collide. Nothing global is set: no timers, no listeners.

   Sizes are natural pixels at stage scale 1, drawn at about 1.3x the real apps so the smallest text is 16 px.
   Scale a builder by wrapping it (style="transform:scale(.8);transform-origin:0 0"), never by editing it.

     logo(p, opt, {size, mode, mark})                 svg, height = size (40); opt 1 | 2 | 3 (default 2, KX4_LOGOS)
     chromeWin(p, {url, tabTitle, favicon, w, h, body, tabs, secure, avatar, incognito})   w x h (1280 x 800); body area w x (h - 98)
     alertDialog(p, {origin, text})                   560 wide, ~190 high; put it inside chromeWin's body
     shopPage(p, {...})                               1280 wide, ~1330 high (scroll it inside the 702-high body)
     signIn(p, {...})                                 w x h (1280 x 702)
     adminActivity(p, {...})                          w x h (1280 x 702)
     kpi · card · areaChart · ordersCard · productsCard   dashboard widgets for adminActivity's body (sized by their grid cell)
     mailInbox(p, {...}) · mailMessage(p, {...})      w x h (1440 x 800)
     phoneNotif(p, {...})                             377 x ~92 (iOS banner)
     lockScreen(p, {...})                             393 x 852 (an iPhone screen; goes into iphone())
     iphone(p, {screen, time, ink})                   433 x 892 (iPhone 15 Pro; self-contained)
     term(p, {...}) · psql(p, {...})                  w x h (900 x 420); psql h = 84 + 25.5 x lines
     cursor(p)                                        26 x 34 mouse pointer, id p+'cur'
     avatar(name, cls, color, txt)                    a person's avatar span: photo from PROJECT.avatars[name], else initials
     keyboard(id, w, h, o) · broken(size) · ic(name, size)   product photo, Chrome's broken-image glyph, Material icons

   Animation helpers, pure functions of their arguments (call them from a slide's act(c, A) with c.local):
     cl, seg, ez, eo, bk, typed, type, caret, press, show, move, scrollTo
   Material Symbols paths (Apache 2.0) for the UI icons. */
(function () {
  const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');

  /* ---------------- icons ---------------- */
  const IC = {
    back: 'M20 11H7.83l5.59-5.59L12 4l-8 8 8 8 1.41-1.41L7.83 13H20v-2z',
    fwd: 'M12 4l-1.41 1.41L16.17 11H4v2h12.17l-5.58 5.59L12 20l8-8z',
    reload: 'M17.65 6.35A7.958 7.958 0 0 0 12 4c-4.42 0-7.99 3.58-7.99 8s3.57 8 7.99 8c3.73 0 6.84-2.55 7.73-6h-2.08A5.99 5.99 0 0 1 12 18c-3.31 0-6-2.69-6-6s2.69-6 6-6c1.66 0 3.14.69 4.22 1.78L13 11h7V4l-2.35 2.35z',
    star: 'M22 9.24l-7.19-.62L12 2 9.19 8.63 2 9.24l5.46 4.73L5.82 21 12 17.27 18.18 21l-1.63-7.03L22 9.24zM12 15.4l-3.76 2.27 1-4.28-3.32-2.88 4.38-.38L12 6.1l1.71 4.04 4.38.38-3.32 2.88 1 4.28L12 15.4z',
    tune: 'M3 17v2h6v-2H3zM3 5v2h10V5H3zm10 16v-2h8v-2h-8v-2h-2v6h2zM7 9v2H3v2h4v2h2V9H7zm14 4v-2H11v2h10zm-6-4h2V7h4V5h-4V3h-2v6z',
    lock: 'M18 8h-1V6c0-2.76-2.24-5-5-5S7 3.24 7 6v2H6c-1.1 0-2 .9-2 2v10c0 1.1.9 2 2 2h12c1.1 0 2-.9 2-2V10c0-1.1-.9-2-2-2zm-6 9c-1.1 0-2-.9-2-2s.9-2 2-2 2 .9 2 2-.9 2-2 2zm3.1-9H8.9V6c0-1.71 1.39-3.1 3.1-3.1 1.71 0 3.1 1.39 3.1 3.1v2z',
    puzzle: 'M20.5 11H19V7c0-1.1-.9-2-2-2h-4V3.5C13 2.12 11.88 1 10.5 1S8 2.12 8 3.5V5H4c-1.1 0-1.99.9-1.99 2v3.8H3.5c1.49 0 2.7 1.21 2.7 2.7s-1.21 2.7-2.7 2.7H2V20c0 1.1.9 2 2 2h3.8v-1.5c0-1.49 1.21-2.7 2.7-2.7 1.49 0 2.7 1.21 2.7 2.7V22H17c1.1 0 2-.9 2-2v-4h1.5c1.38 0 2.5-1.12 2.5-2.5S21.88 11 20.5 11z',
    kebab: 'M12 8c1.1 0 2-.9 2-2s-.9-2-2-2-2 .9-2 2 .9 2 2 2zm0 2c-1.1 0-2 .9-2 2s.9 2 2 2 2-.9 2-2-.9-2-2-2zm0 6c-1.1 0-2 .9-2 2s.9 2 2 2 2-.9 2-2-.9-2-2-2z',
    x: 'M19 6.41L17.59 5 12 10.59 6.41 5 5 6.41 10.59 12 5 17.59 6.41 19 12 13.41 17.59 19 19 17.59 13.41 12z',
    plus: 'M19 13h-6v6h-2v-6H5v-2h6V5h2v6h6v2z',
    menu: 'M3 18h18v-2H3v2zm0-5h18v-2H3v2zm0-7v2h18V6H3z',
    search: 'M15.5 14h-.79l-.28-.27A6.471 6.471 0 0 0 16 9.5 6.5 6.5 0 1 0 9.5 16c1.61 0 3.09-.59 4.23-1.57l.27.28v.79l5 4.99L20.49 19l-4.99-5zm-6 0C7.01 14 5 11.99 5 9.5S7.01 5 9.5 5 14 7.01 14 9.5 11.99 14 9.5 14z',
    inbox: 'M19 3H4.99c-1.11 0-1.98.89-1.98 2L3 19c0 1.1.88 2 1.99 2H19c1.1 0 2-.9 2-2V5c0-1.11-.9-2-2-2zm0 12h-4c0 1.66-1.35 3-3 3s-3-1.34-3-3H4.99V5H19v10z',
    clock: 'M11.99 2C6.47 2 2 6.48 2 12s4.47 10 9.99 10C17.52 22 22 17.52 22 12S17.52 2 11.99 2zM12 20c-4.42 0-8-3.58-8-8s3.58-8 8-8 8 3.58 8 8-3.58 8-8 8zm.5-13H11v6l5.25 3.15.75-1.23-4.5-2.67z',
    send: 'M2.01 21L23 12 2.01 3 2 10l15 2-15 2z',
    draft: 'M14 2H6c-1.1 0-1.99.9-1.99 2L4 20c0 1.1.89 2 1.99 2H18c1.1 0 2-.9 2-2V8l-6-6zM6 20V4h7v5h5v11H6z',
    label: 'M17.63 5.84C17.27 5.33 16.67 5 16 5L5 5.01C3.9 5.01 3 5.9 3 7v10c0 1.1.9 1.99 2 1.99L16 19c.67 0 1.27-.33 1.63-.84L22 12l-4.37-6.16z',
    pencil: 'M3 17.25V21h3.75L17.81 9.94l-3.75-3.75L3 17.25zM20.71 7.04a.996.996 0 0 0 0-1.41l-2.34-2.34a.996.996 0 0 0-1.41 0l-1.83 1.83 3.75 3.75 1.83-1.83z',
    box: 'M19 5v14H5V5h14m0-2H5c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h14c1.1 0 2-.9 2-2V5c0-1.1-.9-2-2-2z',
    reply: 'M10 9V5l-7 7 7 7v-4.1c5 0 8.5 1.6 11 5.1-1-5-4-10-11-11z',
    forward: 'M14 9V5l7 7-7 7v-4.1c-5 0-8.5 1.6-11 5.1 1-5 4-10 11-11z',
    gear: 'M19.14 12.94c.04-.3.06-.61.06-.94 0-.32-.02-.64-.07-.94l2.03-1.58a.49.49 0 0 0 .12-.61l-1.92-3.32a.488.488 0 0 0-.59-.22l-2.39.96c-.5-.38-1.03-.7-1.62-.94l-.36-2.54a.484.484 0 0 0-.48-.41h-3.84c-.24 0-.43.17-.47.41l-.36 2.54c-.59.24-1.13.57-1.62.94l-2.39-.96c-.22-.08-.47 0-.59.22L2.74 8.87c-.12.21-.08.47.12.61l2.03 1.58c-.05.3-.09.63-.09.94s.02.64.07.94l-2.03 1.58a.49.49 0 0 0-.12.61l1.92 3.32c.12.22.37.29.59.22l2.39-.96c.5.38 1.03.7 1.62.94l.36 2.54c.05.24.24.41.48.41h3.84c.24 0 .44-.17.47-.41l.36-2.54c.59-.24 1.13-.56 1.62-.94l2.39.96c.22.08.47 0 .59-.22l1.92-3.32c.12-.22.07-.47-.12-.61l-2.01-1.58zM12 15.6c-1.98 0-3.6-1.62-3.6-3.6s1.62-3.6 3.6-3.6 3.6 1.62 3.6 3.6-1.62 3.6-3.6 3.6z',
    help: 'M11 18h2v-2h-2v2zm1-16C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm0 18c-4.41 0-8-3.59-8-8s3.59-8 8-8 8 3.59 8 8-3.59 8-8 8zm0-14c-2.21 0-4 1.79-4 4h2c0-1.1.9-2 2-2s2 .9 2 2c0 2-3 1.75-3 5h2c0-2.25 3-2.5 3-5 0-2.21-1.79-4-4-4z',
    apps: 'M4 8h4V4H4v4zm6 12h4v-4h-4v4zm-6 0h4v-4H4v4zm0-6h4v-4H4v4zm6 0h4v-4h-4v4zm6-10v4h4V4h-4zm-6 4h4V4h-4v4zm6 6h4v-4h-4v4zm0 6h4v-4h-4v4z',
    cart: 'M7 18c-1.1 0-1.99.9-1.99 2S5.9 22 7 22s2-.9 2-2-.9-2-2-2zM1 2v2h2l3.6 7.59-1.35 2.45c-.16.28-.25.61-.25.96 0 1.1.9 2 2 2h12v-2H7.42c-.14 0-.25-.11-.25-.25l.03-.12.9-1.63h7.45c.75 0 1.41-.41 1.75-1.03l3.58-6.49A1.003 1.003 0 0 0 20 4H5.21l-.94-2H1zm16 16c-1.1 0-1.99.9-1.99 2s.89 2 1.99 2 2-.9 2-2-.9-2-2-2z',
    person: 'M12 12c2.21 0 4-1.79 4-4s-1.79-4-4-4-4 1.79-4 4 1.79 4 4 4zm0 2c-2.67 0-8 1.34-8 4v2h16v-2c0-2.66-5.33-4-8-4z',
    check: 'M9 16.17L4.83 12l-1.42 1.41L9 19 21 7l-1.41-1.41z',
    error: 'M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm1 15h-2v-2h2v2zm0-4h-2V7h2v6z',
    eye: 'M12 4.5C7 4.5 2.73 7.61 1 12c1.73 4.39 6 7.5 11 7.5s9.27-3.11 11-7.5c-1.73-4.39-6-7.5-11-7.5zM12 17c-2.76 0-5-2.24-5-5s2.24-5 5-5 5 2.24 5 5-2.24 5-5 5zm0-8c-1.66 0-3 1.34-3 3s1.34 3 3 3 3-1.34 3-3-1.34-3-3-3z',
    eyeOff: 'M12 7c2.76 0 5 2.24 5 5 0 .65-.13 1.26-.36 1.83l2.92 2.92c1.51-1.26 2.7-2.89 3.43-4.75-1.73-4.39-6-7.5-11-7.5-1.4 0-2.74.25-3.98.7l2.16 2.16C10.74 7.13 11.35 7 12 7zM2 4.27l2.28 2.28.46.46A11.804 11.804 0 0 0 1 12c1.73 4.39 6 7.5 11 7.5 1.55 0 3.03-.3 4.38-.84l.42.42L19.73 22 21 20.73 3.27 3 2 4.27zM7.53 9.8l1.55 1.55c-.05.21-.08.43-.08.65 0 1.66 1.34 3 3 3 .22 0 .44-.03.65-.08l1.55 1.55c-.67.33-1.41.53-2.2.53-2.76 0-5-2.24-5-5 0-.79.2-1.53.53-2.2zm4.31-.78l3.15 3.15.02-.16c0-1.66-1.34-3-3-3l-.17.01z',
    dash: 'M3 13h8V3H3v10zm0 8h8v-6H3v6zm10 0h8V11h-8v10zm0-18v6h8V3h-8z',
    orders: 'M18 17H6v-2h12v2zm0-4H6v-2h12v2zm0-4H6V7h12v2zM3 22l1.5-1.5L6 22l1.5-1.5L9 22l1.5-1.5L12 22l1.5-1.5L15 22l1.5-1.5L18 22l1.5-1.5L21 22V2l-1.5 1.5L18 2l-1.5 1.5L15 2l-1.5 1.5L12 2l-1.5 1.5L9 2 7.5 3.5 6 2 4.5 3.5 3 2v20z',
    product: 'M20 2H4c-1 0-2 .9-2 2v3.01c0 .72.43 1.34 1 1.69V20c0 1.1 1.1 2 2 2h14c.9 0 2-.9 2-2V8.7c.57-.35 1-.97 1-1.69V4c0-1.1-1-2-2-2zm-5 12H9v-2h6v2zm5-7H4V4h16v3z',
    group: 'M16 11c1.66 0 2.99-1.34 2.99-3S17.66 5 16 5c-1.66 0-3 1.34-3 3s1.34 3 3 3zm-8 0c1.66 0 2.99-1.34 2.99-3S9.66 5 8 5C6.34 5 5 6.34 5 8s1.34 3 3 3zm0 2c-2.33 0-7 1.17-7 3.5V19h14v-2.5c0-2.33-4.67-3.5-7-3.5zm8 0c-.29 0-.62.02-.97.05 1.16.84 1.97 1.97 1.97 3.45V19h6v-2.5c0-2.33-4.67-3.5-7-3.5z',
    review: 'M20 2H4c-1.1 0-1.99.9-1.99 2L2 22l4-4h14c1.1 0 2-.9 2-2V4c0-1.1-.9-2-2-2zM6 14v-2.47l6.88-6.88c.2-.2.51-.2.71 0l1.77 1.77c.2.2.2.51 0 .71L8.47 14H6zm12 0h-7.5l2-2H18v2z',
    history: 'M13 3a9 9 0 0 0-9 9H1l3.89 3.89.07.14L9 12H6c0-3.87 3.13-7 7-7s7 3.13 7 7-3.13 7-7 7c-1.93 0-3.68-.79-4.94-2.06l-1.42 1.42A8.954 8.954 0 0 0 13 21a9 9 0 0 0 0-18zm-1 5v5l4.28 2.54.72-1.21-3.5-2.08V8H12z',
    warn: 'M1 21h22L12 2 1 21zm12-3h-2v-2h2v2zm0-4h-2v-4h2v4z',
    bell: 'M12 22c1.1 0 2-.9 2-2h-4c0 1.1.89 2 2 2zm6-6v-5c0-3.07-1.64-5.64-4.5-6.32V4c0-.83-.67-1.5-1.5-1.5s-1.5.67-1.5 1.5v.68C7.63 5.36 6 7.92 6 11v5l-2 2v1h16v-1l-2-2z',
    filter: 'M10 18h4v-2h-4v2zM3 6v2h18V6H3zm3 7h12v-2H6v2z',
    cal: 'M19 4h-1V2h-2v2H8V2H6v2H5c-1.11 0-1.99.9-1.99 2L3 20a2 2 0 0 0 2 2h14c1.1 0 2-.9 2-2V6c0-1.1-.9-2-2-2zm0 16H5V10h14v10zM9 14H7v-2h2v2zm4 0h-2v-2h2v2zm4 0h-2v-2h2v2zm-8 4H7v-2h2v2zm4 0h-2v-2h2v2zm4 0h-2v-2h2v2z',
    laptop: 'M20 18c1.1 0 1.99-.9 1.99-2L22 6c0-1.1-.9-2-2-2H4c-1.1 0-2 .9-2 2v10c0 1.1.9 2 2 2H0v2h24v-2h-4zM4 6h16v10H4V6z',
    phone: 'M17 1.01L7 1c-1.1 0-2 .9-2 2v18c0 1.1.9 2 2 2h10c1.1 0 2-.9 2-2V3c0-1.1-.9-1.99-2-1.99zM17 19H7V5h10v14z',
    login: 'M11 7L9.6 8.4l2.6 2.6H2v2h10.2l-2.6 2.6L11 17l5-5-5-5zm9 12h-8v2h8c1.1 0 2-.9 2-2V5c0-1.1-.9-2-2-2h-8v2h8v14z',
    download: 'M19 9h-4V3H9v6H5l7 7 7-7zM5 18v2h14v-2H5z',
    truck: 'M20 8h-3V4H3c-1.1 0-2 .9-2 2v11h2c0 1.66 1.34 3 3 3s3-1.34 3-3h6c0 1.66 1.34 3 3 3s3-1.34 3-3h2v-5l-3-4zM6 18.5c-.83 0-1.5-.67-1.5-1.5s.67-1.5 1.5-1.5 1.5.67 1.5 1.5-.67 1.5-1.5 1.5zm13.5-9l1.96 2.5H17V9.5h2.5zm-1.5 9c-.83 0-1.5-.67-1.5-1.5s.67-1.5 1.5-1.5 1.5.67 1.5 1.5-.67 1.5-1.5 1.5z',
    undo: 'M12.5 8c-2.65 0-5.05.99-6.9 2.6L2 7v9h9l-3.62-3.62c1.39-1.16 3.16-1.88 5.12-1.88 3.54 0 6.55 2.31 7.6 5.5l2.37-.78C21.08 11.03 17.15 8 12.5 8z',
    flash: 'M7 2v11h3v9l7-12h-4l4-8z',
    camera: 'M12 15.2a3.2 3.2 0 1 0 0-6.4 3.2 3.2 0 0 0 0 6.4zM9 2L7.17 4H4c-1.1 0-2 .9-2 2v12c0 1.1.9 2 2 2h16c1.1 0 2-.9 2-2V6c0-1.1-.9-2-2-2h-3.17L15 2H9zm3 15c-2.76 0-5-2.24-5-5s2.24-5 5-5 5 2.24 5 5-2.24 5-5 5z',
    keyboard: 'M20 5H4c-1.1 0-1.99.9-1.99 2L2 17c0 1.1.9 2 2 2h16c1.1 0 2-.9 2-2V7c0-1.1-.9-2-2-2zm-9 3h2v2h-2V8zm0 3h2v2h-2v-2zM8 8h2v2H8V8zm0 3h2v2H8v-2zm-1 2H5v-2h2v2zm0-3H5V8h2v2zm9 7H8v-2h8v2zm0-4h-2v-2h2v2zm0-3h-2V8h2v2zm3 3h-2v-2h2v2zm0-3h-2V8h2v2z',
    mouse: 'M13 1.07V9h7c0-4.08-3.05-7.44-7-7.93zM4 15c0 4.42 3.58 8 8 8s8-3.58 8-8v-4H4v4zm7-13.93C7.05 1.56 4 4.92 4 9h7V1.07z',
    headset: 'M12 1c-4.97 0-9 4.03-9 9v7c0 1.66 1.34 3 3 3h3v-8H5v-2c0-3.87 3.13-7 7-7s7 3.13 7 7v2h-4v8h3c1.66 0 3-1.34 3-3v-7c0-4.97-4.03-9-9-9z',
    chip: 'M15 9H9v6h6V9zm-2 4h-2v-2h2v2zm8-2V9h-2V7c0-1.1-.9-2-2-2h-2V3h-2v2h-2V3H9v2H7c-1.1 0-2 .9-2 2v2H3v2h2v2H3v2h2v2c0 1.1.9 2 2 2h2v2h2v-2h2v2h2v-2h2c1.1 0 2-.9 2-2v-2h2v-2h-2v-2h2zm-4 6H7V7h10v10z',
    trend: 'M16 6l2.29 2.29-4.88 4.88-4-4L2 16.59 3.41 18l6-6 4 4 6.3-6.29L22 12V6z',
    pound: 'M14 21c1.93 0 3.62-1.17 4-3l-1.75-.88C16 18.21 15.33 19 14 19H9.1c.83-1 1.5-2.34 1.5-4 0-.35-.03-.69-.08-1H14v-2H9.82C9 10.42 8 9.6 8 8c0-1.93 1.57-3.5 3.5-3.5 1.5 0 2.79.95 3.28 2.28L16.63 6c-.8-2.05-2.79-3.5-5.13-3.5C8.46 2.5 6 4.96 6 8c0 1.78.79 2.9 1.49 4H6v2h2.47c.08.31.13.64.13 1 0 2.7-2.6 4-2.6 4v2h8z',
    mail: 'M20 4H4c-1.1 0-1.99.9-1.99 2L2 18c0 1.1.9 2 2 2h16c1.1 0 2-.9 2-2V6c0-1.1-.9-2-2-2zm0 4l-8 5-8-5V6l8 5 8-5v2z',
  };
  const ic = (name, s = 24, cls = '') => `<svg class="k4-ic ${cls}" width="${s}" height="${s}" viewBox="0 0 24 24"><path d="${IC[name]}"/></svg>`;

  /* ---------------- logo ---------------- */
  const LOGOS = () => window.KX4_LOGOS || {};
  /* brand colours each logo option brings to the Keystack UIs: button (white text passes AA), link on dark, avatar */
  const BRAND = {
    1: { btn: '#2F5BEA', lnk: '#9DB8FF', lnkL: '#2547C9', ring: 'rgba(76,125,255,.38)', accbg: '#1B2540' },
    2: { btn: '#C2410C', lnk: '#FFA86B', lnkL: '#A83A0B', ring: 'rgba(255,122,46,.36)', accbg: '#3A2114' },
    3: { btn: '#0F766E', lnk: '#5EEAD4', lnkL: '#0B6B63', ring: 'rgba(20,184,166,.36)', accbg: '#0F2E2B' },
  };
  const brandVars = (opt, mode) => { const b = BRAND[opt] || BRAND[2]; return `--btn:${b.btn};--lnk:${mode === 'light' ? b.lnkL : b.lnk};--ring:${b.ring};--accbg:${b.accbg};--acc:${b.lnk}`; };
  /* opt: 1 keycap stack · 2 keycap K · 3 keystone. size: rendered height in px. mode: the ground it sits on. mark: symbol only */
  function logo(p, opt = 2, o = {}) {
    const L = LOGOS()[opt]; if (!L) throw new Error('KX4.logo: no option ' + opt + ' (is kit4-logos.js loaded?)');
    const size = o.size || 40, mode = o.mode === 'light' ? 'light' : 'dark', id = p + 'lg' + opt + mode[0];
    const mk = L.mark[mode].replace(/__ID__/g, id);
    if (o.mark) return `<svg class="k4-logo" id="${p}logo" width="${size}" height="${size}" viewBox="0 0 64 64" role="img" aria-label="Keystack">${mk}</svg>`;
    const w = (size * L.w / L.h).toFixed(1);
    return `<svg class="k4-logo" id="${p}logo" width="${w}" height="${size}" viewBox="0 0 ${L.w} ${L.h}" role="img" aria-label="Keystack"><g>${mk}</g>${L.word[mode]}</svg>`;
  }

  /* ---------------- Chrome window (dark, macOS) ----------------
     ids: p+'win' the window · p+'tab' active tab · p+'tt' its title · p+'url' the omnibox text (host in <b>, path in <i>)
          p+'reload' · p+'body' the page area (position:relative, overflow hidden: alerts and scrolled pages go in here)
     favicon: an HTML string, or a logo option number (draws that Keystack mark). secure: 'tune' (Chrome 117+, default) | 'lock'
     tabs: extra background tab titles after the active one. */
  const clip = (s, n) => { const a = [...String(s)]; return a.length > n ? a.slice(0, n - 1).join('').trimEnd() + '…' : a.join(''); };
  /* Chrome's Incognito pill (it replaces the profile avatar in an Incognito window): the attacker's browser */
  const INCOG = '<svg width="22" height="22" viewBox="0 0 24 24"><path fill="currentColor" d="M17.06 13c-1.86 0-3.42 1.33-3.82 3.1-.95-.41-1.82-.3-2.48-.01C10.35 14.31 8.79 13 6.94 13 4.77 13 3 14.79 3 17s1.77 4 3.94 4c2.06 0 3.74-1.62 3.9-3.68.34-.24 1.23-.69 2.32.02.18 2.05 1.84 3.66 3.9 3.66 2.17 0 3.94-1.79 3.94-4s-1.77-4-3.94-4M6.94 19.86c-1.56 0-2.81-1.28-2.81-2.86s1.26-2.86 2.81-2.86c1.56 0 2.81 1.28 2.81 2.86s-1.25 2.86-2.81 2.86m10.12 0c-1.56 0-2.81-1.28-2.81-2.86s1.25-2.86 2.81-2.86 2.82 1.28 2.82 2.86-1.27 2.86-2.82 2.86M22 10.5H2V12h20zm-6.47-7.87c-.22-.49-.78-.75-1.31-.58L12 2.79l-2.23-.74-.05-.01c-.53-.15-1.09.13-1.29.64L6 9h12l-2.44-6.32z"/></svg>';
  function chromeWin(p, o = {}) {
    const w = o.w || 1280, h = o.h || 800, url = o.url || 'keystack.shop';
    const cut = url.indexOf('/'), host = cut < 0 ? url : url.slice(0, cut), path = cut < 0 ? '' : url.slice(cut);
    const fav = typeof o.favicon === 'number' ? logo(p + 'fv', o.favicon, { size: 20, mark: true }) : (o.favicon || '<i class="gl"></i>');
    const bg = (o.tabs || []).map((t, i) => `<div class="k4c-tab" id="${p}tab${i + 1}"><span class="k4c-fav">${typeof t === 'object' && t.fav ? t.fav : '<i class="gl"></i>'}</span><span class="k4c-tt">${esc(clip(typeof t === 'object' ? t.title : t, 34))}</span><span class="k4c-x">${ic('x', 16)}</span></div>`).join('');
    return `<div class="k4 k4-chrome" id="${p}win" style="width:${w}px;height:${h}px">
<div class="k4c-strip"><span class="k4c-lights"><i></i><i></i><i></i></span>
 <div class="k4c-tab on" id="${p}tab"><span class="k4c-fav">${fav}</span><span class="k4c-tt" id="${p}tt">${esc(clip(o.tabTitle || host, 34))}</span><span class="k4c-x">${ic('x', 16)}</span></div>${bg}
 <span class="k4c-new">${ic('plus', 22)}</span></div>
<div class="k4c-bar"><span class="k4c-btn">${ic('back', 22)}</span><span class="k4c-btn off">${ic('fwd', 22)}</span><span class="k4c-btn" id="${p}reload">${ic('reload', 22)}</span>
 <div class="k4c-omni"><span class="k4c-sec">${ic(o.secure === 'lock' ? 'lock' : 'tune', 17)}</span><span class="k4c-url" id="${p}url"><b style="font-weight:400">${esc(host)}</b><i>${esc(path)}</i></span><span class="k4c-star">${ic('star', 22)}</span></div>
 <span class="k4c-btn">${ic('puzzle', 21)}</span>${o.incognito ? `<span class="k4c-incog">${INCOG}Incognito</span>` : (avSrc(o.avatar) ? avatar(o.avatar, 'k4c-av') : `<span class="k4c-av">${esc(o.avatar || 'L')}</span>`)}<span class="k4c-btn">${ic('kebab', 22)}</span></div>
<div class="k4c-body" id="${p}body" style="height:${h - 98}px">${o.body || ''}</div>
</div>`;
  }

  /* ---------------- Chrome's JavaScript alert() ----------------
     Chrome draws it, not the page: a sheet that drops from the top of the content area, centred, origin in the title.
     ids: p+'alert' the dialog · p+'ok' the OK button (add class dn while pressed). */
  function alertDialog(p, o = {}) {
    return `<div class="k4-alert" id="${p}alert"><div class="k4a-t">${esc(o.origin || 'keystack.shop')} says</div><div class="k4a-m" id="${p}amsg">${esc(o.text || '')}</div>
<div class="k4a-b"><span class="k4a-ok" id="${p}ok">OK</span></div></div>`;
  }

  /* ---------------- product photo: a 75% mechanical keyboard, top view (id: its shadow gradient's id) ---------------- */
  function keyboard(id, w = 520, h = 300, o = {}) {
    const cap = o.cap || '#ECE8E0', mod = o.mod || '#4A5160', acc = o.acc || '#FF7A2E', body = o.body || '#2B2F37';
    const rows = [
      [[1, 'a'], .25, 1, 1, 1, 1, .25, 1, 1, 1, 1, .25, 1, 1, 1, 1, .25, [1, 'm']],
      [[1, 'm'], 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, [2, 'm'], .25, [1, 'm']],
      [[1.5, 'm'], 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, [1.5, 'm'], .25, [1, 'm']],
      [[1.75, 'm'], 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, [2.25, 'a'], .25, [1, 'm']],
      [[2.25, 'm'], 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, [1.75, 'm'], [1, 'm'], .25, [1, 'm']],
      [[1.25, 'm'], [1.25, 'm'], [1.25, 'm'], [6.25, 'c'], [1, 'm'], [1, 'm'], [1, 'm'], .25, [1, 'm'], [1, 'm'], [1, 'm']],
    ];
    const U = 30, pad = 18, KW = 16.25 * U + pad * 2, KH = 6 * U + 8 + pad * 2;
    let s = '';
    rows.forEach((r, ri) => {
      let x = pad; const y = pad + ri * U + (ri ? 8 : 0);
      r.forEach(k => {
        if (typeof k === 'number' && k < 1) { x += k * U; return; }
        const [kw, kind] = Array.isArray(k) ? k : [k, 'c'];
        const f = kind === 'a' ? acc : kind === 'm' ? mod : cap, wpx = kw * U;
        s += `<rect x="${x + 1.5}" y="${y + 1.5}" width="${wpx - 3}" height="${U - 3}" rx="4" fill="${f}"/>` +
          `<rect x="${x + 1.5}" y="${y + 1.5}" width="${wpx - 3}" height="${U - 3}" rx="4" fill="#000" opacity=".28"/>` +
          `<rect x="${x + 4.5}" y="${y + 2.5}" width="${wpx - 9}" height="${U - 10}" rx="3" fill="${f}"/>`;
        x += wpx;
      });
    });
    return `<svg width="${w}" height="${h}" viewBox="-30 -40 ${KW + 60} ${KH + 90}"><defs><radialGradient id="${id}" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#000" stop-opacity=".55"/><stop offset="1" stop-color="#000" stop-opacity="0"/></radialGradient></defs>` +
      `<ellipse cx="${KW / 2}" cy="${KH + 18}" rx="${KW * .55}" ry="26" fill="url(#${id})"/>` +
      `<rect x="0" y="0" width="${KW}" height="${KH}" rx="16" fill="${body}"/><rect x="0" y="0" width="${KW}" height="${KH}" rx="16" fill="none" stroke="#fff" stroke-opacity=".1"/>` +
      `<rect x="${pad - 6}" y="${pad - 6}" width="${KW - pad * 2 + 12}" height="${KH - pad * 2 + 12}" rx="8" fill="#15171C"/>${s}</svg>`;
  }
  /* Chrome's broken-image glyph (an image that failed to load, as the <img src="x"> payload renders) */
  const broken = (s = 20) => `<svg class="k4s-broken" width="${s}" height="${s}" viewBox="0 0 16 16"><path d="M2.5 1.5h7l4 4v4.2l-2-1.6-2.2 2-2.1-1.6-2.3 2.1-2.4-1.9z" fill="#F1F3F4" stroke="#9AA0A6"/><path d="M2.5 11.6l2.4 1.9 2.3-2.1 2.1 1.6 2.2-2 2 1.6v1.9h-11z" fill="#F1F3F4" stroke="#9AA0A6"/><path d="M9.5 1.5v4h4" fill="none" stroke="#9AA0A6"/><circle cx="5.6" cy="5.3" r="1.2" fill="#34A853"/></svg>`;

  /* ---------------- Keystack storefront: a product page ----------------
     o: { w (1280), mode 'dark'|'light', logo 1|2|3, cart (2), product {...}, reviews [...], write {text, ph, focus} }
     product: { brand, name, sub, price, was, rating, count, opts:[...], sel }
     reviews[i]: { name, stars (1-5), date, text, html (rendered as page markup: use KX4.broken() for the failed <img>),
                   raw (true: text shown in monospace, e.g. the payload shown escaped), hl (red outline), color }
     ids: p+'shop' the page (scroll it with KX4.scrollTo) · p+'cart' cart badge · p+'atc' Add to cart · p+'rv'+i review card ·
          p+'rv'+i+'t' its text · p+'ta' the write-a-review box · p+'tat' its text span · p+'tac' caret · p+'post' Post review
     natural size: w x ~1430 (header 76, product 560, reviews ~ 690, footer ~100; the layout reflows below 1180 / 1000 / 700 px) */
  const AVC = ['#6346E0', '#0F7A6E', '#B83A0B', '#2F5BEA', '#B4235A', '#545C6A'];
  const initials = n => n.split(/\s+/).map(s => s[0]).join('').slice(0, 2).toUpperCase();
  /* avatar(name, cls, color, txt): a person's avatar. A photo when PROJECT.avatars maps the name to a file under the project's
     assets ({ 'Lucy Harris': 'avatars/lucy-harris.jpg' }, openly licensed, logged in SOURCES.md), else initials (txt) on color.
     Same element and class either way, so the builder's size and shape hold ("Use real images in avatars"). */
  const avSrc = n => { const m = (window.PROJECT && window.PROJECT.avatars) || {}; return n && m[n] ? (window.PASSETS || 'assets/') + m[n] : ''; };
  function avatar(name, cls, color, txt) {
    const s = avSrc(name);
    return s ? `<span class="${cls} k4-avp" style="background:#2A2E36 url('${s}') center/cover no-repeat"></span>`
      : `<span class="${cls}" style="background:${color || AVC[0]}">${esc(txt != null ? txt : initials(name || '?'))}</span>`;
  }
  const starTxt = n => '★★★★★'.slice(0, Math.round(n)) + '☆☆☆☆☆'.slice(0, 5 - Math.round(n));
  function shopPage(p, o = {}) {
    const w = o.w || 1280, opt = o.logo || 2, mode = o.mode === 'light' ? 'light' : 'dark';
    const P = Object.assign({ brand: 'Keystack Originals', name: 'K75 Mechanical Keyboard', sub: '75% layout · Hot-swappable · Brown switches', price: '£129.00',
      was: 'Free UK delivery', rating: 4.6, count: 128, opts: ['Brown', 'Red', 'Blue'], sel: 0 }, o.product || {});
    const RV = o.reviews || [
      { name: 'Emma Clarke', stars: 5, date: '12 Nov 2026', text: 'Lovely switches, quiet enough for the office.' },
      { name: 'Oliver Bennett', stars: 4, date: '9 Nov 2026', text: 'Solid build and the brown switches feel great. Keycaps could be thicker.' },
      { name: 'James Walker', stars: 5, date: '2 Nov 2026', text: 'Arrived next day. Swapped two switches in under a minute.' },
      { name: 'New Customer', stars: 5, date: 'Today', text: '<img src="x" onerror="alert(\'Hacked by h4ck3r\')">', raw: true },
    ];
    const W = o.write || {};
    /* preview 3 ("these cards are not responsive": names and dates wrapped beside the stars in narrow cards): the name on its
       own line, the stars and date under it, "Verified purchase" only where the card is wide enough (a container query) */
    const cards = RV.map((r, i) => `<div class="k4s-card${r.hl ? ' hl' : ''}" id="${p}rv${i}"><div class="k4s-who">${avatar(r.name, 'k4s-av', r.color || AVC[i % AVC.length])}
  <div class="k4s-wt"><div class="k4s-nm">${esc(r.name)}</div><div class="k4s-meta"><span class="k4s-stars">${starTxt(r.stars || 5)}</span><span class="k4s-dt">${esc(r.date || '')}</span><span class="k4s-vf">${ic('check', 16)}Verified purchase</span></div></div></div>
  <div class="k4s-txt${r.raw ? ' raw' : ''}" id="${p}rv${i}t">${r.html != null ? r.html : esc(r.text || '')}</div></div>`).join('');
    const nav = ['Keyboards', 'Mice', 'Headsets', 'Graphics cards', 'Motherboards'];
    /* o.mobile: the store's phone layout (9:16 social cuts): one column, no nav or search, the photo fills the width */
    return `<div class="k4 k4-shop ${mode}${o.mobile ? ' mob' : ''}" id="${p}shop" style="width:${w}px;${brandVars(opt, mode)}">
<div class="k4s-hd">${logo(p, opt, { size: 34, mode })}<nav class="k4s-nav">${nav.map(n => `<span>${n}</span>`).join('')}</nav>
 <div class="k4s-srch">${ic('search', 20)}<span>Search products</span></div><span class="k4s-ic">${ic('person', 24)}</span><span class="k4s-ic">${ic('cart', 24)}<b class="k4s-badge" id="${p}cart">${o.cart != null ? o.cart : 2}</b></span></div>
<div class="k4s-crumb">Home / Keyboards / <b>${esc(P.name)}</b></div>
<div class="k4s-main"><div class="k4s-gal"><div class="k4s-img" id="${p}img">${keyboard(p + 'kb', 560, 400, { acc: BRAND[opt] ? BRAND[opt].btn : '#FF7A2E' })}</div>
  <div class="k4s-th">${[0, 1, 2, 3].map(i => `<i class="${i ? '' : 'on'}">${keyboard(p + 'kb' + i, 80, 60, { acc: BRAND[opt].btn, cap: ['#ECE8E0', '#3A3F4B', '#ECE8E0', '#C9D3E6'][i] })}</i>`).join('')}</div></div>
 <div class="k4s-info"><div class="k4s-brand">${esc(P.brand)}</div><div class="k4s-title">${esc(P.name)}</div><div class="k4s-sub">${esc(P.sub)}</div>
  <div class="k4s-rate"><span class="k4s-stars">${starTxt(P.rating)}</span><span>${P.rating}</span><u>${P.count} reviews</u></div>
  <div class="k4s-price">${esc(P.price)}<small>${esc(P.was)}</small></div>
  <div class="k4s-opt">Switches: <span>${esc(P.opts[P.sel])}</span></div><div class="k4s-chips">${P.opts.map((s, i) => `<i class="${i === P.sel ? 'on' : ''}">${esc(s)}</i>`).join('')}</div>
  <div class="k4s-stock">In stock, ships today</div>
  <div class="k4s-buy"><div class="k4s-qty"><span>−</span><span>1</span><span>+</span></div><div class="k4s-atc" id="${p}atc">Add to cart</div></div>
  <div class="k4s-perks"><span>${ic('truck', 20)}Next-day delivery</span><span>${ic('undo', 20)}30-day returns</span></div></div></div>
<div class="k4s-rv"><div class="k4s-rvh">Customer reviews <span>${starTxt(P.rating)} ${P.rating} out of 5 · ${P.count} reviews</span></div>
 <div class="k4s-rvl" id="${p}rvl">${cards}</div>
 <div class="k4s-write"><h5>Write a review</h5><div class="k4s-ta${W.focus ? ' on' : ''}" id="${p}ta"><span id="${p}tat">${W.text ? esc(W.text) : `<span class="ph">${esc(W.ph || 'What did you think of it?')}</span>`}</span><i class="k4-car" id="${p}tac" style="opacity:${W.focus ? 1 : 0}"></i></div>
  <div class="k4s-wf"><span>Posting as ${esc(W.as || 'New Customer')}</span><span class="k4s-post" id="${p}post">Post review</span></div></div></div>
<div class="k4s-ft"><div class="k4s-ftl">${logo(p + 'ft', opt, { size: 26, mode })}<span>© 2026 Keystack Ltd</span></div><nav>${['Delivery', 'Returns', 'Contact', 'Privacy'].map(n => `<span>${n}</span>`).join('')}</nav></div>
</div>`;
  }

  /* ---------------- Keystack admin: sign in ----------------
     o: { w (1280), h (702), mode, logo, email, password, showPw (false: dots), state 'idle'|'error'|'loading', focus 'email'|'password',
          mono (true: the field text in JetBrains Mono, so a typed payload reads exactly) }
     ids: p+'em' email box · p+'emt' its text · p+'emc' caret · p+'pw' · p+'pwt' · p+'pwc' · p+'eye' · p+'btn' Sign in
          (classes: dn pressed, ld loading) · p+'err' the form error (class on shows it). Boxes take class on (focus ring)
          or bad (error). Type into them with KX4.type(el, text, k, {mask}). */
  function signIn(p, o = {}) {
    const w = o.w || 1280, h = o.h || 702, mode = o.mode === 'light' ? 'light' : 'dark', st = o.state || 'idle';
    const bad = st === 'error' ? ' bad' : '', mono = o.mono ? ' mono' : '';
    const field = (id, val, ph, mask) => {
      const show = val ? (mask ? `<span class="dot">${'•'.repeat([...val].length)}</span>` : esc(val)) : `<span class="ph">${esc(ph)}</span>`;
      return `<div class="k4g-in${mono}${bad}${o.focus === id ? ' on' : ''}" id="${p}${id}"><span id="${p}${id}t">${show}</span><i class="k4-car" id="${p}${id}c" style="opacity:${o.focus === id ? 1 : 0}"></i>` +
        (id === 'pw' ? `<span class="k4g-eye" id="${p}eye">${ic(o.showPw ? 'eyeOff' : 'eye', 22)}</span>` : '') + '</div>';
    };
    return `<div class="k4 k4-sign ${mode}" id="${p}sign" style="width:${w}px;height:${h}px;${brandVars(o.logo || 2, mode)}"><div class="k4g-card">
<div class="k4g-logo">${logo(p, o.logo || 2, { size: 36, mode })}<span>Admin</span></div>
<div class="k4g-h">Sign in to your store</div><div class="k4g-sub">Use your Keystack admin account.</div>
<div class="k4g-err${st === 'error' ? ' on' : ''}" id="${p}err">${ic('error', 20)}<span>${esc(o.error || 'Invalid email or password.')}</span></div>
<div class="k4g-l"><span>Email</span></div>${field('em', o.email, 'you@keystack.dev', false)}
<div class="k4g-l"><span>Password</span><u>Forgot password?</u></div>${field('pw', o.password, 'Password', !o.showPw)}
<div class="k4g-rem"><i></i>Keep me signed in</div>
<div class="k4g-btn${st === 'loading' ? ' ld' : ''}" id="${p}btn">Sign in<i class="spin"></i></div>
<div class="k4g-foot">Protected admin area · keystack.shop</div></div></div>`;
  }

  /* ---------------- Keystack admin: activity log ----------------
     o: { w (1280), h (702), logo, rows [...], title, filter, active (nav item), range, cols / fields (as activityTable),
          chips [{icon, text, id}] (replace the range + filter chips), body (html in place of the activity table: a dashboard page),
          sub {text, icon, id} (a muted line under the title: context, not a control), export ('Export': the primary button at the
          header's right end, class k4d-xbtn, id p+'xbtn'), bar (true: the app's top bar above the page header, as Shopify /
          Stripe / Vercel admins have it: search field with its shortcut, help, bell, avatar; the bell moves up there and the
          sidebar's foot shows the store and its status) }
     The header reads left to right: title (+ sub) | date range and filters | export, all controls aligned right (preview 4:
     "align the date picker").
     rows[i]: { time, event, icon (login|orders|product|review|download|gear), account, device, dicon (laptop|phone|help), ip, loc,
              tag (a chip after the event, e.g. 'New device'), bad (the red suspicious row), ok (green chip) }
     ids: p+'adm' · p+'row'+i each table row (class bad = the red suspicious row) · p+'tbody' */
  const ACT = [
    { time: '02:14', event: 'Admin login', icon: 'login', account: 'admin@keystack.dev', device: 'Unknown device', dicon: 'help', ip: '203.0.113.47', loc: 'Unknown', tag: 'New device', bad: true },
    { time: '23:48', event: 'Order placed', icon: 'orders', account: 'lucy.harris@mail.test', device: 'iPhone · Safari', dicon: 'phone', ip: '198.51.100.23', loc: 'Hull, UK' },
    { time: '22:31', event: 'Review posted', icon: 'review', account: 'emma.clarke@mail.test', device: 'Windows · Edge', dicon: 'laptop', ip: '198.51.100.71', loc: 'York, UK' },
    { time: '21:55', event: 'Product updated', icon: 'product', account: 'admin@keystack.dev', device: 'Mac · Chrome', dicon: 'laptop', ip: '192.0.2.14', loc: 'Bristol, UK' },
    { time: '21:52', event: 'Admin login', icon: 'login', account: 'admin@keystack.dev', device: 'Mac · Chrome', dicon: 'laptop', ip: '192.0.2.14', loc: 'Bristol, UK' },
    { time: '19:06', event: 'Order placed', icon: 'orders', account: 'oliver.bennett@mail.test', device: 'Pixel · Chrome', dicon: 'phone', ip: '198.51.100.9', loc: 'Bristol, UK' },
    { time: '17:40', event: 'Order placed', icon: 'orders', account: 'sophie.turner@mail.test', device: 'Mac · Safari', dicon: 'laptop', ip: '198.51.100.52', loc: 'Leeds, UK' },
  ];
  /* the activity table alone (adminActivity's body, or a dashboard card). o: { cols (grid template), fields (subset of
     time event account device ip loc, in order) }. ids as adminActivity: p+'row'+i · p+'tbody' */
  const FIELD = {
    time: ['Time', r => `<span class="k4d-tm">${esc(r.time)}</span>`],
    event: ['Event', r => `<span class="k4d-ev">${ic(r.icon || 'login', 20)}<span>${esc(r.event)}</span>${r.tag ? `<b class="k4d-tag">${esc(r.tag)}</b>` : ''}</span>`],
    account: ['Account', r => `<span>${esc(r.account)}</span>`],
    device: ['Device', r => `<span class="k4d-dev">${ic(r.dicon || 'laptop', 20)}<span>${esc(r.device)}</span></span>`],
    ip: ['IP address', r => `<span class="k4d-ip">${esc(r.ip)}</span>`],
    loc: ['Location', r => `<span class="${r.bad ? '' : 'k4d-mu'}">${esc(r.loc)}</span>`],
  };
  function activityTable(p, rows, o = {}) {
    const fs = o.fields || ['time', 'event', 'account', 'device', 'ip', 'loc'], cols = o.cols || '58px 1.95fr 1.6fr 1.3fr 1.1fr .8fr';
    const trs = rows.map((r, i) => `<div class="k4d-tr${r.bad ? ' bad' : ''}${r.ok ? ' ok' : ''}" id="${p}row${i}">${fs.map(k => FIELD[k][1](r)).join('')}</div>`).join('');
    return `<div class="k4d-tbl${o.cls ? ' ' + o.cls : ''}" style="--cols:${cols}">${o.head || ''}<div class="k4d-tr k4d-th">${fs.map(k => `<span>${FIELD[k][0]}</span>`).join('')}</div>
 <div id="${p}tbody">${trs}</div></div>`;
  }
  function adminActivity(p, o = {}) {
    const w = o.w || 1280, h = o.h || 702, opt = o.logo || 2, rows = o.rows || ACT;
    const nav = [['dash', 'Dashboard'], ['orders', 'Orders', '3'], ['product', 'Products'], ['group', 'Customers'], ['review', 'Reviews'], ['history', 'Activity'], ['gear', 'Settings']];
    const act = o.active || 'Activity', bell = `<span class="k4d-bell">${ic('bell', 24)}<b></b></span>`;
    const chips = o.chips ? o.chips.map(c => `<span class="k4d-chip"${c.id ? ` id="${p}${c.id}"` : ''}>${c.icon ? ic(c.icon, 18) : ''}${esc(c.text)}</span>`).join('') : `<span class="k4d-chip">${ic('cal', 18)}${esc(o.range || 'Last 24 hours')}</span><span class="k4d-chip">${ic('filter', 18)}${esc(o.filter || 'All events')}</span>`;
    const sub = o.sub ? `<div class="k4d-sub"${o.sub.id ? ` id="${p}${o.sub.id}"` : ''}>${o.sub.icon ? ic(o.sub.icon, 18) : ''}<span>${esc(o.sub.text)}</span></div>` : '';
    const bar = o.bar ? `<div class="k4d-bar"><div class="k4d-srch">${ic('search', 20)}<span>Search orders, products, customers</span><kbd>⌘ K</kbd></div><span class="k4d-ib">${ic('help', 24)}</span>${bell}<span class="k4d-av">SA</span></div>` : '';
    const foot = o.bar ? `<div class="k4d-store"><i></i><div>keystack.shop<span>Online</span></div></div>` : `<div class="k4d-me"><i>SA</i><div>Store Admin<span>Owner</span></div></div>`;
    /* o.mobile: the admin as it lays out on a phone-width window (9:16 social cuts): no sidebar, the header wraps */
    return `<div class="k4 k4-adm${o.mobile ? ' mob' : ''}" id="${p}adm" style="width:${w}px;height:${h}px;${brandVars(opt)}">
<div class="k4d-side"><div class="k4d-lg">${logo(p, opt, { size: 30 })}</div>
 ${nav.map(([i, n, c]) => `<div class="k4d-ni${n === act ? ' on' : ''}">${ic(i, 22)}${n}${c ? `<em>${c}</em>` : ''}</div>`).join('')}
 <div class="k4d-sp"></div>${foot}</div>
<div class="k4d-main">${bar}<div class="k4d-top"><div class="k4d-tt"><h3>${esc(o.title || 'Activity log')}</h3>${sub}</div><div class="k4d-ctl">${chips}${o.export ? `<span class="k4d-xbtn" id="${p}xbtn">${ic('download', 20)}${esc(o.export)}</span>` : ''}</div>${o.bar ? '' : bell}</div>
 <div class="k4d-body">${o.body != null ? o.body : activityTable(p, rows, { cols: o.cols, fields: o.fields })}</div></div></div>`;
  }

  /* ---------------- Keystack admin: dashboard widgets (compose them into adminActivity's body) ----------------
     Modelled on the dark dashboards of Shopify admin / Stripe / Vercel: raised cards on a near-black page, KPI tiles with a
     delta and a sparkline, an area chart with gridlines and axis labels, recent orders with avatars and status pills, top
     products. Every size flows from the card it sits in (grid / flex, the chart's SVG stretches), so the same widget fits the
     deck window and the split panel. Data is fixed (no Date, no random).
       kpi(p, {id, icon, label, value, delta ('+12%'), down (true: the delta is bad), note ('vs last week'), spark [numbers] | bars [1|0 per day], tone 'ok'|'bad'})
         ids: p+id the tile · p+id+'n' its value · p+id+'d' the delta line · p+id+'s' the sparkline
       areaChart(p, {title, value, delta, note, series [numbers], prev [numbers], labels [x], max, ticks [y labels top to bottom], color})
         ids: p+'ch' the card · p+'chl' the line (stroke-dasharray 1 / pathLength 1: draw it on with dashoffset) · p+'cha' the area
       ordersCard(p, {title, rows [{no, name, status 'Paid'|'Fulfilled'|'Pending'|'Refunded', amount, color}], more})
         ids: p+'oc' the card · p+'o'+i each row
       productsCard(p, {title, items [{name, icon, units, pct}]})   ids: p+'pc' · p+'p'+i
       card(p, {id, title, right, body, cls})   a plain card with a header row */
  const DGOOD = '#3DD68C';
  const spark = (pts, id, color) => {
    const W = 104, H = 36, mn = Math.min(...pts), mx = Math.max(...pts), r = mx - mn || 1;
    const xy = pts.map((v, i) => [(2 + i * (W - 4) / (pts.length - 1)).toFixed(1), (H - 4 - (v - mn) / r * (H - 10)).toFixed(1)]);
    const d = 'M' + xy.map(q => q.join(' ')).join('L');
    return `<svg class="k4d-spk" id="${id}" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" style="color:${color}"><path d="${d}L${W - 2} ${H}L2 ${H}Z" fill="currentColor" opacity=".16"/><path d="${d}" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round" stroke-linecap="round" vector-effect="non-scaling-stroke"/></svg>`;
  };
  /* a status page's uptime strip: one bar per day (1 up, 0 down) */
  const bars = (b, id) => `<svg class="k4d-spk" id="${id}" width="${b.length * 12}" height="34" viewBox="0 0 ${b.length * 12} 34">${b.map((v, i) => `<rect x="${i * 12 + 1}" y="4" width="8" height="30" rx="2.5" fill="${v ? DGOOD : '#E5484D'}"/>`).join('')}</svg>`;
  const delta = (d, down) => d ? `<span class="k4d-dl${down ? ' dn' : ''}">${esc(d)}</span>` : '';
  function kpi(p, k) {
    const col = k.tone === 'bad' ? '#FF7B82' : k.sparkColor || (k.down ? '#FF7B82' : DGOOD);
    return `<div class="k4d-kpi${k.tone ? ' ' + k.tone : ''}" id="${p}${k.id}"><div class="k4d-kl">${ic(k.icon || 'dash', 20)}<span>${esc(k.label)}</span></div>
<div class="k4d-kv"><b id="${p}${k.id}n">${esc(k.value)}</b>${k.spark ? spark(k.spark, p + k.id + 's', col) : k.bars ? bars(k.bars, p + k.id + 's') : ''}</div>
<div class="k4d-kd" id="${p}${k.id}d">${delta(k.delta, k.down)}<span>${esc(k.note || '')}</span></div></div>`;
  }
  /* a store-rating tile, laid out like the review widgets of Shopify / Trustpilot / Amazon: the average, a five-star row
     filled to it (partial last star), the review count, and the 5-to-1 star distribution as bars with their counts.
     r: { id, label ('Store rating'), icon ('star'), value (4.6), count (14), dist [n5, n4, n3, n2, n1], delta ('−2.7', shown red) }
     ids: p+id the tile · p+id+'n' the average · p+id+'d' the delta pill · p+id+'f' the star fill (width %) · p+id+'c' the
     count line · p+id+'b'+k / p+id+'v'+k the bar (width %) and the count of k stars (k 5..1). rateState() fills them. */
  const rateW = (dist, k) => { const tot = dist.reduce((a, b) => a + b, 0) || 1; return (dist[5 - k] / tot * 100).toFixed(1) + '%'; };
  function ratingTile(p, r) {
    const d = r.dist || [0, 0, 0, 0, 0], q = p + r.id;
    return `<div class="k4d-kpi k4d-rate${r.tone ? ' ' + r.tone : ''}" id="${q}"><div class="k4d-rl"><div class="k4d-kl">${ic(r.icon || 'star', 20)}<span>${esc(r.label || 'Store rating')}</span></div>
 <div class="k4d-rv"><b id="${q}n">${Number(r.value).toFixed(1)}</b><span class="k4d-dl dn" id="${q}d"${r.delta ? '' : ' style="display:none"'}>${esc(r.delta || '')}</span></div>
 <div class="k4d-rs"><span>★★★★★</span><span class="k4d-rsf" id="${q}f" style="width:${(r.value / 5 * 100).toFixed(1)}%">★★★★★</span></div>
 <div class="k4d-rc" id="${q}c">${esc(String(r.count))} reviews</div></div>
 <div class="k4d-rd">${[5, 4, 3, 2, 1].map(k => `<div${k === 1 ? ' class="lo"' : ''}><span>${k}</span><i><span class="k4d-rbf" id="${q}b${k}" style="width:${rateW(d, k)}"></span></i><em id="${q}v${k}">${d[5 - k]}</em></div>`).join('')}</div></div>`;
  }
  /* write a rating state into a ratingTile (pure DOM writes, no transitions): s { value, count, dist } */
  function rateState(p, id, s) {
    const q = p + id, $ = x => document.getElementById(q + x);
    const set = (e, v) => { if (e && e.textContent !== v) e.textContent = v; };
    set($('n'), Number(s.value).toFixed(1));
    set($('c'), `${s.count} reviews`);
    const f = $('f'); if (f) f.style.width = (s.value / 5 * 100).toFixed(1) + '%';
    [5, 4, 3, 2, 1].forEach(k => { const b = $('b' + k); if (b) b.style.width = rateW(s.dist, k); set($('v' + k), String(Math.round(s.dist[5 - k]))); });
  }
  function card(p, o = {}) {
    return `<div class="k4d-card${o.cls ? ' ' + o.cls : ''}"${o.id ? ` id="${p}${o.id}"` : ''}><div class="k4d-chd"><span class="k4d-ct">${o.icon ? ic(o.icon, 20) : ''}${esc(o.title || '')}</span>${o.right || ''}</div>${o.body || ''}</div>`;
  }
  function areaChart(p, c = {}) {
    const s = c.series || [], pv = c.prev || [], n = s.length, max = c.max || Math.max(...s, ...pv) * 1.15;
    const X = i => (2 + i * 96 / (n - 1)).toFixed(2), Y = v => (100 - v / max * 100).toFixed(2);
    /* a smooth line through the points (Catmull-Rom as cubic Beziers) */
    const curve = pts => pts.map((v, i) => {
      if (!i) return `M${X(0)} ${Y(v)}`;
      const a = pts[Math.max(0, i - 2)], b = pts[i - 1], d = pts[Math.min(n - 1, i + 1)], x0 = +X(i - 1), x1 = +X(i), dx = (x1 - x0) / 6;
      return `C${(x0 + dx).toFixed(2)} ${Y(b + (v - a) / 6)} ${(x1 - dx).toFixed(2)} ${Y(v - (d - b) / 6)} ${X(i)} ${Y(v)}`;
    }).join('');
    const line = curve(s), col = c.color || '#FF8A4C', gid = p + 'chg';
    const ticks = c.ticks || [], grid = ticks.map((t, i) => (i / (ticks.length - 1) * 100).toFixed(2));
    return `<div class="k4d-card k4d-chart" id="${p}ch"><div class="k4d-chd"><div><span class="k4d-ct">${esc(c.title || 'Revenue')}</span>
  <div class="k4d-cv"><b>${esc(c.value || '')}</b>${delta(c.delta)}<span>${esc(c.note || '')}</span></div></div>
  <div class="k4d-leg"><span><i style="background:${col}"></i>${esc(c.cur || 'This week')}</span>${pv.length ? `<span><i class="pv"></i>${esc(c.prevLabel || 'Last week')}</span>` : ''}</div></div>
 <div class="k4d-plot"><div class="k4d-ya">${ticks.map((t, i) => `<span style="top:${grid[i]}%">${esc(t)}</span>`).join('')}</div>
  <div class="k4d-pa">${grid.map(g => `<i style="top:${g}%"></i>`).join('')}
   <svg viewBox="0 0 100 100" preserveAspectRatio="none"><defs><linearGradient id="${gid}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${col}" stop-opacity=".34"/><stop offset="1" stop-color="${col}" stop-opacity="0"/></linearGradient></defs>
    ${pv.length ? `<path d="${curve(pv)}" fill="none" stroke="#6B7383" stroke-width="2" stroke-dasharray="5 5" vector-effect="non-scaling-stroke"/>` : ''}
    <path id="${p}cha" d="${line}L98 100L2 100Z" fill="url(#${gid})"/>
    <path id="${p}chl" d="${line}" fill="none" stroke="${col}" stroke-width="2.6" stroke-linejoin="round" pathLength="1" stroke-dasharray="1 0" vector-effect="non-scaling-stroke"/></svg></div></div>
 <div class="k4d-xa">${(c.labels || []).map((l, i) => `<span style="left:${X(i)}%">${esc(l)}</span>`).join('')}</div></div>`;
  }
  const PILL = { Paid: 'g', Fulfilled: 'b', Pending: 'a', Refunded: 'r' };
  function ordersCard(p, o = {}) {
    const rows = (o.rows || []).map((r, i) => `<div class="k4d-otr" id="${p}o${i}"><span class="k4d-on">${esc(r.no)}</span>
  <span class="k4d-cu">${avatar(r.name, 'k4d-oav', r.color || AVC[i % AVC.length])}<span>${esc(r.name)}</span></span>
  <span><b class="k4d-pill ${PILL[r.status] || 'g'}">${esc(r.status)}</b></span><span class="k4d-am">${esc(r.amount)}</span></div>`).join('');
    return `<div class="k4d-card k4d-ord" id="${p}oc"><div class="k4d-chd"><span class="k4d-ct">${esc(o.title || 'Recent orders')}</span><u>${esc(o.more || 'View all')}</u></div>${rows}</div>`;
  }
  function productsCard(p, o = {}) {
    const items = (o.items || []).map((r, i) => `<div class="k4d-pr" id="${p}p${i}"><span class="k4d-pth">${ic(r.icon || 'keyboard', 22)}</span>
  <div class="k4d-pn"><span>${esc(r.name)}</span><i><b style="width:${r.pct}%"></b></i></div><span class="k4d-pu">${esc(r.units)}</span></div>`).join('');
    return `<div class="k4d-card k4d-prd" id="${p}pc"><div class="k4d-chd"><span class="k4d-ct">${esc(o.title || 'Top products')}</span><span class="k4d-cm">${esc(o.unit || 'Sold')}</span></div>${items}</div>`;
  }

  /* ---------------- mail client (modelled on Gmail's dark theme; unbranded, called "Mail") ----------------
     shared shell: top bar (menu, Mail, search, help/settings/apps, avatar), left rail (Compose, folders, Labels) */
  function mailShell(p, o, pane) {
    const inbox = o.inbox != null ? o.inbox : 3;
    const nav = [['inbox', 'Inbox', inbox], ['star', 'Starred'], ['clock', 'Snoozed'], ['send', 'Sent'], ['draft', 'Drafts', o.drafts || '']];
    const labels = o.labels || [{ name: 'Support', count: 3, color: '#8E7CFF' }, { name: 'Orders', color: '#3DBE8B' }, { name: 'Suppliers', color: '#E8A33D' }];
    /* o.mobile: the inbox as the mail app lays it out on a phone (9:16 social cuts): no rail or tabs, two-line rows */
    return `<div class="k4 k4-mail${o.mobile ? ' mob' : ''}" id="${p}mail" style="width:${o.w || 1440}px;height:${o.h || 800}px">
<div class="k4m-top"><span class="k4m-ib">${ic('menu', 26)}</span><span class="k4m-brand">${ic('mail', 30)}Mail</span>
 <div class="k4m-search"><span class="k4m-ib">${ic('search', 24)}</span><span>Search mail</span></div>
 <div class="k4m-acts"><span class="k4m-ib">${ic('help', 24)}</span><span class="k4m-ib">${ic('gear', 24)}</span><span class="k4m-ib">${ic('apps', 24)}</span><span class="k4m-me">${esc(o.me || 'K')}</span></div></div>
<div class="k4m-wrap"><div class="k4m-rail"><div class="k4m-comp">${ic('pencil', 24)}Compose</div>
 ${nav.map(([i, n, c]) => `<div class="k4m-nv${n === (o.folder || 'Inbox') && !o.label ? ' on' : ''}"${n === 'Inbox' ? ` id="${p}inbox"` : ''}>${ic(i, 22)}${n}${c ? `<em id="${n === 'Inbox' ? p + 'cnt' : ''}">${c}</em>` : ''}</div>`).join('')}
 <div class="k4m-nl">Labels</div>
 ${labels.map((l, i) => `<div class="k4m-nv${o.label === l.name ? ' on' : ''}"><i class="k4m-dot" style="background:${l.color}"></i>${esc(l.name)}${l.count ? `<em id="${i ? '' : p + 'lbl'}">${l.count}</em>` : ''}</div>`).join('')}
</div><div class="k4m-pane">${pane}</div></div></div>`;
  }
  /* mailInbox. o: { w (1440), h (800), inbox (count), label (rail label shown active, e.g. 'Support'), msgs [...], tab ('Primary') }
     msgs[i]: { from, subject, snippet, time, unread, label (chip before the subject), hl (selected row) }
     ids: p+'mail' · p+'row'+i each row · p+'cnt' the Inbox count · p+'lbl' the first label's count · p+'inbox' */
  const MSGS = [
    { from: 'Lucy Harris', subject: 'I can\'t log in anymore', snippet: 'Hi, my password stopped working this morning and the reset email never came…', time: '11:40 AM', unread: true, label: 'Support' },
    { from: 'Sophie Turner', subject: 'Weird pop-up on the product page', snippet: 'When I opened the K75 keyboard page a box popped up saying "Hacked by h4ck3r"…', time: '9:12 AM', unread: true, label: 'Support' },
    { from: 'James Walker', subject: 'Order #1046 delivery address', snippet: 'Could you send the headset to my work address instead? It is 5 Park Crescent…', time: '8:03 AM', unread: true, label: 'Support' },
    { from: 'Keystack Admin', subject: 'New sign-in from an unknown device', snippet: 'Your admin account was signed in at 02:14 from 203.0.113.47. If this wasn\'t you…', time: '2:14 AM' },
    { from: 'Payouts', subject: 'Payout of £1,284.50 is on its way', snippet: 'Your payout will arrive in your bank account in 2 business days.', time: 'Nov 26' },
    { from: 'Oliver Bennett', subject: 'Re: Motherboard compatibility', snippet: 'Thanks, the ATX board fits fine. Ordering the keyboard as well.', time: 'Nov 26' },
    { from: 'Parcel Desk', subject: 'Your shipping labels are ready', snippet: '7 labels created for collection tomorrow between 9 AM and 1 PM.', time: 'Nov 25' },
    { from: 'Emma Clarke', subject: 'Review: K75 keyboard', snippet: 'Lovely switches, quiet enough for the office.', time: 'Nov 24' },
  ];
  function mailInbox(p, o = {}) {
    const msgs = o.msgs || MSGS, room = o.mobile ? 90 : Math.floor(((o.w || 1440) - 860) / 8.4);   // mobile: the row's second line clips with an ellipsis
    const snip = m => clip(m.snippet, Math.max(8, room - [...m.subject].length - (m.label ? [...m.label].length + 3 : 0) - 3));
    const rows = msgs.map((m, i) => `<div class="k4m-row${m.unread ? ' un' : ' read'}${m.hl ? ' hl' : ''}" id="${p}row${i}"><span class="k4m-cb">${ic('box', 22)}</span><span class="k4m-st">${ic('star', 22)}</span>
  <span class="k4m-from">${esc(m.from)}</span><span class="k4m-sn">${m.label ? `<span class="k4m-lb">${esc(m.label)}</span>` : ''}<b>${esc(m.subject)}</b> - ${esc(snip(m))}</span><span class="k4m-tm">${esc(m.time)}</span></div>`).join('');
    const n = msgs.length;
    const pane = `<div class="k4m-tb"><span class="k4m-ib">${ic('box', 22)}</span><span class="k4m-ib">${ic('reload', 22)}</span><span class="k4m-ib">${ic('kebab', 22)}</span><span class="r">1–${n} of ${o.total || 312}</span></div>
<div class="k4m-tabs"><div class="k4m-tab on">${ic('inbox', 22)}Primary${o.newCount ? `<b>${o.newCount} new</b>` : ''}</div><div class="k4m-tab">${ic('label', 22)}Promotions</div><div class="k4m-tab">${ic('group', 22)}Social</div></div>
<div id="${p}rows">${rows}</div>`;
    return mailShell(p, o, pane);
  }
  /* mailMessage. o: { w, h, subject, label ('Inbox'), tags (['Support']), from {name, email}, to ('me'), time, ago, body [paragraphs], color }
     ids: p+'mail' · p+'subj' · p+'msg' the body block · p+'reply' */
  function mailMessage(p, o = {}) {
    const f = o.from || { name: 'Sophie Turner', email: 'sophie.turner@mail.test' };
    const body = o.body || ['Hi,', 'When I opened the K75 keyboard page this morning a box popped up saying "Hacked by h4ck3r". I closed it and it came back every time I reloaded.', 'Is the site safe to buy from? I was about to order.', 'Thanks,<br>Sophie'];
    const pane = `<div class="k4m-tb"><span class="k4m-ib">${ic('back', 22)}</span><span class="k4m-ib">${ic('download', 22)}</span><span class="k4m-ib">${ic('warn', 22)}</span><span class="k4m-ib">${ic('kebab', 22)}</span><span class="r">2 of ${o.total || 312}</span></div>
<div class="k4m-rd"><div class="k4m-subj" id="${p}subj">${esc(o.subject || 'Weird pop-up on the product page')}<span class="k4m-lb k4m-in">${esc(o.label || 'Inbox')} ×</span>${(o.tags || ['Support']).map(t => `<span class="k4m-lb">${esc(t)}</span>`).join('')}</div>
 <div class="k4m-sndr">${avatar(f.name, 'k4m-av', o.color || '#B4235A', f.name[0])}<div class="k4m-who"><b>${esc(f.name)}</b> <span>&lt;${esc(f.email)}&gt;</span><div>to ${esc(o.to || 'support')} ▾</div></div>
  <div class="k4m-when">${esc(o.time || '9:12 AM')}${o.ago ? ` (${esc(o.ago)})` : ''}${ic('star', 22)}${ic('reply', 22)}${ic('kebab', 22)}</div></div>
 <div class="k4m-txt" id="${p}msg">${body.map(t => `<p>${t}</p>`).join('')}</div>
 <div class="k4m-rep" id="${p}reply"><span>${ic('reply', 20)}Reply</span><span>${ic('forward', 20)}Forward</span></div></div>`;
    return mailShell(p, Object.assign({ inbox: 3 }, o), pane);
  }

  /* ---------------- iOS ----------------
     phoneNotif: an iOS notification (lock screen or banner), 377 wide. o: { app, icon (logo option or html), title, body, time ('now'), solid }
     ids: p+'nt' */
  function phoneNotif(p, o = {}) {
    const icn = typeof o.icon === 'string' ? o.icon : logo(p + 'ni', o.icon || 2, { size: 32, mark: true });
    return `<div class="k4 k4-notif${o.solid ? ' solid' : ''}" id="${p}nt"><span class="k4n-ic">${icn}</span><div class="k4n-tx">
<div class="k4n-h"><b>${esc(o.app || 'Keystack Admin')}</b><span>${esc(o.time || 'now')}</span></div>
${o.title ? `<div class="k4n-t">${esc(o.title)}</div>` : ''}<div class="k4n-b">${esc(o.body || '')}</div></div></div>`;
  }
  /* lockScreen: the screen of an iPhone (393 x 852). o: { time ('2:14'), date ('Friday 27 November'), notifs [phoneNotif opts], wall }
     ids: p+'lock' · p+'nt'+i each notification (built with prefix p+'n'+i) */
  function lockScreen(p, o = {}) {
    const wall = o.wall || 'radial-gradient(ellipse at 30% 20%,#3A4C8C 0,transparent 55%),radial-gradient(ellipse at 80% 70%,#5B2E6E 0,transparent 60%),linear-gradient(160deg,#1A2346,#0B0D1C 70%)';
    const ns = (o.notifs || []).map((n, i) => `<div id="${p}nt${i}">${phoneNotif(p + 'n' + i, n)}</div>`).join('');
    return `<div class="k4i-lock" id="${p}lock" style="background:${wall}"><div class="k4i-date">${esc(o.date || 'Friday 27 November')}</div><div class="k4i-time">${esc(o.time || '2:14')}</div>
<div class="k4i-stack">${ns}</div><div class="k4i-btns"><i>${ic('flash', 24)}</i><i>${ic('camera', 24)}</i></div><i class="k4i-home"></i></div>`;
  }
  /* iphone: iPhone 15 Pro frame, 433 x 892 (the same drawing as slate's SL.iphone, without slate's CSS). o: { screen (html), time, ink }
     ids: p+'iph' · p+'scr' */
  function iphone(p, o = {}) {
    const PW = 433, PH = 892, ink = o.ink === 'dark' ? '#000' : '#fff', u = p + 'ipt';
    const btn = `<rect x="-3.5" y="150" width="5" height="34" rx="2"/><rect x="-3.5" y="214" width="5" height="62" rx="2"/><rect x="-3.5" y="290" width="5" height="62" rx="2"/><rect x="${PW - 1.5}" y="238" width="5" height="96" rx="2"/>`;
    const frame = `<svg class="frm" width="${PW + 8}" height="${PH}" viewBox="-4 0 ${PW + 8} ${PH}"><defs><linearGradient id="${u}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#C9C6BF"/><stop offset=".35" stop-color="#8E8B85"/><stop offset=".65" stop-color="#B3AFA8"/><stop offset="1" stop-color="#77746F"/></linearGradient></defs>` +
      `<g fill="url(#${u})">${btn}</g><rect x="0" y="0" width="${PW}" height="${PH}" rx="72" fill="url(#${u})"/><rect x="3" y="3" width="${PW - 6}" height="${PH - 6}" rx="69" fill="#0A0A0A"/></svg>`;
    const sbar = `<svg class="sbar" viewBox="0 0 393 54" width="393" height="54"><text x="64" y="36" text-anchor="middle" fill="${ink}" style="font:600 17px Inter">${esc(o.time || '')}</text>` +
      `<g fill="${ink}"><rect x="291" y="27.5" width="3.2" height="5" rx=".8"/><rect x="296" y="25" width="3.2" height="7.5" rx=".8"/><rect x="301" y="22.5" width="3.2" height="10" rx=".8"/><rect x="306" y="20" width="3.2" height="12.5" rx=".8"/>` +
      `<path d="M323.5 32.4 320.6 29.4a4.2 4.2 0 0 1 5.8 0zM317.8 26.7l1.7 1.7a5.6 5.6 0 0 1 8 0l1.7-1.7a8 8 0 0 0-11.4 0zM315 23.9l1.6 1.7a9.6 9.6 0 0 1 13.8 0l1.6-1.7a12 12 0 0 0-17 0z"/>` +
      `<rect x="338" y="20.5" width="25" height="12" rx="3.6" fill="none" stroke="${ink}" stroke-opacity=".4" stroke-width="1.1"/><rect x="340" y="22.5" width="21" height="8" rx="2"/><path d="M364.6 24.4v4.2a2.2 2.2 0 0 0 0-4.2z" opacity=".45"/></g></svg>`;
    return `<div class="k4 k4-iph" id="${p}iph">${frame}<div class="scr" id="${p}scr">${o.screen || ''}${sbar}<i class="isl"></i></div></div>`;
  }

  /* ---------------- macOS Terminal and psql ----------------
     term. o: { w (900), h (420), title, lines [string | {html}] }  (strings are escaped; {html} is trusted markup)
     ids: p+'term' · p+'l'+i each line (hide with KX4.show to reveal line by line) */
  function term(p, o = {}) {
    const ls = (o.lines || []).map((l, i) => `<div id="${p}l${i}">${typeof l === 'object' ? l.html : (esc(l) || '&nbsp;')}</div>`).join('');
    return `<div class="k4 k4-term" id="${p}term" style="width:${o.w || 900}px;height:${o.h || 420}px"><div class="k4t-tb"><span class="k4c-lights"><i></i><i></i><i></i></span><span class="k4t-tt">${esc(o.title || 'keystack — psql — 120×30')}</span></div><div class="k4t-bd">${ls}</div></div>`;
  }
  /* psql: a psql session in that terminal. o: { db ('keystack'), sql (the query text, e.g. CODE['attack-orders.sql'].join('\n')),
     out (psql's output lines, e.g. CODE['attack-orders.txt']), w, h (default: fits every line) }. Lines: prompt+SQL first, then
     the output, one id each (p+'l'+i). Line height 25.5 px, so h = 84 + 25.5 x lines. */
  const SQLKW = /\b(SELECT|FROM|WHERE|AND|OR|ILIKE|LIKE|INSERT|INTO|VALUES|UPDATE|SET|DELETE|ORDER BY|LIMIT)\b/g;
  const hlSql = s => esc(s).replace(/(&#39;.*?&#39;|&#39;[^&]*$)/g, '<span class="k4q-s">$1</span>').replace(SQLKW, '<span class="k4q-k">$1</span>').replace(/(--.*)$/, '<span class="k4q-c">$1</span>');
  function psql(p, o = {}) {
    const db = o.db || 'keystack';
    const sql = (o.sql || '').split('\n').map((l, i) => ({ html: `<span class="k4q-p">${db}${i ? '-' : '='}#</span> ${hlSql(l.trim())}` }));
    const out = (o.out || []).map(l => esc(l) || '&nbsp;');
    const lines = sql.concat(out.map(h => ({ html: h })));
    return term(p, Object.assign({ title: `${db} — psql — 120×30`, h: Math.ceil(84 + lines.length * 25.5) }, o, { lines }));
  }

  /* a mouse pointer (macOS arrow). ids: p+'cur' (absolute; place with KX4.move) */
  const cursor = p => `<svg class="k4-cur" id="${p}cur" width="26" height="34" viewBox="0 0 26 34"><path d="M2 2v26l7-6.5 4.6 10 4.3-2-4.5-9.8H23z" fill="#fff" stroke="#111" stroke-width="2" stroke-linejoin="round"/></svg>`;

  /* ---------------- animation helpers (pure: same inputs, same frame) ---------------- */
  const cl = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
  const seg = (t, a, b) => cl((t - a) / (b - a));
  const ez = x => { x = cl(x); return x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; };
  const eo = x => 1 - Math.pow(1 - cl(x), 3);
  const bk = x => { x = cl(x); const c = 1.7; return 1 + (c + 1) * Math.pow(x - 1, 3) + c * Math.pow(x - 1, 2); };
  /* the first round(k * length) characters of s (k 0..1) */
  const typed = (s, k) => { const a = [...s]; return a.slice(0, Math.round(a.length * cl(k))).join(''); };
  /* write typed text into a field's text span; mask: password dots. Empty and ph given: shows the placeholder. */
  function type(el, s, k, o = {}) {
    if (!el) return; const t = typed(s, k);
    if (!t && o.ph) { el.innerHTML = `<span class="ph">${esc(o.ph)}</span>`; return; }
    el.innerHTML = o.mask ? `<span class="dot">${'•'.repeat([...t].length)}</span>` : esc(t);
  }
  /* caret visibility: on while typing, else blinking at ~1 Hz from t (deterministic) */
  const caret = (el, t, on = true) => { if (el) el.style.opacity = on && Math.floor(t * 2.1) % 2 === 0 ? 1 : 0; };
  const press = (el, on) => el && el.classList.toggle('dn', !!on);
  /* what counts as a button for a cursor click (glide.js presses it): the kit's buttons, and any slide markup with class
     gl-btn or a data-btn attribute (give every hand-built button one of them) */
  const BTN = '.gl-btn,[data-btn],.k4g-btn,.k4s-post,.k4s-atc,.k4a-ok,.k4c-btn,.k4c-new,.k4m-comp,.k4d-xbtn';
  /* fade + rise in over k (0..1); dy: start offset in px */
  const show = (el, k, dy = 14) => { if (!el) return; const q = eo(k); el.style.opacity = q.toFixed(3); el.style.transform = `translateY(${(dy * (1 - q)).toFixed(1)}px)`; };
  /* place an absolute element (the cursor) between two points with an ease */
  const move = (el, a, b, k) => { if (!el) return; const q = ez(k); el.style.transform = `translate(${(a[0] + (b[0] - a[0]) * q).toFixed(1)}px,${(a[1] + (b[1] - a[1]) * q).toFixed(1)}px)`; };
  /* scroll a page inside chromeWin's body: y px down */
  const scrollTo = (el, y) => { if (el) el.style.transform = `translateY(${(-y).toFixed(1)}px)`; };

  window.GL = window.KX4 = { logo, chromeWin, alertDialog, shopPage, signIn, adminActivity, activityTable, kpi, ratingTile, rateState, card, areaChart, ordersCard, productsCard, mailInbox, mailMessage, phoneNotif, lockScreen, iphone, term, psql, cursor,
    avatar, avatarSrc: avSrc, keyboard, broken, ic, esc, BRAND, cl, seg, ez, eo, bk, typed, type, caret, press, BTN, show, move, scrollTo };
})();
