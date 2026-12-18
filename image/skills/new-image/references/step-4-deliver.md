# Step 4 — Build, review, deliver

## Commands

```bash
npm run review -- --project <slug>                 # probe + render + contact sheet
npm run render -- --project <slug> --layout quad-grid --ratio 4:5   # one render while iterating
npm run preview -- --project <slug>                # localhost:4173, live reload while editing a layout
npm run copy   -- --project <slug>                 # copy.md
```

## What the probe checks

Exit 1 on any of: content outside the safe area · horizontal clipping · a layout that could not be made to
fit after every degradation · a declared icon that did not resolve · the display font not loading · any
console or page error.

It cannot tell you the design is ugly, the hierarchy is wrong, or the headline is boring. That is your job,
and it is why the next section is not optional.

## Look at the images

Open the contact sheet. It tiles every render at roughly feed-thumbnail size, which is the honest test:

- **Does the headline read at that size?** If not, it is too long or the layout is too dense.
- **Is there one clear entry point?** The eye should land somewhere deliberate, not wander.
- **Is the dead space intentional?** A 3-item list at 16:9 will look empty. Either it needs more items for
  that ratio, or that ratio should not be in the set.
- **Do the variants actually differ?** Four layouts that read identically are one design rendered four times.

Then open every PNG you intend to hand over, at full size.

## Reading the fit report

Each render prints its fit result, and `manifest.json` records it:

```
ok   forgotten-resources  dense-list    4:5   fit 0.8 [dropSub, trim×2]
```

- `fit 1` — everything fitted at full size. Good.
- `fit 0.9`–`0.95` — mild shrink. Fine.
- `fit 0.8` or lower, or any `degraded` entry — the layout is working hard. `trim×2` means **two items were
  dropped from the image**: the reader never sees them. Cut the copy or move to a layout with more capacity;
  do not raise the capacity to force it.
- `FAIL` — it could not be made to fit. Fix the content, not the gate.

## Deliverables

```
projects/<slug>/
  out/design/<idea>--<layout>--<ratio>.png    standalone designs
  out/carousel/NN--<slug>--<ratio>.png        carousel slides, zero-padded so they sort in order
  out/contact-sheet.png                       the review sheet
  (PNGs only. `npm run render -- --html` keeps each page's HTML beside its PNG, for debugging a layout.)
  copy.md                             per-platform post copy + alt text
  manifest.json                       every render, its fit result and its path
  content.json · ideas.md · source/   the audit trail
```

The folder the user gets is `../video-content-pipeline/projects/<slug>/deliver/` (or `projects/<slug>/deliver/` here when
there is no video): `review` and `social` hard-link the cards, carousel, contact sheet and a combined
`<slug>-copy-posts.md` into its `posts/` folder, next to the video's own finals in `video/`. Give the user that path.

## Summarise for the user

Say, in this order: what the images are and where; which variant you would post and why; anything that had
to be trimmed or shrunk to fit; what is in `copy.md` and which platforms it covers; anything you assumed.
