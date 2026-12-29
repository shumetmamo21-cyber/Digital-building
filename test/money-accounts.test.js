// Another email address for an account, the notice about a new password, where answers to our emails go, and older data with the new columns.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { startApp } from './helpers.js';
import { openDb } from '../src/db.js';

const PW = 'correct horse battery', DAY = 86400000;
const start = async (t, more = {}) => {
  const s = await startApp({ env: { SUPPORT_EMAIL: 'help@example.com' }, ...more }); t.after(s.stop); const boss = await s.owner('boss@example.com', { shop: null }), o = await s.owner('old@example.com');
  let seen = (await s.mails()).length; const mails = async () => { const all = await s.mails(), out = all.slice(seen); seen = all.length; return out; };
  return { s, boss, o, mails, acc: (id) => s.db.get('SELECT * FROM accounts WHERE id=?', id) };
};
const link = (m) => /\/email\?token=([\w-]+)/.exec(m.text)[1];
const ask = (o, email, password = PW) => o.post('/app/account/email', { email, password });

test('a shop owner moves to another address: only after the link, which works once, and with everything they have', async (t) => {
  const { s, o, mails, acc } = await start(t), id = o.account().id, ext = o.account().external_id;
  s.db.run("UPDATE accounts SET plan='growth', plan_status='active', polar_scope='live', polar_subscription_id='sub1' WHERE id=?", id);
  assert.match((await o.get('/app/account')).html, /Change your email/);
  assert.match((await ask(o, 'new@example.com', 'wrong')).html, /current password is not right/); assert.match((await ask(o, 'nonsense')).html, /check the email address/); assert.match((await ask(o, 'OLD@example.com')).html, /your address already/); assert.equal((await mails()).length, 0);
  // Another device, and a link for a new password that waits in the old mailbox.
  const phone = s.browser(); await phone.post('/login', { email: 'old@example.com', password: PW }); assert.equal((await phone.get('/app')).status < 400, true); await s.browser().post('/forgot', { email: 'old@example.com' }); const reset = /reset\?token=([\w-]+)/.exec((await mails())[0].text)[1];
  assert.match((await ask(o, ' New@Example.com ')).html, /sent a link to new@example\.com/); const [m] = await mails(); assert.deepEqual([m.to[0], m.reply_to], ['new@example.com', 'help@example.com']); assert.equal(acc(id).email, 'old@example.com', 'nothing changes before the link');
  // Looking at the link changes nothing, and a stranger without the password gets nowhere.
  const token = link(m), stranger = s.browser(); assert.match((await stranger.get(`/email?token=${token}`)).html, /Your password for this account/); assert.equal((await stranger.raw('/email', { token, password: 'nope nope nope' })).status, 422); assert.equal((await stranger.raw('/email', { token })).status, 422); assert.equal(acc(id).email, 'old@example.com');
  const page = (await o.get(`/email?token=${token}`)).html; assert.ok(!page.includes('Your password for this account')); const r = await o.post('/email', { token }); assert.equal(r.status, 303, r.html); assert.match((await o.get(r.headers.get('location'))).html, /Your email address is changed/);
  const a = acc(id); assert.deepEqual([a.email, a.plan, a.plan_status, a.polar_subscription_id, a.external_id], ['new@example.com', 'growth', 'active', 'sub1', ext]); assert.equal((await o.get(o.at(''))).status, 200, 'the shop is still there');
  const [told] = await mails(); assert.equal(told.to[0], 'old@example.com'); assert.match(told.text, /now has the address new@example\.com/); assert.match(told.text, /write to help@example\.com at once/);
  assert.match((await phone.get('/app')).headers.get('location') || '', /login/, 'other devices are signed out'); assert.equal((await s.browser().get(`/reset?token=${reset}`)).status, 410, 'the old mailbox opens nothing any more'); assert.equal((await stranger.raw('/email', { token, password: PW })).status, 410); assert.equal((await s.browser().get(`/email?token=${token}`)).status, 410);
  const b = s.browser(); assert.equal((await b.post('/login', { email: 'old@example.com', password: PW })).status, 401); assert.equal((await b.post('/login', { email: 'new@example.com', password: PW })).status, 303);
});
test('the link in another browser asks for the password, ends after a day, and a second press at the same moment is no mistake', async (t) => {
  const { s, o, mails, acc } = await start(t), id = o.account().id; await ask(o, 'late@example.com'); const old = link((await mails())[0]); s.clock.t += DAY + 1; assert.equal((await s.browser().raw('/email', { token: old, password: PW })).status, 410);
  await ask(o, 'first@example.com'); const first = link((await mails())[0]); await ask(o, 'new@example.com'); const token = link((await mails())[0]); assert.equal((await s.browser().get(`/email?token=${first}`)).status, 410, 'only the newest link works');
  const b = s.browser(), both = await Promise.all([b.raw('/email', { token, password: PW }), b.raw('/email', { token, password: PW })]); assert.deepEqual(both.map((r) => r.status), [303, 303]); assert.equal(acc(id).email, 'new@example.com'); assert.equal((await b.get('/app/account')).status, 200); assert.equal((await mails()).length, 1, 'one notice');
  // Signed in to another account: the button alone is not enough.
  const p = await s.owner('p@example.com'); await mails(); await b.post('/app/account/email', { email: 'third@example.com', password: PW }); const t3 = link((await mails())[0]); assert.match((await p.get(`/email?token=${t3}`)).html, /Your password for this account/); assert.equal((await p.post('/email', { token: t3 })).status, 422); assert.equal(acc(id).email, 'new@example.com');
  // A paused account changes nothing, and the second step of signing in is not left out.
  s.db.run("UPDATE accounts SET paused_at=1, paused_reason='x' WHERE id=?", id); assert.equal((await s.browser().raw('/email', { token: t3, password: PW })).status, 403); assert.equal((await b.post('/app/account/email', { email: 'q@example.com', password: PW })).status, 403); s.db.run("UPDATE accounts SET paused_at=NULL, totp_enc='x' WHERE id=?", id);
  const two = s.browser(), r = await two.raw('/email', { token: t3, password: PW }); assert.equal(r.status, 200); assert.match(r.html, /authenticator app/); assert.equal((await two.get('/app')).status, 303); assert.equal(acc(id).email, 'third@example.com');
});
test('an address that has an account is refused, and only its owner hears of it', async (t) => {
  const { s, o, mails, acc } = await start(t), id = o.account().id, p = await s.owner('p@example.com'); await mails();
  const yes = (await ask(o, 'free@example.com')).html.replace(/free@example/g, 'X@example'), no = (await ask(o, 'p@example.com')).html.replace(/p@example/g, 'X@example'), plain = (h) => h.replace(/name="_csrf" value="[^"]+"/g, ''); assert.equal(plain(no), plain(yes), 'both pages say the same');
  const [, m] = await mails(); assert.equal(m.to[0], 'p@example.com'); assert.match(m.text, /has an account already, so nothing was changed/); assert.ok(!m.text.includes('old@example.com') && !/\/email\?/.test(m.text)); assert.equal(s.db.get("SELECT count(*) n FROM tokens WHERE kind='move' AND email='p@example.com'").n, 0);
  // Somebody signs up with the address while the link waits. The link then takes nothing away from them.
  await ask(o, 'race@example.com'); const token = link((await mails())[0]); await s.owner('race@example.com', { shop: null }); await mails(); const r = await o.post('/email', { token }); assert.equal(r.status, 409); assert.match(r.html, /can no longer be used/); assert.equal(acc(id).email, 'old@example.com'); assert.equal(p.account().email, 'p@example.com');
  // A sign-up that nobody confirmed holds no address.
  await s.browser().post('/signup', { email: 'typo@example.com', password: PW, agree: 'yes' }); await mails(); await ask(o, 'typo@example.com'); assert.equal((await o.post('/email', { token: link((await mails())[0]) })).status, 303); assert.equal(acc(id).email, 'typo@example.com'); assert.equal(s.db.get("SELECT count(*) n FROM accounts WHERE email='typo@example.com'").n, 1);
});
test('a new address brings no second free trial, and Admin moves along with its owner', async (t) => {
  const { s, o, boss, mails } = await start(t); await ask(o, 'new@example.com'); await o.post('/email', { token: link((await mails())[0]) }); await o.post('/app/account/delete', { password: PW });
  for (const email of ['old@example.com', 'new@example.com']) { s.clock.t += 60000; const again = await s.owner(email, { shop: null }); assert.ok(again.account().trial_ends_at <= s.clock.t, email); }
  // In the server's settings, only the person who manages the server can change it. On the setup page it goes along.
  await mails(); assert.match((await ask(boss, 'chief@example.com')).html, /ADMIN_EMAILS/); assert.equal((await mails()).length, 0); assert.match(s.app.auth.moveAccount(boss.account(), 'chief@example.com').error, /ADMIN_EMAILS/);
  const c = await s.owner('second@example.com', { shop: null }); s.app.setup.save({ admin: 'second@example.com' }); await mails(); assert.equal((await c.get('/admin')).status, 200); await ask(c, 'chief@example.com'); assert.equal((await c.post('/email', { token: link((await mails())[0]) })).status, 303); assert.equal((await c.get('/admin')).status, 200); assert.ok(!s.config.adminEmails.includes('second@example.com'));
  assert.match(s.app.auth.moveAccount(c.account() || s.db.get("SELECT * FROM accounts WHERE email='chief@example.com'"), 'boss@example.com').error, /has an account already/);
});
test('the app\'s owner moves an account by hand: signed out everywhere, both addresses hear of it', async (t) => {
  const { s, o, mails, acc } = await start(t), id = o.account().id, move = (email, a = acc(id)) => s.app.auth.moveAccount(a, email); s.db.run("UPDATE accounts SET lang='om' WHERE id=?", id);
  assert.match(move('nonsense').error, /check the email address/); assert.match(move('boss@example.com').error, /has an account already/); assert.match(move('old@example.com').error, /already/); assert.match(move('x@example.com', { id: 999 }).error, /gone/); assert.equal((await mails()).length, 0);
  assert.equal(move(' New@example.com').email, 'new@example.com'); assert.equal((await o.get('/app')).status, 303); const m = await mails(); assert.deepEqual(m.map((x) => x.to[0]), ['old@example.com', 'new@example.com']); assert.ok(m.every((x) => !/Your account|address/.test(x.text)), 'in the language of the account'); assert.equal((await o.post('/login', { email: 'new@example.com', password: PW })).status, 303);
  // Somebody typed the address wrong when they signed up. The link to confirm goes to the right one.
  await s.browser().post('/signup', { email: 'wrng@example.com', password: PW, agree: 'yes' }); await mails(); const w = s.db.get("SELECT * FROM accounts WHERE email='wrng@example.com'"); move('wrong@example.com', w); assert.equal(acc(w.id).verified_at, null); assert.match((await mails()).find((x) => x.to[0] === 'wrong@example.com').text, /\/confirm\?token=/);
});
test('Polar gets the new address, and a problem there stops nothing', async (t) => {
  const { s, o, acc } = await start(t, { env: { SUPPORT_EMAIL: 'help@example.com', POLAR_ACCESS_TOKEN: 'polar_test' } }), id = o.account().id, calls = () => s.world.of('polar').filter((c) => c.method === 'PATCH' && c.path.startsWith('/v1/customers/external/'));
  s.app.auth.moveAccount(acc(id), 'a@example.com'); await new Promise((r) => { setTimeout(r, 50); }); assert.equal(calls().length, 0, 'somebody who never paid by card is not known there');
  s.db.run('UPDATE accounts SET checkout_at=1 WHERE id=?', id); s.world.polar = () => ({ status: 500, body: {} }); s.app.auth.moveAccount(acc(id), 'b@example.com'); await new Promise((r) => { setTimeout(r, 100); }); assert.deepEqual([calls()[0].path, calls()[0].body], [`/v1/customers/external/${acc(id).external_id}`, { email: 'b@example.com' }]); assert.equal(acc(id).email, 'b@example.com');
});
test('a changed password is told, and so is one that was reset', async (t) => {
  const { s, o, mails } = await start(t); await o.post('/app/account/password', { old: 'wrong', new: 'another long secret 1' }); assert.equal((await mails()).length, 0);
  await o.post('/app/account/password', { old: PW, new: 'another long secret 1' }); const [m] = await mails(); assert.deepEqual([m.to[0], m.subject, m.reply_to], ['old@example.com', 'Your password was changed', 'help@example.com']); assert.match(m.text, /\/forgot/); assert.ok(!m.text.includes('another long secret'));
  s.db.run("UPDATE accounts SET lang='am' WHERE email='old@example.com'"); await s.browser().post('/forgot', { email: 'old@example.com' }); const token = /reset\?token=([\w-]+)/.exec((await mails())[0].text)[1]; await s.browser().raw('/reset', { token, password: 'a third long secret 2' }); const [r] = await mails(); assert.match(r.subject, /[\u1200-\u137f]/); assert.match(r.text, /\/forgot/);
});
test('an answer to our emails reaches somebody, and a customer still answers the shop', async (t) => {
  const { s, o, mails } = await start(t); assert.ok((await s.mails()).filter((m) => /Confirm your email/.test(m.subject)).every((m) => m.reply_to === 'help@example.com'));
  s.clock.t += 60000; const r = await s.widget(o.shop(), 'ask', { question: 'Do you engrave names?' }); assert.equal(r.data.status, 'passed', JSON.stringify(r)); s.clock.t += 3600001; s.app.jobs.questionMail(); const q = (await mails()).find((m) => /question for you/.test(m.subject)); assert.ok(q); assert.equal(q.reply_to, 'help@example.com'); assert.match(q.text, /Don't answer this email\. Press the link to reply to your customer\./);
  s.app.mail({ to: 'c@example.com', replyTo: 'old@example.com', subject: 'x', body: 'y' }); s.app.mail({ to: 'c@example.com', replyTo: null, subject: 'x', body: 'y' }); assert.deepEqual((await mails()).map((m) => m.reply_to), ['old@example.com', undefined]);
});
test('older data opens with the new columns, and the version before still works with them', () => {
  const file = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'shop-app-')), 'a.db'); let db = openDb(file, 23); db.run("INSERT INTO accounts(id,email,pass_hash,external_id,trial_ends_at,created_at) VALUES(1,'a@b.c','x','e',1,1)");
  const old = () => { db.run("INSERT INTO tokens(hash,account_id,kind,expires_at) VALUES(hex(randomblob(8)),1,'reset',1)"); db.run("INSERT INTO hand_plans(account_id,once,plan,months,amount,currency,day,starts_at,ends_at,created_at) VALUES(1,hex(randomblob(8)),'starter',1,5,'ETB',1,1,2,1)"); db.run("INSERT INTO transfers(account_id,plan,months,amount,currency,ref,status,made_at) VALUES(1,'starter',1,5,'ETB','AB12345','received',1)"); };
  old(); db.close(); db = openDb(file); assert.ok(db.get('PRAGMA user_version').user_version >= 24); assert.deepEqual({ ...db.get('SELECT credit, swap FROM hand_plans') }, { credit: 0, swap: '' }); assert.deepEqual({ ...db.get('SELECT credit, less, swap FROM transfers') }, { credit: 0, less: 0, swap: '' }); db.close(); db = openDb(file, 23); old(); assert.equal(db.get('SELECT count(*) n FROM hand_plans').n, 2); db.close();
});
