# House rules: review log (history)

The house-rules file as it stood on 2026-12-18, before it was rewritten by topic: every dated review note, verbatim.
This is history and is NOT read before a video. house-rules.md holds the current rules and wins over anything here;
conflicts between old notes were settled with the user on 2026-12-18. Look here only to see why a rule exists.


Decisions the user has made across past videos. They apply to every run of `/new-video`, on any machine, on top of the
step references. Each says what to do and why it was decided, so an edge case can be judged rather than guessed.

## Setup questions

- **Always ask the outro.** Question 6 (outro + audio bed) goes in the first question batch on every run, never skipped.
  The default is NO music: the outro is the subscribe overlay (the YouTube action bar from core/components/subscribe.js,
  `PROJECT.cta.file` = projects/dns-resolution-cta's clip, scored to the channel's click sting) over the face, or as the
  deck's last slide when there is no footage. Outro music only when he asks for it (ai-concepts, 2026-10-19: "remove the
  outro song; unless asked, don't ever include it"). The footage's own close does not answer the question.
  The options always include the **personal brand outro** (the outro slide with core/brand.js's personal handles + the
  Braandly link box), on every video (free-apps-make-money, 2026-10-23: "Always include as part of the options").
- **Read "no outro song" as "the song is missing".** In review notes a terse "no X" usually reports that X is absent
  (what-makes-computer-faster, 2026-11-02: "no outro song" → he wanted the outro music added). Ask when unsure.
- **Outro is 5 to 6 seconds.** Never longer, whatever the music. Give the outro row a 5-6 s window
  (`npm run timeline -- --tail 5.5` when it is the last row; the row's VO window end wins over `--tail`). `npm run sfx`
  trims and fades longer music. Treat the timeline's "outro over 6 s" warning as an error.
- **Colour grade is the first question, cutting the second** (docker-vs-kubernetes, 2026-11-22: "Always show the prompt
  for color grading first. Then cutting"; "should have asked for colour grading first and cut first if the video is
  uncut"). Whenever camera footage is handed over, the first AskUserQuestion call opens with the grade question (house
  grade / another look / no grade, any notes), then raw-or-edited plus the script. Approvals in the same order ("color
  grade confirmation first, then cut confirmation, then the full edits with animation"): the grade review runs on the raw
  (`--review --input <raw>`) and he picks; then the take list and pacing, then the cut; the full grade applies the pick
  to the cut (`--input projects/<slug>/aroll.mp4`), then denoise; only then transcribe, storyboard and build.
- **Ask the title position on 16:9 decks.** Top (heading centred across the top, content under it) or left (heading column
  left, content right). Default top, never left silently. `npm run new --layout top|left`, `PROJECT.layout`. To compare
  an existing deck in the other layout, add a `--variant` block; never overwrite the original renders.

## Look and motion

- **Transitions are part of the alive kit** (encryption-vs-hashing, 2026-12-08: "make the editing very nice ... with
  transitions ... adopt [it] in our pipeline"), the ten-layers-of-caching way: fast 0.25 s pushes (`transitionDur`, in the
  skeleton), every view change moves (split wipe, push over the face, pip slides, morphs), and `npm run sfx` places a recorded
  whoosh on each view change and scene push and an arrow whoosh on each card change over the face, by itself
  (renderer/transitions.js, test/transitions.test.js). Do not hand-place whooshes; check them in the preview.
- **A unique style per video.** Every new deck gets its own theme and motion language. Check what exists
  (`grep -H theme projects/*/project.js`), propose 3-4 genuinely different directions with a preview, ship the pick as a new
  `core/styles/<theme>.css` plus the templates it needs (dns-resolution owns `aurora` + hop/anatomy/tree,
  where-app-stores-data owns `strata` + rail/tiers/matrix/stackcode/quota). The channel publishes back to back, so a reused
  look reads as a template.
- **Every video looks different, and the theme + animation pick is always a prompt** (sql-injection-xss, 2026-11-27: "Always
  show prompt for the theme animations and suggestions. Each video look should be different"). Before any build:
  1. List every theme already shipped (`grep -H "theme:" projects/*/project.js`) and what each looks and moves like.
  2. Suggest 3-4 directions that differ from ALL of them in BOTH the look (ground, illustration style, props, type) and the
     animation language (how things enter, move between scenes, transition, celebrate). Name the closest past theme for each
     and say how this one differs. A direction that borrows a past theme (or a look variant that copies one, e.g. a
     case-file mix when worst-week-in-cybersecurity owns `casefile`) is flagged, never offered silently.
  3. RENDER the options first (each direction as a real look variant: clips + a comparison sheet in one folder), pbcopy
     that folder ("Always copy the looks to clipboard in the dir so I can check and pick the looks. So you create options
     before starting"), THEN ask with AskUserQuestion (look AND animation as separate questions, multiSelect allowed for
     mixes) in the same turn. Never a prompt of text-only suggestions.
     **Come back only when every look video is rendered** (vertical-vs-horizontal-scaling, 2026-12-15: "Only return once
     the look videos are rendered. Add this to the pipeline"). No progress hand-offs during a look round: wait until all
     variants' mp4s exist and are checked (posters looked at), then hand over the folder and the prompt in one message. Never start the theme or a build worker before his answer, even when a
     look was picked earlier in the session: a pick that turns out to repeat a past theme is asked again.
- **Content at eye level.** A slide's content block sits a little above the middle, never dead centre: keep
  `vcenter: true, vbias: 0.3` (0.5 is dead centre). On review, the block's middle sits above the frame's middle.
- **Logos everywhere, readable.** Every company or tool the script names gets its mark on the slide that names it. Rows
  with no brand get a Lucide icon instead of text only. simple-icons marks are black: on dark surfaces use a white tile
  (`.ltile`) or a light copy in the project's assets (recolour the path's `fill`, not just the `<svg>`).
  A brand simple-icons does not carry (Amazon, for one) is never skipped or replaced by a generic icon: fetch the mark
  from the internet with Puppeteer or Playwright (the brand's press/brand page first, then its Wikimedia Commons file
  page), save it in the project's assets and log the page URL in `SOURCES.md`.
- **Readable for everyone (accessibility).** Every text run on a slide meets WCAG AA against the paper it sits on
  (4.5:1, or 3:1 at 32px / 24px bold), no type under 16 stage px, and text keeps clear of its panel's edge. `npm run
  probe` checks all three on both canvases (CONTRAST, TINY, TIGHT; maths in renderer/contrast.js) and `review` will
  not pass until they are 0. Text inside a rebuilt page or app is illustration: list its containers in `project.probe.illus`.
  Never blend ink into the ground (`mix-blend-mode: multiply` made the case-file stamps vanish on the dark desk); text
  that lies straight on a dark ground takes the light ink. User, worst-week review 1 (2026-10-27): "Dont forget to
  address accessibility issues", "text overflowing, not enough padding".
- **Graphical over sparse.** A deck scene fills its content box with the thing itself (rebuilt pages, terminals, code,
  logos, figures, photos of the real artefact), not a few small cards on an empty ground. A new look restyles that
  content; it never replaces it with thinner props (worst-week review 1: the case file only won once it carried the
  news look's pages and logos).
- **Show the real UI.** When the script names a product's screen (Amazon's product page, a checkout), recreate that
  screen faithfully from a fresh Puppeteer screenshot of the live page: its header, layout, type, colours and buttons,
  not a generic stand-in.
- **Build UI mockups, code examples and code-editor UIs.** Dev explainers show the thing in code: an editor mock (tabs,
  line numbers, syntax colours, code typing on its words) beside the app screen it drives, plus DevTools and terminals
  where the script names them. Abstract tiles alone are not enough (frontend-one-click, 2026-10-24: "Ensure to include
  UI mockups, code examples and code editor UIs. Build them. Very important").
- **A sound on every point.** Every chip, tile, row or badge that lands gets a cue, and `scripts/sfx.js` varies them
  (pluck, swish, tap, boop, thump, clock tick, chime) rather than popping on everything. Name beats so they classify
  (`k<n>` chips, `c<n>` terminal typing, `x<n>` strikes, `e<n>` edges). New synth sounds go into
  `assets/logos/lifetechfacts/build-sting.js`. `PROJECT.sfx.palette = 'pop'` restores the all-pops mapping.

## New themes: four traps

1. **Alpha captures.** A theme linked after base.css that sets `#stage.theme-x{background:…}` beats
   `#stage.transparent` on source order, so every reveal window and social-cut text pass renders black. Scope the
   background to `.theme-x` without `#stage`, or add `#stage.theme-x.transparent{background:transparent}`. Only the
   composited preview shows it; master A, posters and the probe all look fine.
2. **Caption width.** base.css centres `.caps` with `left:50%; translateX(-50%)`, so it shrink-fits into ~540px and a
   five-word group drops its last word onto its own line. Add `width:max-content` to the theme's `.caps` rule.
3. **Cast and fx CSS.** Characters, speech bubbles, stickers and confetti are styled only in `core/styles/lanes.css`
   (cast block ~line 150, fx block ~line 296). Copy both blocks into the new theme or link lanes.css, or stickers pile up
   top-left. Check `renders/beats/sheet.png`. The probe does not catch it.
4. **Borrowed theme CSS hides your face cards.** Linking redline.css for its VS Code editor also brings
   `#stage.transparent .slide.ovs > :not(.rl-ov){visibility:hidden}`, which hides any other theme's over-face card in
   every `over` window (mongoose-vs-prisma preview 1: the face showed with no card). Add
   `#stage.transparent .slide.ovs > .<your-card>{visibility:visible}` after it, and check a frame inside each window.

- **Overlays on the left, splits that fill the panel, clicks that click** (ai-can-clone-apps, 2026-11-03). The
  over-the-face column goes on the LEFT of the face ("most people read from left to right"). A split slide gets its own
  compact layout scaled to fill the deck panel top to bottom, never the full slide shrunk to .75 ("it's not making use
  of the space at the top and bottom"). Every pointer press on screen gets the recorded mouse click
  (`PROJECT.sfx.clicks`, a JSON list of deck times) and a visible press.
- **Every press is a UI press** (sql-injection-xss preview 4, 2026-11-28: "All button clicks should play sound effects
  with a pressed state like a UI. Add to pipeline"). Any button pressed on screen, by the cursor, a finger tap or a
  key-driven send (Sign in, Search, Send to kitchen, Post review, Clear, Subscribe), shows a real pressed state at the
  press (darker, scale .97, about 0.14 s) AND its time is recorded for the click sfx. In glide this is automatic:
  `A.press(id, beat | [beats], len)` presses and records (window.GL_CLICKS, exported to clicks.json by the project's
  typed.js), and a cursor click on a GL.BTN target (the kit's buttons, any `.gl-btn` or `[data-btn]`) presses that
  button by itself. Never style a press by hand (an inline background swap is silent); mark hand-built buttons
  `data-btn`. Count the clicks before and after a change (typed.js prints them) and re-run npm run sfx.
- **Mix the views on every video, never one view throughout** (sql-injection-xss preview 1, 2026-11-27: "Some of these
  should be split view, some pip. Add this to pipeline to always use a mix and not just stick to one"). Every lens run
  gets the view that suits its scene: overlay-fade for text-light asides and the hook, split-left where a UI or diagram
  shares the frame with the face, pip (square, bottom right) where the graphic needs the full frame while he still talks
  to the lens. A video with three or more face windows uses at least three named views, and the storyboard's ON column
  names the view per row so he sees the mix at the gate.
- **Overlay text must read on the actual footage** (same review: rows over the patterned blinds and over the bright wall
  on the right were unreadable). Overlay rows stay in the LEFT column under the fade, never on the right of the face
  where the room is bright; the fade is dense enough under every row that the text passes WCAG AA against the darkest
  and brightest footage pixels behind it (eye-sheet a frame of every overlay window and look at each row). When a
  window has more rows than the left column holds, it becomes a split or a pip, not a second column on the right.
- **Real UIs for every user-facing event** (same review: "Use real UIs and mockups where possible, as real as you can.
  Pop-ups, can't login, etc should be UIs"). An email is a row in a real mail client (Gmail-like inbox, then the open
  message), a failed login is the app's sign-in page showing its error, a pop-up is the browser's own alert dialog on
  the real product page, an admin alert is a phone notification or a security email, a 2 AM login is the activity log
  page of the admin panel. Never a paper card, receipt or tile standing in for a screen.
- **Mock UIs look current, the camera stays calm** (sql-injection-xss preview 3: "Dashboard and all UI should look like a modern UI"; "these cards are not responsive"; "some zoom effects are much"). Dashboards carry charts, tables and KPI deltas on near-black (never #000) surfaces with no empty regions at any moment; cards keep names and dates on one line (min-width 0, nowrap + ellipsis) and every slide is audited for short labels that wrap; zoom only where something must be read or a click lands, never a nudge under ~1.3, capped ~1.5 (glide: PROJECT.glideZoom).
- **A made-up brand gets a designed logo** (same review: "Use actual makeshift logo", on a blue "K" letter tile). The
  fictional company in a story gets a real-looking mark (an SVG symbol + wordmark with its own colours and type), used
  everywhere the brand appears: favicon in the browser tab, the app header, emails, the overlay. Never a letter in a
  rounded square.
- **The hook opens on overlays, not split.** Every face window before the intro splice is `over` (graphics on the
  full-frame face, clear of it); split comes later (php2shell, 2026-10-22: "on the first few seconds, use overlay and not
  split").
- **The intro cuts in a silence, on a slide boundary.** Put `splice.at` inside the pause before the next line's first word
  (measure it: `ffmpeg -af silencedetect` on vo.wav; the aligner's word start can trail the real onset), make it the
  boundary of both slides and face windows, and give the next slide `xf: 'cut'` so the outgoing one holds to the cut.
  php2shell: at the aligner's 27.347 a sliver of "He-" played before the intro and one frame of the wrong layout after it.

## Vertical and mobile

- **Every vertical / social-media video stays under 512 MB** (the user, 2026-11-08). renderer/config.js caps `maxSize` at
  512 MB on the vertical canvas (masters, social cuts, previews); neither project.js nor `--max-size` can raise it. 16:9
  masters keep their 2 GB budget. ffprobe the size before handing a cut over.
- **Safe zones.** On the 1080×1920 stage everything readable stays inside x 60-940, y 220-1500 (`GRID.mobile`); the
  posting apps cover the bottom ~420px and the right ~140px. `npm run probe` fails UNSAFE and SMALL (text under 28px). The
  user's explicit exceptions on social cuts: the hook band at the very top (0-124) and captions from 1560. When a placement
  request conflicts with the zone, give the measured numbers and ask.
- **Never an .srt for social** (the user, 2026-11-30: "For social, never include srt"). Social cuts burn their captions in;
  `npm run social-cut` writes no `.srt` (its caption pass runs `assemble --no-srt`) and `deliver` links only the cut's
  video, with no transcript. The 16:9 master keeps its `.srt`.
- **Cross-check the captions, always** (the user, 2026-11-30, after a cut burned in "home business" for "own business": "cross-check captions always"). Before handing over any captioned video or .srt: re-transcribe the finished file with whisper-cli medium.en (no prompt), diff it and source/script.md against the caption words, and fix every real mismatch in words.json / vo.json. Common misses: "2.14" for 2:14, "end point" split, a word dropped at a span edge, US spelling against a British script. A correction from the user beats every model.
- **Social cuts open on the face** when the master does, with the hook's slides laid over it as motion graphics, for about
  the first 10 s, so the networks' automatic cover pick is the face. `npm run social-cut` does this from
  `PROJECT.reveals` (cuts.json `"reveals"`, `"openFace"`). Check the first frame of each preview.
- **Over-face graphics never cover the face** (the user, 2026-12-07, where-api-keys-live best-of preview 1: "Overlay
  should never cover my face. Add to pipeline"). `npm run social-cut` measures the face behind each over slide
  (scripts/face-box.swift, Apple Vision, mapped through the face window's crop by `SC.faceStageBox`, padded for hair and
  chin) and passes it to the capture as `--var faceTop/faceBot`: the slate over column sits above the head and scales to
  fit, and the lower reading fade starts under the chin. The captured alpha is then checked: more than 2% of the face box
  under near-opaque pixels refuses the cut. When the column does not fit above the head, lower the band (cuts.json
  `faceY`, e.g. 560 with `faceZoom` 0.6) rather than shrinking the cards past readable.
- **A best-of is one coherent story** (the user, 2026-12-07, ci-cd-pipeline best-of preview 1, 8 edits across every
  stage: "its not coherent, we just jumped from one point to another without really explaining anything"). Few long
  unbroken spans (2-3 edits, on paragraph breaks): the problem, the core explanation in full, the takeaway that calls back
  to the hook. A stage goes in only if it fits whole; the rest belongs to the parts series.
- **A best-of is self-contained.** Never one item of a numbered series (a lone "Fix 3" with the tracker's 1-2 done and 4
  "?") or a line that calls back to cut material: the whole series or none (sessions-vs-jwt, 2026-11-15: "Remove the fix
  part as its cut and some parts arent making sense"). On the portrait slides, drop what the cut never sets up (analogy
  tags, a fixes tracker) with `data.v.pos[id].drop: true`.
- **Check the master's clock against the VO before cutting** (where-api-keys-live best-of preview 2, 2026-12-07: the
  master ran 0.22 s ahead of vo.wav end to end, so the cut opened on "2025" with "In" gone and the user heard the cut and
  script as bad). Measure one speech onset before the splice and one after it in both files; any constant difference
  beyond the splice head goes in cuts.json `splice.shift` (seconds, negative when the master is early).
- **A best-of walks a numbered series in order** (same review: "We just jumped from 1 to 4. Explain each of the
  options"). When the video counts options, steps or fixes, the best-of gives each one its own beat, in order.
- **No step numbers that jump in a vertical cut** (networking-one-tap best-of preview, 2026-12-14: "It shouldn't jump and
  show step 4 and then maybe step 7. We just want to cut some parts out and not leave people watching confused").
  core/registry.js strips "Step N ·" from every eyebrow whenever the timeline is a cut (`TIMELINE.cut`, set by social-cut):
  "Step 4 · DNS" reads "DNS". Spoken step numbers are the span picker's job: a span never says "step four" unless the
  cut walks the steps in order.
- **A best-of never centres on a topic the channel already has a video on** (same review: "The only step we explained
  is the DNS, which I already have a video on"). Check `projects/` and the LifeTech Facts links in memory for an existing
  video first; pick a section the channel has not covered, and propose the middle span's topic at the gate.
- **Measure every span edge before a social preview.** The aligner can end a word early when the next one follows with no
  pause, and the cut drops a final "s" (sessions-vs-jwt: "Usually in redis gets cut off. The 's' isnt pronounced").
  Check 2.5 kHz+ energy 40 ms either side of each edge; if the kept side is loud, fix that word's times in words.json
  to the measured audio and end the span in the gap. Whisper on the preview does not catch it.

## Footage and face

- **Face windows: every lens stretch, and only lens stretches.** He repeats this on every video, so it is a step, not
  a judgement call. Show the face (over, split or footage) wherever he holds the lens, and never while he reads the
  prompter. Procedure, before the storyboard gate and again before the first preview:
  1. `scripts/gaze.swift` on 4 fps FULL-face crops of the footage → `gaze.csv` (an eyes-only crop gives Vision no face).
  2. `python3 -I scripts/lens-runs.py gaze.csv --timeline timeline.json` calibrates on THIS video (2-means on eye
     darkness + lid openness + pupil height) and prints every lens run of 6 s+ with the slides it covers and the
     latest `to` for it. Fixed constants from an older
     recording failed (ai-concepts: a reading stretch scored 77% "lens", lens stretches mid-video got no face).
     **The 2-means split can still be wrong on a take** (worst-week review 2: it put a reading stretch on the lens
     and missed the trend intros). Whenever he names stretches ("I'm looking at the camera here", "not looking
     here"), print the darkness median of each labelled span, pick a threshold between the two groups and rerun
     with `--dark T` (0.485 on worst-week); every one of his labels must come out right before a window is written.
     Never place a split or over window that does not start inside a lens run.
  3. Judge per frame, not per slide: a window starts and ends on word starts inside the run, mid-slide when the run
     starts mid-slide, with a .45 s ramp (`in`/`out`). Text-light scenes go `over` the face; diagram scenes `split`.
     **End the face early:** the fade-out must be finished a full second before the run ends (`to` = run end - 1 - out),
     or the ramp shows him already looking down (ai-concepts review 2, every window).
     **His own times are exact** (reverse-proxy review 3: "You didn't follow the timestamps I provided"): when he lists
     the stretches he was on the lens, each window starts and ends on his times (mapped to deck time, shifted for any
     pauses), never trimmed by the early-fade rule and never snapped to a slide boundary. The early fade is only for
     runs the detector proposes.
     **Confirm the clock his times are on** (review 5: a whole round of windows was 4 s early because his times were
     read without the intro while they were mapped as preview times). Before writing windows, check one of his times
     against a frame: what is on screen at that second of the preview, and is he on the lens there. Say which clock
     you used when you report the windows. The fade-in may start on the run.
     **Ramps are .3 s and seamless:** a fade between a split/over window and the full deck must dissolve one layout
     into the other, never pass through the bare full-frame footage. `npm run dual` does this for every ramp of an
     `over`/`split` window (it captures the window's alpha layout under the fading deck); after any change to
     dual-render.js, pull frames inside two ramps of the preview and confirm no frame shows the footage alone.
     **No slivers:** a window never ends or starts within ~1.5 s of a slide boundary, or the full slide flashes for
     half a second between the face and the next scene. Snap such an edge to the boundary (the ramp ends on it).
     `npm run dual` warns about every sliver; fix them all before the preview.
  4. Check any doubtful run on an eye sheet (2 fps eye crops): on the lens the iris sits centred with white below it;
     reading, the lids drop and the iris rests on the lower lid.
  4b. **Before every preview, an eye sheet for every window** (2 fps eye crops across the whole window, not just its
     edges). A window with frames off the lens is cut back to where he is on it. Reverse-proxy review 1 (2026-11-11): four
     windows were drawn where he read the prompter ("Not looking at the camera here"); the 2-means split had to be
     recalibrated with --dark from his labels.
  4c. **Over = the backend-one-click overlay**: the left of the frame darkens under a gradient fade, the heading sits
     top-left and each point is its own row under it, terms in their own style. Never an opaque card on the face, never a
     single card holding every point. The fade covers only the text column. Diagram scenes inside a lens run go
     **split** (face on the left third, the slide in the right two thirds on its own plate; reverse-proxy review 2:
     "Still no split view"); text-light scenes go over.
  5. List the windows for him at the preview. He has the last word: never keep a window he says he was not on the lens
     for, and add the ones he names. **A window he watched and did not flag stays** when the detector is recalibrated
     (reverse-proxy review 2: a stricter cutoff silently dropped s24, s30, s35, "places I'm showing my face and not
     showing again now"): recalibration removes only what he flagged, and anything else it would drop gets an eye sheet
     first.
  The teleprompter sits by the lens, so eye openness alone misleads; the older per-video constants are in
  scripts/lens-windows.py for reference. Scan the A-roll for transitions baked into his edit
  (`select='gt(scene,0.25)'`) and cut before the first blurred frame.
- **A soft or hazy take is restored in the grade** (laravel-rust-go, 2026-12-12: "I didn't clean the lens so it's a bit
  blurry"). Lens restore variants (`npm run grade -- --restore-review`, 9-11 light / medium / strong) go beside the grade
  variants on the lens clip, he picks one, and the full grade applies it in the same encode. Never sharpen as a separate
  pass afterwards, and never strong by default (halos, hard skin shine).
- **Screencast tutorials.** The screencast carries the demo. Full-frame slides only for the hook, explainers and the
  close. During the demo, footage only, with a compact card only when it says something the screen does not, and never
  over the code being typed, the element being animated, or a face-cam interlude. Check each card against the real footage
  frame. Preferred full-frame layout: heading centred on one line across the top, the scene full width underneath, no busy
  diagrams. Non-16:9 recordings get `PROJECT.sourceFit: 'contain'`. Force-align (`scripts/align.py`) before trusting slide
  starts near long pauses.

## Content and delivery

- **Screenshots whole and tall.** A webpage on a slide shows whole inside its card (scaled to fit, never cut off)
  and as a tall crop of the full capture (headline plus first paragraphs), not a thin headline strip (php2shell, preview 3).

- **Clean background noise with `npm run denoise`.** iPhone takes pick up the fan through the phone's own mic. DeepFilterNet
  (`--atten 100`, the strength he picked by ear on why-fastapi-is-fast) takes the floor from about -43 to -76 dB while every
  voice band moves by the same ~2 dB, which the script's loudness match restores; Audition's denoiser thinned his voice.
  It keeps `vo-original.*`, writes `vo.wav` and `<footage>-clean.mp4`; point `project.js → source` at the clean footage,
  because `npm run dual` takes the voice from the footage. Run it before the first preview.
- **Measure before you denoise; a clean take keeps its audio.** Floor = the quietest 5% of 50 ms RMS frames of the cut's
  vo.wav. docker-vs-kubernetes (2026-11-22, iPhone, floor -54.2 dB) was denoised unasked and he said "The original is fine
  and has no noise": reverted (vo.wav from vo-original.wav, source back to the graded footage). Below about -52 dB keep the
  original and say so; above it, or when he hears noise, offer the moderate clean, never run it by default.
- **Never denoise a finished edit.** When the footage is his own finished edit (transitions, sound effects and a music
  bed already mixed in), DeepFilterNet strips the bed and the effects (what-makes-computer-faster, 2026-11-02: "Add back
  the sound effects"). A raw take has sentence gaps below -45 dB; a mixed edit never drops that low
  (`ffmpeg -af silencedetect=n=-45dB:d=0.25` finds none). Level only: `npm run denoise -- --atten 0`.
- **Voice at -14 LUFS.** The phone apps play at about -14; a raw iPhone take sits near -22 and reads quiet in the feed.
  `npm run denoise` levels the voice there by default (gentle compressor + two-pass loudnorm, true peak -1.5 dBTP;
  `--lufs match` keeps the original level). Without denoise, run it with `--atten 0` to level only.
- **Outro music only on request.** When he asks for it, it rises under the spoken CTA: it starts with the outro slide
  and fades in over ~2.5 s (`sfx.outroFadeIn: 2.5`). Otherwise `sfx.outroBed: false` and the subscribe overlay closes.
- **No real names on screen: a neutral made-up one** (reverse-proxy-lb-gateway review 1, 2026-11-11). Terminal prompts,
  usernames, file paths and sample accounts use a plain made-up first name such as josh (`josh@MacBook-Pro ~ %`,
  `/Users/josh/…`), never the user's own name or handle.
- **Code is never cut off and always formatted like prettier** (same review: a JS line ran past the editor's edge, nginx
  upstreams sat on one line). One statement per line, blocks on their own lines (`upstream products {` / one `server` per line
  / `}`), JS through prettier (printWidth 80). The editor fits its longest line (the font steps down to a floor of 16 px; past
  that the file is reformatted, never clipped). `npm run check-code` fails long lines and one-line blocks.
- **Nothing answers before the voice does** (same review: "It covers the core" was on screen before he asked "So is Nginx a
  full API gateway?"). A heading or item that states an answer enters on the words that say it, never on the slide's first
  frame; a slide whose line opens with a question shows the question first.
- **Arrows guide every flow.** A request path, a routing decision, someone pointing a guest: an arrow (drawn on, arrowhead)
  shows where it goes, and a request that travels does so along a visible path that stays on screen long enough to follow
  (same review: "No arrow guiding", the three-jobs path "only shows for half a second").
- **Requests move as arrows, on straight lines** (reverse-proxy review 2: "all the dots have curved movements, I don't like
  that and I prefer it with arrow moving"; "the dots is very wrong and annoying"). A request is an arrow drawing itself
  along a straight drawn path with the head at the tip, never a glowing dot easing along a curve or sliding in from
  somewhere else before it snaps to its path (an entrance animation stacked on a walk does exactly that). No `bend` on
  flow edges. Load balancing shows an arrow to every backend in turn, and a backend that is taken out stops getting them.
- **No overlap, checked by the probe** (same review, "No overlap. Add to pipeline"). No text runs into other text (a pill
  laid over a pill, a callout over a caption) and no diagram line crosses a label. `npm run review` / `scripts/probe.js`
  reports `OVERLAP a × b` and `OVERLAP line <edge> through <label>`; it must be 0 like every other probe check. Labels sit
  centred on the thing they name (a "Layer 7" pill level with its request card).
- **No left accent bars on pills or rows** ("I don't really like border left AI-like look"). A row is a filled, tinted icon
  chip + text; a card can carry its role colour on the top edge.
- **Characters are never colour-inverted.** Black line-art characters on a dark ground get a light sticker outline instead.
- **Editors scroll like the real app** ("the UI should scroll like a normal UI"). The line being typed is always in view;
  code written above it scrolls away naturally and the view glides back up when the voice returns to it (bistro `scroll:
  [{b, row}]`). Never hide the top of a file while it is typed, never number lines out of order.
- **The ground moves** (same review, "like the backend video"): grain, faint routes and the video's objects watermarked at
  about 5%, drifting slowly. A flat dot grid is not enough.
- **The outro shows the YouTube channel itself** (a screenshot of the channel page, captured with Puppeteer and logged in
  SOURCES.md), not a list of other networks.
- **An arrow never crosses a card or starts before its card** (review 3, "arrow moves across cards and even before cards
  show up"). A path through several stations is one arrow per hop, in the gap between two cards, drawn on that station's
  word after its card is in, left drawn so the path builds up. An arrow runs exactly along its drawn line (no bends the
  line does not have). The probe's SPILL check also fails text running out of its own card (review 3: "overflow issues").
- **The face window decides the layout, not the slide** (review 4: a split window ran into a slide that was not marked
  split and drew it full width over the face). bistro reads PROJECT.reveals at render time: inside a split window any slide
  shrinks into the right two thirds with the moving ground on its plate; inside an over window the slide's overlay rows
  sit on the face (a slide with no rows goes split). Nothing in a split may sit left of the panel edge (the tracker moves in).
- **The overlay stays clear of the face and every row has an icon** (review 3: "All overlays should have icons", "overlap
  with my face"). The over column is about 520 px from the left edge, heading ~50 px, rows ~26 px and wrapping inside it;
  nothing is added to the right of a row. An icon tile is a filled colour with the icon dark on it.
- **Raw footage is always asked about, and never cut before the take list is approved** (user, 2026-11-11: "whenever I
  supply a raw video that is uncut, prompt me whether to cut it, and I provide the script so it cuts according to that").
  Every recording handed over gets the question raw or edited; raw goes through `npm run rough-cut` against the script
  (or `--no-script`), the user reviews `source/takes.md` (last complete take of each line by default, doubtful ones
  flagged), and only then `--stage cut` (Step 1a).
- **Takes are chosen on the verbatim reading, not whisper's** (user, 2026-12-13: "use the other option as primary. There
  should be no repeats or speech errors"). Whisper writes a fluffed take as clean text; the verbatim CTC reading keeps
  restarts and slips, so a take with one loses to a clean take of the same line. Repeats are judged on the verbatim
  reading alone and cut automatically; a single misread, skipped or added word needs both readings to hear it (the CTC
  model alone reads his accent too roughly), and one with no clean take is listed as "speech error" and refused by verify
  until retaken, swapped or cleared (`errorsOk`). Say which errors are automatic and which need his ear (step-1a).
- **A cut raw take flows: no pause inside a sentence, no repeated word** (undo-git-mistakes, 2026-11-11: "Pauses in
  between sentences or sentences that should flow without pause. Fix ... Remove all repeated words"). Mid-sentence joins
  0.12 s (`edit.json` → `joins`, classified against the script, never whisper's punctuation), sentence joins 0.2-0.3 s
  (`maxGap` 0.3), sections 0.6 s. Whisper drops a repeated phrase inside one island, so a slow island is checked at its
  quiet dips (each side transcribed with no padding) and cut only at a real dip, never at whisper's word times.
- **The pipeline removes repeats and dead air itself; he never has to flag them** (why-developers-make-content,
  2026-12-12: "The pipeline should fix repeats without me even checking it or flagging it. That's very important.").
  `--stage cut` reads its own voice back verbatim (`heardBack`), takes out every sure run said twice (DIS.echoRuns:
  CTC spellings that drift, a first attempt that wanders off, a cut-off last word) and shortens every join with dead air,
  writes the fixes to `source/edit.json` and cuts again (up to 3 passes) before the picture is encoded. Hand trim edges
  hug the words they keep (`hugEdges`), so a trim set late never leaves a long pause. A false catch goes in `repeatsOk`; a hand pause he asked for that the heard-back pass would shorten (CTC ends a drawn-out word early, "Now…") goes in `joinsOk`.
- **An extra beat in the voice comes from the raw take, or not at all** (review 4: "Don't just pause and insert empty frame.
  Check the original video, there should be space to cut"). First measure the raw silence at that join (source/islands.json,
  edl.json); if the take has the room, widen the gap in the edit. Only when he asks for it anyway and the face is on screen,
  `npm run pauses` with `fill: { hold: 'bounce' }`; a bounce he can see (it read as a glitch before "the load balancer") is
  dropped. Every time after a pause shifts: re-time windows, cues and the CTA.
- **Split windows wipe, they never dissolve** (reverse-proxy-lb-gateway, review 6: "why is the code editor transparent"). A
  crossfade between the split view and the full deck drew both layouts at half strength for the ramp, so an editor read
  as see-through. With `split: { …, wipe: true }` the deck's plate grows over the face (or shrinks off it) and dual-render
  lays that capture on the face with no dissolve. Footage that turns unusable inside a window (a cut to black before the
  intro splice) is held on its last clean frame with `split.freeze` (review 6: "a black bar on the left").
- **The same file on consecutive slides stays put** (review 6: "same code block here, no need to transition"). The next
  slide cuts in (`xf: 'cut'`) with the editor at the same place and size, the shared lines already there (`pre`/`keep`, so the
  rows match the slide before one for one) and only the new lines typed. The gutter numbers the rows on screen, like a real
  editor: lines still to be typed push nothing down.
- **The line being typed is always on screen** (review 7: "plays the typing sound while it scrolls up, as if something is
  still being typed"). Typing finishes before a scroll entry moves the view (`blocks[].by`), the view never leaves the caret
  while keys sound, and it keeps two rows of room under the typed line, gliding there when typing jumps down ("should
  scroll down when typing this").
- **A route not taken is still drawn, muted** (review 7, the load balancer picking orders #2: "show the arrow to the others
  also, but not active, greyed out"). The choice reads as one of several.
- **Icons draw their dots as filled circles,** never zero-length strokes: those vanish wherever the icon is drawn without
  round caps, and the "?" read as cut off in the cards (review 7).
- **A check goes to the thing that checks** (review 6, the maître d': "should the reservation check point to the
  reservations desk?"). When a scene names a desk or service for a step, that step's arrow reaches it.
- **Restaurant-style metaphors read best as a floor plan from above** (review 3: "closer to the initial diagram, easier to
  show the request path"): rooms in a row, the door in a wall, one straight lane the request walks.
- **Illustrations stay simple.** One idea lit at a time, few props and people; a busy scene with labels everywhere was
  "too crowded".
- **Every code example is real and checked, and shown in a real UI** (reverse-proxy-lb-gateway, 2026-11-11: "ensure all the
  code examples and snippets are correct and use real UI mockups where possible"). The complete files a video shows live in
  `projects/<slug>/code/`; `npm run check-code -- --project <slug>` checks each with the real tool (`node --check`,
  `nginx -t` in a scratch prefix, `caddy validate`, `bash -n`, JSON.parse, and every `.sql` file run statement by statement
  on a real Postgres, see step-3-build.md) and writes `code.js` (window.CODE). Slides read
  `CODE[file]` or an excerpt of it with the file's own line numbers (`start`), never retyped lines, and a stage of a file
  that changes on screen (a header added, a method swapped) is its own checked file. The run must report 0 FAIL; an
  UNCHECKED file (no checker on this machine) is raised with the user, never passed silently. Claims about defaults
  ("random if you leave it out") are checked against the tool's own docs and noted in the cue sheet. Code, commands and
  screens sit in real app UIs (VS Code Dark Modern, macOS Terminal, Chrome + DevTools, the AWS console), never a bare
  code card.
- **Code types character by character, and only then clicks** (flutter-vs-rn-styling, preview 1, 2026-10-27: "Should be
  typing animation or if we're sticking with scroll, no sound effects"). Key clicks come from the measured typing
  (`PROJECT.sfx.typed`), never from a beat alone under code that wipes or scrolls in. The editor is an accurate VS Code
  (Dark Modern chrome, Dark+ tokens: core/templates/redline.js rlVsc, ported from frontend-one-click's FE.ed), and phones
  are accurate iPhones (Dynamic Island, status bar, side buttons), never a bare rounded rectangle.
- **Pops only where a point is listed, typing wherever text types** (ai-concepts review 7, 2026-10-21, replacing the
  10-19 rule). `PROJECT.sfx.pops = 'list'`: a numbered beat series on one slide (q1 q2 q3) and each slide's hero beat
  pop; other landings stay silent. A prompt or command that visibly types gets recorded key clicks via
  `PROJECT.sfx.keys = {'<slide>': {<beat>: <chars>}}`, a little under the pops.
- **Counted terms are shown big.** When a video counts terms (a "40 terms" list, a numbered countdown), every term is
  shown big and bold the moment it is said, then lands in the counter, so the viewer can count along
  (projects/ai-concepts/kit.js `.tc-flash`). A small tab alone is not enough.

- **Verify spoken numbers before the storyboard gate.** Check every figure in the recording against the primary source
  (the README on raw.githubusercontent.com, the vendor's blog, the GitHub API for revision history). An understated
  figure is safe to print. A contradicted or mis-attributed one means that slide shows the shape without the value, or
  the line is re-recorded. Record the comparison in the project's `SOURCES.md` and raise it at the gate as a decision.
- **Every "subscribe" line gets the subscribe bar,** mid-video too, over the face (`PROJECT.cta.also`, worst-week
  review 2: "The subscribe part shows no subscribe overlay").
- **Preview before the full render.** Render the preview, hand over the path, wait for approval, then start the master.
  With a splice: `npm run dual -- --project <slug> --only a --preview --source <vo>`; without:
  `npm run assemble -- --project <slug> --preview`.
  **This covers vertical social cuts too:** every new cut renders `npm run social-cut -- … --cut <name> --preview` first,
  and the full cut waits for his approval of that preview (user, 2026-11-15, how-llms-are-trained best-of rendered
  straight to final: "Never render full version until preview is approved").
  **Every preview of a video lands in ONE folder, `projects/<slug>/renders/previews/`**, every look/variant and every cut
  side by side, named `<slug>-<variant>[-reveal]-preview.mp4` (renderer/config.js `previewDir`; dual and assemble both write
  there). Never per-variant `renders/<variant>/final/` for a draft (user, 2026-10-27: "All previews should always be in the
  same folder"). Hand over that folder path.
- **Outputs in one flat folder.** Everything the user browses (every candidate, every review sheet) goes in one folder
  with descriptive names; review sheets prefixed `0-` so they sort first. No per-family or per-variant subfolders.
  Vertical social cuts: every cut's previews and finals in ONE folder, the first cut's own social-cut folder
  (`projects/<slug>/social/renders/social/best-of/`); link the other cuts' outputs in there. Never a new folder
  mid-video, never `deliver/` (user, 2026-10-22: "Always keep the folders consistent" / "Dont move into deliver folder
  ever again"). Image posts likewise: the image project's own `out/`, every card, carousel slide and contact sheet
  hard-linked flat into it; `review` links into `deliver/posts/`, so remove that afterwards (php2shell, 2026-10-22).
- **Copy the folder when done.** Whenever a render or delivery finishes (a preview, a master, `deliver/`), copy that
  folder's path to the clipboard (`printf '%s' <dir> | pbcopy`) and say so; never `open` it in Finder unless asked
  (what-makes-computer-faster, 2026-11-02: "Always copy dir when done").
- **Finished files in `projects/<slug>/deliver/`.** Every final for a video (masters, thumbnail, vertical cuts + `.srt` +
  transcript, the image posts and carousel from image/, all post copy) is hard-linked into that one
  folder, split into `video/` and `posts/` (user, 2026-10-21: "Video should be separate and posts separate"), by `npm run deliver`, which `dual`, `social-cut`, `social` and the image pipeline's `review`/`social` run
  after every final write. Previews never land there. Hand the user that folder, not the render folders.

## LifeTech Facts

- **The name on screen** is one word, **LifeTechFacts** (as in the wordmark), never "LifeTech Facts".
- **Handles.** @lifetechfacts on YouTube, Instagram and Facebook (the `…official` suffix is stale). No link-in-bio box,
  accent blue (`b`). `core/brand.js` defaults to the personal identity and `Object.assign` is shallow, so a LifeTech Facts
  project sets `brand.handles`, `brand.box: null` and `brand.accent` explicitly (copy the block from an existing
  LifeTech Facts project).
- **Published videos** (watch-next links; reuse the live thumbnail from `i.ytimg.com/vi/<id>/maxresdefault.jpg`, since the
  thumb projects hold many candidates and do not record which shipped):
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
  - Client - Server Authentication: Authentication Methods Explained (With Pros & Cons), https://youtu.be/k-Be8fVJ3G8 (older upload, no project in this repo; the watch-next for any auth video)
  - JWT vs Session Authentication: Logging Out Doesn't Log You Out (sessions-vs-jwt), https://youtu.be/QRLxsBZJ1nI (thumbnail: 07-row v9, Session OR JWT)
  - localhost vs 127.0.0.1 vs 0.0.0.0: Why Your Phone Can't Connect (localhost-vs-0000), https://youtu.be/G39KXFHXT5I (thumbnail: 04-flows v1, Where should your app listen?)
- **Never delete renders without asking** (user, 2026-11-04: "Why did you delete the directions and other variants?
  Always ask for approval"). Candidates, variants, directions, drafts and any render the user has not named for
  deletion stay on disk until the user approves that exact deletion in their own words. A pick, an "ok", or an offer
  ("…and delete the rest?") left unanswered is not approval: list what would go, ask, wait. Pipeline steps the user
  asked to automate are the only exception: a master deleting its own preview, and an approved step deleting its own
  review ("delete the previous review clips … once previous step is approved", 2026-11-22): `grade --approve` removes
  the grade review clips, `rough-cut --approve` the pacing review clips and copies of earlier cuts. Never keep copies
  of earlier cuts beside the cut (aroll-cut2.mp4 …); the cut overwrites aroll.mp4.
- **Delete unused resources and clips** (user, 2026-11-28: "Remember to always delete unused resources and clips. Also we
  have aroll, aroll-graded, aroll-graded-cleaned. Only leave the final one"). Once a choice is made, what it made unused
  goes without asking: rejected look clips and their slides, superseded previews and test clips, intermediate A-rolls.
  Only the final A-roll stays (the file `source` points to: graded, or graded + cleaned once denoised); when a later
  step writes a new one, delete the one it replaces and repoint `source`. Never delete a file a running render reads.
  Thumbnail candidates and design directions still wait for his pick (the rule above); after the pick, the rest go.
  `npm run tidy -- --project <slug> --yes` does it (scripts/tidy.js): root media the project no longer reads (every
  mp4/mov/m4a/wav except `source` and vo.json's audio), every preview but the newest, picked option folders
  (renders/bg-options, looks*, grade/review, pace-review) and finished frame caches. Run it after every pick, after every
  new preview, and before handing over; dry run without --yes. Scratch projects of a round go with the round.
- **Thumbnails are made with `/new-thumbnail`** (skills/new-thumbnail; user, 2026-11-04: "the pipeline … should have [a]
  skill for thumbnail creation and should include research, suggestions, checks against various screens"). Research
  first (`npm run yt-research`, the topic sheet, a web pass on YouTube's specs), directions approved before building,
  `npm run thumb-check` on every candidate (every screen size with YouTube's overlays, the edge crop, the shelf test).
  The pick ships as one PNG under 2 MB (see the export rule below).
  Offer a Test & compare trio (YouTube tests up to 3 and picks by watch time share, not clicks).
- **Thumbnails.** KoHo only (`--var font=koho`). Once one is picked, ask whether to delete the other candidates (keep
  them until the user says yes); the slide code always stays. A competitor's thumbnail is an idea to borrow, never a layout to clone: recompose it in the brand (huge white KoHo
  type, real logos, the LF mark) and offer two or three distinct compositions. **Ground: the video's own theme, its real ground** (user, 2026-12-04: "For thumbnail designs, always use the background used in the video": render the deck's `BS_GROUND` in the thumbs project, never a look-alike gradient and never a second contrast ground in the first round; the ground is not a question. Once a layout is picked he may ask to "change background, try various": then render several distinct grounds on that layout), never
  the default plum radial with a blue glow (he dislikes it; backend-one-click uses the metro charcoal, coloured lines and
  ring stations). **Ask before using the face**; backend-one-click's thumbnail is faceless.
- **A question thumbnail never answers itself** (user, 2026-11-04, ai-can-clone-apps: "we shouldn't have the not equal
  sign to not give hint as to the conclusion. Should be or or /", "to show we're weighing options"). Two sides go
  under equal light with equal spacing, joined by OR or "/", never ≠, and neither side gets a winner colour (both labels
  in one neutral colour). A struck-out hook word also gives the verdict away, so offer the plain question first.
- **Thumbnail safe space** (user, 2026-10-28: "enough safe space so the texts are readable in all screen sizes"). On
  the 1920x1080 stage every word and logo sits inside x 96-1824, y 108-972 (wider players and some feeds crop ~10% top
  and bottom). Nothing goes in the timestamp corner (x > 1530 and y > 850: the badge is a fixed size, so it covers about
  a fifth of a sidebar thumbnail), and nothing goes in the hover corner (x > 1730 and y < 330: Watch later, Add to
  queue). The hook is at least 120 px and every other word at least 44 px. `npm run probe` enforces all of it
  (`GRID.thumb`, THUMB-SAFE/BADGE/HOVER/SMALL) on any project with `PROJECT.thumbs`; the channel mark (`.pt-mark`) is
  exempt and sits bottom-left.
- **Thumbnail export: `npm run thumb`, never by hand.** It probes the design (and refuses a failing one), renders the 4K
  poster, then keeps the best **PNG under 2 MB** (user, 2026-11-04: "Render always in png and under 2mb"; this replaces the
  2026-10-28 JPEG fallback): lossless from 2560 down to 1920 px wide, then 256 colours dithered at 2560/2240, then lossless
  1760-1280, then 256 colours at 1920. Never a JPEG, never over 2,000,000 bytes, one file for phone and desktop uploads (the
  3840x2160 desktop twin was tried and dropped the same day). `--pick` writes `renders/<slug>-thumbnail.png` and refreshes
  deliver/.
- **YouTube copy.** Descriptions tease (two to four lines on the problem, never the answer), then links (watch-next, subscribe,
  Instagram, Facebook), then hashtags. No timestamps or chapters unless asked, never on a Short. Titles come from niche
  research (`npm run yt-research -- --only scrape`), offered as 3-4 options. The social-copy skill encodes the same rules.
- **YouTube chapters (when asked).** YouTube's documented rules: the first timestamp is 0:00, at least three in ascending
  order, every chapter at least 10 s, no active strike on the channel, nothing that "may be inappropriate to some viewers".
  It states no maximum. Past those rules YouTube may still withhold a list, without saying why: on this channel 25, 20 and 8
  chapter lists were rejected (worst-week: 8 in 9:02), while 11 in 4:57 (php2shell) and 16 in 18:00 were accepted, so neither
  count nor density alone decides it. What has fixed it every time is a shorter, broader list saved again (worst-week: 6).
  Start with one chapter per 60-90 s and one per named topic. Check a live video with curl: `DESCRIPTION_CHAPTERS` on the watch
  page means it was accepted; `MARKER_TYPE_TIMESTAMPS`, or no marker at all, means it was not.

## undo-git-mistakes, review 1 (2026-11-12)

- **A fresh made-up name per video.** josh was reverse-proxy's; "Dont use josh. Use another name". Set `PROJECT.prompt`
  (bistro and gitgraph terminals read it) and use the same name for any scripted repo's author and remote owner.
- **Code is readable before the slide leaves.** "Whenever we're dealing with code, at least the user should be able to see
  it briefly before it just transitions." The last typed command and its output get ~2 s on screen before the exit; when
  the voice moves on sooner, `npm run pauses` inserts a hold in the silence before the next slide's first word, then the
  cue sheet, splice and reveals are mapped into paused time (renderer/pauses.js `shiftTime`).
- **Gaze wins over slide boundaries.** A face window ends (fade done) a second before his lens run ends and starts inside
  the run, even when that leaves part of a slide full frame; never stretch a window to a boundary past the run ("We should
  not have this frame where I changed my gaze"). dual's sliver warnings are then expected; only a ramp inside a slide's own
  exit must still be moved.
- **The probe catches item overlap, card padding and clipped text** ("Add to the pipeline. There should be no overlap and
  overflow"): `OVERLAP item a × b` (scene items crossing without one holding the other), `TIGHT … from its card edge`
  (10 px inside any filled or bordered item, gradients included) and `CLIP` (text a box cuts off). All must be 0.
- **Graphs name their commits.** Story commits carry their letter (A, B, C, D) beside the ring so viewers can follow; a
  reset leaves the commit as a dashed ghost (unreachable, not deleted) so the reflog can bring it back.
- **The ground stays out of the text.** Theme marks and lanes live in the margins outside the content box, at ~5%.
- **Status letters are explained where they appear** (lines from M / D / A / U to their meaning), and named UIs (Chrome's
  History page) are rebuilt from a live capture, not from memory.
- **Every subscribe bar clicks on its word and sounds**: start the tour SUB.CLICK (2.98 s) before "subscribe"
  (`over.sub.lead`, item `t0`) and place the channel sting there (sfx cues).

## undo-git-mistakes, review 2 (2026-11-12)

- **A sound needs something on screen.** Key clicks over the face with nothing typing ("there is a typing sound … without
  showing anything") are wrong: an over window whose slide types gets a small Terminal in the overlay column
  (`over.term`, bistro), typing on the same beats as the deck.
- **App code is TypeScript, and real-sized** ("use TypeScript … the real life function, slightly bigger, more complex"):
  `.ts` files, VS Code's TS icon and TypeScript mode, a function with types and branches, not a three-line stub.
  check-code parses `.ts` with Node's own TypeScript parser (syntax, not types).
- **An analogy that tags a recurring panel tags it every time**, quietly (outline, 16 px mono), once it is taught; a tag
  on some scenes and not others "feels orphaned". Taught solid on its own slide, quiet everywhere after.
- **No slide shows for under a second at a face window's edge** ("this frame only shows for a split second"): pin the
  neighbouring slide boundary to the window edge (cue sheet `=m:ss`, xf cut), run a window that reaches a splice into it
  (out 0), and end the outro with the footage (`PROJECT.tail`).
- **A pause can also cut** (`[at, -seconds]` in PROJECT.pauses removes that much silence; review 4 halved the gap before "So, which one" this way).
- **A reading hold sits in the quietest 10 ms of its silence**, measured on the unpaused voice, never a fixed offset
  before the next aligned word: aligned starts run late, and a hold placed 0.03 s early cut the "S" off "So". A word the
  aligner straddles across a hold moves after it (renderer/pauses.js shiftWord).
- **The probe checks text laid on a panel and Terminal room**: `TIGHT … from the edge of the panel under it` (a commit or
  chip on a panel keeps 10 px) and `TERM` (a Terminal's last row keeps 14 px above its bottom; nothing cut).
- **A choice with modes shows the modes, aligned** (26: `git reset` then `--soft` `--mixed` `--hard` as equal chips, each
  lit on its word with what it does under it), and each answer enters on its own command word.
- **Mention the general form, not only the default** (stash: pop / apply / drop `stash@{n}`, not just the last stash).
- **The ground is a quiet picture of the subject**, not empty: for Git, coloured lanes with branches and breathing commit
  rings in the margins, soft colour pools behind; still never behind a word.

## undo-git-mistakes, review 5 (2026-11-13)

- **Every typing animation clicks.** "Whenever we have typing animation, there should always be sound effects": the VS Code
  typing on s23 was silent because the hand-kept `sfx.keys` map only listed terminal commands. Key clicks come from the
  typing measured on the page (bistro's `typeRows` records `window.PL_TYPED`, redline `RL_TYPED`; a project `typed.js`
  writes `typed.json`, `sfx.typed` reads it). With `typed` set, `keys` only marks typing beats as silent.
- **File icons are Material Icon Theme's** ("CSS icon is wrong. Also use material icons for ts, css, md etc everywhere"):
  the VS Code explorer, tab, breadcrumb and the gitgraph file chips all draw `bistro.js MI` (MIT, assets/SOURCES.md).
- **An over window ends on a cut.** A 0.3 s return dissolve laid the next slide's heading over the face, and the slide's
  own 0.4 s push exit took the overlay off early, leaving a bare face ("Should end in 4:28 but I can still see still
  frame"). The window ends with `out: 0` and the next slide enters with `xf: 'cut'`, so the overlay holds to the frame
  the deck cuts back in. Split windows keep their wipe.
- **Check every rough-cut join for a clipped word.** A take that ended on half of "in" was joined to a retake starting
  "in your current folder" ("sound like two in in but one is half"). Fixed with a pause cut (`[72.1, -0.15]`); at the cut
  stage, look at the energy across each join, since whisper hides a half word inside its neighbour.
- **Terminal output keeps Git's own layout.** `modified:   payment.ts` is tab-indented under "Changes not staged for
  commit:"; a filtered excerpt keeps that header line so the indent reads as Git's, not as a stray space.
- **Notes on an approved master go straight to 4K** ("You should have fixed the 4k directly"); the preview round is for a
  first master or a change he has not seen. **A finished master deletes every preview** of the project ("Whenever you render
  4k, delete all previews"): renderer/previews.js, called by dual and assemble.
- **Captures cannot half-paint.** On long 4K runs Chrome dropped slide 12's panels and terminal on many frames (2:47-2:50,
  the same frames every run). Cause: the ground's two glows were their own moving composited layers (`will-change`);
  base.css now paints them into the ground (drawn quarter size, scaled x4: identical look). Never give a full-frame moving
  background element `will-change`. After every master, scan the frame-to-frame difference for single-frame drop-outs
  before handing it over; a fresh page at the bad second renders clean, so test by starting the capture at the chunk start.

## what-makes-laptop-faster-4, review 1 (2026-11-12)

- **Face cards sit at the bottom** ("Should be towards the bottom"), their foot at y 1320 just above the caption band,
  replacing part 3's top card. kit.js `over.foot` (default 1320); `over.top` only when he asks for it.
  **Part 5 (2026-11-17) flipped it back: "This should be at the top"** (`over.top: 220`, clear of his face in this
  framing). The latest note wins; state the card position at the storyboard gate so he can flip it before the preview.
- **Motion graphics from the first frame.** A hook that opens on the face carries its card from frame 0 ("No motion
  graphics first few frames"), with an icon row that ticks along with the words (`over.ill` items, `st` badges on beats).
  Every over card carries an animated icon row, not text alone.
- **Captions need `npm run captions` before `npm run dual`.** Without captions.json dual renders no captions and says
  nothing ("Whys there no captions"). Run it after every transcript or timeline change, and check a frame for them.
- **Long holds keep moving.** Bars stream data at their own speed, meters track what fills them; the user asked for
  "more illustrations and animations" on a deck that held still after its bars filled.


## sessions-vs-jwt, review 1 (2026-11-14)

- **Typing is done before the line is explained** ("We didn't finish typing before the explanation already passed. Maybe
  we type faster"). bistro's typeRows treats every `hl` beat that lights a row of a typing block as a deadline, like
  `by`, and types up to 160 chars/s to meet it. When even that is too fast, start the block on an earlier word or split
  it; check a frame at each highlight beat.
- **A curiosity gap: never name an item before the voice does** ("Don't reveal all at once ... show question marks or
  something"). Trackers, agendas and lists show the items still to come as numbered "?" placeholders (signed `trk`
  shows fixes after `lit` as "?"), and the current one is named on its own word, not from the slide's first frame.
- **No Nigerian names** ("I don't want to use Nigerian names solely or at all if possible"): sample users, terminal
  prompts, guest lists and characters' labels use neutral made-up names (Leo, Mia, Sam, Nora …), a fresh one per video.
- **Say "or the database", show the database**: when the voice names two stores, both are drawn.
- **A face window never ramps in from the previous slide.** A ramp-in that reaches back into the slide before draws
  that slide's whole layout over the face (s21's cards floated over his face). Windows that open on a boundary use
  `in: 0`; `npm run dual` warns about any ramp that crosses a boundary.
- **Phones and apps are real mockups**: an iPhone shows a real app screen (nav bar, list rows, tab bar), never a bare
  white screen with one card. Over-the-face channel rows carry the LF mark and the channel screenshot, never an empty
  icon tile.
- **A JWT example carries a real payload object** (a `user` object with id, name, role), signed by the library the
  code uses (jsonwebtoken here), decoded on the live jwt.io.

## sessions-vs-jwt, review 2 (2026-11-14)
- The YouTube channel screenshot is captured fresh for every video (Puppeteer, youtube.com/@lifetechfacts), never copied from an older project.
- A face window over an aside runs to its slide's end boundary: ending it a second or two early turns the rest of the slide into full-frame graphics.
- The tagline slide before the outro shows the subscribe bar too (over.sub {at, lead} on the outro's clock); the channel sting starts with the first slide that shows the bar, never under an earlier slide (sub-cue skip in build-sting).
- "Real UI" means real images too: app mockups (product lists, avatars, feeds) use openly licensed photos (npm run photos, cropped), never drawn shapes for the content.

## how-llms-are-trained, review 1 (2026-11-14)

- **The slide after a splice starts on the splice.** A slide whose first word comes a few frames after `splice.at` left
  the previous slide on screen for those frames right after the intro ("Right after the intro there is a frame of this
  for a split second"). Pin the next row to the splice (`=m:ss` = `splice.at`) and give it `xf: 'cut'`.
- **The deck ends exactly with the footage.** A deck even 0.05 s longer than the A-roll renders its last frames as a
  full-frame chunk after the last face window, a flash of the outro slide before the end screen ("We have this frame
  show up too before the outro"). Set `vo.json` duration to the footage length and `tail` so the last row ends there;
  `npm run dual` must not list a `full` chunk after the last over window.
- **The subscribe bar only on the slide that says "subscribe".** Not on the tagline slide before it ("Remove in this slide
  since the next slide is for it"); that slide starts the tour mid-way (`t0`) so the click still lands on the word.
- **Analogies drawn as real UIs.** A group-chat analogy is a real messaging app on an accurate iPhone (header, avatars,
  bubbles with names and times, a swipe-reply quote), a chat with a model is a real chat app window (sidebar, model picker,
  thread, input box): "Group chat design is wrong", "Make them closer to a real UI".
- **Real things, not icons.** Named hardware gets real photos (GPUs: openly licensed photos, credited), named sources get
  their live page (the dataset page, the paper on arXiv, the vendor's announcement): "Include real images of gpus",
  "include screenshot of common crawl website".
- **Compositions centred, text padded.** A row of chips or cards sits centred in the frame, and card text keeps its
  padding (the probe's TIGHT misses text that wraps against the card edge when the card is narrow: check posters).
- **A progress tracker on long explainers** (studio `PROJECT.stages`): the current stage named top right, done stages
  filled, later ones "?"; hidden on slides that draw the road map and over the face.
- **A window that ends in a pause ends before the look-away** (how-llms-are-trained review 2: "a frame right before 'in
  the next 10 minutes' where I stopped looking at the camera"). He often drops his eyes to the prompter in the silence
  before a new line, so a window that runs to the next word's start shows that glance. End it at the last frame he is
  still on the lens inside the pause (gaze score at 0.125 s steps; 10 fps eye sheet), and pin the next slide there with a cut.
- **Name the method in full when the script names it** (review 2: "DPO isn't showing the full meaning"): an acronym gets
  its expansion on screen, and the line's contrast (what it does without) is drawn, e.g. the reward model struck out.

## sessions-vs-jwt, review 4 (2026-11-14)
- Named websites are rebuilt as the whole page in HTML inside the Chrome window (header, title, every panel), scrolled like a real visit (signed item.pscroll), never cropped screenshots; a paste swaps the page state at once, like the site.
- File icons: every JS flavour (.js, .mjs, .cjs) gets the Material JS icon. Demo code is named app.js with "type": "module" (viewers know .js; .mjs reads as a mistake).
- Talking-head voice: run the full DeepFilterNet clean (--atten 100 --expand) even on a mixed edit; he still hears the room at -52 dB.
  **Superseded 2026-11-17 (what-makes-laptop-faster-5): "Dont use full strength".** One pass, `--atten 24`, no `--expand`,
  then highpass 80 Hz + loudnorm -14 LUFS. Full strength only if he says it is still noisy.
- Punch-in zooms on hero words (dual --punch) only when asked: he found them unnecessary.
- **Strikethroughs draw left to right** (review 3: "All the strikethroughs should animate from left to right like a normal
  strike through animation"). A strike is a stroke drawn from its left edge on its word (studio `data-sk="<beat>"`,
  .35 s), through the middle of the text, never a bar that slides or fades in, and never printed already struck.

## sessions-vs-jwt, review 5 (2026-11-15)
- **The outro is the tagline frame, in both masters** ("we still have this frame. Remove"). Review 3 asked for the outro to reuse the tagline frame; that was done for B (the overlay) but A still cut to a new "See you in the next one" scene. In A the outro slide repeats the tagline slide exactly (eyebrow, heading and items already up: data.headPre + item pre) and only the subscribe bar joins. Check A and B separately for every frame-continuity note.
- The subscribe bar's notification menu opens upward by default; when text sits right above a deck bar, move it beside the bell (cafe item menuAt {x, y}, bar-local units) so it never covers the line. The cursor follows it.

## postgres-for-everything, review 1 (2026-11-17)
- **The script's shot markers decide the face windows** ("You didn't follow the script for face windows"). When the script
  carries `[SHOT: ON CAMERA]` / `[SHOT: SPLIT]` / `[SHOT: FULL ANIMATION]` (each holds until the next), anchor every marker on
  the first words after it in vo.json (projects/postgres-for-everything/source/shots.js) and make those the windows: ON CAMERA
  = the full face with at most a small tag, SPLIT = face beside the animation (an overlay beside him in the hook), FULL = deck.
  The gaze model is only for scripts without markers.
- **Dark mode by default** ("I prefer dark mode"): look directions are dark unless he asks for light.
- **No split-second frames at a face edge, no dissolves between face and deck**: a 0.3 s crossfade ghosted the slide's heading
  and the corner tracker over his face, and a hook slide showed full frame for 1.2 s after its window. Windows open and close
  with a cut on a slide boundary.
- **Every code example and every fact is correct, checked in the pipeline**: SQL runs on a real Postgres (scratch cluster;
  extensions through their official Docker images), not just a syntax pass; facts against their primary source.
- **Channel screenshots never show view counts or upload dates.**
- **Braandly on screen = braandly.com + a real capture of the site.**
- **Grade the A-roll** before the first preview: his studio reads too blue ("the aroll is too blueish"). Use `npm run grade`
  (references/color-grading.md): ask first, `--review` renders the house grade (natural, temp -20 / tint +7, his pick
  2026-11-21) + 7 variants on a clip where he looks at the lens, he approves one with `--pick`, only then the full
  grade. Never approve a grade from stills of the whole video. Review folders hold videos and PNGs only, no .cube files.
  Skin saturation stays capped at 1.2x the recording ("my face is kinda too saturated").
- **Cut pacing = his edits' spread** (2026-11-21, `/cut-pacing`): sentence pauses ~0.31 s median, varied 0.15-0.45 s,
  never over 0.6 s; ~169 wpm. Measured on the four edits he picked as the reference. The old caps were wrong on both
  sides: kafka/reverse-proxy (0.5-0.6 s) dragged, undo-git (every join 0.12-0.2 s) was tighter than any of his edits.
  A pacing review (house / tight / relaxed on one stretch) comes after the take list and before the cut; `npm run pace`
  reads IN BAND before the first preview. Never speed up the voice.
- **Cuts read continuous, not cut every second** (2026-11-21: "I would still love the placement for the recommended but
  with the cuts, continuity of the relaxed"). A natural pause already inside his band is left whole when trimming it
  would save under 0.35 s (house.continuity), so the picture jumps less often (undo-git 33 → 27 cuts a minute); every
  join crossfades the room tone over 30 ms instead of dipping to silence (house.xfade).
- **Retake cuts are plain hard cuts, placed by the audio** (localhost, 2026-11-22): he chose them over a morph cut, a
  dissolve and cuts shifted onto his posture holds. No transitions between takes, no punch-ins.
- **Cut to the script, word by word** (localhost review, 2026-11-22). Never cut inside a word ("Don't ever do that"); no
  word or phrase said twice unless the script says it twice (now/now, let's/let's test, and and, a tool a tool, its own
  small localhost / its own localhost, the bug sentence twice); no silent stretches where he types; the last word keeps
  room after it; holds over 0.35 s lose a third. He gave the script so the cut follows it. Second review, same day: a
  stretch said twice inside one take 0.15 s apart ("a tool / a tool", whisper hears it once), the end of one take
  said again by the next ("127.0.0. / 127.0.0.3"), a hand trim that cut "dot one" off an address and no pause after
  "the 0.0.0.0 Day bug.". The cut now finds those itself (rough-cut fixRepeats, the edge check on trims, sentence ends
  read from the take's own punctuation) and ends with a per-segment verify that must read clean before he sees it.
  Third review (docker-vs-kubernetes, 2026-11-22), all missed by the verify: an "Ask-" false start before "asking which",
  a "handles the" fragment take, "with someth- / with something" inside one take, "It's just measuring / and keeps"
  before "It keeps measuring", "CRI-O" cut off mid word (re-said in the next take, which had been dropped), no beat
  after "Same box, different crane". "If they are not in the script, it should be removed." So every cut also gets a
  **chunk sweep** before he sees it: the cut's audio split at every dip (below voicing.edge_db, -42 dB, for 0.06 s), each chunk transcribed on its
  own (whisper-server, medium.en), read against the script line by line. A 1-3 word take not in the script, or a line
  whose last word is cut off and re-said in the next take, is a cut to fix.
  Fourth review (ci-cd-pipeline, 2026-12-02), after verify and the by-ear check both read clean: "A con- / a config
  file", "so it's / so it works", "builds / then builds" ("Add to the pipeline to always check for repeats like this").
  The chunk sweep now runs inside `rough-cut` verify: every cut segment split at its dips, each chunk of 0.2-1.6 s
  transcribed ALONE (single chunks and pairs, since "So... / It's-" spans two) and flagged when its words start what
  the cut plays next, itself read alone (whisper's times over a whole segment smear). A connective swapped on the
  retry ("and builds / then builds") counts; a chunk whisper reads as nothing ("A con-") is read again with the next
  words as its prompt and counts when it starts like them and stops short (RC.chunkRestart, RC.promptedRestart;
  settings in assets/pace/house.json `restarts.sweep`). The reads go through one whisper-server (model loaded once):
  a whisper-cli run per chunk took 73 min for one verify. Review 2: "There should be a slight pause between 'The
  runner starts with nothing' and 'so it catches'": every join on a script comma, colon or semicolon now gets at least
  house `retake.comma` (~0.3 s of silence), capped by the raw pause (RC.commaJoins at --stage cut); ranked as
  mid-sentence pauses, his own 0.4-0.5 s comma pauses had been cut to 0.04-0.1 s. The same review: a mis-take kept over the right one ("and don't" for "and
  those live"), a script phrase dropped ("real users"), and no beat between "lines with uses" and "pull in" (a hand
  `joins` pause): read the cut's transcript against the script line by line before handing it over.
  Fifth review (networking-one-tap, 2026-12-05): about 20 repeats ("so no / so nobody", "long polling keeps each" twice,
  "like signposts at a junction" twice), "instance" and "spun" clipped, four pauses padded by a breath, all after the
  verify read clean. "Why is it difficult for the pipeline to find issues like this on its own?" Because every check read
  whisper, and whisper writes clean text: it drops a restart and its times drift up to 0.6 s. The cut now also reads
  every island **verbatim** (scripts/verbatim.py: a CTC acoustic model, no language model, so it prints what was said,
  20 ms word times; cached in source/verbatim.json) and renderer/disfluency.js reads that: a phrase heard twice, a long
  word heard twice, or a two-or-three-word start stopped on a cut-off word and restarted the way the script says it, is
  cut on its own at the quietest point between the words (logged in edit.json `auto`); a one-word or cut-off-word match
  is only listed. Voice edges come in to the words (a span with no word is a breath), an edge more than 30 ms inside a
  word is refused, and verify reads the finished vo.wav verbatim: runs said twice, a join pause over 0.5 s word to word,
  a sentence join under 0.25 s. **His review notes are labels**: each note goes into
  projects/<slug>/source/review-notes.json (raw seconds, kind repeat / clipped / pause-long / pause-short, ok: true for a
  flag that was wrong) and `npm run cut-eval -- --project <slug> --fixture` must pass before the next cut; the fixture
  (words only) makes `npm test` replay every label. A note no check hears yet is kept as `check: "ear"` so the miss
  stays visible.
- **Phones are accurate iPhone mockups** with real app icons in the dock, never coloured placeholder squares; a queue
  metaphor shows a queue (several tickets on the rail before and after the one being pinned); a "workers pick" demo shows
  each pick as a visible move from the worker to the row.
- **A closing checklist can carry accurate items the voice doesn't name**, to fill its columns.

## postgres-for-everything, review 2 (2026-11-17)
- **Script shots, then a gaze check.** Every ON/SPLIT window from the script gets its frames looked at; where he is not
  looking at the lens it turns FULL (s12, s25, s35 here). A window that must end mid-slide gets its own slide boundary: a
  letter-suffixed slug (`13b-…`, `40b-…`) is its own slide id (core/registry.js, renderer/timeline.js), so nothing renumbers.
  Seed timeline.json from the cue sheet (the project's source/tl-seed.js) before `npm run timeline` when slides are added.
- **The hook can be full motion graphics** when he asks; the overlay-beside-the-face hook is the default, not a must.
- **Grade by measurement.** A colour-temperature filter left the white wall lavender ("you didn't adjust the bluish hue").
  Neutralise a measured white patch with per-channel gains (colorchannelmixer) and show a before/after still.
  `npm run grade` now does this (Bradford adaptation of the measured neutral, toward his learned target, not pure white).
- **No key clicks where the typing is hidden.** Typed rows inside ON / overlay windows are dropped (the project's typed.js);
  a SPLIT shows the slide, so its typing keeps its clicks.
- **Overview lists hide what is coming** ("Don't show the extensions names. Should make them curious"): "?" rows until each
  item is said, built-in features included.
- **Product results carry real product photos** (openly licensed, looked at before use), never grey placeholder squares.
- **Transformations keep the source visible** (running → run, runs → run): the reader must see both ends to connect them.
- **Graph edges stop at node edges**, never inside a translucent circle; captions never sit on a chart's line or axis.
- **Rebuilt sites are checked against the capture icon by icon** ("the dropdown icons are off" on braandly.com).
- **Code:** check-code runs pgvector on a local Postgres install that ships it (Postgres.app) when Docker is unreachable.

## postgres-for-everything, review 3 (2026-11-18)
- His review times are preview times: footage + the intro's length after the splice. Convert before moving anything.
- Face-window ends are cut on the last frame he is on the lens: eye-sheet the last ~1.4 s of every window and pin the next slide there.
- Split windows wipe, and the wipe is the pipeline default ("the split view transition should be the default in the pipeline"): 0.4 s, inside the split's own first/last slide. ON windows push ("still no transition from overlay to full motion graphics"): the deck slides off the face and back over it, 0.4 s, never a dissolve. Where an end is trimmed for a look-away, the push finishes by that frame. A split that meets an ON window, or a window at a splice, cuts.
- Slides push between each other ("we don't have any transitions in between views anymore?"): `xf: 'cut'` only at the intro splice or a deliberate same-picture continuity cut. Face-window edges cut by themselves (slate xhold).
- Reveal edges are written from timeline.json slide starts, exactly: `npm run dual` refuses edges 1-50 ms off a boundary (a one-frame flash of the wrong layout).
- A slide that opens on a cut from the face shows its eyebrow and headline from its first frame (slate: automatic).
- JSON on screen is pretty-printed: one key per line, closing braces on their own lines.
- Rulers / spectra show three zones when the script is "does a lot / needs a specialist / breaks": green, amber, red.
- The channel page shows the newest upload first, including one going live the same day (title from its project.js, duration from its master).

## localhost-vs-0000, review 1 (2026-11-22)
- **Script shots AND lens contact (review 2).** The Visual cues say what a moment shows; whether the face is on screen is
  decided by where he actually looks: run `scripts/gaze-model.py predict` on the cut footage, and place every ON/SPLIT window
  inside a lens run. On a beam-splitter take the model is under-confident: read the 5 s means of p_smooth, take the bins
  that clearly rise above the floor (0.22 here) as lens, and check them against what he says there ("you can do
  something interesting" was lens). Never a split where he reads; never full deck where he talks to the lens.
- **Split layouts use the full content width.** slate draws a split slide at 0.8 scale on the right; a 960-wide layout
  fills only 60% of the panel.
- **A new theme gets a name nothing uses.** Check `ls core/styles core/templates` (and `git ls-files`) before naming one: the
  first build of this redesign wrote over deno-is-dying's committed `dusk.css`. This video's theme is `twilight`.
- **His review times refer to the cut he watched.** After a re-cut, map each mark to the WORD it fell on in the old vo.json
  (kept in .whisper/old/) and find that word in the new one; the shot map's `until` phrases do the rest.
- **(Visual: …) cues are a shot map.** `npm run shots -- --project <slug>` aligns the whole script to the cut vo.json and
  prints every shot in deck AND preview time (+ the spliced intro after `splice.at`); `--preview 9:47,11:09` converts his
  times. Diagram / UI / code cues are FULL (the hook too: "Beginning should be full motion graphics like in the script");
  two-sided cues ("split screen", devices or cards side by side) are SPLIT; title cards and subscribe moments are ON.
  source/shots.override.json adds the lines he says to the viewer and a few more splits; no shot under 4 s.
- **Re-run shots after every cut change**: a cut moves every later line, and the face windows move with it.
- **The same diagram is one slide whose states animate** ("transitions several times instead of animating in or out the
  changes"). Every point he explains changes the picture on its word (doors light per bind address).
- **Something new enters at least every 7 s of speech** (`timeline --check` STILL); `data.still` only for code read in silence.
- **Grounds move, never plain grid lines.** Design variants differ in design (layout, drawing, type, motion), not colour.
  He picked illustrated scenes + clean tech diagrams, with an iso / 3D view when depth explains better.
- **Errors are real captures**: Chrome's page from a closed port via Puppeteer, real curl / node output; a command shown
  with arrows naming each part (`-p 127.0.0.1:3000:3000`: host address, host port, container port).
- **Output under the right OS**: a Linux table under a Linux prompt; `console.log` lines match the bind they print.
- **Probe**: WRAP (one-line UI text on two lines: status bar, terminal lines, pills), CLIP-UI (a line half under a
  terminal's edge or off its side), arrows and walls through labels. All must be 0.
- **Rough cut**: a plosive release after a dip ("looked up", the p 0.10 s after the vowel) belongs to the word
  (house.json voicing.release); a sentence end keeps its pause even when the next take starts right on a breath.

## docker-vs-kubernetes, review 1 (2026-11-22)
- **End states hold, briefly**: "all of the end animation frames … are all showing for just a frame" (review 1), then "I didn't ask for
  pause everywhere. Reduce all the pauses you added by 1/2" (review 2: 37 holds of up to 1.7 s, +41.8 s, read as dead air).
  Holds stay short (target ~1.2 s of end state, a hold never over 1 s) and are named at the handover as added by me. A
  full-frame slide keeps its end state ~1.2 s before the push: run `npm run pauses -- --project <slug> --suggest`
  on the first timeline (it reads timeline.json + vo.json, places each hold in the silence before the next line or the
  quietest 10 ms of a tight join, skips face windows) and put its list in `PROJECT.pauses` before the first preview.
  After pausing, map the cue sheet's VO windows through the same holds (renderer/pauses.js shiftTime) and move
  `splice.at` and every reveal edge with them.
- **Pills in sentence case**: every pill and badge starts with a capital ("They aren't competing for the same job"). A
  first word that is code or a lowercase name stays (containerd, a path, `api`; `PROJECT.probe.lower` for project names;
  cls `mono` for a command). Probe PILLCASE.
- **Centre or align**: a pill under a block lines up with it (left edges, centres or right edges). Centre with cls `cx`
  (x is the centre). Probe ALIGN.
- **Full-camera windows carry motion graphics**: never a tag alone. A question he asks to the lens gets something that
  moves (the hook's harbour trio with ? badges), and the closing face windows call back to the video's analogy and its
  diagrams (a board healing, the trio building, a strike).
- **Agenda over the face reads top down**: a numbered list, ? until each stop is named (kind `steps`), not a strip.
- **Reuse a scene, don't repeat it**: two rows that extend one diagram are one slide whose states animate (the tool map).
- **A request moves as a pill that hops**: down a stack, one hop per spoken layer, each layer lighting as it lands; never
  a dot sliding at a fixed speed.
- **Characters for people**: an operator, a manager, a cook come from the cast (DiceBear via `npm run kit`, Fluent emoji),
  never a flat drawn figure.
- **Code whole**: an editor shows the whole checked file or nothing; a file cut mid-structure (a Deployment ending at
  `selector:`) reads as wrong code. Give it its own slide when it needs the height.
- **Subscribe bar**: it enters with its slide, its clock led so Subscribe is clicked on "subscribe" and the tour ends
  before the footage does, with the channel's click sting (`sfx.extra`, cta-sting.wav) from the bar's start. The outro
  shows the channel page (fresh capture), not a diagram repeated.

## docker-vs-kubernetes, review 2 (2026-11-22)
- **Pauses only where asked**: "I didn't ask for pause everywhere." Holds I add are short (see review 1, now ≤1 s) and are
  listed at the handover; the pauses he asks for keep their full length.
- **Rows line up on their centres**: a box between two logo tiles is centred on the tiles, not on tile + label.
- **One item per hero beat**: when several items share the hero's beat, the pulse ring lands on one of them at random
  (it outlined a whole logo + label). Give the hero beat to the one element that should pulse.
- **Pills never straddle**: a pill sits inside a panel or clear of it. Probe COLLIDE.
- **Reserved class names**: `.cur` (base.css: the pointer, absolute and hidden) and `.lt` in an over (slate: the white
  logo tile) are taken; a theme element named so vanished or turned into a white block. Probe CLASS.
- **Analogies drawn realistically**: the thermostat is a real round smart thermostat beside a live chart of the room
  (desired dashed, actual tracing, the gap shaded), not an abstract box.

## docker-vs-kubernetes, review 4 (2026-11-23)
- **Face overlays sit a little high and never jump**: every `over` is `valign: 'top'` with the column starting ~160 px
  down its band (review 5: "too high. I said slightly and not the complete top"). A centred column re-centres each time a row
  joins (41b → 42 jumped); "I prefer the higher position", "same for the remaining overlays".
- **File icons from Material Icon Theme**, Dockerfile (the whale) and YAML included (bistro MI); never a letter glyph.
- **Real-looking registries**: images carry a full registry path (`docker.io/<org>/api:1.0`), not `myregistry/…`.
- **Scales hang**: a pan hangs from the beam end on strings down to the rim of its dish, contents inside the triangle.
- **Holds measured, not trusted**: the aligner squeezes words ("3 AM." aligned 0.2 s long, voiced 0.6 s); a hold placed on
  its word end split "A" and "M". `npm run pauses --suggest` now measures the audio at every hold.
- **The hook never spends the analogy** (docker-vs-kubernetes, 2026-11-23: "should we include the images here at the beginning
  or we're giving too much away?"): the opening face card carries each name's real mark and a "?" where its picture goes; the
  analogy drawings appear on the slide that teaches them and again in the payoff. Each tool gets its own official mark (Docker
  Compose = the octopus from github.com/docker/compose, never the Docker whale).

## database-indexes (2026-11-24)
- **After a render phase, report; don't prompt** ("Dont prompt after a phase to make a decision instantly. Just report
  progress, show and copy the path"). When a preview, master or any render finishes, end the turn with what was done, the
  full path(s) and the folder on the clipboard, then wait for his notes. AskUserQuestion is for picks that block the work
  (take lists, looks, grade variants), never right after a phase.

### database-indexes preview 1 (2026-11-24)
- "Redesign all the motion graphics … this is not good enough": diagrams are illustrations that teach (drawn props, hand-lettered
  notes, real UIs), held to the postgres-for-everything video's bar; a look picked for one part (iso blocks) stays in that part.
- A B-tree looks like a tree (wood, branches, paper pages, leaves), not floating slabs or an org chart.
- Loading states are skeleton rows, never a spinner; the fast app loads almost at once; nothing re-animates (blinks) on the next slide.
- Always a real UI mockup (the YouTube app, not grey boxes); every icon a card asks for must exist (an empty icon slot reads broken).
- Face on every lens stretch (per-slide gaze means); split panel centred on his body (split.x from a crop test, not .5).
- Holds were still long: shorter by a quarter. Channel screenshots include a video scheduled for the next day.
- Run the repeat sweep up to the last word of the cut ("If you enjoyed this" twice in the outro reached the preview).

### Views and review 2 (database-indexes, 2026-11-24)
- Views have names (core/views.js), used in storyboards and PROJECT.reveals (`view: 'pip'`): deck · face · overlay-fade ·
  overlay-box · split-left · split-right · pip (round or square face box in a bottom corner, the deck eases to .84).
  Every change between views animates (push, wipe, slide); never a hard dissolve.
- Phone flows start on the home screen and tap through to the screen that matters, each tap a click; load times realistic.
- Every line that shows a direction ends in an arrowhead (folio: data-arrow).
- Holds stay rare and short (review 2 halved them again); no hold after every sentence.
- The probe's SVGTEXT / SVGSPILL / SVGCLIP (text overlapping text, half off its card, off the frame inside drawings) must be 0.

### database-indexes, review 3 (preview 2, 2026-11-24)
- **Every view change moves.** Splits always wipe in and out (in/out .4, never in 0); split → pip morphs (the face third
  shrinks and rounds into the corner box); pip → overlay grows the box to full frame; overlays push. Splits sit on the LEFT.
- **A hook about two apps can open as a split**, then morph into the pip: the face third beside the phones, the box in the
  corner once the explanation starts.
- **App mockups are real apps.** Home screen with the app's own icon and label (no stock label under it), the app's real
  account screen (greeting, balance card, quick actions with icons, account rows, tab bar), lists with merchant icon tiles
  (never letters), times and dates like the real UI, day headers. Two apps never share data.
- **No API is instant.** Every load shows the skeleton, timed from the request (the tap + the screen push), even 0.3 s;
  each step of a flow (icon tap, app opening, row tap) has time to read (about 1 s or more between taps).
- **A taught picture carries forward.** When a slide sets up a set (four face-down cards), every following slide of the set
  keeps it on screen (a strip in the heading band) and turns over the card it is about.
- **The ground keeps texture** without lines: faint large sketches drifting through the middle and a fine paper grain.
- **Overflow is checked in the view a slide plays in** (probe VIEW pass): split panel, pip corner, overlay cards.

## Review rules from race-conditions review 2 (2026-11-28)
- **Mock-ups look like real screenshots** ("all the mockups should look like screenshots from a real phone and look very
  real. Add this to the pipeline so that any future or current project will pick that"). Every phone app, banking or
  airline app, dashboard, browser and UI is built to pass for a screenshot of a real product on a real device: iOS
  status bar, nav and tab bars, system font, real density and spacing, real icons, realistic data. Before building one,
  look at two or three real apps of that kind online and copy their structure (never their brand).
- **No constant wiggle.** Outlines and text never boil, jitter or wobble while on screen ("distracting... people with
  eyesight issues will not find it easy to watch"; "I dont like the wiggly boxes"). Shapes animate in and out, then sit
  still. The ground may move slowly; a polka-dot grid alone is not a background.
- **An icon for every file type** shown in an editor or chip (.s, .c, Makefile included, Material Icon Theme), and the
  status bar names the file's real language (Assembly for .s, C for .c), never a default.
- **Use the space.** Phones and diagrams large; no small content in one corner of an empty frame or split panel.
- **Show the demo, not only the explanation**: when the voice runs something ("let's run it twice"), a Terminal or an API
  client runs it on screen with real output.

## docker-image-size preview 1 (2026-11-28)
- **Mid-video subscribe:** overlay-box (no gradient over the face), the subscribe bar bottom centre and big (over.center, valignC 'bottom', k2 ~.8).
- **Stacks build on top:** a new layer/sheet drops from above onto the pile; never grows from underneath.
- **Code highlight = diagram:** the lit line is the one creating the element on screen, one per beat; the first lit line is never scrolled out of the editor.
- **Continuation = same slide:** a line that adds to the diagram on screen builds on that slide (no push, no re-titled copy).
- **Production app:** the demo app is a multi-file project (src/routes, db, config, models, middleware, test/), all in code/.
- **Fill the frame to safe.b**, the background always moves, no label repeating the eyebrow, analogy drawings detailed and realistic.
- **End state visible ~1.2 s before every push:** last beat ≥ ~2 s before the slide end; timing first (merges, boundary pins), holds last.
- **PIP keeps the deck full width** (race-conditions review 3: "For pip, always take full width and not add space to the
  left or right"): pip reveals pass `scale: 1`; the face circle sits over an empty corner.
- **Avatars on light cards**: black-on-white character art gets a light paper card on dark decks ("I dont like how the
  images look inverted").
- **Handwriting only for headlines** in hand-drawn looks; labels, tags, rows and diagram text in Inter / JetBrains Mono
  ("make everything more readable").
- **Tickets, passes, receipts look like the real thing** (airline band, codes, barcode, stub), never an outline card.
- **Diagrams are solid and colourful** (race-conditions review 4: "make all diagrams colorful, solid and non chalk"): every
  box a solid tinted fill with a bright edge, one hue per part (stack, heap, queue, RAM, CPU…), never white outlines on the
  page, even in a hand-drawn look.
- **The PIP never costs the layout**: a slide keeps the same full-width layout with or without the face circle; shrink the
  circle (220 px) or lift the content before re-laying a slide around it ("still padding in pip").
- **Value flips sound**: every board value change rattles like a split-flap (scripts/sfx.js reads `steps` beats; on by default).
- **Subscribe bar click on the word**: an over-the-face bar's `lead` is 2.98 s (SUB.CLICK), so Like and Subscribe press as they
  are said and the clicks finish before the slide ends ("like subscribe animation never plays").
- **Overlay windows ramp in on the boundary** (`at` = slide start + 0.4), never during the outgoing slide's exit ("face shown
  during transition").
- **Statement slides get a frame**: a takeaway is shown as framed cases (cards, flows, outcomes), never bare lines of text.

### docker-image-size preview 2 (2026-11-28)
- Tag/label text is never squeezed (no SVG textLength): one type size per diagram, the stake widened to fit (sediment throws when it can't).
- VS Code status bar shows VS Code's real language mode (.dockerignore / .env = Plain Text, .gitignore = Ignore) and drops items off the right in a narrow window; nothing runs into the rounded corner.
- Labels never sit on an arrow or on landing dust: the arrow routes clear of tags and its words go in a chip.
- Buried items stay inside their layer (rows if needed), labels included.
- Mid-video face asides that are a single short line prefer pip over split when the split panel would start near-empty.
- Monitor-type claims ("RAM/CPU unchanged") are shown as live, moving graphs side by side, not static dials; no values unless measured.
- **Screens match the story moment**: after a booking or payment the phone shows the app's confirmation screen (trip page,
  receipt), not the form with a banner on top ("They've already booked. Shouldn't this be the confirmation screen").
- **Fintech numbers stay real**: an app never shows a negative balance a real bank would block; show the race as a lost
  update (balance $200 while $1,600 left), not an overdraft ("No fintech should [show] negative").
- **PIP is a rounded square** by default on these decks (`shape: 'square'`).

## ten-layers-of-caching-2 preview 1 (2026-11-30)
- **Transitions are quick, and the whoosh lands on the motion** ("the transition should be faster", "sound effects timing ...
  just when they are about to actually transition"). Slide pushes 0.25 s (`PROJECT.transitionDur`, read by `npm run
  timeline`), face-window ramps `in`/`out` .25, pip ramp .3. Each whoosh starts so its audible onset hits the first moving
  frame: deck → face at `at - in - onset`, face → deck at `to - onset`, a deck push at `boundary - xf - onset` (whoosh.wav
  onset 0.03 s, the Mixkit arrow whoosh 0.21 s). No whoosh where nothing visibly moves (a card that only changes its words).
- **The pip shows the face, measured** ("My face doesnt show well in the pip"): crop the box on the face box Vision measures
  over that window (centre x/y, crop ~1/0.6 of the face height), never the frame centre; on a vertical deck the box sits
  above the apps' caption block (`pip.bottom`) and is ~320 stage px.
- **No marker that reads as "you are here" unless it is** ("Why is the indicator on 3?"): a part 2 ladder drops part 1's
  gold "backend" tag; the recap says what part 1 covered and lights the next slot.
- **Name more than the voice does** ("Also add other examples"): a scene that names one or two tools also shows a few real
  alternatives as dashed "also" tags, popping after the named ones (galley `alt`), all with their real marks.

## ten-layers-of-caching-2 preview 2 (2026-11-30)
- **Captions carry no punctuation** ("No commas or punctuation"): `PROJECT.captions.punct: false` strips leading/trailing
  commas, full stops, quotes from the burned-in words (core/captions.js); inner dots and apostrophes stay (Next.js, don't).
  The .srt keeps its sentences.
- **Examples on the card that names the tool, too** ("Around 54s, include other cdns examples. Not just in the next frame"):
  the face card where the voice names a tool (Cloudflare) carries the alternatives as dashed chips (`alt: true`), not only
  the full graphic after it.
- **"Stale data, images" means both**: when the voice lists two things, the scene shows both (a stale-price pill and a
  stale-image pill), not one.

## ci-cd-pipeline, preview review 1 (2026-12-03)

- **Every end state holds, enforced.** "Whenever we get to the last animation, the last item shows up ... it automatically
  transitions, but there is no wait so that users can digest that frame ... I've noticed this repeated in other projects."
  `npm run timeline -- --check` now ERRORS when a slide's last element lands less than 1.0 s before its push (renderer/
  timeline.js `checkBeats` endHold; exempt: the last slide, a slide ending inside a face window or at the splice,
  `data.noHold`). Fix with `npm run pauses -- --suggest` (a short hold in the silence before the next line, put in
  `PROJECT.pauses`, then `npm run pauses`) or an earlier anchor. Run the check before every preview.
- **Typing always sounds, measured every time.** "All typing animations should always have typing sound effects. This
  should be in the pipeline." `npm run sfx` measures the typing on the page itself on every run (scripts/typed.js, or a
  project's own typed.js) and uses typed.json + clicks.json by default (`sfx.typed: false` opts out). Never fake typing
  with a width or opacity reveal: only the engine's typing (SL.vsc blocks, SL.term, typeRows) records and sounds.
- **Creating a file is shown, never popped in.** "When I said let's create ci.yml, it looks real like we create a new
  file, type it ... and not just that it just appears." VS Code: the folder is selected, the inline new-file box types the
  name (with key sounds), the Material icon appears, Enter opens the tab, then the content types.
- **Boxed overlays carry no gradient.** "Use the second overlay style for the left side with boxes" + "since we already
  include added boxes to everything in the overlay, don't add this gradient/black gradient overlay": every
  over-the-face line sits on the LEFT in its own solid box (icon chip + text), view overlay-box, no dark fade.
- **Real UIs from real screenshots.** "Take screenshots online from GitHub, VS Code, and all the platforms we are showing
  to render pixel perfect UI ... there's usually a toggle, all of those minor details should be there." Capture the live
  page (or the vendor's docs image) into the project's assets/ref/ first, log it in SOURCES.md, rebuild to match.
- **Editors show where they are in the file.** Moving to the next job in the same file scrolls visibly (scrollbar thumb,
  continuous line numbers), lands with at least two lines of the previous block above, and marks the step ("Job 3 of 4").
- **Corner face box: a rounded square** when he asks; circles are no longer the default for asides.
- **The channel page shows the scheduled video too**: the newest local project that is finished but not yet public
  (its thumbnail from the -thumbs project) goes first, before the latest public upload.
- **Diagrams, not decoration.** "All of the diagrams should be better and improved overall": no empty glass tubes, unlabeled
  liquid pills, empty brackets or clipped numbers; solid tinted boxes, labelled, filling the frame to safe.b.

## ci-cd-pipeline, preview review 2 (2026-12-03)

- **Holds are short.** "The pauses durations need to be adjusted ... other sentences seem to have unneeded additional
  pause": the end-state rule is 0.75 s before the push (timeline --check endHold), `pauses --suggest` targets 0.75 s with
  holds of at most 0.7 s. Never a reversed ("bounce") hold next to a face window: it was heard as an audio glitch.
- **Boxes draw on as they fade up** ("the transitions for boxes and diagrams should be fade up but like drawing it",
  as in postgres-for-everything): `PROJECT.entrance = 'draw'` makes every SVG scene part that rises and holds a stroked
  shape draw its outline over .55 s while its fill and text fade up (core/templates/folio.js drawup).
- **Scrollbars wherever content scrolls** ("Always add scrollbars where needed"): editors (bistro vsc draws VS Code's
  scrollbar whenever the file is longer than the window), terminals and browser pages.
- **Nothing touches its box** ("Texts and icons in a box shouldn't touch the edge"): the probe's NEST check flags a box
  inside a box, or an SVG text/image/rect inside a drawn rect, closer than 8 px to the edge (text: 8 px at the sides).
- **Repeated layouts are one slide** ("Same slides should be reused for both"): when the next line stays in the same
  file and diagram (job 2 → its tag), it is the same slide, never a near-identical second one.
- **Meters read like real ones**: a disk that "never fills up" is green and moves through believable numbers (41% → 14%).

## ci-cd-pipeline, preview review 3 (2026-12-03)
- **Every box draws on, the whole video** ("From some point, the boxes revert to fade up"): with `PROJECT.entrance =
  'draw'` the folio drawup covers SVG parts with fx `rise`, `pour` and `drop`, not only `rise`. Pick any of those for a
  box; `pop`, `fade` and `slam` stay for badges, highlights and stamps.
- **Code big enough to read on a phone** ("make the code editor bigger and the code fonts bigger"): code type 22-24 px in
  world units; drop or narrow the file explorer unless the slide is about files; give the editor the width.
- **Use the whole content box** ("make the area the items occupy bigger"): on a top layout with a docked tracker, the
  content box runs from y 188 to the caption-safe 870 and 1680 wide (PROJECT.grid), so a 1640 x 680 world draws at 1.0.
- **Git history is drawn as a git graph**: branches are coloured lines into a merge commit on `main`, never a filled
  capsule with arrows.
- **Avatars in a ring are clipped to it** (SVG: a clipPath circle; HTML: overflow hidden + border-radius 50%).
- **Every icon slot shows its icon**: a sized `<img>` (width/height 100%) inside the slot, never a bare app image.
- **Old previews are deleted, never kept as -vN** ("Always delete the old previews to save space or unused assets. Add
  to pipeline"): `dual --preview` / `assemble --preview` remove every older preview video and other preview chunk cache
  once the new one is written (its own cache stays for --resume); `npm run tidy -- --yes` after each preview clears the
  rest (superseded A-roll copies, original audio, finished caches), keeping the pauses inputs.

## ci-cd-pipeline, preview review 4 (2026-12-03)
- **Git graph lanes, not arrows into a capsule** ("Redesign/improve"): one lane per branch level with its row, the branch
  name over it, its own commits on it, all lanes curving into one merge commit on `main`; no arrowheads in a git graph.
- **Space before the split** ("Should be a bit space before the split"): split panel items keep >= 16 px from the
  divider and the frame edge (probe SPLITGAP). A slide that sets its own --spk must leave that room (s02/s03: .95).
- **One UI leaves, then the next arrives** ("Slight glitch when transitioning"): when a slide swaps one window for
  another (editor -> browser), the old one exits on its own beat and the new one fades in a word later as one unit
  (window and page on the same entrance, no scale-up of the frame while its page only fades).
- **The video ends on the last word** ("after I will see you in the next one, remove the frames after"): PROJECT.end
  = where the voice reaches the floor after the last word (~0.2 s), and the last face window ends there too.

## where-api-keys-live, master review (2026-12-04)
- **Errors sound like errors** ("When we indicate errors, it should be the error sound effects and not just the pop. So
  add this to the pipeline. Whenever in the UI we indicate or show error, or show a process being or returning error or
  being rejected, we should have appropriate sound effects"). `npm run sfx` measures every error moment from the page
  (scripts/typed.js → sfx-marks.json) and plays the err role's sample there, dropping any pop within 0.35 s. Found:
  parts marked `data-sfx="err"` (KR: `o.sfx: 'err'`; errorSlip, a red reader LED and a red door display mark
  themselves), a press with a red tone, and red error text (denied, expired, error, exception, failed, rejected, not
  set, 403…) inside a small beat group. A refusal drawn without words (a bounce, a gate dropping, a red flash) needs
  the mark by hand; a red X pill that states a rule ("Never share") is not an error and keeps its pop. Read the
  `err` lines `npm run sfx` prints and check each against the screen.
- **Every count ticks** ("Counting effects should have counting animation"): every number that counts on screen
  (folio `data-ct`) gets the counter roll from sfx-marks.json, one tick per value shown up to 20 a second; a count up
  climbs and lands on a soft confirmation, a countdown falls and stops dead. Make a count run long enough to read
  (≥ 1.2 s for a price).
- **The pointer is real size and turns into the hand on clickables** ("Cursor should be smaller and pointer on
  hover"): `KR.cursor(x, y, {hover: [[on, off?], …]})`, a 24 px macOS arrow that swaps instantly to the pointing hand
  while it rests on a button, a tab or a link. Never a 34 px+ arrow, never an arrow clicking a button.
- **Pills never touch their own border** ("the stops at checkout should have more padding right and not touch border"):
  KR.pill grows to its text whatever o.w says (~30 px right of the text); keep a pill >= 16 px inside its card (probe NEST).
- **List pauses are cut tight** ("You still didn't reduce the pauses between these words api keys, database passwords
  etc"): a spoken list (comma items) runs at ~0.10 s between items, sentence end into the list included. Measure each
  gap on vo.wav (20 ms RMS, -45 dB) and cut on the take joins first; a note about pauses means the AUDIO, not when the
  graphics land. Cutting a finished, graded cut: the same frame-exact spans from aroll-graded.mp4 and vo.wav, then shift
  every later time (vo.json words, cue-sheet windows to 4 decimals, PROJECT.reveals/end, sfx stings) by the removed
  seconds; pointer clicks as `sfx.clickAt` beat offsets so they follow on their own.
- **A face window opens as he turns to the lens, ramp included** (master review 2, 4:24: "When transitioning away, it
  shows my face away from the camera"): the 0.4 s push runs BEFORE `at`, so the face is on screen from `at - in`.
  Check gaze over that ramp too (gaze p ≥ ~.35 at `at - in`); move the slide start later rather than open on him reading.
  A subscribe bar keeps its own lead to "subscribe", so its window can start late.
- **A strike is as long as its text** ("Strikethrough longer than the text"): one stroke per text run (a name, a masked
  value), 4 px past each end, never across the gap between them or over an icon.
- **Bars stay rounded at every fill** ("Why is it not rounded when empty"): the spent part of a progress / TTL bar is
  clipped to the bar's own rounded shape, never a square stroke drawn over it.
- **Connectors touch what they connect** ("Doesn't touch the container"): a tag's string, a leader line or an arrow
  starts on the shape's outline, not a few px short.
- **One face window per slide, and the space it leaves gets content** (vertical-vs-horizontal-scaling preview 3,
  2026-12-16: "every once a second we are taking it away and adding it back ... leave it out as full animation until the
  next slide"; "Add a new diagram to the full motion graphics where we don't have my video showing because it's just
  wasted space"; "Whenever we leave split view, make use of the space that was there before"): a slide never takes the
  face away and brings it back (keep its longest lens run). A card slide's deck stretch draws a diagram scene above the
  card (brickhall kit BH.scene, faded out by the split wipe); a pip slide fills the box's corner with a small live panel
  while the box is out (BH.corner). LB→server cables keep fixed arrowheads ("Keep showing the arrows"). Social
  handles on an outro are written out beside their marks, never icons alone ("Icons are not clickable, cannot be typed
  in"). A split's face sits with headroom under the panel's ledge ("Shift it down in bits in split view").
- **The video starts as he starts talking** (master review 3: "Trim the beginning frames a bit so it immediately starts
  when I start talking"): the first voiced frame (20 ms RMS above ~-30 dB) is within ~0.05 s of frame 0. Measure it on
  the master; where-api-keys-live opened 0.30 s early and was trimmed 0.25 s (re-encoded at the master's settings).
  Fix it at the source next time: the rough cut's head pad before the first word stays <= 0.05 s. Measure it before the FIRST
  preview (vertical-vs-horizontal-scaling preview 3 opened 0.31 s early) and set `PROJECT.trimHead` (dual-render cuts it,
  splice-srt shifts the srt).
- **Look rounds and thumbnails live inside the video's folder** (networking-one-tap look gate, 2026-12-08: "whenever you
  render any looks, it should always be in the same main project folder ... similar with thumbnails too"): look variants
  are a nested project at `projects/<slug>/looks/` (`npm run render -- --project <slug>/looks`), thumbnails at
  `projects/<slug>/thumbs/` (`npm run thumb-new -- --video <slug> --out projects/<slug>/thumbs`). Never a new sibling
  `projects/<slug>-looks` or `<slug>-thumbs` folder. Older videos keep their sibling folders.
- **Every face window is clipped to his lens runs, shot map or not** (why-developers-make-content review 1, 2026-12-14: "I'm
  looking away but my face is shown", "shows my face when transitioning away"): the script's shots are candidates only. Before
  the first preview, intersect each window with `source/gaze.csv` lens runs: ramps included, open 0.3 s into a run, face gone
  0.8 s before it ends, edges inside a slide 1 s+ from its start and end, pieces showing the face under 3.5 s dropped.
- **No split-right: use a pip** (same review: "Instead of the split view being on the right, let's instead use PIP").
- **Analogy props do not outlive the analogy** (same review: "we still have OPEN EAT even after the restaurant analogy"): the
  one ground stays, its words and props change per section (market theme: `PROJECT.mkBlades`).

## laravel-rust-go, preview review 1 (2026-12-14)

- **Material icon for every file type, enforced** ("Always use material icon for any file type. Add to pipeline"): the whole
  Material Icon Theme map is vendored in `core/icons/material-files.js` (`node scripts/fetch-file-icons.js` refreshes it) and
  bistro's `ficon` reads it first. The probe fails `FILEICON` when a file in an editor tab, breadcrumb or file row shows a
  letter glyph, the blank page, or no icon while Material has one.
- **Avatars are photos, always** ("Always use images in avatars"): never a letter or initial in a circle, even for
  anonymous "User A / User B". The probe fails `AVATAR`.
- **Quoted pages are real screenshots, highlighted on the word** ("Include and highlight screenshots from those webpages and
  highlight the texts where mentioned, same as the benchmarks released"): every quoted or cited page (blog letter,
  benchmark, release notes, stats site) is captured with `npm run capture` (source/captures.json → assets/pages/<file>.png +
  the rects of each quoted phrase) and shown in a browser window that scrolls to each phrase and sweeps a highlighter over
  it as he says it. A benchmark shows every entry its source shows ("Show all the frameworks in the benchmark").
- **The finished frame holds, measured from when the last item has settled** ("When the last item shows, it transitions
  immediately"): `timeline --check` counts the hold from beat + settle (0.6 s, `PROJECT.settle` / `data.settle`) and
  needs 1.0 s (`PROJECT.endHold`). Fix by timing first: the boundary moves into the next line's slack (its first element
  enters on a later word anyway), continuation slides merge; `pauses --suggest` holds only as a last resort.
- **No layout shift between a slide and its continuation** ("Fix layout shifts"): a slide with `data.continues` keeps every
  element it shares with the previous slide in place (probe `SHIFT`, 4 px); better, build it as one slide.
- **Every press clicks and the cursor is the hand on anything clickable** ("NO sound effects ... No pointer on hover"):
  presses publish to `window.GL_CLICKS` (the subscribe bar does it itself now, `SUB.frame(p, T, o, t0)`), `npm run sfx`
  turns them into clicks; `pointer()` carries the hand, `pointerHand(id, on)` swaps it in while it rests on a button.
- **The face is never up while he reads** (the pip over his PHP take showed him reading the prompter): the [SHOT] markers
  propose windows, the gaze measurement disposes. Calibrate `lens-runs.py --dark` on labelled spans when the 2-means split
  calls the whole video "lens" (here: lens .47-.48, reading .50, threshold .488).
- **Accurate UIs and screenshots** ("UI and screenshots should be accurate", "All UIs should be improved. They aren't
  accurate", "No channel screenshots"): every UI is rebuilt from a fresh capture of the real page (Laravel Cloud, YouTube
  comments, GitHub releases, the @lifetechfacts channel), never from memory.

## laravel-rust-go, preview review 2 (2026-12-15)

- **No empty frame between slides** ("a glitch at transitions"): the engine's default push faded the old slide out, left
  the ground empty for a few frames, then brought the next headline in. Tracer pairs the push (`window.XF_PAIR`): the old
  slide slides off left while the next one slides in from the right with its headline already up (`xfin` / slate
  `headPre`). The probe fails `XFBLANK` when a frame 0.3 s before to 0.12 s after a slide start shows no words (paired-push
  themes, or `probe.xf: true`). Other themes still use the fading push: port the pair before reusing them.
- **Browser windows open on content** ("the screenshots are not loading"): a capture window without `top` opens on its
  first highlighted phrase, never on the page's banner and whitespace. The probe fails `CAPBLANK` when a window's first
  visible frame misses its first highlight, or (no highlights) is more than 97% one colour.
- **A headline never states a line before it is said**: "The real gap is CPU" swaps in on "real gap" (two spans and a flag
  item `on: [{b, cls}]`); a figure is a `?` chip until its word (s01's 18x).
- **Benchmark bars follow the table beside them**: every chart of one benchmark lists the frameworks in the source table's
  order, all of them, his three highlighted.
- **Channel shot on the close only, light mode**: the @lifetechfacts page is captured in light mode (`scheme: 'light'`
  in captures.json), whole (banner, header, video row; no views, no dates) and shown only on the sign-off. The mid-video
  subscribe is the bar alone.
- **Use the width**: content boxes 1720 x 674 (`PROJECT.grid`, `fit: true`), charts as big as the box allows.
- **Moving scenic ground** ("A, but don't make the background static"): the picked archipelago ground has clouds crossing
  the sky, an island pan, rolling sea and a boat crossing; every ground keeps visible slow motion, never a still picture.

- **Vertical: face centred, no shine, splits allowed, personal outro** (vertical-vs-horizontal-scaling preview 1,
  2026-12-15: "I'm not fully centralized, it glows too much", "should be split view", "should be personal branding and
  not lifetechfacts"). Set `PROJECT.sourceX` to the face's x in the recording so the 9:16 cover crop centres on him (pip.x
  and faceX then read .5). Shine on forehead and nose is graded down with the `skin_shine` slider (-70; note words
  shine/glow/oily). Vertical decks may mix split windows with overlays and pips, graphics ON TOP and the face across the
  foot (preview 2: "Motion graphics should be at the top in split"): `split: {top: .5208, dock: 'bottom', y, zoom: 1,
  wipe: true}`, the deck's opaque panel above the band with its card and the caption band on it; dual morphs a split
  into a pip and moves the footage when it meets an ON window. Face windows follow per-frame gaze (iris + head yaw from
  the cached MediaPipe rows, each look-away of 0.5 s+ checked on an eye sheet): pips slide in and out with the lens
  runs mid-slide, and card slides with a look-away inside take split windows that wipe mid-slide rather than going deck. A 9:16 outro uses the personal brand from core/brand.js, never the channel's YouTube bar.

## laravel-rust-go, preview review 3 (2026-12-15)
- **Overlay only on the first slide, the subscribe slide(s) and the outro.** "After the first slide and then the subscribe
  slide and the outro slide, every other thing where I'm looking at the camera should be either splits or PIP." Every other
  lens moment is split-left or a pip, mixed. Where he says he isn't on the lens (here 9:02), that slide is deck.
- **No flash entrances.** "The boxes, animation when it's showing, it's flashing. I don't like that." No amber (or any)
  tint laid over a box, bar or figure as it lands; boxes settle with a slow fade and a short drop. Probe FLASH: no fill is
  brighter mid-entrance than at rest.
- **Browser bars show the page's link**, not the bare domain (16 px, then a middle ellipsis, never cut at the edge).
- **Readability inside coloured fills.** A chip or card's own text keeps its ink colour whatever card holds it (an overlay
  copy once turned "18x" orange on an orange chip). Orange cards are deep orange with white words. Probe CONTRAST now also
  reads the overlay copy of every face window.
- **Comparisons focus on what the video compares.** A benchmark panel shows the frameworks the video is about (here the
  three Laravels); the full table stays beside it as the source capture.
- **Every arrow ends on a target.** A thread or arrow never runs off a panel into the ground.
- **Audio at cut joins**: a short word ("Now") jammed onto the next line reads as a glitch; a swallowed last word is
  replaced by a clean retake from the raw, never left. Listen to (or whisper + energy-check) every reported spot.

## laravel-rust-go, preview review 6 (2026-12-16)
- **An incomplete, off-script fragment comes out of the cut; it is never dipped.** Review 5 dipped the creaky tail of a
  "Now" fragment and he heard "the now is cut off and incomplete". Cut it out frame-exact (where the deck covers the face),
  keep the join pause in band, whisper the join, then shift every later time (vo.json, cue sheet, transcript, reveals,
  edl, gaze) and rebuild timeline + sfx.
- **A redesign he rejects goes back to the version before it** ("use the previous diagram"). "Previous" means the design he last approved before any redesign of mine, not the round before the latest one: s15 islands (my round-4 idea) went back to islands once and he said "you didn't revert this"; the fix was the PHP, Rust and Go cards with the orange thread. When unsure, show both posters. Keep a copy of a slide before
  any redesign round (the project is git-ignored, so nothing else holds it).
- **Progress bars over the face crawl slowly:** about one small step a second, never a fast tick.
- **A face window ends on the second he names,** before he looks away: move the next slide start into the pause after the
  last word so the 0.25 s push finishes on that time.
- **Set PROJECT.end ~0.2 s after the last word on every video,** before the first preview: a lip click after "see you in
  the next one" read as "a slight pulse".

## laravel-rust-go, preview review 5 (2026-12-16)
- **The subscribe line stays on the face, even when he glances away.** Trimming the face window so the deck carries the end
  of the ask was refused ("shouldn't be full motion graphics"). Keep the face to the slide's end.
- **A reported audio glitch: compare with the raw take first.** Map the word through source/edl.json and read the raw
  in 40 ms bins plus a whisper pass. (Superseded in review 6: the gain dip below was wrong, see there.)
- **"?" placeholders sit where their values land,** in the same alignment. Figures go in one fixed column, so the slots
  line up without giving away the ranking.
- **Helper over items draw nothing.** A frame-only helper kind in an over column still gets the `.ovi` accent tab: hide
  the wrapper (`.k-<kind>{display:none}` or zero size), or a dash hangs on the face.
- **Agent terminals run a real CLI** (`claude "…"` or `codex "…"`), never a made-up `agent` command.
- **Channel screenshots never scroll:** a still capture, top 0, no highlights.

## laravel-rust-go, preview review 4 (2026-12-16)
- **Re-measure gaze after every re-cut.** gaze.csv belongs to one cut of the A-roll; after a re-cut it maps the wrong
  frames (here the stale file read 615 of 616 s as lens). Re-run scripts/gaze.swift on the current A-roll before any face
  window is set, and check an eye sheet per window. When the 2-means calibration lumps everything into one run, read the
  per-second eye darkness and lid openness and the eye sheets instead. His word on a slide ("I'm not looking at the camera")
  wins over the numbers: that slide is deck.
- **No look-away at a face edge.** A face window ends before his eyes leave the lens, even inside a slide (the deck copy of
  the slide carries the rest), as long as the slide keeps >= 1 s of deck and the return is out of the slide's push-exit.
- **Signs: icon and text centred on one line**, the group centred in its box. Probe ICONALIGN (icon centre within 2 px of
  the text line, left/right gaps within 4 px).
- **UI label swaps are sequential**: the old label is gone before the new one shows (s22 "Edit" / "Saved" overlapped).
- **A progress bar on the face animates too**, not only its deck copy.
- **Results stay hidden until the results line.** A page capture during a setup line never scrolls far enough to show the
  results table (TRC.capture `stop`: the page y the window's bottom never passes).
- **Chart order: his stated order wins** for a focused comparison (Laravel Rust, then Go, then PHP); the captured table
  beside it keeps the page's own order.
- **The pip corner is empty of boxes, not only words.** Probe VIEWPIP now also flags painted boxes under the face box; a
  slate slide that plays in a pip may need `fit: false` so the fit does not grow it back into the corner.

## Overlay windows: face shifted right, columns varied (why-developers-make-content review 4)
- Every overlay-box window holds the footage pushed in ~1.2x pivoted left of the face (`zoom: 1.2, zoomX: .4` on the
  reveal), so the face sits further right and the left column has room (<= 720 px wide, right edge <= 840 at 1920).
- Over-the-face columns vary from slide to slide (composed card, stat hero, quote, small UI or illustration), never the same
  stack of icon rows; any glyph, arrow or label on the footage sits in its own solid chip.
- Every face edge that meets a full-graphics slide keeps in/out .25 so the slide pushes; in/out 0 is a hard cut and reads
  as a glitch. 0 only between two face views, at the splice and at the end.

## Zoom the reasons slightly; never take the face off a lens slide (why-developers-make-content reviews 5-6)
- Overlays play the footage unzoomed by default (column <= ~680 px from x 60, clear of his cap). Reason explanations get a
  slight push with the face shifted right: `zoom: 1.08, zoomX: .4` (~75 px), as networking-one-tap s01 did.
- Wherever he looks at the camera the slide is overlay or split, never full motion graphics. Full graphics only where he
  reads or looks away. Keep the views he approved in earlier reviews; a gaze score alone never turns a slide FULL
  (the review 5 ">= 70% lens" gate was rejected in review 6).
- Tracker labels sit on one line, one size across every slide, fitted to the cell with clear padding to its border.
- A spinning group (`data-spin`) turns on its fill-box centre: its guide circle must be the orbit radius plus the
  moving dot's radius, or the dot drifts off the ring.

## Review 7 (why-developers-make-content): pips, zoom on overlays, rounded page corners
- Mix the views for real: a video with only overlay and split is missing pip. A full-graphics slide he delivers to the lens
  becomes a pip (a split can morph into it, and it can grow into the next overlay).
- Every overlay window whose column comes near his cap gets the slight zoom (1.08, zoomX .4) or a narrower column.
- A window's page area (browsers, apps) is clipped to the frame's bottom radius; square page rects under a rounded frame
  poke out at the corners.
