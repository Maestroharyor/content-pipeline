/* The cheat sheet: a dense grid of marks, each with a name and a line or two of fragment copy.

   This is the shape the audience's own feed is built on — "12 API Design Best Practices",
   "20 Tailwind Classes", "Python Libraries for Data Analysis" — and the pipeline had no equivalent.
   Every other list layout here tops out at 3 to 6 generous rows, which is a slide. Twelve cells that
   each say one thing is a reference, and a reference is the thing people save.

   The copy has to be written for it: fragments, not sentences. "Cursor: real-time, big datasets."
   A cell is one line at 4:5 and the fit gate will not invent room for prose. */
defineLayout({
  name: 'sheet',
  families: {
    portrait:        { capacity: 12, cols: 3, sub: true,  bullets: 3 },
    'portrait-tall': { capacity: 15, cols: 3, sub: true,  bullets: 3 },
    square:          { capacity: 9,  cols: 3, sub: false, bullets: 2 },
    landscape:       { capacity: 12, cols: 4, sub: false, bullets: 1 },
  },
  /* The column count follows the item count. Six cells across three columns is two short rows and a
     band of empty paper; the same six in two columns is three rows that fill the frame with wider
     cells and fewer broken lines. The family's `cols` is the ceiling, not a fixed grid. */
  colsFor(n, max) { return Math.min(max, n <= 4 ? 2 : n <= 6 ? 2 : n <= 8 ? 2 : 3); },
  fit: { scales: [1, 0.95, 0.9, 0.85, 0.8], degrade: ['dropSub', 'tighten', 'trim'], iconMax: 3 },

  html(spec, ctx) {
    const H = window.LH, cfg = ctx.cfg;

    const cell = (it, i) => {
      /* A cell takes bullets, or a body, or the first field — whichever the spec gave it. */
      const keys = Object.keys(it.fields || {});
      const lines = (it.bullets && it.bullets.length ? it.bullets
        : [it.body || (keys.length ? it.fields[keys[0]] : '')]).filter(Boolean).slice(0, cfg.bullets);
      const body = lines.length
        ? '<ul class="pts">' + lines.map(l => '<li>' + H.rich(l) + '</li>').join('') + '</ul>' : '';
      return '<div class="cell" data-trim>'
        + '<div class="ch">' + H.tile(it, ctx, true)
        + '<div class="cn"><div class="t sm">' + H.esc(it.title) + '</div>'
        + (cfg.sub && it.sub ? '<div class="sub">' + H.esc(it.sub) + '</div>' : '') + '</div></div>'
        + body + '</div>';
    };

    /* The numbered rail is the count made visible. It only draws when the headline actually claims a
       number, because a numeral beside a headline that mentions none reads as a mistake. */
    const numbered = !!spec.count;
    const cols = this.colsFor(ctx.items.length, cfg.cols);
    return H.head(spec, ctx, { showCount: false })
      + '<div class="sheet' + (numbered ? ' num' : '') + '" style="--cols:' + cols + '">'
      + ctx.items.map(cell).join('') + '</div>'
      + H.callout(spec.callout, ctx);
  },
});
