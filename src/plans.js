import { later } from './i18n.js';
// What each plan costs and allows. The admin page creates matching products in Polar from this file.
export const PLANS = later({
  // day: the most answers in one day, a fifth of the month for paid plans. So a plan can be used up in five busy days.
  // sure: this many a day are kept for each account, also when the AI's daily limit is nearly used up. Over a month that is more than the plan holds.
  trial: { name: 'Free trial', price: 0, shops: 1, answers: 100, day: 30, sure: 10, factChars: 20000, facts: 150, channels: 2, posts: 10, hideBadge: false },
  starter: { name: 'Starter', price: 19, shops: 1, answers: 1000, day: 200, sure: 50, factChars: 20000, facts: 300, channels: 3, posts: 60, hideBadge: false },
  growth: { name: 'Growth', price: 39, shops: 3, answers: 4000, day: 800, sure: 200, factChars: 30000, facts: 500, channels: 6, posts: 300, hideBadge: true },
  pro: { name: 'Pro', price: 99, shops: 10, answers: 15000, day: 3000, sure: 750, factChars: 40000, facts: 800, channels: 10, posts: 1000, hideBadge: true },
});
export const PAID = ['starter', 'growth', 'pro'];
export const TRIAL_DAYS = 14;
// A year costs ten months. In Polar and in the settings, a plan by the year is an item of its own, such as "growth_year".
export const YEAR_PRICE = 10;
export const ITEMS = PAID.flatMap((k) => [k, `${k}_year`]);
export const itemOf = (k, every) => (every === 'year' ? `${k}_year` : k);
export const partsOf = (item) => ({ plan: String(item).replace(/_year$/, ''), every: /_year$/.test(item) ? 'year' : 'month' });
export const priceOf = (k, every) => PLANS[k].price * (every === 'year' ? YEAR_PRICE : 1);
// What a plan brings in for each month.
export const monthlyOf = (k, every) => priceOf(k, every) / (every === 'year' ? 12 : 1);
export const GRACE_DAYS = 7;
const DAY = 86400000;

// The plan that was paid another way and runs now, or nothing.
export const handOf = (a, now) => (a.hand_plan && now < a.hand_until ? { key: a.hand_plan, until: a.hand_until } : a.hand_next && now >= a.hand_until && now < a.hand_next_until ? { key: a.hand_next, until: a.hand_next_until } : null);
// Does this account pay in any way? Somebody whose card failed still counts, as long as Polar tries again.
export const pays = (a, now) => a.plan_status !== 'none' || !!handOf(a, now);

// Returns what an account may do right now. "active" is false when the trial or the plan has ended.
export function entitlement(account, now) {
  if (account.is_system) return { key: 'system', ...PLANS.pro, name: 'System', answers: 3000, day: 300, sure: 0, active: true };
  if (account.free) return { key: 'free', ...PLANS.pro, name: later('Free plan'), active: true };
  const hand = handOf(account, now), byHand = hand && PAID.includes(hand.key) ? { key: hand.key, ...PLANS[hand.key], active: true, handEnds: hand.until } : null, card = byCard(account, now);
  // Paid twice, by card and another way: the larger one counts.
  if (byHand && !(card && PAID.indexOf(card.key) >= PAID.indexOf(byHand.key))) return byHand;
  if (card) return card;
  const active = now < account.trial_ends_at;
  return { key: 'trial', ...PLANS.trial, active, trialEnds: account.trial_ends_at, ended: !active };
}
function byCard(account, now) {
  if (PAID.includes(account.plan)) {
    if (account.plan_status === 'active') return { key: account.plan, ...PLANS[account.plan], active: true };
    if (account.plan_status === 'past_due' && account.past_due_at && now < account.past_due_at + GRACE_DAYS * DAY) {
      return { key: account.plan, ...PLANS[account.plan], active: true, pastDue: true, graceEnds: account.past_due_at + GRACE_DAYS * DAY };
    }
  }
  return null;
}

// Allowances run by calendar month in UTC.
export const monthKey = (now) => new Date(now).toISOString().slice(0, 7);
export const dayKey = (now) => new Date(now).toISOString().slice(0, 10);
