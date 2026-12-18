# img — source-to-social-graphics pipeline

HTML/CSS layouts rendered to PNG with Puppeteer, branded per account, exported across aspect ratios.
Every run is a project folder; the engine is shared. Lives in `image/` of the content pipeline repo, whose root is the
video pipeline: run these commands from `image/` (or `npm run image:*` from the root). Dependencies and skill links are
installed by the root `npm run setup`.

## When the user asks for captions or post copy for something already finished
Run the **`/social-copy`** skill (`skills/social-copy/SKILL.md`, linked by the root `npm run setup`). It asks the
brand, the networks and the link, then writes one body per network into `projects/<slug>/social/<id>.md`. Markdown only:
nothing is posted. Inside `/new-image` this is Step 5 and uses the same script. It works on video projects too, by running
the root's own `npm run social`.

## When the user hands over a video, audio, a link or pasted text and wants a post, a design, a carousel or variants
Run the **`/new-image`** skill (`skills/new-image/SKILL.md`). It asks which brand, transcribes or reads the
source, proposes post ideas, waits for approval, writes the copy, waits again, then renders, reviews and
writes the post copy. Do not hand-build layouts outside that flow.

## Layout
```
core/        engine (browser side): canvas.js (ratio presets + families → CSS vars), registry.js (defineLayout/renderSpec),
             fit.js (the auto-fit pass), chrome.js (slim topic header + brand footer), brand.js, style.js (the STYLES table),
             icons.js, highlight.js (the syntax tokenizer), styles/ (tokens · base · console · deco),
             components/ (console), layouts/ (14), skeleton/
renderer/    engine (Node side): project.js (discovery) · config.js (layering) · args.js · assets.js (SVG inlining) ·
             page.js (builds the standalone HTML) · browser.js · capture.js · batch.js (the matrix) ·
             transcribe.js (whisper.cpp) · cli.js. Shared with the video pipeline, at the repo root: ../shared/platforms.js
             (every network: caps, targets, per-network shape strings) and ../shared/social.js (the social render and gates)
scripts/     image.js (the one command) · new-project · new-brand · ingest · transcribe · fetch-assets ·
             probe · review · contact-sheet · preview · copy · social (social.json → social.md, counts + gates) ·
             post (prepares drafts, sends nothing) · setup
../brands/   (repo root, shared with the video pipeline's social copy) five, each with brand.json + assets. Palettes come from the product that owns them:
             lifetechfacts (#3B5A9B, sampled from the reference PNGs) · personal (#42489E, ayomideodewale.com;
             mark available but off by choice) · braandly (#1266F1, braandly-app) ·
             fovero (#1E2350, fovero-web; no handles yet) · convertquestion (placeholder, unusable)
assets/      fonts/ · icons/{aws,brands,lucide}/ · .cache/whisper/ · SOURCES.md
projects/    one folder per run: project.js · source/ · ideas.md · content.json · copy.md · manifest.json ·
             social/<id>.{json,md} (per-network post copy; one pair per idea, beside copy.md)
             out/ is exactly two folders: design/<idea>--<layout>--<ratio>.png and
             carousel/NN--<slug>--<ratio>.png (zero-padded, so the slides sort in reading order)
             gallery/ = the test fixture: every layout at every ratio with deliberately overlong copy
test/        spec (brands, icons) · canvas (args, config, matrix) · fit (every layout × ratio) · render (real PNGs) ·
             social (counts, caps, hashtag placement, the platform table, copy.md left alone)
```

## Commands
```bash
npm run image                                            # THE one command: wizard, then hands to /new-image
npm run setup / npm run doctor                           # tools, assets, skill links
npm run new       -- --slug <s> --brand <b> --title "…" [--ratios 4:5,1:1]
npm run ingest    -- --project <s> --input <file|url> | --text "…"    # → source/ (+ transcript for a/v)
npm run transcribe-- --project <s> [--model medium.en] [--prompt "brand words"]
npm run assets    -- --project <s> | --aws ec2,rds --brands docker | --url tableau=https://… | --list
npm run render    -- --project <s> [--idea id] [--layout name] [--ratio 4:5] [--style blueprint] [--dry] [--scale 2] [--var k=v]
npm run render:all-- --project <s>
npm run probe     -- --project <s>                       # the gate: overflow, clipping, icons, errors
npm run review    -- --project <s>                       # probe + render + contact sheet
npm run preview   -- --project <s>                       # localhost:4173, live reload while editing a layout
npm run copy      -- --project <s> [--platforms instagram,x]      # the old assembled copy.md; post.js reads this
npm run social    -- --project <s> [--rules | --init [--platforms a,b] | --id <idea> | --check]   # per-network copy you write
npm run post      -- --project <s> [--platforms instagram,x] [--layout q] [--image-base https://…]
npm run new-brand -- --slug <b> --name "…" [--brand-color "#…"] [--handles instagram:@x,x:@x]
npm test                                                 # needs Puppeteer's Chrome (~5s)
```
`--project` may be omitted when `IMG_PROJECT` is set or only one project exists.

## Defaults and conventions
- **The brand is always explicit.** `--brand <slug>` naming a folder in `brands/`. Never inferred from the
  content, never fanned out across brands. `brand.json` carries tokens, handles, chrome copy, defaults and
  the brand's `voice`; its tokens become `--c-*` custom properties on `#stage`.
- **One design per post, several posts per source.** A video is not one card. It is a set of them: the
  claim, the mechanism, the failure, the code, the shortlist. Each idea in `content.json` is one post and
  renders exactly one 4:5 card, never a matrix of ratios or variants. **No two posts from the same source
  share a layout or a style** — that pairing is what stops a set reading as one template refilled.
- **Every card stands alone.** The reader has watched nothing, seen no other card, and does not know
  who spoke. No third person speaker ("he", "his", "the creator"), no pointer at the source ("the
  video ends on", "on camera"), no back-reference to another card ("three of those eight", "what
  happened when the first approach did not work"), and **no quote cards** — a pulled sentence with an
  attribution teaches nothing and cannot be saved, so `quote` is a `gallery` fixture layout and a
  failure in a post. A claim from the source is stated as ours; a real outside name stays attributed.
  `npm run check-standalone` fails the render on all of it and runs first inside `npm run review`.
  199 strings across 41 projects shipped before it existed, plus 26 quote cards after it.
- **The headline names the subject; that is what makes a card postable alone.** The second pass read
  every card cold and rewrote 110 headlines that read like "How to make your app feel instant" — true
  of any post, and useless as a promise. Write "4 actions that should never show a spinner", and prefer
  the counted form when the card enumerates. The eyebrow is now almost always omitted: if a card needs one
  to make sense, the headline is wrong. The header lockup still carries the `topic` word and its icon.
- **A series states where it belongs, on the lead card only.** `content.json` declares it as data next
  to `brand` — `"series": { "name": "Improve app performance", "n": 2 }` — and `ideas[0]`'s headline
  reads `Improve app performance #2: <em>Optimistic UI updates</em>`. Every other card in the set is a
  concrete standalone promise with no number and no series name, so the set can go out one card at a
  time in any order. A number in any eyebrow, or in any headline that is not a declared series lead,
  fails. Only the ten `app-ux-*` projects and the `hot-takes` pair declare one.
- **One spec, many designs.** `content.json` holds the words; each layout takes what it needs and ignores
  the rest. Text never lives in a layout.
- **Show the code whenever the topic has any.** A `code` card is the most useful thing this pipeline
  makes, and the audience's own feed is built on them, so a set that could carry one and does not is
  incomplete. The source video does not have to show code: a route with the check in middleware, or the
  same table queried two ways, is fair as long as it is real. Declare `code.lang` (`js` · `ts` · `sql` ·
  `py` · `sh`) and `core/highlight.js` colours it and names the language in the window bar. No `lang`
  means no colouring, which is the right answer for config or log output, never for a real language.
  This holds for opinion videos too: an opinion *about* code is settled by showing the code, and the
  API is a checkable fact rather than the speaker's words. `code` takes an optional `items[]` row
  under the snippet, because a six-line config does not fill a 4:5 on its own.
- **Never write a snippet from memory.** Look the API up — Context7 first, the vendor's docs
  otherwise — and check three things: the call exists and is spelled right, it sits somewhere the
  language allows, and the two halves of a pair name the same thing. All three have already been got
  wrong here: `new Worker('welcome', …)` listened on a queue that `mail.add('welcome', …)` never
  wrote to, and a `useQuery` call was placed at module top level, outside any component. Record what
  you checked against in the project's `ideas.md`.
- **Nothing tiles behind the content.** Every device in `deco.css` is a gradient that varies across the
  frame. A repeating pattern costs contrast on every glyph above it and does it unevenly, so no colour
  check catches the damage; the dot field shipped and was reported as hard to read. `repeating-*` and a
  tiled `background-size` both fail the style suite.
- **The headline is a plain promise; the count is the second line.** "How to make your app feel
  faster", then "5 apps, same rule" as the kicker. Not "5 apps, one rule: do the thing they are
  waiting for, queue the rest" — the two-clause headline with a coloured second half was reviewed and
  rejected: it is long, indirect, and reads as clever rather than useful. Name the topic in the words
  someone would actually search ("app performance", "background jobs"), even when the video never says
  them. A number may open the headline when that IS the plainest form ("7 queue tools, one for your
  stack"), but it is never the point of the sentence.
- **The count is still a checked promise.** `spec.count` is measured against what the card actually
  draws and **fails the render** when the card cannot honour it — a warning among ten cards is a
  warning nobody reads. Set it only when the card enumerates that many items (`blocks` for `bento`,
  `compare.table.rows` for `comparison`); a number about minutes or lines belongs in the words alone.
  The big numeral is dropped automatically when the headline *or the kicker* already states it, so
  nothing says five three times over.
- **Copy is fragments, not sentences.** "Cursor: real-time, big datasets", not "Use cursor pagination
  when you have a real-time feed". Density is what makes a card worth saving, and prose is what stops
  three times as many items fitting. The layouts cannot buy this; only the writing can.
- **A mark must be the thing the item names.** Marks now render in their own brand colour, which makes
  a wrong one much louder: a Redash logo beside "Answer time" is decoration wearing a trademark. Give
  every item a mark that means something, or give none of them one.
- **Three axes, not one. Layout owns structure, brand owns palette, style owns the look.** `core/style.js`
  holds twenty-seven styles, each a row of ground + tone + one graphic device + accent + how much brand chrome
  survives (`full` band · `mark` corner · `none`). Set it per idea (`spec.ideas[].style`), per project, or
  with `--style`. Any layout can wear any style, so two posts on the same topic never look alike. The
  accent paints `<em>`, and `core/style.js` lifts it until it clears 4.5:1 on its ground.
- **Three tonal families: near-black, mid-tone and light.** The library went all-dark once, and the Deno
  set (2026-10) showed the cost: "too dark, samey, no visuals". The **design directions** the user kept
  (2026-10-12) are `diagram` (white, pastel boxes), `glow` (blurred colour fields, frosted cards), `magazine`
  (cream, Fraunces), `pop` (the `pop` layout + `pop-*` grounds), `poster-cobalt|red|cream|mint` (one solid
  ground, Anton, a highlighter block), `retro` (Win95 dialogs, VT323), `swiss` (white, black, signal orange)
  and `whiteboard` (sticky notes, Caveat). Each light one is a style row plus a scoped
  `core/styles/look-<name>.css`. **`/new-image` always asks which directions a run uses, and which font** (`renderer/project.js` `FONTS`: inter, jakarta, nunito, space-grotesk, bricolage, koho; `project.js → font`, overridable per idea); never pick silently. A set alternates **tone**, at least
  two cards in two families on a five-card set (`npm run check-leads` reads the families straight out of
  `core/style.js`). Names are looks, not materials — `paper` is warm graphite. A style may carry its own
  `page`, `card` and a `tokens` patch, applied before `--c-brand` is lifted, so the lift targets the page
  the card actually renders on, and its own `fonts{display,body,mono}`. A light style starts from the
  LIGHT ramp instead of the dark one. Grounds are applied in JS, after `brand.js`, because brand tokens are
  inline properties that beat a CSS class. A look file may only select under `.style-<name>` or
  `.deco-<name>`, which `test/style.test.js` enforces, and a look may re-declare the ramp inside its cards
  (retro's dialogs are black ink on silver) because custom properties inherit.
- **Every card carries a visual, and the probe says so.** `npm run probe` warns, without failing, on a card
  with no visual anchor (sticker, character, diagram, big number, image), on more than 45 words (40 on an
  inner slide, 25 on a cover), on text under 22px, and on a sticker sitting over the words. Stickers and
  characters come from `npm run kit` (Fluent 3D emoji, DiceBear Notionists). The research behind every
  number is in `skills/new-image/references/design-research.md`.
- **The footer band is the brand, and it stays saturated.** `band`/`bandInk` are deliberately absent from
  the dark ramp, so `brand.json`'s own colour survives on every card. They used to be in it, which painted
  the band the same colour as a card: an invisible band. On near-black stock that bar is the only saturated
  colour in the frame and the one thing that says whose post this is at thumbnail size.
- **The headline does not shrink with the body.** `--fit` scales everything; `--hfit` is `--fit` with a
  0.92 floor and is what `.h1`, the count numeral, the eyebrow and the kicker use. A viewer decides in
  about 1.3 seconds and the headline is all they read in that window, so it is the last thing that may
  give way, not the first. Portrait `hSize` is 76px at 1080, over the 60px floor at every fit step; hero
  layouts (`statement`, `quote`, `stat-hero`, `carousel`) multiply it and were rescaled to stay put.
  Headlines run to a budget of **8 words** — `npm run check-standalone` warns past it.
- **Decoration can never move content.** Every device draws into one out-of-flow `.deco` div behind the
  page, so the fit gate stays honest. `renderSpec` rewrites `#stage`, so the layer is re-mounted after it.
- **Chrome is the one thing content overrules.** Handles appear on every standalone design and on a
  carousel's closing slide, so nothing circulates untraceable; a bare `none` only survives mid-carousel.
- **Networks that share a handle share a footer pill.** lifetechfacts is `@lifetechfacts` on all
  three networks; printing it once per network spent most of the band repeating itself and pushed the
  row towards the glyph-only fallback. Three glyphs, one handle.
- **The header names the topic, not us.** It draws `spec.mark` (the technology's own logo) plus the
  topic word, with our mark small on the right — the reader already knows whose feed they are in, and
  the old name-and-tagline band cost 150px of a 1350px card. The footer is untouched and still carries
  all three handles.
- **Nothing in `#body` may shrink.** A flex child that can shrink quietly gets shorter than its own
  content, which paints past the box while the box stays inside the safe area — so the gate sees
  nothing and the card ships clipped. This shipped three times (`.sheet`, `.flow`, `.stack`). Grow
  (`flex:1 0 auto`) or stay put (`flex:none`); never `0 1 auto`.
- **Ratios reflow, they do not scale.** Four families — `portrait` (4:5), `portrait-tall` (9:16),
  `square` (1:1), `landscape` (16:9). A layout declares a capacity and column count per family and omits any
  family it cannot serve honestly. `scale` is Chrome's deviceScaleFactor and changes pixels, never layout.
- **Fit is a gate.** `core/fit.js` steps down a type-scale ladder, then applies the layout's declared
  degradations (`dropSub` → `tighten` → `trim`), and fails the build if it still overflows. **Every
  element under `#stage` is walked**, not a list of classes: the list named `.console` while the box
  that actually clips a snippet is `.cshell` inside it, so an over-long line was cut in half and the
  gate still reported a clean fit. Only `.deco` is skipped, because it bleeds past the frame by design. Never raise a capacity to force
  content in — the failure is information.
- **Deterministic.** No `Date`, no randomness, no network at render time. All SVGs and fonts are inlined, so
  the page is self-contained and the same spec always renders the same PNG.
- **A brand mark is drawn in its own colour.** `npm run assets` records each mark's hex from
  simple-icons into `assets/icons/brands/colors.json`; `renderer/assets.js` publishes it as
  `window.ICON_HEX` and the tile tints from it, lifted only as far as the ground needs at **3:1** —
  the WCAG floor for a graphic, not the 4.5:1 text floor, which washes a logo past recognition.
  Forcing every glyph to one brand blue made PostgreSQL, Snowflake, Laravel and Django the same
  lavender square. A mark with no recorded colour falls back to the brand tint.
- Geometry only from `core/canvas.js` (CSS vars on `#stage`, `window.CANVAS`); every size multiplied by
  `var(--fit)`. Colours only from `--c-*` tokens.
- Icons from official sources (AWS Architecture Icons, simple-icons, Lucide); `npm run assets` logs every
  download in `assets/SOURCES.md`. AWS ships two icon families and the engine tells them apart automatically.
- **Anything fetched from the internet goes through headless Chrome** (`renderer/fetch.js`), never `curl`.
  Vendor CDNs reject plain curl and rotate their URLs: the AWS package URL was hardcoded and started
  returning 403, so `fetchAws` now reads the current link off `aws.amazon.com/architecture/icons/` first.
  simple-icons has removed whole vendors on trademark request (no Amazon, Microsoft or Tableau in the
  package at all), so a mark it lacks comes from `--url <name>=<url>` with an explicit URL, never a search.
  Still nothing at render time: a render touches no network.
- Committed: `content.json`, `ideas.md`, `manifest.json`, `copy.md`, `social/`, `source/transcript.txt`, `source/vo.json`
  and the PNGs in `out/`. Ignored: the raw input, `.whisper/`, `assets/.cache/`, the per-render HTML.
- **Nothing is ever published.** `npm run post` only writes `post-payload.json` and prints the plan; it
  cannot call an API. Drafts are created by the skill, with `CreateDraft` only — never `CreatePost`,
  never `scheduleDateTime` — and only after the user approves those specific posts. Approval does not
  carry from one post, or one session, to the next. Posting across brands is refused: the PNGs carry
  the project's logo and handles.
- The console mock (`core/components/console.js`) is vendor-neutral. `skin` (`aws` · `plain` · `dark`)
  changes the palette only; structure is identical, so any brand can mock its own dashboard.
- Before declaring a set done: `npm run review` clean, **every PNG looked at**, `npm test` green.
