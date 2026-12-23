// The owner's pages, guides and emails in Amharic and Afaan Oromo.
import assert from 'node:assert/strict';
import test from 'node:test';
import { all } from '../scripts/words.js';
import { T, forTests, pickUi, withLang } from '../src/i18n.js';
import { html } from '../src/html.js';
import am from '../src/words/am.js';
import om from '../src/words/om.js';
import { startApp } from './helpers.js';

const HOUR = 3600000, DAY = 24 * HOUR;
// A Telegram that says yes to everything.
const fakeTelegram = (w) => { const answer = (c) => ({ body: { ok: true, result: c.path.endsWith('getMe') ? { id: 77, username: 'weyra_bot' } : c.path.endsWith('getChat') ? { id: -1001, type: 'channel', title: 'QQQ' } : c.path.endsWith('getChatMember') ? { status: 'administrator', can_post_messages: true } : { message_id: 5 } } }); w.telegram = answer; return { answer }; };

const BOOKS = { am, om }, start = async (t, o) => { const s = await startApp(o); t.after(() => { forTests.lang = ''; return s.stop(); }); return s; };
const KEEP = ['Telegram', 'Polar', 'WordPress', 'Shopify', 'Facebook', 'Instagram', 'LinkedIn', 'TikTok', 'WhatsApp', '@BotFather', 'JPG', 'PNG', 'WebP', '/newbot', '/revoke', 'theme.liquid', 'data-shop', 'TWO_STEP_OFF', '&lt;/body&gt;', 'example.com', '@myshop', 'UTC'];

test('every text has a translation in both languages, and no value, tag or name is lost', () => {
  const { keys, loose } = all(); assert.ok(keys.size > 1000); assert.deepEqual(loose.filter((x) => !x.startsWith('testers.js')), [], 'no text is put together from pieces');
  for (const [l, book] of Object.entries(BOOKS)) {
    assert.deepEqual([...keys.keys()].filter((k) => !book[k]?.trim()), [], `${l}: nothing is missing`); assert.deepEqual(Object.keys(book).filter((k) => !keys.has(k)), [], `${l}: nothing is left over`);
    for (const [k, v] of Object.entries(book)) {
      for (const re of [/\{\d+\}/g, /<\/?\d+>/g]) assert.deepEqual((v.match(re) || []).sort(), (k.match(re) || []).sort(), `${l}: ${k}`);
      assert.equal(v.split('\n').length, k.split('\n').length, `${l}: ${k}`); assert.ok(!/<\/?[a-z]/i.test(v), `${l}: ${v}`); for (const w of KEEP) if (k.includes(w)) assert.ok(v.includes(w), `${l}: "${w}" is lost in ${v}`);
    }
  }
  for (const v of Object.values(om)) assert.ok(!/[\u2018\u2019\u02bc\u02bb`\u00b4\ua78c]/.test(v), `another apostrophe: ${v}`);
  // The polite form. These are the short, familiar endings of "you".
  for (const v of Object.values(am)) assert.ok(!/(?:^|[\s"])(?:አንተ|አንቺ|ጫን|ጻፍ|ክፈት|ምረጥ)(?=[\s።፣"]|$)/.test(v), `not polite: ${v}`); for (const v of Object.values(om)) assert.ok(!/\b(?:ati|kee|barreessi|tuqi|filadhu)\b/i.test(v), `not polite: ${v}`);
});
test('a text that names a button or a page uses the words of that button or page', () => {
  const pairs = [['Pick a day and a time, or press "Post it now".', 'Post it now'], ['The weekly repeat has stopped. Press "Try again", or use this post again to start a new one.', 'Try again'], ['Here are your ideas. Read each one, then press "Plan it for then", or open it to change it.', 'Plan it for then'], ['Please answer at least one question, or press Skip.', 'Skip'],
    ['Your plan has ended. See Plan and payments.', 'Plan and payments'], ['Your own line, with your key in it, is under <1>Share the chat</1>. It looks like this:', 'Share the chat'], ['<1>Honest status</1>A post only says "Posted" after Telegram confirms it.', 'Posted'], ['Open <1>Settings</1> and check that your website\'s address is in the list. The chat box only works on the addresses in it.', 'Settings'],
    ['On the same page, press <1>Send questions to my Telegram</1>, then <2>Start</2>. When the bot doesn\'t know something, the question comes to you. Use Telegram\'s Reply on that message, and the customer gets your answer. One more press saves it as a fact.', 'Send questions to my Telegram'], ['Open <1>Facts</1>, then <2>Find facts in my text or website</2>. Paste a price list or a message you send often, or give the address of one page of your website. The AI makes a list, and you check it before anything is saved.', 'Find facts in my text or website'],
    ['In this app, open <1>Posts</1>, then <2>Channels</2>. Paste the token and your channel\'s @name.', 'Channels'], ['Open <1>Plan</1>, then <2>Cancel, invoices and card</2>. The plan runs until the end of the month you paid for.', 'Cancel, invoices and card'], ['<1>Give me 3 ideas:</1> three drafts from the facts customers ask about most, with a day for each. Nothing goes out until you press <2>Plan it for then</2>.', 'Give me 3 ideas']];
  for (const [l, book] of Object.entries(BOOKS)) for (const [text, name] of pairs) { assert.ok(book[text], text); assert.ok(book[text].toLowerCase().includes(book[name].toLowerCase()), `${l}: "${book[name]}" is not in "${book[text]}"`); }
});
test('the words keep their places: tags, values and what a customer typed', () => {
  const n = 3, name = '<b>Hana & "co"</b>', page = () => String(html`<p>${n} <a href="/x?a=${name}">Pick a plan</a></p><button aria-label="Remove">${name}</button>`);
  assert.match(page(), /<p>3 <a href="\/x\?a=&lt;b&gt;Hana &amp; &quot;co&quot;&lt;\/b&gt;">Pick a plan<\/a><\/p>/);
  withLang('am', () => { const h = page(); assert.match(h, new RegExp(`<a href="/x\\?a=&lt;b&gt;Hana &amp; &quot;co&quot;&lt;/b&gt;">${am['{1} <1>Pick a plan</1>'].match(/<1>(.*)<\/1>/)[1]}</a>`)); assert.match(h, new RegExp(`aria-label="${am.Remove}"`)); assert.match(h, />&lt;b&gt;Hana/); assert.equal(T('No text of ours'), 'No text of ours'); });
  assert.equal(T('Save'), 'Save'); assert.equal(withLang('fr', () => T('Save')), 'Save');
});
// Takes a page apart and gives back every word that no translation covers. In the language "xx", each covered text stands in ⟦brackets⟧.
const left = (page) => {
  let s = page.replace(/<script[\s\S]*?<\/script>|<\/?noscript>|<pre[\s\S]*?<\/pre>|<select id="timezone"[\s\S]*?<\/select>|<details class="tongues">[\s\S]*?<\/details>/g, ' ');
  const attrs = [...s.matchAll(/\s(?:placeholder|aria-label|title|alt|data-wait|data-confirm)="([^"]*)"/g)].map((m) => m[1]);
  s = s.replace(/<\/?(?:a|b|i|em|span|code|small|strong|abbr|button)\b[^>]*>/g, '').replace(/<[^>]*>/g, '\n'); const cut = (x) => { for (let k; (k = x.replace(/⟦[^⟦⟧]*⟧/g, '')) !== x;) x = k; return x; };
  return [...cut(s).split('\n'), ...attrs.map(cut)].map((x) => x.replace(/&#?\w+;/g, ' ').trim()).filter((x) => /\p{L}{2}/u.test(x));
};
test('no word on any page is left in English', async (t) => {
  const s = await start(t); fakeTelegram(s.world); const o = await s.owner(), shop = o.shop();
  await s.widget(shop, 'ask', { question: 'QQQ' }); await o.post(o.at('/channels/telegram'), { token: `123456789:${'a'.repeat(35)}`, chat: '@weyra' }); await o.post(o.at('/channels/reminder'), { network: 'facebook' });
  await o.post(o.at('/posts/new'), { body: 'QQQ', channel: '1', date: '2026-12-22', time: '10:00', do: 'plan', weekly: 'yes' }); await o.post(o.at('/posts/new'), { body: 'QQQ', do: 'draft' });
  s.db.run("UPDATE facts SET topic='QQQ', body='QQQ is 5'"); s.db.run("UPDATE shops SET name='QQQ', seen_at=?, seen_origin='QQQ'", s.clock.t);
  // A shop that sells, with one request in each state. What the requests say in the customer's words comes from src/order-words.js, which has its own test.
  await o.post(o.at('/products/new'), { name: 'QQQ', about: 'QQQ', kid: ['', '', ''], kname: ['QQ', 'QQQQ', 'QQQQQ'], kprice: ['5', '6', ''], kstock: ['0', '2'], do: 'save' }); await o.post(o.at('/products/settings'), { asks: ['order', 'visit'], currency: 'ETB' }); s.db.run("UPDATE kinds SET stock=0 WHERE name='QQQQ'"); const kind = s.db.get("SELECT id FROM kinds WHERE name='QQ'").id;
  for (let i = 0; i < 6; i++) await s.widget(shop, 'order', { idem: `qqqqqqqqqqqqqqqqqqqqqqq${i}`, kind: 'order', currency: 'ETB', name: 'QQQ', phone: `091100000${i}`, place: 'QQQ', note: 'QQQ', total: 500, lines: [{ kind, count: 1 }] }); const now = (n, status, more = '') => s.db.run(`UPDATE orders SET status=?${more} WHERE number=?`, status, 100 + n); assert.equal(s.db.get('SELECT count(*) n FROM orders').n, 6); now(2, 'confirmed'); now(3, 'done'); now(4, 'cancelled'); now(5, 'cancelled', ', by_customer=1'); now(6, 'done', ", name='', phone='', place='', note='', wiped_at=1");
  forTests.lang = 'xx'; const seen = new Set(), ok = /^(?:\[Refunds: write your own.*|Melsi|\| Melsi|Q+|Q+ is 5|Q+ \| Melsi|weyra\.example|owner@example\.com|Facebook:|Instagram:|LinkedIn:|TikTok:|WhatsApp:|[A-Z][a-z]{2}, \d+ [A-Z][a-z]{2} 2026, \d\d:\d\d.*|\d+ [A-Z][a-z]{2} \d+ [A-Z][a-z]{2}|[A-Z][a-z]{2}\d+|127\.0.*|http.*|\d × QQQ.*|Total:.*|(?:Q+ )?\d+ birr|[A-Z]{3} \([^)]*1,250[^)]*\)|Q+ 091100000\d|\+?\d[\d ]+|Your request.*|The shop.*|Ask a question|I don t know that one.*|አማርኛ|Afaan Oromoo|Español|Français|Português|Deutsch|العربية|English)$/;
  const go = async (b, p, body) => { const r = body ? await b.post(p, body) : await b.get(p); assert.ok(r.status !== 500, p); for (const x of left(r.html)) if (!ok.test(x)) seen.add(`${p}: ${x.slice(0, 120)}`); return r; };
  const anon = s.browser(); for (const p of ['/', '/pricing', '/guides', ...['start', 'facts', 'website', 'bot', 'telegram', 'posts', 'plans'].map((k) => `/guides/${k}`), '/privacy', '/terms', '/wording?at=/', '/nope', '/signup', '/login', '/forgot', '/confirm?token=x', '/reset?token=x']) await go(anon, p);
  await go(anon, '/signup', { email: 'x', password: 'y' }); await go(anon, '/login', { email: 'x@y.zz', password: 'y' }); await go(anon, '/forgot', { email: 'x@y.zz' }); await go(anon, '/wording', { wrong: 'a', better: '', at: '/' }); await go(anon, '/wording', { wrong: 'a', better: 'b', at: '/' });
  const id = (what) => s.db.get(`SELECT min(id) id FROM ${what} WHERE shop_id=?`, shop.id).id, f = `/facts/${id('facts')}`, c = `/chats/${id('chats')}`;
  for (const p of ['', '/facts', f, `${f}/clear`, '/facts/start', '/facts/find', '/try', '/questions', '/chats', c, '/report', '/install', '/settings', '/posts', '/posts/new', '/posts/1', '/posts/2', '/channels', '/telegram', '/more', '/poster', '/products', '/products/new', '/products/1', '/products/many', '/requests', '/requests?show=confirmed', '/requests?show=finished']) await go(o, o.at(p));
  await go(o, o.at('/products/many'), { list: 'QQQ $5\nQQQ 5-6 birr\nQQQ 5 birr' }); await go(o, o.at('/products/many'), { list: '' }); await go(o, o.at('/products/save'), { n: 'QQQ', k: '', p: 'QQQ', u: '', a: '', on: '0' }); await go(o, o.at('/products/save'), { n: 'QQQ', k: '', p: '$5', u: '', a: '', on: '0' }); await go(o, o.at('/products/save'), { n: '', k: '', p: '', u: '', a: '', on: '0' }); await go(o, o.at('/products/save'), { n: '', k: '', p: '' }); await go(o, o.at('/products/new'), { name: '', kid: ['', ''], kname: ['', 'QQ'], kprice: ['QQQ', '5'], do: 'save' }); for (const k of ['toldconfirmed', 'tolddone', 'toldcancelled', 'moved', 'alone']) await go(o, o.at(`/requests?ok=${k}`));
  for (const p of ['/app/billing', '/app/account', '/app/new', '/app/billing/change/growth']) await go(o, p);
  await go(o, o.at('/try'), { q: 'QQQ' }); await go(o, o.at('/facts/bulk'), { bulk: 'x' }); await go(o, o.at('/settings'), { name: '' }); await go(o, o.at('/posts/new'), { body: '', do: 'plan' }); await go(o, o.at('/channels/telegram'), { token: 'x', chat: '@weyra' });
  s.db.run("UPDATE accounts SET trial_ends_at=1, paused_at=1, paused_reason='QQQ'"); await go(o, o.at('')); await go(o, '/app/billing'); s.db.run('DELETE FROM facts'); s.db.run('DELETE FROM posts'); s.db.run('DELETE FROM chats'); s.db.run('DELETE FROM questions'); s.db.run('DELETE FROM orders'); s.db.run('DELETE FROM products'); for (const p of ['', '/products', '/requests', '/facts', '/questions', '/chats', '/posts', '/report']) await go(o, o.at(p));
  assert.deepEqual([...seen], []);
});
test('everybody gets their language: from the link, their choice, their browser, and never on Admin', async (t) => {
  assert.equal(pickUi({ browser: 'am-ET,am;q=0.9,en;q=0.8' }), 'am'); assert.equal(pickUi({ browser: 'fr-FR,om;q=0.5,en;q=0.3' }), 'om'); assert.equal(pickUi({ browser: 'de' }), 'en'); assert.equal(pickUi({ asked: 'xx', account: null, cookie: 'zz' }), 'en'); assert.equal(pickUi({ asked: 'om', account: 'am', cookie: 'en' }), 'om'); assert.equal(pickUi({ asked: false, account: 'am', cookie: 'en' }), 'am');
  const s = await start(t), b = s.browser(), is = (h, l) => assert.match(h, new RegExp(`<html lang="${l}"`));
  is((await b.get('/')).html, 'en'); is((await b.get('/', { 'accept-language': 'om,en;q=0.5' })).html, 'om'); const h = (await b.get('/?lang=am')).html; is(h, 'am'); assert.match(h, /<link rel="canonical" href="[^"]*\/\?lang=am">/); assert.match(h, /hreflang="om" href="[^"]*\/\?lang=om"/); is((await b.get('/')).html, 'am'); is((await b.post('/signup', { email: 'x', password: 'y' })).html, 'am');
  let r = await b.post('/language', { lang: 'am', back: '/pricing' }); assert.equal(r.headers.get('location'), '/pricing'); is((await b.get('/pricing')).html, 'am'); is((await b.get('/', { 'accept-language': 'om' })).html, 'am');
  for (const [back, to] of [['//evil.example/x', '/'], ['https://evil.example/', '/'], ['/\\evil.example', '/'], ['/nope', '/'], ['/language', '/'], ['javascript:alert(1)', '/'], ['/signup?invite=abc', '/signup?invite=abc']]) assert.equal((await b.post('/language', { lang: 'om', back })).headers.get('location'), to, back); assert.equal((await b.raw('/language', { lang: 'am' }, { origin: 'https://evil.example' })).status, 403, 'not from another website'); r = await b.post('/language', { lang: '<x>', back: '/' }); assert.equal(r.headers.getSetCookie().length, 0);
  // The language somebody signs up in is kept with the account, for the emails, and they can change it.
  const o = await s.owner('boss@example.com'); assert.equal(o.account().lang, 'en'); await o.post('/language', { lang: 'am', back: '/app/account?ok=saved' }); assert.equal(o.account().lang, 'am'); const home = (await o.get(o.at(''))).html; is(home, 'am'); assert.ok(home.includes(am.Questions)); is((await s.browser().get('/')).html, 'en');
  for (const p of ['/admin', '/admin/words', '/admin/news']) { const a = (await o.get(p)).html; is(a, 'en'); assert.ok(!/[\u1200-\u137f]/.test(a), p); } assert.equal((await o.get('/app/account')).html.includes('value="am" checked'), true);
});
test('emails and Telegram messages come in the language of whoever reads them', async (t) => {
  const s = await start(t), g = fakeTelegram(s.world), b = s.browser(); await b.post('/language', { lang: 'om', back: '/' }); await b.post('/signup', { email: 'new@example.com', password: 'correct horse battery', agree: 'yes' });
  const m = (await s.mails()).at(-1); assert.equal(m.subject, om['Confirm your email for {1}'].replace('{1}', 'Melsi')); assert.match(m.text, /\n\S+\/confirm\?token=[\w-]+\n/); await b.post('/confirm', { token: /token=([\w-]+)/.exec(m.text)[1], password: 'correct horse battery' }); assert.equal(s.db.get("SELECT lang FROM accounts WHERE email='new@example.com'").lang, 'om');
  const o = await s.owner('hana@example.com'), shop = o.shop(); await o.post('/language', { lang: 'am', back: '/app' }); s.clock.t += 2 * HOUR; await s.widget(shop, 'ask', { question: 'Do you sell boats?' }); s.app.jobs.questionMail(); const q = (await s.mails()).at(-1); assert.equal(q.subject, am['{1}: a question for you'].replace('{1}', 'Weyra Home')); assert.ok(q.text.includes('- Do you sell boats?')); assert.ok(q.text.includes(am['Turn these emails off:']));
  s.app.jobs.trialMail(); s.clock.t += 7 * DAY; await s.widget(shop, 'ask', { question: 'How much is delivery?' }); s.app.jobs.weeklyReports(); const w = (await s.mails()).at(-1); assert.equal(w.subject, am['{1}: your week in questions'].replace('{1}', 'Weyra Home')); assert.ok(!/[a-z]{4}/i.test(w.text.replace(/https?:\S+|Do you sell boats\?|Delivery|AI/g, '')), w.text);
  // A customer who left an address gets the shop's reply in the language of their chat, not in the owner's.
  const c = await s.widget(shop, 'ask', { question: 'Do you sell tents?' }); s.db.run("UPDATE chats SET contact='kid@example.com', language='en' WHERE id=(SELECT max(id) FROM chats)"); assert.ok(c.data); const id = s.db.get("SELECT max(id) id FROM questions WHERE status='open'").id; await o.post(o.at(`/questions/${id}`), { reply: 'Yes, two kinds.' }); const reply = (await s.mails()).find((x) => x.to[0] === 'kid@example.com'); assert.match(reply.text, /You asked Weyra Home:/); assert.match(reply.text, /Yes, two kinds\./); assert.ok(g);
  await s.widget(shop, 'ask', { question: 'Do you sell kites?' }); s.db.run("UPDATE chats SET contact='tola@example.com', language='om' WHERE id=(SELECT max(id) FROM chats)"); await o.post(o.at(`/questions/${s.db.get("SELECT max(id) id FROM questions WHERE status='open'").id}`), { reply: 'Yes, see kites.example for all.' }); const second = (await s.mails()).find((x) => x.to[0] === 'tola@example.com'); assert.equal(second.subject, om['{1}: reply to your question'].replace('{1}', 'Weyra Home')); assert.ok(second.text.includes(om["[a link: see the shop's chat]"])); assert.ok(!second.text.includes('kites.example'));
});
test('many people at once each get their own language', async (t) => {
  const s = await start(t), langs = ['en', 'am', 'om'], people = []; for (let i = 0; i < 9; i++) { const b = s.browser(), l = langs[i % 3]; await b.post('/language', { lang: l, back: '/' }); people.push([b, l]); }
  const WRONG = 'That email address and password do not match.', safe = (x) => x.replace(/'/g, '&#39;');
  // Checking a password takes a while, so the slow and the quick requests cross each other.
  const got = await Promise.all(people.flatMap(([b, l], i) => [b.post('/login', { email: `p${i}@example.com`, password: 'something wrong' }).then((r) => [l, r.html]), b.get('/pricing').then((r) => [l, r.html])]));
  assert.equal(got.length, 18); for (const [l, h] of got) assert.match(h, new RegExp(`<html lang="${l}"`)); for (const [l, h] of got.filter((_, i) => i % 2 === 0)) for (const x of langs) assert.equal(h.includes(safe(BOOKS[x]?.[WRONG] || WRONG)), x === l, `${l}: ${x}`);
});
test('a message goes out in the language of who gets it, whoever set it off', async (t) => {
  const s = await start(t), a = await s.owner('hana@example.com'), last = async () => (await s.mails()).at(-1), fill = (l, k, v) => v.reduce((x, y, i) => x.replaceAll(`{${i + 1}}`, y), BOOKS[l][k]), pick = (o, lang) => o.post('/language', { lang, back: '/app' });
  await pick(a, 'am'); const boss = await s.owner('boss@example.com', { shop: null }); await pick(boss, 'om'); const id = a.account().id;
  // Somebody who types the address of another person does not choose that person's language.
  const b = s.browser(); await b.post('/forgot', { email: 'hana@example.com' }); assert.equal((await last()).subject, fill('am', 'Reset your {1} password', ['Melsi'])); await b.post('/signup', { email: 'hana@example.com', password: 'correct horse battery', agree: 'yes' }); assert.equal((await last()).subject, fill('am', 'You already have a {1} account', ['Melsi']));
  await boss.post(`/admin/account/${id}/pause`, { reason: 'QQQ QQQ QQQ' }); let m = await last(); assert.equal(m.to[0], 'hana@example.com'); assert.equal(m.subject, fill('am', 'Your {1} account is paused', ['Melsi'])); await boss.post(`/admin/account/${id}/resume`); m = await last(); assert.equal(m.subject, fill('am', 'Your {1} account works again', ['Melsi']));
  s.db.run('INSERT INTO usage(account_id,month,answers) VALUES(?,?,100000) ON CONFLICT DO UPDATE SET answers=100000', id, '2026-12'); s.app.jobs.allowanceMail(); assert.equal((await last()).subject, am["This month's answers are used up"]);
  // A computer that asks for JSON gets its error in the language too.
  const j = await fetch(`${s.base}/nope`, { headers: { accept: 'application/json', 'accept-language': 'om' } }).then((r) => r.json()); assert.ok(Object.values(om).includes(j.error), j.error);
  // An account from before there were languages gets English until its owner comes back, even when somebody else sets the email off.
  const old = await s.owner('old@example.com', { shop: 'Old', website: 'old.example' }); s.db.run("UPDATE accounts SET lang=NULL WHERE email='old@example.com'"); s.clock.t += 2 * HOUR; await s.widget(old.shop(), 'ask', { question: 'Do you sell boats?' }, { origin: 'https://old.example' }); await withLang('am', () => s.app.jobs.questionMail()); m = await last(); assert.equal(m.to[0], 'old@example.com'); assert.equal(m.subject, 'Old: a question for you');
  // It gets the language of the browser on the next visit, and keeps it for the emails.
  assert.equal((await old.get('/app/account', { 'accept-language': 'om' })).html.includes('value="om" checked'), true); assert.equal(old.account().lang, 'om');
  // A language that somebody picks before signing in counts more than the one kept.
  const c = s.browser(); await c.post('/language', { lang: 'om', back: '/login' }); await c.post('/login', { email: 'hana@example.com', password: 'correct horse battery' }); assert.equal(a.account().lang, 'om'); const d = s.browser(); await d.post('/login', { email: 'hana@example.com', password: 'correct horse battery' }, { 'accept-language': 'en' }); assert.equal(a.account().lang, 'om', 'a browser alone changes nothing');
});
test('dates, what went wrong with a post, and the pages of a post follow the language', async (t) => {
  const s = await start(t), g = fakeTelegram(s.world), o = await s.owner(); await o.post(o.at('/channels/telegram'), { token: `123456789:${'a'.repeat(35)}`, chat: '@weyra' }); await o.post('/language', { lang: 'om', back: '/app' });
  s.world.telegram = (c) => (c.path.includes('sendMessage') ? { status: 400, body: { ok: false, error_code: 400, description: 'Bad Request: chat not found' } } : g.answer(c)); const r = await o.post(o.at('/posts/new'), { body: 'Hello', channel: '1', do: 'now' }); await s.app.runPosts(); const h = (await o.get(r.headers.get('location').split('?')[0])).html;
  assert.ok(h.includes(om['Telegram cannot find that channel. Check its @name, and that the bot is an administrator there.'].replace(/'/g, '&#39;'))); assert.match(h, /Wiixata, Muddee 21, 2026, 12:00/); assert.ok((await s.mails()).at(-1).text.includes(om['Telegram cannot find that channel. Check its @name, and that the bot is an administrator there.']));
  assert.match(s.db.get('SELECT error FROM targets').error, /^Telegram cannot find/, 'the reason is kept in English, so it follows a change of language'); await o.post('/language', { lang: 'en', back: '/app' }); assert.match((await o.get(o.at('/posts/1'))).html, /Telegram cannot find that channel/);
});
test('readers can send better words, without saying who they are', async (t) => {
  const s = await start(t), b = s.browser(); assert.ok(!(await b.get('/')).html.includes('/wording')); await b.post('/language', { lang: 'am', back: '/' }); assert.match((await b.get('/')).html, /href="\/wording\?at=%2F"/); assert.equal((await b.get('/wording?at=/app/s/9')).status, 200);
  assert.equal((await b.post('/wording', { at: '/app/s/123/facts?x=1', wrong: 'አሮጌ', better: '' })).status, 422); assert.equal((await b.post('/wording', { at: '/app/s/123/facts?x=1', wrong: 'አሮጌ', better: '<b>አዲስ</b>' })).status, 200); assert.deepEqual({ ...s.db.get('SELECT lang, page, wrong, better FROM wordings') }, { lang: 'am', page: '/app/s/…/facts', wrong: 'አሮጌ', better: '<b>አዲስ</b>' });
  assert.equal((await b.get('/admin/words')).status, 404); const boss = await s.owner('boss@example.com', { shop: null }), h = (await boss.get('/admin/words')).html; assert.match(h, /&lt;b&gt;አዲስ/); assert.match((await boss.get('/admin')).html, /1 sent by readers/); await boss.post('/admin/words/1/delete'); assert.equal(s.db.get('SELECT count(*) n FROM wordings').n, 0); const o = await s.owner(); assert.equal((await o.get('/admin/words')).status, 404);
  for (let i = 0; i < 25; i++) await b.post('/wording', { at: '/', wrong: 'a', better: 'b' }); assert.equal(s.db.get('SELECT count(*) n FROM wordings').n, 18, 'at most 20 an hour from one place');
});
test('the English of terms and privacy counts, and the translations say so', async (t) => {
  const s = await start(t), b = s.browser(); for (const p of ['/terms', '/privacy']) { assert.ok(!/one that counts/.test((await b.get(p)).html)); for (const l of ['am', 'om']) { const h = (await b.get(`${p}?lang=${l}`)).html; assert.ok(h.includes(BOOKS[l]['This is a translation, to help you read. The English text is the one that counts. <1>Read it in English</1>'].split('<1>')[0].replace(/'/g, '&#39;').trim()) || h.includes(BOOKS[l]['This is a translation, to help you read. The English text is the one that counts. <1>Read it in English</1>'].split('<1>')[0].trim()), p); assert.match(h, /href="\?lang=en"/); } }
});
