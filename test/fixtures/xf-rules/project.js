/* test fixture for the probe's transition and capture rules (test/probe-ui.test.js): XFBLANK fires on 02 (its words
   come in half a second after the push, so the frames after the cut are empty) and CAPBLANK on 01 (one window opens away
   from its highlighted phrase, one shows a blank page); 03 is clean */
window.PROJECT = { slug: 'xf-rules', title: 'XFBLANK and CAPBLANK fixture', canvas: 'horizontal', resolution: '1080p', fps: 30, dur: 2, hold: 0,
  captions: { on: false }, bg: { drift: 0 },
  // a pip over 02: its text-free orange bar runs under the face box (VIEWPIP on painted boxes)
  reveals: [{ view: 'pip', at: 2, to: 4, pip: { shape: 'square', corner: 'br', size: 200, margin: 20, scale: 1 } }], brand: {}, assets: { aws: [], brands: [], urls: {} } };
/* the paired push the tracer theme uses (core/templates/tracer.js): the old slide slides off left while the next slides
   in from the right, so 03 is clean and 02's empty frames come from its own late words */
(function () {
  const eio = x => x < .5 ? 2 * x * x : 1 - Math.pow(-2 * x + 2, 2) / 2;
  window.XF_EXIT = (root, type, out, base) => { if (type !== 'push') return base(root, type, out); root.style.transform = `translateX(${(-1920 * eio(out)).toFixed(1)}px)`; };
  window.XF_PAIR = (root, out) => { root.style.transform = `translateX(${(1920 * (1 - eio(out))).toFixed(1)}px)`; };
})();
