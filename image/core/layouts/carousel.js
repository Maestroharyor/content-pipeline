/* Carousel slides. One layout, four roles: cover, point, recap and cta. The spec's `role` picks one,
   so an ordered set shares a single definition and stays visually consistent slide to slide. */
defineLayout({
  name: 'carousel',
  families: {
    portrait: { capacity: 4, lines: 12 }, 'portrait-tall': { capacity: 5, lines: 18 },
    square: { capacity: 3, lines: 9 }, landscape: { capacity: 4, cols: 2, lines: 9 },
  },
  fit: { scales: [1, 0.94, 0.88, 0.82, 0.76], degrade: ['dropSub', 'tighten', 'trim'] },
  html(spec, ctx) {
    const H = window.LH;
    const role = spec.role || 'point';
    const seq = spec.slide && spec.slides
      ? '<div class="kicker" style="font-weight:700;color:var(--c-brand)">' + spec.slide + ' / ' + spec.slides + '</div>' : '';

    /* Two things that are the same thing to a person and not to a machine: the name you type and the
       number it becomes. Drawn as two rows with an arrow between, the second one lit, so the cover's
       claim is shown rather than asserted. pair: {from: {icon, text, label}, to: {icon, text, label}} */
    const pair = p => {
      const row = (r, hot) => '<div class="card" style="flex:none;display:flex;align-items:center;gap:calc(26px * var(--fit));'
        + (hot ? 'box-shadow:0 0 0 3px var(--c-accent),0 0 40px color-mix(in srgb,var(--c-accent) 30%,transparent)' : '') + '">'
        + H.tile({ icon: r.icon, title: r.text, badge: r.badge }, ctx)
        + '<div style="min-width:0;flex:1"><div style="font-family:var(--f-mono);font-weight:700;letter-spacing:-.01em;'
        + 'font-size:calc(50px * var(--ts) * var(--fit));color:' + (hot ? 'var(--c-accent)' : 'var(--c-ink)') + '">' + H.esc(r.text) + '</div>'
        + (r.label ? '<div class="d" style="color:var(--c-ink2);margin-top:calc(4px * var(--fit))">' + H.rich(r.label) + '</div>' : '')
        + '</div></div>';
      return '<div style="display:flex;flex-direction:column;align-items:stretch;gap:calc(12px * var(--fit))">'
        + row(p.from || {}, false)
        + '<div style="align-self:center;width:calc(44px * var(--fit));height:calc(44px * var(--fit));color:var(--c-accent);transform:rotate(90deg)">'
        + (ctx.icon('ui:arrow-right') || '') + '</div>'
        + row(p.to || {}, true) + '</div>';
    };

    /* spec.align: 'top' pins each slide's group under the header instead of centring it, for a set whose
       slides carry little, where centring leaves a band of empty card above and below. */
    const just = spec.align === 'top' ? 'flex-start' : 'center';
    /* Centred content never touches the header; pinned to the top it would, so it keeps a gap below it. */
    const lead = spec.align === 'top' ? 'padding-top:calc(56px * var(--fit));' : '';
    if (role === 'cover') {
      return '<div style="display:flex;flex-direction:column;justify-content:' + just + ';' + lead + 'gap:calc(22px * var(--fit));flex:1">'
        + seq
        + '<h1 class="h1" style="font-size:calc(var(--h-size) * 1.18 * var(--hfit,var(--fit)))">' + H.rich(spec.headline) + '</h1>'
        + (spec.kicker ? '<div class="kicker" style="font-size:calc(var(--k-size) * 1.03 * var(--hfit,var(--fit)))">' + H.rich(spec.kicker) + '</div>' : '')
        + (spec.hop ? H.hop(spec.hop, ctx) : '')
        + (spec.pair ? pair(spec.pair) : '')
        + (spec.trio ? H.trio(spec.trio, ctx) : '')
        + (spec.limits ? H.limits(spec.limits) : '')
        + (spec.budget ? H.budget(spec.budget) : '')
        + H.scene(spec.scene, ctx) + H.cast(spec.cast)
        + '</div>'
        + '<div class="callout tip"><div class="dot">' + (ctx.icon('ui:arrow-right') || '') + '</div>'
        + '<div class="d">' + H.esc(spec.swipe || 'Swipe') + '</div></div>';
    }
    /* Every role below is one centred group. #body is space-between, and a card or .stack left to
       flex:1 stretches to the footer, so a slide with three short items used to read as three cards
       floating in a void, and a recap or CTA as one line in an empty panel. */
    /* spec.size 'lg': a slide with two to four short points sets them larger (bigger headline and icon
       tiles, more air) instead of leaving them small in the middle of an empty board. The fit pass still shrinks
       it back if the copy turns out not to be short. */
    const lg = spec.size === 'lg';
    const group = inner => '<div' + (lg ? ' class="car-lg"' : '') + ' style="flex:1;display:flex;flex-direction:column;justify-content:' + just + ';' + lead + 'gap:calc(' + (lg ? 34 : 26) + 'px * var(--fit))">' + inner + '</div>';
    /* margin-bottom: the heading stands apart from the slide's content, like #body>.head on a single card */
    const heading = (size) => '<div style="display:flex;flex-direction:column;gap:calc(18px * var(--fit));margin-bottom:calc(14px * var(--fit))">' + seq
      + '<h1 class="h1"' + (size ? ' style="font-size:calc(var(--h-size) * ' + size + ' * var(--hfit,var(--fit)))"' : '') + '>' + H.rich(spec.headline) + '</h1>'
      + (spec.kicker ? '<div class="kicker">' + H.rich(spec.kicker) + '</div>' : '') + '</div>';

    /* A slide that carries the hop diagram has no room for a card per item, so its lines collapse into
       one card: title in the display face, the point after it. */
    const lines = () => ctx.items.length ? '<div class="card" style="flex:none;display:flex;flex-direction:column;gap:calc(12px * var(--fit))">'
      + ctx.items.map(it => '<div class="d" data-trim><b style="font-family:var(--f-display);font-weight:800;color:var(--c-ink)">' + H.esc(it.title) + '</b>'
        + (it.body || it.sub ? ' ' + H.rich(it.body || it.sub) : '') + '</div>').join('') + '</div>' : '';

    if (role === 'cta') {
      /* The video card: the published thumbnail with a play badge, so the last slide shows the thing
         it asks you to watch rather than describing it. spec.image.src is a file in the project's
         assets/, inlined by renderer/assets.js. */
      const src = spec.image && window.ASSETS && window.ASSETS['img:' + spec.image.src];
      const vid = src ? '<div style="position:relative;flex:none;border-radius:calc(22px * var(--fit));overflow:hidden;'
        + 'box-shadow:0 0 0 2px var(--c-line),0 18px 50px rgba(0,0,0,.45)">'
        + '<img src="' + src + '" alt="" style="display:block;width:100%;aspect-ratio:16/9;object-fit:cover">'
        /* image.play: 'corner' moves the badge off the middle, for a thumbnail whose headline sits there */
        + '<div style="position:absolute;' + (spec.image.play === 'corner' ? 'right:4%;bottom:6%' : 'left:50%;top:50%;transform:translate(-50%,-50%)') + ';width:calc(120px * var(--fit));height:calc(84px * var(--fit));'
        + 'border-radius:calc(22px * var(--fit));background:#FF0033;display:grid;place-items:center;box-shadow:0 8px 30px rgba(0,0,0,.4)">'
        + '<div style="width:0;height:0;border-style:solid;border-width:calc(20px * var(--fit)) 0 calc(20px * var(--fit)) calc(34px * var(--fit));'
        + 'border-color:transparent transparent transparent #fff;margin-left:calc(6px * var(--fit))"></div></div></div>' : '';
      return group(heading(src ? null : 1.1) + vid + H.cast(spec.cast)
        + ((spec.action && spec.action.items)
          ? '<div class="card invert" style="flex:none">' + H.checks(spec.action.items, ctx) + '</div>' : ''));
    }
    if (role === 'recap' && spec.hop) {
      return group(heading() + H.hop(spec.hop, ctx) + lines() + H.callout(spec.callout, ctx));
    }
    /* The limit map and the open questions take the place of the hop diagram on the storage set:
       a picture first, the slide's points collapsed into one card under it. */
    if (spec.limits) return group(heading() + H.limits(spec.limits) + lines() + H.callout(spec.callout, ctx));
    if (spec.budget) return group(heading() + H.budget(spec.budget) + lines() + H.callout(spec.callout, ctx));
    /* A scene from the video (desk, cabinet, chat) with the character under it, then the points as one card. */
    if (spec.scene) return group(heading() + H.scene(spec.scene, ctx) + H.cast(spec.cast) + lines() + H.callout(spec.callout, ctx));
    if (spec.ask) return group(heading() + H.ask(spec.ask) + H.callout(spec.callout, ctx));
    /* A build step: the snippet is the slide, the points after it name its parts. `snippet`, not `code`:
       the gallery fixture gives every idea a `code` for the code layout, and a carousel slide that picked
       it up would stop testing the point slide. Same budget rule as the code layout: a snippet over the
       family's lines fails the render, it is never trimmed. Shape: { file, lang, body, highlight[] }. */
    /* A screenshot from the source in the console's browser frame (the same file pop's `shot` takes): the real
       tool on screen is the slide's picture. shot: {src, caption}; a snippet, when given, sits above it. */
    const shot = sh => {
      const src = sh && sh.src && window.ASSETS && window.ASSETS['img:' + sh.src];
      return src ? '<div class="console car-shot"><div class="cshell"><div class="bar"><u></u><u></u><u></u>'
        + (sh.caption ? '<div class="url">' + H.esc(sh.caption) + '</div>' : '<div class="grow"></div>') + '</div>'
        + '<img alt="" src="' + src + '" style="display:block;width:100%"></div></div>' : '';
    };
    if (spec.shot) return group(heading() + (spec.snippet ? H.codeBlock(spec.snippet, ctx.cfg.lines) : '') + shot(spec.shot) + lines() + H.callout(spec.callout, ctx));
    if (spec.snippet) return group(heading() + H.codeBlock(spec.snippet, ctx.cfg.lines) + lines() + H.callout(spec.callout, ctx));
    if (role === 'recap') {
      return group(heading()
        + '<div class="stack" style="flex:none">'
        + ctx.items.map((it, i) => '<div class="card" data-trim style="display:flex;gap:calc(20px * var(--fit));align-items:center">'
          + '<div class="t" style="color:var(--c-brand);flex:none;min-width:calc(40px * var(--fit))">' + (i + 1) + '</div>'
          + '<div style="min-width:0;flex:1"><div class="t sm">' + H.esc(it.title) + '</div>'
          + (it.sub ? '<div class="d" style="margin-top:calc(4px * var(--fit));color:var(--c-ink2)">' + H.rich(it.sub) + '</div>' : '')
          + '</div></div>').join('')
        + '</div>' + H.callout(spec.callout, ctx));
    }
    if (spec.hop) return group(heading() + H.hop(spec.hop, ctx) + lines() + H.callout(spec.callout, ctx));
    return group(heading()
      + '<div class="' + (ctx.cfg.cols ? 'grid" style="--cols:' + ctx.cfg.cols : 'stack" style="flex:none') + '">'
      + ctx.items.map(it => '<div class="card" data-trim style="display:flex;gap:calc(20px * var(--fit));align-items:flex-start">'
        + H.tile(lg ? Object.assign({}, it, { size: 'lg' }) : it, ctx)
        + '<div style="min-width:0;flex:1"><div class="t sm">' + H.esc(it.title) + '</div>'
        + (it.body || it.sub ? '<div class="d" style="margin-top:calc(8px * var(--fit))">' + H.rich(it.body || it.sub) + '</div>' : '')
        + '</div></div>').join('')
      + '</div>' + H.callout(spec.callout, ctx));
  },
});
