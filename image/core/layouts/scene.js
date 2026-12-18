/* A single built around one picture from the video: headline, the scene (desk, cabinet, chat or the budget
   bar), the character with a line to say, then the supporting lines, an optional comparison table and the
   video card. Made for the ai-context-window singles, where a sentence beside the video's own picture
   carries more than the sentence in a box. Reads spec.scene, spec.cast, items, compare.table, video. */
defineLayout({
  name: 'scene',
  families: {
    portrait: { capacity: 3 }, 'portrait-tall': { capacity: 4 },
    square: { capacity: 2 }, landscape: { capacity: 2 },
  },
  fit: { scales: [1, 0.94, 0.88, 0.82, 0.76, 0.7], degrade: ['dropSub', 'tighten', 'trim'] },
  html(spec, ctx) {
    const H = window.LH, c = spec.compare || {};
    const lines = ctx.items.length ? '<div class="checks">' + ctx.items.map(it => '<div class="check" data-trim><i>'
      + (ctx.icon('ui:check') || '') + '</i><div class="d">' + H.rich(it.title || it.body || '') + '</div></div>').join('') + '</div>' : '';
    return '<div style="flex:1;display:flex;flex-direction:column;justify-content:flex-start;gap:calc(26px * var(--fit))">'
      + H.head(spec, ctx, { showCount: false })
      + H.scene(spec.scene, ctx) + H.cast(spec.cast) + lines
      + H.ftable(c.table, (c.left || {}).title, (c.right || {}).title, ctx)
      + H.callout(spec.callout, ctx) + H.video(spec.video, spec, ctx) + '</div>';
  },
});
