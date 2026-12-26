// Says in plain words why a question went to the shop instead of being answered.
import { T, later } from './i18n.js';
const LINES = [
  [/^(?:number|time) not in the facts: (.+)$/, (m) => T`The AI wrote "${m[1]}", but that number is not in the facts it used. So the answer was stopped.`],
  [/^date not in the facts: (.+)$/, (m) => T`The AI wrote "${m[1]}", but that date is not in the facts it used. So the answer was stopped.`],
  [/^currency not in the facts/, () => T('The AI named a kind of money that is not in your facts. So the answer was stopped.')],
  [/^link or address not in the facts: (.+)$/, (m) => T`The AI wrote "${m[1]}", but that link or address is not in the facts it used. So the answer was stopped.`],
  [/^it is not clear which time/, () => T('The AI wrote a time that can be understood in two ways. So the answer was stopped.')],
  [/^it is not clear which date/, () => T('The AI wrote a date that can be understood in two ways. So the answer was stopped.')],
  [/^a time that the shop still has/, () => T('A time in your fact can be read on two clocks. Open Facts and say once which one you mean.')],
  [/^(.+) is the old price$/, (m) => T`${m[1]} is your old price. The AI left that out, so the answer was stopped.`],
  [/^(.+) is not an old price$/, (m) => T`The AI called ${m[1]} an old price, but your facts don't say that.`],
  [/^the price goes up to (.+)$/, (m) => T`The price goes up to ${m[1]}, and the AI left that out.`], [/^the price starts at (.+)$/, (m) => T`The price starts at ${m[1]}, and the AI left that out.`],
  [/^(.+) is the lowest price/, (m) => T`${m[1]} is where your price starts. The AI wrote it as the full price.`], [/^(.+) is the most, not/, (m) => T`${m[1]} is the most it can be. The AI wrote it as the exact number.`],
  [/^(.+) is a price per (.+)$/, (m) => T`${m[1]} is your price per ${m[2]}, and the AI left that out.`], [/^the facts don't say that (.+) is per (.+)$/, (m) => T`The AI wrote that ${m[1]} is per ${m[2]}, but your facts don't say that.`],
  [/^the condition is missing: from (.+)$/, (m) => T`This only holds from ${m[1]} on, and the AI left that out.`],
  [/^no fact was named|^it named a fact|^the answer was|^the AI reply|^it repeated|did not give a normal answer/, () => T('The AI\'s answer was not in order, so it was stopped.')],
  [/^it writes a name in other letters/, () => T('The AI wrote a name in other letters than your facts do, and nobody might recognise it. So the answer was stopped.')],
  [/^it leaves out the names of the address/, () => T('The AI left the names out of your address. So the answer was stopped.')],
  [/^it speaks of another place/, () => T('The customer asked about one place, and the AI answered about another. So the answer was stopped.')],
  [/^it says that the shop is in or at another place/, () => T('The AI put your shop in or at another place than your facts do, such as inside a building that it only stands next to. So the answer was stopped.')],
  [/^it leaves out a condition/, () => T('The customer spoke of something that your facts ask for, and the AI did not say that it is needed. So the answer was stopped.')],
  [/^it says what the shop has not said/, () => T('The AI only said that your facts do not say this. That answers nothing, so the question came to you.')],
  [/^it was asked for a price/, () => T('The customer asked for a price, and the AI gave none. So the answer was stopped.')],
  [/^it was asked when something/, () => T('The customer asked when something comes back or arrives, and the AI gave no day and no time. So the answer was stopped.')],
  [/^it gives two prices/, () => T('The AI gave two prices and did not say what each of them is for. So the answer was stopped.')],
  [/^it says "has been sold"/, () => T('The AI wrote that the product has been sold, but your facts say that it is sold out. So the answer was stopped.')],
  [/^it gives the price of another (?:product|size)/, () => T('The customer asked about one product, and the AI gave the price of another. So the answer was stopped.')],
  [/^the message holds more than a greeting/, () => T('The AI took this question for a greeting, so nobody answered it yet.')],
  [/^asked: (.*?); the fact: (.*?); the answer: (.*)$/s, (m) => T`The third look did not agree with the answer. Asked: "${m[1]}". The fact: "${m[2]}". The answer says: "${m[3]}". So it was not shown.`],
  [/^(?:the second check|a check of the answer) did not run/, () => T('The answer could not be checked a second time, so it was not shown.')],
];
const PLAIN = later({
  danger: 'Somebody may be in danger. The chat told them to call for help. Look at it now.',
  unknown: 'Your facts don\'t say this. Add a fact, and the chat can answer it next time.', disagree: 'Two of your facts say different things about this. Open Facts and keep the right one.', health: 'It is about someone\'s health. The chat never gives advice on that, so it always goes to you.',
  no_facts: 'You have no facts yet.', partial: 'Your facts answer only a part of it.',
});
export function plainWhy(reason, why = '') {
  if (why) for (const [re, say] of LINES) { const m = re.exec(why); if (m) return say(m); }
  if (reason === 'checked') return why ? T`The second check did not agree with the answer: "${why}". So it was not shown.` : T('The answer did not pass the second check, so it was not shown.');
  return T(PLAIN[reason]) || '';
}
