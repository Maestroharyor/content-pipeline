# vid — voiceover-to-video pipeline

HTML/CSS slides, animated deterministically, rendered with Puppeteer + FFmpeg into one finished MP4 timed to a voiceover
(plus per-slide GIF/MP4 clips). Every video is a project folder; the engine is shared.

## When the user asks for captions or post copy for something already finished
Run the **`/social-copy`** skill (lives in `image/skills/social-copy`, linked by `npm run setup`).
It asks the brand, the networks and the link, then writes one body per network into `projects/<slug>/social/<slug>.md`. Markdown
only: nothing is posted. Inside `/new-video` this is Step 5 and uses the same script.

## When the user wants image posts, a carousel or social graphics (from a video, audio, a link or text)
Run the **`/new-image`** skill (`image/skills/new-image/SKILL.md`). The image pipeline lives in `image/` with its own
`image/CLAUDE.md` (read it first; its rules hold inside `image/`) and runs from there: `cd image && npm run …`, or
`npm run image:<cmd>` from the root. Its posts land in the video's `projects/<slug>/deliver/posts/`.

## When the user asks to colour grade footage, or to cut raw footage / fix its pacing
Run the **`/color-grade`** skill (`skills/color-grade/SKILL.md`: ask first, `npm run grade --review` on a clip where he looks
at the lens, he picks, then the full grade) or the **`/cut-pacing`** skill (`skills/cut-pacing/SKILL.md`: take list, a
house / tight / relaxed pacing review, he picks, the cut, `npm run pace` IN BAND). Inside `/new-video` they are Steps 1b and 1a.

## When the user asks for a voiceover in his voice, or pastes a script to be read as audio
Run the **`/voice`** skill (`skills/voice/SKILL.md`): `npm run voice` reads it in the cloned voice (ElevenLabs PVC), checks every
request against the script, paces it to his band and hands back the folder. Key in the git-ignored `.env`.

## When the user asks for a thumbnail
Run the **`/new-thumbnail`** skill (`skills/new-thumbnail/SKILL.md`): research (`npm run yt-research` + the topic's shelf + a
web pass on YouTube's specs), directions approved before building, `npm run thumb-check` on every candidate, then `npm run
thumb --pick`. Never delete candidates without the user's explicit approval.

## When the user hands over a recording, pastes a script or a "(0:00)" transcript, or asks for slides/animations for a video
Run the **`/new-video`** skill (`skills/new-video/SKILL.md`). It asks the aspect ratio and a few settings, transcribes the audio
(whisper.cpp), writes a storyboard into the project's cue sheet, waits for approval, then builds, reviews, times and assembles.
Do not hand-build slides outside that flow.

## Layout
```
core/        engine: styles (tokens/base/aws-console/diagrams), grid.js (canvas presets + caption band; horizontal safe.b is 870, not the frame edge: a YouTube caption box covers the bottom ~18% of the player), timeline.js (pure maths),
             bg.js (ambient drift), captions.js, anim.js, registry.js (setFrame/setTime, transitions), brand.js, preview.js,
             components/ (fx = emoji stickers, confetti burst, shake and slow push-in layered on any slide (data.emoji/burst/shake, PROJECT.drift; see skills/new-video/references/alive-kit.md); cast = characters + speech bubbles; awsConsole, costChart, vpcDiagram, misc, subscribe = the YouTube action bar CTA (Like, Subscribe, bell, notify menu; four clicks scored to a sting cut from the channel's own recording, picked by spectrum not by level), shared by a deck outro and a transparent overlay; figure = schematic scenes for the optional `figure` slot on statement/title), templates/ (title statement compare list logos code console chart checklist diagram cards hop anatomy tree outro), skeleton/
projects/    one folder per video: project.js · index.html · slides/NN-slug.js · assets/ · cue-sheet.md · vo.* (ignored) · vo.json · transcript.txt ·
             timeline.json · captions.json · social/<slug>.{json,md} · renders/{final,gif,mp4,webm,poster,strip}
             aws-forgotten-resources/ (reference deck, 22 slides) · template-gallery/ (one slide per template; test fixture) ·
             new videos copy cloud-vs-devops/ (16:9 master + a `vertical` block + a nested social/ project). Notes on individual
             projects (intros, thumbnail sets, social-cut projects, endscreen): projects/INDEX.md
assets/      shared fonts, outro marks, audio beds, logos/lifetechfacts (vector mark, wordmark, lockup + lf-logo.js, the kit intro slides draw with, + lf-thumb.js, the thumbnail kit, + build-sting.js, the sound builder: a projects/<slug>/assets/sting.json cue list becomes a wav, with synthesised cues plus `sample` for a supplied recording), SOURCES.md; logos/aws + logos/brands are on-demand caches filled per project (project.js → assets); .cache/ ignored
renderer/    project.js (discovery, syncIndex) · brand.js (core/brand.js in a sandbox, normalised) ·
             config.js · args.js · browser.js (launch/openPage/inject) · pool.js · capture.js · assemble.js ·
             video.js (mp4/webm/mov/assembleMp4) · verbatim.js + disfluency.js (the rough cut's verbatim reading: restarts, clipped edges, join pauses; pure, tested) · gif.js · cache.js · timeline.js · transcribe.js · voice.js (npm run voice: the script check and the pause plan; pure, tested) · captions.js · storyboard.js · cli.js
scripts/     one file per npm command (full notes: COMMANDS.md → scripts/ in detail); Python in private venvs under assets/.cache (grade-venv, align-venv, gaze-venv); macOS Swift helpers (cutout, gaze, face-box)
skills/      new-video/ + new-thumbnail/ + color-grade/ + cut-pacing/ (every skills/* folder symlinked into .claude/skills, .agents/skills, .opencode/skills and ~/.claude/skills by `npm run setup`;
             setup also links image/skills/* (new-image, social-copy))
test/        timeline (pure) · pipeline (gallery, both canvases) · projects (every project loads) · assemble (setTime, pool, encode) ·
             social (counts, caps, hashtag placement, the platform table) · socialcut (span snapping, splice mapping, face windows) ·
             grade (notes → sliders, looks, file names; the colour maths when the grade venv exists) ·
             pace (rank mapping, voiced spans, join kinds, the paced plan, pacing stats and verdicts) ·
             disfluency (restarts, script skips, clipped edges, join pauses, his review notes replayed from fixtures/cut-eval) · voice (script check, chunks, pause plan) · tidy (what goes, what stays, idle age)
brands/      one folder per account (brand.json + assets: lifetechfacts, personal, braandly, fovero, convertquestion). The image
             pipeline renders with them; a video's social copy reads the one project.js → social.brand names (renderer/brand.js)
shared/      Node code both pipelines run: platforms.js (every network: caps, targets, per-network shape strings) · social.js (the
             social.json → social.md render and gates; each pipeline's scripts/social.js passes its own loadTarget and deliver)
image/       the image pipeline (social graphics, carousels; was image-content-pipeline, history kept by git subtree): its own
             core/ renderer/ scripts/ brands/ projects/ test/ and CLAUDE.md; no package deps of its own (Node resolves the root's)
generated/   the original cursor-pagination deck. Reference only; never edit, never a build input.
```

## Commands
Full notes for every command (flags, outputs, why): **COMMANDS.md**. Read it before running a command for the first time in a session.
```bash
npm run video [-- --project <slug>]                     # THE one command: wizard for a new project, or review → timeline → assemble
./setup.sh  |  setup.ps1                                 # one-shot bootstrap (Node, ffmpeg, whisper, npm install, assets, skill links)
npm run setup / npm run doctor                          # tool check, missing assets, skill links
npm run new -- --slug <slug> --title "…" --canvas vertical|horizontal [--res …] [--fps 60] [--captions on|off]
npm run transcribe -- --project <slug> [--audio file] [--model medium.en] [--prompt "brand words"]   # → vo.json + transcript.txt
npm run storyboard -- <transcript|script> --md          # VO windows from whisper json, SRT/VTT, (m:ss) markers or prose
npm run assets -- --project <slug>                      # the logos this project declares; bare = fonts + outro marks
npm run review -- --project <slug>                      # probe (must be 0/0) + posters + filmstrips + contact sheet
npm run preview -- --project <slug>                     # scrub/play the deck on localhost:4173
npm run timeline -- --project <slug> [--words [--slide 04] | --dry | --check]   # cue sheet (+ Beats) → timeline.json
npm run assemble -- --project <slug> [--preview] [--res …] [--var k=v] [--from S --to S] [--variant vertical]   # → renders/final/<slug>.mp4
npm run dual -- --project <slug> [--only a|b] [--resume] [--reveals <set>]   # two masters (deck-only + on footage) from one capture
npm run srt -- --project <slug>                         # captions.srt → the spliced master's .srt
npm run social -- --project <slug> [--rules | --init | --check]   # per-network post copy: you write social.json, this gates it
npm run social-cut -- --project <slug> [--plan | --faces | --cut <name|all> [--preview]]   # vertical social cuts from cuts.json
npm run deliver -- --project <slug>                     # projects/<slug>/deliver/: video/ + posts/ (from image/projects/), hard links
npm run render -- --project <slug> --slide 07 [--format gif|mp4|all|webm,mov --transparent] [--poster --t 0.5]
npm run render:all -- --project <slug>                  # every slide as clips (cached; --force to redo)
npm run rough-cut -- --project <slug> --raw <file> [--script <file>] [--stage islands|match|review|cut|verify] [--approve]   # raw footage → aroll.mp4 + vo.wav (/cut-pacing)
npm run cut-eval [-- --project <slug>] [--fixture]      # his review notes replayed against the rough cut's checks
npm run pace -- --project <slug> | --file <video>       # pacing report against his band → IN BAND / OUT OF BAND
npm run grade -- --project <slug> --review | --pick <n> | (full)   # A-roll colour grade (/color-grade)
npm run denoise -- --project <slug> [--atten 24] [--lufs -14|match]   # DeepFilterNet voice clean-up (skills/new-video/references/denoise-process.md)
npm run pauses -- --project <slug> [--suggest | --dry]  # silent holds for reading code: PROJECT.pauses → paused A-roll + vo
npm run voice -- --script <file> [--project <slug> | --out <dir>] [--dry]   # the script in his cloned voice (/voice); key in .env
npm run voice -- --audio <reading> [--script <file>] [--check]   # an ElevenLabs-site reading trimmed to the house cut → <stem>-trimmed/ beside it
npm run sfx -- --project <slug> [--dry]                 # sound effects from timeline beats → assets/sfx.wav; re-run after every timeline
npm run beat-frames -- --project <slug>                 # frames at short-lived beats → renders/beats/sheet.png
npm run check-code -- --project <slug>                  # every code file the video shows, checked with the real tool → code.js
npm run capture -- --project <slug> [--only <file>]     # real screenshots of quoted pages, a rect per quoted phrase
npm run kit -- --project <slug> [--emoji "…"] [--character dev --seed x]   # alive kit: Fluent emoji + DiceBear characters
npm run photos -- --project <slug> [--subject "…"]      # openly-licensed object photos + provenance
npm run music -- --project <slug> --q "ambient pad loop" [--allow-by] [--dry]   # CC0/PD music beds + provenance
npm run yt-research -- --out <dir> --queries "a,b" [--channels "@x"]   # what performs in a niche: winners vs a control set
npm run thumb-new -- --video <slug>                     # scaffold projects/<slug>-thumbs
npm run thumb -- --project <x>-thumbs --slide 03 [--var v=2] [--pick]   # one thumbnail: probe → PNG under 2 MB (/new-thumbnail)
npm run thumb-check -- --project <x>-thumbs [--all]     # every screen size, overlays, edge crop, shelf test
npm run tidy -- --project <slug> | --all [--older 30d] [--yes]   # delete unused resources (dry run without --yes)
npm test                                                # node:test; needs ffmpeg + puppeteer's Chrome (~2 min)
npm run test:image                                      # the image pipeline's suite (~20 s)
npm run image [-- …] | image:new | image:render | image:review | image:social | image:doctor   # image/ from the root
```
```
`--project` may be omitted when `VID_PROJECT` is set or only one project exists. Slides can be given as slug, id (`s07`) or prefix (`07`).

## Defaults and conventions
- **House rules:** `skills/new-video/references/house-rules.md` holds the user's standing decisions from past videos (outro,
  safe zones, face windows, themes, thumbnails, LifeTech Facts handles and links). Read it before any video, thumbnail or copy work.
- **Timing comes from the voiceover, per word.** Each slide owns its line's window in `timeline.json`; the cue sheet's `Beats`
  column maps elements to spoken words (`r*:"a","b" badge:"word"! em:"key"`, `^` phrase −0.30s, `!` hero, `@s` explicit) and every
  element enters 0.10s before its word (`npm run timeline -- --words` to author, `--dry`/`--check` to validate); `dur` (default 5s)
  is only the fallback schedule. Holds are ambient (drift, breathe, headline sweep, hero ring), then the slide pushes out over
  0.4s. Canvas: ask (vertical 1080×1920 or horizontal 1920×1080; that is the CSS stage). Captions default on for vertical, off for horizontal.
- **Output quality: ask the resolution.** `project.js → resolution` (`--res` overrides) scales the capture, never the layout: horizontal
  `4k` 3840×2160 (default) · `1440p` · `1080p`; vertical `2k` 1440×2560 (default) · `1080p`. 60fps default (`fps`, 30 halves render time).
  H.264 crf 16 tagged bt709, bitrate capped so the final stays under `maxSize` (2 GB; `--max-size`; every vertical / social video is capped at 512 MB, which nothing raises). `--preview` = 1× half-size 30fps draft,
  never a deliverable but **always the first render**: every video gets a preview, the user watches it, and only then does the
  full-resolution master start. `npm run dual --preview` splices the intro and end screen like the master does and writes
  `renders/previews/<slug>[-variant]-preview.mp4` (assemble --preview too): every draft of a video, all looks, in that one folder, never beside the master. Once the full master is written, the run deletes every preview of the project (renderer/previews.js, "Whenever you render 4k, delete all previews"): every video and caption file under renders/previews/ (other looks, candidate clips too) and every frames/**/dual…-preview chunk cache; stills and audio tests in previews/ stay, emptied folders go (social-cut still clears its own cut's drafts). Review notes on an approved master go straight into a new master, no preview round. `cfg.width/height` are the stage; `cfg.outWidth/outHeight` are the encoded pixels. GIFs stay ≤ 30fps.
- A slide is `defineSlide({slug, template, dur?, data})`; custom slides give `html(data, ctx)` + `frame(u, ctx)`. Ids auto-derive from the slug number.
- `frame(u, ctx)` must be a pure function of its arguments (no transitions, timers, `Date`, randomness); `ctx.local/T/hold/out/beats/exit` carry
  the clock; templates time elements with `const B = beats(c)` → `B.p(name, a, b, kind)` (beat when given, fraction fallback otherwise).
  Element ids are prefixed with the slide id; duplicates throw.
- Text lives in `data`, never hardcoded in templates. Badges/rowbars in sentence case. Key phrase of a headline in `<em>`.
- Grid geometry only from `core/grid.js` (CSS vars on `#stage`, `window.GRID` in JS; `GRID.cw`, never 960). Asset URLs are document-relative: `logo()`, `passet()`.
- Logos: official sources only (AWS Architecture Icons, simple-icons, brand pages); log every download in `SOURCES.md`.
  A brand simple-icons lacks (e.g. Amazon, removed for its brand terms) is never skipped: fetch it from the internet
  with Puppeteer or Playwright (the brand's own press/brand page first, then its Wikimedia Commons file page) into the
  project's `assets/`, and log the page URL in `SOURCES.md`.
- Keep `renders/{final,gif,mp4,webm,strip}`, `frames/`, `.whisper/` and voiceover recordings out of git; posters, contact sheets,
  `vo.json`, `transcript.txt`, `timeline.json`, `captions.json` and `social/` are committed so a review is reproducible.
- Before declaring a video done: `npm run review` clean and every poster + strip looked at, `npm test` green, ffprobe on `renders/final/<slug>.mp4`.
- Hand over `projects/<slug>/deliver/`, the one folder of finished files (video/ + posts/, git-ignored: it is links to renders), never the render folders.
- Brand defaults (handles, link-in-bio, audio bed) live in `core/brand.js`; override per project in `project.js → brand`.
- **Views are named (core/views.js)**: `deck` (no reveal) · `face` · `overlay-fade` · `overlay-box` · `split-left` · `split-right` ·
  `pip` (the face in a round or square box in a bottom corner over the full deck; dual-render slides it in, slate eases the
  slide to .84 to free the corner). A reveal names one with `view`; its own fields still override. Use the names with the user.
  Every view change moves: splits wipe in/out (in/out .4), a split that ends where a pip starts morphs into the box, a pip
  that ends where an overlay starts grows to full frame (dual-render `morph` chunks). The probe re-measures every slide in
  the view it plays in (VIEWCLIP: off the split panel or the frame, VIEWPIP: under the face box, ILLCUT: a captured page
  cut by its card).
- **`PROJECT.reveals` edges go on slide boundaries.** A ramp fades the whole captured frame, plate included, so a ramp
  that brings the deck *back* inside a slide's 0.4s push-exit shows that slide swimming up out of the footage just
  before the next one replaces it, and leaves a few frames of opaque, near-empty plate. Reveal edges and slide windows
  are both snapped to voice lines, so they collide unless placed deliberately: the deck leaves as a slide ends (`at` =
  a boundary) and returns as the next one starts building (`to` = a boundary). `npm run dual` warns when a return
  lands in an exit. `out: 0` runs the footage straight on with no return, e.g. into a splice.
- **Split windows wipe by default** (bistro and the themes built on it: slate, heap, studio, signed, gitgraph): over the
  window's `in`/`out` seconds the deck's plate slides off the face and back over it, no dissolve. `split.wipe: false` opts out.
  ON windows push on slate (the deck slides off the face to the left and the next slide slides in over it from the right, 0.4 s,
  slate onPush; `wipe: false` opts out; other themes still dissolve). Every reveal edge sits exactly on a timeline slide start: `npm run dual` refuses an edge
  1-50 ms off one (it flashes a frame of the wrong layout). Slides keep the push transition between them; `xf: 'cut'` only at
  a splice or for a deliberate continuity cut, never as a blanket default.
