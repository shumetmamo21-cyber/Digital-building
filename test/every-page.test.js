// Every page and every form of the app, found by following the links like a person does: as a visitor, as a shop owner and as the owner of the app. No link
// may lead nowhere, no page may break or show a word of the code, and no form may break, however it is filled in.
import test from 'node:test';
import assert from 'node:assert/strict';
import { JSDOM } from 'jsdom';
import { costTest, secondTest, stamp } from './helpers.js';
import { bot, IDEM, two } from './shop.js';

const PW = 'correct horse battery', DAY = 86400000, ODD = /undefined|\[object |\bNaN\b|\$\{|Invalid Date/;
const doc = (h) => new JSDOM(h).window.document;
// One address for each kind of page: numbers and long codes in it are left out, and so is the order of what stands behind the question mark.
const kindOf = (u) => { const x = new URL(u, 'http://a'); return x.pathname.replace(/\d+/g, '#').replace(/[\w-]{20,}/g, '*') + (x.search ? `?${[...x.searchParams].map(([k, v]) => `${k}=${/^[a-z]{1,12}$/.test(v) ? v : '#'}`).sort().join('&')}` : ''); };

// An app in the middle of its life: every step done, plans on sale, a shop with everything in it.
async function busy(t) {
  const x = await bot(t, { app: { plans: ['starter', 'growth'], env: { SUPPORT_EMAIL: 'help@me.example', COMPANY_NAME: 'Yuii', LEGAL_COUNTRY: 'Ethiopia' } } }), { s, o, db } = x, boss = await s.owner('boss@example.com', { shop: null });
  s.app.ai = { ...s.app.ai, name: 'anthropic' }; s.app.setup.ownAddress = () => true; s.config.legalReviewed = true; s.app.setup.save({ baseUrl: s.base }); costTest(s); secondTest(s);
  db.run("INSERT OR REPLACE INTO settings(name,value) VALUES('accuracy_test',?)", JSON.stringify({ at: 1, ...stamp(s, 'anthropic'), third: s.config.ai.thirdLook, right: 40, total: 40, unsafe: 0, down: 0, cost: 0, problems: [], can: 40, answered: 39, rounds: [1, 2, 3].map(() => ({ right: 40, total: 40, unsafe: 0, down: 0 })), model: `anthropic/${s.config.ai.model}` }));
  await boss.post('/admin/transfers', { on: 'yes', telebirr: '0911 22 33 44', telebirrName: 'Yuii', bank0: '', number0: '', name0: '', rate: '150', price_starter: '2900', price_growth: '5900', price_pro: '', password: PW });
  assert.equal((await boss.post('/admin/open', { open: 'yes' })).headers.get('location'), '/admin?ok=opened');
  await two(x); await x.on('order', 'visit', 'stay'); db.run("DELETE FROM facts WHERE topic='Opening hours' AND shop_id=?", o.shopId); await o.post(o.at('/page'), { line: 'Handmade things', phone: '0911 23 45 67', place: 'Bole Road', shown: ['products', 'hours', 'place', 'phone'], from1: '08:30', to1: '18:00', listed: 'yes', do: 'save' }); await o.post(o.at('/page/turn'), { on: 'yes' }); assert.equal(db.get('SELECT count(*) n FROM pages').n, 1);
  for (let i = 0; i < 4; i++) await x.order({ total: 80050, lines: [{ kind: x.kind('Coffee').id, count: 1 }], idem: IDEM(), phone: `0911 23 45 6${i}`, email: 'c@example.com' });
  await x.order({ kind: 'visit', place: '', day: '2026-12-23', time: '15:00', lines: [] }); await x.order({ kind: 'stay', place: '', day: '2026-12-24', nights: 2, people: 2, lines: [] });
  const ids = db.all('SELECT id FROM orders ORDER BY id').map((r) => r.id); await o.post(o.at(`/requests/${ids[0]}`), { from: 'new', to: 'confirmed' }); await o.post(o.at(`/requests/${ids[1]}`), { from: 'new', to: 'cancelled' }); await o.post(o.at(`/requests/${ids[2]}`), { from: 'new', to: 'confirmed' }); await o.post(o.at(`/requests/${ids[2]}`), { from: 'confirmed', to: 'done' });
  const first = (await s.widget(o.shop(), 'ask', { question: 'How much is delivery?' })).data; await s.widget(o.shop(), 'ask', { question: 'Do you repair watches?', chat: first.chat }); await s.widget(o.shop(), 'ask', { question: 'Do you sell umbrellas?' });
  await o.post(o.at('/posts/new'), { text: 'New pots are here', when: '2026-12-25T10:00', channels: ['telegram'], do: 'plan' });
  await o.post('/app/billing/transfer', { quote: /name="quote" value="([^"]+)"/.exec((await o.get('/app/billing/transfer?plan=starter&months=1')).html)[1], ref: 'CIF8K2M9QX' });
  await o.post('/support', { message: 'How do I change my price list?', email: 'owner@example.com' });
  const other = await s.owner('new@example.com', { shop: 'Second', website: '' }); s.clock.t += 2 * DAY; await s.app.jobs.tick?.();
  return { ...x, boss, other };
}
async function walk(who, start, { most = 400 } = {}) {
  const seen = new Set(), pages = [], todo = start.map((u) => [u, 'the start']), bad = [];
  while (todo.length && pages.length < most) {
    const [u, from] = todo.shift(), k = kindOf(u); if (seen.has(k)) continue; seen.add(k);
    const r = await who.get(u);
    if ([302, 303].includes(r.status)) { const l = r.headers.get('location'); if (l.startsWith('/')) todo.push([l, u]); continue; }
    if (r.status !== 200) { bad.push(`${u} (from ${from}): ${r.status}`); continue; }
    if (!/text\/html/.test(r.headers.get('content-type'))) continue;
    const d = doc(r.html); pages.push({ u, d });
    const shown = d.body.cloneNode(true); shown.querySelectorAll('script,textarea,pre,code').forEach((e) => e.remove()); if (ODD.test(shown.textContent)) bad.push(`${u} shows ${ODD.exec(shown.textContent)[0]}`);
    if (!d.querySelector('h1') && !/^\/c\/[\w-]+\/chat/.test(u)) bad.push(`${u}: no heading`);
    const twice = [...d.querySelectorAll('[id]')].map((e) => e.id).filter((id, i, a) => a.indexOf(id) !== i); if (twice.length) bad.push(`${u}: the id ${twice[0]} stands there twice`);
    for (const a of d.querySelectorAll('a[href]')) { const h = a.getAttribute('href'); if (h.startsWith('#')) { if (h.length > 1 && !d.getElementById(h.slice(1))) bad.push(`${u}: ${h} is not on the page`); } else if (h.startsWith('/')) { const [p, hash] = h.split('#'); if (p !== '/logout') todo.push([p || u, u]); if (hash && p === u && !d.getElementById(hash)) bad.push(`${u}: #${hash} is not on the page`); } }
  }
  return { pages, bad };
}
// What a form would send as it stands, and the same with odd things in it.
const LONG = `ጤና "<b>&'\u0000 😀 ${'x'.repeat(300)}`;
function fill(f, how) {
  const out = {}, add = (k, v) => { out[k] = k in out ? [].concat(out[k], v) : v; };
  for (const e of f.querySelectorAll('input,select,textarea')) {
    const n = e.getAttribute('name'), ty = e.getAttribute('type') || ''; if (!n || n === '_csrf' || ty === 'file' || e.disabled) continue;
    if (ty === 'checkbox' || ty === 'radio') { if (e.checked || (how === 'odd' && ty === 'checkbox')) add(n, e.value || 'on'); continue; }
    if (e.tagName === 'SELECT') { add(n, how === 'odd' ? 'constructor' : e.value); continue; }
    if (ty === 'hidden') { add(n, how === 'odd' && n !== 'quote' ? '__proto__' : e.value); continue; }
    add(n, how === 'odd' ? LONG : how === 'empty' ? '' : ty === 'password' ? PW : e.value || { email: 'x@example.com', number: '3', date: '2026-12-28', time: '10:00', tel: '0911223344', url: 'https://example.com' }[ty] || 'Some words');
  }
  return out;
}
async function press(s, who, pages, role) {
  const seen = new Set(), bad = [], list = [], tried = new Set(), CARDS = /admin\/payments/, hash = who.email && who.account().pass_hash;
  for (const { u, d } of pages) for (const f of d.querySelectorAll('form')) {
    const a = f.getAttribute('action') || u, post = (f.getAttribute('method') || 'get').toLowerCase() === 'post'; if (!a.startsWith('/') || CARDS.test(a)) continue; // That form picks the real address of the card service, and no test calls it.
    const buttons = [...f.querySelectorAll('button')].filter((b) => (b.getAttribute('type') || 'submit') === 'submit'), k = `${post} ${kindOf(a)} ${[...f.querySelectorAll('[name]')].map((e) => e.name).join()}`; if (seen.has(k)) continue; seen.add(k);
    list.push({ u, f, a, post, buttons: buttons.length ? buttons : [null] });
  }
  // What ends something goes last: signing out, deleting, closing.
  const last = (x) => (/logout/.test(x.a) ? 3 : /account\/(?:delete|close)|\/delete$|paused?|sessions|password/.test(x.a) ? 2 : /admin\/(?:open|address|details|sale|restore|email|ai|telegram|two)/.test(x.a) ? 1 : 0);
  const turns = ['filled', 'empty', 'odd'].flatMap((how) => list.map((x) => ({ how, ...x }))).filter((x) => !(last(x) > 1 && x.how === 'filled') && !/\/lang/.test(x.a)).sort((x, y) => (last(x) > 1) - (last(y) > 1) || 0);
  let gone = false;
  for (const { how, u, f, a, post, buttons } of turns) {
    // Whoever was signed out by the form before signs in again.
    if (gone && who.email && (await who.get('/app/account')).status !== 200) { if (!who.account()) break; s.db.run('UPDATE accounts SET pass_hash=? WHERE email=?', hash, who.email); who.jar.clear(); await who.raw('/login', { email: who.email, password: PW }); if ((await who.get('/app/account')).status !== 200) break; }
    tried.add(`${how} ${kindOf(a)}`);
    for (const b of buttons) {
      const v = fill(f, how), name = b?.getAttribute('name'); if (name) v[name] = b.value;
      const to = b?.getAttribute('formaction') || a, r = post ? await who.post(to, v) : await who.get(`${to}?${new URLSearchParams(Object.entries(v).map(([p, q]) => [p, [].concat(q)[0]]))}`);
      gone = r.status === 401 || last({ a }) > 1 || /^\/login/.test(r.headers.get('location') || '');
      if (r.status === 422 && how !== 'odd' && !doc(r.html).querySelector('[role=alert]')) bad.push(`${role}: ${to}, ${how}: says no and not why`);
      if (r.status >= 500) bad.push(`${role}: ${to} (on ${u}), ${how}, ${name}=${b?.value}: ${r.status}`);
      else if (/text\/html/.test(r.headers.get('content-type') || '') && r.html) { const t = doc(r.html).body; t.querySelectorAll('script,textarea,pre,code').forEach((e) => e.remove()); if (ODD.test(t.textContent.replaceAll('constructor', ''))) bad.push(`${role}: ${to}, ${how}: shows ${ODD.exec(t.textContent)[0]}`); }
      else if ([302, 303].includes(r.status)) { const l = r.headers.get('location'); if (l.startsWith('/')) { const g = await who.get(l); if (g.status >= 400 && how === 'filled') bad.push(`${role}: ${to}, ${how}, leads to ${l}: ${g.status}`); if (g.status >= 500) bad.push(`${role}: ${to}, ${how}, leads to ${l}: ${g.status}`); } }
    }
  }
  return { n: list.length, bad, tried: tried.size };
}

for (const lang of ['en', 'am', 'om']) test(`every link leads somewhere, and no form breaks the app (${lang})`, async (t) => {
  const x = await busy(t), { s, o, boss } = x, out = s.browser(), all = [];
  for (const b of [out, o, boss]) await b.get(`/?lang=${lang}`);
  for (const [who, role, start] of [[out, 'visitor', ['/', '/login', '/signup', `/c/${o.shop().key}`]], [o, 'shop owner', ['/app', o.at('')]], [boss, 'owner of the app', ['/admin']]]) {
    const w = await walk(who, start); all.push(...w.bad.map((b) => `${role}: ${b}`)); if (process.env.SAY) console.log(role, w.pages.length, 'pages');
    if (lang === 'en') { const p = await press(s, who, w.pages, role); all.push(...p.bad); if (process.env.SAY) console.log(role, p.n, 'forms'); }
  }
  assert.deepEqual([...new Set(all)], []);
});

test('nobody opens a page or sends a form of somebody else: not another shop owner, not a visitor, and only the owner of the app gets into Admin', async (t) => {
  const x = await busy(t), { s, o, boss, other } = x, out = s.browser(), before = () => JSON.stringify([s.db.all("SELECT * FROM shops WHERE id=?", o.shopId), ...['facts', 'products', 'orders', 'questions', 'chats', 'posts', 'channels', 'pages'].map((n) => s.db.all(`SELECT * FROM ${n} WHERE shop_id=?`, o.shopId)), s.db.all('SELECT name,value FROM settings ORDER BY name'), s.db.all('SELECT id,email,free,paused_at,hand_plan FROM accounts ORDER BY id'), s.db.all('SELECT id,status FROM transfers')]);
  const mine = (await walk(o, ['/app', o.at('')])).pages.filter(({ u }) => u.startsWith(`/app/s/${o.shopId}`)), admin = (await walk(boss, ['/admin'])).pages.filter(({ u }) => u.startsWith('/admin')), was = before(), bad = []; let n = 0;
  assert.ok(mine.length > 40 && admin.length > 15, `${mine.length} ${admin.length}`);
  for (const [who, name, pages] of [[other, 'another owner', mine], [other, 'a shop owner', admin], [out, 'a visitor', mine], [out, 'a visitor', admin]]) for (const { u, d } of pages) {
    const shut = (r) => [401, 403, 404].includes(r.status) || ([302, 303].includes(r.status) && /^\/login/.test(r.headers.get('location'))), r = await who.get(u); n++; if (!shut(r)) bad.push(`${name} opens ${u}: ${r.status}`); if (/0911 23 45 6|umbrellas/.test(r.html)) bad.push(`${name} reads something on ${u}`);
    for (const f of d.querySelectorAll('form')) { const a = f.getAttribute('action') || u; if ((f.getAttribute('method') || '').toLowerCase() !== 'post' || !/^\/(?:app\/s|admin)\//.test(a)) continue; const q = await who.post(a, fill(f, 'filled')); n++; if (!shut(q)) bad.push(`${name} sends ${a}: ${q.status}`); }
  }
  assert.deepEqual(bad, []); assert.equal(before(), was, 'nothing changed'); assert.ok(n > 250, `${n}`);
});
