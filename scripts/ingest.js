#!/usr/bin/env node
/* Normalise any of the four input kinds into projects/<slug>/source/.
   video/audio → transcript.txt + vo.json · text/url → source.md
   Everything downstream reads source/, so the rest of the pipeline never knows what came in. */
const fs = require('fs'), path = require('path');
const { execFileSync } = require('child_process');
const { parse } = require('../renderer/args');
const { projectDir, ROOT } = require('../renderer/project');
const { transcribe, AUDIO_EXT, VIDEO_EXT } = require('../renderer/transcribe');

const a = parse(process.argv.slice(2), ['project', 'input', 'text', 'url', 'model', 'prompt', 'lang'], ['quiet', 'link']);
const dir = projectDir(a.project);
const src = path.join(dir, 'source');
fs.mkdirSync(src, { recursive: true });

function kindOf(input) {
  if (/^https?:\/\//i.test(input)) return 'url';
  const ext = path.extname(input).slice(1).toLowerCase();
  if (VIDEO_EXT.includes(ext)) return 'video';
  if (AUDIO_EXT.includes(ext)) return 'audio';
  if (ext === 'pdf') return 'pdf';
  return 'text';
}

function writeSource(md, note) {
  fs.writeFileSync(path.join(src, 'source.md'), md.trim() + '\n');
  console.log(note + ' → ' + path.relative(ROOT, path.join(src, 'source.md')) + '  (' + md.split(/\s+/).length + ' words)');
}

(async () => {
  if (a.text) {                                   // --text "..." or a path to a text file
    const body = fs.existsSync(a.text) ? fs.readFileSync(a.text, 'utf8') : a.text;
    return writeSource(body, 'pasted text');
  }

  if (a.url || (a.input && kindOf(a.input) === 'url')) {
    const url = a.url || a.input;
    const html = execFileSync('curl', ['-fsSL', '--max-time', '30', '-A', 'Mozilla/5.0', url]).toString();
    // strip to readable text; deliberately crude — the skill reads it and rewrites anyway
    const body = html
      .replace(/<script[\s\S]*?<\/script>/gi, '').replace(/<style[\s\S]*?<\/style>/gi, '')
      .replace(/<\/(p|div|li|h[1-6]|tr)>/gi, '\n').replace(/<li[^>]*>/gi, '- ')
      .replace(/<[^>]+>/g, '').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&')
      .replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&#39;|&rsquo;/g, "'").replace(/&quot;|&ldquo;|&rdquo;/g, '"')
      .split('\n').map(l => l.trim()).filter(Boolean).join('\n');
    return writeSource('<!-- source: ' + url + ' -->\n\n' + body, 'fetched ' + url);
  }

  if (!a.input) throw new Error('pass --input <file|url>, --text "…" or --url <url>');
  const kind = kindOf(a.input);

  if (kind === 'pdf') {
    // macOS ships textutil; pdftotext if the user has poppler
    let body = '';
    try { body = execFileSync('pdftotext', ['-layout', a.input, '-']).toString(); }
    catch { body = execFileSync('textutil', ['-convert', 'txt', '-stdout', a.input]).toString(); }
    return writeSource(body, 'read ' + path.basename(a.input));
  }

  if (kind === 'text') {
    return writeSource(fs.readFileSync(a.input, 'utf8'), 'read ' + path.basename(a.input));
  }

  // video or audio: keep the original next to the project, then transcribe.
  /* --link symlinks instead of copying. The raw input is gitignored and ffmpeg reads a symlink just
     as happily as a file, so a library run that ingests fifty 300MB videos does not put 15GB of
     duplicates on disk. A copy is still the default: it survives the original being moved. */
  const dest = path.join(src, 'input' + path.extname(a.input));
  if (path.resolve(a.input) !== path.resolve(dest)) {
    if (fs.existsSync(dest)) fs.unlinkSync(dest);
    if (a.link) fs.symlinkSync(path.resolve(a.input), dest);
    else fs.copyFileSync(a.input, dest);
  }
  console.log(kind + ': ' + path.basename(dest) + ' — transcribing…');
  const r = transcribe({ dir, audio: dest, model: a.model, prompt: a.prompt, lang: a.lang, quiet: a.quiet });
  console.log('transcript → ' + path.relative(ROOT, r.transcript)
    + '  (' + r.segments.length + ' segments, ' + Math.round(r.duration) + 's)');
  console.log('\nRead it back and fix any mis-hearings before writing the spec.');
})().catch(e => { console.error(String(e && e.message || e)); process.exit(1); });
