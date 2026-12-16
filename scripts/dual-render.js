#!/usr/bin/env node
/* Render one capture into two finished videos:
     A  renders/final/<slug>.mp4          the deck, full frame, for the whole runtime
     B  renders/final/<slug>-reveal.mp4   the same deck composited onto the source footage, fading out inside
                                          PROJECT.reveals so the speaker's face shows, then fading back

     npm run dual -- --project <slug> [--chunk 20] [--jobs N] [--preset fast] [--only a|b] [--resume]
                     [--source file] [--captions off] [--reveals <set>] [--preview] [--var k=v] [--punch 1.08]

   --var k=v reaches the deck as window.VARS (a variant of the same cut, e.g. --var fx=plus) and its value is carried
   into the work dir and both output names, and cta.sfx becomes its sfx-<v>.wav (npm run sfx -- --var k=v), so a
   variant renders beside the main cut instead of over it. --punch 1.08 punches into the footage on every slide's hero
   beat inside a reveal window (an eased zoom to 1.08 about the face, held ~1.9 s), so the face never sits static.
   --preview is the review draft that comes BEFORE the master: half size at 30fps, minutes instead of hours, and
   unlike `npm run assemble --preview` it still splices the intro and the end screen, so what you watch is the
   shape of the finished video. It writes <slug>-preview.mp4 into its own work dir; the master's name and chunks
   are untouched, so the two never overwrite each other.

   PROJECT.revealSets = {name: [...]} holds several cuts of the same deck (how much of the speaker's face the
   video shows); --reveals <name> picks one, and that name keys both the chunk work dirs and B's filename, so
   two cuts never share a chunk file and --resume stays correct per cut. PROJECT.reveals is the single unnamed
   cut and still works unchanged.

   Why this exists instead of `npm run assemble --over`: at 3840x2160 the whole timeline is ~29,300 PNGs (~90 GB), and
   assemble's --over mode cannot be combined with --from/--to, so it cannot be chunked. This walks the timeline in
   chunks, encodes BOTH versions from the same PNGs, deletes them, and concatenates the chunks with stream copy —
   peak disk stays a few GB, each version is encoded exactly once, and B costs almost nothing extra:

   A reveal is cut into three chunks so every alpha ramp is self-contained (chained ffmpeg `fade` filters multiply,
   which would blank the overlay everywhere before the first reveal):
     [at-in, at)  mode 'out'   deck fades to transparent      [at, to) mode 'none'  footage only, no deck at all
     [to, to+out) mode 'in'    deck fades back in             everything else mode 'full'
   On an over/split window the two ramps fade the deck over that window's own composite, not over bare footage.
   `push: 1.06` on a reveal pushes slowly into the footage across the window (the face never sits static);
   `pull: 1.1` is the zoom-out: the window opens pushed in and eases back to 1 over 1.2 s. Both pivot on PROJECT.faceX.
   A reveal with `over: true` keeps the deck on inside [at, to) instead (mode 'over'): captured on alpha and laid over
   the footage at full opacity, for slides that draw only a card (projects/nue-js-runtime). Adding `split: {x, zoom}`
   makes it a side-by-side window: the face third on the left, the deck's own plate on the right two thirds
   (projects/mobile-frameworks-2026).
   In a 'full' chunk the deck is opaque and covers the frame, so B is byte-identical to A and simply reuses A's chunk.

   Burned-in captions live on the stage (#caps), so the ramp fades them out with everything else and a 'none'
   chunk has no deck at all. When the deck carries captions, every non-'full' chunk therefore gets a second,
   caption-only alpha capture (renderer/browser.js `capsOnly`) composited back on top at full opacity, so the
   captions stay readable over the face. Inside a ramp the deck's own fading copy sits directly behind an
   identical opaque one, so there is nothing to see. 'full' chunks are untouched. */
const fs = require('fs');
const os = require('os');
const path = require('path');
const { execFileSync } = require('child_process');
const crypto = require('crypto');
const { resolve } = require('../renderer/config');
const { parseArgs } = require('../renderer/args');
const { defaultInject, openDeck } = require('../renderer/browser');
const { defaultJobs } = require('../renderer/pool');
const { captureTimeline } = require('../renderer/assemble');
const { run: deliver } = require('../renderer/deliver');
const { clearPreviews, clearOlderPreviews } = require('../renderer/previews');
const { loadTimeline, validateTimeline } = require('../renderer/timeline');
const { bitrateCeiling, toYuv } = require('../renderer/video');
const TL = require('../core/timeline');

const run = args => execFileSync('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-y', ...args], { stdio: 'inherit' });
const COLOR = ['-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-color_range', 'tv'];
const probeDur = f => +execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', f]).toString().trim();
const r3 = x => Math.round(x * 1000) / 1000;
// a leading ~ lets project.js name clips outside the repo without baking in one machine's home folder
const untilde = f => f.replace(/^~(?=$|[\\/])/, os.homedir());
/* one stream's fields, as an object */
function probeStream(f, kind, fields) {
  const out = execFileSync('ffprobe', ['-v', 'error', '-select_streams', kind, '-show_entries', 'stream=' + fields.join(','), '-of', 'default=nw=1:nk=0', f]).toString();
  const o = {}; out.trim().split('\n').forEach(l => { const i = l.indexOf('='); if (i > 0) o[l.slice(0, i)] = l.slice(i + 1); });
  return o;
}

/* version B's effects track goes silent wherever the deck is gone (mode 'none': the face alone), so a pop or a
   whoosh never plays over a frame with nothing on it. Returns an ffmpeg `enable` expression in the part's own time
   (a = the part's start in deck seconds), or null when no such chunk falls inside [a, b). */
function muteExpr(chunks, a, b) {
  const r = chunks.filter(c => c.mode === 'none' && c.t1 > a && c.t0 < b)
    .map(c => `between(t,${r3(Math.max(0, c.t0 - a))},${r3(Math.min(b, c.t1) - a)})`);
  return r.length ? r.join('+') : null;
}

/* every chunk boundary, with reveal ramps kept whole */
function plan(total, chunk, reveals, fps, forced) {
  // ?? not ||: `out: 0` is how a reveal says "run the footage straight into the splice", and || turned it into .45
  /* edges rounded to the millisecond: a ramp written as at - in (6.544 - .4) is 6.1439999…, a hair before the window it
     meets ends, and read as an overlap */
  const spans = reveals.map(r => ({ a: r3(r.pip ? r.at : r.at - (r.in ?? .45)), b: r3(r.pip ? r.to : r.to + (r.out ?? .45)), at: r.at, to: r.to, over: !!r.over, pip: r.pip ? Object.assign({}, r.pip, { at: r.at, to: r.to }) : null, split: r.split || null, push: r.push || null, pull: r.pull || null, zoom: r.zoom ? { z: r.zoom, x: r.zoomX ?? .5 } : null, freezeOut: !!r.freezeOut, freezeAt: r.freezeAt != null ? +r.freezeAt : null, wipe: r.split ? !!r.split.wipe : !!r.wipe }));
  spans.sort((x, y) => x.a - y.a);
  spans.forEach((s, i) => { if (i && s.a < spans[i - 1].b) throw new Error(`reveals overlap near ${s.at}s`); });
  /* pip morphs (database-indexes review 3: "use split view here then you can morph to pip"): a pip that opens exactly where a
     split ends grows out of the split's face third (the third shrinks and rounds into the corner box), and a pip that ends
     exactly where an ON window opens grows into the full frame. Each takes the first / last pip.ramp s of the pip. */
  const nearE = (x, y) => Math.abs(x - y) < .01;
  spans.forEach(p => {
    if (!p.pip) return;
    const R = p.pip.ramp || .45, sp = spans.find(s => s.split && nearE(s.b, p.a));
    if (sp) p.pip.from = Object.assign({}, sp.split);
    if (spans.some(o => o.over && !o.split && !o.pip && nearE(o.a, p.b))) p.pip.into = 'full';
    p.mIn = p.pip.from ? r3(p.at + R) : null; p.mOut = p.pip.into ? r3(p.to - R) : null;
  });
  const cuts = new Set([0, total]);
  // a splice point or a CTA window has to land on a chunk boundary, or it would fall inside an encoded chunk
  (forced || []).forEach(v => { if (v > 0 && v < total) cuts.add(r3(v)); });
  for (let t = chunk; t < total; t += chunk) if (!spans.some(s => t > s.a && t < s.b)) cuts.add(r3(t));
  spans.forEach(s => { [s.a, s.at, s.to, s.b, s.mIn, s.mOut].forEach(v => { if (v != null && v > 0 && v < total) cuts.add(r3(v)); }); });
  const bs = [...cuts].sort((x, y) => x - y);
  const out = [];
  for (let i = 0; i < bs.length - 1; i++) {
    const a = bs[i], b = bs[i + 1], mid = (a + b) / 2;
    const s = spans.find(v => mid > v.a && mid < v.b);
    const morph = s && s.pip && ((s.mIn != null && mid < s.mIn) ? { from: { split: s.pip.from }, to: { pip: true }, m0: s.at, m1: s.mIn }
      : (s.mOut != null && mid > s.mOut) ? { from: { pip: true }, to: { full: true }, m0: s.mOut, m1: s.to } : null);
    const mode = !s ? 'full' : morph ? 'morph' : s.pip ? 'pip' : mid < s.at ? 'out' : mid < s.to ? (s.over ? 'over' : 'none') : 'in';
    /* first frame at or after each edge, the same rule the deck uses to switch slides (T >= start): rounding to the
       nearest frame put the frame just before a slide boundary into the next window's layout, so the outgoing slide
       flashed for one frame in the wrong layout (projects/php2shell, after the intro splice) */
    /* capped at the frame count the capture makes (renderer/assemble.js: Math.round(total * fps)): a deck total a hair past a
       frame (616.767s at 30fps) planned a last one-frame chunk the capture never wrote, and its encode failed (laravel-rust-go preview 4) */
    const N = Math.round(total * fps), fr = t => Math.min(N, Math.ceil(t * fps - 1e-6)), f0 = fr(a), f1 = fr(b);
    /* A ramp into or out of an over/split window crossfades the opaque deck with that window's own composite
       (`win`), not with bare full-frame footage: fading over the plain A-roll flashed the whole talking head with no
       graphics for the length of the ramp, between a split view and the full deck (ai-concepts, review 3). */
    const ramp = mode === 'out' || mode === 'in';
    /* a split ramp that meets an ON window (the face full frame on one side, the split on the other) slides: the face moves
       to the left third as the deck's panel slides in from the right, or back (postgres-for-everything review 3, item 3) */
    const near = (x, y) => Math.abs(x - y) < .01;
    const onAt = v => spans.some(o => o !== s && o.over && !o.split && (near(o.b, v) || near(o.a, v)));
    const slide = ramp && s && s.split && s.wipe && ((mode === 'out' && onAt(s.a)) || (mode === 'in' && onAt(s.b))) ? mode : null;
    if (f1 > f0) out.push({ i: out.length, t0: a, t1: b, f0, f1, n: f1 - f0, mode, morph, pip: s && s.pip ? s.pip : null, split: (mode === 'over' || ramp) && s.split ? s.split : null,
      win: ramp && s.over, wipe: ramp && !!s.wipe, freeze: mode === 'in' && s.freezeOut, freezeAt: s && s.freezeAt != null && mode === 'over' && s.freezeAt < b ? s.freezeAt : null, slide, push: s && s.push ? { at: s.at, to: s.to, z: s.push } : null, pull: s && s.pull ? { at: s.at, z: s.pull } : null, zoom: s && s.zoom });
  }
  return out;
}

/* the pip box art at S px: a white-on-black mask (circle, or a square with rounded corners) and a ring (the border, warm
   chalk, with a soft dark outer line) on transparent, both cached under os.tmpdir() by size and shape */
function pipArt(S, shape, k) {
  const dir = path.join(os.tmpdir(), 'vid-pip'); fs.mkdirSync(dir, { recursive: true });
  const mask = path.join(dir, `mask-${shape}-${S}.png`), ring = path.join(dir, `ring-${shape}-${S}.png`), h = S / 2, rr = Math.round(S * .14), bw = Math.max(4, Math.round(6 * k));
  // d = signed distance to the shape's edge (negative inside)
  const d = shape === 'square' ? `(hypot(max(abs(X-${h})-(${h}-${rr}),0),max(abs(Y-${h})-(${h}-${rr}),0))-${rr})` : `(hypot(X-${h},Y-${h})-${h})`;
  if (!fs.existsSync(mask)) execFileSync('ffmpeg', ['-v', 'error', '-y', '-f', 'lavfi', '-i', `color=black:s=${S}x${S}`, '-frames:v', '1', '-vf', `format=gray,geq=lum='255*clip(0.5-${d},0,1)'`, mask]);
  if (!fs.existsSync(ring)) execFileSync('ffmpeg', ['-v', 'error', '-y', '-f', 'lavfi', '-i', `color=black:s=${S}x${S}`, '-frames:v', '1', '-vf',
    `format=rgba,geq=r='237':g='227':b='208':a='255*clip(0.5-${d},0,1)*clip(${d}+${bw}+0.5,0,1)'`, ring]);
  return { mask, ring };
}

async function main() {
  const args = parseArgs(process.argv.slice(2));
  const cfg = resolve(args);
  const P = cfg.project;
  // a relative PROJECT.source is relative to the project, not to wherever npm was run from
  const source = args.source ? path.resolve(untilde(args.source))
    : P.source ? path.resolve(cfg.projectDir, untilde(P.source)) : null;
  if (!source || !fs.existsSync(source)) throw new Error('source footage not found (project.js → source, or --source): ' + source);
  const tl = loadTimeline(cfg.projectDir);
  if (!tl) throw new Error('no timeline.json — run: npm run timeline -- --project ' + cfg.slug);

  /* Which cut of the deck this run builds. With revealSets, the set name is always carried into the output
     name: `<slug>-reveal.mp4` alone would not say which cut it is. */
  const sets = P.revealSets || null;
  if (args.reveals && !sets) throw new Error('--reveals needs PROJECT.revealSets in project.js');
  const setName = sets ? (args.reveals || Object.keys(sets)[0]) : null;
  if (setName && !sets[setName]) throw new Error(`unknown reveal set "${setName}"; project.js has: ${Object.keys(sets).join(', ')}`);
  const reveals = setName ? sets[setName] : (P.reveals || []);
  const setTag = setName ? '-' + setName : '';
  if (setName) console.log(`  reveals: set "${setName}" — ${reveals.length} window(s)${args.reveals ? '' : ' (default; --reveals picks another)'}`);

  const inject = defaultInject(cfg);
  inject.TIMELINE = tl;
  /* Captions follow the project (defaultInject only adds them when PROJECT.captions.on), and `--captions off`
     drops them for a run. This used to delete them unconditionally, which was invisible on the deck it was
     written for (dns-resolution renders with captions off and splices its .srt separately) but silently shipped
     a captions-on deck with an empty caption band. */
  if (args.captions === 'off') delete inject.CAPTIONS;
  if (inject.CAPTIONS) console.log(`  captions: burning ${inject.CAPTIONS.groups ? inject.CAPTIONS.groups.length : ''} caption group(s) into both masters`);
  const probe = await openDeck(cfg, { inject });
  /* the split wipe is the default (postgres-for-everything review 3: "the split view transition should be the default in the
     pipeline"): a split window's ramps move the deck's own plate on and off the face, with no dissolve. Only bistro and the
     themes built on it (slate, heap, studio, signed, gitgraph) draw that wipe, so other decks keep the dissolve; split.wipe:
     false opts a window out. */
  const wipeOK = await probe.page.evaluate(() => !!(window.TEMPLATES && window.TEMPLATES.bistro)).catch(() => false);
  reveals.forEach(r => { if (r.split && r.split.wipe == null) r.split.wipe = wipeOK; });
  /* ON windows (over, no split) push instead of dissolving where the theme draws it (slate onPush); wipe: false opts out */
  const pushOK = await probe.page.evaluate(() => !!(window.TEMPLATES && window.TEMPLATES.slate && window.PROJECT && (PROJECT.theme === 'slate' || PROJECT.theme === 'galley' || [].concat(PROJECT.themeBase || []).includes('slate')))).catch(() => false);
  reveals.forEach(r => { if (r.over && !r.split && r.wipe == null) r.wipe = pushOK; });
  await probe.browser.close();
  if (probe.errors.length) throw new Error(probe.errors.join('\n'));
  validateTimeline(tl, probe.slides).forEach(w => console.warn('  warn', w));
  const L = TL.layout(probe.slides, tl, { hold: cfg.hold });
  /* The ramp fades the whole captured frame, plate included, so a ramp that brings the deck back inside a slide's
     push-exit renders it at plateAlpha x (1-out)^3: the outgoing slide swims up out of the footage and is then
     replaced by the next one. Reveal edges and slide windows are both snapped to voice lines, so they collide
     unless the return is put on the boundary itself. Leaving is fine to overlap: both are on their way out. */
  /* An edge a few ms off a slide boundary leaves the frames between them in the wrong layout (postgres-for-everything
     review 3: the hook window ended at 7.600, its next slide started at 7.604, so one frame of the hook's deck version
     flashed before the cut). Every edge within 50 ms of a boundary must sit on it exactly. */
  const offEdge = [];
  reveals.forEach(r => [r.at, r.to, r.at - (r.in ?? .45), r.to + (r.out ?? .45)].forEach(v => L.forEach(e => {
    const d = Math.abs(v - e.start); if (d > .0005 && d < .05) offEdge.push(`${r3(v)}s is ${Math.round(d * 1000)} ms off ${e.id}'s start (${e.start}s)`);
  })));
  if (offEdge.length && !args.force) throw new Error('reveal edges near but not on a slide boundary (a one-frame flash of the wrong layout):\n  ' + offEdge.join('\n  ') + '\n  put them on the boundary, or pass --force');
  reveals.forEach(r => L.forEach(e => {
    if (e.xfOut > 0 && r.to < e.end && r.to + (r.out ?? .45) > e.end - e.xfOut)
      console.warn(`  warn reveal returning at ${r.to}s lands inside ${e.id}'s exit (${r3(e.end - e.xfOut)}-${e.end}s):` +
        ` move it to a slide boundary, or that slide fades up just before it is replaced`);
  }));
  /* A ramp-in runs from at - in to at. If that stretch reaches back into the slide before the one at `at`, the earlier
     slide is captured in its over/alpha layout, and a slide with no over rows draws its whole diagram over the face
     (sessions-vs-jwt review 1: s21's cards floated over the face for the 0.3 s before the subscribe aside). A window
     that opens on a slide boundary takes in: 0 (the next slide cuts in with the face), or starts a ramp inside its slide. */
  reveals.forEach(r => {
    const inn = r.in ?? .45, a = r.at - inn;
    if (inn <= 0) return;
    const prev = L.find(e => a < e.end - .001 && e.end <= r.at + .001 && a >= e.start - .001);
    if (prev) console.warn(`  warn reveal starting at ${r.at}s ramps in from ${r3(a)}s, inside ${prev.id} (ends ${prev.end}s): that slide is drawn over the face. Use in: 0 on the boundary, or start the window ${r3(inn)}s inside its slide`);
  });
  /* A window edge a moment away from a slide boundary leaves a sliver of the full deck: the slide shows for half a
     second between the face and the next slide (ai-concepts, review 4: "it shows a frame for half a second and moves
     to the next"). Put the edge on the boundary instead, or move it a clear 1.5 s inside. */
  reveals.forEach(r => {
    const a = r.at - (r.in ?? .45), b = r.to + (r.out ?? .45);
    L.forEach(e => {
      if (b > e.start && e.end - b > .05 && e.end - b < 1.5) console.warn(`  warn reveal ending at ${r3(b)}s leaves ${r3(e.end - b)}s of ${e.id} before the next slide: end it on the boundary (${e.end}s)`);
      if (a < e.end && a - e.start > .05 && a - e.start < 1.5) console.warn(`  warn reveal starting at ${r3(a)}s shows ${r3(a - e.start)}s of ${e.id} first: start it on the boundary (${e.start}s)`);
    });
  });
  const total = r3(TL.total(L));
  const srcDur = probeDur(source);
  if (total - srcDur > 0.05) console.warn(`  ! deck is ${total}s but the footage is ${r3(srcDur)}s — version B runs past its end`);

  const fps = cfg.fps, [W, H] = [cfg.outWidth, cfg.outHeight];
  /* PROJECT.splice = {at, head, tail}: a clip spliced in at `at` seconds and/or appended at the end.
     PROJECT.cta = {file, at, to, sfx?, sfxAt?, gain?, sting?, stingGain?}: a transparent clip composited over
     version B inside that window, plus an optional sound effect mixed into BOTH masters at sfxAt (default at), and
     an optional `sting` mixed into version B only at `at` (the clip's own sound, when version A shows no clip
     there). (Version A draws the same thing on a slide, so it needs nothing here). Both need their edges on a
     chunk boundary. cta.also = [{at, to}]: more windows that play the same clip and sting (a mid-video "subscribe"
     as well as the closing one); the sfx track is one file for the whole video, so it is not repeated. */
  const inProj = f => path.resolve(cfg.projectDir, untilde(f));
  const sp = P.splice || null, cta = P.cta || null;
  // a cta block without a clip (file + at) only carries the effects track (sfx): no CTA windows (reverse-proxy review 3)
  const ctaWins = cta && cta.file && cta.at != null ? [cta].concat((cta.also || []).map(w => Object.assign({}, cta, w))) : [];
  const ctaOf = c => ctaWins.find(w => c.t0 >= w.at && c.t1 <= w.to) || null;
  const forced = [];
  if (sp && sp.at != null) forced.push(r3(sp.at));
  ctaWins.forEach(w => forced.push(r3(w.at), r3(w.to)));
  let chunks = plan(total, args.chunk || 20, reveals, fps, forced);
  // PROJECT.punch: the project's own default, so the preview and the master punch alike (--punch overrides)
  if (args.punch == null && P.punch) args.punch = P.punch;
  /* --punch: the hero beat of every slide that plays inside a reveal window (clear of its ramps) */
  const punches = !args.punch ? [] : tl.slides.map(s => s.hero && s.beats && s.beats[s.hero] ? s.beats[s.hero][0] : null)
    .filter(t => t != null && reveals.some(r => r.over && t >= r.at + .8 && t <= r.to - 2.2));
  if (punches.length) console.log(`  punch: ${punches.length} punch-in(s) to ${args.punch} on hero beats inside the face windows`);
  // --limit N renders only the first N chunks, into <slug>-part.mp4: a cheap end-to-end check before the full run
  const limit = args.limit ? +args.limit : 0;
  if (limit) chunks = chunks.slice(0, limit);
  const partial = !!limit;
  const only = args.only ? String(args.only).toLowerCase() : null;
  const preset = args.preset || cfg.preset;
  const rate = bitrateCeiling(cfg.maxSize, total, 192e3);
  const x264 = ['-c:v', 'libx264', '-crf', String(cfg.crf), '-preset', preset, '-maxrate', String(rate), '-bufsize', String(2 * rate),
    '-g', String(2 * fps), '-keyint_min', String(2 * fps), '-sc_threshold', '0', '-x264-params', 'open-gop=0', ...COLOR, '-r', String(fps), '-an'];

  /* keyed by the set: two cuts have different chunk boundaries, so chunk 7 of one is not chunk 7 of the other.
     Also keyed by --preview: a draft's chunks are 1920x1080 at 30fps, and a later --resume at full resolution
     would concatenate them into the master without noticing the size change. */
  /* args.preview, not cfg.preview: renderer/config.js consumes `preview` to pick the 1x scale and 30fps but
     never copies the flag onto the cfg it returns, so cfg.preview is always undefined here. Reading it meant
     previewTag was always '' — a draft was captured at preview size and then written to the master's filename
     and the master's chunk dir, which is exactly what the comment above and at the concat step forbid.
     assemble.js and video.js were never affected: they read the flag from their own args/options. */
  const previewTag = args.preview ? '-preview' : '';
  const varTag = Object.values(cfg.vars || {}).map(v => '-' + v).join('');
  const work = path.join(cfg.frameDir, 'dual' + setTag + varTag + previewTag);
  const dirA = path.join(work, 'A'), dirB = path.join(work, 'B'), frames = path.join(work, 'frames');
  const framesCaps = path.join(work, 'caps'), framesOv = path.join(work, 'ov');
  const wantCaps = !!inject.CAPTIONS;
  [work, dirA, dirB].forEach(d => fs.mkdirSync(d, { recursive: true }));
  /* --resume reuses a chunk only if it was made from the same inputs (database-indexes review 3: a resume after a full disk
     picked up the previous preview's chunks with the same numbers, old corner boxes and a different length). Each chunk
     file gets a .key sidecar: the hash of the project's own files (project.js, timeline.json, kit.js, slides) and the
     chunk's plan entry. */
  const projHash = (() => { const h = crypto.createHash('sha1'), d = cfg.projectDir;
    // every script the deck loads from the project root (kit.js, kit-devices.js, code.js …), plus timeline.json and index.html
    fs.readdirSync(d).filter(n => /\.js$/.test(n) || n === 'timeline.json' || n === 'index.html').sort().forEach(n => { const p = path.join(d, n); if (fs.statSync(p).isFile()) h.update(n).update(fs.readFileSync(p)); });
    const sd = path.join(d, 'slides'); if (fs.existsSync(sd)) fs.readdirSync(sd).sort().forEach(n => { const p = path.join(sd, n); if (fs.statSync(p).isFile()) h.update(n).update(fs.readFileSync(p)); });
    return h.digest('hex'); })();
  const keyOf = c => crypto.createHash('sha1').update(projHash + JSON.stringify(c)).digest('hex');
  const fresh = (file, c) => fs.existsSync(file) && fs.existsSync(file + '.key') && fs.readFileSync(file + '.key', 'utf8') === keyOf(c);
  const pad = n => String(n).padStart(4, '0');

  console.log(`dual ${cfg.slug}: ${W}x${H} @ ${fps}fps, crf ${cfg.crf} ${preset}, ceiling ${(rate / 1e6).toFixed(1)} Mbps`);
  console.log(`dual ${cfg.slug}: ${total}s = ${Math.round(total * fps)} frames in ${chunks.length} chunk(s); ` +
    `${chunks.filter(c => c.mode !== 'full').length} reveal chunk(s) get their own B encode, the rest reuse A`);

  const t0 = Date.now();
  for (const c of chunks) {
    const fa = path.join(dirA, pad(c.i) + '.mp4'), fb = path.join(dirB, pad(c.i) + '.mp4');
    /* --only b never encodes A outside 'full' chunks, so it must not capture deck frames for them either: a reveal's
       'none' window (a 12-minute screen recording under one placeholder slide) cost ~20 minutes of capture for nothing. */
    const needA = !(args.resume && fresh(fa, c)) && (only !== 'b' || c.mode === 'full');
    const isCta = !!ctaOf(c);
    const needB = (c.mode !== 'full' || isCta) && !(args.resume && fresh(fb, c));
    if (!needA && !needB) {
      // a cached opaque chunk still owes B its copy of A: a resume after `--only a` left B without one
      if (c.mode === 'full' && !isCta && only !== 'a' && !fresh(fb, c)) { fs.copyFileSync(fa, fb); fs.writeFileSync(fb + '.key', keyOf(c)); }
      console.log(`  chunk ${c.i + 1}/${chunks.length} ${c.mode} — cached`); continue;
    }

    // 'none' chunks show only footage: no deck frames are needed for B, but A still needs them
    const needFrames = needA || (needB && c.mode !== 'none' && c.mode !== 'over' && !isCta);   // 'over' captures its own alpha frames
    if (needFrames) {
      fs.rmSync(frames, { recursive: true, force: true });
      await captureTimeline(cfg, L, { dir: frames, jobs: args.jobs || defaultJobs(), inject, from: c.t0, to: c.t1 });
    }
    /* The deck's captions fade out with the deck, and a 'none' chunk has no deck at all, so B re-adds them
       from their own alpha capture. Only where the deck is not opaque, and only when it carries captions. */
    const needCaps = wantCaps && needB && c.mode !== 'full' && c.mode !== 'over' && only !== 'a';
    if (needCaps) {
      fs.rmSync(framesCaps, { recursive: true, force: true });
      await captureTimeline(cfg, L, { dir: framesCaps, jobs: args.jobs || defaultJobs(), inject, from: c.t0, to: c.t1, transparent: true, capsOnly: true });
    }
    const seq = ['-framerate', String(fps), '-start_number', String(c.f0), '-i', path.join(frames, '%05d.png')];
    const capSeq = needCaps ? ['-framerate', String(fps), '-start_number', String(c.f0), '-i', path.join(framesCaps, '%05d.png')] : [];
    // a 'full' chunk's B is a copy of A, so --only b still has to encode A there
    if (needA && (only !== 'b' || c.mode === 'full')) run([...seq, '-frames:v', String(c.n), '-vf', toYuv(cfg), ...x264, fa]);
    if (needB && only !== 'a') {
      /* Seek by frame index, not by the chunk's nominal seconds. A boundary like 483.24s is 28994.4 frames, so
         `-ss 483.24` lands past frame 28994 and the chunk comes out one frame short of the c.n the deck side
         produced. c.f0/c.n are the authority: every chunk covers exactly the frames between its two boundaries. */
      const ss = r3(c.f0 / fps), dur = r3(c.n / fps);
      /* PROJECT.sourceFit 'contain' letterboxes footage that is not 16:9 instead of cropping it: a 3916x2160 screen
         recording loses ~38px per side to the default cover crop, which cuts into an editor's activity bar
         (projects/tailwind-motion). The default stays 'cover', so every existing project renders as before. */
      const fit = P.sourceFit === 'contain'
        ? `scale=${W}:${H}:force_original_aspect_ratio=decrease:flags=lanczos,pad=${W}:${H}:(ow-iw)/2:(oh-ih)/2:color=black`
        : P.sourceX != null
          /* PROJECT.sourceX: the cover crop centred on this fraction of the source's width instead of its middle. Landscape
             footage on a 9:16 stage keeps only a third of its width, so a face a little right of centre in the recording sat
             well right of centre in the frame (vertical-vs-horizontal-scaling preview 1: "I'm not fully centralized") */
          ? `scale=${W}:${H}:force_original_aspect_ratio=increase:flags=lanczos,crop=w=${W}:h=${H}:x='max(0,min(iw-ow,iw*${P.sourceX}-ow/2))':y='(ih-oh)/2'`
          : `scale=${W}:${H}:force_original_aspect_ratio=increase:flags=lanczos,crop=${W}:${H}`;
      /* reveal `push: 1.06`: a slow push-in on the footage, scale 1 at the window's `at` to `push` at its `to`, held
         through the return ramp. Written against absolute time (the chunk's start + its output frame), so a window cut
         into several chunks zooms as one move. zoompan places its crop on whole pixels, so it runs on a 2x upscale:
         the steps land on half pixels of the output and the move reads smooth instead of shimmering. */
      /* --punch adds an eased bump per hero beat in or near this chunk (in .18 s, held, out .45 s by 1.9 s after it),
         pivoting on the face (split.x, or the frame's centre) instead of the frame's centre */
      const tt = `(${ss}+on/${fps})`;
      const near = punches.filter(p => p > ss - 2.5 && p < ss + dur + .5);
      const bump = near.map(p => `min(1,max(0,(${tt}-${r3(p - .12)})/.18))*min(1,max(0,(${r3(p + 1.9)}-${tt})/.45))`).join('+');
      const zoomF = fx => {
        const terms = [];
        if (c.push && c.push.z !== 1) terms.push(`${r3(c.push.z - 1)}*min(1,max(0,(${tt}-${c.push.at})/${r3(c.push.to - c.push.at)}))`);
        if (bump) terms.push(`${r3(args.punch - 1)}*min(1,${bump})`);
        /* reveal `pull: 1.1`: the zoom-out. The window opens pushed in to `pull` and eases back to 1 over 1.2 s (ease-out
           cubic), so a full-camera moment lands as a pull back from the face instead of a static cut */
        if (c.pull && c.pull.z !== 1) terms.push(`${r3(c.pull.z - 1)}*pow(1-min(1,max(0,(${tt}-${c.pull.at})/1.2)),3)`);
        /* reveal `zoom: 1.1, zoomX: .4`: a constant push held for the whole window, pivoted on zoomX, so the face sits off
           centre with no empty edge (networking-one-tap preview 1: "move the video slightly to the right in overlay") */
        if (c.zoom && c.zoom.z !== 1) terms.push(`${r3(c.zoom.z - 1)}`);
        if (!terms.length) return '';
        const xs = fx === .5 ? 'iw/2-iw/zoom/2' : `max(0,min(iw-iw/zoom,iw*${fx}-iw/zoom/2))`;
        return `scale=${W * 2}:${H * 2}:flags=lanczos,zoompan=z='1+${terms.join('+')}':x='${xs}':y='max(0,min(ih-ih/zoom,ih*.42-ih/zoom/2))':d=1:s=${W}x${H}:fps=${fps},setsar=1`;
      };
      const zp0 = zoomF(c.zoom && !c.push && !c.pull && !bump ? c.zoom.x : (c.push || c.pull) && !bump ? (P.faceX || .5) : (c.split && c.split.x) || P.faceX || .5), zp = zp0 ? ',' + zp0 : '';
      const bg = `[${c.mode === 'none' ? 0 : 1}:v]${fit},fps=${fps},setpts=PTS-STARTPTS${zp}[bg]`;
      const tail = `format=yuv420p,setparams=colorspace=bt709:color_primaries=bt709:color_trc=bt709:range=tv[v]`;
      /* `split: {x, zoom}`: a side-by-side window. The footage is cropped to a third of the frame around the face
         (x = the face's centre as a fraction of the width) and laid on the left third; the rest is a flat plate
         colour, never more footage, or any gap in the deck's plate shows a second copy of the speaker. The deck
         draws the right two thirds. Without split the base is the full-frame footage (`bg`). Source is input 1.
         `split.plate` (an ffmpeg colour) sets that plate: a window edge snapped to the frame grid can leave one frame
         where the deck draws no panel yet, and it should show the deck's own ground, not near-black (projects/php2shell). */
      /* `split: {top, y, zoom}` (vertical decks): the face fills the top `top` fraction of the frame, cropped from the
         footage starting `y` (a fraction of the height) down, and the deck draws its own opaque panel below it
         (projects/mise-version-manager). `dock: 'bottom'` lays the same band across the frame's foot instead, the deck's
         panel above it (vertical-vs-horizontal-scaling preview 2: "Motion graphics should be at the top in split"). */
      const bandY = (sp, fh) => sp.dock === 'bottom' ? H - fh : 0;
      const winBase = sp => {
        if (!sp) return { base: bg, hold: 0 };
        if (sp.top) {
          const fh = Math.round(H * sp.top / 2) * 2, z = sp.zoom || 1;
          const cw = Math.round(W / z / 2) * 2, chh = Math.round(fh / z / 2) * 2;
          const cx = Math.round((W - cw) / 2), cy = Math.max(0, Math.min(H - chh, Math.round(H * (sp.y || 0))));
          return { hold: 0, base: `[1:v]${fit},fps=${fps},setpts=PTS-STARTPTS,crop=${cw}:${chh}:${cx}:${cy},scale=${W}:${fh}:flags=lanczos,` +
            `pad=${W}:${H}:0:${bandY(sp, fh)}:color=0x191619[bg]` };
        }
        const third = Math.round(W / 3 / 2) * 2;
        const cw = Math.round(third / (sp.zoom || 1) / 2) * 2, chh = Math.round(H / (sp.zoom || 1) / 2) * 2;
        const cx = Math.max(0, Math.min(W - cw, Math.round(W * sp.x - cw / 2))), cy = Math.max(0, Math.min(H - chh, Math.round(H * (sp.y || 0))));
        /* split.clean: footage before this second is unusable (a transition baked into the edit), so the face panel
           holds the first clean frame until then instead of showing it; the deck's timing is untouched. */
        const hold = sp.clean > ss ? r3(Math.min(sp.clean - ss, dur)) : 0;
        /* split.freeze: the mirror of clean. From this second the footage is unusable (the recording fades to black into
           the place the intro is spliced), so the face panel holds the last clean frame to the window's end
           (reverse-proxy-lb-gateway, review 6: "a black bar on the left for a second or two" before the intro) */
        const fz = sp.freeze != null && sp.freeze < ss + dur ? r3(sp.freeze - ss) : null;
        if (fz != null && fz <= 0) throw new Error(`split.freeze ${sp.freeze}s is at or before this chunk's start (${ss}s): no clean frame to hold`);
        const freeze = fz != null ? `trim=end=${fz},setpts=PTS-STARTPTS,tpad=stop_duration=${r3(dur - fz + 1 / fps)}:stop_mode=clone,` : '';
        return { hold, base: `[1:v]${fit},fps=${fps},setpts=PTS-STARTPTS,${hold ? `tpad=start_duration=${hold}:start_mode=clone,` : ''}${freeze}${zp0 ? zp0 + ',' : ''}` +
          `crop=${cw}:${chh}:${cx}:${cy},scale=${third}:${H}:flags=lanczos,pad=${W}:${H}:${sp.side === 'right' ? W - third : 0}:0:color=${sp.plate || '0x050913'}[bg]` };
      };
      const onCta = ctaOf(c);
      if (onCta && c.mode !== 'none') throw new Error(`cta window ${onCta.at}-${onCta.to}s overlaps a deck chunk (mode ${c.mode}); it must sit inside a reveal`);
      /* The caption layer goes on last, at full opacity. It is the branch's final input, so its index is just
         however many inputs came before it. capsOver() closes the graph: without captions the branch's last
         filter runs straight into `tail`; with them it is labelled, and the captions are overlaid on it. */
      const capsOver = ci => needCaps
        ? `[dk];[${ci}:v]${toYuv(cfg, 'yuva444p')}[cp];[dk][cp]overlay=0:0:format=auto:eof_action=pass,${tail}`
        : `,${tail}`;
      if (onCta) {
        // footage, then the transparent CTA clip on top, seeked to this chunk's offset into it
        run(['-ss', String(ss), '-t', String(dur), '-i', source, '-ss', String(r3((c.f0 - Math.ceil(onCta.at * fps - 1e-6)) / fps)), '-t', String(dur), '-i', inProj(onCta.file), ...capSeq,
          '-filter_complex', `${bg};[1:v]scale=${W}:${H}:flags=lanczos,setpts=PTS-STARTPTS[ct];[bg][ct]overlay=0:0:format=auto:eof_action=pass` + capsOver(2),
          '-map', '[v]', '-frames:v', String(c.n), ...x264, fb]);
      } else if (c.mode === 'over') {
        /* `over: true` windows: the deck stays on, captured on alpha (stage background and plate cleared, captions
           included), and laid over the footage at full opacity. Slides inside them draw only what should cover the
           footage (a card), so the rest of the frame is the A-roll. A's opaque frames are replaced by this capture. */
        fs.rmSync(frames, { recursive: true, force: true });
        await captureTimeline(cfg, L, { dir: frames, jobs: args.jobs || defaultJobs(), inject, from: c.t0, to: c.t1, transparent: true });
        let { base, hold } = winBase(c.split);
        /* reveal freezeAt (database-indexes review 3): from this second to the window's end the face holds its frame, under the
           slide pushing in over it (he moved as the line ended) */
        if (c.freezeAt != null && !c.split) { const fz = Math.max(0, r3(c.freezeAt - ss));
          base = `[1:v]${fit},fps=${fps},setpts=PTS-STARTPTS,trim=end=${r3(fz + 1 / fps)},setpts=PTS-STARTPTS,tpad=stop_mode=clone:stop_duration=${r3(dur - fz + 1 / fps)}[bg]`; }
        run(['-reinit_filter', '0', ...seq, '-ss', String(hold ? r3(ss + hold) : ss), '-t', String(dur), '-i', source,
          '-filter_complex', `${base};[0:v]${toYuv(cfg, 'yuva444p')}[fg];[bg][fg]overlay=0:0:format=auto:eof_action=pass,${tail}`,
          '-map', '[v]', '-frames:v', String(c.n), ...x264, fb]);
      } else if (c.win) {
        /* the ramp of an over/split window: the window's composite (its alpha capture on the face, or on the split's
           face third + plate) underneath, the opaque deck fading over it, so the cut between layouts is one dissolve */
        fs.rmSync(framesOv, { recursive: true, force: true });
        await captureTimeline(cfg, L, { dir: framesOv, jobs: args.jobs || defaultJobs(), inject, from: c.t0, to: c.t1, transparent: true });
        let { base, hold } = winBase(c.split);
        /* reveal freezeOut (database-indexes review 3: "shows me moving away from the camera during the transition"): the face
           holds the window's last frame while the deck pushes back over it, when he moves right after the line */
        if (c.freeze && !c.split) base = `[1:v]${fit},fps=${fps},setpts=PTS-STARTPTS,trim=end_frame=1,tpad=stop_mode=clone:stop_duration=${r3(dur + 1 / fps)}[bg]`;
        if (c.slide && c.split.top) {
          /* a vertical split meeting an ON window: the footage moves from full frame to the split's band (zoom 1: a shift
             of the band's crop row to the band's top y0), eased like the deck's panel, which closes in from the frame's
             other edge to the band's */
          const fh = Math.round(H * c.split.top / 2) * 2, y0 = bandY(c.split, fh);
          const cy = Math.max(0, Math.min(H - fh, Math.round(H * (c.split.y || 0)))), off = r3(c.f0 / fps - c.t0);
          const p = `min(1,max(0,(t+${off})/${r3(c.t1 - c.t0)}))`, e = `if(lt(${p},.5),4*pow(${p},3),1-pow(-2*${p}+2,3)/2)`;
          const E = c.slide === 'out' ? e : `(1-${e})`;
          base = `color=c=0x191619:s=${W}x${H}:r=${fps}:d=${dur}[cv];[1:v]${fit},fps=${fps},setpts=PTS-STARTPTS[ft];` +
            `[cv][ft]overlay=x=0:y='${y0 - cy}*${E}':eval=frame:shortest=1[bg]`;
          hold = 0;
        } else if (c.slide) {
          /* the face slides between full frame and the split's third: the footage is laid at x = -shift x E(t), E the same
             ease-in-out the deck's panel uses (slate splitWipe), so face and panel move as one. Needs split.zoom 1. */
          const third = Math.round(W / 3 / 2) * 2, shift = Math.round(W * c.split.x - third / 2), off = r3(c.f0 / fps - c.t0);
          const p = `min(1,max(0,(t+${off})/${r3(c.t1 - c.t0)}))`, e = `if(lt(${p},.5),4*pow(${p},3),1-pow(-2*${p}+2,3)/2)`;
          const E = c.slide === 'out' ? e : `(1-${e})`;
          base = `color=c=${c.split.plate || '0x050913'}:s=${W}x${H}:r=${fps}:d=${dur}[cv];[1:v]${fit},fps=${fps},setpts=PTS-STARTPTS[ft];` +
            `[cv][ft]overlay=x='-${shift}*${E}':y=0:eval=frame:shortest=1[bg]`;
          hold = 0;
        }
        /* split.wipe: the deck's own capture already moves between the layouts (its plate grows over the face or shrinks
           off it, core/templates/bistro.js), so the ramp is that capture on the face third with no dissolve over it.
           A dissolve drew both layouts at half strength, and an editor read as see-through (reverse-proxy-lb-gateway, review 6). */
        const fade = c.wipe ? null : c.mode === 'out' ? `fade=t=out:st=0:d=${dur}:alpha=1` : `fade=t=in:st=0:d=${dur}:alpha=1`;
        const ovSeq = ['-framerate', String(fps), '-start_number', String(c.f0), '-i', path.join(framesOv, '%05d.png')];
        run(['-reinit_filter', '0', ...seq, '-ss', String(hold ? r3(ss + hold) : ss), '-t', String(dur), '-i', source, ...ovSeq, ...capSeq,
          '-filter_complex', `${base};[2:v]${toYuv(cfg, 'yuva444p')}[ov];[bg][ov]overlay=0:0:format=auto:eof_action=pass` + (fade
            ? `[wb];[0:v]${toYuv(cfg, 'yuva444p')},${fade}[fg];[wb][fg]overlay=0:0:format=auto:eof_action=pass` : '') + capsOver(3),
          '-map', '[v]', '-frames:v', String(c.n), ...x264, fb]);
      } else if (c.mode === 'morph') {
        /* a pip morph: the face's window travels between two shapes over the opaque deck (ease-in-out cubic): the split's
           face third (a full-height rectangle) ⇄ the pip box (a circle or rounded square in its corner) ⇄ the full frame.
           Each shape is a rectangle + corner radius + the footage's scale and offset inside it, all interpolated, so the
           face stays put in its window while the window moves. The window's edge is a mask drawn per frame (geq, at half
           size, scaled up); the pip ring fades in or out with it. */
        const pp = c.pip, k2 = W / 1920, S = Math.round(pp.size * k2 / 2) * 2, M = Math.round(pp.margin * k2);
        const C = Math.round(H * pp.crop / 2) * 2, pcx = Math.max(0, Math.min(W - C, Math.round(W * pp.x - C / 2))), pcy = Math.max(0, Math.min(H - C, Math.round(H * pp.y - C / 2)));
        const X = pp.corner === 'bl' ? M : W - M - S, Yb = H - (pp.bottom != null ? Math.round(pp.bottom * k2) : M) - S;
        const geo = g => {
          if (g.pip) { const z = S / C; return { x: X, y: Yb, w: S, h: S, r: pp.shape === 'square' ? Math.round(S * .14) : S / 2, z, tx: X - z * pcx, ty: Yb - z * pcy, ring: 1 }; }
          if (g.split && g.split.top) {
            /* a vertical deck's split (face across the top `top` of the frame): the band is the morph's first shape */
            const sp = g.split, fh = Math.round(H * sp.top / 2) * 2, z = sp.zoom || 1, cw = Math.round(W / z / 2) * 2;
            const cx = Math.round((W - cw) / 2), cy = Math.max(0, Math.min(H - Math.round(fh / z / 2) * 2, Math.round(H * (sp.y || 0)))), zz = W / cw;
            const y0 = bandY(sp, fh);
            return { x: 0, y: y0, w: W, h: fh, r: 0, z: zz, tx: -zz * cx, ty: y0 - zz * cy, ring: 0 };
          }
          if (g.split) {
            const sp = g.split, third = Math.round(W / 3 / 2) * 2, z = sp.zoom || 1, cw = Math.round(third / z / 2) * 2, chh = Math.round(H / z / 2) * 2;
            const cx = Math.max(0, Math.min(W - cw, Math.round(W * sp.x - cw / 2))), cy = Math.max(0, Math.min(H - chh, Math.round(H * (sp.y || 0))));
            const x0 = sp.side === 'right' ? W - third : 0, zz = third / cw;
            return { x: x0, y: 0, w: third, h: H, r: 0, z: zz, tx: x0 - zz * cx, ty: -zz * cy, ring: 0 };
          }
          return { x: 0, y: 0, w: W, h: H, r: 0, z: 1, tx: 0, ty: 0, ring: 0 };
        };
        const g0 = geo(c.morph.from), g1 = geo(c.morph.to), m0 = c.morph.m0, mL = r3(c.morph.m1 - m0);
        /* the eased progress at time v (an ffmpeg variable: t in scale/overlay, T in geq), and a field's value at it */
        const ez = v => { const p = `min(1,max(0,(${ss}+${v}-${m0})/${mL}))`; return `if(lt(${p},.5),4*pow(${p},3),1-pow(-2*${p}+2,3)/2)`; };
        const lerp = (k, v, sc = 1) => `(${r3(g0[k] * sc)}+${r3((g1[k] - g0[k]) * sc)}*${ez(v)})`;
        const hw = Math.round(W / 4) * 2, hh = Math.round(H / 4) * 2;   // the mask's half size
        /* the rounded box's signed distance: outside length + the inside term min(max(qx, qy), 0) - r. Without the inside
           term the interior read 0 once the radius reached 0 (the full frame), so the mask gave alpha .5 and the deck
           ghosted over the face for the morph's last frames (websockets-sse-polling preview 3: "glitch when transitioning") */
        const qx = `(abs(X-${lerp('x', 'T', .5)}-${lerp('w', 'T', .25)})-(${lerp('w', 'T', .25)}-${lerp('r', 'T', .5)}))`;
        const qy = `(abs(Y-${lerp('y', 'T', .5)}-${lerp('h', 'T', .25)})-(${lerp('h', 'T', .25)}-${lerp('r', 'T', .5)}))`;
        const sdf = `(hypot(max(${qx},0),max(${qy},0))+min(max(${qx},${qy}),0)-${lerp('r', 'T', .5)})`;
        const bw = Math.max(2, Math.round(3 * k2));   // the ring at half size (6 px at full)
        run(['-reinit_filter', '0', ...seq, '-ss', String(ss), '-t', String(dur), '-i', source,
          '-f', 'lavfi', '-i', `color=c=black:s=${hw}x${hh}:r=${fps}:d=${dur}`, '-f', 'lavfi', '-i', `color=c=black@0:s=${W}x${H}:r=${fps}:d=${dur}`, ...capSeq,
          '-filter_complex',
          `[1:v]${fit},fps=${fps},setpts=PTS-STARTPTS,scale=w='2*trunc(${W}*${lerp('z', 't')}/2)':h='2*trunc(${H}*${lerp('z', 't')}/2)':eval=frame:flags=lanczos[fz];` +
          `[3:v]format=rgba[cv];[cv][fz]overlay=x='${lerp('tx', 't')}':y='${lerp('ty', 't')}':eval=frame:format=auto:shortest=1[fp];` +
          `[2:v]split[m1][m2];[m1]format=gray,geq=lum='255*clip(0.5-${sdf},0,1)',scale=${W}:${H}:flags=bilinear[mk];` +
          `[m2]format=rgba,geq=r='237':g='227':b='208':a='255*${lerp('ring', 'T')}*clip(0.5-${sdf},0,1)*clip(${sdf}+${bw}+0.5,0,1)',scale=${W}:${H}:flags=bilinear[rg];` +
          `[fp][mk]alphamerge[fm];[fm][rg]overlay=0:0:format=auto[bx];` +
          `[0:v]format=yuva444p[dk0];[dk0][bx]overlay=0:0:format=auto:shortest=1` + capsOver(4),
          '-map', '[v]', '-frames:v', String(c.n), ...x264, fb]);
      } else if (c.mode === 'pip') {
        /* view 'pip' (database-indexes review 2): the opaque deck (the slide eases smaller in slate to free the corner) with
           the face in a round or square box. The box is cropped around the face (pip.x/y = its centre as a fraction of the
           frame, pip.crop = the square's side as a fraction of the height), masked, ringed, and slides up into its corner
           over pip.ramp s after the window opens and back down before it closes (ease-out cubic, the deck's own curve). */
        const pp = c.pip, k2 = W / 1920, S = Math.round(pp.size * k2 / 2) * 2, M = Math.round(pp.margin * k2);
        const C = Math.round(H * pp.crop / 2) * 2, cx = Math.max(0, Math.min(W - C, Math.round(W * pp.x - C / 2))), cy = Math.max(0, Math.min(H - C, Math.round(H * pp.y - C / 2)));
        const art = pipArt(S, pp.shape, k2), X = pp.corner === 'bl' ? M : W - M - S, Yb = H - (pp.bottom != null ? Math.round(pp.bottom * k2) : M) - S, R = pp.ramp;
        const T = `(${ss}+t)`, e1 = `(1-pow(1-min(1,max(0,(${T}-${pp.at})/${R})),3))`, e2 = `(1-pow(1-min(1,max(0,(${pp.to}-${T})/${R})),3))`;
        const Y = `${Yb}+${H - Yb + 30}*(1-${e1}*${e2})`;
        run(['-reinit_filter', '0', ...seq, '-ss', String(ss), '-t', String(dur), '-i', source, '-loop', '1', '-i', art.mask, '-loop', '1', '-i', art.ring, ...capSeq,
          '-filter_complex', `[1:v]${fit},fps=${fps},setpts=PTS-STARTPTS,crop=${C}:${C}:${cx}:${cy},scale=${S}:${S}:flags=lanczos,format=rgba[fc];` +
            `[2:v]format=gray,scale=${S}:${S}[mk];[fc][mk]alphamerge[fm];[3:v]format=rgba,scale=${S}:${S}[rg];[fm][rg]overlay=0:0:format=auto[bx];` +
            `[0:v]format=yuva444p[dk0];[dk0][bx]overlay=x=${X}:y='${Y}':eval=frame:format=auto:shortest=1` + capsOver(4),
          '-map', '[v]', '-frames:v', String(c.n), ...x264, fb]);
      } else if (c.mode === 'none') {
        run(['-ss', String(ss), '-t', String(dur), '-i', source, ...capSeq,
          '-filter_complex', needCaps ? `${bg};[1:v]${toYuv(cfg, 'yuva444p')}[cp];[bg][cp]overlay=0:0:format=auto:eof_action=pass,${tail}` : `${bg};[bg]${tail}`,
          '-map', '[v]', '-frames:v', String(c.n), ...x264, fb]);
      } else {
        const fade = c.mode === 'out' ? `fade=t=out:st=0:d=${dur}:alpha=1` : `fade=t=in:st=0:d=${dur}:alpha=1`;
        run(['-reinit_filter', '0', ...seq, '-ss', String(ss), '-t', String(dur), '-i', source, ...capSeq,
          '-filter_complex', `${bg};[0:v]${toYuv(cfg, 'yuva444p')},${fade}[fg];[bg][fg]overlay=0:0:format=auto:eof_action=pass` + capsOver(2),
          '-map', '[v]', '-frames:v', String(c.n), ...x264, fb]);
      }
    }
    if (c.mode === 'full' && !ctaOf(c) && only !== 'a') fs.copyFileSync(fa, fb);   // opaque deck: B is A
    [fa, fb].forEach(f => { if (fs.existsSync(f)) fs.writeFileSync(f + '.key', keyOf(c)); });
    fs.rmSync(frames, { recursive: true, force: true });
    fs.rmSync(framesCaps, { recursive: true, force: true });
    fs.rmSync(framesOv, { recursive: true, force: true });
    const done = c.i + 1, el = (Date.now() - t0) / 1000;
    console.log(`  chunk ${done}/${chunks.length} ${c.mode} ${c.t0}-${c.t1}s (${c.n}f) — ${el.toFixed(0)}s elapsed, eta ${(el / done * (chunks.length - done)).toFixed(0)}s`);
  }

  /* previews never land beside the master: every draft of the video (each look, each cut) goes to the one
     renders/previews/ folder, named by cfg.outName so variants sit side by side without colliding */
  const outDir = args.preview ? cfg.previewDir : cfg.finalDir;
  const base = args.preview ? cfg.outName : cfg.slug;
  fs.mkdirSync(outDir, { recursive: true });
  /* Splicing. The chunks and the two LifeTech Facts clips are all h264 High/5.2, 3840x2160, yuv420p, 60/1, bt709,
     so the video side stream-copies through the concat demuxer. Audio does not: the clips carry 48k AAC while the
     deck renders carry the camera's rate, stream-copied from the source, and concat will not copy across a rate
     change. So the two clips are re-muxed to the source's rate once, and each part's voiceover slice is cut with
     atrim rather than -ss + copy — an AAC frame is ~23ms, so a copied cut cannot land exactly on the splice. */
  const aRate = probeStream(source, 'a:0', ['sample_rate']).sample_rate || '44100';
  const normalise = (src, tagName) => {
    if (!fs.existsSync(src)) throw new Error('splice clip not found: ' + src);
    const v = probeStream(src, 'v:0', ['width', 'height', 'pix_fmt', 'r_frame_rate']);
    const same = +v.width === W && +v.height === H && v.pix_fmt === 'yuv420p' && v.r_frame_rate === fps + '/1';
    const o = path.join(work, tagName + '.mp4');
    if (!same) console.log(`  ! ${path.basename(src)} is ${v.width}x${v.height} ${v.pix_fmt} @ ${v.r_frame_rate} — re-encoding it to match`);
    run(['-i', src, ...(same ? ['-c:v', 'copy'] : ['-vf', `scale=${W}:${H}:force_original_aspect_ratio=decrease:flags=lanczos,pad=${W}:${H}:(ow-iw)/2:(oh-ih)/2,${toYuv(cfg).split(',').slice(1).join(',')}`, ...x264.filter(a => a !== '-an')]),
      '-c:a', 'aac', '-b:a', '192k', '-ar', String(aRate), '-ac', '2', '-movflags', '+faststart', o]);
    return o;
  };
  /* A sound effect laid over the voiceover at an absolute timestamp. This is the only place it can go: nothing
     here calls assembleMp4, so slide `audio` beds never reach these masters — and the CTA slide must not declare
     one anyway, because renderer/timeline.js drops every beat on a slide that has one. The per-part audio step
     below already re-encodes, so mixing costs nothing extra, and both masters get it from the same file. */
  const sfx = !partial && cta && cta.sfx ? inProj(varTag ? cta.sfx.replace(/(\.\w+)$/, varTag + '$1') : cta.sfx) : null;
  if (sfx && !fs.existsSync(sfx)) throw new Error('cta.sfx not found: ' + sfx);
  const sfxAt = sfx ? r3(cta.sfxAt != null ? cta.sfxAt : cta.at) : null;
  const sfxGain = cta && cta.gain != null ? cta.gain : 1;
  const sfxDur = sfx ? probeDur(sfx) : 0;
  const sting = !partial && cta && cta.sting ? inProj(cta.sting) : null;
  if (sting && !fs.existsSync(sting)) throw new Error('cta.sting not found: ' + sting);
  const stingGain = cta && cta.stingGain != null ? cta.stingGain : 1;   // a full-length effects track spans the splice, so every part it overlaps gets its slice
  const head = !partial && sp && sp.head ? normalise(inProj(sp.head), 'head') : null;
  const tailClip = !partial && sp && sp.tail ? normalise(inProj(sp.tail), 'tail') : null;
  const cutAt = !partial && sp && sp.at != null ? r3(sp.at) : null;

  /* previewTag in the filename too: --preview is a review draft, and a draft must never occupy the master's name.
     Without it the half-size pass writes renders/final/<slug>.mp4 and the deliverable looks finished at 960x540. */
  const written = [];
  for (const [tag, dir, name] of [['A', dirA, base + varTag + previewTag + (partial ? '-part' : '')],
    ['B', dirB, base + '-reveal' + setTag + varTag + previewTag + (partial ? '-part' : '')]]) {
    if (only && only !== tag.toLowerCase()) continue;
    const groups = cutAt == null ? [chunks] : [chunks.filter(c => c.t1 <= cutAt), chunks.filter(c => c.t0 >= cutAt)];
    if (groups.some(g => !g.length)) throw new Error(`splice.at ${cutAt}s is not a chunk boundary`);
    const parts = [], scratch = [];
    if (cutAt == null && head) parts.push(head);
    groups.forEach((g, gi) => {
      const list = path.join(work, `concat-${tag}-${gi}.txt`);
      fs.writeFileSync(list, g.map(c => `file '${path.join(dir, pad(c.i) + '.mp4')}'`).join('\n') + '\n');
      const silent = path.join(work, `${tag}-${gi}-v.mp4`);
      run(['-f', 'concat', '-safe', '0', '-i', list, '-c', 'copy', silent]);
      const a = r3(g[0].f0 / fps), b = r3(g[g.length - 1].f1 / fps), part = path.join(work, `${tag}-${gi}.mp4`);
      const onSfx = sfx != null && sfxAt < b && sfxAt + sfxDur > a;
      const sfxSkip = onSfx ? Math.max(0, r3(a - sfxAt)) : 0, sfxDelay = onSfx ? Math.max(0, Math.round((sfxAt - a) * 1000)) : 0;
      /* apad: the footage can be shorter than the deck (a deck that ends on an outro card outlives the
         recording), and amix's duration=first would then cut a bed short too. Padding to the part's own
         length is a no-op when the audio already reaches the end. */
      /* PROJECT.voEnd: the footage's sound stops there (a 40 ms fade) while the deck runs on, e.g. an outro card cut in
         straight after the last word with none of the room tone after it (where-api-keys-live preview 2) */
      const voEnd = P.voEnd != null && +P.voEnd < b ? r3(Math.max(0, +P.voEnd - a)) : null;
      const vo = `[1:a]atrim=${a}:${b},asetpts=PTS-STARTPTS,aformat=channel_layouts=stereo${voEnd != null ? `,afade=t=out:st=${voEnd}:d=0.04` : ''},apad=whole_dur=${r3(b - a)}`;
      // duration=first keeps the part exactly as long as it was, so the frame-exact concat is untouched
      const mute = tag === 'B' ? muteExpr(g, a, b) : null;
      const stings = tag === 'B' && sting != null ? ctaWins.filter(w => w.at >= a && w.at < b) : [];
      const mixIn = ['[vo]'], chains = [vo + '[vo]'];
      if (onSfx) {
        chains.push(`[2:a]atrim=start=${sfxSkip},asetpts=PTS-STARTPTS,aresample=${aRate},aformat=channel_layouts=stereo,volume=${sfxGain},adelay=${sfxDelay}:all=1` +
          `${mute ? `,volume=0:enable='${mute}'` : ''}[sx]`);
        mixIn.push('[sx]');
      }
      stings.forEach((w, k) => {
        chains.push(`[${(onSfx ? 3 : 2) + k}:a]aresample=${aRate},aformat=channel_layouts=stereo,volume=${stingGain},adelay=${Math.round((w.at - a) * 1000)}:all=1[st${k}]`);
        mixIn.push(`[st${k}]`);
      });
      const af = mixIn.length > 1 ? `${chains.join(';')};${mixIn.join('')}amix=inputs=${mixIn.length}:duration=first:normalize=0,alimiter=limit=0.6:attack=0.1:level=disabled[a]` : `${vo}[a]`;   // laravel-rust-go preview 7: a click on a loud word (s39) reached +3.9 dBFS after the AAC encode at 0.7 and 1 ms; at 0.1 ms (alimiter's minimum) clicks still overshot to -0.2, so the ceiling is 0.6 (-4.4 dBFS). laravel-rust-go preview 4: a click transient got through the 5 ms attack at 0.75 (-0.8 dBTP), so 1 ms and 0.7. The limiter: sfx raised for laravel-rust-go preview 2 peaked at +2.5 dB on the voice (clipped). alimiter holds sample peaks only; intersample peaks and the AAC encode added ~1.7 dB (preview 3 measured +0.7 dBTP at a 0.89 ceiling), so the ceiling is -2.5 dBFS for a true peak under -1
      run(['-i', silent, '-i', source, ...(onSfx ? ['-i', sfx] : []), ...stings.flatMap(() => ['-i', sting]), '-filter_complex', af,
        '-map', '0:v:0', '-map', '[a]', '-c:v', 'copy', '-c:a', 'aac', '-b:a', '192k', '-ar', String(aRate), part]);
      if (onSfx) console.log(`  + ${path.basename(sfx)} mixed at ${sfxAt}s (part ${tag}-${gi}, gain ${sfxGain}${mute ? ', muted under the face' : ''})`);
      stings.forEach(w => console.log(`  + ${path.basename(sting)} mixed at ${w.at}s (part B-${gi}, gain ${stingGain})`));
      fs.rmSync(silent, { force: true });
      /* PROJECT.trimHead: seconds of room tone cut off the master's first part so it opens on his first word
         (networking-one-tap preview 2: "immediately the video starts I should start talking"). Only the opening part
         is re-encoded (an exact cut cannot be a stream copy); timeline, reveals and splice keep their recording times. */
      const trimHead = gi === 0 && !partial && P.trimHead > 0 ? r3(+P.trimHead) : 0;
      if (trimHead) {
        const cut = path.join(work, `${tag}-${gi}-trim.mp4`);
        run(["-ss", String(trimHead), "-i", part, ...x264.filter(x => x !== "-an"), "-c:a", "aac", "-b:a", "192k", "-ar", String(aRate), cut]);
        fs.renameSync(cut, part);
        console.log(`  - first ${trimHead}s trimmed (part ${tag}-${gi})`);
      }
      parts.push(part); scratch.push(part);
      if (gi === 0 && cutAt != null && head) parts.push(head);
    });
    if (tailClip) parts.push(tailClip);
    const out = path.join(outDir, name + '.mp4'); written.push(out);
    const fl = path.join(work, 'final-' + tag + '.txt');
    fs.writeFileSync(fl, parts.map(f => `file '${f}'`).join('\n') + '\n');
    run(['-f', 'concat', '-safe', '0', '-i', fl, '-c', 'copy', '-movflags', '+faststart', out]);
    scratch.forEach(f => fs.rmSync(f, { force: true }));
    const MB = (fs.statSync(out).size / 1e6).toFixed(0);
    console.log(`done ${tag} → ${path.relative(cfg.root, out)}  ${MB} MB  ${r3(probeDur(out))}s${parts.length > 1 ? ` (${parts.length} parts)` : ''}`);
  }
  /* a finished master clears every preview of the project (renderer/previews.js: "Whenever you render 4k, delete all
     previews"), its own draft and chunk cache included */
  if (!args.preview && !partial) clearPreviews(cfg);
  // a new preview replaces the older ones (renderer/previews.js clearOlderPreviews); this run's chunk cache stays for --resume
  if (args.preview && !partial) clearOlderPreviews(cfg, written, [work]);
  console.log(`total ${((Date.now() - t0) / 1000 / 60).toFixed(1)} min`);
  if (!args.preview && !partial) deliver(cfg.projectDir);
}
if (require.main === module) main().catch(e => { console.error(e.message || e); process.exit(1); });
module.exports = { plan, muteExpr };
