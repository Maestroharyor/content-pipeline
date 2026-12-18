#!/usr/bin/env node
/* The layout gate. Renders every planned image and reports what would ship broken.
   Checks: fit.ok · nothing outside CANVAS.safe · no horizontal overflow · fonts loaded ·
   every declared icon resolved · zero console/page errors. Exit 1 on any.
   Design warnings (printed, not yet a gate; skills/new-image/references/design-research.md): a visual anchor
   on every card, a word budget, a type floor, and no sticker sitting on the words. */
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
  let issues = 0, errs = 0, warns = 0;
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
        /* The headline's own face, not a hardcoded one: the light directions set Anton, Fraunces, Bangers… */
        const h1 = document.querySelector('.h1');
        if (h1 && !document.fonts.check(getComputedStyle(h1).font)) out.push('display font not loaded');
        return out;
      }, SEL);
      const warn = await page.evaluate(() => {
        const out = [], body = document.getElementById('body'); if (!body) return out;
        const idea = window.IDEA || {}, role = idea.role;
        /* 1. a visual anchor: a picture, not a box of text. Small icon tiles do not count. */
        const ANCHOR = '.stk-i, .cast, #body img, .scn, .hop, .stat-card, .flow, .trio, .vid, .ftable, .pop-card img, .tile.lg';
        if (!document.querySelector(ANCHOR)) out.push('no visual anchor (add a sticker, character, diagram, big number or image)');
        /* 2. the word budget: a cover is a hook, an inner slide one point, a single card one idea */
        const words = (body.innerText || '').split(/\s+/).filter(w => /[A-Za-z0-9]/.test(w)).length;
        const cap = role === 'cover' ? 25 : role ? 40 : 45;
        if (words > cap) out.push('dense: ' + words + ' words (aim for ' + cap + ' or fewer)');
        /* 3. the type floor, in stage px on the 1080 frame; under it a phone shows ~7pt text */
        let min = 1e9, minTxt = '';
        const walk = document.createTreeWalker(body, NodeFilter.SHOW_TEXT);
        for (let n; (n = walk.nextNode());) {
          if (!n.textContent.trim()) continue;
          const el = n.parentElement, r = el.getBoundingClientRect(); if (!r.width) continue;
          const fs = parseFloat(getComputedStyle(el).fontSize);
          if (fs < min) { min = fs; minTxt = n.textContent.trim().slice(0, 24); }
        }
        if (min < 22) out.push('small text: ' + Math.round(min) + 'px "' + minTxt + '" (floor 22px, aim 28px)');
        /* 4. a sticker must decorate, not cover the words */
        /* the lines of text themselves, not their full-width block boxes: a short headline leaves the
           right of its box empty, and that is exactly where a sticker belongs */
        const T = [...document.querySelectorAll('.h1, .kicker, .t, .d')].flatMap(e => {
          const rg = document.createRange(); rg.selectNodeContents(e); return [...rg.getClientRects()]; });
        for (const st of document.querySelectorAll('.stk-i')) {
          const a = st.getBoundingClientRect(), area = a.width * a.height;
          for (const b of T) {
            const x = Math.max(0, Math.min(a.right, b.right) - Math.max(a.left, b.left));
            const y = Math.max(0, Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top));
            if (x * y > area * .15) { out.push('sticker covers text'); break; }
          }
        }
        return out;
      });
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
      warn.forEach(w => console.log('       warn  ' + w)); warns += warn.length;
    }
  } finally { await browser.close(); fs.rmSync(tmp, { recursive: true, force: true }); }

  console.log('\n' + jobs.length + ' checked · ' + issues + ' layout issues · ' + errs + ' load errors · ' + warns + ' design warnings');
  if (issues || errs) process.exit(1);
})().catch(e => { console.error(String(e && e.stack || e)); process.exit(1); });
