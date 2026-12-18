# House rules

The user's standing decisions from past videos, by topic, current rule only. They apply to every run of `/new-video`,
`/new-thumbnail` and `/color-grade`, on any machine, on top of the step references. Each rule names the review it came
from so an edge case can be judged rather than guessed. The dated notes behind them are in `house-rules-log.md`
(history, not read by default); where the two differ, this file wins. Conflicts between old notes were settled with
the user on 2026-12-18.

## Asking and approvals

- **Question order when footage is handed over:** colour grade first, then raw or edited (+ the script), then the rest
  (docker-vs-kubernetes). Approvals in the same order: grade pick, take list and pacing, the cut, then the build. The grade review runs on the raw
  (`--review --input <raw>`); the full grade applies the pick to the cut (`--input projects/<slug>/aroll.mp4`), then denoise.
- **Always ask the outro** (question 6, first batch, never skipped). Default: NO music; the song only when he asks
  (ai-concepts: "unless asked, don't ever include it"; confirmed 2026-12-18). When asked, it rises over 3.5 s from the
  outro slide and fades 2.5 s, with no pop bed under it (`sfx.outroBed`, `outroFx: false`). The options always include
  the **personal brand outro** (core/brand.js handles + the Braandly box). In review notes a terse "no X" usually reports
  that X is missing (what-makes-computer-faster: "no outro song" meant add it); ask when unsure.
- **Look and animation are a prompt, every video** (sql-injection-xss). List every shipped theme (`grep -H "theme:"
  projects/*/project.js`), propose 3-4 directions that differ from ALL of them in both look and motion (name the
  closest past theme and how this differs; flag any borrowing), RENDER each as a real look variant (clips + a comparison
  sheet in `projects/<slug>/looks/`), check every mp4 and poster, then copy the folder and ask look AND animation as
  separate questions (multiSelect for mixes) in the same message. No progress hand-offs during a look round
  (vertical-vs-horizontal-scaling). Never start a build before his answer. Propose dark looks unless he asks for light.
  He often picks two variants: illustrated look for analogies, tech look for UIs and diagrams.
- **16:9 decks: ask the title position**, top or left; default top, never left silently (`PROJECT.layout`). Compare the
  other layout as a `--variant`, never over the original renders.
- **Overlay style is his pick per video** (2026-12-18): offer varied columns (composed card, stat hero, quote, small UI)
  or the icon-row stack, both on solid boxes. State the 9:16 face card position at the gate (see Vertical).
- **Picks wait for him; phases only report** (database-indexes). After a render, report what was done, the full paths
  and copy the folder (`printf '%s' <dir> | pbcopy`; never `open` unless asked). AskUserQuestion only for picks that
  block the work (take lists, looks, grade variants), never right after a phase.
- **Never delete renders without asking** (2026-11-04). Candidates, variants, directions and drafts stay until he
  approves that exact deletion in his own words. Exceptions he asked for: a master deletes the project's previews, an
  approved step deletes its own review clips (`grade --approve`, `rough-cut --approve`), a new preview deletes older ones.
- **A rejected redesign goes back to the version he last approved**, not the round before the latest (laravel-rust-go 6).
  Keep a copy of a slide before any redesign round; when unsure, show both posters.

## Look and motion

- **One background per video**, moving slowly and always visibly (grain, drifting props, scenic motion; never a still
  picture, never a plain dot or line grid). Theme marks stay in the margins at ~5%, never behind words. Analogy props on
  the ground only while that analogy plays (why-developers-make-content). Never a full-frame moving element with
  `will-change` (it made Chrome drop panels on long 4K captures).
- **Calm, readable motion.** No constant wiggle, boil or jitter (race-conditions). No flash entrances: boxes land with a
  fade and a short drop, never a tint (probe FLASH). `PROJECT.entrance = 'draw'`: boxes draw their outline as they fade
  up, through the whole video (fx rise/pour/drop; pop/fade/slam for badges and stamps).
- **Transitions are fast and part of the alive kit** (encryption-vs-hashing, ten-layers-of-caching-2): slide pushes
  0.25 s (`transitionDur`), paired so the next slide arrives with its headline up while the old one leaves (no empty
  frame; probe XFBLANK). `xf: 'cut'` only at a splice or a deliberate continuity cut. A line that adds to the diagram on
  screen builds on that slide; the same diagram is one slide with animated states; repeated layouts are one slide with
  no layout shift (probe SHIFT).
- **Content at eye level:** `vcenter: true, vbias: 0.3`, never dead centre. Use the space: content boxes fill to
  safe.b (horizontal top layout: y 188-870, 1680-1720 wide via `PROJECT.grid`); phones, charts and diagrams large.
- **Something new enters at least every 7 s of speech** (`timeline --check` STILL); long holds keep moving (bars stream,
  meters track). Progress bars over the face crawl about one small step a second.
- **A new theme gets a name nothing uses** (`ls core/styles core/templates`), and four traps: (1) `#stage.theme-x`
  backgrounds break alpha captures, add `#stage.theme-x.transparent{background:transparent}`; (2) theme `.caps` needs
  `width:max-content`; (3) copy the cast and fx blocks from lanes.css; (4) borrowed redline.css hides other over cards,
  re-show yours. Check frames inside each face window and `renders/beats/sheet.png`.

## Layout and readability (probe must read 0)

- **Accessibility:** WCAG AA contrast (4.5:1, 3:1 for large text), no type under 16 stage px, padding inside every
  panel. Probe CONTRAST / TINY / TIGHT, plus overlay copies of face windows. Text on dark ground takes light ink; never
  blend ink into the ground. Text keeps its ink inside coloured fills; orange cards are deep orange with white words.
- **No overlap, no overflow:** OVERLAP, SPILL, CLIP, CLIP-UI, WRAP, NEST (8 px inside a box, 16 px for pills in a card),
  COLLIDE (no pill straddling a panel), SVGTEXT/SVGSPILL/SVGCLIP, SPLITGAP (16 px off the split divider and frame edge),
  VIEWCLIP/VIEWPIP (re-measured in the view a slide plays in, pip corner empty of boxes too), ICONALIGN, CLASS (`.cur`,
  `.lt` reserved), FILEICON, AVATAR, PILLCASE, ALIGN, CAPBLANK, FLASH.
- **Pills and rows:** sentence case (code and lowercase names excepted, `probe.lower`), centred or aligned under their
  block (cls `cx`), filled icon chip + text, never a left accent bar. Rows line up on their centres. Labels never sit on
  an arrow; one type size per diagram, never squeezed with textLength. Tracker labels one line, one size.
- **Handwriting only for headlines** in hand-drawn looks; labels and diagram text in Inter / JetBrains Mono.
- **Statement slides get a frame:** takeaways as framed cases, never bare lines.

## Diagrams, analogies, illustrations

- **Diagrams are solid and colourful** (race-conditions): solid tinted boxes with a bright edge, one hue per part, never
  chalk outlines, labelled, no empty decoration. Illustrations stay simple: one idea lit at a time.
- **Arrows guide every flow**, drawn on along straight visible paths with a head at the tip; requests move as arrows or
  hopping pills, never dots easing on curves (reverse-proxy). One arrow per hop, in the gap between two cards, after its
  card is in; it touches what it connects and ends on a target. A route not taken stays drawn, muted. LB shows an arrow
  to every backend and keeps fixed arrowheads. A check goes to the thing that checks. Graph edges stop at node edges.
- **Analogies:** drawn realistically (a real smart thermostat, a floor plan from above for restaurants), or as real app
  UIs (a group chat on an iPhone). The hook never spends the analogy: marks and "?" slots until it is taught
  (docker-vs-kubernetes). A taught tag rides quietly on every later panel; a taught set stays on screen (a strip) and
  turns the card it is about.
- **Curiosity gap:** lists, trackers and agendas show "?" until each item is said, each "?" where its value lands. No
  heading, answer or figure enters before its words; a question line shows the question first. Results stay hidden until
  the results line.
- **Counted terms pop big** then fly into the counter (ai-concepts). Every on-screen count rolls (data-ct), >= 1.2 s for
  a price. A progress tracker on long explainers (current stage named, later ones "?").
- **Name more than the voice:** a scene naming one or two tools shows real alternatives as dashed "also" chips, on the
  face card too. When the voice names two things, both are drawn. Acronyms get their expansion. A closing checklist may
  carry accurate extra items to fill its columns. Part 2 recaps say what part 1 covered; no "you are here" marker
  unless it is.
- **Specific shapes:** a B-tree looks like a tree; git history is a git graph (coloured lanes into a merge commit, no
  arrowheads); stacks drop new layers from above; scales hang on strings; strikes draw left to right, one per text line,
  4 px past each end; bars stay rounded at every fill; meters read believable numbers; monitor claims are live graphs;
  fintech never shows a negative balance; tickets look like real tickets; a spinning group's guide circle is the orbit
  plus the dot radius; three-zone rulers are green / amber / red.
- **Small specifics that keep coming back:** a choice with modes shows the modes as equal aligned chips, each lit on its
  word with what it does (`git reset` → `--soft` `--mixed` `--hard`); mention the general form, not only the default
  (`stash@{n}`, not just the last stash); images carry a full registry path (`docker.io/<org>/api:1.0`, never
  `myregistry/…`); an agenda over the face is a numbered list read top down, "?" until each stop is named (kind
  `steps`), never a strip; every icon slot shows its icon (a sized `<img>` inside the slot, never an empty slot);
  transformations keep the source visible (running → run); commit graphs label their story commits (A, B, C) and a reset
  leaves a dashed ghost; status letters (M / D / A / U) are explained where they appear.
- **Characters** come from the cast (DiceBear, Fluent emoji), never inverted (light sticker outline, light card under
  black-on-white avatars). UI people are licensed real photos, never initials (probe AVATAR). Named founders/CEOs use
  their real headshot, logged in SOURCES.md.

## Real UIs, code and pages

- **Mock-ups pass for real screenshots** (race-conditions): iOS status bar, nav and tab bars, system font, real density,
  real icons, realistic data. Look at two or three real apps of the kind first; rebuild named products from a fresh
  capture (`assets/ref/`, SOURCES.md), checked icon by icon, small toggles included (ci-cd). Dashboards: charts, tables,
  KPI deltas on near-black (never #000), no empty regions, one-line names (ellipsis). Zoom only where something is read
  or clicked, >= 1.3 and capped ~1.5.
- **Phones are accurate iPhones** (Dynamic Island, side buttons, real app icons in the dock). Flows start on the home
  screen and tap through, each tap a click; every load shows a skeleton, never a spinner, never instant; ~1 s between
  taps. Screens match the story moment (after a booking, the confirmation). Two apps never share data.
- **Every user-facing event is a real UI** (sql-injection-xss): an email in a mail client, a failed login on the sign-in
  page, a pop-up as the browser's own dialog, an alert as a phone notification. Errors are real captures (Chrome's page,
  real curl / node output). A made-up brand gets a designed logo used everywhere.
- **Logos for every named company or tool** (official sources; fetch what simple-icons lacks with Puppeteer and log it);
  black marks get a light tile on dark rows; rows without a brand get a Lucide icon. Docker Compose = the octopus.
- **Web pages by purpose** (2026-12-18): a page the video quotes or cites (blog, benchmark, docs, release notes) is a
  real capture (`npm run capture`), shown whole in a browser window that opens on content (probe CAPBLANK), scrolls to
  each phrase and highlights it as said; a benchmark shows every entry in the source table's order, unless he states an
  order for a focused comparison. A product or app the story uses is rebuilt in HTML from a fresh capture and scrolls
  like a visit. Browser bars show the page's link. Page areas clip to the window's rounded corners. Scrollbars wherever
  content scrolls.
- **Code is real and checked** (reverse-proxy): complete files in `projects/<slug>/code/`, `npm run check-code` 0 FAIL
  (SQL runs on a real Postgres), UNCHECKED raised with him. Slides read `CODE[file]`, never retype. App code is
  TypeScript, real-sized, in production-shaped multi-file projects; plain demos are `app.js` with `"type": "module"`.
  Prettier formatting (printWidth 80), JSON pretty-printed, one block per line; the editor fits its longest line, code
  22-24 px, editor given the width; a file shown whole or not at all.
- **Code in real app UIs:** VS Code Dark Modern, macOS Terminal, Chrome + DevTools. Material Icon Theme for every file
  type (probe FILEICON) and the status bar names the real language mode. Code types character by character; creating a
  file types its name in VS Code's new-file box. The typed line stays in view, the view scrolls like the real app and
  lands with two lines of context; typing finishes before the line is explained (up to 160 chars/s). The lit line is the
  one creating the element on screen. Same file on consecutive slides stays put and only types the new lines. Terminal
  output keeps the tool's own layout and OS. A command shown gets arrows naming its parts. Agent terminals type
  `claude "…"` or `codex "…"`.
- **Names on screen:** never the user's own name or handle; a fresh neutral made-up name per video (Leo, Mia, Sam,
  Nora…), never Nigerian names, never josh again; `PROJECT.prompt`.
- **The channel page** (@lifetechfacts) is captured fresh per video, light mode, whole, still (no scroll), no view counts
  or dates, with the newest upload first (a finished but unpublished video included). It appears only on the sign-off;
  the mid-video subscribe is the bar alone. Braandly on screen = braandly.com + a real capture.

## Sound

- **Pops only on listed points:** a numbered beat series and each slide's hero beat (`sfx.pops = 'list'`); other
  landings stay silent (ai-concepts 7). One element per hero beat.
- **Typing always clicks, measured from the page** (`npm run sfx` runs typed.js every time); never fake typing with a
  width reveal. No key clicks where no typing is visible (over the face, show a small Terminal via `over.term`).
- **Every press is a UI press:** a pressed state (darker, scale .97, ~0.14 s) and a recorded click (GL_CLICKS / `A.press`,
  `data-btn`). The cursor is a 24 px macOS arrow that turns into the hand on clickables.
- **Errors play the error sound**, never a pop (`data-sfx="err"`, red error text found by sfx-marks); value flips
  rattle; counts tick. Whooshes are placed by `npm run sfx` on every view change and scene push, onset on the first
  moving frame, none where nothing moves. Re-run sfx after every timeline.
- **Subscribe bar:** on the slide that says "subscribe" (mid-video too), on his face, bar big at bottom centre over an
  overlay-box (no gradient); `lead` 2.98 s so Subscribe clicks on the word, channel sting from the bar's start, the
  notify menu clear of text. Every subscribe line stays on the face even if he glances away.

## Timing and holds

- **Timing comes from the voice, per word** (cue sheet Beats, 0.10 s lead). Something new by 7 s; an answer enters on
  its words.
- **End states hold 1.0 s after the last item settles** (beat + 0.6 s; `timeline --check` endHold, laravel-rust-go 1;
  confirmed 2026-12-18). Fix by timing first (move the boundary into the next line's slack, merge continuation slides);
  `pauses --suggest` holds only as a last resort, each <= 0.7 s, placed in the quietest 10 ms of the silence, listed at
  the handover. Never a reversed "bounce" hold near the face.
- **Code on screen gets reading time:** ~2 s on every finished command before the slide leaves; code the voice only names
  gets silent holds (cheat sheet 5 s per card, quick-fire 3 s).
- **Start and end on the voice:** the first voiced frame within ~0.05 s of frame 0 (`PROJECT.trimHead`, measured before
  the first preview); `PROJECT.end` ~0.2 s after the last word (laravel-rust-go 6). The deck ends exactly with the
  footage. The slide after a splice starts on the splice with `xf: 'cut'`; the intro cuts in a silence on a boundary.
- **No split-second slides:** no slide shows for under 1 s at a face edge; pin boundaries, run a window into a splice.

## Footage, face windows and views

- **Views are named** (core/views.js): deck, face, overlay-fade, overlay-box, split-left, split-right, pip. Use the names
  in storyboards. Splits sit on the LEFT; a face-right split becomes a pip. Pips are rounded squares, crop measured on
  the face (Vision), the deck kept full width with the box over an empty corner (a small live panel fills the corner
  while the box is out).
- **Where the face shows** (why-developers-make-content 5-6; confirmed 2026-12-18): wherever he looks at the lens the
  slide shows his face, never full graphics; full graphics only where he reads or looks away. [SHOT] markers in the
  script and the shot map (`npm run shots`) propose; gaze (scripts/gaze.swift → gaze.csv, lens-runs.py, eye sheets) trims
  edges (ramps included: open ~0.3 s into a lens run, face gone ~0.8 s before it ends, edges 1 s+ from a slide start and
  end) but a score alone never turns a slide FULL; his word on a slide wins over the numbers. Keep views he approved in
  earlier reviews. Re-measure gaze after every re-cut; calibrate `--dark` on his labelled spans when the 2-means split
  is wrong. His review times are preview times (footage + intro after the splice); confirm the clock against a frame.
- **Which view** (laravel-rust-go 3): overlay only on the first slide, the subscribe slide(s) and the outro; every other
  lens moment is split-left or pip, mixed (a video with only overlay and split is missing pip). A full-graphics slide he
  delivers to the lens becomes a pip. The hook opens on overlay unless the script or he says full graphics or split.
- **Window edges** (2026-12-18): one face window per slide, never out and back; it may end mid-slide before a look-away
  when the slide keeps >= 1 s of deck and the return is clear of the push-exit; asides and the subscribe line run to the
  slide's end; a window opens as he turns to the lens, ramp included (never on him reading).
- **Every view change moves, 0.25 s** (2026-12-18): splits wipe (`split.wipe`), overlays push, pips slide, split → pip
  morphs, pip → overlay grows; in/out 0 only between two face views, at the splice and at the very end; never a
  dissolve. Reveal edges sit exactly on timeline slide starts (`npm run dual` refuses 1-50 ms off).
- **Overlay windows:** text on the LEFT in solid boxes, no gradient fade (ci-cd 1), column <= ~680 px from x 60, clear of
  the face and his cap, top-aligned ~160 px down so it never re-centres. Footage unzoomed by default; reasons or a column
  near his cap get 1.08x (`zoomX .4`). Any glyph or label on footage sits in its own chip. Helper items draw nothing.
  Full-camera windows always carry motion graphics, never a tag alone; a hook that opens on the face carries its card from
  frame 0 with an animated icon row (`over.ill`, `over.from0`), and the closing face windows call back to the analogy.
- **Splits** fill their panel (own compact layout, never the slide shrunk), face centred on his body with headroom.
- **Screencasts:** the footage carries the demo; cards only with new info, never over code being typed; heading across
  the top; `sourceFit: 'contain'` for non-16:9.
- **A soft take** is restored in the grade (`--restore-review`, light or medium), never sharpened afterwards.

## Cut, voice and audio

- **Raw footage:** always ask raw or edited; raw goes through `npm run rough-cut` against the script, the take list
  (`source/takes.md`) is approved before `--stage cut`. Takes are judged on the verbatim reading (clean beats fluffed).
  Clean off-script ad-libs stay.
- **Cut to the script, word by word** (localhost, why-developers-make-content): never inside a word, no repeats, no
  dead-air joins, no off-script fragments (cut out, never dipped), no clipped edges (check sibilant energy). The pipeline
  finds and fixes these itself (heardBack, chunk sweep, verbatim verify) and verify must read clean before he hears it.
  His review notes become labels in `source/review-notes.json` (`npm run cut-eval`).
- **Pacing = his edits' band** (`/cut-pacing`, house.json): sentence pauses ~0.31 s (0.15-0.45, never > 0.6), ~169 wpm,
  comma joins ~0.3 s, spoken lists ~0.10 s between items; in-band pauses kept whole, room-tone crossfades, plain hard
  cuts, no punch-ins; a pause note means the audio. Never speed the voice. An extra beat comes from the raw take's own
  silence first.
- **Denoise only after measuring:** floor below ~-52 dB keeps the original; otherwise one DeepFilterNet pass `--atten 24`,
  no `--expand`, highpass 80 Hz; full strength only if he still hears noise. Never on a finished mixed edit (level
  only, `--atten 0`). Voice at -14 LUFS, even across shots (per-shot gain, spread <= 1 dB). A reported glitch: read the
  raw take first.
- **Cloned voice:** `/voice` (ElevenLabs PVC, profile in assets/voice/profile.json).

## Colour grade

- **Grade by measurement, asked first** (`/color-grade`): `--review` on a clip where he talks to the lens, 1 = house
  grade (natural, temp -20, tint +7), he picks, then the full grade. Review folders hold videos and PNGs only, no .cube.
  Skin saturation capped at 1.2x; forehead/nose shine down with `skin_shine` (-70). After the rough cut, before denoise.

## Vertical and social cuts

- **Every 9:16 video <= 512 MB** (config caps it); 16:9 masters keep 2 GB. Never an .srt for social; captions burned in
  without punctuation (`captions.punct: false`; the master's srt keeps it). Cross-check every captioned video: a fresh
  whisper pass + script diff; his corrections win.
- **Safe zones:** readable content inside x 60-940, y 220-1500 (`GRID.mobile`); exceptions: hook band 0-124, captions
  from 1560. Give measured numbers when a request conflicts.
- **Face cards on 9:16** (2026-12-18): default at the caption spot (foot 1440, captions drop to 1470 in face windows),
  named at the storyboard gate so he can flip it (top 220 / bottom 1320). Full face + one solid card; splits may put
  graphics on top with the face docked at the foot, mixed with overlays and pips. `PROJECT.sourceX` centres the crop on
  his face. 9:16 outros use the personal brand from core/brand.js, handles written out.
- **Social cuts:** preview first, every cut. Open on the face when the master does, hook slides as overlays (cover pick
  is the face). Over-face graphics never cover the face (measured, > 2% refuses the cut). Face zoomed out (~0.6), clean
  A-roll. Check the master's clock against vo.wav (`splice.shift`) and measure every span edge.
- **A best-of** is one coherent, self-contained story: few long spans (2-3 edits on paragraph breaks), never one item of a
  numbered series or a callback to cut material (drop orphaned tags with `pos.drop`), walks a numbered series in order,
  never jumps step numbers ("Step N ·" is stripped in cuts), never centres on a topic the channel already covered.

## Renders, files and delivery

- **Preview before every full render** (masters and social cuts), all previews in `renders/previews/` as
  `<slug>-<variant>[-reveal]-preview.mp4`, deleted by the
  master; notes on an approved master go straight to a new master. Scan every master for single-frame drop-outs.
- **Outputs in one flat folder** with descriptive names (`0-` for review sheets); social cuts all in the first cut's
  folder; never link into `deliver/` by hand. Looks and thumbnails live inside the project (`<slug>/looks`,
  `<slug>/thumbs`).
- **Delete what a pick made unused** (2026-11-28): rejected looks, superseded previews and test clips, intermediate
  A-rolls; never a file a running render reads. `npm run tidy` keeps `source`, vo.json's audio and, while the video is
  being made, the pauses inputs; once the master is done the pauses input may go (`npm run pauses` then says so).
- **Hand over `projects/<slug>/deliver/`** (video/ + posts/, refreshed by dual, social-cut, social and image review), and
  copy the folder path.
- **Verify spoken numbers** against the primary source before the storyboard gate; record it in SOURCES.md.

## Engine notes (from reviews)

- **His own lens times are exact** (reverse-proxy 3): windows start and end on the times he gives, mapped to deck time and
  shifted for pauses, never trimmed or snapped.
- **Run `npm run captions` before `npm run dual`**: without captions.json dual renders none and says nothing. Re-run after
  every transcript or timeline change.
- **A window that must end mid-slide** can get its own slide: a letter-suffixed slug (`13b-…`) is its own slide id, nothing
  renumbers; seed timeline.json from the cue sheet (the project's `source/tl-seed.js`) before `npm run timeline`.
- **Footage that turns unusable inside a split** (a cut to black before the splice) holds its last clean frame
  (`split.freeze`). Scan an edited A-roll for baked-in transitions (`select='gt(scene,0.25)'`) and cut before them.
- **Check masters A and B separately** for every frame-continuity note; in A the outro slide repeats the tagline slide
  exactly (`data.headPre`, item `pre`) and only the subscribe bar joins.
- **Continuations:** a slide with `data.continues` keeps every shared element in place; slides that open on a cut from the
  face show eyebrow and headline from frame 0 (slate `headPre`, tracer `xfin`). Other themes still use the fading push:
  port the pair before reusing them.
- **Subscribe bar details:** the notify menu moves beside the bell when text sits above the bar (`menuAt`); the bar
  publishes its own clicks (`SUB.frame(p, T, o, t0)`); a slide before the subscribe slide never shows it.
- **Captures:** the channel page via captures.json `scheme: 'light'`; a page during a setup line never scrolls far enough
  to show results (TRC.capture `stop`).
- **Social cuts:** when the over column does not fit above the head, lower the band (cuts.json `faceY`, e.g. 560 with
  `faceZoom` 0.6) rather than shrink cards past readable.
- **Intro splice:** put `splice.at` inside the pause before the next line, measured with `ffmpeg -af silencedetect`.

## Thumbnails

- Made with `/new-thumbnail`: research first, directions approved, `npm run thumb-check` on every candidate, shipped by
  `npm run thumb` as one PNG under 2 MB. KoHo only. The ground is the video's own (`BS_GROUND`), never a look-alike,
  never the plum radial; not a question in round one. Ask face on or off. Borrow a competitor's idea, recompose it in the
  brand. A question thumbnail never answers itself (OR or "/", equal light, no winner colour). Text inside the safe box
  (x 96-1824, y 108-972), off the timestamp and hover corners, hook >= 120 px, words >= 44 px (probe THUMB-*). Offer a
  Test & compare trio. Ask before deleting unpicked candidates.

## LifeTech Facts and YouTube copy

- **The name on screen** is one word, **LifeTechFacts**. Handles @lifetechfacts on YouTube, Instagram and Facebook; no
  link-in-bio box, accent blue; a LifeTech Facts project sets `brand.handles`, `brand.box: null`, `brand.accent`.
- **Published videos** (watch-next links; live thumbnail from `i.ytimg.com/vi/<id>/maxresdefault.jpg`):
  - DNS Explained: The 4 Servers Behind Every Page Load, https://youtu.be/cF1y_R49NJM
  - I Disappeared From YouTube. Here's What Actually Happened, https://youtu.be/qxa6_sVpoVk
  - Why AI Forgets: Context Windows Explained, https://youtu.be/dOr7FnwLAIM
  - LocalStorage vs IndexedDB vs SQLite: Which Should You Use?, https://youtu.be/YnKJV6QJ7u4
  - MCP Server Tutorial: Turn Your REST API into AI Tools, https://youtu.be/FIe3RBiwA3A
  - MCP vs API: Why MCP Won't Replace Your APIs, https://youtu.be/ytRfvVsWnBE
  - Learn Every AI Term in 12 Minutes (ai-concepts), https://youtu.be/EcVsa3kXfj4
  - Every Backend Technology Explained in One Click (backend-one-click), https://youtu.be/i8RKMpUtCBc
  - Web Rendering Patterns: All You Need To Know, https://youtu.be/JB2wRNqKZFE
  - The PHP Bug That Made Governments Go Offline (PHP2Shell), https://youtu.be/aLFcdcoWBdI
  - Client - Server Authentication: Authentication Methods Explained (With Pros & Cons), https://youtu.be/k-Be8fVJ3G8 (no project here; watch-next for any auth video)
  - JWT vs Session Authentication: Logging Out Doesn't Log You Out (sessions-vs-jwt), https://youtu.be/QRLxsBZJ1nI
  - localhost vs 127.0.0.1 vs 0.0.0.0: Why Your Phone Can't Connect (localhost-vs-0000), https://youtu.be/G39KXFHXT5I
- **Video ending (16:9)** (2026-12-18): the sign-off slide shows the fresh channel screenshot with the subscribe bar, the
  video ends ~0.2 s after the last word, then the spliced end-screen plate; no separate outro card. Multi-part videos
  carry "Part N" on the hook and "Part N+1 next" on the outro.
- **YouTube copy:** descriptions tease (2-4 lines on the problem, never the answer), then links (watch-next, subscribe,
  Instagram, Facebook), then hashtags. Titles from niche research (`npm run yt-research -- --only scrape`), 3-4 options. No chapters unless asked, never on a
  Short; when asked: 0:00 first, >= 3, each >= 10 s, one per 60-90 s or named topic; a rejected list is fixed by a
  shorter, broader one (check `DESCRIPTION_CHAPTERS` on the watch page).
