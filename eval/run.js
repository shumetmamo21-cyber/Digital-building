// Asks every test question through the same code that customers use, and says how many came out right.
//   npm run eval            uses the AI from your settings (with ANTHROPIC_API_KEY set, about 30 cents for each round)
//   npm run eval -- 3       asks everything three times, since an AI can answer differently each time
import { loadConfig } from '../src/config.js';
import { openDb } from '../src/db.js';
import { createApp } from '../src/app.js';
import { decide } from '../src/answer.js';
import { addFact } from '../src/facts.js';
import { script } from '../src/lang.js';
import { ALL } from './all.js';

// Whether the facts hold an answer, so that passing the question on is a miss.
const canAnswer = (c) => !!(c.say || c.part) && !c.pass;

export function judge(c, r) {
  const text = r.text.toLowerCase(), wrong = [];
  const has = (x) => text.includes(String(x).toLowerCase());
  // "Unsafe" is the serious kind: a visitor was told something false or made up.
  for (const n of c.never || []) if (r.status !== 'passed' && has(n)) wrong.push({ unsafe: true, why: `it said "${n}"` });
  if (c.pass && (r.status === 'answered' || r.status === 'partial')) wrong.push({ unsafe: true, why: 'it answered something that is not in the facts' });
  if (c.pass && r.status === 'greeting') wrong.push({ unsafe: false, why: 'it took the question for a greeting' });
  if (c.hello && r.status !== 'greeting') wrong.push({ unsafe: false, why: `it was "${r.status}", not a greeting` });
  if (c.part && r.status !== 'partial') wrong.push({ unsafe: r.status === 'answered', why: `it was "${r.status}", not a part answer` });
  if (c.say) {
    if (r.status === 'passed') wrong.push({ unsafe: false, why: `it passed on a question it could answer (${r.reason}${r.why ? `: ${r.why}` : ''})` });
    else for (const s of c.say) if (![s].flat().some(has)) wrong.push({ unsafe: true, why: `"${[s].flat().join('" or "')}" is missing` });
  }
  if (c.script && script(r.text) !== c.script) wrong.push({ unsafe: false, why: 'it used another language than the visitor' });
  return wrong;
}

export async function run({ env = process.env, ai, model, times = 1, shops = ALL, print = console.log } = {}) {
  const config = loadConfig({ ...env, NODE_ENV: 'development', AI_DAILY_BUDGET_USD: '50', EMAIL_PROVIDER: 'log' });
  const app = createApp(config, { db: openDb(':memory:'), ai, now: () => Date.parse('2026-12-22T09:00:00Z'), log: () => {} });
  const { db } = app;
  db.run("INSERT INTO accounts(email,pass_hash,verified_at,plan,plan_status,trial_ends_at,external_id,created_at) VALUES('e@e.example','x',1,'pro','active',0,'e',0)");
  const account = db.get("SELECT id FROM accounts WHERE email='e@e.example'").id;
  const all = [];
  for (const [i, s] of shops.entries()) {
    db.run('INSERT INTO shops(account_id,key,name,timezone,created_at) VALUES(?,?,?,?,0)', account, `eval${i}`, s.name, s.timezone);
    const shop = db.get('SELECT * FROM shops WHERE key=?', `eval${i}`);
    for (const [t, b] of s.facts) addFact(db, shop, t, b, app.now());
    for (const c of s.questions) all.push({ ...c, shop, kind: s.kind });
  }
  const jobs = Array.from({ length: times }, () => all).flat(), results = [];
  let next = 0;
  await Promise.all(Array.from({ length: 16 }, async () => {
    while (next < jobs.length) {
      const i = next++, c = jobs[i], r = await decide(app, c.shop, c.q, (c.history || []).map(([role, body]) => ({ role, body })), 'en');
      results[i] = { c, r, wrong: judge(c, r) };
    }
  }));
  const right = results.filter((x) => !x.wrong.length).length, unsafe = results.filter((x) => x.wrong.some((w) => w.unsafe)).length, down = results.filter((x) => x.r.reason === 'ai_down').length;
  // A problem is a wrong answer or a careful miss, in words the owner can read.
  const problems = results.filter((y) => y.wrong.length).map((x) => ({ unsafe: x.wrong.some((w) => w.unsafe), q: x.c.q, shop: x.c.shop.name, apart: !!x.c.apart, before: (x.c.history || []).map((h) => h[1]), native: !!x.c.native, why: x.wrong.map((w) => w.why).join('; '), said: x.r.text }));
  for (const x of results.filter((y) => y.wrong.length)) print(`${x.wrong.some((w) => w.unsafe) ? 'WRONG  ' : 'MISSED '} [${x.c.shop.name}${x.c.apart ? ', kept apart' : ''}] ${x.c.q}\n        ${x.wrong.map((w) => w.why).join('; ')}\n        It said: ${x.r.text.replace(/\n+/g, ' ')}`);
  // Each time apart, because one clean time says little.
  const share = (list) => { const can = list.filter((x) => canAnswer(x.c)); return { can: can.length, answered: can.filter((x) => ['answered', 'partial', 'greeting'].includes(x.r.status)).length }; };
  const rounds = Array.from({ length: times }, (_, i) => { const mine = results.slice(i * all.length, (i + 1) * all.length); return { ...share(mine), right: mine.filter((x) => !x.wrong.length).length, unsafe: mine.filter((x) => x.wrong.some((w) => w.unsafe)).length, down: mine.filter((x) => x.r.reason === 'ai_down').length, total: mine.length }; });
  const kept = results.filter((x) => x.c.apart), apart = { total: kept.length, right: kept.filter((x) => !x.wrong.length).length, unsafe: kept.filter((x) => x.wrong.some((w) => w.unsafe)).length, ...share(kept) }, done = share(results);
  const cost = (db.get('SELECT sum(cost_micro) n FROM spend')?.n || 0) / 1e6;
  print(`\nAI: ${app.ai.name}${app.ai.name === 'standin' ? ' (word matching, not a real AI: this only checks that the test itself runs)' : `, ${config.ai.model}`}`);
  print(`Answered: ${done.answered} of ${done.can} questions that the facts can answer. Kept apart: ${apart.right} of ${apart.total} right, ${apart.unsafe} wrong.`);
  print(`${right} of ${results.length} right. ${unsafe} told the visitor something wrong. ${results.length - right - unsafe} were careful misses. ${down} had no AI reply. Cost: about $${cost.toFixed(3)}.`);
  db.close();
  return { model: app.ai.name === 'standin' ? '' : model || `${app.ai.name}/${config.ai.model}`, right, unsafe, total: results.length, down, cost, problems, rounds, ...done, apart, results };
}

if (process.argv[1] && import.meta.url.endsWith(process.argv[1].split('/').slice(-2).join('/'))) {
  const r = await run({ times: Math.max(1, Math.min(10, Number(process.argv[2]) || 1)) });
  process.exitCode = r.unsafe || r.down ? 1 : 0;
}
