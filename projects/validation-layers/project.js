window.PROJECT = {
  slug: 'validation-layers',
  title: 'Where your validation should actually live',
  brand: 'lifetechfacts',            // brands/<slug>/brand.json — always explicit, never guessed
  ratios: ['4:5'],          // default output ratios; an idea in content.json may override
  style: 'terminal',                 // core/style.js STYLES; an idea in content.json may override it
  scale: 2,              // Chrome deviceScaleFactor. Scales pixels, never the layout.
  // canvas: { landscape: { gx: 96 } },   // per-family geometry override, if a run needs one
};
