// What five people found when they used the whole app once more: a customer writing Amharic and one writing Afaan Oromo, a person with a
// screen reader, a new shop owner, and the owner of the app on Admin.
import test from 'node:test';
import assert from 'node:assert/strict';
import { bot, keys, shop, two } from './shop.js';
import { openOrders } from './page.js';
import { inDanger } from '../src/health.js';
import { cleanPhone } from '../src/orders.js';
import { bothClocks, oneClock } from '../src/clock.js';
import { fill, ow } from '../src/order-words.js';
import { STRINGS } from '../src/lang.js';

test('somebody in danger reads where to find help, in the words people really use', () => {
  for (const q of ['ልጄ ኪኒን ዋጠ', 'መሞት ነው የምፈልገው', 'ራሴን ልገድል ነው', 'ራሴን መጉዳት እፈልጋለሁ', 'መኖር አልፈልግም', 'ህይወቴን ማጥፋት እፈልጋለሁ', 'ልጄ መርዝ ጠጣ', 'ልጄ በረኪና ጠጣች', 'ልጄ ባትሪ ዋጠች']) assert.equal(inDanger(q), 'am', q);
  for (const q of ['Of ajjeesuun barbaada', 'Of ajjeesuuf jira', "du'uu barbaada", 'jiraachuu hin barbaadu', 'mucaan koo baatirii liqimsite', 'summii dhugeera']) assert.equal(inDanger(q), 'om', q);
  assert.equal(inDanger('my child swallowed a pill'), 'en');
  for (const q of ['መኖር', 'ራሴን ማስዋብ እፈልጋለሁ', 'ሳንቲም አላችሁ?', 'ባትሪ አለ?', 'ለልጄ መጫወቻ', 'በረኪና ስንት ነው?', 'barakiinaa qabdu?', 'baatirii meeqa?', 'መጠጣት እንችላለን?', 'Do you have pill boxes?', 'I want to diet', 'ኪኒን መያዣ አለ?', 'የሚጠጣ ምን አላችሁ?']) assert.ok(!inDanger(q), q);
});

test('an Ethiopian phone number with a missing digit is seen, and numbers of other countries are left alone', () => {
  const zone = 'Africa/Addis_Ababa';
  for (const p of ['0911 23 45 67', '0711234567', '+251 911 23 45 67', '251911234567', '00251911234567', '+49 151 1234567', '011 551 2345']) assert.ok(cleanPhone(p, zone), p);
  for (const p of ['0911 23 45 6', '0911 23 45 678', '+251 911 23 45 6', '07112345']) assert.equal(cleanPhone(p, zone), '', p);
  assert.ok(cleanPhone('09 123 4567', 'Pacific/Auckland')); assert.equal(cleanPhone('+251 911 23 45 6', 'Europe/Berlin'), '');
});

test('an Oromo ending stays at its time, in front of the second clock', () => {
  const s = bothClocks('Ganama 8:30 AMtti banna, galgala 7:30 PM-tti cufna.', 'om'); assert.equal(s, '8:30 AMtti (ganama 2:30) banna, 7:30 PMtti (galgala 1:30) cufna.'); assert.equal(oneClock(s), '8:30 AMtti banna, 7:30 PMtti cufna.');
});

test('a day or a stay is called a question and no order, in Amharic and Afaan Oromo', async (t) => {
  const x = await shop(t); await x.on('visit'); const day = '2099-01-01';
  for (const lang of ['am', 'om']) {
    const W = ow(lang, 'visit'), no = lang === 'am' ? /ትዕዛዝ/ : /ajaj/i; for (const k of ['notice', 'keep', 'send', 'sent', 'number', 'tookBack', 'saidConfirmed', 'saidDone', 'saidCancelled', 'saidNew', 'finish']) { assert.ok(!no.test(W[k]), `${lang} ${k}`); assert.equal(W[k].includes('{1}'), ow(lang)[k].includes('{1}'), k); }
    const next = new Date(x.s.clock.t + 2 * 86400000).toISOString().slice(0, 10), r = await x.order({ kind: 'visit', lang, day: next, time: '10:00', people: 2, phone: '0911234567' }); assert.equal(r.status, 200, day); assert.ok(r.data.message.body.includes(fill(W.sent, r.data.requests[0].number.match(/\d+/)[0]))); assert.ok(!no.test(r.data.message.body));
  }
  const bad = await x.order({ kind: 'visit', lang: 'en', day: new Date(x.s.clock.t + 2 * 86400000).toISOString().slice(0, 10), time: '10:00', people: 500 }); assert.equal(bad.data.field, 'people', 'the box shows which number is wrong');
});

test('Telegram on an English phone answers an Amharic writer in Amharic, ordering too, and a second Stop reaches nobody', async (t) => {
  const x = await bot(t), { db } = x; await two(x); await x.on('order'); const A = ow('am');
  await x.write(5, 'ሰላም፣ ዋጋው ስንት ነው?'); const [first] = await x.write(5, A.order); assert.match(first.text, new RegExp(A.tap)); const n = db.get('SELECT count(*) n FROM questions').n;
  assert.equal((await x.write(5, A.stop))[0].text, A.stopped); assert.equal((await x.write(5, A.stop))[0].text, A.stopped); assert.equal((await x.write(5, '/stop'))[0].text, A.stopped); assert.equal(db.get('SELECT count(*) n FROM questions').n, n, 'the shop gets no "Stop"');
  // Everything sold out: no list that holds nothing but Stop.
  db.run('UPDATE kinds SET stock=0'); const [none] = await x.write(5, '/order'); assert.equal(none.text, A.shut); assert.ok(!none.reply_markup?.inline_keyboard);
  await x.on('visit'); const [m] = await x.write(6, ow('am').visit, { lang: 'am' }); assert.ok(keys(m).some((k) => k.startsWith('c:day:'))); assert.match(m.reply_markup.inline_keyboard[0][0].text, /^(?:እሁድ|ሰኞ|ማክሰኞ|ረቡዕ|ሐሙስ|ዓርብ|ቅዳሜ) .+ \(\d+\/\d+\)$/);
});

test('the chat box turns to the language somebody writes, and stays that way on the next visit', async (t) => {
  const x = await shop(t), { s, o } = x; await two(x); await x.on('order'); const p = await openOrders(s, o.shop()); t.after(() => p.window.close());
  await p.until(() => p.$('.acts button')); assert.equal(p.$('.acts button').textContent, ow('en').order); assert.equal(p.$('.log').getAttribute('aria-live') === 'off' || p.$('.log').getAttribute('aria-live') === 'polite', true);
  p.$('#q').value = 'ሰላም፣ ዋጋው ስንት ነው?'; p.$('.form').dispatchEvent(new p.window.Event('submit', { bubbles: true, cancelable: true })); await p.until(() => p.$('.root').lang === 'am', 'the turn to Amharic');
  assert.equal(p.$('.acts button').textContent, ow('am').order); assert.equal(p.$('#q').placeholder, STRINGS.am.placeholder); const last = p.$$('.m').at(-1); assert.equal(last.lang, 'am'); assert.equal(last.querySelector('.sr').textContent, `${STRINGS.am.bot}: `, 'a screen reader hears who speaks');
  p.click(p.$('.acts button')); await p.until(() => p.$('.pan h2')); assert.equal(p.$('.pan h2').textContent, ow('am').pick);
  // The order goes in, and the place for reading jumps to the words that say so. Taking it back says what happened, also when it fails.
  p.click(p.$$('.step button')[1]); p.press(ow('am').next); p.type('name', 'ሳራ'); p.type('phone', '0911 23 45 6'); p.type('place', 'ቦሌ'); p.press(ow('am').send);
  await p.until(() => p.$('#f-phone').getAttribute('aria-invalid') === 'true', 'the number with a missing digit'); assert.ok(p.$('#f-phone').getAttribute('aria-describedby').split(' ').some((i) => p.$(`#${i}`)?.textContent === ow('am').badPhone));
  p.type('phone', '0911 23 45 67'); p.press(ow('am').send); await p.until(() => p.$('.m.order'), 'the order'); assert.equal(p.root.activeElement, p.$('.m.order'));
  p.press(ow('am').mine); const back = await p.until(() => p.$('.req button'), 'their orders'); assert.match(back.getAttribute('aria-label'), /101/); const real = p.window.fetch; p.window.fetch = () => Promise.reject(new Error('no net')); p.click(back);
  await p.until(() => p.$('.pan [role=alert]').textContent === STRINGS.am.error, 'words that it failed'); assert.ok(!back.disabled, 'it can be pressed again'); p.window.fetch = real; p.click(back); await p.until(() => /101.*ተሰርዟል/.test(p.$('.pan [role=alert]').textContent), 'words that it is cancelled');
  // One language that the owner picked stays.
  s.db.run("UPDATE shops SET language='en' WHERE id=?", o.shopId); const r = await s.widget(o.shop(), 'ask', { question: 'ዋጋው ስንት ነው?', lang: 'en' }); assert.equal(r.data.ways, undefined);
});

test('after words about danger the chat asks for no email address', async (t) => {
  const x = await shop(t), r = await x.s.widget(x.o.shop(), 'ask', { question: 'ራሴን ልገድል ነው', lang: 'am' }); assert.equal(r.data.answer, STRINGS.am.danger); assert.equal(r.data.canEmail, false);
});

test('a new shop owner: what they typed stays, and each page tells the truth', async (t) => {
  const x = await shop(t), { s, o, db } = x, last = () => db.get('SELECT * FROM questions ORDER BY id DESC').id;
  s.app.config.supportEmail = 'help@melsi.example';
  // Paying without a card stands on both pages about prices.
  for (const page of [await o.get('/pricing'), await o.get('/app/billing')]) assert.match(page.html, /You can pay another way\. Write to <a href="mailto:help@melsi\.example">/);
  // A page on Facebook is no website of their own.
  const fb = await o.post(o.at('/settings'), { name: 'Pots', domains: 'facebook.com', timezone: 'UTC', language: 'auto', color: '#0b5f49', chat_on: 'yes' }); assert.equal(fb.status, 422); assert.match(fb.html, /<title>Error: /); assert.match(fb.html, /many people share/);
  // A reply that can't be saved is not lost.
  await s.widget(o.shop(), 'ask', { question: 'Do you sell kites in the big size?', lang: 'en' }); for (let i = 0; i < 150; i++) db.run('INSERT INTO facts(shop_id,topic,body,created_at,updated_at) VALUES(?,?,?,1,1)', o.shopId, `T${i}`, 'x'); const q = last(), r = await o.post(o.at(`/questions/${q}`), { reply: `Yes. ${'We do. '.repeat(170)}`, topic: 'Kites', learn: 'yes' });
  assert.equal(r.status, 422); assert.match(r.html, /We do\. We do\./); const bare = await o.post(o.at(`/questions/${q}`), { reply: ' ', topic: 'Kites' }); assert.equal(bare.status, 422); assert.match(bare.html, /Please write a reply first/); assert.match(bare.html, /value="Kites"/);
  // A question that waits because the month is used up says nothing about the facts, so it is not saved as one without asking.
  for (const reason of ['allowance', 'ai_down', 'day']) { db.run("INSERT INTO questions(shop_id,body,norm,reason,created_at) VALUES(?,?,?,?,?)", o.shopId, `Q ${reason}`, reason, reason, s.clock.t); const html = (await o.get(o.at('/questions'))).html, at = html.indexOf(`Q ${reason}</h3>`); assert.ok(!/name="learn" value="yes" checked/.test(html.slice(at, html.indexOf('</li>', at))), reason); }
  assert.match((await o.get(o.at('/questions'))).html, /data-confirm="Remove this question\?/);
  // A chat that is off: its link and its poster lead nowhere, and the pages for sharing say so.
  db.run('UPDATE shops SET chat_on=0 WHERE id=?', o.shopId); for (const p of ['/install', '/poster', '/start?at=share']) assert.match((await o.get(o.at(p))).html, /Your chat is switched off/, p);
});

test('two facts that disagree, one of them from a product: the other product can be opened, not deleted', async (t) => {
  const x = await shop(t), { o, db } = x; await x.add({ name: 'Coffee', unit: 'kg', kprice: '800' }); await o.post(o.at('/facts'), { topic: 'Coffee', body: 'Coffee costs 700 birr for one kg.' });
  const html = (await o.get(o.at('/facts'))).html; assert.match(html, /disagree/); assert.match(html, /Open the other one in Products/); assert.ok(db.get("SELECT 1 FROM facts WHERE kind_id IS NOT NULL"));
});

test('a password that was forgotten before the address was confirmed', async (t) => {
  const { startApp } = await import('./helpers.js'), s = await startApp(); t.after(s.stop); await s.app.auth.signUp('new@example.com', 'a first long one 1'); const mails = () => s.db.all("SELECT * FROM outbox WHERE to_addr='new@example.com' ORDER BY id"), n = mails().length;
  s.app.auth.forgot('new@example.com'); assert.equal(mails().length, n + 1); assert.match(mails().at(-1).body, /never confirmed[\s\S]*\/signup/); assert.ok(!mails().at(-1).body.includes('/reset?')); s.app.auth.forgot('nobody@example.com'); assert.equal(s.db.get('SELECT count(*) n FROM outbox').n, n + 1);
});
