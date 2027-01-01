// The addresses the chat box calls from a shop's website. They are open to the web, so each one is checked and limited.
import { HttpError, json, readBody } from './http.js';
import { randomToken, sha256 } from './crypto.js';
import { ask, inDanger, isDemo, isPaused, passToOwner } from './answer.js';
import { STRINGS, pickLang, guessLang } from './lang.js';
import { dayKey, entitlement } from './plans.js';
import { validEmail } from './auth.js';
import { ow } from './order-words.js';
import { localDay, localTime } from './orders.js';
import { pw } from './pay-words.js';
import { bw } from './book-words.js';

const MINUTE = 60000, HOUR = 60 * MINUTE;
const hostOf = (origin) => { try { const u = new URL(origin); return /^https?:$/.test(u.protocol) ? u.hostname.toLowerCase() : ''; } catch { return ''; } };
function originAllowed(app, shop, origin) {
  if (!origin) return false;
  if (origin === new URL(app.config.baseUrl).origin) return true;
  const host = hostOf(origin);
  if (!host) return false;
  if (!app.config.production && (host === 'localhost' || host === '127.0.0.1')) return true;
  return JSON.parse(shop.domains).some((d) => host === d || host === `www.${d}`);
}
const light = (hex) => {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
export const apart = (a, b) => { const [x, y] = [light(a), light(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
// White or dark letters, whichever is easier to read on the shop's color. In the middle, only pure black reaches 4.5 to 1.
export const inkFor = (hex) => (apart(hex, '#ffffff') >= 4.5 ? '#ffffff' : apart(hex, '#12151c') >= 4.5 ? '#12151c' : '#000000');
// An edge for a color that can hardly be told from the light or the dark background.
export const rimFor = (hex) => [apart(hex, '#ffffff') < 3 ? '#897c6c' : 'transparent', apart(hex, '#1c1712') < 3 ? '#8f8171' : 'transparent'];

export function widgetRoutes(app, router) {
  const { db, limiter } = app;
  const open = (ctx) => {
    const shop = db.get('SELECT * FROM shops WHERE key=?', ctx.params.key);
    if (!shop) throw new HttpError(404, 'This chat does not exist.');
    const origin = ctx.req.headers.origin;
    // A page on our own site sends no Origin header with a GET.
    // Older phones send neither, and this address holds nothing secret, so a GET without an Origin is fine.
    const ours = !origin && ctx.method === 'GET';
    if (!ours && !originAllowed(app, shop, origin)) throw new HttpError(403, 'This website is not on the shop’s list. The shop can add it under Settings.');
    if (origin) ctx.extraHeaders = { 'access-control-allow-origin': origin, vary: 'Origin' };
    return shop;
  };
  const body = async (ctx) => {
    try {
      const b = JSON.parse((await readBody(ctx.req, 8192)).toString('utf8'));
      if (!b || typeof b !== 'object') throw 0;
      return b;
    } catch (e) {
      if (e instanceof HttpError) throw e;
      throw new HttpError(400, 'That request could not be read.');
    }
  };
  const chatOf = (shop, token) => (typeof token === 'string' && token ? db.get('SELECT * FROM chats WHERE token_hash=? AND shop_id=?', sha256(token), shop.id) : null);
  const needChat = (shop, token) => { const c = chatOf(shop, token); if (!c) throw new HttpError(404, 'That chat has ended.'); return c; };
  const limited = (ctx, shop, what, max, ms) => { if (!limiter.ok(`${what}:${shop.id}:${ctx.ip}`, max, ms)) throw new HttpError(429, 'Please wait a minute, then try again.'); };

  // The visitor's chat, or a new one.
  const chatFor = (shop, sent) => {
    let chat = chatOf(shop, sent), token = sent;
    // A very long chat goes on in a new one, so nobody is locked out.
    const contact = chat?.contact || null;
    let before = null;
    if (chat && db.get("SELECT count(*) n FROM messages WHERE chat_id=? AND role='visitor'", chat.id).n >= 100) { before = chat.id; chat = null; }
    if (!chat) {
      token = randomToken(24);
      const now = app.now();
      const id = db.run('INSERT INTO chats(shop_id,token_hash,contact,created_at,last_at) VALUES(?,?,?,?,?)', shop.id, sha256(token), contact, now, now).lastInsertRowid;
      chat = db.get('SELECT * FROM chats WHERE id=?', id);
      // Replies to earlier questions and requests still reach this visitor.
      if (before) {
        db.run("INSERT OR IGNORE INTO askers(question_id,chat_id) SELECT a.question_id, ? FROM askers a JOIN questions q ON q.id=a.question_id WHERE a.chat_id=? AND q.status='open'", id, before);
        db.run('UPDATE orders SET chat_id=? WHERE chat_id=?', id, before);
      }
      if (!shop.live_at) app.numbers.live(shop);
    }
    return { chat, token };
  };

  router.add('OPTIONS', '/w/v1/:key/:any', (ctx) => {
    open(ctx);
    return { status: 204, headers: { 'access-control-allow-methods': 'GET, POST', 'access-control-allow-headers': 'content-type', 'access-control-max-age': '86400' }, body: '' };
  });

  // What the chat box needs before it can be used. Our own pages carry it in themselves, so that a slow phone has one wait less.
  app.chatConfig = (shop, wanted, now = app.now()) => {
    const lang = pickLang(shop.language === 'auto' ? wanted : shop.language);
    const plan = entitlement(db.get('SELECT * FROM accounts WHERE id=?', shop.account_id), now);
    const s = { ...STRINGS[lang] };
    return {
      ...asks(shop, lang),
      // Many phones in Ethiopia are in English, whatever their owner speaks.
      ...(shop.language === 'auto' && shop.timezone === 'Africa/Addis_Ababa' ? { tongues: ['am', 'om', ...(['am', 'om'].includes(lang) ? ['en'] : [])].filter((l) => l !== lang).map((l) => [l, STRINGS[l].name]) } : {}),
      // Nobody writes a long question first and learns only then that the shop is closed here.
      ...(isPaused(db, shop) ? { closed: s.off } : {}),
      welcomeLang: guessLang(shop.welcome || s.welcome) || undefined,
      name: shop.name, on: !!shop.chat_on, color: shop.color, ink: inkFor(shop.color), rim: rimFor(shop.color), look: shop.look, side: shop.side, lang, rtl: lang === 'ar',
      welcome: shop.welcome || s.welcome, suggestions: JSON.parse(shop.suggestions), text: s,
      badge: plan.hideBadge && !shop.show_badge ? null : { label: app.config.appName, url: app.config.baseUrl },
    };
  };
  router.get('/w/v1/:key/config', (ctx) => {
    const shop = open(ctx), now = app.now();
    limited(ctx, shop, 'config', 120, MINUTE);
    const origin = ctx.req.headers.origin;
    if (origin && origin !== new URL(app.config.baseUrl).origin && (shop.seen_origin !== origin || now - (shop.seen_at || 0) > 5 * MINUTE)) db.run('UPDATE shops SET seen_at=?, seen_origin=? WHERE id=?', now, origin.slice(0, 200), shop.id);
    return json(app.chatConfig(shop, ctx.query.get('lang')));
  });

  // Somebody with an English phone who writes Amharic gets the buttons and the ordering in Amharic too, unless the owner picked one language.
  const ways = (shop, lang, now) => (shop.language !== 'auto' || !STRINGS[lang] || pickLang(now) === lang ? {} : { ways: { lang, rtl: lang === 'ar', text: STRINGS[lang], welcome: shop.welcome || STRINGS[lang].welcome, ...asks(shop, lang) } });
  const asks = (shop, lang) => { const open = app.orders.open(shop); return { asks: open.map((m) => [m, ow(lang)[m]]), mine: ow(lang, open.length && !open.includes('order') ? 'visit' : 'order').mine }; };
  // Each message goes with its language, so that a screen reader says it in the right voice.
  const spoken = (list, chat) => list.map((m) => ({ ...m, lang: guessLang(m.body) || (['bot', 'order'].includes(m.role) && chat.language) || undefined }));
  router.post('/w/v1/:key/ask', async (ctx) => {
    const shop = open(ctx);
    const b = await body(ctx);
    const q = typeof b.question === 'string' ? b.question.normalize('NFC').replace(/[\u0000-\u001f\u007f\u202a-\u202e\u2066-\u2069]+/g, ' ').trim() : '';
    // Whatever keeps a question from being taken, somebody in danger still reads to call for help.
    const calm = (lang, answer) => json({ chat: chatOf(shop, b.chat) ? b.chat : null, id: 0, status: 'closed', answer, lang, rtl: lang === 'ar', canEmail: false });
    try {
      if (!shop.chat_on) throw new HttpError(403, 'This chat is closed right now.');
      limited(ctx, shop, 'ask', 12, MINUTE);
      limited(ctx, shop, 'ask-hour', 80, HOUR);
      if (!limiter.ok(`shop:${shop.id}`, 240, MINUTE)) throw new HttpError(429, 'Please wait a minute, then try again.');
      if (!q) throw new HttpError(400, 'Please type a question.');
      if ([...q].length > 500) throw new HttpError(413, 'Please make your question shorter.');
    } catch (e) { const danger = e instanceof HttpError && limiter.ok(`danger:${shop.id}`, 600, MINUTE) && inDanger(q); if (danger) return calm(danger.lang, danger.alone); throw e; }
    if (isPaused(db, shop)) { const danger = inDanger(q), lang = danger?.lang || pickLang(b.lang); return calm(lang, danger?.alone || STRINGS[lang].off); }
    const { chat, token } = chatFor(shop, b.chat);
    const r = await ask(app, shop, chat, q, pickLang(b.lang));
    // For what the answer called sold out, the customer can ask to hear once when it is back.
    const gone = chat.is_test ? [] : app.waits.inAnswer(shop, r);
    return json({ ...(gone.length ? { tell: gone.map((k) => ({ id: k.id, say: `${ow(r.lang).tellMe}${gone.length > 1 ? `: ${k.name}` : ''}` })) } : {}), chat: token, asked: guessLang(q) || undefined, id: r.messageId, status: r.status, answer: r.text, lang: r.lang, rtl: r.lang === 'ar', ...ways(shop, r.lang, b.lang), canEmail: !r.danger && (r.status === 'passed' || r.status === 'partial') && !chat.contact && !isDemo(db, shop) });
  });

  // A request that the shop has not finished yet, so the chat box keeps looking for news.
  const waits = (chat) => !!db.get("SELECT 1 FROM orders WHERE chat_id=? AND status IN ('new','confirmed')", chat.id);

  // ---- Products and requests
  router.get('/w/v1/:key/menu', (ctx) => {
    const shop = open(ctx);
    limited(ctx, shop, 'menu', 60, MINUTE);
    return json(app.orders.menu(shop, pickLang(ctx.query.get('lang'))));
  });
  // The days and times, or nights, that are still free for one service or room.
  router.get('/w/v1/:key/free', (ctx) => {
    const shop = open(ctx), lang = pickLang(ctx.query.get('lang')), mode = ctx.query.get('mode') === 'stay' ? 'stay' : 'visit', kind = /^\d{1,15}$/.test(ctx.query.get('kind') || '') ? Number(ctx.query.get('kind')) : 0;
    limited(ctx, shop, 'free', 60, MINUTE);
    if (!app.orders.open(shop).includes(mode) || !app.bookings.picks(shop, mode)) return json({ days: [] });
    return json({ days: app.bookings.free(shop, mode, kind && app.orders.priced(shop, [{ kind, count: 1 }]).lines.length ? kind : 0).map((d) => ({ day: d.day, shown: localDay(d.day, lang), ...(d.times ? { times: d.times.map((t) => [t, localTime(t, lang)]) } : { most: d.most }) })) });
  });
  router.get('/w/v1/:key/photo/:name', (ctx) => {
    const shop = open(ctx), one = db.get('SELECT max(on_page) shown FROM products WHERE shop_id=? AND photo=? HAVING count(*)>0', shop.id, ctx.params.name), p = one && (app.orders.open(shop).length || app.pages.shows(shop, one.shown)) && app.posts.readPhoto(shop.id, ctx.params.name);
    if (!p) throw new HttpError(404, 'That photo is not here.');
    // Only what a customer can see right now has a photo here, and nobody keeps a copy for long. Other websites may show it.
    return { status: 200, headers: { 'content-type': p.type, 'cache-control': 'public, max-age=3600', 'cross-origin-resource-policy': 'cross-origin' }, body: p.data };
  });
  router.post('/w/v1/:key/order', async (ctx) => {
    const shop = open(ctx);
    // Half of what a shop takes in an hour, so one computer can't close it for everybody.
    limited(ctx, shop, 'order', 30, HOUR);
    const b = await body(ctx), lang = pickLang(b.lang);
    // A booking holds a place until the shop answers, so one computer can't take a whole calendar.
    if (b.kind === 'visit' || b.kind === 'stay') limited(ctx, shop, 'book', 12, 6 * HOUR);
    if (!app.orders.open(shop).length) return json({ error: ow(lang, b.kind).shut, what: 'shut' }, 403);
    const had = chatOf(shop, b.chat);
    // The first answer got lost on the way, so this phone doesn't know its chat yet. The long secret of the request brings it back:
    // only on the same day, and only a chat that was made for this request and holds nothing else.
    const lost = !had && typeof b.idem === 'string' && b.idem.length >= 20 && db.get(`SELECT c.* FROM orders o JOIN chats c ON c.id=o.chat_id WHERE o.shop_id=? AND o.idem=? AND o.created_at>? AND c.tg_chat IS NULL AND c.contact IS NULL
      AND NOT EXISTS(SELECT 1 FROM messages WHERE chat_id=c.id AND role!='order') AND NOT EXISTS(SELECT 1 FROM orders WHERE chat_id=c.id AND id!=o.id)`, shop.id, b.idem, app.now() - 24 * HOUR);
    let found = had && { chat: had, token: b.chat };
    if (lost) { const token = randomToken(24); db.run('UPDATE chats SET token_hash=? WHERE id=?', sha256(token), lost.id); found = { chat: lost, token }; }
    const { chat, token } = found || chatFor(shop, null), r = app.orders.place(shop, chat, b, lang);
    // A chat that was only made for this and holds nothing is not kept.
    if (r.error && !found) db.run('DELETE FROM chats WHERE id=?', chat.id);
    // The new secret of a chat that was found again goes back in every case, or its owner would lose it.
    if (r.error) return json({ error: ow(lang, b.kind)[r.error] || pw(lang)[r.error] || bw(lang)[r.error] || STRINGS[lang].slow, what: r.error, field: r.field, ...(lost ? { chat: token } : {}) }, { changed: 409, taken: 409, slow: 429, shut: 403 }[r.error] || 422);
    // The words that it arrived come with this answer, so they show even when the next look-up fails.
    return json({ chat: token, message: db.get("SELECT id, role, body FROM messages WHERE chat_id=? AND role='order' ORDER BY id DESC LIMIT 1", chat.id), requests: app.orders.mine(chat, lang) });
  });
  // One thing that is sold out, and how somebody can hear when it is back. The address in a form is checked with a link before anything else is sent to it.
  router.get('/w/v1/:key/tell', (ctx) => {
    const shop = open(ctx), k = app.waits.kind(shop, ctx.query.get('kind'));
    limited(ctx, shop, 'menu', 60, MINUTE);
    if (!k || !app.waits.can(shop)) throw new HttpError(404, 'That is not here any more.');
    const w = app.waits.ways(shop);
    return json({ name: k.full, lang: guessLang(k.full) || undefined, there: !!k.stock, tg: w.tg && `${w.tg}${k.id}`, mail: w.mail });
  });
  router.post('/w/v1/:key/tell', async (ctx) => {
    const shop = open(ctx), b = await body(ctx), lang = pickLang(b.lang);
    if (!app.waits.mayAsk(shop, ctx.ip)) throw new HttpError(429, 'Please wait a minute, then try again.');
    const r = app.waits.byMail(shop, typeof b.email === 'string' ? b.email : '', Number.isInteger(b.kind) ? b.kind : 0, lang), W = ow(lang);
    return r.say ? json({ said: W[r.say] }) : json({ error: W[r.error] || STRINGS[lang].slow, what: r.error }, r.error === 'slow' ? 429 : r.error === 'shut' ? 403 : 422);
  });
  router.post('/w/v1/:key/requests', async (ctx) => {
    const shop = open(ctx);
    limited(ctx, shop, 'updates', 40, MINUTE);
    const b = await body(ctx);
    return json({ requests: app.orders.mine(needChat(shop, b.chat), pickLang(b.lang)) });
  });
  router.post('/w/v1/:key/take-back', async (ctx) => {
    const shop = open(ctx);
    limited(ctx, shop, 'take-back', 20, HOUR);
    const b = await body(ctx), chat = needChat(shop, b.chat), lang = pickLang(b.lang);
    // One that the shop confirmed is not cancelled by this. The shop is asked to do it.
    if (Number.isInteger(b.id)) app.orders.takeBack(chat, b.id, lang, b.ask === true);
    return json({ requests: app.orders.mine(chat, lang) });
  });

  // The open chat box looks here for replies from the shop's owner.
  router.post('/w/v1/:key/updates', async (ctx) => {
    const shop = open(ctx);
    limited(ctx, shop, 'updates', 40, MINUTE);
    const b = await body(ctx), chat = needChat(shop, b.chat);
    const after = Number.isInteger(b.after) ? b.after : 0;
    return json({ messages: spoken(db.all("SELECT id, role, body FROM messages WHERE chat_id=? AND role IN ('owner','order') AND id>? ORDER BY id LIMIT 20", chat.id, after), chat), waiting: waits(chat) });
  });

  // Gives a returning visitor their own chat back, on the same device only.
  router.post('/w/v1/:key/history', async (ctx) => {
    const shop = open(ctx);
    limited(ctx, shop, 'history', 30, MINUTE);
    const b = await body(ctx), chat = needChat(shop, b.chat);
    return json({ messages: spoken(db.all('SELECT id, role, body, status, helpful FROM messages WHERE chat_id=? ORDER BY id DESC LIMIT 40', chat.id).reverse(), chat), contact: !!chat.contact, lang: chat.language, ...(b.lang && chat.language ? ways(shop, chat.language, b.lang) : {}), waiting: waits(chat), requests: !!db.get('SELECT 1 FROM orders WHERE chat_id=?', chat.id) });
  });

  router.post('/w/v1/:key/contact', async (ctx) => {
    const shop = open(ctx);
    limited(ctx, shop, 'contact', 10, HOUR);
    const b = await body(ctx), chat = needChat(shop, b.chat);
    const email = typeof b.email === 'string' ? b.email.trim().toLowerCase() : '';
    if (!validEmail(email)) throw new HttpError(422, 'Please check that email address.');
    if (isDemo(db, shop)) throw new HttpError(403, 'This is a made-up shop, so it keeps no addresses.');
    db.run('UPDATE chats SET contact=? WHERE id=?', email, chat.id);
    return json({ ok: true });
  });

  router.post('/w/v1/:key/rate', async (ctx) => {
    const shop = open(ctx);
    limited(ctx, shop, 'rate', 30, HOUR);
    const b = await body(ctx), chat = needChat(shop, b.chat);
    const m = Number.isInteger(b.id) ? db.get("SELECT * FROM messages WHERE id=? AND chat_id=? AND role='bot' AND status IN ('answered','partial')", b.id, chat.id) : null;
    if (!m) throw new HttpError(404, 'That answer is not here.');
    if (m.helpful === null) {
      db.run('UPDATE messages SET helpful=? WHERE id=?', b.helpful ? 1 : 0, m.id);
      if (!b.helpful) {
        app.given?.wrong(shop.id, m.body);
        if (!chat.is_test && !isDemo(db, shop)) app.numbers.add('wrong', 1, dayKey(m.created_at));
        const q = db.get("SELECT body FROM messages WHERE chat_id=? AND role='visitor' AND id<? ORDER BY id DESC LIMIT 1", chat.id, m.id);
        if (q) passToOwner(app, shop, chat, q.body, 'wrong', { wrongAnswer: m.body });
      }
    }
    return json({ ok: true });
  });
}
