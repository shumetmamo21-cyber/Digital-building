// The chat box for a shop's website. Add it with one line:
// <script src="https://YOUR-APP/widget.js" data-shop="KEY" async></script>
(() => {
  const tag = document.currentScript || document.querySelector('script[data-shop][src*="/widget.js"],script[src*="/widget.js?shop="]');
  const key = tag && (tag.getAttribute('data-shop') || new URL(tag.src, location.href).searchParams.get('shop'));
  if (!key || window.__shopChat) return;
  window.__shopChat = true;
  const base = new URL(tag.src, location.href).origin;
  const inlineIn = tag.getAttribute('data-inline');
  const wanted = tag.getAttribute('data-lang') || document.documentElement.lang || navigator.language || 'en';
  const store = 'shop-chat-' + key;
  let mem = null;
  const load = () => { try { return JSON.parse(localStorage.getItem(store)) || {}; } catch { return mem || {}; } };
  const save = (v) => { mem = v; try { localStorage.setItem(store, JSON.stringify(v)); } catch { /* private mode: memory only */ } };
  let state = load();

  const api = async (path, body) => {
    const ctl = new AbortController(), timer = setTimeout(() => ctl.abort(), 70000);
    try {
      const r = await fetch(`${base}/w/v1/${encodeURIComponent(key)}/${path}`, body ? { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body), signal: ctl.signal } : { signal: ctl.signal });
      const data = await r.json().catch(() => ({}));
      if (!r.ok) throw Object.assign(new Error(data.error || 'failed'), { status: r.status });
      return data;
    } finally { clearTimeout(timer); }
  };
  // Text always goes in as text, never as HTML.
  const el = (name, attrs, ...kids) => {
    const e = document.createElement(name);
    for (const [k, v] of Object.entries(attrs || {})) {
      if (k.startsWith('on')) e.addEventListener(k.slice(2), v);
      else if (v === true) e.setAttribute(k, '');
      else if (v !== false && v !== null && v !== undefined) e.setAttribute(k, v);
    }
    e.append(...kids.filter((k) => k !== null && k !== undefined && k !== false));
    return e;
  };
  const CSS = `
:host{all:initial}
*{box-sizing:border-box}
.root{--c:#0a5cff;--i:#fff;font:16px/1.45 system-ui,-apple-system,"Segoe UI",Roboto,"Noto Sans","Noto Sans Ethiopic",sans-serif;color:#12151c;text-align:start}
button,input{font:inherit;color:inherit;margin:0}
button{cursor:pointer}
[hidden]{display:none!important}
:focus-visible{outline:3px solid #ffb400;outline-offset:2px}
.fab{position:fixed;bottom:max(18px,env(safe-area-inset-bottom));right:18px;z-index:2147483000;display:flex;align-items:center;gap:9px;min-height:52px;padding:0 20px 0 16px;border:0;border-radius:26px;background:var(--c);color:var(--i);font-weight:650;box-shadow:0 6px 22px rgba(18,21,28,.28)}
.left .fab{right:auto;left:18px}
.fab svg{width:22px;height:22px;flex:none}
.box{position:fixed;z-index:2147483001;right:18px;bottom:18px;width:380px;max-width:calc(100vw - 24px);height:min(620px,calc(100dvh - 36px));background:#fff;border-radius:18px;box-shadow:0 12px 48px rgba(18,21,28,.3);display:flex;flex-direction:column;overflow:hidden}
.left .box{right:auto;left:18px}
.inline .box{position:static;width:100%;max-width:none;height:100%;min-height:420px;box-shadow:none;border-radius:inherit}
@media(max-width:480px){.root:not(.inline) .box{inset:0;width:100%;max-width:none;height:100dvh;border-radius:0}}
.head{display:flex;align-items:center;gap:10px;background:var(--c);color:var(--i);padding:12px 8px 12px 16px;min-height:60px}
[dir=rtl] .head{padding:12px 16px 12px 8px}
.head b{flex:1;font-size:18px;line-height:1.25;overflow-wrap:anywhere}
.x{width:44px;height:44px;border:0;border-radius:10px;background:none;color:inherit;display:grid;place-items:center;flex:none}
.x svg{width:20px;height:20px}
.log{flex:1;overflow-y:auto;padding:14px;display:flex;flex-direction:column;gap:9px;overscroll-behavior:contain}
.m{max-width:88%;padding:10px 14px;border-radius:16px;background:#eef1f7;align-self:flex-start;white-space:pre-line;overflow-wrap:anywhere}
.m.me{align-self:flex-end;background:var(--c);color:var(--i)}
.m.passed{background:#fff3d6}
.m.owner{background:#e2f6ea}
.m small{display:block;font-weight:650;font-size:13px;margin-bottom:2px}
.rate{align-self:flex-start;display:flex;align-items:center;gap:4px;font-size:14px;color:#4c5361;margin-top:-4px;padding-inline-start:6px;min-height:36px}
.rate button{border:0;background:none;color:#12151c;text-decoration:underline;padding:6px 8px;min-height:36px;border-radius:8px}
.mail{align-self:stretch;background:#fff3d6;border-radius:16px;padding:12px 14px}
.mail label{display:block;font-weight:650;margin-bottom:6px}
.line{display:flex;gap:8px}
.line input{flex:1;min-width:0;min-height:44px;border:1px solid #8a92a3;border-radius:11px;padding:8px 12px;background:#fff;font-size:16px}
.go{min-height:44px;border:0;border-radius:11px;background:var(--c);color:var(--i);font-weight:650;padding:8px 16px}
.go:disabled{opacity:.6;cursor:default}
.sug{display:flex;flex-wrap:wrap;gap:7px}
.sug button{border:1px solid #8a92a3;background:#fff;border-radius:20px;padding:8px 14px;min-height:40px;text-align:start}
.dots{display:inline-flex;gap:4px;align-items:center;min-height:22px}
.dots i{width:7px;height:7px;border-radius:50%;background:#4c5361;animation:b 1s infinite alternate}
.dots i:nth-child(2){animation-delay:.2s}.dots i:nth-child(3){animation-delay:.4s}
@keyframes b{to{opacity:.25}}
@media(prefers-reduced-motion:reduce){.dots i{animation:none}}
.form{padding:10px 12px;border-top:1px solid #dfe3ea}
.foot{display:flex;flex-wrap:wrap;justify-content:space-between;gap:2px 12px;padding:0 14px 10px;font-size:12.5px;line-height:1.35;color:#4c5361}
.foot a{color:inherit}
.err{color:#b3140e;font-weight:600;font-size:14.5px;margin:0;padding:0 14px 8px}
.sr{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%);white-space:nowrap}`;
  const icon = (d) => {
    const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    s.setAttribute('viewBox', '0 0 24 24'); s.setAttribute('fill', 'none'); s.setAttribute('stroke', 'currentColor'); s.setAttribute('stroke-width', '2.2'); s.setAttribute('stroke-linecap', 'round'); s.setAttribute('stroke-linejoin', 'round'); s.setAttribute('aria-hidden', 'true');
    const p = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    p.setAttribute('d', d); s.append(p);
    return s;
  };

  const build = (cfg) => {
    const T = cfg.text, inline = inlineIn && document.getElementById(inlineIn);
    const host = document.createElement('div');
    host.setAttribute('data-shop-chat', '');
    // Many shop themes, Shopify's among them, hide every empty box on the page. This box only looks empty to them.
    host.style.setProperty('display', 'block', 'important');
    if (inline) { host.style.height = '100%'; host.style.borderRadius = 'inherit'; }
    const shadow = host.attachShadow({ mode: 'open' });
    try { const sheet = new CSSStyleSheet(); sheet.replaceSync(CSS); shadow.adoptedStyleSheets = [sheet]; } catch { shadow.append(el('style', null, CSS), el('link', { rel: 'stylesheet', href: base + '/widget.css' })); }
    const root = el('div', { class: `root ${cfg.side === 'left' ? 'left' : ''} ${inline ? 'inline' : ''}`, dir: cfg.rtl ? 'rtl' : 'ltr', lang: cfg.lang });
    root.style.setProperty('--c', cfg.color);
    root.style.setProperty('--i', cfg.ink);
    const log = el('div', { class: 'log', role: 'log', 'aria-live': 'polite', tabindex: '0', 'aria-label': cfg.name });
    const input = el('input', { id: 'q', type: 'text', maxlength: '500', autocomplete: 'off', enterkeyhint: 'send', placeholder: T.placeholder, 'aria-label': T.placeholder });
    const send = el('button', { class: 'go', type: 'submit' }, T.send);
    const err = el('p', { class: 'err', role: 'alert', hidden: true });
    const fab = el('button', { class: 'fab', type: 'button', 'aria-haspopup': 'dialog', onclick: () => open() }, icon('M21 12a8 8 0 0 1-8 8H4l2-3.2A8 8 0 1 1 21 12z'), T.open);
    const close = el('button', { class: 'x', type: 'button', 'aria-label': T.close, onclick: () => shut() }, icon('M6 6l12 12M18 6L6 18'));
    const box = el('div', { class: 'box', role: inline ? 'region' : 'dialog', 'aria-label': cfg.name, hidden: !inline },
      el('div', { class: 'head' }, el('b', null, cfg.name), inline ? null : close), log, err,
      el('form', { class: 'form line', onsubmit: (e) => { e.preventDefault(); ask(input.value); } }, input, send),
      el('div', { class: 'foot' }, el('span', null, T.ai), cfg.badge ? el('a', { href: cfg.badge.url, target: '_blank', rel: 'noopener' }, cfg.badge.label) : null));
    root.append(box);
    if (!inline) root.append(fab);
    shadow.append(root);
    (inline || document.body).append(host);

    const down = () => { log.scrollTop = log.scrollHeight; };
    const bubble = (cls, text, dir, label) => {
      const m = el('div', { class: `m ${cls}`, dir: dir || 'auto' }, label ? el('small', null, label) : null, text);
      log.append(m); down();
      return m;
    };
    let last = 0, waiting = false, busy = false, timer = 0, loaded = false, isOpen = !!inline;
    const rate = (id) => {
      const done = (text) => { row.replaceChildren(el('span', { role: 'status' }, text)); };
      const vote = (helpful) => () => { done(helpful ? T.notedYes : T.noted); api('rate', { chat: state.chat, id, helpful }).catch(() => {}); if (!helpful) watch(); };
      const row = el('div', { class: 'rate' }, el('span', null, T.helpful), el('button', { type: 'button', onclick: vote(true) }, T.yes), el('button', { type: 'button', onclick: vote(false) }, T.no));
      log.append(row); down();
    };
    const askEmail = () => {
      log.querySelector('.mail')?.remove();
      const field = el('input', { type: 'email', id: 'mail', autocomplete: 'email', required: true, placeholder: T.contactLabel });
      const note = el('p', { class: 'err', role: 'alert', hidden: true });
      const form = el('form', {
        class: 'mail', novalidate: true, onsubmit: async (e) => {
          e.preventDefault(); note.hidden = true;
          try { await api('contact', { chat: state.chat, email: field.value }); form.replaceChildren(el('span', { role: 'status' }, T.contactThanks)); input.focus({ preventScroll: !!inline }); }
          catch (x) { note.textContent = x.status === 422 ? T.contactBad : T.error; note.hidden = false; }
        },
      }, el('label', { for: 'mail' }, T.contactAsk), el('div', { class: 'line' }, field, el('button', { class: 'go', type: 'submit' }, T.contactSend)), note);
      note.style.padding = '6px 0 0';
      log.append(form); down();
    };
    const suggest = () => {
      if (!cfg.suggestions.length) return;
      log.append(el('div', { class: 'sug' }, ...cfg.suggestions.map((s) => el('button', { type: 'button', onclick: () => ask(s) }, s))));
    };
    // Looks for the owner's reply while the box is open and a question is waiting.
    // Each start gets a number, so an older round that is still running stops by itself.
    let round = 0;
    const watch = () => { const mine = ++round; waiting = true; clearTimeout(timer); timer = setTimeout(() => check(mine), 15000); };
    const check = async (mine) => {
      if (mine !== round || !waiting || !isOpen || !state.chat) return;
      if (!document.hidden) {
        try {
          const r = await api('updates', { chat: state.chat, after: last });
          for (const m of r.messages) if (m.id > last) { last = Math.max(last, m.id); bubble('owner', m.body, 'auto', T.reply); }
        } catch (e) { if (e.status === 404) { waiting = false; return; } }
      }
      if (mine === round) timer = setTimeout(() => check(mine), 20000);
    };
    const ask = async (text) => {
      const q = text.trim();
      if (!q || busy) return;
      busy = true; send.disabled = true; err.hidden = true; input.value = '';
      log.querySelector('.sug')?.remove();
      const mine = bubble('me', q);
      const dots = bubble('', '');
      dots.append(el('span', { class: 'dots', role: 'status' }, el('i'), el('i'), el('i'), el('span', { class: 'sr' }, T.thinking)));
      down();
      try {
        const r = await api('ask', { chat: state.chat, question: q, lang: cfg.lang });
        state = { chat: r.chat }; save(state);
        dots.remove();
        bubble(r.status === 'passed' ? 'passed' : '', r.answer, r.rtl ? 'rtl' : 'auto');
        if (r.status === 'answered' || r.status === 'partial') rate(r.id);
        if (r.status === 'passed' || r.status === 'partial') { watch(); if (r.canEmail) askEmail(); }
      } catch (e) {
        dots.remove(); mine.remove(); input.value = q;
        err.textContent = e.status === 429 ? T.slow : e.status === 413 ? T.long : e.status === 403 ? T.off : T.error;
        err.hidden = false;
      }
      busy = false; send.disabled = false;
      if (isOpen) input.focus({ preventScroll: !!inline });
    };
    const start = async () => {
      if (loaded) return;
      loaded = true;
      bubble('', cfg.welcome);
      if (!state.chat) return suggest();
      try {
        const h = await api('history', { chat: state.chat });
        for (const m of h.messages) {
          last = Math.max(last, m.id);
          bubble(m.role === 'visitor' ? 'me' : m.role === 'owner' ? 'owner' : m.status === 'passed' ? 'passed' : '', m.body, 'auto', m.role === 'owner' ? T.reply : '');
          if (m.status === 'passed' || m.status === 'partial') waiting = true;
        }
        if (!h.messages.length) suggest();
        if (waiting) watch();
      } catch (e) { if (e.status === 404) { state = {}; save(state); } suggest(); }
    };
    const open = () => { isOpen = true; box.hidden = false; fab.hidden = true; start(); input.focus(); if (waiting) watch(); };
    const shut = () => { isOpen = false; box.hidden = true; fab.hidden = false; clearTimeout(timer); fab.focus(); };
    if (!inline) document.addEventListener('keydown', (e) => { if (isOpen && e.key === 'Escape' && !e.defaultPrevented) shut(); });
    if (inline) start();
    if (tag.hasAttribute('data-open') && !inline) open();
  };

  const go = () => api(`config?lang=${encodeURIComponent(wanted)}`).then((cfg) => { if (cfg.on) build(cfg); }).catch((e) => console.warn('Shop chat did not start:', e.message));
  if (document.body) go(); else addEventListener('DOMContentLoaded', go);
})();
