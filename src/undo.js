// Takes a delete back for one minute. What was deleted stands only in the memory of the app until then, never in the
// database or in a copy of it. After the minute, or when the app starts again, it is gone for good.
import { randomToken } from './crypto.js';
import { syncAll } from './products.js';

export const UNDO_MS = 60000;
const MOST = 500, MOST_EACH = 20, MOST_PHOTOS = 60e6;
export function undo(app) {
  const { db } = app, kept = new Map();
  const clean = () => { for (const [key, k] of kept) if (k.until <= app.now()) kept.delete(key); };
  const take = (table, where, ...v) => ({ table, rows: db.all(`SELECT * FROM ${table} WHERE ${where}`, ...v) });
  // `if` leaves out a row whose other half was deleted since, instead of failing.
  const put = ({ table, rows, if: only }) => { for (const r of rows) if (!only || only(r)) { const c = Object.keys(r); db.run(`INSERT INTO ${table}(${c.join(',')}) VALUES(${c.map(() => '?').join(',')})`, ...Object.values(r)); } };
  const there = (table) => (id) => !!db.get(`SELECT 1 FROM ${table} WHERE id=?`, id);

  // Each of these is called before the delete, and gives back how to undo it.
  const pairsOf = (ids) => ({ ...take('pairs', `a IN (${ids}) OR b IN (${ids})`), if: (r) => there('facts')(r.a) && there('facts')(r.b) });
  const HOW = {
    fact(shop, f) { const all = [take('facts', 'id=?', f.id), pairsOf(String(Number(f.id)))]; return () => all.forEach(put); },
    product(shop, p) {
      const ids = `SELECT id FROM kinds WHERE product_id=${Number(p.id)}`, facts = take('facts', `kind_id IN (${ids})`);
      const all = [take('products', 'id=?', p.id), take('kinds', 'product_id=?', p.id), facts, pairsOf(facts.rows.map((f) => f.id).join(',') || '0')], lines = db.all(`SELECT rowid id, kind_id kind FROM order_lines WHERE kind_id IN (${ids})`);
      return () => {
        all.forEach(put);
        for (const l of lines) db.run('UPDATE order_lines SET kind_id=? WHERE rowid=? AND kind_id IS NULL', l.kind, l.id);
        // The currency may have changed in this minute, and then the prices read differently.
        const now = db.get('SELECT * FROM shops WHERE id=?', shop.id); if (now.currency !== shop.currency) syncAll(db, now, app.now());
      };
    },
    post(shop, p) {
      const all = [take('posts', 'id=?', p.id), { ...take('targets', 'post_id=?', p.id), if: (r) => !!db.get('SELECT 1 FROM channels WHERE id=? AND (removed_at IS NULL OR ?)', r.channel_id, r.status === 'waiting' ? 0 : 1) }];
      return () => all.forEach(put);
    },
    question(shop, q) { return (at) => db.run("UPDATE questions SET status='open', closed_at=NULL WHERE id=? AND status='dismissed' AND closed_at>=?", q.id, at).changes || late(); },
    // The name, phone number and place of a customer in a request.
    details(shop, where, ...v) {
      const old = db.all(`SELECT id, name, phone, place, note FROM orders WHERE wiped_at IS NULL AND ${where}`, ...v);
      return (at) => { let n = 0; for (const o of old) n += db.run('UPDATE orders SET name=?, phone=?, place=?, note=?, wiped_at=NULL WHERE id=? AND wiped_at>=?', o.name, o.phone, o.place, o.note, o.id, at).changes; return n; };
    },
    chat(shop, c) {
      const mine = 'SELECT question_id FROM askers WHERE chat_id=?', chat = take('chats', 'id=?', c.id), details = HOW.details(shop, 'chat_id=?', c.id);
      const all = [take('messages', 'chat_id=?', c.id), { ...take('questions', `id IN (${mine}) AND (SELECT count(*) FROM askers WHERE question_id=questions.id)=1`, c.id), if: (q) => !there('questions')(q.id) }, { ...take('askers', 'chat_id=?', c.id), if: (r) => there('questions')(r.question_id) }, take('carts', 'chat_id=?', c.id)];
      const orders = db.all('SELECT id FROM orders WHERE chat_id=?', c.id), asked = db.all('SELECT id FROM questions WHERE chat_id=?', c.id);
      return (at) => {
        // On Telegram, the same person may have written again. Then that is their chat now, and this one is only for reading.
        const [old] = chat.rows, again = db.get('SELECT 1 FROM chats WHERE token_hash=?', old.token_hash);
        put({ table: 'chats', rows: [again ? { ...old, token_hash: randomToken(), tg_chat: null } : old] });
        (again ? all.slice(0, 3) : all).forEach(put);
        for (const o of orders) db.run('UPDATE orders SET chat_id=? WHERE id=? AND chat_id IS NULL', c.id, o.id);
        for (const q of asked) db.run('UPDATE questions SET chat_id=? WHERE id=? AND chat_id IS NULL', c.id, q.id);
        details(at);
      };
    },
  };
  const late = () => { throw new Error('too late'); };
  const self = {
    // what: a name from the list above. go(): deletes. room(): says in plain words why it can't come back, such as a full plan.
    remove(ctx, shop, what, thing, go, { room, photo, to, list = to } = {}) {
      clean();
      const back = HOW[what](shop, ...(Array.isArray(thing) ? thing : [thing])), pic = photo && app.posts.readPhoto(shop.id, photo)?.data;
      const at = app.now();
      if (go() === false) return '';
      const key = randomToken(), mine = [...kept].filter(([, k]) => k.account === ctx.account.id);
      for (const [old] of mine.slice(0, Math.max(0, mine.length - MOST_EACH + 1))) kept.delete(old);
      while (kept.size && (kept.size >= MOST || [...kept.values()].reduce((sum, k) => sum + (k.pic?.length || 0), pic?.length || 0) > MOST_PHOTOS)) kept.delete(kept.keys().next().value);
      kept.set(key, { account: ctx.account.id, until: app.now() + UNDO_MS, at, back, room, pic, photo, shop: shop.id, to, list });
      setTimeout(clean, UNDO_MS + 500).unref();
      return key;
    },
    left(key, account) { const k = kept.get(key); return k && k.account === account ? Math.max(0, k.until - app.now()) : 0; },
    // Gives { to, ok } for the page to open next.
    async back(key, account) {
      clean();
      const k = kept.get(key);
      if (!k || k.account !== account) return { ok: 'undolate' };
      if (await k.room?.()) return { to: k.list, ok: 'undofull' };
      // A second press in the same moment finds nothing.
      if (!kept.get(key)) return { to: k.list, ok: 'undolate' };
      kept.delete(key);
      try { db.tx(() => { k.back(k.at); if (k.pic) app.posts.putBack(k.shop, k.photo, k.pic); }); return { to: k.to, ok: 'undone' }; } catch (e) { app.log('undo_failed', { why: String(e.code || e.message).slice(0, 60) }); return { to: k.list, ok: 'undolate' }; }
    },
    stop: () => kept.clear(),
    size: () => kept.size,
  };
  return self;
}
