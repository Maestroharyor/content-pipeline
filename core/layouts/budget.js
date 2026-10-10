/* The context budget as one card: headline, LH.budget with every segment lit, and the callout. Built for
   the ai-context-window single that explains a context window without a swipe; the carousel draws the
   same bar a step at a time. Reads spec.budget (see _shared.js); without one it lights every segment,
   which is also what the gallery fixture exercises. */
defineLayout({
  name: 'budget',
  families: {
    portrait: { capacity: 3 }, 'portrait-tall': { capacity: 4 },
    square: { capacity: 2 }, landscape: { capacity: 2 },
  },
  fit: { scales: [1, 0.94, 0.88, 0.82, 0.76], degrade: ['dropSub', 'tighten', 'trim'] },
  html(spec, ctx) {
    const H = window.LH;
    return '<div style="flex:1;display:flex;flex-direction:column;justify-content:center;gap:calc(30px * var(--fit))">'
      + H.head(spec, ctx, { showCount: false })
      + H.budget(spec.budget || { lit: 'all' })
      + H.callout(spec.callout, ctx) + H.video(spec.video, spec, ctx) + '</div>';
  },
});
