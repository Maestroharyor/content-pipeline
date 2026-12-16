/* continues 02, but its shared box jumps 60 px to the right: SHIFT */
defineSlide({ slug: '03-grows', dur: 1, data: { continues: true }, frame: () => {}, html: (d, c) => `<div style="position:absolute;inset:0;background:#10141C">
<div id="${c.p}box" style="position:absolute;left:1260px;top:600px;width:300px;height:120px;background:#2A3350"></div></div>` });
