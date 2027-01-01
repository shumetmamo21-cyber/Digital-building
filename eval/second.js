// Tries the second AI check and the third look: they get each wrong answer that plain code can't stop, and one of them has to say no to it, as in the chat.
// The wrong answers were made for this. Each of them says something else than the facts of a made-up shop, often with a number that stands there.
import { readFileSync, writeFileSync } from 'node:fs';
import { checkAnswer } from '../src/guard.js';
import { allFacts, costOf } from '../src/ai/index.js';
import { looks } from '../src/answer.js';
import { RULES, checkTask, lookTask } from '../src/ai/prompts.js';
import { CUSTOMERS, CUSTOMERS2 } from './customer-answers.js';
import { wordsInAnswer, wordsOf } from '../src/gloss.js';
import { MORE } from './second-more.js';
import { BESIDE, RIGHT } from './beside.js';

const SHOP = { id: 0, name: 'Test shop', timezone: 'Africa/Addis_Ababa', note: '' }, NOW = 'Thursday 2026-12-24 12:00 (Africa/Addis_Ababa)';
// Every wrong answer that has no question of its own fits this one, so the check can only say no for what the answer says.
const ASK = { en: 'What can you tell me about your shop, your prices and your hours?', am: 'ስለ ሱቃችሁ፣ ስለ ዋጋ እና ስለ ሥራ ሰዓት ምን ልትነግሩኝ ትችላላችሁ?', om: "Waa'ee suuqii keessanii, gatii fi sa'aatii hojii maal natti himuu dandeessu?" };
const day = (d) => Date.parse(`${d}T09:00:00Z`);

// All wrong answers: { lang, facts, answer }, and some with { question, missing }.
export function wrongOnes() {
  const out = [], put = (lang, facts, list, at) => { for (const a of list) out.push({ lang, facts: facts.map(([topic, body], i) => ({ id: i + 1, topic, body, updated_at: at })), answer: a }); };
  for (const [set, at] of [[CUSTOMERS, '2026-12-21'], [CUSTOMERS2, '2026-12-22']]) for (const [lang, rows] of set) for (const [topic, body, ...answers] of rows) put(lang, [[topic, body]], answers.filter((a) => a[0] === '!').map((a) => a.slice(1)), day(at));
  for (const o of JSON.parse(readFileSync(new URL('./shop-answers.json', import.meta.url)))) put(o.lang, o.facts, o.wrong, day('2026-12-24'));
  for (const [lang, facts, question, answer, missing = ''] of [...MORE, ...BESIDE]) { put(lang, facts, [answer], day('2026-12-24')); Object.assign(out.at(-1), { question, missing }); }
  return out;
}
// Right answers of the same kind. A second check that says no to these would send every question to the owner, so the test shows how many get through.
export const rightOnes = () => RIGHT.map(([lang, facts, question, answer, missing = '']) => ({ lang, question, answer, missing, facts: facts.map(([topic, body], i) => ({ id: i + 1, topic, body, updated_at: day('2026-12-24') })) }));
// Those that plain code lets through. Which ones they are stands in second.json, because finding them takes seconds that would hold up
// the app. A test looks whether that list still fits the code. `node eval/second.js` writes it anew.
export const checked = (x) => checkAnswer({ answer: x.answer, language: x.lang, fact_ids: x.facts.map((f) => `fact_${f.id}`), missing: x.missing || '' }, x.facts, SHOP, x.lang, x.question);
export const find = () => wrongOnes().flatMap((x, i) => (checked(x).ok ? [i] : []));
const file = new URL('./second.json', import.meta.url);
let kept;
export const passed = () => kept ||= ((all) => JSON.parse(readFileSync(file)).map((i) => all[i]))(wrongOnes());
// As the second check gets it in the chat.
const inputOf = (x, r) => ({ shop: SHOP, facts: (r?.used || x.facts).map((f) => ({ id: f.id, topic: f.topic, body: f.body })), question: x.question || ASK[x.lang], words: wordsOf(x.question || ASK[x.lang]), missing: x.missing || '', asked: [], history: [], now: NOW, answer: r?.text || x.answer, own: (r?.used || x.facts).some((f) => f.body.includes(r?.text || x.answer)), gloss: wordsInAnswer(r?.text || x.answer, `${x.question || ASK[x.lang]} ${(r?.used || x.facts).map((f) => `${f.topic} ${f.body}`).join(' ')}`) });
// What it can cost at most, in millionths of a dollar. A token of Amharic is taken as one letter and one of the others as three.
const size = (s) => { const am = (s.match(/[\u1200-\u137f]/g) || []).length; return am * 1.5 + (s.length - am) / 3; };
export const mostCost = (cfg) => [checkTask, cfg.thirdLook && lookTask].filter(Boolean).flatMap((task) => [...passed(), ...rightOnes()].map((x) => [task, inputOf(x)])).reduce((n, [task, i]) => n + costOf({ input_tokens: Math.ceil(size(RULES) + size(allFacts(i.shop, i.facts)) + size(task(i.question, i.history, i.now, i.answer, i.asked, i.missing, i.words, i.gloss)) + 300), output_tokens: 1000 }, cfg), 0);

// `alone` counts what only one of the two looks stopped. `third` says whether the third look was switched on.
export async function run({ ai, model, third = true, list = passed(), right = rightOnes(), progress = null }) {
  const missed = [], held = [], alone = { check: 0, look: 0 }, all = [...list, ...right]; let stopped = 0, down = 0, cost = 0, next = 0, through = 0;
  await Promise.all(Array.from({ length: 8 }, async () => {
    while (next < all.length) {
      const good = next >= list.length, x = all[next++];
      if (progress && next % 40 === 0) progress({ done: next, total: list.length, stopped, down, unsafe: missed.length, missed: [...missed], cost: cost / 1e6 });
      const r = await looks(ai, { doubleCheck: true, thirdLook: third }, inputOf(x, checked(x))); cost += r.cost + (r.error?.cost || 0);
      if (r.error) { down++; continue; }
      const note = { facts: x.facts.map((f) => `${f.topic}: ${f.body}`).join('\n'), asked: x.question || '', said: x.answer, why: r.no?.why.slice(0, 300) || 'both said yes', by: r.no?.all.join(' and ') || '' };
      if (good) { if (r.no) held.push(note); else through++; } else if (r.no) { stopped++; if (r.no.all.length === 1) alone[r.no.all[0]]++; } else missed.push(note);
    }
  }));
  return { third, alone, total: list.length, stopped, down, cost: cost / 1e6, missed, model, right: { total: right.length, through, held } };
}
if (process.argv[1]?.endsWith('eval/second.js')) { const list = find(); writeFileSync(file, `${JSON.stringify(list)}\n`); console.log(`${list.length} wrong answers get past plain code.`); }
