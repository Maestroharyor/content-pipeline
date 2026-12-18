# Layout catalogue

Fourteen layouts. Each declares what it does per ratio family — `portrait` (4:5), `portrait-tall` (9:16),
`square` (1:1), `landscape` (16:9) — as a capacity and a column count. The same spec reflows; it is never
merely scaled.

| Layout | For | Spec it reads | Capacity (4:5 · 1:1 · 9:16 · 16:9) |
|---|---|---|---|
| `sheet` | The dense reference: 6-12 named things, each with a mark and fragments | `items[].bullets`, `count` | 12 · 9 · 15 · 12 |
| `bento` | Several kinds of block on one card: snippet, checklist, flow, note | `blocks[]`, `count` counts blocks | 4 · 3 · 6 · 4 |
| `list-blocks` | A short list that needs room to explain each item | `items[].fields`, `note`, `count` | 3 · 3 · 4 · 3 |
| `console-hero` | A claim that a screenshot proves | `console`, `items[]` | 3 · 2 · 4 · 3 |
| `quad-grid` | Four things, the last one an action | `items[]`, `items[].do`, `action` | 4 · 4 · 4 · 4 |
| `dense-list` | The long list — 6 to 10 items, one line each | `items[]`, `action` | 10 · 6 · 10 · 9 |
| `statement` | One claim, as large as it can be made | `headline`, `kicker`, `items[]` | — |
| `quote` | A pulled quote with attribution. **Fixture only: banned from posts** | `quote`, `attribution` | — |
| `stat-hero` | One number worth stopping for | `stat`, `items[]` | 3 · 2 · 4 · 3 |
| `comparison` | This versus that | `compare.left`, `compare.right` | 8 · 5 · 10 · 6 |
| `steps` | An ordered procedure | `items[]` | 5 · 4 · 7 · 4 |
| `code` | A snippet that is the point | `code.body`, `code.highlight` | 16 · 12 · 24 · 14 lines |
| `diagram` | One relationship, as boxes and arrows | `items[]` | 4 · 3 · 5 · 4 |
| `pop` | Neo-brutalist, colour-blocked: grid, steps, chain, versus, cover, code, shot, cta (spec.pop); stickers, characters, logos | `pop`, kind fields | 5 · 4 · 6 · 4 |
| `carousel` | An ordered argument across slides | `role`, `slide`, `slides` | 4 · 3 · 5 · 4 |

## Choosing

- **Count decides first.** 3 items with detail → `list-blocks`. 4 → `quad-grid`. 6-12 named things with
  a mark each → `sheet`. 6-10 one-liners → `dense-list`. 1 → `statement` or `stat-hero`.
- **Mixed material wants `bento`.** When the idea needs a snippet *and* a checklist *and* a closing
  note, that is one card, not three. See design-rules.md for the block kinds and their ordering.
- **Evidence beats assertion.** If the source shows a console, a bill or a log, use `console-hero` or
  `code` and let the artefact carry the claim.
- **Landscape is the hard one.** Most feed content is portrait. If a 16:9 render looks empty, that is the
  ratio being wrong for the content, not the layout failing.
- **Variants should differ in kind, not degree.** A good set of four is: detailed list, evidence,
  scannable grid, single number. Four list layouts is one idea rendered four times.

## Carousel roles

`cover` (hook + swipe prompt) → `point` × N (one idea each) → `recap` (the checklist) → `cta`.
Each slide is its own idea entry in `content.json` with `role`, `slide` and `slides` set, sharing an `id`
prefix so they sort in order.

## Adding a layout

`core/layouts/<name>.js`:

```js
defineLayout({
  name: 'my-layout',
  families: {
    portrait:        { capacity: 4, cols: 2, sub: true },
    'portrait-tall': { capacity: 5, cols: 1, sub: true },
    square:          { capacity: 3, cols: 2, sub: false },
    // omit a family the layout genuinely cannot serve — it is skipped, not rendered badly
  },
  fit: { scales: [1, 0.94, 0.88, 0.82], degrade: ['dropSub', 'tighten', 'trim'] },
  html(spec, ctx) {
    const H = window.LH;                       // esc, rich, pad2, head, tile, callout, checks
    return H.head(spec, ctx)
      + '<div class="grid">' + ctx.items.map(it => '…').join('') + '</div>'
      + H.callout(spec.callout, ctx);
  },
});
```

`ctx` carries `{ canvas, family, cfg, brand, vars, esc, icon, tint, has, items }`, where `items` is already
capped to the family's capacity. Mark repeatable children `data-trim` so the fit pass can shed them.
Use the classes in `core/styles/base.css` (`card`, `grid`, `stack`, `tile`, `pill`, `row`, `note`,
`callout`, `checks`) rather than inventing new ones — they already respond to `--fit`.

Never hardcode a pixel: read `var(--cw)`, `var(--gap)`, `var(--pad)`, and multiply every size by
`var(--fit)`. Never name a colour: use `var(--c-brand)`, `var(--c-ink)`, `var(--c-card)`.

Then add it to the gallery fixture so `npm test` covers it at every ratio.
