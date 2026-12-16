#!/usr/bin/env node
/* typed.json + clicks.json for npm run sfx, for any project: every row that types itself on screen, [start, length,
   chars] in deck time, and every frame a pointer presses (ci-cd-pipeline review 1: "All typing animations should always
   have typing sound effects. This should be in the pipeline"). The engines record their typing while a frame is drawn:
   bistro's typeRows (terminals, VS Code editors, the vsc new-file name box, over.term) in window.PL_TYPED, redline in
   window.RL_TYPED, and cursor presses in window.GL_CLICKS; this draws each slide's last frame and collects them.
   Typing and clicks inside an overlay-fade window are hidden behind the footage, so they stay silent there; split, pip
   and overlay-box windows show the slide, so they keep theirs.
   `npm run sfx` runs this itself before building the track (a project's own typed.js wins when it has one), so typing
   can no longer ship silent because nobody listed it.
   sfx-marks.json also lists every number counting on screen (data-ct, role 'roll', d = its seconds), so a count always
   ticks (where-api-keys-live master review: "Counting effects should have counting animation").
   sfx-marks.json: every moment the UI shows an error, a refusal or a rejection, so it gets the error sound, never the
   landing pop (where-api-keys-live master review: "Whenever in the UI we indicate or show error, or show a process being
   or returning error or being rejected, we should have appropriate sound effects"). Found two ways:
     marked   [data-sfx="err"] on any part (data-sfx-at = its beat, else its own or nearest data-b); a press with a red
              tone (data-tap + data-tone "r"); KR helpers mark their own error states (errorSlip, a red X pill, a red
              reader LED, a red lock plate, a door display in red), so a theme only marks what it invents.
     seen     text that reads as an error (denied, expired, error, exception, failed, rejected, unauthorized, forbidden,
              not set, 401/403/500…) drawn in a red ink, inside a beat group small enough to be that message (<= 220
              characters), timed by that group's data-b.
     node scripts/typed.js --project <slug> */
const fs = require('fs'), path = require('path');
const { resolve } = require('../renderer/config');
const { parseArgs } = require('../renderer/args');
const { openDeck } = require('../renderer/browser');

async function measure(argv) {
  const cfg = resolve(parseArgs(argv));
  const { browser, page, errors, slides } = await openDeck(cfg, { scale: 1 });
  if (errors.length) { await browser.close(); throw new Error(errors.join('\n')); }
  const rows = [], clicks = [], errs = [];
  /* a data-b value in deck time: "name", "name+0.4" / "name-0.2" (that beat shifted), or seconds into the slide */
  const beatTime = (b, tb, s) => { if (b == null || b === '') return null; b = String(b).trim();
    if (/^-?[\d.]+$/.test(b)) return +(s.start + +b).toFixed(3);
    const m = /^(.+?)([+-][\d.]+)?$/.exec(b), at = tb[m[1]]; return at ? +(at[0] - LEAD + +(m[2] || 0)).toFixed(3) : null; };   // a part enters LEAD before its word, as the pops are placed
  const tlPath = path.join(cfg.projectDir, 'timeline.json'), TL = fs.existsSync(tlPath) ? JSON.parse(fs.readFileSync(tlPath, 'utf8')) : { slides: [] };
  const LEAD = TL.lead || .1;
  for (const s of slides) {
    const got = await page.evaluate((T, id) => {
      window.PL_TYPED = {}; window.RL_TYPED = {}; window.GL_CLICKS = {}; window.setTime(T);
      const root = document.getElementById(id), marks = root ? [...root.querySelectorAll('[data-keys],[data-wipe]')].map(e => ({
        b: e.dataset.keys || e.dataset.wipe, d: +(e.dataset.kd || e.dataset.d || .5), n: +(e.dataset.kn || 0) || (e.textContent || '').replace(/\s+/g, ' ').trim().length })) : [];
      /* error moments (see the header): marked parts, red presses, and red error text in a small beat group */
      const errs = [];
      if (root) {
        const own = e => e.dataset.sfxAt || (e.dataset.b != null ? e.dataset.b : (e.closest('[data-b]') || { dataset: {} }).dataset.b);
        root.querySelectorAll('[data-sfx]').forEach(e => errs.push({ b: own(e), role: e.dataset.sfx, why: 'marked: ' + (e.textContent || '').replace(/\s+/g, ' ').trim().slice(0, 50) }));
        /* a number counting on screen (folio's data-ct): the counter's roll, as long as the count runs */
        root.querySelectorAll('[data-ct]').forEach(e => errs.push({ b: e.dataset.ct, role: +(e.dataset.to || 0) < +(e.dataset.from || 0) ? 'rolldown' : 'roll', d: +(e.dataset.d || 1.2), steps: Math.round(Math.abs(+(e.dataset.to || 0) - +(e.dataset.from || 0)) * 10 ** +(e.dataset.dec || 0)), why: `count ${e.dataset.from || 0} to ${e.dataset.to || ''}` }));
        root.querySelectorAll('[data-tap][data-tone]').forEach(e => { const bs = e.dataset.tap.split(','), ts = e.dataset.tone.split(',');
          bs.forEach((b, i) => { if ((ts[i] || ts[0]) === 'r') errs.push({ b: b.trim(), role: 'err', why: 'red press' }); }); });
        const ERR = /\b(denied|deny|expired|errors?|exception|failed|failure|rejected|refused|unauthori[sz]ed|forbidden|not authori[sz]ed|not set|invalid|blocked|is missing|crash(ed)?|401|403|500|502)\b/i;
        const red = c => { const m = /rgba?\((\d+),\s*(\d+),\s*(\d+)/.exec(c || ''); return m && +m[1] > 150 && +m[1] > 1.6 * +m[2] && +m[1] > 1.4 * +m[3]; };
        root.querySelectorAll('text, tspan, span, div, p, b, td, li, code').forEach(e => {
          const txt = [...e.childNodes].filter(n => n.nodeType === 3).map(n => n.textContent).join('').trim();
          if (!txt || !ERR.test(txt) || e.closest('[data-sfx]')) return;
          const cs = getComputedStyle(e), ink = e instanceof SVGElement ? cs.fill : cs.color;
          if (!red(ink) && !red(cs.color)) return;
          const g = e.closest('[data-b]'); if (!g || (g.textContent || '').replace(/\s+/g, ' ').length > 220) return;
          errs.push({ b: g.dataset.b, role: 'err', why: 'seen: ' + txt.slice(0, 50) }); });
      }
      return { typed: [window.PL_TYPED || {}, window.RL_TYPED || {}].map(o => Object.assign({}, o)), clicks: Object.assign({}, window.GL_CLICKS || {}), marks, errs };
    }, s.start + s.screen - .05, s.id);
    /* data-keys="<beat>[+s]" (data-kd = seconds, data-kn = characters, else the element's text) and data-wipe text that
       wipes on: typing drawn by a slide's own markup, not by an engine that records PL_TYPED (websockets-sse-polling
       preview 3: "All typing animations should have sound effect") */
    const tb = (TL.slides.find(x => x.id === s.id) || {}).beats || {};
    got.marks.forEach(({ b, d, n }) => { const m = /^([A-Za-z_]\w*)([+-][\d.]+)?$/.exec(b || ''); const at = m && tb[m[1]];
      if (at && n > 0) rows.push([+(at[0] + +(m[2] || 0)).toFixed(3), +d.toFixed(3), n]); });
    const inSlide = t => t >= s.start - .5 && t < s.start + s.screen;
    got.errs.forEach(({ b, role, why, d, steps }) => { const at = beatTime(b, tb, s); if (at != null && inSlide(at)) errs.push(Object.assign({ t: at, role: role || 'err', slide: s.id, why }, d ? { d, steps } : {})); });
    got.typed.forEach(o => Object.values(o).forEach(list => (list || []).forEach(r => { if (Array.isArray(r) && inSlide(r[0])) rows.push(r); })));
    Object.values(got.clicks).forEach(list => (list || []).forEach(t => { if (inSlide(t)) clicks.push(t); }));
  }
  await browser.close();
  const hidden = (cfg.project.reveals || []).filter(r => r.view === 'overlay-fade' || (r.look === 'fade' && r.on));
  const under = (a, b) => hidden.some(r => a < r.to && b > r.at);
  const keptRows = rows.filter(([t0, d]) => !under(t0, t0 + d)).sort((a, b) => a[0] - b[0]);
  const keptClicks = [...new Set(clicks.filter(t => !under(t, t + .01)))].sort((a, b) => a - b);
  fs.writeFileSync(path.join(cfg.projectDir, 'typed.json'), JSON.stringify(keptRows));
  fs.writeFileSync(path.join(cfg.projectDir, 'clicks.json'), JSON.stringify(keptClicks));
  const keptErrs = errs.filter(e => !under(e.t, e.t + .01)).sort((a, b) => a.t - b.t).filter((e, i, a) => !a.slice(0, i).some(x => x.role === e.role && Math.abs(x.t - e.t) < .5));
  fs.writeFileSync(path.join(cfg.projectDir, 'sfx-marks.json'), JSON.stringify(keptErrs, null, 1));
  keptErrs.forEach(e => console.log(`  ${e.role} ${e.t.toFixed(2)} ${e.slide} ${e.why}`));
  console.log(`typed.json: ${keptRows.length} rows (${rows.length - keptRows.length} hidden); clicks.json: ${keptClicks.length} clicks (${clicks.length - keptClicks.length} hidden or repeated); sfx-marks.json: ${keptErrs.filter(e => e.role === 'err').length} error moments, ${keptErrs.filter(e => e.role !== 'err').length} counts`);
  return { rows: keptRows, clicks: keptClicks, errs: keptErrs };
}
module.exports = { measure };
if (require.main === module) measure(process.argv.slice(2)).catch(e => { console.error(e.message || e); process.exit(1); });
