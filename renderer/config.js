/* Render configuration: CLI flag → project.js → brand.defaults → DEFAULTS.
   `scale` is Chrome's deviceScaleFactor and never changes the layout — the CSS stage stays at the
   ratio's nominal size and Chrome rasterises it finer. */
const path = require('path');
const { ROOT, RATIOS, loadProject, loadBrand, loadSpec } = require('./project');

const DEFAULTS = { ratios: ['4:5'], style: 'terminal', scale: 2, format: 'png', jobs: 4 };

function resolve(o = {}) {
  const { dir, project } = loadProject(o.project);
  const brand = loadBrand(o.brand || project.brand);
  const bd = brand.defaults || {};
  const pick = (a, b, c, d) => a != null ? a : (b != null ? b : (c != null ? c : d));

  const ratios = (o.ratios || project.ratios || bd.ratios || DEFAULTS.ratios).map(String);
  for (const r of ratios) if (!RATIOS[r]) throw new Error('unknown ratio ' + r + ' (' + Object.keys(RATIOS).join(' | ') + ')');

  const cfg = {
    root: ROOT, projectDir: dir, project, brand, slug: project.slug,
    ratios,
    style: pick(o.style, project.style, bd.style, DEFAULTS.style),
    scale: +pick(o.scale, project.scale, bd.scale, DEFAULTS.scale),
    format: pick(o.format, project.format, null, DEFAULTS.format),
    jobs: +pick(o.jobs, null, null, DEFAULTS.jobs),
    deck: path.join(dir, 'index.html'),
    outDir: o.outDir || path.join(dir, 'out'),
    force: !!o.force,
    keepHtml: o.keepHtml === true,   // out/ holds PNGs only; --html keeps each page's source beside it
  };
  if (!(cfg.scale > 0 && cfg.scale <= 4)) throw new Error('--scale must be between 0 and 4');

  cfg.vars = {};
  (o.vars || []).forEach(v => {
    const i = String(v).indexOf('=');
    if (i < 1) throw new Error('--var needs key=value, got ' + v);
    cfg.vars[v.slice(0, i)] = v.slice(i + 1);
  });
  cfg.spec = o.spec || loadSpec(dir);
  return cfg;
}

module.exports = { resolve, DEFAULTS, RATIOS };
