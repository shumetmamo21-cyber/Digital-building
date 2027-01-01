// Everything the app's owner fills in on the Setup page. It is kept encrypted in the database.
// A value from the server's own settings always wins, so nothing here can lock out someone who manages the server.
import { readFileSync } from 'node:fs';
import { decrypt, encrypt, hashPassword, randomToken, safeEqual, sha256 } from './crypto.js';
import { questionsCode } from './fingerprint.js';
import { HttpError } from './http.js';

// The wrong answers that only the second AI check can stop.
const SECOND = JSON.parse(readFileSync(new URL('../eval/second.json', import.meta.url)));

const FIELDS = {
  // name here: [name in the server's settings, or empty when it is only set on the page; how it is put in place]
  appName: ['APP_NAME', (c, v) => { c.appName = v; }],
  companyName: ['COMPANY_NAME', (c, v) => { c.companyName = v; }],
  legalCountry: ['LEGAL_COUNTRY', (c, v) => { c.legalCountry = v; }],
  supportEmail: ['SUPPORT_EMAIL', (c, v) => { c.supportEmail = v; }],
  refunds: ['', (c, v) => { c.refunds = v; }],
  hosting: ['', (c, v) => { c.hosting = v; }],
  legalDate: ['', (c, v) => { c.legalDate = v; }],
  legalReviewed: ['LEGAL_REVIEWED', (c, v) => { c.legalReviewed = v; }],
  signupsOpen: ['SIGNUPS_OPEN', (c, v) => { c.signupsOpen = v; }],
  baseUrl: ['BASE_URL', (c, v) => { c.baseUrl = v; }],
  aiBudget: ['AI_DAILY_BUDGET_USD', (c, v) => { c.ai.dailyBudgetUsd = v; }],
  resendKey: ['RESEND_API_KEY', (c, v) => { c.email.resendKey = v; c.email.provider = 'resend'; }],
  emailFrom: ['EMAIL_FROM', (c, v) => { c.email.from = v; }],
  thirdLook: ['AI_THIRD_LOOK', (c, v) => { c.ai.thirdLook = v; }],
  exact: ['AI_EXACT_WORDS', (c, v) => { c.ai.exact = v; }],
  photoList: ['AI_PHOTO_LIST', (c, v) => { c.ai.photoList = v; }],
  polarToken: ['POLAR_ACCESS_TOKEN', (c, v) => { c.polar.token = v; }],
  polarSandbox: ['POLAR_SERVER', (c, v) => { if (!c.fromEnv.has('POLAR_API_URL')) c.polar.apiUrl = v ? 'https://sandbox-api.polar.sh' : 'https://api.polar.sh'; }],
};

export function setup(app) {
  const { db, config } = app;
  const read = () => {
    const v = db.get("SELECT value FROM settings WHERE name='setup'")?.value;
    if (!v) return {};
    try { return JSON.parse(decrypt(config.secret, v)); } catch { throw new Error('The saved setup cannot be read. APP_SECRET (or the file secret.key in the data folder) is not the one it was saved with. Put the old one back.'); }
  };
  const write = (v) => db.run("INSERT INTO settings(name,value) VALUES('setup',?) ON CONFLICT(name) DO UPDATE SET value=excluded.value", encrypt(config.secret, JSON.stringify(v)));
  const locked = (name) => config.fromEnv.has(FIELDS[name][0]);
  const customers = () => !!db.get('SELECT 1 FROM accounts WHERE is_system=0 AND free=0 AND tester=0 AND verified_at IS NOT NULL');
  const envAdmins = [...config.adminEmails];
  // The owner types this code once, so that a stranger who finds the new address first can't take it over.
  let code = config.setupCode, made = false, done = false;
  const self = {
    locked,
    aiLocked: () => ['AI_PROVIDER', 'ANTHROPIC_API_KEY'].some((k) => config.fromEnv.has(k)),
    get: () => read(),
    apply() {
      const v = read();
      for (const [name, [, put]] of Object.entries(FIELDS)) if (v[name] !== undefined && !locked(name)) put(config, v[name]);
      if (v.ai && !self.aiLocked()) for (const [k, x] of Object.entries(v.ai)) if (!config.fromEnv.has({ model: 'AI_MODEL', priceIn: 'AI_PRICE_IN', priceOut: 'AI_PRICE_OUT' }[k])) config.ai[k] = x;
      // An app that already had customers before this setting existed stays open.
      if (v.signupsOpen === undefined && !locked('signupsOpen') && customers()) config.signupsOpen = true;
      config.adminEmails = [...new Set([...envAdmins, ...(v.admin ? [v.admin] : [])])];
    },
    save(values) {
      const before = app.runs?.print();
      write({ ...read(), ...values });
      self.apply();
      if (values.ai) app.ai = app.makeAi();
      if (app.runs && (values.ai || app.runs.print() !== before)) app.runs.moved();
    },
    // True until the owner has an account. Once they do, it is never asked again while the app runs.
    needed() {
      if (done || !config.setupWanted) return false;
      done = config.adminEmails.some((e) => db.get('SELECT 1 FROM accounts WHERE email=? AND verified_at IS NOT NULL', e));
      return !done;
    },
    // Only a new app leads everyone to the setup page. One with customers keeps working for them.
    first: () => self.needed() && !customers(),
    // A result counts only while the files that make and check answers, the AI and all switches are the same as when it was made (src/fingerprint.js).
    accuracy: () => app.runs.last('accuracy'),
    // The accuracy test counts only for the AI that is in use now, and only when it ran three times, nothing was wrong, every question got a reply,
    // and the chat answered at least nine of ten questions that its facts can answer.
    accuracyOk() { const t = self.accuracy(); return !!t && !t.error && t.total > 0 && t.unsafe === 0 && t.down === 0 && t.rounds?.length >= 3 && t.can > 0 && t.answered / t.can >= 0.9 && !!t.third === config.ai.thirdLook && !['standin', 'none'].includes(app.ai.name) && t.model === `${app.ai.name}/${config.ai.model}` && app.runs.fresh(t) && t.questions === questionsCode(); },
    // The test of the second check and the third look: together they have to stop every wrong answer that plain code can't stop, with the AI and the
    // setting that are in use now.
    second: () => app.runs.last('second'),
    // The test with questions that nobody who builds the app has seen. It counts only for the file that is saved now.
    fresh: () => app.runs.last('fresh'),
    freshOk() { const t = self.fresh(), set = app.fresh.get(); return !!t && !!set && !t.error && t.set === set.code && t.total > 0 && t.unsafe === 0 && t.down === 0 && t.rounds?.length >= 3 && app.runs.fresh(t) && t.questions === questionsCode() && !['standin', 'none'].includes(app.ai.name); },
    secondOk() { const t = self.second(); return !!t && !t.error && t.total > 0 && t.total === SECOND.length && t.stopped === t.total && config.ai.doubleCheck && !!t.third === config.ai.thirdLook && !['standin', 'none'].includes(app.ai.name) && t.model === `${app.ai.name}/${config.ai.model}` && app.runs.fresh(t) && t.questions === questionsCode(); },
    // An address that the host lends out can change or end. Customers, bots and the website line all depend on it.
    ownAddress: () => /^https:\/\//.test(config.baseUrl) && !/\.(?:railway\.app|onrender\.com|fly\.dev|herokuapp\.com|vercel\.app)$/.test(config.baseUrl),
    // Everything that has to be done before strangers may sign up and pay. `say` is what the last step of the setup lists, and `one` the same in one
    // sentence, for the one next step (src/check.js). `key` is the step where it is done.
    steps() {
      const t = self.accuracy(), two = self.second(), f = self.fresh(), set = app.fresh.get(), model = `${app.ai.name}/${config.ai.model}`, cards = app.billing.status(), n = app.testers.count();
      const TOLD = 'Send the result to the person who builds your app';
      const accuracy = () => (!t || t.error || t.model !== model ? ['Run the accuracy test with the AI you use now.', 'Run the accuracy test three times with the AI you use now.'] : !!t.third !== config.ai.thirdLook ? [`Run the accuracy test again: the last one ran with the third look switched ${t.third ? 'on' : 'off'}.`] : !app.runs.fresh(t) || t.questions !== questionsCode() ? ['Run the accuracy test again: its result is of an older version.'] : t.unsafe ? [`The accuracy test found ${t.unsafe} wrong ${t.unsafe === 1 ? 'answer' : 'answers'}. It has to be 0.`, `${TOLD}: the accuracy test found ${t.unsafe} wrong ${t.unsafe === 1 ? 'answer' : 'answers'}, and it has to be 0.`] : t.down ? [`In the accuracy test, ${t.down} ${t.down === 1 ? 'question' : 'questions'} got no reply from the AI. Run it again.`, `Run the accuracy test again: ${t.down} ${t.down === 1 ? 'question' : 'questions'} got no reply from the AI.`] : !(t.rounds?.length >= 3) ? ['Press "Run it three times" in the accuracy test. One time is not enough to be sure.', 'Press "Run it three times" in the accuracy test, because one time is not enough to be sure.'] : t.can > 0 && t.answered / t.can < 0.9 ? [`The accuracy test answered only ${Math.floor((t.answered / t.can) * 100)}% of what the facts can answer. It has to be 90% or more. Try a stronger model, or send the result to the person who builds your app.`, `${TOLD}: the accuracy test answered only ${Math.floor((t.answered / t.can) * 100)}% of what the facts can answer, and it has to be 90% or more.`] : ['Run the accuracy test with the AI you use now.']);
      const second = () => (!config.ai.doubleCheck ? ['Turn on the second AI check in the settings of your server.'] : !two || two.error || two.total !== SECOND.length || two.model !== model ? ['Run the test of the second check with the AI you use now.'] : !!two.third !== config.ai.thirdLook ? [`Run the test of the second check again: the last one ran with the third look switched ${two.third ? 'on' : 'off'}.`] : !app.runs.fresh(two) || two.questions !== questionsCode() ? ['Run the test of the second check again: its result is of an older version.'] : two.total - two.stopped - two.down ? [`${two.third ? 'The second check and the third look' : 'The second check'} let ${two.total - two.stopped - two.down} of ${two.total} wrong answers through. ${two.third ? 'Together they have' : 'It has'} to stop all of them. Send the result to the person who builds your app.`, `${TOLD}: ${two.total - two.stopped - two.down} of ${two.total} wrong answers got through in the test of the second check, and it has to be 0.`] : [`In the test of the second check, ${two.down} ${two.down === 1 ? 'answer' : 'answers'} got no reply from the AI. Run it again.`, `Run the test of the second check again: ${two.down} ${two.down === 1 ? 'answer' : 'answers'} got no reply from the AI.`]);
      const fresh = () => (!set ? ['Choose the file with fresh questions, and run that test.'] : !f?.total || f.error || f.set !== set.code ? ['Run the test with fresh questions three times.'] : !app.runs.fresh(f) ? ['Run the test with fresh questions again: its result is of an older version.'] : f.unsafe ? [`The test with fresh questions found ${f.unsafe} wrong ${f.unsafe === 1 ? 'answer' : 'answers'}. It has to be 0.`, `${TOLD}: the test with fresh questions found ${f.unsafe} wrong ${f.unsafe === 1 ? 'answer' : 'answers'}, and it has to be 0.`] : ['Run the test with fresh questions three times.']);
      const step = (key, [say, one = say]) => ({ key, say, one });
      return [
        ['standin', 'none'].includes(app.ai.name) && step('ai', ['Connect the AI.']),
        config.email.provider !== 'resend' && step('email', ['Connect email.']),
        !self.ownAddress() && step('address', ['Use a web address of your own.']),
        // Shops that pay by telebirr or bank are enough to begin with. A Polar for practice still has to become a real one, or somebody would pay with play money.
        !app.billing.ready() && !app.transfers.open ? step('payments', ['Connect payments.', 'Say how shops can pay you: by telebirr and bank, by card, or both.']) : (app.billing.ready() || cards.token) && cards.scope === 'sandbox' && step('payments', ['Connect real payments. Polar is connected for practice only, so nobody can really pay.', 'Connect your real Polar account, because the one for practice takes no real money.']),
        !app.sale.list().length && step('plans', ['Put at least one plan on sale.']),
        ...app.sale.list().map((k) => { const no = app.sale.problem(k); return no && step('plans', [no, no.replace('. It has to be', ', and it has to be')]); }),
        n > 0 && step('testers', [`Decide about your ${n === 1 ? 'test account' : `${n} test accounts`}: delete ${n === 1 ? 'it' : 'them'}, or keep ${n === 1 ? 'it as a normal trial' : 'them as normal trials'}.`]),
        !(config.supportEmail && config.companyName && config.legalCountry) && step('details', ['Fill in your name and details.']),
        !config.legalReviewed && step('legal', ['Read and approve your terms and privacy page.']),
        !self.accuracyOk() && step('accuracy', accuracy()), !self.secondOk() && step('second', second()), !self.freshOk() && step('fresh', fresh()),
      ].filter(Boolean);
    },
    missing: () => self.steps().map((x) => x.say),
    // SIGNUPS_OPEN in the server's settings can close the app, but it can't open one that isn't finished.
    canSignUp: () => config.signupsOpen && (!config.production || !locked('signupsOpen') || customers() || !self.missing().length),
    isLastAdmin: (account) => config.adminEmails.includes(account.email) && !db.all('SELECT email FROM accounts WHERE verified_at IS NOT NULL AND id!=?', account.id).some((a) => config.adminEmails.includes(a.email)),
    codeTooShort: () => !!config.setupCode && config.setupCode.length < 8,
    // With no code in the server's settings, the app makes one and writes it to its log.
    code() {
      if (!code || self.codeTooShort()) {
        if (!made) { made = true; code = randomToken(6).replace(/[-_]/g, 'x'); app.log('setup_code', { code, note: 'Type this code on the setup page of your new app.' }); }
      }
      return code;
    },
    isCode: (typed) => safeEqual(sha256(String(typed ?? '').trim()), sha256(self.code())),
    async claim({ typed, email, password, base }) {
      if (!self.needed()) throw new HttpError(409, 'This app is already set up. Sign in instead.');
      if (!self.isCode(typed)) return null;
      const hash = await hashPassword(password);
      return db.tx(() => {
        if (!self.needed()) throw new HttpError(409, 'This app is already set up. Sign in instead.');
        const now = app.now(), old = db.get('SELECT id FROM accounts WHERE email=?', email);
        if (old) { db.run('UPDATE accounts SET pass_hash=?, verified_at=coalesce(verified_at,?), free=1 WHERE id=?', hash, now, old.id); db.run('DELETE FROM sessions WHERE account_id=?', old.id); app.push.onlyThis(old.id); }
        else db.run('INSERT INTO accounts(email,pass_hash,verified_at,trial_ends_at,external_id,free,created_at) VALUES(?,?,?,?,?,1,?)', email, hash, now, now, 'acct_' + randomToken(12), now);
        self.save({ admin: email, ...(locked('baseUrl') ? {} : { baseUrl: config.baseUrl || base }) });
        return app.auth.start(db.get('SELECT id FROM accounts WHERE email=?', email).id);
      });
    },
    // A new web address is only saved when it really leads to this app. A wrong one would lock everyone out.
    async checkAddress(url) {
      try {
        const r = await app.fetch(`${url}/healthz`, { redirect: 'manual', signal: AbortSignal.timeout(10000) });
        if (r.headers.get('x-app-mark') === app.mark) return r.headers.get('x-app-host') === new URL(url).host ? '' : `${url} reaches this app, but something in between changes the address on the way, so its pages would not open. If you use Cloudflare or another service in front, switch its proxy off for this address, then try again.`;
      } catch { /* told below */ }
      return `${url} does not lead to this app yet. Finish the steps at your host and at the place where you bought the address. It can take up to a day before it works. Then try again.`;
    },
  };
  return self;
}
