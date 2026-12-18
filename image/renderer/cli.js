#!/usr/bin/env node
/* npm run render -- --project <slug> [--idea id] [--layout name] [--ratio 4:5] [--all] [--dry] [--html] */
const fs = require('fs'), path = require('path');
const { parse } = require('./args');
const { resolve } = require('./config');
const { run, plan } = require('./batch');

const FLAGS = ['project', 'brand', 'idea', 'layout', 'ratio', 'ratios', 'scale', 'jobs', 'style', 'out', 'var'];
const BOOLS = ['all', 'dry', 'force', 'html', 'quiet'];

(async () => {
  const a = parse(process.argv.slice(2), FLAGS, BOOLS);
  const cfg = resolve({
    project: a.project, brand: a.brand, scale: a.scale, jobs: a.jobs, style: a.style,
    ratios: a.ratios ? String(a.ratios).split(',').map(s => s.trim()) : null,
    outDir: a.out, force: a.force, keepHtml: !!a.html,
    vars: a.var ? [].concat(a.var) : [],
  });
  const filter = { idea: a.idea, layout: a.layout, ratio: a.ratio };

  if (a.dry) {
    const { jobs } = plan(cfg, filter);
    for (const j of jobs) console.log(j.idea.id + '  ' + j.layout.padEnd(14) + j.ratio.slug);
    console.log('\n' + jobs.length + ' render' + (jobs.length === 1 ? '' : 's') + ' planned');
    return;
  }

  const t0 = Date.now();
  const results = await run(cfg, filter);
  const bad = results.filter(r => !r.ok);
  for (const r of results) {
    const tag = r.ok ? 'ok  ' : 'FAIL';
    const fit = r.fit ? ('fit ' + r.fit.scale + (r.fit.degraded.length ? ' [' + r.fit.degraded.join(',') + ']' : '')) : '';
    console.log(tag + ' ' + r.idea + '  ' + r.layout.padEnd(14) + r.ratio.padEnd(6) + fit
      + (r.ok ? '' : '  ← ' + r.reason) + (r.ok && r.warning ? '  ⚠ ' + r.warning : ''));
  }
  /* A filtered render used to replace the whole manifest with just the renders it ran, so
     `--idea one-card` left a manifest describing one card and the other four PNGs orphaned. Anything
     reading the manifest then believed them gone: the contact sheet dropped them, and a stale-file
     sweep deleted seven perfectly good images. Merge on the render key instead — this run's results
     win, everything else is carried forward — and drop only entries whose file is no longer there. */
  const file = path.join(cfg.projectDir, 'manifest.json');
  const key = r => r.idea + '|' + r.layout + '|' + r.ratio;
  let kept = [];
  if (fs.existsSync(file)) {
    try {
      const prev = JSON.parse(fs.readFileSync(file, 'utf8'));
      const ran = new Set(results.map(key));
      kept = (prev.renders || []).filter(r =>
        !ran.has(key(r)) && r.png && fs.existsSync(path.join(cfg.root, r.png)));
    } catch { kept = []; }            // an unreadable manifest is rebuilt, never allowed to fail a render
  }
  const renders = kept.concat(results)
    .sort((a, b) => key(a).localeCompare(key(b)));
  const manifest = {
    project: cfg.slug, brand: cfg.brand.slug, scale: cfg.scale,
    generated: new Date().toISOString().slice(0, 10),
    renders,
  };
  fs.writeFileSync(file, JSON.stringify(manifest, null, 2) + '\n');
  console.log('\n' + (results.length - bad.length) + '/' + results.length + ' rendered in '
    + ((Date.now() - t0) / 1000).toFixed(1) + 's → ' + path.relative(cfg.root, cfg.outDir));
  const warned = results.filter(r => r.ok && r.warning);
  if (warned.length) {
    console.log('\n' + warned.length + ' render(s) show fewer items than the spec describes:');
    for (const r of warned) console.log('  ' + r.layout + ' ' + r.ratio + ' — ' + r.warning);
    console.log('  Cut the copy, drop the count from the headline, or pick a layout with more capacity.');
  }
  if (bad.length) { console.error('\n' + bad.length + ' failed the fit gate'); process.exit(1); }
})().catch(e => { console.error(String(e && e.stack || e)); process.exit(1); });
