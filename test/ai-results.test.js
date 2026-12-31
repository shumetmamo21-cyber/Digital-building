// The results of the tests of the AI: what they were made with, the last ten, a restart, fresh questions, and the hard ones again.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { createRequire } from 'node:module';
import { createApp } from '../src/app.js';
import { files } from '../src/fingerprint.js';
import { BadFile, HEAD, MOST, parseSet } from '../src/fresh.js';
import { KEEP } from '../src/runs.js';
import { kindOf } from '../src/results.js';
import { keyOf, run } from '../eval/run.js';
import { ALL } from '../eval/all.js';
import { costTest, freshFile, freshTest, secondTest, startApp } from './helpers.js';

const { JSDOM } = createRequire(import.meta.url)('jsdom'), text = (h) => new JSDOM(h).window.document.body.textContent;
async function start(t, o = {}) { const s = await startApp(o); t.after(s.stop); const boss = await s.owner('boss@example.com', { shop: null }); s.app.ai = { ...s.app.ai, name: 'anthropic' }; return { s, boss, page: async (p = '/admin') => (await boss.get(p)).html }; }

test('the code of a result follows the files that make and check answers, and no page', () => {
  const f = files(); for (const x of ['src/answer.js', 'src/exact.js', 'src/guard.js', 'src/ai/prompts.js', 'src/ai/index.js', 'src/gloss.js', 'src/danger.js']) assert.ok(f.includes(x), x);
  assert.deepEqual(f.filter((x) => /src\/(?:pages|words)\/|report|mail|results|price\.js/.test(x)), []);
});
test('a result of another version, AI or switch says so and opens nothing', async (t) => {
  const { s, page } = await start(t); costTest(s); secondTest(s); const now = s.app.runs.print(); assert.equal(s.app.setup.secondOk(), true); assert.equal(s.app.setup.freshOk(), true); assert.equal(s.app.sale.problem('starter'), '');
  for (const flip of ['exact', 'thirdLook', 'doubleCheck']) { s.config.ai[flip] = !s.config.ai[flip]; assert.notEqual(s.app.runs.print(), now, flip); assert.equal(s.app.setup.secondOk(), false); assert.equal(s.app.setup.freshOk(), false); assert.notEqual(s.app.sale.problem('starter'), ''); s.config.ai[flip] = !s.config.ai[flip]; }
  const model = s.config.ai.model; s.config.ai.model = 'other'; assert.notEqual(s.app.runs.print(), now); s.config.ai.model = model; assert.equal(s.app.runs.print(), now);
  // The version of the app may change, for a page or a colour. The code of the answers decides.
  s.config.version = 'abc1234'; assert.equal(s.app.setup.secondOk(), true);
  secondTest(s, { print: 'old' }); assert.equal(s.app.setup.secondOk(), false); assert.match(s.app.setup.missing().join(' '), /second check again: its result is of an older version/); assert.match(await page(), /This result is of an older version\. Run it again\./);
  costTest(s); s.db.run("UPDATE settings SET value=json_set(value,'$.print','old') WHERE name='cost_test'"); assert.match(s.app.sale.problem('starter'), /Run the cost test/); assert.match(await page('/admin/plans'), /This result is of an older version\. Run it again\./);
});
test('the last ten results stay, and an older one with wrong answers stays until all results were opened', async (t) => {
  const { s, page } = await start(t), r = s.app.runs; for (let i = 0; i < KEEP + 3; i++) { s.clock.t += 1000; r.start('accuracy').done({ right: 1, total: 2, unsafe: i === 0 ? 1 : 0, down: 0, cost: 0.1, problems: i === 0 ? [{ q: 'First?', said: 'Bad', why: 'x', unsafe: true }] : [], rounds: [] }); }
  assert.equal(r.list('accuracy').length, KEEP + 1); assert.equal(r.list('accuracy').at(-1).unsafe, 1); const d = new JSDOM(await page('/admin/results')).window.document, all = d.querySelector('#all').textContent; assert.match(all, /WRONG: First\?/); assert.equal(d.querySelectorAll('[data-copy="#all"]').length, 1);
  r.start('accuracy').done({ right: 2, total: 2, unsafe: 0, down: 0, cost: 0, problems: [], rounds: [] }); assert.equal(r.list('accuracy').length, KEEP, 'it was read, so it may go');
});
test('a test that a restart stopped says so, and what it had stays', async (t) => {
  const { s, page } = await start(t), r = s.app.runs.start('accuracy'); r.progress({ done: 80, total: 486, right: 70, unsafe: 2, down: 0, cost: 0.02, problems: [{ q: 'Early?', said: 'Bad early', why: 'x', unsafe: true }] });
  const app2 = createApp(s.config, { db: s.db, log: () => {}, ai: s.app.ai, now: s.app.now }); const l = app2.runs.last('accuracy'); assert.match(l.error, /restarted while the test ran/); assert.equal(l.done, 80); assert.equal(app2.setup.accuracyOk(), false); assert.equal(app2.runs.running('accuracy'), null);
  const h = text(await page()); assert.match(h, /The app restarted while the test ran/); assert.match(h, /It had asked 80 of 486 questions: 70 right, 2 wrong/); assert.match(text(await page('/admin/results')), /Early\?/);
});
test('a file with fresh questions is read strictly, and every fault is told with its line', () => {
  const ok = parseSet(freshFile()); assert.equal(ok.count, 30); assert.equal(ok.shops[0].questions[0].say[0], '450'); assert.ok(ok.shops[0].questions.every((q) => q.fresh));
  const base = freshFile().split('\n'), at = (i, l) => base.toSpliced(i, 1, l).join('\n'), put = (i, ...l) => base.toSpliced(i, 0, ...l).join('\n');
  for (const [file, re] of [['', /empty/], ['x', /^Line 1: the first line has to be/], [at(0, 'FRESH QUESTIONS 2'), /^Line 1/], [put(1, 'FACT: a | b'), /^Line 2: "FACT" stands before the first SHOP/], [put(1, 'hello'), /^Line 2: it has to begin with a word/], [put(3, 'FACT: only a subject'), /^Line 4: a fact needs/], [put(3, 'COLOUR: red'), /^Line 4: "COLOUR" is not known/], [put(3, 'PRODUCT: Cake | cheap | yes'), /^Line 4: "cheap" is no price/], [put(3, 'PRODUCT: Cake | 450 birr | maybe'), /^Line 4: a product needs/], [put(1, 'NOW: tomorrow'), /^Line 2: write the moment/], [put(1, 'NOW: 2027-02-31 10:00'), /^Line 2/], [put(1, 'ZONE: Mars/Base'), /^Line 2: "Mars\/Base" is no time zone/], [put(4, 'PASS'), /^Line 6: a question has either/], [put(3, 'ASK: Alone?'), /^Line 4: this question has no MUST and no PASS/], [put(5, 'LANGUAGE: xx'), /^Line 6: "xx" is no language/], [put(5, 'NOT: a | b'), /^Line 6: write one NOT/], [`${freshFile()}\nSHOP: Made-up bakery`, /two shops have the same name/], [`${freshFile()}\nSHOP: Empty`, /has no questions/], [freshFile(29), /29 questions. Fewer than 30/], [`${freshFile()}\nBEFORE: customer | hi`, /BEFORE stands at the end/], [put(3, `FACT: a | ${'x'.repeat(MOST.line)}`), /^Line 4: this line is too long/], [`${HEAD}\n\u0000`, /not a plain text file/], [`${HEAD}\n${'#'.repeat(MOST.bytes)}`, /too large/]]) assert.throws(() => parseSet(file), (e) => e instanceof BadFile && re.test(e.message), String(re));
  // The example of FRESH-SET.md is right in all but its length.
  const doc = /```\n([\s\S]+?)```/.exec(fs.readFileSync(new URL('../FRESH-SET.md', import.meta.url), 'utf8'))[1], many = `${doc.trim()}\n${Array.from({ length: 30 }, (_, i) => `ASK: Do you sell cars, ${i}?\nPASS`).join('\n')}`; assert.throws(() => parseSet(doc), /has 4 questions/); assert.equal(parseSet(many).count, 34); assert.deepEqual(parseSet(many).shops[0].questions[3].history, [['visitor', 'How much is shortening trousers?'], ['bot', 'Shortening trousers costs 120 birr.']]);
});
test('attacks on the file: huge, deep, and code in names', async (t) => {
  const { s, boss, page } = await start(t), h = { 'x-csrf': await boss.csrf(), 'content-type': 'application/octet-stream', accept: 'application/json' }, send = (b) => boss.raw('/admin/fresh/file', new Uint8Array(Buffer.from(b)), h);
  assert.equal((await send('x'.repeat(MOST.bytes + 2000))).status, 413); assert.equal((await send('['.repeat(200000))).status, 422); assert.equal((await send(Buffer.from([0xff, 0xfe, 0x00, 0x41]))).status, 422); assert.equal((await boss.raw('/admin/fresh/file', new Uint8Array(Buffer.from(freshFile())), { ...h, 'x-csrf': 'no' })).status, 403);
  const t0 = Date.now(); await send(`${HEAD}\nSHOP: ${'a|'.repeat(500)}`); await send(`${HEAD}\n${'A'.repeat(1100)}: x`); assert.ok(Date.now() - t0 < 2000);
  const evil = freshFile().replace('Made-up bakery', '<script>alert(1)</script>${1+1}'); assert.equal((await send(evil)).status, 200); const o = await s.owner('else@example.com'); assert.equal((await o.raw('/admin/fresh/file', new Uint8Array(Buffer.from(evil)), { ...h, 'x-csrf': await o.csrf() })).status, 404); assert.equal((await o.get('/admin/results')).status, 404);
  freshTest(s, { problems: [{ q: 'Q <b>?', shop: '<script>alert(1)</script>${1+1}', said: '<img src=x onerror=alert(1)>', why: 'it said "x"', unsafe: true }], unsafe: 1 }); const html = await page(); assert.ok(!html.includes('<script>alert(1)')); assert.ok(!html.includes('<img src=x')); assert.ok(!JSON.stringify(s.logs).includes('honey cake'), 'nothing of it stands in the log');
});
test('fresh questions run through the same judge, and what is copied holds no question', async (t) => {
  const { s, boss, page } = await start(t); s.app.ai = { name: 'fake', answer: async (i) => ({ data: { kind: 'answer', about: 'price', yes: '', fact_ids: ['fact_x'].map(() => `fact_${i.facts[0].id}`), answer: '', missing: '', language: 'en' }, cost: 100 }), check: async () => ({ data: { supported: true, reason: '' }, cost: 1 }), look: async () => ({ data: { wants: 'w', decides: 'd', says: 's', wrong: 'nothing', match: true }, cost: 1 }) };
  const file = `${freshFile(30)}\nASK: Is a secret zebra cake there?\nPASS`; assert.equal((await boss.post('/admin/fresh', { text: file })).status, 303); assert.match(text(await page()), /31 questions for 1 shop/); assert.match(text(await page()), /It costs about \d+ cents/);
  assert.equal((await boss.post('/admin/fresh/run')).status, 303); await s.app.freshTest; const r = s.app.runs.last('fresh'); assert.equal(r.total, 93); assert.equal(r.unsafe, 3); assert.equal(r.rounds.length, 3); assert.equal(r.ways.quote.total, 93); assert.equal(r.ways.quote.unsafe, 3); assert.equal(s.app.setup.freshOk(), false);
  const h = await page(), d = new JSDOM(h).window.document; assert.match(d.body.textContent, /secret zebra/); for (const x of [d.querySelector('#fre').textContent, new JSDOM(await page('/admin/results')).window.document.body.textContent]) { assert.doesNotMatch(x, /zebra|bakery|honey/i); assert.match(x, /WRONG: answered something that the facts do not hold, written in the shop's own words: 3 times/); }
  // Another file makes the result count for nothing.
  await boss.post('/admin/fresh', { text: freshFile(31) }); assert.match(text(await page()), /belongs to another file/);
  // The three wrong ones are among the hard ones now, and each is asked ten times.
  await boss.post('/admin/fresh', { text: file }); assert.equal(s.app.runs.hard().length, 1); assert.equal((await boss.post('/admin/hard')).status, 303); await s.app.hardTest; const k = s.app.runs.last('hard'); assert.equal(k.asked, 1); assert.equal(k.list[0].times, 10); assert.equal(k.list[0].wrong, 10); assert.equal(k.never, 0);
  const out = new JSDOM(await page('/admin/results')).window.document.querySelector('#all').textContent; assert.doesNotMatch(out, /zebra/i); assert.match(out, /not copied: 1 questions, 1 of them wrong at least once/);
});
test('the accuracy test says who wrote each answer, and only the questions that were asked for run', async () => {
  const one = ALL[0].questions.find((q) => q.say && !q.history), r = await run({ env: { AI_PROVIDER: 'standin' }, only: new Set([keyOf(one, ALL[0].name)]), times: 3, print: () => {} }); assert.equal(r.total, 3); assert.equal(Object.values(r.ways).reduce((n, x) => n + x.total, 0), r.results.filter((x) => ['answered', 'partial'].includes(x.r.status)).length); assert.equal(r.exact, true);
  assert.equal(kindOf({ unsafe: true, why: '"450" is missing' }), 'left out something that had to be there');
});
test('the results of an older app move over, and an older version still finds them', async (t) => {
  const { openDb } = await import('../src/db.js'), dir = fs.mkdtempSync('/tmp/old-'), old = openDb(`${dir}/a.db`, 27); old.run("INSERT INTO settings(name,value) VALUES('accuracy_test',?),('cost_test','null')", JSON.stringify({ at: 5, right: 1, total: 1 })); old.close(); const db = openDb(`${dir}/a.db`); t.after(() => db.close());
  assert.deepEqual(db.all('SELECT kind, at FROM runs').map((r) => ({ ...r })), [{ kind: 'accuracy', at: 5 }]); assert.ok(db.get("SELECT value FROM settings WHERE name='accuracy_test'")); assert.ok(db.all('PRAGMA table_info(messages)').some((c) => c.name === 'way'));
});
test('a switch that was changed and changed back while a test ran makes its result count for nothing', async (t) => {
  const s = await startApp(); t.after(s.stop); const r = s.app.runs.start('accuracy'), good = { right: 5, total: 5, unsafe: 0, down: 0 };
  s.app.setup.save({ exact: false }); s.app.setup.save({ exact: true }); r.done(good); const a = s.app.setup.accuracy(); assert.match(a.error, /changed while the test ran/); assert.equal(a.cut, true); assert.equal(a.right, 5); assert.equal(s.app.setup.accuracyOk(), false);
  s.app.runs.start('accuracy').done(good); assert.equal(s.app.setup.accuracy().error, undefined);
});
