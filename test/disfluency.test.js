const { test } = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const D = require('../renderer/disfluency');

// words at a steady pace: [w, s, e] with an optional pause before a word
const W = (...spec) => { let t = 0; return spec.map(x => { const [w, gap = 0.05] = Array.isArray(x) ? x : [x]; t += gap; const o = { w, s: +t.toFixed(3), e: +(t + 0.25).toFixed(3) }; t += 0.25; return o; }); };

test('key: CTC spellings and his non-rhotic accent read alike', () => {
  assert.strictEqual(D.key('polling'), D.key('pollen'));
  assert.strictEqual(D.key('internet'), D.key('intenit'));
  assert.strictEqual(D.key('source'), D.key('sauce'));
  assert.strictEqual(D.key('ports'), D.key('pots'));
  assert.notStrictEqual(D.key('red'), D.key('ed'));   // an r before a vowel stays
});

test('spellNumber: numbers and letter acronyms as they are said', () => {
  assert.deepStrictEqual(D.spellNumber('3000'), ['three', 'thousand']);
  assert.deepStrictEqual(D.spellNumber('443'), ['four', 'hundred', 'forty', 'three']);
  assert.deepStrictEqual(D.spellNumber('192.168.1.20').join(' '), 'one nine two dot one six eight dot one dot twenty');
  assert.deepStrictEqual(D.spellNumber('DNS'), ['dee', 'en', 'ess']);
  assert.deepStrictEqual(D.spellNumber('NAT'), ['NAT']);   // said as a word
  assert.deepStrictEqual(D.spellNumber('router'), ['router']);
});

test('restarts: a phrase said twice is a sure echo, cut from the first run to the second', () => {
  const w = W('long', 'polling', 'keeps', 'each', ['long', 0.4], 'polling', 'keeps', 'each', 'request', 'open');
  const [r] = D.restarts(w);
  assert.strictEqual(r.kind, 'echo');
  assert.ok(r.sure);
  assert.strictEqual(r.a, w[0].s);
  assert.strictEqual(r.b, w[4].s);
});

test('restarts: a first word restarted after a stop ("so no | so nobody") is found; the script makes it sure', () => {
  const w = W('so', 'long', ['so', 0.44], 'nobody', 'on', 'the', 'internet', 'can', 'reach');
  w[1].e = +(w[1].s + 0.1).toFixed(3);   // "lo-": cut off after 0.10 s, as in the recording
  const plain = D.restarts(w);
  assert.ok(plain.length && plain[0].kind === 'first' && plain[0].a === w[0].s && plain[0].b === w[2].s);
  const S = D.scriptIndex('private networks so nobody on the internet can reach your phone'.split(' '));
  assert.ok(D.restarts(w, { script: S })[0].sure);
  // a list that repeats its first word ends each item on a whole word: listed at most, never cut (CTC hears ISP as "icp",
  // so the script cannot vouch for it: only the word length does)
  const list = W('or', 'icp', ['or', 0.5], 'a', 'public', 'one', 'like');
  const S2 = D.scriptIndex('your internet service provider or isp or a public one like'.split(' '));
  assert.ok(D.restarts(list, { script: S2 }).every(r => !r.sure));
});

test('restarts: a cut-off word said whole straight after ("four- | and four oh three") is a maybe', () => {
  const w = W('for', ['ant', 0.2], 'fozero', 'three', 'means');
  const [r] = D.restarts(w);
  assert.strictEqual(r.kind, 'part');
  assert.strictEqual(r.sure, false);
});

test('restarts: a repeat the script makes is not flagged; a rotation that would drop a word is not picked', () => {
  const S = D.scriptIndex('a socket is five things source IP source port destination IP destination port and protocol'.split(' '));
  assert.deepStrictEqual(D.restarts(W('sauce', 'ipe', ['sauce', 0.3], 'pots'), { script: S }), []);
  const w = W('which', 'is', 'an', 'encrypted', 'remote', ['which', 0.4], 'is', 'an', 'encrypted', 'remote', 'terminal');
  const [r] = D.restarts(w);
  // whatever run it removes, what is left reads "which is an encrypted remote terminal" once
  const kept = w.filter((x, k) => !(k >= r.i && k < r.j)).map(x => x.w).join(' ');
  assert.strictEqual(kept, 'which is an encrypted remote terminal');
});

test('clippedEdges: an edge inside a word is caught, an edge in a gap is not', () => {
  const words = [{ w: 'instance', s: 1.07, e: 1.43 }, { w: 'you', s: 1.8, e: 1.9 }];
  assert.strictEqual(D.clippedEdges([{ t: 1.2, side: 'end' }], words).length, 1);
  assert.strictEqual(D.clippedEdges([{ t: 1.6, side: 'end' }], words).length, 0);
  assert.strictEqual(D.clippedEdges([{ t: 1.78, side: 'start' }], words).length, 1);   // inside the onset margin
  assert.strictEqual(D.clippedEdges([{ t: 1.6, side: 'start' }], words).length, 0);
});


// why-developers-make-content (2026-12-12): repeats he heard in a cut that verified clean, CTC spellings as read
const WHY = D.scriptIndex(D.scriptTokens({ lines: [
  'And I feel like as someone who is into tech, I can give my take',
  'The ones quietly building products, contributing to open source, or running agencies do not post about it, so they do not show up on your feed',
  'But the kitchen is full of people you never see, and they are the ones cooking the food',
  'it forces me to learn more and go deeper into topics',
  'They built an audience in public, and that audience became the launch channel for their products',
  'building your presence, sharing knowledge, and exploring opportunities beyond writing code',
  'Explaining something is how you find out whether you really understand it, explain complex topics',
  'one of the things I have been thinking about for next year is learning more about marketing',
].map(t => ({ text: t, words: t.toLowerCase().replace(/[^a-z' ]/g, '').split(/\s+/) })) }));
const echoes = (...spec) => D.echoRuns(W(...spec), { script: WHY });

test('echoRuns: a first attempt whose CTC spelling drifts is said again ("as so on weisinto | as someone who is into")', () => {
  const [r] = echoes('and', 'i', 'feel', 'like', 'a', 'so', 'on', 'weisinto', ['and', 0.3], 'i', 'feel', 'like', 'as', 'someone', 'who', 'is', 'into', 'tech');
  assert.ok(r && r.sure, 'sure');
  assert.deepStrictEqual([r.i, r.j], [0, 8]);
});

test('echoRuns: a whole clause said twice across a join is sure, the script backs the second', () => {
  const [r] = echoes('so', 'they', "don't", 'show', 'up', 'on', 'your', 'feet', ['so', 0.4], 'they', "don't", 'show', 'up', 'on', 'your', 'feed');
  assert.ok(r && r.sure);
  assert.strictEqual(r.j, 8);
});

test('echoRuns: an attempt that wanders off ("launch pad | launch channel") and a cut-off word ("sharing o | sharing knowledge")', () => {
  const [a] = echoes('and', 'that', 'audience', 'became', 'the', 'a', 'launch', 'pad', 'for', 'th', 'products', ['and', 0.4], 'that', 'audience', 'becme', 'the', 'launch', 'channel', 'for', 'their', 'products');
  assert.ok(a && a.sure && a.i === 0 && a.j === 11);
  const [b] = echoes('your', 'presence', ['sharing', 0.2], 'o', ['sharing', 0.3], 'knowledge', 'and', 'exploring');
  assert.ok(b && b.sure && b.i === 2 && b.j === 4);
});

test('echoRuns: an abandoned phrase before the script\'s own ("a markets in structages | a leny more about markets in")', () => {
  const r = echoes('about', 'for', 'next', 'year', ['a', 0.3], 'markets', 'in', 'structages', ['a', 0.4], 'leny', 'more', 'about', 'markets', 'in').filter(x => x.sure);
  assert.strictEqual(r.length, 1);
  assert.deepStrictEqual([r[0].i, r[0].j], [4, 8]);
});

test('echoRuns: his own wording is never cut (they / the, explain / explain, numbers, script repeats)', () => {
  assert.deepStrictEqual(echoes('people', 'you', 'never', 'see', ['they', 0.6], 'are', 'the', 'ones', 'cooking', 'the', 'food').filter(x => x.sure), []);
  assert.deepStrictEqual(echoes('explain', 'complex', 'topics', 'for', 'example', ['explain', 0.3], 'how', 'you').filter(x => x.sure), []);
  assert.deepStrictEqual(echoes('in', 'twenty', 'twenty', 'five', ['twenty', 0.3], 'twenty', 'six').filter(x => x.sure), []);
  assert.deepStrictEqual(echoes('learn', 'more', 'and', 'go', 'deeper', 'into', 'topics').filter(x => x.sure), []);
});

test('echoRuns: a look-alike word a word later is no repeat ("loved de | lave" = loved the Laravel)', () => {
  const S = D.scriptIndex('I have always loved the Laravel ecosystem and community'.split(' '));
  const W = [['avolis', 0, 0.38], ['loved', 0.46, 0.7], ['de', 0.96, 1.06], ['lave', 1.1, 1.42], ['acosistem', 1.56, 2.06], ['and', 2.18, 2.26]]
    .map(([w, s, e]) => ({ w, s, e }));
  assert.equal(D.echoRuns(W, { script: S }).filter(r => r.sure).length, 0);
});

test('joinPauses: the pause is word edge to word edge, so a breath never shortens it', () => {
  const words = [{ w: 'works', s: 0.5, e: 1.0 }, { w: 'i', s: 1.82, e: 1.9 }];
  assert.deepStrictEqual(D.joinPauses([1.3], words), [{ t: 1.3, pause: 0.82, before: 'works', after: 'i' }]);
});

// his review notes, replayed from the words the verbatim read heard (npm run cut-eval --fixture writes them)
const dir = path.join(__dirname, 'fixtures', 'cut-eval');
for (const f of fs.existsSync(dir) ? fs.readdirSync(dir).filter(x => x.endsWith('.json')) : []) {
  const F = JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8'));
  test(`cut-eval labels (${F.slug}): every repeat, clipped word and pause he noted is heard; no ok span is flagged`, () => {
    const S = D.scriptIndex(F.scriptWords);
    const failed = F.labels.filter(l => !l.check).map(l => ({ l, v: D.judge(l, S) })).filter(x => !x.v.pass);
    assert.deepStrictEqual(failed.map(x => `${x.l.note}: ${x.v.why}`), []);
  });
}

// takeErrors: one take's verbatim words against the script words it was matched to (rough-cut take choice, 2026-12-13)
const spanOf = text => text.split(/\s+/).flatMap(w => D.spellNumber(w).map(p => ({ w, k: D.key(p) }))).filter(x => x.k);
const said = text => W(...text.split(/\s+/));

test('takeErrors: a clean take has none, CTC spellings and his accent included', () => {
  assert.deepStrictEqual(D.takeErrors(said('the sauce ip of the packet'), spanOf('the source IP of the packet')).filter(e => e.kind !== 'repeat'), []);
  assert.deepStrictEqual(D.takeErrors(said('long pollen kips each request open'), spanOf('long polling keeps each request open')), []);
});

test('takeErrors: a misread word, a skipped word and an added word are errors', () => {
  const m = D.takeErrors(said('the replica holds the order'), spanOf('the primary holds the order'));
  assert.deepStrictEqual(m.map(e => [e.kind, e.said, e.script]), [['misread', 'replica', 'primary']]);
  const s = D.takeErrors(said('every replica stores the dataset'), spanOf('every replica stores the complete dataset'));
  assert.deepStrictEqual(s.map(e => [e.kind, e.script]), [['skipped', 'complete']]);
  const a = D.takeErrors(said('the cache stores products quickly answers'), spanOf('the cache stores products answers'));
  assert.deepStrictEqual(a.map(e => [e.kind, e.said]), [['added', 'quickly']]);
});

test('takeErrors: numbers said in words are not errors', () => {
  assert.deepStrictEqual(D.takeErrors(said('needs about one hundred seventy copies'), spanOf('needs about 170 copies')), []);
});

test('scriptIndex keeps: words the script says twice stay, a real first attempt goes', () => {
  const S = D.scriptIndex(D.scriptTokens({ lines: [
    { text: "And both regions take orders at the same time. That's active-active. The simpler setup is active-passive." },
    { text: 'Active-active is faster for users, but now two regions can change the same data.' },
    { text: "One server running the app and the database. Honestly, that's fine for thousands of users. Most apps never need more." },
    { text: 'REST, the most common, gives every resource its own URL, like POST /orders.' },
  ] }));
  // heard verbatim in the cut (system-design-one-click verify, 2026-12-13): the script says "active active"
  // with the words the cut plays before it, as keeps() reads them (sound keys are low on letters: "that's" alone
  // lines up with half of "active")
  assert.equal(S.keeps(['the', 'same', 'time', 'that\'s', 'active', 'active', 'the', 'simpler', 'setup'], 4, 5), true);
  assert.equal(S.keeps(['is', 'active', 'passive', 'active', 'active', 'is', 'faster', 'for', 'uses'], 3, 4), true);
  // real first attempts: a boolean "reads as the script" at 0.7 cleared these too
  assert.equal(S.keeps(['the', 'database', 'honestly', 'thats', 'find', 'for', 'thousands', 'honestly', 'thats', 'find', 'for', 'thousands', 'of', 'uses', 'most'], 2, 7), false);
  assert.equal(S.keeps(['its', 'own', 'url', 'like', 'posts', 'like', 'a', 'post', 'endpoints'], 3, 5), false);
});

test('holdSplits: a long look at the lens inside one voiced span becomes a paced pause', () => {
  // "running on a server [2.09 s] with two CPU cores": room tone kept the level up, so it was one span
  const ws = [{ w: 'a', s: 50.0, e: 50.3 }, { w: 'server', s: 50.4, e: 52.2 }, { w: 'with', s: 54.29, e: 54.5 }, { w: 'two', s: 54.55, e: 54.8 }];
  const h = D.holdSplits([[49.95, 54.9]], [], ws);
  assert.strictEqual(h.split, 1);
  assert.deepStrictEqual(h.v, [[49.95, 52.32], [54.21, 54.9]]);
  assert.deepStrictEqual(h.vk, ['sentence']);
  // a short gap stays inside the span, and existing pause kinds keep their place
  const k = D.holdSplits([[0, 1], [1.5, 3]], ['mid'], [{ w: 'x', s: 0.1, e: 0.5 }, { w: 'y', s: 0.7, e: 0.9 }, { w: 'z', s: 1.6, e: 2.0 }, { w: 'q', s: 2.5, e: 2.9 }]);
  assert.strictEqual(k.split, 1);
  assert.deepStrictEqual(k.vk, ['mid', 'mid']);
  assert.strictEqual(k.v.length, 3);
});
