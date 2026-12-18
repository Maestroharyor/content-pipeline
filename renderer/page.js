/* Builds the standalone HTML for one (idea × layout × ratio). Everything is inlined, so the file
   opens on its own in a browser and is the "editable source kept" alongside the PNG. */
const fs = require('fs'), path = require('path');
const { ROOT, FONTS } = require('./project');
const { icons, brandAssets, projectImages } = require('./assets');

/* style.js sits after brand.js so its setProperty calls win for a dark ground, and before chrome.js,
   which asks it how much brand chrome to draw. */
const CORE = ['canvas.js', 'brand.js', 'style.js', 'icons.js', 'highlight.js', 'chrome.js', 'registry.js', 'fit.js'];

function read(rel) { return fs.readFileSync(path.join(ROOT, rel), 'utf8'); }

function componentFiles() {
  const dir = path.join(ROOT, 'core/components');
  if (!fs.existsSync(dir)) return [];
  return fs.readdirSync(dir).filter(f => f.endsWith('.js')).sort().map(f => read('core/components/' + f));
}

function layoutFiles() {
  const dir = path.join(ROOT, 'core/layouts');
  const files = fs.readdirSync(dir).filter(f => f.endsWith('.js'));
  files.sort((a, b) => (a === '_shared.js' ? -1 : b === '_shared.js' ? 1 : a.localeCompare(b)));
  return files.map(f => read('core/layouts/' + f));
}

function styles() {
  /* look-*.css: one file per design direction, each scoped to its own .style-<name> or .deco-<name>.
     trace.css: the trace layout's own pieces (.tr-*), shared by every look drawn with it. It loads in the slot it
     held when it lived inside look-trace.css (after the looks that sort before it), because those looks were tuned
     against that cascade: loading it first shifts the debugger and diner cards. */
  const looks = fs.readdirSync(path.join(ROOT, 'core/styles')).filter(f => /^look-.*\.css$/.test(f)).sort()
    .flatMap(f => f === 'look-trace.css' ? ['trace.css', f] : [f]);
  return ['tokens.css', 'base.css', 'console.css', 'deco.css', 'pop.css'].concat(looks)
    .filter(f => fs.existsSync(path.join(ROOT, 'core/styles', f)))
    .map(f => read('core/styles/' + f))
    // the stylesheet is inlined, so its relative font URLs must resolve from the repo root instead
    .join('\n').replace(/url\(\.\.\/\.\.\/assets\//g, 'url(' + fontBase() + 'assets/');
}

let _fontBase = null;
function fontBase() { return _fontBase; }
function setFontBase(b) { _fontBase = b; }

function build(cfg, idea, layout, ratio) {
  setFontBase('file://' + ROOT + '/');
  const ico = icons();
  const payload = {
    PROJECT: Object.assign({}, cfg.project, { style: (idea && idea.style) || cfg.style,
      /* idea.font, else project.js font: resolved to its @font-face family here so the page needs no table */
      fontFamily: FONTS[(idea && idea.font) || (cfg.project || {}).font] || null }),
    /* The footer's second line says what the account is about, and the brand's default cannot be
       right for every project on a general tech channel — "Cloud costs, explained simply" is true
       of the AWS post and wrong on a queue, a keyboard review and forty others. A project (or a
       single idea) may say its own; the brand's stays the fallback. */
    BRAND: Object.assign({}, cfg.brand, { dir: undefined },
      (idea && idea.footerTagline) ? { footerTagline: idea.footerTagline }
      : cfg.project.footerTagline ? { footerTagline: cfg.project.footerTagline } : {}),
    ASSETS: Object.assign(brandAssets(cfg.brand), projectImages(cfg.projectDir, idea)),
    ICONS: ico.icons,
    ICON_BLEED: ico.bleed,
    ICON_HEX: ico.hex,
    VARS: cfg.vars,
    IDEA: idea,
    LAYOUT: layout,
    RATIO: ratio,
  };
  return `<!doctype html><html lang="en"><head><meta charset="utf-8">
<title>${idea.id} · ${layout} · ${ratio}</title>
<style>${styles()}</style>
<script>
window.PROJECT=${JSON.stringify(payload.PROJECT)};
window.BRAND=${JSON.stringify(payload.BRAND)};
window.ASSETS=${JSON.stringify(payload.ASSETS)};
window.ICONS=${JSON.stringify(payload.ICONS)};
window.ICON_BLEED=${JSON.stringify(payload.ICON_BLEED)};
window.ICON_HEX=${JSON.stringify(payload.ICON_HEX)};
window.VARS=${JSON.stringify(payload.VARS)};
window.IDEA=${JSON.stringify(idea)};
window.LAYOUT=${JSON.stringify(layout)};
</script></head>
<body><div id="stage"></div>
<script>${CORE.map(f => read('core/' + f)).join('\n;\n')}</script>
<script>${componentFiles().concat(layoutFiles()).join('\n;\n')}</script>
<script>
/* The second document.fonts.ready is not redundant. A font face loads only once something on the page uses
   it, and at first paint #stage is empty — so the await in browser.js resolves with nothing loaded,
   and the text that needs the display face does not exist until renderSpec() has run. Fitting straight
   after that measured fallback metrics: a three-line headline measured as two, the gate reported fit 1
   with 62px of real overflow, and the callout rendered underneath the footer band on a card the probe
   had just called clean. Measure after the faces the text actually uses have arrived. */
window.__render=async function(){
  window.renderSpec(window.IDEA, window.LAYOUT);
  await document.fonts.ready;
  const res = window.fit();
  if (window.grow) window.grow();   // short copy: body type up to 1.5x, while nothing overflows
  if (window.LH && window.LH.placeStickers) window.LH.placeStickers();   // emoji[].at, from the fitted headline
  return res;
};
</script></body></html>`;
}

module.exports = { build, CORE };
