/* Single source of geometry, chosen by the ?ratio= URL parameter (or PROJECT.ratios[0]).
   Ratios collapse into four families; a layout declares what it does per family, never per ratio.
   Writes CSS custom properties on #stage (base.css positions everything from them) and exposes window.CANVAS. */
(function () {
  const RATIOS = {
    '4:5':  { w: 1080, h: 1350, family: 'portrait' },
    '1:1':  { w: 1080, h: 1080, family: 'square' },
    '9:16': { w: 1080, h: 1920, family: 'portrait-tall' },
    '16:9': { w: 1920, h: 1080, family: 'landscape' },
  };
  /* Per-family chrome and content geometry. gx = side gutter; hdr/ftr = band heights;
     ts = body type scale (the one knob that makes a landscape card read like a portrait one). */
  /* ts scales the CONTENT. tsc scales the header and footer, and is deliberately separate: the two
     bands are a fixed height, so letting body type growth reach them wraps the footer tagline onto a
     second line and pushes it through the safe area. */
  /* hdr carries the slim topic lockup, not a band — see core/chrome.js. It was 150/162/138/118 when
     the header was our full name-and-tagline band; dropping it hands roughly 50px per card back to
     the content, which is where the density has to come from. ftr is unchanged: the footer still
     carries all three handles at full size. */
  const FAMILY = {
    portrait:        { gx: 60, hdr: 96,  ftr: 116, gap: 22, pad: 30, ts: 1.16, tsc: 1.00, hSize: 76, kSize: 29 },
    'portrait-tall': { gx: 60, hdr: 104, ftr: 128, gap: 26, pad: 34, ts: 1.12, tsc: 1.08, hSize: 70, kSize: 28 },
    square:          { gx: 56, hdr: 90,  ftr: 108, gap: 18, pad: 26, ts: 0.98, tsc: 0.94, hSize: 56, kSize: 23 },
    landscape:       { gx: 72, hdr: 84,  ftr: 96,  gap: 18, pad: 24, ts: 0.88, tsc: 0.86, hSize: 52, kSize: 22 },
  };

  const q = new URLSearchParams(location.search);
  const P = window.PROJECT || {};
  const ratio = q.get('ratio') || (P.ratios && P.ratios[0]) || '4:5';
  const r = RATIOS[ratio];
  if (!r) throw new Error('unknown ratio ' + ratio + ' (' + Object.keys(RATIOS).join(' | ') + ')');

  const C = window.CANVAS = Object.assign({ ratio }, r, FAMILY[r.family]);
  Object.assign(C, (P.canvas || {})[r.family] || {});   // per-project geometry override, by family

  // content box = everything between the two brand bands, inset by the gutter
  C.cx = C.gx;
  C.cy = C.hdr;
  C.cw = C.w - C.gx * 2;
  C.ch = C.h - C.hdr - C.ftr;
  // nothing may render outside this
  C.safeT = 24;
  C.safe = { l: C.gx - 4, r: C.w - C.gx + 4, t: C.safeT, b: C.h - C.safeT };

  const stage = document.getElementById('stage');
  /* safe-t is published rather than left as a constant in two places. The header sits inside the
     safe area, not inside the band, so the band height and the top inset have to agree — they did
     not, and a 54px topic tile centred in a 96px band started 3px above the line. */
  const px = { sw: C.w, sh: C.h, gx: C.gx, hdr: C.hdr, ftr: C.ftr, gap: C.gap, pad: C.pad,
    cx: C.cx, cy: C.cy, cw: C.cw, ch: C.ch, 'h-size': C.hSize, 'k-size': C.kSize, 'safe-t': C.safeT };
  for (const k in px) stage.style.setProperty('--' + k, px[k] + 'px');
  /* idea.ts multiplies the body type for one image: a card with little to say sets it larger rather than
     leaving short lines in tall, empty notes. Bounded so a typo cannot blow the layout up; the fit pass
     still shrinks it if the copy does not fit at that size. */
  const its = Math.min(1.6, Math.max(0.8, Number((window.IDEA || {}).ts) || 1));
  stage.style.setProperty('--ts', String(C.ts * its));
  stage.style.setProperty('--tsc', String(C.tsc));
  stage.style.setProperty('--fit', '1');            // set by core/fit.js
  stage.classList.add('family-' + C.family, 'ratio-' + ratio.replace(':', '-'));
  /* the ground/style/deco classes are added by core/style.js, which runs after brand.js */
})();
