# Step 3 — The spec

`content.json` is the single source of truth. One spec feeds every layout: each layout takes what it needs
and ignores the rest. That is why the same idea can be rendered four ways for the cost of one piece of
writing.

## Shape

```json
{
  "brand": "lifetechfacts",
  "ideas": [{
    "id": "forgotten-resources",
    "topic": "AWS",
    "headline": "AWS resources you <em>forget to turn off</em>",
    "count": 3,
    "kicker": "The project is finished. These are still on the clock.",
    "items": [{
      "title": "EC2",
      "sub": "Virtual servers",
      "icon": "aws:ec2",
      "icons": ["aws:ec2", "aws:ebs-volume"],
      "do": "Terminate the instance and delete the volume.",
      "fields": {
        "Bills you for": "Every hour the instance is running, busy or completely idle.",
        "Do this": "Stop it, or terminate it once the test is done."
      },
      "note": { "icon": "aws:ebs-volume", "text": "Attached EBS volume: <em>stopping the instance does not stop this charge.</em>" }
    }],
    "callout": { "kind": "warn", "text": "Check all four in <em>every region you have used</em>." },
    "action": { "title": "Before you close the console", "items": ["EC2 and its volumes", "RDS databases"] },
    "variants": ["list-blocks", "console-hero", "quad-grid", "dense-list"],
    "ratios": ["4:5", "1:1"]
  }]
}
```

## Fields

| Field | Used by | Notes |
|---|---|---|
| `id` | all | Kebab-case; becomes the output folder name. |
| `topic` | chrome | The word in the slim header. Short: `AWS`, `Docker`, `Pricing`. |
| `mark` | chrome | The technology's own logo in the header, e.g. `brand:express`. Falls back to a guess from `topic`. |
| `style` | all | One row of `core/style.js`: tone, graphic device, accent, chrome, and for the light looks its own fonts. Three families: near-black, mid-tone and light (`diagram` `poster-*` `whiteboard` `magazine` `glow` `retro` `swiss`, each with a `core/styles/look-<name>.css`, plus the `pop` layout with its `pop-*` grounds). Use only the directions the user picked for this run. Set per idea so no two posts from one source look alike, and lead the set with a light one. |
| `series` | project | Top level, beside `brand`, not inside an idea: `{ "name": "Improve app performance", "n": 2 }`. Declares a numbered run, and is what allows `ideas[0]`'s headline to read `Improve app performance #2: …`. Only the lead card carries the number. Omit it for a standalone video, which is most of them. |
| `eyebrow` | all | A short label above the headline, in the accent. Drawn by `_shared.head()`, so every layout carries it; `statement` draws its own. **Usually omit it.** The subject belongs in the headline, and an eyebrow that repeats it is the same word twice; one that carries the subject *instead* of the headline is the defect the whole standalone pass exists to fix. Use it only for a category the headline genuinely does not imply, never a series or episode marker: `#2` and `part 3` fail `npm run check-standalone`. Optional. |
| `headline` | all | `<em>` marks the key phrase; it renders in the brand colour. |
| `count` | list layouts | The big numeral, and a **checked promise**: the render **fails** when the card cannot draw that many. Set it only when the headline states that number and the card really enumerates it. The numeral is dropped automatically when the headline already opens with the number, so nothing reads "6 6 ways". |
| `kicker` | most | One line under the headline. The turn, not a summary. |
| `items[]` | list layouts | `title`, `sub`, `icon`, and either `fields` or `body`. |
| `items[].fields` | `list-blocks`, `quad-grid`, `steps` | Ordered label → value. The first is the problem, the second the fix. |
| `items[].icons` | `quad-grid` | Two icons on one card, for a pairing like EC2 + EBS. |
| `items[].size` | any layout drawing a tile | `"lg"` draws the item's logo at 104px instead of 56: the card's picture, not a bullet. Counts as a visual anchor. |
| `emoji` | all | Stickers: `[{ e, x, y, size, tilt }]`, x/y in % of the stage. Fetch them with `npm run kit -- --emoji "rocket, light bulb"`. Put them in empty space; the probe warns on one over the words. |
| `ts` | all | Multiplies the body type for this image (0.8 to 1.6). A card cut to its word budget often leaves tall, half-empty notes: raise `ts` (1.2 to 1.4) until the content fills them. The fit pass shrinks it back if it overflows. |
| `cast` | `carousel`, `pop` | A character from `npm run kit -- --character <name> --seed <seed>`: `{ src: 'cast/<name>-<gesture>.svg', name, bubble }`. |
| `items[].note` | `list-blocks`, `console-hero` | The inset caveat under an item. |
| `callout` | all | `kind: "warn"` (amber) or `"tip"` (neutral). The closing caveat. |
| `action` | `quad-grid`, `dense-list`, `carousel` | A checklist that closes the set on something to do. |
| `console` | `console-hero` | `url`, `flag`, `cols`, `rows[]`. |
| `stat` | `stat-hero` | `value`, `label`, `note`. |
| `quote` / `attribution` | `quote` | **Fixture only.** A `quote` card is a failure in a post; see *Every card stands alone*. |
| `compare` | `comparison` | `left`, `right`, `leftIsBad`. |
| `code` | `code` | `file`, `body`, `lang` (`js`·`ts`·`sql`·`py`·`sh`), `highlight[]` (1-based line numbers). |
| `items[].bullets` | `sheet` | One to three fragments per cell. A bullet is one line, never a sentence. |
| `blocks[]` | `bento` | `{ kind: "code" \| "list" \| "flow" \| "note" \| "stat", … }`. `count` counts these, not `items`. |
| `compare.table` | `comparison` | `{ feature, a, b }` rows; `true` draws a green tick, `false` a red cross, a string prints as-is. |
| `role`, `slide`, `slides` | `carousel` | `cover` · `point` · `recap` · `cta`. |
| `pop` | `pop` | The body: `grid` · `steps` · `chain` · `versus` · `cover` (`pair`, `swipe`) · `code` (`snippet`/`code`, items as pills, `shot`, `logos`) · `shot` (`shot`, optional `snippet`) · `cta` (`image.src`, `link`, `action.items`). With `slide`/`slides` set, a pop card draws the N / M tag and renders into `out/carousel`. Pair with a `pop-*` style. |
| `shot` | `pop` | `{ src, caption }`: a screenshot in the project's `assets/`, drawn in a browser frame. Crop out anything private (address bars carry tokens). |
| `logos[]` | `pop` | Marks on cream badges, on the spec, on `items[]` (`logos[]`, or one `logo` on a step) and on versus sides: `brand:x` is an icon, any other string a file in `assets/`. |
| `snippet` | `carousel` | A build-step slide: `{ file, lang, body, highlight[] }`, drawn above the slide's items. 12 lines at 4:5; over budget fails the render. Separate from `code` so a spec's `code` never leaks onto a slide. |
| `image.play` | `carousel` cta, `video` card | `"corner"` moves the play badge off the middle of the thumbnail, for one whose headline sits there. |
| `align` | `carousel` | `"top"` pins the slide's content under the header instead of centring it. Use it when slides carry little. |
| `size` | `carousel` | `"lg"` sets a short point or recap slide large: headline x1.28, 104px tiles, 34px titles and 27px body (x the canvas scale), more space between items. Use it on slides with two to four short items. |
| `variants[]` | — | Which layouts to render. |
| `ratios[]` | — | Overrides the project's default ratios for this idea. |

Only `<em>`, `<b>` and `<code>` are allowed in copy. Everything else is escaped. `<em>` paints the
style's accent, `<b>` its second accent — that is the two-colour headline the reference cards use. One
of each in a headline is plenty; three coloured phrases is a headline with no emphasis at all.

## Writing the copy

- **Sentence case** everywhere except the headline's proper nouns.
- **Second person.** "You are billed for" beats "users are billed for".
- **One clause per field.** If a value needs a comma-spliced second thought, it belongs in the note.
- **Numbers over adjectives.** "Every hour it exists, plus every GB it processes" beats "can get expensive".
- **Fragments, not sentences.** "Cursor: real-time, big datasets", not "Use cursor pagination when you
  have a real-time feed". Density is what makes a card worth saving, and prose is what stops three
  times as many items fitting.
- **Every number must come from the source.** If the transcript does not state it, the card does not
  claim it. An invented figure is worse than no figure.
- Match the brand's `voice` string in `brand.json`.

## Icons

`aws:<name>` · `brand:<name>` · `ui:<name>`, or a bare keyword the matcher can resolve (`window.icon`
guesses from the title when `icon` is absent). `npm run assets -- --project <slug>` fetches anything
missing, reading `project.js → assets`. `npm run assets -- --list` shows what is already bundled.

AWS ships two icon families and the engine tells them apart automatically: Architecture icons carry their
own coloured square and become the tile; Resource icons are bare glyphs that get a tinted tile behind them.
You do not need to care which is which — just name the icon.

## Check before the gate

```bash
npm run render -- --project <slug> --dry
```
Lists every render the spec implies. If the count surprises you, the spec is wrong.

## Stop here

Show the user the **words** — headline, kicker, every item line, the callout — as plain text, not JSON.
They are approving copy. Only render once they have.
