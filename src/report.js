import { localParts } from './time.js';
import { usageOf } from './usage.js';
const WEEK = 7 * 86400000;

export function numbersFor(db, shopId, from, until) {
  const to = until + 1;
  const c = (sql) => db.get(sql, shopId, from, to).n;
  const base = "FROM messages m JOIN chats c ON c.id=m.chat_id WHERE c.shop_id=? AND c.is_test=0 AND m.created_at>=? AND m.created_at<?";
  return {
    asked: c(`SELECT count(*) n ${base} AND m.role='visitor'`),
    answered: c(`SELECT count(*) n ${base} AND m.role='bot' AND m.status IN ('answered','partial')`),
    passed: c(`SELECT count(*) n ${base} AND m.role='bot' AND m.status='passed'`),
    wrong: c(`SELECT count(*) n ${base} AND m.helpful=0`),
    right: c(`SELECT count(*) n ${base} AND m.helpful=1`),
    chats: c('SELECT count(*) n FROM chats WHERE shop_id=? AND is_test=0 AND created_at>=? AND created_at<?'),
    posts: c("SELECT count(*) n FROM targets t JOIN posts p ON p.id=t.post_id WHERE p.shop_id=? AND t.status='sent' AND t.done_at>=? AND t.done_at<?"),
  };
}
export function report(db, shop, now) {
  const from = now - WEEK;
  const counts = new Map();
  for (const m of db.all("SELECT m.fact_ids FROM messages m JOIN chats c ON c.id=m.chat_id WHERE c.shop_id=? AND c.is_test=0 AND m.role='bot' AND m.status IN ('answered','partial') AND m.created_at>=? AND m.created_at<=?", shop.id, from, now)) {
    for (const id of JSON.parse(m.fact_ids || '[]')) counts.set(id, (counts.get(id) || 0) + 1);
  }
  const top = [...counts].sort((a, b) => b[1] - a[1]).slice(0, 5).map(([id, times]) => ({ times, fact: db.get('SELECT * FROM facts WHERE id=? AND shop_id=?', id, shop.id) })).filter((x) => x.fact);
  return {
    now: numbersFor(db, shop.id, from, now), before: numbersFor(db, shop.id, from - WEEK, from - 1), top,
    open: db.all("SELECT * FROM questions WHERE shop_id=? AND status='open' ORDER BY times DESC, id DESC LIMIT 5", shop.id),
    openCount: db.get("SELECT count(*) n FROM questions WHERE shop_id=? AND status='open'", shop.id).n,
  };
}
export function reportMail(app, shop, account) {
  const r = report(app.db, shop, app.now()), n = r.now;
  const s = (x, one, many) => `${x} ${x === 1 ? one : many}`;
  const lines = [n.asked
    ? `Visitors asked ${s(n.asked, 'question', 'questions')} this week. ${n.answered} ${n.answered === 1 ? 'was' : 'were'} answered from your facts and ${n.passed} ${n.passed === 1 ? 'was' : 'were'} passed to you.`
    : 'Nobody asked a question this week. Check that the chat box shows on your website.'];
  if (r.before.asked) lines.push(`The week before, there were ${s(r.before.asked, 'question', 'questions')}.`);
  if (n.wrong) lines.push(`Visitors marked ${s(n.wrong, 'answer', 'answers')} as wrong. Please check ${n.wrong === 1 ? 'it' : 'them'}.`);
  if (r.openCount) lines.push(`${s(r.openCount, 'question is', 'questions are')} waiting for your reply:\n${r.open.map((q) => `- ${q.body.slice(0, 140)}`).join('\n')}`);
  if (r.top.length) lines.push(`Asked about most:\n${r.top.map((x) => `- ${x.fact.topic}: ${x.times}`).join('\n')}\nA common question can make a good post.`);
  if (n.posts) lines.push(`${s(n.posts, 'post', 'posts')} went out.`);
  const u = usageOf(app.db, account.id, app.now());
  lines.push(`AI answers used this month: ${u.answers}.`, `See the full report: ${app.config.baseUrl}/app/s/${shop.id}/report\nTurn this email off: ${app.config.baseUrl}/app/s/${shop.id}/settings`);
  return { to: account.email, subject: `${shop.name}: your week in questions`, body: lines.join('\n\n') };
}

// Two weeks, day by day on the shop's own clock: how many questions the chat answered, and how many went to the owner.
export function daily(db, shop, now, many = 14) {
  const today = Date.parse(`${localParts(now, shop.timezone).date}T00:00:00Z`), days = Array.from({ length: many }, (_, i) => new Date(today - (many - 1 - i) * 86400000).toISOString().slice(0, 10)), sum = new Map(days.map((d) => [d, { answered: 0, passed: 0 }]));
  for (const m of db.all("SELECT m.created_at/900000*900000 at, m.status, count(*) n FROM messages m JOIN chats c ON c.id=m.chat_id WHERE c.shop_id=? AND c.is_test=0 AND m.role='bot' AND m.status IN ('answered','partial','passed') AND m.created_at>=? GROUP BY 1, 2", shop.id, now - (many + 1) * 86400000)) {
    const d = sum.get(localParts(m.at, shop.timezone).date); if (d) d[m.status === 'passed' ? 'passed' : 'answered'] += m.n;
  }
  return days.map((d) => ({ ...sum.get(d), label: new Date(`${d}T00:00:00Z`).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', timeZone: 'UTC' }) }));
}
