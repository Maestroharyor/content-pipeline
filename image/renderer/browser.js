/* Puppeteer launch + one-page render. Fonts are local files, so nothing is fetched over the network. */
const puppeteer = require('puppeteer');

async function launch() {
  return puppeteer.launch({
    headless: 'shell',
    args: ['--allow-file-access-from-files', '--font-render-hinting=none', '--force-color-profile=srgb',
           '--disable-lcd-text', '--hide-scrollbars', '--disable-dev-shm-usage'],
  });
}

async function openPage(browser, fileUrl, ratio, scale) {
  const page = await browser.newPage();
  const errors = [];
  page.on('pageerror', e => errors.push(String(e && e.message || e)));
  page.on('console', m => { if (m.type() === 'error') errors.push('console: ' + m.text()); });
  await page.setViewport({ width: ratio.w, height: ratio.h, deviceScaleFactor: scale });
  await page.goto(fileUrl + '?ratio=' + encodeURIComponent(ratio.slug), { waitUntil: 'load' });
  await page.evaluate(() => document.fonts.ready);
  const fit = await page.evaluate(() => window.__render());
  const shown = await page.evaluate(() => window.SPEC_RENDERED);
  return { page, fit, shown, errors };
}

module.exports = { launch, openPage };
