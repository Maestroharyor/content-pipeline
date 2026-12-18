/* A still of a product console. Vendor-neutral: `skin` picks the palette, so LifeTech Facts can mock the
   AWS console while another brand mocks its own dashboard from the same spec.

   consoleMock({
     skin: 'aws' | 'plain' | 'dark',          // palette only; structure is identical
     chrome: 'browser' | 'app' | 'none',      // traffic lights + URL bar, a product nav bar, or nothing
     url, product, region, account,           // chrome content
     nav: ['Instances', …], active: 0,        // left rail; omit for no rail
     crumb: ['EC2', 'Instances'],
     title, info, buttons: ['Connect', 'Actions ▾'], primary: 'Launch',
     cols: ['Resource', 'Type', 'State'] | [{ l, w }],
     rows: [['i-0f3a…', 'EC2', 'Running']],   // cell: string | {mono} | {link} | {state:[text,'ok'|'warn'|'err']}
     bars: [{ l: 'EC2', v: '$412', w: 0.8 }], // a cost/usage breakdown instead of, or under, the table
     flash: { text, kind: 'info'|'warn'|'err' },
     flag: 'Still billing',                   // the tab that overlaps the top-right corner
   })
   Pure: spec in, HTML out. No ids, no animation — this is a photograph, not a screen. */
(function () {
  const H = () => window.LH;

  /* The first column is an identifier, the last is usually a state. Callers can be explicit instead. */
  function cell(c, i, last) {
    const esc = H().esc;
    if (c && typeof c === 'object') {
      if (c.state) return '<td class="state"><i class="' + (c.state[1] || 'ok') + '"></i><b class="'
        + (c.state[1] || 'ok') + '">' + esc(c.state[0]) + '</b></td>';
      if (c.mono) return '<td class="mono">' + esc(c.mono) + '</td>';
      if (c.link) return '<td class="id">' + esc(c.link) + '</td>';
      if (c.html) return '<td>' + c.html + '</td>';
    }
    if (i === 0) return '<td class="id">' + esc(c) + '</td>';
    if (last) return '<td class="state"><i class="ok"></i><b class="ok">' + esc(c) + '</b></td>';
    return '<td>' + esc(c) + '</td>';
  }

  function table(c) {
    if (!c.cols || !c.rows) return '';
    const esc = H().esc;
    const cols = c.cols.map(x => typeof x === 'object' ? x : { l: x });
    const th = cols.map(x => '<th' + (x.w ? ' style="width:' + x.w + '%"' : '') + '>' + esc(x.l) + '</th>').join('');
    const rows = c.rows.map(r =>
      '<tr>' + r.map((v, i) => cell(v, i, i === cols.length - 1)).join('') + '</tr>').join('');
    return '<table><thead><tr>' + th + '</tr></thead><tbody>' + rows + '</tbody></table>';
  }

  /* A cost breakdown reads better as bars than as another table of numbers. */
  function bars(c) {
    if (!c.bars || !c.bars.length) return '';
    const esc = H().esc;
    const max = Math.max(...c.bars.map(b => b.w == null ? 1 : +b.w)) || 1;
    return '<div class="bars">' + c.bars.map(b =>
      '<div class="brow"><span class="bl">' + esc(b.l) + '</span>'
      + '<span class="bt"><i class="' + (b.c || '') + '" style="width:'
      + Math.round(((b.w == null ? 1 : +b.w) / max) * 100) + '%"></i></span>'
      + '<span class="bv">' + esc(b.v) + '</span></div>').join('') + '</div>';
  }

  function chrome(c) {
    const esc = H().esc;
    if (c.chrome === 'none') return '';
    if (c.chrome === 'app') {
      return '<div class="bar app">'
        + '<span class="prod">' + esc(c.product || '') + '</span>'
        + '<span class="grow"></span>'
        + (c.region ? '<span class="dd">' + esc(c.region) + '</span>' : '')
        + (c.account ? '<span class="dd">' + esc(c.account) + '</span>' : '')
        + '</div>';
    }
    return '<div class="bar"><u></u><u></u><u></u>'
      + '<div class="url">' + esc(c.url || '') + '</div></div>';
  }

  function head(c) {
    const esc = H().esc;
    if (!c.title && !c.buttons && !c.primary) return '';
    const btns = (c.buttons || []).map(b => {
      const dd = /▾$/.test(b);
      return '<span class="btn' + (dd ? ' dd' : '') + '">' + esc(b.replace(/\s*▾$/, '')) + '</span>';
    }).join('');
    const pri = c.primary ? '<span class="btn pri">' + esc(c.primary) + '</span>' : '';
    return '<div class="chead">'
      + (c.title ? '<b>' + esc(c.title) + '</b>' : '')
      + (c.info ? '<i>Info</i>' : '')
      + '<span class="grow"></span>' + btns + pri + '</div>';
  }

  window.consoleMock = function (c, ctx) {
    if (!c) return '';
    const esc = H().esc, rich = H().rich;
    const skin = c.skin || (ctx && ctx.vars && ctx.vars.skin) || 'plain';
    const crumb = (c.crumb || []).map((x, i, a) =>
      i === a.length - 1 ? '<b>' + esc(x) + '</b>' : '<span>' + esc(x) + '</span><i>›</i>').join('');
    const nav = (c.nav || []).map((n, i) =>
      '<a' + (i === (c.active || 0) ? ' class="on"' : '') + '>' + esc(n) + '</a>').join('');
    const flash = c.flash
      ? '<div class="flash ' + (c.flash.kind || 'info') + '">' + rich(c.flash.text) + '</div>' : '';
    const inner = flash + head(c) + table(c) + bars(c);
    const body = nav
      ? '<div class="cwrap"><div class="crail">'
        + (c.product ? '<div class="rh">' + esc(c.product) + '</div>' : '') + nav + '</div>'
        + '<div class="cbody">' + inner + '</div></div>'
      : '<div class="cbody">' + inner + '</div>';

    return '<div class="console skin-' + esc(skin) + '">'
      + '<div class="cshell">'
      + chrome(c)
      + (crumb ? '<div class="crumb">' + crumb + '</div>' : '')
      + body
      + '</div>'
      + (c.flag ? '<div class="flag">' + esc(c.flag) + '</div>' : '')
      + '</div>';
  };
})();
