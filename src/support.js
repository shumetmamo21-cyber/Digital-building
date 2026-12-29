// Messages to the app's owner: from somebody with an account ('owner'), from the public contact page ('visitor'), and about a shop that may cheat ('report').
// Each one goes to the support address by email, with the writer as reply address, and stands on Admin under "Support" until it is done.
// It goes together with the account that wrote it, or whose shop it is about, and after a year in any case.
import { rw } from './report-words.js';
import { T, withLang } from './i18n.js';

const DAY = 86400000;
export const KEEP_DAYS = 365, MOST_TEXT = 3000;
// How many somebody can send: an account in a day, one internet address in an hour, and all strangers together in a day. Many phones can share an address.
const A_DAY = 10, AN_HOUR = 10, ALL = { visitor: 200, report: 200 };
// So many emails about messages of strangers go out in a day. The rest stands only on Admin, or a flood of them would use up the emails that sign-ups need.
export const MAILS = 25;
export const KINDS = { owner: 'From an account', visitor: 'From the contact page', report: 'A report about a shop' };

export function support(app) {
  const { db, config } = app;
  const self = {
    get: (id) => (/^\d{1,15}$/.test(String(id)) ? db.get('SELECT m.*, a.email account, s.name now FROM support m LEFT JOIN accounts a ON a.id=m.account_id LEFT JOIN shops s ON s.id=m.shop_id WHERE m.id=?', Number(id)) : null),
    replies: (id) => db.all('SELECT * FROM support_replies WHERE support_id=? ORDER BY id', id),
    // Messages of account holders come first, so that a flood from strangers never hides them.
    list: (done) => db.all(`SELECT m.*, a.email account, (SELECT count(*) FROM support_replies WHERE support_id=m.id) replies FROM support m LEFT JOIN accounts a ON a.id=m.account_id WHERE m.done_at IS ${done ? 'NOT NULL ORDER BY m.done_at DESC, m.id DESC' : "NULL ORDER BY m.kind!='owner', m.id"} LIMIT 200`),
    count: () => db.get("SELECT coalesce(sum(kind='report'),0) reports, coalesce(sum(kind!='report'),0) others, count(*) n FROM support WHERE done_at IS NULL"),
    of: (accountId) => db.all('SELECT * FROM support WHERE account_id=? ORDER BY id DESC LIMIT 50', accountId),
    // What an account wrote itself, for the file with its data. Nobody learns there that their shop was reported.
    data: (accountId) => db.all("SELECT * FROM support WHERE account_id=? AND kind='owner' ORDER BY id", accountId).map((m) => ({ text: m.body, page: m.page, sent: m.created_at, answers: self.replies(m.id).map((r) => ({ text: r.body, sent: r.at })) })),
    // An answer goes to the address the account has now. Somebody without an account gets it at the one they wrote.
    to: (m) => (m.kind === 'owner' ? m.account || m.email : m.email),
    // Returns 'sent', or 'often' when there were too many. The same words sent twice are one message.
    add({ kind, account = null, shop = null, email = '', body, page = '', lang = 'en', ip }) {
      const now = app.now(), text = body.slice(0, MOST_TEXT), owner = kind === 'owner' ? account.id : shop?.account_id ?? null, from = kind === 'owner' ? account.email : email;
      if (db.get('SELECT 1 FROM support WHERE kind=? AND body=? AND email=? AND coalesce(account_id,0)=? AND coalesce(shop_id,0)=? AND created_at>?', kind, text, from, owner ?? 0, shop?.id ?? 0, now - DAY)) return 'sent';
      const today = db.get(`SELECT count(*) k FROM support WHERE kind=? AND created_at>?${kind === 'owner' ? ' AND account_id=?' : ''}`, kind, now - DAY, ...(kind === 'owner' ? [owner] : [])).k;
      if (today >= (kind === 'owner' ? A_DAY : ALL[kind]) || (kind !== 'owner' && !app.limiter.ok(`write:${kind}:${ip}`, AN_HOUR, DAY / 24))) return 'often';
      db.tx(() => {
        const id = Number(db.run('INSERT INTO support(kind,account_id,shop_id,shop,email,body,page,lang,created_at) VALUES(?,?,?,?,?,?,?,?,?)', kind, owner, shop?.id ?? null, shop?.name || '', from, text, page.slice(0, 200), lang, now).lastInsertRowid);
        if (kind === 'owner' || app.limiter.ok('write-mail', MAILS, DAY)) self.tell(self.get(id));
        if (kind === 'report') app.alerts.raise('report', `${shop.name}, ${config.baseUrl}/admin/support/${id}`);
      });
      return 'sent';
    },
    tell(m) {
      const link = `${config.baseUrl}/admin/support/${m.id}`, about = m.kind === 'report' ? `a report about ${m.shop}` : `a message from ${m.email}`;
      const how = m.email ? 'You can answer this email, or answer on Admin, where the answer is kept:' : 'They left no address, so nobody can answer. Open it on Admin:';
      for (const to of config.supportEmail ? [config.supportEmail] : config.adminEmails) app.mail({ to, replyTo: m.email || null, subject: `${config.appName}: ${about}`, body: [m.body, `${KINDS[m.kind]}${m.page ? `, on ${m.page}` : ''}.${m.kind === 'report' ? ' The app has done nothing to the shop, and the shop does not know of this.' : ''}`, `${how}\n${link}`].join('\n\n') });
    },
    // Sends the answer and keeps it. The writer gets it in the language they wrote from, with their own words below it.
    reply(m, text, done) {
      const to = self.to(m), quote = m.body.slice(0, 1000).split('\n').map((l) => `> ${l}`).join('\n');
      const mail = (subject, said) => app.mail({ to, replyTo: config.supportEmail || null, subject, body: `${text}\n\n${said}\n${quote}` });
      db.tx(() => {
        db.run('INSERT INTO support_replies(support_id,body,at) VALUES(?,?,?)', m.id, text, app.now());
        if (m.kind === 'report') mail(rw(m.lang).answer.replace('{1}', config.appName), rw(m.lang).wrote);
        else withLang(m.lang, () => mail(T`Answer from ${config.appName}`, T('You wrote to us:')));
        if (done) self.close(m.id, true);
      });
    },
    close(id, done) {
      db.run('UPDATE support SET done_at=? WHERE id=?', done ? app.now() : null, id);
      self.settle();
    },
    remove(id) { db.run('DELETE FROM support WHERE id=?', id); self.settle(); },
    // The alert about reports ends when each of them is done.
    settle: () => { if (!self.count().reports) app.alerts?.close('report'); },
    // Somebody deletes their account. What stands there with its number goes by itself. What they wrote without signing in goes too, and a report loses their address.
    forget(email) { db.run("DELETE FROM support WHERE kind='visitor' AND email=?", email); db.run("UPDATE support SET email='' WHERE kind='report' AND email=?", email); },
    clean() { db.run('DELETE FROM support WHERE created_at<?', app.now() - KEEP_DAYS * DAY); self.settle(); },
  };
  return self;
}
