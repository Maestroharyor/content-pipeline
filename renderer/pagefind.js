/* Phrase search for page captures (scripts/capture-pages.js). Pure, so node:test covers it, and self-contained, so the
   capture script can run the same source inside the page (page.evaluate on the file's text) to build a Range.

   A page's text is a list of text nodes. indexSegments() flattens them into one normalised string (curly quotes made
   straight, every run of whitespace one space, lower case) and keeps, for every character of that string, which
   segment and which offset it came from, so a match maps back to (node, offset) pairs across element boundaries. A
   segment flagged `brk` starts a new block: a space is put between it and the previous one, so "foo</p><p>bar" never
   reads as "foobar". mergeLineRects() turns Range.getClientRects() (one rect per text node per line, often several
   per line) into one rect per line box. */
(function (root) {
  const QUOTES = { '‘': "'", '’': "'", '‚': "'", '‛': "'", '′': "'", '“': '"', '”': '"', '„': '"', '‟': '"', '″': '"' };
  const SKIP = /[­​‌‍⁠﻿]/;   // soft hyphen and zero-width characters
  const SPACE = /[\s   ]/;

  /* one character as the search sees it: '' (dropped), ' ' or the lower-cased, quote-straightened character */
  function normChar(c) {
    if (SKIP.test(c)) return '';
    if (SPACE.test(c)) return ' ';
    return (QUOTES[c] || c).toLowerCase();
  }

  /* a phrase as the search sees it: same rules, trimmed */
  function normalise(s) {
    let out = '';
    for (const c of String(s)) {
      const n = normChar(c);
      if (n === ' ' && (out === '' || out.endsWith(' '))) continue;
      out += n;
    }
    return out.trim();
  }

  /* segments: [{text, brk?}] -> {flat, map}, map[i] = [segment index, offset in that segment's text] */
  function indexSegments(segments) {
    let flat = '';
    const map = [];
    segments.forEach((seg, si) => {
      if (seg.brk && flat !== '' && !flat.endsWith(' ')) { flat += ' '; map.push([si, 0]); }
      const t = String(seg.text);
      for (let k = 0; k < t.length; k++) {
        const n = normChar(t[k]);
        if (n === '') continue;
        if (n === ' ' && (flat === '' || flat.endsWith(' '))) continue;
        flat += n; map.push([si, k]);
      }
    });
    return { flat, map };
  }

  /* every occurrence of phrase in the index: [{start: [seg, off], end: [seg, off exclusive]}] */
  function findAll(index, phrase) {
    const p = normalise(phrase);
    const hits = [];
    if (!p) return hits;
    let i = index.flat.indexOf(p);
    while (i !== -1) {
      const a = index.map[i], b = index.map[i + p.length - 1];
      hits.push({ start: [a[0], a[1]], end: [b[0], b[1] + 1] });
      i = index.flat.indexOf(p, i + 1);
    }
    return hits;
  }

  /* rects: [{x, y, w, h}] (any order, zero-size ones ignored) -> one rect per line, top to bottom. Two rects share a
     line when their vertical overlap is at least half the shorter one's height. */
  function mergeLineRects(rects, pad = 0) {
    const rs = rects.filter(r => r.w > 0.5 && r.h > 0.5).map(r => ({ x: r.x, y: r.y, w: r.w, h: r.h })).sort((a, b) => a.y - b.y || a.x - b.x);
    const lines = [];
    for (const r of rs) {
      const line = lines.find(l => {
        const ov = Math.min(l.y + l.h, r.y + r.h) - Math.max(l.y, r.y);
        return ov >= 0.5 * Math.min(l.h, r.h);
      });
      if (!line) { lines.push({ ...r }); continue; }
      const x0 = Math.min(line.x, r.x), y0 = Math.min(line.y, r.y);
      const x1 = Math.max(line.x + line.w, r.x + r.w), y1 = Math.max(line.y + line.h, r.y + r.h);
      Object.assign(line, { x: x0, y: y0, w: x1 - x0, h: y1 - y0 });
    }
    const round = v => Math.round(v * 10) / 10;
    return lines.sort((a, b) => a.y - b.y || a.x - b.x)
      .map(l => ({ x: round(l.x - pad), y: round(l.y - pad), w: round(l.w + 2 * pad), h: round(l.h + 2 * pad) }));
  }

  const PF = { normChar, normalise, indexSegments, findAll, mergeLineRects };
  if (typeof module !== 'undefined' && module.exports) module.exports = PF;
  else root.PF = PF;
})(typeof window !== 'undefined' ? window : globalThis);
