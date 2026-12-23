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
export const GRACE_DAYS = 7;
const DAY = 86400000;

// Returns what an account may do right now. "active" is false when the trial or the plan has ended.
export function entitlement(account, now) {
  if (account.is_system) return { key: 'system', ...PLANS.pro, name: 'System', answers: 3000, day: 300, sure: 0, active: true };
  if (account.free) return { key: 'free', ...PLANS.pro, name: later('Free plan'), active: true };
  if (PAID.includes(account.plan)) {
    if (account.plan_status === 'active') return { key: account.plan, ...PLANS[account.plan], active: true };
    if (account.plan_status === 'past_due' && account.past_due_at && now < account.past_due_at + GRACE_DAYS * DAY) {
      return { key: account.plan, ...PLANS[account.plan], active: true, pastDue: true, graceEnds: account.past_due_at + GRACE_DAYS * DAY };
    }
  }
  const active = now < account.trial_ends_at;
  return { key: 'trial', ...PLANS.trial, active, trialEnds: account.trial_ends_at, ended: !active };
}

// Allowances run by calendar month in UTC.
export const monthKey = (now) => new Date(now).toISOString().slice(0, 7);
export const dayKey = (now) => new Date(now).toISOString().slice(0, 10);
