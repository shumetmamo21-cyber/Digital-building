// A shop with products for the tests, and its Telegram bot.
import assert from 'node:assert/strict';
import { startApp } from './helpers.js';

export const IDEM = () => Array.from({ length: 24 }, () => Math.floor(Math.random() * 16).toString(16)).join('');
export async function shop(t, o = {}) {
  const s = await startApp(o.app); t.after(s.stop); const b = await s.owner('owner@example.com', { zone: 'Africa/Addis_Ababa', ...o.owner });
  const add = (v) => b.post(b.at('/products/new'), { kid: '', kprice: '', kstock: '0', do: 'save', ...v }), kind = (name) => s.db.get("SELECT k.*, p.name product FROM kinds k JOIN products p ON p.id=k.product_id WHERE p.name||CASE WHEN k.name='' THEN '' ELSE ', '||k.name END=?", name);
  const fact = (name) => s.db.get('SELECT * FROM facts WHERE kind_id=?', kind(name)?.id ?? 0), on = (...asks) => b.post(b.at('/products/settings'), { asks, currency: 'ETB', sure: 'ETB' });
  const order = (v, more) => s.widget(b.shop(), 'order', { lang: 'en', idem: IDEM(), kind: 'order', currency: 'ETB', name: 'Sara', phone: '0911 23 45 67', place: 'Bole, near the church', ...v }, more);
  return { s, o: b, db: s.db, add, kind, fact, on, order };
}
export const two = async (x) => { await x.add({ name: 'Clay pot', about: 'Handmade', kid: ['', ''], kname: ['small', 'large'], kprice: ['450', '1,200'], kstock: ['0', '1'] }); await x.add({ name: 'Coffee', unit: 'kg', kprice: '800.50' }); };

// ---- Telegram
const TOKEN = `12345678:${'a'.repeat(35)}`;
export async function bot(t, o) {
  const x = await shop(t, o), g = { sent: [], edits: [], quiet: [], n: 100, u: 1 }, { s, o: owner } = x; let secret = '';
  s.world.telegram = ({ path, body }) => { const m = path.split('/').at(-1); if (m === 'getMe') return { body: { ok: true, result: { id: 12345678, username: 'weyra_bot' } } }; if (m === 'setWebhook') secret = body.secret_token; if (m === 'sendMessage' && g.fail) return { status: 403, body: { ok: false, error_code: 403, description: 'Forbidden: bot was blocked by the user' } }; if (m === 'sendMessage') { g.sent.push(body); return { body: { ok: true, result: { message_id: ++g.n } } }; } if (m === 'editMessageText') g.edits.push(body); if (m === 'editMessageReplyMarkup') g.quiet.push(body); return { body: { ok: true, result: true } }; };
  await owner.post(owner.at('/telegram'), { token: TOKEN });
  const raw = (u) => fetch(`${s.base}/tg/${owner.shop().key}`, { method: 'POST', headers: { 'content-type': 'application/json', 'x-telegram-bot-api-secret-token': secret }, body: JSON.stringify({ update_id: g.u++, ...u }) }).then(async (r) => { assert.equal(r.status, 200); await s.app.bots.idle(); });
  const from = (id, lang) => ({ id, first_name: `P${id}`, language_code: lang });
  return { ...x, g, write: async (id, text, { lang = 'en', ...more } = {}) => { const k = g.sent.length; await raw({ message: { message_id: ++g.n, chat: { id, type: 'private' }, from: from(id, lang), text, ...more } }); return g.sent.slice(k); }, press: async (id, data, lang = 'en') => { const k = g.sent.length; await raw({ callback_query: { id: 'c', from: from(id, lang), data, message: { message_id: 7, text: 'before', chat: { id, type: 'private' } } } }); return g.sent.slice(k); } };
}
export const keys = (m) => m.reply_markup.inline_keyboard.flat().map((b) => b.callback_data);
