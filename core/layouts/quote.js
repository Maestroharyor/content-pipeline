/* A pulled quote with its attribution. The quote mark is type, not an image, so it scales with the fit. */
defineLayout({
  name: 'quote',
  families: { portrait: {}, 'portrait-tall': {}, square: {}, landscape: {} },
  fit: { scales: [1, 0.94, 0.88, 0.8, 0.72], degrade: [] },
  html(spec, ctx) {
    const H = window.LH;
    const q = spec.quote || spec.headline;
    const a = spec.attribution || {};
    /* `quote` builds its own markup rather than routing through LH.head, so the shared eyebrow added
       for series markers never reached it: the one quote card in a numbered set lost its label while
       the other four kept it. Drawn above the quote mark, in the same treatment head() uses. */
    const eb = spec.eyebrow
      ? '<div class="eyebrow" style="margin-bottom:calc(4px * var(--fit))">' + H.esc(spec.eyebrow) + '</div>' : '';
    return '<div class="card" style="flex:1;display:flex;flex-direction:column;justify-content:center;gap:calc(26px * var(--fit))">'
      + eb
      + '<div style="font-family:var(--f-display);font-weight:900;font-size:calc(120px * var(--fit));'
      + 'line-height:.5;color:var(--c-brand);opacity:.22;height:calc(52px * var(--fit))">&ldquo;</div>'
      /* Set as large as the card allows, not at body size. At 1.05 a short quote sat in the middle of
         a mostly empty card — the pulled quote IS the design here, the same as the sentence is on
         `statement`, which sets 1.75. A long quote simply walks down the fit ladder instead, which is
         what the ladder is for. */
      + '<div class="h1" style="font-size:calc(var(--h-size) * 1.34 * var(--hfit,var(--fit)));font-weight:700">' + H.rich(q) + '</div>'
      + (a.name ? '<div style="display:flex;align-items:center;gap:calc(14px * var(--fit))">'
          + (a.icon ? H.tile({ icon: a.icon, title: a.name }, ctx, true) : '')
          + '<div><div class="t sm" style="font-size:calc(24px * var(--ts) * var(--fit))">' + H.esc(a.name) + '</div>'
          + (a.role ? '<div class="sub">' + H.esc(a.role) + '</div>' : '') + '</div></div>' : '')
      + '</div>' + H.callout(spec.callout, ctx);
  },
});
