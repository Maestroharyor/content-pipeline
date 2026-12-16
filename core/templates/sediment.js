/* sediment: a night dig site. Built for projects/docker-image-size, his pick of eight rendered looks (2026-11-28, look H
   "Dig site", projects/docker-image-size-looks/slides/08-dig.js): the image drawn as a cross-section of the ground, every
   Dockerfile step a sediment layer with a survey stake naming it, files buried as finds, the size read off a core-sample
   gauge. Animation "Sediment": layers pour in as grains and settle flat; dug-out layers lift and fade; a cover layer pours
   over a find and the find stays in the section. A theme ON slate (PROJECT.theme 'sediment', themeBase ['slate']): slate's
   engine, ON / split / pip windows, VS Code, Terminal, chips, cards, arrows and the docked tracker all apply.

   Every kind times itself from beats ([beat, value] lists switch states; a beat is a cue-sheet name or seconds).

   ---------- sect: the cross-section  {layers: [layer], lh? (px per layer; default fills h), stake? (px reserved right, 330),
     surface?: true (grass, tent and lamp ride the top layer), hl?: [{b, i, until?}] (a layer's edge glows amber),
     red?: [{b, i}] (a layer floods red: rebuilt), lock?: beat (a padlock on every settled layer), title?}
     layer {label, n? (stake number), b (pours in), out? (dug out: lifts and fades), col?, finds?: [find (dy? px off the layer's middle)], badge?: {b, text, cls}}
     find  {t: 'box'|'tool'|'bone'|'key'|'doc', label?, x (0..1 across the layer), w?, col?, b? (default the layer's), out?}
   ---------- core: the core-sample gauge  {steps: [[beat, MB]], max? (1400), label? 'core sample', good? (MB at or under which
     it reads green)}   a tube filled with banded earth to MB / max, the value above it (GB over 1000)
   ---------- rbar: horizontal bars  {rows: [{label, sub?, mb, b, cls? v|r|g|b, num? (text; default the size)}], max, lw? (label px)}
     each bar grows from its beat (.6 s); steps?: [{b, row, mb}] re-size a bar later
   ---------- dd: Docker Desktop (dark)  {tab: 'images'|'scout', rows?: [{name, tag, id, created, size, b, up?}], hl?: [{b, row}],
     scout?: {b, image, crit, high, med, low, pkgs}}
   ---------- dive: the Dive TUI  {layers: [[size, cmd]], sel?: [[beat, i]], tree?: [[beat, text, cls?]], stats?: {b, total, wasted, eff}, fs?}
   ---------- gauge: RAM and CPU dials that hold still  {dials: [{label, v}]}
   ---------- art: an inked drawing  {svg (viewBox 0 0 w h markup), vb?: [w, h], parts?: [{b, sel, out?, kf?: [[beat, {x,y,s,o,r}]]}]}
     parts are elements with data-k="name" (sel 'name'); each pops in on b, leaves on out, moves through kf poses
   ---------- the ground: stars, a far horizon with a dig site's silhouettes (tents, lamp posts, an excavator arm), the earth
     band along the bottom with faint strata and drifting grains. Margins only, low contrast, never behind a word. */
(function () {
  if (!window.SL) throw new Error('sediment: core/templates/slate.js must load first');
  const ON = !!(window.PROJECT && PROJECT.theme === 'sediment');
  if (!ON) return;
  const U = SL.util, f1 = U.f1, cl = U.cl, eo = U.eo;
  const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  const HS = n => { const s = Math.sin(n * 127.1 + 11.3) * 43758.5453; return s - Math.floor(s); };
  const COLS = ['#5A4232', '#6E5038', '#7C5A3C', '#8C6744', '#9A734B', '#A67E52', '#B0885A', '#B9925F'];
  const FIND = { o: '#E8913B', r: '#E25B45', a: '#F2C14E', b: '#4C7DFF', v: '#8B7CF6', g: '#3FBF85', w: '#E9DFC8' };
  const sz = mb => mb >= 1000 ? (mb / 1000).toFixed(2) + ' GB' : Math.round(mb) + ' MB';

  /* the beat clock (quay's): seconds since a beat, -1 before it, 99 on a poster after it */
  function clock(c, B) {
    const t = c.local;
    const atB = b => {
      if (b == null) return null;
      if (typeof b === 'number') return t - b;
      const v = B.at(b, .5, .6, 'enter', { focal: false });
      return v.beat || B.on ? t - v.s : (v.p >= 1 ? 99 : -1);
    };
    const ramp = (b, d = .45) => { const x = atB(b); return x == null ? 0 : eo(cl(x / d, 0, 1)); };
    const state = (list, d = .4) => {
      let cur = null, prev = null, k = 1, since = -1;
      (list || []).forEach(([b, v]) => { const x = atB(b); if (x != null && x >= 0) { prev = cur; cur = v; k = eo(cl(x / d, 0, 1)); since = x; } });
      return { v: cur, prev, k, since };
    };
    return { t, atB, ramp, state };
  }
  const beatsOf = (...l) => l.flat(Infinity).filter(b => b && typeof b === 'string');

  /* ================================ sect ================================ */
  const wavy = (x0, x1, y, s) => { let d = `M${x0} ${y}`; for (let x = x0 + 40; x <= x1; x += 40) d += `L${x} ${f1(y + Math.sin(x * .013 + s) * 5)}`; return d; };
  const FD = {   // finds, drawn centred at 0,0 (their bottom at +h/2)
    box: (f, w) => `<rect class="ol" x="${-w / 2}" y="-30" width="${w}" height="60" rx="6" fill="${FIND[f.col] || f.col || FIND.o}"/><path d="M${-w / 2} -14H${w / 2}" stroke="#2A140C" stroke-width="3" opacity=".3"/><text class="lbl" x="0" y="12" text-anchor="middle">${esc(f.label || '')}</text>`,
    tool: (f, w) => `<rect class="ol" x="${-w / 2}" y="-26" width="${w}" height="56" rx="8" fill="${FIND[f.col] || FIND.r}"/><path d="M-36 -26V-42H36V-26" stroke="#2A140C" stroke-width="7" fill="none"/><text x="0" y="12" text-anchor="middle" style="font-size:22px">${esc(f.label || '')}</text>`,
    bone: () => `<path d="M-46 0c-14 -14 -2 -28 10 -18l72 0c12 -10 24 4 10 18c14 14 2 28 -10 18l-72 0c-12 10 -24 -4 -10 -18z" fill="#E9DFC8" opacity=".75"/>`,
    key: (f) => `<circle class="ol" cx="-22" cy="0" r="20" fill="${FIND.a}"/><circle cx="-22" cy="0" r="7" fill="#2A140C"/><path class="ol" d="M-2 -6H50V6H40V18H30V6H-2Z" fill="${FIND.a}"/>${f.label ? `<text class="lbl" x="4" y="52" text-anchor="middle" style="fill:#FFF6EA">${esc(f.label)}</text>` : ''}`,   // label under the key, inside the layer (preview 2 overlap)
    doc: (f, w) => `<path class="ol" d="M${-w / 2} -30H${w / 2 - 14}L${w / 2} -16V30H${-w / 2}Z" fill="#E9DFC8"/><text class="lbl" x="0" y="8" text-anchor="middle">${esc(f.label || '')}</text>`,
  };
  SL.kind('sect', {
    fx: 'none',
    beats: it => beatsOf((it.layers || []).map(l => [l.b, l.out, l.badge && l.badge.b, (l.finds || []).map(f => [f.b, f.out])]), (it.hl || []).map(h => [h.b, h.until]), (it.red || []).map(r => r.b), it.lock),
    html: it => {
      const W = it.w, Hh = it.h, SK = it.stake != null ? it.stake : 330, X1 = W - SK, N = it.layers.length, LH = it.lh || Math.min(110, (Hh - 120) / N);
      /* one type size for every tag of a dig, the largest (16-22 px) the longest label fits; never squeezed with textLength
         (docker-image-size preview 2: "npm ci (all)" and "node:24-alpine" read squashed beside a 22 px "build"). Too long → widen the stake */
      const TAV = SK - 112, TL = it.layers.reduce((m, l) => Math.max(m, String(l.label).length), 1), TFS = Math.min(it.tfs || 22, 22, TAV / (TL * .6));   // tfs: match the tag size of a neighbouring dig
      if (SK && TFS < 16) throw new Error(`sediment: ${it.id} stake ${SK}px is too narrow for "${it.layers.find(l => String(l.label).length === TL).label}" at 16 px: stake >= ${Math.ceil(TL * .6 * 16 + 112)}`);
      const ly = it.layers.map((l, i) => {
        const yb = Hh - i * LH, yt = yb - LH, col = l.col || COLS[(i + (it.shade || 0)) % COLS.length];
        const gr = Array.from({ length: Math.round(X1 / 22) }, (_, k) => `<circle class="gr" cx="${f1(8 + HS(k + i * 31) * (X1 - 16))}" cy="${f1(yt + 10 + HS(k * 3 + i) * (LH - 18))}" r="${f1(1.6 + HS(k + 5) * 2.4)}"/>`).join('');
        const finds = (l.finds || []).map((f, j) => { const w = f.w || Math.max(120, (f.label || '').length * 13 + 40); return `<g class="find" data-j="${j}" transform="translate(${f1(f.x * X1)} ${f1(yt + LH / 2 + 4 + (f.dy || 0))})">${FD[f.t || 'box'](f, w)}</g>`; }).join('');
        const badge = l.badge ? `<g class="bd" transform="translate(${f1(X1 - 20)} ${f1(yt + LH / 2)})"><rect x="${-(l.badge.text.length * 12.6 + 30)}" y="-20" width="${f1(l.badge.text.length * 12.6 + 30)}" height="40" fill="#0B1024" stroke="var(--${({ g: 'green', r: 'rose', a: 'amber', b: 'blue' })[l.badge.cls || 'g']})" stroke-width="3"/><text x="${-(l.badge.text.length * 12.6 + 15)}" y="7" fill="var(--${({ g: 'green', r: 'rose', a: 'amber', b: 'blue' })[l.badge.cls || 'g']})">${esc(l.badge.text)}</text></g>` : '';
        const stake = SK ? `<g class="stake" transform="translate(${X1 + 18} ${f1(yt + LH / 2)})"><path class="stk" d="M0 0H26"/><rect class="tagc" x="26" y="-23" width="${SK - 52}" height="46" rx="6"/><text class="tagn" x="40" y="7">${l.n != null ? l.n : i + 1}</text><text class="tagt" x="70" y="8" style="font-size:${f1(TFS)}px">${esc(l.label)}</text></g>` : '';
        const lock = it.lock ? `<g class="lock" transform="translate(${f1(X1 - 48)} ${f1(yt + 26)})"><path d="M-9 0V-8a9 9 0 0 1 18 0V0"/><rect x="-13" y="0" width="26" height="20" rx="4"/></g>` : '';
        return `<g class="ly" data-i="${i}"><g class="pile"><path class="fill" d="${wavy(0, X1, yt, i)}L${X1} ${yb}L0 ${yb}Z" fill="${col}"/>${gr}<rect class="redw" x="0" y="${f1(yt)}" width="${X1}" height="${f1(LH)}"/><path class="edge" d="${wavy(0, X1, yt, i)}"/>${finds}${badge}${lock}</g>${stake}</g>`;
      }).join('');
      const pour = Array.from({ length: 48 }, (_, k) => `<circle cx="${f1(14 + HS(k + 77) * (X1 - 28))}" cy="0" r="${f1(2.5 + HS(k) * 3)}"/>`).join('');
      const surf = it.surface ? `<g class="surf"><path class="grass" d="M6 0H${X1 - 6}"/><g transform="translate(${f1(X1 * .14)} 0)"><path class="tent" d="M0 0L52 -80L104 0Z"/><path d="M52 -80V0" stroke="#2A140C" stroke-width="3"/></g>` +
        `<g transform="translate(${f1(X1 * .86)} 0)"><circle class="lhalo" cx="0" cy="-130" r="56"/><path class="lpost" d="M0 0V-124"/><circle class="lbulb" cx="0" cy="-130" r="12"/></g></g>` : '';
      return `<svg class="sd-sect" viewBox="0 0 ${W} ${Hh}">${it.title ? `<text class="ttl" x="0" y="20">${esc(it.title)}</text>` : ''}${ly}<g class="pour">${pour}</g>${surf}</svg>`;
    },
    frame: (c, B, it, e) => {
      const K = clock(c, B), Hh = it.h, SK = it.stake != null ? it.stake : 330, N = it.layers.length, LH = it.lh || Math.min(110, (Hh - 120) / N);
      let top = Hh, pourAt = null, falling = false;
      const L = [...e.querySelectorAll('.ly')];
      it.layers.forEach((l, i) => {
        const g = L[i], x = K.atB(l.b), out = l.out ? K.ramp(l.out, .6) : 0;
        // drop: the layer falls from 190 px above its place (gravity), lands on the pile at .5 s, squashes and settles
        const d = x == null ? 1 : x < 0 ? 0 : x >= 99 ? 1 : cl(x / .5, 0, 1), k = d;
        const land = x == null || x >= 99 ? 1 : cl((x - .5) / .22, 0, 1), sq = d >= 1 ? 1 - .1 * Math.sin(land * Math.PI) : 1;
        const yb = Hh - i * LH, fall = -190 * (1 - d * d);
        g.querySelector('.pile').setAttribute('transform', `translate(0 ${f1(yb + fall - 70 * out - yb * sq)}) scale(1 ${f1(sq)})`);
        g.querySelector('.stake') && g.querySelector('.stake').setAttribute('transform', g.querySelector('.stake').getAttribute('transform').replace(/translate\(([-\d.]+) [-\d.]+\)/, (m, x0) => `translate(${x0} ${f1(yb - LH / 2 + fall)})`));
        g.style.opacity = (d > 0 ? cl(d * 4, 0, 1) * (1 - out) : 0).toFixed(3);
        if (x != null && x >= .5 && x < 1.1) pourAt = { i, x: x - .5 }; if (x != null && x >= 0 && x < .5) falling = true;
        if (d >= 1 && out < .5) top = Math.min(top, yb - LH);
        (l.finds || []).forEach((f, j) => {
          const fe = g.querySelector(`.find[data-j="${j}"]`); if (!fe) return;
          const fx = f.b ? K.ramp(f.b, .35) : 1, fo = f.out ? K.ramp(f.out, .4) : 0;
          fe.style.opacity = (fx * (1 - fo)).toFixed(3);
        });
        const bd = g.querySelector('.bd'); if (bd) bd.style.opacity = K.ramp(l.badge.b, .3).toFixed(3);
        const lk = g.querySelector('.lock'); if (lk) lk.style.opacity = K.ramp(it.lock, .35).toFixed(3);
        const hl = (it.hl || []).some(h => h.i === i && K.ramp(h.b, .2) > .5 && !(h.until && K.ramp(h.until, .2) > .5));
        g.classList.toggle('hl', hl);
        const red = (it.red || []).filter(r => r.i === i).reduce((m, r) => Math.max(m, K.ramp(r.b, .3)), 0);
        g.querySelector('.redw').style.opacity = (.45 * red).toFixed(3);
      });
      // landing dust: grains puff up off the new top edge and spread sideways for .6 s
      const P = e.querySelector('.pour');
      if (pourAt) {
        const yt = Hh - (pourAt.i + 1) * LH, f = cl(pourAt.x / .6, 0, 1), X1 = it.w - SK;
        P.style.opacity = (1 - f).toFixed(3);
        P.querySelectorAll('circle').forEach((g, k) => { const cx = 14 + HS(k + 77) * (X1 - 28), dir = cx < X1 / 2 ? -1 : 1;
          g.setAttribute('transform', `translate(${f1(dir * f * (20 + HS(k) * 40))} ${f1(yt - Math.sin(f * Math.PI) * (12 + HS(k + 9) * 26))})`); g.setAttribute('cy', 0); });
      } else P.style.opacity = 0;
      const S = e.querySelector('.surf'); if (S) { S.setAttribute('transform', `translate(0 ${f1(top)})`); S.style.opacity = top < Hh ? (falling ? .35 : 1) : 0; }
    },
  });

  /* ================================ heads ================================
     {steps: [[beat, eyebrow, h1]]}: from each beat the slide's own eyebrow and headline swap (a .35 s dip and rise), so a
     scene that keeps building (one diagram across several lines) stays one slide. Draws nothing itself. */
  SL.kind('heads', {
    fx: 'none',
    beats: it => beatsOf(it.steps.map(s => s[0])),
    html: () => '<div class="sd-heads"></div>',
    frame: (c, B, it, e) => {
      const K = clock(c, B), eb = document.getElementById(c.p + 'eb'), h = document.getElementById(c.p + 'h1');
      let cur = null, since = 99; it.steps.forEach(st => { const x = K.atB(st[0]); if (x != null && x >= 0) { cur = st; since = x; } });
      const set = (el, v, isH) => { if (!el || v == null) return; if (el.dataset.hv !== v) { if (el.dataset.h0 == null) el.dataset.h0 = el.innerHTML; el.innerHTML = isH && window.h1Lines ? h1Lines(v) : v; el.dataset.hv = v; } };
      if (cur) { set(eb, cur[1]); set(h, cur[2], true); } else { [eb, h].forEach(el => { if (el && el.dataset.h0 != null && el.dataset.hv !== '') { el.innerHTML = el.dataset.h0; el.dataset.hv = ''; } }); }
      const d = cur && since < .35 ? since / .35 : 1, o = d < 1 ? eo(d) : 1;
      [eb, h].forEach(el => { if (el) { el.style.transform = o < 1 ? `translateY(${f1(10 * (1 - o))}px)` : ''; el.style.filter = o < 1 ? `opacity(${f1(o)})` : ''; } });
    },
  });

  /* ================================ core ================================ */
  SL.kind('core', {
    fx: 'pop',
    beats: it => beatsOf((it.steps || []).map(s => s[0])),
    html: it => `<div class="sd-core"><div class="lab" style="top:0">${esc(it.label || 'core sample')}</div><div class="val" style="top:26px">–</div><div class="tube" style="height:${it.h - 92}px"><div class="fill"></div></div></div>`,
    frame: (c, B, it, e) => {
      const K = clock(c, B), max = it.max || 1400, st = it.steps || [];
      let v = st.length ? st[0][1] : 0;
      st.forEach(([b, mb], i) => { if (i === 0) return; const x = K.atB(b); if (x != null && x >= 0) { const k = eo(cl(x / 1.2, 0, 1)); v = v + (mb - v) * k; } });
      e.querySelector('.fill').style.height = f1(100 * cl(v / max, .02, 1)) + '%';
      const val = e.querySelector('.val'); val.textContent = sz(v);
      val.style.color = it.good != null && v <= it.good + .5 ? 'var(--green)' : 'var(--rose)';
    },
  });

  /* ================================ rbar ================================ */
  SL.kind('rbar', {
    fx: 'none',
    beats: it => beatsOf(it.rows.map(r => r.b), (it.steps || []).map(s => s.b), it.shrink && it.shrink.b),
    html: it => {
      const rh = it.h / it.rows.length, lw = it.lw || 300;
      return `<div class="sd-rb">${it.rows.map((r, i) => `<div class="row ${r.cls || ''}" data-i="${i}" style="top:${f1(i * rh)}px;height:${f1(rh)}px"><div class="lb" style="width:${lw}px">${r.label}${r.sub ? `<small>${esc(r.sub)}</small>` : ''}</div><div class="tr"><div class="bar"></div><div class="num"></div></div></div>`).join('')}</div>`;
    },
    frame: (c, B, it, e) => {
      const K = clock(c, B), lw = it.lw || 300, sk = it.shrink ? K.ramp(it.shrink.b, .7) : 0, cw = it.w + ((it.shrink || {}).w - it.w || 0) * sk, tw = cw - lw - 170, max = it.max;
      if (it.shrink) { const box = e.closest('[id]') || e; box.style.width = f1(cw) + 'px'; }
      e.querySelectorAll('.row').forEach((row, i) => {
        const r = it.rows[i], k = K.ramp(r.b, .6);
        let mb = r.mb; (it.steps || []).filter(s => s.row === i).forEach(s => { const q = K.ramp(s.b, .8); mb = mb + (s.mb - mb) * q; });
        const w = tw * cl(mb / max, .004, 1) * k;
        row.style.opacity = (k > 0 ? 1 : .0).toFixed(3);
        row.querySelector('.bar').style.width = f1(w) + 'px';
        const n = row.querySelector('.num'); n.style.left = f1(w) + 'px'; n.textContent = r.num || sz(mb * (k >= 1 ? 1 : k)); n.style.opacity = k.toFixed(3);
      });
    },
  });

  /* ================================ dd: Docker Desktop ================================ */
  const NAV = [['Containers', 'M3 7l9-4 9 4v10l-9 4-9-4z'], ['Images', 'M4 5h16v14H4zM4 10h16'], ['Volumes', 'M4 6c0-2 16-2 16 0v12c0 2-16 2-16 0zM4 6c0 2 16 2 16 0'], ['Builds', 'M4 20h16M7 16V9M12 16V5M17 16v-4'], ['Docker Hub', 'M12 3l8 5v8l-8 5-8-5V8z'], ['Docker Scout', 'M12 3l7 3v6c0 4-3 7-7 9-4-2-7-5-7-9V6z'], ['Extensions', 'M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z']];
  SL.kind('dd', {
    fx: 'enter',
    beats: it => beatsOf((it.rows || []).map(r => r.b), (it.hl || []).map(h => h.b), it.scout && it.scout.b),
    html: it => {
      const tab = it.tab || 'images', logo = SL.src('docker');
      const nav = NAV.map(([n, d]) => `<div class="${(tab === 'images' && n === 'Images') || (tab === 'scout' && n === 'Docker Scout') ? 'on' : ''}"><svg viewBox="0 0 24 24"><path d="${d}"/></svg>${n}</div>`).join('');
      const main = tab === 'scout'
        ? `<h3>Docker Scout</h3><div class="hint">${esc(it.scout.image)} · vulnerabilities</div><div class="scout">${[['c', 'Critical', it.scout.crit], ['h', 'High', it.scout.high], ['m', 'Medium', it.scout.med], ['l', 'Low', it.scout.low]].map(([k, l, v]) => `<div class="vb ${k}"><b>${v}</b><span>${l}</span></div>`).join('')}</div><div class="pk">${esc(it.scout.pkgs || '')}</div>`
        : `<h3>Images</h3><div class="hint">Local · ${esc(it.hint || 'myapi')}</div><table><tr><th>Name</th><th>Tag</th><th>Image ID</th><th>Created</th><th class="sz">Size</th></tr>${(it.rows || []).map((r, i) => `<tr data-i="${i}"><td class="nm">${esc(r.name)}</td><td>${esc(r.tag)}</td><td>${esc(r.id)}</td><td>${esc(r.created || 'now')}</td><td class="sz">${esc(r.size)}${r.up ? '<span class="up">▲</span>' : ''}</td></tr>`).join('')}</table>`;
      return `<div class="sd-dd"><div class="top"><div class="dots"><i></i><i></i><i></i></div><div class="brand"><img src="${logo}" alt="">Docker Desktop</div><div class="srch">Search</div></div>` +
        `<div class="body"><div class="nav">${nav}</div><div class="main">${main}</div></div><div class="sbar"><i></i>Engine running</div></div>`;
    },
    frame: (c, B, it, e) => {
      const K = clock(c, B);
      e.querySelectorAll('tr[data-i]').forEach((tr, i) => { const r = it.rows[i]; const k = r.b ? K.ramp(r.b, .3) : 1; tr.style.opacity = k.toFixed(3); tr.style.transform = `translateY(${f1((1 - k) * 12)}px)`;
        tr.classList.toggle('hl', (it.hl || []).some(h => h.row === i && K.ramp(h.b, .2) > .5)); });
      const sc = e.querySelector('.scout'); if (sc) { const k = K.ramp(it.scout.b, .4); sc.style.opacity = k.toFixed(3); }
    },
  });

  /* ================================ dive ================================ */
  /* dive, rebuilt from a real capture of Dive 0.13.1 at 160x45 (projects/docker-image-size/source/captures/dive-v1-*.txt/.ans,
     preview 1: "are they accurate"): left 80 columns = Layers (Cmp block: green below the selected layer, magenta on it;
     the selected row bold reverse video), Layer Details, Image Details; right = Current Layer Contents (Permission UID:GID
     Size Filetree; rows added in the layer in green); pane titles bold on their own rule line, the focused one heavy
     (┃ ● … ┣━), the others light (│ … ├─); the key bar in reverse video at the bottom. Text only, the terminal's colours.
     {layers: [[size, cmd]], sel: [[beat, i]], tree: [[beat, perm, uidgid, size, name, added?]], image: {b?, name, total, wasted, eff},
      digest?: {i: 'sha256:…'}} */
  SL.kind('dive', {
    fx: 'enter',
    beats: it => beatsOf((it.sel || []).map(s => s[0]), (it.tree || []).map(t => t[0]), it.image && it.image.b),
    html: it => `<div class="sd-dive" style="--fs:${it.fs || 15}px"><div class="bar"><i style="background:#FF5F57"></i><i style="background:#FEBC2E"></i><i style="background:#28C840"></i><span>${esc(it.title || 'dive myapi:v1')}</span></div><pre></pre></div>`,
    frame: (c, B, it, e) => {
      const K = clock(c, B), sel = K.state(it.sel || []).v, W1 = 80, pad = (x, w) => { x = String(x); return x.length >= w ? x.slice(0, w) : x + ' '.repeat(w - x.length); };
      const L = [], R = [];
      const heavy = t => `<b>┃ ● ${t} ┣${'━'.repeat(W1 - t.length - 7)}</b>`, light = (t, w) => `<b>│ ${t} ├${'─'.repeat(w - t.length - 4)}</b>`;
      L.push(' '.repeat(W1)); R.push(light('Current Layer Contents', 78));
      L.push(heavy('Layers')); R.push('<b>Permission     UID:GID       Size  Filetree</b>');
      L.push('<b>' + pad('Cmp   Size  Command', W1) + '</b>');
      it.layers.forEach((ly, i) => {
        const blk = sel == null ? '  ' : i < sel ? '<span class="cg">  </span>' : i === sel ? '<span class="cm">  </span>' : '  ';
        const txt = pad(`  ${String(ly[0]).padStart(8)}  ${ly[1]}`, W1 - 2);
        L.push(blk + (i === sel ? `<span class="s">${esc(txt)}</span>` : esc(txt)));
      });
      const ly = sel != null ? it.layers[sel] : null;
      L.push(''); L.push(light('Layer Details', W1));
      L.push('<b>Tags:</b>   (unavailable)'); L.push('<b>Id:</b>     blobs'); L.push('<b>Size:</b>   ' + (ly ? esc(ly[0]) : ''));
      L.push('<b>Digest:</b> ' + esc(((it.digest || {})[sel]) || 'sha256:5c0f407d83f9e93d8a16a1ba28feb5226431b6faa3506b9910d4b2fb905bc84f').slice(0, 72));
      L.push('<b>Command:</b>'); L.push(ly ? esc(ly[1]) : '');
      if (it.image) { const k = it.image.b ? K.ramp(it.image.b, .3) > .5 : true;
        L.push(''); L.push(light('Image Details', W1));
        L.push('<b>Image name:</b> ' + esc(it.image.name)); L.push(k ? '<b>Total Image size:</b> ' + esc(it.image.total) : '');
        L.push(k ? '<b>Potential wasted space:</b> ' + esc(it.image.wasted) : ''); L.push(k ? '<b>Image efficiency score:</b> ' + esc(it.image.eff) : ''); }
      (it.tree || []).forEach(t => { const x = K.atB(t[0]); if (x == null || x < 0) return;
        const row = `${pad(t[1], 15)}${String(t[2]).padStart(7)}  ${String(t[3]).padStart(9)}  ${t[4]}`; R.push(t[5] ? `<span class="g">${esc(row)}</span>` : esc(row)); });
      const n = Math.max(L.length, R.length), o = [];
      for (let i = 0; i < n; i++) { const l = L[i] || '', vis = l.replace(/<[^>]+>/g, '').replace(/&[a-z]+;/g, 'x').length; o.push(l + ' '.repeat(Math.max(0, W1 - vis)) + (R[i] || '')); }
      o.push('<span class="kb">▏<b>^C</b> Quit ▏<b>Tab</b> Switch view ▏<b>^F</b> Filter ▏<span class="kt"><b>^L</b> Show layer changes</span> ▏<b>^A</b> Show aggregated changes ▏</span>');
      e.querySelector('pre').innerHTML = o.join('\n');
    },
  });

  /* ================================ gauge (RAM / CPU that hold still) ================================ */
  SL.kind('gauge', {
    fx: 'pop',
    html: it => { const n = it.dials.length, w = it.w / n, r = Math.min(w * .38, it.h * .42);
      return `<svg class="sd-gauge" viewBox="0 0 ${it.w} ${it.h}">${it.dials.map((d, i) => { const cx = w * i + w / 2, cy = it.h * .62;
        const arc = `M${f1(cx - r)} ${f1(cy)}A${f1(r)} ${f1(r)} 0 0 1 ${f1(cx + r)} ${f1(cy)}`; const a = Math.PI * (1 - d.v / 100);
        return `<path d="${arc}" fill="none" stroke="#2D3760" stroke-width="22" stroke-linecap="round"/><path d="${arc}" fill="none" stroke="#5BE3A0" stroke-width="22" stroke-linecap="round" pathLength="100" stroke-dasharray="${d.v} 100"/>` +
          `<g class="nd" data-i="${i}" transform="translate(${f1(cx)} ${f1(cy)})"><path d="M0 0L${f1(Math.cos(a) * r * .8)} ${f1(-Math.sin(a) * r * .8)}" stroke="#F3ECDD" stroke-width="7" stroke-linecap="round"/><circle r="12" fill="#F3ECDD"/></g>` +
          `<text x="${f1(cx)}" y="${f1(cy + 56)}" text-anchor="middle">${esc(d.label)}</text>`; }).join('')}</svg>`; },
    frame: (c, B, it, e) => { e.querySelectorAll('.nd').forEach((n, i) => { n.style.transform = `rotate(${f1(Math.sin(c.local * 3 + i) * .6)}deg)`; }); },
  });


  /* ================================ twin: two running containers, the same live load ================================
     docker-image-size preview 2 ("reanimate and redesign this better", the RAM/CPU dials): two containers side by side,
     each a card with its image tag and image size (a bar to scale), then one live graph per row (Memory, CPU) that scrolls
     like a system monitor. Both cards draw the SAME trace (same code, same work): only the image differs. No values on
     the graphs (an illustration, not a measurement). An "=" badge between the cards lands on each row's beat.
     {cards: [{name, image, size (text), mb, cls}], max (MB for a full size bar), rows: [{label, b, kind: 'mem'|'cpu'}], b (cards), b2? (second card)} */
  const TW = { head: 128, gap: 170, pad: 26 }; let TWN = 0;   // TWN: unique clipPath ids across the deck
  const twTrace = (kind, x, t) => { const u = x + t * 42;
    return kind === 'cpu' ? .42 + .2 * Math.sin(u * .045) + .12 * Math.sin(u * .13 + 1.3) + .1 * Math.max(0, Math.sin(u * .021 + 2)) ** 6 * 2.4
      : .55 + .05 * Math.sin(u * .018) + .025 * Math.sin(u * .07 + .7); };
  SL.kind('twin', {
    fx: 'none',
    beats: it => beatsOf(it.b, it.b2, it.rows.map(r => r.b)),
    html: it => { const uid = 'sdtw' + (TWN++), cw = (it.w - TW.gap) / 2, rh = (it.h - TW.head) / it.rows.length, gw = cw - 2 * TW.pad;
      const card = (cd, i) => { const x0 = i * (cw + TW.gap), BX = 130, sw = Math.max(18, (gw - BX) * cd.mb / it.max);   // the size reads left of its bar, never on it
        return `<g class="tw-card" data-i="${i}" transform="translate(${f1(x0)} 0)"><rect class="tw-bg" width="${f1(cw)}" height="${f1(it.h)}" rx="16"/>` +
          `<g transform="translate(${TW.pad} 22)"><circle cx="11" cy="11" r="7" class="tw-run"/><text class="tw-name" x="30" y="19">${esc(cd.name)}</text>` +
          `<text class="tw-img" x="${f1(gw)}" y="19" text-anchor="end">${esc(cd.image)}</text>` +
          `<text class="tw-mb ${cd.cls || ''}" x="0" y="67">${esc(cd.size)}</text><rect class="tw-track" x="${BX}" y="48" width="${f1(gw - BX)}" height="24" rx="6"/><rect class="tw-size ${cd.cls || ''}" data-w="${f1(sw)}" x="${BX}" y="48" width="${f1(sw)}" height="24" rx="6"/></g>` +
                    it.rows.map((r, j) => { const y = TW.head + j * rh;
            return `<g class="tw-row" data-j="${j}" transform="translate(${TW.pad} ${f1(y)})"><text class="tw-lbl" y="26">${esc(r.label)}</text>` +
              `<rect class="tw-plot" y="40" width="${f1(gw)}" height="${f1(rh - 62)}" rx="8"/>` +
              [1, 2, 3].map(k => `<path class="tw-grid" d="M0 ${f1(40 + (rh - 62) * k / 4)}H${f1(gw)}"/>`).join('') +
              `<clipPath id="${uid}-${i}${j}"><rect class="tw-clip" y="40" width="0" height="${f1(rh - 62)}"/></clipPath>` +
              `<g clip-path="url(#${uid}-${i}${j})"><path class="tw-area ${r.kind}"/><path class="tw-line ${r.kind}"/></g></g>`; }).join('') + '</g>'; };
      const eq = it.rows.map((r, j) => `<g class="tw-eq" data-j="${j}" transform="translate(${f1(it.w / 2)} ${f1(TW.head + j * rh + 40 + (rh - 62) / 2)})"><circle r="40"/><text y="16" text-anchor="middle">=</text></g>`).join('');
      return `<svg class="sd-twin" viewBox="0 0 ${it.w} ${it.h}">${it.cards.map(card).join('')}${eq}</svg>`; },
    frame: (c, B, it, e) => {
      const K = clock(c, B), cw = (it.w - TW.gap) / 2, rh = (it.h - TW.head) / it.rows.length, gw = cw - 2 * TW.pad, ph = rh - 62;
      e.querySelectorAll('.tw-card').forEach(g => { const i = +g.dataset.i, k = K.ramp(i ? (it.b2 || it.b) : it.b, .5);
        g.style.opacity = k.toFixed(3); g.style.transform = `translate(${f1(i * (cw + TW.gap))}px,${f1(30 * (1 - k))}px)`;
        const sz = g.querySelector('.tw-size'), sk = K.ramp(i ? (it.b2 || it.b) : it.b, 1.1); sz.setAttribute('width', f1(+sz.dataset.w * sk));
        g.querySelector('.tw-run').style.opacity = (.55 + .45 * Math.sin(c.local * 4)).toFixed(3);
        g.querySelectorAll('.tw-row').forEach(rw => { const j = +rw.dataset.j, r = it.rows[j], kr = K.ramp(r.b, 1.2);
          rw.style.opacity = (.35 + .65 * K.ramp(r.b, .3)).toFixed(3);
          rw.querySelector('.tw-clip').setAttribute('width', f1(gw * kr));
          let d = ''; for (let x = 0; x <= gw; x += 6) d += (x ? 'L' : 'M') + f1(x) + ' ' + f1(40 + ph * (1 - twTrace(r.kind, x, c.local)));
          rw.querySelector('.tw-line').setAttribute('d', d); rw.querySelector('.tw-area').setAttribute('d', d + `L${f1(gw)} ${f1(40 + ph)}L0 ${f1(40 + ph)}Z`); }); });
      e.querySelectorAll('.tw-eq').forEach(q => { const k = K.ramp(it.rows[+q.dataset.j].b + '+.9', .4);
        q.style.opacity = k.toFixed(3); q.style.transformBox = 'fill-box'; q.style.transformOrigin = 'center';
        q.style.scale = f1(k < 1 ? .5 + .5 * k + .25 * Math.sin(k * Math.PI) : 1); });
    },
  });

  /* ================================ art: an inked drawing with parts that pop and move ================================ */
  SL.kind('art', {
    fx: 'none',
    beats: it => beatsOf((it.parts || []).map(p => [p.b, p.out, (p.kf || []).map(k => k[0])])),
    html: it => `<svg class="sd-art" viewBox="0 0 ${(it.vb || [it.w, it.h]).join(' ')}" preserveAspectRatio="xMidYMid meet">${it.svg}</svg>`,
    frame: (c, B, it, e) => {
      const K = clock(c, B);
      (it.parts || []).forEach(p => {
        e.querySelectorAll(`[data-k="${p.sel}"]`).forEach(n => {
          const k = p.b ? K.ramp(p.b, p.d || .45) : 1, o = p.out ? K.ramp(p.out, .4) : 0;
          let x = 0, y = 0, s = 1, r = 0, op = 1;
          (p.kf || []).forEach(([b, v]) => { const q = K.ramp(b, v.d || .8); x += ((v.x || 0) - x) * q * (v.x != null); y += ((v.y || 0) - y) * q * (v.y != null); if (v.s != null) s += (v.s - s) * q; if (v.r != null) r += (v.r - r) * q; if (v.o != null) op += (v.o - op) * q; });
          const pop = p.pop === false ? 1 : (k < 1 ? .6 + .4 * k + .12 * Math.sin(k * Math.PI) : 1);
          n.style.opacity = (k * (1 - o) * op).toFixed(3);
          n.style.transformBox = 'fill-box'; n.style.transformOrigin = 'center bottom';
          n.style.transform = `translate(${f1(x)}px,${f1(y + (p.drop ? -80 * (1 - k) : 0))}px) scale(${f1(s * pop)}) rotate(${f1(r)}deg)`;
        });
      });
    },
  });

  /* a checked code file's lines (npm run check-code → code.js); '$ ' marks them as typed commands for a Terminal */
  if (!window.CF) window.CF = f => { const l = (window.CODE || {})[f]; if (!l) throw new Error('code/' + f + ' missing: run npm run check-code'); return l.slice(); };
  if (!window.CMD) window.CMD = f => CF(f).map((l, i, a) => i && /\\$/.test(a[i - 1]) ? l : '$ ' + l);

  const X = (o, extra) => Object.assign(o, extra || {});
  window.SD = {
    sz, COLS, FIND, clock,
    sect: (id, x, y, w, h, layers, o) => X({ id, k: 'sect', x, y, w, h, layers }, o),
    core: (id, x, y, w, h, steps, o) => X({ id, k: 'core', x, y, w, h, steps }, o),
    rbar: (id, x, y, w, h, rows, max, o) => X({ id, k: 'rbar', x, y, w, h, rows, max }, o),
    dd: (id, x, y, w, h, o) => X({ id, k: 'dd', x, y, w, h }, o),
    dive: (id, x, y, w, h, layers, o) => X({ id, k: 'dive', x, y, w, h, layers }, o),
    gauge: (id, x, y, w, h, dials, o) => X({ id, k: 'gauge', x, y, w, h, dials }, o),
    twin: (id, x, y, w, h, cards, rows, o) => X({ id, k: 'twin', x, y, w, h, cards, rows }, o),
    art: (id, x, y, w, h, svg, o) => X({ id, k: 'art', x, y, w, h, svg }, o),
    heads: (steps) => ({ id: 'hds', k: 'heads', x: 0, y: 0, w: 1, h: 1, steps }),
  };

  /* ================================ the ground ================================ */
  const W = 1920, H = 1080;
  /* preview 1 review: "Background should move". Two star fields drift left at different speeds (parallax) and twinkle, a
     shooting star crosses every ~8 s, the horizon silhouettes sway a little, the excavator arm digs, the strata flow and
     grains stream along the earth band. All of it a pure function of T. */
  const STARS = Array.from({ length: 90 }, (_, i) => ({ x: HS(i) * W, y: HS(i + 99) * 560, r: .9 + HS(i + 7) * 1.6, v: i % 3 ? 5 : 11 }));
  const stratD = (i, T) => Array.from({ length: 26 }, (_, k) => `${k ? 'L' : 'M'}${k * 80} ${f1(H - 110 + i * 34 + Math.sin(k * .9 + i + T * (.5 + i * .15)) * 6)}`).join('');
  function html() {
    const stars = STARS.map((st, i) => `<circle class="star" cx="${f1(st.x)}" cy="${f1(st.y)}" r="${f1(st.r)}"/>`).join('');
    const tent = x => `<path class="silh" d="M${x} ${H - 130}l30 -46l30 46z"/>`;
    const exc = `<g class="silh exc" transform="translate(1790 ${H - 130}) scale(.55)"><path d="M-80 0h150v-46h-150z"/><g class="arm"><path d="M-40 -46l60 -120l90 40l-8 14l-80 -34l-50 104z"/><path d="M102 -120l40 60h-40z"/></g></g>`;
    const strata = [0, 1, 2].map(i => `<path class="strat" d="${stratD(i, 0)}"/>`).join('');
    const grains = Array.from({ length: 56 }, (_, i) => `<circle class="grain" cx="${f1(HS(i + 300) * W)}" cy="${f1(H - 120 + HS(i + 400) * 110)}" r="${f1(1.5 + HS(i + 500) * 2.2)}"/>`).join('');
    return `<div class="sd-g"><svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="none"><g class="stars">${stars}</g><path class="shoot" d="M0 0L-120 40"/><g class="hzg"><path class="hz" d="M0 ${H - 130}C400 ${H - 146} 800 ${H - 136} 1200 ${H - 144}S1700 ${H - 134} 1920 ${H - 140}V${H}H0z"/>` +
      `${tent(60)}${tent(150)}${exc}</g><rect class="earth" x="0" y="${H - 130}" width="${W}" height="130"/>${strata}${grains}</svg></div>`;
  }
  function frame(g, T) {
    if (!g.querySelector('.sd-g')) return;
    g.querySelectorAll('.sd-g .star').forEach((el, i) => { const st = STARS[i]; let x = (st.x - T * st.v) % W; if (x < 0) x += W;
      el.setAttribute('cx', f1(x)); el.style.opacity = (.25 + .6 * Math.abs(Math.sin(T * (.5 + (i % 7) * .15) + i))).toFixed(2); });
    const sh = g.querySelector('.sd-g .shoot'); if (sh) { const cyc = Math.floor(T / 8), u = T / 8 - cyc, f = cl(u / .12, 0, 1);
      sh.setAttribute('transform', `translate(${f1(300 + HS(cyc + 3) * 1400 + f * 260)} ${f1(60 + HS(cyc + 8) * 260 - f * 86)})`); sh.style.opacity = u < .12 ? (Math.sin(f * Math.PI) * .8).toFixed(2) : 0; }
    const hz = g.querySelector('.sd-g .hzg'); if (hz) hz.setAttribute('transform', `translate(${f1(Math.sin(T * .15) * 14)} 0)`);
    const arm = g.querySelector('.sd-g .arm'); if (arm) arm.setAttribute('transform', `rotate(${f1(-6 + 6 * Math.sin(T * .6))} -40 -46)`);
    g.querySelectorAll('.sd-g .strat').forEach((el, i) => el.setAttribute('d', stratD(i, T)));
    g.querySelectorAll('.sd-g .grain').forEach((el, i) => { const v = 14 + (i % 5) * 7; let x = (HS(i + 300) * W + T * v) % W; el.setAttribute('transform', `translate(${f1(x - HS(i + 300) * W)} ${f1(Math.sin(T * 1.3 + i) * 3)})`); });
  }
  window.BS_GROUND = { theme: 'sediment', kind: 'sediment', icons: {}, marks: [], routes: [], nodes: [], html, frame };
  if (window.bsInstallGround) window.bsInstallGround();
})();
