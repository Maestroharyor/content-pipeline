#!/usr/bin/env node
/* check-standalone → probe → render → contact sheet. The one command to run before calling a set done.
   Propagates each gate's exit code, so a broken layout or a card that cannot be read cold fails the
   whole review. The voice check runs first because it is the cheapest and the one that costs a
   re-render when it is caught late: 199 strings shipped before it existed. */
const { execFileSync } = require('child_process');
const path = require('path');
const { resolve } = require('../renderer/config');
const { deliver } = require('../renderer/deliver');
const args = process.argv.slice(2);
const run = (script, extra = []) => {
  console.log('\n— ' + path.basename(script, '.js') + ' —');
  execFileSync(process.execPath, [path.join(__dirname, script), ...args, ...extra], { stdio: 'inherit' });
};
try {
  run('check-standalone.js');
  run('probe.js');
  execFileSync(process.execPath, [path.join(__dirname, '../renderer/cli.js'), ...args], { stdio: 'inherit' });
  run('contact-sheet.js');
  const val = k => { const i = args.findIndex(x => x === '--' + k || x.startsWith('--' + k + '=')); return i < 0 ? undefined : args[i].includes('=') ? args[i].split('=')[1] : args[i + 1]; };
  if (!val('out')) deliver(resolve({ project: val('project'), brand: val('brand') }).projectDir);   // a --out run is a scratch render, not the set
  console.log('\nNow look at the contact sheet, and at every PNG you intend to post.');
} catch (e) { process.exit(e.status || 1); }
