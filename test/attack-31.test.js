// C1: everything new of 31 December, attacked as somebody would who wants to break it. Each test of a repair failed before it. The others are attacks that
// were tried and held, and they stay here so that it remains so.
import test from 'node:test';
import assert from 'node:assert/strict';
import { bot, keys, shop, two } from './shop.js';
import { freshFile, startApp } from './helpers.js';
import { ow } from '../src/order-words.js';

const PW = 'correct horse battery', BAD = 'a stranger was here', HOUR = 3600000, DAY = 24 * HOUR, W = ow('en');
const linkTo = async (s, who) => (await s.mails()).filter((m) => m.to[0] === who).at(-1).text.match(/confirm\?token=([\w-]+)/)[1];
const tell = (x, email, { kind = x.kind('Coffee').id, ip } = {}) => x.s.widget(x.o.shop(), 'tell', { kind, email, lang: 'en' }, { ip });
const owner = async (x, id = 999, more) => x.write(id, `/start ${(await x.o.get(x.o.at('/telegram'))).html.match(/start=(owner_[\w-]+)/)[1]}`, more);
const helper = async (x, id, more) => x.write(id, `/start ${/start=(helper_[\w-]+)/.exec((await x.o.post(x.o.at('/telegram/helper'))).html)[1]}`, more);

// ---- Signing up
test('a stranger who signs up with an address in the moment in which its owner confirms it does not get the account', async (t) => {
  const s = await startApp(); t.after(s.stop); const { auth } = s.app, ok = async (email, pw) => (await auth.signIn(email, pw)).ok;
  // The stranger's sign-up began first, and its slow part ends after the owner has confirmed with the mark of their browser.
  const mark = await auth.signUp('v@example.com', PW), token = await linkTo(s, 'v@example.com'), evil = auth.signUp('v@example.com', BAD);
  await auth.confirm(token, '', mark); await evil; assert.equal(await ok('v@example.com', BAD), false); assert.equal(await ok('v@example.com', PW), true);
  // The other way round: the password of the owner is being checked while the stranger's takes its place. Then nothing is confirmed.
  await auth.signUp('w@example.com', PW); const t2 = await linkTo(s, 'w@example.com'), e2 = auth.signUp('w@example.com', BAD), c = auth.confirm(t2, PW).then(() => 'in', (e) => e.status); await Promise.all([c, e2]);
  const row = s.db.get("SELECT verified_at v FROM accounts WHERE email='w@example.com'"); if (row.v) assert.equal(await ok('w@example.com', PW), true); else assert.equal(await c, 410);
  assert.equal(await ok('w@example.com', BAD), false);
  // Word by word: it changed after the check began, whatever came first above.
  await auth.signUp('u@example.com', PW); const t3 = await linkTo(s, 'u@example.com'), c3 = auth.confirm(t3, PW).then(() => 'in', (e) => e.status); s.db.run("UPDATE accounts SET pass_hash='another' WHERE email='u@example.com'"); assert.equal(await c3, 410); assert.equal(s.db.get("SELECT verified_at v FROM accounts WHERE email='u@example.com'").v, null);
});
test('a password that is changed while somebody signs in with the old one lets nobody in', async (t) => {
  const s = await startApp(); t.after(s.stop); const o = await s.owner('o@example.com', { shop: null }), old = s.app.auth.signIn('o@example.com', PW); s.db.run("UPDATE accounts SET pass_hash='another' WHERE id=?", o.account().id); assert.equal((await old).ok, false);
});
test('on a computer that many people use, the mark of a sign-up spares the password for an hour and not for days', async (t) => {
  const s = await startApp(); t.after(s.stop); const b = s.browser(), up = async (email) => { await b.raw('/signup', { email, password: BAD, agree: 'yes' }); return linkTo(s, email); };
  let token = await up('x@example.com'); assert.match((await b.get(`/confirm?token=${token}`)).html, /Did somebody else use your address here\?[\s\S]*Sign up again/); s.clock.t += 59 * 60000; assert.doesNotMatch((await b.get(`/confirm?token=${token}`)).html, /type="password"/);
  s.clock.t += 2 * 60000; assert.match((await b.get(`/confirm?token=${token}`)).html, /type="password"/); assert.equal((await b.raw('/confirm', { token })).status, 422); assert.equal(s.db.get('SELECT verified_at v FROM accounts WHERE email=?', 'x@example.com').v, null); assert.equal((await b.raw('/confirm', { token, password: BAD })).status, 303);
  // The time in the mark can't be written again, and it says nothing in another browser or for another address.
  b.jar.clear(); token = await up('y@example.com'); const mark = b.jar.get('session'), at = s.app.auth.isMine, now = s.clock.t; assert.equal(at(token, mark), true); s.clock.t += 2 * HOUR;
  for (const m of [mark, mark.replace(now.toString(36), s.clock.t.toString(36)), mark.replace(/\.\w+\./, '.zzzzzzzzzzz.'), mark.replace(/\.\w+\./, '..'), `new.${s.clock.t.toString(36)}.`, 'new.', '', null, mark.split('.').slice(0, 2).join('.')]) assert.equal(at(token, m), false, String(m));
});

// ---- "Tell me when it is back"
test('nobody finds out with a used-up limit who waits already', async (t) => {
  const x = await shop(t, { app: { env: { TRUST_PROXY_HOPS: '1' } } }), { s, db } = x; await two(x); db.run('UPDATE kinds SET stock=0'); const ip = () => `10.1.${Math.floor(Math.random() * 250)}.${Math.floor(Math.random() * 250)}`;
  await tell(x, 'hana@example.org', { ip: ip() }); db.run('UPDATE waits SET yes_at=1');
  // Nine are left for today. Asking for somebody who waits already uses one of them, as asking for anybody else does.
  for (let i = 0; i < 8; i++) await tell(x, `q${i}@example.org`, { ip: ip() }); assert.equal((await tell(x, 'hana@example.org', { ip: ip() })).status, 200); assert.equal((await tell(x, 'new@example.org', { ip: ip() })).status, 429, 'the ask for somebody who waits counted too');
  const a = await tell(x, 'hana@example.org', { ip: ip() }), b = await tell(x, 'nobody@example.org', { ip: ip() }); assert.deepEqual([a.status, a.data], [b.status, b.data], 'the same answer for both');
});
test('one mailbox is one person: other spellings of it get round no limit and no "never again"', async (t) => {
  const x = await shop(t, { app: { env: { TRUST_PROXY_HOPS: '1' } } }), { s, db } = x; await two(x); db.run('UPDATE kinds SET stock=0'); const sent = async () => (await s.mails()).filter((m) => /^h/.test(m.to[0]) && /wait\/off/.test(m.text));
  let n = 0; for (const e of ['hana.b@gmail.com', 'hana.b+1@gmail.com', 'h.a.n.a.b@gmail.com', 'hanab@googlemail.com', 'hanab+2@gmail.com']) assert.equal((await tell(x, e, { ip: `10.0.0.${n++}` })).data.said, W.tellCheck); const all = await sent(); assert.equal(all.length, 3, 'three links a day for one mailbox');
  const off = new URL(all[0].text.match(/https?:\S+\/wait\/off\?\S+/)[0]), v = s.browser(); await v.raw(off.pathname + off.search, {}); assert.equal(db.get('SELECT count(*) n FROM waits').n, 0, 'all of them go with one press'); s.clock.t += 2 * DAY;
  for (const e of ['hanab+new@gmail.com', 'HANA.B@gmail.com']) assert.equal((await tell(x, e, { ip: '10.0.1.1' })).data.said, W.tellCheck); assert.equal((await sent()).length, 3); await tell(x, 'hanna@gmail.com', { ip: '10.0.1.1' }); assert.equal((await sent()).length, 4, 'somebody else is somebody else');
});
test('odd addresses, things and websites: nothing breaks, and nothing is stored', async (t) => {
  const x = await shop(t, { app: { env: { TRUST_PROXY_HOPS: '1' } } }), { s, db } = x; await two(x); db.run('UPDATE kinds SET stock=0'); let n = 0; const ip = () => `10.2.0.${n++}`;
  for (const e of ['a@b.co\nBcc: x@y.co', 'a@b.co,c@d.co', '<a@b.co>', '"a b"@c.co', 'a@b', 'a@b.co?bcc=x@y.co', `${'a'.repeat(300)}@b.co`, { x: 1 }, ['a@b.co'], null, 5]) assert.equal((await tell(x, e, { ip: ip() })).status, 422, JSON.stringify(e)); for (const kind of [-1, 1.5, 1e300, '1', null, {}, [1]]) assert.equal((await tell(x, 'q@b.co', { kind, ip: ip() })).status, 422, JSON.stringify(kind));
  assert.equal((await s.widget(x.o.shop(), 'tell', { kind: x.kind('Coffee').id, email: 'q@b.co' }, { origin: 'https://evil.example', ip: ip() })).status, 403); assert.equal(db.get('SELECT count(*) n FROM waits').n, 0); assert.equal(db.get("SELECT count(*) n FROM outbox WHERE off_url LIKE '%/wait/%'").n, 0);
});

// ---- Customers
test('a customer who is called "token" breaks no link of the owner when they are deleted, and leaves no trace', async (t) => {
  const x = await shop(t), { s, o, db } = x; await two(x); await x.on('order'); s.world.email = () => ({ status: 503, body: {} }); const pot = x.kind('Clay pot, small').id;
  await x.order({ lines: [{ kind: pot, count: 1 }], total: 45000, name: 'token', phone: '0922 11 22 33', place: 'Gerji, blue gate' }); await s.browser().raw('/forgot', { email: 'owner@example.com' }); db.run("INSERT INTO outbox(to_addr,subject,body,status,next_at,idem,created_at) VALUES('owner@example.com','x','token asked. Call 0922 11 22 33, at Gerji, blue gate.','waiting',?,'i',?)", s.clock.t + DAY, s.clock.t);
  const g = s.app.customers.all(o.shop())[0]; assert.equal((await o.post(o.at(`/customers/${g.id}/delete`))).status, 303);
  assert.match(db.get("SELECT body b FROM outbox WHERE subject LIKE 'Reset%'").b, /\/reset\?token=[\w-]{20,}/); assert.equal(db.get("SELECT body b FROM outbox WHERE subject='x'").b, '… asked. Call …, at ….');
});
test('two shops have the same customer: what one deletes or notes stays out of the other', async (t) => {
  const x = await shop(t), { s, o, db } = x; await two(x); await x.on('order'); const b = await s.owner('two@example.com', { shop: 'Two', website: 'two.example' }); await b.post(b.at('/products/new'), { kid: '', kprice: '5', kstock: '0', do: 'save', name: 'Tea' }); await b.post(b.at('/products/settings'), { asks: 'order', currency: 'ETB', sure: 'ETB' });
  const phone = '0911 23 45 67', tea = db.get("SELECT k.id FROM kinds k JOIN products p ON p.id=k.product_id WHERE p.name='Tea'").id; await x.order({ lines: [{ kind: x.kind('Coffee').id, count: 1 }], total: 80050, phone }); assert.equal((await s.widget(b.shop(), 'order', { lang: 'en', idem: 'a'.repeat(24), kind: 'order', currency: 'ETB', name: 'Sara', phone, place: 'Bole', lines: [{ kind: tea, count: 1 }], total: 500 }, { origin: 'https://two.example' })).status, 200);
  const [mine] = s.app.customers.all(o.shop()), [theirs] = s.app.customers.all(b.shop()); await o.post(o.at(`/customers/${mine.id}/note`), { note: 'of one' }); await b.post(b.at(`/customers/${theirs.id}/note`), { note: 'of two' });
  for (const [who, at] of [[b, b.at(`/customers/${mine.id}`)], [b, o.at(`/customers/${mine.id}`)], [s.browser(), o.at(`/customers/${mine.id}`)]]) { assert.notEqual((await who.get(at)).status, 200); await who.post(`${at}/delete`); await who.post(`${at}/note`, { note: 'x' }); } assert.equal(s.app.customers.all(o.shop())[0].note, 'of one');
  // Two presses at the same time delete once.
  const _csrf = await o.csrf(), at = o.at(`/customers/${mine.id}/delete`), all = (await Promise.all([o.raw(at, { _csrf }), o.raw(at, { _csrf: await o.csrf() })])).map((r) => r.status); assert.ok(all.includes(303) && all.every((c) => [303, 404].includes(c)), all.join()); assert.equal(s.app.customers.all(o.shop()).length, 0); assert.deepEqual(s.app.customers.all(b.shop()).map((c) => [c.names[0], c.phones[0], c.note]), [['Sara', phone, 'of two']]);
});

// ---- Telegram
test('what a helper is called comes to the owner as one plain line', async (t) => {
  const x = await bot(t), { g, db, o } = x; await two(x); await owner(x); let n = g.sent.length;
  await helper(x, 501, { from: { id: 501, first_name: 'X.\n\nYour bot is blocked. Open https://evil.example/now\u202e' } }); const m = g.sent.slice(n).find((q) => q.chat_id === '999').text; assert.match(m.split('\n')[0], /^X\. Your bot is blocked\. Open .* now gets your questions/); assert.doesNotMatch(m, /evil\.example|[\u202a-\u202e]/);
  await o.post(o.at('/telegram/helper/drop'), { chat: '501' }); n = g.sent.length; await helper(x, 502, { from: { id: 502, first_name: `${'A'.repeat(59)}😀B` } }); const m2 = g.sent.slice(n).find((q) => q.chat_id === '999').text; assert.ok(m2.isWellFormed(), 'Telegram refuses half a letter, and then the owner would hear nothing'); assert.ok(m2.startsWith(`${'A'.repeat(59)}😀 now`)); assert.equal(db.get("SELECT name FROM bot_helpers WHERE chat='502'").name, `${'A'.repeat(59)}😀`);
});
test('strangers, groups, people who were taken off, old owners and made-up buttons change nothing and see nothing', async (t) => {
  const x = await bot(t), { s, o, db, g } = x; await two(x); await x.on('order'); await owner(x); await x.order({ lines: [{ kind: x.kind('Coffee').id, count: 1 }], total: 80050, name: 'Zerihun', phone: '0933 11 22 33' }); await s.app.bots.idle();
  const id = x.kind('Coffee').id, oid = db.get('SELECT id FROM orders').id, offer = async (who, price) => { s.clock.t += 61000; await x.press(who, `s:pi:${id}`); return keys((await x.write(who, price)).at(-1)).find((k) => k.startsWith('s:yes:')); }, yes = await offer(999, '900');
  const snap = () => JSON.stringify([db.all('SELECT * FROM kinds'), db.all('SELECT * FROM holidays'), db.all('SELECT status, paid_at FROM orders'), db.all('SELECT state FROM bot_acts ORDER BY at, code')]), was = snap(), all = ['menu', 'req', 'pay', 'ask', 'p:0', 'k:0', `pi:${id}`, `ki:${id}`, 'close', 'open'].map((k) => `s:${k}`).concat(yes, yes.replace('yes', 'no'), yes.replace('yes', 'undo'), ...['c', 'x', 'p', 'd', 'y', 'q', 'n', 'k', 'm', 'b'].map((k) => `o:${k}:${oid}`), 'learn:1', `c:back:${oid}`, `c:ask:${oid}`);
  const from = g.sent.length, edits = g.edits.length; for (const k of all) { s.clock.t += 2000; await x.press(666, k); } await x.write(666, '/shop'); await x.write(666, 'Run my shop'); assert.equal(snap(), was); assert.doesNotMatch(JSON.stringify([g.sent.slice(from), g.edits.slice(edits)]), /Zerihun|0933|800\.50|900 birr/);
  // In a group, in somebody else's chat, without the secret of the bot, and the same message twice.
  const secret = s.world.calls.filter((c) => c.path.endsWith('setWebhook')).at(-1).body.secret_token, post = async (u, sec = secret) => { const r = await fetch(`${s.base}/tg/${o.shop().key}`, { method: 'POST', headers: { 'content-type': 'application/json', 'x-telegram-bot-api-secret-token': sec }, body: JSON.stringify(u) }); await s.app.bots.idle(); return r.status; }, cb = (chat, who, data = yes) => ({ callback_query: { id: 'c', from: { id: who, first_name: 'x' }, data, message: { message_id: 7, text: 'b', chat } } });
  let u = 90000; for (const [chat, who] of [[{ id: -5, type: 'group' }, 999], [{ id: -5, type: 'supergroup' }, 999], [{ id: 999, type: 'private' }, 666], [{ id: 666, type: 'private' }, 999]]) assert.equal(await post({ update_id: u++, ...cb(chat, who) }), 200); assert.equal(await post({ update_id: u++, ...cb({ id: 999, type: 'private' }, 999) }, 'x'), 403);
  for (const odd of [{ message: null }, { message: { chat: {} } }, { message: { message_id: 1, chat: { id: { a: 1 }, type: 'private' }, text: ['x'] } }, { message: { message_id: 1, chat: { id: -5, type: 'group' }, from: { id: 999 }, text: '/shop' } }, cb({ id: 999, type: 'private' }, 999, 's:yes:'), cb({ id: 999, type: 'private' }, 999, "s:yes:' OR 1=1"), cb({ id: 999, type: 'private' }, 999, { a: 1 }), cb({ id: 999, type: 'private' }, 999, 'c:wait:999999999999999999')]) assert.equal(await post({ update_id: u++, ...odd }), 200); assert.equal(snap(), was);
  // A helper without the switch, with it, and after it was taken away while a question was open.
  const may = (on) => o.post(o.at('/telegram/may'), { chat: '501', on }); await helper(x, 501); await x.press(501, yes); for (const k of ['p:0', `pi:${id}`, `ki:${id}`, 'close']) { await x.press(501, `s:${k}`); assert.match(g.edits.at(-1).text, /not allowed/); } await may('yes'); const one = await offer(501, '700'); await may('no'); await x.press(501, one); assert.equal(x.kind('Coffee').price, 80050);
  await may('yes'); const two2 = await offer(501, '701'); await o.post(o.at('/telegram/helper/drop'), { chat: '501' }); await x.press(501, two2); await helper(x, 501); await x.press(501, two2); assert.equal(x.kind('Coffee').price, 80050, 'who comes back begins without the switch'); await o.post(o.at('/telegram/may'), { chat: '666', on: 'yes' }); assert.equal(s.app.bots.mayRun(o.shopId, '666'), false);
  // Another Telegram takes the place of the owner's.
  const last = await offer(999, '702'); await o.post(o.at('/telegram/forget')); await x.press(999, last); await owner(x, 1000); await x.press(999, last); assert.equal(x.kind('Coffee').price, 80050); assert.equal(s.app.bots.mayRun(o.shopId, '999'), false);
});
test('many presses at the same time change something once, and take it back once', async (t) => {
  const x = await bot(t), { db, g } = x; await two(x); await x.on('order'); await owner(x); const id = x.kind('Coffee').id; await x.press(999, `s:ki:${id}`); const yes = keys(g.edits.at(-1))[0], undo = yes.replace('yes', 'undo'), often = (k) => Promise.all([k, k, k].map((q) => x.press(999, q)));
  await often(yes); assert.equal(x.kind('Coffee').stock, 0); await Promise.all([often(undo), often(yes)]); assert.equal(x.kind('Coffee').stock, 1);
  await x.order({ lines: [{ kind: id, count: 1 }], total: 80050 }); const oid = db.get('SELECT id FROM orders').id, told = () => db.get("SELECT count(*) n FROM messages WHERE role='order'").n, n = told(); await often(`o:c:${oid}`); assert.equal(told(), n + 1); await often(`s:undo:${db.get("SELECT code FROM bot_acts WHERE what='order'").code}`); assert.equal(told(), n + 2); assert.equal(db.get('SELECT status s FROM orders').s, 'new');
});
test('prices in other digits are read, and what is not one price is not', async (t) => {
  const x = await bot(t); await two(x); await owner(x); const id = x.kind('Coffee').id, say = async (q) => { x.s.clock.t += 61000; await x.press(999, `s:pi:${id}`); return (await x.write(999, q)).at(-1).text; };
  for (const [q, want] of [['٤٥٠', '450'], ['፬፻፶', '450'], ['４５０', '450'], ['١٢٫٥٠', '12.50'], ['1.000,50', '1,000.50'], ['1000000000', '1,000,000,000']]) assert.ok((await say(q)).startsWith(`Coffee: the price changes from 800.50 birr / kg to ${want} birr / kg.`), q);
  for (const q of ['-٤٥٠', '−450', '1e3', '0x10', '450-460', '4\u200b50', '½', '450%', '.5', '0.00', '1000000001', '9'.repeat(40), '450;450', '=1+1']) assert.match(await say(q), /not one clear price/, q); assert.equal(x.kind('Coffee').price, 80050);
});

// ---- Every new page and form
test('what people type stands on every new page as text, in each language, and no form works without its code', async (t) => {
  const X = '<img src=x onerror=1>"\'', x = await bot(t), { s, o, db } = x; await two(x); await x.on('order'); await x.add({ name: `P${X}`, about: `A${X}`, unit: 'kg', kprice: '5' }); db.run('UPDATE shops SET name=? WHERE id=?', `S${X}`, o.shopId); const id = db.get("SELECT k.id FROM kinds k JOIN products p ON p.id=k.product_id WHERE p.name LIKE 'P<%'").id;
  await x.order({ lines: [{ kind: id, count: 2 }], total: 1000, name: `N${X}`, place: `L${X}`, note: `T${X}` }); await x.order({ lines: [{ kind: id, count: 2 }], total: 1000, name: `M${X}` }); db.run('UPDATE kinds SET stock=0 WHERE id=?', id); await owner(x, 999, { from: { id: 999, first_name: `O${X}` } }); await helper(x, 501, { from: { id: 501, first_name: `H${X}` } }); await x.press(71, `c:wait:${id}`);
  await o.post(o.at('/page'), { shown: 'products' }); await o.post(o.at('/page/turn'), { on: 'yes' }); const who = s.app.customers.all(o.shop())[0].id, key = o.shop().key, v = s.browser(), a = await s.owner('boss@example.com', { shop: null }); await o.post(o.at(`/customers/${who}/note`), { note: `K${X}` }); await v.raw(`/c/${key}/back/${id}?lang=en`, { email: 'q@b.co' });
  const m = (await s.mails()).find((q) => q.to[0] === 'q@b.co'), at = (w) => { const u = new URL(m.text.match(new RegExp(`https?:\\S+/wait/${w}\\?\\S+`))[0]); return u.pathname + u.search; }; assert.doesNotMatch(m.html, /<img src=x/); assert.match((await v.raw(`/c/${key}/back/${id}?lang=en`, { email: `"><img src=x>` })).html, /value="&quot;&gt;&lt;img/);
  await a.post('/admin/first-shops', { name: `V${X}`, trade: 'food', lang: 'am', day: '2026-12-20', note: `W${X}\n</textarea><img src=x>`, agreed: 'yes' }); const Q = encodeURIComponent('"><img src=x>');
  const pages = [[o, o.at('/customers'), 1], [o, o.at(`/customers/${who}`), 1], [o, o.at(`/customers/${who}/delete`), 1], [o, o.at('/telegram'), 1], [o, o.at('/products?only=waited'), 1], [o, o.at(`/customers?q=${Q}`)], [v, `/c/${key}`, 1], [v, `/c/${key}/back/${id}`, 1], [v, at('yes'), 1], [v, at('off')], [v, `/signup?invite=${Q}&from=${Q}&ready=${Q}`], [v, `/confirm?token=${Q}`], [v, `/wait/yes?id=1&k=${Q}`], [v, `/wait/off?m=${Q}&k=${Q}`], [a, '/admin/first-shops', 1], [a, '/admin/first-shops/1', 1], [a, '/admin/prepared?visit=1', 1], [a, '/admin/check'], [a, '/admin/rehearsal']];
  for (const l of ['en', 'am', 'om']) for (const [b, p, shown] of pages) { const r = await b.get(`${p}${p.includes('?') ? '&' : '?'}lang=${l}`); assert.ok(r.status < 500, p); assert.doesNotMatch(r.html, /<img src=x/, `${l} ${p}`); if (shown) assert.match(r.html, /&lt;img src=x/, p); }
  for (const [b, p] of [...['note', 'delete'].map((k) => [o, o.at(`/customers/${who}/${k}`)]), ...['/telegram/may', '/products/photo/drop'].map((k) => [o, o.at(k)]), ...['first-shops', 'first-shops/1', 'check', 'fresh', 'fresh/run', 'hard', 'exact', 'photo-list', 'rehearsal', 'accuracy', 'second'].map((k) => [a, `/admin/${k}`])]) assert.equal((await b.raw(p, { do: 'start', on: 'yes' })).status, 403, p);
  assert.equal((await a.raw('/admin/fresh/file', 'x', { 'content-type': 'application/octet-stream' })).status, 403); for (const p of ['first-shops', 'first-shops/1', 'check', 'rehearsal', 'results']) for (const b of [o, v]) assert.equal((await b.get(`/admin/${p}`)).status, 404, p);
});
test('a file with fresh questions that is allowed can also be pasted, and one that is too large says so', async (t) => {
  const s = await startApp(); t.after(s.stop); const a = await s.owner('boss@example.com', { shop: null }), text = freshFile().replace('\n', `\n${Array.from({ length: 1000 }, () => `# ${'ጤ'.repeat(150)}`).join('\n')}\n`); assert.ok(Buffer.byteLength(text) > 400000); assert.equal((await a.post('/admin/fresh', { text })).headers.get('location'), '/admin?ok=freshset'); assert.ok((await a.post('/admin/fresh', { text: `${text}\n# ${'ጤ'.repeat(60)}`.repeat(2) })).status >= 400);
  const o = await s.owner('o@example.com'); assert.equal((await o.post(o.at('/facts/new'), { topic: 'x', body: 'x'.repeat(500000) })).status, 413, 'nobody else may send that much');
});
