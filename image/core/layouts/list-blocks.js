/* Variant 1 of the reference set: a big count, then one generous card per item with
   labelled field rows and an optional inset note, closed by a callout. */
defineLayout({
  name: 'list-blocks',
  families: {
    portrait:        { capacity: 3, sub: true,  fields: true,  note: true },
    'portrait-tall': { capacity: 4, sub: true,  fields: true,  note: true },
    square:          { capacity: 3, sub: true,  fields: false, note: false },
    landscape:       { capacity: 3, sub: true,  fields: true,  note: false, cols: 3, stackLabels: true },
  },
  fit: { scales: [1, 0.95, 0.9, 0.85, 0.8], degrade: ['dropSub', 'tighten', 'trim'] },

  html(spec, ctx) {
    const H = window.LH, cfg = ctx.cfg;
    const card = (it, i) => {
      /* Tight families drop the label column, but the copy must survive: fall back to the item's own
         body, else the first field's value — the line the item is actually about. */
      const keys = Object.keys(it.fields || {});
      const fields = cfg.fields && keys.length
        ? keys.map((k, n) =>
            '<div class="row' + (cfg.stackLabels ? ' stacked' : '') + '">'
            + '<div class="lbl' + (n ? ' ok' : '') + '">' + H.esc(k) + '</div>'
            + '<div class="d">' + H.rich(it.fields[k]) + '</div></div>').join('')
        : (() => {
            const body = it.body || (keys.length ? it.fields[keys[0]] : '');
            return body ? '<div class="d">' + H.rich(body) + '</div>' : '';
          })();
      const note = cfg.note && it.note
        ? '<div class="note">' + H.tile({ icon: it.note.icon, title: '' }, ctx, true)
          + '<div class="d">' + H.rich(it.note.text) + '</div></div>' : '';
      /* the ghost number needs room beside the title; three-up columns do not have it */
      const ghost = (cfg.cols || 1) >= 3 ? '' : '<div class="ghost">' + H.pad2(i + 1) + '</div>';
      return '<div class="card" data-trim>' + ghost
        + '<div style="display:flex;gap:calc(20px * var(--fit));align-items:flex-start">'
        + H.tile(it, ctx)
        + '<div style="display:flex;flex-direction:column;gap:calc(12px * var(--fit));min-width:0;flex:1">'
        + '<div style="display:flex;align-items:baseline;gap:calc(12px * var(--fit));flex-wrap:wrap">'
        + '<div class="t">' + H.esc(it.title) + '</div>'
        + (cfg.sub && it.sub ? '<div class="sub">' + H.esc(it.sub) + '</div>' : '') + '</div>'
        + fields + note + '</div></div></div>';
    };
    const body = cfg.cols
      ? '<div class="grid" style="--cols:' + cfg.cols + '">' + ctx.items.map(card).join('') + '</div>'
      : '<div class="stack">' + ctx.items.map(card).join('') + '</div>';
    return H.head(spec, ctx) + body + H.callout(spec.callout, ctx);
  },
});
