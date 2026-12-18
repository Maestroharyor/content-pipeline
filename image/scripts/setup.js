#!/usr/bin/env node
/* Health check and installer. `npm run doctor` = --check (report only, exit 1 on MISSING);
   `npm run setup` also installs what it can and links the skill into every agent runtime. */
const fs = require('fs'), path = require('path'), os = require('os');
const { execFileSync, execSync } = require('child_process');
const ROOT = path.resolve(__dirname, '..');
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

/* --- npm deps + browser --- */
if (!fs.existsSync(path.join(ROOT, 'node_modules/puppeteer'))) {
  if (!noInstall) { console.log('        npm install …'); execSync('npm install', { cwd: ROOT, stdio: 'inherit' }); }
}
say(fs.existsSync(path.join(ROOT, 'node_modules/puppeteer')) ? 'ok' : 'MISSING', 'puppeteer', 'npm install');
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
const models = fs.existsSync(path.join(ROOT, 'assets/.cache/whisper'))
  ? fs.readdirSync(path.join(ROOT, 'assets/.cache/whisper')).filter(f => f.endsWith('.bin')) : [];
say(models.length ? 'ok' : 'note', 'whisper model',
  models.length ? models.join(', ') : 'none yet — downloaded on the first transcription (~1.5 GB for medium.en)');

/* --- brands --- */
const brands = fs.existsSync(path.join(ROOT, 'brands')) ? fs.readdirSync(path.join(ROOT, 'brands'))
  .filter(b => fs.existsSync(path.join(ROOT, 'brands', b, 'brand.json'))) : [];
say(brands.length ? 'ok' : 'MISSING', 'brands', brands.join(', ') || 'none');

/* --- skill links ---
   social-copy is written for finished work from either pipeline, so it is linked into the sibling
   video checkout too when that exists. */
const RUNTIMES = ['.claude/skills/', '.agents/skills/', '.opencode/skills/'];
const SIBLING = path.resolve(ROOT, '..', 'video-content-pipeline');
const linkJobs = [];
for (const name of ['new-image', 'social-copy']) {
  const target = path.join(ROOT, 'skills', name);
  const where = RUNTIMES.map(r => path.join(ROOT, r + name)).concat([path.join(os.homedir(), '.claude/skills/' + name)]);
  if (name === 'social-copy' && fs.existsSync(SIBLING)) where.push(...RUNTIMES.map(r => path.join(SIBLING, r + name)));
  for (const link of where) linkJobs.push({ name, target, link });
}
for (const { name, target, link } of linkJobs) {
  const rel = name + ' ' + (link.startsWith(ROOT) ? path.relative(ROOT, link) : link.replace(os.homedir(), '~'));
  let live = false;
  try { live = fs.realpathSync(link) === fs.realpathSync(target); } catch {}
  if (live) { say('ok', 'skill link', rel); continue; }
  // --no-install only skips package managers (setup.sh/ps1 already ran them); links are still made
  if (check) { say('MISSING', 'skill link', rel); continue; }
  try {
    fs.mkdirSync(path.dirname(link), { recursive: true });
    fs.rmSync(link, { recursive: true, force: true });
    try { fs.symlinkSync(path.relative(path.dirname(link), target), link, 'dir'); }
    catch { fs.cpSync(target, link, { recursive: true }); }   // Windows without developer mode
    say('ok', 'skill link', rel);
  } catch (e) { say('MISSING', 'skill link', rel + ' — ' + e.message); }
}

console.log('\n' + (missing ? missing + ' missing — run `npm run setup`' : 'all good'));
process.exit(missing ? 1 : 0);
