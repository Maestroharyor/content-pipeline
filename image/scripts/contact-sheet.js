#!/usr/bin/env node
/* Tile every PNG in out/ into one sheet, so a whole run can be reviewed in a single look.
   Each tile is letterboxed onto a common cell, so mixed ratios line up. */
const fs = require('fs'), path = require('path');
const { execFileSync } = require('child_process');
const { parse } = require('../renderer/args');
const { resolve } = require('../renderer/config');

const CELL = 540;

function pngs(dir) {
  const out = [];
  (function walk(d) {
    for (const f of fs.readdirSync(d, { withFileTypes: true })) {
      const p = path.join(d, f.name);
      if (f.isDirectory()) walk(p);
      else if (f.name.endsWith('.png') && f.name !== 'contact-sheet.png') out.push(p);
    }
  })(dir);
  return out.sort();
}

const a = parse(process.argv.slice(2), ['project', 'brand', 'cols'], []);
const cfg = resolve({ project: a.project, brand: a.brand });
const files = pngs(cfg.outDir);
if (!files.length) { console.error('no PNGs in ' + cfg.outDir + ' — render first'); process.exit(1); }

const cols = Math.min(+(a.cols || 0) || Math.ceil(Math.sqrt(files.length)), files.length);
const rows = Math.ceil(files.length / cols);
const out = path.join(cfg.outDir, 'contact-sheet.png');

/* pad every tile to the same cell, then xstack into a grid (xstack needs a complete layout string) */
const inputs = files.flatMap(f => ['-i', f]);
const scale = files.map((_, i) =>
  `[${i}:v]scale=${CELL}:${CELL}:force_original_aspect_ratio=decrease,` +
  `pad=${CELL}:${CELL}:(ow-iw)/2:(oh-ih)/2:color=0x11161F[v${i}]`).join(';');
const layout = files.map((_, i) => `${(i % cols) * CELL}_${Math.floor(i / cols) * CELL}`).join('|');
const blanks = cols * rows - files.length;
const pad = Array.from({ length: blanks }, (_, i) => files.length + i);
const blankSrc = pad.map(i => `color=c=0x11161F:s=${CELL}x${CELL}:d=1[v${i}]`).join(';');
const allLayout = files.concat(pad).map((_, i) => `${(i % cols) * CELL}_${Math.floor(i / cols) * CELL}`).join('|');
const n = files.length + pad.length;
const filter = [scale, blankSrc].filter(Boolean).join(';')
  + ';' + files.concat(pad).map((_, i) => `[v${i}]`).join('') + `xstack=inputs=${n}:layout=${allLayout}[out]`;

execFileSync('ffmpeg', ['-y', '-loglevel', 'error', ...inputs,
  '-filter_complex', filter, '-map', '[out]', '-frames:v', '1', out], { stdio: 'inherit' });

console.log(files.length + ' tiles (' + cols + '×' + rows + ') → ' + path.relative(cfg.root, out));
files.forEach((f, i) => console.log('  ' + String(i + 1).padStart(2) + '  ' + path.relative(cfg.outDir, f)));
