/* One claim, made as large as it can be made. No list, no cards — the sentence is the design. */
defineLayout({
  name: 'statement',
  /* Three supports, in every family. The cap was hard-coded in the slice below and declared nowhere,
     so `registry.js` measured the count promise against the full items array: a card reading
     "4 checks" drew three ticks and the gate saw nothing wrong. Declaring it is what makes the
     promise checkable. */
  families: { portrait: { capacity: 3 }, 'portrait-tall': { capacity: 3 },
              square: { capacity: 3 }, landscape: { capacity: 3 } },
  fit: { scales: [1, 0.94, 0.88, 0.82, 0.76, 0.7], degrade: [] },
  html(spec, ctx) {
    const H = window.LH;
    const sup = (ctx.items || [])
      .map(it => '<div class="check"><i>' + (ctx.icon('ui:check') || '') + '</i>'
        + '<div class="d">' + H.rich(it.title || it.body || '') + '</div></div>').join('');
    /* Three slots, spread apart: eyebrow pinned to the top, the claim in the middle, the support at the
       bottom. A centred column left a third of the frame empty above and below the sentence. The first
       slot is emitted even when there is no eyebrow, so the spread is the same with or without one. */
    return '<div style="display:flex;flex-direction:column;justify-content:space-between;gap:calc(28px * var(--fit));flex:1">'
      + '<div>' + (spec.eyebrow ? '<div class="kicker" style="color:var(--c-accent);font-weight:700;text-transform:uppercase;letter-spacing:.08em">' + H.esc(spec.eyebrow) + '</div>' : '') + '</div>'
      + '<div style="display:flex;flex-direction:column;gap:calc(26px * var(--fit))">'
      + '<h1 class="h1" style="font-size:calc(var(--h-size) * 1.58 * var(--hfit,var(--fit)))">' + H.rich(spec.headline) + '</h1>'
      + (spec.kicker ? '<div class="kicker" style="font-size:calc(var(--k-size) * 1.08 * var(--hfit,var(--fit)))">' + H.rich(spec.kicker) + '</div>' : '')
      + (sup ? '<div class="checks lg" style="margin-top:calc(8px * var(--fit))">' + sup + '</div>' : '')
      + '</div><div>' + H.video(spec.video, spec, ctx) + '</div>'
      + '</div>' + H.callout(spec.callout, ctx);
  },
});
