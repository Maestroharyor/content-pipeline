/* The DNS lookup as the video draws it: a headline, the hop diagram (LH.hop) with every query and
   every answer drawn, and a numbered round-trip card under it. The point of the layout is the return
   path: `diagram` is a one-way row of arrow glyphs and cannot show an answer coming back.
   Reads spec.hop (see _shared.js); without one it draws the whole round trip lit, which is also what
   the gallery fixture exercises. Card rows come from spec.items: title on the left, sub on the right. */
defineLayout({
  name: 'hop',
  families: {
    portrait: { capacity: 3 }, 'portrait-tall': { capacity: 4 },
    square: { capacity: 3 }, landscape: { capacity: 3 },
  },
  fit: { scales: [1, 0.94, 0.88, 0.82, 0.76], degrade: ['dropSub', 'tighten', 'trim'] },
  html(spec, ctx) {
    const H = window.LH;
    const rows = ctx.items.map((it, i) => '<div class="row" data-trim style="display:flex;gap:calc(18px * var(--fit));align-items:baseline">'
      + '<div class="t sm" style="color:var(--c-accent);flex:none;min-width:calc(30px * var(--fit))">' + (i + 1) + '</div>'
      + '<div class="t sm" style="flex:none">' + H.esc(it.title) + '</div>'
      + (it.sub ? '<div class="d sub" style="flex:1;text-align:right;font-family:var(--f-mono);color:var(--c-ink2)">' + H.rich(it.sub) + '</div>' : '')
      + '</div>').join('');
    return H.head(spec, ctx, { showCount: false })
      + H.hop(spec.hop || { lit: 'all', active: 4, seen: 6 }, ctx)
      + (rows ? '<div class="card" style="flex:none;display:flex;flex-direction:column;gap:calc(14px * var(--fit))">' + rows + '</div>' : '')
      + H.callout(spec.callout, ctx);
  },
});
