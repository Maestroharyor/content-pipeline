/* whisper.cpp driver. No word-level timing is needed for static images, so this asks whisper for
   plain segments and groups them into sentences — simpler than the video pipeline's per-word pass. */
const fs = require('fs'), path = require('path'), os = require('os');
const { execFileSync } = require('child_process');
const { ROOT } = require('./project');

const MODELS = { 'tiny.en': '75MB', 'base.en': '148MB', 'small.en': '488MB', 'medium.en': '1.5GB', 'large-v3-turbo': '1.6GB' };
const DEFAULT_MODEL = 'medium.en';
const CACHE = path.join(ROOT, '..', 'assets/.cache/whisper');   // one model folder for both pipelines, at the repo root
const AUDIO_EXT = ['wav', 'm4a', 'mp3', 'flac', 'ogg', 'aac', 'opus'];
const VIDEO_EXT = ['mp4', 'mov', 'mkv', 'webm', 'avi', 'm4v'];

function modelPath(name, allowDownload = true) {
  if (!MODELS[name]) throw new Error('unknown model ' + name + ' (' + Object.keys(MODELS).join(' | ') + ')');
  const file = path.join(CACHE, 'ggml-' + name + '.bin');
  if (fs.existsSync(file)) return file;
  if (!allowDownload) throw new Error('model not downloaded: ' + file);
  fs.mkdirSync(CACHE, { recursive: true });
  const url = 'https://huggingface.co/ggerganov/whisper.cpp/resolve/main/ggml-' + name + '.bin';
  console.log('downloading whisper model ' + name + ' (' + MODELS[name] + ') — one time only');
  execFileSync('curl', ['-L', '--fail', '--progress-bar', '-o', file + '.part', url], { stdio: 'inherit' });
  fs.renameSync(file + '.part', file);
  return file;
}

/* whisper-cli cannot read m4a or video containers, so everything goes through ffmpeg first */
function toWav(input, workDir) {
  fs.mkdirSync(workDir, { recursive: true });
  const wav = path.join(workDir, 'audio16.wav');
  execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', input, '-vn', '-ac', '1', '-ar', '16000', '-c:a', 'pcm_s16le', wav]);
  return wav;
}

/* drop the [_BEG_]/(noise) tokens whisper emits, join into sentences */
function normalize(json) {
  const segs = (json.transcription || [])
    .map(s => ({ s: +(s.offsets.from / 1000).toFixed(2), e: +(s.offsets.to / 1000).toFixed(2), text: String(s.text || '').trim() }))
    .filter(s => s.text && !/^[\[(<].*[\])>]$/.test(s.text));

  const out = [];
  let cur = null;
  for (const s of segs) {
    if (!cur) cur = { s: s.s, e: s.e, text: s.text };
    else { cur.text += (/^[,.!?;:]/.test(s.text) ? '' : ' ') + s.text; cur.e = s.e; }
    if (/[.!?]"?$/.test(cur.text) || cur.e - cur.s > 12) { out.push(cur); cur = null; }
  }
  if (cur) out.push(cur);
  return out;
}

function findInput(dir) {
  for (const base of [dir, path.join(dir, 'source')]) {
    if (!fs.existsSync(base)) continue;
    for (const f of fs.readdirSync(base)) {
      const ext = path.extname(f).slice(1).toLowerCase();
      if (/^(input|audio|vo|voice)\b/i.test(f) && (AUDIO_EXT.includes(ext) || VIDEO_EXT.includes(ext)))
        return path.join(base, f);
    }
  }
  return null;
}

function transcribe(o = {}) {
  const dir = o.dir;
  const input = o.audio || findInput(dir);
  if (!input) throw new Error('no audio or video found in ' + dir + '/source — pass --audio <path>');
  if (!fs.existsSync(input)) throw new Error('no such file ' + input);

  const model = modelPath(o.model || DEFAULT_MODEL, o.download !== false);
  const work = path.join(dir, '.whisper');
  const wav = toWav(input, work);
  const base = path.join(work, 'out');

  const args = ['-m', model, '-f', wav, '-l', o.lang || 'en', '-ojf', '-of', base, '-np',
    '-t', String(o.threads || Math.min(8, os.cpus().length))];
  if (o.prompt) args.push('--prompt', o.prompt);
  execFileSync('whisper-cli', args, { stdio: o.quiet ? 'pipe' : 'inherit' });

  const json = JSON.parse(fs.readFileSync(base + '.json', 'utf8'));
  const segments = normalize(json);
  const duration = segments.length ? segments[segments.length - 1].e : 0;

  const vo = { version: 1, source: path.basename(input), model: path.basename(model), duration, language: o.lang || 'en', segments };
  fs.mkdirSync(path.join(dir, 'source'), { recursive: true });
  fs.writeFileSync(path.join(dir, 'source/vo.json'), JSON.stringify(vo, null, 2) + '\n');

  const txt = segments.map(s => {
    const m = Math.floor(s.s / 60), sec = (s.s % 60).toFixed(1).padStart(4, '0');
    return '(' + m + ':' + sec + ') ' + s.text;
  }).join('\n') + '\n';
  fs.writeFileSync(path.join(dir, 'source/transcript.txt'), txt);
  fs.rmSync(work, { recursive: true, force: true });

  return { vo, segments, duration, input, transcript: path.join(dir, 'source/transcript.txt') };
}

module.exports = { transcribe, normalize, modelPath, MODELS, DEFAULT_MODEL, AUDIO_EXT, VIDEO_EXT, findInput };
