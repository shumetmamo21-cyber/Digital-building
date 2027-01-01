// The chat box for a shop's website. Add it with one line:
// <script src="https://YOUR-APP/widget.js" data-shop="KEY" async></script>
(() => {
  const tag = document.currentScript || document.querySelector('script[data-shop][src*="/widget.js"],script[src*="/widget.js?shop="]');
  const key = tag && (tag.getAttribute('data-shop') || new URL(tag.src, location.href).searchParams.get('shop'));
  if (!key || window.__shopChat) return;
  window.__shopChat = true;
  const base = new URL(tag.src, location.href).origin;
  const inlineIn = tag.getAttribute('data-inline'), bar = tag.hasAttribute('data-bar');
  const store = 'shop-chat-' + key;
  let mem = null;
  const load = () => { try { return JSON.parse(localStorage.getItem(store)) || {}; } catch { return mem || {}; } };
  const save = (v) => { mem = v; try { localStorage.setItem(store, JSON.stringify(v)); } catch { /* private mode: memory only */ } };
  let state = load();
  // The language somebody wrote in the last time counts for more than the language of the phone.
  const wanted = state.lang || tag.getAttribute('data-lang') || document.documentElement.lang || navigator.language || 'en';
  const keepChat = (chat) => { state = Object.assign({}, state, { chat }); save(state); };
  // Another tab of the same shop may have started the chat in the meantime. Both then go on in the same one.
  const current = () => { if (!state.chat) state = load(); return state; };

  const api = async (path, body) => {
    const ctl = new AbortController(), timer = setTimeout(() => ctl.abort(), 70000);
    try {
      const r = await fetch(`${base}/w/v1/${encodeURIComponent(key)}/${path}`, body ? { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body), signal: ctl.signal } : { signal: ctl.signal });
      const data = await r.json().catch(() => ({}));
      if (!r.ok) throw Object.assign(new Error(data.error || 'failed'), { status: r.status, what: data.what, chat: data.chat });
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
  // Quiet and warm, with the shop's own color on what the visitor says and presses. --c is that color, --i the letters on it,
  // and --rl and --rd are an edge for colors that would vanish on the light or the dark look.
  const CSS = `
:host{all:initial}
*{box-sizing:border-box;-webkit-tap-highlight-color:transparent}
.root{--c:#0b5f49;--i:#fff;--rl:transparent;--rd:transparent;--rim:var(--rl);--bg:#fff;--ink:#211a14;--soft:#62564a;--say:#f4f0e8;--line:#e3dbce;--edge:#897c6c;--wait:#fbf0d6;--shop:#e2efe8;--bad:#a3261b;--ring:#211a14;font:16px/1.5 ShopChat,system-ui,-apple-system,"Segoe UI",Roboto,"Noto Sans","Noto Sans Ethiopic",sans-serif;color:var(--ink);text-align:start;color-scheme:light}
.root.dark{--rim:var(--rd);--bg:#1c1712;--ink:#f3ece1;--soft:#b9ac9b;--say:#2b241d;--line:#372e26;--edge:#8f8171;--wait:#3a2d14;--shop:#1b332a;--bad:#f39a88;--ring:#f3ece1;color-scheme:dark}
@media(prefers-color-scheme:dark){.root.auto{--rim:var(--rd);--bg:#1c1712;--ink:#f3ece1;--soft:#b9ac9b;--say:#2b241d;--line:#372e26;--edge:#8f8171;--wait:#3a2d14;--shop:#1b332a;--bad:#f39a88;--ring:#f3ece1;color-scheme:dark}}
button,input{font:inherit;color:inherit;margin:0}
button{cursor:pointer}
[hidden]{display:none!important}
:focus-visible{outline:3px solid var(--ring);outline-offset:2px;box-shadow:0 0 0 2px var(--bg)}
.fab{position:fixed;bottom:max(18px,env(safe-area-inset-bottom));right:18px;z-index:2147483000;display:flex;align-items:center;gap:10px;min-height:56px;max-width:calc(100vw - 36px);padding:8px 22px;padding-inline-start:18px;border:1px solid var(--rim);border-radius:20px;background:var(--c);color:var(--i);font-family:system-ui,-apple-system,"Segoe UI",Roboto,"Noto Sans","Noto Sans Ethiopic",sans-serif;font-weight:650;line-height:1.25;box-shadow:0 10px 30px -8px rgba(33,26,20,.5);transition:transform .16s}
.fab:hover{transform:translateY(-2px)}
.left .fab{right:auto;left:18px}
@media(max-width:1099px){.fab.wide{display:none}}
.fab svg{width:25px;height:25px;flex:none}
.box{position:fixed;z-index:2147483001;right:18px;bottom:18px;width:392px;max-width:calc(100vw - 24px);height:640px;max-height:calc(100% - 36px);background:var(--bg);border:1px solid var(--line);border-radius:24px;box-shadow:0 24px 70px -16px rgba(33,26,20,.45);display:flex;flex-direction:column;overflow:hidden;animation:up .22s cubic-bezier(.2,.7,.3,1)}
.left .box{right:auto;left:18px}
.inline{height:100%}
.inline .box{position:static;width:100%;max-width:none;max-height:none;height:100%;min-height:420px;border:0;box-shadow:none;border-radius:inherit;animation:none}
@media(max-width:480px){.root:not(.inline) .box{top:var(--top,0);right:0;bottom:auto;left:0;width:100%;max-width:none;height:var(--tall,100%);max-height:none;border:0;border-radius:0}}
.head{display:flex;align-items:center;gap:12px;padding:12px 10px 10px;padding-inline-start:16px;min-height:66px}
.face{flex:none;display:grid;place-items:center;width:42px;height:42px;border-radius:14px;border:1px solid var(--rim);background:var(--c);color:var(--i);font-weight:750;font-size:19px;line-height:1}
.head b{flex:1;font-size:18px;font-weight:700;line-height:1.25;letter-spacing:-.01em;overflow-wrap:anywhere;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}
.weave{flex:none;height:6px;border-bottom:1px solid var(--line);background:linear-gradient(45deg,var(--c) 25%,transparent 26%) 0 0/12px 12px repeat-x,linear-gradient(-45deg,var(--c) 25%,transparent 26%) 0 0/12px 12px repeat-x;background-position:0 -6px}
.x{width:46px;height:46px;border:0;border-radius:14px;background:none;color:var(--soft);display:grid;place-items:center;flex:none}
.x:hover{background:var(--say);color:var(--ink)}
.x svg{width:22px;height:22px}
.log{flex:1;overflow-y:auto;padding:18px 16px;display:flex;flex-direction:column;gap:10px;overscroll-behavior:contain;scrollbar-width:thin}
.log:focus-visible{outline-offset:-3px}
.m{max-width:86%;padding:11px 16px;border-radius:20px;border-end-start-radius:6px;background:var(--say);align-self:flex-start;white-space:pre-line;overflow-wrap:anywhere;animation:up .22s cubic-bezier(.2,.7,.3,1)}
.m.me{align-self:flex-end;border:1px solid var(--rim);border-radius:20px;border-end-end-radius:6px;background:var(--c);color:var(--i)}
.m.passed{background:var(--wait)}
.m.owner{background:var(--shop)}
.m small{display:block;font-weight:700;font-size:13.5px;margin-bottom:2px}
.rate{align-self:flex-start;display:flex;flex-wrap:wrap;align-items:center;gap:2px 6px;font-size:14.5px;color:var(--soft);margin-top:-4px;padding-inline-start:6px;min-height:44px}
.rate button{border:1px solid var(--line);background:none;color:var(--ink);padding:4px 14px;min-width:50px;min-height:44px;border-radius:14px;font-weight:600}
.rate button:hover,.sug button:hover{border-color:var(--edge);background:var(--say)}
.mail{align-self:stretch;background:var(--wait);border-radius:20px;padding:14px 16px}
.mail label{display:block;font-weight:650;margin-bottom:8px}
.line{display:flex;gap:8px}
.line input{flex:1;min-width:0;min-height:50px;border:1px solid var(--edge);border-radius:16px;padding:8px 16px;background:var(--bg);font-size:16px}
.line input::placeholder{color:var(--soft);opacity:1}
.line input:focus{outline:2px solid var(--ring);outline-offset:-1px;box-shadow:none}
.go{min-height:50px;border:1px solid var(--rim);border-radius:16px;background:var(--c);color:var(--i);font-weight:650;padding:8px 18px}
.go:disabled{opacity:.6;cursor:default}
.form .go{width:50px;flex:none;padding:0;display:grid;place-items:center;position:relative}
.form .go svg{width:23px;height:23px}
[dir=rtl] .form .go svg{transform:scaleX(-1)}
.sug{display:flex;flex-wrap:wrap;gap:8px;margin-top:4px}
.sug button{border:1px solid var(--edge);background:none;border-radius:16px;padding:8px 16px;min-height:46px;text-align:start;font-weight:550;line-height:1.35}
.dots{display:inline-flex;gap:5px;align-items:center;min-height:24px}
.dots i{width:7px;height:7px;transform:rotate(45deg);background:var(--soft);animation:b 1s infinite alternate}
.dots i:nth-child(2){animation-delay:.2s}.dots i:nth-child(3){animation-delay:.4s}
@keyframes b{to{opacity:.25}}
@keyframes up{from{transform:translateY(10px)}}
@media(max-height:420px){.root:not(.inline) .box{overflow-y:auto}.root:not(.inline) .log{flex:none;overflow:visible}}
@media(prefers-reduced-motion:reduce){*{animation:none!important;transition:none!important}}
.form{padding:12px 14px 10px;border-top:1px solid var(--line)}
.foot{display:flex;flex-wrap:wrap;justify-content:space-between;gap:2px 14px;padding:0 16px max(12px,env(safe-area-inset-bottom));font-size:13px;line-height:1.4;color:var(--soft)}
.foot a{color:inherit;font-weight:600}
.acts{display:flex;gap:8px;overflow-x:auto;scrollbar-width:none;padding:10px 14px 0}.acts button{flex:none;min-height:44px;border:1px solid var(--edge);border-radius:14px;background:none;padding:6px 14px;font-weight:650;font-size:15px}.acts button:hover{background:var(--say)}
.m.order{background:var(--shop)}
.err{color:var(--bad);font-weight:600;font-size:15px;margin:0;padding:0 16px 10px}
.sr{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%);white-space:nowrap}
@media(forced-colors:active){.m,.fab,.go,.face{border:1px solid}}`;
  // Written the long way, because phones from before 2020 don't know the short one.
  const put = (e, ...kids) => { while (e.firstChild) e.removeChild(e.firstChild); e.append(...kids); };
  const icon = (d) => {
    const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    s.setAttribute('viewBox', '0 0 24 24'); s.setAttribute('fill', 'none'); s.setAttribute('stroke', 'currentColor'); s.setAttribute('stroke-width', '2'); s.setAttribute('stroke-linecap', 'round'); s.setAttribute('stroke-linejoin', 'round'); s.setAttribute('aria-hidden', 'true');
    const p = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    p.setAttribute('d', d); s.append(p);
    return s;
  };

  // Our letters are only fetched when somebody opens the chat, and only the kinds that are used. They come the same way as the answers,
  // so a website with strict rules allows them too. Without them, the phone's own letters do the job.
  const KINDS = [['figtree-latin-wght-normal', /[a-z]/i, '300 900', 'U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+2000-206F,U+20AC,U+2122,U+2212'], ['figtree-latin-ext-wght-normal', /[\u0100-\u02ba\u1e00-\u1eff]/, '300 900', 'U+0100-02BA,U+1E00-1E9F,U+20A0-20AB,U+20AD-20C0'], ['noto-sans-ethiopic-ethiopic-400-normal', /[\u1200-\u137f]/, '400', 'U+1200-139F,U+2D80-2DDF,U+AB00-AB2F']];
  // On slow internet or with "save data" on, the phone's own letters stay: every phone has them, they cost nothing, and nothing moves when ours would come.
  const line = navigator.connection, slow = !!line && (line.saveData || /2g|3g/.test(line.effectiveType || '') || line.rtt >= 300);
  const letters = (text) => {
    if (slow) return;
    for (const k of KINDS) if (!k.asked && k[1].test(text) && window.FontFace) {
      k.asked = true;
      fetch(`${base}/fonts/${k[0]}.woff2`).then((r) => (r.ok ? r.arrayBuffer() : Promise.reject())).then((b) => new FontFace('ShopChat', b, { weight: k[2], unicodeRange: k[3] }).load()).then((f) => document.fonts.add(f)).catch(() => {});
    }
  };

  // The first letter as a person sees it: a flag or a face made of several signs stays whole.
  const first = (s) => { try { return [...new Intl.Segmenter().segment(s)][0].segment || ''; } catch { return [...s][0] || ''; } };
  const build = (cfg) => {
    const T = cfg.text, inline = inlineIn && document.getElementById(inlineIn);
    const host = document.createElement('div');
    host.setAttribute('data-shop-chat', '');
    // Many shop themes, Shopify's among them, hide every empty box on the page. This box only looks empty to them.
    host.style.setProperty('display', 'block', 'important');
    if (inline) { host.style.height = '100%'; host.style.borderRadius = 'inherit'; }
    const shadow = host.attachShadow({ mode: 'open' });
    try { const sheet = new CSSStyleSheet(); sheet.replaceSync(CSS); shadow.adoptedStyleSheets = [sheet]; } catch { shadow.append(el('style', null, CSS), el('link', { rel: 'stylesheet', href: base + '/widget.css' })); }
    const root = el('div', { class: `root ${cfg.side === 'left' ? 'left' : ''} ${inline ? 'inline' : ''} ${cfg.look}`, dir: cfg.rtl ? 'rtl' : 'ltr', lang: cfg.lang });
    root.style.setProperty('--c', cfg.color);
    root.style.setProperty('--i', cfg.ink);
    root.style.setProperty('--rl', cfg.rim[0]);
    root.style.setProperty('--rd', cfg.rim[1]);
    const log = el('div', { class: 'log', role: 'log', 'aria-live': 'off', tabindex: '0', 'aria-label': cfg.name });
    const input = el('input', { id: 'q', type: 'text', maxlength: '500', autocomplete: 'off', enterkeyhint: 'send', placeholder: T.placeholder, 'aria-label': T.placeholder });
    const send = el('button', { class: 'go', type: 'submit', title: T.send }, icon('M5 12h14M13 6l6 6-6 6'), el('span', { class: 'sr' }, T.send));
    const err = el('p', { class: 'err', role: 'alert', hidden: true });
    const openText = el('span', null, T.open), fab = el('button', { class: bar ? 'fab wide' : 'fab', type: 'button', 'aria-haspopup': 'dialog', onclick: () => open() }, icon('M12 3.5 20.5 12 12 20.5l-1.6-1.6-4 1.6 1-4.2L3.5 12z'), openText);
    const close = el('button', { class: 'x', type: 'button', 'aria-label': T.close, onclick: () => shut() }, icon('M6 6l12 12M18 6L6 18'));
    // Products, a day and time, and the visitor's own requests. Their part of the box comes only when somebody presses one of these.
    const acts = el('div', { class: 'acts', hidden: true });
    let from = null, order = null, opening = false, paged = false, hello = null, live = 0;
    // Old messages stand there to be read. Only what comes while the talk is open is spoken.
    const quiet = () => { clearTimeout(live); log.setAttribute('aria-live', 'off'); }, speakUp = () => { clearTimeout(live); live = setTimeout(() => log.setAttribute('aria-live', 'polite'), 300); };
    const goTo = async (what, about) => {
      // A second press while it loads would open it twice.
      if (opening) return;
      opening = true; err.hidden = true;
      try {
        order = order || await new Promise((ok, no) => {
          const s = document.createElement('script'); s.src = base + '/order.js'; s.async = true; if (tag.nonce) s.nonce = tag.nonce;
          s.onload = () => ok(window.__shopOrder({ shadow, box, el, put, icon, api, base, key, cfg, letters, chat: () => current().chat, keep: keepChat, sent, hide: (on) => { paged = on; quiet(); for (const e of [log, acts, form, foot]) e.hidden = on; if (!on) { speakUp(); showActs(); down(); input.focus({ preventScroll: true }); } } })); s.onerror = () => { s.remove(); no(new Error('script')); }; document.head.append(s);
        });
        await order(what, about);
      } catch (e) { err.textContent = e.say || (e.status === 429 ? T.slow : T.oops); err.hidden = false; }
      opening = false;
    };
    let has = false;
    // Somebody whose phone is in English writes Amharic. From then on the buttons are in Amharic too.
    const speak = (w) => {
      if (!w) return;
      cfg.lang = w.lang; cfg.asks = w.asks; cfg.mine = w.mine; Object.assign(T, w.text);
      root.lang = w.lang; root.dir = w.rtl ? 'rtl' : 'ltr'; letters(T.placeholder + T.ai);
      input.placeholder = T.placeholder; input.setAttribute('aria-label', T.placeholder); send.title = T.send; put(send.querySelector('.sr'), T.send); close.setAttribute('aria-label', T.close); put(foot.firstChild, T.ai); put(openText, T.open);
      if (hello && w.welcome) { put(hello.lastElementChild, w.welcome); hello.lang = w.lang; }
      if (state.lang !== w.lang) { state = Object.assign({}, state, { lang: w.lang }); save(state); }
      gone('.tongue'); showActs();
    };
    const showActs = () => {
      const list = [...(cfg.asks || []), ...(has ? [['mine', cfg.mine]] : [])];
      put(acts, ...list.map(([k, label]) => el('button', { type: 'button', onclick: () => goTo(k) }, label))); acts.hidden = paged || !list.length;
    };
    const sent = (r) => { if (r) { has = true; if (r.chat) keepChat(r.chat); showActs(); } gone('.sug'); if (r && r.message) { const m = add(r.message); if (m) { quiet(); m.tabIndex = -1; m.focus({ preventScroll: true }); speakUp(); } } news().catch(() => {}).then(watch); };
    const form = el('form', { class: 'form line', onsubmit: (e) => { e.preventDefault(); ask(input.value); } }, input, send);
    const foot = el('div', { class: 'foot' }, el('span', { id: 'ai' }, T.ai), cfg.badge ? el('a', { href: cfg.badge.url, target: '_blank', rel: 'noopener' }, cfg.badge.label) : null);
    const box = el('div', { class: 'box', role: inline ? 'region' : 'dialog', 'aria-label': cfg.name, 'aria-describedby': inline ? null : 'hello ai', hidden: !inline },
      el('div', { class: 'head' }, el('span', { class: 'face', 'aria-hidden': 'true' }, first(cfg.name.trim())), el('b', { role: 'heading', 'aria-level': inlineIn === 'solo-chat' ? '1' : '2' }, cfg.name), inline ? null : close), el('div', { class: 'weave' }), log, err, acts,
      form, foot);
    root.append(box);
    if (!inline) root.append(fab);
    shadow.append(root);
    const wait = inline && inline.querySelector('.wait'); if (wait) wait.remove();
    (inline || document.body).append(host);

    // In Arabic, a number in groups such as 0911 22 33 44 would show its groups in the wrong order. Two marks that nobody sees keep it in one piece.
    const whole = (s) => (/[\u0600-\u06ff]/.test(s) ? s.replace(/https?:\/\/\S+|\+?\d(?:[ ()-]{0,2}\d){6,}/g, (x) => (/^\+?\d/.test(x) && /[ ()+-]/.test(x) ? `\u2066${x}\u2069` : x)) : s);
    const gone = (what) => { const e = log.querySelector(what); if (e) e.remove(); };
    const down = () => { log.scrollTop = log.scrollHeight; };
    const bubble = (cls, text, dir, label, lang) => {
      letters(text + (label || ''));
      // Who speaks shows by the side and the color. A screen reader hears it as a word.
      const m = el('div', { class: `m ${cls}`, dir: dir || 'auto', lang: lang || null }, label ? el('small', null, label) : text ? el('span', { class: 'sr', lang: cfg.lang }, `${cls === 'me' ? T.me : T.bot}: `) : null, el('span', null, whole(String(text || ''))));
      log.append(m); down();
      return m;
    };
    // On a phone, the box is as tall as what the keyboard leaves free, so the field and the last answer stay in view.
    const view = window.visualViewport, fit = () => {
      // Somebody who zooms in to read keeps the box as it is.
      if (view.scale > 1.01) return;
      const end = log.scrollHeight - log.scrollTop - log.clientHeight < 80;
      box.style.setProperty('--tall', `${view.height}px`); box.style.setProperty('--top', `${view.offsetTop}px`);
      if (end) down();
    };
    let last = 0, waiting = false, busy = false, timer = 0, loaded = false, isOpen = !!inline;
    const rate = (id) => {
      const done = (text) => { const said = el('span', { tabindex: '-1' }, text); put(row, said); said.focus({ preventScroll: true }); };
      // It says thanks only when it was saved.
      const vote = (helpful) => async () => {
        if (busyRow) return; busyRow = true;
        try { await api('rate', { chat: state.chat, id, helpful }); quiet(); done(helpful ? T.notedYes : T.noted); speakUp(); if (!helpful) watch(); }
        catch { busyRow = false; if (!row.querySelector('.err')) row.append(el('span', { class: 'err', role: 'alert' }, T.error)); }
      };
      let busyRow = false;
      const row = el('div', { class: 'rate' }, el('span', null, T.helpful), el('button', { type: 'button', onclick: vote(true) }, T.yes), el('button', { type: 'button', onclick: vote(false) }, T.no));
      log.append(row); down();
    };
    const askEmail = () => {
      gone('.mail');
      const field = el('input', { type: 'email', id: 'mail', 'aria-describedby': 'mail-e', autocomplete: 'email', required: true, placeholder: T.contactLabel });
      const note = el('p', { class: 'err', id: 'mail-e', role: 'alert', hidden: true });
      const form = el('form', {
        class: 'mail', novalidate: true, onsubmit: async (e) => {
          e.preventDefault(); note.hidden = true; field.removeAttribute('aria-invalid');
          try { await api('contact', { chat: state.chat, email: field.value }); put(form, el('span', { role: 'status' }, T.contactThanks)); input.focus({ preventScroll: !!inline }); }
          catch (x) { note.textContent = x.status === 422 ? T.contactBad : T.error; note.hidden = false; field.setAttribute('aria-invalid', 'true'); field.focus(); }
        },
      }, el('label', { for: 'mail' }, T.contactAsk), el('div', { class: 'line' }, field, el('button', { class: 'go', type: 'submit' }, T.contactSend)), note);
      note.style.padding = '6px 0 0';
      log.append(form); down();
    };
    const suggest = () => {
      if (!cfg.suggestions.length || cfg.closed) return;
      log.append(el('div', { class: 'sug' }, ...cfg.suggestions.map((s) => el('button', { type: 'button', onclick: () => ask(s) }, s))));
    };
    // Looks for the owner's reply while the box is open and a question is waiting.
    // Each start gets a number, so an older round that is still running stops by itself.
    let round = 0;
    const shown = new Set(), add = (m) => { if (!shown.has(m.id)) { shown.add(m.id); return bubble(m.role, m.body, 'auto', m.role === 'owner' ? T.reply : '', m.lang); } };
    const news = async () => {
      const r = await api('updates', { chat: state.chat, after: last });
      for (const m of r.messages) { last = Math.max(last, m.id); add(m); }
    };
    const watch = () => { const mine = ++round; waiting = true; clearTimeout(timer); timer = setTimeout(() => check(mine), 15000); };
    const check = async (mine) => {
      if (mine !== round || !waiting || !isOpen || !state.chat) return;
      if (!document.hidden) {
        try { await news(); } catch (e) { if (e.status === 404) { waiting = false; return; } }
      }
      if (mine === round) timer = setTimeout(() => check(mine), 20000);
    };
    let ready = null;
    const ask = async (text) => {
      const q = text.trim();
      if (!q || busy) return;
      busy = true; send.disabled = true; err.hidden = true; input.value = '';
      // The button that was pressed goes away, so the place for typing is the next one.
      if (isOpen) input.focus({ preventScroll: true });
      gone('.sug'); gone('.tongue');
      // On a slow line, what was said before may still be on its way. It stands above this question.
      await ready;
      gone('.sug'); gone('.tongue');
      const mine = bubble('me', q);
      const dots = bubble('', '');
      dots.append(el('span', { class: 'dots' }, el('i'), el('i'), el('i'), el('span', { class: 'sr' }, T.thinking)));
      down();
      try {
        const r = await api('ask', { chat: current().chat, question: q, lang: cfg.lang });
        keepChat(r.chat); if (r.asked) mine.lang = r.asked;
        dots.remove();
        speak(r.ways);
        bubble(r.status === 'passed' ? 'passed' : '', r.answer, r.rtl ? 'rtl' : 'auto', '', r.lang);
        // Sold out: one press, and the customer hears of it once when it is back.
        if (r.tell) { log.append(el('div', { class: 'sug' }, ...r.tell.map((k) => el('button', { type: 'button', onclick: () => goTo('tell', k.id) }, k.say)))); down(); }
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
      ready = begin(); await ready; speakUp();
    };
    const begin = async () => {
      letters(cfg.name + T.placeholder + T.ai + cfg.suggestions.join(' '));
      // A shop that is closed here: what was said before can still be read, and nothing new is asked.
      const shut = () => { const m = bubble('', cfg.closed, 'auto', '', cfg.lang); if (!hello) { hello = m; m.id = 'hello'; } };
      if (cfg.closed) { form.hidden = true; if (!state.chat) return shut(); }
      hello = bubble('', cfg.welcome, 'auto', '', cfg.welcomeLang); hello.id = 'hello'; showActs();
      const tongues = () => { if (cfg.tongues && !state.lang) { log.append(el('div', { class: 'sug tongue' }, ...cfg.tongues.map(([l, name]) => el('button', { type: 'button', lang: l, onclick: () => api(`config?lang=${l}`).then((c) => { speak(c); input.focus({ preventScroll: true }); }).catch(() => { err.textContent = T.oops; err.hidden = false; }) }, name)))); down(); } };
      if (!state.chat) { tongues(); return suggest(); }
      try {
        const h = await api('history', { chat: state.chat, lang: cfg.lang }); speak(h.ways);
        for (const m of h.messages) {
          last = Math.max(last, m.id); shown.add(m.id);
          bubble(m.role === 'visitor' ? 'me' : m.role === 'owner' || m.role === 'order' ? m.role : m.status === 'passed' ? 'passed' : '', m.body, 'auto', m.role === 'owner' ? T.reply : '', m.lang);
          if (m.status === 'passed' || m.status === 'partial') waiting = true;
        }
        if (h.waiting) waiting = true;
        has = h.requests; showActs();
        if (!h.messages.length) suggest();
        if (waiting) watch();
      } catch (e) { if (e.status === 404) { state = { lang: state.lang }; save(state); } suggest(); }
      if (cfg.closed) shut();
    };
    // On a phone the open box covers the page, so the page behind it is out of reach for a keyboard and a screen reader too.
    const full = window.matchMedia ? window.matchMedia('(max-width:480px)') : {}, hidden = [], modal = () => {
      if (inline) return;
      const on = !!full.matches && isOpen; box.setAttribute('aria-modal', String(!!full.matches));
      while (hidden.length) hidden.pop().inert = false;
      if (on) for (const e of document.body.children) if (e !== host && !e.inert && e.tagName !== 'SCRIPT') { e.inert = true; hidden.push(e); }
    };
    const open = () => { isOpen = true; quiet(); box.hidden = false; fab.hidden = true; modal(); if (view) { view.addEventListener('resize', fit); view.addEventListener('scroll', fit); fit(); } if (loaded) speakUp(); start(); (box.querySelector('.pan h2') || (cfg.closed ? close : input)).focus(); if (waiting) watch(); };
    const shut = () => { isOpen = false; quiet(); box.hidden = true; modal(); fab.hidden = false; clearTimeout(timer); if (view) { view.removeEventListener('resize', fit); view.removeEventListener('scroll', fit); box.style.removeProperty('--tall'); box.style.removeProperty('--top'); } (from && from.isConnected ? from : fab).focus(); from = null; };
    modal(); if (full.addEventListener) full.addEventListener('change', modal);
    if (!inline) box.addEventListener('keydown', (e) => {
      if (e.key !== 'Tab' || !full.matches) return;
      const all = [...box.querySelectorAll('button,input,select,textarea,a[href],[tabindex="0"]')].filter((x) => !x.disabled && x.getClientRects().length), end = e.shiftKey ? all[0] : all[all.length - 1];
      if (shadow.activeElement === end) { e.preventDefault(); (e.shiftKey ? all[all.length - 1] : all[0]).focus(); }
    });
    if (!inline) document.addEventListener('keydown', (e) => { if (isOpen && e.key === 'Escape' && !e.defaultPrevented) shut(); });
    if (inline) start();
    // On the shop's own page, its buttons open the chat, or the part for ordering. Without this script they are plain links to the chat.
    else if (location.origin === base) document.addEventListener('click', (e) => {
      const a = e.target.closest && e.target.closest('[data-open-chat]');
      if (!a || e.defaultPrevented || e.button || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
      e.preventDefault(); const what = a.getAttribute('data-open-chat'); if (!isOpen) open(); from = a;
      if (what) goTo(what, Number(a.getAttribute('data-product')) || 0); else if (paged && order) order.leave();
    });
    if (tag.hasAttribute('data-open') && !inline) open();
  };

  // A page of the app itself brings the settings along. Another language that somebody wrote in before is asked for.
  let given = null; try { given = JSON.parse(tag.getAttribute('data-config')); } catch { /* asked for below */ }
  const go = () => (given && given.text && (!state.lang || state.lang === given.lang) ? Promise.resolve(given) : api(`config?lang=${encodeURIComponent(wanted)}`)).then((cfg) => { if (cfg.on) build(cfg); }).catch((e) => console.warn('Shop chat did not start:', e.message));
  if (document.body) go(); else addEventListener('DOMContentLoaded', go);
})();
