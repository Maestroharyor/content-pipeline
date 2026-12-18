#!/usr/bin/env node
/* Per-network post copy: you write social.json, this renders and checks social.md.

     npm run social -- --project <slug> --rules                  # the rules to write against
     npm run social -- --project <slug> --init [--platforms a,b] # an empty stub to write into
     npm run social -- --project <slug>                          # render + check → social/<id>.md
     npm run social -- --project <slug> --check                  # validate only, write nothing
     npm run social -- --in <file.json> --out <dir>              # no project (tests, one-offs)

   The script never writes copy. It supplies the rules, counts every block and fails on anything over
   a platform's hard cap; exit 1 is the gate. social.md is derived, so edit social.json and re-run.
   The rendering and the gates live in shared/social.js (one copy for both pipelines); this file supplies what only
   this pipeline knows: its flags, its project and brand (loadTarget) and its deliver step. */
const fs = require('fs'), path = require('path');
const { ROOT, loadProject } = require('../renderer/project');
const { loadBrand } = require('../renderer/brand');
const { run: deliver } = require('../renderer/deliver');

const a = process.argv.slice(2);
const val = k => { const i = a.indexOf(k); return i >= 0 ? a[i + 1] : undefined; };
const opt = {
  project: val('--project') || val('-p'), id: val('--id'), platforms: val('--platforms'),
  in: val('--in'), out: val('--out'), init: a.includes('--init'), rules: a.includes('--rules'),
  check: a.includes('--check'), force: a.includes('--force'), noHashtags: a.includes('--no-hashtags'),
};

/* The video repo has one brand, in core/brand.js, overridden per project by project.js → social. */
function loadTarget(o) {
  const { dir, project } = loadProject(o.project);
  const mp4 = path.join('renders', 'final', project.slug + '.mp4');
  const poster = path.join('renders', 'poster');
  const posters = fs.existsSync(path.join(dir, poster)) ? fs.readdirSync(path.join(dir, poster)).filter(f => f.endsWith('.png')).sort() : [];
  return {
    dir, project, brand: loadBrand(project),
    source: {
      repo: 'vid', project: project.slug,
      asset: fs.existsSync(path.join(dir, mp4)) ? mp4 : '',
      poster: posters.length ? path.join(poster, posters[0]) : '',
    },
  };
}

require('../shared/social').run(opt, { root: ROOT, loadTarget, deliver });
