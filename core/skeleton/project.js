window.PROJECT = {
  slug: '__SLUG__',
  title: '__TITLE__',
  brand: '__BRAND__',            // brands/<slug>/brand.json — always explicit, never guessed
  ratios: [__RATIOS__],          // default output ratios; an idea in content.json may override
  style: '__STYLE__',            // core/style.js STYLES — the default look; an idea may override it
  scale: __SCALE__,              // Chrome deviceScaleFactor. Scales pixels, never the layout.
  // canvas: { landscape: { gx: 96 } },   // per-family geometry override, if a run needs one
};
