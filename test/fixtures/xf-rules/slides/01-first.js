/* bad captures: 'far' has its first highlighted phrase below its viewport (it opened on the page top); 'blank' shows a
   page that is one colour. 'ok' opens on its phrase. */
(function () {
  const win = (id, x, hlTop, page) => `<div id="${id}" style="position:absolute;left:${x}px;top:240px;width:460px;height:400px">
<div class="tr-cap" style="position:absolute;inset:0;background:#fff;overflow:hidden"><div class="vp" style="position:absolute;left:0;right:0;top:48px;bottom:0;overflow:hidden">
<div class="sc" style="position:absolute;left:0;top:0;width:460px;height:1400px;background:${page}">
${hlTop != null ? `<i class="hm" data-h="0" style="position:absolute;left:20px;top:${hlTop}px;width:300px;height:30px"></i>` : ''}</div></div></div></div>`;
  const lines = 'repeating-linear-gradient(#fff 0 18px,#222 18px 26px,#fff 26px 40px)';
  defineSlide({ slug: '01-first', dur: 2, data: {}, frame: () => {}, html: (d, c) => `<div style="position:absolute;inset:0;background:#10141C;font:600 32px/1.3 sans-serif;color:#fff">
<div style="position:absolute;left:200px;top:140px">Three windows</div>
${win(c.p + 'far', 200, 1100, lines)}${win(c.p + 'blank', 720, null, '#fff')}${win(c.p + 'ok', 1240, 120, lines)}</div>` });
})();
