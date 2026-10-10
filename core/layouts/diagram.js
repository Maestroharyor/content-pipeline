/* Boxes and arrows, laid out as a flow row (or column when the family is narrow).
   Deliberately simple: a social card has room for one relationship, not an architecture. */
defineLayout({
  name: 'diagram',
  families: {
    portrait: { capacity: 4, dir: 'col' }, 'portrait-tall': { capacity: 5, dir: 'col' },
    square: { capacity: 3, dir: 'col' }, landscape: { capacity: 4, dir: 'row' },
  },
  fit: { scales: [1, 0.94, 0.88, 0.82], degrade: ['dropSub', 'tighten', 'trim'] },
  html(spec, ctx) {
    const H = window.LH, dir = ctx.cfg.dir;
    const arrow = '<div class="arrow' + (dir === 'col' ? ' down' : '') + '">' + (ctx.icon('ui:arrow-right') || '') + '</div>';
    const node = it => '<div class="card node" data-trim>'
      + H.tile(it, ctx)
      + '<div class="t sm">' + H.esc(it.title) + '</div>'
      + (it.sub ? '<div class="sub">' + H.esc(it.sub) + '</div>' : '')
      + (it.body ? '<div class="d">' + H.rich(it.body) + '</div>' : '')
      + '</div>';
    const flow = ctx.items.map(node).join(arrow);
    return H.head(spec, ctx, { showCount: false })
      + '<div class="flow ' + dir + '">' + flow + '</div>'
      + H.callout(spec.callout, ctx);
  },
});
