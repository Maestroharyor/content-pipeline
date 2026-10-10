/* The auto-fit pass. Text must always fit: this is a gate, not a hope.
   Runs in the page after fonts are ready and after renderSpec(); the renderer calls window.fit()
   and refuses to capture when it returns ok:false. */
(function () {
  const DEGRADE = {
    dropSub:  st => st.classList.add('deg-dropsub'),
    tighten:  st => st.classList.add('deg-tighten'),
    /* Drop the last trimmable item, then any separator it orphaned — a trailing arrow or rule
       left dangling is worse than the overflow it was meant to relieve. */
    trim: st => {
      const l = st.querySelectorAll('[data-trim]');
      if (!l.length) return false;
      const last = l[l.length - 1], parent = last.parentNode;
      last.remove();
      while (parent.lastElementChild && parent.lastElementChild.classList.contains('arrow'))
        parent.lastElementChild.remove();
      return l.length > 1;
    },
  };

  function overflows() {
    const C = window.CANVAS, body = document.getElementById('body');
    if (!body) return 'no #body';
    if (body.scrollHeight > body.clientHeight + 1) return 'body overflows by ' + (body.scrollHeight - body.clientHeight) + 'px';
    /* The clearance above the footer is #body's bottom padding, and content that grows into it does not
       always raise scrollHeight (a flex child with grid rows of 1fr pushed the top-six callout onto the footer
       band and still "fit"). So the last block's bottom is held to the content box explicitly. */
    {
      const kids = body.children, last = kids.length ? kids[kids.length - 1].getBoundingClientRect() : null;
      if (last) {
        const br = body.getBoundingClientRect(), pad = parseFloat(getComputedStyle(body).paddingBottom) || 0;
        const limit = br.bottom - pad;
        if (last.bottom > limit + 1) return 'last block runs into the footer clearance by ' + Math.round(last.bottom - limit) + 'px';
      }
    }
    /* Anything that clips its own overflow hides the damage from a naive height check, so every
       clipping box is tested. scrollHeight still reports the real content height.
       A box that does NOT clip is skipped on that axis: it paints outside itself, so it hides
       nothing, and #body plus the safe-area check below already catch where that ink lands.
       This matters because display type overflows its own line box by a pixel or two — `.h1` at
       line-height 1.04 reports a permanent 2px `tall`, which no type-scale step can ever clear.

       Every element is walked rather than a hand-kept list of classes. The list was the bug: it named
       `.console`, but the box that actually clips a snippet is `.cshell` inside it, so a code line
       running off the right of the window was cut in half and the gate still reported a clean fit.
       A list you have to remember to extend is a list that is wrong the first time someone adds a
       layout, and this one was wrong for two of them at once. */
    for (const el of document.querySelectorAll('#stage *')) {
      /* The decoration layer is deliberately oversized — every device bleeds past the frame on
         purpose (`inset:-20%`) and is clipped by design. It carries no content, so it cannot hide any. */
      if (el.closest('.deco')) continue;
      const cs = getComputedStyle(el);
      if (cs.overflowX !== 'visible' && el.scrollWidth > el.clientWidth + 1)
        return 'wide: ' + (el.className || el.tagName);
      if (cs.overflowY !== 'visible' && el.scrollHeight > el.clientHeight + 1)
        return 'tall: ' + (el.className || el.tagName)
          + ' (' + el.scrollHeight + ' > ' + el.clientHeight + ')';
    }
    const s = C.safe;
    for (const el of document.querySelectorAll('#stage .hdr > *, #stage #body > *, #stage .ftr > *')) {
      const r = el.getBoundingClientRect(), st = document.getElementById('stage').getBoundingClientRect();
      if (r.width === 0 || r.height === 0) continue;   // hidden or collapsed: not a real overflow
      const l = r.left - st.left, t = r.top - st.top;
      if (l < s.l - 1 || l + r.width > s.r + 1) return 'outside safe x: ' + (el.className || el.id);
      if (t < s.t - 1 || t + r.height > s.b + 1) return 'outside safe y: ' + (el.className || el.id);
    }
    return null;
  }

  /* The headline does not shrink with the body.

     `--fit` used to multiply everything, which made the headline unraisable: enlarge it and the
     ladder simply steps down further, ending at the same rendered size with more degradation. But a
     viewer decides in about 1.3 seconds and the headline is the only thing they read in that time,
     so it is the last thing that should give way, not the first. `--hfit` is `--fit` with a floor:
     the body absorbs the compression, which is exactly the order design-rules.md § Hierarchy already
     asks for (item subtitles go first, the entry point goes last). */
  const HFIT_FLOOR = 0.92;
  const setFit = (stage, s) => {
    stage.style.setProperty('--fit', String(s));
    stage.style.setProperty('--hfit', String(Math.max(s, HFIT_FLOOR)));
  };

  /* "trim,trim,trim" reads worse than "trim×3" in a manifest */
  function summarize(list) {
    const out = [];
    for (const d of list) {
      const last = out[out.length - 1];
      if (last && last.name === d) last.n++; else out.push({ name: d, n: 1 });
    }
    return out.map(e => e.n > 1 ? e.name + '\u00d7' + e.n : e.name);
  }

  window.fit = function () {
    const stage = document.getElementById('stage');
    const def = window.LAYOUTS[stage.dataset.layout] || {};
    const scales = (def.fit && def.fit.scales) || [1, 0.94, 0.88, 0.82];
    const degrade = (def.fit && def.fit.degrade) || [];
    const degraded = [];

    /* `trim` is the one step worth repeating: each pass sheds one item, so expand it into as many
       passes as there are items to shed. Everything else fires once. */
    const trimmable = stage.querySelectorAll('[data-trim]').length;
    const steps = degrade.flatMap(d => d === 'trim' ? Array(Math.max(0, trimmable - 1)).fill('trim') : [d]);

    for (const step of [null].concat(steps)) {
      if (step) { DEGRADE[step] && DEGRADE[step](stage); degraded.push(step); }
      for (const s of scales) {
        setFit(stage, s);
        const why = overflows();
        if (!why) return (window.FIT = { ok: true, scale: s, degraded: summarize(degraded), reason: null });
      }
    }
    setFit(stage, scales[scales.length - 1]);
    return (window.FIT = { ok: false, scale: scales[scales.length - 1], degraded: summarize(degraded), reason: overflows() });
  };
})();
