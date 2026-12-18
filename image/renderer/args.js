/* Generic flag parser. Unknown --flags are an error, so a typo never silently renders the wrong thing.
   parse(argv, valueFlags, boolFlags) → { flag: value|true, _: [positional] }
   A value flag given more than once collects into an array. */
function parse(argv, valueFlags = [], boolFlags = []) {
  const vals = new Set(valueFlags), bools = new Set(boolFlags);
  const o = { _: [] };
  const known = () => [...vals].map(f => '--' + f).concat([...bools].map(f => '--' + f)).join(' ');

  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (!a.startsWith('--')) { o._.push(a); continue; }
    let [name, inline] = splitOnce(a.slice(2), '=');
    if (bools.has(name)) { o[name] = true; continue; }
    if (!vals.has(name)) throw new Error('unknown flag --' + name + '\nknown: ' + known());
    const v = inline != null ? inline : argv[++i];
    if (v == null) throw new Error('--' + name + ' needs a value');
    o[name] = name in o ? [].concat(o[name], v) : v;
  }
  return o;
}
function splitOnce(s, sep) { const i = s.indexOf(sep); return i < 0 ? [s, null] : [s.slice(0, i), s.slice(i + 1)]; }
module.exports = { parse };
