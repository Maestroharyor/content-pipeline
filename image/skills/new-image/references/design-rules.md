# Design rules

## Geometry

Everything comes from `core/canvas.js` as CSS custom properties on `#stage`. Never hardcode a pixel.

| Family | Ratio | Stage | Gutter | Header | Footer | Content box | Type scale |
|---|---|---|---|---|---|---|---|
| `portrait` | 4:5 | 1080×1350 | 60 | 150 | 116 | 960×1084 | 1.00 |
| `portrait-tall` | 9:16 | 1080×1920 | 60 | 162 | 128 | 960×1630 | 1.08 |
| `square` | 1:1 | 1080×1080 | 56 | 138 | 108 | 968×834 | 0.94 |
| `landscape` | 16:9 | 1920×1080 | 72 | 118 | 96 | 1776×866 | 0.86 |

`--fit` multiplies every size and gap. `--ts` is the family's body type scale. A size is therefore always
`calc(<n>px * var(--ts) * var(--fit))` for text and `calc(<n>px * var(--fit))` for geometry.

The safe area is the gutter inset by 4px, and 24px from the top and bottom. The header and footer bands are
full-bleed by design and are exempt; **their contents are not**.

## Type

- Display: Inter Display (`ID`), 800–900 for headlines, 700–800 for card titles.
- Body: Inter variable, 500–600.
- Mono: JetBrains Mono, for ids, code and console output only.
- Headline tracking is negative (`-0.028em`); body is normal. Large type needs tightening, small type does not.
- `text-wrap: balance` on headlines, `pretty` on body. Never let a headline leave one orphan word.

## Colour

Tokens only. The palette is deliberately narrow: a brand colour, an ink ramp of three, a card, a page, one
positive and one warning. If a design needs a fifth colour it is usually saying the hierarchy is unclear.

AWS service icons keep their official category colours (compute orange, storage green, database magenta,
networking purple). That is correct — they are trademarks, and readers recognise them.

## Hierarchy

One entry point per image. In practice:

- The headline is the entry point, unless there is a hero (a number, a screenshot, a quote) — then the
  headline is the second thing read and should be shorter.
- Item titles are the third level. Their subtitles are the first thing to drop when space is tight, which
  is why `dropSub` is the first degradation.
- The callout closes. It is never the thing the eye lands on first.

## Density

| Ratio | Comfortable items | Hard ceiling |
|---|---|---|
| 4:5 | 3 detailed, or 10 one-liners | whatever fits at `--fit` ≥ 0.8 |
| 9:16 | 4 detailed, or 10 one-liners | more vertical room than anything else |
| 1:1 | 2 detailed, or 6 one-liners | the tightest of the four |
| 16:9 | 3 across | wide and short: columns, not rows |

If `--fit` drops below 0.8 or the fit pass had to `trim`, the content is wrong for the layout. Cut the copy
or change the layout; do not raise the capacity.

## Thumbnail test

The contact sheet renders every image at about feed size. If the headline does not read there, nothing else
about the design matters — that is the only view most people will ever get.

## Headlines

A headline must earn the stop. It is **engaging, provocative, informative or interesting** — never a
label for the topic. "Two databases, two different jobs" names the subject and teaches nothing;
"Stop running reports on your production database" makes a claim the reader has to resolve.

**Write the headline as a plain promise, and put the count on the second line.** "How to make your
app feel faster", with "5 apps, same rule" as the kicker. The clever two-clause headline — "5 apps,
one rule: do the thing they are waiting for, queue the rest" — was reviewed and rejected for being
long and indirect. Say what the reader gets, in the words they would search for, and name the topic
plainly even when the video never does. A number may lead when that is genuinely the plainest phrasing
("7 queue tools, one for your stack"); it is not a format to force.

> 6 frameworks, 6 places to validate — none of them is your controller

- **Lead with the hook, teach in the kicker.** The headline takes the position, the kicker explains it.
- **Second person.** "Your framework already told you where to validate", not "Frameworks provide hooks".
- **A verb beats a noun phrase.** "Stop running…", "Your framework already told you…".
- **Colour two phrases, not one.** `<em>` paints the style's first accent, `<b>` its second. One
  emphasis can only mark one idea; every reference card that reads well segments two or three.
- Test it: if the line could sit above any article on the topic, it is a label, not a headline.

### The count is checked

`spec.count` is compared against what the card actually draws, and **a card that cannot honour it
fails the render**. Set it only when the card enumerates that many items (or `blocks`, on `bento`).

A number that refers to something else — minutes, lines of code, queries — belongs in the words and
**not** in `count`: "1 line of middleware" sets no count, because the card does not list one thing.
When the headline already opens with the number, the big numeral is suppressed automatically, so
nothing renders as "6 6 ways".

## Write in fragments

This is the single biggest lever on density, and no layout can buy it for you.

| Don't | Do |
|---|---|
| "Use cursor pagination when you have a real-time feed over a big dataset." | "Cursor: real-time, big datasets." |
| "The handler will never see a body that has not been checked." | "The handler never sees a bad body." |
| "Storage is billed for as long as the volume exists, even when the instance is stopped." | "Billed while the volume exists, stopped or not." |

Full sentences are why only three items used to fit where twelve belong. Drop the articles, drop the
hedging, keep the noun and the verb.

## Backgrounds

Light, not pattern. Gradients, glows and washes, never repeating lines: a grid or scanline pattern
reads as lines drawn across the artwork rather than as texture, and it fights the type. Dots at low
density are acceptable; horizontal or grid rules are not. One deliberate exception lives in the light
looks, where no body copy sits on the pattern: `whiteboard`'s dot grid (every note is opaque). `swiss` draws its column grid as faint hairlines.

## A visual on every card

Every card needs one picture that is not a box of text: a sticker, a character with a bubble, a diagram,
a big number, a real screenshot or a large logo. One anchor per card, at most three text blocks. Stickers
and a character are the default, not the exception: fetch them with `npm run kit`, place a sticker in
the empty space right of the headline (never over the words; the probe warns), and give carousel covers
and closing slides a character. Budget the words: about 45 on a single card, 40 on an inner slide, 25 on
a cover, and nothing under 22px on the 1080 frame (aim for 28).

## Every card stands alone

A card is read on a public feed by somebody who has watched nothing, seen no other card in the set,
does not know a series exists and does not know who spoke. Everything it needs is on it.

This was got wrong at scale twice. First, 199 strings across 41 projects referred to the person in
the source video as "he", pointed at "the video", carried an `App performance #N` eyebrow, or leaned
on a card the reader had not seen. Then, with all of that fixed, the cards still could not go out one at
a time: the subject sat in a 22px eyebrow that disappears at thumbnail size, and the headline read
"How to make your app feel instant", which could be a post about anything. 110 headlines were
rewritten and the eyebrow was dropped on all 52 cards that had one.
`npm run check-standalone` fails a render on rules 1, 2, 4, 6 and 7, and `npm run review` runs it
before the probe.

1. **No third person speaker.** No "he", "his", "the speaker", "the creator". A claim from the source
   is stated as ours, flat. A `quote` card is a stated claim, not a line from someone unnamed. A real
   outside name (Thomas Sowell) stays attributed; dropping it would pass their words off as ours.
2. **No pointer at the source.** Not "the video ends on", "on camera", "either video", "this card".
   The source is where the material came from, not somewhere the reader is being sent.
3. **The headline names the subject.** This is the rule that decides whether a card can be posted on
   its own day. "How to make your app feel instant" cannot; "4 actions that should never show a
   spinner" can. Name the thing in the words someone would search, and prefer the counted form when
   the card enumerates ("6 endpoints that need a rate limit", "5 libraries that do optimistic updates
   for you"). The eyebrow is not where the subject lives; if a card needs one to make sense, the
   headline is wrong.
4. **No back-reference.** "Three of those eight", "one of those five", "the caveat", "two more takes",
   "what happened when the first approach did not work". Ordinary words do this too: a definite
   article pointing at a setup that only exists on a sibling card ("the pieces", "both sources", "this
   decision") is the same defect wearing plainer clothes. If a card needs an antecedent, it carries it.
5. **No unset anecdote.** "His own example" and "what he paid" are attribution wearing a bullet. Write
   the lesson underneath: "50 rows, 51 queries", "what Google AI Plus costs outside the US".
6. **No quote cards.** A pulled sentence with an attribution teaches nothing and cannot be saved. 26
   of them shipped, one in almost every project, and they were the cards that most obviously read as
   an offcut of something longer. Make the point as a card that teaches it. The `quote` layout stays
   in the engine for the `gallery` fixture and is a failure anywhere else.
7. **A series states where it belongs, on the lead card only.** Declare it as data —
   `"series": { "name": "Improve app performance", "n": 2 }` — and write `ideas[0]`'s headline as
   `Improve app performance #2: <em>Optimistic UI updates</em>`. The other four cards carry no number
   and no series name: they are concrete standalone promises. A number anywhere else, or in any
   eyebrow, fails.

`ideas.md` is exempt and should stay exempt. Recording that the transcript said X, and what was
verified against what, is the author's job; it is only on a card that it is wrong.

## A source yields a set, not a card

One video carries several posts. Split it by angle, not by slicing the same argument thinner:

| Angle | Layout that carries it |
|---|---|
| The claim, stated as large as it goes | `statement` |
| Two things that want opposite things | `comparison` |
| The order it actually happens in | `steps` |
| How the pieces connect | `diagram` |
| Why the wrong way hurts, in detail | `list-blocks` |
| The code, when the topic has any | `code` |
| The shortlist of tools or options | `dense-list` |
| **A dense reference: 6–12 named things** | **`sheet`** |
| **Several kinds of block on one card** | **`bento`** |

**Give every post its own tone too**, not just its own layout and style. There are three tonal
families: near-black (`blueprint` `terminal` `eclipse` `matrix` `mesh` `lab` `incident` `wire`),
mid-tone (`paper` `editorial` `bento` `wash` `desk` `tape` `retro` and the pop family) and light
(`diagram` `poster-*` `whiteboard` `magazine` `glow` `swiss`). A five-card set carries at least two
cards in at least two families, which `npm run check-leads` enforces. Lead with a light or bright card:
a feed of near-black cards is what the Deno set was rejected for.

**Give every post in a set its own layout and its own style.** Reusing a pairing is what makes five
cards read as one template refilled. Pin the style per idea (`ideas[].style`); never leave it to the
project default when a project ships more than one post.

A `code` card is worth making whenever the topic has a concrete snippet, even when the source video
never shows code: a route with the check in middleware, or the same table queried two ways. Declare the
highlighted lines in the spec so the emphasis is authored and the render stays deterministic.

**Do not repeat one icon down a card.** Three identical warning glyphs on three cards is noise, not a
system. Either give each item a mark that means something different, or give none of them one.

## Code cards

Declare the language. `spec.code = { lang, skin, file, body, highlight }`:

```json
"code": {
  "lang": "sql",
  "skin": "dark",
  "file": "orders · 40M rows",
  "body": "SELECT id\nFROM orders\nWHERE id = $1;",
  "highlight": [3]
}
```

- `lang` drives both the colouring and the label in the window bar. `js` · `ts` · `jsx` · `sql` · `py` ·
  `sh`. Leave it off for config, output or pseudo-code and the block renders plain, which is correct:
  colouring invented for a language that is not there reads as a mistake.
- `highlight` is a list of 1-based line numbers. The emphasis is authored, never guessed, so the render
  stays deterministic. Highlight the line that is the *point*, usually one, at most two.
- `body` is sliced to the family's line budget (16 at 4:5), so put the payload early.
- The tokenizer is line-at-a-time and stateless. A construct spanning lines (block comment, template
  literal, heredoc) only colours where it opens and closes. Keep snippets flat.

**Write the snippet to be read on a phone.** Short lines, no wrapping, no line longer than about 52
characters. Two short files in one block, separated by a comment, beats one long one.

## sheet — the dense reference

Six to twelve named things, each with a mark, a name and one to three fragments.

```json
{ "title": "NestJS", "sub": "Pipes", "icon": "brand:nestjs",
  "bullets": ["<em>ValidationPipe</em>, wired globally.", "The handler never sees a bad body."] }
```

- **Columns follow the item count**, not the family: six items render two up, nine or more three up.
  Six across three columns is two short rows and a band of empty paper.
- A bullet is one line. If it wraps to three, it is a sentence — cut it.
- Setting `count` turns on the per-cell numbering.

## bento — several blocks on one card

`spec.blocks[]`, laid two up. This is the composition that makes a card look designed rather than
filled in: a snippet, a checklist, a flow and a closing note, together.

| `kind` | Draws | Notes |
|---|---|---|
| `code` | the console window | spans the row by default — half a portrait card is ~26 characters |
| `list` | a checklist | items take `{ text, kind: "good" \| "bad" }` |
| `flow` | marks in a row with arrows | three steps is the comfortable maximum |
| `note` | icon + one sentence | no card of its own; it closes the card |
| `stat` | one number, said large | `{ value, label }` |

**Order the blocks so the half-width ones pair up.** A wide block between two half blocks pushes each
onto a row of its own with an empty half beside it.

`bento` counts `blocks`, not `items`, so `count` must equal the number of blocks the family draws.

## Marks

A mark renders in **its own brand colour**, taken from simple-icons and lifted only as far as the
ground needs to keep it at 3:1. That makes a wrong mark much louder than it used to be:

- **A mark must be the thing the item names.** A Redash logo beside a row called "Answer time" is
  decoration wearing a trademark. Rows that name ideas rather than products get no mark at all.
- **Do not repeat one icon down a card.** Three identical warning glyphs is noise, not a system.
- A tick and a cross are the exception, because they mean opposite things: `checks` takes
  `{ text, kind: "good" | "bad" }` and draws green or red accordingly.

## comparison — the optional feature table

Two columns of prose make the reader hold both lists in their head. A table does the comparing on the
page, and it is the format the saved Next.js and localStorage cards both reach for.

```json
"compare": {
  "left":  { "title": "Server", "items": ["…"] },
  "right": { "title": "Client", "items": ["…"] },
  "table": {
    "label": "Feature",
    "rows": [
      { "label": "useState",   "left": false, "right": true },
      { "label": "Bundle cost", "left": "0 kB", "right": "ships to the browser" }
    ]
  }
}
```

`true` draws a green tick, `false` a red cross, a string draws the string. The table is optional; leave
it out when the two sides have no attributes that line up.

## Genre recipes

A source video is one of four kinds, and the kind decides the shape of the set before any writing
starts. These were settled by building one project of each and looking at the result.

**Technical explainer** — claim (`statement`) · map (`sheet` or `comparison`) · mechanism (`diagram`
or `steps`) · **code** (`code` or `bento`) · shortlist (`dense-list` or `quad-grid`). The code card is
not optional when the topic has code.

**Opinion** — the take (`quote`, a real line, pulled verbatim) · the takes listed (`statement`) ·
the trade-off (`comparison`) · the detail (`list-blocks`) · **the code** (`code` or `bento`) when the
opinion is about code. An earlier version of this recipe said opinion videos get no code card, on the
grounds that a snippet you wrote to illustrate someone's opinion is your code rather than theirs.
That was wrong and contradicts the standing rule: an opinion about React server components is
*settled* by showing both versions, and the APIs involved are checkable facts, not the speaker's
words. Write the snippet, verify it, and let it carry the argument.

**Builds and tools** — the requirement (`sheet`) · this versus that (`comparison`) · why you moved
(`list-blocks`) · the line that sums it up (`quote`) · the kit (`quad-grid`).

**Builds and tools also get a config card.** A dotfile is code: a six-line Ghostty config is a more
useful artefact than another list about terminals. `code` takes an optional `items[]` row under the
snippet, because a short config does not fill a 4:5 on its own.

**Unboxing, review, buying** — what is in it (`sheet`) · the one real number (`stat-hero`) · what
happens next (`steps`) · the closing line (`quote`). No code card: there is no code in a keyboard.
**Four, not five.** An unboxing has no benchmark,
no price and no verdict in it, and the fifth card is where those get invented.

### A set may ship fewer than five

Two of the four pilot projects shipped four cards. That is the correct outcome, not a shortfall: the
video had three opinions in it, or no measurement in it, and the alternative was a fabricated one.
Record the missing card in `ideas.md` under **Not made**, with the reason, and move on. Never pad a
set to a target number.

### Three things learned building the pilot

- **`list-blocks` field labels must be one or two words.** "What it costs you elsewhere" wrapped to
  three lines in a narrow label column and pushed the value off its own baseline. "Elsewhere" reads
  the same and fits.
- **`statement` needs three blocks to fill a 4:5.** An eyebrow, a long headline and three supports.
  With no eyebrow and two supports it leaves a quarter of the card empty. The topic makes an honest
  eyebrow; a series belongs in the lead card's headline instead (see *Every card stands alone*).
- **A `comparison` column takes `{ text, kind }` per item**, the same shape `checks()` uses. Without
  it every bullet gets a tick and "Heavy on memory" reads as a point in that product's favour.

## Verifying a snippet before it ships

A wrong snippet is the most damaging thing this pipeline can publish: it is the part a reader copies,
and the part that gets quoted back. **Look the API up; do not write it from memory.** Context7 first
(`resolve-library-id`, then `query-docs`), the vendor's own docs otherwise.

Two real examples from one card:

- `queue.add(name, data)` takes a **job** name. `new Worker(name, …)` takes a **queue** name. The
  first draft added `mail.add('welcome', …)` and listened with `new Worker('welcome', …)`, so the
  worker watched a queue nothing ever wrote to. BullMQ's own docs pair `new Worker('Paint', …)` with
  `if (job.name === 'cars')` — which is the exact distinction that had been inverted.
- `useQuery` was shown at module top level. Hooks only run inside a component, so the snippet was
  invalid React even though every identifier in it was right.

Check all three, every time: **the API exists and is spelled right**, **the call is in a place the
language allows**, and **the two halves of a pair refer to the same thing**. Record what you verified
against in the project's `ideas.md`, so the next person does not have to re-derive it.

Ligatures are off in the code block (`font-variant-ligatures:none`). The mono face draws `===` as `≡`
and `=>` as `⇒`, which is pleasant in an editor and wrong on a card teaching syntax.

### Two things the wave-1 run added

- **The eyebrow is drawn by every layout now.** It was declared in the spec reference but only
  `statement` ever rendered it, so an eyebrow on any other layout vanished silently. It now lives in
  `_shared.head()`, which every layout routes its header through; `statement` still draws its own.
  It carries the **topic** (`Caching`, `Bundle size`), never an episode number: this reference used to
  say "use it for the episode marker on a series", and forty-six cards shipped with `App performance
  #N` above the headline before anyone read one cold.
- **The count numeral is suppressed by the spelled-out number too.** "The four things every rate
  limiter makes you decide" beside a big 4 is the "6 6 ways" bug in words. `said()` now tests the
  digit and the word, one through twelve.
- **A snippet longer than the family's line budget fails the render.** `codeBlock` used to slice to
  the budget, which shipped a card whose last line was `await db.query('UPDATE ...',` with its
  arguments cut off, and the probe called it clean because nothing overflowed. Same principle as
  `spec.count`: shorten the snippet, never raise the budget.
- **Every `comparison.table` row must be phrased so a tick is good.** `mark()` draws `true` as a green
  tick whatever the row means, so "Creates a duplicate: POST ✓" read as a point in POST's favour. Flip
  the label until the tick is the desirable answer, or give the row **strings** instead of booleans
  ("What makes it safe: The HTTP spec / A key you add"), which sidesteps the polarity entirely and
  usually says more.

- **The count must match exactly, not just be reachable.** The gate used to fail only when a card
  drew *fewer* items than the headline promised. A card reading "3 reasons" above four of them passed
  it, because four is not fewer than three. The reader counts what is on the card either way, so
  `promised !== shown` now fails the render in both directions.
