/* Layout registry. A layout is a pure markup builder: html(spec, ctx) → string.
   No time axis — this is the static analogue of the video pipeline's defineSlide/frame(u, ctx). */
(function () {
  const L = {};
  const FAMILIES = ['portrait', 'portrait-tall', 'square', 'landscape'];

  window.defineLayout = function (def) {
    if (!def || !def.name) throw new Error('defineLayout needs a name');
    if (L[def.name]) throw new Error('duplicate layout ' + def.name);
    if (typeof def.html !== 'function') throw new Error(def.name + ': html(spec, ctx) is required');
    if (!def.families || !Object.keys(def.families).length) throw new Error(def.name + ': families is required');
    for (const f in def.families) if (!FAMILIES.includes(f)) throw new Error(def.name + ': unknown family ' + f);
    def.fit = Object.assign({ scales: [1, 0.94, 0.88, 0.82], degrade: ['dropSub', 'tighten', 'trim'] }, def.fit || {});
    L[def.name] = def;
  };

  window.LAYOUTS = L;
  window.layoutSupports = (name, family) => !!(L[name] && L[name].families[family]);

  /* Render one spec into #stage. Called by the renderer (and by preview.js on every reload). */
  window.renderSpec = function (spec, layoutName) {
    const def = L[layoutName];
    if (!def) throw new Error('unknown layout ' + layoutName + ' (have: ' + Object.keys(L).join(', ') + ')');
    const C = window.CANVAS, fam = C.family;
    const cfg = def.families[fam];
    if (!cfg) throw new Error(layoutName + ' does not support ' + fam + ' (' + C.ratio + ')');

    const ctx = {
      canvas: C, family: fam, cfg, brand: window.BRAND, vars: window.VARS || {},
      esc: window.CHROME.esc, icon: window.icon, tint: window.iconTint, has: window.hasIcon,
      /* items the layout is allowed to show, capped by this family's capacity */
      items: (spec.items || []).slice(0, cfg.capacity || (spec.items || []).length),
    };
    /* What this layout actually puts in front of the reader. Almost every layout draws spec.items,
       but `bento` draws spec.blocks and `comparison` draws spec.compare.table.rows, and the
       count-promise check downstream has to be told which — otherwise a headline claiming four is
       measured against an items array the card never shows. A dotted path is resolved, so a layout
       whose real content is nested does not have to be exempted from the promise. */
    const counted = String(def.counts || 'items').split('.')
      .reduce((o, k) => (o == null ? o : o[k]), spec) || [];
    const shown = Math.min(counted.length, cfg.capacity || counted.length);

    const stage = document.getElementById('stage');
    stage.innerHTML = window.CHROME.header(spec)
      + '<div id="body">' + def.html(spec, ctx) + '</div>'
      + window.CHROME.footer(spec)
      /* Emoji stickers float over every layout, so any idea can carry them without a layout knowing. */
      + (spec.emoji && window.LH && window.LH.stickers ? window.LH.stickers(spec.emoji) : '');
    /* innerHTML above wiped the style's decoration layer; put it back underneath the content */
    if (window.STYLE && window.STYLE.mount) window.STYLE.mount();
    if (cfg.cols) stage.style.setProperty('--cols', String(cfg.cols));
    stage.dataset.layout = layoutName;
    stage.dataset.ratio = C.ratio;
    window.SPEC_RENDERED = { layout: layoutName, ratio: C.ratio, shown: shown, total: counted.length };
    return window.SPEC_RENDERED;
  };
})();
