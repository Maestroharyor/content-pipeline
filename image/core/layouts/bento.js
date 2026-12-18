/* The composite card: several different kinds of block on one image.

   Every other layout here is mono-block — a card is a comparison, OR a list, OR a snippet — and five
   of those in a row read as one template refilled. The posts that stop a scroll put a diagram, a
   snippet, a checklist and a closing note on the same card, which is what makes them look designed
   rather than filled in.

   Blocks come from `spec.blocks[]` and are laid two up. `wide: true` spans the row. Each kind
   delegates to the markup that already exists — codeBlock and checks are the shared ones — so there
   is never a second implementation of a code window drifting away from the first. */
defineLayout({
  name: 'bento',
  counts: 'blocks',            // this card draws spec.blocks, not spec.items
  families: {
    portrait:        { capacity: 4, cols: 2, lines: 10, sub: true },
    'portrait-tall': { capacity: 6, cols: 2, lines: 14, sub: true },
    square:          { capacity: 3, cols: 2, lines: 8,  sub: false },
    landscape:       { capacity: 4, cols: 2, lines: 9,  sub: false },
  },
  fit: { scales: [1, 0.95, 0.9, 0.85, 0.8, 0.76], degrade: ['dropSub', 'tighten', 'trim'] },

  html(spec, ctx) {
    const H = window.LH, cfg = ctx.cfg;
    const blocks = (spec.blocks || []).slice(0, cfg.capacity);

    const label = b => b.title
      ? '<div class="bh">' + (b.icon ? H.tile({ icon: b.icon, title: b.title }, ctx, true) : '')
        + '<div class="t sm">' + H.rich(b.title) + '</div></div>' : '';

    const KIND = {
      /* a checklist, with ✓/✗ carrying the yes-or-no rather than the words repeating it */
      list: b => label(b) + H.checks(b.items || [], ctx, b.cols || 1),

      /* the same console window the `code` layout draws, on a shorter budget */
      code: b => label(b) + H.codeBlock(b, b.lines || cfg.lines),

      /* a closing thought: icon, one sentence, no card chrome of its own */
      note: b => '<div class="bnote">'
        + '<div class="tile sm soft">' + (ctx.icon(b.icon || 'ui:bulb') || '') + '</div>'
        + '<div class="d">' + H.rich(b.text || '') + '</div></div>',

      /* a left-to-right chain of marks: the diagram, compressed to fit beside something else */
      flow: b => label(b) + '<div class="bflow">'
        + (b.steps || []).map((st, i) =>
            (i ? '<span class="ar">' + (ctx.icon('ui:arrow-right') || '') + '</span>' : '')
            + '<div class="st">' + H.tile(st, ctx, true)
            + '<div class="sl">' + H.esc(st.title) + '</div></div>').join('')
        + '</div>',

      /* a definition and its members as logo chips: "Engine: parses and runs JavaScript" + V8, Hermes, … */
      chips: b => label(b) + (b.text ? '<div class="d bdef">' + H.rich(b.text) + '</div>' : '')
        + '<div class="bchips">' + (b.items || []).map(c => '<span class="bchip">'
          + (c.icon ? H.tile(c, ctx, true) : '') + '<b>' + H.esc(c.title) + '</b></span>').join('') + '</div>',

      /* pairs: thing → what it runs on ("Node.js → V8"), two columns of rows */
      pairs: b => label(b) + '<div class="bpairs">' + (b.items || []).map(c => '<div class="bpair">'
          + (c.icon ? H.tile(c, ctx, true) : '') + '<b>' + H.esc(c.title) + '</b>'
          + '<span class="ar">' + (ctx.icon('ui:arrow-right') || '→') + '</span><em>' + H.esc(c.to || '') + '</em></div>').join('') + '</div>',

      /* one number, said large */
      stat: b => '<div class="bstat"><div class="v">' + H.esc(b.value || '') + '</div>'
        + '<div class="l">' + H.rich(b.label || '') + '</div></div>',
    };

    /* A snippet spans the row unless the spec says otherwise. Half a portrait card is about 26
       characters of mono at this size, which is not a line of code — it is a line of code cut in
       half. design-rules.md asks for snippets under ~52 characters and half-width cannot hold that. */
    const block = b => {
      const draw = KIND[b.kind] || KIND.note;
      const wide = b.wide === undefined ? b.kind === 'code' : b.wide;
      return '<div class="bk bk-' + (b.kind || 'note') + (wide ? ' wide' : '') + '" data-trim>'
        + draw(b) + '</div>';
    };

    return H.head(spec, ctx, { showCount: false })
      + '<div class="bento" style="--cols:' + cfg.cols + '">' + blocks.map(block).join('') + '</div>'
      + H.callout(spec.callout, ctx);
  },
});
