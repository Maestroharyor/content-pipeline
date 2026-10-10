/* The brand header and footer that top and tail every image. Driven entirely by brand.json → chrome. */
(function () {
  const esc = s => String(s == null ? '' : s).replace(/[&<>]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]));
  const markup = p => (window.ASSETS && window.ASSETS[p]) || '';   // inlined SVG, keyed by brand-relative path

  function mode() { return (window.STYLE && window.STYLE.chrome) || 'full'; }

  function header(spec) {
    const m = mode();
    if (m === 'none') return '';
    /* `mark` keeps the brand traceable without a band: the mark alone, in the corner, out of flow. */
    if (m === 'mark') {
      const only = markup(window.BRAND.mark);
      /* `corner-mark`, not `chrome-mark`: #stage already carries `chrome-<mode>` as a class, so an
         element class of the same name made `.chrome-mark svg` a page-wide selector on every
         mark-chrome card — it sized every icon in every tile to 100% of its box. */
      return only ? '<div class="corner-mark">' + only + '</div>' : '';
    }
    /* The slim lockup: the TOPIC's own mark and word on the left, ours small on the right.
       The full band used to open every card with our name and tagline, which the reader already knows
       by the time they are looking at the image and which costs 150px of a 1350px card. The reference
       cards that stop a scroll open with the technology instead — the JS square, the React atom — so
       the first thing read says what this is about. We stay traceable through the footer, which is
       untouched, and through the mark in the corner here. */
    const B = window.BRAND;
    const topicIcon = spec.mark || spec.topic;
    const svg = window.icon(topicIcon, spec.topic) || '';
    const bleeds = svg && window.iconBleeds(topicIcon, spec.topic);
    const hex = svg && !bleeds ? window.iconHex(topicIcon, spec.topic) : null;
    const tile = svg
      ? '<div class="topic' + (bleeds ? ' bleed' : '') + (hex ? ' own' : '') + '"'
        + (bleeds ? '' : ' style="--tint:' + (hex || 'var(--c-accent)') + '"') + '>' + svg + '</div>'
      : '';
    const word = spec.topic ? '<b>' + esc(spec.topic) + '</b>' : '';
    const mark = markup(B.mark);
    return '<div class="hdr slim">' + tile + word
      + (mark ? '<div class="mark">' + mark + '</div>' : '') + '</div>';
  }

  /* Handle pills. Landscape and 9:16 have less room, so the family decides how many survive
     and whether the handle text shows at all — the glyph alone still reads. */
  function footer() {
    /* The footer is the one piece of chrome a style may not drop. Handles appear on every standalone
       design so nothing circulates untraceable, and `none` is already coerced to `mark` above for
       anything that is not a carousel — so the only render that legitimately has no footer is a
       mid-carousel slide. `mark` used to fall through this guard, which shipped every `editorial`
       card with no handles and no way back to the account. */
    if (mode() === 'none') return '';
    const B = window.BRAND, c = B.chrome || {}, fam = window.CANVAS.family;
    const cap = { portrait: 5, square: 5, 'portrait-tall': 5, landscape: 6 }[fam];
    const all = (B.handles || []).slice(0, cap);
    if ((B.handles || []).length > all.length)
      (window.CHROME_DROPPED = window.CHROME_DROPPED || []).push(
        ...(B.handles || []).slice(cap).map(h => h.net));
    /* Networks that share a handle share a pill. lifetechfacts is `@lifetechfacts` on YouTube,
       Instagram and Facebook, and printing that three times spent most of the band saying the same
       thing again. Three glyphs, one handle — and the freed width is what lets the text survive on
       cards that would otherwise drop to glyph-only pills.
       Grouped on the handle with its @ and case removed, because the same account is written
       `@lifetechfacts` on one network and `lifetechfacts` on another. */
    const groups = [];
    for (const h of all) {
      const key = String(h.handle || '').replace(/^@/, '').toLowerCase();
      const found = key && groups.find(g => g.key === key);
      if (found) found.handles.push(h);
      else groups.push({ key: key, handles: [h] });
    }
    /* Four labelled pills do not fit beside the follow block. Past three, the glyphs carry it and the
       handle itself moves to the footer's second line, where it is read once rather than four times.
       Counted in pills, not in networks: three networks in two pills still fits with its text. */
    const withText = groups.length <= 3 && fam !== 'portrait-tall';
    const glyphOf = h => h.icon === 'linkedin' || h.net === 'linkedin'
      ? '<span class="in">in</span>' : (window.icon('brand:' + (h.icon || h.net)) || '');
    const nets = groups.map(g =>
      '<div class="net">' + g.handles.map(glyphOf).join('')
      /* The shared handle is printed in the form the first network in brand.json uses. */
      + (withText ? '<b>' + esc(g.handles[0].handle) + '</b>' : '') + '</div>').join('');
    const mark = markup(B.markLight || B.mark);
    /* When the pills go glyph-only, the second line has to say where to actually find them. */
    const sub = (!withText && B.commonHandle) ? B.commonHandle : B.footerTagline;
    return '<div class="ftr">'
      + (mark ? '<div class="mark">' + mark + '</div>' : '')
      + '<div class="who"><div class="t1">' + esc(c.footerTitle || 'Follow for more') + '</div>'
      + (sub ? '<div class="t2">' + esc(sub) + '</div>' : '') + '</div>'
      + '<div class="nets">' + nets + '</div></div>';
  }

  window.CHROME = { header, footer, esc, markup, mode };
})();
