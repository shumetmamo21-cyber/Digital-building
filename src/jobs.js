// Work that happens by itself: sending due posts and mail, reports, warnings, backups and clean-up.
import fs from 'node:fs';
import path from 'node:path';
import { reportMail, trialLines } from './report.js';
import { GRACE_DAYS, dayKey, entitlement, monthKey } from './plans.js';
import { localParts, showDay, weekKey, weekday } from './time.js';
import { N, T, withLang } from './i18n.js';

const HOUR = 3600000, DAY = 24 * HOUR;

// When every question came because nothing answers just now, a reply teaches the chat nothing. The email says what helps.
const why = (all) => {
  const of = (...r) => all.every((q) => r.includes(q.reason));
  return of('ended') ? T('Your plan or trial has ended, so the chat passes everything to you. You can still reply, or pick a plan:') : of('allowance') ? T('This month\'s AI answers are used up, so these came to you. Your facts may already say it:') : of('day', 'kept', 'budget') ? T('Today\'s AI answers were used up, so these came to you. The chat answers again tomorrow:') : of('ai_down', 'busy') ? T('The AI could not answer just then, so these came to you:') : '';
};
export function jobs(app) {
  const { db, config } = app;
  const self = {
    // In the two days after the clock jumped, nobody hears that their trial or plan ends: it may be wrong, and it is told only once.
    // A card that failed is told by us too, in the owner's language: when it happens, and when the seven days are over.
    cardMail() {
      if (self.unsure()) return;
      const now = app.now(), after = GRACE_DAYS * DAY;
      for (const a of db.all("SELECT * FROM accounts WHERE is_system=0 AND free=0 AND paused_at IS NULL AND plan_status='past_due' AND past_due_at>?", now - after - 3 * DAY)) {
        const p = entitlement(a, now), over = now >= a.past_due_at + after, key = `card_mail_${a.id}_${a.past_due_at}_${over ? 2 : 1}`;
        // Somebody who also paid another way loses nothing now.
        if (p.handEnds || db.get('SELECT 1 FROM settings WHERE name=?', key)) continue;
        db.tx(() => {
          db.run('INSERT INTO settings(name,value) VALUES(?,?)', key, String(now));
          withLang(a.lang, () => app.mail({
            to: a.email, subject: over ? T('Your plan is paused') : T('Your payment did not go through'),
            body: [over ? T('Your payment did not go through for 7 days, so your plan is paused. Your chat passes each question to you, customers can\'t send orders or ask for a day, and planned posts don\'t go out.') : T`Your last payment did not go through. Your plan works until ${showDay(a.past_due_at + after, 'UTC')}.`, `${T('Update your card:')} ${config.baseUrl}/app/billing`].join('\n\n'),
          }));
        });
      }
      db.run("DELETE FROM settings WHERE name LIKE 'card_mail_%' AND CAST(value AS INTEGER)<?", now - 60 * DAY);
    },
    // Somebody signed up and never confirmed the address: one email asks again after a day, and never more. Not when the first one could not even be
    // delivered, and not for a sign-up from long ago.
    confirmAgain() {
      const now = app.now();
      if (config.email.provider === 'none' || app.held()) return;
      for (const a of db.all("SELECT * FROM accounts WHERE is_system=0 AND verified_at IS NULL AND asked_again_at IS NULL AND created_at BETWEEN ? AND ? AND coalesce((SELECT status FROM outbox WHERE to_addr=accounts.email ORDER BY id DESC LIMIT 1),'') NOT IN ('failed','waiting') LIMIT 20", now - 4 * DAY, now - DAY)) app.auth.askAgain(a);
    },
    // Tells an owner about new questions at most once an hour. While the email service is down, they gather for one email.
    questionMail() {
      const now = app.now();
      for (const s of db.all(`SELECT s.*, a.email, a.lang FROM shops s JOIN accounts a ON a.id=s.account_id WHERE s.mail_questions=1 AND a.is_system=0 AND a.verified_at IS NOT NULL AND a.paused_at IS NULL AND s.notified_at<=?
        AND EXISTS(SELECT 1 FROM questions q WHERE q.shop_id=s.id AND q.status='open' AND q.created_at>s.notified_at)
        AND NOT EXISTS(SELECT 1 FROM outbox o WHERE o.to_addr=a.email AND o.status='waiting' AND o.attempts>0 AND o.created_at>?)`, now - HOUR, now - 3 * HOUR)) {
        const all = db.all("SELECT body, reason FROM questions WHERE shop_id=? AND status='open' AND created_at>? ORDER BY id", s.id, s.notified_at), fresh = all.slice(0, 10);
        // The mark that it was sent, and the email itself, are saved together.
        db.tx(() => {
          db.run('UPDATE shops SET notified_at=? WHERE id=?', now, s.id);
          const list = fresh.map((q) => `- ${q.body.slice(0, 200)}`).join('\n'), at = `${config.baseUrl}/app/s/${s.id}`;
          withLang(s.lang, () => app.mail({
            to: s.email, subject: fresh.length === 1 ? T`${s.name}: a question for you` : T`${s.name}: questions for you`,
            body: [fresh.length === 1 ? T('Your chat passed this question to you:') : T('Your chat passed these questions to you:'), `\n${list}\n`, all.length > 10 ? `${N(all.length - 10, '- and {1} more', '- and {1} more')}\n` : '', `\n${T("Don't answer this email. Press the link to reply to your customer.")}\n\n${why(all) || T('Reply once, and the chat can answer it next time:')}\n${at}/questions\n\n${T('Turn these emails off:')} ${at}/settings`].join(''),
          }));
        });
      }
    },
    // Monday from 8 in the morning, in each shop's own time zone.
    weeklyReports() {
      const now = app.now(), began = performance.now();
      for (const s of db.all('SELECT s.* FROM shops s JOIN accounts a ON a.id=s.account_id WHERE s.mail_report=1 AND a.is_system=0 AND a.verified_at IS NOT NULL AND a.paused_at IS NULL')) {
        const week = weekKey(now, s.timezone);
        if (s.reported_week === week || weekday(now, s.timezone) !== 'Monday' || localParts(now, s.timezone).time < '08:00') continue;
        const a = db.get('SELECT * FROM accounts WHERE id=?', s.account_id);
        db.tx(() => {
          db.run('UPDATE shops SET reported_week=? WHERE id=?', week, s.id);
          if (now - s.created_at >= 2 * DAY && entitlement(a, now).active) withLang(a.lang, () => app.mail(reportMail(app, s, a)));
        });
        // Customers of all shops wait while this works. The other shops get theirs a minute later.
        if (performance.now() - began > 300) return;
      }
    },
    allowanceMail() {
      const now = app.now(), month = monthKey(now);
      for (const a of db.all('SELECT a.*, u.answers used FROM accounts a JOIN usage u ON u.account_id=a.id AND u.month=? WHERE a.is_system=0', month)) {
        const plan = entitlement(a, now);
        if (!plan.active) continue;
        const level = a.used >= plan.answers ? 2 : a.used >= plan.answers * 0.8 ? 1 : 0;
        if (!level || (a.warned_month === month && a.warned_plan === plan.key && a.warned_level >= level)) continue;
        // The mark that it was sent, and the email itself, are saved together.
        db.tx(() => {
          db.run('UPDATE accounts SET warned_month=?, warned_level=?, warned_plan=? WHERE id=?', month, level, plan.key, a.id);
          withLang(a.lang, () => app.mail({
            to: a.email, subject: level === 2 ? T("This month's answers are used up") : T("80% of this month's answers are used"),
            body: `${T`Your plan has ${plan.answers.toLocaleString('en-US')} AI answers a month, and ${a.used.toLocaleString('en-US')} are used.`}\n\n${level === 2 ? T('Your chat still takes questions, and passes each one to you.') : T('When they are used up, your chat still takes questions, and passes each one to you.')}\n\n${T('See your plan:')} ${config.baseUrl}/app/billing`,
          }));
        });
      }
    },
    // Both speak of a chat, so somebody who never added a shop gets neither.
    trialMail() {
      if (self.unsure()) return;
      const now = app.now();
      for (const a of db.all("SELECT * FROM accounts WHERE is_system=0 AND verified_at IS NOT NULL AND free=0 AND paused_at IS NULL AND EXISTS(SELECT 1 FROM shops WHERE account_id=accounts.id) AND plan_status='none' AND coalesce(hand_next_until,hand_until,0)<=? AND trial_ends_at BETWEEN ? AND ?", now, now, now + 3 * DAY)) {
        if (config.adminEmails.includes(a.email) || db.get('SELECT 1 FROM settings WHERE name=?', `trial_mail_${a.id}`)) continue;
        // The mark that it was sent, and the email itself, are saved together.
        db.tx(() => {
          db.run('INSERT INTO settings(name,value) VALUES(?,?)', `trial_mail_${a.id}`, String(now));
          withLang(a.lang, () => app.mail({
            to: a.email, subject: T('Your free trial ends soon'),
            body: `${T`Your trial ends on ${showDay(a.trial_ends_at, 'UTC')}. Nothing is charged unless you pick a plan.`}\n\n${trialLines(app, a).map((x) => `${x}\n\n`).join('')}${T('After that, your chat still takes questions, but it passes each one to you instead of answering. Customers can\'t send orders or ask for a day, and planned posts don\'t go out.')}\n\n${[...app.paying.lines(a), `${app.paying.open() ? T('Pick a plan:') : T('See your plan:')} ${config.baseUrl}/app/billing`].join('\n\n')}`,
          }));
        });
      }
    },
    // The trial has ended, and nobody picked a plan: one email then, one a week later, and no more. The switch for helpful emails turns them off.
    // Somebody who had their free trial before has nothing that ended. Who paid once hears of the end of that plan instead.
    trialOverMail() {
      if (self.unsure()) return;
      const now = app.now();
      if (!app.billing.ready() && !app.transfers.open && !config.supportEmail) return;
      for (const a of db.all("SELECT * FROM accounts WHERE is_system=0 AND verified_at IS NOT NULL AND free=0 AND paused_at IS NULL AND EXISTS(SELECT 1 FROM shops WHERE account_id=accounts.id) AND tips_off=0 AND plan='trial' AND plan_status='none' AND hand_plan IS NULL AND paid_at IS NULL AND trial_ends_at<=? AND trial_ends_at>? AND trial_ends_at>verified_at+?", now, now - 10 * DAY, DAY)) {
        const gone = now - a.trial_ends_at, turn = gone < 3 * DAY ? 1 : gone >= 7 * DAY ? 2 : 0, key = (n) => `trial_over_${a.id}_${n}`, sent = (n) => !!db.get('SELECT 1 FROM settings WHERE name=?', key(n));
        if (config.adminEmails.includes(a.email) || !turn || sent(turn) || (turn === 2 && !sent(1)) || app.transfers.waiting(a.id) || !app.tips.awake(a, now)) continue;
        db.tx(() => {
          db.run('INSERT INTO settings(name,value) VALUES(?,?)', key(turn), String(now));
          const passed = turn === 2 ? db.get("SELECT count(*) n FROM questions q JOIN shops s ON s.id=q.shop_id WHERE s.account_id=? AND q.reason='ended' AND q.created_at>=?", a.id, a.trial_ends_at).n : 0;
          withLang(a.lang, () => app.mail({
            to: a.email, subject: turn === 1 ? T('Your free trial has ended') : T('Your chat does not answer by itself right now'), offUrl: app.tips.off(a),
            body: [turn === 1 ? T('Your free trial has ended. Nothing was charged.') : T`Your free trial ended on ${showDay(a.trial_ends_at, 'UTC')}. Nothing was charged.`, ...trialLines(app, a),
              T('Your chat still takes questions, but it passes each one to you instead of answering. Customers can\'t send orders or ask for a day, and planned posts don\'t go out.'),
              passed && N(passed, 'Since then, one question came to you that the chat answers with a plan, when your facts say it.', 'Since then, {1} questions came to you that the chat answers with a plan, when your facts say it.'),
              ...app.paying.lines(a), `${app.paying.open() ? T('To go on, pick a plan:') : T('See your plan:')} ${config.baseUrl}/app/billing`, `${turn === 1 ? T('You get one more email about this, in a week. Turn it off:') : T('This is the last email about this. Turn off helpful emails:')} ${app.tips.off(a)}`].filter(Boolean).join('\n\n'),
          }));
        });
      }
      db.run("DELETE FROM settings WHERE name LIKE 'trial_over_%' AND CAST(value AS INTEGER)<?", now - 60 * DAY);
    },
    backup() {
      const dir = path.join(config.dataDir, 'backups'), file = path.join(dir, `app-${dayKey(app.now())}.db`);
      if (fs.existsSync(file)) return file;
      fs.mkdirSync(dir, { recursive: true });
      const tmp = `${file}.part`;
      fs.rmSync(tmp, { force: true });
      // A copy that doesn't fit would fill the disk to the last byte, and then no question or order could be saved.
      const need = Number(db.get('SELECT page_count*page_size n FROM pragma_page_count(), pragma_page_size()').n), left = self.left();
      if (left !== null && left < need * 1.1) throw new Error(`There is no room for the copy. It needs ${Math.ceil(need / 1048576)} MB.`);
      try { db.raw.exec(`VACUUM INTO '${tmp.replace(/'/g, "''")}'`); } catch (e) { for (const x of [tmp, `${tmp}-journal`]) fs.rmSync(x, { force: true }); throw e; }
      fs.renameSync(tmp, file);
      db.run("INSERT INTO settings(name,value) VALUES('last_backup',?) ON CONFLICT(name) DO UPDATE SET value=excluded.value", String(app.now()));
      // With a clock that is behind, today's copy has the oldest name. It is never the one to go.
      const old = fs.readdirSync(dir).filter((f) => /^app-\d{4}-\d\d-\d\d\.db$/.test(f) && f !== path.basename(file)).sort().slice(0, self.full() ? -1 : -6);
      for (const f of old) fs.rmSync(path.join(dir, f), { force: true });
      return file;
    },
    // Returns false when it failed, and tells the owner.
    dailyBackup() {
      try { self.backup(); app.alerts.close('backup'); return true; } catch (e) { app.log('error', { job: 'backup', error: e.stack || String(e) }); app.alerts.raise('backup', String(e.message).slice(0, 200)); return false; }
    },
    // How full the disk is, from 0 to 1.
    disk() { try { const d = (app.statfs || fs.statfsSync)(config.dataDir); return d.blocks ? 1 - d.bavail / d.blocks : 0; } catch { return 0; } },
    left() { try { const d = (app.statfs || fs.statfsSync)(config.dataDir); return d.bsize ? d.bavail * d.bsize : null; } catch { return null; } },
    full: () => self.disk() >= 0.9,
    room() {
      const used = self.disk();
      if (used >= 0.8) app.alerts.keep(used >= 0.9 ? 'disk90' : 'disk80', `${Math.round(used * 100)}% is used`);
      if (used < 0.9) app.alerts.close('disk90');
      if (used < 0.8 || used >= 0.9) app.alerts.close('disk80');
      // Two copies stay in any case. The older ones make room.
      const dir = path.join(config.dataDir, 'backups');
      if (used >= 0.9 && fs.existsSync(dir)) for (const f of fs.readdirSync(dir).filter((x) => /\.part/.test(x))) fs.rmSync(path.join(dir, f), { force: true });
      if (used >= 0.9 && fs.existsSync(dir)) for (const f of fs.readdirSync(dir).filter((x) => /^app-\d{4}-\d\d-\d\d\.db$/.test(x)).sort().slice(0, -2)) fs.rmSync(path.join(dir, f), { force: true });
    },

    // ---- The clock of the server. A wrong one could delete everything that looks old.
    // How long it has really been is counted apart from the clock. When the two differ by more than an hour, somebody or something set the clock.
    clock() {
      const now = app.now(), t = performance.now(), last = self.seen, saved = Number(db.get("SELECT value FROM settings WHERE name='clock_seen'")?.value || 0);
      const jump = last ? now - last.now - (t - last.t) : saved && now < saved ? now - saved : saved && now - saved > 7 * DAY ? now - saved : 0;
      self.seen = { now, t };
      if (Math.abs(jump) > HOUR) {
        app.log('clock_jump', { minutes: Math.round(jump / 60000) });
        db.run("INSERT INTO settings(name,value) VALUES('clock_jump',?) ON CONFLICT(name) DO UPDATE SET value=excluded.value", String(now));
        // After a long time switched off, the clock is only suspected. No alert for that.
        if (last || jump < 0) app.alerts.raise('clock', `It jumped by ${Math.abs(jump) >= 2 * DAY ? `${Math.round(Math.abs(jump) / DAY)} days` : `${Math.round(Math.abs(jump) / HOUR)} hours`} ${jump > 0 ? 'forward' : 'back'}, and now says ${new Date(now).toISOString().slice(0, 16).replace('T', ' ')} UTC`);
        if (jump < 0) self.unstick();
      }
      if (Math.abs(jump) > HOUR || !saved || now - saved >= 600000) db.run("INSERT INTO settings(name,value) VALUES('clock_seen',?) ON CONFLICT(name) DO UPDATE SET value=excluded.value", String(now));
    },
    // Marks from a time that has not come yet would hold everything back until then.
    unstick() {
      const now = app.now(), far = now + DAY + HOUR;
      db.tx(() => {
        db.run('UPDATE shops SET notified_at=? WHERE notified_at>?', now, now);
        db.run('UPDATE orders SET mailed_at=? WHERE mailed_at>?', now, now);
        db.run("UPDATE outbox SET next_at=? WHERE status='waiting' AND next_at>?", now, far);
        db.run("UPDATE targets SET next_at=? WHERE status='waiting' AND next_at>? AND post_id IN (SELECT id FROM posts WHERE due_at<=?)", now, now, now);
        db.run('UPDATE phones SET next_at=0 WHERE next_at>?', now + 6 * HOUR);
        db.run('UPDATE alerts SET mailed_at=NULL WHERE mailed_at>?', now);
        db.run('UPDATE alerts SET told_at=NULL WHERE told_at>?', now);
        db.run('UPDATE credits SET next_at=? WHERE next_at>?', now, now + 2 * HOUR);
        for (const t of ['events', 'bot_out', 'brought']) db.run(`UPDATE ${t} SET next_at=? WHERE next_at>?`, now, far);
        db.run('UPDATE questions SET created_at=? WHERE created_at>?', now, now);
        db.run('UPDATE photo_lists SET at=? WHERE at>?', now, now);
        app.numbers.unstick();
      });
    },
    // Nothing old is deleted in the two days after the clock jumped. That is time to look at it.
    unsure() { const at = Number(db.get("SELECT value FROM settings WHERE name='clock_jump'")?.value || 0), gone = app.now() - at; return at > 0 && gone >= 0 && gone < 2 * DAY; },

    cleanUp() {
      const now = app.now();
      if (self.unsure()) { app.log('clean_up_waits', { why: 'the clock jumped' }); return; }
      const long = now - config.chatRetentionDays * DAY, wrong = [];
      // What was deleted should not stay readable in the file next to the database either.
      try { db.raw.exec('PRAGMA wal_checkpoint(TRUNCATE)'); } catch { /* somebody is reading right now, so the next round does it */ }
      // Each part by itself, so that one that fails doesn't keep the others from making room.
      const part = (fn) => { try { fn(); } catch (e) { wrong.push(e); } };
      for (const [sql, ...v] of [
        ['DELETE FROM carts WHERE at<?', now - 2 * DAY], ['DELETE FROM finds WHERE at<?', now - 14 * DAY], ['DELETE FROM sessions WHERE expires_at<?', now], ['DELETE FROM tokens WHERE expires_at<?', now],
        ['DELETE FROM bot_seen WHERE at<?', now - 2 * DAY], ['DELETE FROM bot_acts WHERE at<?', now - 7 * DAY], ['DELETE FROM bot_steps WHERE at<?', now - DAY], ['DELETE FROM days WHERE day<?', dayKey(now - 60 * DAY)], ['DELETE FROM chats WHERE last_at<?', long], ["DELETE FROM questions WHERE status!='open' AND closed_at<?", long],
        // An open question goes with the last chat that asked it.
        ['DELETE FROM questions WHERE created_at<? AND NOT EXISTS(SELECT 1 FROM askers WHERE question_id=questions.id)', long],
        ["DELETE FROM outbox WHERE status!='waiting' AND letter_id IS NULL AND created_at<?", now - 30 * DAY],
        // How many got a letter is kept, but not who.
        ["UPDATE outbox SET to_addr='' WHERE status!='waiting' AND letter_id IS NOT NULL AND to_addr!='' AND created_at<?", now - 30 * DAY],
        ["DELETE FROM events WHERE status!='waiting' AND created_at<?", now - 60 * DAY], ['DELETE FROM accounts WHERE verified_at IS NULL AND is_system=0 AND created_at<?', now - 14 * DAY],
      ]) part(() => db.run(sql, ...v));
      part(() => app.orders.wipe());
      // A note about a customer goes when nothing else of that customer is left.
      part(() => app.customers.clean());
      part(() => app.support.clean());
      part(() => app.first.clean());
      part(() => {
        for (const p of db.all("SELECT id, shop_id, photo FROM posts WHERE photo IS NOT NULL AND status IN ('sent','reminded','mixed') AND updated_at<?", now - 90 * DAY)) {
          db.run('UPDATE posts SET photo=NULL WHERE id=?', p.id);
          app.posts.dropPhoto(p.shop_id, p.photo);
        }
      });
      // Photos that were uploaded but never saved with a post.
      const root = path.join(config.dataDir, 'photos');
      part(() => {
        if (fs.existsSync(root)) for (const shop of fs.readdirSync(root)) for (const f of fs.readdirSync(path.join(root, shop))) {
          if (now - fs.statSync(path.join(root, shop, f)).mtimeMs > DAY) app.posts.dropPhoto(Number(shop), f);
        }
      });
      if (wrong.length) throw wrong[0];
      app.limiter.sweep();
    },
    safely: async (name, fn) => { try { await fn(); } catch (e) { app.log('error', { job: name, error: e.stack || String(e) }); } },
    start() {
      app.bots.resume();
      // On its own, so that a slow Telegram chat never holds up planned posts.
      const replies = setInterval(() => app.bots.send(), 5000);
      let sending = false;
      const fast = setInterval(async () => {
        if (sending) return;
        sending = true;
        await self.safely('posts', () => app.posts.run());
        sending = false;
      }, 5000);
      // On its own too, so that an email service that says nothing never holds up planned posts.
      let mailing = false;
      const mail = setInterval(async () => {
        if (mailing) return;
        mailing = true;
        await self.safely('mail', () => app.mailer.flush());
        mailing = false;
      }, 5000);
      // On its own as well: the service of one phone can be slow.
      let telling = false;
      const phones = setInterval(async () => { if (telling) return; telling = true; await self.safely('push', () => app.push.run()); telling = false; }, 60000);
      self.safely('clock', self.clock);
      const slow = setInterval(async () => {
        await self.safely('clock', self.clock);
        if (app.now() - (self.looked || 0) >= 600000 || app.now() < self.looked) { self.looked = app.now(); await self.safely('disk', self.room); }
        await self.safely('polar', () => app.billing.work());
        await self.safely('bots', () => { app.bots.resume(); return app.bots.check(); });
        for (const n of ['questionMail', 'weeklyReports', 'allowanceMail', 'trialMail', 'trialOverMail', 'cardMail']) await self.safely(n, self[n]);
        await self.safely('orders', () => app.orders.mail());
        await self.safely('reminders', () => app.bookings.remind());
        await self.safely('waits', () => app.waits.work());
        await self.safely('letters', () => app.letters.work());
        await self.safely('tips', () => app.tips.work());
        await self.safely('hands', () => app.hands.work());
        await self.safely('transfers', () => app.transfers.work());
        await self.safely('rehearsal', () => app.rehearsal.work());
        await self.safely('prepared', () => app.prepared.work());
        await self.safely('photo lists', () => app.lists.work());
        await self.safely('credits', () => app.hands.credit());
        await self.safely('invites', () => app.invites.work());
        await self.safely('sale', () => app.sale.check());
        // Often enough, so that the last sums of a day are nearly those of its end.
        if (app.now() - (self.counted || 0) >= 600000) { self.counted = app.now(); await self.safely('numbers', () => app.numbers.work()); }
        await self.safely('alerts', () => app.alerts.check());
        await self.safely('confirmAgain', self.confirmAgain);
        await self.safely('today', () => { app.today.notice(); app.today.morning(); });
        // Not waited for: a copy of many photos takes a while.
        self.safely('outside', () => app.outside.work());
      }, 60000);
      let day = '', backupDay = '', backupAt = 0;
      const daily = setInterval(async () => {
        const d = dayKey(app.now());
        if (d !== backupDay && app.now() >= backupAt) { if (self.dailyBackup()) backupDay = d; else backupAt = app.now() + HOUR; }
        if (d === day) return;
        day = d;
        // The round that looks at the clock comes once a minute. A clock that was set since then is seen before anything is deleted.
        await self.safely('clock', self.clock);
        await self.safely('cleanUp', self.cleanUp);
        await self.safely('numbers', () => app.numbers.work());
        await self.safely('plans', () => app.billing.refreshAll());
      }, 30000);
      return () => [fast, mail, slow, daily, replies, phones].forEach(clearInterval);
    },
  };
  return self;
}
