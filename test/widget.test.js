// Runs the real chat box script inside a simulated web page, against the real app.
import test from 'node:test';
import assert from 'node:assert/strict';
import { JSDOM } from 'jsdom';
import { startApp } from './helpers.js';

async function openPage(s, shop, { attrs = '', html = '', lang = 'en', store, query = false } = {}) {
  const code = await (await fetch(`${s.base}/widget.js`)).text();
  const where = query ? `src="${s.base}/widget.js?shop=${shop.key}"` : `src="${s.base}/widget.js" data-shop="${shop.key}"`;
  const dom = new JSDOM(`<!doctype html><html lang="${lang}"><body>${html}<script id="w" ${where} ${attrs}></script></body></html>`, { url: 'https://weyra.example/', runScripts: 'outside-only', pretendToBeVisual: true });
  const { window } = dom;
  window.fetch = (u, o = {}) => fetch(u, { ...o, signal: undefined, headers: { ...o.headers, origin: 'https://weyra.example' } });
  if (store) window.localStorage.setItem(`shop-chat-${shop.key}`, store);
  window.eval(code);
  const until = async (f, what) => {
    for (let i = 0; i < 200; i++) {
      const v = f();
      if (v) return v;
      await new Promise((r) => setTimeout(r, 10));
    }
    throw new Error(`Never happened: ${what}`);
  };
  const host = await until(() => window.document.querySelector('[data-shop-chat]'), 'the chat box appears');
  const root = host.shadowRoot;
  const $ = (q) => root.querySelector(q), $$ = (q) => [...root.querySelectorAll(q)];
  const submit = (form) => form.dispatchEvent(new window.Event('submit', { bubbles: true, cancelable: true }));
  const say = async (text) => {
    const n = $$('.m').length;
    $('#q').value = text;
    submit($('form.form'));
    await until(() => $$('.m').length >= n + 2 && !$('.dots') && !$('.form .go').disabled, `an answer to ${text}`);
    return $$('.m').at(-1);
  };
  return { window, root, $, $$, say, submit, until, click: (e) => e.dispatchEvent(new window.MouseEvent('click', { bubbles: true })), stored: () => window.localStorage.getItem(`shop-chat-${shop.key}`) };
}

test('open, ask, get an answer, vote, close', async (t) => {
  const s = await startApp(); t.after(s.stop);
  const o = await s.owner();
  await o.post(o.at('/settings'), { name: 'Weyra <b>Home</b>', domains: 'weyra.example', timezone: 'UTC', language: 'auto', color: '#ffb400', chat_on: 'yes', suggestions: 'How much is delivery?' });
  const p = await openPage(s, o.shop()); t.after(() => p.window.close());
  assert.ok(p.$('.box').hidden);
  p.click(p.$('.fab'));
  assert.ok(!p.$('.box').hidden); assert.ok(p.$('.fab').hidden); assert.equal(p.root.activeElement.id, 'q');
  assert.equal(p.$('.head b').textContent, 'Weyra <b>Home</b>', 'a name is text, never code');
  assert.equal(p.$('.root').style.getPropertyValue('--i'), '#12151c');
  p.click(p.$('.sug button'));
  await p.until(() => p.$('.rate'), 'an answer');
  assert.match(p.$$('.m').at(-1).textContent, /150 birr/); assert.ok(!p.$('.sug'));
  p.click(p.$$('.rate button')[1]);
  await p.until(() => s.db.get("SELECT 1 FROM questions WHERE reason='wrong'"), 'the vote arrives');
  assert.match(p.$('.rate').textContent, /told the shop/);
  p.window.document.body.dispatchEvent(new p.window.KeyboardEvent('keydown', { key: 'Escape', bubbles: true, composed: true }));
  assert.ok(p.$('.box').hidden, 'Escape works wherever the focus is'); assert.equal(p.root.activeElement, p.$('.fab'));
});

test('an unknown question offers email, and the reply shows on the next visit', async (t) => {
  const s = await startApp(); t.after(s.stop);
  const o = await s.owner(), p = await openPage(s, o.shop(), { attrs: 'data-open' }); t.after(() => p.window.close());
  const m = await p.say('Do you wrap gifts?');
  assert.ok(m.classList.contains('passed'));
  const mail = p.$('form.mail');
  p.$('#mail').value = 'nope'; p.submit(mail);
  await p.until(() => /check that email/.test(mail.textContent), 'a hint');
  p.$('#mail').value = 'v@example.com'; p.submit(mail);
  await p.until(() => /can now email you/.test(mail.textContent), 'thanks');
  assert.equal(s.db.get('SELECT contact FROM chats').contact, 'v@example.com');
  await o.post(o.at(`/questions/${s.db.get('SELECT id FROM questions').id}`), { reply: 'Yes, for <i>free</i>.' });
  const p2 = await openPage(s, o.shop(), { attrs: 'data-open', store: p.stored() }); t.after(() => p2.window.close());
  const r = await p2.until(() => p2.$('.m.owner'), 'the reply');
  assert.equal(r.textContent, 'Reply from the shopYes, for <i>free</i>.');
  assert.equal(p2.$$('.m').length, 4);
});

test('faults: a forgotten chat, a flood, a lost connection', async (t) => {
  const s = await startApp(); t.after(s.stop);
  const o = await s.owner(), p = await openPage(s, o.shop(), { attrs: 'data-open', store: '{"chat":"gone"}' }); t.after(() => p.window.close());
  await p.until(() => p.stored() === '{}', 'the old chat is forgotten');
  for (let i = 0; i < 12; i++) await p.say('hi');
  const err = p.$('.box > .err');
  p.$('#q').value = 'one more'; p.submit(p.$('form.form'));
  await p.until(() => !err.hidden, 'a message');
  assert.match(err.textContent, /wait a minute/); assert.equal(p.$('#q').value, 'one more', 'the question is kept');
  p.window.fetch = () => Promise.reject(new TypeError('offline'));
  p.submit(p.$('form.form'));
  await p.until(() => /didn't go through/.test(err.textContent), 'a message');
});

test('Arabic runs from right to left, Amharic has its own labels, and a page can hold the chat', async (t) => {
  const s = await startApp(); t.after(s.stop);
  const o = await s.owner();
  const a = await openPage(s, o.shop(), { lang: 'ar' });
  const b = await openPage(s, o.shop(), { lang: 'am-ET', html: '<div id="here"></div>', attrs: 'data-inline="here"' });
  const c = await openPage(s, o.shop(), { query: true });
  t.after(() => [a, b, c].forEach((x) => x.window.close()));
  assert.equal(a.$('.root').dir, 'rtl');
  assert.ok(b.window.document.querySelector('#here > [data-shop-chat]')); assert.ok(!b.$('.fab'));
  assert.equal(b.$('.form .go').textContent, 'ይላኩ');
  await b.until(() => b.$('.m'), 'the welcome');
  assert.ok(c.$('.fab'), 'the key can also stand in the address');
});
test('themes that hide empty boxes, such as Shopify’s, do not hide the chat', async (t) => {
  const s = await startApp(); t.after(s.stop);
  const o = await s.owner(), p = await openPage(s, o.shop(), { html: '<style>div:empty{display:none}</style>' }); t.after(() => p.window.close());
  const host = p.window.document.querySelector('[data-shop-chat]');
  assert.equal(host.style.getPropertyPriority('display'), 'important'); assert.equal(p.window.getComputedStyle(host).display, 'block');
});
test('a reply shows once, also when a new question starts during a look-up', async (t) => {
  const s = await startApp(); t.after(s.stop);
  const o = await s.owner(), p = await openPage(s, o.shop(), { attrs: 'data-open' }); t.after(() => p.window.close());
  const timers = [], real = p.window.setTimeout; let asked = 0;
  p.window.setTimeout = (f, ms) => (ms >= 15000 && ms <= 20000 ? timers.push(f) : real.call(p.window, f, ms));
  const fetch1 = p.window.fetch; p.window.fetch = async (u, x) => { if (String(u).endsWith('/updates')) { asked++; await new Promise((r) => setTimeout(r, 300)); } return fetch1(u, x); };
  await p.say('Do you wrap gifts?'); const first = timers.pop()(); await p.say('Do you sell old bicycles?');
  await o.post(o.at(`/questions/${s.db.get('SELECT id FROM questions ORDER BY id').id}`), { reply: 'Yes, we do.' });
  await first; const again = timers.splice(0); assert.equal(again.length, 1, 'one round at a time'); await again[0]();
  assert.equal(p.$$('.m.owner').length, 1); assert.equal(asked, 2);
});
