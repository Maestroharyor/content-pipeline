/* Variant 2 of the reference set: the headline, a still of the console that proves the claim,
   then compact one-line cards. The hero is the screenshot — the list supports it. */
defineLayout({
  name: 'console-hero',
  families: {
    portrait:        { capacity: 3, sub: true,  rows: 4, note: true,  rail: false },
    'portrait-tall': { capacity: 4, sub: true,  rows: 5, note: true,  rail: false },
    square:          { capacity: 2, sub: true,  rows: 3, note: false, rail: false, bars: false },
    landscape:       { capacity: 3, sub: false, rows: 4, note: false, split: true },
  },
  fit: { scales: [1, 0.94, 0.88, 0.82, 0.78], degrade: ['dropSub', 'tighten', 'trim'] },

  html(spec, ctx) {
    const H = window.LH, cfg = ctx.cfg;
    /* Tight families show fewer rows and drop the left rail — a 210px rail eats a square card. */
    const con = spec.console
      ? window.consoleMock(Object.assign({}, spec.console, {
          rows: (spec.console.rows || []).slice(0, cfg.rows),
          nav: cfg.rail === false ? null : spec.console.nav,
          bars: cfg.bars === false ? null : spec.console.bars,
        }), ctx)
      : '';

    const card = (it, i) => {
      const keys = Object.keys(it.fields || {});
      const body = it.body || (keys.length ? it.fields[keys[0]] : '');
      const note = cfg.note && it.note
        ? '<div class="note">' + H.tile({ icon: it.note.icon, title: '' }, ctx, true)
          + '<div class="d">' + H.rich(it.note.text) + '</div></div>' : '';
      return '<div class="card" data-trim>'
        + '<div style="display:flex;gap:calc(18px * var(--fit));align-items:flex-start">'
        + '<div class="idx">' + H.pad2(i + 1) + '</div>' + H.tile(it, ctx)
        + '<div style="display:flex;flex-direction:column;gap:calc(10px * var(--fit));min-width:0;flex:1">'
        + '<div style="display:flex;align-items:baseline;gap:calc(12px * var(--fit));flex-wrap:wrap">'
        + '<div class="t sm">' + H.esc(it.title) + '</div>'
        + (cfg.sub && it.sub ? '<div class="sub">' + H.esc(it.sub) + '</div>' : '') + '</div>'
        + (body ? '<div class="d">' + H.rich(body) + '</div>' : '') + note
        + '</div></div></div>';
    };

    const list = '<div class="stack">' + ctx.items.map(card).join('') + '</div>';
    if (cfg.split) {
      // landscape: the console sits beside the list rather than above it
      return H.head(spec, ctx, { showCount: false, hero: true })
        + '<div style="display:grid;grid-template-columns:1.15fr 1fr;gap:calc(var(--gap) * var(--fit));align-items:start">'
        + '<div style="padding-top:calc(14px * var(--fit))">' + con + '</div>' + list + '</div>'
        + H.callout(spec.callout, ctx);
    }
    return H.head(spec, ctx, { showCount: false, hero: true })
      + '<div style="padding:calc(14px * var(--fit)) 0 calc(4px * var(--fit))">' + con + '</div>'
      + list + H.callout(spec.callout, ctx);
  },
});
