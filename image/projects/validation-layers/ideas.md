# Post ideas — Where validation should live

Source: `source/transcript.txt` (2:13, whisper medium.en).
Transcript corrections applied before writing: "Sword or Joy" → **Zod or Joi**;
"ExpressJS uses pipes" → **NestJS uses pipes**; "Lavel" → **Laravel**.

**The video is not what its YouTube description promises.** The description says client vs server vs
database. The video is about *where in the request lifecycle* validation runs: middleware and pipes,
versus inside the controller. Everything below follows the video, not the description.

The claim: your controller is a processor, not a gatekeeper. The bouncer belongs at the door.

## Made

Five posts from one video, each a different part of the argument. No two share a layout, a style or a
ground, and every headline opens with a number the card actually delivers.

| Id | Layout | Style | Ground | Count | Angle |
|---|---|---|---|---|---|
| `frameworks` | sheet | paper | light | 6 | Six frameworks, six hooks that run before the handler |
| `lifecycle` | steps | wash | light | 4 | The four stops a request makes, and which one rejects it |
| `middleware-code` | bento | matrix | dark | — | The route, the handler, and what the handler stopped doing |
| `gatekeeper` | statement | bento | light | 3 | Three rules for where a check lives |
| `validators` | dense-list | blueprint | dark | 6 | Six libraries, and when each earns its place |

`middleware-code` says "1 line of middleware" and sets no `count`: the one is a line of code, not an
item in a list, and `count` is checked against what the card draws.

## Not made

- **A benchmark card.** The source makes no performance claim and inventing one would be the wrong kind
  of specific.
- **A "validate at the database too" card.** True, and it is in `lifecycle` as the last stop, which is
  the right amount of room for it.

AdonisJS validates in the controller by design, which contradicts the headline if it is read as a rule
rather than a list. It stays in, sixth, saying exactly that — a card that only lists the agreeing cases
is an advert, not a cheat sheet.

## Re-cut as individual posts (2026-09-21)

The standalone pass in the morning fixed what a card *referred* to. This one fixed what a card
*says it is about*, so every card here can go out on its own day, in any order, with no sibling
and no caption. The rules are in `skills/new-image/references/design-rules.md` § Every card
stands alone; `npm run check-standalone` fails the render on a breach.

- Dropped the `eyebrow`. The subject now lives in the headline, where it survives being seen at thumbnail size.
- Rewrote 2 headlines to name the subject:
  - `gatekeeper` → 3 rules for where validation should live
  - `lifecycle` → The 4 stops a request makes before your handler
