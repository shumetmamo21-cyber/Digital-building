// What people read about the price and about paying: the price in birr first, who gets the money, how it goes on and what happens at the end, no plan that is
// not on sale, and Polar only where somebody can really pay by card.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { costTest, startApp } from './helpers.js';
import { GUIDES, searchGuides } from '../src/pages/guides.js';
import { withLang } from '../src/i18n.js';

const DAY = 86400000, PW = 'correct horse battery';
const SET = { on: 'yes', telebirr: '0911 22 33 44', telebirrName: 'Yuii Shop', rate: '150', price_starter: '2900', price_growth: '5900', price_pro: '', password: PW };
// birr: telebirr is on. card: Polar is connected. Starter and Growth are on sale, Pro is not.
const start = async (t, { birr = true, card = false, env = {}, plans = ['starter', 'growth'] } = {}) => {
  const s = await startApp({ plans, env: { SUPPORT_EMAIL: 'help@example.com', COMPANY_NAME: 'Yuii Software', LEGAL_COUNTRY: 'Ethiopia', ...env } }); t.after(s.stop);
  const boss = await s.owner('boss@example.com', { shop: null }), o = await s.owner('o@example.com'); s.db.run('UPDATE sessions SET expires_at=expires_at*3'); s.app.ai.name = 'fake'; costTest(s, 0.1);
  if (birr) assert.equal((await boss.post('/admin/transfers', SET)).status, 303); if (card) s.app.billing.ready = () => true;
  let seen = (await s.mails()).length; const mails = async () => { const all = await s.mails(), out = all.slice(seen); seen = all.length; return out.filter((m) => m.to[0] === 'o@example.com'); };
  return { s, boss, o, mails };
};
const body = (h) => h.replace(/<head>[^]*?<\/head>/, '').replace(/<script[^]*?<\/script>/g, ''), plain = (h) => body(h).replace(/<[^>]*>/g, ' ').replace(/&#39;/g, "'").replace(/\s+/g, ' ');
const order = (text, ...parts) => { let at = -1; for (const p of parts) { const i = text.search(p); assert.ok(i > at, `${p} stands at ${i}, after ${at}: ${text.slice(0, 1500)}`); at = i; } };
const WHO = /straight to Yuii Software, who runs/, MORE = /pay again before the last day/, END = /the plan ends by itself: nothing is taken/, CARD = [/the money goes to Polar/, /Polar charges your card again/, /When you cancel, the plan works until/];
const PAGES = ['/', '/pricing', '/how', '/safety', '/for', '/for/salons', '/guides', '/guides/plans', '/signup', '/sitemap.xml', '/app.webmanifest', '/robots.txt', '/guides?q=plan', '/guides?q=pro', '/guides?q=card'];

test('with telebirr or bank and no card: birr everywhere, three sentences, and not one word about Polar or dollars', async (t) => {
  const { s, o, mails } = await start(t), v = s.browser();
  // The example answers on the pages for each kind of shop are in dollars. They are no prices of this app.
  for (const p of PAGES) { const h = (await v.get(p)).html; assert.doesNotMatch(h, /Polar|\$(?:19|39|99|190|390|990)\b/, p); assert.doesNotMatch(plain(h), /\bPro\b|15,000/, `Pro is not on sale, and ${p} offers it`); }
  const price = plain((await v.get('/pricing')).html); order(price, /2,900 birr/, /5,900 birr/, WHO, MORE, END); assert.doesNotMatch(price, /your card/);
  const plan = plain((await o.get('/app/billing')).html); order(plan, /2,900 birr for a month/, /5,900 birr for a month/, WHO, MORE, END); assert.doesNotMatch(plan, /Polar|\$\d|\bPro\b/);
  const guide = plain((await v.get('/guides/plans')).html); for (const x of [WHO, MORE, END]) assert.match(guide, x); order(plain((await o.get('/app/billing/transfer')).html), /2,900 birr/, WHO, MORE, END);
  await mails(); s.clock.t = o.account().trial_ends_at - DAY; s.app.jobs.trialMail(); s.clock.t = o.account().trial_ends_at + 3600000; s.app.jobs.trialOverMail(); const sent = await mails(); assert.equal(sent.length, 2);
  for (const m of sent) { order(m.text, /- Starter: 2,900 birr a month\n/, /- Growth: 5,900 birr a month\n/, WHO, MORE, END, /\/app\/billing/); assert.doesNotMatch(m.text, /Polar|\$|by card|Pro:/); }
});
test('with both ways, birr comes first on every page and in every email, and a plan without a price in birr says so', async (t) => {
  const { s, boss, o, mails } = await start(t, { card: true }), v = s.browser();
  await boss.post('/admin/transfers', { ...SET, price_growth: '' }); const h = plain((await v.get('/pricing')).html); order(h, /2,900 birr for a month/, /Or \$19 a month, by card/, /\$39 a month/, /Only by card/, WHO, CARD[0]); for (const x of [MORE, END, ...CARD]) assert.match(h, x);
  order(plain((await v.get('/')).html), /2,900 birr/, /\$39/); order(plain((await o.get('/app/billing')).html), /2,900 birr for a month/, WHO, MORE, END, /Or pay by card/, /\$19/, CARD[0]);
  await mails(); s.clock.t = o.account().trial_ends_at - DAY; s.app.jobs.trialMail(); const [m] = await mails(); order(m.text, /- Starter: 2,900 birr a month, or \$19 by card/, /- Growth: \$39 a month, by card/, WHO, CARD[0], CARD[2]);
});
test('with cards only, nothing invents a price in birr, and the page says how to ask', async (t) => {
  const { s, o } = await start(t, { birr: false, card: true }), v = s.browser(), ASK = /No price in birr stands here yet\. You can pay another way\. Write to help@example\.com ?, and ask/;
  for (const p of ['/pricing', '/guides/plans']) { const h = plain((await v.get(p)).html); assert.match(h, CARD[0]); assert.doesNotMatch(h, WHO); } const h = plain((await v.get('/pricing')).html); assert.match(h, ASK); assert.match(h, /\$19/); assert.doesNotMatch(h, /[\d,]+ birr/);
  assert.match(plain((await o.get('/app/billing')).html), ASK);
});
test('with no way to pay yet, no page and no email speaks of Polar, a card or a pick that leads nowhere', async (t) => {
  const { s, o, mails } = await start(t, { birr: false }), v = s.browser(), ASK = /No price in birr stands here yet\. You can pay another way\. Write to help@example\.com ?, and ask/;
  for (const p of PAGES) assert.doesNotMatch((await v.get(p)).html, /Polar/, p); for (const p of ['/pricing', '/guides/plans']) assert.match(plain((await v.get(p)).html), ASK, p); const plan = plain((await o.get('/app/billing')).html); assert.match(plan, ASK); assert.doesNotMatch(plan, /Polar|by card/);
  await mails(); s.clock.t = o.account().trial_ends_at - DAY; s.app.jobs.trialMail(); let [m] = await mails(); assert.match(m.text, ASK); assert.match(m.text, /See your plan/); assert.doesNotMatch(m.text, /Polar|Pick a plan:|\$19|by card/);
  // A plan that was paid by hand ends: the way from before is named, and no card.
  s.app.hands.give(o.account(), { plan: 'starter', months: 1, amount: 290000, currency: 'ETB', once: 'hand-31-a' }); await mails(); s.clock.t = o.account().hand_until - 6 * DAY; s.app.hands.work(); [m] = await mails(); assert.match(m.text, /pay the same way as before and write to help@example\.com/); assert.doesNotMatch(m.text, /card|Polar/);
  // Nobody to write to, and no plan on sale.
  s.config.supportEmail = ''; assert.match(plain((await v.get('/pricing')).html), /Nobody can pay for a plan here yet/); for (const k of ['starter', 'growth']) s.app.sale.set(k, false); const none = plain((await v.get('/pricing')).html); assert.match(none, /No plan can be bought right now/); assert.doesNotMatch(none, /\$\d|Growth|Starter/);
});
test('a plan that goes off sale is gone from every page and email at once, and who has it is told honestly', async (t) => {
  const { s, o, mails } = await start(t), v = s.browser(); s.app.hands.give(o.account(), { plan: 'growth', months: 1, amount: 590000, currency: 'ETB', once: 'hand-31-b' }); const [paid] = await mails(); assert.match(paid.text, MORE);
  s.app.sale.set('growth', false); for (const p of PAGES) assert.doesNotMatch(plain((await v.get(p)).html), /Growth|5,900/, p); assert.doesNotMatch(plain((await o.get('/app/billing/transfer')).html), /Growth|5,900/);
  s.clock.t = o.account().hand_until - 6 * DAY; s.app.hands.work(); const [m] = await mails(); assert.match(m.text, /The Growth plan is not on sale any more\./); assert.match(m.text, /- Starter: 2,900 birr a month/); assert.doesNotMatch(m.text, /- Growth/); assert.match(m.text, /pick a plan/);
  assert.equal((await o.post('/app/billing/buy/growth', {})).status, 404);
});
test('who pays by telebirr reads nothing about invoices of Polar, and who pays by card does', async (t) => {
  const { s, o } = await start(t, { card: true }), id = o.account().id; s.app.hands.give(o.account(), { plan: 'starter', months: 3, amount: 870000, currency: 'ETB', once: 'hand-31-c' });
  let h = plain((await o.get('/app/billing')).html); assert.match(h, /What you paid/); assert.doesNotMatch(h, /Polar sends those invoices/); s.db.run("UPDATE accounts SET plan='starter', plan_status='active', polar_scope='live', polar_subscription_id='sub_1' WHERE id=?", id); h = plain((await o.get('/app/billing')).html); assert.match(h, /Polar sends those invoices/); for (const x of CARD) assert.match(h, x);
});
test('the same holds in Amharic and Afaan Oromo, and a name of a company can hold anything', async (t) => {
  const { s, o, mails } = await start(t); s.config.companyName = '<b>A&B</b> ${1} {2}'; const v = s.browser();
  for (const l of ['am', 'om']) {
    const h = (await v.get(`/pricing?lang=${l}`)).html; assert.ok(h.includes('&lt;b&gt;A&amp;B&lt;/b&gt; ${1} {2}'), l); assert.doesNotMatch(h, /Polar|\$\d/); assert.match(plain(h), l === 'am' ? /2,900 ብር/ : /qarshii 2,900/); assert.doesNotMatch(plain(h), /Who gets the money|pay again before/);
    withLang(l, () => { const all = Object.values(GUIDES).map((g) => String(g.body(s.app))).join(' '); assert.doesNotMatch(all, /Polar/); assert.ok(searchGuides(s.app, 'telebirr').length); });
    s.db.run('UPDATE accounts SET lang=? WHERE id=?', l, o.account().id); s.db.run("DELETE FROM settings WHERE name LIKE 'trial_mail_%'"); await mails(); s.clock.t = o.account().trial_ends_at - DAY; s.app.jobs.trialMail(); const [m] = await mails(); assert.match(m.text, l === 'am' ? /2,900 ብር/ : /qarshii 2,900/); assert.doesNotMatch(m.text, /Polar|\$1|pay again|a month/);
  }
});
