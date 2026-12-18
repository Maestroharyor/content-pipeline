/* Project + brand discovery. A project is a folder under projects/; a brand a folder under the repo root's brands/,
   shared with the video pipeline (its social copy reads the same brand.json files). */
const fs = require('fs'), path = require('path'), vm = require('vm');
const ROOT = path.resolve(__dirname, '..');
const BRANDS = path.resolve(ROOT, '..', 'brands');

const RATIOS = {
  '4:5':  { w: 1080, h: 1350, family: 'portrait' },
  '1:1':  { w: 1080, h: 1080, family: 'square' },
  '9:16': { w: 1080, h: 1920, family: 'portrait-tall' },
  '16:9': { w: 1920, h: 1080, family: 'landscape' },
};

/* The design directions a run chooses from, each to the core/style.js rows it rotates through. Asked on every
   run (`npm run image`, `npm run new --looks`, the /new-image skill): the user's kept set from the 2026-10-12
   review, plus `dark`, the original near-black and mid-tone library, which is only used when asked for. */
const LOOKS = {
  diagram: ['diagram'],
  glow: ['glow'],
  magazine: ['magazine'],
  pop: ['pop-orange', 'pop-blue', 'pop-mint', 'pop-coral', 'pop-yellow', 'pop-violet'],
  poster: ['poster-cobalt', 'poster-red', 'poster-cream', 'poster-mint'],
  retro: ['retro'],
  swiss: ['swiss'],
  whiteboard: ['whiteboard'],
  dark: ['terminal', 'blueprint', 'paper', 'eclipse', 'tape', 'mesh', 'wash', 'matrix', 'metro', 'trace', 'diner', 'cafe', 'bistro', 'studio', 'gitgraph', 'casefile', 'inspect', 'debugger', 'signed', 'twilight'],
};
const LOOK_NAMES = Object.keys(LOOKS).filter(k => k !== 'dark');

/* The font a run sets its headlines and body in, to the @font-face family in core/styles/tokens.css. Asked on
   every run like the looks (2026-10-12: six were compared on the Deno set and all kept). `inter` keeps each
   style's own faces (Inter, or the style's Anton, Fraunces, Plex…); any other replaces display and body,
   and the style's marker or mono accents stay. */
const FONTS = {
  inter: null,
  jakarta: 'Jakarta',
  nunito: 'Nunito',
  'space-grotesk': 'SpaceGrotesk',
  bricolage: 'Bricolage',
  koho: 'KoHo',
};
const FONT_NAMES = Object.keys(FONTS);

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
  const dir = path.join(BRANDS, slug);
  const file = path.join(dir, 'brand.json');
  if (!fs.existsSync(file)) {
    const have = fs.existsSync(BRANDS) ? fs.readdirSync(BRANDS).join(', ') : 'none';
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

module.exports = { ROOT, BRANDS, RATIOS, LOOKS, LOOK_NAMES, FONTS, FONT_NAMES, projectDir, loadProject, loadBrand, loadSpec };
