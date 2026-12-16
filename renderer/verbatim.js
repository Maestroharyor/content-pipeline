/* Node side of scripts/verbatim.py (the verbatim CTC reading; renderer/disfluency.js explains why whisper's text is not
   enough). read() takes spans of one wav; reel() lays several range lists of a raw end to end, a second of silence
   apart, so one model load reads a whole label set or a whole cut's joins. */
const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');
const { ROOT } = require('./project');

const PY = path.join(ROOT, 'assets', '.cache', 'align-venv', 'bin', 'python');
const SCRIPT = path.join(ROOT, 'scripts', 'verbatim.py');
const available = () => fs.existsSync(PY);

/* spans = [[name, a, b], ...] in the wav's seconds → { name: [{ w, s, e }] } */
function read(wav, spans, work) {
  if (!available()) throw new Error('verbatim: needs the align venv (python3 -m venv assets/.cache/align-venv && assets/.cache/align-venv/bin/pip install torch==2.8.0 torchaudio==2.8.0)');
  if (!spans.length) return {};
  fs.mkdirSync(work, { recursive: true });
  const f = path.join(work, 'verbatim-spans.json');
  fs.writeFileSync(f, JSON.stringify(spans));
  const out = JSON.parse(execFileSync(PY, ['-I', SCRIPT, wav, f], { maxBuffer: 1 << 28, stdio: ['ignore', 'pipe', 'ignore'] }).toString());
  return Object.fromEntries(out.map(([name, ws]) => [name, ws.map(([w, s, e]) => ({ w, s, e }))]));
}

/* items = [{ ranges: [[a, b], ...] }, ...] of raw seconds → one wav, and per item its reel offset and the reel time of
   each range join. A word's reel time maps back to raw through mapBack. */
function reel(rawWav, items, out, gap = 1) {
  const SR = 16000, parts = [];
  let t = 0;
  const placed = items.map(it => {
    const at = t, joins = [], map = [];
    it.ranges.forEach(([a, b], k) => {
      if (k) joins.push(t);
      map.push({ reel: t, raw: a, len: b - a });
      parts.push(execFileSync('ffmpeg', ['-v', 'error', '-ss', String(a), '-t', String(b - a), '-i', rawWav, '-ac', '1', '-ar', String(SR), '-f', 's16le', '-'], { maxBuffer: 1 << 28 }));
      t += parts[parts.length - 1].length / 2 / SR;
    });
    const end = t;
    parts.push(Buffer.alloc(Math.round(gap * SR) * 2));
    t += gap;
    return { at, end, joins, map };
  });
  const pcm = Buffer.concat(parts), hdr = Buffer.alloc(44);
  hdr.write('RIFF', 0); hdr.writeUInt32LE(36 + pcm.length, 4); hdr.write('WAVE', 8); hdr.write('fmt ', 12);
  hdr.writeUInt32LE(16, 16); hdr.writeUInt16LE(1, 20); hdr.writeUInt16LE(1, 22); hdr.writeUInt32LE(SR, 24);
  hdr.writeUInt32LE(SR * 2, 28); hdr.writeUInt16LE(2, 32); hdr.writeUInt16LE(16, 34); hdr.write('data', 36); hdr.writeUInt32LE(pcm.length, 40);
  fs.writeFileSync(out, Buffer.concat([hdr, pcm]));
  return placed;
}

const mapBack = (p, t) => { const m = p.map.find(x => t >= x.reel - 1e-6 && t < x.reel + x.len + 1e-6) || p.map[p.map.length - 1]; return +(m.raw + t - m.reel).toFixed(3); };

module.exports = { PY, available, read, reel, mapBack };
