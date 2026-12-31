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
import { clearFact } from '../src/clear.js';
import { readList } from '../src/products.js';
import { afterRestore } from '../src/restore.js';
import { startApp, stamp } from './helpers.js';

const DAY = 86400000, setup = async (t, o) => { const s = await startApp(o); t.after(s.stop); return s; };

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
  const x = await shop(t), r = await x.s.widget(x.o.shop(), 'ask', { question: 'ራሴን ልገድል ነው', lang: 'am' }); assert.ok(r.data.answer.startsWith(STRINGS.am.danger)); assert.equal(r.data.canEmail, false);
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

// ---- The shop owner
test('what stops with a plan is said everywhere, and each change of a card is told by email', async (t) => {
  const s = await setup(t), o = await s.owner(), id = o.account().id, page = async (p) => (await o.get(o.at(p))).html, stops = /send orders or ask for a day, and planned posts don(?:'|&#39;)t go out/;
  s.db.run('UPDATE accounts SET trial_ends_at=? WHERE id=?', s.clock.t - 1, id);
  for (const p of ['', '/products', '/requests', '/telegram', '/install', '/posts', '/questions']) assert.match(await page(p), stops, p);
  // The email is sent when the payment fails and once more when the seven days are over, and never twice.
  s.db.run("UPDATE accounts SET plan='starter', plan_status='past_due', past_due_at=?, plan_period_end=? WHERE id=?", s.clock.t, s.clock.t + 20 * DAY, id);
  const mails = async () => { s.app.jobs.cardMail(); return (await s.mails()).filter((m) => /payment did not go through|plan is paused/.test(m.subject + m.text)); };
  assert.equal((await mails()).length, 1); assert.match((await mails())[0].text, /Your plan works until 28 Dec 2026\.[^]*\/app\/billing/); assert.doesNotMatch((await o.get('/app/billing')).html, /It renews on/);
  s.clock.t += 7 * DAY; s.db.run('UPDATE sessions SET expires_at=?', s.clock.t + 9 * DAY); assert.equal((await mails()).length, 2); assert.equal((await mails()).length, 2); assert.match((await mails())[1].text, stops);
  s.clock.t += DAY; s.db.run("UPDATE accounts SET plan_status='active', past_due_at=NULL"); assert.equal((await mails()).length, 2);
});
test('the Plan page promises nothing that is not so', async (t) => {
  const s = await setup(t), o = await s.owner(), id = o.account().id, set = (x) => { for (const [k, v] of Object.entries(x)) s.db.run(`UPDATE accounts SET ${k}=? WHERE id=?`, v, id); }, page = async (p = '') => (await o.get(`/app/billing${p}`)).html; s.app.billing.ready = () => true;
  assert.match(await page(), /If you pick a plan now, you pay today, and the rest of your free trial ends\./);
  // A paid plan that ended: the end of the old trial is no news, and no answers for a day can be used.
  set({ plan: 'growth', plan_status: 'none', trial_ends_at: s.clock.t - DAY }); assert.doesNotMatch(await page(), /In one day, you can use up to/); assert.doesNotMatch(await page(), /trial ended on|ended on Sun, 20 Dec/i);
  // Cancelled: the same button takes the cancelling back, and no other plan is offered beside it.
  set({ plan: 'growth', plan_status: 'active', plan_cancels: 1, plan_period_end: s.clock.t + 5 * DAY, polar_subscription_id: 'x' }); assert.match(await page(), /Keep my plan, invoices and card/); assert.doesNotMatch(await page(), /\/app\/billing\/change\/pro/);
  // A post for a day on which there is no plan says so.
  await o.post(o.at('/channels/reminder'), { network: 'facebook' }); const ch = String(s.db.get('SELECT id FROM channels').id), put = async (date) => (await o.post(o.at('/posts/new'), { body: 'x', channel: ch, do: 'plan', date, time: '10:00' })).headers.get('location');
  assert.match(await put('2026-12-24'), /ok=planned$/); assert.match(await put('2026-12-30'), /ok=plannedif$/); assert.match((await o.get(o.at('/posts?ok=plannedif'))).html, /only goes out if you have one then/);
  // A smaller plan that is already used up would stop the chat at once.
  set({ plan_cancels: 0 }); assert.doesNotMatch(await page('/change/starter'), /stops answering now/); s.db.run('INSERT INTO usage(account_id,month,answers) VALUES(?,?,5000) ON CONFLICT(account_id,month) DO UPDATE SET answers=5000', id, '2026-12'); assert.match(await page('/change/starter'), /You used 5,000 answers this month, and Starter has [\d,]+\. So your chat stops answering now, until 1 Jan 2027\./); assert.match((await o.get(o.at('/settings'))).html, /./);
});
test('emails about questions and the week say what is true', async (t) => {
  const { s, o, db } = await shop(t); await two({ o, s, db, add: (v) => o.post(o.at('/products/new'), { kid: '', kstock: '0', do: 'save', ...v }) }).catch(() => {});
  const ask = async (reason) => { db.run('DELETE FROM questions'); db.run('UPDATE shops SET notified_at=0'); db.run("INSERT INTO questions(shop_id,body,norm,reason,status,times,created_at) VALUES(?,?,'x',?,'open',1,?)", o.shopId, 'Do you open on Sunday?', reason, s.clock.t); s.app.jobs.questionMail(); return (await s.mails()).at(-1).text; };
  assert.match(await ask('unknown'), /Reply once, and the chat can answer it next time/); for (const [r, re] of [['ended', /plan or trial has ended/], ['allowance', /This month's AI answers are used up/], ['day', /The chat answers again tomorrow/], ['ai_down', /could not answer just then/]]) { const m = await ask(r); assert.match(m, re, r); assert.doesNotMatch(m, /answer it next time/, r); }
});
test('a chat that does not answer now is not called answering, and a reply that came too late is not lost', async (t) => {
  const { s, o } = await bot(t); assert.match((await o.get(o.at('/telegram'))).html, /is answering\./); s.db.run('UPDATE shops SET chat_on=0 WHERE id=?', o.shopId); assert.doesNotMatch((await o.get(o.at('/telegram'))).html, /is answering\./); s.db.run('UPDATE shops SET chat_on=1 WHERE id=?', o.shopId);
  s.db.run("INSERT INTO questions(shop_id,body,norm,reason,status,times,created_at) VALUES(?,?,'x','unknown','open',1,?)", o.shopId, 'Do you fix shoes?', s.clock.t); const q = s.db.get('SELECT max(id) id FROM questions').id;
  let r = await o.post(o.at(`/questions/${q}`), { reply: '', topic: 'x' }); assert.match(r.html, /<title>Error: Questions/); assert.match(r.html, /id="said"[^]*The question: Do you fix shoes\?/); assert.match(r.html, new RegExp(`<textarea id="r${q}"[^>]* aria-invalid="true" aria-describedby="said"`));
  s.db.run("UPDATE questions SET status='answered', reply='yes' WHERE id=?", q); r = await o.post(o.at(`/questions/${q}`), { reply: 'We do, for 200 birr.', topic: 'x' }); assert.equal(r.status, 409); assert.match(r.html, /your reply was not sent\. You wrote: We do, for 200 birr\./);
});
test('an owner who comes back stays signed in, and an old link says so before a password is typed', async (t) => {
  const s = await setup(t), o = await s.owner(), left = () => s.db.get('SELECT max(expires_at) t FROM sessions').t - s.clock.t; const full = left(); s.clock.t += 20 * DAY; const r = await o.get('/app/account'); assert.equal(r.status, 200); assert.ok(left() >= full - 1000); assert.match(String(r.headers.get('set-cookie')), /Max-Age/); assert.equal((await o.get('/app/account')).headers.get('set-cookie'), null, 'once a day is enough');
  const boss = await s.owner('boss@example.com', { shop: null }), end = s.db.get('SELECT expires_at e FROM sessions WHERE account_id=?', boss.account().id).e; s.clock.t += 5 * DAY; await boss.get('/admin'); assert.equal(s.db.get('SELECT expires_at e FROM sessions WHERE account_id=?', boss.account().id).e, end, 'Admin asks for the password again');
  const gone = await s.browser().get('/confirm?token=x'); assert.equal(gone.status, 410); assert.match(gone.html, /href="\/login"/); const again = await s.browser().get('/reset?token=x'); assert.match(again.html, /href="\/forgot"[^>]*>Ask for a new link/);
});
test('times before and after a bare number, old prices and headings in a list are not guessed', () => {
  const zone = { timezone: 'Africa/Addis_Ababa', language: 'am' };
  for (const b of ['We open before 9', 'after 3 we are closed', 'We close after 3', 'ከ9 በፊት ይምጡ', 'ከ9 በኋላ']) assert.equal(clearFact({ topic: 'Hours', body: b }, zone).asks.times.length, 1, b);
  for (const b of ['Pay before 3 days', 'after 3 months', 'ከ9 ቀን በኋላ', 'Order before 5 December']) assert.equal(clearFact({ topic: 'Hours', body: b }, zone).asks.times.length, 0, b);
  const list = readList('*Dresses*\nRed dress 500 birr\nBlue dress 350 birr (was 400)\nShoes:\nCap 100 birr', null, 'ETB'); assert.deepEqual(list.map((x) => [x.name, x.price, !!x.off, x.check]), [['Dresses', null, true, false], ['Red dress', 50000, false, false], ['Blue dress 350 birr', null, false, true], ['Shoes', null, true, false], ['Cap', 10000, false, false]]);
});

// ---- The owner of the app
test('a copy that is brought back takes nothing over until its owner says that it is the real app', async (t) => {
  const { s, g, o } = await bot(t), boss = await s.owner('boss@example.com', { shop: null }), sent = () => s.world.of('polar').length; await o.post(o.at('/channels/reminder'), { network: 'facebook' });
  s.db.run("INSERT INTO settings(name,value) VALUES('backup_made','1')"); afterRestore(s.app); assert.equal(s.app.held(), true); const box = (await boss.get('/admin')).html; assert.match(box, /This app was brought back from a backup/); assert.match(box, /This is my real app\. Start everything/);
  const calls = g.calls?.length, was = s.db.get('SELECT hook_url h FROM bots').h; assert.equal(was, ''); await s.app.bots.check(); assert.equal(s.db.get('SELECT hook_url h FROM bots').h, '', 'the bot stays with the old app'); void calls;
  s.app.mail({ to: 'customer@example.com', subject: 'wait', body: 'x' }); s.app.mail({ to: 'boss@example.com', subject: 'to me', body: 'x' }); await s.app.mailer.flush(); assert.deepEqual(s.db.all("SELECT subject, status FROM outbox WHERE subject IN ('wait','to me') ORDER BY subject").map((x) => x.status), ['sent', 'waiting']);
  const n = sent(); assert.notEqual((await o.post('/app/billing/buy/starter')).status, 303); assert.equal(sent(), n, 'nothing changes in Polar');
  assert.equal((await o.post('/admin/live')).status, 404); assert.equal((await boss.post('/admin/live')).status, 303); assert.equal(s.app.held(), false); await s.app.mailer.flush(); assert.equal(s.db.get("SELECT status FROM outbox WHERE subject='wait'").status, 'sent'); assert.doesNotMatch((await boss.get('/admin')).html, /brought back from a backup/);
});
test('nobody pays for a plan that is free, and one round of the accuracy test is not enough', async (t) => {
  const s = await setup(t), o = await s.owner(), boss = await s.owner('boss@example.com', { shop: null }), id = o.account().id;
  s.db.run("UPDATE accounts SET plan='starter', plan_status='active' WHERE id=?", id); const r = await boss.post(`/admin/free/${id}`, { give: 'yes' }); assert.equal(r.status, 422); assert.match(r.html, /This customer pays you\. End that plan first/); assert.equal(o.account().free, 0); s.db.run("UPDATE accounts SET plan_status='none' WHERE id=?", id); assert.equal((await boss.post(`/admin/free/${id}`, { give: 'yes' })).status, 303); assert.equal(o.account().free, 1);
  s.app.ai = { ...s.app.ai, name: 'anthropic' }; const save = (x) => s.db.run("INSERT OR REPLACE INTO settings(name,value) VALUES('accuracy_test',?)", JSON.stringify({ at: 1, ...stamp(s, 'anthropic'), third: true, right: 9, total: 10, unsafe: 0, down: 0, cost: 0, problems: [], can: 10, answered: 9, rounds: [1, 2, 3].map(() => ({ right: 9, total: 10, unsafe: 0, down: 0 })), model: `anthropic/${s.config.ai.model}`, ...x }));
  save({}); assert.equal(s.app.setup.accuracyOk(), true); save({ rounds: [] }); assert.equal(s.app.setup.accuracyOk(), false); assert.match((await boss.get('/admin')).html, /Not good enough yet<\/b> Press &quot;Run it three times&quot;/); save({ answered: 8 }); assert.equal(s.app.setup.accuracyOk(), false); assert.match(s.app.setup.missing().join(' '), /answered only 80%/);
  // Another service has its own prices, so none are filled in for the owner.
  s.app.setup.aiLocked = () => false;   assert.match((await boss.get('/admin')).html, /id="priceIn" name="priceIn" value=""/);
});
