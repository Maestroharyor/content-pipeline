/* Brand tokens → CSS custom properties on #stage. window.BRAND is the loaded brands/<slug>/brand.json,
   injected by the renderer before this runs. A layout never names a colour, only a token. */
(function () {
  const B = window.BRAND;
  if (!B) throw new Error('no window.BRAND — the renderer must inject brands/<slug>/brand.json');
  const stage = document.getElementById('stage');
  for (const k in (B.tokens || {})) stage.style.setProperty('--c-' + k, B.tokens[k]);
  const f = B.fonts || {};
  if (f.display) stage.style.setProperty('--f-display', f.display);
  if (f.body) stage.style.setProperty('--f-body', f.body);
  if (f.mono) stage.style.setProperty('--f-mono', f.mono);
})();
