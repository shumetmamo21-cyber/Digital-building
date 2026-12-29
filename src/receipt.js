// What a shop owner reads about a payment by telebirr, bank or another way: in the email, on the plan page, and on a page to print.
// It says only what is written down here. The app can't know what the law asks of a tax receipt, so it says that this is none.
import { PLANS } from './plans.js';
import { N, T } from './i18n.js';
import { showPrice } from './products.js';
import { showDay } from './time.js';

const day = (ms) => showDay(ms, 'UTC');
// Payments with an amount, the newest first. Free months and what was a mistake are none.
export const paidRows = (app, a) => app.hands.all(a.id).filter((r) => r.reason === 'paid' && r.amount > 0 && !r.removed_at);
export const monthsText = (m) => N(m, '{1} month', '{1} months');
// Pairs of a name and what stands there. The note of the app's owner is never among them.
export function receiptLines(app, a, r) {
  const { config } = app, t = /^transfer-(\d+)$/.exec(r.once), ref = t && app.transfers.row(t[1])?.ref, money = (x) => showPrice(x, r.currency, a.lang || 'en'), tax = app.transfers.get().tax;
  return [
    [T('Amount'), money(r.amount)], ref && [T('Number of the payment'), ref], [T('Written down on'), day(r.created_at)], [T('Plan'), `${PLANS[r.plan].name}, ${monthsText(r.months)}`], [T('First day'), day(r.starts_at)],
    [T('Last day'), day(r.ended_at || r.ends_at)], r.credit > 0 && [T('Taken over from the plan before'), money(r.credit)],
    [T('Paid to'), [config.companyName || config.appName, config.legalCountry].filter(Boolean).join(', ')], tax && [T('Tax number'), tax],
  ].filter(Boolean);
}
