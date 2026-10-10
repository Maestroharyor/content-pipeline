/* An ordered procedure. The number column is the spine: it stays aligned however long a step runs. */
defineLayout({
  name: 'steps',
  families: {
    portrait: { capacity: 5, sub: true }, 'portrait-tall': { capacity: 7, sub: true },
    square: { capacity: 4, sub: false }, landscape: { capacity: 4, cols: 4, sub: true },
  },
  fit: { scales: [1, 0.95, 0.9, 0.84, 0.78], degrade: ['dropSub', 'tighten', 'trim'] },
  html(spec, ctx) {
    const H = window.LH, cfg = ctx.cfg;
    const step = (it, i) => {
      const keys = Object.keys(it.fields || {});
      const body = it.body || (keys.length ? it.fields[keys[0]] : '');
      return '<div class="card" data-trim style="display:flex;gap:calc(16px * var(--fit));align-items:flex-start">'
        + '<div class="pill">' + (i + 1) + '</div>'
        + '<div style="display:flex;flex-direction:column;gap:calc(6px * var(--fit));min-width:0;flex:1">'
        + '<div class="t sm">' + H.esc(it.title) + '</div>'
        + (cfg.sub && body ? '<div class="d">' + H.rich(body) + '</div>' : '')
        + '</div></div>';
    };
    const body = cfg.cols
      ? '<div class="grid" style="--cols:' + cfg.cols + '">' + ctx.items.map(step).join('') + '</div>'
      : '<div class="stack">' + ctx.items.map(step).join('') + '</div>';
    return H.head(spec, ctx) + body + H.callout(spec.callout, ctx);
  },
});
