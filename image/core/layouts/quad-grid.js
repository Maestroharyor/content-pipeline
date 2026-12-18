/* Variant 3 of the reference set: four equal cards, the last one inverted and carrying a checklist
   so the grid ends on an action rather than a fourth fact. */
defineLayout({
  name: 'quad-grid',
  families: {
    portrait:        { capacity: 4, cols: 2, sub: true,  action: true },
    'portrait-tall': { capacity: 4, cols: 1, sub: true,  action: true },
    square:          { capacity: 4, cols: 2, sub: false, action: false },
    landscape:       { capacity: 4, cols: 4, sub: false, action: true },
  },
  fit: { scales: [1, 0.95, 0.9, 0.85, 0.8], degrade: ['dropSub', 'tighten'] },

  html(spec, ctx) {
    const H = window.LH, cfg = ctx.cfg;
    const act = cfg.action && spec.action;
    const cards = ctx.items.slice(0, act ? cfg.capacity - 1 : cfg.capacity);

    const card = (it, i) => {
      const keys = Object.keys(it.fields || {});
      const body = it.body || (keys.length ? it.fields[keys[0]] : '');
      const doThis = it.do || (keys.length > 1 ? it.fields[keys[1]] : '');
      const icons = (it.icons || [it.icon]).filter(Boolean)
        .map(ic => H.tile({ icon: ic, title: it.title }, ctx)).join('');
      return '<div class="card" data-trim>'
        + '<div class="idx">' + H.pad2(i + 1) + '</div>'
        + '<div style="display:flex;gap:calc(10px * var(--fit));margin:calc(12px * var(--fit)) 0">' + icons + '</div>'
        + '<div class="t sm">' + H.esc(it.title) + '</div>'
        + (cfg.sub && it.sub ? '<div class="sub" style="margin-top:calc(5px * var(--fit))">' + H.esc(it.sub) + '</div>' : '')
        + (body ? '<div class="d" style="margin-top:calc(13px * var(--fit))">' + H.rich(body) + '</div>' : '')
        + (doThis ? '<div class="d" style="margin-top:calc(13px * var(--fit));color:var(--c-ok);font-weight:700">'
            + H.rich(doThis) + '</div>' : '')
        + '</div>';
    };

    const actionCard = act
      ? '<div class="card invert">'
        + '<div class="idx" style="color:#fff;opacity:.45">' + H.pad2(cfg.capacity) + '</div>'
        + '<div class="t sm" style="margin:calc(12px * var(--fit)) 0 calc(14px * var(--fit))">'
        + H.rich(spec.action.title) + '</div>'
        + H.checks(spec.action.items || [], ctx) + '</div>'
      : '';

    return H.head(spec, ctx)
      + '<div class="grid" style="--cols:' + cfg.cols + '">' + cards.map(card).join('') + actionCard + '</div>'
      + H.callout(spec.callout, ctx);
  },
});
