#!/usr/bin/env node
/* Health check and installer. `npm run doctor` = --check (report only, exit 1 on MISSING);
   `npm run setup` also installs what it can. Dependencies and skill links belong to the repo root (../): its
   `npm run setup` installs puppeteer once for both pipelines and links new-image and social-copy. */
const fs = require('fs'), path = require('path'), os = require('os');
const { execFileSync, execSync } = require('child_process');
const ROOT = path.resolve(__dirname, '..');
const BRANDS = path.resolve(ROOT, '..', 'brands');   // shared with the video pipeline, at the repo root
const check = process.argv.includes('--check');
const noInstall = process.argv.includes('--no-install') || check;

let missing = 0;
const say = (state, name, note) => {
  if (state === 'MISSING') missing++;
  console.log(state.padEnd(8) + name.padEnd(26) + (note || ''));
};
const has = c => { try { execFileSync(process.platform === 'win32' ? 'where' : 'which', [c], { stdio: 'pipe' }); return true; } catch { return false; } };
const sh = c => { try { return execSync(c, { stdio: 'pipe' }).toString().trim(); } catch { return ''; } };

/* --- node --- */
const [maj, min] = process.versions.node.split('.').map(Number);
say(maj > 22 || (maj === 22 && min >= 12) ? 'ok' : 'MISSING', 'node >= 22.12', 'have ' + process.versions.node);

/* --- system binaries --- */
for (const [bin, why, brew] of [
  ['ffmpeg', 'video/audio input + contact sheet', 'ffmpeg'],
  ['ffprobe', 'media inspection', 'ffmpeg'],
  ['whisper-cli', 'transcription (whisper.cpp)', 'whisper-cpp'],
]) {
  if (has(bin)) { say('ok', bin, why); continue; }
  if (!noInstall && process.platform === 'darwin' && has('brew')) {
    console.log('        installing ' + brew + ' …');
    try { execSync('brew install ' + brew, { stdio: 'inherit' }); } catch {}
  }
  say(has(bin) ? 'ok' : 'MISSING', bin, has(bin) ? why : 'install: brew install ' + brew);
}

/* --- npm deps + browser (installed at the repo root; Node resolves them from there) --- */
const REPO = path.resolve(ROOT, '..');
const hasPuppeteer = () => { try { require.resolve('puppeteer', { paths: [ROOT] }); return true; } catch { return false; } };
if (!hasPuppeteer() && !noInstall) { console.log('        npm install (repo root) …'); execSync('npm install', { cwd: REPO, stdio: 'inherit' }); }
say(hasPuppeteer() ? 'ok' : 'MISSING', 'puppeteer', 'npm install (repo root)');
const shellDir = path.join(os.homedir(), '.cache/puppeteer/chrome-headless-shell');
const shells = fs.existsSync(shellDir) ? fs.readdirSync(shellDir) : [];
if (!shells.length && !noInstall) {
  console.log('        downloading chrome-headless-shell …');
  try { execSync('npx puppeteer browsers install chrome-headless-shell', { cwd: ROOT, stdio: 'inherit' }); } catch {}
}
say(fs.existsSync(shellDir) && fs.readdirSync(shellDir).length ? 'ok' : 'MISSING',
  'chrome-headless-shell', 'npx puppeteer browsers install chrome-headless-shell');

/* --- assets --- */
const need = [
  ['assets/fonts/InterVariable.woff2', 'body font'],
  ['assets/fonts/InterDisplay-Bold.woff2', 'display font'],
  ['assets/fonts/JetBrainsMono-Regular.woff2', 'mono font'],
];
for (const [rel, why] of need) say(fs.existsSync(path.join(ROOT, rel)) ? 'ok' : 'MISSING', path.basename(rel), why);
for (const [dir, why] of [['assets/icons/aws', 'AWS service icons'], ['assets/icons/brands', 'brand glyphs'], ['assets/icons/lucide', 'UI glyphs']]) {
  const n = fs.existsSync(path.join(ROOT, dir)) ? fs.readdirSync(path.join(ROOT, dir)).filter(f => f.endsWith('.svg')).length : 0;
  say(n ? 'ok' : 'MISSING', path.basename(dir) + ' icons', n + ' svg');
}

/* --- whisper model --- */
const models = fs.existsSync(path.join(ROOT, '..', 'assets/.cache/whisper'))
  ? fs.readdirSync(path.join(ROOT, '..', 'assets/.cache/whisper')).filter(f => f.endsWith('.bin')) : [];
say(models.length ? 'ok' : 'note', 'whisper model',
  models.length ? models.join(', ') : 'none yet — downloaded on the first transcription (~1.5 GB for medium.en)');

/* --- brands --- */
const brands = fs.existsSync(BRANDS) ? fs.readdirSync(BRANDS)
  .filter(b => fs.existsSync(path.join(BRANDS, b, 'brand.json'))) : [];
say(brands.length ? 'ok' : 'MISSING', 'brands', brands.join(', ') || 'none');

/* skill links: made by the repo root's npm run setup (skills/ and image/skills/) */

console.log('\n' + (missing ? missing + ' missing — run `npm run setup`' : 'all good'));
process.exit(missing ? 1 : 0);
