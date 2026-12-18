/* Refresh the video's one flat deliverables folder after a finishing step (review, social). The gatherer is the
   repo root's scripts/deliver.js: it links these cards, the carousel, the contact sheet and the post copy into
   projects/<slug>/deliver/ (at the root) beside the masters and the vertical cuts, or into this project's own
   deliver/ when there is no video of the same slug. A failed gather never fails the step that called it. */
const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');
const { ROOT } = require('./project');

function deliver(projectDir) {
  const script = path.resolve(ROOT, '..', 'scripts', 'deliver.js');
  if (!fs.existsSync(script)) return console.log('deliver: no scripts/deliver.js at the repo root, nothing gathered');
  try { execFileSync(process.execPath, [script, '--project', path.resolve(projectDir), '--img', ROOT], { stdio: 'inherit' }); }
  catch { console.warn('deliver: the gather failed; the renders are untouched'); }
}

module.exports = { deliver };
