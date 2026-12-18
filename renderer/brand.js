/* The brand a video's social copy is written for, in the shape shared/social.js reads.

   Three layers, the first that has a field wins:
     1. project.js → social: { brand: 'lifetechfacts', name: 'LifeTech Facts', voice: '…', handles: […], links: {…} }
     2. brands/<social.brand>/brand.json at the repo root, the same file the image pipeline renders with
     3. core/brand.js (window.BRAND, evaluated in a sandbox the way loadProject does with project.js): the outro's
        handles, link-in-bio box and audio bed, plus FALLBACK for the identity.
   The audio bed always comes from core/brand.js: brand.json has none. */
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const { ROOT } = require('./project');

const FALLBACK = {
  slug: 'personal',
  name: 'Ayomide Odewale',
  voice: 'First person, practical, opinionated. What I actually did and what it cost me. Calm, not hype-driven; technically credible without gatekeeping.',
};

function brandJson(slug) {
  const file = slug && path.join(ROOT, 'brands', slug, 'brand.json');
  return file && fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, 'utf8')) : {};
}

function loadBrand(project = {}) {
  const sandbox = { window: { PROJECT: project } };
  vm.runInNewContext(fs.readFileSync(path.join(ROOT, 'core', 'brand.js'), 'utf8'), sandbox, { filename: 'brand.js' });
  const B = sandbox.window.BRAND || {};
  const S = project.social || {};
  const J = brandJson(S.brand);
  const handles = (S.handles || J.handles || B.handles || [])
    .map(h => ({ net: String(h.net || h.icon || '').toLowerCase(), handle: h.handle }))
    .filter(h => h.net && h.handle);
  return {
    slug: S.brand || FALLBACK.slug,
    name: S.name || J.name || FALLBACK.name,
    voice: S.voice || J.voice || FALLBACK.voice,
    handles,
    links: Object.assign({ bio: (B.box || {}).url }, J.links, S.links),
    chrome: { footerTitle: S.footerTitle || (J.chrome || {}).footerTitle || 'Follow for more' },
    audio: B.audio || null,             // the outro's audio file name (scripts/sfx.js outroBed resolves it)
  };
}

module.exports = { loadBrand };
