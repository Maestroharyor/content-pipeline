#!/usr/bin/env node
/* Serve a live-reloading preview of one render, so a layout can be edited without re-running the CLI.
   Every request rebuilds the page from core/ and content.json, so a saved file shows on refresh. */
const http = require('http'), fs = require('fs'), path = require('path'), url = require('url');
const { parse } = require('../renderer/args');
const { resolve } = require('../renderer/config');
const { build } = require('../renderer/page');
const { RATIOS, ROOT } = require('../renderer/project');

const a = parse(process.argv.slice(2), ['project', 'brand', 'port', 'idea', 'layout', 'ratio'], ['open']);
const port = +(a.port || 4173);

const server = http.createServer((req, res) => {
  const u = url.parse(req.url, true);
  try {
    if (u.pathname === '/' || u.pathname === '/index.html') {
      const cfg = resolve({ project: a.project, brand: a.brand });          // reloaded every request
      const ideas = cfg.spec.ideas;
      const idea = ideas.find(i => i.id === (u.query.idea || a.idea)) || ideas[0];
      const layout = u.query.layout || a.layout || (idea.variants || [])[0];
      const ratio = u.query.ratio || a.ratio || (idea.ratios || cfg.ratios)[0];
      const page = build(cfg, idea, layout, ratio)
        .replace('</body>', bar(ideas, idea, layout, ratio, cfg) + '</body>');
      res.writeHead(200, { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store' });
      return res.end(page);
    }
    // everything else is a repo file (fonts)
    const file = path.join(ROOT, decodeURIComponent(u.pathname).replace(/^\/+/, ''));
    if (!file.startsWith(ROOT) || !fs.existsSync(file)) { res.writeHead(404); return res.end('not found'); }
    res.writeHead(200, { 'content-type': file.endsWith('.woff2') ? 'font/woff2' : 'application/octet-stream' });
    fs.createReadStream(file).pipe(res);
  } catch (e) {
    res.writeHead(500, { 'content-type': 'text/plain' });
    res.end(String(e && e.stack || e));
  }
});

function bar(ideas, idea, layout, ratio, cfg) {
  const opt = (name, list, cur) => '<select onchange="go(\'' + name + '\',this.value)">'
    + list.map(v => '<option' + (v === cur ? ' selected' : '') + '>' + v + '</option>').join('') + '</select>';
  return '<div style="position:fixed;left:0;bottom:0;width:100%;z-index:99;background:#0B0E14;color:#9FB0C8;'
    + 'font:13px ui-monospace,monospace;padding:8px 14px;display:flex;gap:10px;align-items:center">'
    + opt('idea', ideas.map(i => i.id), idea.id)
    + opt('layout', Object.keys(require('fs').readdirSync(path.join(ROOT, 'core/layouts'))
        .filter(f => f.endsWith('.js') && f !== '_shared.js')
        .reduce((o, f) => (o[f.replace(/\.js$/, '')] = 1, o), {})), layout)
    + opt('ratio', Object.keys(RATIOS), ratio)
    + '<span id="fit"></span>'
    + '</div><script>'
    + 'function go(k,v){const u=new URL(location);u.searchParams.set(k,v);location=u}'
    + 'addEventListener("load",()=>{const f=window.FIT||{};'
    + 'document.getElementById("fit").textContent=(f.ok?"fit "+f.scale:"OVERFLOW: "+f.reason)'
    + '+(f.degraded&&f.degraded.length?" ["+f.degraded.join(",")+"]":"")});'
    + '</script>';
}

server.listen(port, () => console.log('preview → http://localhost:' + port + '  (refresh after editing a layout)'));
