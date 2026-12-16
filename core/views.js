/* Named views: the ways a talking-head video can show the deck and the speaker. A PROJECT.reveals entry may name one with
   `view` instead of spelling out its flags (database-indexes review 2: "rename all of those so that I can make reference to
   them in the pipeline"). Every other reveal field (at, to, in, out, split.x …) still applies and overrides the view's.

     deck          (no reveal)   the full motion graphics, no face
     face          footage only, no graphics at all
     overlay-fade  the face full frame, a dark gradient from the left fading out mid-frame, text on it with no boxes
     overlay-box   the face full frame, every line of text in its own solid box (no gradient)
     split-left    face third on the left, the deck's panel on the right two thirds
     split-right   face third on the right, the deck's panel on the left two thirds
     pip           the full motion graphics with the face in a corner box: pip {corner 'br'|'bl', shape 'round'|'square',
                   size (px at 1920 wide), margin, bottom? (px at 1920 wide from the frame foot: a vertical deck lifts the box above the apps' caption block)}; the box slides up into its corner and the deck eases smaller to make room

   Transitions between views animate (never a dissolve): deck ↔ overlay = the slide pushes off / over the face;
   deck ↔ split = the plate wipes (give the split in/out .4: database-indexes review 3, "always transition the split view
   and not just show"); split ↔ overlay = the face slides to / from its third; deck ↔ pip = the box slides in and out of
   its corner while the deck scales; split → pip (the pip opens exactly where the split ends, split out 0) = the face third
   MORPHS into the corner box; pip → overlay (the overlay opens exactly where the pip ends) = the box grows to full frame
   (scripts/dual-render.js 'morph' chunks).
   Loaded first in the browser (index.html loads project.js before the core scripts) and by renderer/project.js in Node,
   so every consumer sees the plain flags. */
(function (root) {
  const SPLIT = { x: .5, zoom: 1, y: 0, wipe: true };
  const PIP = { corner: 'br', shape: 'round', size: 340, margin: 40, x: .5, y: .5, crop: .72, ramp: .45 };
  const V = {
    face: () => ({ over: false }),
    'overlay-fade': () => ({ over: true, on: true, wipe: true, look: 'fade' }),
    'overlay-box': () => ({ over: true, on: true, wipe: true, look: 'box' }),
    'split-left': () => ({ over: true, split: Object.assign({}, SPLIT, { side: 'left' }) }),
    'split-right': () => ({ over: true, split: Object.assign({}, SPLIT, { side: 'right' }) }),
    pip: () => ({ over: false, in: 0, out: 0, pip: Object.assign({}, PIP) }),
  };
  function normalize(r) {
    if (!r || !r.view) return r;
    const base = V[r.view];
    if (!base) throw new Error(`reveal at ${r.at}s: unknown view "${r.view}" (have: ${Object.keys(V).join(', ')})`);
    const b = base(), out = Object.assign({}, b, r);
    if (b.split) out.split = Object.assign({}, b.split, r.split || {});
    if (b.pip) { out.pip = Object.assign({}, b.pip, r.pip || {}); out.in = 0; out.out = 0; }
    return out;
  }
  function normalizeProject(P) {
    if (!P) return P;
    if (Array.isArray(P.reveals)) P.reveals = P.reveals.map(normalize);
    if (P.revealSets) Object.keys(P.revealSets).forEach(k => { P.revealSets[k] = P.revealSets[k].map(normalize); });
    return P;
  }
  const api = { names: Object.keys(V).concat(['deck']), normalize, normalizeProject, PIP };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  if (root) { root.VIEWS = api; if (root.PROJECT) normalizeProject(root.PROJECT); }
})(typeof window !== 'undefined' ? window : null);
