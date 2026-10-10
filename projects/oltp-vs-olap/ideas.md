# Post ideas — OLTP vs OLAP

Source: `source/transcript.txt` (3:20, whisper medium.en).
Transcript corrections applied before writing: "hub database" → **app database** (×4);
"OLTP and OLTP databases" (2:18) → **OLTP and OLAP**; "rebase, meta-base, power behind" →
**Redash, Metabase, Power BI**; "they're wrong, the business" → **they run the business**.

The claim: OLTP runs the business, OLAP explains it, and pointing an analytics query at production
risks the database your users are sitting on.

## Made

Five posts from one video, each a different part of the argument. No two share a layout, a style or a
ground, and every headline opens with a number the card actually delivers.

| Id | Layout | Style | Ground | Count | Angle |
|---|---|---|---|---|---|
| `two-databases` | sheet | tape | light | 6 | Six rows, each naming what OLTP and OLAP each want |
| `the-flow` | diagram | mesh | dark | 4 | App database → ETL → warehouse → BI, and where the line is |
| `why-it-breaks` | list-blocks | paper | light | 3 | The three reasons an analytical query hurts an OLTP database |
| `query-shapes` | bento | matrix | dark | — | Both queries in SQL, with 2ms and 4min called out beside them |
| `small-stack` | dense-list | eclipse | dark | 6 | Six tools that split the two without a data team |

**`query-shapes` originally carried invented numbers** — "2ms", "4min" and "40,000,000 rows" — none
of which the transcript contains. He says analytical queries "scan millions of rows" and are "very
slow"; he never times anything. The card now says `1 row` against `Millions`, which is his claim, and
the SQL comments read "one row, straight off the index" and "scans millions of rows to answer once".
This is the same rule the **Not made** list below applies to the cost card, and it should have applied
here first: a precise figure invented for effect is the worst thing this pipeline can publish, because
it is the part a reader will quote back.

`query-shapes` states its numbers in words but sets no `count`: the numbers are
about the queries, not about a list the card enumerates, and `count` is checked against what the card
draws. A number in the copy and a `count` in the spec are not the same promise.

## Not made

- **A cost card.** The transcript never puts a figure on anything, and an invented one is worse than none.
- **A "when do you actually need a warehouse" card.** Real, but it is a second video, not a sixth post.

Tableau and Redshift are named in the copy and excluded from every icon grid: simple-icons dropped both
on trademark request and Tableau's own site refuses headless Chrome, so there is no mark to use. Power BI
is in the same position, so it renders in the brand tint rather than Microsoft's yellow.

## Re-cut as individual posts (2026-09-21)

The standalone pass in the morning fixed what a card *referred* to. This one fixed what a card
*says it is about*, so every card here can go out on its own day, in any order, with no sibling
and no caption. The rules are in `skills/new-image/references/design-rules.md` § Every card
stands alone; `npm run check-standalone` fails the render on a breach.

- Rewrote 1 headline to name the subject:
  - `query-shapes` → One table, two completely different queries
