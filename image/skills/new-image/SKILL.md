---
name: new-image
description: Turn a video, an audio file, a URL, a document or pasted text into finished branded social-media graphics (HTML/CSS layouts rendered to PNG by Puppeteer), in a configurable matrix of ideas x layout variants x aspect ratios, with per-platform post copy. Use when someone says "/new-image", hands over a recording or a link, pastes text and asks for a post, or asks for social graphics, carousels, a design for Instagram/LinkedIn/X, or variants of an existing design. Asks which brand, proposes post ideas for approval, writes the copy for approval, then renders, reviews and delivers projects/<slug>/.
---

# /new-image

Source in, posted-ready images out. The engine lives in `image/` (`core/`, `renderer/`,
`assets/`; brands in the repo root's `brands/`); every run is a folder under `projects/<slug>/` with its own source, spec, renders and copy.
Nothing here works outside the repo, so locate it first: the checkout that contains this skill
(`git rev-parse --show-toplevel` when invoked inside it, otherwise
`cd "$(dirname "$(readlink -f ~/.claude/skills/new-image)")/../.."`) and `cd` there before running anything.
If `npm run doctor` reports something missing, run `npm run setup`.

## Invocation dispatch (must happen first)

Parse the whole invocation before doing anything else. Flags pre-answer the questions below.

```
/new-image --brand lifetechfacts --input ~/Downloads/talk.mp4
/new-image --brand personal --text "paste the post here"
/new-image --brand lifetechfacts --url https://example.com/post --ideas 3 --ratios 4:5,1:1
/new-image --project aws-forgotten --layouts quad-grid,dense-list     (re-cut an existing run)
```

| Option | Values | Default |
|---|---|---|
| `--brand` | `lifetechfacts` · `personal` · `braandly` (any folder in `brands/`) | **always asked** — never guessed |
| `--input` | path to a video, audio file, document or PDF | asked |
| `--text` | pasted text, or a path to a text file | — |
| `--url` | a web page to read | — |
| `--project` | slug of an existing `projects/<slug>/` to resume | new project |
| `--ideas` | how many distinct post ideas to draw out of the source | `1` |
| `--variants` | how many layout variants per idea | brand default (3) |
| `--layouts` | pin the layouts instead of letting the skill choose | chosen per idea |
| `--ratios` | `4:5` `1:1` `9:16` `16:9`, comma separated | brand default (`4:5`) |
| `--carousel` | render the idea as an N-slide carousel | off |
| `--font` | `inter` `jakarta` `nunito` `space-grotesk` `bricolage` `koho` | **always asked** — never defaulted |
| `--looks` | design directions, comma separated: `diagram` `glow` `magazine` `pop` `poster` `retro` `swiss` `whiteboard` (or `dark`, the original library) | **always asked** — never defaulted |
| `--topic` | the chip in the header (e.g. `AWS`) | inferred |
| `--scale` | Chrome deviceScaleFactor: 2 = 2160x2700 for a 4:5 | `2` |
| `--model` | whisper model: `tiny.en` `base.en` `small.en` `medium.en` `large-v3-turbo` | `medium.en` |
| `--title` / `--slug` | project title / folder name | inferred from the source |
| `--no-copy` | skip `copy.md` | copy on |
| `--social` | `off`, or a comma list of networks for `social/<id>.md` | asked; default the eight |
| `--post` | after the review, prepare SocialPilot **drafts** (still asks before creating any) | off |

## Questions (ask with AskUserQuestion, as few calls as the four-question limit allows, only for what the flags did not answer)

1. **Brand** — which account this is for. List the folders in `brands/` with their names and handles.
   **Never infer this from the content.** If the flag is absent, ask; if the user names a brand that has no
   folder, offer to scaffold it with `npm run new-brand`.
2. **Shape of the run** — one idea in several layout variants (the default: pick the best design), or
   several separate ideas from one source (mining a long video), or a carousel.
3. **Ratios** — which aspect ratios to export. Default to the brand's.
4. **Design directions** — which looks this run may use. **Always ask, every run, even when the brand or a
   previous project has a default.** `multiSelect`; offer the kept set (renderer/project.js `LOOKS`):
   *diagram* (white, pastel boxes, arrows) · *glow* (soft colour fields, frosted cards) · *magazine* (cream,
   serif headline, one red) · *pop* (colour-blocked grounds, cream cards, stickers, character) · *poster*
   (one solid ground, huge Anton capitals; palettes cobalt, red, cream, mint) · *retro* (Win95 dialogs) ·
   *swiss* (white, black, signal orange) · *whiteboard* (sticky notes, marker). AskUserQuestion takes four
   options per question, so ask it as two questions of four, both multiSelect; `dark` comes through "Other".
   Pass the answer to `npm run new -- --looks a,b,c`. Every idea's `style` then comes from the chosen
   looks, rotating so no two cards in a set share one (`pop` also means the `pop` layout).
5. **Font** — the headline and body face for the run. **Always ask, every run.** Single select from
   renderer/project.js `FONTS`: *inter* (each style keeps its own faces) · *jakarta* (Plus Jakarta Sans) ·
   *nunito* (rounded) · *space-grotesk* · *bricolage* (Bricolage Grotesque) · *koho* (the thumbnail font).
   Four options per question: offer the four the user is most likely to want and let the rest come through
   "Other". Pass it as `npm run new -- --font <name>`; it lands in `project.js → font`, and an idea may set
   its own `font`. A style's marker or mono accents (Caveat, Plex Mono) stay.
6. **Social copy** — write per-network post copy for the finished images into `social/<id>.md`?
   `multiSelect`, four groups, all ticked by default: *YouTube (title + description)* · *Instagram + TikTok* ·
   *X + LinkedIn* · *WhatsApp status + WhatsApp/Telegram post*. Anything else (Facebook, YouTube Community)
   comes through "Other" as a free-text list. `copy.md` is still written from the brand's own `platforms`;
   do not ask about that.

Do not ask anything else up front. Everything after this comes from the source.

## Output directory

`projects/<slug>/`. If it exists and the user did not ask to overwrite, `npm run new` falls back to
`projects/<slug>-YYYYMMDD-HHmm/`. Deliverables land in exactly two folders, `out/design/<idea>--<layout>--<ratio>.png` and
`out/carousel/NN--<slug>--<ratio>.png`, PNGs only (`npm run render -- --html` keeps each page's
HTML beside it when you need to debug one), the post copy in `copy.md`, the per-network copy in `social/<id>.json` + `.md`
and the run record in `manifest.json`. Those are the render's working folders. What the user gets is one folder:
`review` and `social` link every card (`card-<idea>.png`), carousel slide (`carousel-NN-of-MM.png`), the contact sheet
(`0-contact-sheet.png`) and all the post copy (`<slug>-copy-posts.md`) into the repo root's `projects/<slug>/deliver/posts/`,
beside the video's `deliver/video/`, or into this project's own `deliver/` when there is no video of that slug.
Hand the user that folder.

---

## Step 1 — Read the source

**Read:** [references/step-1-source.md](references/step-1-source.md)

```bash
npm run new    -- --slug <slug> --brand <brand> --title "…" --looks <chosen,looks> --font <font> [--ratios 4:5,1:1]
npm run ingest -- --project <slug> --input <file|url>      # or --text "…"
```
A video or audio file is transcribed with whisper.cpp into `source/transcript.txt` + `source/vo.json`;
text and URLs land in `source/source.md`. **Read the transcript back to the user and fix mis-hearings
before using it** — a wrong product name becomes a wrong headline on every variant.

Then answer the rubric in the reference: what is the claim, what numbers are real, what products are named,
what would stop a scroll, what does the audience already believe.

**Gate:** source in `source/`, transcript read and corrected, rubric answered in your notes.

## Step 2 — Ideas

**Read:** [references/step-2-ideas.md](references/step-2-ideas.md) and [references/design-research.md](references/design-research.md) (what performs, and the design directions)

Write `ideas.md`: one row per candidate post — hook, angle, which layout fits and why, and what makes it
worth posting. Propose more than asked for, so there is something to reject.

**Gate: the user picks the ideas.** Stop, show the table, ask. Do not write `content.json` before they do.

## Step 3 — The spec

**Read:** [references/step-3-spec.md](references/step-3-spec.md) and [references/layouts.md](references/layouts.md)

Write `content.json`: for each chosen idea, the headline, kicker, items with their icons and fields, the
callout, the layout variants and the ratios. Fetch any icons the spec names
(`npm run assets -- --project <slug>`). Then:

```bash
npm run render -- --project <slug> --dry     # shows the matrix without rendering
```

**Gate: the user approves the copy.** Show the headline, kicker and every item line as plain text — they are
approving words, not JSON. `--dry` must list the renders you expect.

## Step 4 — Build, review, deliver

**Read:** [references/step-4-deliver.md](references/step-4-deliver.md)

```bash
npm run review -- --project <slug>     # probe + render + contact sheet
npm run copy   -- --project <slug>     # per-platform post copy → copy.md
```
**Look at the contact sheet, and at every PNG you intend to hand over.** The probe catches overflow and
missing icons; it cannot tell you a design is ugly or that the hierarchy is wrong. Fix, re-render, repeat.

**Gate:** probe reports 0 layout issues and 0 load errors; every PNG looked at; `manifest.json` written;
`copy.md` within every platform's limit (the file flags anything over).

## Step 5 — Social copy (when asked)

**Read:** [references/step-5-social.md](references/step-5-social.md) and
[references/social-writing.md](references/social-writing.md)

```bash
npm run social -- --project <slug> --rules
npm run social -- --project <slug> --init --platforms <list>
npm run social -- --project <slug> [--id <idea>]
```
You write every word, one body per network, from `content.json` and the rendered PNGs. The script supplies the
rules, counts every block and fails anything over a network's hard cap. This is not `copy.md` and it does not
touch it.

**Gate:** `npm run social` exits 0 with zero `⚠ OVER`, and no two networks share a body. Markdown only:
nothing is posted from here.

## Step 6 — Drafts (only when asked)

**Read:** [references/step-6-post.md](references/step-6-post.md)

Only when the user asks for it. `npm run post -- --project <slug>` resolves the brand's connected
accounts and writes `post-payload.json`; it sends nothing. Then show the plan, **ask**, and create
**drafts** with `mcp__claude_ai_SocialPilot__CreateDraft`.

**Gate: the user approves these specific drafts.** Never `CreatePost`, never `scheduleDateTime`,
never a brand other than the project's.

---

## Laws (apply to every image)

- **One idea per image.** If it needs two headlines it is two posts.
- **Copy is written, not assembled.** `social.md` comes from reading the item, never from stitching
  `content.json` fields together. `post.js` reads `copy.md`; nothing in the social path writes to it.
- **Legible at thumbnail.** The headline must read at 25% — that is how it arrives in a feed. Check the
  contact sheet, which is exactly that size.
- **Text lives in `content.json`.** Layouts own markup and geometry; they never hardcode a word.
- **Deterministic.** No `Date`, no randomness, no network at render time. The same spec always renders the
  same PNG.
- **Show the thing.** If the copy names a product, use its real icon from `assets/icons/`; never filler art.
- **Fit is a gate, not a hope.** An image that overflows its safe area fails the build. Do not raise the
  capacity to force something in — cut the copy or change the layout.
- **Sentence case** in chips, subtitles and item labels. The key phrase of a headline goes in `<em>`.
- **Icons from official sources** (AWS Architecture Icons, simple-icons, Lucide). Every download is logged
  in `assets/SOURCES.md` by `npm run assets`.
- **The brand is explicit.** Never guess which account a post is for, and never mix two brands' chrome in
  one run.
- **Nothing is published.** Drafts are the ceiling, and even a draft is created only after the user
  approves that specific post. No scheduling, no publishing, no exceptions.
