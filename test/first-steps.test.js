// The whole way of a new shop owner on a phone, from "Start free" to the first answered question, counted press by press and field by field on the real pages.
// Before 1 January 2027 it was, counted in the same way: with a text 9 presses, 6 fields filled in, and 7 empty fields
// on the way (2ea085d). Now it is 9, 5 and 5. A paper price list had to be typed. With a photo it is 10 presses and 4 fields.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { JSDOM } from 'jsdom';
import { startApp } from './helpers.js';
import { standin } from '../src/ai/standin.js';

// The phone stands in Addis Ababa.
process.env.TZ = 'Africa/Addis_Ababa';
const PW = 'correct horse battery', to = (r) => r.headers.get('location');
// Opens pages like a phone does: with the script of the app, so that what it folds away is not seen. What is pressed and typed is counted, and a required field
// that stays empty stops the way, as it would in a browser.
async function phone(s, b = s.browser()) {
  const n = { presses: 0, fields: 0, empty: 0, path: [] }, js = await (await fetch(`${s.base}/app.js`)).text(); let dom, at;
  const show = async (r, p) => { while (r.status === 303) { p = to(r).replace(s.base, ''); r = await b.get(p); } assert.equal(r.status, 200, p); dom?.window.close(); dom = new JSDOM(r.html, { url: s.base + p, runScripts: 'outside-only', pretendToBeVisual: true }); dom.window.eval(js); at = p; n.path.push(p.replace(/\?.*token.*/, '').replace(/\d+/, ':id')); };
  const visible = (e) => e.type !== 'hidden' && !e.closest('[hidden],[aria-hidden=true]') && !e.closest('details:not([open])');
  return {
    n, b, page: () => dom.window.document, at: () => at, open: async (p) => show(await b.get(p), p),
    async follow(text) { const a = [...dom.window.document.querySelectorAll('a')].find((x) => x.textContent.trim() === text && visible(x)); assert.ok(a, `no link "${text}" on ${at}`); n.presses++; await show(await b.get(a.getAttribute('href')), a.getAttribute('href')); },
    async press(text, typed = {}) {
      const button = [...dom.window.document.querySelectorAll('button')].find((x) => x.textContent.trim() === text && visible(x)); assert.ok(button, `no button "${text}" on ${at}`);
      const form = button.form, all = [...form.elements].filter((e) => e.name), data = new dom.window.FormData(form), left = { ...typed };
      for (const e of all.filter(visible).filter((x) => /^(?:INPUT|SELECT|TEXTAREA)$/.test(x.tagName))) {
        const v = left[e.name]; delete left[e.name]; if (e.type === 'checkbox') { if (v) { n.presses++; data.append(e.name, e.value); } else assert.ok(!e.required || e.checked, `${e.name} has to be ticked`); continue; }
        if (!data.get(e.name) || v !== undefined) n.empty++; if (v !== undefined) { n.fields++; data.set(e.name, v); } assert.ok(!e.required || data.get(e.name), `${e.name} is needed on ${at}`);
      }
      assert.deepEqual(left, {}, 'everything typed has its field'); n.presses++; if (button.name) data.set(button.name, button.value); const body = {}; for (const [k, v] of data) body[k] = body[k] === undefined ? String(v) : [body[k], String(v)].flat(); const p = form.getAttribute('action').replace(s.base, ''); await show(await b.raw(p, body), p);
    },
  };
}
async function begin(s) {
  const p = await phone(s); await p.open('/'); await p.follow('Start free'); await p.press('Create my account', { email: 'hana@example.com', password: PW, agree: true });
  // The link in the email is one press more.
  const link = (await s.mails()).at(-1).text.match(/\/confirm\?token=[\w-]+/)[0]; p.n.presses++; await p.open(link); await p.press('Confirm and sign in');
  await p.press('Continue', { name: 'Hana Kitchen', trade: 'food' }); return p;
}
const answered = (p, re) => { const said = p.page().querySelector('.talk, .answered, main').textContent; assert.match(said, re); assert.match(p.at(), /start\/try/); };

test('with a text: nine presses and five fields from "Start free" to the first answer', async (t) => {
  const s = await startApp(); t.after(s.stop); const p = await begin(s);
  await p.press('Find the facts', { source: 'Opening hours: We are open every day from 8 AM to 9 PM.\nDelivery: We deliver in Addis Ababa for 150 birr.' }); await p.press('Save the ticked facts'); await p.press('When are you open?'); answered(p, /8 AM to 9 PM/);
  assert.ok(p.n.presses <= 9, `${p.n.presses} presses`); assert.ok(p.n.fields <= 5, `${p.n.fields} fields`); assert.ok(p.n.empty <= 5, `${p.n.empty} empty fields`);
  const shop = s.db.get('SELECT * FROM shops ORDER BY id DESC'); assert.equal(shop.trade, 'food'); assert.equal(shop.timezone, 'Africa/Addis_Ababa');
});
test('with a photo of the menu: ten presses and four fields, and every check of the facts and the terms is still there', async (t) => {
  const s = await startApp({ ai: standin(), env: { AI_PROVIDER: 'anthropic', ANTHROPIC_API_KEY: 'sk-made-up', AI_PHOTO_LIST: 'yes' } }); t.after(s.stop); const real = s.app.fetch;
  s.app.fetch = async (u, o) => (String(u?.url || u).includes('api.anthropic.com') ? new Response(JSON.stringify({ id: 'm', type: 'message', role: 'assistant', model: 'x', stop_reason: 'end_turn', content: [{ type: 'text', text: JSON.stringify({ lines: [['Shiro', '120'], ['Tibs', '350']].map(([name, price]) => ({ name, size: '', price, unit: '', sold_out: false, clear: true })), more: false }) }], usage: { input_tokens: 5000, output_tokens: 300 } }), { headers: { 'content-type': 'application/json' } }) : real(u, o));
  const p = await begin(s), input = p.page().querySelector('#list-photo'); assert.ok(p.page().querySelector('label.go[for=list-photo]'), 'the one main button'); assert.equal(p.page().querySelectorAll('main .go').length, 1);
  // Choosing the photo is the one press. The script of the page sends it and opens the list.
  p.n.presses++; const jpg = Buffer.alloc(60); jpg.set([0xff, 0xd8, 0xff, 0xe0, 0, 4, 1, 1, 0xff, 0xc0, 0, 17, 8, 4, 0, 3, 0]); const r = await p.b.raw(input.dataset.list, jpg, { 'content-type': 'application/octet-stream', accept: 'application/json', 'x-csrf': input.dataset.csrf }); await p.open(JSON.parse(r.html).to);
  await p.press('Save these products', { looked: true }); await p.press('What does Shiro cost?'); answered(p, /120 birr/);
  assert.ok(p.n.presses <= 10, `${p.n.presses} presses`); assert.ok(p.n.fields <= 4, `${p.n.fields} fields`); assert.equal(s.db.get("SELECT count(*) n FROM products").n, 2);
});
test('another browser still asks for the password, and the mark of the sign-up opens nothing by itself', async (t) => {
  const s = await startApp(); t.after(s.stop); const b = s.browser(), r = await b.post('/signup', { email: 'hana@example.com', password: PW, agree: 'yes' }), link = (await s.mails()).at(-1).text.match(/\/confirm\?token=([\w-]+)/), mark = b.jar.get('session'), row = () => s.db.get("SELECT verified_at v FROM accounts WHERE email='hana@example.com'").v;
  assert.match(r.headers.get('set-cookie'), /HttpOnly; SameSite=Lax; Max-Age=345600/); assert.match(mark, /^new\./); assert.match(to(await b.get('/app')), /\/login/, 'nobody is signed in by it'); const c = s.browser(), h = (await c.get(link[0])).html; assert.match(h, /The password you chose/); assert.equal((await c.raw('/confirm', { token: link[1] })).status, 422); assert.equal(row(), null);
  // Somebody else signs up with the same address later. The mark of the first browser is worth nothing then, and the one of the second belongs to another mailbox's link.
  const thief = s.browser(); await thief.post('/signup', { email: 'hana@example.com', password: 'another horse battery', agree: 'yes' }); const last = (await s.mails()).at(-1).text.match(/token=([\w-]+)/)[1]; assert.equal((await b.raw('/confirm', { token: last })).status, 422, 'the password is another one now'); assert.match((await b.get(`/confirm?token=${last}`)).html, /The password you chose/); assert.equal(row(), null);
  await b.post('/signup', { email: 'hana@example.com', password: PW, agree: 'yes' }); const mine = (await s.mails()).at(-1).text.match(/token=([\w-]+)/)[1]; assert.equal((await thief.raw('/confirm', { token: mine })).status, 422); assert.equal(row(), null); assert.equal((await b.raw('/confirm', { token: mine, password: 'a wrong password' })).status, 422, 'a typed password still counts'); assert.equal((await b.raw('/confirm', { token: mine })).status, 303); assert.ok(row()); assert.doesNotMatch(b.jar.get('session'), /^new\./);
  // Whoever has an account gets a mark that looks the same, so it tells nobody who has one.
  const d = s.browser(); await d.post('/signup', { email: 'hana@example.com', password: PW, agree: 'yes' }); const other = d.jar.get('session'); assert.equal(other.length, mark.length); assert.match(to(await d.get('/app')), /\/login/);
  // Somebody who is signed in with another account keeps that sign-in.
  const o = await s.owner('o@example.com', { shop: null }), was = o.jar.get('session'); await o.post('/signup', { email: 'x@example.com', password: PW, agree: 'yes' }); assert.equal(o.jar.get('session'), was);
});
test('without the script of the page nothing is folded away, and a mistake opens it again', async (t) => {
  const s = await startApp(); t.after(s.stop); const o = await s.owner('o@example.com', { shop: null }), h = (await o.get('/app/new')).html; assert.match(h, /<details data-fold open>/); const bad = (await o.post('/app/new', { name: 'X', trade: 'food', website: 'nonsense', timezone: 'Africa/Addis_Ababa' })).html; assert.match(bad, /<details open>/); assert.match(bad, /check the website/);
});
