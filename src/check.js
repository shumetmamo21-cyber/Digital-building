// "Check everything": tries for real what the app needs and what costs nothing, and says what is the one next step. Each line is green, or says in one
// sentence what to do, with the button that leads there. No key, no address and no answer of a service is ever part of a line.
import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import tls from 'node:tls';
import { decrypt, hmac, randomToken } from './crypto.js';
import { VERSION } from './db.js';
import { onAccount } from './getpaid.js';
import { PLANS } from './plans.js';
import { privacy, terms } from './pages/legal.js';
import { MOST, percent } from './sale.js';
import { showDay } from './time.js';
import { TABLES, tryCopy } from './try-copy.js';

const DAY = 86400000, MB = 1048576;
// A check that failed is held against the app for a day. After that it has to be tried again.
const HOLDS = DAY, AGAIN = 7 * DAY;
// How long each one may take, and how far the clock of the server may be off.
const WAIT = 20000, COPY = 60000, OFF = 2 * 60000;
// With this much free space, a disk is not full, however large it is.
const ROOM = 5 * 1024 * 1048576;
export const at = (k) => `/admin?do=${k}#do-${k}`;
const size = (b) => (b >= 1024 * MB ? `${(b / 1024 / MB).toFixed(1)} GB` : `${Math.round(b / MB)} MB`);
const good = (say) => ({ ok: true, say }), bad = (say, to = '', button = '', soft = false) => ({ ok: false, say, to, button, soft });
// Everything in the order in which it is done. The steps of the Setup page have the same order. `soft` lines are good to have: they never hold anything back.
const ORDER = [
  ['storage', 'Storage'], ['memory', 'Memory'], ['backup', 'Backup'], ['clock', 'Clock'], ['details', 'Your name and details'], ['ai', 'AI'], ['accuracy', 'Accuracy test'], ['second', 'Test of the second check'], ['fresh', 'Fresh questions'], ['email', 'Email'],
  ['address', 'Web address'], ['plans', 'Plans for sale'], ['payments', 'Way of payment'], ['legal', 'Terms and privacy'], ['testers', 'Test accounts'], ['telegram', 'Alerts in Telegram'], ['outside', 'Backups away from the server'], ['rehearsal', 'Rehearsal'],
];
const TO = { plans: ['/admin/plans', 'Open plans for sale'], testers: ['/admin/testers', 'Open testers'], payments: [at('payments'), 'Open payments'] };
const toOf = (k) => TO[k] || [at(k), 'Open this step'];

export function check(app) {
  const { db, config } = app;
  const get = () => { try { return JSON.parse(db.get("SELECT value FROM settings WHERE name='check_all'")?.value) || null; } catch { return null; } };
  const put = (v) => db.run("INSERT INTO settings(name,value) VALUES('check_all',?) ON CONFLICT(name) DO UPDATE SET value=excluded.value", JSON.stringify(v));
  const server = () => (/railway/i.test(config.hosting) ? ['https://railway.com/dashboard', 'Open Railway'] : []);
  const alert = (kind) => app.alerts.open().some((a) => a.kind === kind), bot = () => app.setup.get().alertBot;
  // What a line was tried with. When that is another one now, the line counts for nothing. Only a one-way form of it is kept.
  const WITH = {
    ai: () => [app.ai.name, config.ai.model, config.ai.anthropicKey, config.ai.compatibleKey, config.ai.compatibleUrl], email: () => [config.email.resendKey, config.email.from], address: () => [config.baseUrl], telegram: () => [bot()?.token, bot()?.chat],
    payments: () => [config.polar.token, config.polar.apiUrl, app.transfers.get(), app.sale.items()], outside: () => [app.setup.get().outside?.since], storage: () => [config.dataDir, config.storageAtRisk],
  };
  const mark = (k) => hmac(config.secret, 'check', JSON.stringify([k, WITH[k]?.() ?? null])).slice(0, 16);

  // ---- What is tried for real. Each returns a line, and may throw.
  const TRY = {
    async storage() {
      if (config.storageAtRisk) return bad('Add a volume with the mount path /data to this service, because without it everything is lost at the next update.', ...server());
      // The name is one that is deleted at the next start, if the app stops right here.
      const file = path.join(config.dataDir, `download-${randomToken(8)}.db`), data = crypto.randomBytes(65536);
      try { fs.writeFileSync(file, data, { mode: 0o600, flush: true }); if (!fs.readFileSync(file).equals(data)) return bad('Restart the app and check again, because the disk did not give back what was written.', ...server()); } catch { return bad('Make the volume of this app larger, because nothing more can be written to the disk.', ...server()); } finally { fs.rmSync(file, { force: true }); }
      const used = app.jobs.disk(), left = app.jobs.left(), free = left === null ? '' : `${size(left)} are free`;
      // On a large disk that others share, one part in five is still plenty.
      return used >= 0.8 && !(left > ROOM) ? bad(`Make the volume of this app larger, because ${Math.round(used * 100)}% of it is used${free && ` and only ${free}`}.`, ...server()) : good(`Writing and reading works, ${Math.round(used * 100)}% is used${free && `, and ${free}`}.`);
    },
    async memory() {
      const held = process.constrainedMemory?.() || 0, m = app.memory?.() || { used: process.memoryUsage.rss(), limit: held > 0 && held < os.totalmem() ? held : os.totalmem() }, say = `${size(m.used)} of ${size(m.limit)}`;
      return m.used > m.limit * 0.85 ? bad(`Give the app more memory, or restart it, because it uses ${say}.`, ...server()) : good(`It uses ${say}.`);
    },
    async backup() {
      if (alert('backup')) return bad('Make room on the disk, because the daily backup failed and is tried again every hour.', ...server());
      const count = () => TABLES.map((t) => db.get(`SELECT count(*) n FROM ${t}`).n), before = count(), r = await tryCopy(config.dataDir, app.jobs.left(), COPY), after = count(), broken = () => bad('Send this line to the person who builds your app: the backup was made, but it could not be opened again as it was.');
      if (r.room) return bad(`Make the volume of this app larger, because a backup needs ${size(r.room)} of free space.`, ...server());
      // What changed while the copy was made may be in it or not.
      if (!r.sound || r.version !== VERSION || TABLES.some((t, i) => r.counts[t] < Math.min(before[i], after[i]) || r.counts[t] > Math.max(before[i], after[i]))) return broken();
      try { if (r.setup) decrypt(config.secret, r.setup); } catch { return broken(); }
      const last = Number(db.get("SELECT value FROM settings WHERE name='last_backup'")?.value || 0);
      return good(`A copy was made, opened again and looked through, and deleted after that.${last ? ` The last daily one is of ${showDay(last, 'UTC')}.` : ''}`);
    },
    async clock() {
      if (app.jobs.unsure()) return bad('Look at the time of your server, because its clock jumped in the last two days.', '/admin', 'Read the alert');
      // Two services that the app speaks to anyway. Each answer says what time it is there, also when it refuses.
      for (const url of [config.telegramApiUrl, config.email.apiUrl]) {
        const from = app.now(), r = await app.fetch(`${url}/`, { redirect: 'manual', signal: AbortSignal.timeout(8000) }).catch(() => null), there = Date.parse(r?.headers.get('date') || ''); r?.body?.cancel?.().catch(() => {});
        if (!there) continue;
        // The answer gives whole seconds.
        const off = Math.round(((from + app.now()) / 2 - there - 500) / 1000);
        return Math.abs(off) * 1000 > OFF ? bad(`Restart the app, because its clock is ${Math.abs(off) >= 7200 ? `${Math.round(Math.abs(off) / 3600)} hours` : `${Math.round(Math.abs(off) / 60)} minutes`} ${off > 0 ? 'ahead' : 'behind'}.`, ...server()) : good('It is right, compared with the clock of another service.');
      }
      return bad('Check again in a few minutes, because no other clock could be asked.', '', '', true);
    },
    async ai() {
      if (alert('ai')) return bad('Look at your account at the AI service, because the AI keeps failing, most often when no credit is left.', ...toOf('ai'));
      const key = (s) => (s === 401 || s === 403 ? bad('Paste a new key, because the AI service does not accept the one that you use.', ...toOf('ai')) : s === 404 ? bad('Choose another model, because the AI service does not know the one that you use.', ...toOf('ai')) : bad('Check again in a few minutes, because the AI service did not answer as expected.'));
      const fine = good('The AI service accepts your key and knows the model, and only a paid answer can show whether credit is left.');
      // Counting is free. The text is a new one each time, so that the count is never one from before.
      if (config.ai.provider === 'anthropic' && app.ai.largest) try { return (await app.ai.largest([{ id: 1, topic: 'Check', body: randomToken(9) }])) > 0 ? fine : key(0); } catch (e) { return key(e.status); }
      if (config.ai.provider === 'openai-compatible') {
        const r = await app.fetch(`${config.ai.compatibleUrl}/models`, { headers: { authorization: `Bearer ${config.ai.compatibleKey}` }, redirect: 'error', signal: AbortSignal.timeout(15000) }), list = r.ok ? await r.json().catch(() => null) : null; if (!r.ok) r.body?.cancel?.().catch(() => {});
        if (r.status === 401 || r.status === 403) return key(r.status);
        if (Array.isArray(list?.data)) return list.data.some((m) => m?.id === config.ai.model) ? fine : key(404);
      }
      return bad('Press "Test it now" in the AI step, because this AI service can\'t be tried for free, and a try costs less than a cent.', ...toOf('ai'), true);
    },
    async email(me) {
      const no = await app.mailer.tryOut({}, me);
      return !no ? good('A test email was taken by the email service and is on its way to you.') : /confirmed your web address/.test(no) ? bad('Finish the records that Resend shows under Domains, so that it lets you send from your web address.', ...toOf('email')) : /does not accept this key/.test(no) ? bad('Paste a new key, because Resend does not accept the one that you use.', ...toOf('email')) : bad('Look at your account at Resend, because it did not take the test email.', ...toOf('email'));
    },
    async telegram() {
      const t = bot(); if (!t?.chat) return bad('Connect a Telegram bot for alerts, so that you hear of a problem also when email is broken.', '/admin/alerts', 'Open alerts', true);
      return (await app.alerts.send(t, `A test from ${config.appName}. Alerts reach you here.`)) ? bad('Connect your Telegram alerts again, because the test message did not arrive.', '/admin/alerts', 'Open alerts') : good('A test message is in your Telegram.');
    },
    async address() {
      const url = new URL(config.baseUrl), no = await app.setup.checkAddress(config.baseUrl);
      if (no) return bad(/reaches this app, but/.test(no) ? 'Switch off the proxy in front of your web address, because it changes the address on the way.' : 'Look at the records of your web address, because it does not lead to this app.', ...toOf('address'));
      const ends = await (app.certificate || certificate)(url.hostname), days = Math.floor((ends - app.now()) / DAY);
      // Hosts make a new one about a month before the end.
      return !(ends > 0) ? bad('Check again in a few minutes, because the certificate could not be read.', '', '', true) : days < 14 ? bad(`Renew the certificate of your web address at your host, because it ends ${days < 0 ? 'now' : `in ${days} ${days === 1 ? 'day' : 'days'}`}.`, ...(server().length ? server() : toOf('address'))) : good(`It leads to this app, and its certificate is good until ${showDay(ends, 'UTC')}.`);
    },
    async payments() {
      const t = app.transfers, ways = [], names = (l) => l.map((k) => PLANS[k].name).join(' and ');
      if (t.open) { if (!onAccount(t.get().ways)) return bad('Write your telebirr number or a bank account.', '/admin/transfers', 'Open paid by transfer'); ways.push(`by telebirr or bank for ${names(t.plans())}`); }
      if (app.billing.status().token) { if (await app.billing.probe()) return bad('Connect Polar again, because it does not know the plans that are on sale here.', ...toOf('payments')); if (app.billing.ready()) ways.push(`by card for ${names(app.sale.list())}`); }
      return ways.length ? good(`Shops can pay ${ways.join(', and ')}.`) : bad('Say how shops can pay you: by telebirr and bank, by card, or both.', ...toOf('payments'));
    },
    // Without one, every copy is on the same disk as the data. The copy of each day is read back by itself, so here it is enough to look when that was.
    async outside() {
      const o = app.outside.settings(), last = app.outside.lastAt();
      if (!o) return bad('Connect a storage away from the server, so that a broken server takes nothing with it.', '/admin/outside', 'Open backups', true);
      if (o.wait || alert('copy') || alert('copy_old') || app.now() - Math.max(last, o.since) > 2 * DAY) return bad('Look at the backups away from the server, because no new copy has arrived there.', '/admin/outside', 'Open backups');
      return last ? good(`The last copy arrived on ${showDay(last, 'UTC')} and was read back.`) : good('It is connected, and the first copy is on its way.');
    },
  };
  // ---- What is known without trying.
  const KNOWN = {
    details: () => good(`${config.companyName} in ${config.legalCountry}.`),
    accuracy: () => { const t = app.setup.accuracy(); return good(`${t.right} of ${t.total} were right and nothing false was told, on ${showDay(t.at, 'UTC')}.`); },
    second: () => { const t = app.setup.second(); return good(`All ${t.total} wrong answers were stopped, on ${showDay(t.at, 'UTC')}.`); },
    fresh: () => { const t = app.setup.fresh(); return good(`${t.right} of ${t.total} were right and nothing false was told, on ${showDay(t.at, 'UTC')}.`); },
    plans: () => good(`${app.sale.list().map((k) => PLANS[k].name).join(', ')}: the AI costs at most ${percent(MOST)} of the price.`),
    // A place that nobody has filled in stands in square brackets there.
    legal: () => (/\[[A-Z]/.test(`${terms(app)}${privacy(app)}`.replace(/<[^>]*>/g, ' ')) ? bad('Fill in what is missing on your terms and privacy page: it stands there in square brackets.', ...toOf('legal')) : good('You approved both pages, and nothing is missing in them.')),
    rehearsal: () => { const r = app.rehearsal.last(); return r?.whole ? good(`You did all of it on ${showDay(r.at, 'UTC')}, and everything of it is deleted.`) : bad('Play through the whole app once as a shop owner, which takes about ten minutes.', '/admin/rehearsal', 'Open the rehearsal', true); },
  };

  // One check with a time limit. Whatever goes wrong becomes a line, so that the others go on.
  const one = async (k, me) => {
    let timer;
    const late = new Promise((ok) => { timer = setTimeout(() => ok(bad('Check again in a few minutes, because this took too long.')), k === 'backup' ? COPY + 5000 : app.checkWait || WAIT); });
    try { return await Promise.race([TRY[k](me), late]); } catch (e) { app.log('check_failed', { check: k, error: e?.name || 'Error' }); return bad('Check again in a few minutes, because this could not be tried.'); } finally { clearTimeout(timer); }
  };
  const self = {
    running: null,
    // Pressing twice runs it once. What a step of the setup says is missing is not tried.
    run(me) {
      if (self.running) return self.running;
      const open = new Set(app.setup.steps().map((x) => x.key)), keys = Object.keys(TRY).filter((k) => !open.has(k)), marks = Object.fromEntries(keys.map((k) => [k, mark(k)]));
      self.running = (async () => {
        const lines = Object.fromEntries(await Promise.all(keys.map(async (k) => [k, { ...(await one(k, me)), at: app.now(), mark: marks[k] }])));
        if (!app.closed) put({ at: app.now(), version: config.version, lines });
      })().catch((e) => app.log('error', { where: 'check', error: String(e?.name) })).finally(() => { self.running = null; });
      return self.running;
    },
    last: () => { const l = get(); return l && { at: l.at, version: l.version }; },
    // Every line as it is now: what the setup says, what was tried, or that it was not tried yet.
    lines() {
      const steps = app.setup.steps(), was = get()?.lines || {}, now = app.now();
      return ORDER.flatMap(([key, title]) => {
        const s = steps.find((x) => x.key === key), [to, button] = toOf(key);
        if (s) return [{ key, title, ...bad(s.one, to, button) }];
        if (key === 'testers') return [];
        if (!TRY[key]) return [{ key, title, ...KNOWN[key]() }];
        const l = was[key]; return [{ key, title, ...(l && l.mark === mark(key) && l.at <= now && now - l.at < (l.ok ? AGAIN : HOLDS) ? l : { ok: null, say: l ? 'This was not tried lately.' : 'This was not tried yet.' }) }];
      });
    },
    // The one next step, the same one everywhere: { key, say, to, button }, or nothing when nothing is left to do.
    next() {
      const line = self.lines().find((l) => l.ok === false && !l.soft); if (line) return { key: line.key, say: line.say, to: line.to || '/admin/check', button: line.button || 'Check again' };
      // The app is open, or its owner closed it again while people use it: nobody has to press anything.
      const shut = db.all('SELECT email FROM accounts WHERE is_system=0 AND free=0 AND tester!=1 AND verified_at IS NOT NULL').some((a) => !config.adminEmails.includes(a.email));
      if (app.setup.canSignUp() || app.setup.locked('signupsOpen') || shut) return null;
      const l = self.last(); if (!l || app.now() - l.at > AGAIN || l.version !== config.version) return { key: 'check', say: 'Press "Check everything", to see that each part really works.', to: '/admin/check', button: 'Go there' };
      if (!app.rehearsal.last()?.whole) return { key: 'rehearsal', say: app.rehearsal.now() ? 'Go on with the rehearsal.' : 'Do the rehearsal: play through the whole app once as a shop owner, in about ten minutes.', to: '/admin/rehearsal', button: 'Open the rehearsal' };
      return { key: 'open', say: 'Open your app, and new customers can sign up.', to: at('open'), button: 'Go there' };
    },
  };
  return self;
}
// Until when the certificate of a web address is good. Reading it costs nothing and sends nothing.
function certificate(host) {
  return new Promise((ok, no) => {
    const s = tls.connect({ host, port: 443, servername: host, timeout: 10000 }, () => { const c = s.getPeerCertificate(); s.destroy(); ok(Date.parse(c?.valid_to || '')); });
    s.once('error', no); s.once('timeout', () => { s.destroy(); no(new Error('timeout')); });
  });
}
