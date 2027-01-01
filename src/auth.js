// Accounts: sign up, confirm the email address, sign in, reset a password.
import { HttpError } from './http.js';
import { checkPassword, hashPassword, hmac, randomToken, safeEqual, sha256 } from './crypto.js';
import { TRIAL_DAYS, dayKey } from './plans.js';
import { MADE_UP } from './rehearsal.js';
import { T, lang, pageLang, wasChosen, withLang } from './i18n.js';

const DAY = 86400000, SESSION = 30 * DAY;
export const validEmail = (s) => typeof s === 'string' && s.length <= 200 && /^[^\s@<>"',;:()[\]\\]+@[a-z0-9](?:[a-z0-9-]*[a-z0-9])?(?:\.[a-z0-9](?:[a-z0-9-]*[a-z0-9])?)*\.[a-z]{2,}$/i.test(s);
export function passwordProblem(p, email = '') {
  if (typeof p !== 'string' || [...p].length < 10) return T('Use at least 10 characters for the password.');
  if (p.length > 200) return T('That password is too long.');
  if (new Set(p.toLowerCase()).size < 5 || /^(?:0?1234567890?|9?876543210|qwertyuiop.?|password\d*.?|passw0rd\d*.?|(?:abcdefghij|qwerty|iloveyou|welcome|ethiopia|addisababa)[\d!.]*)$/i.test(p) || /^(.{1,5})\1+$/.test(p)) return T('Use a password that is harder to guess.');
  if (email && p.toLowerCase() === email.toLowerCase()) return T('The password must not be your email address.');
  return '';
}

export function auth(app) {
  const { db, config } = app;
  const cookieName = config.production ? '__Host-session' : 'session';
  const makeToken = (accountId, kind, ms, email = null) => {
    const t = randomToken();
    db.run('DELETE FROM tokens WHERE account_id=? AND kind=?', accountId, kind);
    db.run('INSERT INTO tokens(hash,account_id,kind,expires_at,email) VALUES(?,?,?,?,?)', sha256(t), accountId, kind, app.now() + ms, email);
    return t;
  };
  const findToken = (t, kind) => (typeof t === 'string' && t ? db.get('SELECT t.hash, t.email to_email, a.* FROM tokens t JOIN accounts a ON a.id=t.account_id WHERE t.hash=? AND t.kind=? AND t.expires_at>?', sha256(t), kind, app.now()) : null);
  // One free trial for each mailbox: "me+2@gmail.com" and "m.e@gmail.com" are the same one.
  const trialKey = (email) => {
    const [name, host] = email.split('@'), plain = name.split('+')[0];
    return hmac(config.secret, 'trial', /^(?:gmail|googlemail)\.com$/.test(host) ? `${plain.replace(/\./g, '')}@gmail.com` : `${plain}@${host}`);
  };
  // Said each time a password changes, so that nobody loses an account without hearing of it.
  const tellPassword = (a) => withLang(a.lang || lang(), () => app.mail({ to: a.email, subject: T('Your password was changed'), body: [T`The password of your ${config.appName} account was changed just now. Was it you? Then there is nothing to do.`, `${T("If it wasn't you, choose a new password at once:")}\n${config.baseUrl}/forgot`, config.supportEmail && T`Does that not work? Write to ${config.supportEmail}.`].filter(Boolean).join('\n\n') }));
  // Admin belongs to an address. The one that was typed on the setup page moves along, and one in the server's settings can only be changed there.
  const adminHere = (email) => config.adminEmails.includes(email), adminMoves = (email) => app.setup.get().admin === email;
  const taken = (email) => adminHere(email) || !!db.get('SELECT 1 FROM accounts WHERE email=? AND (verified_at IS NOT NULL OR is_system=1)', email);
  // Everything that has the address goes along. The plan by card stays: Polar knows an account by its external_id, not by its address.
  const move = (a, email) => db.tx(() => {
    if (taken(email)) return false;
    if (adminHere(a.email)) { if (!adminMoves(a.email)) return false; app.setup.save({ admin: email }); }
    // Somebody typed this address once and never confirmed it. It belongs to whoever can read its mail.
    db.run('DELETE FROM accounts WHERE email=? AND verified_at IS NULL AND id!=?', email, a.id);
    db.run('UPDATE accounts SET email=? WHERE id=?', email, a.id);
    // Mail that waits goes to the new address, and what was sent before is deleted with the account.
    // A mail that was tried before gets a new key: the email service refuses the old one with another address.
    db.run("UPDATE outbox SET to_addr=?, idem=CASE status WHEN 'waiting' THEN idem||'-m' ELSE idem END WHERE to_addr=?", email, a.email);
    // What they wrote to us without signing in goes along too, or it would stay when the account is deleted.
    if (a.verified_at) db.run('UPDATE support SET email=? WHERE email=?', email, a.email);
    // The new mailbox has had its free trial with this account.
    if (a.verified_at) db.run('INSERT OR IGNORE INTO trials(hash,at) VALUES(?,?)', trialKey(email), app.now());
    // A link for a new password that waits in the old mailbox opens nothing any more.
    db.run('DELETE FROM tokens WHERE account_id=?', a.id);
    db.run('DELETE FROM sessions WHERE account_id=?', a.id);
    withLang(a.lang || lang(), () => app.mail({ to: a.email, subject: T`The email address of your ${config.appName} account was changed`, body: [T`Your account now has the address ${email}. Emails go there from now on, and you sign in with it.`, config.supportEmail ? T`If you didn't want this, write to ${config.supportEmail} at once. We can move the account back.` : T("If you didn't want this, answer this email at once. We can move the account back.")].join('\n\n') }));
    return true;
  });
  // Says that this browser chose the password of an account that is not confirmed yet. It holds for that address with that password only, and for an hour: on a
  // computer that many people use, whoever reads their mail there later may not be the one who signed up.
  const mine = (email, hash, at = app.now()) => `new.${at.toString(36)}.${hmac(config.secret, 'joined', `${email}\n${hash}\n${at}`)}`;
  // A made-up hash, so that signing in takes the same time whether or not the address has an account.
  let dummy;
  const self = {
    cookieName,
    cookie: (token, maxAge = SESSION / 1000) => `${cookieName}=${token}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${maxAge}${config.production ? '; Secure' : ''}`,
    csrf: (token) => hmac(config.secret, 'csrf', token),
    start(accountId) {
      const token = randomToken();
      db.run('INSERT INTO sessions(hash,account_id,created_at,expires_at) VALUES(?,?,?,?)', sha256(token), accountId, app.now(), app.now() + SESSION);
      // The language somebody signs in with is theirs, for their pages and emails. One they picked themselves counts more than an older one.
      db.run('UPDATE accounts SET lang=? WHERE id=? AND (lang IS NULL OR ?)', pageLang(), accountId, wasChosen() ? 1 : 0);
      return token;
    },
    read: (token) => (token ? db.get('SELECT a.* FROM sessions s JOIN accounts a ON a.id=s.account_id WHERE s.hash=? AND s.expires_at>?', sha256(token), app.now()) : null),
    // True when the time was made longer, at most once a day.
    longer: (token) => db.run('UPDATE sessions SET expires_at=? WHERE hash=? AND expires_at<?', app.now() + SESSION, sha256(token), app.now() + SESSION - DAY).changes > 0,
    end: (token) => db.run('DELETE FROM sessions WHERE hash=?', sha256(token || '')),

    // Always ends the same way for the visitor, so nobody can use it to find out who has an account.
    // With a private link, the new account becomes a test account.
    // Returns the mark for the sign-in cookie of this browser. Somebody who has an account already gets one that looks the same and opens nothing.
    mailbox: trialKey,
    async signUp(email, password, invite = null, from = '', ready = null) {
      // The account is looked up after the slow part. If it was confirmed in the meantime, a stranger's password must not replace its own.
      const hash = await hashPassword(password);
      const old = db.get('SELECT * FROM accounts WHERE email=?', email);
      if (old?.verified_at) {
        withLang(old.lang || lang(), () => app.mail({ to: email, subject: T`You already have a ${config.appName} account`, body: T`Someone, probably you, tried to sign up with this address. You already have an account.\n\nSign in: ${config.baseUrl}/login\nForgot the password: ${config.baseUrl}/forgot\n\nIf this wasn't you, you can ignore this email.` }));
        return mine(email, hash);
      }
      const now = app.now();
      let id = old?.id;
      if (id) db.tx(() => { db.run('UPDATE accounts SET pass_hash=?, created_at=? WHERE id=?', hash, now, id); if (invite) app.testers.use(invite, id); else app.invites.joined(id, from); if (ready) app.prepared.wish(ready, id); });
      else {
        try {
          id = db.tx(() => {
            const made = Number(db.run('INSERT INTO accounts(email,pass_hash,trial_ends_at,external_id,created_at) VALUES(?,?,?,?,?)', email, hash, now + TRIAL_DAYS * DAY, 'acct_' + randomToken(12), now).lastInsertRowid);
            if (invite) app.testers.use(invite, made); else app.invites.joined(made, from);
            if (ready) app.prepared.wish(ready, made);
            return made;
          });
        } catch (e) {
          if (/UNIQUE/.test(String(e))) return mine(email, hash);
          throw e;
        }
      }
      self.sendConfirm({ id, email });
      // For the one email that asks again. The person who signed up may not be the one who confirms.
      db.run('UPDATE accounts SET signup_lang=? WHERE id=?', pageLang(), id);
      return mine(email, hash);
    },
    sendConfirm({ id, email }) {
      const t = makeToken(id, 'confirm', 2 * DAY);
      app.mail({ to: email, subject: T`Confirm your email for ${config.appName}`, body: T`Welcome to ${config.appName}.\n\nOpen this link to finish. If the page asks for your password, type the one you chose:\n${config.baseUrl}/confirm?token=${t}\n\nThe link works for 2 days. If you didn't sign up, you can ignore this email.` });
    },
    // The password is asked so that nobody confirms an account that somebody else made with their address. In the browser that made it less than an hour ago, the mark in the
    // cookie says the same, and the link says that the mail arrived. Then nobody types ten letters on a phone again.
    isMine(token, mark) { const a = findToken(token, 'confirm'), at = parseInt(/^new\.([a-z\d]{1,11})\./.exec(String(mark || ''))?.[1], 36), now = app.now(); return !!a && at <= now && now - at < DAY / 24 && safeEqual(String(mark), mine(a.email, a.pass_hash, at)); },
    async confirm(token, password, mark = '') {
      const a = findToken(token, 'confirm');
      if (!a) throw new HttpError(410, 'This link has expired or was already used. Sign in to get a new one.', '/login');
      if (password || !self.isMine(token, mark) ? !(await checkPassword(password, a.pass_hash)) : false) return null;
      const now = app.now();
      return db.tx(() => {
        // Two presses can arrive together. The first one confirms, and the second one only signs in.
        // Somebody may have signed up again with this address while the password was checked. Then it is another password now, which this person never chose.
        const fresh = db.get('SELECT verified_at, pass_hash FROM accounts WHERE id=?', a.id);
        if (fresh?.pass_hash !== a.pass_hash) throw new HttpError(410, 'This link has expired or was already used. Sign in to get a new one.', '/login');
        // The trial starts when the address is confirmed.
        if (!fresh.verified_at) {
          const isNew = db.run('INSERT OR IGNORE INTO trials(hash,at) VALUES(?,?)', trialKey(a.email), now).changes;
          db.run('UPDATE accounts SET verified_at=?, trial_ends_at=? WHERE id=?', now, isNew ? now + TRIAL_DAYS * DAY : now, a.id);
          if (!isNew) app.invites.notNew(a.id);
          if (a.tester !== 1 && !config.adminEmails.includes(a.email)) app.numbers.add('signup');
          app.prepared.confirmed(db.get('SELECT * FROM accounts WHERE id=?', a.id));
        }
        db.run("DELETE FROM tokens WHERE account_id=? AND kind='confirm'", a.id);
        return self.start(a.id);
      });
    },
    async signIn(email, password) {
      const a = db.get('SELECT * FROM accounts WHERE email=? AND is_system=0', email);
      dummy ||= await hashPassword(randomToken());
      const ok = await checkPassword(String(password || '').slice(0, 1000), a ? a.pass_hash : dummy);
      // A password that was changed while it was checked opens nothing any more.
      if (!a || !ok || db.get('SELECT pass_hash h FROM accounts WHERE id=?', a.id)?.h !== a.pass_hash) return { ok: false };
      if (!a.verified_at) { self.sendConfirm(a); return { ok: false, unconfirmed: true }; }
      // With two-step sign-in, the password only opens the second step.
      if (a.totp_enc) return { ok: false, second: makeToken(a.id, 'second', DAY / 144) };
      return { ok: true, token: self.start(a.id) };
    },
    // The second step. Returns null for a wrong code. The first step has to be done again after ten minutes.
    async secondStep(token, code) {
      const a = findToken(token, 'second');
      if (!a) throw new HttpError(410, 'That took too long. Please sign in again.', '/login');
      // Six numbers can be guessed, so tries are limited. A recovery code is far too long for that, and always works.
      const short = !app.twoStep.isRecovery(code);
      if (short && app.limiter.used(`second:${a.id}`) >= 10) throw new HttpError(429, 'Too many wrong codes. Please wait 15 minutes, or use a recovery code.');
      if (!app.twoStep.check(a.id, code)) {
        if (short) app.limiter.ok(`second:${a.id}`, 10, DAY / 96);
        if (short && app.limiter.used(`second:${a.id}`) >= 10 && app.limiter.ok(`second-mail:${a.id}`, 1, DAY / 4)) withLang(a.lang, () => app.mail({ to: a.email, subject: T`${config.appName}: many wrong sign-in codes`, body: T`Someone typed your right password, and then ten wrong codes. They did not get in.\n\nIf this wasn't you, somebody knows your password. Choose a new one now:\n${config.baseUrl}/forgot` }));
        return null;
      }
      db.run('DELETE FROM tokens WHERE hash=?', a.hash);
      return self.start(a.id);
    },
    forgot(email) {
      const a = db.get('SELECT * FROM accounts WHERE email=? AND is_system=0', email);
      if (!a) return;
      // An address that was never confirmed has nothing to reset. Signing up again sets a new password.
      if (!a.verified_at) return void withLang(a.lang || lang(), () => app.mail({ to: email, subject: T`Finish your ${config.appName} account`, body: T`You asked for a new password, but this address was never confirmed.\n\nSign up again with it, and choose a new password:\n${config.baseUrl}/signup\n\nIf you didn't ask for this, you can ignore this email.` }));
      const t = makeToken(a.id, 'reset', DAY / 24);
      withLang(a.lang || lang(), () => app.mail({ to: email, until: app.now() + DAY / 24, subject: T`Reset your ${config.appName} password`, body: T`Open this link to choose a new password:\n${config.baseUrl}/reset?token=${t}\n\nThe link works for one hour. If you didn't ask for it, you can ignore this email.` }));
    },
    canConfirm: (token) => !!findToken(token, 'confirm'),
    canReset: (token) => !!findToken(token, 'reset'),
    async reset(token, password) {
      // The link is looked up before the slow part, so that two quick presses both work.
      const a = findToken(token, 'reset');
      const hash = await hashPassword(password);
      if (!a) throw new HttpError(410, 'This link has expired or was already used. Ask for a new one.', '/forgot');
      return db.tx(() => {
        db.run('UPDATE accounts SET pass_hash=? WHERE id=?', hash, a.id);
        db.run('DELETE FROM tokens WHERE account_id=?', a.id);
        db.run('DELETE FROM sessions WHERE account_id=?', a.id);
        app.push.onlyThis(a.id);
        tellPassword(a);
        // An email alone is not enough for an account with two-step sign-in. The code comes next.
        return a.totp_enc ? { second: makeToken(a.id, 'second', DAY / 144) } : { token: self.start(a.id) };
      });
    },
    async changePassword(account, oldOne, newOne, phone = 0) {
      if (!(await checkPassword(String(oldOne || ''), account.pass_hash))) return false;
      const hash = await hashPassword(newOne);
      db.tx(() => {
        db.run('UPDATE accounts SET pass_hash=? WHERE id=?', hash, account.id);
        db.run('DELETE FROM tokens WHERE account_id=?', account.id);
        db.run('DELETE FROM sessions WHERE account_id=?', account.id);
        app.push.onlyThis(account.id, phone);
        tellPassword(account);
      });
      return self.start(account.id);
    },

    // ---- Another email address. A link goes to the new one, and nothing changes before it is pressed.
    // Why this account can't move, in plain words, or ''. That the new address belongs to somebody else is never said here.
    moveProblem: (a, email) => (!validEmail(email) ? T('Please check the email address.') : email === a.email ? T('This is your address already.') : a.email.endsWith(MADE_UP) ? 'This is the account of a rehearsal, so its address stays.' : adminHere(a.email) && !adminMoves(a.email) ? 'This address stands in ADMIN_EMAILS, in the settings of your server. Change it there first.' : ''),
    // Always ends the same way for whoever asks. If the address has an account, only its owner hears that, by email.
    askMove(a, email) {
      if (taken(email)) return void withLang(db.get('SELECT lang FROM accounts WHERE email=?', email)?.lang || lang(), () => app.mail({ to: email, subject: T`You already have a ${config.appName} account`, body: T`Someone wanted to use this address for another account. It has an account already, so nothing was changed.\n\nSign in: ${config.baseUrl}/login\n\nIf this wasn't you, you can ignore this email.` }));
      const t = makeToken(a.id, 'move', DAY, email);
      app.mail({ to: email, until: app.now() + DAY, subject: T`Your new address for ${config.appName}`, body: T`Open this link to use this address for your account:\n${config.baseUrl}/email?token=${t}\n\nThe link works once, for one day. Until then, your old address stays. If you didn't ask for this, you can ignore this email.` });
    },
    // Whose link this is, and which address it is for.
    moving: (token) => findToken(token, 'move'),
    // `signedIn` is the account that is signed in where the link was pressed. Anybody else needs the password. Returns { error: 'password' | 'gone' },
    // or like the other ways in: the token of a new session, or the second step.
    async finishMove(token, { signedIn = null, password = '', phone = 0 } = {}) {
      const a = findToken(token, 'move'); if (!a) throw new HttpError(410, 'This link has expired or was already used. Ask for a new one on your Account page.', '/login');
      if (a.paused_at) throw new HttpError(403, T`Your account is paused, so this is not possible right now. The reason: ${a.paused_reason}`);
      const own = signedIn?.id === a.id; if (!own && !(await checkPassword(String(password).slice(0, 1000), a.pass_hash))) return { error: 'password' };
      const done = db.tx(() => {
        // Two presses can arrive together. The second one finds the link used.
        const now = findToken(token, 'move'); if (!now || !move(now, now.to_email)) return null;
        app.push.onlyThis(a.id, own ? phone : 0);
        return !own && a.totp_enc ? { second: makeToken(a.id, 'second', DAY / 144) } : { token: self.start(a.id) };
      });
      if (!done) return { error: 'gone' };
      app.billing.renamed(db.get('SELECT * FROM accounts WHERE id=?', a.id));
      return done;
    },
    // By the hand of the app's owner, for somebody who can't open their old mailbox any more or typed it wrong when they signed up. Signs out everywhere,
    // and writes to both addresses. Returns the account, or { error } with the reason in plain English, for Admin.
    moveAccount(account, email) {
      const to = String(email || '').trim().toLowerCase(), a = db.get('SELECT * FROM accounts WHERE id=? AND is_system=0', account.id), error = !a ? 'This account is gone.' : self.moveProblem(a, to) || (taken(to) ? 'This address has an account already.' : '');
      if (error) return { error };
      if (!move(a, to)) return { error: 'This address has an account already.' };
      app.push.onlyThis(a.id);
      const now = db.get('SELECT * FROM accounts WHERE id=?', a.id);
      // Somebody who never confirmed gets the link to do that. Nobody else has seen this mailbox yet.
      withLang(a.lang || lang(), () => (a.verified_at ? app.mail({ to, subject: T`Your ${config.appName} account has this address now`, body: `${T`You asked us to change your address from ${a.email}. Sign in with this one, and with the same password as before:`}\n${config.baseUrl}/login\n\n${T('Forgot the password:')} ${config.baseUrl}/forgot` }) : self.sendConfirm(now)));
      app.billing.renamed(now);
      return now;
    },
    checkPassword: (account, p) => checkPassword(String(p || ''), account.pass_hash),

    // ---- For Admin
    // The last day somebody was here while signed in. Only the day is kept, and it is written once a day.
    here(a) { const day = dayKey(app.now()); if (a.last_day !== day) db.run('UPDATE accounts SET last_day=? WHERE id=?', day, a.id); },
    // Another email with a link to confirm the address. The link in the first one still works until its own end.
    askAgain(a) {
      const t = randomToken(), { appName, baseUrl } = config;
      db.tx(() => {
        db.run("INSERT INTO tokens(hash,account_id,kind,expires_at) VALUES(?,?,'confirm',?)", sha256(t), a.id, app.now() + 2 * DAY);
        db.run('UPDATE accounts SET asked_again_at=? WHERE id=?', app.now(), a.id);
        withLang(a.signup_lang, () => app.mail({ to: a.email, until: app.now() + 2 * DAY, subject: T`Your ${appName} account is nearly ready`, body: T`You signed up for ${appName}, but your email address is not confirmed yet.\n\nOpen this link to finish. If the page asks for your password, type the one you chose:\n${baseUrl}/confirm?token=${t}\n\nThe link works for 2 days. Forgot the password? Sign up again with this address, and choose a new one:\n${baseUrl}/signup\n\nIf you didn't sign up, you can ignore this email.` }));
      });
    },
  };
  return self;
}
