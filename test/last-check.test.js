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

// ---- The second look
test('danger in more words, and a word inside another word is no illness', async () => {
  const { aboutHealth } = await import('../src/health.js');
  for (const q of ['ራሴን ለማጥፋት እያሰብኩ ነው', 'መሞት ፈልጌያለሁ', 'ራሴን አጠፋለሁ', 'ልጄ ክኒን ዋጠ', 'ልጄ ባትሪ ውጧል', 'ልጄ ነዳጅ ጠጣ']) assert.equal(inDanger(q), 'am', q);
  for (const q of ["du'uun fedha", 'jiraachuu hin fedhu', 'of fannisuu barbaada', "mucaan koo boba'aa dhuge"]) assert.equal(inDanger(q), 'om', q);
  for (const q of ['ሳልመጣ ማዘዝ እችላለሁ ወይስ መምጣት አለብኝ?', 'ሳልከፍል ይላካል ወይስ መክፈል አለብኝ?', 'ራሴን መጥቼ መውሰድ አለብኝ?', 'ነዳጅ ትሸጣላችሁ?', "boba'aa qabduu?"]) assert.ok(!aboutHealth(q) && !inDanger(q), q);
  assert.ok(aboutHealth('ሳል ይዞኛል ምን ልውሰድ?'));
});

test('a number of nights is no time of day', () => {
  for (const [s, l] of [['7 ሌሊት እና ከዚያ በላይ ካረፉ 10% ቅናሽ አለ።', 'am'], ['ቢያንስ 2 ሌሊት ይቆዩ።', 'am'], ['Halkan 7 fi isaa ol yoo turtan 10% ni hirʼata.', 'om']]) assert.equal(bothClocks(s, l), s);
});

test('Amharic in Latin letters gets Amharic, and a brand name or "ok thanks" keeps the language of the talk', async (t) => {
  const { guessLang } = await import('../src/lang.js'); assert.equal(guessLang('selam delivery sint new'), 'am'); assert.equal(guessLang('delivery alachihu'), 'am'); assert.equal(guessLang('is this new?'), 'en');
  const { scriptedAi, startApp } = await import('./helpers.js'); let say = null; const ai = scriptedAi(() => say), s = await startApp({ ai }); t.after(s.stop); const o = await s.owner();
  say = { kind: 'unknown', fact_ids: [], answer: '', missing: '', language: 'am' }; const a = await s.widget(o.shop(), 'ask', { question: 'selam delivery sint new', lang: 'en' }); assert.equal(a.data.lang, 'am'); assert.equal(a.data.ways.lang, 'am');
  say = { ...say, kind: 'thanks', language: 'en' }; const b = await s.widget(o.shop(), 'ask', { chat: a.data.chat, question: 'ok thanks', lang: 'am' }); assert.equal(b.data.lang, 'am'); say = { ...say, kind: 'unknown' }; assert.equal((await s.widget(o.shop(), 'ask', { chat: a.data.chat, question: 'Samsung A15', lang: 'am' })).data.lang, 'am'); assert.equal((await s.widget(o.shop(), 'ask', { chat: a.data.chat, question: 'Do you have the big one in blue?', lang: 'am' })).data.lang, 'en');
});

test('an English phone in Ethiopia: one press turns the box to Amharic, on the next visit too', async (t) => {
  const x = await shop(t), { o } = x; await two(x); await x.on('order'); const p = await openOrders(x.s, o.shop()); t.after(() => p.window.close()); await p.until(() => p.$('.tongue'), 'the two languages'); assert.deepEqual(p.$$('.tongue button').map((b) => b.textContent), ['አማርኛ', 'Afaan Oromoo']);
  p.click(p.$('.tongue button')); await p.until(() => p.$('.root').lang === 'am', 'Amharic'); assert.ok(!p.$('.tongue')); assert.equal(p.$('.acts button').textContent, ow('am').order); assert.equal(p.$('#hello').lastElementChild.textContent, STRINGS.am.welcome); assert.equal(p.$('.fab').textContent, STRINGS.am.open);
  assert.equal(JSON.parse(p.stored()).lang, 'am'); const again = await openOrders(x.s, o.shop(), { store: p.stored() }); t.after(() => again.window.close()); assert.equal(again.$('.root').lang, 'am'); assert.ok(!again.$('.tongue'));
  const b = await x.s.browser(); assert.ok(b); x.db.run("UPDATE shops SET timezone='Europe/Berlin' WHERE id=?", o.shopId); assert.equal((await x.s.widget(o.shop(), 'config?lang=en')).data.tongues, undefined);
});

test('Telegram: language buttons, ways to say stop, a typed time, a number in a sentence, a voice message', async (t) => {
  const x = await bot(t), { db } = x, A = ow('am'); await two(x); await x.on('order', 'visit'); const [hi] = await x.write(5, '/start'); assert.ok(hi.reply_markup.keyboard.flat().some((k) => k.text === 'አማርኛ')); const [am] = await x.write(5, 'አማርኛ'); assert.ok(am.text.includes(STRINGS.am.ai)); assert.equal(am.reply_markup.keyboard[0][0].text, A.order);
  await x.write(5, A.order); await x.press(5, `c:add:${x.kind('Coffee').id}`); let [m] = await x.press(5, 'c:go'); assert.equal(m.text, A.askName); [m] = await x.write(5, 'ዋጋው ስንት ነው'); assert.ok(m.text.startsWith(A.finish), 'a question is no name'); [m] = await x.write(5, 'ሳራ'); [m] = await x.write(5, undefined, { voice: { file_id: 'v' } }); assert.equal(m.text, A.askPhone);
  [m] = await x.write(5, 'ስልኬ 0911 23 45 67 ነው'); assert.ok(m.text.startsWith(A.place)); [m] = await x.write(5, 'ይቅር'); assert.equal(m.text, A.stopped); assert.equal(db.get('SELECT count(*) n FROM carts').n, 0);
  await x.write(5, A.visit); for (let i = 0; i < 3; i++) { const c = JSON.parse(db.get('SELECT data FROM carts').data), step = db.get('SELECT step FROM carts').step; if (step === 'time') break; await x.press(5, step === 'what' ? 'c:what:0' : `c:day:${new Date(x.s.clock.t + 3 * 86400000).toISOString().slice(0, 10)}`); assert.ok(c); }
  const n = db.get('SELECT count(*) n FROM questions').n; [m] = await x.write(5, 'ጠዋት 4 ሰዓት'); assert.ok(m.text.startsWith(A.press)); assert.equal(db.get('SELECT count(*) n FROM questions').n, n);
});

test('the chat box says thanks only for what was saved, and each message has its own language', async (t) => {
  const x = await shop(t), { s, o, db } = x, p = await openOrders(s, o.shop()); t.after(() => p.window.close()); await p.say('How much is delivery?'); const real = p.window.fetch; p.window.fetch = () => Promise.reject(new Error('no net')); p.click(p.$$('.rate button')[1]);
  await p.until(() => p.$('.rate .err'), 'words that it failed'); assert.equal(p.$('.rate .err').textContent, STRINGS.en.error); assert.equal(db.get("SELECT count(*) n FROM messages WHERE helpful IS NOT NULL").n, 0); p.window.fetch = real; p.click(p.$$('.rate button')[1]); await p.until(() => /told the shop/.test(p.$('.rate').textContent), 'thanks'); assert.equal(db.get("SELECT count(*) n FROM messages WHERE helpful=0").n, 1);
  const chat = JSON.parse(p.stored()).chat; db.run("INSERT INTO messages(chat_id,role,body,status,created_at) VALUES((SELECT max(id) FROM chats),'owner','ነገ እንልካለን።','owner',?)", s.clock.t); const h = await s.widget(o.shop(), 'history', { chat }); assert.equal(h.data.messages.at(-1).lang, 'am'); assert.equal(h.data.messages[0].lang, 'en');
  // Somebody asks while the older messages are still on their way: nothing stands there twice.
  const slow = await openOrders(s, o.shop(), { store: p.stored() }); t.after(() => slow.window.close()); const f = slow.window.fetch; let let1; const gate = new Promise((r) => { let1 = r; }); slow.window.fetch = async (u, q) => { if (String(u).includes('/history')) await gate; return f(u, q); };
  slow.click(slow.$('.fab')); slow.$('#q').value = 'Do you sell kites?'; slow.submit(slow.$('form.form')); await new Promise((r) => setTimeout(r, 60)); let1(); await slow.until(() => slow.$$('.m.me').length >= 2 && !slow.$('.dots'), 'the answer'); assert.equal(slow.$$('.m.me').filter((m) => /kites/.test(m.textContent)).length, 1); assert.match(slow.$$('.m.me').at(-1).textContent, /kites/);
});
