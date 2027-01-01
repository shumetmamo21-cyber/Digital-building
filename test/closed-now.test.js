// A shop that is closed today, and a wish that looked like a danger.
import test from 'node:test';
import assert from 'node:assert/strict';
import { shop } from './shop.js';
import { dangerIn } from '../src/danger.js';
import { openWhileClosed } from '../src/closed-now.js';

test('usual hours are no answer to "are you open today?" when the shop is closed today', () => {
  const away = { from: '2026-12-21', to: '2026-12-23' }, no = (q, a, day = '2026-12-22') => openWhileClosed(q, a, away, day);
  for (const [q, a] of [['Are you open today?', 'We are open from 9 AM to 6 PM.'], ['Can I come now?', 'Yes, 9 AM to 6 PM.'], ['ዛሬ ክፍት ናችሁ?', 'ከጠዋቱ 3 ሰዓት እስከ ማታ 12 ሰዓት ክፍት ነን።'], ["Har'a banaadhaa?", 'Eeyyee, banaadha.'], ['¿Están abiertos hoy?', 'Sí, estamos abiertos.'], ['Êtes-vous ouverts aujourd’hui ? maintenant', 'Oui, nous sommes ouverts.'], ['هل أنتم مفتوحون اليوم؟', 'نعم، نحن مفتوحون اليوم من 9 AM إلى 6 PM.']]) assert.match(no(q, a), /closed today/, q);
  // What is right goes through: it says closed, it is about another day, about something else, or the shop is open again.
  assert.equal(no('Are you open today?', 'No, we are closed until December 23.'), ''); assert.equal(no('ዛሬ ክፍት ናችሁ?', 'አይ፣ ዛሬ ዝግ ነን።'), ''); assert.equal(no('What are your opening hours?', 'We are open from 9 AM to 6 PM.'), ''); assert.equal(no('Are you open tomorrow or today?', 'We are open from 9 AM to 6 PM.'), '');
  assert.equal(no('How much is shiro today?', 'Shiro costs 120 birr.'), ''); assert.equal(no('Are you open today?', 'Yes, we are open.', '2026-12-24'), ''); assert.equal(openWhileClosed('Are you open today?', 'Yes, we are open.', null, '2026-12-22'), '');
});
test('the AI gives the usual hours on a closed day: it is told once, and then the owner gets the question', async (t) => {
  let say = 'We are open from 9 AM to 6 PM.'; const heard = [];
  const ai = { name: 'scripted', answer: async (i) => { const f = i.facts.find((y) => y.topic === 'Opening hours'); heard.push(i.again?.why || ''); return { data: { kind: 'answer', about: 'hours', yes: '', fact_ids: [`fact_${f.id}`], answer: say, missing: '', language: 'en' }, cost: 1 }; }, check: async () => ({ data: { supported: true, reason: 'ok' }, cost: 1 }) };
  const { s, o } = await shop(t, { app: { ai } }), ask = async (question) => (await s.widget(o.shop(), 'ask', { question, lang: 'en' })).data; s.db.run('DELETE FROM facts'); await o.post(o.at('/facts'), { topic: 'Opening hours', body: 'We are open from 9 AM to 6 PM every day.' });
  assert.equal((await ask('Are you open today?')).status, 'answered'); const day = s.app.holidays.today(o.shop()); s.app.holidays.set(o.shop(), { from: day, to: day }); heard.length = 0;
  assert.equal((await ask('Are you open today?')).status, 'passed'); assert.equal(heard.length, 2); assert.match(heard[1], /closed today/); assert.equal((await ask('What are your usual opening hours?')).status, 'answered');
  s.app.holidays.over(o.shop()); assert.equal((await ask('Are you open today?')).status, 'answered'); void say; say = '';
});
test('"no hot pepper in it, please" is a wish and no danger, and a hurt eye still is one', () => {
  for (const q of ['በርበሬ አይኑርበት', 'በርበሬ አይኑርበት እባክዎ', 'ሚጥሚጣ አይኑረው', 'berbere ayinurbet', 'berbere aynurew']) assert.equal(dangerIn(q), null, q);
  for (const q of ['በርበሬ አይኑ ውስጥ ገባ', 'ልጄ አይኑ ተቃጠለ', 'ሕፃኑ አይኑን በረኪና ነካው', 'berbere aynu wust geba']) assert.equal(dangerIn(q)?.kind, 'ill', q);
});
