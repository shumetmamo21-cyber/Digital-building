// Who needs the app's owner today: the first thing on Admin, and one message each morning. Nothing is stored for it. It is looked up from what the app
// knows anyway, so a line goes by itself when the thing is done.
import { PLANS, entitlement, pays } from './plans.js';
import { LABELS, STEPS } from './pages/path.js';
import { localParts, showDay } from './time.js';

const DAY = 86400000;
// How many of one kind stand there, and the days: a trial ends soon, a shop is stuck, nobody asks, a cancellation is new, and after a month in setup nobody comes back.
const SHOWN = 5, SOON = 3, STUCK = 2, QUIET = 14, LATELY = 3, FORGET = 30;
// The message of the morning goes out between these two, so that a start in the evening sends none.
export const ZONE = 'Africa/Addis_Ababa', FROM = '07:00', UNTIL = '12:00';
const n = (x) => Number(x || 0).toLocaleString('en-US'), day = (ms) => showDay(ms, 'UTC');
// What the list of accounts on Admin can be narrowed to, in the order of Today.
export const PICKS = { trial: 'Trials that end soon', fresh: 'New since yesterday', stuck: 'Stuck in setup', quiet: 'Paying, but nobody asks', card: 'Card did not work', left: 'Just cancelled', cost: 'AI costs too much' };
const PIC = { trial: 'clock', fresh: 'account', stuck: 'edit', quiet: 'questions', card: 'bad', left: 'out', cost: 'spark' };

// Where a shop stands on its guided path, in the words that its owner sees. Empty when the path is finished.
export const stepOf = (shop) => (STEPS.includes(shop.step) ? `step ${STEPS.indexOf(shop.step) + 1} of ${STEPS.length}, "${LABELS[shop.step]}"` : '');
// The last time a customer asked this shop something. The owner's own tries don't count.
export const lastAsked = (db, shopId) => db.get("SELECT max(m.created_at) at FROM chats c JOIN messages m ON m.chat_id=c.id WHERE c.shop_id=? AND c.is_test=0 AND m.role='visitor'", shopId).at;

export function today(app) {
  const { db, config } = app;
  // Real customers only: no test accounts, no free plans, nobody who is paused, and not the app's owner.
  const real = (where, ...v) => db.all(`SELECT a.* FROM accounts a WHERE a.is_system=0 AND a.free=0 AND a.tester!=1 AND a.verified_at IS NOT NULL AND a.paused_at IS NULL AND a.email NOT IN (SELECT value FROM json_each(?)) AND ${where}`, JSON.stringify(config.adminEmails), ...v);
  const shops = (a) => db.all('SELECT * FROM shops WHERE account_id=? ORDER BY id', a.id);
  const line = (a, what, about) => ({ id: a.id, what, who: a.email, about });
  const WHO = {
    trial: (now) => real("a.plan_status='none' AND coalesce(a.hand_next_until,a.hand_until,0)<=? AND a.trial_ends_at>? AND a.trial_ends_at<=? ORDER BY a.trial_ends_at", now, now, now + SOON * DAY).map((a) => {
      const used = db.get('SELECT coalesce(sum(answers),0) k FROM usage WHERE account_id=?', a.id).k;
      return line(a, `A trial ends on ${day(a.trial_ends_at)}`, used ? `${n(used)} AI ${used === 1 ? 'answer' : 'answers'} used so far` : 'No AI answer used so far');
    }),
    fresh: (now) => real('a.verified_at>? ORDER BY a.verified_at DESC', now - DAY).map((a) => line(a, 'A new account', shops(a).map((s) => s.name).join(', ') || 'No shop yet')),
    // When the trial is over, another line has said so.
    stuck: (now) => real('a.verified_at>? AND a.verified_at<=? ORDER BY a.verified_at DESC', now - FORGET * DAY, now - STUCK * DAY).filter((a) => entitlement(a, now).active).flatMap((a) => {
      const all = shops(a);
      if (!all.length) return [line(a, 'An account has no shop yet', `Here since ${day(a.verified_at)}`)];
      return all.filter((s) => stepOf(s) && !s.live_at && !s.seen_at && s.created_at <= now - STUCK * DAY).map((s) => line(a, 'A shop is stuck in setup', `${s.name} stopped at ${stepOf(s)}`));
    }),
    quiet: (now) => real("(a.plan_status!='none' OR a.hand_plan IS NOT NULL) ORDER BY a.id").filter((a) => pays(a, now)).flatMap((a) => shops(a).filter((s) => s.created_at <= now - QUIET * DAY).map((s) => [s, lastAsked(db, s.id)]).filter(([, last]) => !last || last <= now - QUIET * DAY)
      .map(([s, last]) => line(a, 'A paying shop hears nothing', `${s.name}: ${last ? `the last question of a customer came on ${day(last)}` : 'no question of a customer is there'}`))),
    card: (now) => real("a.plan_status='past_due' ORDER BY a.past_due_at DESC").map((a) => line(a, 'A card did not work', `Since ${day(a.past_due_at)}. ${entitlement(a, now).active ? 'The plan still works' : 'The plan is paused now'}`)),
    left: (now) => real('a.cancels_at>? ORDER BY a.cancels_at DESC', now - LATELY * DAY).map((a) => line(a, 'A plan was cancelled', a.plan_cancels && a.plan_period_end ? `${PLANS[a.plan]?.name || 'It'} runs until ${day(a.plan_period_end)}` : 'It has ended')),
    cost: () => app.sale.costly().filter((a) => a.tester !== 1).map((a) => line(a, 'The AI of an account costs too much', `$${(a.cost / 1e6).toFixed(2)} this month, and it pays $${Number.isInteger(a.pays) ? a.pays : a.pays.toFixed(2)}`)),
  };
  const self = {
    who: (kind) => WHO[kind](app.now()),
    // Every line: how many things it stands for, what it is, more about it, and the page on Admin where it is done.
    lines() {
      const paid = app.transfers.count(), open = app.support.count(), out = [];
      if (paid) out.push({ n: paid, what: paid === 1 ? 'A payment waits for you' : `${n(paid)} payments wait for you`, about: 'The plan starts when you say that the money came', to: '/admin/transfers', pic: 'inbox' });
      if (open.reports) out.push({ n: open.reports, what: open.reports === 1 ? 'A shop was reported' : `${n(open.reports)} reports about shops`, about: 'Read it, and decide what happens', to: '/admin/support', pic: 'warn' });
      if (open.others) out.push({ n: open.others, what: open.others === 1 ? 'A message waits for your answer' : `${n(open.others)} messages wait for your answer`, about: 'You find it under Support', to: '/admin/support', pic: 'mail' });
      for (const k of Object.keys(PICKS)) {
        const all = self.who(k), rest = all.length - SHOWN;
        for (const x of all.slice(0, SHOWN)) out.push({ n: 1, what: x.what, about: `${x.who}. ${x.about}`, to: `/admin/account/${x.id}`, pic: PIC[k] });
        if (rest > 0) out.push({ n: rest, what: `And ${n(rest)} more`, about: PICKS[k], to: `/admin/accounts?only=${k}`, pic: PIC[k] });
      }
      return out;
    },
    // Polar tells that a plan was cancelled, but the app keeps no day for it. So the first look at it is written down. Somebody who takes it back starts again.
    notice() {
      db.run('UPDATE accounts SET cancels_at=? WHERE plan_cancels=1 AND cancels_at IS NULL', app.now());
      db.run("UPDATE accounts SET cancels_at=NULL WHERE cancels_at IS NOT NULL AND plan_cancels=0 AND plan_status!='none'");
    },
    on: () => app.setup.get().morning !== false,
    // Once each morning, and only when somebody needs the app's owner. A copy that is only tried out stays quiet.
    morning() {
      const at = localParts(app.now(), ZONE);
      if (at.time < FROM || at.time >= UNTIL || !self.on() || app.held() || db.get("SELECT value FROM settings WHERE name='morning_day'")?.value === at.date) return;
      const lines = self.lines(), count = lines.reduce((k, x) => k + x.n, 0), title = count === 1 ? '1 thing for you today' : `${n(count)} things for you today`;
      const text = lines.map((x) => `${x.what}. ${x.about}.\n${config.baseUrl}${x.to}`).join('\n\n');
      // The mark and the emails are saved together, so nobody gets it twice. A quiet morning is not looked at again before tomorrow.
      db.tx(() => {
        db.run("INSERT INTO settings(name,value) VALUES('morning_day',?) ON CONFLICT(name) DO UPDATE SET value=excluded.value", at.date);
        if (count) for (const to of app.alerts.admins()) app.mail({ to, subject: `${config.appName}: ${title}`, body: `${text}\n\nYou get this in the morning, when something needs you. You can switch it off on Admin, under Alerts.`, until: app.now() + DAY });
      });
      // Telegram takes no more than 4096 letters. A long list ends after a whole line there.
      const bot = app.setup.get().alertBot, short = text.length > 3700 ? `${text.slice(0, text.lastIndexOf('\n\n', 3700))}\n\nThe rest stands on Admin:\n${config.baseUrl}/admin` : text;
      if (count && bot?.chat) app.alerts.send(bot, `${title}\n\n${short}`).then((bad) => { if (bad) app.log('morning_telegram_failed', { error: bad }); });
    },
  };
  return self;
}
