// The owner runs the shop from Telegram: requests, payments, questions, one price, what is sold out, and closing for today. Plain code only.
// Each change is said in clear words first, counts with one press, and can be taken back. Only people whom the owner allowed on the app's own page
// can do it, and that is looked at again with every press. How customers pay the shop is not in here at all, and never should be: whoever has somebody's
// phone in the hand for a minute must not be able to send the shop's money elsewhere.
import { randomToken, sha256 } from './crypto.js';
import { isStop, wantsOrder } from './bot-order.js';
import { WAITS, localDay, stateOf as stateWord } from './orders.js';
import { currencyOf, kindsOf, nameOf, otherMoney, readPrice, saveProduct, setStock, showPrice, withUnit } from './products.js';
import { entitlement } from './plans.js';
import { has, wordsOf } from './find.js';
import { shelf } from './shelf.js';
import { localParts } from './time.js';
import { N, T, UI, later, pageLang, withLang } from './i18n.js';

const MINUTE = 60000, DAY = 86400000, PAGE = 8, SOME = 5;
// How long a question waits for its "Yes", and how long a change can be taken back when nothing has happened to it since.
export const ASK_MS = 15 * MINUTE, UNDO_MS = DAY;
const MENU = later('Run my shop');
const labels = new Set(Object.keys(UI).map((l) => withLang(l, () => T(MENU)).toLowerCase()));
export const wantsMenu = (text) => /^\/shop(?:@\w+)?$/i.test(text) || labels.has(text.toLowerCase());
// A forwarded message holds somebody else's words.
const forwarded = (m) => !!(m.forward_origin || m.forward_date || m.forward_from || m.forward_from_chat || m.forward_sender_name || m.via_bot);

export function botShop(app, { say, call, isStaff, get, orderTo, questionTo }) {
  const { db, config } = app;
  const today = (shop) => localParts(app.now(), shop.timezone).date, tomorrow = (day) => new Date(Date.parse(`${day}T00:00:00Z`) + DAY).toISOString().slice(0, 10), dayOf = (d) => localDay(d, pageLang());
  const money = (shop, k) => (k.price === null ? T('no price') : withUnit(showPrice(k.price, currencyOf(shop), pageLang()), k.unit)), cost = (shop, k, price) => money(shop, { ...k, price });
  const whole = (s) => s.replace(/[\uD800-\uDBFF]$/, ''), btn = (text, data) => ({ text: whole(String(text).slice(0, 60)), callback_data: data });
  // The end of the button is what counts, so a long name is made shorter.
  const two = (name, end, data) => btn(name.length + end.length > 58 ? `${whole(name.slice(0, 57 - end.length))}…: ${end}` : `${name}: ${end}`, data);
  const home = () => [btn(T(MENU), 's:menu')];
  const kindOf = (shop, id) => { const k = /^\d{1,15}$/.test(String(id)) && db.get('SELECT k.*, p.name product, p.unit FROM kinds k JOIN products p ON p.id=k.product_id WHERE k.id=? AND p.shop_id=?', Number(id), shop.id); return k ? { ...k, full: nameOf({ name: k.product }, k) } : null; };
  const goods = (shop) => shelf(db, shop.id).flatMap((p) => p.kinds.map((k) => ({ ...k, unit: p.unit, full: nameOf(p, k) })));

  // ---- What somebody was asked to write
  const step = (shopId, chat) => { const s = db.get('SELECT * FROM bot_steps WHERE shop_id=? AND chat=?', shopId, chat); return s && { ...s, data: JSON.parse(s.data) }; };
  const begin = (shopId, chat, what, data) => db.run('INSERT INTO bot_steps(shop_id,chat,what,data,at) VALUES(?,?,?,?,?) ON CONFLICT(shop_id,chat) DO UPDATE SET what=excluded.what, data=excluded.data, at=excluded.at', shopId, chat, what, JSON.stringify(data), app.now());
  const end = (shopId, chat) => db.run('DELETE FROM bot_steps WHERE shop_id=? AND chat=?', shopId, chat);

  // ---- What was offered. The button knows only a code that nobody can guess. What it stands for, for which shop and for whom, is here.
  const write = (shopId, chat, what, data, state) => { const code = randomToken(12), now = app.now(); db.run('INSERT INTO bot_acts(code,shop_id,chat,what,data,state,at,done_at) VALUES(?,?,?,?,?,?,?,?)', code, shopId, chat, what, JSON.stringify(data), state, now, state === 'done' ? now : null); return code; };
  const act = (shopId, chat, code) => { const a = db.get('SELECT * FROM bot_acts WHERE code=? AND shop_id=? AND chat=?', code, shopId, chat); return a && { ...a, data: JSON.parse(a.data) }; };
  const became = (a, state, data = a.data) => db.run('UPDATE bot_acts SET state=?, done_at=?, data=? WHERE code=?', state, app.now(), JSON.stringify(data), a.code);
  const fresh = (at, ms) => at <= app.now() && at > app.now() - ms;

  // ---- Room for what the chat then knows
  const room = (shop, topic, body, old) => {
    const p = entitlement(db.get('SELECT * FROM accounts WHERE id=?', shop.account_id), app.now()), s = db.get('SELECT count(*) n, coalesce(sum(length(topic)+length(body)),0) c FROM facts WHERE shop_id=? AND id!=?', shop.id, old?.id || 0), size = topic.length + body.length;
    if (!old && s.n + 1 > p.facts) return T`Your plan allows ${p.facts.toLocaleString('en-US')} facts for each shop.`;
    return s.c + size > p.factChars && size > (old ? Math.max(200, old.topic.length + old.body.length) : 0) ? T('Your facts are full, so nothing was changed. Shorten or delete a few in the app first.') : '';
  };
  // Whether today can be closed, with what stands there already. There is one place for closed days, so a holiday that comes later is never pushed out.
  const closing = (shop) => {
    const day = today(shop), kept = app.holidays.kept(shop), p = app.pages.get(shop.id), page = p?.closed_from && (p.closed_to || p.closed_from) >= day ? { from: p.closed_from, to: p.closed_to || p.closed_from } : null, now = kept || page;
    if (now && now.from <= day) return { shut: now, kept };
    if (now && kept && now.from === tomorrow(day)) return { from: day, to: now.to, was: now };
    return now ? { later: now } : { from: day, to: day, was: null };
  };
  const span = (x) => (x.from === x.to ? dayOf(x.from) : T`${dayOf(x.from)} to ${dayOf(x.to)}`), same = (a, b) => (a && b ? a.from === b.from && a.to === b.to : !a && !b);
  const booked = (shop, from, to) => { const n = app.bookings.between(shop.id, from, to).filter((o) => ['new', 'confirmed'].includes(o.status)).length; return n > 0 ? N(n, 'One booking is on these days. It still counts, so please call this customer.', '{1} bookings are on these days. They still count, so please call these customers.') : ''; };
  const inApp = (b, chat, path) => (b.owner_chat === chat ? `${config.baseUrl}/app/s/${b.shop_id}/${path}` : '');

  // Each change: what is asked, what is done after "Yes", and how it is taken back. `go` and `back` give { said } or { no }.
  const HOW = {
    price: {
      ask: (shop, d, k) => [d.from === null ? T`${k.full}: the price is ${cost(shop, k, d.to)} from now on.` : T`${k.full}: the price changes from ${cost(shop, k, d.from)} to ${cost(shop, k, d.to)}.`, d.typed && T`You wrote: ${d.typed}`, d.from !== null && (d.to >= d.from * 5 || d.to * 5 <= d.from) && T('That is far from the price of now. Please look twice.'), T('The chat, your page and the list for orders use it at once. Is that right?')],
      yes: () => T('Yes, change it'),
      go(shop, d) { const k = kindOf(shop, d.kind); if (!k) return { no: T('That is no longer in your list. Nothing was changed.') }; if (k.price !== d.from) return { no: `${T('The price was changed in the meantime, so nothing was changed now.')} ${k.full}: ${money(shop, k)}` }; const no = price(shop, k, d.to); return no ? { no } : { said: T`Done. ${k.full}: ${cost(shop, k, d.to)}` }; },
      back(shop, d) { const k = kindOf(shop, d.kind); if (!k || k.price !== d.to) return {}; const no = price(shop, k, d.from); return no ? { no } : { said: T`Taken back. ${k.full}: ${cost(shop, k, d.from)}` }; },
    },
    stock: {
      ask: (shop, d, k) => (d.to ? [T`${k.full} is sold out now. Is it back?`, T('The chat, your page and the list for orders say so at once.'), ((n) => n > 0 && N(n, 'One customer waits for it, and gets one message in a few minutes.', '{1} customers wait for it, and each gets one message in a few minutes.'))(app.waits.count(shop.id, k.id))] : [T`${k.full} is in stock now. Is it sold out?`, T('The chat, your page and the list for orders say so at once.')]),
      yes: (d) => (d.to ? T('Yes, it is back') : T('Yes, it is sold out')),
      go(shop, d) { const k = kindOf(shop, d.kind); if (!k) return { no: T('That is no longer in your list. Nothing was changed.') }; if (!!k.stock !== !!d.to) setStock(db, shop, k.id, !!d.to, app.now()); return { said: d.to ? T`Done. ${k.full} is in stock again.` : T`Done. ${k.full} is sold out.` }; },
      back(shop, d) { const k = kindOf(shop, d.kind); if (!k || !!k.stock !== !!d.to) return {}; setStock(db, shop, k.id, !d.to, app.now()); return { said: d.to ? T`Taken back. ${k.full} is sold out.` : T`Taken back. ${k.full} is in stock again.` }; },
    },
    close: {
      ask: (shop, d) => [d.from === d.to ? T`Close for today, ${dayOf(d.from)}?` : T`You are closed from tomorrow. Close from today on, until ${dayOf(d.to)}?`, T('The chat tells customers, your page shows it, and nobody can book on these days. It is only for these days, and ends by itself.'), booked(shop, d.from, d.from)],
      yes: () => T('Yes, we are closed'),
      // Looked at before anything is saved, because this part may have to wait for the AI.
      async ready(shop, d) {
        const c = closing(shop); if (!c.from || c.from !== d.from || c.to !== d.to) return { no: T('That is no longer so, and nothing was changed. Please start again.') };
        const f = app.holidays.factWith(shop, d), no = room(shop, f.topic, f.body, f.old); if (no) return { no };
        const facts = [...db.all('SELECT id, topic, body FROM facts WHERE shop_id=? AND id!=?', shop.id, f.old?.id || 0), { id: 1e9, topic: f.topic, body: f.body }];
        if (!(await Promise.resolve(app.ai.fits ? app.ai.fits({ shop, facts }) : true).catch(() => true))) return { no: T('Your facts are full, so nothing was changed. Shorten or delete a few in the app first.') };
        return null;
      },
      go(shop, d) {
        app.holidays.set(shop, { from: d.from, to: d.to }); return { said: d.from === d.to ? T('Done. Customers now hear that you are closed today.') : T`Done. Customers now hear that you are closed until ${dayOf(d.to)}.` };
      },
      back(shop, d) { if (!same(app.holidays.kept(shop), d)) return {}; if (d.was) app.holidays.set(shop, d.was); else app.holidays.over(shop); return { said: T('Taken back. Customers no longer hear that you are closed today.') }; },
    },
    open: {
      ask: (shop, d) => [T`Customers hear that you are closed: ${span(d)}. Are you open after all?`, T('Then these closed days go from the chat, from your page and from your bookings.')],
      yes: () => T('Yes, we are open'),
      go(shop, d) { if (!same(app.holidays.kept(shop), d)) return { no: T('That is no longer so, and nothing was changed. Please start again.') }; app.holidays.over(shop); return { said: T('Done. Customers no longer hear that you are closed.') }; },
      back(shop, d) { const c = closing(shop); if (!c.from || d.to < today(shop)) return {}; const f = app.holidays.factWith(shop, d), no = room(shop, f.topic, f.body, f.old); if (no) return { no }; app.holidays.set(shop, { from: d.from, to: d.to }); return { said: T`Taken back. Customers hear again that you are closed: ${span(d)}` }; },
    },
    // An answer that was saved as a fact. The answer itself has reached the customer, and nobody can take that back.
    learn: { back(shop, d) { return db.run('DELETE FROM facts WHERE id=? AND shop_id=? AND topic=? AND body=?', d.fact, shop.id, d.topic, d.body).changes ? { said: T('Taken back. The answer is not a fact any more. The customer has read it.') } : {}; } },
  };
  // Only the price. Everything else of the product stays as it is.
  function price(shop, k, to) {
    const p = db.get('SELECT * FROM products WHERE id=? AND shop_id=?', k.product_id, shop.id), f = db.get('SELECT * FROM facts WHERE kind_id=?', k.id), grown = String(to ?? '').length - String(k.price ?? '').length;
    if (f && grown > 0) { const no = room(shop, f.topic, f.body + 'x'.repeat(grown * 2), f); if (no) return no; }
    if (!shop.currency) { shop = { ...shop, currency: currencyOf(shop) }; db.run('UPDATE shops SET currency=? WHERE id=?', shop.currency, shop.id); }
    saveProduct(db, shop, p.id, { ...p, kinds: kindsOf(db, p.id).map((x) => ({ ...x, price: x.id === k.id ? to : x.price })) }, app.now());
    return '';
  }

  const self = {
    // The owner linked their Telegram and allowed it, or allowed one of the people who help. Both are done and undone on the Telegram page.
    may(shopId, chat) { const b = chat && get(shopId); return !!b && ((b.owner_chat === chat && b.may_chat === chat) || !!db.get('SELECT 1 FROM bot_helpers WHERE shop_id=? AND chat=? AND may=1', shopId, chat)); },
    allow(shopId, chat, on) { const b = get(shopId); if (!b || !chat) return false; if (!on) end(shopId, chat); return (b.owner_chat === chat ? db.run('UPDATE bots SET may_chat=? WHERE shop_id=?', on ? chat : null, shopId) : db.run('UPDATE bot_helpers SET may=? WHERE shop_id=? AND chat=?', on ? 1 : 0, shopId, chat)).changes > 0; },
    drop: end,
    // For the owner's own data: what was changed here in the last days.
    changes: (shopId) => db.all("SELECT what, data, state, done_at FROM bot_acts WHERE shop_id=? AND state IN ('done','undone') ORDER BY at", shopId).map((a) => { const d = JSON.parse(a.data); return { what: a.what, ...(d.said ? { said: d.said } : {}), at: a.done_at, taken_back: a.state === 'undone' }; }),
    // A button that takes back what was just done. It stands on the message that says so.
    undoKey: (shopId, chat, what, data) => [btn(T('Undo'), `s:undo:${write(shopId, chat, what, data, 'done')}`)],

    // One line that says what became of a request.
    pressedSay: (o, did) => `${T`Request ${o.number}`}: ${{ p: T('Paid'), b: T('Money given back'), k: T('You keep it') }[did] || stateWord(o)}`,
    menu(b, shop, chat) {
      const may = self.may(shop.id, chat), n = (sql) => db.get(sql, shop.id).n, wait = app.orders.waiting(shop.id), unpaid = n(`SELECT count(*) n FROM orders WHERE shop_id=? AND ${UNPAID}`), open = n("SELECT count(*) n FROM questions WHERE shop_id=? AND status='open'"), sells = n('SELECT count(*) n FROM products WHERE shop_id=?') > 0, c = may && closing(shop), link = inApp(b, chat, 'telegram');
      return {
        text: [T`${shop.name}: what do you want to do?`, may ? T('Each change is shown to you first, and counts after you press Yes. How customers pay you can only be changed in the app.') : link && `${T('You can also change a price, mark something as sold out and close for today here. Allow it once, on this page:')}\n${link}`].filter(Boolean).join('\n\n'),
        keys: [[btn(`${T('Waiting requests')}: ${wait}`, 's:req')], [btn(`${T('Not paid yet')}: ${unpaid}`, 's:pay')], [btn(`${T('Questions for you')}: ${open}`, 's:ask')], ...(may && sells ? [[btn(T('Change a price'), 's:p:0')], [btn(T('Sold out, or back'), 's:k:0')]] : []), ...(may ? [[c.shut ? btn(T('We are open after all'), 's:open') : btn(T('Close for today'), 's:close')]] : [])],
      };
    },
    // Everything with its price, or with what is sold out, a few at a time.
    list(shop, chat, what, at, words = '') {
      const every = goods(shop), all = words ? every.filter((k) => has(wordsOf(words), k.full)) : every, pages = Math.max(1, Math.ceil(all.length / PAGE)), page = Math.min(Math.max(0, at), pages - 1), many = every.length > PAGE;
      if (many && !words) begin(shop.id, chat, 'find', { for: what }); else end(shop.id, chat);
      const text = words && !all.length ? T`Nothing in your list fits "${words}".` : [words ? T`This fits "${words}":` : what === 'p' ? T('Which price do you want to change?') : T('What is sold out, or back?'), many && !words && T('Press one, or write a part of its name.')].filter(Boolean).join('\n\n');
      return { text, keys: [...all.slice(page * PAGE, page * PAGE + PAGE).map((k) => [two(k.full, what === 'p' ? money(shop, k) : k.stock ? T('In stock') : T('Sold out'), `s:${what}i:${k.id}`)]), ...(pages > 1 && !words ? [[...(page ? [btn(T('Earlier'), `s:${what}:${page - 1}`)] : []), ...(page < pages - 1 ? [btn(T('More'), `s:${what}:${page + 1}`)] : [])]] : []), ...(words ? [[btn(T('The whole list'), `s:${what}:0`)]] : []), home()] };
    },
    // Says what would change, with one button for it.
    offer(shop, chat, what, data, k) { end(shop.id, chat); const code = write(shop.id, chat, what, data, 'ask'); return { text: HOW[what].ask(shop, data, k).filter(Boolean).join('\n\n'), keys: [[btn(HOW[what].yes(data), `s:yes:${code}`)], [btn(T('No, leave it'), `s:no:${code}`)]] }; },

    // Returns true when the message belonged to this.
    async message(b, shop, m, text) {
      const chat = String(m.chat.id), send = (x) => say(b, chat, x.text, { reply_markup: { inline_keyboard: x.keys } });
      if (wantsMenu(text)) { end(shop.id, chat); await send(self.menu(b, shop, chat)); return true; }
      const s = step(shop.id, chat); if (!s) return false;
      if (text.startsWith('/') || wantsOrder(text)) { end(shop.id, chat); return false; }
      if (isStop(text)) { end(shop.id, chat); await say(b, chat, T('Stopped. Nothing was changed.')); return true; }
      if (!self.may(shop.id, chat)) { end(shop.id, chat); return false; }
      if (s.what === 'find') {
        // A question is for trying the chat, and a list from long ago is not in anybody's mind.
        if (!text || /[?？፧؟]/.test(text) || text.length > 60 || !fresh(s.at, ASK_MS)) { end(shop.id, chat); return false; }
        await send(self.list(shop, chat, s.data.for === 'k' ? 'k' : 'p', 0, text)); return true;
      }
      const currency = currencyOf(shop), to = readPrice(text, currency);
      if (!fresh(s.at, ASK_MS)) { end(shop.id, chat); if (!(to > 0)) return false; await say(b, chat, T('That took a while, so nothing was changed. Please start again.'), { reply_markup: { inline_keyboard: [home()] } }); return true; }
      if (forwarded(m)) { await say(b, chat, T('That is a forwarded message, so nothing was changed. Please write the price yourself.')); return true; }
      const k = kindOf(shop, s.data.kind), no = { reply_markup: { inline_keyboard: [[btn(T('Stop'), 's:menu')]] } };
      if (!k) { end(shop.id, chat); await say(b, chat, T('That is no longer in your list. Nothing was changed.')); return true; }
      if (!(to > 0)) { await say(b, chat, text && otherMoney(text, currency) ? T`"${text.slice(0, 40)}" is in another currency. Your prices are in ${currency}. Write only the number.` : T`That is not one clear price, so nothing was changed. Write only the number, such as 450 or 12.50. This is about: ${k.full}`, no); return true; }
      if (to === k.price) { end(shop.id, chat); await say(b, chat, T`That is the price already. ${k.full}: ${money(shop, k)}`, { reply_markup: { inline_keyboard: [home()] } }); return true; }
      // "1.500" can be read in two ways. What was written stands beside how it was read.
      await send(self.offer(shop, chat, 'price', { kind: k.id, from: k.price, to, typed: /^\d+$/.test(text) ? '' : text.slice(0, 40) }, k));
      return true;
    },

    async pressed(b, shop, q) {
      const chat = String(q.message.chat.id), [, what, value = ''] = /^s:(menu|req|pay|ask|p|k|pi|ki|close|open|yes|no|undo)(?::([\w-]{1,40}))?$/.exec(q.data || '') || [];
      const change = (text, keys = []) => call(b, 'editMessageText', { chat_id: chat, message_id: q.message.message_id, text: text.slice(0, 4000), reply_markup: { inline_keyboard: keys } }).catch(() => {}), put = (x) => change(x.text, x.keys);
      if (!what || !app.limiter.ok(`tg-run:${shop.id}:${chat}`, 60, MINUTE)) return;
      const staff = isStaff(b, chat), may = staff && self.may(shop.id, chat);
      if (!staff) { await change(T('You can no longer change this shop here.')); return; }
      if (what === 'menu') { end(shop.id, chat); await put(self.menu(b, shop, chat)); return; }
      if (['req', 'pay', 'ask'].includes(what)) {
        end(shop.id, chat);
        const all = what === 'ask' ? db.all("SELECT id FROM questions WHERE shop_id=? AND status='open' ORDER BY id LIMIT ?", shop.id, SOME + 1) : db.all(`SELECT id FROM orders WHERE shop_id=? AND ${what === 'req' ? WAITS : UNPAID} ORDER BY id ${what === 'req' ? '' : 'DESC'} LIMIT ?`, shop.id, SOME + 1);
        if (!all.length) { const x = self.menu(b, shop, chat); await change(`${what === 'req' ? T('No request waits for an answer.') : what === 'pay' ? T('Nothing is unpaid.') : T('No question waits for an answer.')}\n\n${x.text}`, x.keys); return; }
        for (const x of all.slice(0, SOME)) await (what === 'ask' ? questionTo(b, chat, x.id) : orderTo(x.id, chat, what === 'pay'));
        if (all.length > SOME) { const link = inApp(b, chat, what === 'ask' ? 'questions' : what === 'req' ? 'requests' : 'requests?show=confirmed'); await say(b, chat, `${T('There are more. When these are done, press it again.')}${link && ` ${T('Or look at all of them here:')}\n${link}`}`, { reply_markup: { inline_keyboard: [home()] } }); }
        return;
      }
      // Taking back what somebody did with a request needs no more than answering it did.
      const a = ['yes', 'no', 'undo'].includes(what) ? act(shop.id, chat, value) : null;
      if (!may && !(a && ['order', 'learn'].includes(a.what))) { await change(T('You are not allowed to change this here. The owner of the shop can allow it on the Telegram page of the app.')); return; }
      if (what === 'p' || what === 'k') { await put(self.list(shop, chat, what, Number(value) || 0)); return; }
      if (what === 'pi' || what === 'ki') {
        const k = kindOf(shop, value); if (!k) { const x = self.list(shop, chat, what[0], 0); await change(`${T('That is no longer in your list. Nothing was changed.')}\n\n${x.text}`, x.keys); return; }
        if (what === 'ki') { await put(self.offer(shop, chat, 'stock', { kind: k.id, to: k.stock ? 0 : 1 }, k)); return; }
        begin(shop.id, chat, 'price', { kind: k.id });
        await change(`${k.price === null ? T`${k.full} has no price yet.` : T`${k.full} costs ${money(shop, k)} now.`}\n\n${T('Write the new price as a number, such as 450 or 12.50.')}`, [[btn(T('Stop'), 's:menu')]]); return;
      }
      if (what === 'close' || what === 'open') {
        const c = closing(shop), link = inApp(b, chat, 'closed'), here = link && `\n${link}`, x = self.menu(b, shop, chat);
        if (c.later) { await change(`${T`Customers already hear that you will be closed: ${span(c.later)}. There is room for one time only, so close today on this page of the app:`}${here || ` ${T('Please ask the owner.')}`}`, [home()]); return; }
        if (what === 'close') { await put(c.shut ? { text: `${T`Customers hear already that you are closed: ${span(c.shut)}.`}\n\n${x.text}`, keys: x.keys } : self.offer(shop, chat, 'close', { from: c.from, to: c.to, was: c.was })); return; }
        // Closed days that stand only on the page of the shop were written there by hand.
        if (c.shut && !c.kept) { await change(`${T('These closed days stand only on the page of your shop. Please change them in the app:')}${link ? `\n${inApp(b, chat, 'page')}` : ` ${T('Please ask the owner.')}`}`, [home()]); return; }
        await put(c.shut ? self.offer(shop, chat, 'open', c.kept) : x); return;
      }
      if (!a) { await change(T('This button is too old. Nothing was changed.'), [home()]); return; }
      if (what === 'no') { if (a.state === 'ask') became(a, 'no'); await change(a.state === 'done' ? a.data.said || T('Done.') : T('Nothing was changed.'), a.state === 'done' ? [[btn(T('Undo'), `s:undo:${a.code}`)], home()] : [home()]); return; }
      await app.inTurn(shop.id, async () => {
        // Looked at again, now that it is this one's turn: a second press, the same button on another device, or somebody who was taken off while it waited.
        const now = act(shop.id, chat, a.code), how = HOW[now?.what], own = db.get('SELECT * FROM shops WHERE id=?', shop.id); if (!now || !own || !isStaff(get(shop.id), chat) || !(self.may(shop.id, chat) || ['order', 'learn'].includes(now.what))) return;
        const shown = () => change(now.state === 'undone' ? now.data.gone || T('It was taken back already.') : now.data.said || T('Done.'), now.state === 'done' ? [[btn(T('Undo'), `s:undo:${now.code}`)], home()] : [home()]);
        if (what === 'yes') {
          if (now.state !== 'ask') { await (now.state === 'no' ? change(T('Nothing was changed.'), [home()]) : shown()); return; }
          if (!fresh(now.at, ASK_MS)) { became(now, 'no'); await change(T('This is from a while ago, so nothing was changed. Please start again.'), [home()]); return; }
          // The change and the note that it was made are saved together. A stop between the two would leave a change that nobody can take back.
          const no = await how.ready?.(own, now.data), r = no || db.tx(() => { const x = how.go(own, now.data); if (!x.no) became(now, 'done', { ...now.data, said: x.said }); return x; }); if (r.no) { became(now, 'no'); await change(r.no, [home()]); return; }
          await change(r.said, [[btn(T('Undo'), `s:undo:${now.code}`)], home()]); return;
        }
        if (now.what === 'order') { await undoOrder(b, own, now, change, chat); return; }
        if (now.state !== 'done') { await shown(); return; }
        const r = db.tx(() => { const x = fresh(now.done_at, UNDO_MS) ? how.back(own, now.data) : {}; if (x.said) became(now, 'undone', { ...now.data, gone: x.said }); return x; });
        if (!r.said) { await change(`${r.no || T('It is too late to take this back, or it was changed again since. Nothing was changed now.')}`, [home()]); return; }
        await change(r.said, [home()]);
      });
    },
  };
  // What was pressed under a request. It can be taken back as long as nothing else happened to the request, and the customer hears of it.
  async function undoOrder(b, shop, a, change, chat) {
    const o = app.orders.get(shop.id, a.data.id), is = o && stateOf(o) === a.data.now, gone = () => `${T('Taken back.')} ${self.pressedSay(app.orders.get(shop.id, o.id), '')}`, told = db.tx(() => { const x = a.state === 'done' && is && fresh(a.done_at, UNDO_MS) ? app.orders.takeBackPress(shop, o, a.data.did, a.data.was) : ''; if (x && x !== 'full') became(a, 'undone', { ...a.data, gone: gone() }); return x; });
    if (told && told !== 'full') await change(gone()); else await change(!o ? T('That request is no longer here.') : a.state === 'undone' ? a.data.gone || T('It was taken back already.') : told === 'full' ? T('Somebody else has this time or room by now, so nothing was changed.') : T('It is too late to take this back, or it was changed again since. Nothing was changed now.'));
    // The message with the request itself shows how it stands now.
    if (o) await orderTo(o.id, chat, false, a.data.note);
  }
  return self;
}
// What says whether something happened to a request since. Only a fingerprint: the number of a customer's payment is kept with the request alone.
export const stateOf = (o) => sha256(JSON.stringify([o.status, o.paid_at, o.back_at, o.wish_at, o.missed_at, o.changed_at, o.ref, o.wiped_at, o.by_customer]));
const UNPAID = "status IN ('confirmed','done') AND paid_at IS NULL AND wiped_at IS NULL AND (pay!='' OR kind='order')";
