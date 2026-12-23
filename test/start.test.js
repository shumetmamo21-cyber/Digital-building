// A new shop on its guided path, several pages of a website, ready questions, the helpful emails and the search in Help.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { startApp } from './helpers.js';
import { PageError, linksOf, readSite } from '../src/webpage.js';
import { TRADES, coverage, readyFor } from '../src/ready.js';
import { searchGuides } from '../src/pages/guides.js';
import { withLang } from '../src/i18n.js';

const DAY = 24 * 3600000, HOUR = 3600000;
const setup = async (t, o) => { const s = await startApp(o); t.after(s.stop); return s; };
const facts = (s, o) => s.db.all('SELECT topic, body FROM facts WHERE shop_id=? ORDER BY id', o.shopId).map((f) => [f.topic, f.body]);
const to = (r) => r.headers.get('location');

test('a new shop is ready in one go: name, facts, try, share', async (t) => {
  const s = await setup(t), o = await s.owner('o@example.com', { shop: null });
  const form = (await o.get('/app/new')).html; assert.match(form, /Step 1 of 4/); assert.match(form, /<select id="trade" name="trade" required>/);
  const made = await o.post('/app/new', { name: 'Hana Salon', website: '', timezone: 'Africa/Addis_Ababa', trade: 'salon', language: 'am' }), id = Number(to(made).match(/^\/app\/s\/(\d+)\/start$/)[1]), at = (p) => `/app/s/${id}${p}`, shop = () => s.db.get('SELECT * FROM shops WHERE id=?', id);
  o.shopId = id; assert.deepEqual([shop().trade, shop().language, shop().step], ['salon', 'am', 'facts']);
  let h = (await o.get(at('/start'))).html; assert.match(h, /Step 2 of 4/); assert.match(h, /Skip this for now/); assert.match(h, /name="many" value="yes"/);
  // A website that wasn't given before is the shop's own once it could be read, and not before.
  s.app.readSite = async () => { throw new PageError('Your website could not be reached.'); }; assert.equal((await o.post(at('/facts/find'), { url: 'hanna.example', many: 'yes' })).status, 422); assert.equal(shop().domains, '[]');
  let asked; s.app.readSite = async (u, hosts) => { asked = [u, hosts]; return [{ path: '/', text: 'Opening hours: We are open from 9 AM to 6 PM.\nHair: A cut costs $4 and takes 30 minutes.' }, { path: '/find-us', text: 'Address: Bole Road, next to the bank, on the second floor.' }]; };
  const r = await o.post(at('/facts/find'), { url: 'https://www.hana.example/start', many: 'yes' }); assert.equal(to(r), at('/facts/check')); assert.deepEqual(asked, ['https://www.hana.example/start', ['hana.example']]); assert.equal(shop().domains, '["hana.example"]');
  h = (await o.get(at('/facts/check'))).html; assert.match(h, /Check these 3 facts/); assert.match(h, /These pages of your website were read: \/, \/find-us</); assert.match(h, /From the page \/find-us/); assert.equal(h.split('From the page /<').length, 3); assert.match(h, /Step 2 of 4/); assert.deepEqual(facts(s, o), [], 'nothing is saved before it was checked');
  // Left in the middle: the list is still there later, and the path knows where it stopped.
  assert.match((await o.get(at('/start'))).html, /Your list of facts is still waiting for you/); assert.match((await o.get(at(''))).html, /Go on where you stopped/);
  assert.equal(to(await o.post(at('/facts/found'), { use: ['0', '2'], t0: 'Opening hours', b0: 'We are open from 9 AM to 6 PM.', t2: 'Address', b2: 'Bole Road, second floor.' })), at('/start?at=try&ok=saved')); assert.deepEqual(facts(s, o).map((f) => f[0]), ['Opening hours', 'Address']); assert.equal(s.db.get('SELECT count(*) n FROM finds').n, 0); assert.equal(shop().step, 'try');
  h = (await o.get(at('/start'))).html; assert.match(h, /Step 3 of 4/); assert.match(h, /Skip this for now/); assert.match(h, /name="q" value="When are you open\?"/); assert.equal(shop().tried_at, null);
  h = (await o.post(at('/start/try'), { q: 'When are you open?' })).html; assert.match(h, /9 AM to 6 PM/); assert.match(h, /It used/); assert.match(h, />Go on</); assert.ok(shop().tried_at); assert.equal(s.db.get('SELECT count(*) n FROM chats WHERE is_test=0').n, 0); assert.equal(s.db.get('SELECT count(*) n FROM questions').n, 0);
  assert.equal(to(await o.post(at('/start'), { go: 'share' })), at('/start?at=share')); h = (await o.get(at('/start'))).html; assert.match(h, /Step 4 of 4/); assert.ok(h.includes(`${s.base}/c/${shop().key}`));
  // An earlier step can be opened again without losing the place.
  assert.match((await o.get(at('/start?at=facts'))).html, /The chat knows 2 things now/); await o.post(at('/start'), { go: 'try' }); assert.equal(shop().step, 'share');
  assert.equal(to(await o.post(at('/start'), { go: 'done' })), at('?ok=ready')); assert.equal(shop().step, ''); await o.post(at('/start'), { go: 'facts' }); assert.equal(shop().step, '', 'a path that is done does not begin again');
  assert.equal((await o.post(at('/start'), { go: 'constructor' })).status, 400); assert.doesNotMatch((await o.get(at(''))).html, /Go on where you stopped/);
});
test('the path keeps what was typed, and a list can be thrown away', async (t) => {
  const s = await setup(t), o = await s.owner('o@example.com', { facts: [] }), text = 'Delivery: We deliver in 2 days for $5.\nReturns: You can return it within 7 days.';
  await o.post(o.at('/facts/find'), { source: text }); const none = await o.post(o.at('/facts/found'), { t0: 'Delivery', b0: 'Only on Fridays.', t1: 'Returns', b1: 'No.' }); assert.equal(none.status, 422); assert.match(none.html, /Tick at least one fact/); assert.match(none.html, /Only on Fridays\./); assert.doesNotMatch(none.html, /name="use" value="0" checked/);
  assert.equal(to(await o.post(o.at('/facts/found'), { drop: 'yes' })), o.at('/start?at=facts')); assert.equal(s.db.get('SELECT count(*) n FROM finds').n, 0); assert.equal(to(await o.get(o.at('/facts/check'))), o.at('/start?at=facts')); assert.deepEqual(facts(s, o), []);
  // Two saves of the same list, such as from two tabs, make no second copy. What was typed is still shown when it can't be saved.
  await o.post(o.at('/facts/find'), { source: text }); const f = { use: ['0', '1'], t0: 'Delivery', b0: 'In 2 days.', t1: 'Returns', b1: 'Within 7 days.' }; await o.post(o.at('/facts/found'), f); await o.post(o.at('/facts/found'), f); assert.equal(facts(s, o).length, 2);
  await o.post(o.at('/facts/found'), { use: ['0', '1'], t0: 'Delivery', b0: 'We deliver in 2 days for $5.', t1: 'Returns', b1: 'You can return it within 7 days.' }); assert.match((await o.post(o.at('/facts/find'), { source: text })).html, /stands in your facts already/);
  s.db.run('DELETE FROM facts'); await o.post(o.at('/facts/find'), { source: text }); s.clock.t += 15 * DAY; s.app.jobs.cleanUp(); assert.equal(s.db.get('SELECT count(*) n FROM finds').n, 0, 'a forgotten list goes after two weeks');
  s.clock.t -= 15 * DAY; await o.post(o.at('/facts/find'), { source: text }); const mine = JSON.parse((await o.get('/app/account/data')).html); assert.equal(mine.shops[0].facts_to_check.length, 2); assert.equal(mine.account.helpful_emails, true);
});
test('several pages of a website are read in one go, inside every limit', async () => {
  const site = (pages) => { const calls = []; return { calls, get: async (u) => { calls.push(u.pathname + u.search); const p = pages[u.pathname + u.search]; if (p === undefined) throw new PageError('gone'); return typeof p === 'string' ? { body: Buffer.from(p), type: 'text/html' } : p; } }; };
  const long = (x) => `<p>${`${x} is what this page is about. `.repeat(4)}</p>`, foot = '<footer>Kebede shop, all rights reserved, since the year 1990</footer>', links = (...l) => l.map((x) => `<a href="${x}">x</a>`).join('');
  const a = site({ '/': `${links('/blog/today', '/prices', '/cart', 'https://evil.example/prices', '//evil.example/prices', 'http://127.0.0.1/prices', 'https://user:pw@kebede.example/prices', 'https://kebede.example:8443/prices', 'javascript:alert(1)', 'mailto:prices@kebede.example', '/prices#top', '/prices/', '/menu.pdf', '/away')}<a class="b" href='/x1?a=1&amp;b=2'><b>How we deliver</b></a><a href=/x2>ዋጋ ዝርዝር</a>${long('Home')}${foot}`, '/prices': long('Prices') + foot, '/x1?a=1&b=2': long('Delivery') + foot, '/x2': long('Prijs') + foot, '/away': { to: 'https://evil.example/' } });
  const got = await readSite('kebede.example', ['kebede.example'], a.get); assert.deepEqual(got.map((p) => p.path).sort(), ['/', '/prices', '/x1?a=1&b=2', '/x2']); assert.deepEqual([...a.calls].sort(), ['/', '/prices', '/x1?a=1&b=2', '/x2'], 'each page once, and only pages of this shop that look useful');
  assert.equal(got.filter((p) => p.text.includes('all rights reserved')).length, 1, 'what stands on every page counts once');
  // A page that leads away or is broken is left out. The first page has to work.
  const b = site({ '/': `${links('/delivery', '/contact', '/returns')}${long('Home')}`, '/delivery': { to: 'http://169.254.169.254/latest' }, '/returns': long('Returns') }); assert.deepEqual((await readSite('kebede.example', ['kebede.example'], b.get)).map((p) => p.path), ['/', '/returns']);
  await assert.rejects(readSite('kebede.example', ['kebede.example'], site({}).get), PageError); await assert.rejects(readSite('evil.example', ['kebede.example'], a.get), PageError); await assert.rejects(readSite('kebede.example', ['kebede.example'], site({ '/': '<p>hi</p>' }).get), /almost no text/);
  // Never more than six pages, 30,000 characters or half a minute.
  const many = Object.fromEntries(Array.from({ length: 30 }, (_, i) => [`/price-${i}`, long(`Price ${i}`)])), c = site({ '/': links(...Object.keys(many)) + long('Home'), ...many }); assert.equal((await readSite('kebede.example', ['kebede.example'], c.get)).length, 6); assert.equal(c.calls.length, 6);
  const big = Object.fromEntries(Object.keys(many).map((k) => [k, `<p>${k} ${'word '.repeat(2500)}</p>`])), d = site({ '/': links(...Object.keys(big)) + long('Home'), ...big }), size = (await readSite('kebede.example', ['kebede.example'], d.get)).reduce((n, p) => n + p.text.length, 0); assert.ok(size <= 30000 && size > 25000, String(size));
  let now = 0; const e = site({ '/': links(...Object.keys(many)) + long('Home'), ...many }), slow = async (u) => { now += 12000; return e.get(u); }; await readSite('kebede.example', ['kebede.example'], slow, () => now); assert.equal(e.calls.length, 3);
  for (const evil of ['<a href="'.repeat(150000), '<a '.repeat(300000), '<a href="/prices">'.repeat(80000), `<a href="/prices">${'<b'.repeat(400000)}`, `<a href=/p${'%'.repeat(400)}>price</a>`]) { const from = performance.now(); linksOf(evil, new URL('https://kebede.example/'), ['kebede.example']); assert.ok(performance.now() - from < 1500, evil.slice(0, 20)); }
});
test('each kind of shop has its own ready questions, and only what is missing is asked', async (t) => {
  const s = await setup(t), o = await s.owner('o@example.com', { facts: [] }), cover = () => { const c = coverage(s.db, o.shop()); return [c.have.map((q) => q.en), c.missing.map((q) => q.en)]; };
  for (const trade of Object.keys(TRADES)) { const q = readyFor({ trade }); assert.ok(q.length >= 9 && q.length <= 13, trade); assert.equal(new Set(q.map((x) => x.topic)).size, q.length, trade); for (const x of q) { assert.ok(x.ask.endsWith('?') || /\?/.test(x.ask), x.ask); assert.ok(!x.re.global); } }
  // The right answer for one question doesn't hide the others.
  for (const trade of Object.keys(TRADES)) { const all = readyFor({ trade }); for (const x of all) { s.db.run('DELETE FROM facts'); s.db.run('UPDATE shops SET trade=?', trade); s.db.run('INSERT INTO facts(shop_id,topic,body,created_at,updated_at) VALUES(?,?,?,1,1)', o.shopId, x.topic, x.sample); assert.ok(cover()[0].includes(x.en), `${trade}: ${x.en}`); assert.ok(cover()[0].length <= (x.en === 'Rooms and prices' ? 3 : 2), `${trade}: "${x.sample}" also counts for ${cover()[0]}`); } }
  s.db.run('DELETE FROM facts'); assert.equal(readyFor({ trade: '' }).length, 7, 'a shop from before gets the questions for everybody'); assert.equal(readyFor({ trade: 'constructor' }).length, 7);
  for (const [lang, topic, body] of [['am', 'የሥራ ሰዓት', 'ከሰኞ እስከ ቅዳሜ ከጠዋቱ 2 ሰዓት ጀምሮ'], ['om', "Sa'aatii hojii", "Wiixata hanga Sanbataatti ni banaa dha"], ['es', 'Horario', 'Abrimos de lunes a sábado.']]) { s.db.run('DELETE FROM facts'); s.db.run('INSERT INTO facts(shop_id,topic,body,created_at,updated_at) VALUES(?,?,?,1,1)', o.shopId, topic, body); assert.ok(cover()[0].includes('Opening hours'), lang); }
  s.db.run("UPDATE shops SET trade='guesthouse', step=''"); s.db.run('DELETE FROM facts'); let h = (await o.get(o.at('/facts/start'))).html; assert.match(h, /Is there breakfast, and when\?/); assert.match(h, /These 13 are still missing/); assert.doesNotMatch(h, /Step 2 of 4/);
  // What customers asked, and nobody answered.
  s.db.run('DELETE FROM facts'); await s.widget(o.shop(), 'ask', { question: 'Can I bring my <b>dog</b>?' }); h = (await o.get(o.at('/facts/start'))).html; assert.match(h, /A customer asked this, and nobody has answered yet/); assert.match(h, /Can I bring my &lt;b&gt;dog&lt;\/b&gt;\?/);
  const i = readyFor(o.shop()).find((q) => q.en === 'Breakfast').i, r = await o.post(o.at('/facts/start'), { [`q${i}`]: 'Yes, from 7 to 10 AM.' }); assert.equal(to(r), o.at('/facts?ok=quick')); assert.deepEqual(facts(s, o), [['Breakfast', 'Yes, from 7 to 10 AM.']]);
  assert.match((await o.get(o.at('/facts'))).html, /Ready questions <span class="n">12<\/span>/); assert.equal((await o.post(o.at('/settings'), { name: 'x', domains: '', timezone: 'UTC', language: 'auto', color: '#112233', trade: 'food' })).status, 303); assert.equal(o.shop().trade, 'food');
});
test('the helpful emails: on days 1, 3 and 10, only about the next step, and easy to turn off', async (t) => {
  const s = await setup(t, { env: { SUPPORT_EMAIL: 'help@example.com' } }), o = await s.owner('o@example.com', { facts: [], shop: 'Weyra' }), begin = o.account().trial_ends_at - 14 * DAY; let seen = (await s.mails()).length;
  const look = async (days, hours = 0) => { s.clock.t = begin + days * DAY + hours * HOUR; s.app.tips.work(); const all = await s.mails(), fresh = all.slice(seen); seen = all.length; return fresh.filter((m) => /at most three of these emails/.test(m.text)); };
  const wake = () => s.app.auth && s.db.run('UPDATE sessions SET expires_at=?', begin + 90 * DAY); wake();
  assert.equal((await look(0.9)).length, 0); assert.equal((await look(1, 9)).length, 0, 'it is evening there'); const [one, more] = await look(1, 21); assert.ok(!more); assert.match(one.subject, /^Weyra: what should your chat know\?$/); assert.match(one.text, /\/start\?at=facts\n/); assert.match(one.text, /help@example\.com/); assert.equal(one.to[0], 'o@example.com'); assert.equal((await look(1, 22)).length, 0, 'once');
  const off = one.headers['List-Unsubscribe'].slice(1, -1); assert.ok(one.text.includes(off)); assert.equal(one.headers['List-Unsubscribe-Post'], 'List-Unsubscribe=One-Click');
  // The same step again says so. Then the next one, for what is really missing.
  const [two] = await look(3, 1); assert.match(two.text, /^This is still the most useful next step for you\./);
  for (const [x, y] of [['Opening hours', 'Open from 9 to 5'], ['Delivery', 'We deliver for $3'], ['Returns', 'Within 7 days']]) await o.post(o.at('/facts'), { topic: x, body: y });
  const step = () => s.app.tips.next(o.account())?.step.split(':')[0]; assert.equal(step(), 'try'); await o.post(o.at('/try'), { q: 'When are you open?' }); assert.equal(step(), 'share'); s.db.run("UPDATE shops SET seen_at=1, seen_origin='x'"); assert.equal(step(), 'missing');
  const [three] = await look(10, 2); assert.match(three.subject, /what customers may ask next/); assert.match(three.text, /- How can people pay\?\n- Where is your shop\?\n- What is your phone number/); assert.doesNotMatch(three.text, /still the most useful/); assert.equal((await look(11, 2)).length, 0); assert.equal((await look(13.9)).length, 0);
  // The link shows a page first, so that a mail program that opens every link turns nothing off.
  const anon = s.browser(), path = off.replace(s.base, ''); const h = await anon.get(path); assert.equal(h.status, 200); assert.match(h.html, /Turn them off/); assert.equal(o.account().tips_off, 0);
  for (const bad of ['/emails/off', '/emails/off?a=1', path.replace(/k=.{4}/, 'k=AAAA'), path.replace(/a=\d+/, 'a=999'), path.replace(/a=\d+/, 'a=1e0')]) { assert.equal((await anon.get(bad)).status, 404, bad); assert.equal((await anon.post(bad, {})).status, 404, bad); } assert.equal(o.account().tips_off, 0);
  const one2 = await fetch(off, { method: 'POST', headers: { 'content-type': 'application/x-www-form-urlencoded' }, body: 'List-Unsubscribe=One-Click' }), parts = new FormData(); parts.set('List-Unsubscribe', 'One-Click'); assert.equal(one2.status, 200); assert.equal(o.account().tips_off, 1); assert.match((await o.get('/app/account')).html, /name="on" value="yes">/);
  await o.post('/app/account/tips', { on: 'yes' }); assert.equal(o.account().tips_off, 0); await o.post('/app/account/tips', {}); assert.equal(o.account().tips_off, 1); s.db.run('UPDATE accounts SET tips_off=0'); assert.equal((await fetch(off, { method: 'POST', body: parts })).status, 200); assert.equal(o.account().tips_off, 1, 'mail programs may send it in either form');
  // Signed in, the usual proof of our own page is needed as well.
  s.db.run('UPDATE accounts SET tips_off=0'); assert.equal((await o.post(path, {}, { origin: 'https://evil.example' })).status, 403); assert.equal(o.account().tips_off, 0); assert.equal((await o.post(path, {})).status, 200); assert.equal(o.account().tips_off, 1);
});
test('nobody gets a helpful email who should not', async (t) => {
  const s = await setup(t), o = await s.owner('o@example.com', { shop: null }), a = o.account(), begin = a.trial_ends_at - 14 * DAY, set = (q) => s.db.run(`UPDATE accounts SET tip_day=0, tip_last='', ${q} WHERE id=?`, a.id), sent = () => s.db.get("SELECT count(*) n FROM outbox WHERE off_url IS NOT NULL").n;
  s.clock.t = begin + DAY + 2 * HOUR;
  for (const [no, yes] of [['tips_off=1', 'tips_off=0'], ['free=1', 'free=0'], ["plan_status='active'", "plan_status='none'"], ['paused_at=1', 'paused_at=NULL'], ['verified_at=NULL', 'verified_at=1'], ['is_system=1', 'is_system=0']]) { set(no); s.app.tips.work(); assert.equal(sent(), 0, no); set(yes); }
  s.clock.t = begin + 5.1 * DAY; s.app.tips.work(); assert.equal(sent(), 0, 'too late for day 3'); s.clock.t = begin + 14.1 * DAY; s.app.tips.work(); assert.equal(sent(), 0, 'the trial is over');
  s.clock.t = begin + DAY + 2 * HOUR; set("lang='am'"); s.app.tips.work(); assert.equal(sent(), 1); const m = s.db.get('SELECT * FROM outbox WHERE off_url IS NOT NULL'); assert.match(m.subject, /[\u1200-\u137f]/); assert.match(m.off_url, /&lang=am$/); assert.match(m.body, /\/app\/new/);
  // When everything is done, there is nothing to say.
  s.db.run("INSERT INTO shops(account_id,key,name,domains,timezone,created_at,notified_at,tried_at,seen_at,asks) VALUES(?,'k1','Done','[]','UTC',0,0,1,1,'order')", a.id); const id = s.db.get("SELECT id FROM shops WHERE key='k1'").id; for (const q of readyFor({ trade: '' })) s.db.run('INSERT INTO facts(shop_id,topic,body,created_at,updated_at) VALUES(?,?,?,1,1)', id, q.topic, q.sample); assert.match(s.app.tips.next(o.account()).step, /^bot:/);
  s.db.run("INSERT INTO bots(shop_id,bot_id,username,token_enc,secret_hash,hook_url,link_code,created_at) VALUES(?,'5','b','x','y','z','w',1)", id); assert.equal(s.app.tips.next(o.account()), null); s.db.run('UPDATE shops SET chat_on=0'); assert.equal(s.app.tips.next(o.account()), null);
  set("lang='en'"); s.app.tips.work(); assert.equal(sent(), 1); assert.equal(o.account().tip_day, 1);
});
test('Help finds the right part of a guide, in each language, and names one place to write to', async (t) => {
  const s = await setup(t, { env: { SUPPORT_EMAIL: 'help@example.com' } }), b = s.browser(), first = (q) => { const h = searchGuides(s.app, q)[0]; return h && `${h.guide}#${h.title}`; };
  for (const [q, want] of [['how do I cancel my plan?', 'plans#Cancel'], ['WordPress', 'website#WordPress'], ['shopify', 'website#Shopify'], ['delete my account', 'account#Delete everything'], ['change a price', 'facts#Prices that change'], ['forgot password', 'account#Change your password'], ['trial', 'plans#Free trial'], ['botfather', 'bot#Make your bot'], ['unsubscribe', 'account#Which emails you get'], ['invoice', 'plans#Cancel']]) assert.equal(first(q), want, q);
  for (const q of ['', ' ', '?', 'the', 'zebra', '<>']) assert.deepEqual(searchGuides(s.app, q), [], q);
  for (const [l, q, want] of [['am', 'የይለፍ ቃል', 'account'], ['am', 'ዋጋ', 'facts'], ['am', 'WordPress', 'website'], ['om', 'jecha icciitii', 'account'], ['om', 'gatii', 'facts']]) withLang(l, () => assert.equal(searchGuides(s.app, q)[0]?.guide, want, q));
  let h = (await b.get('/guides')).html; assert.match(h, /Still stuck\? Write to us/); assert.match(h, /mailto:help@example\.com\?subject=Help%20with/); assert.ok(!h.includes('noindex'));
  h = (await b.get('/guides?q=WordPress')).html; assert.match(h, /href="\/guides\/website#p2"/); assert.match(h, /<mark>WordPress<\/mark>/); assert.match(h, /noindex/); assert.match((await b.get('/guides/website')).html, /<h2 id="p2">WordPress<\/h2>/);
  assert.match((await b.get('/guides?q=WordPress&lang=am')).html, /ተዛማጅ ቦታዎች ተገኝተዋል/); await b.get('/?lang=en');
  h = (await b.get(`/guides?q=${encodeURIComponent('<img src=x onerror=alert(1)>')}`)).html; assert.ok(!h.includes('<img src=x')); assert.match((await b.get('/guides?q=zebra')).html, /No guide says anything about that/); assert.equal(to(await b.get('/help')), '/guides');
  const from = performance.now(); for (let i = 0; i < 20; i++) searchGuides(s.app, 'price cancel order website telegram password photo delete'); assert.ok(performance.now() - from < 1500);
});
