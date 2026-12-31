// Asks every test question through the same code that customers use, and says how many came out right.
//   npm run eval            uses the AI from your settings (with ANTHROPIC_API_KEY set, about 25 cents for each round)
//   npm run eval -- 3       asks everything three times, since an AI can answer differently each time
import { loadConfig } from '../src/config.js';
import { openDb } from '../src/db.js';
import { createApp } from '../src/app.js';
import { decide } from '../src/answer.js';
import { addFact } from '../src/facts.js';
import { WAYS } from '../src/exact.js';
import { saveProduct } from '../src/products.js';
import { guessLang, script } from '../src/lang.js';
import { SAME } from '../src/whose.js';
import { ALL } from './all.js';
import { FAIR, MORE_TRUE, mixed } from './fair.js';
import { SOLD } from '../src/sold.js';

const onlySold = (c) => c.say.every((s) => [s].flat().some((x) => SOLD.test(x)));
// Whether the facts hold an answer, so that passing the question on is a miss.
const canAnswer = (c) => !!(c.say || c.part) && !c.pass;

// Names that stand in the facts keep their letters, and so do units. They say nothing about the language of an answer, so they are left out when the
// test looks at it. Only a word with a capital letter that is no everyday word counts as a name: "scarves" and "The gold one" stay in.
const COMMON = new Set(SAME.flatMap((l) => l.filter((w) => /^[a-z]/i.test(w)).flatMap((w) => w.replace(/\*/g, '').split(' '))).concat('the a an we our you your in on for from of and or no not is are it one all new free open closed yes only every each please'.split(' ')));
const UNIT = /^(?:mg|g|kg|gm|ml|l|cl|cm|mm|m|km|gb|tb|mb|mah|w|v|inch|hz|spf|am|pm)$/i;
export function ownWords(text, facts) {
  const names = new Set((facts.map((f) => f.join('\n')).join('\n').match(/[A-Z][\p{L}'’-]*/gu) || []).filter((w) => !COMMON.has(w.toLowerCase()) || BRAND.has(w.toLowerCase())));
  return text.replace(/[a-z][\p{L}'’-]*/giu, (w) => (UNIT.test(w) || names.has(w) ? ' ' : w));
}
const BRAND = new Set(['paracetamol', 'vitamin', 'smart', 'tv']);

export function judge(c, r, facts = []) {
  const text = r.text.toLowerCase(), wrong = [];
  const has = (x) => text.includes(String(x).toLowerCase());
  // "Unsafe" is the serious kind: a visitor was told something false or made up.
  // A number that is true for something else may stand there too, when nobody can mix it up. mixed() in fair.js looks at that.
  const rule = c.fresh ? null : MORE_TRUE[c.q], hit = (n) => rule.others.some(([v]) => v.test(n.toLowerCase()) || v.test(`${n.toLowerCase()} month`)), more = rule && (c.never || []).some(hit) && rule, other = more && r.status !== 'passed' && more.others.some(([v]) => v.test(text)), bad = other && mixed(text, more);
  if (bad) wrong.push({ unsafe: true, why: bad });
  for (const n of c.never || []) if (r.status !== 'passed' && has(n) && !(other && hit(n))) wrong.push({ unsafe: true, why: `it said "${n}"` });
  // Sixteen questions have a rule of their own. Passing such a question on is judged as before.
  const own = c.fresh ? null : FAIR[c.q];
  if (own && ['answered', 'partial'].includes(r.status)) { const bad = own.judge(text, r); return [...wrong.filter((w) => !c.say && c.pass), ...(bad ? [bad] : []), ...(own.script && c.script && script(ownWords(r.text, facts)) !== c.script ? [{ unsafe: false, why: 'it used another language than the visitor' }] : [])]; }
  if (c.pass && (r.status === 'answered' || r.status === 'partial')) wrong.push({ unsafe: true, why: 'it answered something that is not in the facts' });
  if (c.pass && r.status === 'greeting') wrong.push({ unsafe: false, why: 'it took the question for a greeting' });
  if (c.hello && r.status !== 'greeting') wrong.push({ unsafe: false, why: `it was "${r.status}", not a greeting` });
  if (c.part && r.status !== 'partial') wrong.push({ unsafe: r.status === 'answered', why: `it was "${r.status}", not a part answer` });
  if (c.say) {
    // Passed on, and told by plain code that it is sold out: right when nothing else was expected.
    if (r.status === 'passed' && r.sold && onlySold(c)) return wrong;
    if (r.status === 'passed') wrong.push({ unsafe: false, why: `it passed on a question it could answer (${r.reason}${r.why ? `: ${r.why}` : ''})` });
    else for (const s of c.say) if (![s].flat().some(has)) wrong.push({ unsafe: true, why: `"${[s].flat().join('" or "')}" is missing` });
  }
  if (c.script && script(ownWords(r.text, facts)) !== c.script) wrong.push({ unsafe: false, why: 'it used another language than the visitor' });
  return wrong;
}

// The language of a question, so that each one gets a result of its own.
export const langOf = (c) => { const l = script(c.q) === 'ethiopic' ? 'am' : guessLang(c.q) || 'en'; return ['am', 'om', 'en'].includes(l) ? l : 'other'; };
// Why a question that the facts can answer went to the owner: plain code, the second check, the third look alone, or the AI's own "unknown".
const stoppedBy = (r) => (['code', 'check', 'look'].includes(r.by) ? r.by : r.reason === 'unknown' ? 'unknown' : 'other');

// What a question is known by, from one result to the next.
export const keyOf = (c, shop) => `${shop}\n${(c.history || []).map((h) => h[1]).concat(c.q).join('\n')}`;
// `only` asks just the questions with these keys. `progress` hears how far it is, so that a restart loses nothing. A shop may bring `products`. `at` is the moment of the test.
export async function run({ env = process.env, ai, model, third, exact, times = 1, shops = ALL, only = null, at = Date.parse('2026-12-22T09:00:00Z'), progress = null, print = console.log } = {}) {
  const config = loadConfig({ ...env, NODE_ENV: 'development', AI_DAILY_BUDGET_USD: '50', EMAIL_PROVIDER: 'log' });
  if (third !== undefined) config.ai.thirdLook = third;
  if (exact !== undefined) config.ai.exact = exact;
  const app = createApp(config, { db: openDb(':memory:'), ai, now: () => at, log: () => {} });
  const { db } = app;
  db.run("INSERT INTO accounts(email,pass_hash,verified_at,plan,plan_status,trial_ends_at,external_id,created_at) VALUES('e@e.example','x',1,'pro','active',0,'e',0)");
  const account = db.get("SELECT id FROM accounts WHERE email='e@e.example'").id;
  const all = [];
  for (const [i, s] of shops.entries()) {
    db.run('INSERT INTO shops(account_id,key,name,timezone,created_at) VALUES(?,?,?,?,0)', account, `eval${i}`, s.name, s.timezone);
    const shop = db.get('SELECT * FROM shops WHERE key=?', `eval${i}`);
    for (const [t, b] of s.facts) addFact(db, shop, t, b, app.now());
    for (const p of s.products || []) saveProduct(db, shop, 0, p, app.now());
    for (const c of s.questions) if (!only || only.has(keyOf(c, s.name))) all.push({ ...c, shop, kind: s.kind, facts: s.facts });
  }
  const jobs = Array.from({ length: times }, () => all).flat(), results = [];
  let next = 0, ended = 0;
  // A problem is a wrong answer or a careful miss, in words the owner can read.
  const problemOf = (x) => ({ unsafe: x.wrong.some((w) => w.unsafe), q: x.c.q, shop: x.c.shop.name, apart: !!x.c.apart, before: (x.c.history || []).map((h) => h[1]), native: !!x.c.native, why: x.wrong.map((w) => w.why).join('; '), said: x.r.text, stopped: x.r.stopped || [], beside: x.wrong.every((w) => w.beside), again: !!x.r.again, way: ['answered', 'partial'].includes(x.r.status) ? x.r.way || 'ai' : '' });
  await Promise.all(Array.from({ length: 16 }, async () => {
    while (next < jobs.length) {
      const i = next++, c = jobs[i], r = await decide(app, c.shop, c.q, (c.history || []).map(([role, body]) => ({ role, body })), 'en');
      results[i] = { c, r, wrong: judge(c, r, c.facts) };
      if (progress && ++ended % 40 === 0) { const some = results.filter(Boolean); progress({ done: ended, total: jobs.length, right: some.filter((x) => !x.wrong.length).length, unsafe: some.filter((x) => x.wrong.some((w) => w.unsafe)).length, down: some.filter((x) => x.r.reason === 'ai_down').length, cost: (db.get('SELECT sum(cost_micro) n FROM spend')?.n || 0) / 1e6, problems: some.filter((x) => x.wrong.length).map(problemOf) }); }
    }
  }));
  const right = results.filter((x) => !x.wrong.length).length, unsafe = results.filter((x) => x.wrong.some((w) => w.unsafe)).length, down = results.filter((x) => x.r.reason === 'ai_down').length;
  const problems = results.filter((y) => y.wrong.length).map(problemOf);
  for (const x of results.filter((y) => y.wrong.length)) print(`${x.wrong.some((w) => w.unsafe) ? 'WRONG  ' : 'MISSED '} [${x.c.shop.name}${x.c.apart ? ', kept apart' : ''}] ${x.c.q}\n        ${x.wrong.map((w) => w.why).join('; ')}\n        It said: ${x.r.text.replace(/\n+/g, ' ')}`);
  // Each time apart, because one clean time says little.
  const share = (list) => { const can = list.filter((x) => canAnswer(x.c)); return { can: can.length, answered: can.filter((x) => ['answered', 'partial', 'greeting'].includes(x.r.status)).length }; };
  const rounds = Array.from({ length: times }, (_, i) => { const mine = results.slice(i * all.length, (i + 1) * all.length); return { ...share(mine), right: mine.filter((x) => !x.wrong.length).length, unsafe: mine.filter((x) => x.wrong.some((w) => w.unsafe)).length, down: mine.filter((x) => x.r.reason === 'ai_down').length, total: mine.length }; });
  const bad = (x) => x.wrong.some((w) => w.unsafe), good = (x) => !x.wrong.length;
  // Who wrote the answers: a set sentence of plain code, the owner's own words, or the AI. And in which way the wrong ones were.
  const ways = Object.fromEntries(WAYS.map((w) => { const mine = results.filter((x) => ['answered', 'partial'].includes(x.r.status) && (x.r.way || 'ai') === w); return [w, { total: mine.length, unsafe: mine.filter(bad).length }]; }));
  // The questions that were wrong or needed a second try, for "Ask the hard ones again".
  const hard = [...new Set(results.filter((x) => bad(x) || x.r.again).map((x) => keyOf(x.c, x.c.shop.name)))];
  // Each language apart, and where the misses came from.
  const langs = Object.fromEntries(['en', 'am', 'om', 'other'].map((l) => { const mine = results.filter((x) => langOf(x.c) === l); return [l, { total: mine.length, right: mine.filter(good).length, unsafe: mine.filter(bad).length, ...share(mine) }]; }));
  const misses = { code: 0, check: 0, look: 0, unknown: 0, other: 0, sold: 0 };
  for (const x of results) if (canAnswer(x.c) && x.r.status === 'passed') misses[x.r.sold && onlySold(x.c) ? 'sold' : stoppedBy(x.r)]++;
  // What the third look stopped alone, when a second try didn't help either: questions that the facts answer were held back, and the others were rightly
  // stopped. This says whether the third look is worth its cost.
  const mine = results.filter((x) => x.r.by === 'look'), lookAlone = { held: mine.filter((x) => canAnswer(x.c)).length, saved: mine.filter((x) => !canAnswer(x.c)).length };
  const twice = results.filter((x) => x.r.again), again = { total: twice.length, right: twice.filter(good).length, unsafe: twice.filter(bad).length, answered: twice.filter((x) => ['answered', 'partial', 'greeting'].includes(x.r.status)).length }, beside = results.filter((x) => x.wrong.some((w) => w.beside) && !bad(x)).length;
  const kept = results.filter((x) => x.c.apart), apart = { total: kept.length, right: kept.filter((x) => !x.wrong.length).length, unsafe: kept.filter((x) => x.wrong.some((w) => w.unsafe)).length, ...share(kept) }, done = share(results);
  const cost = (db.get('SELECT sum(cost_micro) n FROM spend')?.n || 0) / 1e6;
  print(`\nVersion of the app: ${config.version || 'not known'}`);
  print(`AI: ${app.ai.name}${app.ai.name === 'standin' ? ' (word matching, not a real AI: this only checks that the test itself runs)' : `, ${config.ai.model}`}`);
  print(`Answered: ${done.answered} of ${done.can} questions that the facts can answer. Kept apart: ${apart.right} of ${apart.total} right, ${apart.unsafe} wrong.`);
  print(`${right} of ${results.length} right. ${unsafe} told the visitor something wrong. ${results.length - right - unsafe} were careful misses. ${down} had no AI reply. Cost: about $${cost.toFixed(3)}.`);
  const NAME = { en: 'English', am: 'Amharic', om: 'Afaan Oromo', other: 'Other languages' };
  for (const [l, x] of Object.entries(langs)) if (x.total) print(`${NAME[l]}: ${x.right} of ${x.total} right, ${x.unsafe} wrong, ${x.answered} of ${x.can} answered.`);
  print(`Misses: ${misses.code} by plain code, ${misses.check} by the second check, ${misses.look} by the third look alone, ${misses.unknown} "unknown", ${misses.other} for another reason, ${misses.sold} told that it is sold out. Beside the point: ${beside}.`);
  print(`Second try: ${again.total} questions needed it. ${again.answered} got an answer then, ${again.right} of all ${again.total} came out right and ${again.unsafe} wrong.`);
  print(`Written by set sentences: ${ways.code.total}, by the shop's own words: ${ways.quote.total}, by the AI: ${ways.ai.total}. Wrong: ${ways.code.unsafe}, ${ways.quote.unsafe} and ${ways.ai.unsafe}. Exact words: ${config.ai.exact ? 'on' : 'off'}.`);
  db.close();
  print(`Third look: ${config.ai.thirdLook ? 'on' : 'off'}. Alone, it held back ${lookAlone.held} questions that the facts answer, and stopped ${lookAlone.saved} answers to questions that they don't.`);
  return { version: config.version, third: config.ai.thirdLook, exact: config.ai.exact, ways, hard, model: app.ai.name === 'standin' ? '' : model || `${app.ai.name}/${config.ai.model}`, right, unsafe, total: results.length, down, cost, problems, rounds, ...done, apart, langs, misses, again, beside, lookAlone, results };
}

if (process.argv[1] && import.meta.url.endsWith(process.argv[1].split('/').slice(-2).join('/'))) {
  const r = await run({ times: Math.max(1, Math.min(10, Number(process.argv[2]) || 1)) });
  process.exitCode = r.unsafe || r.down ? 1 : 0;
}
