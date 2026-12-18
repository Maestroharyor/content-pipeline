#!/usr/bin/env node
/* A script read in the cloned voice (ElevenLabs PVC), checked against the script and paced like the house band.
     npm run voice -- --script <file> [--project <slug> [--force] | --out <dir>] [--pace house|tight|relaxed] [--dry]
     npm run voice -- --audio <reading> [--script <file>] [--project <slug> --force | --out <dir>] [--pace …]
                                         steps 2-4 on a reading made elsewhere (the ElevenLabs site): no key, no credits.
                                         Without --script the words are not checked, only paced. Output: <reading's folder>/<stem>-trimmed/
     npm run voice -- --audio <reading> --script <file> --check   the word check alone: no WAV, nothing written
   Scripts may carry ElevenLabs audio tags ("[curious]", "[pause]"): lines holding only tags are dropped, inline tags are
   sent with the request (v4 acts on them) and never counted by the word check (renderer/voice.js stripTags).
   1. the script's spoken lines (renderer/roughcut.js parseScript) in requests of whole sentences (assets/voice/profile.json
      chunkChars), each sent with the text around it
   2. every request read back by whisper and compared word for word with its text; a misread, skipped or added word
      re-generates that request with a new seed (profile retries), the cleanest reading wins. Generations are cached in
      assets/.cache/voice by request, so a rerun spends no credits
   3. the readings joined, force-aligned (scripts/align.py) and every pause shortened to the house tables
      (assets/pace/house.json, by rank; a pause is never lengthened), 0.03 s crossfades
   4. levelled to the profile's LUFS (two-pass loudnorm), 48 kHz mono WAV, and a report: misreads left, pace verdict
   --project writes projects/<slug>/vo.wav (refused over an existing one without --force) + source/voice-report.md;
   otherwise ~/Downloads/voice/<script name>/ (or --out). --dry prints the requests and their character cost only.
   The API key: ELEVENLABS_API_KEY in the environment, else in the repo's .env (git-ignored), else ~/.config/vid/elevenlabs.env.
   ELEVENLABS_VOICE_ID there skips the lookup of the profile's voice by name. */
const fs = require('fs');
const os = require('os');
const path = require('path');
const crypto = require('crypto');
const { execFileSync, spawnSync } = require('child_process');
const { ROOT, projectDir } = require('../renderer/project');
const RC = require('../renderer/roughcut');
const P = require('../renderer/pace');
const T = require('../renderer/transcribe');
const V = require('../renderer/voice');

const API = 'https://api.elevenlabs.io';
// the repo's git-ignored .env first, then a per-machine file outside any checkout
const KEY_FILES = [path.join(ROOT, '.env'), path.join(os.homedir(), '.config', 'vid', 'elevenlabs.env')];
const CACHE = path.join(ROOT, 'assets', '.cache', 'voice');
const ALIGN_PY = path.join(ROOT, 'assets', '.cache', 'align-venv', 'bin', 'python');
const SR = 48000;

const argv = process.argv.slice(2);
const KNOWN = new Set(['--script', '--project', '--out', '--pace', '--dry', '--force', '--audio', '--check']);
for (const a of argv) if (a.startsWith('--') && !KNOWN.has(a)) throw new Error(`voice: unknown flag ${a} (known: ${[...KNOWN].join(' ')})`);
const val = k => { const i = argv.indexOf(k); return i >= 0 ? argv[i + 1] : undefined; };
const has = k => argv.includes(k);

function config() {
  const file = Object.assign({}, ...KEY_FILES.filter(f => fs.existsSync(f)).reverse().map(f => V.readEnv(fs.readFileSync(f, 'utf8'))));
  return { key: process.env.ELEVENLABS_API_KEY || file.ELEVENLABS_API_KEY, voiceId: process.env.ELEVENLABS_VOICE_ID || file.ELEVENLABS_VOICE_ID };
}

async function api(key, route, init = {}) {
  const r = await fetch(API + route, { ...init, headers: { 'xi-api-key': key, ...(init.headers || {}) } });
  if (!r.ok) {
    const body = await r.text();
    throw new Error(`ElevenLabs ${init.method || 'GET'} ${route.split('?')[0]}: ${r.status} ${body.slice(0, 400)}`);
  }
  return r;
}

async function voiceIdFor(key, name) {
  const r = await (await api(key, '/v1/voices')).json();
  const v = (r.voices || []).find(x => x.name === name);
  if (!v) throw new Error(`voice: no voice named "${name}" on this account (have: ${(r.voices || []).map(x => x.name).join(', ')}); set ELEVENLABS_VOICE_ID or fix assets/voice/profile.json`);
  return v.voice_id;
}

const extOf = fmt => (fmt.startsWith('mp3') ? 'mp3' : fmt.startsWith('wav') ? 'wav' : fmt.startsWith('pcm') ? 'pcm' : fmt.startsWith('opus') ? 'opus' : 'bin');

/* one request, cached by everything that shapes its audio */
async function generate(cfg, profile, body) {
  const id = crypto.createHash('sha1').update(JSON.stringify([cfg.voiceId, profile.output_format, body])).digest('hex').slice(0, 20);
  const file = path.join(CACHE, `${id}.${extOf(profile.output_format)}`);
  if (fs.existsSync(file)) return { file, cached: true };
  const r = await api(cfg.key, `/v1/text-to-speech/${encodeURIComponent(cfg.voiceId)}?output_format=${encodeURIComponent(profile.output_format)}`, {
    method: 'POST', headers: { 'content-type': 'application/json', accept: 'audio/*' }, body: JSON.stringify(body),
  });
  fs.mkdirSync(CACHE, { recursive: true });
  fs.writeFileSync(file, Buffer.from(await r.arrayBuffer()));
  return { file, cached: false };
}

/* any generation → mono float samples at `rate` */
function decode(file, rate, format) {
  const input = file.endsWith('.pcm') ? ['-f', 's16le', '-ar', format.split('_')[1], '-ac', '1', '-i', file] : ['-i', file];
  const out = execFileSync('ffmpeg', ['-v', 'error', ...input, '-ac', '1', '-ar', String(rate), '-f', 'f32le', '-'], { maxBuffer: 1 << 30 });
  return new Float32Array(out.buffer, out.byteOffset, out.length / 4);
}
function writeWav(samples, file, rate = SR, extra = []) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  execFileSync('ffmpeg', ['-v', 'error', '-y', '-f', 'f32le', '-ar', String(rate), '-ac', '1', '-i', '-', ...extra, '-c:a', 'pcm_s16le', file], { input: Buffer.from(samples.buffer, samples.byteOffset, samples.byteLength), maxBuffer: 1 << 30 });
  return file;
}

/* leading and trailing silence off one reading (10 ms frames under the take's peak - 45 dB), 30 ms kept each side */
function trimEdges(x) {
  const hop = SR / 100, n = Math.floor(x.length / hop), db = new Float64Array(n);
  for (let f = 0; f < n; f++) { let s = 0; for (let j = 0; j < hop; j++) s += x[f * hop + j] ** 2; db[f] = 10 * Math.log10(s / hop + 1e-12); }
  const top = Math.max(...db), on = f => db[f] > top - 45;
  let a = 0, b = n - 1;
  while (a < n && !on(a)) a++;
  while (b > a && !on(b)) b--;
  return x.subarray(Math.max(0, (a - 3) * hop), Math.min(x.length, (b + 4) * hop));
}

function heardText(whisper, wav, work) {
  if (whisper) return whisper.text(wav);
  const j = T.runWhisper({ model: T.ensureModel('medium.en'), wav, outBase: path.join(work, 'check') });
  return (j.transcription || []).map(s => s.text).join(' ');
}

function loudnorm(srcWav, outWav, lufs) {
  const filt = `loudnorm=I=${lufs}:TP=-1.5:LRA=11`;
  const r = spawnSync('ffmpeg', ['-hide_banner', '-i', srcWav, '-af', `${filt}:print_format=json`, '-f', 'null', '-'], { encoding: 'utf8' });
  const at = r.stderr.lastIndexOf('{'), m = JSON.parse(r.stderr.slice(at, r.stderr.indexOf('}', at) + 1));
  execFileSync('ffmpeg', ['-v', 'error', '-y', '-i', srcWav, '-af',
    `${filt}:measured_I=${m.input_i}:measured_TP=${m.input_tp}:measured_LRA=${m.input_lra}:measured_thresh=${m.input_thresh}:offset=${m.target_offset}:linear=true`,
    '-ar', String(SR), '-ac', '1', '-c:a', 'pcm_s16le', outWav]);
}

async function main() {
  const scriptFile = val('--script') && path.resolve(val('--script'));
  const audioFile = val('--audio') && path.resolve(val('--audio'));
  if (!scriptFile && !audioFile) throw new Error('voice: --script <file> is required (or --audio <file> to pace a reading made elsewhere)');
  if (has('--check') && !(scriptFile && audioFile)) throw new Error('voice: --check needs both --audio and --script');
  for (const f of [scriptFile, audioFile]) if (f && !fs.existsSync(f)) throw new Error('voice: no such file ' + f);
  const profile = JSON.parse(fs.readFileSync(path.join(ROOT, 'assets', 'voice', 'profile.json'), 'utf8'));
  const house = P.loadHouse();
  const pace = val('--pace') || profile.pace || 'house';
  if (!(pace in house.variants)) throw new Error(`voice: --pace must be one of ${Object.keys(house.variants).join(', ')}`);

  let chunks = [];
  if (scriptFile) {
    // a line that is only "[pause]" would otherwise become a request of its own
    const script = RC.parseScript(V.dropTagLines(fs.readFileSync(scriptFile, 'utf8')));
    chunks = V.chunkLines(script.lines, profile.chunkChars);
    if (!chunks.length) throw new Error('voice: no spoken lines found in ' + scriptFile);
    const chars = chunks.reduce((s, c) => s + c.text.length, 0);
    if (!audioFile) console.log(`${chunks.length} request(s), ${chars} characters (up to ${chars * (1 + profile.retries)} with every retry), ${profile.model_id}, voice "${profile.voice}"`);
    if (has('--dry')) { chunks.forEach(c => console.log(`  ${String(c.i + 1).padStart(2)} [${c.text.length}] ${c.text}`)); return; }
  }

  const stem = path.basename(audioFile || scriptFile).replace(/\.[^.]+$/, '');
  let outWav, reportFile;
  if (val('--project')) {
    const dir = projectDir(val('--project'));
    outWav = path.join(dir, 'vo.wav');
    reportFile = path.join(dir, 'source', 'voice-report.md');
    const existing = ['wav', 'm4a', 'mp3', 'flac', 'ogg'].map(e => path.join(dir, 'vo.' + e)).filter(f => fs.existsSync(f));
    if (existing.length && !has('--force') && !has('--check')) throw new Error(`voice: ${existing.map(f => path.relative(ROOT, f)).join(', ')} exists; --force replaces vo.wav`);
  } else {
    // a reading made elsewhere is trimmed into a folder beside it; a generation goes to ~/Downloads/voice/<script>/
    const dir = path.resolve(val('--out') || (audioFile ? path.join(path.dirname(audioFile), `${stem}-trimmed`) : path.join(os.homedir(), 'Downloads', 'voice', stem)));
    outWav = path.join(dir, `${stem}.wav`);
    reportFile = path.join(dir, `${stem}-report.md`);
  }

  // keyed by every input, so two readings of one script never share raw.json
  const work = path.join(CACHE, 'work', crypto.createHash('sha1').update([scriptFile, audioFile].filter(Boolean).join('\n')).digest('hex').slice(0, 12));
  fs.mkdirSync(work, { recursive: true });
  const { picked, spent } = audioFile
    ? (scriptFile ? checkAudio(audioFile, chunks, work) : { picked: [{ i: 0, text: '', sectionStart: true, file: audioFile, errors: [], tries: 1 }], spent: 0 })
    : await generateAll(chunks, profile, work);
  if (has('--check')) {
    const report = checkLines(picked, true).join('\n');
    console.log(`\n${report}`);
    if (picked.some(c => c.errors.length)) process.exitCode = 2;
    return;
  }
  finish({ picked, spent, checked: !!scriptFile, profile, house, pace, work, stem, outWav, reportFile });
}

/* the report's script-check section */
function checkLines(picked, checked) {
  if (!checked) return ['## Script check', '', 'No script given: the words were not checked, only paced.'];
  const left = picked.filter(c => c.errors.length);
  return ['## Script check', '', ...(left.length ? left.map(c => `- request ${c.i + 1} (best of ${c.tries}): ${c.errors.map(V.errorText).join('; ')}\n  > ${c.text}`) : ['Every request reads as written.'])];
}

/* a reading made elsewhere, checked as one piece */
function checkAudio(file, chunks, work) {
  const text = chunks.map(c => c.text).join(' ');
  const whisper = T.whisperServer({ model: T.ensureModel('medium.en', { log: console.log }) });
  try {
    const errors = V.scriptErrors(text, heardText(whisper, T.toWav16k(file, path.join(work, 'check.wav')), work));
    console.log(`  ${path.basename(file)}: ${errors.length ? errors.map(V.errorText).join('; ') : 'clean'}`);
    return { picked: [{ i: 0, text, sectionStart: true, file, errors, tries: 1 }], spent: 0 };
  } finally { if (whisper) whisper.close(); }
}

async function generateAll(chunks, profile, work) {
  const cfg = config();
  if (!cfg.key) throw new Error(`voice: no API key. Put ELEVENLABS_API_KEY=... in ${KEY_FILES.join(' or ')} (or the environment)`);
  cfg.voiceId = cfg.voiceId || await voiceIdFor(cfg.key, profile.voice);

  // 2. generate + check each request
  const whisper = T.whisperServer({ model: T.ensureModel('medium.en', { log: console.log }) });
  const picked = [];
  let spent = 0;
  try {
    for (const c of chunks) {
      const base = parseInt(crypto.createHash('sha1').update(c.text).digest('hex').slice(0, 7), 16);
      const ctx = { previous: chunks[c.i - 1] && !c.sectionStart ? chunks[c.i - 1].text : '', next: chunks[c.i + 1] && !chunks[c.i + 1].sectionStart ? chunks[c.i + 1].text : '' };
      let best = null, tries = 0;
      for (let k = 0; k <= profile.retries; k++) {
        const g = await generate(cfg, profile, V.requestBody(profile, c.text, { ...ctx, seed: (base + k * 7919) % 4294967295 }));
        tries++;
        if (!g.cached) spent += c.text.length;
        const wav = T.toWav16k(g.file, path.join(work, 'check.wav'));
        const errors = V.scriptErrors(c.text, heardText(whisper, wav, work));
        const a = { file: g.file, errors };
        if (!best || errors.length < best.errors.length) best = a;
        console.log(`  ${String(c.i + 1).padStart(2)}/${chunks.length} try ${k + 1}${g.cached ? ' (cached)' : ''}: ${errors.length ? errors.map(V.errorText).join('; ') : 'clean'}`);
        if (!errors.length) break;
      }
      picked.push({ ...c, ...best, tries });
    }
  } finally { if (whisper) whisper.close(); }
  return { picked, spent };
}

function finish({ picked, spent, checked, profile, house, pace, work, stem, outWav, reportFile }) {
  // 3. join, align, pace
  const parts = picked.map(c => trimEdges(decode(c.file, SR, profile.output_format)));
  const gap = new Float32Array(Math.round(0.8 * SR));   // a placeholder pause between requests; the pacing re-times it
  const raw = new Float32Array(parts.reduce((s, p, i) => s + p.length + (i ? gap.length : 0), 0));
  const bounds = [];
  let w = 0;
  parts.forEach((p, i) => { if (i) { bounds.push({ t: w + gap.length / 2, section: picked[i].sectionStart }); w += gap.length; } raw.set(p, w); w += p.length; });
  const rawWav = writeWav(raw, path.join(work, 'raw.wav'));
  const wav16 = T.toWav16k(rawWav, path.join(work, 'raw16.wav'));
  const vo = T.normalizeWhisper(T.runWhisper({ model: T.ensureModel('medium.en'), wav: wav16, outBase: path.join(work, 'raw') }), { duration: raw.length / SR });
  vo.audio = 'raw16.wav';
  fs.writeFileSync(path.join(work, 'vo.json'), JSON.stringify(vo));
  if (!fs.existsSync(ALIGN_PY)) throw new Error('voice: pacing needs assets/.cache/align-venv (see scripts/align.py)');
  execFileSync(ALIGN_PY, [path.join(ROOT, 'scripts', 'align.py'), path.join(work, 'vo.json'), path.join(work, 'words.json')], { stdio: ['ignore', 'ignore', 'inherit'] });
  const words = JSON.parse(fs.readFileSync(path.join(work, 'words.json'), 'utf8')).words.filter(x => x.e > x.s);
  const sectionAfter = new Set(bounds.filter(b => b.section).map(b => { let k = -1; words.forEach((x, i) => { if (x.e <= b.t / SR) k = i; }); return k; }).filter(k => k >= 0));
  const plan = V.pausePlan(words, house, { scale: house.variants[pace], sectionAfter, duration: raw.length / SR });
  const out = RC.spliceVoice(raw, plan.segs, SR, { xfade: house.xfade });

  // 4. level, write, report
  const spliced = writeWav(out, path.join(work, 'spliced.wav'));
  fs.mkdirSync(path.dirname(outWav), { recursive: true });
  loudnorm(spliced, outWav, profile.lufs);
  const mapped = words.map(x => ({ ...x, s: V.mapTimes(x.s, plan.segs), e: V.mapTimes(x.e, plan.segs) }));
  let paceLines = ['too short for a pace verdict (under 30 words)'];
  if (mapped.length >= 30) { const st = P.paceStats(mapped); paceLines = P.verdict(st, house).lines; }
  const left = picked.filter(c => c.errors.length);
  const report = [
    `# Voice: ${stem}`, '',
    `${profile.model_id}, voice "${profile.voice}", ${JSON.stringify(profile.voice_settings)}, pace ${pace}`,
    `${(raw.length / SR).toFixed(1)} s generated → ${(out.length / SR).toFixed(1)} s after pacing, ${plan.joins.filter(j => j.raw - j.out >= 0.02).length} pauses shortened; ${spent} characters spent this run`, '',
    ...checkLines(picked, checked), '',
    '## Pace', '', ...paceLines.map(l => `- ${l}`), '',
  ].join('\n');
  fs.mkdirSync(path.dirname(reportFile), { recursive: true });
  fs.writeFileSync(reportFile, report);
  console.log(`\n${report}\n→ ${outWav}`);
  if (left.length) process.exitCode = 2;
}

main().catch(e => { console.error(e.message); process.exit(1); });
