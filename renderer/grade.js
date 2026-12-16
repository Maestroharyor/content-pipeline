/* The pure part of npm run grade: looks, plain-words notes → slider deltas, the per-project grade state, file names.
   Pixels and LUT maths live in scripts/grade/core.py; this file decides WHAT to ask it for.

   Slider units follow CapCut's Adjust panel (-100..100: temp, tint, saturation, exposure, contrast, highlights,
   shadows, whites, blacks, brilliance) plus vibrance, skin_hue (degrees, + = toward yellow) and split toning. */
const fs = require('fs');
const path = require('path');

const SLIDERS = ['skin_shine', 'temp', 'tint', 'saturation', 'vibrance', 'skin_sat', 'exposure', 'contrast', 'highlights', 'shadows', 'whites',
  'blacks', 'brilliance', 'skin_hue', 'split_shadow_hue', 'split_shadow_amt', 'split_hi_hue', 'split_hi_amt'];
const RANGE = { skin_hue: [-15, 15], split_shadow_hue: [0, 360], split_hi_hue: [0, 360] };

/* Each phrase: a pattern, then what it changes. Slider values add; `wb` raises/lowers how much of the measured cast is
   removed; `intensity` scales the creative part. Order matters: specific phrases ("skin too orange") come first, and
   a clause stops at its first match, so "skin too orange" never also reads as "too orange". */
const NOTES = [
  // skin sheen (forehead, nose, cheeks): only skin-hued highlights come down (scripts/grade/core.py stage_skin_shine)
  [/shin(e|y)|glow|oily|greasy|sheen|sweaty/, { skin_shine: -50 }],
  [/skin\b.*\b(too )?(orange|yellow)/, { skin_hue: -4 }],
  [/skin\b.*\b(too )?(red|pink|magenta|purple)/, { skin_hue: 4 }],
  [/(skin|face)\b.*\b(too )?(saturated|hot|orange-y|red-ish)|less (colou?r|saturation) (in|on) (the )?(skin|face)/, { skin_sat: -12 }],
  [/(skin|face)\b.*\b(grey|gray|pale|dull|ashy|lifeless)/, { skin_sat: 10 }],
  [/cooler|colder|more blue|cool (it )?down/, { temp: -8 }],
  [/(too|still|very|so) (blue|cool|cold)\b|bluish|blueish|less blue|lavender|blue (cast|tint|hue)/, { wb: 0.25, temp: 5 }],
  [/(too|still|very|so) (yellow|orange|warm)\b|yellowish|orangey|less (warm|yellow|orange)|(yellow|orange) (cast|tint)/, { temp: -8 }],
  [/warmer|more warmth|warm (it )?up|\bwarm\b/, { temp: 8 }],
  [/(too|still|very|so) green\b|greenish|green (cast|tint)/, { tint: 6 }],
  [/(too|still|very|so) (magenta|pink|purple)\b|purplish|pinkish|(magenta|purple|pink) (cast|tint)/, { tint: -6 }],
  [/highlights?\b.*\b(blown|clipp|too bright|hot)|sky.*blown|window.*blown/, { highlights: -15, whites: -10 }],
  [/shadows?\b.*\b(too dark|crushed|muddy)|lift (the )?shadows|open up (the )?shadows/, { shadows: 15, blacks: 5 }],
  [/too dark|brighter|underexposed|more light|lift (it|the image)/, { exposure: 8 }],
  [/too bright|darker|overexposed|less light/, { exposure: -8 }],
  [/more contrast|too flat|flat|punchier|more punch|more depth/, { contrast: 10 }],
  [/less contrast|too contrasty|too harsh|softer|too punchy/, { contrast: -10 }],
  [/more (saturat|colou?r|vibran)|too (dull|washed|grey|gray|muted)|washed out|richer/, { saturation: 10 }],
  [/less (saturat|colou?r)|too (saturated|colou?rful|vivid)|desaturate|more muted/, { saturation: -10 }],
  [/too strong|subtler|less (grade|grading|look)|tone it down|overdone/, { intensity: -0.2 }],
  [/stronger|more (grade|grading|look)|push it/, { intensity: 0.2 }],
];
const SOFT = /\b(a (little )?bit|slightly|a touch|a little|just a bit|tiny|subtly)\b/;
const HARD = /\b(very|much|way|a lot|really|too much|super)\b/;

/* "too blue, warmer skin and a bit more contrast" → { sliders: {temp: 5, …}, wb: 0.25, intensity: 0, matched, unmatched } */
function parseNotes(text) {
  const out = { sliders: {}, wb: 0, intensity: 0, matched: [], unmatched: [] };
  const clauses = String(text || '').toLowerCase().split(/[,;.\n]|\band\b|\bbut\b|\balso\b/).map(s => s.trim()).filter(Boolean);
  for (const c of clauses) {
    const hit = NOTES.find(([re]) => re.test(c));
    if (!hit) { out.unmatched.push(c); continue; }
    const k = SOFT.test(c) ? 0.5 : HARD.test(c) ? 1.6 : 1;
    for (const [key, v] of Object.entries(hit[1])) {
      if (key === 'wb') out.wb += v * k;
      else if (key === 'intensity') out.intensity += v * k;
      else out.sliders[key] = (out.sliders[key] || 0) + v * k;
    }
    out.matched.push(c);
  }
  return out;
}

function clampSliders(s) {
  const out = {};
  for (const [k, v] of Object.entries(s || {})) {
    if (!SLIDERS.includes(k)) throw new Error(`grade: unknown slider "${k}" (known: ${SLIDERS.join(', ')})`);
    const [lo, hi] = RANGE[k] || [-100, 100];
    const n = Math.round(Math.min(hi, Math.max(lo, +v)) * 10) / 10;
    if (n) out[k] = n;
  }
  return out;
}

const addSliders = (...all) => all.reduce((acc, s) => {
  for (const [k, v] of Object.entries(s || {})) acc[k] = (acc[k] || 0) + v;
  return acc;
}, {});

/* a look: { name, description, sliders, wb_strength?, skin_strength?, profile_weight? } in assets/grade/looks/<name>.json */
function loadLooks(dir) {
  if (!fs.existsSync(dir)) return {};
  const out = {};
  for (const f of fs.readdirSync(dir).filter(f => f.endsWith('.json')).sort()) {
    const l = JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8'));
    out[l.name || path.basename(f, '.json')] = l;
  }
  return out;
}

/* What the Python build gets, from the saved state + this run's flags. Correction (white balance, skin onto the line)
   is always on unless a look turns it down; notes add on top of the look; manual sliders on top of both. */
function buildSpec(state, looks, extra = {}) {
  const look = looks[state.look || 'natural'];
  if (!look) throw new Error(`grade: no look "${state.look}" (have: ${Object.keys(looks).join(', ')})`);
  const notes = (state.notes || []).map(parseNotes);
  const wbNotes = notes.reduce((m, n) => m + n.wb, 0);
  const intNotes = notes.reduce((m, n) => m + n.intensity, 0);
  const sliders = clampSliders(addSliders(look.sliders, ...notes.map(n => n.sliders), state.sliders));
  return {
    look: look.name,
    sliders,
    wb_strength: Math.min(1, Math.max(0, (state.wb ?? look.wb_strength ?? 1) + wbNotes)),
    skin_strength: look.skin_strength ?? 0.6,
    skin_sat_max: state.skinSatMax ?? look.skin_sat_max ?? 1.2,
    profile: state.profile === false ? null : (state.profileFile || null),
    profile_weight: state.profileWeight ?? look.profile_weight ?? 1,
    ref: state.ref || null,
    ref_amount: state.refAmount ?? 0.8,
    intensity: Math.min(1.5, Math.max(0, (state.intensity ?? 1) + intNotes)),
    ...extra,
  };
}

/* file names: the recording's stem (no -clean / -graded), the input whose video is untouched, the graded output */
function stem(file) {
  let b = path.basename(file, path.extname(file));
  for (;;) { const n = b.replace(/-(clean|graded)$/, ''); if (n === b) break; b = n; }
  return b;
}
function gradeFiles(dir, source, exists = fs.existsSync) {
  const s = stem(source), ext = path.extname(source);
  const cands = [`${s}-clean.mp4`, `${s}${ext}`, `${s}.mp4`, `${s}.mov`].map(f => path.join(dir, path.dirname(source), f));
  const input = cands.find(exists);
  if (!input) throw new Error(`grade: no ungraded footage for ${source} (looked for ${cands.map(c => path.basename(c)).join(', ')})`);
  return { input, output: path.join(dir, path.dirname(source), `${s}-graded.mp4`) };
}

/* the house default: the grade he picked (assets/grade/house.json), where a project with no grade.json starts */
function loadHouse(file) {
  const h = fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, 'utf8')) : {};
  return { look: h.look || 'natural', sliders: clampSliders(h.sliders || {}), skinSatMax: h.skinSatMax ?? 1.2, picked: h.picked || null };
}
const freshState = house => ({ look: house.look, sliders: { ...house.sliders }, skinSatMax: house.skinSatMax, notes: [], history: [] });

/* what --review renders on the lens clip: the house default first (recommended), then the alternatives. Each entry is
   laid over the project's state, so his saved notes apply to every variant. */
function reviewVariants(house) {
  const v = (name, look, sliders = {}, extra = {}) => ({ name, state: { look, sliders, ...extra } });
  return [
    v(`house-${house.look}${Object.entries(house.sliders).map(([k, x]) => `-${k}${x > 0 ? '+' : ''}${x}`).join('')}-RECOMMENDED`, house.look, house.sliders),
    v('natural-temp-0', 'natural'),
    v('natural-temp-10', 'natural', { temp: -10 }),
    v('neutral', 'neutral'),
    v('warm', 'warm'),
    v('clean-bright', 'clean-bright'),
    v('cinematic', 'cinematic'),
    v('moody', 'moody'),
  ];
}

/* Lens restore, after the LUT: a smudged lens lays a low-frequency veil over the picture (laravel-rust-go, 2026-12-12).
   haze = how much of a wide luma blur is taken back out (clarity), sharpen = a small luma unsharp mask; chroma is never
   touched, so skin colour stays the grade's. Values from a still test: strong already halos and hardens skin shine. */
const RESTORE = {
  light: { haze: 0.25, sharpen: 0.5 },
  medium: { haze: 0.45, sharpen: 0.8 },
  strong: { haze: 0.65, sharpen: 1.1 },
};
const RESTORE_CURVE = '0/0 0.06/0.04 1/1';

/* the filter-graph fragment for one level, from [in] to [out]; '' when off */
function restoreGraph(level, height, inLabel = 'g', outLabel = 'r') {
  if (!level || level === 'off') return '';
  const p = RESTORE[level];
  if (!p) throw new Error(`grade: restore must be off|${Object.keys(RESTORE).join('|')}, not "${level}"`);
  const k = height / 1080;
  const sigma = Math.round(60 * k);
  const size = Math.min(23, Math.max(3, 2 * Math.floor((5 * k - 1) / 2) + 1));
  return `[${inLabel}]format=yuv444p10le,split[ra][rb];[rb]gblur=sigma=${sigma}:planes=1[rbl];` +
    `[ra][rbl]blend=c0_expr='clip(A+${p.haze}*(A-B),0,1023)':c1_expr=A:c2_expr=A:c3_expr=A,` +
    `unsharp=lx=${size}:ly=${size}:la=${p.sharpen}:cx=${size}:cy=${size}:ca=0,curves=all='${RESTORE_CURVE}'[${outLabel}]`;
}

/* the house grade at each restore level, for review variants 9-11 */
function restoreVariants(house, levels = Object.keys(RESTORE)) {
  const base = reviewVariants(house)[0];
  return levels.map(level => ({ name: `${base.name.replace(/-RECOMMENDED$/, '')}-restore-${level}`, state: { ...base.state, sliders: { ...base.state.sliders }, restore: level } }));
}

/* the full grade only runs on a grade he approved on the lens clip */
function approvedOrThrow(state, force = false) {
  if (state.approved || force) return state.approved || null;
  throw new Error('grade: no approved grade yet. Run --review (variants on a clip where he looks at the lens), then --pick <n>; --force skips the review');
}

module.exports = { SLIDERS, NOTES, parseNotes, clampSliders, addSliders, loadLooks, buildSpec, stem, gradeFiles,
  loadHouse, freshState, reviewVariants, approvedOrThrow, RESTORE, restoreGraph, restoreVariants };
