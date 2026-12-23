// Says in plain words why a question went to the shop instead of being answered.
const LINES = [
  [/^(?:number|time) not in the facts: (.+)$/, (m) => `The AI wrote "${m[1]}", but that number is not in the facts it used. So the answer was stopped.`],
  [/^date not in the facts: (.+)$/, (m) => `The AI wrote "${m[1]}", but that date is not in the facts it used. So the answer was stopped.`],
  [/^currency not in the facts/, () => 'The AI named a kind of money that is not in your facts. So the answer was stopped.'],
  [/^link or address not in the facts: (.+)$/, (m) => `The AI wrote "${m[1]}", but that link or address is not in the facts it used. So the answer was stopped.`],
  [/^it is not clear which (time|date)/, (m) => `The AI wrote a ${m[1]} that can be understood in two ways. So the answer was stopped.`],
  [/^a time that the shop still has/, () => 'A time in your fact can be read on two clocks. Open Facts and say once which one you mean.'],
  [/^(.+) is the old price$/, (m) => `${m[1]} is your old price. The AI left that out, so the answer was stopped.`],
  [/^(.+) is not an old price$/, (m) => `The AI called ${m[1]} an old price, but your facts don't say that.`],
  [/^the price goes up to (.+)$/, (m) => `The price goes up to ${m[1]}, and the AI left that out.`], [/^the price starts at (.+)$/, (m) => `The price starts at ${m[1]}, and the AI left that out.`],
  [/^(.+) is the lowest price/, (m) => `${m[1]} is where your price starts. The AI wrote it as the full price.`], [/^(.+) is the most, not/, (m) => `${m[1]} is the most it can be. The AI wrote it as the exact number.`],
  [/^(.+) is a price per (.+)$/, (m) => `${m[1]} is your price per ${m[2]}, and the AI left that out.`], [/^the facts don't say that (.+) is per (.+)$/, (m) => `The AI wrote that ${m[1]} is per ${m[2]}, but your facts don't say that.`],
  [/^the condition is missing: from (.+)$/, (m) => `This only holds from ${m[1]} on, and the AI left that out.`],
  [/^no fact was named|^it named a fact|^the answer was|^the AI reply|^it repeated|did not give a normal answer/, () => 'The AI\'s answer was not in order, so it was stopped.'],
  [/^the second check did not run/, () => 'The answer could not be checked a second time, so it was not shown.'],
];
const PLAIN = {
  unknown: 'Your facts don\'t say this. Add a fact, and the chat can answer it next time.', disagree: 'Two of your facts say different things about this. Open Facts and keep the right one.', health: 'It is about someone\'s health. The chat never gives advice on that, so it always goes to you.',
  no_facts: 'You have no facts yet.', partial: 'Your facts answer only a part of it.',
};
export function plainWhy(reason, why = '') {
  if (why) for (const [re, say] of LINES) { const m = re.exec(why); if (m) return say(m); }
  if (reason === 'checked') return why ? `The second check did not agree with the answer: "${why}". So it was not shown.` : 'The answer did not pass the second check, so it was not shown.';
  return PLAIN[reason] || '';
}
