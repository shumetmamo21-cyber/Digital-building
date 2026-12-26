// How many busy shops fit on a small server: 0.5 GB of memory and 0.5 GB of disk. On a copy of the app that is made for this and thrown away.
//   node scripts/fits.js          50 busy shops
//   node scripts/fits.js 100      100 busy shops
// A busy shop here: 60 facts, 40 products, and in 90 days 900 chats with 6 messages each, 300 orders and 450 bookings.
// For the memory, start it where the memory really is limited, such as in a container with 512 MB.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createApp } from '../src/app.js';
import { loadConfig } from '../src/config.js';
import { sha256 } from '../src/crypto.js';

const SHOPS = Number(process.argv[2]) || 50, DAY = 86400000, MB = 1048576, dir = fs.mkdtempSync(path.join(os.tmpdir(), 'shop-fits-')), now = Date.now(), date = (ms) => new Date(ms).toISOString().slice(0, 10);
const app = createApp(loadConfig({ BASE_URL: '', DATA_DIR: dir, APP_SECRET: 'fits-test-fits-test-fits-test-fits', AI_PROVIDER: 'standin', EMAIL_PROVIDER: 'log', ADMIN_EMAILS: 'boss@example.com' }), { log: () => {} }), { db } = app;
let most = 0; const look = () => { most = Math.max(most, process.memoryUsage().rss); };
try {
  const put = (sql) => { const s = db.raw.prepare(sql); return (...a) => Number(s.run(...a).lastInsertRowid); }, owners = [];
  const account = put("INSERT INTO accounts(email,pass_hash,verified_at,plan,plan_status,polar_scope,external_id,free,trial_ends_at,created_at) VALUES(?,'x',?,'growth','active','live',?,1,1,?)"), shop = put("INSERT INTO shops(account_id,key,name,timezone,created_at,seen_at,live_at,reported_week,step,trade,asks,currency) VALUES(?,?,?,'Africa/Addis_Ababa',?,?,?,'2000-W01','done','salon','order,visit','ETB')");
  const fact = put('INSERT INTO facts(shop_id,topic,body,created_at,updated_at) VALUES(?,?,?,?,?)'), product = put('INSERT INTO products(shop_id,name,about,created_at,updated_at) VALUES(?,?,?,?,?)'), kind = put('INSERT INTO kinds(product_id,name,price) VALUES(?,?,?)'), chat = put('INSERT INTO chats(shop_id,token_hash,language,created_at,last_at) VALUES(?,?,?,?,?)');
  const said = put("INSERT INTO messages(chat_id,role,body,created_at) VALUES(?,'visitor',?,?)"), told = put("INSERT INTO messages(chat_id,role,body,status,created_at) VALUES(?,'bot',?,'answered',?)"), line = put('INSERT INTO order_lines(order_id,kind_id,name,price,count) VALUES(?,?,?,?,?)');
  const order = put("INSERT INTO orders(shop_id,chat_id,number,idem,kind,status,name,phone,place,day,time,minutes,total,due,currency,pay,ref,token,paid_at,lang,created_at,changed_at,mailed_at) VALUES(?,?,?,?,?,?,'Sara Tesfaye','+251911234567',?,?,?,?,?,?,'ETB',?,?,?,?,'am',?,?,1)"), pay = JSON.stringify({ telebirr: { number: '0911 22 33 44', name: 'Weyra Home' }, banks: [{ bank: 'Commercial Bank of Ethiopia', number: '1000123456789', name: 'Weyra Home PLC' }], cash: true });
  for (let i = 0; i < SHOPS; i++) db.tx(() => {
    const a = account(`owner${i}@example.com`, now - 99 * DAY, `x${i}`, now - 99 * DAY), s = shop(a, `key${i}`, `Shop ${i}`, now - 99 * DAY, now, now - 98 * DAY), kinds = []; owners.push({ a, s });
    for (let f = 0; f < 60; f++) fact(s, `Subject ${f}`, `ነገር ቁጥር ${f} ${f * 7 + 5} ብር ነው፣ በ${(f % 9) + 1} ቀን ይደርሳል። Thing number ${f} costs ${f * 7 + 5} birr and is ready in ${(f % 9) + 1} days.`, now, now);
    for (let p = 0; p < 40; p++) kinds.push(kind(product(s, `Thing ${p}`, 'Made by hand in Addis Ababa, in many colors', now, now), '', 10000 + p * 500));
    db.run('INSERT INTO books(shop_id,data,changed_at) VALUES(?,?,?)', s, JSON.stringify({ hours: Array(7).fill(['09:00', '19:00']), break: null, minutes: 60, places: 3, off: [], auto: true, rooms: false }), now); db.run('INSERT INTO pay(shop_id,data,changed_at) VALUES(?,?,?)', s, pay, now);
    const chats = Array.from({ length: 900 }, (_, c) => { const when = now - (c % 90) * DAY - c * 1000, id = chat(s, sha256(`${i}-${c}`), c % 3 ? 'am' : 'en', when, when); for (let m = 0; m < 3; m++) { said(id, `ነገር ቁጥር ${(c + m) % 60} ስንት ነው? መቼስ ይደርሳል?`, when + m); told(id, `ነገር ቁጥር ${(c + m) % 60} ${((c + m) % 60) * 7 + 5} ብር ነው፣ በ${((c + m) % 9) + 1} ቀን ይደርሳል። ሌላ ነገር ልርዳዎት?`, when + m); } return id; });
    for (let o = 0; o < 750; o++) { const visit = o >= 300, when = now - (o % 90) * DAY, id = order(s, chats[o], 101 + o, `idem-${i}-${o}`, visit ? 'visit' : 'order', o % 7 ? 'done' : 'confirmed', visit ? '' : 'Bole, near the church', visit ? date(now + ((o % 60) - 30) * DAY) : null, visit ? `${String(9 + (o % 9)).padStart(2, '0')}:00` : null, visit ? 60 : null, 50000, 50000, pay, `FT${o}ABCD`, `${i}-${o}-token-token-token`, o % 3 ? when : null, when, when); line(id, kinds[o % 40], `Thing ${o % 40}`, 25000, 2); }
  });
  look(); db.raw.exec('PRAGMA wal_checkpoint(TRUNCATE)'); const file = fs.statSync(path.join(dir, 'app.db')).size; console.log(`${SHOPS} busy shops: a database of ${(file / MB).toFixed(1)} MB, ${(file / MB / SHOPS).toFixed(2)} MB for each.`);
  await new Promise((r) => { app.server.listen(0, '127.0.0.1', r); }); const base = `http://127.0.0.1:${app.server.address().port}`, slow = [];
  const time = async (name, fn) => { const t = performance.now(); await fn(); slow.push([Math.round(performance.now() - t), name]); look(); };
  const get = async (p, cookie = '') => { const r = await fetch(base + p, { headers: { cookie }, redirect: 'manual' }); await r.text(); if (r.status !== 200) throw new Error(`${p}: ${r.status}`); };
  const { a, s } = owners[Math.min(7, SHOPS - 1)], mine = `${app.auth.cookieName}=${app.auth.start(a)}`, S = `/app/s/${s}`;
  for (const p of [S, `${S}/requests`, `${S}/requests?show=finished`, `${S}/bookings`, `${S}/bookings?view=week`, `${S}/report`, `${S}/pay`, `${S}/products`, `${S}/chats`, `${S}/requests/table`, '/app/account/data', '/app/billing']) await time(p.replace(/\/\d+/, '/N'), () => get(p, mine));
  await time('free times', () => get('/w/v1/key7/free?mode=visit&lang=am'));
  await time('200 customers ask within a moment', () => Promise.all(Array.from({ length: 200 }, async (_, i) => { const r = await fetch(`${base}/w/v1/key${i % SHOPS}/ask`, { method: 'POST', headers: { origin: base, 'content-type': 'application/json' }, body: JSON.stringify({ question: 'How much is thing number 7?', lang: 'en' }) }); await r.text(); })));
  for (const [name, fn] of [['weeklyReports', () => app.jobs.weeklyReports()], ['questionMail', () => app.jobs.questionMail()], ['reminders', () => app.bookings.remind()], ['orders', () => app.orders.mail()], ['clean-up', () => app.jobs.cleanup?.()], ['backup', () => app.jobs.backup()]]) await time(`job: ${name}`, async () => fn());
  console.log(`The slowest:\n${slow.sort((x, y) => y[0] - x[0]).slice(0, 9).map(([ms, n]) => `  ${String(ms).padStart(6)} ms  ${n}`).join('\n')}\nMost memory: ${Math.round(most / MB)} MB`);
  // The app keeps seven copies of the database on the same disk, and only two when it gets full. It warns at 80%.
  const each = file / SHOPS, room = 0.8 * 500 * MB; console.log(`On 500 MB, without photos: ${Math.floor(room / (each * 8))} busy shops with seven copies, ${Math.floor(room / (each * 3))} with two copies.`);
} finally { await app.close(); fs.rmSync(dir, { recursive: true, force: true }); }
