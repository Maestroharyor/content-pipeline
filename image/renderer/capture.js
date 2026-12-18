/* Screenshot #stage. The element clip is exact, so the PNG is always ratio.w × ratio.h × scale. */
async function capture(page, file) {
  const el = await page.$('#stage');
  if (!el) throw new Error('no #stage to capture');
  await el.screenshot({ path: file, type: 'png', captureBeyondViewport: false });
  return file;
}
module.exports = { capture };
