// Three helpful emails in the free trial, about a day, three days and ten days after it began. Each is only about the next useful
// step for that shop. When there is no such step, none goes out. A link in each one turns them off, without signing in.
import { hmac, safeEqual } from './crypto.js';
import { TRIAL_DAYS, pays } from './plans.js';
import { localParts } from './time.js';
import { coverage } from './ready.js';
import { modesOf } from './orders.js';
import { T, withLang } from './i18n.js';

const DAY = 24 * 3600000;
const TIP_DAYS = [1, 3, 10];
// Later than this, a tip says nothing new to somebody who came back on their own, or whose server stood still.
const LATE = 2;
// An email that could not leave for this long is dropped, or it might come at night, or say what is no longer so.
const FRESH = 3 * 3600000;

export const tips = (app) => {
  const { db, config } = app;
  const key = (id) => hmac(config.secret, 'tips', String(id));
  const self = {
    // Opens a page with one button. Mail programs that open every link by themselves turn nothing off.
    off: (a) => `${config.baseUrl}/emails/off?a=${a.id}&k=${key(a.id)}&lang=${a.lang || 'en'}`,
    whose: (id, k) => (/^\d{1,15}$/.test(String(id)) && k && safeEqual(String(k), key(id)) ? db.get('SELECT * FROM accounts WHERE id=? AND is_system=0', Number(id)) : null),
    // The first step that is still open. With several shops, the newest one that has one.
    next(a) {
      const every = db.all('SELECT * FROM shops WHERE account_id=? ORDER BY id DESC', a.id), shops = every.filter((s) => s.chat_on), at = (s, p) => `${config.baseUrl}/app/s/${s.id}/${p}`;
      if (!every.length) return { step: 'shop', subject: T('Your chat is waiting for your shop'), lines: [T('Your account is ready, but it has no shop yet. Give its name, and what kind of shop it is. It takes about a minute.')], link: `${config.baseUrl}/app/new` };
      const n = (q, s) => db.get(q, s.id).n, first = (step, when, make) => { const s = shops.find(when); return s && { step: `${step}:${s.id}`, ...make(s) }; };
      return first('facts', (s) => n('SELECT count(*) n FROM facts WHERE shop_id=?', s) < 3, (s) => ({
        subject: T`${s.name}: what should your chat know?`, link: at(s, 'start?at=facts'),
        lines: [T('Your chat answers only from facts that you give it, and it has almost none yet.'), T('The quickest way: give the address of your website, or paste a price list or a message that you send often. You get a list to check, and nothing is saved before that.')],
      })) || first('try', (s) => !s.tried_at && !s.live_at && !s.seen_at, (s) => ({
        subject: T`${s.name}: ask your chat something`, link: at(s, 'try'),
        lines: [T('Your chat has its first facts. Before customers see it, ask it two or three things that they would ask.'), T('You see which facts each answer used, so a wrong or a missing one is quick to find.')],
      })) || first('share', (s) => !s.seen_at && !s.live_at && !app.bots.get(s.id), (s) => ({
        subject: T`${s.name}: your chat is ready for customers`, link: at(s, 'start?at=share'),
        lines: [s.tried_at ? T('It knows your facts, and you have tried it. But no customer has asked it anything yet.') : T('It knows your facts. But no customer has asked it anything yet.'), T('The quickest way: copy its link, and put it in your Telegram, Instagram or Facebook profile.')],
      })) || first('missing', (s) => coverage(db, s).missing.length > 0, (s) => ({
        subject: T`${s.name}: what customers may ask next`, link: at(s, 'facts/start'),
        lines: [T('Customers may ask these, and your facts don\'t seem to say it yet:'), coverage(db, s).missing.slice(0, 3).map((q) => `- ${q.ask}`).join('\n'), T('One sentence for each is enough. When the chat doesn\'t know something, it passes the question to you.')],
      })) || first('bot', (s) => !app.bots.get(s.id), (s) => ({
        subject: T`${s.name}: answer on Telegram too`, link: at(s, 'telegram'),
        lines: [T('A bot of your own gives the same answers in Telegram. Questions that it can\'t answer come to your phone, and you reply there.')],
      })) || first('order', (s) => !modesOf(s).length, (s) => ({
        subject: T`${s.name}: let customers order in the chat`, link: at(s, 'products'),
        lines: [T('Add what you sell once, with its prices. Customers then pick what they want in the chat, and you confirm it.')],
      })) || null;
    },
    mail(a, tip, again) {
      const help = config.supportEmail ? T`Is something in your way? Write to ${config.supportEmail}, or look here:` : T('Is something in your way? Look here:');
      return {
        to: a.email, subject: tip.subject, replyTo: config.supportEmail || null, offUrl: self.off(a),
        body: [...(again ? [T('This is still the most useful next step for you.')] : []), ...tip.lines, tip.link, `${help} ${config.baseUrl}/guides`, `${T('You get at most three of these emails, all in your free trial. Turn them off:')} ${self.off(a)}`].join('\n\n'),
      };
    },
    stop: (a) => db.run("UPDATE outbox SET status='stopped', body=NULL WHERE off_url LIKE '%/emails/off?%' AND status='waiting' AND to_addr=?", a.email),
    // Looked at right before one leaves: is it still wanted, and still true?
    still(m) { const a = db.get('SELECT * FROM accounts WHERE email=?', m.to_addr); return !!a && !a.tips_off && !a.paused_at && !a.free && !pays(a, app.now()) && app.now() - m.created_at < FRESH; },
    // Is it daytime where the shop is? Without a shop nobody told us where they are. These hours are daytime from West Africa and Europe to East Africa and Arabia.
    awake(a, now) {
      const zone = db.get('SELECT timezone FROM shops WHERE account_id=? ORDER BY id DESC', a.id)?.timezone, { time } = localParts(now, zone || 'UTC');
      return zone ? time >= '09:00' && time < '18:00' : time >= '07:00' && time < '14:00';
    },
    // Once a minute. Each day of the trial that has a tip is looked at once, in the daytime where the shop is.
    work() {
      if (config.email.provider === 'none') return;
      const now = app.now(), whole = TRIAL_DAYS * DAY;
      for (const a of db.all("SELECT * FROM accounts WHERE is_system=0 AND verified_at IS NOT NULL AND paused_at IS NULL AND free=0 AND plan_status='none' AND tips_off=0 AND trial_ends_at>? AND trial_ends_at<=?", now, now + whole - TIP_DAYS[0] * DAY)) {
        if (config.adminEmails.includes(a.email)) continue; // Whoever runs the app needs no tips about it.
        const age = (now - (a.trial_ends_at - whole)) / DAY, day = TIP_DAYS.filter((d) => age >= d).at(-1);
        if (!day || pays(a, now) || a.tip_day >= day || age >= day + LATE) continue;
        if (!self.awake(a, now)) continue;
        withLang(a.lang, () => {
          const tip = self.next(a);
          // Both are saved together, so that nobody gets the same one twice.
          db.tx(() => { db.run('UPDATE accounts SET tip_day=?, tip_last=? WHERE id=?', day, tip?.step || '', a.id); if (tip) app.mail(self.mail(a, tip, a.tip_last === tip.step)); });
        });
      }
    },
  };
  return self;
};
