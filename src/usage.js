import { dayKey, entitlement, monthKey, pays } from './plans.js';

export function usageOf(db, accountId, now) {
  return db.get('SELECT answers, posts, cost_micro FROM usage WHERE account_id=? AND month=?', accountId, monthKey(now)) || { answers: 0, posts: 0, cost_micro: 0 };
}
// Takes one from the month's allowance. Returns false when none is left.
export function take(db, account, what, now) {
  const plan = entitlement(account, now);
  if (!plan.active) return false;
  const limit = plan[what];
  payBack(db);
  db.run('INSERT OR IGNORE INTO usage(account_id, month) VALUES(?,?)', account.id, monthKey(now));
  const ok = db.run(`UPDATE usage SET ${what === 'posts' ? 'posts=posts+1' : 'answers=answers+1'} WHERE account_id=? AND month=? AND ${what === 'posts' ? 'posts' : 'answers'}<?`, account.id, monthKey(now), limit).changes === 1;
  // On a full disk the second of the two can fail alone, and then the first is taken back too.
  if (ok && what === 'answers') try { db.run('INSERT INTO days(account_id,day,answers) VALUES(?,?,1) ON CONFLICT(account_id,day) DO UPDATE SET answers=answers+1', account.id, dayKey(now)); } catch (e) { returned(db, account.id, what, now, false); throw e; }
  return ok;
}
// Gives one back where nothing was answered, also on a full disk: what can't be written now is written before the next one is taken.
const owed = new WeakMap(), payBack = (db) => { const l = owed.get(db); if (l) { while (l.length) { giveBack(db, ...l[0]); l.shift(); } } };
export function returned(db, accountId, what, now, day = true) { try { giveBack(db, accountId, what, now, day); } catch { if (!owed.has(db)) owed.set(db, []); owed.get(db).push([accountId, what, now, day]); } }
export function giveBack(db, accountId, what, now, day = true) {
  const col = what === 'posts' ? 'posts' : 'answers';
  db.run(`UPDATE usage SET ${col}=max(0,${col}-1) WHERE account_id=? AND month=?`, accountId, monthKey(now));
  if (what === 'answers' && day) db.run('UPDATE days SET answers=max(0,answers-1) WHERE account_id=? AND day=?', accountId, dayKey(now));
}
// Trials and the demo pay nothing, so together they get only a part of the day's money.
export const isUnpaid = (a, now) => !a || !!a.is_system || (!a.free && !pays(a, now));
export function addCost(db, accountId, micro, now, failed = false) {
  // The account can be deleted while the AI is still writing.
  const a = db.get('SELECT * FROM accounts WHERE id=?', accountId);
  db.run('INSERT INTO spend(day,cost_micro,calls,failures,free_micro) VALUES(?,?,1,?,?) ON CONFLICT(day) DO UPDATE SET cost_micro=cost_micro+excluded.cost_micro, calls=calls+1, failures=failures+excluded.failures, free_micro=free_micro+excluded.free_micro', dayKey(now), micro, failed ? 1 : 0, isUnpaid(a, now) ? micro : 0);
  if (!a) return;
  db.run('INSERT INTO usage(account_id,month,cost_micro) VALUES(?,?,?) ON CONFLICT(account_id,month) DO UPDATE SET cost_micro=cost_micro+excluded.cost_micro', accountId, monthKey(now), micro);
  db.run('INSERT INTO days(account_id,day,cost_micro) VALUES(?,?,?) ON CONFLICT(account_id,day) DO UPDATE SET cost_micro=cost_micro+excluded.cost_micro', accountId, dayKey(now), micro);
}
export const todayOf = (db, accountId, now) => db.get('SELECT answers, cost_micro FROM days WHERE account_id=? AND day=?', accountId, dayKey(now)) || { answers: 0, cost_micro: 0 };
export const spentToday = (db, now) => db.get('SELECT cost_micro FROM spend WHERE day=?', dayKey(now))?.cost_micro || 0;

// The daily money limit protects the app's owner from a surprise AI bill. It is shared fairly:
// - No account can have more answers in one day than its plan's daily limit.
// - The last 30% of the money is kept for accounts that had less than their sure part today.
// - All trials and the demo together get 40% at most, so they never use up what customers pay for.
// Returns '' when the AI may be asked, or the reason why not.
// `held` is what the questions that run right now are expected to cost.
export function stopToday(db, config, account, now, held = { all: 0, free: 0 }) {
  const limit = config.ai.dailyBudgetUsd * 1e6, spent = spentToday(db, now) + held.all, plan = entitlement(account, now), used = todayOf(db, account.id, now).answers;
  if (spent >= limit) return 'budget';
  if (used >= plan.day) return 'day';
  if (used >= plan.sure && spent >= limit * 0.7) return 'kept';
  if (['trial', 'system'].includes(plan.key) && (db.get('SELECT free_micro n FROM spend WHERE day=?', dayKey(now))?.n || 0) + held.free >= limit * 0.4) return 'kept';
  return '';
}
