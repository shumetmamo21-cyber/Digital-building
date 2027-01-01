import test from 'node:test';
import assert from 'node:assert/strict';
import { startApp } from './helpers.js';

const PW = 'correct horse battery', DAY = 86400000;
const linkIn = (m, p) => m.text.match(new RegExp(`/${p}\\?token=([\\w-]+)`))?.[1];

test('sign up, confirm, sign out, sign in', async (t) => {
  const s = await startApp(); t.after(s.stop);
  const b = s.browser();
  assert.equal((await b.get('/app')).headers.get('location'), '/login');
  for (const [f, why] of [[{ email: 'bad', password: PW, agree: 'yes' }, /check the email/], [{ email: 'a@b.co', password: 'short', agree: 'yes' }, /10 characters/], [{ email: 'a@b.co', password: 'aaaaaaaaaaaa', agree: 'yes' }, /harder to guess/], [{ email: 'a@b.co', password: PW }, /tick the box/]]) {
    const r = await b.post('/signup', f); assert.equal(r.status, 422); assert.match(r.html, why);
  }
  assert.match((await b.post('/signup', { email: ' A@B.co ', password: PW, agree: 'yes' })).html, /Check your email/);
  const [m] = await s.mails(); assert.equal(m.to[0], 'a@b.co');
  assert.equal((await b.post('/login', { email: 'a@b.co', password: PW })).status, 403, 'no way in before the address is confirmed');
  const token = linkIn((await s.mails()).at(-1), 'confirm');
  assert.equal((await b.post('/confirm', { token: linkIn(m, 'confirm'), password: PW })).status, 410, 'an older link stops working when a new one is sent');
  assert.equal((await b.post('/confirm', { token, password: 'wrong password' })).status, 422);
  s.clock.t += DAY;
  const r = await b.post('/confirm', { token, password: PW }); assert.equal(r.headers.get('location'), '/app?ok=welcome');
  assert.match(r.headers.get('set-cookie'), /HttpOnly; SameSite=Lax/);
  assert.equal(s.db.get('SELECT trial_ends_at t FROM accounts WHERE email=?', 'a@b.co').t, s.clock.t + 14 * DAY, 'the trial starts at confirmation');
  assert.equal((await b.post('/confirm', { token, password: PW })).status, 410, 'a link works once');
  assert.equal((await b.get('/app')).headers.get('location'), '/app/new');
  const old = new Map(b.jar); await b.post('/logout'); assert.equal((await b.get('/app')).headers.get('location'), '/login');
  for (const [k, v] of old) b.jar.set(k, v); assert.equal((await b.get('/app')).headers.get('location'), '/login', 'an old cookie is useless after signing out'); b.jar.clear();
  assert.equal((await b.post('/login', { email: 'a@b.co', password: 'nope nope nope' })).status, 401);
  assert.equal((await b.post('/login', { email: 'A@b.co', password: PW })).headers.get('location'), '/app');
  s.clock.t += 31 * DAY; assert.equal((await b.get('/app')).headers.get('location'), '/login', 'sessions end');
});

test('nobody can find out who has an account, or take one over', async (t) => {
  const s = await startApp(); t.after(s.stop);
  await s.owner('real@example.com', { shop: null }); const b = s.browser();
  const pages = []; for (const email of ['real@example.com', 'ghost@example.com']) pages.push((await b.post('/signup', { email, password: 'another good password', agree: 'yes' })).html.replaceAll(email, 'X'));
  assert.equal(pages[0], pages[1]);
  assert.match((await s.mails()).filter((m) => m.to[0] === 'real@example.com').at(-1).text, /already have an account/);
  assert.equal((await b.post('/login', { email: 'real@example.com', password: 'another good password' })).status, 401, 'signing up again does not change the password');
  assert.equal((await b.post('/login', { email: 'real@example.com', password: PW })).status, 303);
  const c = s.browser(), f = []; for (const email of ['real@example.com', 'ghost2@example.com']) f.push((await c.post('/forgot', { email })).html); assert.equal(f[0], f[1]);
  assert.equal((await c.post('/login', { email: 'demo@demo.invalid', password: 'none' })).status, 401);
});

test('resetting a password signs out every device', async (t) => {
  const s = await startApp(); t.after(s.stop);
  const o = await s.owner(), b = s.browser();
  await b.post('/forgot', { email: 'owner@example.com' }); const token = linkIn((await s.mails()).at(-1), 'reset');
  assert.equal((await b.get(`/reset?token=${token}`)).status, 200); assert.equal((await b.get('/reset?token=x')).status, 410);
  assert.equal((await b.post('/reset', { token, password: 'short' })).status, 422);
  assert.equal((await b.post('/reset', { token, password: 'a brand new password' })).status, 303);
  assert.equal((await o.get('/app')).headers.get('location'), '/login'); assert.equal((await s.browser().post('/reset', { token, password: 'a brand new password' })).status, 410);
  await b.post('/forgot', { email: 'owner@example.com' }); s.clock.t += 3601000; assert.equal((await b.get(`/reset?token=${linkIn((await s.mails()).at(-1), 'reset')}`)).status, 410, 'the link ends after an hour');
  const r = await b.post('/app/account/password', { old: 'wrong', new: 'yet another password' }); assert.equal(r.status, 422);
  assert.equal((await b.post('/app/account/password', { old: 'a brand new password', new: 'yet another password' })).status, 303); assert.equal((await b.get('/app/account')).status, 200);
});

test('password guessing is slowed down', async (t) => {
  const s = await startApp({ env: { TRUST_PROXY_HOPS: '1' } }); t.after(s.stop);
  await s.owner('v@example.com', { shop: null }); const codes = [];
  for (let i = 0; i < 12; i++) codes.push((await s.browser().post('/login', { email: 'v@example.com', password: `guess number ${i}` }, { 'x-forwarded-for': `5.5.5.${i}` })).status);
  assert.deepEqual(codes.slice(9), [401, 429, 429], 'also when each guess comes from a new address');
});

test('forms from other websites are refused', async (t) => {
  const s = await startApp(); t.after(s.stop);
  const o = await s.owner(), csrf = await o.csrf(), p = o.at('/facts'), f = { topic: 'T', body: 'B' };
  assert.equal((await o.raw(p, { ...f, _csrf: csrf }, { origin: 'https://evil.example' })).status, 403);
  assert.equal((await o.raw(p, { ...f, _csrf: csrf }, { origin: 'null' })).status, 403);
  assert.equal((await o.raw(p, f)).status, 403, 'no token'); assert.equal((await o.raw(p, { ...f, _csrf: 'x' })).status, 403);
  const other = await s.owner('other@example.com', { shop: null }); assert.equal((await o.raw(p, { ...f, _csrf: await other.csrf() })).status, 403, 'someone else’s token');
  assert.equal((await o.raw(p, JSON.stringify(f), { 'content-type': 'application/json' })).status, 415);
  assert.equal((await o.raw(p, { ...f, _csrf: csrf })).status, 303);
  assert.equal((await s.browser().raw(p, f)).status, 401);
});

test('a customer can never see or change another customer’s data', async (t) => {
  const s = await startApp(); t.after(s.stop);
  const a = await s.owner('a@example.com'), b = await s.owner('b@example.com', { shop: 'Rival', website: 'rival.example' }), A = a.shop();
  await s.widget(A, 'ask', { question: 'Secret question about unicorns?' });
  s.db.run("INSERT INTO channels(shop_id,kind,title,chat_id,created_at) VALUES(?,'reminder','Facebook','facebook',0)", A.id);
  const id = (tbl) => s.db.get(`SELECT id FROM ${tbl} WHERE shop_id=? LIMIT 1`, A.id).id;
  await a.post(a.at('/posts/new'), { body: 'Private plan', do: 'draft' });
  const ids = { facts: id('facts'), questions: id('questions'), chats: id('chats'), posts: id('posts'), channels: id('channels') };
  await a.post(a.at('/products/new'), { name: 'Unicorns', kid: '', kprice: '450', kstock: '0', do: 'save' }); await a.post(a.at('/products/settings'), { asks: 'order', currency: 'ETB' }); ids.products = id('products'); ids.kinds = s.db.get('SELECT id FROM kinds').id;
  await s.widget(A, 'order', { lang: 'en', idem: 'aaaaaaaaaaaaaaaaaaaaaaaa', kind: 'order', currency: 'ETB', name: 'unicorns fan', phone: '0911 234567', place: 'Bole', total: 45000, lines: [{ kind: ids.kinds, count: 1 }] }); ids.orders = id('orders');
  s.db.run('INSERT INTO finds(shop_id,data,at) VALUES(?,?,1)', A.id, JSON.stringify({ facts: [{ topic: 'Secret', body: 'unicorns', from: '' }], dropped: 0, pages: [] }));
  const photo = s.app.posts.savePhoto(A.id, Buffer.concat([Buffer.from([0xff, 0xd8, 0xff, 0xe0]), Buffer.alloc(20)]));
  s.config.ai.photoList = true; s.app.lists.keep(s.db.get('SELECT * FROM shops WHERE id=?', A.id), 'image/jpeg', Buffer.alloc(20), { lines: [{ name: 'unicorns', kind: '', said: '5', unit: '', stock: 1, clear: true }], more: false }); const paper = s.db.get('SELECT photo FROM photo_lists WHERE shop_id=?', A.id).photo;
  const snap = () => JSON.stringify(['shops', 'facts', 'questions', 'chats', 'posts', 'channels', 'targets', 'products', 'kinds', 'orders', 'order_lines', 'finds', 'pay', 'areas', 'books', 'services', 'bots', 'bot_helpers', 'customer_notes', 'waits', 'photo_lists'].map((x) => s.db.all(`SELECT * FROM ${x}`))), before = snap();
  // Every owner route, tried both on the other shop and on the other shop's items through one's own shop.
  const gets = ['/products/table', '/requests/table', '', '/facts', `/facts/${ids.facts}`, `/facts/${ids.facts}/clear`, '/try', '/questions', '/chats', `/chats/${ids.chats}`, '/report', '/install', '/settings', '/posts', '/posts/new', `/posts/${ids.posts}`, '/channels', '/facts/start', '/facts/find', '/telegram', '/more', '/poster', `/photos/${photo}`, '/products', '/products/new', '/products/many', `/products/${ids.products}`, '/requests', '/start', '/start?at=try', '/start?at=share', '/facts/check', '/page', '/page/preview', '/pay', '/delivery', '/bookings', '/bookings/setup', '/closed', `/requests/${ids.orders}/time`, '/requests/write', '/customers', `/customers/r${ids.orders}`, `/customers/r${ids.orders}/delete`, '/products/photo/check', `/products/photo/${paper}`];
  const posts = ['/pay/again', '/page/truth', '/start', '/start/try', '/facts', '/facts/bulk', `/facts/${ids.facts}`, `/facts/${ids.facts}/delete`, `/facts/${ids.facts}/post`, `/facts/${ids.facts}/clear`, `/facts/${ids.facts}/keep`, `/facts/${ids.facts}/both`, `/facts/${ids.facts}/still`, '/try', `/questions/${ids.questions}`, `/questions/${ids.questions}/dismiss`, `/chats/${ids.chats}/delete`, '/settings', '/delete', '/posts/new', `/posts/${ids.posts}`, `/posts/${ids.posts}/delete`, `/posts/${ids.posts}/retry`, `/posts/${ids.posts}/copy`, '/photos', '/channels/telegram', '/channels/reminder', '/facts/start', '/facts/find', '/facts/found', '/posts/write', '/posts/week', `/posts/${ids.posts}/plan`, '/telegram', '/telegram/stop', '/telegram/forget', '/telegram/helper', '/telegram/helper/drop', '/closed', '/closed/over', `/channels/${ids.channels}/delete`, '/products/settings', `/products/stock/${ids.kinds}`, '/products/new', '/products/many', '/products/file', '/products/save', `/products/${ids.products}`, `/products/${ids.products}/delete`, `/requests/${ids.orders}`, `/requests/${ids.orders}/forget`, `/requests/${ids.orders}/pay`, `/requests/${ids.orders}/time`, '/requests/write', '/pay', '/delivery', '/delivery/fact', '/bookings/add', '/bookings/setup', '/page', '/page/turn', '/telegram/may', `/customers/r${ids.orders}/note`, `/customers/r${ids.orders}/delete`, '/products/photo', '/products/photo/drop'];
  const form = { topic: 'x', body: 'x', bulk: 'a: b', q: 'x', reply: 'x', name: 'x', sure: A.name, do: 'draft', token: `12345678:${'a'.repeat(35)}`, chat: '@x', network: 'x', stock: 'no', from: 'new', to: 'cancelled', kprice: '1', do: 'save', n: 'x', on: '0', go: 'share', drop: 'yes', act: 'ask', amount: '1', telebirr: '0911223344', telebirrName: 'x', password: 'correct horse battery', kind: 'visit', day: '2026-12-22', time: '10:00', from1: '09:00', to1: '18:00', places: '1' };
  for (const p of gets) { const r = await b.get(`/app/s/${A.id}${p}`); assert.equal(r.status, 404, `GET ${p}`); assert.ok(!r.html.includes('unicorns')); }
  for (const p of posts) assert.equal((await b.post(`/app/s/${A.id}${p}`, form, { 'x-csrf': await b.csrf() })).status, 404, `POST ${p}`);
  for (const p of gets.filter((x) => /\d/.test(x) || x.includes('photos') || x.includes(paper))) assert.equal((await b.get(b.at(p))).status, 404, `GET through own shop ${p}`);
  for (const p of posts.filter((x) => /\d/.test(x))) assert.equal((await b.post(b.at(p), form)).status, 404, `POST through own shop ${p}`);
  assert.equal(snap(), before, 'nothing changed');
  // "Keep this one" deletes the other fact. The other one can't be a rival's.
  const own = s.db.get('SELECT id FROM facts WHERE shop_id=?', b.shop().id).id; for (const p of ['keep', 'both']) await b.post(b.at(`/facts/${own}/${p}`), { other: String(ids.facts) }); assert.ok(s.db.get('SELECT 1 n FROM facts WHERE id=?', ids.facts)); assert.equal(s.db.get('SELECT count(*) n FROM pairs').n, 0);
  // A post can't be aimed at someone else's channel.
  await b.post(b.at('/posts/new'), { body: 'hi', channel: String(ids.channels), do: 'draft' }); assert.equal(s.db.get('SELECT count(*) n FROM targets WHERE channel_id=?', ids.channels).n, 0);
  const mine = JSON.parse((await b.get('/app/account/data')).html); assert.equal(mine.shops.length, 1); assert.ok(!JSON.stringify(mine).includes('unicorns')); assert.ok(!JSON.stringify(mine).includes('token_enc'));
  // Every shop route that exists is in the lists above.
  const known = new Set([...gets.map((p) => 'GET ' + p), ...posts.map((p) => 'POST ' + p)].map((p) => p.replace(/\/\d+/g, '/:id').replace(/customers\/r\d+/, 'customers/:who').replace(/photos\/.+/, 'photos/:name').replace(`photo/${paper}`.replace(/\/\d+/g, '/:id'), 'photo/:name')));
  for (const r of s.app.router.routes.filter((r) => r.source.startsWith('/app/s/:shop'))) assert.ok(known.has(`${r.method} ${r.source.replace('/app/s/:shop', '')}`), `not tested: ${r.method} ${r.source}`);
});

test('every page of an owner opens, and shows no unescaped input', async (t) => {
  const s = await startApp(); t.after(s.stop);
  const evil = '<img src=x onerror=alert(1)>"\'', o = await s.owner('o@example.com', { shop: `Shop ${evil}`, facts: [[evil, evil], ['B', 'b'], ['C', 'c']] }), shop = o.shop();
  await o.post(o.at('/settings'), { name: `Shop ${evil}`, domains: 'weyra.example', timezone: 'UTC', language: 'auto', color: '#112233', welcome: evil, suggestions: evil, chat_on: 'yes' });
  const r = await s.widget(shop, 'ask', { question: evil }); await s.widget(shop, 'rate', { chat: r.data.chat, id: r.data.id, helpful: false });
  await s.widget(shop, 'ask', { question: `Unknown ${evil} zebra` });
  await o.post(o.at('/products/new'), { name: evil, about: evil, unit: evil, kid: '', kprice: '5', kstock: '0', do: 'save' }); await o.post(o.at('/page'), { line: evil, place: evil, shown: ['products', 'place', 'phone', 'hours'], from1: '08:00', to1: '09:00', do: 'save' }); await o.post(o.at('/page/turn'), { on: 'yes' });
  await o.post(o.at('/channels/reminder'), { network: 'facebook' }); const ch = s.db.get('SELECT id FROM channels').id;
  await o.post(o.at('/posts/new'), { body: evil, channel: String(ch), do: 'now' }); await o.post(o.at('/posts/new'), { body: evil, channel: String(ch), do: 'plan', date: '2026-12-22', time: '10:00' }); await s.app.posts.run();
  const [p1, p2] = s.db.all('SELECT id FROM posts ORDER BY id').map((p) => p.id), chat = s.db.get('SELECT id FROM chats').id, fact = s.db.get('SELECT id FROM facts WHERE shop_id=?', shop.id).id;
  for (const p of ['', '/facts', `/facts/${fact}`, '/try', '/questions', '/chats', `/chats/${chat}`, '/report', '/install', '/settings', '/posts', '/posts/new', `/posts/${p1}`, `/posts/${p2}`, '/channels', '/facts/start', '/facts/find', '/telegram', '/more', '/poster', '/products', '/page', '/page/preview'].map(o.at).concat('/app/account', '/app/billing', `/c/${shop.key}`, `/c/${shop.key}?q=${encodeURIComponent(evil)}`, `/c/${shop.key}/chat`)) {
    const g = await o.get(p); assert.equal(g.status, 200, p); assert.ok(!g.html.includes('<img src=x'), p); // The secret of a form is random letters, and about once in 6,000 times they spell "NaN".
    assert.ok(!/undefined|\[object|NaN/.test(g.html.replace(/(name="_csrf" value=")[\w-]+/g, '$1')), p);
    assert.match(g.headers.get('content-security-policy'), /script-src 'self'/); const tags = (g.html.replace(/"[^"]*"/g, '""').match(/<[^>]+>/g) || []).join('\n'); assert.ok(!/<script>|<style|\son\w+=|\sstyle=/.test(tags), `${p} has no inline code`);
    const ids = [...g.html.matchAll(/ id="([^"]+)"/g)].map((m) => m[1]); assert.equal(new Set(ids).size, ids.length, `${p} has unique ids`);
    for (const m of g.html.matchAll(/<label[^>]* for="([^"]+)"/g)) assert.ok(ids.includes(m[1]), `${p}: label for ${m[1]}`);
  }
  assert.match((await o.post(o.at('/try'), { q: evil })).html, /&lt;img src=x/);
});

test('facts: add, change, delete, add many, and plan limits', async (t) => {
  const s = await startApp(); t.after(s.stop);
  const o = await s.owner('o@example.com', { facts: [] }), all = () => s.db.all('SELECT topic, body FROM facts WHERE shop_id=? ORDER BY id', o.shopId);
  await o.post(o.at('/facts'), { topic: ' Hours ', body: 'Open\r\n9 to 5' }); assert.deepEqual({ ...all()[0] }, { topic: 'Hours', body: 'Open\n9 to 5' });
  assert.equal((await o.post(o.at('/facts'), { topic: 'x', body: '' })).status, 422);
  const id = s.db.get('SELECT id FROM facts WHERE shop_id=?', o.shopId).id; await o.post(o.at(`/facts/${id}`), { topic: 'Hours', body: '10 to 6' }); assert.equal(all()[0].body, '10 to 6');
  const bad = await o.post(o.at('/facts/bulk'), { bulk: 'Delivery: Two days\nno colon here' }); assert.equal(bad.status, 422); assert.match(bad.html, /Line 2/); assert.equal(all().length, 1);
  await o.post(o.at('/facts/bulk'), { bulk: 'Delivery: Two days: always\n\nማድረስ፡ በ2 ቀን' }); assert.deepEqual(all().slice(1).map((f) => ({ ...f })), [{ topic: 'Delivery', body: 'Two days: always' }, { topic: 'ማድረስ', body: 'በ2 ቀን' }]);
  await o.post(o.at(`/facts/${id}/delete`)); assert.equal(all().length, 2);
  const many = await o.post(o.at('/facts/bulk'), { bulk: Array.from({ length: 149 }, (_, i) => `T${i}: b`).join('\n') }); assert.equal(many.status, 422); assert.match(many.html, /150 facts/); assert.equal(all().length, 2, 'all or nothing');
  for (let i = 0; i < 14; i++) await o.post(o.at('/facts'), { topic: `L${i}`, body: 'x'.repeat(1500) }); assert.match((await o.post(o.at('/facts'), { topic: 'L', body: 'x'.repeat(1500) })).html, /Your facts are full/);
  assert.equal((await o.post('/app/new', { name: 'Second', timezone: 'UTC' })).status, 403, 'the trial has one shop');
  const d = await o.post(o.at('/delete'), { sure: 'wrong' }); assert.equal(d.status, 422); await o.post(o.at('/delete'), { sure: 'Weyra Home' }); assert.equal(o.shop(), undefined); assert.equal(all().length, 0);
});
test('settings are checked', async (t) => {
  const s = await startApp(); t.after(s.stop);
  const o = await s.owner(), good = { name: 'N', domains: 'https://www.Shop.example/x\nmünchen.example shop.example', timezone: 'Europe/Paris', language: 'fr', color: '#FFB400', side: 'left', suggestions: 'a\nb\nc\nd\ne', chat_on: 'yes' };
  await o.post(o.at('/settings'), good); const x = o.shop(); assert.deepEqual(JSON.parse(x.domains), ['shop.example', 'xn--mnchen-3ya.example']); assert.equal(JSON.parse(x.suggestions).length, 4); assert.equal(x.color, '#ffb400'); assert.equal(x.mail_report, 0); assert.equal(x.show_badge, 1, 'the trial keeps our name');
  const c = await s.widget(x, 'config', null, { origin: 'https://shop.example' }); assert.equal(c.data.ink, '#12151c', 'dark text on a light color'); assert.equal(c.data.lang, 'fr'); assert.ok(c.data.badge);
  for (const bad of [{ name: '' }, { domains: 'not a domain!' }, { domains: 'localhost' }, { timezone: 'x' }, { language: 'xx' }, { color: 'red' }, { color: '#12345g' }]) assert.equal((await o.post(o.at('/settings'), { ...good, ...bad })).status, 422, JSON.stringify(bad));
});
test('deleting an account removes everything', async (t) => {
  const s = await startApp(); t.after(s.stop);
  const o = await s.owner(); await s.widget(o.shop(), 'ask', { question: 'unknown thing?' }); await o.post(o.at('/channels/reminder'), { network: 'x' }); await o.post(o.at('/posts/new'), { body: 'p', channel: '1', do: 'draft' });
  assert.equal((await o.post('/app/account/delete', { password: 'wrong' })).status, 422);
  assert.equal((await o.post('/app/account/delete', { password: PW })).headers.get('location'), '/login?ok=closed');
  for (const tbl of ['sessions', 'questions', 'chats', 'messages', 'posts', 'targets', 'channels', 'usage', 'outbox', 'askers']) assert.equal(s.db.get(`SELECT count(*) n FROM ${tbl}`).n, 0, tbl); assert.equal(s.db.get('SELECT count(*) n FROM shops').n, 1, 'only the demo is left');
});
test('the admin page is for the admin alone', async (t) => {
  const s = await startApp(); t.after(s.stop);
  const o = await s.owner(), boss = await s.owner('boss@example.com', { shop: 'Boss', website: '' });
  for (const p of ['/admin']) { assert.equal((await o.get(p)).status, 404); assert.equal((await s.browser().get(p)).status, 404); }
  for (const p of ['test-ai', 'test-mail', 'accuracy', 'polar', 'backup', 'details', 'ai', 'email', 'address', 'payments', 'legal', 'open', 'free/2'].map((x) => '/admin/' + x)) assert.equal((await o.post(p, { password: PW })).status, 404);
  const r = await boss.get('/admin'); assert.equal(r.status, 200); assert.match(r.html, /owner@example\.com/); assert.match(r.html, /Set up your app/);
  assert.equal((await boss.post('/admin/test-ai')).status, 200); await boss.post('/admin/test-mail'); assert.equal((await s.mails()).at(-1).subject, 'Melsi test email');
  await boss.post('/admin/accuracy'); await s.app.accuracyTest; const acc = (await boss.get('/admin')).html; assert.match(acc, /of \d+ right/); assert.match(acc, /says nothing about accuracy/); assert.ok(!/undefined|NaN/.test(acc.replace(/value="[\w-]{20,}"/g, ""))); assert.equal(s.db.get('SELECT count(*) n FROM shops').n, 3, 'the test never touches real shops');
  assert.match((await boss.post('/admin/backup', { password: 'no' })).html, /not right/); const f = await boss.post('/admin/backup', { password: PW }); assert.match(f.html, /^SQLite format 3/);
});
test('public pages and safe headers', async (t) => {
  const s = await startApp(); t.after(s.stop);
  const b = s.browser();
  for (const p of ['/', '/pricing', '/guides', '/guides/start', '/guides/facts', '/guides/website', '/guides/telegram', '/guides/posts', '/guides/plans', '/privacy', '/terms', '/login', '/signup', '/forgot']) {
    const r = await b.get(p); assert.equal(r.status, 200, p); assert.ok(!/undefined|\[object|NaN/.test(r.html.replace(/value="[\w-]{20,}"/g, "")), p); assert.equal(r.headers.get('x-frame-options'), 'DENY'); assert.ok(!/<script>|<style|style="/.test(r.html), p);
    for (const [, h] of r.html.matchAll(/(?:href|src)="(\/[^"#?]*)/g)) assert.ok([200, 303].includes((await b.get(h)).status), `${p} links to ${h}`);
  }
  assert.match((await b.get('/terms')).html, /Draft for review/); assert.equal((await b.get('/nope')).status, 404); assert.equal((await b.get('/%E0%A4%A')).status, 404); assert.equal((await b.get('/guides/constructor')).status, 404); assert.equal((await b.get('/../package.json')).status, 404);
  assert.equal((await b.get('/c/%E0%A4%A')).status, 400); assert.equal((await fetch(s.base + '/app.css', { headers: { 'if-none-match': (await fetch(s.base + '/app.css')).headers.get('etag') } })).status, 304);
  assert.equal((await fetch(s.base + '/pricing', { method: 'HEAD' })).status, 200); assert.equal((await fetch(s.base + '/pricing', { method: 'DELETE' })).status, 405); assert.match((await b.get('/sitemap.xml')).html, /guides\/telegram/);
});
