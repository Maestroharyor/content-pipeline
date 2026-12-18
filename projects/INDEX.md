# Notable projects

Notes on individual projects in `projects/`, moved out of the root CLAUDE.md so they load only when one of these
projects is the one being worked on. The folder contract every project follows is in CLAUDE.md → Layout.
New videos copy the **cloud-vs-devops** layout (one project: 16:9 master, a `vertical` block, a nested `social/` project).

```
aws-forgotten-resources/ (reference deck, 22 slides) · template-gallery/ (one slide per template; test fixture) ·
lifetechfacts-intro*/ (logo intros: one custom slide written in seconds, no voiceover, hand-written timeline.json, drawn with window.LF;
-intro = 5.6s rebuild of the original; ten 4s concepts, all kept (rendered horizontal + vertical, dark + light): -intro-boot / -orbit / -beats / -commit / -loaded / -silicon / -bits /
-blueprint / -eclipse / -generate, each its own opening + the shared ending LF.resolve; light/dark via --var theme=, both canvases; sound = assets/sting.json cue list)
lifetechfacts-comeback-thumbs/ (YouTube thumbnails: ten static 16:9 slides drawn with window.LFT, faces = cutouts in assets/faces; render each with --poster; KoHo Bold headlines by default, --var font=inter for Inter Display Black, scale to 1280x720 JPG)
where-app-stores-data/ (17:58 16:9 master, deck only, no face; on the cloud-vs-devops layout: a `vertical` block (captions on at 1600)
  and social/, cuts.json = best-of + part-1..11, words.json force-aligned, youtu.be/YnKJV6QJ7u4. Its strata templates
  gained 9:16 branches: rail stacks top to bottom, stackcode stacks its panes, tiers wraps chips under the row, matrix
  turns its row labels on their side)
where-app-stores-data-thumbs/ (twelve thumbnails in three design families, built from measured YouTube data in its research/findings.md; window.WT in its own kit.js; object photos under CC licences in assets/photos + assets/cut; no face anywhere. -v1/ is the superseded sixteen.
  slide 13 is the follow-up: ten curiosity hooks for the design that landed, one slide picked with --var v=01..10, each hook on a different photograph, rendered with --out renders/hook/vNN.
  slide 14 is family D: the w14 wordmark from dns-resolution-thumbs, a huge noun + an unskewed brand-blue bar set to the noun's
  width + cards down the right, on the plum radial ground. --var lock=app|local|device|where, --var flow=cats|plat|fan|chain|number,
  --var font=koho, --var bar=center, --var tune=1 (aligned stack + bigger card type); --out renders/word/<name>, uploads in renders/wordjpg. flow=platlogo carries real brand marks
  (Chrome/Firefox/Safari, Apple/Android, Apple/Windows/Linux) instead of drawn sprites. Sixteen combinations were explored and narrowed to five
  that ship, all lock=app font=koho. The other renders were deleted, the slide's tables were not, so any combination is one command away)
dns-resolution/ + dns-resolution-cta/ (the CTA project holds one transparent slide: the subscribe bar that
version B composites over the speaker's face; render it with --format mov --transparent)
ai-in-every-app/ + -overlay/ + -reveal/ (one vertical talking-head rant, three treatments of the same 18 slides:
the standalone full-frame deck · the superseded lower-half card pinned over the face for the whole runtime
(PROJECT.overlay) · the reveal cut, full-frame deck that fades out inside a window so the face carries the line,
with two named cuts in revealSets (tight = 5 windows, loose = 7); slides/assets/vo are symlinks, aroll.mp4 is the footage)
dns-resolution-thumbs/ (YouTube thumbnails, two families, window.DT in its own kit.js. slide 01 = design 09 from the storage set
  rebuilt: one constant claim bar and ten curiosity hooks, --var v=01..10, --out renders/hook/vNN, uploads in renders/jpg.
  slide 02 = the DNS wordmark: huge noun + "how does it work" + a domain-through-rack-to-IP arrow, --var w=01..14 (+ 14.1 in KoHo),
  --out renders/word/wNN, uploads in renders/wordjpg; w14/w14.1 are the ones to ship, as 2560x1440 lossless PNG)
dns-resolution-social/ + lifetechfacts-comeback-social/ (vertical social cuts of a finished master: cuts.json lists them
  (spans in force-aligned VO time, a best-of + a parts series with no internal edits, each <= 2:16 + a 4s end card =
  2:20), the master's splice to skip, the face windows [a, b, faceX] and `deck` = the horizontal project. The audio is
  cut first and the deck built for it: `npm run social-cut` rebuilds the source deck's windows and beats on words.json
  (scripts/align.py; whisper's own times drift up to 0.6s and clip words at an edit), keeps the slides the cut covers
  and re-times them to it (renderer/socialcut.js cutTimeline, a `subset: true` timeline), renders that deck on the
  project's vertical grid (safe.b 1560, above the caption band at 1600), dissolves the master's talking head in
  full-bleed (crop centred on the face), then burns in captions, the hook band at the top and the end card: the
  video's own thumbnail (assets/yt-thumb.jpg), its youtu.be shortlink and the end-screen sting. slides/ is a link per
  source slide + 990-hook/991-endcard (core/social/; 990 so they never collide with a deck's own numbers). Outputs in renders/social/<cut>/. The comeback master is
  ~/Downloads/LTF Comeback-.mp4, re-transcribed without its sting in source/; the root timeline/vo/captions.json are
  whichever pass rendered last. hop/anatomy/tree/figure and the DNS outro carry the vertical geometry tables these decks use)
cloud-vs-devops/ (one project for the whole video, the layout new videos should copy: the 16:9 master, a `vertical: {…}`
  block in project.js (npm run assemble -- --variant vertical → renders/vertical/, frames/vertical/; slides carry data.v
  positions for the 9:16 stage, core/registry.js vfit scales the 800px column up to 960), and social/, a NESTED project
  for the social cuts: its index.html loads ../project.js first and social/project.js takes the vertical block, slides/
  links ../slides + core/social, cuts.json has deck "..", words.json is force-aligned. The cut's per-render
  timeline/vo/captions.json live in social/, so the master's are never overwritten. npm run social writes its post copy
  into the same social/ folder. Thumbnails: cloud-vs-devops-thumbs/)
lifetechfacts-endscreen/ (20s branded plate for YouTube's end screen: empty video slots + subscribe circle; --var layout=one|two --var style=<intro concept>, ten styles in one slide's STYLES table)
```
