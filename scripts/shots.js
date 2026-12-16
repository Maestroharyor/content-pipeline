/* npm run shots -- --project <slug> [--script <file>] [--preview m:ss[,m:ss…]] [--write]
   The shot map from his script (renderer/shots.js): every (Visual: …) cue or [SHOT:] marker anchored on the cut voiceover
   (vo.json), FULL / SPLIT / ON, with overrides from source/shots.override.json ([{from, k, until?, note?}]), printed in deck
   AND preview time (the spliced intro added after PROJECT.splice.at). Writes source/shots.json.
   --preview converts times he gives from the preview into deck time ("should end 9:47" → 583.00). */
const fs = require('fs'), path = require('path'), { execFileSync } = require('child_process');
const S = require('../renderer/shots');
const { loadProject } = require('../renderer/project');
const argv = process.argv.slice(2), args = {};
for (let i = 0; i < argv.length; i++) if (argv[i].startsWith('--')) args[argv[i].slice(2)] = argv[i + 1] && !argv[i + 1].startsWith('--') ? argv[++i] : true;
const P = loadProject(args.project || process.env.VID_PROJECT);
const dir = P.dir, pj = P.project;

let splice = null;
if (pj.splice && pj.splice.at != null && pj.splice.head) {
  const head = typeof pj.splice.head === 'number' ? pj.splice.head
    : +execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', pj.splice.head]).toString().trim();
  splice = { at: pj.splice.at, head: +head.toFixed(3) };
}
if (args.preview) {
  String(args.preview).split(',').forEach(t => { const x = S.parseMss(t); console.log(`${t} preview → ${S.toDeck(x, splice).toFixed(2)} deck (${S.mss(S.toDeck(x, splice))})`); });
  process.exit(0);
}
const scriptFile = args.script || ['source/script-original.md', 'source/script.md'].map(f => path.join(dir, f)).find(f => fs.existsSync(f));
const vo = JSON.parse(fs.readFileSync(path.join(dir, 'vo.json'), 'utf8'));
const ovFile = path.join(dir, 'source/shots.override.json');
const ov = fs.existsSync(ovFile) ? JSON.parse(fs.readFileSync(ovFile, 'utf8')) : [];
const entries = S.parseScript(fs.readFileSync(scriptFile, 'utf8'));
if (!entries.some(e => e.cue)) { console.log(`no (Visual:) cues or [SHOT:] markers in ${path.relative(dir, scriptFile)}: use the gaze model (scripts/lens-runs.py)`); process.exit(0); }
const { shots, missing } = S.anchor(entries, vo.words, ov, vo.duration || vo.words[vo.words.length - 1].e);
missing.forEach(m => console.log(`  ! not found in vo.json: "${m.from}" (cut out, or misheard)`));
const tot = {};
shots.forEach(s => {
  tot[s.k] = (tot[s.k] || 0) + s.to - s.at;
  s.preview = { at: S.toPreview(s.at, splice), to: S.toPreview(s.to, splice) };
  console.log(`${s.k.padEnd(5)} deck ${S.mss(s.at).padStart(8)}-${S.mss(s.to).padStart(8)}  preview ${S.mss(s.preview.at).padStart(8)}-${S.mss(s.preview.to).padStart(8)}  ${(s.to - s.at).toFixed(1).padStart(5)}s  "${s.from}"${s.override ? ' (override)' : ''}`);
});
const D = shots.length ? shots[shots.length - 1].to : 1;
console.log(Object.entries(tot).map(([k, v]) => `${k} ${v.toFixed(0)}s (${(100 * v / D).toFixed(0)}%)`).join(' · ') + (splice ? `   · preview = deck + ${splice.head}s after ${splice.at}s` : ''));
fs.writeFileSync(path.join(dir, 'source/shots.json'), JSON.stringify({ splice, shots: shots.map(({ k, at, to, preview, from, cue, override }) => ({ k, at: +at.toFixed(3), to: +to.toFixed(3), preview, from, cue, override })) }, null, 1) + '\n');
