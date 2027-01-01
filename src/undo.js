// Takes a delete back for one minute. What was deleted stands only in the memory of the app until then, never in the
// database or in a copy of it. After the minute, or when the app starts again, it is gone for good.
import { randomToken } from './crypto.js';
import { syncAll } from './products.js';

export const UNDO_MS = 60000;
// How much is kept at most, for one account and for all. A delete that has no room is a delete without "Undo".
const MOST = 2000, MOST_EACH = 20, PHOTOS = 150e6, PHOTOS_EACH = 25e6;
export function undo(app) {
  const { db } = app, kept = new Map();
  // Links to something that is deleted too, such as two facts that belong together. They come back when their other half does.
  let apart = [];
  const clean = () => { const now = app.now(); for (const [key, k] of kept) if (k.until <= now && !k.held) kept.delete(key); apart = apart.filter((a) => a.until > now); };
  const take = (table, where, ...v) => ({ table, rows: db.all(`SELECT * FROM ${table} WHERE ${where}`, ...v) });
  const insert = (table, r) => { const c = Object.keys(r); db.run(`INSERT INTO ${table}(${c.join(',')}) VALUES(${c.map(() => '?').join(',')})`, ...Object.values(r)); };
  const put = ({ table, rows }) => { for (const r of rows) insert(table, r); };
  const there = (table, id) => !!db.get(`SELECT 1 FROM ${table} WHERE id=?`, id);
  const HALVES = { pairs: [['facts', 'a'], ['facts', 'b']], askers: [['questions', 'question_id'], ['chats', 'chat_id']] };
  const join = ({ table, rows }) => {
    for (const r of rows) {
      const [[one, a], [two, b]] = HALVES[table];
      if (!there(one, r[a]) || !there(two, r[b])) apart.push({ table, row: r, until: app.now() + UNDO_MS });
      else if (!db.get(`SELECT 1 FROM ${table} WHERE ${a}=? AND ${b}=?`, r[a], r[b])) insert(table, r);
    }
  };
  const rejoin = () => { const all = apart; apart = []; for (const { table, row, until } of all) { join({ table, rows: [row] }); const last = apart.at(-1); if (last?.row === row) last.until = until; } };
  // Somebody asked the same again in the meantime. Then the owner answers it once.
  const oneOf = (id) => {
    const q = db.get("SELECT * FROM questions WHERE id=? AND status='open' AND reason!='wrong' AND norm!=''", id), same = q && db.get("SELECT id FROM questions WHERE shop_id=? AND norm=? AND id!=? AND status='open' AND reason!='wrong' ORDER BY id LIMIT 1", q.shop_id, q.norm, id);
    if (!same) return;
    db.run('UPDATE OR IGNORE askers SET question_id=? WHERE question_id=?', same.id, id); db.run('UPDATE questions SET times=times+?, created_at=min(created_at, ?) WHERE id=?', q.times, q.created_at, same.id); db.run('DELETE FROM questions WHERE id=?', id);
  };

  // Each of these is called before the delete, and gives back how to undo it, or nothing when it can't be undone.
  const pairsOf = (ids) => take('pairs', `a IN (${ids}) OR b IN (${ids})`);
  const HOW = {
    fact(shop, f) { const fact = take('facts', 'id=?', f.id), pairs = pairsOf(String(Number(f.id))); return () => { put(fact); join(pairs); }; },
    product(shop, p) {
      const ids = `SELECT id FROM kinds WHERE product_id=${Number(p.id)}`, facts = take('facts', `kind_id IN (${ids})`);
      const all = [take('products', 'id=?', p.id), take('kinds', 'product_id=?', p.id), facts, take('services', `kind_id IN (${ids})`)], waits = take('waits', `kind_id IN (${ids})`), pairs = pairsOf(facts.rows.map((f) => f.id).join(',') || '0'), lines = db.all(`SELECT rowid id, kind_id kind FROM order_lines WHERE kind_id IN (${ids})`);
      return () => {
        all.forEach(put); put({ table: 'waits', rows: waits.rows.filter((w) => app.waits.still(w)) }); join(pairs);
        for (const l of lines) db.run('UPDATE order_lines SET kind_id=? WHERE rowid=? AND kind_id IS NULL', l.kind, l.id);
        // The currency may have changed in this minute, and then the prices read differently.
        const now = db.get('SELECT * FROM shops WHERE id=?', shop.id); if (now.currency !== shop.currency) syncAll(db, now, app.now());
      };
    },
    post(shop, p) {
      const post = take('posts', 'id=?', p.id), targets = take('targets', 'post_id=?', p.id);
      // A reminder that is on its way by email can't be followed any more once it is deleted.
      if (targets.rows.some((r) => r.status === 'mailing')) return null;
      return () => {
        // Nothing waits for a channel that was removed since. A planned post with nowhere left to go is a draft.
        const left = targets.rows.filter((r) => { const c = db.get('SELECT removed_at FROM channels WHERE id=?', r.channel_id); return c && (r.status !== 'waiting' || !c.removed_at); }), [row] = post.rows;
        insert('posts', row.status === 'planned' && !left.length ? { ...row, status: 'draft', due_at: null } : row); put({ table: 'targets', rows: left });
      };
    },
    question(shop, q) { return (at) => { if (!db.run("UPDATE questions SET status='open', closed_at=NULL WHERE id=? AND status='dismissed' AND closed_at>=?", q.id, at).changes) throw new Error('changed since'); oneOf(q.id); }; },
    // The name, phone number and place of a customer in a request.
    details(shop, where, ...v) {
      const old = db.all(`SELECT id, name, phone, place, note, ref, email, said FROM orders WHERE wiped_at IS NULL AND ${where}`, ...v);
      return (at) => { for (const o of old) db.run('UPDATE orders SET name=?, phone=?, place=?, note=?, ref=?, email=?, said=?, wiped_at=NULL WHERE id=? AND wiped_at>=?', o.name, o.phone, o.place, o.note, o.ref, o.email, o.said, o.id, at); };
    },
    chat(shop, c) {
      const mine = `id IN (SELECT question_id FROM askers WHERE chat_id=${Number(c.id)}) AND (SELECT count(*) FROM askers WHERE question_id=questions.id)=1`, [old] = take('chats', 'id=?', c.id).rows, details = HOW.details(shop, 'chat_id=?', c.id);
      const messages = take('messages', 'chat_id=?', c.id), questions = take('questions', mine), askers = take('askers', 'chat_id=?', c.id), carts = take('carts', 'chat_id=?', c.id), notes = take('bot_notes', `question_id IN (SELECT id FROM questions WHERE ${mine})`);
      const orders = db.all('SELECT id FROM orders WHERE chat_id=?', c.id), asked = db.all('SELECT id FROM questions WHERE chat_id=?', c.id);
      return (at) => {
        // On Telegram, the same person may have written again. Then answers go to that chat, and this one is only for reading.
        const now = db.get('SELECT id FROM chats WHERE token_hash=?', old.token_hash), to = now?.id || c.id;
        insert('chats', now ? { ...old, token_hash: randomToken(), tg_chat: null } : old); put(messages); put(questions); if (!now) put(carts);
        join({ table: 'askers', rows: askers.rows.map((r) => ({ ...r, chat_id: to })) });
        if (db.get('SELECT 1 FROM bots WHERE shop_id=?', shop.id)) put(notes);
        for (const o of orders) db.run('UPDATE orders SET chat_id=? WHERE id=? AND chat_id IS NULL', to, o.id);
        for (const q of asked) db.run('UPDATE questions SET chat_id=? WHERE id=? AND chat_id IS NULL', c.id, q.id);
        details(at); for (const q of questions.rows) oneOf(q.id);
      };
    },
  };
  const bytes = (list) => list.reduce((sum, [, k]) => sum + (k.pic?.length || 0), 0);
  const self = {
    // what: a name from the list above. go(): deletes. room(): says in plain words why it can't come back, such as a full plan.
    // Gives the key for "Undo", '' for a delete that can't be undone, and false when nothing was deleted.
    remove(ctx, shop, what, thing, go, { name = '', room, photo, most = Infinity, to, list = to } = {}) {
      clean();
      const back = HOW[what](shop, ...(Array.isArray(thing) ? thing : [thing])), pic = photo && app.posts.readPhoto(shop.id, photo)?.data, at = app.now();
      if (go() === false) return false;
      if (!back) return '';
      const size = pic?.length || 0, mine = () => [...kept].filter(([, k]) => k.account === ctx.account.id);
      while (mine().length >= MOST_EACH) kept.delete(mine()[0][0]);
      while (size && mine().some(([, k]) => k.pic) && bytes(mine()) + size > PHOTOS_EACH) kept.delete(mine().find(([, k]) => k.pic)[0]);
      // When the room for all is used up, whoever holds the most gives up the oldest. So a few can't take it from everybody.
      const biggest = () => { const sums = new Map(); for (const [, k] of kept) if (k.pic) sums.set(k.account, (sums.get(k.account) || 0) + k.pic.length); const [who] = [...sums].sort((a, b) => b[1] - a[1])[0] || []; return [...kept].find(([, k]) => k.pic && k.account === who)?.[0]; };
      while (size && bytes([...kept]) + size > PHOTOS && biggest()) kept.delete(biggest());
      if (kept.size >= MOST) { const sums = new Map(); for (const [, k] of kept) sums.set(k.account, (sums.get(k.account) || 0) + 1); const [who] = [...sums].sort((a, b) => b[1] - a[1])[0]; kept.delete([...kept].find(([, k]) => k.account === who)[0]); }
      const key = randomToken();
      kept.set(key, { name: String(name).slice(0, 60), account: ctx.account.id, until: app.now() + UNDO_MS, at, back, room, pic, photo, most, shop: shop.id, to, list });
      setTimeout(clean, UNDO_MS + 500).unref();
      return key;
    },
    left(key, account) { const k = kept.get(key); return k && k.account === account ? Math.max(0, k.until - app.now()) : 0; },
    name: (key) => kept.get(key)?.name || '',
    // Gives { to, ok } for the page to open next.
    async back(key, account) {
      clean();
      const k = kept.get(key);
      if (!k || k.account !== account) return { ok: 'undolate' };
      // It counts when it was pressed, also when something else of this shop is being saved first.
      k.held = true;
      try { return await app.inTurn(k.shop, () => self.put(key, k)); } finally { k.held = false; clean(); }
    },
    async put(key, k) {
      const heavy = k.pic && !app.posts.readPhoto(k.shop, k.photo) && app.posts.photoBytes(k.shop) + k.pic.length > k.most;
      // It is still there after that. The owner can make room, and try again within the minute.
      if (heavy || await k.room?.()) return { to: k.list, ok: `undofull&undo=${key}` };
      // A prepared shop may have gone over to its owner in this minute. Nobody changes anything in the shop of somebody else.
      if (db.get('SELECT account_id a FROM shops WHERE id=?', k.shop)?.a !== k.account) { kept.delete(key); return { to: '/app', ok: 'undolate' }; }
      // A second press in the same moment finds nothing.
      if (!kept.delete(key)) return { to: k.list, ok: 'undolate' };
      try { db.tx(() => { k.back(k.at); rejoin(); if (k.pic) app.posts.putBack(k.shop, k.photo, k.pic); }); return { to: k.to, ok: 'undone' }; } catch (e) { app.log('undo_failed', { why: String(e.code || e.message).slice(0, 60) }); return { to: k.list, ok: 'undolate' }; }
    },
    // A customer was deleted for good. What was deleted of them a moment before must not come back either.
    drop(shopId) { for (const [key, k] of kept) if (k.shop === shopId) kept.delete(key); },
    stop() { kept.clear(); apart = []; },
    size: () => kept.size,
  };
  return self;
}
