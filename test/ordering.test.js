// The ordering part of the chat box, inside a simulated web page, against the real app.
import test from 'node:test';
import assert from 'node:assert/strict';
import { startApp } from './helpers.js';
import { openPage } from './page.js';

// It comes as a second script. The simulated page doesn't load scripts by itself, so this does it.
async function openOrders(s, shop, o) {
  const p = await openPage(s, shop, { attrs: 'data-open', ...o }), code = await (await fetch(`${s.base}/order.js`)).text();
  const head = p.window.document.head, add = head.append.bind(head);
  let loads = 0;
  head.append = (e) => {
    if (!String(e.src || '').endsWith('/order.js')) return add(e);
    loads++;
    if (p.broken) return e.onerror();
    p.window.eval(code);
    return e.onload();
  };
  const press = (text) => { const b = p.$$('button').find((x) => x.textContent === text); assert.ok(b, `no button "${text}"`); p.click(b); };
  const type = (id, v) => { const f = p.$(`#f-${id}`); assert.ok(f, id); f.value = v; f.dispatchEvent(new p.window.Event('input', { bubbles: true })); };
  return Object.assign(p, { press, type, loads: () => loads });
}
const stock = async (s, o, ...asks) => {
  const add = (v) => o.post(o.at('/products/new'), { kid: '', kname: '', kprice: '', kstock: '0', do: 'save', ...v });
  await add({ name: 'Clay pot', about: 'Handmade', kid: ['', ''], kname: ['small', 'large'], kprice: ['450', '1200'], kstock: ['0', '1'] });
  await add({ name: 'Coffee', unit: 'kg', kprice: '800.50' });
  await add({ name: 'Gift wrap' });
  s.db.run("UPDATE kinds SET stock=0 WHERE name='large'");
  await o.post(o.at('/products/settings'), { asks, currency: 'ETB' });
};
const orders = (s) => s.db.get('SELECT count(*) n FROM orders').n;

test('a customer picks products, sees the total, sends the order, and takes it back', async (t) => {
  const s = await startApp(); t.after(s.stop);
  const o = await s.owner(); await stock(s, o, 'order');
  const p = await openOrders(s, o.shop()); t.after(() => p.window.close());
  assert.equal(p.loads(), 0, 'nothing extra is loaded before somebody orders');
  assert.deepEqual(p.$$('.acts button').map((b) => b.textContent), ['See products and order']);
  // The connection breaks once: a message, and the next press works.
  p.broken = true; p.press('See products and order');
  await p.until(() => !p.$('.err').hidden && p.$('.err').textContent, 'a message'); p.broken = false;
  p.press('See products and order'); await p.until(() => p.$('.pan h2'), 'the list');
  assert.equal(p.root.activeElement, p.$('.pan h2')); assert.equal(p.$('.log').hidden, true); assert.equal(p.$('form.form').hidden, true);
  assert.equal(p.$$('.goods li').length, 3); assert.match(p.$('.goods').textContent, /Clay pot.*Handmade.*small.*450 birr.*large.*1,200 birr.*Sold out/);
  const step = (sign, name) => p.$$('.step button').find((b) => b.textContent === sign && b.getAttribute('aria-label').includes(name));
  assert.equal(step('+', 'large'), undefined, 'what is sold out has no button');
  const total = () => p.$('.sum b').textContent;
  assert.equal(p.$('.sum .go').disabled, true); assert.equal(total(), '0 birr');
  p.click(step('+', 'small')); p.click(step('+', 'small')); p.click(step('+', 'Coffee')); assert.equal(total(), '1,700.50 birr');
  p.click(step('−', 'Coffee')); p.click(step('−', 'Coffee')); assert.equal(total(), '900 birr');
  p.click(step('+', 'Coffee')); p.click(step('+', 'Gift wrap')); assert.equal(total(), '1,700.50 birr'); assert.ok(p.$('.sum .soft'), 'it says that a price is still open');
  p.click(p.$('.sum .go')); await p.until(() => p.$('#f-name'), 'the form');
  assert.match(p.$('.req').textContent, /2 × Clay pot, small: 900 birr/); assert.equal(p.$('#f-day'), null);
  // What is wrong is marked and gets the cursor. What was typed stays.
  p.type('name', 'Sara'); p.type('phone', '12'); p.type('place', 'Bole'); p.submit(p.$('.pan form'));
  await p.until(() => p.$('#f-phone').getAttribute('aria-invalid') === 'true', 'the phone is marked');
  assert.equal(p.root.activeElement, p.$('#f-phone')); assert.equal(p.$('#f-name').value, 'Sara'); assert.equal(orders(s), 0);
  // The price changes while the customer types: they see the new total first, and their details stay.
  s.db.run("UPDATE kinds SET price=50000 WHERE name='small'"); p.type('phone', '0911234567'); p.submit(p.$('.pan form'));
  await p.until(() => p.$('.sum') && total() === '1,800.50 birr', 'the new total');
  await p.until(() => p.$('.pan .err'), 'why it came back'); assert.equal(orders(s), 0);
  p.click(p.$('.sum .go')); await p.until(() => p.$('#f-name'), 'the form again');
  assert.deepEqual(['name', 'phone', 'place'].map((k) => p.$(`#f-${k}`).value), ['Sara', '0911234567', 'Bole']);
  const form = p.$('.pan form'); p.submit(form); p.submit(form); await p.until(() => p.$('.m.order'), 'the order shows in the talk');
  assert.equal(orders(s), 1, 'two presses are one order'); assert.equal(s.db.get('SELECT total FROM orders').total, 180050);
  assert.match(p.$('.m.order').textContent, /request 101 is with the shop/); assert.equal(p.$('.log').hidden, false); assert.equal(p.$('.pan'), null);
  p.click(p.$$('.acts button').at(-1)); await p.until(() => p.$('.pan .tag.new'), 'the list of requests');
  p.click(p.$('.pan .req button')); await p.until(() => p.$('.pan .tag.cancelled'), 'it shows as cancelled');
  assert.equal(s.db.get('SELECT status FROM orders').status, 'cancelled'); assert.equal(p.loads(), 2);
});

test('a day and time in the chat box, in Amharic, and a stay from right to left', async (t) => {
  const s = await startApp(); t.after(s.stop);
  const o = await s.owner('owner@example.com', { zone: 'Africa/Addis_Ababa' }); await stock(s, o, 'visit', 'stay');
  const p = await openOrders(s, o.shop(), { lang: 'am' }); t.after(() => p.window.close());
  assert.equal(p.$$('.acts button').length, 2); assert.doesNotMatch(p.$('.acts').textContent, /[a-z]/i);
  p.click(p.$('.acts button')); await p.until(() => p.$('#f-day'), 'the form');
  assert.ok(p.$('#f-time')); assert.equal(p.$('#f-place'), null, 'no place is asked, because it is not needed'); assert.ok(p.$('#f-day').min < p.$('#f-day').max);
  assert.equal([...p.$('#f-what').options].length, 4, 'nothing, and the three that are in stock');
  assert.doesNotMatch(p.$('.pan').textContent.replace(/Clay pot|small|Coffee|Gift wrap|\bAM\b|\bPM\b/g, ''), /[a-z]{3}/i);
  p.type('name', 'ሀና'); p.type('phone', '0911234567'); p.type('day', p.$('#f-day').max); p.type('time', '15:00'); p.submit(p.$('.pan form'));
  await p.until(() => p.$('.m.order'), 'the request shows');
  const r = s.db.get('SELECT * FROM orders'); assert.deepEqual([r.kind, r.time, r.status, r.lang, r.place || ''], ['visit', '15:00', 'new', 'am', '']);
  const q = await openOrders(s, o.shop(), { lang: 'ar' }); t.after(() => q.window.close());
  q.click(q.$$('.acts button')[1]); await q.until(() => q.$('#f-nights'), 'the stay');
  assert.ok(q.$('.pan').closest('[dir=rtl]')); assert.equal(q.$('#f-phone').dir, 'ltr');
  q.click(q.$('.bk')); assert.equal(q.$('.pan'), null); assert.equal(q.$('.log').hidden, false);
});
