/* The matrix: ideas × layouts × ratios, across a pool of pages.
   A layout that does not support a ratio's family is skipped with a reason, never rendered badly. */
const fs = require('fs'), path = require('path');
const { RATIOS } = require('./project');
const { build } = require('./page');
const { launch, openPage } = require('./browser');
const { capture } = require('./capture');

/* Two folders under out/, never more: the carousel reads in order, everything else is a design.
   A carousel slide is numbered so it sorts correctly — `c10-` sorts before `c2-` without the pad,
   in both the job sort below and the contact sheet's. */
const pad2 = n => String(n).padStart(2, '0');
const slideName = id => String(id).replace(/^[a-z]?\d+[-_]/i, '') || id;

function plan(cfg, filter = {}) {
  const jobs = [], skipped = [], taken = new Map();
  cfg.spec.ideas.forEach((idea, i) => {
    if (filter.idea && idea.id !== filter.idea) return;
    const layouts = filter.layout ? [filter.layout] : (idea.variants || []);
    const ratios = filter.ratio ? [filter.ratio] : (idea.ratios || cfg.ratios);
    for (const layout of layouts) for (const r of ratios) {
      const ratio = Object.assign({ slug: r }, RATIOS[r]);
      if (!ratio.w) throw new Error('unknown ratio ' + r);
      const rs = r.replace(':', 'x');
      /* the layout decides the bucket, not idea.role: `role` is also carousel-ish metadata that a
         non-carousel idea may legitimately carry (the gallery fixture sets it on all twelve). */
      /* a pop slide that carries a slide number belongs to its carousel, in the same ordered folder */
      const carousel = layout === 'carousel' || ((layout === 'pop' || layout === 'trace') && !!idea.slide);
      const dir = path.join(cfg.outDir, carousel ? 'carousel' : 'design');
      /* The name still carries every dimension the old nested path did, so the matrix cannot
         collide once it is flattened. */
      const base = carousel
        ? [pad2(idea.slide || i + 1), slideName(idea.id), rs].join('--')
        : [idea.id, layout, rs].join('--');
      const full = path.join(dir, base);
      if (taken.has(full))
        throw new Error('two renders want the same file: ' + base + '.png (' + taken.get(full)
          + ' and ' + idea.id + '/' + layout + ') — give the ideas distinct ids');
      taken.set(full, idea.id + '/' + layout);
      jobs.push({ idea, layout, ratio, dir, base });
    }
  });
  return { jobs, skipped };
}

async function run(cfg, filter = {}) {
  const { jobs } = plan(cfg, filter);
  if (!jobs.length) throw new Error('nothing to render (check --idea / --layout / --ratio)');
  const results = [];
  const browser = await launch();
  try {
    const queue = jobs.slice();
    const workers = Array.from({ length: Math.min(cfg.jobs, queue.length) }, async () => {
      while (queue.length) {
        const j = queue.shift();
        results.push(await one(cfg, browser, j));
      }
    });
    await Promise.all(workers);
  } finally { await browser.close(); }
  results.sort((a, b) => (a.idea + a.layout + a.ratio).localeCompare(b.idea + b.layout + b.ratio));
  return results;
}

async function one(cfg, browser, j) {
  fs.mkdirSync(j.dir, { recursive: true });
  const html = path.join(j.dir, j.base + '.html');
  const png = path.join(j.dir, j.base + '.png');
  fs.writeFileSync(html, build(cfg, j.idea, j.layout, j.ratio.slug));

  const rec = { idea: j.idea.id, layout: j.layout, ratio: j.ratio.slug,
    w: j.ratio.w * cfg.scale, h: j.ratio.h * cfg.scale,
    png: path.relative(cfg.root, png) };
  if (cfg.keepHtml) rec.html = path.relative(cfg.root, html);

  let page;
  try {
    const opened = await openPage(browser, 'file://' + html, j.ratio, cfg.scale);
    page = opened.page;
    rec.fit = opened.fit;
    rec.errors = opened.errors;
    rec.shown = opened.shown && opened.shown.shown;
    rec.total = opened.shown && opened.shown.total;
    /* The layout's capacity silently caps the item list, and `trim` sheds more. Either way the reader
       sees fewer things than the spec describes — and if the headline states a count, it now lies. */
    rec.dropped = Math.max(0, (rec.total || 0) - (rec.shown || 0))
      + ((opened.fit && opened.fit.degraded) || []).reduce((n, d) => {
          const m = /^trim(?:\u00d7(\d+))?$/.exec(d); return n + (m ? +(m[1] || 1) : 0); }, 0);
    const promised = Number(j.idea.count);
    /* A count in the headline is a promise to the reader, and every headline in a set now carries one,
       so a quiet warning among ten cards is a warning nobody reads. A card that claims twelve and shows
       nine is wrong in the same way a clipped card is wrong: fail it and make someone fix the copy. */
    /* Both directions. Promising three and drawing four is the same broken promise as promising
       twelve and drawing nine: the reader counts what is on the card either way. The original check
       only caught the shortfall, and a card reading "3 reasons" above four of them got through it. */
    if (promised && rec.shown != null && promised !== rec.shown - 0)
      rec.countLie = 'headline promises ' + promised + ' but the image shows ' + rec.shown;
    else if (rec.dropped) rec.warning = rec.dropped + ' item(s) not shown';
    if (!opened.fit || !opened.fit.ok) {
      rec.ok = false;
      rec.reason = (opened.fit && opened.fit.reason) || 'fit failed';
    } else if (rec.countLie) {
      rec.ok = false;
      rec.reason = rec.countLie;
    } else if (opened.errors.length) {
      rec.ok = false;
      rec.reason = opened.errors[0];
    } else {
      await capture(page, png);
      rec.ok = true;
    }
  } catch (e) {
    rec.ok = false;
    rec.reason = String(e && e.message || e);
  } finally { if (page) await page.close().catch(() => {}); }

  /* A failed render keeps its page so it can be opened and debugged; a good one keeps it only on --html. */
  if (!cfg.keepHtml && rec.ok) fs.unlinkSync(html);
  return rec;
}

module.exports = { run, plan };
