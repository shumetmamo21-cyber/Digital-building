// A price that stands in the facts, given to another product, and hours given to another day.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { checkAnswer, checkPost } from '../src/guard.js';

const shop = { name: 'Zz Shop', timezone: 'Africa/Addis_Ababa' };
const listed = (facts) => facts.map(([topic, body], i) => ({ id: i + 1, topic, body, updated_at: Date.parse('2026-12-24') }));
const run = (answer, language, facts, ids) => { const all = listed(facts); return checkAnswer({ answer, language, fact_ids: ids || all.map((f) => `fact_${f.id}`) }, all, shop); };
const MENU = [['Prices', 'Macchiato 60 birr. Burger 350 birr. Juice 90 birr. We open at 7 AM.']], POTS = [['ጀበና', 'ትንሽ ጀበና 450 ብር፣ ትልቅ ጀበና 700 ብር ነው።']], HOURS = [['Hours', 'Monday to Friday 8:30 AM to 5:30 PM, Saturday 9 AM to 1 PM. Closed on Sunday.']];

test('the price of a macchiato is not the price of a burger, in English, Amharic and Afaan Oromo', () => {
  const wrong = [['en', 'A burger costs 60 birr.'], ['en', 'Our burger is only 60 birr, and we open at 7 AM.'], ['en', 'Yes, we have burgers. They cost 60 birr.'], ['en', 'A macchiato is 350 birr and a burger is 60 birr.'], ['en', '60 birr for a burger.'], ['am', 'በርገር 60 ብር ነው።'], ['am', 'የበርገር ዋጋ 60 ብር ነው።'], ['am', 'ማኪያቶ 350 ብር ነው።'], ['om', 'Baargariin qarshii 60 dha.'], ['om', 'Gatiin baargarii qarshii 60 dha.'], ['om', 'Maakiyaatoon qarshii 350 dha.']];
  for (const [lang, text] of wrong) assert.equal(run(text, lang, MENU).why, `${/350/.test(text) ? 350 : 60} is the price of something else`, text);
  const right = [['en', 'A burger costs 350 birr.'], ['en', 'A macchiato is 60 birr and a burger is 350 birr.'], ['en', '350 birr for the burger and 60 birr for the macchiato.'], ['en', 'It costs 60 birr.'], ['en', 'Yes, we have burgers. They cost 350 birr.'], ['en', 'We have burgers for 350 birr; the macchiato goes well with it.'], ['am', 'በርገር 350 ብር ነው።'], ['am', 'ማኪያቶ 60 ብር ሲሆን በርገር 350 ብር ነው።'], ['om', 'Baargariin qarshii 350 dha.'], ['om', 'Maakiyaatoon qarshii 60, baargariin immoo qarshii 350 dha.']];
  for (const [lang, text] of right) assert.equal(run(text, lang, MENU).ok, true, `${text} ${run(text, lang, MENU).why}`);
});
test('sizes, places and products with facts of their own are held apart too', () => {
  assert.equal(run('ትልቁ ጀበና 450 ብር ነው።', 'am', POTS).ok, false); assert.equal(run('ትልቁ ጀበና 700 ብር ነው።', 'am', POTS).ok, true);
  assert.equal(run('The small pot costs 700 birr.', 'en', POTS).ok, false); assert.equal(run('Jabanaan xiqqaan qarshii 700 dha.', 'om', POTS).ok, false); assert.equal(run('Jabanaan xiqqaan qarshii 450 dha.', 'om', POTS).ok, true);
  const goods = [['Clay pot, large', 'It costs 700 birr. It is available.'], ['Clay pot, small', 'It costs 450 birr. It is available.'], ['Delivery', 'Free in Adama, other cities 300 birr.']];
  // The AI names only one fact, and the price in it is for something else.
  assert.equal(run('A small clay pot costs 700 birr.', 'en', goods, ['fact_1']).ok, false); assert.equal(run('A large clay pot costs 700 birr.', 'en', goods, ['fact_1']).ok, true);
  assert.equal(run('Delivery to Adama costs 300 birr.', 'en', goods).ok, false); assert.equal(run('Delivery to Hawassa costs 300 birr.', 'en', goods).ok, true);
});
test('the hours of one day are not the hours of another', () => {
  for (const [lang, text] of [['en', 'On Saturday we are open until 5:30 PM.'], ['en', 'We open at 9 AM on Monday.'], ['am', 'ቅዳሜ እስከ 5:30 PM ክፍት ነን።'], ['om', 'Sanbata hanga 5:30 PM banaa dha.'], ['en', 'We are open Monday to Saturday from 8:30 AM to 5:30 PM.'], ['en', 'On Monday we are open from 5:30 PM to 8:30 AM.']]) assert.equal(run(text, lang, HOURS).ok, false, text);
  for (const [lang, text] of [['en', 'On Saturday we are open from 9 AM to 1 PM.'], ['en', 'We open at 8:30 AM on Monday.'], ['en', 'On Friday we close at 5:30 PM, and on Saturday at 1 PM.'], ['am', 'ቅዳሜ ከ9:00 AM እስከ 1:00 PM ክፍት ነን።'], ['om', 'Sanbata 9:00 AM hanga 1:00 PM banaa dha.'], ['en', 'We are closed on Sunday. On Monday we open at 8:30 AM.']]) assert.equal(run(text, lang, HOURS).ok, true, `${text} ${run(text, lang, HOURS).why}`);
});
test('when plain code can not tell which thing is meant, it leaves the answer to the second AI check', () => {
  // Neither name says the same in the other language, as far as this code knows.
  assert.equal(run('ልዩ ሳህኑ 180 ብር ነው።', 'am', [['Menu', 'Chef platter 180 birr. House special 240 birr.']]).ok, true);
  assert.equal(run('It is 60 birr.', 'en', MENU).ok, true);
});
test('a measure is no price, a price for one night is not for two, and a closed date has no hours', () => {
  assert.equal(run('Bishaan liitira 20 qarshii 20 dha.', 'om', [['Bishaan', 'Bishaan liitira 20 qarshii 120 dha.']]).ok, false); assert.equal(run('Bishaan liitira 20 qarshii 120 dha.', 'om', [['Bishaan', 'Bishaan liitira 20 qarshii 120 dha.']]).ok, true);
  const room = [['Rooms', 'A double room costs 2,100 birr per night.']]; assert.equal(run('ክፍሉ ለሁለት ሌሊት 2,100 ብር ነው።', 'am', room).ok, false); assert.equal(run('Two nights cost 2,100 birr.', 'en', room).ok, false); assert.equal(run('ክፍሉ በአንድ ሌሊት 2,100 ብር ነው።', 'am', room).ok, true);
  const genna = [['Christmas', 'On 7 January 2027 we are closed. We open again on 8 January 2027 at 9 AM.']]; assert.equal(run('On January 7, 2027 we open at 9 AM.', 'en', genna).ok, false); assert.equal(run('On January 8, 2027 we open at 9 AM.', 'en', genna).ok, true);
});
test('a post does not swap prices either', () => {
  assert.equal(checkPost('Burgers for 60 birr today!', listed(MENU), shop), ''); assert.notEqual(checkPost('Burgers for 350 birr. Come and try one!', listed(MENU), shop), '');
});
// 120 made-up shops with 660 right and 480 wrong answers, written by an AI that did not see this code. No person has checked their Amharic and
// Afaan Oromo. Each number in the wrong ones stands in the facts. The last 30 shops were used only after the code was written.
test('answers for 120 shops: swapped prices and hours are stopped, and right answers get through', () => {
  const list = JSON.parse(readFileSync(new URL('../eval/shop-answers.json', import.meta.url))); let held = 0, through = 0; const mine = [];
  for (const o of list) for (const [kind, texts] of [['right', o.right], ['wrong', o.wrong]]) for (const a of texts) {
    const r = run(a, o.lang, o.facts); if (kind === 'wrong') { through += r.ok; continue; } if (r.ok) continue;
    held++; if (/something else|another day|wrong way round/.test(r.why)) mine.push(`${a} (${r.why})`);
  }
  assert.deepEqual(mine, []); assert.ok(held <= 23, `${held} right ones were held`); assert.ok(through <= 77, `${through} wrong ones got through`);
});
