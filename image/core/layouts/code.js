/* A snippet that is the point of the post. Highlighting is declared in the spec, never guessed,
   so a render stays deterministic and the emphasis is the author's.
   The window itself is LH.codeBlock, shared with `bento` so a code block looks the same wherever
   it appears. */
defineLayout({
  name: 'code',
  families: {
    portrait: { lines: 16, capacity: 4 }, 'portrait-tall': { lines: 24, capacity: 5 },
    square: { lines: 12, capacity: 3 }, landscape: { lines: 14, capacity: 3 },
  },
  fit: { scales: [1, 0.92, 0.85, 0.78, 0.72, 0.66], degrade: ['tighten'] },
  html(spec, ctx) {
    const H = window.LH;
    /* An optional row of supporting points under the snippet. A config or a three-line handler does
       not fill a 4:5 card on its own — the window floats in the middle with a third of the frame
       empty — and the lines worth saying about a snippet are exactly the ones a reader cannot infer
       from it. Uses the shared checks() helper, so an item may carry `kind: 'good' | 'bad'`. */
    const sup = (ctx.items || []).map(it =>
      it && typeof it === 'object' ? { text: it.title || it.body || '', kind: it.kind } : it);
    return H.head(spec, ctx, { showCount: false, hero: true })
      + H.codeBlock(spec.code, ctx.cfg.lines)
      + (sup.length ? '<div class="card">' + H.checks(sup, ctx) + '</div>' : '')
      + H.callout(spec.callout, ctx);
  },
});
