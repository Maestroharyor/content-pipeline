/* One number, big enough to stop a scroll, with the context that makes it mean something. The number takes the
   style's accent (the headline's <em> colour, picked for contrast on that ground), not the brand colour: the LifeTech
   blue sat at ~2:1 on a dark card and the hero of the card read as the faintest thing on it. */
defineLayout({
  name: 'stat-hero',
  families: {
    portrait: { capacity: 3 }, 'portrait-tall': { capacity: 4 },
    square: { capacity: 2 }, landscape: { capacity: 3, cols: 3 },
  },
  fit: { scales: [1, 0.94, 0.88, 0.8], degrade: ['dropSub', 'tighten', 'trim'] },
  html(spec, ctx) {
    const H = window.LH, s = spec.stat || {};
    const sub = ctx.items.map(it => '<div class="card" data-trim>'
      + '<div class="t sm">' + H.esc(it.title) + '</div>'
      + (it.sub ? '<div class="sub" style="margin-top:calc(6px * var(--fit))">' + H.esc(it.sub) + '</div>' : '')
      + '</div>').join('');
    return H.head(spec, ctx, { showCount: false, hero: true })
      /* the stat card takes the slack: a fixed-height panel left two bands of empty page above and below it */
      + '<div class="card stat-card" style="text-align:center;padding:calc(var(--pad) * 1.6 * var(--fit)) calc(var(--pad) * var(--fit))">'
      + (s.icon ? '<div class="stat-ic">' + H.tile({ icon: s.icon, title: s.value || '' }, ctx) + '</div>' : '')
      + '<div style="font-family:var(--f-display);font-weight:900;color:var(--c-accent);letter-spacing:-.045em;'
      + 'line-height:.9;font-size:calc(var(--h-size) * 2.12 * var(--fit))">' + H.esc(s.value || '') + '</div>'
      + (s.label ? '<div class="d" style="margin-top:calc(14px * var(--fit));font-weight:700;font-size:calc(28px * var(--ts) * var(--fit))">' + H.rich(s.label) + '</div>' : '')
      + (s.note ? '<div class="sub" style="margin-top:calc(8px * var(--fit))">' + H.rich(s.note) + '</div>' : '')
      + '</div>'
      + (sub ? '<div class="grid" style="--cols:' + (ctx.cfg.cols || ctx.items.length || 1) + '">' + sub + '</div>' : '')
      + H.callout(spec.callout, ctx)
      + H.video(spec.video, spec, ctx);
  },
});
