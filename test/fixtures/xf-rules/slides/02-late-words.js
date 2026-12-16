/* bad: its only words fade in 0.5 s after the slide starts, so the push lands on an empty ground (XFBLANK); its card lands
   with an amber flash, brighter mid-entrance than at rest (FLASH); a text-free bar runs under the pip's face box (VIEWPIP) */
defineSlide({ slug: '02-late-words', dur: 2, data: {}, html: (d, c) => `<div style="position:absolute;inset:0;background:#10141C;font:600 48px/1.3 sans-serif;color:#fff">
<div id="${c.p}w" style="position:absolute;left:200px;top:400px;opacity:0">Late words</div>
<div id="${c.p}card" style="position:absolute;left:200px;top:600px;width:600px;height:160px;background:#121A29"></div>
<div id="${c.p}bar" style="position:absolute;left:1500px;top:900px;width:380px;height:80px;background:#C2410C"></div>
<div id="${c.p}sg" style="position:absolute;left:1000px;top:600px;width:600px;height:110px"><div class="tr-sg" style="position:absolute;inset:0;display:flex;align-items:center;justify-content:center;gap:18px;padding:16px 30px;font:700 40px/1.18 Inter,sans-serif;color:#fff;background:#121A29"><i class="ic"><svg viewBox="0 0 24 24" style="width:1.2em;height:1.2em"><circle cx="12" cy="12" r="9" fill="none" stroke="#fff"/></svg></i><div class="sx">Well, partly</div></div></div></div>`,
  frame: (u, c) => { const e = document.getElementById(c.p + 'w'); if (e) e.style.opacity = (c.local != null ? c.local : u * 2) >= .5 ? '1' : '0';
    const k = document.getElementById(c.p + 'card'); if (k) k.style.boxShadow = u > .3 && u < .6 ? 'inset 0 0 0 2000px rgba(255,159,28,.55)' : ''; } });
