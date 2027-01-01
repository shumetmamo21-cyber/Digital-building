// Tells the app's owner when something is broken: by email, in their own Telegram, and at the top of the Admin page.
// Each kind of problem is told at most once in six hours.
import { TelegramError } from './telegram.js';
import { randomToken, safeEqual } from './crypto.js';
import { spentToday } from './usage.js';

const MINUTE = 60000, HOUR = 60 * MINUTE, QUIET = 6 * HOUR;
// What is wrong, and what to do. `self` is true when the app sees by itself that it is solved.
export const KINDS = {
  ai: { title: 'The AI keeps failing', self: true, text: 'Customers get no answers from the AI right now. Their questions go to the shops instead. Open the AI step on the Setup page and press "Test it now". The most common causes are no credit left, or a key that no longer works.' },
  budget80: { title: '80% of today\'s AI limit is used', self: true, text: 'If the limit is reached, no shop gets AI answers until midnight UTC (3 AM in Addis Ababa). You can raise the daily limit in the AI step on the Setup page.' },
  budget100: { title: 'Today\'s AI limit is used up', self: true, text: 'No shop gets AI answers until midnight UTC (3 AM in Addis Ababa). Questions go to the shops instead. You can raise the daily limit in the AI step on the Setup page.' },
  mail_stuck: { title: 'Emails are not going out', self: true, text: 'The email service has refused several emails in a row. They are tried again for about three days. Open the Email step on the Setup page, and check your account at the email service.' },
  telegram: { title: 'Telegram does not answer', self: true, text: 'Messages to Telegram fail, so the bots of the shops are silent right now. What waits is sent again by itself when Telegram is back, and shops get their questions and requests by email. You have nothing to do. If it lasts for hours, look whether your server can reach the internet.' },
  mail: { title: 'An email could not be sent', text: 'The app has given up on at least one email. The email address may not exist. If it happens often, check your account at the email service.' },
  payment: { title: 'A payment message could not be read', text: 'The app tried for a day to learn from Polar what a customer paid for, and gave up. Look at your newest customers in Polar, and compare them with the list on Admin.' },
  payment_lost: { title: 'Someone paid without an account here', text: 'Open Polar, find the newest customers, and refund or cancel the one who has no account in this app.' },
  payment_odd: { title: 'A customer pays for a product this app does not know', text: 'They have no plan here, although they pay. Move them to one of your plans in Polar.' },
  costly: { title: 'A customer costs you a lot of AI', text: 'Their AI cost in this month passed 40% of what they pay. Nothing was stopped. If it happens often, look at how many facts they have, or think about a larger plan for them. You hear about each customer once a month.' },
  twice: { title: 'A customer pays twice', text: 'They pay by card, and they have more than a week left that they paid for another way. Both run now, and the larger plan counts. Write to them, and give one of the two back.' },
  transfer: { title: 'A payment waits for you', self: true, text: 'A customer sent the number of a payment more than a day ago, and has no plan yet. Look into your telebirr or bank account, then open "Paid by transfer" on Admin and press "Received" or "Not there".' },
  review: { title: 'Five real customers have paid', text: 'It is time for people to check what the AI wrote: a native speaker of Amharic and one of Afaan Oromo for the wording, and a lawyer for your terms and privacy page. Until now no person has done that. LAUNCH.md says what to give them.' },
  report: { title: 'A customer reported a shop', self: true, text: 'Somebody wrote that a shop cheats or does something else that is wrong. The app has done nothing to the shop. Read the report on Admin, under Support, look at the shop, and decide. This goes away when each report is marked as done.' },
  backup: { title: 'The daily backup failed', self: true, text: 'The app tries again every hour. The disk of your server may be full. Look at the size of your volume in Railway.' },
  disk80: { title: 'The disk of your server is 80% full', self: true, text: 'Everything still works. In Railway, make the volume of this app larger before it is full. A larger volume costs a little more each month, and Railway shows the price first.' },
  disk90: { title: 'The disk of your server is almost full', self: true, text: 'Make the volume of this app larger in Railway today. When it is full, no question, order or payment can be saved. The app has already deleted its older backups and kept the two newest.' },
  clock: { title: 'The clock of your server jumped', text: 'Look at the time below. If it is right, nothing is needed. If it is wrong, restart the app in Railway, and write to Railway if it stays wrong. For two days the app deletes nothing that is old, so nothing is lost by mistake.' },
  copy: { title: 'The copy to your outside storage failed', self: true, text: 'The app tries again every hour. Open "Backups away from the server" on Admin, and check that the storage still accepts your key.' },
  held: { title: 'This app was brought back from a backup', self: true, text: 'Telegram bots, payments, planned posts and emails to customers wait, until you say on Admin that this is your real app.' },
  copy_wait: { title: 'Backups away from the server wait for you', self: true, text: 'This app was brought back from a copy. Open "Backups away from the server" on Admin and start them again, if this is now your real app.' },
  copy_old: { title: 'Your last outside copy is older than 7 days', self: true, text: 'If the server is lost now, everything since that copy is lost too. Open "Backups away from the server" on Admin.' },
};

export function alerts(app) {
  const { db, config } = app;
  // The two calls for one answer are counted apart. If only the second check fails, nobody gets an answer either.
  const failing = {};
  let telegramAt = 0; const away = { times: 0, since: 0, told: true };
  const get = (kind) => db.get('SELECT * FROM alerts WHERE kind=?', kind);
  const admins = () => config.adminEmails.filter((e) => db.get('SELECT 1 FROM accounts WHERE email=? AND verified_at IS NOT NULL', e));
  const quiet = (at, now) => at && now - at < QUIET;
  const self = {
    admins,
    // On a full disk not even this can be written down. Then it goes straight to the owner's Telegram and email, at most once in six hours.
    raise(kind, detail = '') {
      if (app.closed) return;
      try { self.note(kind, detail); } catch (e) {
        app.log('error', { where: 'alert', kind, error: String(e.message || e) });
        const t = app.setup.get().alertBot, now = app.now(), text = /full|disk|readonly|I\/O/i.test(String(e.message)) ? KINDS.disk90 : KINDS[kind];
        if (quiet(self.cried, now)) return; self.cried = now;
        if (t?.chat) self.send(t, `${text.title}\n\n${text.text}\n\n${config.baseUrl}/admin`);
        // An email can't wait in the list now, so it goes straight out.
        for (const to of admins()) app.mailer.straight(to, `${config.appName}: ${text.title}`, `${text.text}\n\nOpen Admin: ${config.baseUrl}/admin`);
      }
    },
    note(kind, detail) {
      const now = app.now(), old = get(kind), text = String(detail).slice(0, 300);
      if (!old) db.run('INSERT INTO alerts(kind,detail,first_at,last_at) VALUES(?,?,?,?)', kind, text, now, now);
      else if (old.closed_at) db.run('UPDATE alerts SET detail=?, times=1, first_at=?, last_at=?, closed_at=NULL WHERE kind=?', text, now, now, kind);
      else db.run('UPDATE alerts SET detail=?, times=times+1, last_at=? WHERE kind=?', text, now, kind);
      self.tell(kind);
    },
    // For something that is looked at every minute: it is told when it starts, and again every six hours while it lasts.
    keep(kind, detail) { const a = get(kind); if (!a || a.closed_at || !quiet(a.last_at, app.now())) self.raise(kind, detail); },
    close: (kind) => db.run('UPDATE alerts SET closed_at=? WHERE kind=? AND closed_at IS NULL', app.now(), kind),
    open: () => db.all('SELECT * FROM alerts WHERE closed_at IS NULL ORDER BY last_at DESC').filter((a) => KINDS[a.kind]),

    tell(kind) {
      const a = get(kind), k = KINDS[kind], now = app.now();
      if (!a || a.closed_at) return;
      const body = `${k.text}${a.detail ? `\n\nWhat the app saw: ${a.detail}` : ''}`;
      if (!quiet(a.mailed_at, now) && !(a.mailed_at >= a.last_at)) {
        const to = admins();
        // One that still waits for the email service is enough. Otherwise they would all arrive together.
        if (db.get("SELECT 1 FROM outbox WHERE alert=? AND status='waiting'", kind)) db.run('UPDATE alerts SET mailed_at=? WHERE kind=?', now, kind);
        else if (to.length) db.tx(() => {
          db.run('UPDATE alerts SET mailed_at=? WHERE kind=?', now, kind);
          for (const e of to) app.mail({ to: e, subject: `${config.appName}: ${k.title}`, body: `${body}\n\nOpen Admin: ${config.baseUrl}/admin\n\nYou get at most one email in 6 hours about this.`, alert: kind });
        });
      }
      const t = app.setup.get().alertBot;
      if (t?.chat && now >= telegramAt && !quiet(a.told_at, now) && !(a.told_at >= a.last_at)) {
        db.run('UPDATE alerts SET told_at=? WHERE kind=?', now, kind);
        self.send(t, `${k.title}\n\n${body}\n\n${config.baseUrl}/admin`).then((bad) => {
          if (app.closed) return;
          // Tried again after 15 minutes. The emails go their own way.
          if (bad) telegramAt = app.now() + 15 * MINUTE;
          if (bad) db.run('UPDATE alerts SET told_at=NULL WHERE kind=? AND told_at=?', kind, now);
          if (bad !== self.telegramProblem) { self.telegramProblem = bad; if (bad) app.log('alert_telegram_failed', { error: bad }); }
        });
      }
    },
    telegramProblem: '',
    async send(t, text) {
      const p = app.telegram.call(t.token, 'sendMessage', { chat_id: t.chat, text: text.slice(0, 4000), link_preview_options: { is_disabled: true } }).then(() => '', (e) => (e instanceof TelegramError ? e.message : 'Something went wrong.'));
      self.sending = Promise.all([self.sending, p]).then(() => {});
      return p;
    },
    idle: () => self.sending,

    // Called after each try of the AI, with the error if it failed. One slow answer is no reason to wake anyone.
    ai(error, part = 'answer') {
      if (!error) {
        delete failing[part];
        if (!Object.keys(failing).length) self.close('ai');
        return;
      }
      if (app.ai.name === 'none') return;
      const now = app.now(), f = (failing[part] ||= { times: 0, since: now });
      f.times++;
      if (f.times >= 5 || (f.times >= 3 && now - f.since >= 2 * MINUTE)) self.raise('ai', error.message || error);
    },
    // The same for Telegram: called after each call, with the error when Telegram was away or had a fault. Three in a row over five minutes are an outage.
    telegram(error) {
      if (app.closed) return;
      if (!error) { if (away.told) try { self.close('telegram'); away.told = false; } catch { return; } away.times = 0; return; }
      const now = app.now(); if (!away.times++) away.since = now;
      if (away.times >= 3 && now - away.since >= 5 * MINUTE) { away.told = true; self.keep('telegram', error.message); }
    },
    // Called once a minute: what has to be looked up, and what could not be told before.
    check() {
      const now = app.now(), limit = config.ai.dailyBudgetUsd * 1e6, spent = spentToday(db, now), isOpen = (kind) => { const a = get(kind); return a && !a.closed_at; };
      for (const [kind, part] of [['budget80', 0.8], ['budget100', 1]]) {
        // A raised limit or a new day solves it. At 100%, the 80% message has nothing to add.
        const now80 = spent >= limit * part && (part === 1 || spent < limit);
        if (!now80) self.close(kind); else if (!isOpen(kind)) self.raise(kind, `$${(spent / 1e6).toFixed(2)} of $${config.ai.dailyBudgetUsd}`);
      }
      for (const a of self.open()) self.tell(a.kind);
    },

    // ---- The owner's own Telegram. The bot is asked for its messages once, so it needs no web address.
    async startBot(token) {
      const me = await app.telegram.me(token), code = randomToken(9).replace(/[-_]/g, 'x');
      if (db.get('SELECT 1 FROM bots WHERE bot_id=?', String(me.id))) throw new TelegramError('This bot already answers customers of a shop. Make a new one for your alerts.');
      app.setup.save({ alertBot: { token, username: me.username, code } });
    },
    async finishBot() {
      const t = app.setup.get().alertBot;
      if (!t?.token || t.chat) return;
      const news = await app.telegram.call(t.token, 'getUpdates', { allowed_updates: ['message'], timeout: 0 });
      const m = news.map((u) => u.message).filter((x) => x?.chat?.type === 'private' && safeEqual(String(x.text || '').replace(/^\/start\s+/, ''), t.code)).at(-1);
      if (!m) throw new TelegramError('Your message has not arrived yet. Open the link again, press Start in Telegram, then come back here.');
      const chat = String(m.chat.id);
      const bad = await self.send({ ...t, chat }, `This works. ${config.appName} writes to you here when something is broken.`);
      if (bad) throw new TelegramError(bad);
      app.setup.save({ alertBot: { token: t.token, username: t.username, chat, name: String(m.from?.first_name || '').slice(0, 60) } });
      self.telegramProblem = '';
    },
    stopBot: () => app.setup.save({ alertBot: null }),
  };
  return self;
}
