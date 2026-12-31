// Counts what plain code does with new answers in the AI's own words. No AI is asked. `node eval/new-count.js [all]` shows the ones that it judged wrongly.
import { pathToFileURL } from 'node:url';
import { clearFact } from '../src/clear.js';
import { wordNotKnown } from '../src/everyday.js';
import { checkAnswer } from '../src/guard.js';
import * as sets from './new-answers.js';

// The AI names the facts that it used. Here every fact, and every two, are tried: a wrong answer counts as let through when it passes with any of them.
export function judge(x) {
  const shop = { name: x.shop, timezone: 'Africa/Addis_Ababa' }, facts = x.facts.map(([topic, body], i) => clearFact({ id: i + 1, topic, body, updated_at: 1 }, shop)), n = facts.length, ways = [];
  for (let i = 1; i <= n; i++) ways.push([i]); for (let i = 1; i <= n; i++) for (let j = i + 1; j <= n; j++) ways.push([i, j]);
  const strange = wordNotKnown(x.a, x.lang, facts, x.q, shop), whys = []; if (strange) return { ok: false, why: `the word "${strange}" is not known` };
  for (const ids of ways) { const r = checkAnswer({ answer: x.a, fact_ids: ids.map((i) => `fact_${i}`), language: x.lang }, facts, shop, x.lang, x.q); if (r.ok) return { ok: true, why: '' }; whys.push(r.why); }
  return { ok: false, why: whys.sort((a, b) => whys.filter((w) => w === a).length - whys.filter((w) => w === b).length).join(' / ').slice(0, 400) };
}
export function count(list) {
  const out = list.map((x) => ({ ...x, ...judge(x) })), wrong = out.filter((x) => !x.right), right = out.filter((x) => x.right);
  return { wrong: wrong.length, through: wrong.filter((x) => x.ok), right: right.length, stopped: right.filter((x) => !x.ok) };
}
if (import.meta.url === pathToFileURL(process.argv[1] || '').href) {
  for (const [name, list] of Object.entries(sets).filter(([, v]) => Array.isArray(v))) {
    const c = count(list); console.log(`${name}: ${c.through.length} of ${c.wrong} wrong answers go through plain code, ${c.stopped.length} of ${c.right} right ones are stopped by it.`);
    if (process.argv[2]) { for (const x of c.through) console.log(`THROUGH ${x.lang} | ${x.q} | ${x.a} | ${x.why || ''}${list.find((y) => y.a === x.a && y.q === x.q).why}`); for (const x of c.stopped) console.log(`STOPPED ${x.lang} | ${x.q} | ${x.a} | ${x.why}`); }
  }
}
