/* The web storage limit map as one card: headline, every row of LH.limits lit, and the callout. Built for
   the where-app-stores-data single that explains "how much can I store?" without a swipe; the carousel
   draws the same map one row at a time. Reads spec.limits (see _shared.js); without one it lights every
   row, which is also what the gallery fixture exercises. */
defineLayout({
  name: 'limits',
  families: {
    portrait: { capacity: 3 }, 'portrait-tall': { capacity: 4 },
    square: { capacity: 2 }, landscape: { capacity: 2 },
  },
  fit: { scales: [1, 0.94, 0.88, 0.82, 0.76], degrade: ['dropSub', 'tighten', 'trim'] },
  html(spec, ctx) {
    const H = window.LH;
    return '<div style="flex:1;display:flex;flex-direction:column;justify-content:center;gap:calc(30px * var(--fit))">'
      + H.head(spec, ctx, { showCount: false })
      + H.limits(spec.limits || { lit: 'all' })
      + H.callout(spec.callout, ctx) + H.video(spec.video, spec, ctx) + '</div>';
  },
});
