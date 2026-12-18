# Pitfalls

Things that have already gone wrong here, and why.

1. **`overflow: hidden` hides overflow from the fit detector.** A `.card` clips its content, so checking
   only `#body` reports "fits" while a note is visibly cut in half. Every clipping box is now checked
   explicitly (`core/fit.js`). If you add a new clipping container, add it to that selector list.

2. **The brand bands are full-bleed, so they fail a naive safe-area check.** `.hdr` and `.ftr` sit at
   y=0 and the bottom edge by design. The check runs on `.hdr > *` and `.ftr > *`, not the bands.

3. **AWS ships two icon families that need opposite treatment.** Architecture icons
   (`Icon-Architecture-BG`) carry their own coloured background square — they *are* the tile, so they
   render at 100% with no tile background. Resource icons are bare glyphs that need a tinted tile behind
   them. `hasOwnBackground()` in `renderer/assets.js` decides; do not hardcode a list.

4. **`<g fill="none">` makes every path inside it invisible** once you strip the paths' own colours. AWS
   Resource icons are wrapped in exactly that. `clean()` strips fill from group tags only — a `<path>`'s own
   `fill="none"` is load-bearing for stroke-only shapes and must survive.

5. **A tight family that drops `fields` must have a fallback.** Setting `fields: false` with no `body` on
   the item rendered three empty cards at 16:9 and the fit gate passed, because empty content fits
   perfectly. Every layout that drops a field must fall back to `item.body` or the first field's value.

6. **`trim` leaves orphan separators.** Removing the last node from a diagram left a trailing arrow
   pointing at nothing. `trim` now sweeps trailing `.arrow` elements after each removal.

7. **`trim` only helps if it can repeat.** One pass sheds one item. The degrade list expands a single
   `trim` into as many passes as there are trimmable items, otherwise a 10-item list can never reach a
   size that fits.

8. **`flex: 1` on a card stack makes cards stretch** and dumps all the leftover space into the tallest
   card. Cards should size to their content (`flex: 0 1 auto`) and `#body` should distribute the remainder
   with `space-between`.

9. **A colon is not safe in a filename.** Ratios are written `4x5`, not `4:5`, on disk.

10. **Inlined CSS breaks relative font URLs.** `core/styles/tokens.css` references
    `../../assets/fonts/…`, which is correct on disk but wrong once the CSS is inlined into a page in
    `projects/<slug>/out/…`. `renderer/page.js` rewrites them to absolute `file://` URLs.

11. **`headless: 'shell'` needs its own browser download.** `npm install` fetches full Chrome;
    `chrome-headless-shell` is separate. `npm run setup` installs it.

12. **`document.fonts.ready` resolves before a font that nothing has used yet is loaded.** The page renders
    content first and awaits fonts after, so the display face is actually exercised. The probe asserts
    `document.fonts.check('700 40px ID')` as a backstop.

13. **Do not add capacity to make something fit.** Capacity is a design decision about what is readable at
    that size, not a dial to turn when copy is too long. The fit gate failing is information.

14. **simple-icons has no LinkedIn mark.** Deliberate, on their side. The footer renders a typographic
    "in" tile. Do not substitute a scraped SVG.

15. **The whisper test model transcribes nothing.** `/opt/homebrew/share/whisper-cpp/for-tests-ggml-tiny.bin`
    is a 575 KB stub, not a model. A real model has to be downloaded; `base.en` (148 MB) is enough to
    smoke-test the path.
