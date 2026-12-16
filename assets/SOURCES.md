# Asset sources

| File | Source | Notes |
|------|--------|-------|
| assets/fonts/Inter*.woff2 | https://rsms.me/inter/ | Inter / Inter Display 4.x (SIL OFL 1.1) |
| assets/fonts/JetBrainsMono-*.woff2 | https://www.jetbrains.com/lp/mono/ | JetBrains Mono (SIL OFL 1.1) |
| assets/fonts/OpenSans-Variable.ttf | https://github.com/googlefonts/opensans | Open Sans variable (SIL OFL 1.1). Used inside the AWS console mock (Cloudscape uses Open Sans; Amazon Ember is not redistributable). |
| assets/logos/brands/instagram.svg | https://simpleicons.org/?q=instagram | simple-icons npm package (outro handle tile) |
| assets/logos/brands/x.svg | https://simpleicons.org/?q=x | simple-icons npm package (outro handle tile) |
| assets/logos/brands/tiktok.svg | https://simpleicons.org/?q=tiktok | simple-icons npm package (outro handle tile) |
| assets/logos/brands/braandly.svg | https://braandly.bio | braandly mark (link-in-bio box in the outro) |
| (LinkedIn) | https://brand.linkedin.com/ | Not downloaded: simple-icons does not ship the LinkedIn mark. Rendered as an "in" text tile in #0A66C2. |
| assets/logos/lifetechfacts/*.svg, geometry.json, lf-logo.js | channel owner's Logo.png (5510 px, upscaled from ~380 px of real detail) | LifeTech Facts mark rebuilt as vectors: disc, orbit ring and balls are circles fitted to the PNG; the LT/F monogram is measured straight edges + one fitted cubic per corner (rms 0.07% of the mark). `lf-mark.svg` keeps the soft inner rim shadow, `lf-mark-flat.svg` omits it. Wordmark = outlines of Oswald Light ("LIFE", https://github.com/googlefonts/OswaldFont) + Anton ("TECHFACTS", https://github.com/google/fonts/tree/main/ofl/anton), both SIL OFL 1.1, the closest open match to the original wordmark; no font file is shipped. `lf-logo.js` (window.LF) embeds the same numbers for the intro slides. |
| assets/logos/lifetechfacts/build-sting.js | written for this repo | Builds each intro's lf-intro-sting.wav from its assets/sting.json: ffmpeg-synthesised ticks, blips, thumps and noise swells + assets/audio/pop.wav, shim.wav + the project's Mixkit whoosh. No downloaded audio of its own. |
| assets/audio/outro.wav, pop.wav, shim.wav | own recording | Outro audio bed (pops + shimmer) |
| assets/audio/outro-music-tropicorp.wav | https://freesound.org/people/code_box/sounds/561190/ ("Tropicorp Advertisement" by code_box, via Openverse) | CC0 1.0 public domain dedication, verified on the Freesound page 2026-10-02: commercial use allowed, no attribution required. First 9s of the HQ preview, loudnorm -11 LUFS / -1 dBTP (to match the uploaded shorts' endings), 0.4s fade in, 1.5s fade out. Outro music option: PROJECT.brand.audio = 'outro-music-tropicorp.wav' |
| assets/logos/aws/*.svg | https://aws.amazon.com/architecture/icons/ | AWS Architecture Icons, fetched on demand by projects that list them (project.js → assets.aws); see each project's SOURCES.md |
| assets/logos/brands/*.svg (others) | https://simpleicons.org | simple-icons marks fetched on demand by projects (project.js → assets.brands) |
| core/templates/bistro.js `MI` (inline SVG) | https://github.com/material-extensions/vscode-material-icon-theme/tree/ced21b9b5241c1efa502a8c46ec7363a690a7058/icons (typescript, javascript, css, markdown, json, console, nginx .svg) | Material Icon Theme, MIT (Copyright (c) 2025 Material Extensions), fetched 2026-11-13. File-type icons in the VS Code mock and the gitgraph file chips; paths copied unchanged, only the xmlns attribute dropped. |

AWS Architecture Icons are provided by Amazon Web Services under the terms on the icons page (use to depict AWS architecture; do not alter the marks).
Brand marks from simple-icons are trademarks of their respective owners.
| assets/fonts/KoHo-Bold.ttf, KoHo-SemiBold.ttf | https://github.com/google/fonts/tree/main/ofl/koho (Cadson Demak) | SIL OFL 1.1. Optional headline font for the LifeTech Facts thumbnails (`--var font=koho`, `lf-thumb.js`). |
| assets/fonts/Newsreader-Variable.woff2 | https://fonts.google.com/specimen/Newsreader (Production Type; gstatic latin subset, opsz 6-72, wght 500-800, fetched 2026-10-22) | SIL OFL 1.1. Serif headlines for the broadsheet look trial (projects/php2shell). |
| assets/logos/glyphs/windows.svg, csharp.svg | drawn for this repo | **Not brand marks.** simple-icons no longer ships the Microsoft Windows or C# logos, and a column reading icon-plus-label next to five that do looks broken. These are original generic glyphs, a framed four-pane window and a C beside a sharp sign, deliberately unlike the trademarks they stand in for. Reference them with `{ icon: 'windows', brand: 'glyphs' }`; `logo(name, folder)` takes any folder under assets/logos. |
| assets/fonts/Anton-Regular.woff2 | https://github.com/googlefonts/AntonFont (via `@fontsource/anton@5.3.0` on npm) | SIL OFL 1.1. The heavy condensed display cut for the stacked-type thumbnails; Inter Display Black is too wide to stack three words tall in a 1280x720 frame. Extracted from the package tarball; not added as a dependency. |
| assets/fonts/Caveat-Bold.woff2 | https://github.com/googlefonts/caveat (via `@fontsource/caveat@5.3.0` on npm) | SIL OFL 1.1. Marker hand for thumbnail annotations. |
| assets/fonts/PermanentMarker-Regular.woff2 | https://github.com/google/fonts/tree/main/apache/permanentmarker (via `@fontsource/permanent-marker@5.3.0` on npm) | Apache 2.0. The heavier marker hand; the two are A/B'd against each other on the annotated-object thumbnails. |

## Sound effects: Kenney UI packs (CC0)
- assets/audio/sfx/ki-*.wav: Kenney "Interface Sounds" 1.0 (100 files), CC0 1.0, https://kenney.nl/assets/interface-sounds,
  WAV conversion from https://github.com/Calinou/kenney-interface-sounds (lossless), downloaded 2026-10-11.
- assets/audio/sfx/ku-*.wav: Kenney "UI Audio" (50 files), CC0 1.0, https://kenney.nl/assets/ui-audio,
  WAV conversion from https://github.com/Calinou/kenney-ui-audio, downloaded 2026-10-11. Credit not required (Kenney.nl).
- assets/audio/sfx/ltf-whoosh.wav: the channel's own whoosh, cut from the channel's recording (projects/dns-resolution/assets, see that
  SOURCES.md); the view-change and scene-push sound of renderer/transitions.js. Copied 2026-12-08 from ten-layers-of-caching-2.
- assets/audio/sfx/mixkit-arrow-whoosh-1491.wav: Mixkit "Arrow whoosh" (1491), https://mixkit.co/free-sound-effects/whoosh/,
  Mixkit Sound Effects Free License, supplied by the channel owner; the card-change sound of renderer/transitions.js.

- App Store icon glyph (slate iPhone home screen, core/templates/slate.js APPS['App Store']): outline path and gradient
  (#18BFFB → #2072F3) from Wikimedia Commons, https://commons.wikimedia.org/wiki/File:App_Store_(iOS).svg (Apple trademark, shown as the app's own icon).

## three.js (assets/vendor/three.min.js)
- three.js r159 `build/three.min.js` (the last release with a classic UMD build), MIT licence (assets/vendor/three.LICENSE),
  from https://unpkg.com/three@0.159.0/build/three.min.js, sha256 7b1c5d75b28d9de15042e2b374f83566d8c7146697af8fdeb4558b0fb528a585,
  2026-11-22. Used by core/components/td.js (deterministic 3D scenes in slides) when a project's index.html loads it.
| core/templates/bistro.js MI.docker, MI.yaml (inline) | https://github.com/material-extensions/vscode-material-icon-theme/blob/ced21b9/icons/docker.svg, icons/yaml.svg | Material Icon Theme (MIT), the Dockerfile and YAML file icons (docker-vs-kubernetes review 4: "the material icon is wrong"). Fetched 2026-11-23 |

## ten-layers-of-caching-1 (2026-11-24)
- projects/ten-layers-of-caching-1/assets/logos/memcached.png: the "M" mark cropped from the official banner https://memcached.org/images/memcached_banner75.jpg (memcached.org home page; simple-icons and Wikimedia Commons carry no Memcached mark)
- assets/logos/brands/{redis,postgresql,mysql,mongodb,tanstack,typescript}.svg: simple-icons (already cached)
| core/templates/bistro.js MI.sql (inline) | https://github.com/material-extensions/vscode-material-icon-theme/blob/main/icons/database.svg (mapped to .sql in src/core/icons/fileIcons.ts) | Material Icon Theme (MIT), the SQL file icon (database-indexes review 3). Path copied unchanged, xmlns dropped. Fetched 2026-11-24 |
| core/templates/bistro.js MI.asm, MI.c, MI.make (inline) | https://github.com/material-extensions/vscode-material-icon-theme/blob/main/icons/assembly.svg, icons/c.svg, icons/makefile.svg | Material Icon Theme (MIT), the assembly (.s, .asm), C (.c, .h) and Makefile icons (race-conditions review 2: "always show icons for every file type"). Paths copied unchanged, xmlns dropped. Fetched 2026-11-28 |
| projects/race-conditions/slides/14-ticket-101.js + core/templates/chalk.js CC.pass (inline) | https://github.com/google/material-design-icons/blob/master/src/maps/flight/materialicons/24px.svg | Material Icons "flight", Apache-2.0 (Google). The airplane on the s14 flight chip and the boarding pass (race-conditions review 4: "Airplane diagram isn't accurate"). 24 px path, unchanged. 2026-11-28 |
| core/icons/material-files.js (generated, inline) | npm package material-icon-theme@5.41.0 (https://www.npmjs.com/package/material-icon-theme, from https://github.com/material-extensions/vscode-material-icon-theme): dist/material-icons.json + the 590 icons it maps to file names and extensions | Material Icon Theme, MIT (Copyright (c) 2025 Material Extensions). The whole file-icon map, so every file type a deck shows gets its icon (laravel-rust-go preview 1). Built by scripts/fetch-file-icons.js, SVGs unchanged except the XML prolog and newlines. Fetched 2026-12-14 |
| core/templates/bistro.js MI.tsx (inline) | https://github.com/material-extensions/vscode-material-icon-theme/blob/ced21b9b5241c1efa502a8c46ec7363a690a7058/icons/react_ts.svg (mapped to .tsx in src/core/icons/fileIcons.ts) | Material Icon Theme (MIT), the TSX file icon (sql-injection-xss ReviewCard.tsx). Paths copied unchanged, xmlns dropped. Fetched 2026-11-27 |

- PressStart2P-Regular.ttf: Press Start 2P (CodeMan38), SIL OFL 1.1, https://github.com/google/fonts/tree/main/ofl/pressstart2p (2026-11-27, race-conditions look round 6)
| core/templates/bistro.js `CODI` (inline SVG paths) | https://raw.githubusercontent.com/microsoft/vscode-codicons/main/src/icons/new-file.svg, new-folder.svg, refresh.svg, collapse-all.svg | Microsoft Codicons, CC BY 4.0 (https://github.com/microsoft/vscode-codicons). The explorer header's New File / New Folder / Refresh / Collapse actions in the vsc `create` flow; paths unchanged (collapse-all's three paths joined into one). Fetched 2026-12-03 |
