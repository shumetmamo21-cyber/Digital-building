// Finds out what an answer really costs with few and with many facts, by asking the real AI a few questions and reading its own count of tokens.
import { randomToken } from '../crypto.js';
import { PAID, PLANS } from '../plans.js';
import { READ, WRITE_1H, WRITE_5M } from './cache.js';
import { amharic } from './measure.js';
import { forLooks } from '../near.js';

const FACT = { topic: 'ማድረስ', body: 'ማድረስ በአዲስ አበባ 150 ብር ነው። በ1 ቀን ይደርሳል።' };
const ASK = ['ማድረስ በአዲስ አበባ ስንት ብር ነው?', 'ዕቃ ለማድረስ ስንት ትጠይቃላችሁ?', 'ለማድረስ ስንት ቀን ይወስዳል?'];
// Amharic, because it takes the most tokens.
export const SIZES = { small: { facts: 10, chars: 1200 }, middle: { facts: 75, chars: 10000 }, ...Object.fromEntries(PAID.map((k) => [k, { facts: PLANS[k].facts, chars: PLANS[k].factChars }])) };

export async function measurePrices(ai, cfg) {
  const sizes = {};
  let cost = 0;
  // Every look at the answer that is switched on, one after the other, so that each one's cost is counted.
  // Of very many facts, they get the few that the chat would give them.
  const seen = async (given) => {
    const few = { ...given, ...forLooks(given.facts, [1], given.question, given.answer) }, out = { cost: 0, tokens: [], by: {} };
    for (const step of [cfg.doubleCheck !== false && 'check', cfg.thirdLook && 'look'].filter(Boolean)) { const r = await ai[step](step === 'look' ? few : given).catch((e) => { cost += e.cost || 0; throw e; }); cost += r.cost; out.cost += r.cost; out.by[step] = { cost: r.cost, tokens: r.tokens }; out.tokens.push(step === 'look' && few.few ? null : r.tokens); }
    return out;
  };
  try {
    for (const [name, size] of Object.entries(SIZES)) {
      // A name nobody used before, so nothing is ready in the AI's memory.
      const shop = { name: `Test ${randomToken(6)}` };
      let chars = size.chars, facts;
      const make = () => { facts = [{ id: 1, ...FACT }, ...amharic(size.facts - 1, chars - FACT.topic.length - FACT.body.length).map((f, i) => ({ ...f, id: i + 2 }))]; };
      make();
      // A shop can't save more than the AI reads in one go. So then the most that fits is measured.
      while (ai.fits && !(await ai.fits({ shop, facts }))) { chars = Math.floor(chars * 0.95); make(); }
      const pairs = [];
      for (const question of ASK) {
        const input = { shop, facts, question, history: [], now: 'Monday 2026-01-05 10:00 (Africa/Addis_Ababa)' };
        const a = await ai.answer(input).catch((e) => { cost += e.cost || 0; throw e; });
        cost += a.cost;
        const c = await seen({ ...input, answer: FACT.body });
        pairs.push({ cost: a.cost + c.cost, answer: a.tokens, looks: c.tokens, by: c.by, looksCost: c.cost, kind: a.data.kind });
      }
      // A stopped answer gets one more try, with the facts still in the AI's memory. This is what such a try costs on top.
      const more = { shop, facts, question: ASK[0], history: [], now: 'Monday 2026-01-05 10:00 (Africa/Addis_Ababa)' }, a2 = await ai.answer({ ...more, again: { answer: FACT.body, why: 'the condition is missing' } }).catch((e) => { cost += e.cost || 0; throw e; });
      cost += a2.cost;
      const c2 = await seen({ ...more, answer: FACT.body });
      // What each step costs in a busy shop, and for what. The first question is the one that puts the facts into the memory.
      const money = (list, cost) => { const t = list.filter(Boolean).reduce((a, x) => { for (const k of ['plain', 'write5', 'write60', 'read', 'out']) a[k] += x[k] || 0; return a; }, { plain: 0, write5: 0, write60: 0, read: 0, out: 0 }), n = Math.max(1, list.length); return { cost: Math.ceil(cost / n), plain: (t.plain * cfg.priceIn) / n, write: ((t.write5 * WRITE_5M + t.write60 * WRITE_1H) * cfg.priceIn) / n, read: (t.read * READ * cfg.priceIn) / n, out: (t.out * cfg.priceOut) / n }; };
      const busy = pairs.slice(1), stepOf = (name) => money(busy.map((p) => p.by[name]?.tokens), busy.reduce((n, p) => n + (p.by[name]?.cost || 0), 0)), names = ['check', 'look'].filter((k) => busy[0]?.by[k]);
      const steps = { answer: money(busy.map((p) => p.answer), busy.reduce((n, p) => n + p.cost - p.looksCost, 0)), ...Object.fromEntries(names.map((k) => [k, stepOf(k)])), again: money([a2.tokens, ...names.map((k) => c2.by[k]?.tokens)], a2.cost + c2.cost) };
      steps.again = Object.fromEntries(Object.entries(steps.again).map(([k, v]) => [k, k === 'cost' ? a2.cost + c2.cost : v * (1 + names.length)]));
      const [one, ...later] = pairs, held = (t) => (t?.read || 0) >= 0.9 * saved && saved > 0, saved = one.answer ? one.answer.write5 + one.answer.write60 + one.answer.read : 0;
      sizes[name] = {
        chars: facts.reduce((n, f) => n + f.topic.length + f.body.length, 0), facts: facts.length,
        // How many tokens the facts take, what the first question cost, and what each later one cost.
        tokens: saved || (one.answer ? one.answer.plain : 0), first: one.cost, later: Math.ceil(later.reduce((n, p) => n + p.cost, 0) / later.length), again: a2.cost + c2.cost,
        // The rules are kept apart from the facts and are nearly always there, so it counts only when about all of it came from there.
        // Whether the facts really came from the AI's memory: for the looks at the answer, and for the next question.
        steps, checkReads: pairs.every((p) => p.looks.length > 0 && p.looks.every((l) => l === null || held(l))), laterReads: later.every((p) => held(p.answer)),
        // What it costs, on top, when the facts have to be put there again.
        again5: Math.ceil(saved * (WRITE_5M - READ) * cfg.priceIn), again60: Math.ceil(saved * (WRITE_1H - READ) * cfg.priceIn),
      };
    }
    return { sizes, cost };
  } catch (e) { throw Object.assign(e, { spent: cost }); }
}

const DAYS = 30, HOURS = 12;
// What a plan costs in a month when every answer is used and every shop in it has these facts, in millionths of a dollar.
//   full:  the questions come evenly in 12 hours of each day, spread over all shops of the plan
//   A part of the answers needs a second try, which costs `size.again` on top. At the worst, every answer needs one.
//   worst: as many questions as possible come after more than an hour of quiet, day and night
export const AGAIN = 0.25;
export function monthOf(plan, size, part = 0) {
  // An older cost test did not measure a second try. It is then taken to cost as much as the first.
  const twice = part ? size.again ?? Math.max(size.later, size.laterReads ? 0 : size.first) : 0, n = plan.answers, gap = (DAYS * HOURS * 60 * plan.shops) / n, mornings = Math.min(n, DAYS * plan.shops);
  if (!size.laterReads) return { full: Math.ceil(n * (Math.max(size.later, size.first) + part * twice)), worst: n * (Math.max(size.later, size.first) + twice), hour: false };
  const five = (gap < 5 ? mornings : n) * size.again5, sixty = (gap < 60 ? mornings : n) * size.again60;
  return { full: Math.ceil(n * (size.later + part * twice)) + Math.min(five, sixty), worst: n * (size.later + twice) + Math.min(n, DAYS * 24 * plan.shops) * size.again5, hour: sixty < five };
}
