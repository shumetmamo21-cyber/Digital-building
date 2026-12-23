import { dayKey, entitlement, monthKey } from './plans.js';

export function usageOf(db, accountId, now) {
  return db.get('SELECT answers, posts, cost_micro FROM usage WHERE account_id=? AND month=?', accountId, monthKey(now)) || { answers: 0, posts: 0, cost_micro: 0 };
}
// Takes one from the month's allowance. Returns false when none is left.
export function take(db, account, what, now) {
  const plan = entitlement(account, now);
  if (!plan.active) return false;
  const limit = plan[what];
  db.run('INSERT OR IGNORE INTO usage(account_id, month) VALUES(?,?)', account.id, monthKey(now));
  return db.run(`UPDATE usage SET ${what === 'posts' ? 'posts=posts+1' : 'answers=answers+1'} WHERE account_id=? AND month=? AND ${what === 'posts' ? 'posts' : 'answers'}<?`, account.id, monthKey(now), limit).changes === 1;
}
export function giveBack(db, accountId, what, now) {
  const col = what === 'posts' ? 'posts' : 'answers';
  db.run(`UPDATE usage SET ${col}=max(0,${col}-1) WHERE account_id=? AND month=?`, accountId, monthKey(now));
}
export function addCost(db, accountId, micro, now, failed = false) {
  db.run('INSERT INTO spend(day,cost_micro,calls,failures) VALUES(?,?,1,?) ON CONFLICT(day) DO UPDATE SET cost_micro=cost_micro+excluded.cost_micro, calls=calls+1, failures=failures+excluded.failures', dayKey(now), micro, failed ? 1 : 0);
  // The account can be deleted while the AI is still writing.
  if (db.get('SELECT 1 FROM accounts WHERE id=?', accountId)) db.run('INSERT INTO usage(account_id,month,cost_micro) VALUES(?,?,?) ON CONFLICT(account_id,month) DO UPDATE SET cost_micro=cost_micro+excluded.cost_micro', accountId, monthKey(now), micro);
}
// The daily money limit protects the app's owner from a surprise AI bill.
export const budgetLeft = (db, config, now) => (db.get('SELECT cost_micro FROM spend WHERE day=?', dayKey(now))?.cost_micro || 0) < config.ai.dailyBudgetUsd * 1e6;
