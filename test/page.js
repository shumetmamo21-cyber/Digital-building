// Opens a simulated web page with the real chat box script in it.
import assert from 'node:assert/strict';
import { JSDOM } from 'jsdom';

export async function openPage(s, shop, { attrs = '', html = '', lang = 'en', store, query = false, at = 'https://weyra.example/' } = {}) {
  const code = await (await fetch(`${s.base}/widget.js`)).text();
  const where = query ? `src="${s.base}/widget.js?shop=${shop.key}"` : `src="${s.base}/widget.js" data-shop="${shop.key}"`;
  const dom = new JSDOM(`<!doctype html><html lang="${lang}"><body>${html}<script id="w" ${where} ${attrs}></script></body></html>`, { url: at, runScripts: 'outside-only', pretendToBeVisual: true });
  const { window } = dom;
  window.fetch = (u, o = {}) => fetch(u, { ...o, signal: undefined, headers: { ...o.headers, origin: new URL(at).origin } });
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

// It comes as a second script. The simulated page doesn't load scripts by itself, so this does it.
export async function openOrders(s, shop, o) {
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
