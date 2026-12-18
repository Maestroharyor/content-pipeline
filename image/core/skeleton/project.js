window.PROJECT = {
  slug: '__SLUG__',
  title: '__TITLE__',
  brand: '__BRAND__',            // brands/<slug>/brand.json — always explicit, never guessed
  ratios: [__RATIOS__],          // default output ratios; an idea in content.json may override
  looks: [__LOOKS__],            // the design directions chosen for this run (renderer/project.js LOOKS); ideas rotate through them
  font: '__FONT__',              // renderer/project.js FONTS: headline + body face for the run (inter keeps each style's own)
  style: '__STYLE__',            // core/style.js STYLES — the default look; an idea may override it
  scale: __SCALE__,              // Chrome deviceScaleFactor. Scales pixels, never the layout.
  // canvas: { landscape: { gx: 96 } },   // per-family geometry override, if a run needs one
};
