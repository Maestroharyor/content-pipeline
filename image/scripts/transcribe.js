#!/usr/bin/env node
/* Thin wrapper: re-transcribe an input already sitting in projects/<slug>/source/. */
const { parse } = require('../renderer/args');
const { projectDir, ROOT } = require('../renderer/project');
const { transcribe, MODELS } = require('../renderer/transcribe');
const path = require('path');

const a = parse(process.argv.slice(2), ['project', 'audio', 'model', 'prompt', 'lang', 'threads'], ['quiet', 'no-download']);
if (a.model && !MODELS[a.model]) { console.error('unknown model ' + a.model + ' (' + Object.keys(MODELS).join(' | ') + ')'); process.exit(1); }
try {
  const dir = projectDir(a.project);
  const r = transcribe({ dir, audio: a.audio, model: a.model, prompt: a.prompt, lang: a.lang,
    threads: a.threads, quiet: a.quiet, download: !a['no-download'] });
  console.log(r.segments.length + ' segments, ' + Math.round(r.duration) + 's → ' + path.relative(ROOT, r.transcript));
} catch (e) { console.error(String(e && e.message || e)); process.exit(1); }
