/* Transition sounds, placed from the timeline and PROJECT.reveals (alive kit; user, 2026-12-08: "make the editing very
   nice with transitions ... adopt it in our pipeline"). What ten-layers-of-caching 1-2 placed by hand in sfx.extra:

     view change   face <-> deck (over / overlay / split windows): the recorded whoosh, onset on the first moving frame.
                   The deck leaves over [at - in, at] and returns over [to, to + out]; an edge with no ramp moves with the
                   slide push at that boundary, xfDur before it.
     pip           the box slides in over [at, at + ramp] and out over [to - ramp, to]: the whoosh, quieter.
     scene push    a slide boundary on the plain deck (no face change, not a cut, not a continuation): the whoosh.
     card change   a slide boundary inside one face window (the card over his face swaps): the arrow whoosh, soft.

   Nothing where nothing moves: the first frame, an edge where one window hands straight over to the next (the next
   window's own move carries the sound), xf 'cut' slides and continuations (sfx.noRise) stay silent. Pure: returns cues
   for build-sting.js; sfx.js adds them and drops the synth rise they replace. */

const WHOOSH = { f: 'ltf-whoosh.wav', onset: .03 };                 // the channel's whoosh: audible 30 ms into the file
const ARROW = { f: 'mixkit-arrow-whoosh-1491.wav', onset: .21 };    // Mixkit "Arrow whoosh": its swish peaks 210 ms in
const r3 = v => Math.round(v * 1000) / 1000;
const near = (a, b, eps = .05) => Math.abs(a - b) < eps;

function transitionCues(slides, reveals, opts = {}) {
  const xfDur = opts.xfDur ?? .25, dir = opts.dir || '', noRise = opts.noRise || [], total = opts.total ?? Infinity;
  const quiet = slug => noRise.some(k => String(slug).startsWith(String(k)));
  const cue = (s, moveAt, v, why) => ({ s: 'sample', f: dir + s.f, t: r3(moveAt - s.onset), v, why });
  const out = [];
  const R = (reveals || []).filter(r => r && r.to > r.at);
  const startsAt = t => R.some(r => near(r.at, t)), endsAt = t => R.some(r => near(r.to, t));
  R.forEach(r => {
    if (r.pip || r.view === 'pip') {
      const ramp = (r.pip && r.pip.ramp) || .45;
      if (r.at > 0) out.push(cue(WHOOSH, r.at, .6, 'pip in'));
      if (r.to < total - .05) out.push(cue(WHOOSH, r.to - ramp, .6, 'pip out'));
      return;
    }
    const inR = r.in ?? .45, outR = r.out ?? .45;
    // an edge another window hands over to moves with that window (the pip slides, the morph grows): one sound, there
    if (r.at > 0 && !endsAt(r.at)) out.push(cue(WHOOSH, inR > 0 ? r.at - inR : r.at - xfDur, .95, 'deck -> face'));
    if (r.to < total - .05 && !startsAt(r.to)) out.push(cue(WHOOSH, outR > 0 ? r.to : r.to - xfDur, .95, 'face -> deck'));
  });
  const edge = t => R.some(r => near(r.at, t) || near(r.to, t));
  const inFace = t => R.find(r => !(r.pip || r.view === 'pip') && r.at < t - .05 && t < r.to - .05);
  slides.forEach((s, i) => {
    if (i === 0 || s.xf === 'cut' || quiet(s.slug) || edge(s.start)) return;
    const d = s.xfDur ?? xfDur;
    if (inFace(s.start)) out.push(cue(ARROW, s.start - d, .3, 'card change'));
    else out.push(cue(WHOOSH, s.start - d, .8, 'scene push'));
  });
  // two moves within 0.25 s are one gesture: keep the louder
  const kept = [];
  out.filter(c => c.t >= 0).sort((a, b) => a.t - b.t).forEach(c => {
    const prev = kept[kept.length - 1];
    if (prev && c.t - prev.t < .25) { if (c.v > prev.v) kept[kept.length - 1] = c; return; }
    kept.push(c);
  });
  return kept;
}

/* a project that still places its own whooshes in sfx.extra (the caching videos) keeps them, so nothing doubles */
const handPlaced = extra => (extra || []).some(c => c && c.s === 'sample' && /whoosh/i.test(c.f || ''));

module.exports = { transitionCues, handPlaced, WHOOSH, ARROW };
