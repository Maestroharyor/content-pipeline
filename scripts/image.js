#!/usr/bin/env node
/* The one command. Creates or resumes a project, ingests the source, and then hands over to the
   /new-image skill for the parts that need judgement (ideas, copy, layout choice). */
const fs = require('fs'), path = require('path');
const readline = require('readline/promises');
const { execFileSync, spawnSync } = require('child_process');
const { parse } = require('../renderer/args');
const { ROOT, RATIOS, LOOKS, LOOK_NAMES, FONTS, FONT_NAMES } = require('../renderer/project');

const a = parse(process.argv.slice(2), ['project', 'slug', 'title', 'brand', 'input', 'text', 'url', 'ratios', 'model', 'looks', 'font'],
  ['no-claude', 'yes']);
const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
const node = (script, args) => spawnSync(process.execPath, [path.join(__dirname, script), ...args], { stdio: 'inherit' });

const brands = fs.readdirSync(path.join(ROOT, 'brands'))
  .filter(b => fs.existsSync(path.join(ROOT, 'brands', b, 'brand.json')));

(async () => {
  const projects = fs.existsSync(path.join(ROOT, 'projects'))
    ? fs.readdirSync(path.join(ROOT, 'projects')).filter(d => fs.existsSync(path.join(ROOT, 'projects', d, 'project.js'))) : [];

  let slug = a.project || a.slug;
  if (!slug) {
    if (projects.length) {
      console.log('\nExisting projects:');
      projects.forEach((p, i) => console.log('  ' + (i + 1) + '. ' + p));
      console.log('  n. new project\n');
      const pick = (await rl.question('Which? [n] ')).trim() || 'n';
      if (pick !== 'n') slug = projects[+pick - 1] || projects.find(p => p === pick);
    }
    if (!slug) slug = (await rl.question('New project slug: ')).trim();
  }
  if (!slug) { console.error('a slug is required'); process.exit(1); }

  const dir = path.join(ROOT, 'projects', slug);
  if (!fs.existsSync(path.join(dir, 'project.js'))) {
    let brand = a.brand;
    while (!brands.includes(brand)) {
      console.log('\nBrands: ' + brands.join(', '));
      brand = (await rl.question('Which brand? ')).trim();
      if (!brands.includes(brand)) console.log('  no brands/' + brand + '/brand.json');
    }
    const title = a.title || (await rl.question('Title: ')).trim() || slug;
    const ratios = a.ratios || (await rl.question('Ratios [' + Object.keys(RATIOS).join(' ') + '] (blank = brand default): ')).trim();
    /* Always asked, never defaulted: which design directions this run may use. */
    let looks = a.looks;
    while (!looks || looks.split(',').some(l => !LOOKS[l.trim()])) {
      console.log('\nDesign directions: ' + LOOK_NAMES.join(', ') + ' (or dark, the original library)');
      looks = (await rl.question('Which? (comma list, e.g. diagram,poster,pop) ')).trim().replace(/\s+/g, '');
    }
    /* Always asked too: the font. Six were compared on the Deno set (2026-10-12) and all kept. */
    let font = a.font;
    while (!font || !(font in FONTS)) {
      console.log('\nFonts: ' + FONT_NAMES.join(', ') + ' (inter keeps each style\'s own faces)');
      font = (await rl.question('Which font? ')).trim().toLowerCase();
    }
    node('new-project.js', ['--slug', slug, '--brand', brand, '--title', title, '--looks', looks, '--font', font, ...(ratios ? ['--ratios', ratios] : [])]);
  } else {
    console.log('resuming projects/' + slug);
  }

  // ingest, unless the source is already there
  const src = path.join(dir, 'source');
  const haveSource = fs.existsSync(src) && fs.readdirSync(src).some(f => /^(transcript\.txt|source\.md)$/.test(f));
  if (!haveSource) {
    let input = a.input || a.url;
    if (!input && !a.text) input = (await rl.question('Source (path to a video/audio/doc, or a URL): ')).trim();
    const args = ['--project', slug, ...(a.model ? ['--model', a.model] : [])];
    if (a.text) args.push('--text', a.text);
    else if (/^https?:/i.test(input)) args.push('--url', input);
    else args.push('--input', input);
    if (node('ingest.js', args).status) process.exit(1);
  } else {
    console.log('source already ingested — skipping');
  }

  rl.close();

  const hasSpec = fs.existsSync(path.join(dir, 'content.json'))
    && !fs.readFileSync(path.join(dir, 'content.json'), 'utf8').includes('"replace-me"');

  if (hasSpec) {                                  // the spec is written: just build it
    console.log('\ncontent.json is filled in — reviewing.\n');
    process.exit(node('review.js', ['--project', slug]).status || node('copy.js', ['--project', slug]).status || 0);
  }

  // the ideas and the copy need judgement, which is what the skill is for
  if (a['no-claude']) {
    console.log('\nNext: write ideas.md (gate 1), then content.json (gate 2), then `npm run review -- --project ' + slug + '`.');
    return;
  }
  try { execFileSync(process.platform === 'win32' ? 'where' : 'which', ['claude'], { stdio: 'pipe' }); }
  catch {
    console.log('\nNext: run `/new-image --project ' + slug + '` in Claude Code to write the ideas and the spec.');
    return;
  }
  console.log('\nhanding over to /new-image …\n');
  spawnSync('claude', ['/new-image --project ' + slug], { stdio: 'inherit' });
})().catch(e => { rl.close(); console.error(String(e && e.message || e)); process.exit(1); });
