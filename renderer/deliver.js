/* Refresh the video's one flat deliverables folder after a finishing step (review, social). The gatherer lives in
   the sibling video-content-pipeline (scripts/deliver.js): it links these cards, the carousel, the contact sheet
   and the post copy into video-content-pipeline/projects/<slug>/deliver/ beside the masters and the vertical cuts,
   or into this project's own deliver/ when there is no video of the same slug. Without that checkout it says so
   and does nothing; a failed gather never fails the step that called it. */
const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');
const { ROOT } = require('./project');

function deliver(projectDir) {
  const script = path.resolve(ROOT, '..', 'video-content-pipeline', 'scripts', 'deliver.js');
  if (!fs.existsSync(script)) return console.log('deliver: no ../video-content-pipeline checkout, nothing gathered');
  try { execFileSync(process.execPath, [script, '--project', path.resolve(projectDir), '--img', ROOT], { stdio: 'inherit' }); }
  catch { console.warn('deliver: the gather failed; the renders are untouched'); }
}

module.exports = { deliver };
