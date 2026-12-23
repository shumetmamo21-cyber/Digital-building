// Opens a simulated web page with the real chat box script in it.
import { JSDOM } from 'jsdom';

export async function openPage(s, shop, { attrs = '', html = '', lang = 'en', store, query = false } = {}) {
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
