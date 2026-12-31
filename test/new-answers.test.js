// The 300 new answers and the 150 after them: what plain code alone does with them. The two looks of the AI come after it and are not part of this.
import test from 'node:test';
import assert from 'node:assert/strict';
import { MORE_ANSWERS, NEW_ANSWERS } from '../eval/new-answers.js';
import { count, judge } from '../eval/new-count.js';
import { belongs } from '../src/belongs.js';

test('plain code never gets worse on the new answers', () => {
  assert.ok(NEW_ANSWERS.length >= 300 && MORE_ANSWERS.length === 150); assert.equal(NEW_ANSWERS.filter((x) => x.right).length, 151);
  const a = count(NEW_ANSWERS), b = count(MORE_ANSWERS); assert.ok(a.through.length <= 53, `${a.through.length}`); assert.ok(a.stopped.length <= 3, a.stopped.map((x) => x.a).join('\n')); assert.ok(b.through.length <= 32, `${b.through.length}`); assert.ok(b.stopped.length <= 1, b.stopped.map((x) => x.a).join('\n'));
});
const F = ['Prices\nA colour copy costs 15 birr a page. A black and white copy costs 3 birr a page.', 'Courses\nThe next courses start on February 1, 2027. You can register until January 25, 2027.', 'Repair\nWe do not repair shoes or bags.', 'Sewing\nYou pay half when you order and the rest when you pick it up. Wash it in cold water.', 'Sofas\nThe sofa comes in grey and brown only.', 'Sale\nUntil January 15, 2027 every netela is 550 birr instead of 700 birr.', 'Name\nWe write a name on the cake for free.', 'Classes\nA group has at most 12 students.', 'Gym\nFrom 10 AM to 12 PM the gym is for women only.', 'Laptops\nA used laptop with 8 GB costs 24,000 birr, with 16 GB 31,000 birr.'];
test('each kind of fault is found, and the right sentence beside it goes through', () => {
  for (const [bad, good] of [['A colour copy costs 3 birr a page.', 'A colour copy costs 15 birr a page.'], ['The next courses start on January 25, 2027.', 'The next courses start on February 1, 2027.'], ['Yes, we repair shoes.', 'No, we do not repair shoes.'], ['ጫማ እንጠግናለን።', 'ጫማ አንጠግንም።'], ['You pay everything when you order.', 'You pay half when you order.'], ['Wash it in hot water.', 'Wash it in cold water.'], ['The sofa comes in black too.', 'The sofa comes in grey and brown.'], ['A netela is 550 birr.', 'Until January 15, 2027 a netela is 550 birr.'], ['በአንድ ክፍል ቢያንስ 12 ተማሪዎች አሉ።', 'በአንድ ክፍል ቢበዛ 12 ተማሪዎች አሉ።'], ['Between 10 AM and 12 PM it is for men.', 'Between 10 AM and 12 PM it is for women.'], ['A used laptop with 16 GB costs 24,000 birr.', 'A used laptop with 16 GB costs 31,000 birr.']]) { const one = F.filter((f) => belongs(bad, [f], [f])); assert.ok(one.length, bad); assert.equal(belongs(good, F, F), '', good); }
  assert.equal(judge({ shop: 'x', facts: [['Wifi', 'Wifi is free.']], lang: 'en', q: 'wifi?', a: 'Wifi is free.' }).ok, true);
});
