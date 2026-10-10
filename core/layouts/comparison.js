/* This versus that. Two columns that must stay visually equal, so neither side wins by layout alone. */
defineLayout({
  name: 'comparison',
  /* The two prose columns are the argument; the feature table is what the reader actually counts.
     A headline reading "6 differences" is a promise about the table's rows, not about spec.items —
     which this layout never draws at all. */
  counts: 'compare.table.rows',
  families: {
    portrait: { capacity: 8, cols: 2 }, 'portrait-tall': { capacity: 10, cols: 2 },
    square: { capacity: 5, cols: 2 }, landscape: { capacity: 6, cols: 2 },
  },
  fit: { scales: [1, 0.94, 0.88, 0.82, 0.76], degrade: ['dropSub', 'tighten', 'trim'] },
  html(spec, ctx) {
    const H = window.LH, c = spec.compare || {};
    const side = (s, bad) => '<div class="card' + (s.invert ? ' invert' : '') + '" style="display:flex;flex-direction:column;gap:calc(14px * var(--fit))">'
      + '<div style="display:flex;align-items:center;gap:calc(12px * var(--fit))">'
      + (s.icon ? H.tile({ icon: s.icon, title: s.title }, ctx, true) : '')
      + '<div class="t sm">' + H.esc(s.title) + '</div></div>'
      + (s.sub ? '<div class="sub">' + H.esc(s.sub) + '</div>' : '')
      /* The rows stack from the top. `space-between` was spreading three short items across a card
         sized for eight, which put 150px holes between consecutive bullets — a list that has come
         apart reads worse than a card with room at the bottom. */
      + '<div style="flex:1;display:flex;flex-direction:column;gap:calc(14px * var(--fit))">'
      + (s.items || []).map(t => {
          /* An item may carry its own verdict: `{ text, kind: 'good' | 'bad' }`, exactly as the
             shared checks() helper takes it. Without this every bullet on a side got the same tick,
             so "Heavy on memory" was presented as a point in Warp's favour. `leftIsBad` still marks
             a whole column, and an item's own kind wins over it.
             The red is the shared --c-bad, not the amber warning colour: a cross means "no", and it
             must not be a different colour on a different card. */
          const o = (t && typeof t === 'object') ? t : { text: t };
          const no = o.kind ? o.kind === 'bad' : bad;
          return '<div class="check"><i' + (no ? ' style="background:var(--c-bad,var(--c-warnDot))"' : '') + '>'
            + (ctx.icon(no ? 'ui:x' : 'ui:check') || '') + '</i>'
            + '<div class="d">' + H.rich(o.text) + '</div></div>';
        }).join('')
      + '</div></div>';
    /* The feature table: one row per attribute, a tick or a cross under each side. Two columns of
       prose make the reader hold both lists in their head to compare them; a table does the comparing
       on the page. Optional, because not every comparison has attributes that line up. */
    const table = H.ftable(c.table, (c.left || {}).title, (c.right || {}).title, ctx);
    return H.head(spec, ctx, { showCount: false })
      /* The pair sits at its content height. Stretching it made each card as tall as the card could
         possibly be, so a three-bullet comparison had a third of each column empty; `#body` already
         distributes the slack with space-between, which spreads it across four gaps instead of
         collecting it into one hole. `flex:none`, never `1 1`: a box that may shrink hides its own
         overflow from the fit gate. */
      + '<div class="grid" style="--cols:2;flex:none">'
      + side(c.left || {}, !!c.leftIsBad) + side(c.right || {}, false) + '</div>'
      + table
      + H.callout(spec.callout, ctx)
      + H.video(spec.video, spec, ctx);
  },
});
