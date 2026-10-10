/* The periodic table: items in labelled groups, each a card led by a large element tile (item.el: number,
   symbol, group colour or the brand's own colour) carrying the real logo, then the name, a sub and one or two
   fragments. Built for js-runtimes, where the set IS a table (runtimes, package managers, newer tools), and
   for any set whose members fall into two or three named kinds. Group = item.group, in order of appearance;
   spec.groups = { "<name>": "<one-line note>" } adds a note beside a group's label. */
defineLayout({
  name: 'periodic',
  families: {
    portrait:        { capacity: 9,  cols: 3, sub: true,  bullets: 2 },
    'portrait-tall': { capacity: 12, cols: 3, sub: true,  bullets: 3 },
    square:          { capacity: 6,  cols: 3, sub: false, bullets: 1 },
    landscape:       { capacity: 8,  cols: 4, sub: false, bullets: 1 },
  },
  fit: { scales: [1, 0.95, 0.9, 0.85, 0.8], degrade: ['dropSub', 'tighten', 'trim'] },

  html(spec, ctx) {
    const H = window.LH, cfg = ctx.cfg, notes = spec.groups || {};
    const order = [], by = {};
    ctx.items.forEach(it => { const g = it.group || ''; if (!by[g]) { by[g] = []; order.push(g); } by[g].push(it); });
    const card = it => {
      const lines = (it.bullets || []).filter(Boolean).slice(0, cfg.bullets);
      return '<div class="pcard" data-trim>' + H.tile(it, ctx)
        + '<div class="pn"><div class="t">' + H.esc(it.title) + '</div>'
        + (cfg.sub && it.sub ? '<div class="sub">' + H.esc(it.sub) + '</div>' : '') + '</div>'
        + (lines.length ? '<ul class="pts">' + lines.map(l => '<li>' + H.rich(l) + '</li>').join('') + '</ul>' : '')
        + '</div>';
    };
    const group = g => '<div class="pgroup">'
      + (g ? '<div class="plab"><b>' + H.esc(g) + '</b>' + (notes[g] ? '<span>' + H.rich(notes[g]) + '</span>' : '') + '</div>' : '')
      + '<div class="pgrid" style="--cols:' + Math.min(cfg.cols, Math.max(by[g].length, 2)) + '">' + by[g].map(card).join('') + '</div></div>';
    return H.head(spec, ctx, { showCount: false })
      + '<div class="periodic">' + order.map(group).join('') + '</div>'
      + H.callout(spec.callout, ctx);
  },
});
