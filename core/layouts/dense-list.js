/* Variant 4 of the reference set: the long list. Numbered pill, icon, title and one tight line each,
   two up, closed by a checklist card. This is the layout that has to shed the most as space tightens. */
defineLayout({
  name: 'dense-list',
  families: {
    portrait:        { capacity: 10, cols: 2, sub: true,  action: true,  acols: 2 },
    'portrait-tall': { capacity: 10, cols: 1, sub: true,  action: true,  acols: 1 },
    square:          { capacity: 6,  cols: 2, sub: true,  action: false },
    landscape:       { capacity: 9,  cols: 3, sub: false, action: false },
  },
  fit: { scales: [1, 0.95, 0.9, 0.85, 0.8, 0.76], degrade: ['dropSub', 'tighten', 'trim'] },

  html(spec, ctx) {
    const H = window.LH, cfg = ctx.cfg;
    const row = (it, i) => {
      const keys = Object.keys(it.fields || {});
      const body = it.body || (keys.length ? it.fields[keys[0]] : '');
      return '<div class="card" data-trim style="display:flex;align-items:center;gap:calc(16px * var(--fit))">'
        + '<div class="pill">' + (i + 1) + '</div>' + H.tile(it, ctx, true)
        + '<div style="display:flex;flex-direction:column;gap:calc(4px * var(--fit));min-width:0;flex:1">'
        + '<div class="t sm">' + H.esc(it.title) + '</div>'
        + (cfg.sub && body ? '<div class="sub" style="font-weight:500">' + H.rich(body) + '</div>' : '')
        + '</div></div>';
    };
    const action = cfg.action && spec.action
      ? '<div class="card">'
        + '<div style="display:flex;align-items:center;gap:calc(14px * var(--fit));margin-bottom:calc(14px * var(--fit))">'
        + '<div class="tile sm soft">' + (ctx.icon('ui:bulb') || '') + '</div>'
        + '<div class="t sm">' + H.esc(spec.action.title) + '</div></div>'
        + H.checks(spec.action.items || [], ctx, cfg.acols) + '</div>'
      : '';
    return H.head(spec, ctx)
      + '<div class="grid" style="--cols:' + cfg.cols + '">' + ctx.items.map(row).join('') + '</div>'
      + action + H.callout(spec.callout, ctx);
  },
});
