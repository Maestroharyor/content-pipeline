#!/usr/bin/env node
/* Insert silent pauses into a project's recording (renderer/pauses.js has the why and the time maths).
     npm run pauses -- --project <slug> [--dry]
   From PROJECT.pauses = { from, out, at: [[seconds, length, fill?], …] } (recording time; fill = { audio, words }, files in
   the project: narration that plays from the gap's start instead of silence, words = a vo.json-shaped file whose times
   are seconds into the fill):
   1. the unpaused originals are kept once: vo-unpaused.json, vo-unpaused.wav (re-runs always start from them)
   2. <out>: the footage cut at each pause, the frame before the gap held for its length, the voice from vo-unpaused.wav
      with digital silence in the gap (the deck covers the frame there, so the hold is never seen)
   3. vo.wav and vo.json in paused time; point project.js → source at <out>
   The cue sheet's VO windows are re-timed to the new holds (pauses-applied.json keeps the list they were written for).
   Re-run `npm run timeline` and `npm run sfx` afterwards: every slide after a pause moves. A new `npm run denoise` writes an
   unpaused vo.wav, so run this again after it. */
const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');
const { loadProject } = require('../renderer/project');
const PZ = require('../renderer/pauses');
const { arollEncoder } = require('../renderer/video');

const a = process.argv.slice(2), val = k => { const i = a.indexOf(k); return i >= 0 ? a[i + 1] : undefined; };
const slug = val('--project') || process.env.VID_PROJECT;
if (!slug) throw new Error('usage: npm run pauses -- --project <slug> [--dry]');
const { dir, project: P } = loadProject(slug);

/* --suggest [--dwell 1.2]: every slide whose finished state stays on screen for less than `dwell` seconds before its push
   (docker-vs-kubernetes review 1: "all of the end animation frames … are all showing for just a frame") gets a hold in the
   silence before the next line. The end state counts from the last beat + .6 s (the element has landed) to the push (.4 s
   before the slide ends). Holds inside a face window are left out (a held face reads as a freeze; there the overlay owns
   the moment). Prints the PROJECT.pauses.at list in recording time: run it on the unpaused timeline. */
function quietest(wav, a, b) {
  const raw = execFileSync('ffmpeg', ['-v', 'error', '-ss', String(a), '-t', String(Math.max(.02, b - a)), '-i', wav, '-ac', '1', '-ar', '48000', '-f', 'f32le', '-'], { maxBuffer: 1 << 26 });
  const x = new Float32Array(raw.buffer, raw.byteOffset, raw.length / 4), win = 480;
  let best = 1e9, at = 0;
  for (let i = 0; i + win <= x.length; i += 48) { let s = 0; for (let j = 0; j < win; j++) s += x[i + j] * x[i + j]; const r = Math.sqrt(s / win); if (r < best) { best = r; at = i + win / 2; } }
  return { t: a + at / 48000, db: 20 * Math.log10(best + 1e-9) };
}
if (a.includes('--suggest')) {
  if (fs.existsSync(path.join(dir, 'vo-unpaused.json'))) console.warn('pauses --suggest: this timeline is already paused; times printed are paused time, map them back before adding');
  const T = JSON.parse(fs.readFileSync(path.join(dir, 'timeline.json'), 'utf8'));
  const W = JSON.parse(fs.readFileSync(path.join(dir, 'vo.json'), 'utf8')).words;
  const want = +(val('--dwell') || P.endHold || 1.0), settle = +(P.settle != null ? P.settle : .6), xf = (T.xf && T.xf.dur) || .4;
  const faces = (typeof P.reveals === 'function' ? P.reveals() : P.reveals || []).filter(r => !r.pip);   // splits too: a held frame freezes the face third
  const inFace = t => faces.some(r => t >= r.at - (r.in || 0) - 1e-3 && t < r.to + (r.out || 0) - 1e-3);   // ramps included: a held frame there freezes the face as it fades
  const out = [];
  T.slides.forEach((s, i) => {
    const nx = T.slides[i + 1]; if (!nx) return;
    const b = Object.values(s.beats || {}).map(x => x[0]), last = b.length ? Math.max(...b) : s.start;
    const dwell = s.end - xf - (last + Math.max(.4, settle));   // the same measure as timeline --check endHold (landed = beat + settle)
    if (dwell >= want) return;
    const prev = W.filter(w => w.s < s.end), lastW = prev[prev.length - 1], nextW = W.find(w => w.s >= s.end - 1e-3);
    if (!lastW || !nextW) return;
    let at = Math.round(Math.min((lastW.e + nextW.s) / 2, nextW.s - .12) * 1000) / 1000;
    if (inFace(at) || inFace(s.end - .05)) { console.log(`  ${s.id.padEnd(5)} dwell ${dwell.toFixed(2)}s  skipped: face window`); return; }
    /* the aligner can squeeze a word (docker-vs-kubernetes review 3: "3 AM." aligned 319.23-319.45, voiced to 319.85, so a
       hold placed "after" it split "A" and "M"): measure the 30 ms at the chosen point; voiced → take the quietest point
       in reach instead */
    if (at > lastW.e) {
      const here = quietest(path.join(dir, T.vo || 'vo.wav'), at - .015, at + .015);
      if (here.db > -42) { const q = quietest(path.join(dir, T.vo || 'vo.wav'), at - .4, at + .4); if (q.db <= -42) at = Math.round(q.t * 1000) / 1000; }
    }
    /* a tight join (the rough cut butted the two lines): the quietest 10 ms around it, if it is near the room floor */
    if (at <= lastW.e) {
      const q = quietest(path.join(dir, T.vo || 'vo.wav'), lastW.e - .08, Math.min(nextW.s + .06, s.end - .01));
      if (q.db > -40) { console.log(`  ${s.id.padEnd(5)} dwell ${dwell.toFixed(2)}s  skipped: no quiet point before "${nextW.w}" (${q.db.toFixed(1)} dB)`); return; }
      at = Math.round(q.t * 1000) / 1000;
    }
    const len = Math.ceil(Math.min(.7, want - dwell) * 20 - 1e-6) / 20;   // up, so the hold always clears the check   // review 2: "I didn't ask for pause everywhere"; ci-cd-pipeline preview 2: "the pauses durations need to be adjusted" (target .75 s, holds <= .7 s)
    out.push([at, Math.max(.2, len)]);
    console.log(`  ${s.id.padEnd(5)} dwell ${dwell.toFixed(2)}s  → hold ${Math.max(.2, len).toFixed(2)}s at ${at} (after "${lastW.w}")`);
  });
  console.log(`pauses --suggest: ${out.length} hold(s), +${out.reduce((n, g) => n + g[1], 0).toFixed(1)}s\n  at: ${JSON.stringify(out)}`);
  process.exit(0);
}
if (!P.pauses || !P.pauses.from || !P.pauses.out) throw new Error('project.js needs pauses: { from, out, at: [[seconds, length], …] }');
if (!fs.existsSync(path.join(dir, P.pauses.from))) {
  // tidy may clear the unpaused A-roll of a finished video; the paused one is then final and cannot be rebuilt
  console.error(`pauses: input ${P.pauses.from} was cleared by tidy; ${P.pauses.out} is final`);
  process.exit(1);
}
const gaps = PZ.normalise(P.pauses.at);
const at = f => path.join(dir, f);

const keep = (src, dst) => { if (!fs.existsSync(at(dst))) fs.copyFileSync(at(src), at(dst)); return at(dst); };
const voJson = keep('vo.json', 'vo-unpaused.json'), voWav = keep('vo.wav', 'vo-unpaused.wav');
const fps = P.fps || 60, frame = s => Math.round(s * fps) / fps;

const parts = PZ.pieces(gaps);
console.log(`pauses: ${gaps.length} gap(s), +${gaps.reduce((s, g) => s + g.dur, 0)}s`);
for (const p of parts) console.log(`  ${p.from.toFixed(3)} → ${p.to == null ? 'end' : p.to.toFixed(3)}${p.pad ? `  + ${p.pad}s held${p.fill ? ` (voice: ${p.fill.audio})` : ''}` : ''}`);
if (a.includes('--dry')) process.exit(0);

/* one input per piece (input seeking is frame-exact when the video is re-encoded), the voice likewise; a fill is one
   more input, appended after all the pieces */
const args = ['-hide_banner', '-loglevel', 'error', '-y'];
const fc = [], fills = [];
const MONO = 'aresample=48000,aformat=sample_fmts=fltp:channel_layouts=mono';
parts.forEach((p, i) => {
  const span = p.to == null ? [] : ['-to', String(frame(p.to))];
  args.push('-ss', String(frame(p.from)), ...span, '-i', path.join(dir, P.pauses.from));
  args.push('-ss', String(frame(p.from)), ...span, '-i', voWav);
  const v = 2 * i, s = 2 * i + 1;
  /* fill.hold 'bounce' (reverse-proxy review 3: a short beat added while the face is on screen, where a held frame reads
     as a freeze): the last pad/2 s before the gap play backwards, then forwards again, so the picture lands exactly
     on the frame it left and moves the whole time; the room tone under it does the same. Only for short pauses taken
     in a silence (the speaker is still between lines). */
  if (p.pad && p.fill && p.fill.hold === 'bounce') {
    const h = p.pad / 2, len = frame(p.to) - frame(p.from), t0 = (len - h).toFixed(4);
    fc.push(`[${v}:v]setpts=PTS-STARTPTS,split=3[vm${i}][vr${i}][vf${i}]`);
    fc.push(`[vr${i}]trim=start=${t0},setpts=PTS-STARTPTS,reverse[vrr${i}]`, `[vf${i}]trim=start=${t0},setpts=PTS-STARTPTS[vff${i}]`);
    fc.push(`[vm${i}][vrr${i}][vff${i}]concat=n=3:v=1:a=0[v${i}]`);
    fc.push(`[${s}:a]${MONO},asetpts=PTS-STARTPTS,asplit=3[am${i}][ar${i}][af${i}]`);
    fc.push(`[ar${i}]atrim=start=${t0},asetpts=PTS-STARTPTS,areverse[arr${i}]`, `[af${i}]atrim=start=${t0},asetpts=PTS-STARTPTS[aff${i}]`);
    fc.push(`[am${i}][arr${i}][aff${i}]concat=n=3:v=0:a=1[a${i}]`);
    return;
  }
  fc.push(`[${v}:v]setpts=PTS-STARTPTS${p.pad ? `,tpad=stop_mode=clone:stop_duration=${p.pad}` : ''}[v${i}]`);
  if (!p.fill) { fc.push(`[${s}:a]${MONO},asetpts=PTS-STARTPTS${p.pad ? `,apad=pad_dur=${p.pad}` : ''}[a${i}]`); return; }
  const f = 2 * parts.length + fills.length;
  fills.push(path.join(dir, p.fill.audio));
  fc.push(`[${s}:a]${MONO},asetpts=PTS-STARTPTS[av${i}]`);
  fc.push(`[${f}:a]${MONO},apad=whole_dur=${p.pad},atrim=0:${p.pad},asetpts=PTS-STARTPTS[af${i}]`);
  fc.push(`[av${i}][af${i}]concat=n=2:v=0:a=1[a${i}]`);
});
fills.forEach(f => args.push('-i', f));
fc.push(parts.map((_, i) => `[v${i}][a${i}]`).join('') + `concat=n=${parts.length}:v=1:a=1[v][a]`);
const out = path.join(dir, P.pauses.out), tmpWav = at('vo-paused.tmp.wav');
args.push('-filter_complex', fc.join(';'), '-map', '[v]', '-map', '[a]',
  ...arollEncoder('40M', 16), '-pix_fmt', 'yuv420p', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-colorspace', 'bt709',
  '-c:a', 'aac', '-b:a', '320k', '-movflags', '+faststart', out);
execFileSync('ffmpeg', args, { stdio: 'inherit' });
execFileSync('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-y', '-i', out, '-vn', '-ac', '1', '-ar', '48000', tmpWav], { stdio: 'inherit' });
fs.renameSync(tmpWav, at('vo.wav'));
const fillWords = gaps.map(g => g.fill && g.fill.words ? JSON.parse(fs.readFileSync(at(g.fill.words), 'utf8')).words : []);
fs.writeFileSync(at('vo.json'), JSON.stringify(PZ.shiftVo(JSON.parse(fs.readFileSync(voJson, 'utf8')), gaps, fillWords)));
console.log(`pauses: → ${path.relative(process.cwd(), out)}, vo.wav, vo.json (point project.js → source at '${P.pauses.out}')`);
/* the cue sheet's VO windows follow the new holds (ci-cd-pipeline preview 2): pauses-applied.json remembers the list the
   cue sheet was last written for, so re-tuning holds never needs a hand remap; pinned (=) times move with it. Reveals and
   other times in project.js should be written in recording time and mapped there (shiftTime). */
{ const applied = at('pauses-applied.json'), cue = at('cue-sheet.md');
  const before = fs.existsSync(applied) ? PZ.normalise(JSON.parse(fs.readFileSync(applied, 'utf8'))) : [];
  if (fs.existsSync(cue) && JSON.stringify(before) !== JSON.stringify(gaps)) { fs.writeFileSync(cue, PZ.retimeCueSheet(fs.readFileSync(cue, 'utf8'), before, gaps)); console.log('pauses: cue-sheet.md VO windows re-timed to the new holds'); }
  fs.writeFileSync(applied, JSON.stringify(P.pauses.at)); }
