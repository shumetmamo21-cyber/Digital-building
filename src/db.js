// One SQLite file holds everything. Each entry in MIGRATIONS runs once, in order.
import { DatabaseSync } from 'node:sqlite';
import fs from 'node:fs';
import path from 'node:path';

const MIGRATIONS = [`
CREATE TABLE accounts(
  id INTEGER PRIMARY KEY AUTOINCREMENT, email TEXT NOT NULL UNIQUE, pass_hash TEXT NOT NULL, verified_at INTEGER,
  is_system INTEGER NOT NULL DEFAULT 0, plan TEXT NOT NULL DEFAULT 'trial', plan_status TEXT NOT NULL DEFAULT 'none',
  plan_period_end INTEGER, plan_cancels INTEGER NOT NULL DEFAULT 0, past_due_at INTEGER, trial_ends_at INTEGER NOT NULL,
  external_id TEXT NOT NULL UNIQUE, polar_subscription_id TEXT, warned_month TEXT, warned_level INTEGER NOT NULL DEFAULT 0,
  created_at INTEGER NOT NULL);
CREATE TABLE sessions(hash TEXT PRIMARY KEY, account_id INTEGER NOT NULL REFERENCES accounts(id) ON DELETE CASCADE, created_at INTEGER NOT NULL, expires_at INTEGER NOT NULL);
CREATE INDEX sessions_account ON sessions(account_id);
CREATE TABLE tokens(hash TEXT PRIMARY KEY, account_id INTEGER NOT NULL REFERENCES accounts(id) ON DELETE CASCADE, kind TEXT NOT NULL, expires_at INTEGER NOT NULL);
CREATE TABLE shops(
  id INTEGER PRIMARY KEY AUTOINCREMENT, account_id INTEGER NOT NULL REFERENCES accounts(id) ON DELETE CASCADE, key TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL, domains TEXT NOT NULL DEFAULT '[]', welcome TEXT NOT NULL DEFAULT '', color TEXT NOT NULL DEFAULT '#0a5cff',
  side TEXT NOT NULL DEFAULT 'right', language TEXT NOT NULL DEFAULT 'auto', timezone TEXT NOT NULL DEFAULT 'UTC',
  suggestions TEXT NOT NULL DEFAULT '[]', chat_on INTEGER NOT NULL DEFAULT 1, show_badge INTEGER NOT NULL DEFAULT 1,
  mail_questions INTEGER NOT NULL DEFAULT 1, mail_report INTEGER NOT NULL DEFAULT 1,
  seen_at INTEGER, seen_origin TEXT, notified_at INTEGER NOT NULL DEFAULT 0, reported_week TEXT, created_at INTEGER NOT NULL);
CREATE INDEX shops_account ON shops(account_id);
CREATE TABLE facts(id INTEGER PRIMARY KEY AUTOINCREMENT, shop_id INTEGER NOT NULL REFERENCES shops(id) ON DELETE CASCADE,
  topic TEXT NOT NULL, body TEXT NOT NULL, created_at INTEGER NOT NULL, updated_at INTEGER NOT NULL);
CREATE INDEX facts_shop ON facts(shop_id);
CREATE TABLE chats(id INTEGER PRIMARY KEY AUTOINCREMENT, shop_id INTEGER NOT NULL REFERENCES shops(id) ON DELETE CASCADE,
  token_hash TEXT NOT NULL UNIQUE, language TEXT, contact TEXT, is_test INTEGER NOT NULL DEFAULT 0, created_at INTEGER NOT NULL, last_at INTEGER NOT NULL);
CREATE INDEX chats_shop ON chats(shop_id, last_at);
CREATE TABLE messages(id INTEGER PRIMARY KEY AUTOINCREMENT, chat_id INTEGER NOT NULL REFERENCES chats(id) ON DELETE CASCADE,
  role TEXT NOT NULL, body TEXT NOT NULL, status TEXT, fact_ids TEXT, helpful INTEGER, created_at INTEGER NOT NULL);
CREATE INDEX messages_chat ON messages(chat_id, id);
CREATE INDEX messages_time ON messages(created_at);
CREATE TABLE questions(id INTEGER PRIMARY KEY AUTOINCREMENT, shop_id INTEGER NOT NULL REFERENCES shops(id) ON DELETE CASCADE,
  chat_id INTEGER REFERENCES chats(id) ON DELETE SET NULL, body TEXT NOT NULL, norm TEXT NOT NULL, reason TEXT NOT NULL, times INTEGER NOT NULL DEFAULT 1,
  status TEXT NOT NULL DEFAULT 'open', reply TEXT, wrong_answer TEXT, created_at INTEGER NOT NULL, closed_at INTEGER);
CREATE INDEX questions_shop ON questions(shop_id, status, id);
CREATE TABLE askers(question_id INTEGER NOT NULL REFERENCES questions(id) ON DELETE CASCADE, chat_id INTEGER NOT NULL REFERENCES chats(id) ON DELETE CASCADE, PRIMARY KEY(question_id, chat_id));
CREATE TABLE usage(account_id INTEGER NOT NULL REFERENCES accounts(id) ON DELETE CASCADE, month TEXT NOT NULL, answers INTEGER NOT NULL DEFAULT 0, posts INTEGER NOT NULL DEFAULT 0, cost_micro INTEGER NOT NULL DEFAULT 0, PRIMARY KEY(account_id, month));
CREATE TABLE spend(day TEXT PRIMARY KEY, cost_micro INTEGER NOT NULL DEFAULT 0, calls INTEGER NOT NULL DEFAULT 0, failures INTEGER NOT NULL DEFAULT 0);
CREATE TABLE channels(id INTEGER PRIMARY KEY AUTOINCREMENT, shop_id INTEGER NOT NULL REFERENCES shops(id) ON DELETE CASCADE,
  kind TEXT NOT NULL, title TEXT NOT NULL, chat_id TEXT, token_enc TEXT, bot_name TEXT, created_at INTEGER NOT NULL);
CREATE INDEX channels_shop ON channels(shop_id);
CREATE TABLE posts(id INTEGER PRIMARY KEY AUTOINCREMENT, shop_id INTEGER NOT NULL REFERENCES shops(id) ON DELETE CASCADE,
  body TEXT NOT NULL, photo TEXT, status TEXT NOT NULL DEFAULT 'draft', due_at INTEGER, created_at INTEGER NOT NULL, updated_at INTEGER NOT NULL);
CREATE INDEX posts_shop ON posts(shop_id, due_at);
CREATE INDEX posts_due ON posts(status, due_at);
CREATE TABLE targets(id INTEGER PRIMARY KEY AUTOINCREMENT, post_id INTEGER NOT NULL REFERENCES posts(id) ON DELETE CASCADE,
  channel_id INTEGER NOT NULL REFERENCES channels(id) ON DELETE CASCADE, status TEXT NOT NULL DEFAULT 'waiting', error TEXT, remote_id TEXT,
  attempts INTEGER NOT NULL DEFAULT 0, next_at INTEGER, done_at INTEGER, UNIQUE(post_id, channel_id));
CREATE TABLE outbox(id INTEGER PRIMARY KEY AUTOINCREMENT, to_addr TEXT NOT NULL, subject TEXT NOT NULL, body TEXT, reply_to TEXT, status TEXT NOT NULL DEFAULT 'waiting',
  attempts INTEGER NOT NULL DEFAULT 0, next_at INTEGER NOT NULL, error TEXT, idem TEXT NOT NULL UNIQUE, created_at INTEGER NOT NULL);
CREATE INDEX outbox_next ON outbox(status, next_at);
CREATE TABLE events(id TEXT PRIMARY KEY, type TEXT NOT NULL, external_id TEXT, status TEXT NOT NULL DEFAULT 'waiting', attempts INTEGER NOT NULL DEFAULT 0, next_at INTEGER NOT NULL, created_at INTEGER NOT NULL);
CREATE TABLE settings(name TEXT PRIMARY KEY, value TEXT NOT NULL);
`, `
ALTER TABLE accounts ADD COLUMN checkout_at INTEGER;
ALTER TABLE accounts ADD COLUMN warned_plan TEXT;
-- A one-way code of each address that had its free trial, so that deleting an account doesn't give a new one.
CREATE TABLE trials(hash TEXT PRIMARY KEY, at INTEGER NOT NULL);
`, `
ALTER TABLE shops ADD COLUMN tried_at INTEGER;
ALTER TABLE shops ADD COLUMN live_at INTEGER;
ALTER TABLE channels ADD COLUMN removed_at INTEGER;
-- 1 when the question was the first one in its chat, so that it means the same in any chat.
ALTER TABLE questions ADD COLUMN alone INTEGER NOT NULL DEFAULT 0;
UPDATE questions SET alone=1 WHERE norm!='';
-- The post place that a reminder email belongs to.
ALTER TABLE outbox ADD COLUMN target_id INTEGER;
`, `
-- 1 for the app's owner, and for accounts the owner gives a free plan.
ALTER TABLE accounts ADD COLUMN free INTEGER NOT NULL DEFAULT 0;
`, `
-- A shop's own Telegram bot, which answers customers and brings questions to the owner.
CREATE TABLE bots(shop_id INTEGER PRIMARY KEY REFERENCES shops(id) ON DELETE CASCADE, bot_id TEXT NOT NULL UNIQUE, username TEXT NOT NULL, token_enc TEXT NOT NULL,
  secret_hash TEXT NOT NULL, hook_url TEXT NOT NULL, link_code TEXT NOT NULL, owner_chat TEXT, owner_name TEXT, problem TEXT, created_at INTEGER NOT NULL);
-- Which question a message in the owner's Telegram is about, so a reply to it goes to the right customer.
CREATE TABLE bot_notes(shop_id INTEGER NOT NULL REFERENCES bots(shop_id) ON DELETE CASCADE, message_id INTEGER NOT NULL, question_id INTEGER NOT NULL REFERENCES questions(id) ON DELETE CASCADE, PRIMARY KEY(shop_id, message_id));
CREATE TABLE bot_seen(shop_id INTEGER NOT NULL REFERENCES bots(shop_id) ON DELETE CASCADE, update_id INTEGER NOT NULL, at INTEGER NOT NULL, PRIMARY KEY(shop_id, update_id));
ALTER TABLE chats ADD COLUMN tg_chat TEXT;
`, `
-- "week" for a post that goes out every week. next_id is the copy that was planned after it.
ALTER TABLE posts ADD COLUMN repeats TEXT;
ALTER TABLE posts ADD COLUMN next_id INTEGER;
-- The fact that an idea for a post came from.
ALTER TABLE posts ADD COLUMN fact_id INTEGER;
`, `
-- The weekday and time of a weekly post on the shop's own clock, such as "1 10:00" for Monday at ten.
ALTER TABLE posts ADD COLUMN repeat_at TEXT;
-- A Telegram message stays here until it is answered, so a restart loses nothing.
ALTER TABLE bot_seen ADD COLUMN body TEXT;
-- The shop's replies on their way to customers in Telegram.
CREATE TABLE bot_out(id INTEGER PRIMARY KEY AUTOINCREMENT, shop_id INTEGER NOT NULL REFERENCES shops(id) ON DELETE CASCADE, chat TEXT NOT NULL, text TEXT NOT NULL, question TEXT NOT NULL, kind TEXT NOT NULL DEFAULT 'reply',
  attempts INTEGER NOT NULL DEFAULT 0, next_at INTEGER NOT NULL, created_at INTEGER NOT NULL);
`, `
-- What each account used in one day (UTC), so that one busy shop can't use up the day for everyone.
CREATE TABLE days(account_id INTEGER NOT NULL REFERENCES accounts(id) ON DELETE CASCADE, day TEXT NOT NULL, answers INTEGER NOT NULL DEFAULT 0, cost_micro INTEGER NOT NULL DEFAULT 0, PRIMARY KEY(account_id, day));
-- Problems the app's owner should know about. One row for each kind. closed_at is set when it is solved, or was seen.
CREATE TABLE alerts(kind TEXT PRIMARY KEY, detail TEXT NOT NULL DEFAULT '', times INTEGER NOT NULL DEFAULT 1, first_at INTEGER NOT NULL, last_at INTEGER NOT NULL, mailed_at INTEGER, told_at INTEGER, closed_at INTEGER);
-- A paused account: its chat stops answering and its posts wait.
ALTER TABLE accounts ADD COLUMN paused_at INTEGER;
ALTER TABLE accounts ADD COLUMN paused_reason TEXT;
ALTER TABLE accounts ADD COLUMN resumed_at INTEGER;
-- Two-step sign-in. totp_last is the last code that was used, so that no code works twice.
ALTER TABLE accounts ADD COLUMN totp_enc TEXT;
ALTER TABLE accounts ADD COLUMN totp_last INTEGER NOT NULL DEFAULT 0;
CREATE TABLE recovery(account_id INTEGER NOT NULL REFERENCES accounts(id) ON DELETE CASCADE, hash TEXT NOT NULL, used_at INTEGER, PRIMARY KEY(account_id, hash));
-- Important news to all account holders. letter_to holds each person once, so nobody can get the same one twice.
CREATE TABLE letters(id INTEGER PRIMARY KEY AUTOINCREMENT, subject TEXT NOT NULL, body TEXT NOT NULL, created_at INTEGER NOT NULL, tested_at INTEGER, confirmed_at INTEGER, stopped_at INTEGER, total INTEGER NOT NULL DEFAULT 0);
CREATE TABLE letter_to(letter_id INTEGER NOT NULL REFERENCES letters(id) ON DELETE CASCADE, account_id INTEGER NOT NULL REFERENCES accounts(id) ON DELETE CASCADE, queued_at INTEGER, PRIMARY KEY(letter_id, account_id));
ALTER TABLE outbox ADD COLUMN letter_id INTEGER;
ALTER TABLE outbox ADD COLUMN tried_at INTEGER;
ALTER TABLE outbox ADD COLUMN sent_at INTEGER;
-- Set for an alert to the app's owner, with its kind.
ALTER TABLE outbox ADD COLUMN alert TEXT;
-- What trials and the demo cost in one day. It stays when a trial is deleted, so deleting doesn't make room for more.
ALTER TABLE spend ADD COLUMN free_micro INTEGER NOT NULL DEFAULT 0;
`, `
-- tester: 1 is a test account made with a private link, 2 was one and was kept as a normal trial.
ALTER TABLE accounts ADD COLUMN tester INTEGER NOT NULL DEFAULT 0;
-- Where the plan was bought: 'live' for real money, 'sandbox' for practice.
ALTER TABLE accounts ADD COLUMN polar_scope TEXT;
-- The month in which the app's owner was told that this account costs a lot of AI.
ALTER TABLE accounts ADD COLUMN cost_told TEXT;
CREATE TABLE invites(id INTEGER PRIMARY KEY AUTOINCREMENT, hash TEXT NOT NULL UNIQUE, created_at INTEGER NOT NULL, expires_at INTEGER NOT NULL, used_at INTEGER, cancelled_at INTEGER);
`, `
-- What the times and dates of a fact mean, in minutes after midnight and in days of the international calendar.
ALTER TABLE facts ADD COLUMN clear TEXT;
-- The last time the owner said that a fact is still right.
ALTER TABLE facts ADD COLUMN checked_at INTEGER;
-- 'et' or 'std': the clock and the calendar this owner writes in, once they said so.
ALTER TABLE shops ADD COLUMN clock TEXT;
ALTER TABLE shops ADD COLUMN calendar TEXT;
-- Two facts that may disagree. by_ai is 1 when the AI noticed it. ok_at is set when the owner said that both are right.
CREATE TABLE pairs(a INTEGER NOT NULL REFERENCES facts(id) ON DELETE CASCADE, b INTEGER NOT NULL REFERENCES facts(id) ON DELETE CASCADE, by_ai INTEGER NOT NULL DEFAULT 0, ok_at INTEGER, at INTEGER NOT NULL, PRIMARY KEY(a, b));
-- When an account paid with real money for the first time.
ALTER TABLE accounts ADD COLUMN paid_at INTEGER;
-- Why a question was passed on, in the check's own words. Shown to the owner in plain language.
ALTER TABLE messages ADD COLUMN why TEXT;
`, `
-- The look of the chat box: light, dark, or auto, which follows the visitor's phone. Shops from before stay light.
ALTER TABLE shops ADD COLUMN look TEXT NOT NULL DEFAULT 'light';
`, `
-- The language of an owner's pages and emails: en, am or om. Empty until they sign in the next time.
ALTER TABLE accounts ADD COLUMN lang TEXT;
-- Better words that readers suggest for a translation. Nothing says who sent them.
CREATE TABLE wordings(id INTEGER PRIMARY KEY AUTOINCREMENT, lang TEXT NOT NULL, page TEXT NOT NULL, wrong TEXT NOT NULL, better TEXT NOT NULL, at INTEGER NOT NULL);
`, `
-- What a shop sells. Prices are in hundredths, in the shop's currency. Each kind (or the product itself, when it has none) is one row in kinds.
ALTER TABLE shops ADD COLUMN currency TEXT NOT NULL DEFAULT '';
-- What customers can ask for: order, visit and stay, with commas between them. Empty until the owner turns something on.
ALTER TABLE shops ADD COLUMN asks TEXT NOT NULL DEFAULT '';
CREATE TABLE products(id INTEGER PRIMARY KEY AUTOINCREMENT, shop_id INTEGER NOT NULL REFERENCES shops(id) ON DELETE CASCADE,
  name TEXT NOT NULL, about TEXT NOT NULL DEFAULT '', unit TEXT NOT NULL DEFAULT '', photo TEXT, created_at INTEGER NOT NULL, updated_at INTEGER NOT NULL);
CREATE INDEX products_shop ON products(shop_id);
CREATE TABLE kinds(id INTEGER PRIMARY KEY AUTOINCREMENT, product_id INTEGER NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  name TEXT NOT NULL DEFAULT '', price INTEGER, stock INTEGER NOT NULL DEFAULT 1, place INTEGER NOT NULL DEFAULT 0);
CREATE INDEX kinds_product ON kinds(product_id, place);
-- The fact that plain code writes from a kind. It goes with the kind.
ALTER TABLE facts ADD COLUMN kind_id INTEGER REFERENCES kinds(id) ON DELETE CASCADE;
CREATE UNIQUE INDEX facts_kind ON facts(kind_id) WHERE kind_id IS NOT NULL;
-- A request from a customer. It is never a sale or a booking by itself. The name, phone, place and note are wiped later.
-- asked is how many questions this customer had asked in the chat in the day before it.
CREATE TABLE orders(id INTEGER PRIMARY KEY AUTOINCREMENT, shop_id INTEGER NOT NULL REFERENCES shops(id) ON DELETE CASCADE, chat_id INTEGER REFERENCES chats(id) ON DELETE SET NULL,
  number INTEGER NOT NULL, idem TEXT NOT NULL, kind TEXT NOT NULL, status TEXT NOT NULL DEFAULT 'new', name TEXT NOT NULL DEFAULT '', phone TEXT NOT NULL DEFAULT '', place TEXT NOT NULL DEFAULT '', note TEXT NOT NULL DEFAULT '',
  day TEXT, time TEXT, nights INTEGER, people INTEGER, total INTEGER, open_price INTEGER NOT NULL DEFAULT 0, currency TEXT NOT NULL DEFAULT '', lang TEXT NOT NULL DEFAULT 'en', asked INTEGER NOT NULL DEFAULT 0,
  created_at INTEGER NOT NULL, changed_at INTEGER NOT NULL, mailed_at INTEGER, wiped_at INTEGER, by_customer INTEGER NOT NULL DEFAULT 0, UNIQUE(shop_id, idem), UNIQUE(shop_id, number));
CREATE INDEX orders_shop ON orders(shop_id, status, id);
CREATE INDEX orders_chat ON orders(chat_id);
-- What was asked for, with the name and price of that moment.
CREATE TABLE order_lines(order_id INTEGER NOT NULL REFERENCES orders(id) ON DELETE CASCADE, kind_id INTEGER REFERENCES kinds(id) ON DELETE SET NULL, name TEXT NOT NULL, unit TEXT NOT NULL DEFAULT '', price INTEGER, count INTEGER NOT NULL);
CREATE INDEX order_lines_order ON order_lines(order_id);
-- What somebody in Telegram has picked so far.
CREATE TABLE carts(chat_id INTEGER PRIMARY KEY REFERENCES chats(id) ON DELETE CASCADE, step TEXT NOT NULL, data TEXT NOT NULL, at INTEGER NOT NULL);
`, `
-- What kind of shop it is, and where its owner is on the guided path. A shop from before is on no path.
ALTER TABLE shops ADD COLUMN trade TEXT NOT NULL DEFAULT '';
ALTER TABLE shops ADD COLUMN step TEXT NOT NULL DEFAULT '';
-- Facts that the AI found, until the owner has checked them.
CREATE TABLE finds(shop_id INTEGER PRIMARY KEY REFERENCES shops(id) ON DELETE CASCADE, data TEXT NOT NULL, at INTEGER NOT NULL);
-- The helpful emails of the trial: the last day that was looked at, and whether they are turned off.
ALTER TABLE accounts ADD COLUMN tip_day INTEGER NOT NULL DEFAULT 0;
ALTER TABLE accounts ADD COLUMN tip_last TEXT NOT NULL DEFAULT '';
ALTER TABLE accounts ADD COLUMN tips_off INTEGER NOT NULL DEFAULT 0;
ALTER TABLE outbox ADD COLUMN off_url TEXT;
`, `
-- Plans that are paid another way. The amount is in hundredths. When an account is deleted, what it paid stays for the numbers, without a name or a note.
CREATE TABLE hand_plans(id INTEGER PRIMARY KEY AUTOINCREMENT, account_id INTEGER REFERENCES accounts(id) ON DELETE SET NULL, once TEXT NOT NULL UNIQUE, plan TEXT NOT NULL, months INTEGER NOT NULL,
  amount INTEGER NOT NULL, currency TEXT NOT NULL, note TEXT NOT NULL DEFAULT '', reason TEXT NOT NULL DEFAULT 'paid', day INTEGER NOT NULL, starts_at INTEGER NOT NULL, ends_at INTEGER NOT NULL, created_at INTEGER NOT NULL, ended_at INTEGER, removed_at INTEGER);
-- Somebody who begins to pay by card in the last days of a time they paid for another way: how much longer the card plan runs for them.
CREATE TABLE credits(sub TEXT PRIMARY KEY, account_id INTEGER NOT NULL REFERENCES accounts(id) ON DELETE CASCADE, add_ms INTEGER NOT NULL, from_end INTEGER, until INTEGER, done INTEGER NOT NULL DEFAULT 0, next_at INTEGER NOT NULL DEFAULT 0, created_at INTEGER NOT NULL);
CREATE INDEX hand_plans_account ON hand_plans(account_id, ends_at);
CREATE TRIGGER hand_plans_forget BEFORE DELETE ON accounts BEGIN UPDATE hand_plans SET note='' WHERE account_id=OLD.id; END;
ALTER TABLE accounts ADD COLUMN plan_every TEXT NOT NULL DEFAULT 'month';
ALTER TABLE accounts ADD COLUMN hand_plan TEXT;
ALTER TABLE accounts ADD COLUMN hand_until INTEGER;
ALTER TABLE accounts ADD COLUMN hand_next TEXT;
ALTER TABLE accounts ADD COLUMN hand_next_until INTEGER;
ALTER TABLE accounts ADD COLUMN hand_told INTEGER NOT NULL DEFAULT 0;
-- Which shop brought which. Who was brought is forgotten with their account, and the count stays.
ALTER TABLE accounts ADD COLUMN invite_code TEXT;
CREATE UNIQUE INDEX accounts_invite ON accounts(invite_code) WHERE invite_code IS NOT NULL;
CREATE TABLE brought(id INTEGER PRIMARY KEY AUTOINCREMENT, invited_id INTEGER UNIQUE REFERENCES accounts(id) ON DELETE SET NULL, by_id INTEGER NOT NULL REFERENCES accounts(id) ON DELETE CASCADE,
  status TEXT NOT NULL DEFAULT 'waiting', why TEXT NOT NULL DEFAULT '', from_end INTEGER, until INTEGER, next_at INTEGER NOT NULL DEFAULT 0, created_at INTEGER NOT NULL, decided_at INTEGER);
CREATE INDEX brought_by ON brought(by_id);
-- Sums for each day, for the page Numbers on Admin. They hold nothing about a person.
CREATE TABLE counts(day TEXT NOT NULL, what TEXT NOT NULL, n INTEGER NOT NULL, PRIMARY KEY(day, what)) WITHOUT ROWID;
ALTER TABLE accounts ADD COLUMN pays_now INTEGER NOT NULL DEFAULT 0;
ALTER TABLE accounts ADD COLUMN paid_since INTEGER;
INSERT INTO counts SELECT date(verified_at/1000,'unixepoch'),'signup',count(*) FROM accounts WHERE verified_at IS NOT NULL AND is_system=0 AND tester!=1 GROUP BY 1;
INSERT INTO counts SELECT date(paid_at/1000,'unixepoch'),'paid',count(*) FROM accounts WHERE paid_at IS NOT NULL AND is_system=0 AND tester!=1 GROUP BY 1;
INSERT INTO counts SELECT date(coalesce(verified_at,created_at)/1000,'unixepoch'),'converted',count(*) FROM accounts WHERE paid_at IS NOT NULL AND is_system=0 AND tester!=1 GROUP BY 1;
INSERT INTO counts SELECT date(s.live_at/1000,'unixepoch'),'live',count(*) FROM shops s JOIN accounts a ON a.id=s.account_id WHERE s.live_at IS NOT NULL AND a.is_system=0 AND a.tester!=1 GROUP BY 1;
INSERT INTO counts SELECT date(m.created_at/1000,'unixepoch'), CASE m.status WHEN 'passed' THEN 'passed' ELSE 'answered' END, count(*) FROM messages m JOIN chats c ON c.id=m.chat_id JOIN shops s ON s.id=c.shop_id JOIN accounts a ON a.id=s.account_id WHERE m.role='bot' AND m.status IN ('answered','partial','passed') AND c.is_test=0 AND a.is_system=0 GROUP BY 1,2;
INSERT INTO counts SELECT date(m.created_at/1000,'unixepoch'),'wrong',count(*) FROM messages m JOIN chats c ON c.id=m.chat_id JOIN shops s ON s.id=c.shop_id JOIN accounts a ON a.id=s.account_id WHERE m.helpful=0 AND c.is_test=0 AND a.is_system=0 GROUP BY 1;
UPDATE accounts SET pays_now=1, paid_since=paid_at WHERE paid_at IS NOT NULL AND plan_status!='none';
`,
// 16: an email with a link that ends is not sent any more once the link has ended.
`ALTER TABLE outbox ADD COLUMN until INTEGER;
`,
// 17: the page of a shop without a website.
`
-- The page of a shop without a website. It shows only what the owner entered here, and it is off until they turn it on.
CREATE TABLE pages(shop_id INTEGER PRIMARY KEY REFERENCES shops(id) ON DELETE CASCADE, is_on INTEGER NOT NULL DEFAULT 0, listed INTEGER NOT NULL DEFAULT 0, line TEXT NOT NULL DEFAULT '', phone TEXT NOT NULL DEFAULT '', place TEXT NOT NULL DEFAULT '',
  hours TEXT NOT NULL DEFAULT '[]', break_from TEXT NOT NULL DEFAULT '', break_to TEXT NOT NULL DEFAULT '', closed_from TEXT NOT NULL DEFAULT '', closed_to TEXT NOT NULL DEFAULT '', logo TEXT, cover TEXT, shown TEXT NOT NULL DEFAULT 'products,hours,place,phone', changed_at INTEGER NOT NULL);
ALTER TABLE products ADD COLUMN on_page INTEGER NOT NULL DEFAULT 1;
`,
// 18: phones that get notifications. No name or word of a customer is ever kept here.
`CREATE TABLE phones(id INTEGER PRIMARY KEY AUTOINCREMENT, account_id INTEGER NOT NULL REFERENCES accounts(id) ON DELETE CASCADE, cookie_hash TEXT NOT NULL UNIQUE, endpoint TEXT NOT NULL UNIQUE, p256dh TEXT NOT NULL, auth TEXT NOT NULL,
  name TEXT NOT NULL DEFAULT '', lang TEXT, zone TEXT NOT NULL DEFAULT 'UTC', kinds TEXT NOT NULL DEFAULT '', quiet_from TEXT NOT NULL DEFAULT '', quiet_to TEXT NOT NULL DEFAULT '',
  told_question INTEGER NOT NULL DEFAULT 0, told_request INTEGER NOT NULL DEFAULT 0, told_payment INTEGER NOT NULL DEFAULT 0, question_at INTEGER NOT NULL DEFAULT 0, request_at INTEGER NOT NULL DEFAULT 0, payment_at INTEGER NOT NULL DEFAULT 0,
  fails INTEGER NOT NULL DEFAULT 0, next_at INTEGER NOT NULL DEFAULT 0, sent_at INTEGER, created_at INTEGER NOT NULL);
CREATE INDEX phones_account ON phones(account_id);
`,
// 19: what the owner said about the page and the facts, such as "they say the same", with a mark of both texts.
`ALTER TABLE pages ADD COLUMN agreed TEXT NOT NULL DEFAULT '{}';
`,
// 20: how a shop is paid, where it delivers, and what became of the payment of a request. `pay` holds what the customer was told, so that a later change of the
// shop's details changes nothing for them. `token` is the secret link of the summary. An older version of the app leaves all of it alone.
`CREATE TABLE pay(shop_id INTEGER PRIMARY KEY REFERENCES shops(id) ON DELETE CASCADE, data TEXT NOT NULL, changed_at INTEGER NOT NULL);
CREATE TABLE areas(id INTEGER PRIMARY KEY AUTOINCREMENT, shop_id INTEGER NOT NULL REFERENCES shops(id) ON DELETE CASCADE, name TEXT NOT NULL, fee INTEGER, free_from INTEGER, no INTEGER NOT NULL DEFAULT 0, place INTEGER NOT NULL DEFAULT 0);
CREATE INDEX areas_shop ON areas(shop_id, place);
ALTER TABLE shops ADD COLUMN pickup INTEGER NOT NULL DEFAULT 1;
ALTER TABLE shops ADD COLUMN area_fact INTEGER;
ALTER TABLE orders ADD COLUMN goes TEXT NOT NULL DEFAULT '';
ALTER TABLE orders ADD COLUMN area TEXT NOT NULL DEFAULT '';
ALTER TABLE orders ADD COLUMN fee INTEGER;
ALTER TABLE orders ADD COLUMN due INTEGER;
ALTER TABLE orders ADD COLUMN pay TEXT NOT NULL DEFAULT '';
ALTER TABLE orders ADD COLUMN ref TEXT NOT NULL DEFAULT '';
ALTER TABLE orders ADD COLUMN ref_at INTEGER;
ALTER TABLE orders ADD COLUMN paid_at INTEGER;
ALTER TABLE orders ADD COLUMN token TEXT;
CREATE UNIQUE INDEX orders_token ON orders(token) WHERE token IS NOT NULL;
`,
// 21: when a shop works, how long a service takes and how many rooms there are, and what a booking needs: its length, who confirmed it, and a reminder.
`CREATE TABLE books(shop_id INTEGER PRIMARY KEY REFERENCES shops(id) ON DELETE CASCADE, data TEXT NOT NULL, changed_at INTEGER NOT NULL);
CREATE TABLE services(kind_id INTEGER PRIMARY KEY REFERENCES kinds(id) ON DELETE CASCADE, minutes INTEGER, rooms INTEGER);
ALTER TABLE orders ADD COLUMN minutes INTEGER;
ALTER TABLE orders ADD COLUMN email TEXT NOT NULL DEFAULT '';
ALTER TABLE orders ADD COLUMN auto INTEGER NOT NULL DEFAULT 0;
ALTER TABLE orders ADD COLUMN reminded_at INTEGER;
CREATE INDEX orders_day ON orders(shop_id, day) WHERE day IS NOT NULL;
CREATE INDEX orders_remind ON orders(day) WHERE status='confirmed' AND reminded_at IS NULL AND day IS NOT NULL;
`,
// 22: payments for this app itself, by telebirr or bank transfer. When an account is deleted, what it sent stays for the books, without the number.
// Only a keyed mark of the number stays, so that the same payment can't count again for another account.
`CREATE TABLE transfers(id INTEGER PRIMARY KEY AUTOINCREMENT, account_id INTEGER REFERENCES accounts(id) ON DELETE SET NULL, plan TEXT NOT NULL, months INTEGER NOT NULL, amount INTEGER NOT NULL, currency TEXT NOT NULL,
  ref TEXT NOT NULL DEFAULT '', ref_key TEXT NOT NULL DEFAULT '', ref_mark TEXT NOT NULL DEFAULT '', status TEXT NOT NULL DEFAULT 'waiting', made_at INTEGER NOT NULL, done_at INTEGER, nudged_at INTEGER);
CREATE UNIQUE INDEX transfers_one ON transfers(account_id) WHERE status='waiting' AND account_id IS NOT NULL;
CREATE INDEX transfers_account ON transfers(account_id, id);
CREATE TRIGGER transfers_forget BEFORE DELETE ON accounts BEGIN UPDATE transfers SET ref='', ref_key='' WHERE account_id=OLD.id; END;
`,
// 23: shops that the app's owner prepares for somebody who agreed. A row stays for the count, without a name, when the shop is gone. A wish is the
// sign-up of somebody who has not confirmed their email address yet.
`CREATE TABLE prepared(id INTEGER PRIMARY KEY AUTOINCREMENT, shop_id INTEGER REFERENCES shops(id) ON DELETE SET NULL, hash TEXT NOT NULL UNIQUE, token TEXT NOT NULL, email TEXT NOT NULL DEFAULT '', agreed_at INTEGER NOT NULL,
  made_at INTEGER NOT NULL, ends_at INTEGER NOT NULL, opened_at INTEGER, taken_at INTEGER, account_id INTEGER REFERENCES accounts(id) ON DELETE SET NULL, paid_at INTEGER, gone_at INTEGER);
CREATE INDEX prepared_shop ON prepared(shop_id);
CREATE TABLE prepared_wish(account_id INTEGER PRIMARY KEY REFERENCES accounts(id) ON DELETE CASCADE, prepared_id INTEGER NOT NULL REFERENCES prepared(id) ON DELETE CASCADE);
`,
// 24: more about a request: the shop's own line for the customer, that the customer asks to cancel it, that the shop gave the money back, moved a booking to
// another time, or that nobody came. Nobody came is a cancelled request with a date in missed_at, so that an older version of the app knows its state.
`ALTER TABLE orders ADD COLUMN said TEXT NOT NULL DEFAULT '';
ALTER TABLE orders ADD COLUMN wish_at INTEGER;
ALTER TABLE orders ADD COLUMN back_at INTEGER;
ALTER TABLE orders ADD COLUMN moved_at INTEGER;
ALTER TABLE orders ADD COLUMN missed_at INTEGER;
`,
// 25: a link that moves an account holds the new address. A plan that takes the place of another one: what the days that were left were worth (credit, in
// hundredths), and which times ended for it (swap, their ids with commas). `less` is what was used up between the page and the number of the
// payment, and `cut` how many milliseconds earlier the new plan ends for it.
`ALTER TABLE tokens ADD COLUMN email TEXT;
ALTER TABLE hand_plans ADD COLUMN credit INTEGER NOT NULL DEFAULT 0;
ALTER TABLE hand_plans ADD COLUMN swap TEXT NOT NULL DEFAULT '';
ALTER TABLE hand_plans ADD COLUMN cut INTEGER NOT NULL DEFAULT 0;
ALTER TABLE transfers ADD COLUMN credit INTEGER NOT NULL DEFAULT 0;
ALTER TABLE transfers ADD COLUMN less INTEGER NOT NULL DEFAULT 0;
ALTER TABLE transfers ADD COLUMN swap TEXT NOT NULL DEFAULT '';
`,
// 26: messages to the app's owner: from an account ('owner'), from the public contact page ('visitor'), or about a shop ('report'). account_id is the account that
// wrote it, or the one whose shop it is about, and the message goes with that account. What was answered stands beside it.
// last_day: the last day somebody was signed in. signup_lang: the language they signed up in, for the email that asks again. asked_again_at: when that one
// went out. cancels_at: when the app first saw that a plan was cancelled.
`CREATE TABLE support(id INTEGER PRIMARY KEY AUTOINCREMENT, kind TEXT NOT NULL, account_id INTEGER REFERENCES accounts(id) ON DELETE CASCADE, shop_id INTEGER REFERENCES shops(id) ON DELETE SET NULL,
  shop TEXT NOT NULL DEFAULT '', email TEXT NOT NULL DEFAULT '', body TEXT NOT NULL, page TEXT NOT NULL DEFAULT '', lang TEXT NOT NULL DEFAULT 'en', created_at INTEGER NOT NULL, done_at INTEGER);
CREATE INDEX support_open ON support(id) WHERE done_at IS NULL;
CREATE INDEX support_account ON support(account_id);
CREATE INDEX support_shop ON support(shop_id);
CREATE TABLE support_replies(id INTEGER PRIMARY KEY AUTOINCREMENT, support_id INTEGER NOT NULL REFERENCES support(id) ON DELETE CASCADE, body TEXT NOT NULL, at INTEGER NOT NULL);
CREATE INDEX support_replies_of ON support_replies(support_id);
ALTER TABLE accounts ADD COLUMN last_day TEXT;
ALTER TABLE accounts ADD COLUMN signup_lang TEXT;
ALTER TABLE accounts ADD COLUMN asked_again_at INTEGER;
ALTER TABLE accounts ADD COLUMN cancels_at INTEGER;
UPDATE accounts SET cancels_at=1 WHERE plan_cancels=1;
UPDATE accounts SET last_day=(SELECT date(max(created_at)/1000,'unixepoch') FROM sessions WHERE account_id=accounts.id);
`,
// 27: people who help the shop's owner in Telegram. They get new questions and requests, and can answer them. helper_code: the link that lets the
// next one in, once. holidays: the closed days that the owner told in one place.
`CREATE TABLE bot_helpers(shop_id INTEGER NOT NULL REFERENCES bots(shop_id) ON DELETE CASCADE, chat TEXT NOT NULL, name TEXT NOT NULL DEFAULT '', since INTEGER NOT NULL, PRIMARY KEY(shop_id, chat));
ALTER TABLE bots ADD COLUMN helper_code TEXT NOT NULL DEFAULT '';
CREATE TABLE holidays(shop_id INTEGER PRIMARY KEY REFERENCES shops(id) ON DELETE CASCADE, day_from TEXT NOT NULL, day_to TEXT NOT NULL);
`,
// way: who wrote an answer: a set sentence of plain code, the owner's own words, or the AI. runs: the last ten results of each test of the AI. One that is
// under way is kept as far as it got, so that a restart loses nothing. The last result of each kind moves over from the settings, where an older version of
// the app still finds it.
`ALTER TABLE messages ADD COLUMN way TEXT;
CREATE TABLE runs(id INTEGER PRIMARY KEY AUTOINCREMENT, kind TEXT NOT NULL, at INTEGER NOT NULL, state TEXT NOT NULL DEFAULT 'done', print TEXT NOT NULL DEFAULT '', seen INTEGER NOT NULL DEFAULT 0, data TEXT NOT NULL);
CREATE INDEX runs_kind ON runs(kind, id);
INSERT INTO runs(kind,at,data) SELECT CASE name WHEN 'accuracy_test' THEN 'accuracy' WHEN 'second_check' THEN 'second' ELSE 'cost' END, coalesce(json_extract(value,'$.at'),0), value FROM settings WHERE name IN ('accuracy_test','second_check','cost_test') AND json_valid(value) AND json_type(value)='object';
`,
// 29: the owner runs the shop from Telegram, and customers who come back.
// may_chat: the owner's own Telegram, when it may change prices, stock and the closed days. It holds the chat itself, so that it says nothing for whoever is
// linked after them. may: the same for somebody who helps. bot_acts: each change that was offered with a button. Its code is the only thing that the
// button knows, and it works for one shop, one person and one time. bot_steps: what somebody was asked to write.
// waits: who wants to hear once that something is back, with the address for that one message. yes_at: when they said yes, in Telegram at once and by email with
// the link. mark: a keyed mark of the email address. waits_off: the marks of addresses that never want such an email.
// customer_notes: the owner's private note about a customer, by phone number or email address. It goes when the last details of that customer go.
`ALTER TABLE bots ADD COLUMN may_chat TEXT;
ALTER TABLE bot_helpers ADD COLUMN may INTEGER NOT NULL DEFAULT 0;
CREATE TABLE bot_acts(code TEXT PRIMARY KEY, shop_id INTEGER NOT NULL REFERENCES shops(id) ON DELETE CASCADE, chat TEXT NOT NULL, what TEXT NOT NULL, data TEXT NOT NULL, state TEXT NOT NULL DEFAULT 'ask', at INTEGER NOT NULL, done_at INTEGER);
CREATE INDEX bot_acts_shop ON bot_acts(shop_id, at);
CREATE TABLE bot_steps(shop_id INTEGER NOT NULL REFERENCES shops(id) ON DELETE CASCADE, chat TEXT NOT NULL, what TEXT NOT NULL, data TEXT NOT NULL, at INTEGER NOT NULL, PRIMARY KEY(shop_id, chat));
CREATE TABLE waits(id INTEGER PRIMARY KEY AUTOINCREMENT, shop_id INTEGER NOT NULL REFERENCES shops(id) ON DELETE CASCADE, kind_id INTEGER NOT NULL REFERENCES kinds(id) ON DELETE CASCADE, chat TEXT NOT NULL DEFAULT '', email TEXT NOT NULL DEFAULT '',
  mark TEXT NOT NULL DEFAULT '', lang TEXT NOT NULL DEFAULT 'en', made_at INTEGER NOT NULL, yes_at INTEGER, back_at INTEGER, UNIQUE(kind_id, chat, email));
CREATE INDEX waits_shop ON waits(shop_id, kind_id);
CREATE INDEX waits_mark ON waits(mark) WHERE mark!='';
CREATE TABLE waits_off(mark TEXT PRIMARY KEY, at INTEGER NOT NULL);
CREATE TABLE customer_notes(shop_id INTEGER NOT NULL REFERENCES shops(id) ON DELETE CASCADE, who TEXT NOT NULL, body TEXT NOT NULL, changed_at INTEGER NOT NULL, PRIMARY KEY(shop_id, who));
`,
// 30: the lines that were read from a photo of a price list, until the owner has checked them. The photo itself is a file and never stands in here. visited: the
// shops that the app's owner went to, with their own notes. It goes along with a prepared shop (prepared_id) or an account (account_id) when there is one.
// asked: how many questions somebody asked through the private link of a prepared shop.
`CREATE TABLE photo_lists(shop_id INTEGER PRIMARY KEY REFERENCES shops(id) ON DELETE CASCADE, photo TEXT NOT NULL, data TEXT NOT NULL, at INTEGER NOT NULL);
CREATE TABLE visited(id INTEGER PRIMARY KEY AUTOINCREMENT, name TEXT NOT NULL, trade TEXT NOT NULL DEFAULT 'other', lang TEXT NOT NULL DEFAULT 'am', note TEXT NOT NULL DEFAULT '', day TEXT NOT NULL, agreed_at INTEGER, closed_at INTEGER,
  prepared_id INTEGER REFERENCES prepared(id) ON DELETE SET NULL, account_id INTEGER REFERENCES accounts(id) ON DELETE SET NULL, created_at INTEGER NOT NULL, changed_at INTEGER NOT NULL);
CREATE UNIQUE INDEX visited_prepared ON visited(prepared_id) WHERE prepared_id IS NOT NULL;
ALTER TABLE prepared ADD COLUMN asked INTEGER NOT NULL DEFAULT 0;
`,
// 31: rehearsals: the app's owner plays through the app once with an account made only for that (src/rehearsal.js). `done` holds which steps really happened, and when.
`CREATE TABLE rehearsals(id INTEGER PRIMARY KEY AUTOINCREMENT, admin TEXT NOT NULL DEFAULT '', email TEXT NOT NULL UNIQUE, account_id INTEGER REFERENCES accounts(id) ON DELETE SET NULL, started_at INTEGER NOT NULL, ended_at INTEGER, done TEXT NOT NULL DEFAULT '{}');
`];

export const VERSION = MIGRATIONS.length;
// The disk has no room, or can't be written to right now. What failed for that reason is not broken: it works again when there is room.
export const noRoom = (e) => [8, 10, 13].includes(e?.errcode & 255) || /disk is full|disk I\/O error|readonly database|ENOSPC/i.test(String(e?.message || e));
// `upTo` stops at an older version. Only the tests use it, to look at how older data moves on.
export function openDb(file, upTo = VERSION) {
  if (file !== ':memory:') fs.mkdirSync(path.dirname(file), { recursive: true });
  const raw = new DatabaseSync(file);
  raw.exec('PRAGMA journal_mode=WAL; PRAGMA foreign_keys=ON; PRAGMA busy_timeout=5000; PRAGMA synchronous=NORMAL; PRAGMA secure_delete=ON;');
  const cache = new Map();
  const prep = (sql) => {
    let s = cache.get(sql);
    if (!s) cache.set(sql, (s = raw.prepare(sql)));
    return s;
  };
  let depth = 0, then = [];
  const db = {
    raw,
    get: (sql, ...a) => prep(sql).get(...a),
    all: (sql, ...a) => prep(sql).all(...a),
    run: (sql, ...a) => prep(sql).run(...a),
    // Runs fn in one transaction, so either all of it is saved or none of it.
    tx(fn) {
      if (depth) return fn();
      raw.exec('BEGIN IMMEDIATE');
      depth++;
      try {
        const r = fn();
        raw.exec('COMMIT');
        const run = then; then = []; for (const f of run) setImmediate(f);
        return r;
      } catch (e) {
        then = [];
        // On a full disk, SQLite has already taken everything back by itself.
        try { raw.exec('ROLLBACK'); } catch { /* nothing to take back */ }
        throw e;
      } finally {
        depth--;
      }
    },
    // For what goes out to somebody: only once all of it is saved. What was taken back is told to nobody.
    after(fn) { if (depth) then.push(fn); else fn(); },
    close: () => raw.close(),
  };
  const { user_version: at } = raw.prepare('PRAGMA user_version').get();
  for (let i = at; i < upTo; i++) {
    db.tx(() => {
      raw.exec(MIGRATIONS[i]);
      raw.exec(`PRAGMA user_version=${i + 1}`);
    });
  }
  return db;
}
