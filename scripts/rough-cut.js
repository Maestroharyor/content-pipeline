#!/usr/bin/env node
/* Rough cut of a raw (uncut) recording against its script: retakes, false starts, stutters and long pauses out.
     npm run rough-cut -- --project <slug> --raw <file> [--script <file> | --no-script]   islands + match, then stop for review
     npm run rough-cut -- --project <slug> --stage review [--at m:ss] [--len 45]           after the take list: one stretch cut
                                                                                            three ways (house, tight, relaxed)
     npm run rough-cut -- --project <slug> --pace house|tight|relaxed|<scale> [--note "a bit faster"]   his pick
     npm run rough-cut -- --project <slug> --stage cut [--audio-only] [--dry]              after the take list is approved (--dry: plan and
                                                                                            check only, nothing written)
                                                                                            (takes out repeats inside the kept takes first,
                                                                                            ends with the verify; --no-verify skips it)
     npm run rough-cut -- --project <slug> --stage verify                                  every cut segment transcribed alone, joins read
     npm run rough-cut -- --project <slug> --approve                                       he approved the cut: delete its review clips
     options: --stage islands|match|cut · --model medium.en · --force (redo a stage whose output exists)
   Writes projects/<slug>/source/:
     islands.json  speech islands of the raw (silencedetect -38 dB / 0.18 s), each with its words (one whisper pass over the
                   raw; islands whisper was unsure of re-transcribed alone)
     edit.json     the cut: raw file, kept islands, `pace` (house | tight | relaxed: his pause spread, measured on his
                   edits, assets/pace/house.json) and `kinds` (each join: mid-sentence, sentence or section, from the
                   script); editable by hand; `match` never overwrites it without --force. Old edit.json files without
                   `pace` keep their fixed caps (maxGap/minJoin/maxJoin/sectionGap)
     takes.md      the approval sheet: every script line, the take kept, the takes dropped and why, flags, missing lines
     edl.json      (cut) raw → cut time map
   and, on `cut`, ../aroll.mp4 (picture + voice; frame-exact, hevc_videotoolbox on macOS) and ../vo.wav (48 kHz mono).
   House rule: raw footage is never cut before the user has approved takes.md (skills/new-video Step 1a).
   The logic lives in renderer/roughcut.js; the cut is the engine of projects/reverse-proxy-lb-gateway/source/edit.js. */
const fs = require('fs');
const path = require('path');
const { execFileSync, spawnSync } = require('child_process');
const { loadProject, ROOT } = require('../renderer/project');
const T = require('../renderer/transcribe');
const RC = require('../renderer/roughcut');
const PACE = require('../renderer/pace');
const { arollEncoder } = require('../renderer/video');
const HOUSE = PACE.loadHouse();

const a = process.argv.slice(2), val = k => { const i = a.indexOf(k); return i >= 0 ? a[i + 1] : undefined; }, has = k => a.includes(k);
const slug = val('--project') || process.env.VID_PROJECT;
if (!slug) throw new Error('usage: npm run rough-cut -- --project <slug> --raw <file> [--script <file> | --no-script] [--stage islands|match|cut]');
const { dir } = loadProject(slug);
const src = path.join(dir, 'source'), work = path.join(dir, 'frames', 'roughcut');
fs.mkdirSync(src, { recursive: true }); fs.mkdirSync(work, { recursive: true });
const F = { islands: path.join(src, 'islands.json'), edit: path.join(src, 'edit.json'), takes: path.join(src, 'takes.md'), edl: path.join(src, 'edl.json') };
const stage = val('--stage'), force = has('--force'), model = val('--model') || 'medium.en';
const untilde = p => p && p.replace(/^~(?=\/)/, process.env.HOME);
const read = f => JSON.parse(fs.readFileSync(f, 'utf8'));
const r3 = x => +x.toFixed(3);
const log = (...m) => console.log(...m);

// ---------- islands ----------
function islands(raw) {
  if (fs.existsSync(F.islands) && !force) { log(`islands: ${path.relative(dir, F.islands)} exists (--force to redo)`); return read(F.islands); }
  const wav = T.toWav16k(raw, path.join(work, 'raw16.wav'));
  const dur = T.audioDuration(wav);
  // speech = everything that is not silence (-38 dB for 0.18 s, the threshold both hand cuts used)
  const sd = spawnSync('ffmpeg', ['-hide_banner', '-i', wav, '-af', 'silencedetect=noise=-38dB:d=0.18', '-f', 'null', '-']).stderr.toString();
  const sil = []; let s0 = null;
  for (const l of sd.split('\n')) {
    const m1 = /silence_start: ([\d.]+)/.exec(l), m2 = /silence_end: ([\d.]+)/.exec(l);
    if (m1) s0 = +m1[1];
    if (m2 && s0 != null) { sil.push([s0, +m2[1]]); s0 = null; }
  }
  if (s0 != null) sil.push([s0, dur]);
  const I = []; let t = 0;
  for (const [x, y] of sil) { if (x - t >= 0.12) I.push({ a: r3(t), b: r3(x) }); t = y; }
  if (dur - t >= 0.12) I.push({ a: r3(t), b: r3(dur) });
  log(`islands: ${I.length} speech islands in ${dur.toFixed(1)} s of raw`);
  // one whisper pass over the raw (reused when it is newer than the wav), each word given to the island it overlaps most
  const mf = T.ensureModel(model, { log });
  const rawJson = path.join(work, 'raw.json');
  const fresh = fs.existsSync(rawJson) && fs.statSync(rawJson).mtimeMs > fs.statSync(wav).mtimeMs;
  if (!fresh) log(`whisper ${model} over the raw (word timings) …`);
  const vo = T.normalizeWhisper(fresh ? read(rawJson) : T.runWhisper({ model: mf, wav, outBase: path.join(work, 'raw') }), { duration: dur });
  I.forEach((o, k) => { o.i = k; });
  RC.assignWords(I, vo.words);
  // every island transcribed alone (localhost, 34 min: the full pass smears word times over pauses, drops repeated
  // readings, i.e. the retakes, and gave typing noise the words around it); an island that comes back empty has no speech
  const doubt = I;
  log(`transcribing ${doubt.length} island(s) one by one (whisper drops repeats in one long pass) …`);
  doubt.forEach(o => {
    const f = path.join(work, `isl-${o.i}.wav`);
    execFileSync('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-y', '-ss', String(Math.max(0, o.a - 0.15)), '-to', String(o.b + 0.15), '-i', wav, '-c:a', 'pcm_s16le', f]);
    const v = T.normalizeWhisper(T.runWhisper({ model: mf, wav: f, outBase: f.replace(/\.wav$/, '') }));
    o.words = v.words.map(w => ({ w: w.w, s: r3(w.s + Math.max(0, o.a - 0.15)), e: r3(w.e + Math.max(0, o.a - 0.15)), p: w.p }));
    fs.rmSync(f, { force: true }); fs.rmSync(f.replace(/\.wav$/, '.json'), { force: true });
  });
  I.forEach(o => { o.text = o.words.map(w => w.w).join(' ').trim(); });
  fs.writeFileSync(F.islands, '[\n' + I.map(o => JSON.stringify({ i: o.i, a: o.a, b: o.b, text: o.text, words: o.words })).join(',\n') + '\n]\n');
  log(`→ ${path.relative(dir, F.islands)}`);
  return I;
}

// ---------- voicing ----------
/* where his voice really starts and stops inside each island (renderer/pace.js voicedSpans on a 10 ms dB envelope), and
   what each pause inside an island is (sentence when the word before it ends a sentence in whisper's text, which is
   reliable inside one continuous take). Added to islands.json once; island numbers never change. */
let DB = null;
function envelope(raw) {
  if (DB) return DB;
  const wav = path.join(work, 'raw16.wav');
  if (!fs.existsSync(wav)) T.toWav16k(raw, wav);
  const pcm = execFileSync('ffmpeg', ['-v', 'error', '-i', wav, '-ac', '1', '-ar', '16000', '-f', 'f32le', '-'], { maxBuffer: 2 * 1024 ** 3 });
  const x = new Float32Array(pcm.buffer, pcm.byteOffset, pcm.length / 4);
  const n = 160; DB = new Float32Array(Math.floor(x.length / n));
  for (let f = 0; f < DB.length; f++) { let e = 0; for (let j = f * n; j < f * n + n; j++) e += x[j] * x[j]; DB[f] = 10 * Math.log10(e / n + 1e-12); }
  return DB;
}
function voicing(I, raw) {
  if (I.length && I.every(o => o.v)) return I;
  const db = envelope(raw);
  for (const o of I) {
    o.v = PACE.voicedSpans(db, 0.01, o.a, o.b, HOUSE.voicing);
    o.vk = o.v.slice(0, -1).map(([, b]) => {
      const before = (o.words || []).filter(w => w.e <= b + 0.12).pop();
      return before && /[.?!]["')]?$/.test(before.w.trim()) ? 'sentence' : 'mid';
    });
  }
  fs.writeFileSync(F.islands, '[\n' + I.map(o => JSON.stringify({ i: o.i, a: o.a, b: o.b, text: o.text, words: o.words, v: o.v, vk: o.vk })).join(',\n') + '\n]\n');
  const inner = I.reduce((m, o) => m + o.v.length - 1, 0);
  log(`voicing: voiced spans for ${I.length} islands (${inner} pause(s) inside islands found)`);
  return I;
}

// ---------- script ----------
function scriptText(file) {
  const f = untilde(file);
  if (!fs.existsSync(f)) throw new Error('script not found: ' + f);
  // teleprompter exports: rtf/docx/doc/odt to plain text with macOS textutil; txt/md read as they are
  if (/\.(rtf|rtfd|docx?|odt|html?)$/i.test(f)) {
    if (process.platform !== 'darwin') throw new Error('convert the script to .txt first (textutil is macOS only)');
    return execFileSync('textutil', ['-convert', 'txt', '-stdout', f]).toString();
  }
  return fs.readFileSync(f, 'utf8');
}

// ---------- match ----------
function match(I, raw) {
  if (fs.existsSync(F.edit) && !force) throw new Error(`${path.relative(dir, F.edit)} exists and may hold your approved edits; --force to rebuild it from the script`);
  const sfile = val('--script');
  if (!sfile && !has('--no-script')) throw new Error('pass --script <file> or --no-script');
  const script = sfile ? RC.parseScript(scriptText(sfile)) : null;
  if (sfile) fs.copyFileSync(untilde(sfile), path.join(src, 'script' + path.extname(sfile)));
  // the verbatim reading is the primary one: takes are matched and judged on what was SAID (whisper tidies a fluffed take
  // into clean text); whisper's text is the fallback and the readable copy in takes.md
  // read with or without a script: the cut stage and takes.md work from it either way
  const VW = verbatimOf(I, { raw });
  const { takes, missing } = RC.chooseTakes(I, script, VW ? { heard: VW } : {});
  dropRestarts(I, takes, script);
  const fps = probeFps(raw) || 60;
  const E = Object.assign({ raw, fps, script: sfile ? 'source/script' + path.extname(sfile) : null,
    why: 'Generated by npm run rough-cut: last complete take of each line; retakes, false starts and cut-off takes out. Edit keep/trim after review.',
    keep: takes.filter(t => t.keep).map(t => t.i), trim: {}, sections: RC.sectionStarts(takes, script),
    pace: 'house', kinds: RC.joinKinds(takes, script), fade: 0.008 });
  // speech errors left in kept takes (no clean take of the line): verify refuses the cut until each is retaken, swapped
  // for another take in keep, or heard and cleared in errorsOk
  const errs = takes.filter(t => t.keep && t.slip);
  if (errs.length) { E.errors = Object.fromEntries(errs.map(t => [t.i, t.err.filter(e => e.kind !== 'repeat').map(RC.errText)])); E.errorsOk = []; }
  // number lists on one line, so `keep` reads and edits by hand
  fs.writeFileSync(F.edit, JSON.stringify(E, null, 1).replace(/\[\s+([\d.,\s]+?)\s+\]/g, (m, x) => '[' + x.replace(/\s+/g, ' ') + ']') + '\n');
  fs.writeFileSync(F.takes, takesSheet(I, takes, missing, script, E));
  const plan = RC.planCut(I, E, HOUSE);
  const rawLen = I.length ? I[I.length - 1].b : 0;
  log(`match: ${E.keep.length} of ${I.length} islands kept, ${takes.filter(t => t.flag).length} flagged, ${missing.length} script line(s) missing`);
  if (VW) log(`  verbatim: ${takes.filter(t => /speech error in retake/.test(t.reason)).length} fluffed retake(s) lost to a clean take, ${errs.length} kept take(s) with a speech error, ${takes.filter(t => t.keep && /reworded/.test(t.flag || '')).length} reworded`);
  log(`  cut length ≈ ${fmt(plan.length)} (raw ${fmt(rawLen)})`);
  log(`→ ${path.relative(dir, F.edit)}, ${path.relative(dir, F.takes)}`);
  log(`Review takes.md (edit keep/trim in edit.json to override), then: npm run rough-cut -- --project ${slug} --stage cut${hasVideo(raw) ? '' : ' --audio-only'}`);
}
const fmt = s => `${Math.floor(s / 60)}:${(s % 60).toFixed(1).padStart(4, '0')}`;

/* false starts the take match keeps (renderer/roughcut.js restarts): no speech, the same opening said again (by ear: the
   echo of the island's first 1.2 s at the start of the next, scripts/echo.py in the align venv), or the same words.
   Repeated until nothing changes, since dropping one makes new neighbours. Marks the takes dropped with their reason. */
function dropRestarts(I, takes, script) {
  const by = new Map(takes.map(t => [t.i, t])), scriptWords = script ? script.lines.flatMap(l => l.words) : null;
  const py = path.join(ROOT, 'assets', '.cache', 'align-venv', 'bin', 'python');
  const echoOf = keep => {
    if (!fs.existsSync(py)) return {};
    const pairs = keep.slice(0, -1).map((a, k) => [`${a}>${keep[k + 1]}`, I[a].a, I[a].b, I[keep[k + 1]].a, I[keep[k + 1]].b]);
    const pf = path.join(work, 'echo-pairs.json'); fs.writeFileSync(pf, JSON.stringify(pairs));
    const out = JSON.parse(execFileSync(py, ['-I', path.join(ROOT, 'scripts', 'echo.py'), path.join(work, 'raw16.wav'), pf], { maxBuffer: 1 << 26, stdio: ['ignore', 'pipe', 'ignore'] }).toString());
    return Object.fromEntries(out.filter(x => x[1] != null).map(x => [x[0], x[1]]));
  };
  if (!fs.existsSync(py)) log('restarts: no align venv, so the by-ear check is skipped (scripts/align.py explains the venv)');
  const R = HOUSE.restarts || {};
  for (let pass = 0; pass < 4; pass++) {
    const keep = takes.filter(t => t.keep).map(t => t.i);
    const found = RC.restarts(keep, i => I[i].text, { ...R, scriptWords, echo: echoOf(keep) });
    if (!found.length) break;
    found.forEach(r => { const t = by.get(r.i); t.keep = false; t.reason = r.why; t.dead = true; });
    log(`restarts: ${found.length} false start(s) out (${found.map(r => r.i).join(', ')})`);
  }
}

// ---------- repeats inside the kept takes ----------
/* What restarts() cannot see (localhost, his second review, 2026-11-22):
   1. a stretch said twice inside one island: "a tool / a tool that tries IPv6", 0.15 s apart. Whisper hears ONE "a tool"
      even on the island alone, so no text check finds it. Each kept island is split into chunks at its dips (below
      edge_db for chunk.gap s or more) and every chunk is compared by ear (scripts/echo.py) with the speech that follows
      it; a chunk that sounds again (echo < restarts.chunk) is taken out, dip to dip.
   2. the end of one take said again at the start of the next: "and one on 127.0.0. / 127.0.0.3". The words say so
      (RC.tailRepeats, the script consulted), the ear says where (echo.py locate: whisper put the address 0.35 s early),
      and the cut lands on the quietest 10 ms just before it.
   Both write edit.json (trim / cut, logged in `auto`), so the cut, the review and a re-run agree. */
function chunkSpans(db, a, b, gap, edge) {
  const out = []; let s = null, last = null;
  for (let f = Math.max(0, Math.floor(a * 100)); f <= Math.min(db.length - 1, Math.ceil(b * 100)); f++) {
    if (!(db[f] > edge)) continue;
    if (s == null) s = f; else if ((f - last) * 0.01 > gap) { out.push([s, last]); s = f; }
    last = f;
  }
  if (s != null) out.push([s, last]);
  return out.filter(([p, q]) => q - p >= 6).map(([p, q]) => [p / 100, (q + 1) / 100]);
}
function keptRanges(o, E) {
  const t = (E.trim || {})[o.i] || {};
  let R = [[t.a || o.a, t.b || o.b]];
  for (const [x, y] of (E.cut || {})[o.i] || []) R = R.flatMap(([p, q]) => (x > p && y < q ? [[p, x], [y, q]] : [[p, q]]));
  return R;
}
function echoPy(pairs, mode) {
  const py = path.join(ROOT, 'assets', '.cache', 'align-venv', 'bin', 'python');
  if (!fs.existsSync(py) || !pairs.length) return null;
  const pf = path.join(work, `echo-${mode || 'pairs'}.json`); fs.writeFileSync(pf, JSON.stringify(pairs));
  const out = JSON.parse(execFileSync(py, ['-I', path.join(ROOT, 'scripts', 'echo.py'), path.join(work, 'raw16.wav'), pf, ...(mode ? [mode] : [])], { maxBuffer: 1 << 26, stdio: ['ignore', 'pipe', 'ignore'] }).toString());
  return Object.fromEntries(out.filter(x => x[1] != null).map(x => [x[0], x.slice(1)]));
}
function fixRepeats(I, E, script) {
  const db = envelope(E.raw), V = HOUSE.voicing, R = HOUSE.restarts || {}, C = R.chunks || { gap: 0.08, sure: 2.15 };
  const r3 = x => +x.toFixed(3);
  // the earliest spot within 1 dB of the quietest: where words run together ("on one" never drops below -32 dB) the
  // level is flat and the quietest frame can sit on the next word's onset (563.97 still read "on one", 563.90 "on--")
  const quietest = (x, y) => { let lo = Infinity; for (let t = x; t <= y + 1e-9; t += 0.01) lo = Math.min(lo, db[Math.round(t * 100)]); for (let t = x; t <= y + 1e-9; t += 0.01) if (db[Math.round(t * 100)] <= lo + 1) return r3(t); return r3(x); };
  E.trim = E.trim || {}; E.cut = E.cut || {}; E.auto = E.auto || [];
  const by = new Map(I.map(o => [o.i, o])), done = [];
  // 1. chunks said twice
  const all = [];
  for (const i of E.keep) keptRanges(by.get(i), E).forEach(([p, q], ri, rs) => {
    const cs = chunkSpans(db, p, q, C.gap, V.edge_db);
    cs.forEach((c, k) => all.push({ i, a: c[0], b: c[1], first: ri === 0 && k === 0, lastC: ri === rs.length - 1 && k === cs.length - 1, alone: cs.length === 1 && rs.length === 1 }));
  });
  const pairs = [];
  for (let k = 0; k + 1 < all.length; k++) {
    const A = all[k], B = all[k + 1];
    if (A.alone || A.b - A.a > 2.5) continue;   // a whole take is restarts()' business
    // islands cleared by ear at the take review: a repeat the script itself makes ("a few hundred, times a few hundred,
    // times a few hundred"), or an echo match on words said once (database-indexes, 2026-11-23)
    if ((E.repeatsOk || []).includes(A.i)) continue;
    let b1 = B.b; for (let j = k + 2; j < all.length && all[j].i === B.i && all[j].a - B.a < 3; j++) b1 = all[j].b;
    pairs.push([String(k), A.a, A.b, B.a, b1]);
  }
  const echo = echoPy(pairs);
  if (!echo) log('repeats: no align venv, so the by-ear chunk check is skipped (scripts/align.py explains the venv)');
  for (const [k, [cost]] of Object.entries(echo || {})) {
    if (!(cost < C.sure)) continue;
    const n = +k, A = all[n], prev = all[n - 1], next = all[n + 1];
    const before = prev && prev.i === A.i ? r3((prev.b + A.a) / 2) : null, after = next && next.i === A.i ? r3((A.b + next.a) / 2) : null;
    if (A.first && after != null) E.trim[A.i] = { ...E.trim[A.i], a: after };
    else if (A.lastC && before != null) E.trim[A.i] = { ...E.trim[A.i], b: before };
    else if (before != null && after != null) E.cut[A.i] = [...(E.cut[A.i] || []), [before, after]];
    else continue;
    done.push({ i: A.i, what: `${fmt(A.a)}-${fmt(A.b)} out`, why: `said again right after it (echo ${cost})` });
  }
  // 2. the end of a take said again at the start of the next
  const wordsOf = i => { const o = by.get(i), rs = keptRanges(o, E); return (o.words || []).filter(w => { const m = (w.s + w.e) / 2; return rs.some(([p, q]) => m > p && m < q); }); };
  // repeatsOk clears this check too: "The admin. / Admin token" is a repeat the script makes (sql-injection-xss)
  const tails = RC.tailRepeats(E.keep, wordsOf, { scriptWords: script ? script.lines.flatMap(l => l.words) : null, ...(R.tails || {}) })
    .filter(t => !(E.repeatsOk || []).includes(t.i));
  const loc = echoPy(tails.map(t => { const w = wordsOf(t.i), v = wordsOf(t.next), rs = keptRanges(by.get(t.i), E), [, hi] = rs[rs.length - 1];
    return [String(t.i), Math.max(rs[rs.length - 1][0], w[t.from].s - 0.6), hi, by.get(t.next).v ? by.get(t.next).v[0][0] : by.get(t.next).a, v[t.n - 1].e]; }), 'locate') || {};
  for (const t of tails) {
    const w = wordsOf(t.i)[t.from], at = loc[String(t.i)] ? loc[String(t.i)][1] : w.s;
    E.trim[t.i] = { ...E.trim[t.i], b: quietest(at - 0.15, at - 0.03) };   // located at the onset: cut before it
    done.push({ i: t.i, what: `ends ${fmt(E.trim[t.i].b)}`, why: t.why });
  }
  if (!Object.keys(E.cut).length) delete E.cut;
  if (done.length) { E.auto.push(...done.map(d => ({ ...d, at: new Date().toISOString().slice(0, 10) }))); writeEdit(E); }
  log(done.length ? `repeats: ${done.length} taken out\n${done.map(d => `  ${d.i}: ${d.what} (${d.why})`).join('\n')}` : 'repeats: none left inside the kept takes');
  return done;
}

function takesSheet(I, takes, missing, script, E) {
  const by = new Map(takes.map(t => [t.i, t]));
  const tm = t => `${fmt(t.a)}-${fmt(t.b)}`;
  const esc = s => String(s || '').replace(/\|/g, '\\|');
  const out = [`# Take list: ${slug}`, '',
    `Raw: \`${E.raw}\` · ${I.length} speech islands · ${E.keep.length} kept · cut ≈ ${fmt(RC.planCut(I, E, HOUSE).length)}`, '',
    'Approve this list before the cut. To change it, edit `keep` (island numbers) or `trim` in `source/edit.json`, then run',
    `\`npm run rough-cut -- --project ${slug} --stage cut\`.`, '',
    'Takes are chosen on the verbatim reading (what was said, restarts and misreads included); the quoted text is whisper\'s, for reading.', ''];
  const flagged = takes.filter(t => t.flag && t.keep);
  if (flagged.length || missing.length) {
    out.push('## Needs your eye', '');
    flagged.forEach(t => out.push(`- **${t.i}** (${tm(t)}) ${t.flag}${t.alt != null ? `, alternative take ${t.alt}` : ''}: "${esc(t.text)}"${t.reason ? ` (${t.reason})` : ''}${t.heard && /speech error|check/.test(t.flag) ? `<br>  heard verbatim: "${esc(t.heard)}"` : ''}`));
    if (script) missing.forEach(id => out.push(`- **missing** line ${id}: "${esc(script.lines[id - 1].text)}" (no take found)`));
    out.push('');
  }
  if (script) {
    out.push('## By script line', '', '| Line | Script | Kept | Dropped |', '|---|---|---|---|');
    script.lines.forEach(l => {
      const k = takes.filter(t => t.keep && t.lines.includes(l.id)), d = takes.filter(t => !t.keep && t.lines.includes(l.id));
      if (!k.length && !d.length && l.optional) return;
      out.push(`| ${l.id}${l.optional ? ' (opt)' : ''} | ${esc(l.text)} | ${k.map(t => `${t.i} ${tm(t)}${t.flag ? ` **${t.flag}**` : ''}`).join('<br>') || '—'} | ${d.map(t => `${t.i}: ${esc(t.reason)}`).join('<br>')} |`);
    });
    const ad = takes.filter(t => t.flag === 'ad-lib');
    if (ad.length) { out.push('', '## Off-script (ad-libs)', ''); ad.forEach(t => out.push(`- ${t.i} (${tm(t)}) ${t.keep ? 'kept' : 'dropped'}: "${esc(t.text)}"`)); }
  } else {
    out.push('## Islands (no script)', '', '| Island | Time | Words | Kept | Why |', '|---|---|---|---|---|');
    takes.forEach(t => out.push(`| ${t.i} | ${tm(t)} | ${esc(t.text)} | ${t.keep ? 'yes' : 'no'}${t.flag ? ` **${t.flag}**` : ''} | ${esc(t.reason)} |`));
  }
  return out.join('\n') + '\n';
}

// ---------- cut ----------
function probeFps(f) {
  try { const r = execFileSync('ffprobe', ['-v', 'error', '-select_streams', 'v', '-show_entries', 'stream=r_frame_rate', '-of', 'csv=p=0', f]).toString().trim(); if (!r) return null; const [n, d] = r.split('/').map(Number); return Math.round(n / (d || 1)); } catch { return null; }
}
const hasVideo = f => !!probeFps(f);

/* 16-bit mono wav from float samples */
function writeWav(file, f32, SR) {
  const n = f32.length, out = new Int16Array(n);
  for (let j = 0; j < n; j++) out[j] = Math.max(-32768, Math.min(32767, Math.round(f32[j] * 32767)));
  const hdr = Buffer.alloc(44);
  hdr.write('RIFF', 0); hdr.writeUInt32LE(36 + n * 2, 4); hdr.write('WAVE', 8); hdr.write('fmt ', 12); hdr.writeUInt32LE(16, 16); hdr.writeUInt16LE(1, 20); hdr.writeUInt16LE(1, 22);
  hdr.writeUInt32LE(SR, 24); hdr.writeUInt32LE(SR * 2, 28); hdr.writeUInt16LE(2, 32); hdr.writeUInt16LE(16, 34); hdr.write('data', 36); hdr.writeUInt32LE(n * 2, 40);
  fs.writeFileSync(file, Buffer.concat([hdr, Buffer.from(out.buffer)]));
}

/* The cut, then the cut heard back: the voice is written, read verbatim, and every run said twice and every dead-air join
   it hears is fixed in source/edit.json and the voice cut again (up to three passes), all before the picture is encoded.
   "The pipeline should fix repeats without me even checking it or flagging it" (why-developers-make-content, 2026-12-12:
   seven repeats and four long pauses heard in a cut that verified clean). */
function cut() {
  for (let pass = 1; ; pass++) {
    const r = cutVoice();
    if (!r) return;
    const fixed = pass <= 3 && r.VW ? heardBack(r) : 0;
    if (fixed) { log(`heard back (pass ${pass}): ${fixed} fix(es) written to source/edit.json, cutting again …`); continue; }
    if (r.audioOnly) { log('audio only: no picture cut'); return; }
    cutPicture(r);
    return;
  }
}
function cutVoice() {
  const E = read(F.edit);
  const I = E.pace ? voicing(read(F.islands), E.raw) : read(F.islands);   // the paced plan needs voiced spans
  const audioOnly = has('--audio-only') || !hasVideo(E.raw);
  // the verbatim words (renderer/disfluency.js): voice edges on words, runs said twice out, no edge inside a word
  const VW = E.pace ? verbatimOf(I, E) : null;
  if (VW && E.voiceOnWords !== false) tightenVoice(I, VW, E);   // voiceOnWords: false keeps a reviewed cut's pauses
  if (E.pace) fixRepeats(I, E, scriptOf(E));
  if (VW) verbatimRepeats(I, E, scriptOf(E), VW);
  // E as written stays in source/edit.json; the plan reads P, whose hand edges hug the words (below)
  const P = VW ? hugEdges(I, E, VW) : E;
  if (E.pace) {
    // joins on a script comma get a comma pause, not a run-on (RC.commaJoins); hand kinds and joins still win
    const commas = RC.commaJoins(I, P.keep, scriptOf(P)).filter(i => !(P.kinds || {})[i] || P.kinds[i] === 'mid');
    P.kinds = { ...(P.kinds || {}), ...Object.fromEntries(commas.map(i => [i, 'comma'])) };
    if (commas.length) log(`joins: ${commas.length} on a script comma get a comma pause (${commas.join(', ')})`);
  }
  let plan = RC.planCut(I, P, HOUSE);
  if (E.pace) {
    log('matching each cut to his holds (frames either side of every cut) …');
    plan = matched(plan, P);
    if (plan.moved.length) log(`  ${plan.moved.length} cuts moved onto his holds · frame jump median ${median(plan.moved.map(m => m.before))} → ${median(plan.moved.map(m => m.after))}`);
  }
  if (E.pace) {
    const g = guardEdges(plan, P, VW); plan = g.plan;
    log(g.fixed.length ? `edges: ${g.fixed.length} moved out of the voice (${g.fixed.map(x => `${x.i} ${x.edge}`).join(', ')})` : 'edges: none inside the voice');
    if (g.inside.length) throw new Error(`edges: a trim cuts into his voice: ${g.inside.map(x => `${x.i} ${x.edge} at ${fmt(x.at)}`).join(', ')}. Move it to a dip (or drop it) in source/edit.json`);
    // a dip between two words that run together passes the level check above; the words themselves say where they are
    // ("spun" starts 763.48: a trim at 763.56 sat in a 60 ms dip inside its "s", networking-one-tap 2026-12-05)
    // an edge within 30 ms of a word's spike edge is margin (a plosive's closure, a release): logged, not refused
    const near = VW ? clipGuard(plan, VW) : [], clipped = near.filter(x => x.t > x.ws + 0.03 && x.t < x.we - 0.03 && !(E.trim && E.trim[x.i] && E.trim[x.i].exact) && !exactCut(P, x.i, x.t, x.side));   // exact: checked by ear, the CTC word spans two real words
    if (near.length > clipped.length) log(`verbatim: ${near.length - clipped.length} edge(s) within 30 ms of a word (${near.filter(x => !clipped.includes(x)).map(x => `${x.i} ${x.side} "${x.word}"`).join(', ')}): listen at the join`);
    if (clipped.length) throw new Error(`verbatim: an edge cuts into a word: ${clipped.map(x => `${x.i} ${x.side} at ${x.t.toFixed(2)} inside "${x.word}" (${x.ws.toFixed(2)}-${x.we.toFixed(2)})`).join(', ')}. Move it before the word's onset or after its end in source/edit.json`);
  }
  const { segs, edl, length } = plan;
  if (has('--dry')) { log(`dry run: ${segs.length} segments, ${fmt(length)}; nothing written`); return null; }
  fs.writeFileSync(F.edl, JSON.stringify(edl).replace(/},/g, '},\n'));
  // the voice: decoded once at 48 kHz mono and spliced in memory, a 30 ms room-tone crossfade at every join (48000 / 60 = 800 samples a frame, so
  // frame-snapped edges are whole samples and the voice matches the picture to the sample)
  const SR = 48000;
  // 48 kHz float mono is ~11.5 MB a minute: a 2 GB buffer holds ~3 h of raw
  const pcm = execFileSync('ffmpeg', ['-v', 'error', '-i', E.raw, '-vn', '-ac', '1', '-ar', String(SR), '-f', 'f32le', '-'], { maxBuffer: 2 * 1024 ** 3 });
  const s = new Float32Array(pcm.buffer, pcm.byteOffset, pcm.length / 4);
  const gainOf = i => { const r = (E.gain || []).find(r => i >= r.from && i <= r.to); return r ? Math.pow(10, r.db / 20) : 1; };
  const vo = path.join(dir, 'vo.wav');
  writeWav(vo, RC.spliceVoice(s, segs, SR, { xfade: E.pace ? (E.xfade ?? HOUSE.xfade ?? 0.03) : 0, edgeFade: E.fade || 0.008, gainOf }), SR);
  log(`voice → ${path.relative(dir, vo)} (${fmt(length)})`);
  // denoise starts every run from vo-original.* when one exists: after a recut that copy is the previous cut's voice, and
  // levelling it put the old cut back under the new picture (laravel-rust-go 2026-12-14, 0.2 s out from 3:04 on)
  for (const f of fs.readdirSync(dir).filter(f => /^vo-original\./.test(f))) { fs.rmSync(path.join(dir, f)); log(`voice: removed ${f} (the previous cut's; denoise keeps this one next)`); }
  return { E, I, VW, plan, segs, edl, length, audioOnly };
}
function cutPicture({ E, I, segs, edl, length }) {
  // the picture: spans merged where they abut, encoded in chunks of up to 40 (a new one at every jump back in the raw) from an accurate seek, frame counts verified
  const spans = [];
  for (const g of segs) { const l = spans[spans.length - 1]; if (l && Math.abs(l.e - g.s) < 1e-6) l.e = g.e; else spans.push({ s: g.s, e: g.e }); }
  const fr = x => Math.round(x * E.fps) / E.fps, h = 0.5 / E.fps, parts = [];
  const venc = arollEncoder('40M', 16);
  const chunks = RC.pictureChunks(spans, 40);
  for (let c = 0; c < chunks.length; c++) {
    const chunk = chunks[c], ss = Math.max(0, fr(chunk[0].s - 1));
    const sel = chunk.map(g => `between(t,${(g.s - ss - h).toFixed(4)},${(g.e - ss - h).toFixed(4)})`).join('+');
    const part = path.join(work, `part${String(c).padStart(3, '0')}.mp4`);
    const encode = () => {
      execFileSync('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-y', '-ss', ss.toFixed(4), '-t', (chunk[chunk.length - 1].e - ss + 0.5).toFixed(4), '-i', E.raw, '-an',
        // fps= first: a 29.97 fps camera (30000/1001) probes as 30, and selecting its own frames by time comes out a frame
        // short every ~33 s and drifts off vo.wav (vertical-vs-horizontal-scaling, 2026-12-15); on an exact-rate source it is a no-op
        '-vf', `fps=${E.fps},select='${sel}',setpts=N/FRAME_RATE/TB`, '-r', String(E.fps), ...venc, '-g', String(E.fps), '-pix_fmt', 'yuv420p',
        '-color_primaries', 'bt709', '-color_trc', 'bt709', '-colorspace', 'bt709', part], { stdio: 'inherit' });
      return +execFileSync('ffprobe', ['-v', 'error', '-count_packets', '-select_streams', 'v', '-show_entries', 'stream=nb_read_packets', '-of', 'csv=p=0', part]).toString().trim();
    };
    const want = chunk.reduce((m, g) => m + Math.round((g.e - g.s) * E.fps), 0);
    let got = encode();
    // the hardware encoder now and then drops a handful of frames on a long chunk (system-design-one-click 2026-12-13: 12 of
    // 5737, the same chunk encoded alone came out whole), so a short chunk is encoded once more before the cut is refused
    if (got !== want) { log(`  picture ${c + 1}/${chunks.length}: ${got} frames, expected ${want}; encoding it again`); got = encode(); }
    if (got !== want) throw new Error(`picture chunk ${c}: ${got} frames, expected ${want}`);
    parts.push(part);
    log(`  picture ${c + 1}/${chunks.length} ok (${got} frames)`);
  }
  const list = path.join(work, 'parts.txt'), vo = path.join(dir, 'vo.wav');
  fs.writeFileSync(list, parts.map(p => `file '${p}'`).join('\n'));
  execFileSync('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-y', '-f', 'concat', '-safe', '0', '-i', list, '-i', vo, '-map', '0:v', '-map', '1:a',
    '-c:v', 'copy', '-c:a', 'aac', '-b:a', '256k', '-movflags', '+faststart', path.join(dir, 'aroll.mp4')], { stdio: 'inherit' });
  parts.forEach(p => fs.rmSync(p, { force: true }));
  const rawLen = I[I.length - 1].b;
  log(`${segs.length} segments, ${fmt(length)} (raw ${fmt(rawLen)}, ${fmt(rawLen - length)} removed) → aroll.mp4, vo.wav, source/edl.json`);
  if (!has('--no-verify')) verifyCut(E, edl);
}
const scriptOf = E => (E.script && fs.existsSync(path.join(dir, E.script)) ? RC.parseScript(scriptText(path.join(dir, E.script))) : null);

// ---------- verbatim ----------
/* Whisper tidies speech: it writes "so no, so nobody" as "so nobody", so every check that reads its text misses a restart,
   and its word times drift up to 0.6 s (networking-one-tap, 2026-12-05: ~20 repeats, a clipped word and four
   breath-padded pauses heard by ear, none flagged). scripts/verbatim.py reads each island with a CTC acoustic model that
   prints what was said, 20 ms word times; renderer/disfluency.js does the reading. npm run cut-eval replays his notes. */
const VB = require('../renderer/verbatim');
const DIS = require('../renderer/disfluency');
const VCFG = { ...DIS.DEFAULTS, ...(HOUSE.verbatim || {}) };
F.verbatim = path.join(src, 'verbatim.json');

/* The verbatim words of every island, read once per raw and cached in source/verbatim.json (raw seconds). Map i → words
   inside the island, or null without the align venv (then the checks are skipped, and the log says so). */
function verbatimOf(I, E) {
  if (!VB.available()) { log('verbatim: no align venv, so the verbatim checks are skipped (renderer/verbatim.js has the install line)'); return null; }
  const c = fs.existsSync(F.verbatim) ? read(F.verbatim) : null;
  const cache = c && c.raw === E.raw ? c.words : {};
  const missing = I.filter(o => !cache[o.i]);
  if (missing.length) {
    log(`verbatim: reading ${missing.length} island(s) …`);
    envelope(E.raw);   // writes raw16.wav
    const got = VB.read(path.join(work, 'raw16.wav'), missing.map(o => [String(o.i), Math.max(0, o.a - 0.15), o.b + 0.15]), work);
    for (const o of missing) cache[o.i] = (got[String(o.i)] || []).map(w => [w.w, w.s, w.e]);
    fs.writeFileSync(F.verbatim, '{"raw": ' + JSON.stringify(E.raw) + ', "words": {\n' + Object.entries(cache).map(([i, ws]) => `"${i}": ${JSON.stringify(ws)}`).join(',\n') + '\n}}\n');
  }
  // read with 0.15 s either side: keep the words whose middle is inside this island
  return new Map(I.map(o => [o.i, (cache[o.i] || []).map(([w, s, e]) => ({ w, s, e })).filter(w => (w.s + w.e) / 2 > o.a - 0.05 && (w.s + w.e) / 2 < o.b + 0.05)]));
}

/* Voice edges on the words: a voiced span with no word in it is a breath or a click and goes; a span's ends come in to its
   first word's onset (- voiceLead) and last word's release (+ voiceTail). A breath against a word no longer pads the pause
   planned there (his review 2 asked to shorten four pauses: each was a breath at the join). In memory only. */
function tightenVoice(I, VW, E = {}) {
  let dropped = 0, clamped = 0, holds = 0;
  for (const o of I) {
    const ws = VW.get(o.i) || [];
    if (!ws.length || !o.v) continue;
    const keepIdx = [], nv = [];
    o.v.forEach(([a, b], k) => {
      const inside = ws.filter(w => (w.s + w.e) / 2 > a - 0.02 && (w.s + w.e) / 2 < b + 0.02);
      if (!inside.length) { dropped++; return; }
      // the plan's voice edge (planLead/planTail) sits closer to the word than the guard's (voiceLead/voiceTail): pauses are
      // planned word edge to word edge as his edits were measured; the guard still lets an edge reach out through a release
      // an exact hand trim was set by ear: the CTC reading can miss a soft onset (the "W" of "WSL" read from its "s",
      // why-learn-linux review 1), so the clamp never pulls a span edge past it
      const t = (E.trim || {})[o.i] || {};
      let a2 = Math.max(a, inside[0].s - VCFG.planLead), b2 = Math.min(b, inside[inside.length - 1].e + VCFG.planTail);
      if (t.exact && t.a != null && k === 0 && t.a < a2) a2 = Math.max(a, t.a);
      if (t.exact && t.b != null && k === o.v.length - 1 && t.b > b2) b2 = Math.min(b, t.b);
      if (a2 > a + 0.01 || b2 < b - 0.01) clamped++;
      keepIdx.push(k); nv.push([r3(a2), r3(b2)]);
    });
    if (!nv.length) continue;   // no word heard in any span: leave the island as the level saw it
    // the pause after a kept span takes the kind of the last pause before the next kept span
    const vk = keepIdx.slice(0, -1).map((k, m) => (o.vk || [])[keepIdx[m + 1] - 1] || 'mid');
    // holds the level read as voice (room tone near -40 dB) become pauses the plan paces (DIS.holdSplits)
    const h = DIS.holdSplits(nv, vk, ws, VCFG);
    holds += h.split; o.v = h.v; o.vk = h.vk;
  }
  log(`verbatim: voice edges on the words (${clamped} span edge(s) brought in off a breath, ${dropped} breath-only span(s) out, ${holds} hold(s) inside a span paced as pauses)`);
}

/* Runs said twice in what the cut will play, read verbatim. Sure ones come out at the quietest point between the words
   around them (E.cut inside a range, E.trim at a range's edge, or the island out of keep when the run is all of it),
   logged in E.auto; doubtful ones are left for verify to list with their cut times. */
/* The quietest 10 ms point between x and y (raw seconds) on the level envelope. */
function dipper(raw) {
  const db = envelope(raw);
  return (x, y) => { if (y - x < 0.03) return r3((x + y) / 2); let lo = Infinity, at = x; for (let t = x; t <= y + 1e-9; t += 0.01) { const d = db[Math.round(t * 100)]; if (d < lo) { lo = d; at = t; } } return r3(at); };
}

/* The words the cut plays, in its order, on a clock where each kept range follows the last after 0.3 s (rs/re = raw
   seconds, i = island, ri = which kept range of it). */
function playedStream(I, E, VW) {
  const by = new Map(I.map(o => [o.i, o])), stream = [];
  let clock = 0;
  for (const i of E.keep) {
    if (!by.has(i)) continue;
    const rs = keptRanges(by.get(i), E);
    rs.forEach(([p, q], ri) => {
      const ws = (VW.get(i) || []).filter(w => (w.s + w.e) / 2 > p && (w.s + w.e) / 2 < q);
      if (!ws.length) return;
      const off = clock + 0.3 - ws[0].s;
      ws.forEach((w, k) => stream.push({ w: w.w, s: w.s + off, e: w.e + off, rs: w.s, re: w.e, i, ri, nr: rs.length, first: k === 0, last: k === ws.length - 1 }));
      clock = ws[ws.length - 1].e + off;
    });
  }
  return stream;
}

/* Take stream[ia..jb) out of the cut (a first attempt; stream[jb] opens the run said again). Per island it touches: all
   of its played words → out of keep; its last words → trim b at the dip before them; its first words → trim a at the
   dip after them; words inside → E.cut between the dips. Every edge is planned before any is written, and nothing is
   written when one cannot be placed (a word next to it sits across one of his cuts). Returns what it did, or null. */
function removeRun(E, stream, ia, jb, dip, S) {
  if (!(jb > ia) || jb > stream.length) return null;
  const A = stream.slice(ia, jb), ok = new Set(E.repeatsOk || []);
  const isl = [...new Set(A.map(w => w.i))];
  if (isl.some(i => ok.has(i))) return null;
  const plan = [];
  for (const i of isl) {
    let f = stream.findIndex(w => w.i === i), l = f; while (l + 1 < stream.length && stream[l + 1].i === i) l++;
    let a = Math.max(ia, f), b = Math.min(jb - 1, l);
    if (stream.slice(a, b + 1).some(w => w.i !== i)) return null;   // an island played twice (keep order) is left alone
    const prev = stream[a - 1], next = stream[b + 1];
    if (a === f && b === l) plan.push({ i, drop: true });
    else if (b === l) { if (prev.ri !== stream[a].ri) return null; plan.push({ i, b: dip(prev.re, stream[a].rs) }); }
    else if (a === f) { if (next.ri !== stream[b].ri) return null; plan.push({ i, a: dip(stream[b].re, next.rs) }); }
    else { if (prev.ri !== stream[a].ri || next.ri !== stream[b].ri) return null; plan.push({ i, cut: [dip(prev.re, stream[a].rs), dip(stream[b].re, next.rs)] }); }
  }
  // a part-cut take keeps its words when the stretch reads closer to the script with the first attempt than without it
  // (DIS scriptIndex keeps): a false repeat. Dropping a whole take (a
  // fluffed first attempt) still goes ahead: "writes and reads behave" (1537) out, "And on drop day, writes and reads
  // behave very differently" (1540) whole, not cut to "writes and reads" (system-design-one-click, 2026-12-13)
  const meant = S && S.keeps(stream.map(w => w.w), ia, jb);
  const kept = plan.filter(p => p.drop || !meant);
  if (!kept.length) return null;
  plan.length = 0; plan.push(...kept);
  E.trim = E.trim || {}; E.cut = E.cut || {};
  return plan.map(p => {
    if (p.drop) { E.keep = E.keep.filter(k => k !== p.i); return `${p.i}: out of the cut`; }
    if (p.b != null) { E.trim[p.i] = { ...E.trim[p.i], b: p.b }; return `${p.i}: ends ${fmt(p.b)}`; }
    if (p.a != null) { E.trim[p.i] = { ...E.trim[p.i], a: p.a }; return `${p.i}: starts ${fmt(p.a)}`; }
    E.cut[p.i] = [...(E.cut[p.i] || []), p.cut]; return `${p.i}: ${fmt(p.cut[0])}-${fmt(p.cut[1])} out`;
  }).join(', ');
}

/* Runs said twice, matched word by word (DIS.echoRuns: drifting CTC spellings, a first attempt that wanders off, a cut-off
   last word), taken out of the cut. stream = playedStream; returns [{ what, why }] and leaves E changed. */
function echoFixes(E, stream, S, dip) {
  const done = [];
  for (const r of DIS.echoRuns(stream, { ...VCFG, script: S }).filter(r => r.sure)) {
    const what = removeRun(E, stream, r.i, r.j, dip, S);
    if (what) done.push({ i: stream[r.i].i, what, why: `said again right after (${r.why}: "${r.text}")` });
  }
  return done;
}

/* Hand edges (trims and cuts) brought onto the words they keep: a trim end set after the voice's last word lets the
   silence before it play in full, because a hard edge gets no tail planning (why-developers-make-content: 168 ended
   0.36 s after "GitHub", heard as a long pause). Each end moves back to the quietest point within planTail of the last
   word it keeps, each start forward to the quietest point within planLead of the first. A copy of E: edit.json keeps
   his values. */
function hugEdges(I, E, VW) {
  const dip = dipper(E.raw), lastBefore = (i, t) => (VW.get(i) || []).filter(w => w.e <= t + 0.005).pop(), firstAfter = (i, t) => (VW.get(i) || []).find(w => w.s >= t - 0.005);
  const P = { ...E, trim: {}, cut: {} }, moved = [];
  const end = (i, t) => { const w = lastBefore(i, t); if (!w || t - w.e <= VCFG.planTail + 0.04) return t; const x = dip(w.e + 0.04, w.e + VCFG.planTail + 0.04); moved.push(`${i} end ${t.toFixed(2)}→${x.toFixed(2)}`); return x; };
  const start = (i, t) => { const w = firstAfter(i, t); if (!w || w.s - t <= VCFG.planLead + 0.04) return t; const x = dip(w.s - VCFG.planLead - 0.04, w.s - 0.04); moved.push(`${i} start ${t.toFixed(2)}→${x.toFixed(2)}`); return x; };
  // exact: true keeps a hand edge where he set it: the CTC reading can merge two words across it ("prompt saying" read as
  // one), and the hug then pulls the edge back onto the word before and clips the one it was set after (laravel-rust-go 46)
  for (const [i, t] of Object.entries(E.trim || {})) P.trim[i] = t.exact ? { ...t } : { ...t, ...(t.a != null ? { a: start(+i, t.a) } : {}), ...(t.b != null ? { b: end(+i, t.b) } : {}) };
  // a cut [x, y, "exact"] sits inside a word on purpose (a dropped sound: "wants" → "want", why-developers 404), so it
  // stays where he set it, and guardEdges and the clip guard leave its edges alone too (exactCut)
  for (const [i, cs] of Object.entries(E.cut || {})) P.cut[i] = cs.map(c => c[2] === 'exact' ? [...c] : [end(+i, c[0]), start(+i, c[1])]);
  log(moved.length ? `edges: ${moved.length} hand edge(s) brought onto the words (${moved.join(', ')})` : 'edges: every hand edge already on the words');
  return P;
}

function verbatimRepeats(I, E, script, VW) {
  const S = DIS.scriptIndex(DIS.scriptTokens(script)), dip = dipper(E.raw);
  E.trim = E.trim || {}; E.cut = E.cut || {}; E.auto = E.auto || [];
  const by = new Map(I.map(o => [o.i, o])), stream = playedStream(I, E, VW);
  const found = DIS.restarts(stream, { ...VCFG, script: S }), done = [];
  for (const r of found) {
    const A = stream.slice(r.i, r.j), B = stream[r.j], isl = A[0].i, o = by.get(isl);
    if (!r.sure || A.some(w => w.i !== isl || w.ri !== A[0].ri) || (E.repeatsOk || []).includes(isl)) continue;
    const before = stream[r.i - 1], last = A[A.length - 1];
    const sameRange = B.i === isl && B.ri === A[0].ri;
    const whole = !sameRange && last.last && A[0].first && A[0].nr === 1;
    if (!whole && S && S.keeps(stream.map(w => w.w), r.i, r.j)) continue;   // the script says it this way: a false repeat
    let what;
    if (sameRange && !A[0].first) { const x = dip(before.re, A[0].rs), y = dip(last.re, B.rs); E.cut[isl] = [...(E.cut[isl] || []), [x, y]]; what = `${fmt(x)}-${fmt(y)} out`; }
    else if (sameRange && A[0].ri === 0) { const y = dip(last.re, B.rs); E.trim[isl] = { ...E.trim[isl], a: y }; what = `starts ${fmt(y)}`; }
    else if (!sameRange && last.last && A[0].ri === A[0].nr - 1 && !A[0].first) { const x = dip(before.re, A[0].rs); E.trim[isl] = { ...E.trim[isl], b: x }; what = `ends ${fmt(x)}`; }
    else if (!sameRange && last.last && A[0].first && A[0].nr === 1) { E.keep = E.keep.filter(k => k !== isl); what = 'out of the cut'; }
    else continue;
    done.push({ i: isl, what, why: `said again right after (verbatim ${r.kind} ${r.sim}: "${r.text}")` });
  }
  // then run by run, on what is left
  done.push(...echoFixes(E, playedStream(I, E, VW), S, dip));
  if (!Object.keys(E.cut).length) delete E.cut;
  log(done.length ? `verbatim: ${done.length} run(s) said twice taken out\n${done.map(d => `  ${d.i}: ${d.what} (${d.why})`).join('\n')}` : 'verbatim: no run said twice in the kept takes');
  if (done.length) { E.auto.push(...done.map(d => ({ ...d, at: new Date().toISOString().slice(0, 10) }))); writeEdit(E); }
}

/* Hard edges (a trim or a cut, where the plan cannot reach out to silence) that sit inside a verbatim word. */
function clipGuard(plan, VW) {
  const out = [];
  for (const g of plan.segs) {
    const edges = [];
    if (g.prev != null && g.s - g.prev < 0.03) edges.push({ t: g.s, side: 'start', i: g.i });
    if (g.next != null && g.next - g.e < 0.03) edges.push({ t: g.e, side: 'end', i: g.i });
    out.push(...DIS.clippedEdges(edges, VW.get(g.i) || [], VCFG));
  }
  return out;
}

/* The cut's voice (vo.wav) read verbatim, cached against the file's mtime: the heard-back pass and verify read the same cut. */
function cutWords(edl) {
  const vo = path.join(dir, 'vo.wav'), cf = path.join(work, 'cut-verbatim.json'), mt = fs.statSync(vo).mtimeMs;
  const c = fs.existsSync(cf) ? JSON.parse(fs.readFileSync(cf, 'utf8')) : null;
  if (c && c.mtime === mt) return c.words;
  log('heard back: reading the cut verbatim …');
  const words = VB.read(vo, [['cut', 0, edl[edl.length - 1].cut[1] + 0.5]], work).cut || [];
  fs.writeFileSync(cf, JSON.stringify({ mtime: mt, words }));
  return words;
}

/* What the cut says twice and where it leaves dead air, heard on the cut itself: runs said twice (DIS.echoRuns, sure
   ones) and joins between two takes whose pause, word to word, is over pauseLong. Cut times. */
function cutFaults(words, edl, S, ok = new Set()) {
  // the same guards removeRun uses, so verify does not fail a cut on a run heard-back already declined: words that read
  // as the script ("active, active is faster", "sharding gives each shard a block") and islands cleared in repeatsOk
  // (system-design-one-click verify, 2026-12-13: 6 of its 13 faults were these)
  const islandAt = t => (edl.find(g => t >= g.cut[0] - 1e-6 && t < g.cut[1] + 1e-6) || {}).i;
  const runs = DIS.echoRuns(words, { ...VCFG, script: S }).filter(r => r.sure)
    .filter(r => !ok.has(islandAt(words[r.i].s)) && !(S && S.keeps(words.map(w => w.w), r.i, r.j)));
  const J = edl.slice(1).map((g, k) => ({ t: g.cut[0], after: edl[k].i, jump: Math.abs(g.raw[0] - edl[k].raw[1]) > 0.02 && g.i !== edl[k].i })).filter(j => j.jump);
  const pauses = DIS.joinPauses(J.map(j => j.t), words).filter(p => p.pause > VCFG.pauseLong).map(p => ({ ...p, isl: J.find(j => j.t === p.t).after }));
  return { runs, pauses };
}

/* The cut heard back before the picture is encoded, and fixed in source/edit.json: a run said twice comes out at its dips
   (mapped through the edl to the raw words), a join with dead air gets a hand pause short enough that the words meet
   ~0.42 s apart after a sentence (~0.3 s mid-sentence), as CTC word edges measure them. Returns how many fixes it wrote. */
function heardBack({ I, VW, plan, edl }) {
  // no script needed: a run said twice is heard on the cut itself, and the script only clears runs it says twice on
  // purpose (S null keeps every sure run; repeatsOk still clears islands). No-script cuts went out with every repeat and
  // dead-air join verify found left for hand fixes (vertical-vs-horizontal-scaling, 2026-12-15)
  const E = read(F.edit), script = scriptOf(E);
  if (!VB.available()) return 0;
  const S = DIS.scriptIndex(DIS.scriptTokens(script)), dip = dipper(E.raw), words = cutWords(edl);
  const { runs, pauses } = cutFaults(words, edl, S, new Set(E.repeatsOk || []));
  const stream = playedStream(I, E, VW);
  // a cut-time word → the raw word it is (same island, nearest onset within 0.3 s)
  const toStream = w => {
    const t = (w.s + w.e) / 2, g = edl.find(g => t >= g.cut[0] - 1e-6 && t < g.cut[1] + 1e-6);
    if (!g) return -1;
    const raw = g.raw[0] + (t - g.cut[0]);
    let best = -1, d = 0.3;
    stream.forEach((x, k) => { if (x.i === g.i && Math.abs((x.rs + x.re) / 2 - raw) < d) { d = Math.abs((x.rs + x.re) / 2 - raw); best = k; } });
    return best;
  };
  const done = [], left = [];
  for (const r of runs) {
    const ia = toStream(words[r.i]), jb = toStream(words[r.j]);
    const what = ia >= 0 && jb > ia ? removeRun(E, stream, ia, jb, dip, S) : null;
    if (what) done.push({ i: stream[ia].i, what, why: `heard twice in the cut at ${fmt(r.a)} (${r.why}: "${r.text}")` });
    else left.push(`${fmt(r.a)} "${r.text}"`);
  }
  // joinsOk: hand pauses he asked for, kept as set. CTC ends a drawn-out word early ("Now…"), so it measures a 0.3 s
  // pause as 0.6 s of dead air and would cut it back to a run-on (laravel-rust-go preview 3: "Now | these" heard as a glitch)
  const keepJoin = new Set(E.joinsOk || []);
  for (const p of pauses) {
    if (keepJoin.has(p.isl)) { left.push(`${fmt(p.t)} pause ${p.pause.toFixed(2)} s ("${p.before} | ${p.after}") kept: joinsOk`); continue; }
    const pj = (plan.joins || []).filter(j => j.after === p.isl).pop();
    if (!pj) continue;
    const target = pj.kind === 'mid' || pj.kind === 'comma' ? 0.3 : 0.42, out = r3(Math.max(0.12, pj.out - (p.pause - target)));
    if (out > pj.out - 0.02) { left.push(`${fmt(p.t)} pause ${p.pause.toFixed(2)} s ("${p.before} | ${p.after}")`); continue; }
    E.joins = { ...(E.joins || {}), [p.isl]: out };
    done.push({ i: p.isl, what: `join pause ${pj.out.toFixed(2)}→${out.toFixed(2)} s`, why: `${p.pause.toFixed(2)} s of dead air at ${fmt(p.t)} ("${p.before} | ${p.after}")` });
  }
  if (left.length) log(`heard back: ${left.length} left for verify (no edge could be placed): ${left.join('; ')}`);
  if (!done.length) { log('heard back: no run said twice, no dead air at a join'); return 0; }
  log(`heard back: ${done.length} fix(es)\n${done.map(d => `  ${d.i}: ${d.what} (${d.why})`).join('\n')}`);
  E.auto = [...(E.auto || []), ...done.map(d => ({ ...d, at: new Date().toISOString().slice(0, 10) }))];
  writeEdit(E);
  return done.length;
}

/* The finished cut read verbatim (verify): runs said twice anywhere in it, also across joins, and the pause at every join
   on the words (a breath is no word, so it never hides dead air). Lines for the verify list. */
function verbatimSweep(E, edl, script) {
  if (!VB.available()) return [];
  const words = cutWords(edl);
  const S = DIS.scriptIndex(DIS.scriptTokens(script)), out = [];
  for (const r of DIS.restarts(words, { ...VCFG, script: S })) out.push(`${fmt(r.a)} ${r.sure ? 'said twice' : 'maybe said twice'} (verbatim ${r.kind}): "${r.text}"`);
  // joins: segment boundaries where the raw jumps; a sentence join when the piece before it ends a sentence
  // joinsOk (a hand pause he asked for) is read on its own ear, as in heardBack
  const okJ = new Set(E.joinsOk || []);
  const J = edl.slice(1).map((g, k) => ({ t: g.cut[0], jump: Math.abs(g.raw[0] - edl[k].raw[1]) > 0.02, ok: okJ.has(edl[k].i), sentence: /[.?!]["')]?\s*$/.test(edl[k].text || '') })).filter(j => j.jump);
  const P = DIS.joinPauses(J.map(j => j.t), words);
  P.forEach(p => {
    const j = J.find(x => x.t === p.t);
    if (j.ok) return;
    if (p.pause > VCFG.pauseLong) out.push(`${fmt(p.t)} pause ${p.pause.toFixed(2)} s at a join ("${p.before} | ${p.after}"): dead air, shorten it (source/edit.json joins)`);
    else if (j.sentence && p.pause < VCFG.pauseShort) out.push(`${fmt(p.t)} pause ${p.pause.toFixed(2)} s after a sentence ("${p.before} | ${p.after}"): rushed, lengthen it (source/edit.json joins)`);
  });
  // not in the to-fix list yet: over a whole cut (networking-one-tap review 3, 2026-12-05) it listed 305 lines and none was
  // a defect (one-word "part" matches on ordinary speech; CTC word ends sit early, so accepted joins measure 0.5-0.8 s like
  // the ones he flagged). Written to source/verbatim-verify.txt to calibrate against his next review's notes.
  fs.writeFileSync(path.join(src, 'verbatim-verify.txt'), out.join('\n') + '\n');
  log(`verify: verbatim sweep ${out.length} line(s) for calibration → source/verbatim-verify.txt (${words.length} words, ${P.length} joins measured)`);
  // what the heard-back pass fixes is a defect when it is still there: a sure run said twice, dead air between two takes
  const f = cutFaults(words, edl, S, new Set(E.repeatsOk || []));
  return [...f.runs.map(r => `${fmt(r.a)} said twice (verbatim, ${r.why}): "${r.text}"`),
    ...f.pauses.map(p => `${fmt(p.t)} pause ${p.pause.toFixed(2)} s at a join ("${p.before} | ${p.after}"): dead air`)];
}

// ---------- approve ----------
/* "Delete the previous review clips once the step is approved" (localhost, 2026-11-22). His approval of the cut is the
   approval to delete what led to it: the pacing review clips (renders/pace/), copies of earlier cuts kept beside the
   cut (aroll-cut2.mp4, vo-cut2.wav, aroll-graded-cut2.mp4 …) and the cut's scratch parts. aroll.mp4 and vo.wav stay
   (the grade reads aroll.mp4, and its approved pair is the grade's training data). */
function approveCut() {
  const gone = [];
  const rm = p => { if (!fs.existsSync(p)) return; const st = fs.statSync(p); const size = st.isDirectory() ? Number(execFileSync('du', ['-sk', p]).toString().split(/\s/)[0]) * 1024 : st.size; fs.rmSync(p, { recursive: true, force: true }); gone.push([path.relative(dir, p), size]); };
  rm(path.join(dir, 'renders', 'pace'));
  for (const f of fs.readdirSync(dir)) if (/^(aroll|vo)(-graded)?-cut\d+\.(mp4|wav)$/.test(f)) rm(path.join(dir, f));
  for (const f of fs.readdirSync(work)) if (/^(part\d+\.mp4|seg-\d+\.(wav|json)|isl-\d+\.(wav|json))$/.test(f)) rm(path.join(work, f));
  const E = read(F.edit); E.approved = new Date().toISOString().slice(0, 10); writeEdit(E);
  const gb = gone.reduce((m, [, b]) => m + b, 0) / 1024 ** 3;
  log(gone.length ? `approved: cut approved; deleted ${gone.length} review file(s), ${gb.toFixed(1)} GB\n  ${gone.map(([p]) => p).join('\n  ')}` : 'approved: cut approved; nothing to clean up');
}

// ---------- verify ----------
/* The check before anything is handed over: every segment of the cut transcribed alone (one pass over the cut drops
   repeats across joins, exactly what is being looked for), then every join read for words said twice (the end of a
   segment again at the start of the next, or a segment the next one says again) and every segment checked for speech
   (typing kept as a pause). Writes frames/roughcut/verify-segments.json; returns the findings. */
function verifyCut(E, edl) {
  const mf = T.ensureModel(model, { log: () => {} }), wav = path.join(work, 'raw16.wav');
  if (!fs.existsSync(wav)) T.toWav16k(E.raw, wav);
  log(`verify: transcribing each of ${edl.length} segments alone …`);
  const segs = edl.map((g, k) => {
    const f = path.join(work, `seg-${k}.wav`);
    execFileSync('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-y', '-ss', String(g.raw[0]), '-to', String(g.raw[1]), '-i', wav, '-c:a', 'pcm_s16le', f]);
    const v = T.normalizeWhisper(T.runWhisper({ model: mf, wav: f, outBase: f.replace(/\.wav$/, '') }));
    fs.rmSync(f, { force: true }); fs.rmSync(f.replace(/\.wav$/, '.json'), { force: true });
    const words = v.words.map(w => ({ w: w.w, s: r3(w.s + g.raw[0]), e: r3(w.e + g.raw[0]) }));
    return { k, i: g.i, cut: g.cut, raw: g.raw, words, text: words.map(w => w.w).join(' ').trim() };
  });
  fs.writeFileSync(path.join(work, 'verify-segments.json'), '[\n' + segs.map(s => JSON.stringify({ i: s.i, cut: s.cut, raw: s.raw, text: s.text })).join(',\n') + '\n]\n');
  const script = scriptOf(E);
  const scriptWords = script ? script.lines.flatMap(l => l.words) : null, keep = segs.map(s => s.k);
  const at = k => fmt(segs[k].cut[0]);
  // trims that cut script words (localhost: the trim on 396 took "dot one" off "127.0.0.1"; it sat in a dip between two
  // words, so no level check could see it). For every segment edge set by a trim or cut: what did the trim remove
  // (the take transcribed with and without it), and are those the script words missing at that join?
  const by = new Map(read(F.islands).map(o => [o.i, o]));
  // one whisper-server for every short read below (a whisper-cli run per read reloads the model: 73 min for one verify)
  const W = T.whisperServer({ model: mf });
  if (W) log('verify: whisper-server up for the trim audit and the chunk sweep');
  const hear = (ranges, prompt) => {   // raw-time ranges played back to back, read as plain text
    const f = path.join(work, 'seg-hear.wav');
    const inputs = ranges.flatMap(([x, y]) => ['-ss', String(x), '-to', String(y), '-i', wav]);
    const join = ranges.length > 1 ? ['-filter_complex', ranges.map((_, j) => `[${j}:a]`).join('') + `concat=n=${ranges.length}:v=0:a=1`] : [];
    execFileSync('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-y', ...inputs, ...join, '-c:a', 'pcm_s16le', f]);
    if (W) return W.text(f, prompt);
    const v = T.normalizeWhisper(T.runWhisper({ model: mf, wav: f, outBase: f.replace(/\.wav$/, ''), prompt }));
    fs.rmSync(f.replace(/\.wav$/, '.json'), { force: true });
    return T.cleanText(v.words.map(w => w.w).join(' '));
  };
  const whisperSpan = (x, y) => RC.normWords(hear([[x, y]]));
  const place = w => { if (!scriptWords || w.length < 3) return null; const al = RC.alignIsland(w, scriptWords); return al.matched >= 3 && al.coverage >= 0.5 ? al : null; };
  // a filler word both lists share proves nothing: the trim of "deeper and deeper" was flagged for the "and" of a
  // "learn more and go" the take never said
  const audit = [];
  segs.forEach((g, k) => {
    const o = by.get(g.i), t = (E.trim || {})[g.i] || {}, cuts = (E.cut || {})[g.i] || [], V0 = o.v && o.v.length ? o.v : [[o.a, o.b]];
    const endCut = (t.b && t.b < V0[V0.length - 1][1] - 0.02 && Math.abs(g.raw[1] - t.b) < 0.2) || cuts.some(([x]) => Math.abs(g.raw[1] - x) < 0.2);
    const startCut = (t.a && t.a > V0[0][0] + 0.02 && Math.abs(g.raw[0] - t.a) < 0.2) || cuts.some(([, y]) => Math.abs(g.raw[0] - y) < 0.2);
    const kept = RC.normWords(g.text);
    if (endCut && k + 1 < segs.length && scriptWords) {
      const nx = (cuts.find(([x]) => Math.abs(g.raw[1] - x) < 0.2) || [])[1] || o.b;
      const full = whisperSpan(g.raw[0], nx + 0.15), removed = full.slice(kept.length);
      const pa = place(kept), pb = place(RC.normWords(segs[k + 1].text));
      const gap = pa && pb && pb.from > pa.to + 1 && pb.from - pa.to <= 8 ? scriptWords.slice(pa.to + 1, pb.from) : [];
      if (gap.some(w => !RC.STOP.has(w) && removed.includes(w))) audit.push(`${at(k + 1)} the trim before it cut script words: "${gap.join(' ')}" (removed: "${removed.join(' ')}")`);
    }
    if (startCut && k > 0 && scriptWords) {
      const pv = (cuts.find(([, y]) => Math.abs(g.raw[0] - y) < 0.2) || [])[0] || o.a;
      const full = whisperSpan(Math.max(0, pv - 0.15), g.raw[1]), removed = full.slice(0, Math.max(0, full.length - kept.length));
      const pa = place(RC.normWords(segs[k - 1].text)), pb = place(kept);
      const gap = pa && pb && pb.from > pa.to + 1 && pb.from - pa.to <= 8 ? scriptWords.slice(pa.to + 1, pb.from) : [];
      if (gap.some(w => !RC.STOP.has(w) && removed.includes(w))) audit.push(`${at(k)} the trim at its start cut script words: "${gap.join(' ')}" (removed: "${removed.join(' ')}")`);
    }
  });
  // the chunk sweep (house rules; ci-cd-pipeline review 1, 2026-12-02: "Add to the pipeline to always check for repeats
  // like this"): every segment split at its dips, each short chunk transcribed ALONE and read against the words the cut
  // plays right after it. Whisper over a whole segment hears "A con- / a config file" or "so it's / so it works" once.
  // 3:09 "A con-" read alone is "(speaking in foreign language)", so a chunk whisper hears nothing in is read again with
  // the next words as its prompt and counts only when it stops short of them (RC.promptedRestart); 5:31 "So... / It's- / so it works" sits
  // over two chunks, so pairs of chunks are read too; and what follows is read alone, since whisper's times over a whole
  // segment smear and its words "after" a chunk can already have lost the one it repeats.
  const CS = (HOUSE.restarts || {}).sweep || { gap: 0.06, maxLen: 1.6, minLen: 0.2, next: 2.5 }, db = envelope(E.raw);
  const follow = new Map();
  const nextOf = (k, t) => {   // the next CS.next seconds the cut plays after raw time t in segment k
    const key = `${k}:${t}`;
    if (follow.has(key)) return follow.get(key);
    const R = []; let left = CS.next || 2.5;
    for (let j = k; j < segs.length && left > 0.05; j++) {
      const p = j === k ? t : segs[j].raw[0], q = Math.min(segs[j].raw[1], p + left);
      if (q > p + 0.02) { R.push([p, q]); left -= q - p; }
    }
    const w = R.length ? RC.normWords(hear(R)).slice(0, 6) : [];
    follow.set(key, w);
    return w;
  };
  // islands cleared against the script (E.repeatsOk) stay cleared here too: "layer by layer", "source IP, source port"
  const sweep = [], seen = new Set(), ok = new Set(E.repeatsOk || []);
  segs.forEach((g, k) => {
    const cs = chunkSpans(db, g.raw[0], g.raw[1], CS.gap, HOUSE.voicing.edge_db);
    for (let c = 0; c < cs.length; c++) for (const n of [1, 2]) {
      if (c + n > cs.length || seen.has(`${g.i}:${c}`)) continue;
      const a = cs[c][0], b = cs[c + n - 1][1];
      if (b - a > CS.maxLen || b - a < CS.minLen) continue;
      if (k === segs.length - 1 && c + n === cs.length) continue;   // nothing plays after the video's last words
      // read from the next chunk's onset, not the chunk's own end: its fading tail read again gave "So. / So let's
      // break something" at 6:18 (ci-cd-pipeline, the full verify after review 2), a "so" said once
      const after = nextOf(k, c + n < cs.length ? Math.max(b, cs[c + n][0] - 0.02) : b);
      if (!after.length) continue;
      const span = [[Math.max(g.raw[0], a - 0.04), Math.min(g.raw[1], b + 0.04)]];
      const heard = RC.normWords(hear(span));
      let r = RC.chunkRestart(heard, after, { scriptWords });
      if (!heard.length && n === 1) {
        r = RC.promptedRestart(RC.normWords(hear(span, after.join(' '))), after, { scriptWords });
      }
      if (!r || ok.has(g.i)) continue;
      seen.add(`${g.i}:${c}`);
      sweep.push(`${fmt(g.cut[0] + (a - g.raw[0]))} ${r.why} (island ${g.i}, raw ${a.toFixed(2)}-${b.toFixed(2)}: trim or cut it at its dip)`);
    }
  });
  if (W) W.close();
  log(`verify: chunk sweep read ${sweep.length ? sweep.length + ' restart(s)' : 'clean'}`);
  // speech errors the take match could not avoid (every take of the line had one) stay a fault until he clears them
  const heardCut = VB.available() ? cutWords(edl) : [];
  const errLeft = Object.entries(E.errors || {}).filter(([i]) => E.keep.includes(+i) && !(E.errorsOk || []).includes(+i));
  const found = [
    ...errLeft.map(([i, e]) => `island ${i}: speech error (${e.join('; ')}): retake it, keep another take, or add ${i} to errorsOk in source/edit.json once heard`),
    ...verbatimSweep(E, edl, script),
    ...sweep,
    ...audit,
    ...RC.tailRepeats(keep, k => segs[k].words, { scriptWords }).map(r => `${at(r.next)} ${r.why.replace(/ of \d+$/, '')}: "${segs[r.i].text.slice(-50)}" | "${segs[r.next].text.slice(0, 50)}"`),
    ...RC.restarts(keep, k => segs[k].text, { scriptWords }).filter(r => r.why !== 'no speech' && !ok.has(segs[r.i].i)).map(r => `${at(r.i)} said again in the next segment: "${segs[r.i].text.slice(0, 60)}"`),
    // whisper hears nothing in a lone short word ("one", 0.3 s; system-design-one-click 14:23): the verbatim read decides
    ...segs.filter(s => !s.words.length && !heardCut.some(w => w.s >= s.cut[0] - 0.02 && w.e <= s.cut[1] + 0.02)).map(s => `${at(s.k)} no speech in the segment (island ${s.i}): typing or noise kept`),
  ];
  log(found.length ? `verify: ${found.length} to fix\n  ${found.join('\n  ')}` : 'verify: every join reads clean (no words said twice, no empty segment)');
  return found;
}

// ---------- never inside a word ----------
/* "You cut mid word. Don't ever do that." (localhost, 2026-11-22: "server", "bug", the last "one"). Every segment edge is
   checked against the voice: if the voice still sounds (above edge_db) within 60 ms outside an edge, the edge moves out to
   where it fades (decay_db), never into other speech (the raw silence between the pieces), and the plan is rebuilt.
   Returns the plan and the edges it moved, so the cut says so. */
/* Is the segment edge at t (side 'end' = a cut's start, 'start' = its end) one of island i's exact cuts? Edges snap to
   the frame grid, so within 30 ms. */
const exactCut = (E, i, t, side) => ((E.cut || {})[i] || []).some(c => c[2] === 'exact' && Math.abs((side === 'end' ? c[0] : c[1]) - t) < 0.03);

function guardEdges(plan, E, VW) {
  const db = envelope(E.raw), hop = 0.01, V = HOUSE.voicing, fr = x => Math.round(x * E.fps) / E.fps;
  const loud = t => { const f = Math.round(t / hop); return f >= 0 && f < db.length && db[f] > V.edge_db; };
  const quiet = t => { const f = Math.round(t / hop); return f < 0 || f >= db.length || db[f] <= V.decay_db; };
  // with the verbatim words, an edge reaches out through the decay of a WORD, never on into a breath after it (a breath sits
  // above edge_db too, and this walk used to carry every join's edge into it: networking-one-tap 8:07, 12:24, 19:47, 25:50)
  const wordsOf = g => (VW && VW.get(g.i)) || [];
  const wordEnd = g => { const w = wordsOf(g).filter(x => x.s < g.e).pop(); return w ? w.e + VCFG.voiceTail : Infinity; };
  const wordStart = g => { const w = wordsOf(g).find(x => x.e > g.s); return w ? w.s - VCFG.voiceLead : -Infinity; };
  const segs = plan.segs.map(g => ({ ...g })), fixed = [], inside = [];
  segs.forEach((g, k) => {
    // a trim or cut edge is a hard limit (the plan's prev/next): the edge may move out to the decay but never past it into
    // the words it removed. A hand trim set inside a word cannot be saved that way, so it is reported (localhost: trim
    // 396 at 1497.08 cut "dot one" off the address and nothing said so)
    // (words that run together, "on one", never fall below edge_db: an edge on the quietest spot within 80 ms is fine)
    // levels over 30 ms: edges sit on the 1/60 s grid, so a 10 ms dip ("google.com | your") is never hit exactly
    const lvl = t => { const f = Math.round(t / hop); let m = 0; for (let d = -1; d <= 1; d++) m += db[Math.max(0, Math.min(db.length - 1, f + d))]; return m / 3; };
    const missedDip = t => { let m = Infinity; for (let d = -0.08; d <= 0.08; d += hop) m = Math.min(m, lvl(t + d)); return lvl(t) > V.edge_db && lvl(t) > m + 3; };
    const xe = exactCut(E, g.i, g.e, 'end'), xs = exactCut(E, g.i, g.s, 'start');
    if (!xe && g.next != null && g.next - g.e < 0.03 && missedDip(g.e)) inside.push({ i: g.i, edge: 'end', at: g.e });
    if (!xs && g.prev != null && g.s - g.prev < 0.03 && missedDip(g.s)) inside.push({ i: g.i, edge: 'start', at: g.s });
    // end: voice just after it?
    if (!xe && [0.01, 0.03, 0.05].some(d => loud(g.e + d))) {
      let t = g.e; const lim = Math.min(g.next != null ? g.next - 0.02 : g.e + 0.3, Math.max(g.e, wordEnd(g)));
      while (t < lim && t < g.e + 0.3 && !quiet(t)) t += hop;
      const e = fr(Math.min(t + 0.03, lim));
      if (e > g.e && (k + 1 >= segs.length || segs[k + 1].s >= e || segs[k + 1].s < g.s)) { fixed.push({ i: g.i, edge: 'end', from: g.e, to: e }); g.e = e; }
    }
    // start: voice just before it?
    if (!xs && [0.01, 0.03, 0.05].some(d => loud(g.s - d))) {
      let t = g.s; const lim = Math.max(g.prev != null ? g.prev + 0.02 : g.s - 0.3, Math.min(g.s, wordStart(g)));
      while (t > lim && t > g.s - 0.3 && !quiet(t)) t -= hop;
      const s = fr(Math.max(t - 0.02, lim));
      if (s < g.s && (k === 0 || segs[k - 1].e <= s || segs[k - 1].e > g.e)) { fixed.push({ i: g.i, edge: 'start', from: g.s, to: s }); g.s = s; }
    }
  });
  return { plan: { ...plan, ...RC.edlOf(segs) }, fixed, inside };
}

// ---------- hard cuts on his holds ----------
/* The frames either side of a cut, small and grey (house.match.size), read once per silence window; diff = mean absolute
   difference of the last outgoing frame before x and the incoming frame at y (renderer/roughcut.js matchCuts). */
function holdFrames(raw, fps) {
  const [W, H] = HOUSE.match.size || [64, 36], memo = new Map();
  const read = (a, b) => {
    const key = a.toFixed(4) + '|' + b.toFixed(4);
    if (!memo.has(key)) {
      const buf = execFileSync('ffmpeg', ['-v', 'error', '-ss', Math.max(0, a).toFixed(4), '-t', (b - a + 2 / fps).toFixed(4), '-i', raw, '-an', '-vf', `fps=${fps},scale=${W}:${H},format=gray`, '-f', 'rawvideo', '-'], { maxBuffer: 1 << 26 });
      const n = Math.floor(buf.length / (W * H));
      memo.set(key, { t0: Math.max(0, a), n, px: k => buf.subarray(k * W * H, (k + 1) * W * H) });
    }
    return memo.get(key);
  };
  const at = (F, t) => F.px(Math.max(0, Math.min(F.n - 1, Math.round((t - F.t0) * fps))));
  const mad = (p, q) => { let m = 0; for (let k = 0; k < p.length; k++) m += Math.abs(p[k] - q[k]); return m / p.length; };
  return cut => {
    const O = read(cut.out[0] - 1 / fps, cut.out[1]), N = read(cut.in[0], cut.in[1]);
    return (x, y) => mad(at(O, x - 1 / fps), at(N, y));
  };
}
function matched(plan, E, only) {
  // opt-in (edit.json match: true or { … }): on localhost (2026-11-22) he compared audio-placed cuts with cuts moved onto
  // his holds (6 and 14 of 17 moved) and kept the audio-placed ones
  if (!E.match || !HOUSE.match || !hasVideo(E.raw)) return { ...plan, moved: [] };
  // edit.json match: { lambda, maxPause, … } tunes it per project (his pick in the review)
  return RC.matchCuts(plan, holdFrames(E.raw, E.fps), { ...HOUSE.match, ...(typeof E.match === 'object' ? E.match : {}), fps: E.fps, only });
}
const median = a => { const b = [...a].sort((x, y) => x - y); return b.length ? b[Math.floor(b.length / 2)] : null; };

// ---------- review ----------
/* After the take list is approved, before the full cut: one stretch (default 45 s, the one with the most retake joins,
   or --at m:ss of the cut) cut three ways, house (recommended) / tight / relaxed, so he hears the pacing before the
   whole video is cut. Each variant is planned over the whole recording (his pauses are ranked against the whole take),
   then only that stretch's segments are rendered. renders/pace/review/: the three videos + pacing.png. */
function review() {
  const E = read(F.edit);
  const I = voicing(read(F.islands), E.raw);
  fixRepeats(I, E, scriptOf(E));
  const len = +(val('--len') || 45);
  // house first: it is the recommended one
  const order = ['house', ...Object.keys(HOUSE.variants).filter(n => n !== 'house')];
  const plans = order.map(name => ({ name, scale: HOUSE.variants[name], plan: RC.planPaced(I, E, HOUSE, HOUSE.variants[name]) }));
  const house = plans.find(p => p.name === 'house').plan;
  // the stretch: in the house cut's time, the window whose islands hold the most retake (non-natural) joins
  const islandAt = new Map(); house.edl.forEach(g => { if (!islandAt.has(g.i)) islandAt.set(g.i, g.cut[0]); });
  const retakeAt = house.joins.filter(j => !j.natural).map(j => islandAt.get(j.after)).filter(x => x != null);
  let at = val('--at') ? String(val('--at')).split(':').reduce((m, x) => m * 60 + +x, 0) : null;
  if (at == null) {
    let best = -1;
    for (let t0 = 0; t0 + len <= house.length; t0 += 5) { const c = retakeAt.filter(x => x >= t0 && x < t0 + len).length; if (c > best) { best = c; at = t0; } }
    at = at || 0;
  }
  const ids = new Set(house.edl.filter(g => g.cut[1] > at && g.cut[0] < at + len).map(g => g.i));
  const out = path.join(dir, 'renders', 'pace', 'review');
  fs.mkdirSync(out, { recursive: true });
  const rows = [];
  plans.forEach((p, k) => {
    p.plan = guardEdges(matched(p.plan, E, (g, h) => ids.has(g.i) && ids.has(h.i)), E).plan;
    const segs = p.plan.edl.filter(g => ids.has(g.i));
    const name = `${k + 1}-${p.name}${p.name === 'house' ? '-RECOMMENDED' : ''}`;
    const file = path.join(out, name + '.mp4');
    renderSegments(E.raw, segs, file, E);
    const joins = p.plan.joins.filter(j => ids.has(j.after));
    // shown as word-edge pauses (+ edgeBias), the terms his edits are measured in
    const sent = joins.filter(j => j.kind === 'sentence').map(j => +(j.out + (HOUSE.edgeBias || 0)).toFixed(2)).sort((x, y) => x - y);
    const words = I.filter(o => ids.has(o.i)).reduce((m, o) => m + (o.words || []).length, 0);
    const dur = segs.reduce((m, g) => m + g.raw[1] - g.raw[0], 0);
    rows.push({ name, length: +dur.toFixed(1), wpm: Math.round(words / dur * 60), sentence: sent.length ? sent[Math.floor(sent.length / 2)] : null, sentenceMax: sent.length ? sent[sent.length - 1] : null, joins: joins.length, retakes: joins.filter(j => !j.natural).length,
      jump: p.plan.moved.length ? `${median(p.plan.moved.map(m => m.before))} → ${median(p.plan.moved.map(m => m.after))} (${p.plan.moved.length} cuts)` : '-' });
  });
  const mm = s => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
  log(`review: cut time ${mm(at)}-${mm(at + len)} · ${rows[0].joins} joins (${rows[0].retakes} over a cut-out retake)`);
  log(`  ${'variant'.padEnd(20)} length   words/min   sentence pause (median / longest)   cuts on his holds (frame jump median)`);
  rows.forEach(r => log(`  ${r.name.padEnd(20)} ${String(r.length).padStart(5)} s   ${String(r.wpm).padStart(5)}       ${r.sentence ?? '-'} s / ${r.sentenceMax ?? '-'} s          ${r.jump}`));
  tablePng(rows, path.join(out, 'pacing.png'), `${mm(at)}-${mm(at + len)} of the cut · your edits: ${HOUSE.wpm[0]}-${HOUSE.wpm[1]} wpm, sentence pause 0.31 s median`);
  log(`→ ${path.relative(dir, out)}. Pick: npm run rough-cut -- --project ${slug} --pace house|tight|relaxed [--note "a bit faster"], then --stage cut`);
  if (process.platform === 'darwin') spawnSync('pbcopy', { input: out });
}

/* raw segments → one clip: picture trimmed per segment, the voice spliced exactly as the full cut does it (spliceVoice) */
function renderSegments(raw, segs, file, E) {
  const t0 = Math.max(0, segs[0].raw[0] - 1);
  const video = hasVideo(raw);
  const parts = [], labels = [];
  segs.forEach((g, k) => {
    const a = (g.raw[0] - t0).toFixed(4), b = (g.raw[1] - t0).toFixed(4);
    // 1080p: the review is for hearing the pacing; the full cut keeps the source resolution
    parts.push(`[0:v]trim=start=${a}:end=${b},setpts=PTS-STARTPTS,scale=-2:'min(1080,ih)'[v${k}]`);
    labels.push(`[v${k}]`);
  });
  const SR = 48000, last = segs[segs.length - 1].raw[1] - t0 + 1;
  const pcm = execFileSync('ffmpeg', ['-v', 'error', '-ss', t0.toFixed(3), '-t', last.toFixed(3), '-i', raw, '-vn', '-ac', '1', '-ar', String(SR), '-f', 'f32le', '-'], { maxBuffer: 1024 ** 3 });
  const src = new Float32Array(pcm.buffer, pcm.byteOffset, pcm.length / 4);
  const gainOf = i => { const r = (E.gain || []).find(r => i >= r.from && i <= r.to); return r ? Math.pow(10, r.db / 20) : 1; };
  const wav = file.replace(/\.mp4$/, '.voice.wav');
  writeWav(wav, RC.spliceVoice(src, segs.map(g => ({ s: g.raw[0] - t0, e: g.raw[1] - t0, i: g.i })), SR, { xfade: E.xfade ?? HOUSE.xfade ?? 0.03, gainOf }), SR);
  try {
    if (!video) { execFileSync('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-y', '-i', wav, '-c:a', 'aac', '-b:a', '192k', file.replace(/\.mp4$/, '.m4a')]); return; }
    parts.push(`${labels.join('')}concat=n=${segs.length}:v=1:a=0[v]`);
    execFileSync('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-y', '-ss', t0.toFixed(3), '-t', last.toFixed(3), '-i', raw, '-i', wav, '-filter_complex', parts.join(';'),
      '-map', '[v]', '-c:v', 'libx264', '-crf', '18', '-preset', 'fast', '-pix_fmt', 'yuv420p', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-colorspace', 'bt709',
      '-map', '1:a', '-c:a', 'aac', '-b:a', '192k', '-shortest', '-movflags', '+faststart', file]);
  } finally { fs.rmSync(wav, { force: true }); }
}

/* the review's numbers as a picture (grade venv's OpenCV); skipped with a note when that venv is missing */
function tablePng(rows, file, title) {
  const py = path.join(__dirname, '..', 'assets', '.cache', 'grade-venv', 'bin', 'python');
  if (!fs.existsSync(py)) { log('  (no grade venv: pacing.png skipped, the table is above)'); return; }
  const code = `
import cv2, numpy as np, json, sys
rows, title, out = json.loads(sys.argv[1]), sys.argv[2], sys.argv[3]
W, H = 1400, 140 + 70 * len(rows)
img = np.full((H, W, 3), 22, np.uint8)
put = lambda t, x, y, s=0.8, c=(235, 235, 235), th=2: cv2.putText(img, t, (x, y), cv2.FONT_HERSHEY_SIMPLEX, s, c, th, cv2.LINE_AA)
put(title, 30, 50, 0.75, (180, 180, 180), 1)
cols = [('variant', 30), ('length', 470), ('words/min', 650), ('sentence pause median', 880), ('longest', 1210)]
for t, x in cols: put(t, x, 105, 0.7, (150, 200, 255))
for k, r in enumerate(rows):
    y = 165 + 70 * k
    c = (120, 230, 150) if 'RECOMMENDED' in r['name'] else (235, 235, 235)
    vals = [r['name'], f"{r['length']} s", str(r['wpm']), f"{r['sentence']} s", f"{r['sentenceMax']} s"]
    for (t, x), v in zip(cols, vals): put(v, x, y, 0.8, c)
cv2.imwrite(out, img)`;
  spawnSync(py, ['-I', '-c', code, JSON.stringify(rows), title, file]);
}

// ---------- pace ----------
/* his pick after the review: edit.json `pace` = house | tight | relaxed | a scale; --note "a bit faster" scales it */
function setPace() {
  const E = read(F.edit);
  let p = val('--pace') || E.pace || 'house';
  if (!(p in HOUSE.variants) && !(+p > 0)) throw new Error(`--pace: house, tight, relaxed or a scale (have: ${p})`);
  let scale = p in HOUSE.variants ? HOUSE.variants[p] : +p;
  if (val('--note')) {
    const k = PACE.paceNote(val('--note'));
    if (k == null) throw new Error(`--note: not understood as a pacing change ("a bit faster", "slower", "too rushed"): ${val('--note')}`);
    scale = +(scale * k).toFixed(3); p = scale;
  }
  E.pace = p in HOUSE.variants ? p : scale;
  writeEdit(E);
  const I = voicing(read(F.islands), E.raw);
  log(`pace: ${E.pace}${typeof E.pace === 'number' ? ` (x${scale} his pauses)` : ''} · cut ≈ ${fmt(RC.planCut(I, E, HOUSE).length)}. Next: --stage cut`);
}
// --dry plans the cut and runs every check without writing edit.json, the voice or the picture
const writeEdit = E => has('--dry') || fs.writeFileSync(F.edit, JSON.stringify(E, null, 1).replace(/\[\s+([\d.,\s]+?)\s+\]/g, (m, x) => '[' + x.replace(/\s+/g, ' ') + ']') + '\n');

// ---------- run ----------
if (stage === 'cut') cut();
else if (stage === 'verify') { const E = read(F.edit); verifyCut(E, read(F.edl)); }
else if (has('--approve')) approveCut();
else if (stage === 'review') review();
else if (val('--pace') || (val('--note') && !stage)) setPace();
else {
  const raw = untilde(val('--raw')) || (fs.existsSync(F.edit) ? read(F.edit).raw : null);
  if (!raw || !fs.existsSync(raw)) throw new Error('raw recording not found: pass --raw <file>');
  const I = voicing(islands(path.resolve(raw)), path.resolve(raw));
  if (stage !== 'islands') match(I, path.resolve(raw));
}
