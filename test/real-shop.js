// One shop with everything that can be cut off in the middle, and the small Telegram, email and payment services around it. For real.js.
import assert from 'node:assert/strict';
import { ENV, polar, sign, SECRET } from './polar.js';
import { costTest, fakeWorld, startApp } from './helpers.js';
import { copyOf } from './real.js';

export const PW = 'correct horse battery', DAY = 86400000, TOKEN = `12345678:${'a'.repeat(35)}`, IDEM = 'abcdefabcdefabcdefabcdef';
const SET = { on: 'yes', telebirr: '0911 22 33 44', telebirrName: 'Yuii Shop', rate: '150', price_starter: '2900', price_growth: '5900', price_pro: '', password: PW };
// Telegram in small: what was sent, and the secret of each bot.
export function tg(w, g = { sent: [], edits: [], secret: '', n: 100, away: null }) {
  w.telegram = ({ path, body }) => {
    const m = path.split('/').at(-1); if (g.away) return g.away(m, body); if (m === 'getMe') return { body: { ok: true, result: { id: Number(path.match(/bot(\d+)/)[1]), username: 'weyra_bot' } } };
    if (m === 'setWebhook') g.secret = body.secret_token; if (m === 'sendMessage') { g.sent.push(body); return { body: { ok: true, result: { message_id: ++g.n } } }; } if (m === 'editMessageText') g.edits.push(body); return { body: { ok: true, result: true } };
  }; return g;
}
export async function base(o = {}) {
  const s = await startApp({ env: { ...ENV, SUPPORT_EMAIL: 'help@example.com', ...o.env } }), g = tg(s.world), p = polar(s.world), boss = await s.owner('boss@example.com', { shop: null }), b = await s.owner('owner@example.com'), name = s.app.ai.name;
  const add = (v) => b.post(b.at('/products/new'), { kid: '', kprice: '', kstock: '0', do: 'save', ...v }), kind = (n) => s.db.get("SELECT k.*, p.name product FROM kinds k JOIN products p ON p.id=k.product_id WHERE p.name||CASE WHEN k.name='' THEN '' ELSE ', '||k.name END=? AND p.shop_id=?", n, b.shopId);
  await add({ name: 'Clay pot', kid: ['', ''], kname: ['small', 'large'], kprice: ['450', '1,200'], kstock: ['0', '1'] }); await add({ name: 'Coffee', unit: 'kg', kprice: '800.50' }); await b.post(b.at(`/products/stock/${kind('Clay pot, large').id}`), { stock: 'no' }); await b.post(b.at('/products/settings'), { asks: ['order', 'visit'], currency: 'ETB', sure: 'ETB' });
  assert.equal((await b.post(b.at('/pay'), { telebirr: '0911 22 33 44', telebirrName: 'Weyra Home', cash: 'yes', password: PW })).status, 303);
  s.app.ai.name = 'fake'; costTest(s, 0.1); assert.equal((await boss.post('/admin/transfers', SET)).status, 303); await boss.post('/admin/polar'); s.app.ai.name = name;
  await b.post(b.at('/telegram'), { token: TOKEN }); let u = 1;
  // Telegram brings the same message again until it hears "200", like the real one. `at` is another process than the one it was set up in.
  const bring = async (x, at = s.base, id = u++) => { const body = JSON.stringify({ update_id: id, ...x }), key = b.shop ? s.db.get('SELECT key FROM shops WHERE id=?', b.shopId).key : ''; const r = await fetch(`${at}/tg/${key}`, { method: 'POST', headers: { 'content-type': 'application/json', 'x-telegram-bot-api-secret-token': g.secret }, body }); return r.status; };
  const write = (id, text, more = {}) => ({ message: { message_id: ++g.n, chat: { id, type: 'private' }, from: { id, first_name: `P${id}`, language_code: 'en' }, text, ...more } }), press = (id, data) => ({ callback_query: { id: 'c', from: { id, first_name: `P${id}`, language_code: 'en' }, data, message: { message_id: 7, text: 'x', chat: { id, type: 'private' } } } });
  const say = async (...a) => { const k = g.sent.length; await bring(write(...a)); await s.app.bots.idle(); return g.sent.slice(k); }, tap = async (...a) => { const k = g.sent.length; await bring(press(...a)); await s.app.bots.idle(); return g.sent.slice(k); };
  await say(999, `/start ${(await b.get(b.at('/telegram'))).html.match(/start=(owner_[\w-]+)/)[1]}`);
  const order = (at, v = {}, ip = '10.1.1.1') => fetch(`${at}/w/v1/${b.shop().key}/order`, { method: 'POST', headers: { origin: 'https://weyra.example', 'content-type': 'application/json', 'x-forwarded-for': ip }, body: JSON.stringify({ lang: 'en', idem: IDEM, kind: 'order', currency: 'ETB', name: 'Sara', phone: '0911 23 45 67', place: 'Bole', lines: [{ kind: kind('Clay pot, small').id, count: 2 }], total: 90000, ...v }) });
  const ask = (at, question, chat, ip = '10.1.1.1') => fetch(`${at}/w/v1/${b.shop().key}/ask`, { method: 'POST', headers: { origin: 'https://weyra.example', 'content-type': 'application/json', 'x-forwarded-for': ip }, body: JSON.stringify({ question, chat, lang: 'en' }) });
  const hook = (at, id, now) => { const body = JSON.stringify({ type: 'subscription.created', data: { customer: { external_id: b.account().external_id } } }); return fetch(`${at}/webhooks/polar`, { method: 'POST', headers: { 'content-type': 'application/json', ...sign(body, now, { id, secret: SECRET }) }, body }); };
  const quote = async (plan = 'starter', months = 3) => { s.app.ai.name = 'fake'; const h = (await b.get(`/app/billing/transfer?plan=${plan}&months=${months}`)).html; s.app.ai.name = name; return /name="quote" value="([^"]+)"/.exec(h)[1]; };
  return { s, db: s.db, g, p, o: b, boss, kind, bring, write, press, say, tap, order, ask, hook, quote, copy: (d) => copyOf(s, d) };
}
// The outside for one run: nothing of an earlier run is in it.
export async function outside(x) { const w = await fakeWorld(), g = tg(w, { sent: [], edits: [], secret: x.g.secret, n: 1000, away: null }), p = polar(w); for (const [k, v] of Object.entries(x.p.products)) p.products[k] = v; return { w, g, p, mails: () => [...new Map(w.of('email').map((c) => [c.headers['idempotency-key'], c.body])).values()] }; }
// The AI over the network, in small: it finds the fact about delivery and nothing else. `away` stands for any trouble with it.
export function aiOf(w, v = { away: null }) {
  const fill = (s) => (s.anyOf ? fill(s.anyOf[0]) : s.type === 'object' ? Object.fromEntries(Object.entries(s.properties).map(([k, x]) => [k, fill(x)])) : s.type === 'array' ? [] : s.type === 'boolean' ? true : s.enum ? s.enum[0] : '');
  w.ai = ({ body }) => {
    if (v.away) return v.away(); const schema = body.response_format.json_schema.schema, d = fill(schema), all = body.messages.map((m) => m.content), last = typeof all.at(-1) === 'string' ? all.at(-1) : '', id = /"(fact_\d+)", ?(?:"topic": ?)?"Delivery"/.exec(all.filter((x) => typeof x === 'string').join('\n'))?.[1];
    if (d.lines) Object.assign(d, { more: false, lines: [['Shiro', '120 birr'], ['Tibs', '350 birr']].map(([name, price]) => ({ name, size: '', price, unit: '', sold_out: false, clear: true })) });
    if ('kind' in d) Object.assign(d, { language: 'en' }, id && !/lamp|chair|do you sell/i.test(last) ? { kind: 'answer', fact_ids: [id], about: 'delivery', yes: '', answer: 'We deliver anywhere in Addis Ababa in 1 to 2 days for 150 birr.' } : { kind: 'unknown', fact_ids: [], ...('about' in d ? { about: 'other', yes: '' } : {}) });
    if ('supported' in d) d.supported = true; if ('match' in d) Object.assign(d, { wants: 'w', decides: 'd', says: 's', match: true, wrong: 'nothing' });
    return { body: { choices: [{ finish_reason: 'stop', message: { content: JSON.stringify(d) } }], usage: { prompt_tokens: 1000, completion_tokens: 100 } } };
  }; return v;
}
export const AI_ENV = (w) => ({ AI_PROVIDER: 'openai-compatible', AI_COMPATIBLE_URL: `${w.url}/ai/v1`, AI_COMPATIBLE_KEY: 'k', AI_MODEL: 'm', AI_TIMEOUT_MS: '1500' });
