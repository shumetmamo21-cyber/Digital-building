import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { startApp } from './helpers.js';
import { openDb } from '../src/db.js';

const HOUR = 3600000, DAY = 24 * HOUR;
const to = async (s, who) => (await s.mails()).filter((m) => m.to[0] === who);
test('new questions are emailed at most once an hour', async (t) => {
  const s = await startApp(); t.after(s.stop); const o = await s.owner(), shop = o.shop(), n = async () => (await to(s, 'owner@example.com')).filter((m) => /for you/.test(m.subject)).length;
  s.clock.t += HOUR; await s.widget(shop, 'ask', { question: 'Unknown one?' }); s.app.jobs.questionMail(); s.app.jobs.questionMail(); assert.equal(await n(), 1); s.clock.t += 60000; await s.widget(shop, 'ask', { question: 'Unknown two?' }); s.app.jobs.questionMail(); assert.equal(await n(), 1); s.clock.t += HOUR; s.app.jobs.questionMail(); assert.equal(await n(), 2); s.clock.t += HOUR; s.app.jobs.questionMail(); assert.equal(await n(), 2, 'old questions are not repeated');
});
test('the weekly report goes out on Monday morning in the shop’s time zone', async (t) => {
  const s = await startApp(); t.after(s.stop); const o = await s.owner(), shop = o.shop(), get = async () => (await to(s, 'owner@example.com')).filter((m) => /week in questions/.test(m.subject));
  s.app.jobs.weeklyReports(); assert.equal((await get()).length, 0, 'not for a shop made today'); s.clock.t = Date.parse('2026-12-25T10:00:00Z'); await s.widget(shop, 'ask', { question: 'How much is delivery?' }); await s.widget(shop, 'ask', { question: 'Unknown thing?' }); s.app.jobs.weeklyReports(); assert.equal((await get()).length, 0);
  s.db.run('UPDATE accounts SET trial_ends_at=?', s.clock.t + 30 * DAY); s.clock.t = Date.parse('2026-12-28T04:59:00Z'); s.app.jobs.weeklyReports(); assert.equal((await get()).length, 0); s.clock.t += 60000; s.app.jobs.weeklyReports(); s.app.jobs.weeklyReports(); const [m, ...more] = await get(); assert.equal(more.length, 0);
  assert.match(m.text, /asked 2 questions this week\. The chat answered one from your facts\. It passed one to you\./); assert.match(m.text, /Delivery: 1/); assert.match(m.text, /- Unknown thing\?/); s.clock.t += 7 * DAY; s.app.jobs.weeklyReports(); assert.equal((await get()).length, 2); assert.match((await get())[1].text, /Nobody asked/);
});
test('warnings about answers and the trial are sent once', async (t) => {
  const s = await startApp(); t.after(s.stop); const o = await s.owner(), id = o.shop().account_id, c = async (re) => (await to(s, 'owner@example.com')).filter((m) => re.test(m.subject)).length; s.db.run("INSERT INTO usage(account_id,month,answers) VALUES(?,'2026-12',79)", id);
  s.app.jobs.allowanceMail(); assert.equal(await c(/80%/), 0); s.db.run('UPDATE usage SET answers=80'); s.app.jobs.allowanceMail(); s.app.jobs.allowanceMail(); assert.equal(await c(/80%/), 1); s.db.run('UPDATE usage SET answers=100'); s.app.jobs.allowanceMail(); s.app.jobs.allowanceMail(); assert.equal(await c(/used up/), 1);
  s.app.jobs.trialMail(); assert.equal(await c(/trial ends/), 0); s.clock.t += 12 * DAY; s.app.jobs.trialMail(); s.app.jobs.trialMail(); assert.equal(await c(/trial ends/), 1);
});
test('email survives an outage, is never sent twice, and forgets its text', async (t) => {
  const s = await startApp(); t.after(s.stop); let mode = 503; s.world.email = () => ({ status: mode, body: mode === 200 ? { id: 'x' } : { message: 'no' } }); s.app.mail({ to: 'x@example.com', subject: 'Hi\r\nBcc: evil@example.com', body: 'See https://a.example/x?y=1&z=2 <b>' }); await s.app.mailer.flush(); const row = () => s.db.get('SELECT * FROM outbox'); assert.equal(row().status, 'waiting'); assert.equal(row().attempts, 1);
  mode = 200; await s.app.mailer.flush(); assert.equal(row().status, 'waiting', 'waits before the next try'); s.clock.t += 61000; await Promise.all([s.app.mailer.flush(), s.app.mailer.flush()]); assert.equal(row().status, 'sent'); assert.equal(row().body, null); const calls = s.world.of('email'); assert.equal(calls.length, 2); assert.equal(calls[0].headers['idempotency-key'], calls[1].headers['idempotency-key']);
  assert.equal(calls[1].body.subject, 'Hi Bcc: evil@example.com'); assert.match(calls[1].body.html, /<a href="https:\/\/a\.example\/x\?y=1&amp;z=2">/); assert.match(calls[1].body.html, /&lt;b&gt;/); mode = 422; s.app.mail({ to: 'bad@example.com', subject: 's', body: 'b' }); await s.app.mailer.flush(); assert.equal(s.db.get("SELECT status FROM outbox WHERE to_addr='bad@example.com'").status, 'failed');
});
test('backups open and hold the data, and only seven are kept', async (t) => {
  const s = await startApp(); t.after(s.stop); await s.owner(); for (let i = 0; i < 9; i++) { s.app.jobs.backup(); s.clock.t += DAY; } const dir = path.join(s.dir, 'backups'), files = fs.readdirSync(dir).sort(); assert.equal(files.length, 7); const b = new DatabaseSync(path.join(dir, files[6]), { readOnly: true }); assert.equal(b.prepare("SELECT count(*) n FROM accounts WHERE email='owner@example.com'").get().n, 1); assert.equal(b.prepare('PRAGMA integrity_check').get().integrity_check, 'ok'); b.close();
});
test('old data is cleaned up, and nothing else', async (t) => {
  const s = await startApp(); t.after(s.stop); const o = await s.owner(), shop = o.shop(); await s.widget(shop, 'ask', { question: 'Old unknown?' }); await s.browser().post('/signup', { email: 'never@example.com', password: 'correct horse battery', agree: 'yes' }); const photo = s.app.posts.savePhoto(shop.id, Buffer.concat([Buffer.from([0xff, 0xd8, 0xff]), Buffer.alloc(20)])); s.app.jobs.cleanUp(); assert.equal(s.db.get('SELECT count(*) n FROM chats').n, 1); assert.ok(s.app.posts.readPhoto(shop.id, photo));
  s.clock.t = Date.now() + 91 * DAY; s.app.jobs.cleanUp(); assert.equal(s.db.get('SELECT count(*) n FROM chats').n, 0); assert.equal(s.db.get('SELECT count(*) n FROM messages').n, 0); assert.equal(s.db.get('SELECT count(*) n FROM questions').n, 0, 'the question goes with its chat'); assert.equal(s.db.get('SELECT count(*) n FROM facts WHERE shop_id=?', shop.id).n, 3); assert.equal(s.db.get("SELECT count(*) n FROM accounts WHERE email='never@example.com'").n, 0); assert.ok(o.account()); assert.equal(s.app.posts.readPhoto(shop.id, photo), null, 'an unused photo goes');
});
test('the database keeps its data and rolls back a failed change', () => {
  const file = path.join(fs.mkdtempSync('/tmp/db-'), 'a.db'); let db = openDb(file); db.run("INSERT INTO settings VALUES('a','1')"); assert.throws(() => db.tx(() => { db.run("INSERT INTO settings VALUES('b','2')"); throw new Error('x'); })); db.close(); db = openDb(file); assert.deepEqual(db.all('SELECT * FROM settings').map((r) => ({ ...r })), [{ name: 'a', value: '1' }]); db.close();
});
