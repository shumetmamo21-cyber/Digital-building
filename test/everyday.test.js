// Every word of an answer that the AI writes itself, in any language but English, has to be one that is known.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { CUSTOMERS, CUSTOMERS2 } from '../eval/customer-answers.js';
import { RIGHT } from '../eval/beside.js';
import { LOOK_ALIKES, LOOK_FACTS } from '../eval/look-alikes.js';
import { strangeWord, strangeWords } from '../src/everyday.js';
import { WORDS } from '../src/everyday-words.js';
import { meanings } from '../src/latin.js';
import { addFact } from '../src/facts.js';
import { RIGHT_FACTS, RIGHT_SENTENCES } from '../eval/right-sentences.js';
import { startApp } from './helpers.js';

test('at least 100 words that look or sound alike are stopped, and the right word beside each goes out', () => {
  assert.ok(LOOK_ALIKES.length >= 120); assert.ok(LOOK_ALIKES.filter((x) => ['am', 'om'].includes(x[0])).length >= 90);
  for (const [lang, right, word, wrong] of LOOK_ALIKES) {
    assert.ok(right.includes(word), right); assert.equal(strangeWord(right, lang, LOOK_FACTS), '', right);
    assert.notEqual(strangeWord(right.replace(word, wrong), lang, LOOK_FACTS), '', `${wrong} for ${word} (${lang})`);
  }
});
const rows = () => {
  const out = []; for (const set of [CUSTOMERS, CUSTOMERS2]) for (const [lang, rs] of set) for (const [t, b, ...a] of rs) for (const x of a) if (x[0] !== '!') out.push([lang, `${t} ${b}`, x]);
  for (const o of JSON.parse(readFileSync(new URL('../eval/shop-answers.json', import.meta.url)))) for (const r of o.right) out.push([o.lang, o.facts.flat().join(' '), r]);
  for (const [lang, facts, q, a] of RIGHT) out.push([lang, `${facts.flat().join(' ')} ${q}`, a]); return out;
};
// In this list the question is often missing, and then so is the name of the town that it asked about. A name that only the question held is not a fault.
const TOWNS = /^(?:[በከለየ]?(?:ፒያሳ|አሰላ|ሐዋሳ|ደሴ|ድሬዳዋ|ሳሪስ|ቦሌ|ጅማ|ጎንደር|ሰበታ|ደብረ|ብርሃን)|Aggaaroo|Jimmaan?|Gimbii|Dambi|Shaashamannee|Dillaa|Walisootti)$/;
test('more than a thousand right sentences in Amharic and Afaan Oromo still go out', () => {
  for (const lang of ['am', 'om']) {
    const mine = rows().filter((r) => r[0] === lang), bad = mine.filter(([, known, a]) => strangeWords(a, lang, known).some((w) => !TOWNS.test(w)));
    assert.ok(mine.length > 500); assert.ok(bad.length <= mine.length * 0.02, `${lang}: ${bad.length} of ${mine.length}: ${bad.map((r) => strangeWords(r[2], lang, r[1])).join(' ')}`);
  }
});
test('right sentences in Spanish, French, Portuguese, German and Arabic still go out', () => { for (const [lang, list] of Object.entries(RIGHT_SENTENCES)) for (const x of list) assert.equal(strangeWord(x, lang, RIGHT_FACTS), '', `${lang}: ${x}`); });
test('a name of the facts may be written in the letters of the answer, and another name may not', () => {
  const f = 'Delivery\nWe deliver to Bole, Jimma and Hawassa. Macchiato 50 birr.'; assert.equal(strangeWord('ወደ ሐዋሳ እና ቦሌ እናደርሳለን። ማኪያቶ 50 ብር ነው።', 'am', f), ''); assert.equal(strangeWord('ወደ ጎንደር እናደርሳለን።', 'am', f), 'ጎንደር');
  assert.equal(strangeWord('Gara Hawaasaa ni geessina. Maakiyaatoon qarshii 50 dha.', 'om', f), ''); assert.equal(strangeWord('Gara Gondar ni geessina.', 'om', f), 'Gondar'); assert.equal(strangeWord('ዋጋው cheap ነው።', 'am', f), 'cheap');
});
test('every list says what its words mean, and English is not looked at', () => { for (const [l, list] of Object.entries(WORDS)) for (const [en, words] of list) assert.ok(/^[A-Za-z]/.test(en) && words.length, `${l}: ${en}`); assert.equal(strangeWord('Qwerty zxcv.', 'en', ''), ''); });
test('"lemetekos" is to iron, and not to come', () => { assert.match(meanings('shemiz lemetekos sint new'), /to iron/); assert.doesNotMatch(meanings('lemetekos'), /come/); assert.match(meanings('limta'), /come/); });
test('an answer with a word that nobody knows is stopped, and the second try hears which word it was', async (t) => {
  const asked = [], says = ['Dukkanni keenya Dilbata cufaa dha.', 'Dukkaanni keenya Dilbata cufaa dha.'], s = await startApp({ ai: { name: 'fake', check: async () => ({ data: { supported: true, reason: '' }, cost: 1 }), answer: async (x) => { asked.push(x.again); return { data: { kind: 'answer', language: 'om', fact_ids: [id], missing: '', answer: says[Math.min(asked.length, 2) - 1] }, cost: 1 }; } } }); t.after(s.stop);
  const o = await s.owner(), one = o.shop(); addFact(s.db, one, 'Sunday', 'The shop is closed on Sunday.', s.clock.t); const id = `fact_${s.db.get("SELECT id FROM facts WHERE topic='Sunday'").id}`;
  const r = (await s.widget(one, 'ask', { question: 'Dilbata banaadhaa?' })).data; assert.equal(asked.length, 2, JSON.stringify(r)); assert.match(asked[1].why, /"Dukkanni" is not known/); assert.match(r.answer, /Dukkaanni/);
});
