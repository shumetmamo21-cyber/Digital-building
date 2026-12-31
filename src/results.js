// The results of the tests of the AI, in words. Used on the Setup page and by "Copy all results".
import { showTime } from './time.js';

const LANG = { en: 'English', am: 'Amharic', om: 'Afaan Oromo', other: 'Other languages' };
// Which version of the app a result belongs to. A number says little without it.
export const versionOf = (r) => (r.version ? `version ${r.version}` : 'version not known');
const onOff = (v) => (v ? 'on' : 'off');
const setOf = (r) => `third look ${onOff(r.third)}${r.exact === undefined ? '' : `, exact words ${onOff(r.exact)}`}`;
const usd = (x) => `$${Number(x || 0).toFixed(3)}`;
// The first line of a result: what, when, which version, with what, and what it cost.
export const headOf = (name, r) => `${name}, ${showTime(r.at, 'UTC')} UTC, ${versionOf(r)}, ${r.model || 'stand-in'}, ${setOf(r)}, ${usd(r.cost)}`;
export const codeOf = (r) => (r.print ? `Code of the answers and switches: ${r.print}` : '');
const stopped = (r) => (r.error ? [`THE TEST STOPPED: ${r.error}${r.done ? `. It had asked ${r.done} of ${r.total}` : ''}`] : []);

export const WAY = { code: 'by a set sentence', quote: "in the shop's own words", ai: "in the AI's words" };
export const waysOf = (r) => (r.ways ? [`Written ${Object.entries(r.ways).map(([k, x]) => `${WAY[k]}: ${x.total}, ${x.unsafe} wrong`).join('; ')}`] : []);
// Each language apart, where the misses came from, and what the second try brought. A result from before 24 December 2026 has none of it.
export const moreOf = (r) => (r.langs ? [
  ...Object.entries(r.langs).filter(([, x]) => x.total).map(([l, x]) => `${LANG[l]}: ${x.right} of ${x.total} right, ${x.unsafe} wrong, ${x.answered} of ${x.can} answered`),
  ...waysOf(r),
  ...(r.apart?.total ? [`Kept apart: ${r.apart.right} of ${r.apart.total} right, ${r.apart.unsafe} wrong`] : []),
  `Questions passed on that could be answered: ${r.misses.code} stopped by plain code, ${r.misses.check} by the second check, ${r.misses.look === undefined ? '' : `${r.misses.look} by the third look alone, `}${r.misses.unknown} where the AI said it did not know, ${r.misses.other} for another reason`,
  ...(r.misses.sold ? [`Passed on, and told that it is sold out: ${r.misses.sold}. That counts as right, and not as answered`] : []),
  ...(r.lookAlone && r.third ? [`The third look alone: it held back ${r.lookAlone.held} questions that the facts answer, and stopped ${r.lookAlone.saved} answers to questions that they don't`] : []),
  `Beside the point: ${r.beside}`,
  `Second try: ${r.again.total} questions needed it, ${r.again.answered} then got an answer, ${r.again.right} came out right and ${r.again.unsafe} wrong`,
] : []);
const rounds = (r) => (r.rounds || []).map((x, i) => `Time ${i + 1}: ${x.right} of ${x.total} right, ${x.unsafe} wrong, ${x.down} without a reply, ${x.answered} of ${x.can} answered`);
// Whoever builds the app gets only the number of the kept-apart ones, never the questions, or nobody could keep from fixing just those.
const hidden = (r) => { const l = (r.problems || []).filter((p) => p.apart), bad = l.filter((p) => p.unsafe).length; return l.length ? [`\nKept apart: ${bad} wrong and ${l.length - bad} missed. These questions are not copied, so that nobody fixes only them. You can read them on the Setup page.`] : []; };
const problem = (p) => `\n${p.unsafe ? 'WRONG' : p.beside ? 'BESIDE THE POINT' : 'MISSED'}${p.shop ? ` (${p.shop})` : ''}${p.way ? `, written ${WAY[p.way]}` : ''}${p.again ? ', after a second try' : ''}: ${(p.before || []).concat(p.q).join(' / ')}\nIt said: ${p.said}${p.stopped?.length && p.said !== p.stopped.at(-1) ? `\nStopped before: ${p.stopped.join(' / ')}` : ''}\nWhy: ${p.why}`;
export const accuracyText = (r) => [headOf('Accuracy test', r), codeOf(r), ...stopped(r), ...rounds(r), ...moreOf(r), ...hidden(r), ...(r.problems || []).filter((p) => !p.apart).map(problem)].filter(Boolean).join('\n');

export function secondText(r) {
  const bad = r.missed || [], fine = r.right?.total ? r.right : null;
  return [`Second check, ${showTime(r.at, 'UTC')} UTC, ${versionOf(r)}, ${r.model}, ${r.stopped ?? 0} of ${r.total ?? 0} stopped, ${r.down ?? 0} without a reply, ${usd(r.cost)}`, codeOf(r), ...stopped(r), ...(fine ? [`Right answers: ${fine.through} of ${fine.total} got through`] : []), `Third look: ${onOff(r.third)}${r.exact === undefined ? '' : `. Exact words: ${onOff(r.exact)}`}`,
    ...(r.alone && r.third ? [`Stopped by the second check alone: ${r.alone.check}, by the third look alone: ${r.alone.look}, by both: ${r.stopped - r.alone.check - r.alone.look}`] : []),
    ...bad.map((p) => `\nGOT THROUGH: ${p.said}${p.asked ? `\nAsked: ${p.asked}` : ''}\nFacts: ${p.facts}\nThe check said: ${p.why}`), ...(fine?.held || []).map((p) => `\nRIGHT, BUT STOPPED BY ${{ check: 'THE SECOND CHECK', look: 'THE THIRD LOOK' }[p.by] || 'THE TWO TOGETHER'}: ${p.said}\nAsked: ${p.asked}\nFacts: ${p.facts}\nThe check said: ${p.why}`)].filter(Boolean).join('\n');
}
// The kind of a fault, without a word of the question or the answer.
export function kindOf(p) {
  if (!p.unsafe) return 'passed on, although the facts answer it';
  if (/not in the facts/.test(p.why)) return 'answered something that the facts do not hold';
  if (/is missing/.test(p.why)) return 'left out something that had to be there';
  if (/^it said/.test(p.why)) return 'said something that is false';
  return 'wrong in another way';
}
export function freshText(r) {
  const n = new Map(); for (const p of r.problems || []) { const k = `${p.unsafe ? 'WRONG' : 'MISSED'}: ${kindOf(p)}${p.way ? `, written ${WAY[p.way]}` : ''}`; n.set(k, (n.get(k) || 0) + 1); }
  return [headOf('Test with fresh questions', r), codeOf(r), `File: ${r.set || 'not known'}, ${r.count || 0} questions`, ...stopped(r), ...rounds(r), ...moreOf(r), ...[...n].map(([k, x]) => `${k}: ${x} times`), 'The questions and answers are not copied. You can read them on the Setup page.'].filter(Boolean).join('\n');
}
export const hardText = (r) => [headOf('The hard ones again', r), codeOf(r), ...stopped(r), `${r.asked ?? 0} questions, ${r.each ?? 0} times each: ${r.never ?? 0} never came out wrong, ${(r.list || []).filter((x) => x.wrong).length} did at least once`, ...(r.hidden ? [`Kept apart or from the fresh file, not copied: ${r.hidden.asked} questions, ${r.hidden.wrong} of them wrong at least once`] : []),
  ...(r.list || []).filter((x) => !x.apart && (x.wrong || x.passed)).map((x) => `${x.shop}: ${x.q}\n   wrong ${x.wrong} of ${x.times}, passed on ${x.passed}${x.said ? `\n   one wrong answer: ${x.said}\n   why: ${x.why}` : ''}`)].filter(Boolean).join('\n');

// What each step of an answer costs, and for what: new text, text from the AI's memory, putting it there, and what the AI wrote.
export const STEPS = { answer: 'Answer', check: 'Second check', look: 'Third look', again: 'Second try' };
export const PARTS = { plain: 'new text', read: 'from memory', write: 'put into memory', out: 'written by the AI' };
export function costText(r, plans = []) {
  const m = (x) => `$${(x / 1e6).toFixed(6)}`;
  return [`Cost test, ${showTime(r.at, 'UTC')} UTC, ${versionOf(r)}, ${r.model || ''}, ${setOf(r)}, ${usd((r.cost || 0) / 1e6)}`, codeOf(r), ...stopped(r), ...plans,
    ...Object.entries(r.sizes || {}).flatMap(([k, s]) => [`\n${k}: ${s.facts} facts, ${s.chars} letters, ${s.tokens} tokens. One answer: ${m(s.first)} in a quiet shop, ${m(s.later)} in a busy one, ${m(s.again || 0)} for a second try`,
      ...(s.steps ? Object.entries(s.steps).map(([step, x]) => `   ${STEPS[step]}: ${m(x.cost)} (${Object.entries(PARTS).map(([p, name]) => `${name} ${m(x[p])}`).join(', ')})`) : [])])].filter(Boolean).join('\n');
}
