#!/usr/bin/env node
/* Per-network post copy: you write social.json, this renders and checks social.md.

     npm run social -- --project <slug> --rules                  # the rules to write against
     npm run social -- --project <slug> --init [--platforms a,b] # an empty stub to write into
     npm run social -- --project <slug> [--id <idea>]            # render + check → social/<id>.md
     npm run social -- --project <slug> --check                  # validate only, write nothing
     npm run social -- --in <file.json> --out <dir>              # no project (tests, one-offs)

   The script never writes copy. It supplies the rules, counts every block and fails on anything over
   a platform's hard cap; exit 1 is the gate. social.md is derived, so edit social.json and re-run.
   The rendering and the gates live in shared/social.js (one copy for both pipelines); this file supplies what only
   this pipeline knows: its flags, its project and brand (loadTarget) and its deliver step.
   This is not copy.md: nothing here is assembled from content.json, and npm run post still reads
   copy.md. One file per idea, so a multi-idea project gets one social/<ideaId>.md each. */
const fs = require('fs'), path = require('path');
const { parse } = require('../renderer/args');
const { ROOT, loadProject, loadBrand } = require('../renderer/project');
const { deliver } = require('../renderer/deliver');

const a = parse(process.argv.slice(2), ['project', 'brand', 'platforms', 'id', 'in', 'out'],
  ['init', 'rules', 'check', 'force', 'no-hashtags']);
const opt = {
  project: a.project, id: a.id, platforms: a.platforms, in: a.in, out: a.out,
  init: !!a.init, rules: !!a.rules, check: !!a.check, force: !!a.force, noHashtags: !!a['no-hashtags'],
};

function loadTarget(o) {
  const { dir, project } = loadProject(o.project);
  const brand = loadBrand(a.brand || project.brand);
  const specFile = path.join(dir, 'content.json');
  const spec = fs.existsSync(specFile) ? JSON.parse(fs.readFileSync(specFile, 'utf8')) : { ideas: [] };
  const ideas = spec.ideas || [];
  if (ideas.length > 1 && !o.id) console.log('note: ' + ideas.length + ' ideas in content.json (' + ideas.map(i => i.id).join(', ') + '); --id picks one, one file each');
  const idea = o.id ? ideas.find(i => i.id === o.id) : (ideas.length === 1 ? ideas[0] : null);
  const manifestFile = path.join(dir, 'manifest.json');
  const manifest = fs.existsSync(manifestFile) ? JSON.parse(fs.readFileSync(manifestFile, 'utf8')) : { renders: [] };
  const png = (manifest.renders || []).find(r => r.ok && (!idea || r.idea === idea.id));
  return {
    dir, project, brand, defaultId: idea ? idea.id : null,
    source: { repo: 'img', project: project.slug, asset: png ? png.png : '', poster: '' },
  };
}

require('../../shared/social').run(opt, { root: ROOT, loadTarget, deliver });
