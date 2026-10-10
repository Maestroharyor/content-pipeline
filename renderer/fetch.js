/* Network fetches for assets, done through a real browser.

   Vendor CDNs reject plain curl (the AWS icon package began returning 403 on a URL that used to
   work), and vendor icon pages build their download links with JavaScript, so a hardcoded URL rots
   silently. Puppeteer is already a dependency for rendering, so asset fetching uses the same
   browser: it resolves the current link from the official page, then fetches from inside that
   origin so the request carries a real UA and referer.

   Nothing here runs at render time. A render still touches no network. */
const { launch } = require('./browser');

const originOf = u => { const p = new URL(u); return p.origin + '/'; };

/* Fetch from inside the page, so the request looks like the page making it rather than a script. */
async function grab(page, url, binary) {
  return page.evaluate(async (u, bin) => {
    const r = await fetch(u, { credentials: 'omit' });
    if (!r.ok) throw new Error('HTTP ' + r.status + ' for ' + u);
    if (!bin) return r.text();
    const bytes = new Uint8Array(await r.arrayBuffer());
    let s = '';
    for (let i = 0; i < bytes.length; i += 0x8000)            // btoa chokes on a huge spread
      s += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000));
    return btoa(s);
  }, url, !!binary);
}

async function withBrowser(fn) {
  const browser = await launch();
  try {
    const page = await browser.newPage();
    page.setDefaultNavigationTimeout(60000);
    return await fn(page);
  } finally { await browser.close(); }
}

/* Fetch one text asset (an SVG). `from` is the page to sit on while fetching; defaults to the
   asset's own origin. */
async function fetchText(url, from) {
  return withBrowser(async page => {
    await page.goto(from || originOf(url), { waitUntil: 'domcontentloaded' }).catch(() => {});
    return grab(page, url, false);
  });
}

async function fetchBinary(url, from) {
  return withBrowser(async page => {
    await page.goto(from || originOf(url), { waitUntil: 'domcontentloaded' }).catch(() => {});
    return Buffer.from(await grab(page, url, true), 'base64');
  });
}

/* Open a page and return every href/src matching `re`. This is what stops a hardcoded vendor URL
   from rotting: ask the page where the file is today. */
async function findLinks(pageUrl, re) {
  return withBrowser(async page => {
    /* domcontentloaded, not networkidle: sites with long-polling or analytics beacons never go
       idle and the navigation times out with the links already on the page. */
    await page.goto(pageUrl, { waitUntil: 'domcontentloaded' });
    await new Promise(r => setTimeout(r, 1500));   // let a JS-built link list render
    const urls = await page.evaluate(() => Array.from(
      document.querySelectorAll('a[href], [data-href], source[src], img[src]'))
      .map(el => el.getAttribute('href') || el.getAttribute('data-href') || el.getAttribute('src'))
      .filter(Boolean));
    return [...new Set(urls.map(u => { try { return new URL(u, pageUrl).href; } catch { return null; } })
      .filter(u => u && re.test(u)))];
  });
}

/* Most sites draw their logo as an inline <svg> in the header rather than linking a file, so there
   is no URL to fetch. Pull the markup straight out of the rendered DOM instead. `selector` picks
   the element; the largest <svg> inside it wins, which is almost always the logo rather than a
   chevron or a search glyph. */
async function fetchInlineSvg(pageUrl, selector) {
  return withBrowser(async page => {
    await page.goto(pageUrl, { waitUntil: 'domcontentloaded' });
    await new Promise(r => setTimeout(r, 2000));
    const svg = await page.evaluate(sel => {
      const scope = sel ? document.querySelector(sel) : document;
      if (!scope) return null;
      const all = Array.from(scope.querySelectorAll('svg'));
      if (!all.length) return null;
      all.sort((a, b) => {
        const ra = a.getBoundingClientRect(), rb = b.getBoundingClientRect();
        return (rb.width * rb.height) - (ra.width * ra.height);
      });
      return all[0].outerHTML;
    }, selector || null);
    if (!svg) throw new Error('no inline <svg> under ' + (selector || 'document') + ' on ' + pageUrl);
    return svg;
  });
}

module.exports = { fetchText, fetchBinary, findLinks, fetchInlineSvg };
