import { localParts, shortDay } from './time.js';
import { PLANS } from './plans.js';
import { N, T } from './i18n.js';
import { showPrice } from './products.js';
const DAY = 86400000;
// How many days a report can look back.
export const SPANS = [7, 30, 90];

export function numbersFor(db, shopId, from, until) {
  const to = until + 1;
  const c = (sql) => db.get(sql, shopId, from, to).n;
  const base = "FROM messages m JOIN chats c ON c.id=m.chat_id WHERE c.shop_id=? AND c.is_test=0 AND m.created_at>=? AND m.created_at<?";
  return {
    // "Hello" and "thank you" are no questions. Otherwise the sum would be more than what was answered and passed on.
    asked: Math.max(0, c(`SELECT count(*) n ${base} AND m.role='visitor'`) - c(`SELECT count(*) n ${base} AND m.role='bot' AND m.status='greeting'`)),
    answered: c(`SELECT count(*) n ${base} AND m.role='bot' AND m.status IN ('answered','partial')`),
    passed: c(`SELECT count(*) n ${base} AND m.role='bot' AND m.status='passed'`),
    wrong: c(`SELECT count(*) n ${base} AND m.helpful=0`),
    right: c(`SELECT count(*) n ${base} AND m.helpful=1`),
    chats: c('SELECT count(*) n FROM chats WHERE shop_id=? AND is_test=0 AND created_at>=? AND created_at<?'),
    posts: c("SELECT count(*) n FROM targets t JOIN posts p ON p.id=t.post_id WHERE p.shop_id=? AND t.status='sent' AND t.done_at>=? AND t.done_at<?"),
  };
}
export function report(db, shop, now, days = 7) {
  const long = days * DAY, from = now - long;
  const counts = new Map();
  for (const m of db.all("SELECT m.fact_ids FROM messages m JOIN chats c ON c.id=m.chat_id WHERE c.shop_id=? AND c.is_test=0 AND m.role='bot' AND m.status IN ('answered','partial') AND m.created_at>=? AND m.created_at<=?", shop.id, from, now)) {
    for (const id of JSON.parse(m.fact_ids || '[]')) counts.set(id, (counts.get(id) || 0) + 1);
  }
  const top = [...counts].sort((a, b) => b[1] - a[1]).map(([id, times]) => ({ times, fact: db.get('SELECT * FROM facts WHERE id=? AND shop_id=?', id, shop.id) })).filter((x) => x.fact).slice(0, 5);
  return {
    now: numbersFor(db, shop.id, from, now), before: numbersFor(db, shop.id, from - long, from - 1), top,
    open: db.all("SELECT * FROM questions WHERE shop_id=? AND status='open' ORDER BY times DESC, id DESC LIMIT 5", shop.id),
    openCount: db.get("SELECT count(*) n FROM questions WHERE shop_id=? AND status='open'", shop.id).n,
  };
}
export function reportMail(app, shop, account) {
  const r = report(app.db, shop, app.now()), n = r.now;
  const at = `${app.config.baseUrl}/app/s/${shop.id}`, o = app.orders.numbers(shop.id, app.now() - 7 * 86400000, app.now()), waits = app.orders.waiting(shop.id);
  const from = app.now() - 7 * DAY, w = app.worth.money(shop.id, from, app.now()), closed = app.worth.whileClosed(shop, from, app.now()), miss = app.worth.missed(shop, from, app.now()), money = (list) => list.map((x) => showPrice(x.total, x.currency, account.lang || 'en')).join(' + ');
  const lines = [n.asked
    ? [N(n.asked, 'Visitors asked one question this week.', 'Visitors asked {1} questions this week.'), N(n.answered, 'The chat answered one from your facts.', 'The chat answered {1} from your facts.'), N(n.passed, 'It passed one to you.', 'It passed {1} to you.')].join(' ')
    : o.all ? '' : shop.domains === '[]' ? T('Nobody asked a question this week. Put the link of your chat where customers see it: in your Telegram, Instagram or Facebook profile, or on a poster in your shop.') : T('Nobody asked a question this week. Check that the chat box shows on your website.')];
  if (!lines[0]) lines.shift();
  if (closed > 0 && n.asked) lines[0] += ` ${N(closed, 'One of the answers came while you were closed.', '{1} of the answers came while you were closed.')}`;
  if (w.requests) lines.push(`${N(w.requests, 'Customers sent one request.', 'Customers sent {1} requests.')}${w.asked.length ? ` ${T`Those with a price are worth ${money(w.asked)}.`}` : ''}${waits ? ` ${N(waits, 'One waits for your answer:', '{1} wait for your answer:')} ${at}/requests` : ''}`);
  if (w.paid.length) lines.push(T`You marked ${money(w.paid)} as paid.`);
  if (miss.sold.length) lines.push(`${T('Customers asked for this, and it is sold out:')}\n${miss.sold.slice(0, 3).map((x) => `- ${x.name}: ${x.times}`).join('\n')}\n${at}/report#missed`);
  if (r.before.asked) lines.push(N(r.before.asked, 'The week before, there was one question.', 'The week before, there were {1} questions.'));
  if (n.wrong) lines.push(N(n.wrong, 'Visitors marked one answer as wrong. Please check it.', 'Visitors marked {1} answers as wrong. Please check them.'));
  if (r.openCount) lines.push(`${N(r.openCount, 'One question is waiting for your reply:', '{1} questions are waiting for your reply:')}\n${r.open.map((q) => `- ${q.body.slice(0, 140)}`).join('\n')}\n${at}/questions`);
  if (r.top.length) lines.push(`${T('Asked about most:')}\n${r.top.map((x) => `- ${x.fact.topic}: ${x.times}`).join('\n')}\n${T('A common question can make a good post.')}`);
  if (n.posts) lines.push(N(n.posts, 'One post went out.', '{1} posts went out.'));
  lines.push(`${T('See the full report:')} ${at}/report\n${T('Turn this email off:')} ${at}/settings`);
  return { to: account.email, subject: T`${shop.name}: your week in questions`, body: lines.join('\n\n') };
}

// Two weeks, day by day on the shop's own clock: how many questions the chat answered, and how many went to the owner.
export function daily(db, shop, now, many = 14) {
  const today = Date.parse(`${localParts(now, shop.timezone).date}T00:00:00Z`), days = Array.from({ length: many }, (_, i) => new Date(today - (many - 1 - i) * 86400000).toISOString().slice(0, 10)), sum = new Map(days.map((d) => [d, { answered: 0, passed: 0 }]));
  for (const m of db.all("SELECT m.created_at/900000*900000 at, m.status, count(*) n FROM messages m JOIN chats c ON c.id=m.chat_id WHERE c.shop_id=? AND c.is_test=0 AND m.role='bot' AND m.status IN ('answered','partial','passed') AND m.created_at>=? GROUP BY 1, 2", shop.id, now - (many + 1) * 86400000)) {
    const d = sum.get(localParts(m.at, shop.timezone).date); if (d) d[m.status === 'passed' ? 'passed' : 'answered'] += m.n;
  }
  return days.map((d) => ({ ...sum.get(d), label: shortDay(d) }));
}

// What the last month brought, for the email before a paid plan ends. A plan that is paid by hand doesn't go on by itself, so this is when people decide.
export function monthLines(app, a) {
  const t = app.worth.trial(a, app.now() - 30 * 86400000), money = (list) => list.map((x) => showPrice(x.total, x.currency, a.lang || 'en')).join(' + '), out = [];
  if (t.answered) out.push(`${N(t.answered, 'In the last 30 days, the chat answered one question of your customers.', 'In the last 30 days, the chat answered {1} questions of your customers.')}${t.closed > 0 ? ` ${N(t.closed, 'One of them came while you were closed.', '{1} of them came while you were closed.')}` : ''}`);
  if (t.requests) out.push([N(t.requests, 'Customers sent one request.', 'Customers sent {1} requests.'), t.asked.length && T`Those with a price are worth ${money(t.asked)}.`, t.paid.length && T`You marked ${money(t.paid)} as paid.`].filter(Boolean).join(' '));
  return out;
}
// What the free trial brought, for the email and the page of the plan at its end. Only what was really counted, and the plan that is large enough.
export function trialLines(app, a) {
  const t = app.worth.trial(a), f = app.worth.fits(a), money = (list) => list.map((x) => showPrice(x.total, x.currency, a.lang || 'en')).join(' + '), out = [];
  if (t.answered) out.push(`${N(t.answered, 'So far, the chat answered one question of your customers.', 'So far, the chat answered {1} questions of your customers.')}${t.closed > 0 ? ` ${N(t.closed, 'One of them came while you were closed.', '{1} of them came while you were closed.')}` : ''}`);
  if (t.requests) out.push([N(t.requests, 'Customers sent one request.', 'Customers sent {1} requests.'), t.asked.length && T`Those with a price are worth ${money(t.asked)}.`, t.paid.length && T`You marked ${money(t.paid)} as paid.`].filter(Boolean).join(' '));
  if (f) out.push(f.used ? (f.used === 1 ? T`${PLANS[f.key].name} is the smallest plan that is large enough for you: you used one AI answer in ${f.days} days, and it has ${PLANS[f.key].answers.toLocaleString('en-US')} a month.` : T`${PLANS[f.key].name} is the smallest plan that is large enough for you: you used ${f.used} AI answers in ${f.days} days, and it has ${PLANS[f.key].answers.toLocaleString('en-US')} a month.`) : T`${PLANS[f.key].name} is the smallest plan, and large enough for what you have now.`);
  return out;
}
