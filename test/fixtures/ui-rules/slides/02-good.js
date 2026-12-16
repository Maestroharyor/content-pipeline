/* good: the same tab with its Material icon, a photo avatar, a browser tab naming a domain (not a file) */
defineSlide({ slug: '02-good', dur: 1, data: {}, frame: () => {}, html: (d, c) => `<div style="position:absolute;inset:0;background:#10141C;font:600 28px/1.3 sans-serif;color:#fff">
<div class="bs-vsc" style="position:absolute;left:200px;top:200px;width:900px;height:300px;background:#1E1E1E">
  <span class="tab" style="position:absolute;left:20px;top:20px"><i class="fi mi" data-file="store_post.rs" style="display:inline-block;width:20px;height:20px">${window.MATERIAL_FILES.icon('store_post.rs')}</i>store_post.rs</span></div>
<div class="chrome" style="position:absolute;left:1200px;top:200px"><span class="tab">cloud.laravel.com</span></div>
<img id="${c.p}av" alt="" src="data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==" style="position:absolute;left:300px;top:640px;width:72px;height:72px;border-radius:50%;background:#555">
<div id="${c.p}box" style="position:absolute;left:1200px;top:600px;width:300px;height:120px;background:#2A3350"></div></div>` });
