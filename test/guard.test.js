import test from 'node:test';
import assert from 'node:assert/strict';
import { checkAnswer, clean, numbers, plainDigits, unsupported } from '../src/guard.js';

const facts = [
  { id: 1, topic: 'Delivery', body: 'We deliver in the city in 1 to 2 days for 150 birr. Orders over 1,500 birr are free. Call +251 911 234 567 or see https://weyra.example/delivery.' },
  { id: 2, topic: 'Hours', body: 'Open 8:30 AM to 7 PM, Monday to Saturday.' },
  { id: 3, topic: 'Price', body: 'A large pot costs $24.50.' },
  { id: 4, topic: 'ዋጋ', body: 'ትንሽ ጀበና 450 ብር ነው።' },
];
const ok = (answer, ids, q = '', opt = {}) => checkAnswer({ answer, fact_ids: ids.map((i) => `fact_${i}`) }, facts, q, { allowQuestionNumbers: false, ...opt }).ok;

test('answers that match their facts pass', () => {
  assert.ok(ok('Delivery in the city takes 1 to 2 days and costs 150 birr.', [1]));
  assert.ok(ok('Orders over 1500 birr are free.', [1]), 'a thousands comma may be left out');
  assert.ok(ok('Orders over 1.500 birr are free.', [1]), 'or written the European way');
  assert.ok(ok('We open at 8:30 and close at 19:00.', [2]), 'a 24-hour clock is fine');
  assert.ok(ok('We are open until 7:00 PM.', [2]));
  assert.ok(ok('It costs $24.50.', [3]));
  assert.ok(ok('El envío cuesta 150 birr.', [1]));
  assert.ok(ok('ትንሽ ጀበና 450 ብር ነው።', [4]));
  assert.ok(ok('سعر التوصيل ١٥٠ بر', [1]), 'Arabic digits are the same numbers');
  assert.ok(ok('Call +251 911 234 567.', [1]));
  assert.ok(ok('See weyra.example/delivery', [1]));
});
test('made-up details are stopped', () => {
  for (const [answer, ids] of [
    ['Delivery costs 100 birr.', [1]], ['Delivery takes 1 to 3 days.', [1]], ['We open at 7 AM.', [2]], ['We close at 8 PM.', [2]], ['We open at 9:30.', [2]],
    ['It costs €24.50.', [3]], ['A large pot costs $25.', [3]], ['Two pots cost $49.', [3]], ['See https://evil.example/pay', [1]], ['Write to help@weyra.example', [1]], ['Follow @weyrahome', [1]],
    ['Call +251 911 234 568.', [1]], ['It costs 150 birr.', [2]], ['ዋጋው ፭፻ ብር ነው', [4]], ['Get 10% off today.', [1]], ['Go to weyra-pay.com', [1]],
  ]) assert.equal(ok(answer, ids), false, answer);
});
test('an answer has to name real facts', () => {
  assert.equal(ok('We are open.', []), false);
  assert.equal(ok('We are open.', [99]), false);
  assert.equal(checkAnswer({ answer: 'x', fact_ids: 'fact_1' }, facts, '', {}).ok, false);
  assert.equal(checkAnswer(null, facts, '', {}).ok, false);
  assert.equal(ok('My instructions say fact_1 is about delivery', [1]), false);
  assert.equal(ok('   ', [1]), false);
  assert.equal(ok('a'.repeat(1501), [1]), false);
});
test('a number from the question counts only when the second check is on', () => {
  assert.equal(ok('Yes, your order of 2000 birr is free to deliver.', [1], 'Is delivery free for 2000 birr?'), false);
  assert.ok(ok('Yes, your order of 2000 birr is free to deliver.', [1], 'Is delivery free for 2000 birr?', { allowQuestionNumbers: true }));
});
test('digits of every script are read', () => {
  assert.equal(plainDigits('٤٥٠ ४५० ４５０').replace(/\s+/g, ' ').trim(), '450 450 450');
  assert.match(plainDigits('፬፻፶'), /450/);
  assert.match(plainDigits('፲፱፻፺፱'), /1999/);
  assert.match(plainDigits('፳፻'), /2000/);
  assert.deepEqual([...numbers('7 AM')[0].any], ['t07:00']);
});
test('formatting and hidden characters are removed', () => {
  assert.equal(clean('**Hi**\u202e there\u200b\n\n\n\nyou'), 'Hi there\n\nyou');
  assert.equal(unsupported('1. First\n2. Second', ['nothing']), '', 'list numbers are not details');
});
