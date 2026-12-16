#!/usr/bin/env node
/* Layout probe: loads the deck, steps every slide to t=0.5 and t=1 and reports elements that leave the safe
   margins, overflow their box, or throw, and (both canvases) text a viewer cannot read: CONTRAST under WCAG AA against
   the paper it sits on, TINY type, TIGHT text crowding its panel's edge;
   NEST a box (or, in a drawn SVG scene, a text, image or rect) closer than 8 px to the edge of the box that holds it (data-ill opts a drawn illustration out); and on a thumbnail project (PROJECT.thumbs) text or logos
   YouTube crops or covers (THUMB-SAFE/BADGE/HOVER, GRID.thumb) or too small to read small (THUMB-SMALL). Exit code 1 when anything is wrong. */
const { resolve } = require('../renderer/config');
const { parseArgs } = require('../renderer/args');
const { openDeck } = require('../renderer/browser');
const contrast = require('../renderer/contrast');
const args = parseArgs(process.argv.slice(2));
const cfg = resolve(args);

const SEL = ['.eyebrow', '.h1', '.foot', '.sub', '.chip', '.badge', '.rowbar', '.panel', '.code', '.aws', '.cbar', '.stack',
  '.hrow', '.bbox', '.node', '.chk', '.cmp', '.vpc', '.aws-menu', '.aws-modal', '.aws-flash'];
// smallest text a phone viewer can read at arm's length on the 1080-wide stage (project.probe.minPx overrides)
const MINPX = 28;
// readable text on every canvas (worst-week review 1: a stamp that vanished on the desk, labels jammed to the edge):
// WCAG AA 4.5:1 (3:1 for large text: 24px bold or 32px), no type under READ_PX stage px, text at least TIGHT_PX inside its panel
const READ_PX = 16, TIGHT_PX = 6;
const CLIP = ['.rowbar', '.chip', '.badge', '.aws-btn', '.aws-bill .bl', '.chk .tx'];

(async () => {
  const { browser, page, errors, slides } = await openDeck(cfg, { scale: 1 });   // review tooling works in CSS px / downscaled tiles: 1x is enough
  const bad = [];
  // the colour maths, shared with the test (renderer/contrast.js), defined in the page from its source
  await page.evaluate(`window.__contrast = (() => { ${Object.values(contrast).map(f => f.toString()).join('\n')}
    return { ${Object.keys(contrast).join(', ')} }; })()`);
  const P = cfg.project.probe || {};
  const sel = SEL.concat(P.sel || []);
  // project.probe.deep: selectors to overflow-check even though they are overflow:hidden (the property that makes
  // clipping invisible). project.probe.clip: extra selectors to test for horizontally truncated text.
  const deep = P.deep || [], clip = CLIP.concat(P.clip || []);
  for (const s of slides) {
    for (const t of [0.5, 1]) {
      const r = await page.evaluate((id, tt, sel, deep, clip, mobile, minpx, illus, READ_PX, TIGHT_PX, hookSel, thumbSkip, crop) => {
        window.setFrame(id, tt);
        const out = [];
        const sl = document.getElementById(id);
        sel.forEach(q => sl.querySelectorAll(q).forEach(e => {
          const cs = getComputedStyle(e);
          if (parseFloat(cs.opacity) < 0.03) return;
          const b = e.getBoundingClientRect();
          if (b.width < 2 || b.height < 2) return;
          const nm = e.id || e.className.toString().slice(0, 26);
          const S = window.GRID.safe;
          if (tt === 1 && (b.left < S.l || b.right > S.r || b.top < S.t || b.bottom > S.b))   // entrances may start off-grid mid-motion
            out.push('MARGIN ' + nm + ' [' + [b.left, b.top, b.right, b.bottom].map(Math.round).join(',') + ']');
          if ((cs.overflow !== 'hidden' || deep.some(q => e.matches(q))) && !e.classList.contains('aws-tbl')) {
            if (e.scrollWidth > e.clientWidth + 3) out.push('OVERFLOW-X ' + nm + ' ' + e.scrollWidth + '>' + e.clientWidth);
            if (e.scrollHeight > e.clientHeight + 8 && !e.classList.contains('vpc')) out.push('OVERFLOW-Y ' + nm + ' ' + e.scrollHeight + '>' + e.clientHeight);
          }
        }));
        // text clipped inside console cells / rowbars (side-nav links ellipsize on purpose, so they are not checked)
        sl.querySelectorAll(clip.join(', ')).forEach(e => {
          if (parseFloat(getComputedStyle(e).opacity) < .03) return;
          if (e.scrollWidth > e.clientWidth + 3) out.push('CLIP ' + (e.id || e.className.toString().slice(0, 20)) + ' "' + e.textContent.trim().slice(0, 24) + '" ' + e.scrollWidth + '>' + e.clientWidth);
        });
        /* readability on every canvas, at the end pose: each visible text run outside a drawn UI (project.probe.illus) */
        if (tt === 1) {
          const { parseColor: rgba, composite: over, contrastRatio, minContrast } = window.__contrast;
          const stageBg = rgba(getComputedStyle(document.getElementById('stage')).backgroundColor) || [0, 0, 0, 1];
          const ownTxt = e => [...e.childNodes].filter(n => n.nodeType === 3 && n.textContent.trim());
          sl.querySelectorAll('*').forEach(e => {
            const tn = ownTxt(e); if (!tn.length || e.closest('svg,.bgfx,.fx-emoji,.fx-burst,.caps') || (illus && e.closest(illus))) return;
            let vis = true, op = 1; for (let x = e; x && x !== sl; x = x.parentElement) { const c = getComputedStyle(x);
              if (c.display === 'none' || c.visibility === 'hidden') { vis = false; break; } op *= parseFloat(c.opacity); }
            const b = e.getBoundingClientRect(); if (!vis || op < .5 || b.width < 2 || b.height < 2) return;
            const cs = getComputedStyle(e), fg = rgba(cs.color); if (!fg || fg[3] < .5) return;
            const nm = (e.id || e.className.toString().slice(0, 20) || e.tagName.toLowerCase()) + ' "' + e.textContent.trim().slice(0, 18) + '"';
            const px = parseFloat(cs.fontSize) * (e.offsetWidth ? b.width / e.offsetWidth : 1);
            if (px < READ_PX - .5) out.push('TINY ' + nm + ' ' + px.toFixed(1) + 'px');
            // the paper under the text: the nearest ancestor with a solid enough fill; a gradient or image fill is unknown, so skip
            let bg = null, panel = null;
            for (let x = e; x; x = x.parentElement) { const c = getComputedStyle(x), k = rgba(c.backgroundColor);
              if (c.backgroundImage !== 'none' && (!k || k[3] < .5)) return;
              if (k && k[3] >= .5) { bg = k[3] < 1 ? over(k, stageBg) : k; panel = x; break; } }
            bg = bg || stageBg;
            const ratio = contrastRatio(fg, bg);
            if (ratio < minContrast(px, parseInt(cs.fontWeight, 10))) out.push('CONTRAST ' + nm + ' ' + ratio.toFixed(2) + ':1');
            // an inline highlight (a marked word inside a line) hugs its text on purpose: only block panels are checked
            if (panel && panel !== sl && panel.id !== 'stage' && !panel.classList.contains('slide') && getComputedStyle(panel).display !== 'inline') {
              const r = document.createRange(); r.setStartBefore(tn[0]); r.setEndAfter(tn[tn.length - 1]);
              const t2 = r.getBoundingClientRect(), p2 = panel.getBoundingClientRect(), k = p2.width / (panel.offsetWidth || p2.width);
              const gap = Math.min(t2.left - p2.left, p2.right - t2.right, t2.top - p2.top, p2.bottom - t2.bottom) / (k || 1);
              if (t2.width && gap < TIGHT_PX - .5) out.push('TIGHT ' + nm + ' ' + gap.toFixed(1) + 'px from its panel edge');
            }
          });
        }
        /* OVERLAP (reverse-proxy review 2, "No overlap. Add to pipeline"): no text may run into other text (a pill laid on
           a pill, a chip over code), and no drawn line (a diagram edge) may cross a label. Text is measured as its words
           (a range), clipped by any overflow-hidden ancestor (code scrolled out of an editor is not on screen), at both
           probe times. A run inside the same block as the other (a word inside its own line) is not a collision. */
        {
          const runs = [];
          sl.querySelectorAll('*').forEach(e => {
            const tn = [...e.childNodes].filter(n => n.nodeType === 3 && n.textContent.trim());
            if (!tn.length || e.closest('svg,.bgfx,.fx-emoji,.fx-burst,.caps')) return;
            let op = 1; for (let x = e; x && x !== sl; x = x.parentElement) { const c = getComputedStyle(x);
              if (c.display === 'none' || c.visibility === 'hidden') return; op *= parseFloat(c.opacity); }
            if (op < .5) return;
            const rg = document.createRange(); rg.setStartBefore(tn[0]); rg.setEndAfter(tn[tn.length - 1]);
            let b = rg.getBoundingClientRect(); if (b.width < 2 || b.height < 2) return;
            b = { l: b.left, t: b.top, r: b.right, b: b.bottom };
            const raw = Object.assign({}, b);
            for (let x = e.parentElement; x && x !== sl; x = x.parentElement) { if (getComputedStyle(x).overflow === 'visible') continue;
              const q = x.getBoundingClientRect(); b = { l: Math.max(b.l, q.left), t: Math.max(b.t, q.top), r: Math.min(b.r, q.right), b: Math.min(b.b, q.bottom) }; }
            /* CLIP (undo-git review 1, "page C · the bug" cut off by its tile): text a box cuts off is overflow too. Editors,
               terminals and pages scroll by design, so they are exempt. */
            const cut = Math.max(b.l - raw.l, raw.r - b.r, b.t - raw.t, raw.b - b.b);
            if (cut > 2 && !e.closest('.bs-term,.bs-vsc,.bs-chrome,.aws,.gg-win') && !(illus && e.closest(illus)) && !(crop && e.closest(crop))) out.push('CLIP ' + (e.id || e.className.toString().slice(0, 20) || e.tagName.toLowerCase()) + ' "' + e.textContent.trim().slice(0, 22) + '" cut by ' + cut.toFixed(0) + 'px');
            /* CLIP-UI (localhost review 1: "sudo ifconfig lo0 alias 127.0.0.2 / up" wrapped and the next command was cut in
               half at the terminal's bottom edge): editors and terminals scroll, but a line they show must be whole, never
               half under the edge and never running off the side (code is never cut) */
            /* project.probe.wrapOk (database-indexes 9:16, the user's call 2026-11-25: "Wrap like a narrow terminal"): terminals
               matching it may wrap their long lines and clip a dash rule to the column */
            const wrapOk = ((window.PROJECT || {}).probe || {}).wrapOk;
            if (!(wrapOk && e.closest(wrapOk.join(','))) && !(crop && e.closest(crop)) && e.closest('.bs-term,.bs-vsc') && !e.closest('.sb,.vt,.tb,.tabs,.bc') && (raw.r - b.r > 2 || (raw.b - b.b > 2 && raw.t < b.b - 4) || (b.t - raw.t > 2 && raw.b > b.t + 4)))
              out.push('CLIP-UI ' + (e.id || e.className.toString().slice(0, 20) || e.tagName.toLowerCase()) + ' "' + e.textContent.trim().slice(0, 22) + '" cut at the window edge');
            if (b.r - b.l < 2 || b.b - b.t < 2) return;
            runs.push({ e, b, nm: (e.id || e.className.toString().slice(0, 20) || e.tagName.toLowerCase()) + ' "' + e.textContent.trim().slice(0, 22) + '"' });
          });
          // the block a run belongs to: its nearest positioned item (a card, chip, tile, window), so two lines of one card never collide
          /* a thumbnail hook's lines are one heading too (.pt-title, the -thumbs kits): its tight stack is drawn on purpose, so it neither collides with itself nor spills */
          const block = e => { if (e.closest('.pt-title')) return 'heading'; for (let x = e; x && x !== sl; x = x.parentElement) { const pa = x.parentElement;
            if (pa && (pa.classList.contains('cf-world') || pa.classList.contains('rows') || pa.classList.contains('content'))) return x; } return e.closest('.eyebrow,.h1') ? 'heading' : e; };   // eyebrow + headline are one heading
          const P2 = 3;
          for (let i = 0; i < runs.length; i++) for (let j = i + 1; j < runs.length; j++) {
            const A = runs[i], Bq = runs[j];
            if (A.e.contains(Bq.e) || Bq.e.contains(A.e) || block(A.e) === block(Bq.e)) continue;
            const w = Math.min(A.b.r, Bq.b.r) - Math.max(A.b.l, Bq.b.l), h = Math.min(A.b.b, Bq.b.b) - Math.max(A.b.t, Bq.b.t);
            if (w > P2 && h > P2) out.push('OVERLAP ' + A.nm + ' × ' + Bq.nm);
          }
          /* SPILL (review 3, "overflow issues, fix all"): text running out of the item that holds it (a card label wider
             than its card). The TIGHT check skips gradient panels, so this measures every run against its item's box. */
          runs.forEach(rn => {
            // name tags under characters, labels under bars and an arrow's own label sit outside their item by design
            if (rn.e.closest('.nm,.cf-bar > b,.bs-arw,.sub-cta,.pt-till,.ix-sp')) return;   // .ix-sp: an interchange swarm item is an invisible canvas, its parts are placed in the world (OVERLAP still checks them); .sub-cta: the subscribe bar's notification menu hangs above the bar by design; .pt-till: papertill's till slides up into place from below its receipt
            const it = block(rn.e); if (typeof it === 'string' || it === rn.e) return;
            const q = it.getBoundingClientRect(), k = q.width / (it.offsetWidth || q.width) || 1;
            const over = Math.max(q.left - rn.b.l, rn.b.r - q.right, q.top - rn.b.t, rn.b.b - q.bottom) / k;
            if (over > 2) out.push('SPILL ' + rn.nm + ' runs ' + over.toFixed(0) + 'px out of ' + (it.id || it.className.toString().slice(0, 20)));
          });
          /* PAD (undo-git review 1, "not enough padding" on a dark card): the TIGHT check above skips gradient panels, so text
             was allowed to touch a glass card's edge. Every run inside an item that shows a fill or a border (a card, a
             panel, a chip) must keep CARD_PAD px from that item's edges, gradients included. */
          const CARD_PAD = 10, shows = x => { const c = getComputedStyle(x); const bg = (c.backgroundColor.match(/[\d.]+/g) || []).map(Number);
            return c.backgroundImage !== 'none' || (bg.length >= 4 ? bg[3] > .3 : bg.length === 3) || parseFloat(c.borderTopWidth) > 0; };
          runs.forEach(rn => {
            if (rn.e.closest('.nm,.cf-bar > b,.bs-arw,.bs-term,.bs-vsc,.bs-chrome,.gg-win,.gg-ref,.gg-file b,.cf-stamp,.sub-cta') || (illus && rn.e.closest(illus))) return;
            const it = block(rn.e); if (typeof it === 'string' || it === rn.e) return;
            let box = null; for (let x = rn.e.parentElement; x && x !== it.parentElement; x = x.parentElement) if (shows(x)) { box = x; break; }
            if (!box || box.classList.contains('slide')) return;
            const q = box.getBoundingClientRect(), k = q.width / (box.offsetWidth || q.width) || 1;
            const gap = Math.min(rn.b.l - q.left, q.right - rn.b.r, rn.b.t - q.top, q.bottom - rn.b.b) / k;
            if (gap > -2 && gap < CARD_PAD - .5) out.push('TIGHT ' + rn.nm + ' ' + gap.toFixed(1) + 'px from its card edge');
          });
          /* LAID (undo-git review 2, "text touching edges"): a commit laid on a panel is its own item, so the PAD check above
             never measured it against the panel under it. Every run whose centre sits on another item's panel (a Git client
             panel, a card) keeps CARD_PAD px from that panel's edges. */
          const panels = [...sl.querySelectorAll('.gg-area,.cf-card')].filter(x => x.offsetWidth && getComputedStyle(x).visibility !== 'hidden');
          runs.forEach(rn => {
            if (rn.e.closest('.nm,.bs-arw,.bs-term,.bs-vsc,.bs-chrome,.gg-win,.sub-cta,.fx-emoji,.cf-stamp,.cf-bubble,.cf-ghost') || (illus && rn.e.closest(illus))) return;
            const cx = (rn.b.l + rn.b.r) / 2, cy = (rn.b.t + rn.b.b) / 2;
            panels.forEach(pn => {
              if (pn.contains(rn.e)) return;
              const q = pn.getBoundingClientRect(); if (cx < q.left || cx > q.right || cy < q.top || cy > q.bottom) return;
              const k = q.width / (pn.offsetWidth || q.width) || 1;
              const gap = Math.min(rn.b.l - q.left, q.right - rn.b.r, rn.b.t - q.top, q.bottom - rn.b.b) / k;
              if (gap < CARD_PAD - .5) out.push('TIGHT ' + rn.nm + ' ' + gap.toFixed(1) + 'px from the edge of the panel under it');
            });
          });
          /* NEST (ci-cd-pipeline preview 2: "Texts and icons in a box shouldn't touch the edge", an inner tinted panel flush
             with its card): a box (fill or border) inside another box keeps NEST_PAD px from the outer box's edges, and in
             drawn SVG scenes every text, image and rect keeps NEST_PAD px inside the smallest filled/stroked rect that holds
             its centre. Drawn UIs (editors, terminals, browsers, project.probe.illus) are measured by their own rules. */
          const NEST_PAD = 8, SK = (document.getElementById('stage').getBoundingClientRect().width / (window.GRID && GRID.w || 1920)) || 1;
          const skipUI = x => x.closest('.bs-term,.bs-vsc,.bs-chrome,.tr-cap,.tr-pn,.gg-win,.sub-cta,.fx-emoji,.cf-stamp,.bgfx,.bs-ground,.gl-g') || (illus && x.closest(illus));
          const vis = x => { const c = getComputedStyle(x); if (c.visibility === 'hidden' || x.getBoundingClientRect().width <= 4) return false;
            for (let y = x; y && y !== sl; y = y.parentElement) if (+getComputedStyle(y).opacity <= .05) return false;   // a faded or not-yet-entered group holds nothing
            return true; };
          [...sl.querySelectorAll('div,span')].filter(x => vis(x) && !skipUI(x) && shows(x) && !x.classList.contains('slide')).forEach(inner => {
            let outer = null; for (let x = inner.parentElement; x && x !== sl; x = x.parentElement) if (shows(x)) { outer = x; break; }
            if (!outer || outer.classList.contains('slide') || skipUI(outer)) return;
            const a = inner.getBoundingClientRect(), q = outer.getBoundingClientRect();
            if (a.width >= q.width - 1 && a.height >= q.height - 1) return;   // a fill layer the size of its parent, not a nested box
            const gap = Math.min(a.left - q.left, q.right - a.right, a.top - q.top, q.bottom - a.bottom) / SK;
            if (gap > -2 && gap < NEST_PAD - .5) out.push('NEST ' + (inner.id || inner.className.toString().slice(0, 20) || 'box') + ' ' + gap.toFixed(1) + 'px from the edge of ' + (outer.id || outer.className.toString().slice(0, 20) || 'its box'));
          });
          sl.querySelectorAll('svg').forEach(svg => {
            if (skipUI(svg) || !vis(svg)) return;
            const boxes = [...svg.querySelectorAll('rect')].filter(r => { const c = getComputedStyle(r); return vis(r) && r.getBBox().width > 24 && (c.fill !== 'none' && !/rgba\(.*,\s*0\)/.test(c.fill) || c.stroke !== 'none'); })
              .map(r => ({ r, b: r.getBoundingClientRect() }));
            const parts = [...svg.querySelectorAll('text,image,rect')].filter(x => vis(x) && !x.closest('[data-out],[data-ill]') && x.getBoundingClientRect().width > 2);   // data-ill: a drawn illustration (a scanner, a laptop), parts flush by design
            parts.forEach(x => {
              const a = x.getBoundingClientRect(), cx = (a.left + a.right) / 2, cy = (a.top + a.bottom) / 2;
              const holder = boxes.filter(o => o.r !== x && cx > o.b.left && cx < o.b.right && cy > o.b.top && cy < o.b.bottom && o.b.width * o.b.height > a.width * a.height * 1.2)
                .sort((m, n) => m.b.width * m.b.height - n.b.width * n.b.height)[0];
              if (!holder) return;
              /* text: 8 px from the sides, 2 px above and below (its box already holds the font's ascent and descent) */
              const q = holder.b, isT = x.tagName === 'text', gx = Math.min(a.left - q.left, q.right - a.right) / SK, gy = Math.min(a.top - q.top, q.bottom - a.bottom) / SK;
              const band = x.tagName === 'rect' && (a.width >= q.width - 4 * SK || a.height >= q.height - 4 * SK);   // a header strip or track spanning its card: flush by design
              const pad = x.tagName === 'image' ? 4 : NEST_PAD;   // a logo inside its own tile sits ~6 px in, like the brand tiles
              const gap = band ? 99 : isT ? (gx < NEST_PAD - .5 ? gx : gy < 1.5 ? gy : 99) : Math.min(gx, gy) < pad - .5 ? Math.min(gx, gy) : 99;
              if (gap > -2 && gap < NEST_PAD - .5 && gap !== 99) out.push('NEST svg ' + x.tagName + (x.tagName === 'text' ? ' "' + x.textContent.trim().slice(0, 18) + '"' : '') + ' ' + gap.toFixed(1) + 'px from the edge of its box');
            });
          });
          /* CLASS (docker-vs-kubernetes review 2): base.css owns .cur (the pointer: absolute, 44 px, hidden) and slate's overlay
             owns .lt (a white logo tile). A theme element reusing either name vanished or turned into a white block. */
          sl.querySelectorAll('.cur:not(:has(svg)), .sl-ov .lt:not(:has(img))').forEach(x => out.push('CLASS ' + (x.closest('[id]') || x).id + ' uses a reserved class (' + (x.classList.contains('cur') ? '.cur = the pointer' : '.lt = the overlay logo tile') + ')'));
          /* PILLCASE (docker-vs-kubernetes review 1: "Always capitalize pills like this"): a pill or badge starts with a capital,
             like a sentence. A first word that is a lowercase name or code (containerd, kubelet, a path, a flag, a command)
             stays as written: the built-in list below plus PROJECT.probe.lower. */
          const LOWER = new Set(['containerd', 'kubelet', 'kubectl', 'npm', 'pnpm', 'npx', 'yarn', 'git', 'pgvector', 'pg_cron', 'pgmq', 'macos', 'ios', 'iphone', 'ipad', 'ebay', 'localhost', 'etcd', 'cri-o', 'runc', 'nerdctl', 'crictl']
            .concat(((window.PROJECT && PROJECT.probe && PROJECT.probe.lower) || []).map(s => s.toLowerCase())));
          sl.querySelectorAll('.cf-chip,.sl-ov .ch').forEach(pe => {
            if (parseFloat(getComputedStyle(pe).opacity) < .5 || !pe.offsetWidth || pe.classList.contains('mono')) return;
            const tx = pe.textContent.replace(/^[^\p{L}\p{N}$./-]+/u, '').trim(); if (!tx) return;
            const w0 = tx.split(/\s+/)[0].replace(/[,:;.!?]+$/, '');
            if (/^\p{Ll}/u.test(tx) && !LOWER.has(w0.toLowerCase()) && !/[./:$_@=\\]|^-|[a-z][A-Z]/.test(w0))
              out.push('PILLCASE ' + (pe.id || pe.className.toString().slice(0, 20)) + ' "' + tx.slice(0, 30) + '" (start with a capital)');
          });
          /* FILEICON (laravel-rust-go preview 1: "Always use material icon for any file type. Add to pipeline"): a file shown
             in an editor tab, breadcrumb, explorer row or file chip carries the icon Material Icon Theme gives it
             (core/icons/material-files.js). Fails: a letter glyph or the blank page where Material has an icon, and a
             tab/crumb/file row naming a file with no icon at all. */
          const MF = window.MATERIAL_FILES, FNAME = /(^|[\s/])([\w.-]+\.[a-z0-9]{1,10}|Makefile|Dockerfile)$/i;
          const seenFi = new Set();
          sl.querySelectorAll('.fi[data-file]').forEach(fi => {
            if (!fi.offsetWidth || getComputedStyle(fi).visibility === 'hidden') return;
            const f = fi.getAttribute('data-file'), mat = MF && MF.iconName(f);
            if (mat && (fi.hasAttribute('data-generic') || !fi.querySelector('svg,img')) && !seenFi.has(f)) { seenFi.add(f); out.push(`FILEICON ${f}: Material has "${mat}", the slide shows ${fi.querySelector('svg') ? 'the blank page' : 'a letter glyph'}`); }
          });
          sl.querySelectorAll('.tab, .bc, [class~="file"], [class~="fname"], [class~="frow"]').forEach(x => {
            if (!x.offsetWidth || parseFloat(getComputedStyle(x).opacity) < .5) return;
            const tx = x.textContent.replace(/[×✕]/g, '').trim(), m = tx.match(FNAME);
            if (!m || x.querySelector('svg,img,.fi') || seenFi.has(m[2])) return;
            // browser tabs and address bars name domains, not files: only editor tabs and crumbs, and explicit file rows
            if (x.matches('.tab, .bc') && !x.closest('.bs-vsc, [class*="vsc"], [class*="editor"], [class*="explorer"]')) return;
            if (/\.(com|org|net|io|dev|app|ai|co|sh)$/i.test(m[2]) && !/^[\w-]+\.sh$/.test(m[2])) return;
            seenFi.add(m[2]); out.push(`FILEICON ${m[2]}: shown with no file icon (${(x.closest("[id]") || x).id || x.getAttribute("class")})`);
          });
          /* AVATAR (laravel-rust-go preview 1, "User A / User B" letter circles: "Always use images in avatars"): a person in a
             UI is a photo. A round chip of 24-160 px holding one or two letters (or nothing) with no image fails. */
          sl.querySelectorAll('*').forEach(x => {
            if (!x.offsetWidth || x.children.length > 1 || x.querySelector('img,svg image,video')) return;
            const cs = getComputedStyle(x), r = x.getBoundingClientRect(), w = r.width / SK, h = r.height / SK;
            if (w < 24 || w > 160 || Math.abs(w - h) > 3 || parseFloat(cs.opacity) < .5 || cs.backgroundImage !== 'none') return;
            const round = /%/.test(cs.borderRadius) ? parseFloat(cs.borderRadius) >= 40 : parseFloat(cs.borderTopLeftRadius) >= w / 2 - 1;
            const named = /avatar|\bav\b|\bava\b|user/i.test(x.getAttribute("class") || "");
            const tx = x.textContent.trim();
            if ((round || named) && /^\p{Lu}{1,2}$/u.test(tx) && !x.closest('.cf-chip')) out.push(`AVATAR ${(x.closest("[id]") || x).id || x.getAttribute("class")} "${tx}": a letter avatar, use a photo`);
          });
          /* ALIGN (docker-vs-kubernetes review 1: "Always centralize or align when needed"): a pill sitting under one block
             (overlapping most of its width, within 160 px below it) lines up with it: left edges, centres or right edges
             within 8 px (a pill laid on a panel, or sharing an edge or centre with any other item, passes). Centre with cls 'cx'. */
          const world = [...sl.querySelectorAll('.cf-world > *')].filter(x => x.offsetWidth && getComputedStyle(x).visibility !== 'hidden' && parseFloat(getComputedStyle(x).opacity) > .5);
          /* COLLIDE (docker-vs-kubernetes review 2: "Fix overlaps", a pill straddling a Terminal and a card): the text
             OVERLAP check above never sees a pill's border running into a panel. A pill either sits fully inside an item
             (laid on it) or clear of it. */
          if (tt === 1) world.filter(x => x.classList.contains('cf-chip')).forEach(pe => {
            const p = pe.getBoundingClientRect();
            world.forEach(o => { if (o === pe || o.contains(pe) || pe.contains(o)) return;
              const q = o.getBoundingClientRect(), w = Math.min(p.right, q.right) - Math.max(p.left, q.left), h = Math.min(p.bottom, q.bottom) - Math.max(p.top, q.top);
              const inside = p.left >= q.left - 2 && p.right <= q.right + 2 && p.top >= q.top - 2 && p.bottom <= q.bottom + 2;
              const over = q.left >= p.left - 2 && q.right <= p.right + 2 && q.top >= p.top - 2 && q.bottom <= p.bottom + 2;
              if (w > 4 && h > 4 && !inside && !over) out.push('COLLIDE ' + (pe.id || 'chip') + ' "' + pe.textContent.trim().slice(0, 22) + '" × ' + (o.id || o.className.toString().slice(0, 20)));
            });
          });
          /* SVGTEXT / SVGSPILL / SVGCLIP (database-indexes review 2: "Always check for overflows and overlaps and prevent"):
             inside drawn scenes (svg.fo-sc and any svg with text) at the end pose: two visible labels overlapping each other,
             a label half on / half off a filled card or panel it was meant to sit in, or a label running off the stage. */
          if (tt === 1) {
            const stg = document.getElementById('stage').getBoundingClientRect(), K = stg.width / 1920;
            const vis = n => { let o = 1; for (let e = n; e && e.tagName && e.tagName.toLowerCase() !== 'svg'; e = e.parentElement) { const cs = getComputedStyle(e); if (cs.display === 'none' || cs.visibility === 'hidden') return 0; o *= parseFloat(cs.opacity); } return o; };
            sl.querySelectorAll('svg.fo-sc').forEach(sv => {
              let T = [...sv.querySelectorAll('text')].filter(t => t.textContent.trim() && vis(t) > .5).map(t => ({ t, r: t.getBoundingClientRect() })).filter(x => x.r.width > 2);
              /* a cropped scene (overflow hidden: a 9:16 data.v showing one part of a wide drawing) hides what lies wholly outside
                 its box; a label the crop cuts in half is still a fault */
              if (getComputedStyle(sv).overflow !== 'visible') { const s = sv.getBoundingClientRect();
                const inBox = x => Math.min(x.r.right, s.right) - Math.max(x.r.left, s.left) > 0 && Math.min(x.r.bottom, s.bottom) - Math.max(x.r.top, s.top) > 0;
                T.filter(inBox).forEach(x => { if (x.r.left < s.left - 2 || x.r.right > s.right + 2 || x.r.top < s.top - 2 || x.r.bottom > s.bottom + 2) out.push('SVGCLIP "' + x.t.textContent.trim().slice(0, 24) + '" cut by the crop'); });
                T = T.filter(inBox); }
              const area = r => Math.max(0, r.width) * Math.max(0, r.height);
              const inter = (a, b) => ({ width: Math.min(a.right, b.right) - Math.max(a.left, b.left), height: Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) });
              const nm = t => '"' + t.textContent.trim().slice(0, 24) + '"';
              for (let i = 0; i < T.length; i++) for (let j = i + 1; j < T.length; j++) {
                if (T[i].t.textContent.trim() === T[j].t.textContent.trim() && Math.abs(T[i].r.left - T[j].r.left) < 4 * K && Math.abs(T[i].r.top - T[j].r.top) < 4 * K) continue;
                const w = inter(T[i].r, T[j].r); if (w.width > 3 * K && w.height > 3 * K && area(w) > .2 * Math.min(area(T[i].r), area(T[j].r))) out.push('SVGTEXT ' + nm(T[i].t) + ' × ' + nm(T[j].t));
              }
              const P = [...sv.querySelectorAll('rect')].filter(r => { const f0 = r.getAttribute('fill'), cl0 = r.getAttribute('class') || '';
                return vis(r) > .5 && !/hl|rg|sh|fo-lamp/.test(cl0) && (cl0.includes('fo-panel') || (f0 && f0 !== 'none' && !/^#000/.test(f0))) && +(r.getAttribute('opacity') || 1) > .5; })
                .map(r => ({ e: r, r: r.getBoundingClientRect() })).filter(x => x.r.width > 30 * K && x.r.height > 24 * K);
              T.forEach(x => { const a = area(x.r);
                const rot = n => { for (let e = n; e && e.tagName && e.tagName.toLowerCase() !== 'svg'; e = e.parentElement) if (/rotate/.test(e.getAttribute('transform') || '')) return true; return false; };
                const home = P.some(p => area(inter(x.r, p.r)) / a >= .9);
                if (!home && !rot(x.t)) P.forEach(p => { const w = inter(x.r, p.r), o = area(w) / a;
                  if (w.width > 0 && w.height > 0 && o > .25 && o < .9) out.push('SVGSPILL ' + nm(x.t) + ' half off a card (' + (o * 100).toFixed(0) + '% inside)'); });
                if (x.r.right > stg.right + 2 || x.r.left < stg.left - 2 || x.r.bottom > stg.bottom + 2) out.push('SVGCLIP ' + nm(x.t) + ' runs off the frame');
              });
            });
          }
          if (tt === 1) world.filter(x => x.classList.contains('cf-chip')).forEach(pe => {   // the end pose: mid-entrance its partners are not on screen yet
            const p = pe.getBoundingClientRect();
            const R = world.filter(o => o !== pe && !o.contains(pe)).map(o => o.getBoundingClientRect());
            // a pill laid on a panel belongs to that panel; a pill that shares an edge or centre with any item is aligned
            if (R.some(q => p.left >= q.left - 2 && p.right <= q.right + 2 && p.top >= q.top - 2 && p.bottom <= q.bottom + 2)) return;
            const xs = q => [q.left, (q.left + q.right) / 2, q.right], px3 = xs(p);
            if (R.some(q => xs(q).some(v => px3.some(u => Math.abs(u - v) <= 8)))) return;
            let best = null, bg = 1e9;
            world.forEach(o => { if (o === pe || o.contains(pe)) return;
              const q = o.getBoundingClientRect(), gap = p.top - q.bottom, ov = Math.min(p.right, q.right) - Math.max(p.left, q.left);
              if (gap >= -2 && gap < 160 && ov > .5 * Math.min(p.width, q.width) && gap < bg) { bg = gap; best = q; } });
            if (!best) return;
            const d = [p.left - best.left, (p.left + p.right - best.left - best.right) / 2, p.right - best.right].map(Math.abs);
            if (Math.min(...d) > 8) out.push('ALIGN ' + (pe.id || 'chip') + ' "' + pe.textContent.trim().slice(0, 24) + '" off the block above by ' + Math.min(...d).toFixed(0) + 'px');
          });
          /* TERM (undo-git review 2, "terminal gets cut off", "terminal padding bottom"): Terminal and editor windows do not
             scroll, so at the end pose every row must sit inside the window with room to spare below the last one. */
          sl.querySelectorAll('.bs-term .bd,.bs-vsc .cd').forEach(bd => {
            const rows = [...bd.children].filter(r => r.offsetHeight && getComputedStyle(r).display !== 'none'); if (!rows.length) return;
            const q = bd.getBoundingClientRect(), k = q.height / (bd.offsetHeight || q.height) || 1, last = rows[rows.length - 1].getBoundingClientRect();
            const room = (q.bottom - last.bottom) / k, need = bd.closest('.bs-term') ? 14 : 0;
            if (room < need - .5) out.push('TERM ' + (bd.closest('[id]') || bd).id + ' last row ' + (room < 0 ? 'cut by ' + (-room).toFixed(0) + 'px' : room.toFixed(0) + 'px from the bottom (min ' + need + ')'));
          });
          /* OVERLAP between items (same review: a chip laid into a terminal window; the text-only check never saw it): two
             scene items whose boxes cross without one holding the other. Things meant to sit on others are exempt: a
             speech bubble, a sticker, a character, a stamp, a backdrop window (z 0), and any item a slide marks cls 'sl-on' (a pin on a timeline rule, a strike line, a figure set on its card). */
          {
            const items = [...sl.querySelectorAll('.cf-world > *')].filter(x => {
              const c = getComputedStyle(x); if (c.display === 'none' || c.visibility === 'hidden' || parseFloat(c.opacity) < .5) return false;
              if (x.matches('.sl-on,.cf-who,.sl-puppetw,.cf-bubble,.cf-stamp,.sl-rstampw,.bs-arw,.gg-winw,.cf-edges,svg') || x.querySelector(':scope > .gg-win')) return false;
              const b = x.getBoundingClientRect(); return b.width > 4 && b.height > 4;
            }).map(x => ({ x, b: x.getBoundingClientRect() }));
            const holds = (a, b) => a.left <= b.left + 2 && a.top <= b.top + 2 && a.right >= b.right - 2 && a.bottom >= b.bottom - 2;
            for (let i = 0; i < items.length; i++) for (let j = i + 1; j < items.length; j++) {
              const A = items[i].b, Bq = items[j].b;
              const w = Math.min(A.right, Bq.right) - Math.max(A.left, Bq.left), h = Math.min(A.bottom, Bq.bottom) - Math.max(A.top, Bq.top);
              if (w > 3 && h > 3 && !holds(A, Bq) && !holds(Bq, A)) out.push('OVERLAP item ' + (items[i].x.id || items[i].x.className.toString().slice(0, 20)) + ' × ' + (items[j].x.id || items[j].x.className.toString().slice(0, 20)));
            }
          }
          /* WRAP (localhost review 1: VS Code's status bar read "Ln 11, / Col 1", a terminal command broke onto two lines):
             one-line UI text (status bar items, terminal and code lines, pills, chips, arrow labels) never wraps */
          sl.querySelectorAll('.bs-vsc .sb > span, .bs-term .ln, .bs-vsc .ln .t, .pp, .cf-chip, .sl-arroww .al, .gl, .stk').forEach(e => {
            const cs = getComputedStyle(e); if (cs.display === 'none' || parseFloat(cs.opacity) < .3 || !e.textContent.trim()) return;
            const wok = ((window.PROJECT || {}).probe || {}).wrapOk; if (wok && e.closest(wok.join(','))) return;   // a terminal the project lets wrap (above)
            /* text runs only: a chip's icon box sits higher than its words, and once a 9:16 column scales the chip up their tops
               fall in different 4px bins, a second "line" that isn't one */
            const rg = document.createRange(), tw = document.createTreeWalker(e, NodeFilter.SHOW_TEXT), rs = [];
            for (let n = tw.nextNode(); n; n = tw.nextNode()) if (n.textContent.trim()) { rg.selectNodeContents(n); rs.push(...rg.getClientRects()); }
            const tops = new Set(rs.filter(r => r.width > 1 && r.height > 1).map(r => Math.round(r.top / 4)));
            if (tops.size > 1) out.push('WRAP ' + (e.id || e.className.toString().slice(0, 20) || e.tagName.toLowerCase()) + ' "' + e.textContent.trim().slice(0, 26) + '" on ' + tops.size + ' lines');
          });
          // a diagram edge, an arrow or a wall drawn through a label (localhost review 1: an arrow and its "go away" label
          // ran over each other; the intercom label sat on a wall): sample the visible path every 6px
          sl.querySelectorAll('path.cf-edge, .sl-arroww path.ct, svg.plan .pw').forEach(pe => {
            const cs = getComputedStyle(pe); if (cs.display === 'none' || parseFloat(cs.opacity) < .3 || cs.visibility === 'hidden') return;
            // the arrow's wrapper carries its entrance opacity: an arrow not yet drawn in is not on screen (localhost review 3)
            let op = 1; for (let a = pe.parentElement; a && a !== sl; a = a.parentElement) op *= parseFloat(getComputedStyle(a).opacity);
            if (op < .3) return;
            let L = 0; try { L = pe.getTotalLength(); } catch (err) { return; }
            const drawn = cs.strokeDasharray && cs.strokeDasharray !== 'none' && !pe.classList.contains('dash') ? L - (parseFloat(cs.strokeDashoffset) || 0) : L;
            const M = pe.getScreenCTM(); if (!M || L < 1) return;
            const hit = new Set();
            for (let d = 0; d <= Math.max(0, drawn); d += 6) {
              const p = pe.getPointAtLength(d), x = M.a * p.x + M.c * p.y + M.e, y = M.b * p.x + M.d * p.y + M.f;
              const own = pe.closest('.sl-arroww');
              runs.forEach(rn => { if (rn.e.closest('.ride') || (own && rn.e.closest('.sl-arroww') === own)) return; if (x > rn.b.l + 2 && x < rn.b.r - 2 && y > rn.b.t + 2 && y < rn.b.b - 2) hit.add(rn.nm); });   // .ride: a token meant to sit on its line
            }
            hit.forEach(nm => out.push('OVERLAP line ' + (pe.id || 'edge') + ' through ' + nm));
          });
        }
        /* vertical: every visible text run and logo inside the phone's safe zone (GRID.mobile), not only the selectors
           above (a timeline's axis label hung off the left edge unchecked), and large enough to read on a phone:
           MINPX rendered px after every scale (vfit, a template's own) */
        const M = window.GRID.mobile;
        if (M && tt === 1 && mobile) {
          const own = e => [...e.childNodes].some(n => n.nodeType === 3 && n.textContent.trim());
          const seen = (e, b) => { for (let x = e; x && x !== sl; x = x.parentElement) { const c = getComputedStyle(x); if (c.display === 'none' || c.visibility === 'hidden' || parseFloat(c.opacity) < .3) return false; }
            return b.width >= 2 && b.height >= 2 && b.right > 0 && b.left < window.GRID.w; };
          // stickers pop in and out on their beat, so they are often gone by the end pose: check where they sit, whatever their opacity
          sl.querySelectorAll('.fx-emoji').forEach(e => { const b = e.getBoundingClientRect();
            if (b.width && (b.left < M.l - 1 || b.right > M.r + 1 || b.top < M.t - 1 || b.bottom > M.b + 1)) out.push('UNSAFE ' + e.id + ' (sticker) [' + [b.left, b.top, b.right, b.bottom].map(Math.round).join(',') + ']'); });
          sl.querySelectorAll('*').forEach(e => {
            if (e.closest('svg') && e.tagName !== 'svg' || e.closest('.bgfx,.fx-emoji,.fx-burst,.caps')) return;
            const isImg = e.tagName === 'IMG', isTxt = own(e);
            if (!isImg && !isTxt) return;
            let b = e.getBoundingClientRect(); if (!seen(e, b)) return; const b0 = b;   // b0: the unclipped box, for the rendered size
            // what an overflow-clipping ancestor hides is not on screen (a long page scrolled inside a browser viewport)
            for (let x = e.parentElement; x && x !== sl; x = x.parentElement) { const o = getComputedStyle(x).overflow;
              if (o !== 'visible') { const r = x.getBoundingClientRect(), L = Math.max(b.left, r.left), T = Math.max(b.top, r.top);
                b = { left: L, top: T, right: Math.max(L, Math.min(b.right, r.right)), bottom: Math.max(T, Math.min(b.bottom, r.bottom)), width: 0 };
                b.width = b.right - b.left; } }
            if (b.width < 2 || b.bottom - b.top < 2) return;
            const nm = (e.id || e.className.toString().slice(0, 20) || e.tagName.toLowerCase()) + (isTxt ? ' "' + e.textContent.trim().slice(0, 18) + '"' : '');
            /* project.probe.crop: a camera window over a wider scene (glide's portrait window, .gl-pv): what runs past the
               frame and the safe column around the focus is the crop itself, framed on purpose; its size is still checked */
            if ((b.left < M.l - 1 || b.right > M.r + 1 || b.top < M.t - 1 || b.bottom > M.b + 1) && !(crop && e.closest(crop)))
              out.push('UNSAFE ' + nm + ' [' + [b.left, b.top, b.right, b.bottom].map(Math.round).join(',') + ']');
            // project.probe.illus: text inside a drawn UI (a browser page, an app's chrome) is illustration detail, sized
            // like the real UI; it must stay on screen but is not held to the reading size
            if (isTxt && e.offsetWidth && !(illus && e.closest(illus))) {
              const px = parseFloat(getComputedStyle(e).fontSize) * b0.width / e.offsetWidth;   // the scale, not what a clip leaves visible
              if (px < minpx - .5) out.push('SMALL ' + nm + ' ' + px.toFixed(1) + 'px');
            }
          });
        }
        /* a thumbnail (GRID.thumb): every visible text run and logo inside the crop-safe box and out of the duration-badge
           and hover-icon corners, the hook big enough for the sidebar, every other word big enough for the home feed.
           The ground and the channel mark are exempt (project.probe.thumbSkip) */
        const T = window.GRID.thumb;
        if (T && tt === 1) {
          const skip = thumbSkip.join(',');
          const own = e => [...e.childNodes].some(n => n.nodeType === 3 && n.textContent.trim());
          sl.querySelectorAll('*').forEach(e => {
            if (e.closest('svg') && e.tagName !== 'svg' || e.closest(skip)) return;
            const isImg = e.tagName === 'IMG', isTxt = own(e);
            if (!isImg && !isTxt) return;
            let op = 1; for (let x = e; x && x !== sl; x = x.parentElement) { const c = getComputedStyle(x);
              if (c.display === 'none' || c.visibility === 'hidden') return; op *= parseFloat(c.opacity); }
            const b = e.getBoundingClientRect(); if (op < .3 || b.width < 2 || b.height < 2) return;
            // a text box is often wider than its words (a centred title spans the stage): measure the words themselves
            let r = b;
            if (isTxt) { const rg = document.createRange(); rg.selectNodeContents(e); r = rg.getBoundingClientRect(); }
            const nm = (e.id || e.className.toString().slice(0, 20) || e.tagName.toLowerCase()) + (isTxt ? ' "' + e.textContent.trim().slice(0, 18) + '"' : ' ' + (e.getAttribute('src') || '').split('/').pop());
            const at = ' [' + [r.left, r.top, r.right, r.bottom].map(Math.round).join(',') + ']';
            if (r.left < T.box.l - 1 || r.right > T.box.r + 1 || r.top < T.box.t - 1 || r.bottom > T.box.b + 1) out.push('THUMB-SAFE ' + nm + at);
            if (r.right > T.badge.l && r.bottom > T.badge.t) out.push('THUMB-BADGE ' + nm + at);
            if (r.right > T.hover.l && r.top < T.hover.b) out.push('THUMB-HOVER ' + nm + at);
            if (isTxt && e.offsetWidth) {
              const px = parseFloat(getComputedStyle(e).fontSize) * b.width / e.offsetWidth, hook = e.closest(hookSel);
              const min = hook ? T.hookPx : T.textPx;
              if (px < min - .5) out.push('THUMB-SMALL ' + nm + ' ' + px.toFixed(0) + 'px < ' + min + (hook ? ' (hook)' : ''));
            }
          });
        }
        return out;
      }, s.id, t, sel, deep, clip, P.mobile !== false, P.minPx || MINPX, (P.illus || []).join(',') || null, P.readPx || READ_PX, P.tightPx != null ? P.tightPx : TIGHT_PX,
        P.hook || '.pt-title', P.thumbSkip || ['.pt-mark', '.pt-ground'], (P.crop || []).join(',') || null);
      r.forEach(x => bad.push(s.slug + ' t=' + t + '  ' + x));
    }
    /* SHIFT (laravel-rust-go preview 1, "Fix layout shifts": the PHP-share chart's WordPress pillar jumped sideways when
       the next slide added Laravel beside it): a slide that continues the one before it (data.continues) keeps every
       element the two share (same id after the slide prefix) where it was, within 4 px, so the cut reads as one scene
       growing. Better still: build it as one slide (house rule "continuation = same slide"). */
    {
      const i = slides.indexOf(s), prev = slides[i - 1];
      const cont = prev && await page.evaluate(id => { const d = window.SLIDES.find(x => x.id === id); return !!(d && d.data && d.data.continues); }, s.id);
      if (cont) {
        const rects = (id) => page.evaluate(id => {
          window.setFrame(id, 1);
          const sl = document.getElementById(id);
          const out = {}; if (!sl) return out;
          sl.querySelectorAll('[id]').forEach(e => {
            const k = e.id.replace(new RegExp('^' + id + '-?'), ''); if (!k || k === e.id) return;
            for (let x = e; x && x !== sl; x = x.parentElement) { const c = getComputedStyle(x); if (c.display === 'none' || c.visibility === 'hidden' || parseFloat(c.opacity) < .5) return; }
            const r = e.getBoundingClientRect(); if (r.width < 4 || r.height < 4) return;
            out[k] = [r.left, r.top, r.width, r.height];
          });
          return out;
        }, id);
        const a = await rects(prev.id), b = await rects(s.id);
        Object.keys(a).filter(k => b[k]).forEach(k => {
          const [x0, y0, w0, h0] = a[k], [x1, y1, w1, h1] = b[k], d = Math.max(Math.abs(x0 - x1), Math.abs(y0 - y1), Math.abs(w0 - w1), Math.abs(h0 - h1));
          if (d > 4) bad.push(`${s.slug}  SHIFT ${k} moved ${Math.round(d)} px from ${prev.slug} (it continues that slide; keep shared elements in place or merge the two)`);
        });
      }
    }
    /* VIEW (database-indexes review 3: "Fix overflow", a pill cut off at the frame edge only inside a split): a slide that
       plays inside a face window is measured again in that window's layout. split: the panel (scale + shift from the
       theme's own split CSS) must keep every word on the frame and off the face third (VIEWCLIP); pip: no word may sit
       under the face box in its corner (VIEWPIP). */
    const wins = await page.evaluate(id => {
      const s = window.SLIDES.find(x => x.id === id), RV = (window.PROJECT && PROJECT.reveals) || [];
      if (!s || s.start == null) return [];
      return RV.filter(r => (r.split || r.pip || r.over) && r.at < s.end - .05 && r.to > s.start + .05)
        .map(r => r.split ? { k: 'split', side: r.split.side || 'left', top: r.split.top || 0, dock: r.split.dock || 'top' } : r.pip ? { k: 'pip', p: Object.assign({ size: 340, margin: 40, corner: 'br', scale: .84 }, r.pip) } : { k: 'on' });
    }, s.id);
    for (const w of wins) for (const t of [0.5, 1]) {
      const r = await page.evaluate((id, tt, w) => {
        window.setFrame(id, tt);
        const sl = document.getElementById(id), st = document.getElementById('stage'), out = [], hadT = st.classList.contains('transparent');
        /* WIPESPILL (database-indexes review 3, "also overflows when transitioning"): halfway through a split wipe every drawn
           label must still sit in the card it sits in at rest (Chrome's SVG text hinting once drew them off their pills) */
        const tv = t => { for (let e = t; e && e.tagName && e.tagName.toLowerCase() !== 'svg'; e = e.parentElement) { const c = getComputedStyle(e); if (c.display === 'none' || c.visibility === 'hidden' || parseFloat(c.opacity) < .3) return false; } return true; };
        const homes = w.k !== 'split' ? [] : [...sl.querySelectorAll('svg.fo-sc text')].filter(t => t.textContent.trim() && tv(t)).map(t => {
          const r = t.getBoundingClientRect(), A = r.width * r.height; if (A < 4) return null;
          const home = [...t.ownerSVGElement.querySelectorAll('rect')].find(q => { const b = q.getBoundingClientRect(); const iw = Math.min(r.right, b.right) - Math.max(r.left, b.left), ih = Math.min(r.bottom, b.bottom) - Math.max(r.top, b.top);
            return iw > 0 && ih > 0 && iw * ih / A >= .95 && b.width * b.height > A * 1.2; });
          return home ? { t, home } : null; }).filter(Boolean);
        /* a split slide is framed again in its split (data.split, as its posters are), so what a template measures per frame
           (glide's camera fit on a slide with its own split layout) is the pose the render shows, not the full-frame pose
           with the panel's CSS laid over it (sql-injection-xss preview 2, s07) */
        const def = w.k === 'split' && window.slideFor ? window.slideFor(id) : null, hadSp = def ? def.data.split : undefined;
        if (def) { st.classList.add('transparent'); def.data.split = true; window.setFrame(id, tt); }
        if (w.k === 'split') { st.classList.add('transparent'); sl.classList.add('split'); sl.classList.toggle('sr', w.side === 'right'); }
        else if (w.k === 'on') { st.classList.add('transparent'); sl.classList.add('ovs'); }
        else { sl.style.transformOrigin = w.p.corner === 'bl' ? '1840px 40px' : '80px 40px'; sl.style.scale = String(w.p.scale); }
        if (homes.length) {
          const cs = getComputedStyle(sl), sk = parseFloat(cs.getPropertyValue('--spk')) || .8, sx = cs.getPropertyValue('--spx').trim() ? parseFloat(cs.getPropertyValue('--spx')) : 320;
          const tr = (cs.translate && cs.translate !== 'none' ? cs.translate : sx + 'px').split(/\s+/).map(parseFloat), k = .5;
          sl.style.setProperty('--spk', (1 + (sk - 1) * k).toFixed(4)); sl.style.setProperty('--spx', (sx * k) + 'px'); sl.style.translate = ((tr[0] || 0) * k) + 'px ' + ((tr[1] || 0) * k) + 'px';
          homes.forEach(({ t, home }) => { const r = t.getBoundingClientRect(), b = home.getBoundingClientRect(), A = r.width * r.height;
            const iw = Math.min(r.right, b.right) - Math.max(r.left, b.left), ih = Math.min(r.bottom, b.bottom) - Math.max(r.top, b.top);
            if (!(iw > 0 && ih > 0 && iw * ih / A >= .9)) out.push('WIPESPILL "' + t.textContent.trim().slice(0, 24) + '" leaves its card mid-wipe'); });
          ['--spk', '--spx', 'translate'].forEach(p => sl.style.removeProperty(p));
        }
        /* the stage's own size (1920x1080, or 1080x1920 on a vertical deck); pip sizes are px at 1920 wide, as in dual-render */
        const SW = st.offsetWidth || 1920, SH = st.offsetHeight || 1080, sb = st.getBoundingClientRect(), K = sb.width / SW;
        const lim = w.k === 'split' ? (w.side === 'right' ? [8, 1272] : [648, 1912]) : [0, 1920];
        const pk = SW / 1920, S = w.p ? w.p.size * pk : 0, M = w.p ? w.p.margin * pk : 0, Bt = w.p ? (w.p.bottom != null ? w.p.bottom : w.p.margin) * pk : 0;
        const box = w.p ? [w.p.corner === 'bl' ? M - 12 : SW - M - S - 12, SH - Bt - S - 12] : null;
        const seen = e => { for (let x = e; x && x !== sl; x = x.parentElement) { const c = getComputedStyle(x); if (c.display === 'none' || c.visibility === 'hidden' || parseFloat(c.opacity) < .3) return false; } return true; };
        /* the split panel's items keep 16 px from the divider and the frame edge (ci-cd-pipeline preview 4, s03: "Should be a bit space
           before the split", a terminal flush against the face): every item box of the world, not only its words (SPLITGAP) */
        if (w.k === 'split' && !w.top) { const g = w.side === 'right' ? [16, 1264] : [656, 1904];
          sl.querySelectorAll('.cf-world > [id]').forEach(it => { const b = it.getBoundingClientRect(); if (b.width < 2 || b.height < 2 || !seen(it)) return;
            const L = (b.left - sb.left) / K, R = (b.right - sb.left) / K; if (L < g[0] - .5 || R > g[1] + .5) out.push('SPLITGAP ' + it.id + ' sits ' + Math.round(Math.min(L - g[0] + 16, g[1] + 16 - R)) + ' px from the split edge (16 px minimum) [' + Math.round(L) + ',' + Math.round(R) + ']'); }); }
        const check = (e, b, txt) => {
          const L = (b.left - sb.left) / K, R = (b.right - sb.left) / K, T = (b.top - sb.top) / K, B = (b.bottom - sb.top) / K;
          if (R - L < 2 || B - T < 2) return;
          const nm = '"' + txt.trim().slice(0, 24) + '"';
          /* a vertical deck's split (split.top: the face across the top) keeps its panel below the band, 16 px off its edge */
          /* a vertical split's panel: below the face band (dock top) or above it (dock bottom), 16 px off the band */
          const pT = w.dock === 'bottom' ? 4 : w.top * SH + 16, pB = w.dock === 'bottom' ? (1 - w.top) * SH - 16 : SH - 4;
          if (w.k === 'split' && w.top && (L < 4 || R > SW - 4 || T < pT || B > pB)) out.push('VIEWCLIP ' + nm + ' leaves the split panel [' + [L, T, R, B].map(Math.round).join(',') + ']');
          if (w.k === 'split' && !w.top && (L < lim[0] - 1 || R > lim[1] + 1 || T < 4 || B > 1076)) out.push('VIEWCLIP ' + nm + ' leaves the split panel [' + [L, T, R, B].map(Math.round).join(',') + ']');
          if (w.k === 'on' && (L < 4 || R > SW - 4 || T < 4 || B > SH - 4)) out.push('VIEWCLIP ' + nm + ' runs off the frame [' + [L, T, R, B].map(Math.round).join(',') + ']');
          if (box && R > box[0] && L < box[0] + S + 24 && B > box[1] && T < box[1] + S + 24) out.push('VIEWPIP ' + nm + ' under the face box');
        };
        /* ILLCUT: a captured page (the channel screenshot) wider than the card that shows it: its right side cut off */
        sl.querySelectorAll('.fo-yt').forEach(y => { const pg = y.querySelector('.pg'); if (!pg || !seen(y)) return; const a = y.getBoundingClientRect(), b = pg.getBoundingClientRect();
          if (b.right > a.right + 2) out.push('ILLCUT ' + (y.closest('[id]') || y).id + ' page cut by ' + ((b.right - a.right) / K).toFixed(0) + 'px'); });
        sl.querySelectorAll(w.k === 'on' ? '.sl-ov *' : '*').forEach(e => {
          if (e.closest('.bgfx,.fx-emoji,.fx-burst,.caps,.fo-g,.bs-sg') || (w.k !== 'on' && e.closest('.sl-ov'))) return;
          if (e.tagName.toLowerCase() === 'text') { if (e.textContent.trim() && seen(e)) check(e, e.getBoundingClientRect(), e.textContent); return; }
          if (e.closest('svg')) return;
          const tn = [...e.childNodes].filter(n => n.nodeType === 3 && n.textContent.trim()); if (!tn.length || !seen(e)) return;
          let rg = document.createRange(); rg.setStartBefore(tn[0]); rg.setEndAfter(tn[tn.length - 1]); let b = rg.getBoundingClientRect();
          // what an editor, a terminal or a phone screen scrolls out of view is not on screen
          for (let x = e.parentElement; x && x !== sl; x = x.parentElement) { if (getComputedStyle(x).overflow === 'visible') continue; const q = x.getBoundingClientRect();
            b = { left: Math.max(b.left, q.left), top: Math.max(b.top, q.top), right: Math.min(b.right, q.right), bottom: Math.min(b.bottom, q.bottom) }; }
          check(e, b, e.textContent);
          /* CONTRAST over the face too (laravel-rust-go preview 3, "fix all readability issues": the overlay copy of a chip
             painted "18x" light orange on its orange fill; the deck pass never sees the overlay's own colours). Measured
             against the nearest painted box; a word on bare footage has no known paper and is left to the eye. */
          if (w.k === 'on' && window.__contrast) {
            const { parseColor: rgba, contrastRatio, minContrast } = window.__contrast, cs = getComputedStyle(e), fg = rgba(cs.webkitTextFillColor || cs.color);
            if (fg && fg[3] >= .5) { let bg = null;
              for (let x = e; x && x !== sl; x = x.parentElement) { const c = getComputedStyle(x), k = rgba(c.backgroundColor);
                if (c.backgroundImage !== 'none' && (!k || k[3] < .5)) { bg = undefined; break; }
                if (k && k[3] >= .9) { bg = k; break; } }
              if (bg) { const px = parseFloat(cs.fontSize), ratio = contrastRatio(fg, bg);
                if (ratio < minContrast(px, parseInt(cs.fontWeight, 10))) out.push('CONTRAST "' + e.textContent.trim().slice(0, 18) + '" ' + ratio.toFixed(2) + ':1 on the overlay'); } }
          }
        });
        /* VIEWPIP on painted boxes too (laravel-rust-go preview 4, s39: the pip covered the end of an orange bar whose words
           ended short of it, so the text pass saw nothing): any filled box smaller than 40% of the stage */
        if (box) sl.querySelectorAll('*').forEach(e => {
          if (e.closest('svg,.bgfx,.fx-emoji,.fx-burst,.caps,.sl-ov') || !seen(e)) return;
          const c = getComputedStyle(e), m = c.backgroundColor.match(/rgba?\(([^)]+)\)/), a = m ? m[1].split(',').map(parseFloat) : null;
          if (!a || (a.length > 3 && a[3] < .5)) return;
          const b = e.getBoundingClientRect(), L = (b.left - sb.left) / K, R = (b.right - sb.left) / K, T = (b.top - sb.top) / K, B = (b.bottom - sb.top) / K;
          if (R - L < 40 || B - T < 20 || (R - L) * (B - T) > .4 * SW * SH) return;
          if (R > box[0] && L < box[0] + S + 24 && B > box[1] && T < box[1] + S + 24) out.push('VIEWPIP ' + ((e.closest('[id]') || e).id || e.className) + ' box under the face box [' + [L, T, R, B].map(Math.round).join(',') + ']');
        });
        sl.classList.remove('split', 'sr', 'ovs'); sl.style.removeProperty('scale'); sl.style.removeProperty('transform-origin'); if (!hadT) st.classList.remove('transparent');
        if (def) { if (hadSp === undefined) delete def.data.split; else def.data.split = hadSp; }
        return out;
      }, s.id, t, w);
      r.forEach(x => bad.push(s.slug + ' t=' + t + ' (' + w.k + ')  ' + x));
    }
  }
  /* XFBLANK (laravel-rust-go preview 2, "a glitch at transitions": the old slide faded out, the ground sat empty for three
     frames, then the next headline came in): on the timeline clock, every frame around each slide boundary shows some
     words. Sampled 0.3 s before to 0.12 s after each start. */
  /* Runs on themes with the paired push (window.XF_PAIR, tracer) and on projects that opt in (probe.xf): the engine's
     default push still fades the old slide out before the next one lands, which this check would flag on every boundary. */
  const hasTL = await page.evaluate(xf => !!(window.TIMELINE && window.setTime && window.SLIDES.some(s => s.start != null) && (window.XF_PAIR || xf)), !!P.xf);
  if (hasTL) {
    const starts = await page.evaluate(() => window.SLIDES.filter(s => s.start != null).map(s => ({ id: s.id, slug: s.slug, start: s.start })).sort((a, b) => a.start - b.start));
    for (const s of starts.slice(1)) for (const d of [-.3, -.2, -.12, -.05, 0, .05, .12]) {
      const n = await page.evaluate(T => {
        window.setTime(T);
        const seen = e => { for (let x = e; x && x !== document.body; x = x.parentElement) { const c = getComputedStyle(x); if (c.display === 'none' || c.visibility === 'hidden' || parseFloat(c.opacity) < .3) return false; } return true; };
        const st = document.getElementById('stage').getBoundingClientRect();
        let n = 0;
        document.querySelectorAll('.slide.on *').forEach(e => { if (n) return;
          if (e.closest('.bgfx,.fx-emoji,.fx-burst,.caps')) return;
          const tn = [...e.childNodes].some(x => x.nodeType === 3 && x.textContent.trim()); if (!tn) return;
          const b = e.getBoundingClientRect(); if (b.width < 2 || b.right < st.left + 40 || b.left > st.right - 40 || b.bottom < st.top || b.top > st.bottom) return;
          if (seen(e)) n = 1; });
        return n;
      }, +(s.start + d).toFixed(3));
      if (!n) { bad.push(s.slug + '  XFBLANK no words on screen at ' + (s.start + d).toFixed(2) + ' s (' + (d >= 0 ? '+' : '') + d + ' s from its start): the push leaves an empty frame'); break; }
    }
  }
  /* CAPBLANK (laravel-rust-go preview 2, "the screenshots are not loading"): a browser window (.tr-cap) that opens on a
     page's banner or blank margin reads as a page that failed to load. On the first frame the window is fully up
     (stepping the slide 0.05 at a time): a window with highlights must show its first highlighted phrase; one without
     is screenshotted and fails when more than CAPMAX of it is one colour (16 levels a channel). Pixels alone cannot tell
     a blank banner (92.5%) from a sparse benchmark table (93%), hence the phrase rule first. */
  const CAPMAX = P.capMax || .97;
  const capShare = async v => {
    const png = await page.screenshot({ clip: { x: v.x, y: v.y, width: v.w, height: v.h }, encoding: 'base64' });
    return page.evaluate(src => new Promise(res => { const im = new Image(); im.onload = () => {
      const W = 160, H = Math.max(1, Math.round(160 * im.height / im.width)), cv = document.createElement('canvas'); cv.width = W; cv.height = H;
      const g = cv.getContext('2d'); g.drawImage(im, 0, 0, W, H); const d = g.getImageData(0, 0, W, H).data, m = {};
      for (let i = 0; i < d.length; i += 4) { const k = (d[i] >> 4) + ',' + (d[i + 1] >> 4) + ',' + (d[i + 2] >> 4); m[k] = (m[k] || 0) + 1; }
      res(Math.max(...Object.values(m)) / (W * H)); }; im.src = 'data:image/png;base64,' + src; }), png);
  };
  for (const s of slides) {
    if (!await page.evaluate(id => !!document.querySelector('#' + id + ' .tr-cap'), s.id)) continue;
    const done = new Set();
    for (let k = 1; k <= 20; k++) {
      const tt = k / 20;
      const vps = await page.evaluate((id, tt) => {
        window.setFrame(id, tt);
        const sl = document.getElementById(id), out = [];
        sl.querySelectorAll('.tr-cap .vp').forEach(v => {
          for (let x = v; x && x !== sl; x = x.parentElement) { const c = getComputedStyle(x); if (c.display === 'none' || c.visibility === 'hidden' || parseFloat(c.opacity) < .9) return; }
          const b = v.getBoundingClientRect(); if (b.width < 40 || b.height < 40) return;
          const h0 = v.querySelector('.hm[data-h="0"]'), hb = h0 && h0.getBoundingClientRect();
          out.push({ id: (v.closest('[id]') || v).id, x: b.left, y: b.top, w: b.width, h: b.height, hl: hb ? hb.top >= b.top - 2 && hb.bottom <= b.bottom + 2 : null });
        });
        return out;
      }, s.id, tt);
      for (const v of vps) {
        if (done.has(v.id) && tt < 1) continue;
        const first = !done.has(v.id); done.add(v.id);
        if (first && v.hl === false) { bad.push(s.slug + ' t=' + tt + '  CAPBLANK ' + v.id + ' opens away from its first highlighted phrase: open the window on it (drop top, or point it there)'); continue; }
        if (v.hl != null) continue;   // a window on its highlighted phrase is on content
        const share = await capShare(v);
        if (process.env.PROBE_CAPDBG) console.error('capshare', s.slug, tt, v.id, share.toFixed(3));
        if (share > CAPMAX) bad.push(s.slug + ' t=' + tt + '  CAPBLANK ' + v.id + ' shows ' + Math.round(share * 100) + '% one colour: open the window on the page\'s content (top, or its first highlight)');
      }
    }
  }
  /* FLASH (laravel-rust-go preview 3, "the boxes ... it's flashing. I don't like that. Let's use something else"): an
     entrance never paints a box brighter than it rests. Every element with an id, the children of each world item and
     every swarm part are read on 20 steps of the slide: a fill (background, or a wide inset box-shadow, which is how
     tints are laid over a card) whose luminance at some step beats its settled value by more than 0.04 is a flash. */
  for (const s of slides) {
    const hits = await page.evaluate(id => {
      const { parseColor: rgba } = window.__contrast, sl = document.getElementById(id);
      const lum = c => { const f = v => { v /= 255; return v <= .03928 ? v / 12.92 : Math.pow((v + .055) / 1.055, 2.4); }; return .2126 * f(c[0]) + .7152 * f(c[1]) + .0722 * f(c[2]); };
      const els = () => [...sl.querySelectorAll('[id], .cf-world > [id] > *, .tr-sp')];
      const fill = e => { const cs = getComputedStyle(e); let L = 0;
        const k = rgba(cs.backgroundColor); if (k && k[3] > .05) L = Math.max(L, lum(k) * k[3]);
        const m = /rgba?\(([^)]+)\)[^,]*inset|inset[^,]*rgba?\(([^)]+)\)/.exec(cs.boxShadow || '');
        if (m && /\b(\d{3,})px/.test(cs.boxShadow)) { const v = (m[1] || m[2]).split(',').map(parseFloat); L = Math.max(L, lum(v) * (v[3] == null ? 1 : v[3])); }
        return L; };
      window.setFrame(id, 1); const rest = new Map(els().map(e => [e, fill(e)])), restCls = new Map(els().map(e => [e, e.className.toString()]));
      const out = [];
      for (let k = 1; k < 20; k++) { window.setFrame(id, k / 20);
        // a UI state that changes later (the subscribe button's white "Subscribe" before its grey "Subscribed", a class
        // toggle) is a state, not an entrance flash
        els().forEach(e => { if (!rest.has(e) || e.className.toString() !== restCls.get(e)) return; const d = fill(e) - rest.get(e);
          if (d > .04) out.push((e.id || (e.closest('[id]') || {}).id || e.className.toString().slice(0, 20)) + ' +' + d.toFixed(2)); }); }
      return [...new Set(out.map(x => x.split(' ')[0]))].map(n => out.find(x => x.startsWith(n + ' ')));
    }, s.id);
    hits.forEach(h => bad.push(s.slug + '  FLASH ' + h + ' brighter mid-entrance than at rest (no landing flashes)'));
  }
  /* ICONALIGN (laravel-rust-go preview 4, "This isn't centralized" / "Not aligned, check similar ones" on two signs): an
     icon beside text sits on the text's centre line, and a centred sign centres icon + text as one group. The icon box's
     centre is compared with the centre of the first text line's glyph box (for Inter that is the cap-height centre);
     a centred sign's left and right gaps from its padding box may differ by 4 px at most. Read at rest (t=1). */
  for (const s of slides) {
    const hits = await page.evaluate(id => {
      const sl = document.getElementById(id); window.setFrame(id, 1);
      const out = [], shown = e => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0 && getComputedStyle(e).visibility !== 'hidden'; };
      const firstLine = el => { const w = document.createTreeWalker(el, NodeFilter.SHOW_TEXT, { acceptNode: n => n.textContent.trim() ? 1 : 3 });
        const n = w.nextNode(); if (!n) return null; const r = document.createRange(); r.selectNodeContents(n); return r.getClientRects()[0] || null; };
      const textRight = el => { let R = -1e9; const w = document.createTreeWalker(el, NodeFilter.SHOW_TEXT); let n;
        while ((n = w.nextNode())) { if (!n.textContent.trim()) continue; const r = document.createRange(); r.selectNodeContents(n); [...r.getClientRects()].forEach(q => { R = Math.max(R, q.right); }); } return R; };
      const sc = (() => { const st = document.getElementById('stage'); const r = st.getBoundingClientRect(); return r.width / st.offsetWidth || 1; })();
      sl.querySelectorAll('.tr-sg').forEach(sg => {
        if (!shown(sg)) return;
        const ic = sg.querySelector(':scope > .ic, :scope > .lg'), sx = sg.querySelector(':scope > .sx'); if (!ic || !sx) return;
        const ir = (ic.querySelector('svg') || ic).getBoundingClientRect(), tl = firstLine(sx); if (!tl) return;
        const name = (sg.closest('[id]') || {}).id || 'sign';
        const dy = ((ir.top + ir.bottom) / 2 - (tl.top + tl.bottom) / 2) / sc;
        // one-line signs only for the vertical test: a two-line sign centres the icon on the block, which is intended
        const lines = (() => { const r = document.createRange(); r.selectNodeContents(sx); return new Set([...r.getClientRects()].map(q => Math.round(q.top))).size; })();
        if (lines === 1 && Math.abs(dy) > 2) out.push(name + ' icon ' + (dy < 0 ? 'above' : 'below') + ' the text line by ' + Math.abs(dy).toFixed(1) + 'px');
        if (getComputedStyle(sg).justifyContent === 'center') {
          const b = sg.getBoundingClientRect(), cs = getComputedStyle(sg), pl = parseFloat(cs.paddingLeft) + parseFloat(cs.borderLeftWidth), pr = parseFloat(cs.paddingRight) + parseFloat(cs.borderRightWidth);
          const L = (ir.left - b.left) / sc - pl, R = (b.right - Math.max(textRight(sx), ir.right)) / sc - pr;
          if (Math.abs(L - R) > 4) out.push(name + ' group off centre: ' + L.toFixed(0) + 'px left vs ' + R.toFixed(0) + 'px right');
        }
      });
      return out;
    }, s.id);
    hits.forEach(h => bad.push(s.slug + '  ICONALIGN ' + h));
  }
  await browser.close();
  errors.forEach(e => console.log(e));
  const uniq = [...new Set(bad)];
  uniq.forEach(x => console.log(x));
  console.log('--- probe ' + cfg.slug + ' (' + cfg.canvas + '): ' + slides.length + ' slides, ' + uniq.length + ' layout issues, ' + errors.length + ' load errors');
  process.exit(uniq.length || errors.length ? 1 : 0);
})();
