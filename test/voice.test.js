const { test } = require('node:test');
const assert = require('node:assert');
const V = require('../renderer/voice');
const P = require('../renderer/pace');
const RC = require('../renderer/roughcut');

const HOUSE = P.loadHouse();
const SCRIPT = 'And oh boy were some people taking advantage of that. To keep the numbers simple let\'s use dollars. That\'s $1600 out of an account that only had a thousand. The app stored balances in NoSQL database.';

test('readEnv: KEY=VALUE lines, quotes and export dropped, comments skipped', () => {
  assert.deepStrictEqual(V.readEnv('# key file\nexport ELEVENLABS_API_KEY="sk_abc"\nELEVENLABS_VOICE_ID = v1 \n\nnot a line'), { ELEVENLABS_API_KEY: 'sk_abc', ELEVENLABS_VOICE_ID: 'v1' });
});

test('spoken: digits and dollars spelled the way they are said, acronyms kept as words', () => {
  assert.deepStrictEqual(V.spoken('$1,600 and $800'), ['one', 'thousand', 'six', 'hundred', 'dollars', 'and', 'eight', 'hundred', 'dollars']);
  assert.deepStrictEqual(V.spoken('in NoSQL, SQL'), ['in', 'nosql', 'sql']);
});

test('scriptErrors: the misreads the clone made are caught, short words included', () => {
  const heard = 'And oh boy, we are some people taking advantage of that. So keep the numbers simple. Let\'s use dollars. That\'s $1,600 out of an account that only had $1,000. The app stored balances in no SQL database.';
  assert.deepStrictEqual(V.scriptErrors(SCRIPT, heard).map(V.errorText), ['said "we are" for "were"', 'said "so" for "to"']);
  assert.deepStrictEqual(V.scriptErrors('The app stored balances in MongoDB in NoSQL database.', 'The app stored balances in multiple MongoDB in no SQL database.').map(V.errorText), ['added "multiple"']);
  assert.deepStrictEqual(V.scriptErrors('Both requests reach the backend.', 'Both requests.').map(V.errorText), ['skipped "reach the backend"']);
});

test('scriptErrors: the same words split or joined, a number said another way and a plural s are not errors', () => {
  const heard = 'And oh boy, were some people taking advantage of that. To keep the number simple, let\'s use dollars. That\'s one thousand six hundred dollars out of an account that only had one thousand. The app stored balances in no sql database.';
  assert.deepStrictEqual(V.scriptErrors(SCRIPT, heard), []);
  assert.deepStrictEqual(V.scriptErrors('reach the back end', 'reach the backend'), []);
});

test('chunkLines: whole sentences up to max characters, never across a section, code lines not spoken', () => {
  const { lines } = RC.parseScript('[0:00] Intro\nOne short line. Two short line.\nThree is here.\n[0:30] Next\nFour starts the next section.\n');
  const c = V.chunkLines(lines, 40);
  assert.deepStrictEqual(c.map(x => x.text), ['One short line. Two short line.', 'Three is here.', 'Four starts the next section.']);
  assert.deepStrictEqual(c.map(x => x.sectionStart), [true, false, true]);
  assert.strictEqual(V.chunkLines(lines, 1000).length, 2);
  assert.deepStrictEqual(V.chunkLines([{ id: 1, section: 0, text: 'git add .', optional: true }, { id: 2, section: 0, text: 'Said.', optional: false }]).map(x => x.text), ['Said.']);
});

test('requestBody: profile settings, neighbours only when there are any, the seed', () => {
  const profile = { model_id: 'eleven_v4', voice_settings: { stability: 0.75, clone_strength: 0.75 } };
  assert.deepStrictEqual(V.requestBody(profile, 'Hi.', { previous: 'Before.', next: '', seed: 7 }), { text: 'Hi.', model_id: 'eleven_v4', voice_settings: { stability: 0.75, clone_strength: 0.75 }, previous_text: 'Before.', seed: 7 });
});

// words at a steady pace with the given pause after each: [w, pauseAfter]
const W = spec => { let t = 1; return spec.map(([w, gap]) => { const o = { w, s: t, e: t + 0.3 }; t += 0.3 + gap; return o; }); };

test('pausePlan: long pauses cut into the house band by kind, short ones kept, never lengthened', () => {
  const words = W([['One.', 0.9], ['two', 0.05], ['three', 0.6], ['four.', 1.2], ['five', 0.02], ['six.', 0.8], ['seven', 0]]);
  const plan = V.pausePlan(words, HOUSE, { duration: 20 });
  const max = { sentence: P.interp(HOUSE.sentence, 1), mid: P.interp(HOUSE.mid, 1) };
  for (const j of plan.joins) { assert.ok(j.out <= j.raw + 1e-9, 'never lengthened'); assert.ok(j.out <= max[j.kind] + 1e-9, `${j.kind} inside the band`); }
  assert.strictEqual(plan.joins[1].out, 0.05);
  assert.strictEqual(plan.joins[4].out, 0.02);
  assert.strictEqual(plan.joins[0].kind, 'sentence');
  assert.strictEqual(plan.joins[2].kind, 'mid');
  // the spliced length is the words plus the planned pauses, the lead and the tail
  const len = plan.segs.reduce((s, g) => s + g.e - g.s, 0);
  const want = words.length * 0.3 + plan.joins.reduce((s, j) => s + j.out, 0) + 0.05 + HOUSE.endTail;
  assert.ok(Math.abs(len - want) < 1e-3, `${len} vs ${want}`);
  // a section join uses the section table
  const sec = V.pausePlan(words, HOUSE, { sectionAfter: new Set([3]) });
  assert.strictEqual(sec.joins[3].kind, 'section');
});

test('mapTimes: a word keeps its place on the spliced clock, a time inside a cut lands on the join', () => {
  const segs = [{ s: 1, e: 2 }, { s: 3, e: 4 }];
  assert.strictEqual(V.mapTimes(1.5, segs), 0.5);
  assert.strictEqual(V.mapTimes(2.5, segs), 1);
  assert.strictEqual(V.mapTimes(3.25, segs), 1.25);
  assert.strictEqual(V.mapTimes(9, segs), 2);
});

test('stripTags / dropTagLines: ElevenLabs audio tags are never words; section and shot markers stay', () => {
  const tagged = "[curious] Has your AI assistant ever told you? [short pause] It couldn't.\n\n[pause]\n\n[0:30] Next part\n[SHOT] Back on the lens. [long pause]\n";
  assert.strictEqual(V.stripTags(tagged), "Has your AI assistant ever told you? It couldn't.\n\n\n[0:30] Next part\n[SHOT] Back on the lens.\n");
  assert.strictEqual(V.dropTagLines(tagged), "[curious] Has your AI assistant ever told you? [short pause] It couldn't.\n\n\n[0:30] Next part\n[SHOT] Back on the lens. [long pause]\n");
  const { lines } = RC.parseScript(V.dropTagLines('[excited] Today we build one.\n\n[pause]\n\nThen we open it up.'));
  assert.deepStrictEqual(lines.map(l => l.text), ['[excited] Today we build one.', 'Then we open it up.']);
});

test('scriptErrors: a tagged script read clean has no errors; a real slip still counts', () => {
  const script = "[serious] And that one red test means nobody can log in. [pause] It cannot press Enter. [chuckles] Don't just tell me.";
  assert.deepStrictEqual(V.scriptErrors(script, "And that one red test means nobody can log in. It cannot press enter. Don't just tell me."), []);
  assert.deepStrictEqual(V.scriptErrors(script, "And that one red test means nobody can log in. It can press enter. Don't just tell me.").map(V.errorText), ['said "can" for "cannot"']);
});
