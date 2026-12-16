#!/usr/bin/env node
/* Real screenshots of the pages a video quotes, with the quoted words located so a slide can highlight them as they
   are said (house rule: named sources get their live page; channel shots never show views or dates).

   usage: npm run capture -- --project <slug> [--only <file>]
   reads projects/<slug>/source/captures.json, an array of
     { file, url, note?, width? (1440), height? (viewport, 900), full? (true), find?: ["exact phrase", ...],
       hide?: ["css selector", ...], css?: "extra css", clip?: {selector, index?, pad?} | {y, h, x?, w?}
         (either form takes until: "css selector" + max?: the box runs down to that element's bottom, capped at max), wait?: "css selector",
       images?: "css selector" (their src/alt/rect go into the json), click?: ["puppeteer selector", ...],
       youtube?: "channel" | "watch", scheme?: "light" | "dark" (prefers-color-scheme for the page: the channel shot is light,
       like the earlier videos), settle?: ms to wait before the shot (late widgets such as GitHub's reactions) }
   writes projects/<slug>/assets/pages/<file>.png (deviceScaleFactor 2) and <file>.json:
     { url, captured, width, height (CSS px of the png), title, clip?, finds: [{text, found, count, rects}], images? }
   rects are CSS px in the png's own coordinates (for a full capture, page coordinates), one per line box.
   A phrase that is not on the page (or outside the clip) is an error: listed at the end, exit code 1.
   Each capture gets a row in projects/<slug>/assets/SOURCES.md. */
const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');
const puppeteer = require('puppeteer');
const { projectDir } = require('../renderer/project');

const PAGEFIND_SRC = fs.readFileSync(path.join(__dirname, '..', 'renderer', 'pagefind.js'), 'utf8');
const DPR = 2;
const UA = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Safari/537.36';
const wait = ms => new Promise(r => setTimeout(r, ms));

const args = (argv => {
  const o = { project: null, only: null };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--project' || a === '-p') o.project = argv[++i];
    else if (a === '--only') o.only = argv[++i];
    else throw new Error('unknown flag ' + a + '\nusage: npm run capture -- --project <slug> [--only <file>]');
  }
  return o;
})(process.argv.slice(2));

/* the channel page: no guide, no view counts, no upload dates (copied from networking-one-tap's capture) */
const YT_CHANNEL_CSS = `
  tp-yt-app-drawer, #guide, ytd-mini-guide-renderer { display: none !important; }
  ytd-app { --ytd-mini-guide-width: 0px !important; --ytd-persistent-guide-width: 0px !important; }
  #page-manager { margin-left: 0 !important; }
  #metadata-line, .inline-metadata-item, ytd-video-meta-block #metadata,
  .yt-content-metadata-view-model-wiz__metadata-row:nth-child(2),
  .yt-content-metadata-view-model__metadata-row:nth-child(2) { display: none !important; }`;

async function dismissConsent(p) {
  // YouTube / Google's consent wall
  for (const t of ['Reject all', 'Accept all']) {
    const h = await p.$$(`xpath/.//button[.//span[contains(text(),"${t}")]]`).catch(() => []);
    if (h[0]) {
      // consent.youtube.com is its own page: the click navigates back to the target
      const nav = /^https:\/\/consent\./.test(p.url()) ? p.waitForNavigation({ waitUntil: 'load', timeout: 30000 }).catch(() => {}) : null;
      await h[0].click().catch(() => {});
      if (nav) { await nav; await p.waitForNetworkIdle({ idleTime: 800, timeout: 15000 }).catch(() => {}); }
      await wait(3000); return;
    }
  }
  const clicked = await p.evaluate(() => {
    const re = /^(accept|accept all|accept all cookies|allow all|i agree|agree|got it|ok|only allow essential|decline optional cookies|reject all|reject)$/i;
    const b = [...document.querySelectorAll('button, a[role=button], [role=button]')].find(x => x.offsetParent && re.test((x.textContent || '').trim()));
    if (b) { b.click(); return true; }
    return false;
  }).catch(() => false);
  if (clicked) await wait(1500);
}

/* scroll the whole page through so lazy images and scroll-in animations fire, then back to the top */
async function scrollThrough(p, max = 30000) {
  await p.evaluate(async max => {
    const step = Math.round(window.innerHeight * 0.7);
    for (let y = 0; y <= Math.min(document.documentElement.scrollHeight, max); y += step) {
      window.scrollTo(0, y); await new Promise(r => setTimeout(r, 250));
    }
    window.scrollTo(0, 0);
  }, max);
  await p.evaluate(async () => {
    await document.fonts.ready;
    const imgs = [...document.images].filter(i => !i.complete);
    await Promise.race([Promise.all(imgs.map(i => new Promise(r => { i.onload = i.onerror = r; }))), new Promise(r => setTimeout(r, 15000))]);
  });
}

/* any leftover view count or "... ago" line on a YouTube page goes too; returns what still looks like one */
async function hideYouTubeMeta(p) {
  return p.evaluate(() => {
    const re1 = /^(\d[\d.,KkMm]*\s*(views?)?\s*)?(•\s*)?\d+\s*(second|minute|hour|day|week|month|year|[smhdwy])s?\s*ago$/i, re2 = /^\d[\d.,KkMm]*\s+views?$/i;
    document.querySelectorAll('span, div').forEach(e => {
      if (e.children.length > 3) return;
      const t = (e.textContent || '').trim();
      if (re1.test(t) || re2.test(t)) (e.closest('.yt-content-metadata-view-model__metadata-row, .yt-content-metadata-view-model-wiz__metadata-row, #metadata-line') || e).style.display = 'none';
    });
    document.querySelectorAll('.yt-content-metadata-view-model__metadata-row, .yt-content-metadata-view-model-wiz__metadata-row').forEach(r => { if (/ago|views?/.test(r.textContent) && !/subscriber/i.test(r.textContent)) r.style.display = 'none'; });
    document.querySelectorAll('span, div').forEach(e => {
      if (e.children.length || !/^\d+\s*[a-z]*\s+ago$/i.test((e.textContent || '').trim())) return;
      let r = e; while (r.parentElement && r.parentElement.textContent.trim().length < 30) r = r.parentElement;
      r.style.visibility = 'hidden';
    });
    return [...document.querySelectorAll('ytd-rich-grid-renderer span, ytd-shelf-renderer span, ytd-grid-video-renderer span')]
      .filter(e => e.offsetParent && getComputedStyle(e).visibility !== 'hidden' && /\bviews?\b|\bago\b/i.test(e.textContent)).map(e => e.textContent.trim()).slice(0, 5);
  });
}

/* in the page: every phrase located, rects per line box in page coordinates. The hit used is the first one that has
   a box on screen and, when scope (the clip box) is given, the first one inside it: a short phrase such as a
   framework's name also sits in the nav and the text above a clipped table. */
async function locate(p, phrases, scope) {
  await p.evaluate(PAGEFIND_SRC);
  return p.evaluate((phrases, scope) => {
    const PF = window.PF;
    const blockOf = n => { let e = n.parentElement; while (e && /^(inline|contents)/.test(getComputedStyle(e).display)) e = e.parentElement; return e; };
    // screen-reader-only text (chart summaries, "(best in column)") is laid out in a 1 px box: never a highlight
    const srOnly = el => {
      for (let e = el, k = 0; e && k < 4; e = e.parentElement, k++) {
        const s = getComputedStyle(e);
        if (s.position === 'absolute' && (/rect\(0(px)?,? 0(px)?,? 0(px)?,? 0(px)?\)/.test(s.clip) || /inset\(50%\)/.test(s.clipPath))) return true;
        if (s.position === 'absolute' && s.overflow === 'hidden' && e.offsetWidth <= 1 && e.offsetHeight <= 1) return true;
      }
      return false;
    };
    const nodes = [], segs = [];
    const tw = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT, {
      acceptNode: n => {
        const el = n.parentElement;
        if (!el || /^(SCRIPT|STYLE|NOSCRIPT|TEMPLATE)$/.test(el.tagName)) return NodeFilter.FILTER_REJECT;
        if (el.checkVisibility && !el.checkVisibility({ visibilityProperty: true, opacityProperty: false })) return NodeFilter.FILTER_REJECT;
        if (srOnly(el)) return NodeFilter.FILTER_REJECT;
        return n.data.length ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_REJECT;
      },
    });
    let prevBlock = null;
    for (let n = tw.nextNode(); n; n = tw.nextNode()) {
      const b = blockOf(n);
      segs.push({ text: n.data, brk: b !== prevBlock }); nodes.push(n); prevBlock = b;
    }
    const idx = PF.indexSegments(segs);
    const inScope = r => !scope || (r.x < scope.x + scope.w && r.x + r.w > scope.x && r.y < scope.y + scope.h && r.y + r.h > scope.y);
    const rectsOf = h => {
      const r = document.createRange();
      r.setStart(nodes[h.start[0]], h.start[1]); r.setEnd(nodes[h.end[0]], h.end[1]);
      return PF.mergeLineRects([...r.getClientRects()].map(c => ({ x: c.left + scrollX, y: c.top + scrollY, w: c.width, h: c.height })));
    };
    return phrases.map(text => {
      const hits = PF.findAll(idx, text);
      for (const h of hits) {
        const rects = rectsOf(h);
        if (rects.length && rects.some(inScope)) return { text, found: true, count: hits.length, rects };
      }
      return { text, found: false, count: hits.length, rects: [], ...(hits.length ? { outside: true } : {}) };
    });
  }, phrases, scope || null);
}

/* Chrome draws one capture surface at most ~16k device pixels tall; past that a full-page shot comes back blank or
   repeated at the bottom. A tall page is taken in bands and stacked with ffmpeg. */
const BAND = 6000;   // CSS px per band (12000 device px at DPR 2)
async function fullPageShot(p, png, width) {
  const h = await p.evaluate(() => Math.ceil(Math.max(document.documentElement.scrollHeight, document.body.scrollHeight)));
  // a clip at the viewport width, not fullPage: fullPage takes the document's width, a few px short of it
  if (h * DPR <= 16000) return p.screenshot({ path: png, clip: { x: 0, y: 0, width, height: h }, captureBeyondViewport: true });
  const parts = [];
  for (let y = 0, k = 0; y < h; y += BAND, k++) {
    const part = png.replace(/\.png$/, `.band${k}.png`);
    await p.screenshot({ path: part, clip: { x: 0, y, width, height: Math.min(BAND, h - y) }, captureBeyondViewport: true });
    parts.push(part);
  }
  execFileSync('ffmpeg', ['-y', '-loglevel', 'error', ...parts.flatMap(f => ['-i', f]), '-filter_complex', `vstack=inputs=${parts.length}`, png]);
  parts.forEach(f => fs.unlinkSync(f));
}

function pngSize(file) {
  const b = fs.readFileSync(file);
  return { w: b.readUInt32BE(16), h: b.readUInt32BE(20) };
}

function logSource(sourcesFile, rel, url, what, date) {
  const head = '\n## Page captures (npm run capture)\n\n| File | Source | Notes |\n|------|--------|-------|\n';
  let txt = fs.existsSync(sourcesFile) ? fs.readFileSync(sourcesFile, 'utf8') : '# Asset sources\n';
  if (txt.split('\n').some(l => l.startsWith(`| ${rel} |`) && l.includes(url))) return;
  if (!txt.includes('## Page captures (npm run capture)')) txt = txt.replace(/\n*$/, '\n') + head;
  const row = `| ${rel} | ${url} | ${String(what).replace(/\|/g, '/')}; Puppeteer screenshot, captured ${date} |`;
  // rows go at the end of the captures table
  const lines = txt.replace(/\n*$/, '').split('\n');
  const start = lines.findIndex(l => l.startsWith('## Page captures (npm run capture)'));
  let end = start + 1;
  while (end < lines.length && !lines[end].startsWith('## ')) end++;
  while (end > start && lines[end - 1].trim() === '') end--;
  lines.splice(end, 0, row);
  fs.writeFileSync(sourcesFile, lines.join('\n') + '\n');
}

async function capture(browser, c, outDir) {
  const width = c.width || 1440, vh = c.height || 900;
  const p = await browser.newPage();
  await p.setBypassCSP(true);
  await p.setUserAgent(UA);
  await p.setViewport({ width, height: vh, deviceScaleFactor: DPR });
  await p.setExtraHTTPHeaders({ 'Accept-Language': 'en-US,en;q=0.9' });
  if (c.scheme) await p.emulateMediaFeatures([{ name: 'prefers-color-scheme', value: c.scheme }]);
  try {
    // 'load', then a bounded wait for quiet: pages with live charts or polling never reach networkidle
    const res = await p.goto(c.url, { waitUntil: 'load', timeout: 90000 });
    if (res && res.status() >= 400) throw new Error('HTTP ' + res.status());
    await p.waitForNetworkIdle({ idleTime: 800, timeout: 15000 }).catch(() => {});
    await dismissConsent(p);
    await scrollThrough(p, c.youtube === 'channel' ? 1500 : 30000);
    if (c.wait) await p.waitForSelector(c.wait, { timeout: 30000 });
    // click: put the page in the state the video quotes (a tab, an accordion); Puppeteer selectors, ::-p-text() too
    for (const sel of c.click || []) {
      const el = await p.waitForSelector(sel, { timeout: 15000 }).catch(() => null);
      if (!el) throw new Error('click selector not found: ' + sel);
      await el.click();
      await wait(1500);
    }
    if (c.youtube === 'channel') {
      await p.waitForFunction(() => [...document.querySelectorAll('img')].filter(i => i.complete && i.naturalWidth > 100).length >= 6, { timeout: 30000 }).catch(() => {});
    }
    const css = [c.youtube === 'channel' ? YT_CHANNEL_CSS : '', (c.hide || []).map(s => `${s} { display: none !important; }`).join('\n'), c.css || ''].join('\n');
    if (css.trim()) await p.addStyleTag({ content: css });
    const leftover = c.youtube ? await hideYouTubeMeta(p) : [];
    await wait(c.settle || 1200);
    await p.evaluate(() => window.scrollTo(0, 0));
    await wait(400);

    // the clip box, page coordinates
    let clip = null;
    if (c.clip && c.clip.selector) {
      clip = await p.evaluate((sel, i) => {
        const e = document.querySelectorAll(sel)[i];
        if (!e) return null;
        const r = e.getBoundingClientRect();
        return { x: r.left + scrollX, y: r.top + scrollY, w: r.width, h: r.height };
      }, c.clip.selector, c.clip.index || 0);
      if (!clip) throw new Error('clip selector not found: ' + c.clip.selector + (c.clip.index ? ' [' + c.clip.index + ']' : ''));
    } else if (c.clip) {
      clip = { x: c.clip.x || 0, y: c.clip.y || 0, w: c.clip.w || width, h: c.clip.h || 0 };
    }
    // until: the box runs down to that element's bottom (capped at max, page coordinates)
    if (clip && c.clip.until) {
      const bottom = await p.evaluate(sel => { const e = document.querySelector(sel); return e ? e.getBoundingClientRect().bottom + scrollY : null; }, c.clip.until);
      if (bottom == null) throw new Error('clip.until selector not found: ' + c.clip.until);
      clip.h = Math.min(c.clip.max || Infinity, bottom) - clip.y;
    }
    if (clip && !(clip.h > 0)) throw new Error('clip has no height');
    if (clip) {
      const pad = c.clip.pad || 0;
      clip = { x: Math.max(0, Math.floor(clip.x - pad)), y: Math.max(0, Math.floor(clip.y - pad)), w: Math.ceil(clip.w + 2 * pad), h: Math.ceil(clip.h + 2 * pad) };
    }

    const finds = c.find && c.find.length ? await locate(p, c.find, clip) : [];
    const images = c.images ? await p.evaluate(sel => [...document.querySelectorAll(sel)].map(i => {
      const r = i.getBoundingClientRect();
      return { src: i.currentSrc || i.src, alt: i.alt || '', natural: [i.naturalWidth, i.naturalHeight], rect: { x: r.left + scrollX, y: r.top + scrollY, w: r.width, h: r.height } };
    }), c.images) : null;

    const png = path.join(outDir, c.file + '.png');
    const full = c.full !== false;
    if (clip) await p.screenshot({ path: png, clip: { x: clip.x, y: clip.y, width: clip.w, height: clip.h }, captureBeyondViewport: true });
    else if (full) await fullPageShot(p, png, width);
    else await p.screenshot({ path: png });

    // rects in the png's own coordinates; a phrase outside the clip counts as not found
    if (clip) for (const f of finds) {
      f.rects = f.rects.map(r => ({ x: +(r.x - clip.x).toFixed(1), y: +(r.y - clip.y).toFixed(1), w: r.w, h: r.h }));
      if (f.found && !f.rects.some(r => r.x + r.w > 0 && r.y + r.h > 0 && r.x < clip.w && r.y < clip.h)) { f.found = false; f.outside = true; }
    }
    if (clip && images) images.forEach(i => { i.rect.x -= clip.x; i.rect.y -= clip.y; });

    const size = pngSize(png);
    const meta = {
      url: c.url, finalUrl: p.url(), captured: new Date().toISOString(), width: size.w / DPR, height: size.h / DPR, dpr: DPR,
      title: await p.title(), ...(clip ? { clip } : {}), finds, ...(images ? { images } : {}), ...(leftover.length ? { youtubeMetaLeft: leftover } : {}),
    };
    fs.writeFileSync(path.join(outDir, c.file + '.json'), JSON.stringify(meta, null, 2) + '\n');
    return meta;
  } finally {
    await p.close();
  }
}

/* window.PAGES for the slides (tracer kind 'capture'): every capture's size and phrase rects, loaded by index.html
   (syncIndex adds the script tag once this file exists), since a slide's frame cannot wait on a fetch */
function writePagesIndex(outDir) {
  const pages = {};
  for (const f of fs.readdirSync(outDir).filter(f => f.endsWith('.json')).sort()) {
    const m = JSON.parse(fs.readFileSync(path.join(outDir, f), 'utf8'));
    if (!m.finds) continue;
    pages[f.slice(0, -5)] = { url: m.finalUrl || m.url, w: m.width, h: m.height, finds: m.finds.map(x => ({ text: x.text, rects: x.rects || [] })) };
  }
  fs.writeFileSync(path.join(outDir, 'pages.js'), '/* written by npm run capture (scripts/capture-pages.js) */\nwindow.PAGES = ' + JSON.stringify(pages) + ';\n');
}

(async () => {
  const dir = projectDir(args.project);
  const list = JSON.parse(fs.readFileSync(path.join(dir, 'source', 'captures.json'), 'utf8'));
  const todo = args.only ? list.filter(c => c.file === args.only || c.file + '.png' === args.only) : list;
  if (!todo.length) throw new Error('no capture named ' + args.only + ' in source/captures.json');
  const outDir = path.join(dir, 'assets', 'pages');
  fs.mkdirSync(outDir, { recursive: true });
  const browser = await puppeteer.launch({ headless: true, args: ['--lang=en-US', '--hide-scrollbars'] });
  const errors = [];
  try {
    for (const c of todo) {
      try {
        const m = await capture(browser, c, outDir);
        const date = m.captured.slice(0, 10);
        logSource(path.join(dir, 'assets', 'SOURCES.md'), `assets/pages/${c.file}.png`, c.url, c.note || m.title, date);
        const miss = m.finds.filter(f => !f.found);
        console.log(`ok   ${c.file}.png  ${m.width}x${m.height}  finds ${m.finds.length - miss.length}/${m.finds.length}${m.youtubeMetaLeft ? '  META LEFT ' + JSON.stringify(m.youtubeMetaLeft) : ''}`);
        miss.forEach(f => errors.push(`${c.file}: ${f.outside ? 'on the page but hidden or outside the clip' : 'not found'}: "${f.text}"`));
      } catch (e) {
        console.log(`FAIL ${c.file}  ${e.message}`);
        errors.push(`${c.file}: ${e.message}`);
      }
    }
  } finally {
    await browser.close();
  }
  writePagesIndex(outDir);
  if (errors.length) {
    console.error('\n' + errors.length + ' problem(s):\n  ' + errors.join('\n  '));
    process.exit(1);
  }
})().catch(e => { console.error(e.message || e); process.exit(1); });
