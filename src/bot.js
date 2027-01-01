// A shop's own Telegram bot. Customers write to it and get the same checked answers as in the chat box.
// The owner gets new questions in Telegram too, and answers by replying to the message.
import { keepNumbers } from './bidi.js';
import { anyWay } from './getpaid.js';
import { decrypt, encrypt, randomToken, safeEqual, sha256 } from './crypto.js';
import { HttpError } from './http.js';
import { addFact, asked } from './facts.js';
import { noRoom } from './db.js';
import { REASONS, ask, inDanger, isPaused, replyToQuestion } from './answer.js';
import { LANGS, STRINGS, pickLang } from './lang.js';
import { TelegramError } from './telegram.js';
import { entitlement } from './plans.js';
import { plainWhy } from './why.js';
import { botOrders, isStop, wantsOrder, wantsTell } from './bot-order.js';
import { ALONE, STATUS } from './orders.js';
import { T, dot, later, withLang } from './i18n.js';
import { pw } from './pay-words.js';
import { botShop, stateOf } from './bot-shop.js';
import { ow } from './order-words.js';
import { withoutLinks } from './guard.js';

const MINUTE = 60000, HOUR = 60 * MINUTE;
// What somebody calls themselves in Telegram goes into a message of the shop's bot to its owner. So it is one line without links, and never cut inside a letter.
const nameIn = (m) => [...withoutLinks(String(m.from?.first_name || ''), '…').replace(/[\p{Cc}\p{Cf}\s]+/gu, ' ').trim()].slice(0, 60).join('');
const REPLY_MAX = 1500;
export const MOST_HELPERS = 3;
const BAD_TOKEN = later('Telegram does not accept the token of this bot any more, so it no longer answers. Get the token from @BotFather again, and connect the bot below.');
const dead = (e) => e instanceof TelegramError && [401, 404].includes(e.code);
// How long a reply to a customer waits before it is tried again. It gives up after about a day.
const WAITS = [1, 5, 20, 60, 240, 480, 720].map((m) => m * MINUTE);

export function bots(app) {
  const { db, config } = app;
  const tokenOf = (b) => decrypt(config.secret, b.token_enc);
  const chains = new Map(), working = new Set(), doing = new Set(), went = new Set();
  // Messages of one person are answered in the order they came. Different people don't wait for each other.
  const inOrder = (key, fn) => {
    const p = (chains.get(key) || Promise.resolve()).then(fn).catch((e) => { if (!app.closed) app.log('bot_failed', { error: String(e.message || e).slice(0, 200) }); });
    chains.set(key, p); working.add(p);
    p.finally(() => { working.delete(p); if (chains.get(key) === p) chains.delete(key); });
    return p;
  };
  // Sends one message, once.
  const sendOne = async (b, chat, text, extra = {}) => {
    try {
      const r = await app.telegram.call(tokenOf(b), 'sendMessage', { chat_id: chat, text: keepNumbers(text.slice(0, 4000)), link_preview_options: { is_disabled: true }, ...extra });
      if (b.problem) db.run('UPDATE bots SET problem=NULL WHERE shop_id=? AND token_enc=?', b.shop_id, b.token_enc);
      return r;
    } catch (e) {
      if (app.closed) throw e;
      if (dead(e)) db.run('UPDATE bots SET problem=? WHERE shop_id=? AND token_enc=?', BAD_TOKEN, b.shop_id, b.token_enc);
      app.log('bot_send_failed', { shop: b.shop_id, error: String(e.message).slice(0, 150) });
      throw e;
    }
  };
  // The same, for someone who is waiting. One busy moment is waited out. An answer that still can't be sent is kept, and sent a little later.
  const say = async (b, chat, text, { keep = false, ...extra } = {}) => {
    for (let i = 0; ; i++) {
      try { return await sendOne(b, chat, text, extra); } catch (e) {
        if (!(e instanceof TelegramError)) throw e;
        if (e.sure && e.temporary && i < 2) { await new Promise((r) => setTimeout(r, Math.min(10, e.retryAfter || 2) * 1000)); continue; }
        if (keep && e.temporary && !app.closed && get(b.shop_id)) db.run("INSERT INTO bot_out(shop_id,chat,text,question,kind,attempts,next_at,created_at) VALUES(?,?,?,'','answer',1,?,?)", b.shop_id, chat, text, app.now() + MINUTE, app.now());
        return null;
      }
    }
  };
  // One connection of the same bot at a time, so two shops can't both get it.
  const turns = new Map();
  const oneByOne = (key, fn) => { const p = (turns.get(key) || Promise.resolve()).catch(() => {}).then(fn); turns.set(key, p); p.catch(() => {}).finally(() => { if (turns.get(key) === p) turns.delete(key); }); return p; };
  const moves = new Map();
  const get = (shopId) => db.get('SELECT * FROM bots WHERE shop_id=?', shopId);
  // What the owner reads in Telegram is in the language of their pages. Customers get the shop's language.
  const langOf = (shopId) => db.get('SELECT a.lang FROM shops s JOIN accounts a ON a.id=s.account_id WHERE s.id=?', shopId)?.lang;
  const urlOf = (shop) => `${config.baseUrl}/tg/${shop.key}`;

  const asking = botOrders(app, { say, call: (b, method, body) => app.telegram.call(tokenOf(b), method, body) });
  // Many people keep their phone in English and write Amharic. What they wrote last counts for more than the phone.
  const langIn = (shop, chat, isOwner, from) => (shop.language !== 'auto' ? pickLang(shop.language) : pickLang(db.get('SELECT language FROM chats WHERE token_hash=?', sha256(`tg:${shop.id}:${chat}:${isOwner ? 'try' : ''}`))?.language, from?.language_code));
  // One chat for each person. The owner's own tries are kept apart from customers' questions.
  const chatRow = (shop, chat, isOwner) => {
    const key = sha256(`tg:${shop.id}:${chat}:${isOwner ? 'try' : ''}`), now = app.now(), find = () => db.get('SELECT * FROM chats WHERE token_hash=?', key), old = find();
    if (old) return old;
    db.run('INSERT INTO chats(shop_id,token_hash,tg_chat,is_test,created_at,last_at) VALUES(?,?,?,?,?,?)', shop.id, key, chat, isOwner ? 1 : 0, now, now);
    if (!isOwner && !shop.live_at) app.numbers.live(shop);
    return find();
  };

  // A question that was cut off and is taken up again counts once. When its answer was saved, that one is sent. Otherwise it is asked as if for the first time.
  const cutOff = async (b, row, chat, text, since) => {
    const mine = since && db.get("SELECT id FROM messages WHERE chat_id=? AND role='visitor' AND body=? AND created_at>=? ORDER BY id LIMIT 1", row.id, text, since); if (!mine) return false;
    const said = db.get("SELECT role, body FROM messages WHERE chat_id=? AND id>? ORDER BY id LIMIT 1", row.id, mine.id);
    if (said?.role === 'bot') { await say(b, chat, said.body, { keep: true }); return true; }
    db.run('DELETE FROM messages WHERE id=?', mine.id); return false;
  };

  // The owner's own Telegram, and up to three people who help: they get the same questions and requests.
  const helpers = (shopId) => db.all('SELECT * FROM bot_helpers WHERE shop_id=? ORDER BY since, chat', shopId);
  const isStaff = (b, chat) => !!b && (b.owner_chat === chat || !!db.get('SELECT 1 FROM bot_helpers WHERE shop_id=? AND chat=?', b.shop_id, chat));
  const staff = (b) => [b.owner_chat, ...helpers(b.shop_id).map((h) => h.chat)].filter(Boolean);

  // The words for ordering, below the message that something is back.
  const shopButtons = (x) => { const keys = asking.buttons(db.get('SELECT * FROM shops WHERE id=?', x.shop_id), LANGS.includes(x.question) ? x.question : 'en'); return keys.length ? { reply_markup: { keyboard: keys, resize_keyboard: true, one_time_keyboard: true } } : {}; };
  // Whether a reply belongs to one of the messages with a question.
  const about = (shopId, m) => !!db.get('SELECT 1 FROM bot_notes WHERE shop_id=? AND message_id=?', shopId, m.reply_to_message.message_id);
  const shopkeeper = botShop(app, { say: (...a) => say(...a), call: (b, method, body) => app.telegram.call(tokenOf(b), method, body), isStaff, get, questionTo: (b, chat, id) => self.noteTo(b.shop_id, chat, id), orderTo: (id, chat, paid = false, messageId = 0) => self.orderNote(id, messageId, false, chat, { paid }) });
  const self = {
    get,
    helpers,
    // Who may change prices, what is sold out and the closed days from Telegram.
    mayRun: (shopId, chat) => shopkeeper.may(shopId, chat),
    allow: (shopId, chat, on) => shopkeeper.allow(shopId, chat, on),
    changes: (shopId) => shopkeeper.changes(shopId),
    // A link that lets one helper in. Asking again makes the last one useless.
    helperLink(shopId) {
      if (helpers(shopId).length >= MOST_HELPERS) return '';
      db.run('UPDATE bots SET helper_code=? WHERE shop_id=?', randomToken(12), shopId);
      const b = get(shopId); return b ? `https://t.me/${b.username}?start=helper_${b.helper_code}` : '';
    },
    dropHelper(shopId, chat) { shopkeeper.drop(shopId, chat); return db.run('DELETE FROM bot_helpers WHERE shop_id=? AND chat=?', shopId, chat).changes > 0; },
    link: (b, owner = false) => `https://t.me/${b.username}${owner ? `?start=owner_${b.link_code}` : ''}`,
    idle: () => Promise.all([...working]),

    connect: (shop, token) => oneByOne(token.split(':')[0], () => self.join(shop, token)),
    async join(shop, token) {
      const me = await app.telegram.me(token), other = db.get('SELECT shop_id FROM bots WHERE bot_id=?', String(me.id));
      if (!me.username) throw new TelegramError(T('Telegram did not say what this bot is called. Please try again.'));
      if (other && other.shop_id !== shop.id) throw new TelegramError(T('This bot already answers for another shop. Make a new bot for this one.'));
      const secret = randomToken(24), old = get(shop.id), url = urlOf(shop);
      await app.telegram.listen(token, url, secret, old?.bot_id !== String(me.id));
      if (old && old.bot_id !== String(me.id)) await app.telegram.stopListening(tokenOf(old)).catch(() => {});
      const keep = old?.bot_id === String(me.id);
      db.tx(() => {
        if (!keep) { db.run('DELETE FROM bots WHERE shop_id=?', shop.id); app.waits.noBot(shop.id); }
        db.run(`INSERT INTO bots(shop_id,bot_id,username,token_enc,secret_hash,hook_url,link_code,created_at) VALUES(?,?,?,?,?,?,?,?)
          ON CONFLICT(shop_id) DO UPDATE SET username=excluded.username, token_enc=excluded.token_enc, secret_hash=excluded.secret_hash, hook_url=excluded.hook_url, problem=NULL`,
        shop.id, String(me.id), me.username, encrypt(config.secret, token), sha256(secret), url, randomToken(12), app.now());
      });
      return get(shop.id);
    },
    async disconnect(shop) {
      const b = get(shop.id);
      if (!b) return;
      db.run('DELETE FROM bots WHERE shop_id=?', shop.id); app.waits.noBot(shop.id);
      await app.telegram.stopListening(tokenOf(b)).catch(() => {});
    },
    forgetOwner: (shopId) => db.run('UPDATE bots SET owner_chat=NULL, owner_name=NULL, may_chat=NULL, link_code=? WHERE shop_id=?', randomToken(12), shopId),

    // Telegram gets its answer at once. The work happens afterwards, because an answer can take longer than Telegram waits.
    receive(key, secret, body) {
      const shop = db.get('SELECT * FROM shops WHERE key=?', key), b = shop && get(shop.id);
      if (!b || !safeEqual(sha256(String(secret || '')), b.secret_hash)) throw new HttpError(403, 'Not allowed');
      let u;
      try { u = JSON.parse(body.toString('utf8')); } catch { throw new HttpError(400, 'Invalid message'); }
      if (!Number.isInteger(u?.update_id)) return;
      // Telegram brings it again in a moment, when the app is back.
      if (app.closing) throw new HttpError(503, 'Starting again');
      const m = u.message, q = u.callback_query;
      if ((m?.chat?.id ?? q?.message?.chat?.id) === undefined || (m && m.chat.type !== 'private') || (q && ![undefined, 'private'].includes(q.message.chat.type))) return;
      // It is written down first, and wiped once it is answered. So a restart in between loses nothing.
      if (db.run('INSERT OR IGNORE INTO bot_seen(shop_id,update_id,at,body) VALUES(?,?,?,?)', shop.id, u.update_id, app.now(), JSON.stringify(m ? { message: m } : { callback_query: q })).changes) self.handle(shop.id, u.update_id, u);
    },
    handle(shopId, updateId, { message: m, callback_query: q }, since = 0) {
      const key = `${shopId}:${updateId}`; if (doing.has(key)) return; doing.add(key);
      inOrder(`${shopId}:${m?.chat.id ?? q.message.chat.id}`, async () => {
        if (app.closing) return;
        let done = false, full = false;
        // A message that breaks something is wiped too, so it is not tried for ever. One that was cut off by a stop is kept, and so is one that found no
        // room on the disk: Telegram has its answer and doesn't bring it again.
        try { await withLang(langOf(shopId), () => (q ? self.pressed(shopId, q) : self.message(shopId, m, since))); done = true; } catch (e) { full = noRoom(e); throw e; } finally { if (!app.closed && !full && (done || !app.closing)) db.run('UPDATE bot_seen SET body=NULL WHERE shop_id=? AND update_id=?', shopId, updateId); }
      }).finally(() => doing.delete(key));
    },
    // Picks up what was waiting when the app stopped, and once a minute what found no room on the disk.
    resume() {
      for (const x of db.all('SELECT * FROM bot_seen WHERE body IS NOT NULL AND at>? ORDER BY at, update_id', app.now() - 12 * HOUR)) self.handle(x.shop_id, x.update_id, JSON.parse(x.body), x.at);
      self.send();
    },

    async message(shopId, m, since = 0) {
      const shop = db.get('SELECT * FROM shops WHERE id=?', shopId), b = get(shopId);
      if (!shop || !b) return;
      const chat = String(m.chat.id), isOwner = isStaff(b, chat), lang = langIn(shop, chat, isOwner, m.from), C = STRINGS[lang];
      const text = typeof m.text === 'string' ? m.text.normalize('NFC').replace(/[\u0000-\u001f\u007f\u202a-\u202e\u2066-\u2069]+/g, ' ').trim() : '';
      if (!app.limiter.ok(`tg-any:${shopId}:${chat}`, 30, MINUTE)) return;
      // Danger goes before everything else, also in the middle of an order, below a photo, and in a long message.
      const said = text || (typeof m.caption === 'string' ? m.caption.normalize('NFC') : ''), danger = said && !(isOwner && m.reply_to_message) && inDanger(said);
      if (danger && (isPaused(db, shop) || !shop.chat_on || [...said].length > 500)) { await say(b, chat, danger.alone); return; }
      if (isPaused(db, shop)) { await say(b, chat, C.off); return; }
      if (danger) { if (await cutOff(b, chatRow(shop, chat, isOwner), chat, said, since)) return; const r = await ask(app, shop, chatRow(shop, chat, isOwner), said, lang); await say(b, chat, r.text, { keep: true }); return; }
      const link = /^\/start owner_([\w-]{8,40})$/.exec(text);
      if (link) {
        if (!safeEqual(link[1], b.link_code)) { await say(b, chat, T('This link was already used or is out of date. Open the Telegram page of your shop and use the newest one.')); return; }
        // The code works once, so a link that leaks later is worth nothing.
        db.run('DELETE FROM bot_helpers WHERE shop_id=? AND chat=?', shopId, chat);
        db.run('UPDATE bots SET owner_chat=?, owner_name=?, may_chat=?, link_code=? WHERE shop_id=?', chat, nameIn(m), chat, randomToken(12), shopId);
        await say(b, chat, `${T`You are connected to ${shop.name}.`}\n\n${T("When a customer asks something the chat can't answer, you get it here. Reply to that message, and your answer goes to the customer.")}\n\n${T('To answer requests, change a price, mark something as sold out or close for today, write /shop.')}\n\n${T('You can also ask me anything a customer would ask, to try it out.')}`);
        return;
      }
      const help = /^\/start helper_([\w-]{8,40})$/.exec(text);
      if (help) {
        const name = nameIn(m);
        const ok = b.owner_chat !== chat && b.helper_code && safeEqual(help[1], b.helper_code) && db.tx(() => {
          if (helpers(shopId).length >= MOST_HELPERS && !isStaff(b, chat)) return false;
          db.run("UPDATE bots SET helper_code='' WHERE shop_id=?", shopId);
          db.run('INSERT INTO bot_helpers(shop_id,chat,name,since) VALUES(?,?,?,?) ON CONFLICT(shop_id,chat) DO UPDATE SET name=excluded.name', shopId, chat, name, app.now());
          return true;
        });
        if (!ok) { await say(b, chat, b.owner_chat === chat ? T('You get the questions already. This link is for somebody who helps you.') : T('This link was already used or is out of date. Ask the owner of the shop for a new one.')); return; }
        await say(b, chat, `${T`You now help ${shop.name}.`}\n\n${T("When a customer asks something the chat can't answer, you get it here. Reply to that message, and your answer goes to the customer.")}\n\n${T('New requests from customers come here too, with buttons to answer them. To see what waits, write /shop. To stop, write /stop.')}`);
        const mine = b.owner_chat && b.owner_chat !== chat; if (mine) await say(b, b.owner_chat, T`${name || T('Somebody')} now gets your questions and requests in Telegram too. If you did not want that, remove them on the Telegram page of your shop.`);
        return;
      }
      if (/^\/stop\b/.test(text) && b.owner_chat !== chat && self.dropHelper(shopId, chat)) { await say(b, chat, T`You no longer get the questions and requests of ${shop.name}.`); return; }
      if (isOwner && !(m.reply_to_message && about(shopId, m)) && await shopkeeper.message(b, shop, m, text)) return;
      if (isOwner && m.reply_to_message) { await self.ownerReply(shop, b, m, text); return; }
      if (!shop.chat_on) { await say(b, chat, C.off); return; }
      // The link beside something that is sold out, on the shop's page or in its chat box.
      const back = /^\/start back_(\d{1,15})$/.exec(text); if (back) { await asking.wait(b, shop, chatRow(shop, chat, isOwner), Number(back[1]), lang); return; }
      const tongue = shop.language === 'auto' && shop.timezone === 'Africa/Addis_Ababa' && ['am', 'om'].find((l) => STRINGS[l].name === text);
      if (tongue) db.run('UPDATE chats SET language=? WHERE id=?', tongue, chatRow(shop, chat, isOwner).id);
      // Whoever starts again begins with nothing half done.
      if (/^\/start\b/.test(text)) db.run('DELETE FROM carts WHERE chat_id IN (SELECT id FROM chats WHERE shop_id=? AND tg_chat=?)', shopId, chat);
      if (tongue || /^\/(start|help)\b/.test(text)) {
        const l = tongue || lang, S = STRINGS[l], tips = [...(isOwner ? [[{ text: T('Run my shop') }]] : []), ...asking.buttons(shop, l), ...JSON.parse(shop.suggestions).map((x) => [{ text: x }])];
        // Many phones in Ethiopia are in English, whatever their owner speaks.
        if (!tongue && shop.language === 'auto' && shop.timezone === 'Africa/Addis_Ababa' && !['am', 'om'].includes(l)) tips.push([{ text: STRINGS.am.name }, { text: STRINGS.om.name }]);
        await say(b, chat, `${shop.name}\n\n${shop.welcome || S.welcome}\n\n${S.ai}`, tips.length ? { reply_markup: { keyboard: tips, resize_keyboard: true, one_time_keyboard: true } } : {});
        return;
      }
      if ((wantsOrder(text) || wantsTell(text) || isStop(text) || db.get('SELECT 1 FROM carts k JOIN chats c ON c.id=k.chat_id WHERE c.shop_id=? AND c.tg_chat=?', shopId, chat)) && (await asking.message(b, shop, chatRow(shop, chat, isOwner), m, text, lang))) return;
      // A picture of the payment helps nobody, because nobody sees it here.
      if (!text && (m.photo || m.document)) { const o = app.orders.toPay(chatRow(shop, chat, isOwner)); if (o) { await say(b, chat, `${pw(lang).noPhoto}\n${app.getpaid.link(o)}`); return; } }
      if (text && await asking.paid(b, shop, chatRow(shop, chat, isOwner), text, lang)) return;
      if (!text || text.startsWith('/')) { await say(b, chat, !text && (m.voice || m.audio || m.video_note) ? pw(lang).onlyText : C.placeholder); return; }
      if ([...text].length > 500) { await say(b, chat, C.long); return; }
      if (!app.limiter.ok(`tg:${shopId}:${chat}`, 12, MINUTE) || !app.limiter.ok(`tg-hour:${shopId}:${chat}`, 80, HOUR) || !app.limiter.ok(`shop:${shopId}`, 240, MINUTE)) { await say(b, chat, C.slow); return; }
      app.telegram.call(tokenOf(b), 'sendChatAction', { chat_id: chat, action: 'typing' }).catch(() => {});
      const row = chatRow(shop, chat, isOwner); if (await cutOff(b, row, chat, text, since)) return;
      const r = await ask(app, shop, row, text, lang), gone = app.waits.inAnswer(shop, r);
      await say(b, chat, r.text + (isOwner && r.status === 'passed' ? `\n\n(${T('Only you see this.')} ${plainWhy(r.reason, r.why) || `${T(REASONS[r.reason])}${dot()}`} ${T("A customer's question would now come to you.")})` : ''), { keep: true, ...(gone.length ? { reply_markup: { inline_keyboard: gone.map((k) => [{ text: gone.length > 1 ? `${ow(r.lang).tellMe}: ${k.name}`.slice(0, 60) : ow(r.lang).tellMe, callback_data: `c:wait:${k.id}` }]) } } : {}) });
    },

    async ownerReply(shop, b, m, text) {
      const chat = String(m.chat.id), n = db.get('SELECT q.* FROM bot_notes n JOIN questions q ON q.id=n.question_id WHERE n.shop_id=? AND n.message_id=? AND q.shop_id=?', shop.id, m.reply_to_message.message_id, shop.id);
      if (!n) { await say(b, chat, T('I can only pass on a reply to one of my question messages.')); return; }
      if (!text) { await say(b, chat, T('Please reply with text. I can\'t pass on pictures or voice messages yet.')); return; }
      if (n.status !== 'open') { await say(b, chat, T('That question was already answered or removed.')); return; }
      const account = db.get('SELECT * FROM accounts WHERE id=?', shop.account_id), full = (typeof m.text === 'string' ? m.text : text).replace(/[\u0000-\u0009\u000b-\u001f\u007f]/g, ' ').trim();
      if (full.length > REPLY_MAX) { await say(b, chat, T`That answer is ${full.length - REPLY_MAX} characters too long, so it was not sent. Please reply again with a shorter one. The most is 1,500.`); return; }
      const { held } = replyToQuestion(app, shop, account, n, full, { topic: '', learn: false });
      await say(b, chat, [T('Sent.'), held && T("Some emails did not go out, because today's limit is reached."), n.reason === 'wrong' ? T('If the chat gave a wrong answer, please fix the fact too.') : b.owner_chat === chat && T('Should I remember this answer for next time?')].filter(Boolean).join(' '), n.reason === 'wrong' || b.owner_chat !== chat ? {} : { reply_markup: { inline_keyboard: [[{ text: T('Yes, save it as a fact'), callback_data: `learn:${n.id}` }, { text: T('No'), callback_data: 'no' }]] } });
    },

    async pressed(shopId, q) {
      const shop = db.get('SELECT * FROM shops WHERE id=?', shopId), b = get(shopId);
      if (!shop || !b) return;
      const chat = String(q.message.chat.id), done = (text, keys) => app.telegram.call(tokenOf(b), 'editMessageText', { chat_id: chat, message_id: q.message.message_id, text, ...(keys ? { reply_markup: { inline_keyboard: keys } } : {}) }).catch(() => {});
      app.telegram.call(tokenOf(b), 'answerCallbackQuery', { callback_query_id: q.id }).catch(() => {});
      if (isPaused(db, shop)) return;
      if (String(q.data || '').startsWith('c:')) {
        if (!app.limiter.ok(`tg-press:${shopId}:${chat}`, 90, MINUTE)) return;
        // Who ordered something and helps the shop since then still reaches their own request.
        const about = /^c:(?:back|ask):(\d{1,15})$/.exec(q.data)?.[1], mine = about && db.get('SELECT c.* FROM orders o JOIN chats c ON c.id=o.chat_id WHERE o.id=? AND o.shop_id=? AND c.tg_chat=?', Number(about), shopId, chat);
        await asking.pressed(b, shop, mine || chatRow(shop, chat, isStaff(b, chat)), q, langIn(shop, chat, isStaff(b, chat), q.from));
        return;
      }
      // A press counts only in the private chat of whoever pressed it.
      if (String(q.from?.id) !== chat) return;
      if (String(q.data || '').startsWith('s:')) { await shopkeeper.pressed(b, shop, q); return; }
      if (!isStaff(b, chat)) return;
      const [, to, orderId] = /^o:([xcdypqnkmb]):(\d{1,15})$/.exec(q.data || '') || [];
      if (to) {
        // Each button belongs to the state that the message showed. An older one changes nothing, and the message shows how it stands now.
        const o = app.orders.get(shopId, Number(orderId)), [from, want] = { c: ['new', 'confirmed'], x: ['new', 'cancelled'], d: ['confirmed', 'done'], y: ['confirmed', 'cancelled'], p: [], q: ['confirmed', 'cancelled'], n: [], k: [], m: [], b: [] }[to];
        if (!o) { await done(T('That request is no longer here.')); return; }
        // The customer hears of it at once, so with money in it one tap by mistake is not enough.
        if (to === 'y' && (o.paid_at || o.ref) && o.status === 'confirmed') { await self.orderNote(o.id, q.message.message_id, true, chat); return; }
        if (to === 'p') app.orders.setPaid(shop, o, true); else if (to === 'k') app.orders.keep(shop, o); else if (to === 'm') app.orders.miss(shop, o); else if (to === 'b') app.orders.giveBack(shop, o); else if (o.status === from) app.orders.setStatus(shop, o, want);
        // Only what this press really changed can be taken back with the button below it.
        const now = app.orders.get(shopId, o.id), did = { q: 'y', x: 'x' }[to] || to, changed = now && stateOf(now) !== stateOf(o);
        await self.orderNote(o.id, q.message.message_id, false, chat);
        if (changed) { const said = shopkeeper.pressedSay(now, did); await say(b, chat, said, { reply_markup: { inline_keyboard: [shopkeeper.undoKey(shopId, chat, 'order', { id: o.id, number: o.number, did, said, note: q.message.message_id, was: { status: o.status, wish_at: o.wish_at }, now: stateOf(now) })] } }); }
        return;
      }
      // What becomes a fact is for the owner to say.
      if (b.owner_chat !== chat) { await done(T('Sent.')); return; }
      const id = /^learn:(\d{1,15})$/.exec(q.data || '')?.[1];
      if (!id) { await done(T('Sent.')); return; }
      const x = db.get("SELECT * FROM questions WHERE id=? AND shop_id=? AND status='answered'", Number(id), shopId);
      if (!x) { await done(T('Sent. That question is no longer here, so nothing was saved.')); return; }
      await app.inTurn(shop.id, async () => {
      const facts = [...db.all('SELECT id, topic, body FROM facts WHERE shop_id=?', shop.id), { id: 1e9, topic: asked(x.body.slice(0, 120)), body: x.reply }];
      if (!(await Promise.resolve(app.ai.fits ? app.ai.fits({ shop, facts }) : true).catch(() => true))) { await done(T('Sent. The AI can\'t read more facts in one go, so it was not saved. Shorten or delete a few first.')); return; }
      const before = db.get('SELECT coalesce(max(id),0) n FROM facts').n, no = self.learn(shop, x), f = !no && db.get('SELECT id, topic, body FROM facts WHERE shop_id=? AND id>? AND body=?', shop.id, before, x.reply);
      await done(no || T('Sent, and saved as a fact. I can answer this next time.'), f ? [shopkeeper.undoKey(shopId, chat, 'learn', { fact: f.id, topic: f.topic, body: f.body, said: T('Sent, and saved as a fact. I can answer this next time.') })] : undefined);
      });
    },
    // Saves an answered question as a fact. Returns the problem, or ''.
    learn(shop, x) {
      const p = entitlement(db.get('SELECT * FROM accounts WHERE id=?', shop.account_id), app.now()), topic = asked(x.body.slice(0, 120)), s = db.get('SELECT count(*) n, coalesce(sum(length(topic)+length(body)),0) c FROM facts WHERE shop_id=?', shop.id);
      if (db.get('SELECT 1 FROM facts WHERE shop_id=? AND topic=? AND body=?', shop.id, topic, x.reply)) return '';
      if (s.n + 1 > p.facts || s.c + topic.length + x.reply.length > p.factChars) return T('Sent. Your facts are full, so it was not saved. Shorten or delete a few first.');
      addFact(db, shop, topic, x.reply, app.now());
      return '';
    },

    // A new question goes to the owner's Telegram as well.
    notify(shopId, questionId) {
      app.push.soon(shopId);
      const b = get(shopId);
      if (!b || !staff(b).length || app.closing || !app.limiter.ok(`tg-note:${shopId}`, 40, HOUR)) return;
      for (const to of staff(b)) inOrder(`${shopId}:${to}`, () => withLang(langOf(shopId), () => self.noteTo(shopId, to, questionId)));
    },
    // One question in the Telegram of one person.
    async noteTo(shopId, to, questionId) {
        const b = get(shopId), q = db.get("SELECT * FROM questions WHERE id=? AND status='open'", questionId);
        if (!q || !isStaff(get(shopId), to)) return;
        const sent = await say(b, to, `${T('New question:')}\n\n${q.body}\n\n${T(REASONS[q.reason] || q.reason)}${dot()}${q.wrong_answer ? ` ${T`The chat said: "${q.wrong_answer.slice(0, 600)}"`}` : ''}\n\n${T('Reply to this message to answer.')}`, { reply_markup: { force_reply: true, input_field_placeholder: T('Your answer') } });
        if (sent && db.get('SELECT 1 FROM questions WHERE id=?', questionId) && get(shopId)) db.run('INSERT OR REPLACE INTO bot_notes(shop_id,message_id,question_id) VALUES(?,?,?)', shopId, sent.message_id, questionId);
    },
    // A request in the owner's Telegram, with buttons to answer it. The same message changes when its state does.
    // For a press, `chat` is where it was pressed.
    // `paid`: asked for among what is unpaid, so the button for it stands there in any case.
    orderNote(id, messageId = 0, sure = false, chat = '', { paid = false } = {}) {
      const o = db.get('SELECT * FROM orders WHERE id=?', id), b = o && get(o.shop_id), shop = o && db.get('SELECT * FROM shops WHERE id=?', o.shop_id);
      if (!b || !staff(b).length || app.closing || (!messageId && !chat && !app.limiter.ok(`tg-order:${o.shop_id}`, 200, HOUR))) return null;
      const work = (to) => withLang(langOf(o.shop_id), async () => {
        // Whoever helps can't open the app, so only the owner gets the links into it.
        const boss = to === b.owner_chat;
        const press = (text, to) => ({ text, callback_data: `o:${to}:${o.id}` });
        const keys = sure ? [[press(T('Cancel it'), 'q'), press(T('No'), 'n')]] : o.status === 'new' ? [[press(T('Confirm'), 'c'), press(T("I can't"), 'x')]] : o.status === 'confirmed' ? [...(o.pay && !o.paid_at ? [[press(T('It is paid'), 'p')]] : []), ...(o.wish_at ? [[press(T('Cancel it'), 'y'), press(T('Keep it'), 'k')]] : app.orders.canMiss(shop, o) ? [[press(T('It is done'), 'd'), press(T('Did not come'), 'm')], [press(T('Cancel it'), 'y')]] : [[press(T('It is done'), 'd'), press(T('Cancel it'), 'y')]])] : app.orders.owesBack(o) ? [[press(T('Money given back'), 'b')]] : o.status === 'done' && o.pay && !o.paid_at ? [[press(T('It is paid'), 'p')]] : [];
        if (paid && !o.paid_at && !keys.flat().some((k) => k.callback_data === `o:p:${o.id}`)) keys.unshift([press(T('It is paid'), 'p')]);
        const money = app.orders.owesBack(o) && !o.missed_at ? (o.paid_at ? T('This request was paid, and then cancelled. Did you give the money back?') : T('Look in your own account. If the money came, give it back.')) : '';
        const text = sure ? `${T`Request ${o.number}`}: ${T('Cancel this request? The customer is told at once.')}\n\n${app.orders.forOwner(o)}` : o.by_customer ? `${T`The customer took back request ${o.number}.`}${money && ` ${money}`}` : o.wish_at && o.status === 'confirmed' ? `${T`The customer asks to cancel request ${o.number}. It still counts until you answer.`}\n\n${app.orders.forOwner(o)}` : o.missed_at ? `${T('Did not come')}${dot()} ${T('The customer was told nothing.')}\n\n${app.orders.forOwner(o)}` : o.back_at ? `${T('Money given back')}${dot()}\n\n${app.orders.forOwner(o)}` : o.ref && !o.paid_at && !messageId ? `${T`The customer says that request ${o.number} is paid. Look for the number in your own account first.`}\n\n${app.orders.forOwner(o)}` : `${o.status === 'new' ? T('New request. The customer waits for your answer.') : o.auto && o.status === 'confirmed' && !messageId && !chat ? T('New booking. It is confirmed already, as you set it.') : `${T(STATUS[o.status])}${dot()} ${!o.chat_id ? T(ALONE) : ['confirmed', 'cancelled'].includes(o.status) && o.phone && !db.get('SELECT tg_chat t FROM chats WHERE id=?', o.chat_id)?.t ? boss ? `${T('The customer reads it in the chat box when they open it again. Here you can send it by SMS too:')} ${config.baseUrl}/app/s/${o.shop_id}/requests?show=${o.status === 'confirmed' ? 'confirmed' : 'finished'}#r${o.id}` : T('The customer reads it in the chat box when they open it again.') : T('The customer was told.')}`}${money && ` ${money}`}${boss && o.status === 'confirmed' && !o.pay && !o.paid_at && anyWay(app.getpaid.ways(o.shop_id)) ? `\n\n${T('They don\'t know yet what to pay. Write the amount here, and they read how to pay you:')}\n${config.baseUrl}/app/s/${o.shop_id}/requests?show=confirmed#r${o.id}` : ''}\n\n${app.orders.forOwner(o)}`;
        if (!messageId) return isStaff(get(o.shop_id), to) ? say(b, to, text, o.by_customer && !keys.length ? {} : { reply_markup: { inline_keyboard: keys } }) : null;
        return app.telegram.call(tokenOf(b), 'editMessageText', { chat_id: to, message_id: messageId, text: text.slice(0, 4000), reply_markup: { inline_keyboard: keys } }).catch(() => {});
      });
      return messageId || chat ? work(chat || b.owner_chat) : Promise.all(staff(b).map((to) => inOrder(`${o.shop_id}:${to}`, () => work(to))));
    },
    toCustomer: (shopId, chat, text, lang, question = '') => self.queue(shopId, chat, `${STRINGS[LANGS.includes(lang) ? lang : 'en'].reply}:\n${text}`, 'reply', question),
    // Puts a message for a customer in the line, so that it still goes out after a restart.
    queue(shopId, chat, text, kind, question = '') {
      db.run('INSERT INTO bot_out(shop_id,chat,text,question,kind,next_at,created_at) VALUES(?,?,?,?,?,?,?)', shopId, chat, text, question, kind, app.now(), app.now());
      setImmediate(() => { if (!app.closing) self.send(); });
    },
    // Sends what is waiting. Different shops don't wait for each other, and the owner hears about a reply that can't be delivered.
    send() {
      if (app.held()) return Promise.resolve();
      if (self.sending) { self.more = true; return self.sending; }
      const p = (self.sending = (async () => {
        do {
          self.more = false;
          const shops = new Map();
          for (const x of db.all('SELECT o.*, s.name shop_name, a.email, a.lang FROM bot_out o JOIN shops s ON s.id=o.shop_id JOIN accounts a ON a.id=s.account_id WHERE o.next_at<=? ORDER BY o.id LIMIT 100', app.now())) shops.set(x.shop_id, [...(shops.get(x.shop_id) || []), x]);
          await Promise.all([...shops.values()].map(async (rows) => { for (const x of rows) if (app.closing || !(await self.deliver(x))) return; }));
        } while (self.more && !app.closing);
      })().catch((e) => { if (!app.closed) app.log('bot_failed', { error: String(e.message || e).slice(0, 200) }); }).finally(() => { self.sending = null; working.delete(p); }));
      working.add(p);
      return p;
    },
    // Returns false when Telegram has a problem, so the rest of this shop's messages wait too.
    deliver: (x) => withLang(x.lang, () => self.bring(x)),
    async bring(x) {
      const b = get(x.shop_id);
      let why = T('The bot is no longer connected.'), maybe = false;
      // It went out, and only the note of it found no room on the disk. Without this it would go out again every few seconds.
      if (went.has(x.id)) { db.run('DELETE FROM bot_out WHERE id=?', x.id); went.delete(x.id); return true; }
      if (b) try { await sendOne(b, x.chat, x.text, x.kind === 'order' ? app.orders.button(x.question) : x.kind === 'back' ? shopButtons(x) : {}); why = ''; went.add(x.id); } catch (e) {
        if (app.closed) return false;
        if (!(e instanceof TelegramError)) throw e;
        // Without a clear answer it may have arrived, so it is tried once more and not again and again. Of a reply or a request that may be lost, the owner
        // hears by email. Nobody hears of the others, so they are tried for about an hour and a half: somebody would wait for them for nothing.
        // A blocked bot stays blocked.
        const wait = (e.temporary && (e.sure || x.attempts < (['reply', 'order'].includes(x.kind) ? 1 : 4))) || dead(e) ? WAITS[x.attempts] : 0;
        if (wait) { db.run('UPDATE bot_out SET attempts=attempts+1, next_at=? WHERE id=?', app.now() + Math.max(wait, e.retryAfter * 1000), x.id); return false; }
        maybe = !e.sure;
        why = maybe ? T('Telegram did not say whether it arrived, so it may be there or not.') : e.code === 403 ? T('This person has blocked your bot, or deleted their Telegram.') : dead(e) ? T('The token of your bot no longer works. Connect the bot again on the Telegram page.') : e.temporary ? T('Telegram could not be reached for a day.') : T('Telegram does not let your bot write to this person. They may not have started the bot you use now.');
      }
      if (app.closed) return false;
      db.run('DELETE FROM bot_out WHERE id=?', x.id); went.delete(x.id);
      if (why && x.kind === 'order') app.mail({ to: x.email, subject: T`${x.shop_name}: a message about a request did not arrive`, body: `${T`Your customer did not get this message in Telegram: "${x.text.split('\n\n')[0]}"`} ${why}\n\n${T('Please call them. You find the number here:')}\n${config.baseUrl}/app/s/${x.shop_id}/requests` });
      if (why && x.kind === 'reply') app.mail({ to: x.email, subject: T`${x.shop_name}: a reply may not have arrived`, body: `${maybe ? T('Your reply to a customer in Telegram may not have arrived.') : T('Your reply to a customer in Telegram could not be delivered.')} ${why}\n\n${T('They asked:')}\n${x.question.slice(0, 300)}\n\n${T('Your reply:')}\n${x.text.split('\n').slice(1).join('\n')}` });
      return true;
    },
    // After the app moves to a new web address, each bot is pointed at it again.
    async check() {
      if (app.held()) return;
      if (!config.baseUrl.startsWith('https://')) return;
      for (const x of db.all('SELECT b.*, s.key FROM bots b JOIN shops s ON s.id=b.shop_id WHERE b.hook_url NOT LIKE ? AND b.problem IS NULL LIMIT 50', `${config.baseUrl.replace(/[%_]/g, '')}/%`)) {
        // A new address can take a while before Telegram finds it, so this is tried again, with longer and longer pauses.
        const m = moves.get(x.shop_id) || { n: 0, at: 0 };
        if (app.now() < m.at) continue;
        const secret = randomToken(24), url = `${config.baseUrl}/tg/${x.key}`;
        try {
          await app.telegram.listen(tokenOf(x), url, secret, false);
          db.run('UPDATE bots SET hook_url=?, secret_hash=? WHERE shop_id=?', url, sha256(secret), x.shop_id);
          moves.delete(x.shop_id);
        } catch (e) {
          if (dead(e)) db.run('UPDATE bots SET problem=? WHERE shop_id=?', BAD_TOKEN, x.shop_id);
          else { moves.set(x.shop_id, { n: m.n + 1, at: app.now() + Math.min(6 * HOUR, MINUTE * 2 ** m.n) }); app.log('bot_move_failed', { shop: x.shop_id, error: e.message }); }
        }
      }
    },
  };
  return self;
}
