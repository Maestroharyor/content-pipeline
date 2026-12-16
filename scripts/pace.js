#!/usr/bin/env node
/* The pacing report: is a cut as fast, as slow and as varied as his own edits?
     npm run pace -- --project <slug>            the project's words.json (force-aligned), else its vo.json aligned now
     npm run pace -- --words <words.json>         any force-aligned word list
     npm run pace -- --file <video|audio>         any finished video: whisper + forced alignment, cached in assets/.cache/pace
   Prints words/min, sentence and mid-sentence pauses, pauses per minute, gaps over 0.6 s, run-ons, and a verdict against
   his band (assets/pace/house.json, measured on his reference edits). Whisper's own word times are never used for this:
   they butt words together and report most pauses as 0. */
const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');
const { ROOT, projectDir } = require('../renderer/project');
const P = require('../renderer/pace');

const a = process.argv.slice(2), val = k => { const i = a.indexOf(k); return i >= 0 ? a[i + 1] : undefined; };
const ALIGN_PY = path.join(ROOT, 'assets', '.cache', 'align-venv', 'bin', 'python');

function align(voJson, out) {
  if (!fs.existsSync(ALIGN_PY)) throw new Error('pace: forced alignment needs assets/.cache/align-venv (see scripts/align.py)');
  execFileSync(ALIGN_PY, [path.join(ROOT, 'scripts', 'align.py'), voJson, out], { stdio: ['ignore', 'ignore', 'inherit'] });
  return out;
}

function wordsFor() {
  if (val('--words')) return path.resolve(val('--words'));
  if (val('--file')) {
    const f = path.resolve(val('--file'));
    const T = require('../renderer/transcribe');
    // cached under assets/.cache, never beside the file (review folders hold videos and PNGs only)
    const st = fs.statSync(f);
    const key = require('crypto').createHash('sha1').update(`${f}|${st.size}|${st.mtimeMs}`).digest('hex').slice(0, 16);
    const work = path.join(ROOT, 'assets', '.cache', 'pace', key);
    fs.mkdirSync(work, { recursive: true });
    const words = path.join(work, 'words.json');
    if (fs.existsSync(words)) return words;
    const wav = T.toWav16k(f, path.join(work, 'audio16.wav'));
    const vo = T.normalizeWhisper(T.runWhisper({ model: T.ensureModel('medium.en', { log: console.log }), wav, outBase: path.join(work, 'whisper') }), { duration: T.audioDuration(wav) });
    vo.audio = 'audio16.wav';
    fs.writeFileSync(path.join(work, 'vo.json'), JSON.stringify(vo));
    return align(path.join(work, 'vo.json'), words);
  }
  const dir = projectDir(val('--project') || val('-p'));
  for (const f of ['words.json']) if (fs.existsSync(path.join(dir, f))) return path.join(dir, f);
  const vo = ['vo-unpaused.json', 'vo.json'].map(f => path.join(dir, f)).find(fs.existsSync);
  if (!vo) throw new Error('pace: no words.json or vo.json in the project (npm run transcribe first)');
  const out = path.join(dir, 'frames', 'pace', 'words.json');
  fs.mkdirSync(path.dirname(out), { recursive: true });
  if (fs.existsSync(out) && fs.statSync(out).mtimeMs > fs.statSync(vo).mtimeMs) return out;
  console.log(`pace: aligning ${path.relative(ROOT, vo)} (forced alignment, once) …`);
  return align(vo, out);
}

try {
  const file = wordsFor();
  const j = JSON.parse(fs.readFileSync(file, 'utf8'));
  if (!j.aligned) console.log('pace: warning: these word times are not force-aligned; pauses will read short');
  const house = P.loadHouse();
  const s = P.paceStats(j.words || []);
  const v = P.verdict(s, house);
  console.log(`pace: ${path.relative(ROOT, file)} · ${s.minutes} min · ${s.words} words`);
  console.log(`  ${v.ok ? 'IN BAND: paced like your edits' : 'OUT OF BAND'}`);
  v.lines.forEach(l => console.log('  ' + l));
  console.log(`  mid-sentence pauses ${s.mid.p50} s median, 90% under ${s.mid.p90} s · ${s.pausesPerMin} pauses a minute (depends on sentence length, not only pacing)`);
  if (a.includes('--json')) console.log(JSON.stringify(s));
} catch (e) { console.error(e.message); process.exit(1); }
