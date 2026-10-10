#!/usr/bin/env node
/* The layout gate. Renders every planned image and reports what would ship broken.
   Checks: fit.ok · nothing outside CANVAS.safe · no horizontal overflow · fonts loaded ·
   every declared icon resolved · zero console/page errors. Exit 1 on any. */
const path = require('path');
const { parse } = require('../renderer/args');
const { resolve } = require('../renderer/config');
const { plan } = require('../renderer/batch');
const { build } = require('../renderer/page');
const { launch, openPage } = require('../renderer/browser');
const fs = require('fs');

const SEL = '.hdr > *, .ftr > *, #body > *, .card, .callout, .h1, .t, .d, .chip, .net, .tile, .pill';

(async () => {
  const a = parse(process.argv.slice(2), ['project', 'brand', 'idea', 'layout', 'ratio'], ['quiet']);
  const cfg = resolve({ project: a.project, brand: a.brand });
  const { jobs } = plan(cfg, { idea: a.idea, layout: a.layout, ratio: a.ratio });
  const tmp = path.join(cfg.projectDir, '.probe');
  fs.mkdirSync(tmp, { recursive: true });

  const browser = await launch();
  let issues = 0, errs = 0;
  try {
    for (const j of jobs) {
      const file = path.join(tmp, [j.idea.id, j.layout, j.base].join('__') + '.html');
      fs.writeFileSync(file, build(cfg, j.idea, j.layout, j.ratio.slug));
      const { page, fit, errors } = await openPage(browser, 'file://' + file, j.ratio, 1);
      const found = await page.evaluate(sel => {
        const out = [], C = window.CANVAS, st = document.getElementById('stage').getBoundingClientRect();
        for (const el of document.querySelectorAll(sel)) {
          const r = el.getBoundingClientRect();
          const l = r.left - st.left, t = r.top - st.top, tag = el.className || el.tagName;
          if (r.width === 0 || r.height === 0) continue;
          if (l < C.safe.l - 1) out.push('left ' + Math.round(l) + ' < ' + C.safe.l + '  ' + tag);
          if (l + r.width > C.safe.r + 1) out.push('right ' + Math.round(l + r.width) + ' > ' + C.safe.r + '  ' + tag);
          if (t < C.safe.t - 1) out.push('top ' + Math.round(t) + ' < ' + C.safe.t + '  ' + tag);
          if (t + r.height > C.safe.b + 1) out.push('bottom ' + Math.round(t + r.height) + ' > ' + C.safe.b + '  ' + tag);
          if (el.scrollWidth > el.clientWidth + 1) out.push('clipped horizontally  ' + tag);
        }
        /* Not every layout shows item icons — `statement` and `quote` deliberately do not — so the
           check is not "some tile exists" but "no tile is empty". A blank coloured square is the
           failure mode that actually shipped. */
        // an element tile (item.el) carries a symbol, not necessarily a glyph: it is empty when the symbol is
        for (const t of document.querySelectorAll('.tile.el')) if (!(t.querySelector('.es') || {}).textContent) out.push('empty element tile');
        for (const t of document.querySelectorAll('.tile:not(.el)')) {
          const g = t.querySelector('svg, img');
          if (!g) { out.push('empty icon tile'); continue; }
          const r = g.getBoundingClientRect();
          if (r.width < 2 || r.height < 2) out.push('icon tile renders nothing');
        }
        /* 800, not 700: a font face only loads when something paints in it, and weight 700 display
           is used by exactly one element — the header's topic chip. A style with reduced chrome has
           no header, so checking 700 reported a missing font on a page that renders perfectly.
           .h1 is weight 800 and is present in every layout. */
        if (!document.fonts.check('800 40px ID')) out.push('display font not loaded');
        return out;
      }, SEL);
      await page.close();

      const label = (j.idea.id + '  ' + j.layout.padEnd(14) + j.ratio.slug.padEnd(6));
      const bad = found.length || errors.length || !fit.ok;
      if (bad) {
        console.log('FAIL ' + label);
        if (!fit.ok) console.log('       fit: ' + fit.reason);
        found.forEach(f => console.log('       ' + f));
        errors.forEach(e => console.log('       ' + e));
        issues += found.length + (fit.ok ? 0 : 1); errs += errors.length;
      } else if (!a.quiet) {
        console.log('ok   ' + label + 'fit ' + fit.scale
          + (fit.degraded.length ? ' [' + fit.degraded.join(',') + ']' : ''));
      }
    }
  } finally { await browser.close(); fs.rmSync(tmp, { recursive: true, force: true }); }

  console.log('\n' + jobs.length + ' checked · ' + issues + ' layout issues · ' + errs + ' load errors');
  if (issues || errs) process.exit(1);
})().catch(e => { console.error(String(e && e.stack || e)); process.exit(1); });
