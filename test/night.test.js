// What an attack on the newest parts found, and what five people stumbled over who used the whole app.
import test from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import fs from 'node:fs';
import { openPage } from './page.js';
import { bot, keys, shop, two } from './shop.js';
import { fold, has, sift, wordsOf } from '../src/find.js';

const PAGE = { line: '', phone: '0911 23 45 67', place: 'Bole', shown: ['products', 'phone', 'place'], do: 'save' }, DAY = 86400000;
const keyOf = (r) => new URL(r.headers.get('location'), 'http://x').searchParams.get('undo');

test('what anybody may keep a copy of never carries a sign-in', async (t) => {
  const x = await shop(t), { s, o } = x, key = o.shop().key; await x.add({ name: 'Pot', kprice: '5' }); await o.post(o.at('/page'), PAGE); await o.post(o.at('/page/turn'), { on: 'yes' }); s.clock.t += 20 * DAY;
  // After a while, the sign-in is made longer. That belongs on the owner's pages only.
  for (const p of [`/c/${key}/look.css`, `/c/${key}/card.png`, '/app.webmanifest', '/widget.js']) { const r = await o.get(p); assert.equal(r.status, 200, p); if (/^public/.test(r.headers.get('cache-control') || '')) assert.equal(r.headers.get('set-cookie'), null, p); }
  assert.match((await o.get('/app/account')).headers.get('set-cookie') || '', /session/, 'an own page still makes it longer');
});

test('a sign that stands for a whole sentence never holds the search up', async () => {
  const odd = '\ufdfa'.repeat(1000), t = performance.now(); for (let i = 0; i < 300; i++) fold(odd); assert.ok(performance.now() - t < 1500);
  assert.ok(has(wordsOf('cafe'), 'Café')); assert.ok(has(wordsOf('123'), '１２３')); assert.ok(has(wordsOf('ሃገር'), 'ሀገር'));
  // A long list is looked through in steps, with a break in between.
  let breaks = 0, on = true; const beat = () => { breaks++; if (on) setImmediate(beat); }; setImmediate(beat);
  const hits = await sift(Array.from({ length: 4000 }, (_, i) => i), () => 500, (i) => i % 2 === 0); on = false; assert.equal(hits.length, 2000); assert.ok(breaks > 5, `${breaks} breaks`);
});

test('somebody who opens a public page again and again is slowed down, and nobody else is', async (t) => {
  const x = await shop(t), { s, o } = x; await two(x); await o.post(o.at('/page'), PAGE); await o.post(o.at('/page/turn'), { on: 'yes' }); const u = `/c/${o.shop().key}`, v = s.browser();
  const long = []; for (let i = 0; i < 31; i++) long.push((await v.get(`${u}?n=1000`)).status); assert.equal(long.filter((c) => c === 200).length, 30); assert.equal(long.at(-1), 429); assert.equal((await v.get(u)).status, 200, 'the normal page still opens');
  let last; for (let i = 0; i < 215; i++) last = (await v.get(u)).status; assert.equal(last, 429); s.clock.t += 61000; assert.equal((await v.get(u)).status, 200);
});

test('many saves at once never go past what the plan allows', async (t) => {
  const x = await shop(t), { s, o, db } = x; db.run('DELETE FROM facts'); s.app.ai.fits = async () => { await new Promise((r) => { setTimeout(r, 15); }); return true; };
  const csrf = await o.csrf(), size = () => db.get('SELECT coalesce(sum(length(topic)+length(body)),0) c FROM facts').c, most = 20000;
  await Promise.all(Array.from({ length: 20 }, (_, i) => o.raw(o.at('/facts'), { _csrf: csrf, topic: `F${i}`, body: `Fact ${i} ${'word '.repeat(270)}` }))); assert.ok(size() <= most, `${size()}`); assert.ok(size() > 15000);
  // Deleted, the room used for something else, and then all taken back at once.
  const keys = []; for (const f of db.all('SELECT id FROM facts')) keys.push(keyOf(await o.post(o.at(`/facts/${f.id}/delete`)))); for (let i = 0; i < 8; i++) await o.post(o.at('/facts'), { topic: `G${i}`, body: `Other ${i} ${'text '.repeat(270)}` });
  const all = await Promise.all(keys.map((key) => o.raw('/app/undo', { _csrf: csrf, key, at: '/app' }))); assert.ok(size() <= most, `${size()}`); assert.ok(all.some((r) => /undone/.test(r.headers.get('location'))) && all.some((r) => /undofull/.test(r.headers.get('location'))));
});

test('a few accounts can never take the undo away from everybody else', async (t) => {
  const x = await shop(t), { s, o, db } = x, pic = { data: Buffer.alloc(12e6) }, read = s.app.posts.readPhoto; s.app.posts.readPhoto = () => pic; t.after(() => { s.app.posts.readPhoto = read; });
  const add = (n) => db.get('SELECT * FROM facts WHERE id=?', db.run('INSERT INTO facts(shop_id,topic,body,created_at,updated_at) VALUES(?,?,?,0,0)', o.shopId, n, 'x').lastInsertRowid), drop = (account, n) => { const f = add(n); return s.app.undo.remove({ account: { id: account } }, o.shop(), 'fact', f, () => db.run('DELETE FROM facts WHERE id=?', f.id), { photo: 'p' }); };
  const first = []; for (let a = 101; a < 108; a++) for (const n of [1, 2]) first.push([a, drop(a, `${a}-${n}`)]); const mine = drop(1, 'mine'); assert.ok(mine); assert.ok(s.app.undo.left(mine, 1) > 0); assert.ok(first.filter(([a, k]) => s.app.undo.left(k, a) > 0).length >= 10);
});

test('the photo of a product is there only while a customer can see the product', async (t) => {
  const x = await shop(t), { s, o, db } = x, photo = s.app.posts.savePhoto(o.shopId, Buffer.concat([Buffer.from([0xff, 0xd8, 0xff, 0xe0]), crypto.randomBytes(40)])), at = `/w/v1/${o.shop().key}/photo/${photo}`, see = async () => { const r = await fetch(s.base + at); return [r.status, r.headers.get('cache-control')]; };
  await x.add({ name: 'Secret pot', kprice: '5', photo }); assert.equal((await see())[0], 404, 'no page and no orders yet');
  await o.post(o.at('/page'), PAGE); await o.post(o.at('/page/turn'), { on: 'yes' }); assert.deepEqual(await see(), [200, 'public, max-age=3600']); db.run('UPDATE products SET on_page=0'); assert.equal((await see())[0], 404, 'left out of the page');
  await x.on('order'); assert.equal((await see())[0], 200, 'on the list for ordering'); db.run('UPDATE shops SET chat_on=0'); assert.equal((await see())[0], 404); db.run('UPDATE products SET on_page=1'); assert.equal((await see())[0], 200); db.run("UPDATE accounts SET paused_at=1, paused_reason='x'"); assert.equal((await see())[0], 404);
});

test('the page for the phone can be found on a phone, and Home speaks of it until it is used', async (t) => {
  const x = await shop(t), { o, db } = x; assert.match((await o.get(o.at('/more'))).html, /href="\/app\/phone"/); assert.match((await o.get(o.at(''))).html, /Hear of new questions on your phone[\s\S]*href="\/app\/phone"/);
  db.run("INSERT INTO phones(account_id,cookie_hash,endpoint,p256dh,auth,created_at) SELECT id,'c','https://fcm.googleapis.com/x','a','b',0 FROM accounts WHERE email='owner@example.com'"); assert.match((await o.get(o.at(''))).html, /Hear of new questions on your phone<\/b><span class="soft"> Done/);
});

test('after the trial, no page sends anybody in a circle, whether plans are open or not', async (t) => {
  const x = await shop(t), { s, o, db } = x; db.run('UPDATE accounts SET trial_ends_at=?', s.clock.t - DAY); assert.match((await o.get(o.at(''))).html, /<a href="\/app\/billing">Pick a plan<\/a>/);
  let h = (await o.get('/app/billing')).html; assert.doesNotMatch(h, /<a href="\/app\/billing">Pick a plan/); s.app.sale.set('starter', false); s.app.sale.set('growth', false); s.app.sale.set('pro', false); h = (await o.get('/app/billing')).html;
  assert.match(h, /Paid plans are not open yet, so there is nothing to pick here/); assert.doesNotMatch(h, /<h2>Plans<\/h2>|If you pick a plan now/); h = (await s.browser().get('/')).html; assert.doesNotMatch(h, /Then pick a plan/); assert.match(h, /No plan can be bought right now/);
});

test('during a pause nothing that was typed is lost, a delete can still be taken back, and customers see at once that it is closed', async (t) => {
  const x = await shop(t), { s, o, db } = x, r = await o.post(o.at(`/facts/${db.get('SELECT max(id) id FROM facts WHERE shop_id=?', o.shopId).id}/delete`)), was = db.get('SELECT count(*) n FROM facts').n; assert.ok(keyOf(r)); db.run("UPDATE accounts SET paused_at=1, paused_reason='A check' WHERE email='owner@example.com'");
  const no = await o.post(o.at('/facts'), { topic: 'Parking', body: 'There is room for <b>ten</b> cars.' }); assert.equal(no.status, 403); assert.match(no.html, /What you typed[\s\S]*<pre class="typed" dir="auto">There is room for &lt;b&gt;ten&lt;\/b&gt; cars\.<\/pre>/);
  const pw = await o.post('/app/account/password', { old: 'my-old-secret', password: 'my-new-secret' }); assert.doesNotMatch(pw.html || '', /my-(?:old|new)-secret/);
  await o.post('/app/undo', { key: keyOf(r), at: '/app' }); assert.equal(db.get('SELECT count(*) n FROM facts').n, was + 1); assert.match((await o.get(o.at('/page'))).html, /can&#39;t be turned on while your account is paused/); assert.match((await o.get(o.at('/facts'))).html, /you can look at everything, but not change it/);
  assert.match((await s.widget(o.shop(), 'config?lang=en')).data.closed, /closed/i); db.run('UPDATE accounts SET paused_at=NULL'); assert.equal((await s.widget(o.shop(), 'config?lang=en')).data.closed, undefined);
});

test('a reader of one language of Ethiopia can always pick the other', async (t) => {
  const x = await shop(t), { s, o } = x, of = async (l) => (await s.widget(o.shop(), `config?lang=${l}`)).data.tongues.map(([k]) => k); assert.deepEqual(await of('en'), ['am', 'om']); assert.deepEqual(await of('am'), ['om', 'en']); assert.deepEqual(await of('om'), ['am', 'en']);
});

test('in Telegram each part of a request can be changed before it goes out', async (t) => {
  const x = await bot(t); await two(x); await x.on('order', 'visit'); const pot = x.kind('Coffee').id; await x.write(7, 'See products and order'); await x.press(7, `c:add:${pot}`); await x.press(7, 'c:go'); await x.write(7, 'Sara'); await x.write(7, '0911 23 45 67'); let out = await x.write(7, 'Bole');
  assert.deepEqual(keys(out.at(-1)), ['c:send', 'c:edit:pick', 'c:edit:name', 'c:edit:phone', 'c:edit:place', 'c:stop']); out = await x.press(7, 'c:edit:name'); assert.match(out.at(-1).text, /What is your name/); out = await x.write(7, 'Hana'); assert.match(out.at(-1).text, /Hana[\s\S]*0911/); assert.doesNotMatch(out.at(-1).text, /Sara/);
  await x.press(7, 'c:edit:pick'); await x.press(7, `c:add:${pot}`); out = await x.press(7, 'c:go'); assert.match(out.at(-1).text, /2 × Coffee[\s\S]*Hana/); assert.equal((await x.press(7, 'c:edit:check')).length, 0); await x.press(7, 'c:send'); const r = x.db.get('SELECT * FROM orders'); assert.equal(r.name, 'Hana'); assert.equal(r.place, 'Bole');
});

test('after an answer to a request, its name and number are still at hand', async (t) => {
  const x = await shop(t), { o, db } = x; await two(x); await x.on('order'); await x.order({ total: 80050, lines: [{ kind: x.kind('Coffee').id, count: 1 }] }); const r = db.get('SELECT * FROM orders'), to = (await o.post(o.at(`/requests/${r.id}`), { from: 'new', to: 'confirmed' })).headers.get('location'), h = (await o.get(to)).html;
  assert.match(h, new RegExp(`id="just"><b>Request ${r.number}</b>[\\s\\S]*Sara[\\s\\S]*href="tel:0911234567"[\\s\\S]*show=confirmed#r${r.id}"`)); const other = await x.s.owner('two@example.com', { shop: 'Two', website: 'two.example' }); assert.doesNotMatch((await other.get(other.at(`/requests?did=${r.id}`))).html, /id="just"/);
  await x.order({ total: 80050, lines: [{ kind: x.kind('Coffee').id, count: 1 }], phone: '0922 11 22 33' }); db.run('DELETE FROM messages'); assert.match((await o.get(o.at('/chats'))).html, /A request, without a question<\/b><br><span class="soft small">[^<]*, 1 request<\/span>/);
});

test('Admin keeps what was typed when something is wrong, but never a key', async (t) => {
  const x = await shop(t), boss = await x.s.owner('boss@example.com', { shop: null }); let h = (await boss.post('/admin/details', { appName: 'Hana <b>', companyName: 'Hana Trading', legalCountry: 'Ethiopia', supportEmail: 'help@example.com' })).html; assert.match(h, /value="Hana Trading"/); assert.match(h, /value="Hana &lt;b&gt;"/);
  h = (await boss.post('/admin/legal', { refunds: 'Money back in ten days.', hosting: '' })).html; assert.match(h, />Money back in ten days\.<\/textarea>/); h = (await boss.post('/admin/ai', { kind: 'openai-compatible', url: 'http://api.example.com', key2: 'sk-very-secret-key', model: 'one' })).html; assert.doesNotMatch(h, /sk-very-secret-key/);
});

test('a search stays after a delete, and the note says what is gone and for how long it can come back', async (t) => {
  const x = await shop(t), { o, db } = x; for (let i = 0; i < 12; i++) await o.post(o.at('/facts'), { topic: `Rule ${i}`, body: 'Only for members.' }); const h = (await o.get(o.at('/facts?q=members'))).html, action = /action="([^"]*\/delete\?q=members)"/.exec(h)[1]; assert.match(h, /role="status" data-said>12 found/);
  const to = (await o.post(action)).headers.get('location'); assert.match(to, /facts\?q=members&ok=deleted&undo=/); const page = (await o.get(to)).html; assert.match(page, /11 found/); assert.match(page, /Deleted\. <b dir="auto">Rule 0<\/b> <span class="small">You can take it back for one minute\./);
  await x.add({ name: 'Pot', kprice: '5' }); assert.match((await o.get(o.at('/facts'))).html, new RegExp(`${db.get('SELECT count(*) n FROM facts WHERE kind_id IS NULL AND shop_id=?', o.shopId).n} facts\\. And one price from your products\\.`));
});

test('what a strict review of these fixes found stays fixed', async (t) => {
  const x = await shop(t), { s, o, db } = x;
  // Everything that was typed comes back on the page of a pause: long lists, short names and prices.
  const c1 = await s.widget(o.shop(), 'ask', { question: 'Do you sell elephants?' }); await two(x); db.run("UPDATE accounts SET paused_at=1, paused_reason='A check' WHERE email='owner@example.com'"); const long = Array.from({ length: 200 }, (_, i) => `Item ${i}: ${'text '.repeat(10)}end${i}`).join('\n');
  assert.match((await o.post(o.at('/facts/bulk'), { bulk: long })).html, /end199/); let h = (await o.post(o.at('/products/save'), { n: ['ቡና', 'Mug'], p: ['450', '12'], k: ['', ''], u: ['', ''], on: ['0', '1'] })).html; for (const w of ['ቡና', 'Mug', '450', '12']) assert.ok(h.includes(`>${w}</pre>`), w);
  h = (await o.post(o.at('/telegram'), { token: '12345678:secretsecretsecretsecretsecretsecret' })).html; assert.doesNotMatch(h, /secretsecret/);
  // A customer still reads what was said before.
  const p = await openPage(s, o.shop(), { store: JSON.stringify({ chat: c1.data.chat }) }); t.after(() => p.window.close()); p.click(p.$('.fab')); await p.until(() => p.$$('.m').length >= 4, 'the chat from before and the note'); assert.match(p.$('.box').textContent, /Do you sell elephants\?/); assert.match(p.$$('.m').at(-1).textContent, /closed/i); assert.equal(p.$('form.form').hidden, true);
  const fresh = await openPage(s, o.shop()); t.after(() => fresh.window.close()); fresh.click(fresh.$('.fab')); await fresh.until(() => fresh.$('#hello'), 'the note'); assert.match(fresh.$('#hello').textContent, /closed/i); assert.equal(fresh.$$('.m').length, 1); db.run('UPDATE accounts SET paused_at=NULL');
  // Undo counts from the press, and a delete never meets a save that is half done.
  s.app.ai.fits = async () => { await new Promise((r) => { setTimeout(r, 60); }); return true; }; await o.post(o.at('/facts'), { topic: 'Edited', body: 'One.' }); await o.post(o.at('/facts'), { topic: 'Away', body: 'Two.' }); const id = (n) => db.get('SELECT id FROM facts WHERE topic=?', n).id, key = keyOf(await o.post(o.at(`/facts/${id('Away')}/delete`)));
  s.clock.t += 59000; const csrf = await o.csrf(), save = o.raw(o.at('/facts'), { _csrf: csrf, topic: 'Slow', body: 'Three.' }); await new Promise((r) => { setTimeout(r, 20); }); const back = o.raw('/app/undo', { _csrf: csrf, key, at: '/app' }); await new Promise((r) => { setTimeout(r, 15); }); s.clock.t += 5000; await save; assert.match((await back).headers.get('location'), /undone/); assert.ok(id('Away'));
  const [edit, gone] = await Promise.all([o.raw(o.at(`/facts/${id('Edited')}`), { _csrf: csrf, topic: 'Edited', body: 'One, but much longer than before.' }), o.raw(o.at(`/facts/${id('Edited')}/delete`), { _csrf: csrf })]); assert.ok([302, 303].includes(edit.status) && [302, 303, 404].includes(gone.status), `${edit.status} ${gone.status}`); assert.equal(s.logs.filter((l) => l.what === 'error').length, 0);
  assert.ok(has(wordsOf('abc'), 'ＡＢＣ')); assert.ok(has(wordsOf('m2'), '12 m²'));
});

test('late in the evening, changing the time asks for another day, and only the changed part is asked', async (t) => {
  const x = await bot(t); await two(x); await x.on('visit'); x.s.clock.t = Date.parse('2026-12-21T17:30:00Z'); await x.write(7, 'Ask for a day and time'); await x.press(7, 'c:what:0'); await x.press(7, 'c:day:2026-12-21'); await x.press(7, 'c:time:21:00'); await x.write(7, 'Sara'); let out = await x.write(7, '0911 23 45 67'); assert.ok(keys(out.at(-1)).includes('c:edit:time'));
  x.s.clock.t = Date.parse('2026-12-21T19:10:00Z'); out = await x.press(7, 'c:edit:time'); assert.ok(keys(out.at(-1)).some((k) => /^c:day:2026-12-22/.test(k))); out = await x.press(7, 'c:day:2026-12-22'); assert.ok(keys(out.at(-1)).some((k) => /^c:time:/.test(k))); out = await x.press(7, 'c:time:10:00'); assert.ok(keys(out.at(-1)).includes('c:send'));
  out = await x.press(7, 'c:edit:day'); out = await x.press(7, 'c:day:2026-12-23'); assert.ok(keys(out.at(-1)).includes('c:send'), 'the time stays');
});

test('what was deleted is not left in the file of the database', async (t) => {
  const x = await shop(t), { s, o, db } = x, word = 'Quetzalcoatl-secret-word'; await o.post(o.at('/facts'), { topic: 'Hidden', body: word }); db.raw.exec('PRAGMA wal_checkpoint(TRUNCATE)'); const file = db.raw.prepare('PRAGMA database_list').all().find((d) => d.name === 'main').file, holds = () => [file, `${file}-wal`].some((f) => fs.existsSync(f) && fs.readFileSync(f).includes(word));
  assert.ok(holds()); await o.post(o.at(`/facts/${db.get('SELECT id FROM facts WHERE body=?', word).id}/delete`)); s.app.jobs.cleanUp(); assert.ok(!holds());
});

test('after a backup without photos, the page of a shop does without them', async (t) => {
  const x = await shop(t), { s, o, db } = x; await x.add({ name: 'Pot', kprice: '5' }); await o.post(o.at('/page'), PAGE); await o.post(o.at('/page/turn'), { on: 'yes' }); db.run("UPDATE pages SET logo='gone.jpg', cover='gone2.jpg'"); db.run("UPDATE products SET photo='gone3.jpg'"); assert.doesNotMatch((await s.browser().get(`/c/${o.shop().key}`)).html, /gone\d?\.jpg/);
});
