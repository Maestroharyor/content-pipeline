/* bad: a .rs tab with no icon, a .go tab with Material's blank page, and a letter avatar */
defineSlide({ slug: '01-bad', dur: 1, data: {}, frame: () => {}, html: () => `<div style="position:absolute;inset:0;background:#10141C;font:600 28px/1.3 sans-serif;color:#fff">
<div class="bs-vsc" style="position:absolute;left:200px;top:200px;width:900px;height:300px;background:#1E1E1E">
  <span class="tab" style="position:absolute;left:20px;top:20px">store_post.rs</span>
  <span class="tab" style="position:absolute;left:300px;top:20px"><i class="fi mi" data-generic="1" data-file="main.go" style="display:inline-block;width:20px;height:20px"><svg viewBox="0 0 24 24" width="20" height="20"><path fill="#90a4ae" d="M6 2h8l6 6v14H6z"/></svg></i>main.go</span></div>
<div id="av" style="position:absolute;left:300px;top:640px;width:72px;height:72px;border-radius:50%;background:#7FD1FF;color:#0B1020;font:800 34px/72px sans-serif;text-align:center">A</div></div>` });
