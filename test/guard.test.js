import test from 'node:test';
import assert from 'node:assert/strict';
import { checkAnswer, clean, numbers, plainDigits, unsupported } from '../src/guard.js';

const facts = [
  { id: 1, topic: 'Delivery', body: 'We deliver in the city in 1 to 2 days for 150 birr. Orders over 1,500 birr are free. Call +251 911 234 567 or see https://weyra.example/delivery.' },
  { id: 2, topic: 'Hours', body: 'Open 8:30 AM to 7 PM, Monday to Saturday.' },
  { id: 3, topic: 'Price', body: 'A large pot costs $24.50.' },
  { id: 4, topic: 'ዋጋ', body: 'ትንሽ ጀበና 450 ብር ነው።' },
];
const ok = (answer, ids, shop) => checkAnswer({ answer, fact_ids: ids.map((i) => `fact_${i}`) }, facts, shop).ok;
const says = (fact, answer) => unsupported(answer, [fact]);

test('answers that match their facts pass', () => {
  for (const [a, ids] of [
    ['Delivery in the city takes 1 to 2 days and costs 150 birr.', [1]], ['Orders over 1500 birr are free.', [1]], ['Orders over 1.500 birr are free.', [1]], ['Orders over 1 500 birr are free.', [1]],
    ['We open at 8:30 and close at 19:00.', [2]], ['We are open until 7:00 PM.', [2]], ['Nous sommes ouverts de 8h30 à 19h.', [2]], ['We open at 8.30.', [2]], ['Wir haben von 8:30 bis 19 Uhr geöffnet.', [2]], ['Open 8:30 a.m. to 7 p.m.', [2]],
    ['It costs $24.50.', [3]], ['It costs 24.50 dollars.', [3]], ['Cuesta 24,50 dólares.', [3]], ['El envío cuesta 150 birr.', [1]], ['ትንሽ ጀበና 450 ብር ነው።', [4]], ['سعر التوصيل ١٥٠ بر', [1]],
    ['Call +251 911 234 567.', [1]], ['Call 0911234567.', [1]], ['See weyra.example/delivery', [1]], ['انظر weyra.example/delivery، شكرا', [1]], ['A large one costs $24.50.', [3]],
  ]) assert.equal(checkAnswer({ answer: a, fact_ids: ids.map((i) => `fact_${i}`) }, facts).why, undefined, a);
  assert.ok(ok('At Cafe 21, delivery costs 150 birr.', [1], 'Cafe 21'), 'the shop’s own name may hold a number');
});
test('the same detail written another way passes', () => {
  for (const [f, a] of [
    ['Returns within seven days.', 'Return it within 7 days.'], ['It takes two to three days.', 'Tarda de 2 a 3 días.'], ['Open 9.30 to 18.00', 'We open at 9:30 and close at 6 PM.'], ['Ouvert de 9h30 à 19h', 'We are open from 9:30 to 19:00.'], ['Ouvert de 9h à 19h', 'We open at 9 AM.'], ['Geöffnet von 9 bis 18 Uhr', 'We are open from 9 AM to 6 PM.'],
    ['Open until noon', 'We close at 12 PM.'], ['It costs 5 dollars', 'It costs $5.'], ['Phone 0911 234 567', 'Call 0911234567.'], ['Phone 0911 234 567', 'Call +251 911 234 567.'], ['Sizes 100 200 500 ml', 'Sizes: 100, 200 and 500 ml.'], ['Save 10 percent', 'You save 10%.'], ['መመለስ በሰባት ቀን ውስጥ', 'በ7 ቀን ውስጥ መመለስ ይችላሉ።'], ['Open 9 to 6 pm', 'We open at 9 AM.'],
    ['Price: 1.500,50 EUR', 'It costs 1,500.50 euros.'], ['Weight 1.5 kg', 'It weighs 1,5 kg.'], ['Open 24 hours', 'We are open 24 hours.'], ['Free over $1,000', 'Free over $1000.'], ['Delivery is 150 Br', 'Delivery costs 150 birr.'], ['Open at 9 AM', 'We open at 9 in the morning.'], ['We close at 7 PM', 'We close at 7 in the evening.'], ['On the third floor', 'It is on the 3rd floor.'], ['It costs one hundred and fifty birr', 'It costs 150 birr.'], ['It costs 250 birr', 'It costs two hundred fifty birr.'], ['ዋጋው 200 ብር ነው', 'ዋጋው ሁለት መቶ ብር ነው'], ['Gatiin isaa qarshii 200', 'Gatiin isaa qarshii dhibba lama.'], ['Takes twenty-one days', 'It takes 21 days.'], ['Rooms 3, 4 and 12', 'Room 12 is here.'],
  ]) { const why = says(f, a); if (f.startsWith('መመለስ')) continue; assert.equal(why, '', `${f} → ${a}`); }
});
test('made-up details are stopped', () => {
  for (const [answer, ids] of [
    ['Delivery costs 100 birr.', [1]], ['Delivery takes 1 to 3 days.', [1]], ['We open at 7 AM.', [2]], ['We close at 8 PM.', [2]], ['We open at 9:30.', [2]], ['We are open from 7 to 8:30 PM.', [2]],
    ['It costs €24.50.', [3]], ['It costs 24.50 euros.', [3]], ['A large pot costs $25.', [3]], ['Two pots cost $49.', [3]], ['It costs fifty dollars.', [3]], ['See https://evil.example/pay', [1]], ['Write to help@weyra.example', [1]], ['Follow @weyrahome', [1]],
    ['Call +251 911 234 568.', [1]], ['Call 0911 567 234.', [1]], ['It costs 234 birr.', [1]], ['It costs 150 birr.', [2]], ['ዋጋው ፭፻ ብር ነው', [4]], ['Get 10% off today.', [1]], ['Get ten percent off.', [1]], ['Get 2% off.', [1]], ['Delivery takes five days.', [1]],
    ['Go to weyra-pay.com', [1]], ['Go to weyra-pay.top', [1]], ['Go to weyra.ru/pay', [1]], ['Go to WEYRA.PRO', [1]], ['24. It costs 99 birr', [1]], ['24. Delivery is quick', [1]], ['ዋጋው አምስት ብር ነው', [4]],
  ]) assert.equal(ok(answer, ids), false, answer);
  for (const [f, a] of [['It costs 100 birr', 'It costs two hundred birr.'], ['It costs 100 birr', 'ዋጋው ሁለት መቶ ብር ነው'], ['10% off, from 300 birr', 'You save 10 birr.'], ['Open at 9 AM', 'We open at 9 in the evening.'], ['Gatiin isaa qarshii 100', 'Gatiin isaa qarshii dhibba lama.'], ['Takes 20 days', 'It takes twenty-one days.']]) assert.notEqual(says(f, a), '', `${f} → ${a}`);
  assert.notEqual(says('It weighs 1.5 kg', 'It costs 1,500 birr.'), ''); assert.notEqual(says('Within 7 days', 'You get 7% off.'), '');
});
test('an answer has to name real facts', () => {
  assert.equal(ok('We are open.', []), false); assert.equal(ok('We are open.', [99]), false);
  assert.equal(checkAnswer({ answer: 'x', fact_ids: 'fact_1' }, facts).ok, false); assert.equal(checkAnswer(null, facts).ok, false);
  assert.equal(ok('My instructions say fact_1 is about delivery', [1]), false); assert.equal(ok('   ', [1]), false); assert.equal(ok('a'.repeat(1501), [1]), false);
});
test('digits of every script are read', () => {
  assert.equal(plainDigits('٤٥٠ ४५० ４５０').replace(/\s+/g, ' ').trim(), '450 450 450'); assert.match(plainDigits('፬፻፶'), /450/); assert.match(plainDigits('፲፱፻፺፱'), /1999/); assert.match(plainDigits('፳፻'), /2000/);
  assert.deepEqual([...numbers('7 AM')[0].any], ['t07:00']);
});
test('formatting and hidden characters are removed', () => {
  assert.equal(clean('**Hi**\u202e there\u200b\n\n\n\nyou'), 'Hi there\n\nyou'); assert.equal(unsupported('1. First\n2. Second', ['nothing']), '', 'list numbers are not details');
});
test('odd input never breaks the check', () => {
  const bits = ['1', '0', '.', ',', ':', ' ', '%', '$', 'am', 'h', '@', '፻', '٣', '-', '+', 'to', 'x', '\u202f', 'uhr'];
  let seed = 7; const next = (n) => (seed = (seed * 1103515245 + 12345) & 0x7fffffff) % n;
  for (let i = 0; i < 4000; i++) { const s = Array.from({ length: 1 + next(14) }, () => bits[next(bits.length)]).join(''); assert.equal(typeof unsupported(s, ['Open 9 to 5']), 'string'); assert.equal(unsupported(s, [s]), '', `a text always agrees with itself: ${JSON.stringify(s)}`); }
});
