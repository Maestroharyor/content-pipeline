# Command reference

Every command with its full notes. CLAUDE.md lists each one in a line; this file carries the detail (flags, what each
step writes, why). Skills link here for the command they run.

## Commands
```bash
npm run video [-- --project <slug>]                                     # THE one command: wizard for a new project, or review → timeline → assemble for an existing one
./setup.sh  |  setup.ps1                                                 # one-shot bootstrap (Node, ffmpeg, whisper, npm install, assets, skill links)
npm run setup / npm run doctor                                          # Node-side part of that: tool check, missing assets, skill links
npm run new -- --slug <slug> --title "…" --canvas vertical|horizontal [--res 4k|1440p|2k|1080p] [--fps 60] [--captions on|off]
npm run transcribe -- --project <slug> [--audio file] [--model medium.en] [--prompt "brand words"]   # → vo.json + transcript.txt
npm run storyboard -- <transcript|script> --md                          # VO windows (whisper json, SRT/VTT, (m:ss) markers, prose)
npm run assets -- --project <slug>                                      # fetch the logos this project declares (aws / brands / urls); bare = fonts + outro marks
npm run review -- --project <slug>                                      # probe (must be 0/0) + posters + filmstrips + contact sheet
npm run preview -- --project <slug>                                     # scrub/play the deck at real time on localhost:4173
npm run timeline -- --project <slug> [--words [--slide 04] | --dry | --check] [--lead 0.10]   # cue sheet (+ word anchors + Beats) → timeline.json
npm run assemble -- --project <slug> [--jobs 4] [--preview] [--res 4k|1440p|2k|1080p] [--fps 60] [--max-size 2G] [--captions off] [--no-audio] [--var key=value] [--from S --to S]   # → renders/final/<slug>.mp4 (+ .srt); --var reaches slides as window.VARS (intros: theme=light); --from/--to = just that stretch as its own clip (2s intro cuts)
npm run social -- --project <slug> [--rules | --init [--platforms a,b] | --check]   # per-network post copy: you write social.json, this counts and gates it
npm run yt-research -- --out <dir> --queries "a,b" [--channels "@x,@y"] [--top 60] [--topic 24] [--min-age 21] [--only scrape|download|measure]   # what performs in a niche (thumbnails, and titles via --only scrape): winners + a control set, scored against each channel's own median
npm run photos -- --project <slug> [--subject "server rack"] [--per 3] [--dry]        # openly-licensed object photos + their provenance
npm run music -- --project <slug> --q "ambient pad loop" [--per 4] [--min 20] [--max 400] [--allow-by] [--dry]   # CC0/PD music beds from Openverse (CC-BY with --allow-by: credit in the description), provenance into SOURCES.md
npm run capture -- --project <slug> [--only <file>]                    # real screenshots of the pages a video quotes (source/captures.json: url, find phrases, hide, clip, youtube) → assets/pages/<file>.png @2x + .json with one rect per line for every quoted phrase (slides highlight them as said); a missing phrase exits 1; logged in assets/SOURCES.md
npm run kit -- --project <slug> [--emoji "rocket, thinking face"] [--character dev --seed x [--options q] [--gestures point,ok]]   # alive kit: Fluent 3D emoji (MIT) + DiceBear Notionists characters (CC0) into assets/, logged in SOURCES.md
npm run sfx -- --project <slug> [--dry]                                  # sound effects from timeline beats → assets/sfx.wav (mixed by dual via PROJECT.cta.sfx); typing, clicks, error moments and on-screen counts are measured from the page first (typed.json, clicks.json, sfx-marks.json: errors play the error sound, never a pop); re-run after every timeline
npm run beat-frames -- --project <slug> [--match mj,burst,shake] [--off 0.7]   # frames at short-lived beats (stickers, bursts, shakes) → renders/beats/sheet.png
npm run render -- --project <slug> --slide 07 [--format gif|mp4|all|webm,mov --transparent] [--poster --t 0.5] [--timed]
npm run render:all -- --project <slug>                                  # every slide as clips (cached; --force to redo)
npm run thumb-new -- --video <slug> [--title "…"] [--out dir]           # scaffold projects/<slug>-thumbs from core/thumbs-skeleton (window.TK kit, starter slide, render.sh, research/)
npm run thumb -- --project <x>-thumbs --slide 03 [--var v=2 ...] [--name f] [--pick] [--force]   # one YouTube thumbnail: probe (GRID.thumb crop box, timestamp + hover corners, hook >= 120px, words >= 44px) → 4K poster → always a PNG under 2 MB (lossless 2560→1920, then 256 colours, then smaller lossless) in renders/candidates/; --pick → renders/<x>-thumbnail.png + deliver/
npm run thumb-check -- --project <x>-thumbs [--file f | --all]          # every screen: 1280/640/360/246/168/120 px with YouTube's badge, hover icons and progress bar drawn on, the edge crop, and a shelf test among the research winners → research/visibility/
npm run dual -- --project <slug> [--chunk 20] [--only a|b] [--resume] [--limit N] [--reveals <set>]   # two masters (deck-only + composited on footage) from one capture; PROJECT.reveals/splice/cta. PROJECT.revealSets = several named cuts (how much face the video shows); the name keys the work dirs and B's filename. Burned-in captions are re-added over every reveal from their own alpha capture, so they survive the ramp
npm run srt -- --project <slug>                                         # captions.srt (pre-splice master) → renders/final/*.srt, shifted for PROJECT.splice
npm run check-code -- --project <slug> [--allow-unchecked] [--capture] [--verbose]   # every code file the video shows (projects/<slug>/code/) checked with the real tool (node --check, nginx -t, caddy validate, bash -n; .sql RUN on a real Postgres: scratch initdb cluster, pgvector/pgmq in their official Docker images (no Docker: a local install that ships the extension, e.g. Postgres.app for pgvector), pg_cron = STUB; setup + params + row expectations in code/_check.json, _ files never shown) → code.js (window.CODE); slides never retype code
node scripts/fetch-file-icons.js [--version 5.41.0]                           # vendor Material Icon Theme (MIT) into core/icons/material-files.js: every file name + extension VS Code shows an icon for, inline; bistro ficon reads it, probe FILEICON enforces it
npm run rough-cut -- --project <slug> --raw <file> [--script <file> | --no-script] [--stage islands|match|review|cut] [--pace house|tight|relaxed] [--audio-only]   # raw (uncut) footage: speech islands, each read twice (whisper + the verbatim CTC reading, source/verbatim.json), the last complete CLEAN take of each script line (takes judged on the verbatim reading: a retake with a restart or a slip both readings hear loses to a clean take; retakes, false starts, cut-offs out; slips with no clean take flagged "speech error" and refused by verify until retaken, swapped or cleared in edit.json errorsOk), source/takes.md for approval, then --stage cut → aroll.mp4 + vo.wav (frame-exact; repeats inside the kept takes taken out first, hand edges hugged onto the words, a trim inside the voice refused, the voice read back verbatim and every repeat or dead-air join it hears fixed in edit.json and recut (heardBack, up to 3 passes), then the per-segment verify, which must read clean), --stage verify alone, --approve once he approves the cut (deletes the pacing review clips). /new-video asks raw or edited for every recording (Step 1a)
npm run cut-eval [-- --project <slug>] [--fixture]                     # every review note (source/review-notes.json, raw seconds) read verbatim: each repeat / clipped word / bad pause must be heard, each ok span not flagged; --fixture → test/fixtures/cut-eval (npm test replays it)
npm run pace -- --project <slug> | --file <video> | --words <words.json>   # pacing report against his edits' band (assets/pace/house.json): wpm, sentence/mid pauses, long gaps, run-ons, uniform pauses → IN BAND / OUT OF BAND (force-aligned words only; whisper's word times read every gap as 0)
npm run voice -- --script <file> [--project <slug> [--force] | --out <dir>] [--pace house|tight|relaxed] [--dry] | --audio <reading> [--script <file>] [--check]   # --audio: a reading made on the ElevenLabs site, trimmed to the house cut with no key and no credits (no --script = paced only, words unchecked; --check = the word check alone, nothing written), output <reading's folder>/<stem>-trimmed/ unless --project/--out; ElevenLabs audio tags in a script are ignored by the check (stripTags), tag-only lines dropped. Otherwise the script in the cloned voice (ElevenLabs PVC via the REST API; the local MCP is archived and cannot set clone_strength): assets/voice/profile.json (eleven_v4, clone_strength/stability/similarity 0.75, picked by measurement 2026-12-18), whole-sentence requests with previous/next text, each read back by whisper and re-generated on any misread (renderer/voice.js scriptErrors, short words count), cached in assets/.cache/voice; joined, force-aligned, pauses cut to house.json by rank (never lengthened), -14 LUFS → projects/<slug>/vo.wav or ~/Downloads/voice/<stem>/ + report; exit 2 = misreads left. Key: ELEVENLABS_API_KEY in the git-ignored .env (or ~/.config/vid/elevenlabs.env)
npm run grade -- --project <slug> --review [--at m:ss] [--restore-review]  →  --pick <n> [--note "…"]  →  npm run grade -- --project <slug>   # A-roll colour grade, asked first in /new-video Step 1b: a 30 s clip where he talks to the lens (steadiness finder) + 8 variants (1 = house grade assets/grade/house.json: natural, temp -20, tint +7, his pick) in renders/grade/review/ (videos + PNGs only), he approves one, then the full grade → <stem>-graded.mp4 (refuses without an approved pick; set source to it). Also --analyze, --stills, --approve (logs the grade and deletes its review clips), --learn (studio profile from assets/grade/pairs.json), --capcut-calibrate/--capcut-import. Skin saturation capped at 1.2x the recording. A smudged / soft take: --restore-review adds 9-11 (lens restore light|medium|strong: dehaze + luma sharpen, --restore <level>), applied in the same encode as the LUT. After the rough cut, before denoise
npm run tidy -- --project <slug> [--yes]                                # delete unused resources: root media not read (only the final A-roll + vo stay), every preview but the newest, picked option folders, finished frame caches; keeps PROJECT.pauses.from + vo-unpaused.*; dry run without --yes. A new preview (dual/assemble --preview) deletes older previews and other preview chunk caches itself
npm run tidy -- --all [--older 30d] [--yes]                            # the same rules over every project in projects/ (not nested ones), skipping any touched within --older; dry run lists each project and a total; rules in renderer/tidy.js
npm run deliver -- --project <slug>                                     # projects/<slug>/deliver/: every finished file for the video, in video/ (masters + their srt, thumbnail, vertical cuts (never an srt), video copy) and posts/ (image posts + carousel + copy from image/projects/<slug>/), hard links, previews left out; dual, social-cut, social and the image pipeline's review/social refresh it themselves
npm run social-cut -- --project <slug> [--plan | --faces | --cut <name|all> [--preview]]   # vertical social cuts from cuts.json: the cut's audio, a deck built for it, the master's face, captions, YouTube end card; a cut whose master opens on the face opens on it too (PROJECT.reveals → faces + over slides as 9:16 overlays, cuts.json "reveals": open|all|off)
                                                                        # one-project layout: --project <slug>/social (the nested cuts project, see cloud-vs-devops)
npm run assemble -- --project <slug> --variant vertical                  # the same deck on project.js's `vertical` block → renders/vertical/final/<slug>-vertical.mp4 (any command taking --project accepts --variant)
assets/.cache/align-venv/bin/python scripts/align.py <vo.json> <out.json>   # force-align whisper's words (venv: python3 -m venv assets/.cache/align-venv && pip install torch==2.8.0 torchaudio==2.8.0)
npm test                                                                # node:test; needs ffmpeg + puppeteer's Chrome (~2 min)
npm run test:image                                                      # the image pipeline's suite (~20 s)
npm run image [-- …] | image:new | image:render | image:review | image:social | image:doctor   # image/ commands from the root (see image/CLAUDE.md)
```
`--project` may be omitted when `VID_PROJECT` is set or only one project exists. Slides can be given as slug, id (`s07`) or prefix (`07`).

## scripts/ in detail
- thumb-export.js (npm run thumb: a thumbnail probed for YouTube's crops and overlays, exported as a PNG under 2 MB)
- social.js (social.json → social.md, counts + gates)
- social-cut.js (cuts.json → vertical social cuts: the cut's audio, a deck built for it, the master's face; maths in renderer/socialcut.js)
- grade.js (npm run grade: the A-roll colour grade by measurement; colour maths in scripts/grade/core.py + grade.py, in the private venv assets/.cache/grade-venv: numpy, scipy, opencv, mediapipe, colour-science; looks in assets/grade/looks, the studio profile learned from his raw/CapCut pairs in assets/grade/profiles; renderer/grade.js = notes → sliders, looks, file names)
- verbatim.py (verbatim CTC reading in the align venv: what was said, restarts included, 20 ms word times; the rough cut's repeat checks)
- cut-eval.js (npm run cut-eval: his review notes in source/review-notes.json replayed against those checks)
- align.py (forced alignment of a vo.json with torchaudio MMS_FA, in the private venv assets/.cache/align-venv: torch/torchaudio 2.8, ~1.2 GB model in ~/.cache/torch)
- dual-render.js (one capture → two masters, chunked, with optional intro/end-screen splicing and a CTA overlay)
- splice-srt.js (captions.srt → the spliced master's .srt)
- cutout.swift (macOS: person or object cutout PNG for thumbnails, Apple Vision; --mode subject works on hardware, not just people)
- yt-research.js (Puppeteer: scrapes YouTube search + channel tabs, scores each video against its own channel's median, downloads a winner set, a matched control set and the topic's own shelf (topic.txt + topic-480.png), measures at 168x94; --queries required)
- thumb-new.js (scaffold a -thumbs project)
- thumb-check.js (screen-size + overlay + shelf sheets)
- fetch-photos.js (CC0/PD/CC-BY object photos from Openverse + Wikimedia into a project's assets/photos, provenance straight into its SOURCES.md)
- new-project
- transcribe
- script-to-storyboard
- timeline
- captions
- fetch-assets
- probe
- strip
- review
- contact-sheet
- preview
- setup
