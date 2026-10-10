/* Project + brand discovery. A project is a folder under projects/; a brand a folder under brands/. */
const fs = require('fs'), path = require('path'), vm = require('vm');
const ROOT = path.resolve(__dirname, '..');

const RATIOS = {
  '4:5':  { w: 1080, h: 1350, family: 'portrait' },
  '1:1':  { w: 1080, h: 1080, family: 'square' },
  '9:16': { w: 1080, h: 1920, family: 'portrait-tall' },
  '16:9': { w: 1920, h: 1080, family: 'landscape' },
};

function projectDir(slug) {
  const base = path.join(ROOT, 'projects');
  if (!fs.existsSync(base)) throw new Error('no projects/ directory');
  const all = fs.readdirSync(base).filter(d => fs.existsSync(path.join(base, d, 'project.js')));
  const want = slug || process.env.IMG_PROJECT || (all.length === 1 ? all[0] : null);
  if (!want) throw new Error('--project is required (have: ' + (all.join(', ') || 'none') + ')');
  const dir = path.join(base, want);
  if (!fs.existsSync(path.join(dir, 'project.js'))) throw new Error('no such project ' + want + ' (have: ' + all.join(', ') + ')');
  return dir;
}

/* project.js is a browser file (window.PROJECT = {...}); evaluate it in a sandbox so one file serves both runtimes. */
function loadProject(slug) {
  const dir = projectDir(slug);
  const sandbox = { window: {} };
  vm.runInNewContext(fs.readFileSync(path.join(dir, 'project.js'), 'utf8'), sandbox, { filename: 'project.js' });
  const project = sandbox.window.PROJECT;
  if (!project) throw new Error(dir + '/project.js did not set window.PROJECT');
  project.slug = project.slug || path.basename(dir);
  return { dir, project };
}

function loadBrand(slug) {
  const dir = path.join(ROOT, 'brands', slug);
  const file = path.join(dir, 'brand.json');
  if (!fs.existsSync(file)) {
    const have = fs.existsSync(path.join(ROOT, 'brands')) ? fs.readdirSync(path.join(ROOT, 'brands')).join(', ') : 'none';
    throw new Error('unknown brand ' + slug + ' (have: ' + have + ')');
  }
  const brand = JSON.parse(fs.readFileSync(file, 'utf8'));
  brand.dir = dir;
  return brand;
}

function loadSpec(dir) {
  const file = path.join(dir, 'content.json');
  if (!fs.existsSync(file)) throw new Error('no content.json in ' + dir + ' — write the spec first (Gate 2)');
  return JSON.parse(fs.readFileSync(file, 'utf8'));
}

module.exports = { ROOT, RATIOS, projectDir, loadProject, loadBrand, loadSpec };
