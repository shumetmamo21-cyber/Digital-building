// Email goes into a waiting list first and is then sent, so a short outage at the email service loses nothing.
import { keepNumbers } from './bidi.js';
import { esc } from './html.js';
import { randomToken } from './crypto.js';
import { isWaitMail } from './waits.js';

// Tries for about three days, since a daily limit at the email service can take a whole day to reset.
const WAITS = [1, 5, 20, 60, 240, 480, 720, 720, 1440].map((m) => m * 60000);

// A letter goes out again only while the email service still remembers it, or when it was clearly refused.
const LETTER_MS = 23 * 3600000;
export function mailer(app) {
  const { db, config } = app;
  const cfg = config.email;
  async function deliver(m, use = cfg) {
    if (cfg.provider === 'log') {
      app.log('email', { to: m.to_addr, subject: m.subject, body: m.body });
      return;
    }
    const res = await app.fetch(`${use.apiUrl}/emails`, {
      method: 'POST',
      headers: { authorization: `Bearer ${use.resendKey}`, 'content-type': 'application/json', 'idempotency-key': m.idem },
      body: JSON.stringify({ from: use.from, to: [m.to_addr], subject: m.subject, text: keepNumbers(m.body), html: asHtml(keepNumbers(m.body), config.appName), ...(m.reply_to ? { reply_to: m.reply_to } : {}), ...(m.off_url ? { headers: { 'List-Unsubscribe': `<${m.off_url}>`, 'List-Unsubscribe-Post': 'List-Unsubscribe=One-Click' } } : {}) }),
      signal: AbortSignal.timeout(15000),
    });
    if (res.ok) return;
    const detail = (await res.text().catch(() => '')).slice(0, 200);
    // A refused address or a wrong key won't get better by itself, but 401 and 403 may once the owner fixes the setting.
    throw Object.assign(new Error(`Email service answered ${res.status} ${detail}`), { final: res.status === 422 || res.status === 400, refused: res.status >= 400 && res.status < 500 && ![408, 409].includes(res.status) });
  }
  // `since` is when the service stopped taking mail.
  let busy = null, inRow = 0, since = 0; const went = new Set();
  const work = async () => {
    // With no email service yet, mail waits here and goes out once one is connected.
    if (cfg.provider === 'none') return;
    let lost = 0;
    for (;;) {
      // A copy that is only tried out writes to its owner, and to nobody else.
      const m = db.get(`SELECT * FROM outbox WHERE status='waiting' AND next_at<=? ${app.held?.() ? 'AND to_addr IN (SELECT value FROM json_each(?))' : ''} ORDER BY id LIMIT 1`, app.now(), ...(app.held?.() ? [JSON.stringify(app.config.adminEmails)] : []));
      if (!m) return;
      const now = app.now();
      // The email service remembers for a day what it already sent. After that, a second try could send the same news twice.
      if (m.letter_id && m.tried_at && now - m.tried_at > LETTER_MS) { db.run("UPDATE outbox SET status='failed', body=NULL, error='Given up after a day, so that nobody gets it twice.' WHERE id=?", m.id); continue; }
      if (m.until && now > m.until) { db.run("UPDATE outbox SET status='failed', body=NULL, error='The link in it had ended before it could go out.' WHERE id=?", m.id); continue; }
      if (m.off_url && !isWaitMail(m) && !app.tips.still(m)) { db.run("UPDATE outbox SET status='stopped', body=NULL WHERE id=?", m.id); continue; }
      if (!m.tried_at) db.run('UPDATE outbox SET tried_at=? WHERE id=?', now, m.id);
      const from = performance.now();
      try {
        // What goes to the made-up address of a rehearsal reaches the app's owner instead, and nobody when that is over.
        const real = app.rehearsal ? app.rehearsal.mail(m) : m;
        if (!real) { db.run("UPDATE outbox SET status='stopped', body=NULL WHERE id=?", m.id); continue; }
        // It went out, and only the note of it found no room on the disk. Without this it would go out again every few seconds.
        if (!went.has(m.id)) await deliver(real); went.add(m.id);
        // The text is wiped once sent, since it can hold a sign-in link or a visitor's question.
        db.run("UPDATE outbox SET status='sent', body=NULL, error=NULL, sent_at=? WHERE id=?", app.now(), m.id); went.delete(m.id);
        // After an outage of ten minutes or more, what waits goes out now, not at its next turn many hours later. Once for each outage,
        // or a service that comes and goes would use up all the tries of a mail within a minute.
        if (inRow >= 3 && app.now() - since >= 600000) db.run("UPDATE outbox SET next_at=? WHERE status='waiting' AND attempts>0 AND next_at>?", app.now(), app.now());
        inRow = 0; app.alerts?.close('mail_stuck');
        if (m.target_id) app.posts.reminded(m.target_id, true);
      } catch (e) {
        if (went.has(m.id)) throw e;
        // tried_at stays only when an email may have gone out without us hearing of it. News that was clearly refused waits as long as it takes.
        const n = m.attempts + 1, tried = m.tried_at || (e.refused ? null : now), wait = WAITS[m.attempts] ?? (m.letter_id ? WAITS.at(-1) : undefined);
        const dead = e.final || wait === undefined || (m.letter_id && tried && now + wait - tried > LETTER_MS);
        db.run('UPDATE outbox SET attempts=?, error=?, status=?, next_at=?, tried_at=?, body=CASE WHEN ? THEN NULL ELSE body END WHERE id=?', n, String(e.message).slice(0, 300), dead ? 'failed' : 'waiting', app.now() + (wait || 0), tried, dead ? 1 : 0, m.id);
        if (dead && m.target_id) app.posts.reminded(m.target_id, false);
        // An alert that can't be sent is no reason for another one.
        if (dead && !m.alert) app.alerts?.raise('mail', String(e.message).slice(0, 200));
        // A refused address is one person's mistake. Anything else, five times in a row, is a problem with the email service.
        if (!e.final && !inRow) since = app.now();
        if (!e.final && ++inRow >= 5) app.alerts?.raise('mail_stuck', String(e.message).slice(0, 200));
        app.log('email_failed', { id: m.id, attempt: n, error: String(e.message).slice(0, 300) });
        // A service that says nothing at all costs 15 seconds each time. After about three, the rest waits for the next round.
        if ((lost += performance.now() - from) > 40000) return;
      }
    }
  };
  return {
    // An answer to one of our own emails reaches the app's owner. What goes to a shop's customer says `replyTo` itself: the shop, or nobody (null).
    queue({ to, subject, body, replyTo = config.supportEmail || null, targetId = null, letterId = null, alert = null, offUrl = null, until = null, idem = randomToken(16) }) {
      const now = app.now();
      db.run('INSERT INTO outbox(to_addr,subject,body,reply_to,next_at,idem,created_at,target_id,letter_id,alert,off_url,until) VALUES(?,?,?,?,?,?,?,?,?,?,?,?)', to, subject.replace(/[\r\n]+/g, ' ').slice(0, 200), body, replyTo, now, idem, now, targetId, letterId, alert, offUrl, until);
      setImmediate(() => { if (!app.closed) this.flush().catch((e) => app.log('error', { error: String(e) })); });
    },
    // For the one moment when nothing can be written down: an alert about a full disk. Nobody hears of it when this fails too.
    straight: (to, subject, body) => (['none', 'log'].includes(cfg.provider) ? Promise.resolve() : deliver({ to_addr: to, subject, body, idem: randomToken(16) }).catch((e) => app.log('email_failed', { error: String(e.message).slice(0, 300) }))),
    // Tries new settings with one real email, before they are saved. Returns the problem in plain words, or ''.
    async tryOut(use, to) {
      try {
        await deliver({ to_addr: to, subject: `${config.appName}: email works`, body: `This is the test email from ${config.appName}. Your email is connected.`, idem: randomToken(16) }, { ...cfg, ...use });
        inRow = 0; app.alerts?.close('mail_stuck');
        return '';
      } catch (e) {
        if (/ 40[13] /.test(e.message)) return /domain|verif/i.test(e.message) ? 'Resend has not confirmed your web address yet. Finish the records it shows under Domains, wait until it says Verified, then try again. The sending address must end in that same web address.' : 'Resend does not accept this key. Copy it again, or make a new one.';
        return `The email did not go through. ${String(e.message).slice(0, 200)}`;
      }
    },
    // One sender at a time, so a message is never sent twice.
    flush() {
      busy = (busy || Promise.resolve()).catch(() => {}).then(() => (app.closed ? undefined : work()));
      return busy;
    },
  };
}
// The same words as the plain text, on a card. Mail programs know little CSS, so every style stands on its own tag. A link on a line of its own is easy to press.
const LINK = 'color:#0a5b45;font-weight:600';
export const asHtml = (text, name = '') => `<div style="background:#f7f4ee;padding:24px 12px"><div style="max-width:560px;margin:0 auto;background:#ffffff;border:1px solid #e3dbce;border-top:5px solid #0b5f49;border-radius:14px;padding:26px 24px;font:17px/1.55 system-ui,-apple-system,'Segoe UI',Roboto,sans-serif;color:#211a14">${name && `<p style="margin:0 0 18px;font-weight:700;color:#0b5f49">${esc(name)}</p>`}${esc(text).split(/\n{2,}/).map((p) => p.split('\n').map((l) => (/^https?:\/\/[^\s<]+$/.test(l) ? `<a style="display:block;margin:10px 0;padding:14px 18px;border-radius:12px;background:#e2efe8;word-break:break-all;${LINK}" href="${l}">${l}</a>` : l.replace(/https?:\/\/[^\s<]+/g, (u) => `<a href="${u}">${u}</a>`))).join('<br>').replace(/<br>(?=<a style="display)/g, '')).map((p) => `<p style="margin:0 0 14px">${p}</p>`).join('')}</div></div>`;
