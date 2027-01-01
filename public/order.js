// The part of the chat box for ordering and for asking for a day. widget.js loads it only when somebody opens it.
// Prices and totals here are for the eye. The server works them out again before anything is saved.
(() => {
  const CSS = `
.pan{flex:1;overflow-y:auto;overscroll-behavior:contain;scrollbar-width:thin;padding:6px 16px 16px;display:flex;flex-direction:column;gap:12px}
.pan h2,.pan h3{margin:0;line-height:1.25;letter-spacing:-.01em}.pan h2{font-size:20px}.pan h2:focus{outline:none}.pan h3{font-size:16.5px}
.pan p{margin:0}.pan .soft{color:var(--soft);font-size:14.5px;line-height:1.45}
.pan .bk{align-self:flex-start;display:inline-flex;align-items:center;gap:6px;min-height:44px;padding:4px 10px 4px 0;border:0;background:none;font-weight:650;color:var(--ink)}
.pan .bk svg{width:20px;height:20px}[dir=rtl] .pan .bk svg{transform:scaleX(-1)}
.goods{list-style:none;margin:0;padding:0;display:flex;flex-direction:column;gap:10px}
.goods li,.req{border:1px solid var(--line);border-radius:18px;padding:12px 14px}
.top2{display:flex;gap:12px;align-items:flex-start}.top2 img{width:72px;height:72px;object-fit:cover;border-radius:12px;flex:none;background:var(--say)}.top2 div{flex:1;min-width:0;overflow-wrap:anywhere}
.kind{display:flex;align-items:center;gap:10px;min-height:46px;margin-top:4px}.kind>span:first-child{flex:1;min-width:0;overflow-wrap:anywhere}.kind+.kind{border-top:1px solid var(--line);padding-top:4px}
.kind .none{text-align:end}.kind .tell{display:block;min-height:44px;margin:2px 0 0 auto;padding:4px 12px;border:1px solid var(--edge);border-radius:14px;background:none;color:var(--ink);font-weight:600}a.go{display:flex;align-items:center;justify-content:center;text-decoration:none}
.kind b{display:block;font-weight:650}.kind .none{color:var(--soft);font-weight:600;font-size:14.5px}
.step{display:flex;align-items:center;flex:none}.step button{width:44px;height:44px;border:1px solid var(--edge);border-radius:14px;background:none;font-size:21px;line-height:1;font-weight:600}.step button:hover{background:var(--say)}.step output{min-width:34px;text-align:center;font-weight:700;font-variant-numeric:tabular-nums}
.sum{display:flex;align-items:center;gap:12px;padding:12px 16px max(12px,env(safe-area-inset-bottom));border-top:1px solid var(--line);background:var(--bg)}.sum p{margin:0;flex:1;min-width:0;line-height:1.3}.sum b{display:block;font-size:19px;font-variant-numeric:tabular-nums;overflow-wrap:anywhere}
.fd{display:flex;flex-direction:column;gap:6px}.fd label{font-weight:650}.fd small{font-weight:400;color:var(--soft);font-size:14px}
.fd input,.fd textarea,.fd select{font:inherit;color:inherit;width:100%;min-height:50px;border:1px solid var(--edge);border-radius:14px;padding:10px 14px;background:var(--bg);font-size:16px}.fd textarea{min-height:76px;resize:vertical}
.fd input:focus,.fd textarea:focus,.fd select:focus{outline:2px solid var(--ring);outline-offset:-1px}.fd [aria-invalid=true]{border:2px solid var(--bad)}
.pair{display:flex;flex-wrap:wrap;gap:12px}.pair .fd{flex:1 1 130px}.pair.wide .fd{flex-basis:100%}
.told{background:var(--wait);border-radius:16px;padding:12px 14px;font-size:15px;line-height:1.45}.told+.told{margin-top:-4px}
.pan .err{padding:0}.pan .go{align-self:stretch}.pan .alt{min-height:50px;border:1px solid var(--edge);border-radius:16px;background:none;font-weight:650}
.tag{display:inline-block;border-radius:10px;padding:3px 10px;font-size:14px;font-weight:650;background:var(--wait)}.tag.confirmed,.tag.done{background:var(--shop)}.tag.cancelled{background:var(--say);color:var(--soft)}
.req{display:flex;flex-direction:column;gap:8px}.req p{white-space:pre-line;overflow-wrap:anywhere}.req a.lk{align-self:flex-start;display:inline-flex;align-items:center;min-height:44px;color:inherit;font-weight:650;text-decoration:underline;text-underline-offset:3px}.req button{align-self:flex-start;min-height:44px;border:1px solid var(--edge);border-radius:14px;background:none;padding:6px 16px;font-weight:600}`;

  window.__shopOrder = ({ shadow, box, hide, el, icon, put = (e, ...kids) => { while (e.firstChild) e.removeChild(e.firstChild); e.append(...kids); }, api, base, key, cfg, chat, keep, sent, letters, fill = (s, v) => s.replace('{1}', v) }) => {
    try { const s = new CSSStyleSheet(); s.replaceSync(CSS); shadow.adoptedStyleSheets = [...shadow.adoptedStyleSheets, s]; } catch { shadow.append(el('style', null, CSS)); }
    let menu = null, idem = '', pan = null, foot = null;
    const picked = new Map(), typed = {}; let own = 0;
    const fresh = () => { idem = [...crypto.getRandomValues(new Uint8Array(12))].map((b) => b.toString(16).padStart(2, '0')).join(''); };
    fresh();
    const kinds = () => menu.products.flatMap((p) => p.kinds.map((k) => ({ ...k, full: k.name ? `${p.name}, ${k.name}` : p.name, per: p.per ? ` (${p.per})` : '' })));
    const money = (minor) => menu.money[0] + (minor / 100).toLocaleString(menu.way, minor % 100 ? { minimumFractionDigits: 2, maximumFractionDigits: 2 } : { maximumFractionDigits: 0 }).replace(/[\u202f\u00a0]/g, ' ') + menu.money[1];
    // Where it goes, when the shop wrote down what a delivery costs. The fee is a part of the total before anything is sent.
    const goes = () => (menu.areas || []).find((a) => String(a.id) === typed.goes), many = () => !!(menu.areas && menu.areas.length);
    const fee = (t) => { const a = goes(); return !a || a.fee === null || a.no ? 0 : a.from !== null && (t || 0) >= a.from ? 0 : a.fee; };
    const whole = () => { const t = total(); return t === null ? null : t + fee(t); };
    const total = () => { const on = kinds().filter((k) => picked.get(k.id) && k.price !== null); return on.length ? on.reduce((n, k) => n + k.price * picked.get(k.id), 0) : null; };
    const leave = () => { for (const e of [pan, foot]) if (e) e.remove(); pan = foot = null; hide(false); };
    // Where the button at the top of the next page leads, when it is not the talk.
    let way = null;
    // Puts one page in the place of the talk, and tells a screen reader its name.
    const page = (title, ...kids) => {
      for (const e of [pan, foot]) if (e) e.remove(); foot = null; hide(true);
      const h = el('h2', { tabindex: '-1' }, title), up = way; way = null;
      pan = el('div', { class: 'pan' }, el('button', { class: 'bk', type: 'button', onclick: up || leave }, icon('M19 12H5M11 6l-6 6 6 6'), up ? menu.text.change : menu.text.back), h, ...kids);
      box.append(pan); letters(pan.textContent); h.focus({ preventScroll: true });
      return pan;
    };
    const W = () => menu.text;
    // "2027-01-07" is "ታኅሣሥ 29, 2019" in the Ethiopian calendar.
    const local = (day) => {
      if (!/^\d{4}-\d\d-\d\d$/.test(day)) return '';
      const n = Date.parse(`${day}T00:00:00Z`) / 86400000 + 2440588 - 1723856, r = n % 1461, d = (r % 365) + 365 * Math.floor(r / 1460), m = Math.floor(d / 30);
      return `${menu.months[m]} ${(d % 30) + 1}, ${4 * Math.floor(n / 1461) + Math.floor(r / 365) - Math.floor(r / 1460)}`;
    };

    const goods = (about) => {
      const said = el('p', { role: 'status', 'aria-live': 'polite' }), next = el('button', { class: 'go', type: 'button', onclick: () => details('order') }, W().next);
      const show = () => {
        const t = total(), n = [...picked.values()].reduce((a, b) => a + b, 0), open = kinds().some((k) => picked.get(k.id) && k.price === null);
        put(said, W().total, el('b', null, t === null ? (n ? '…' : money(0)) : money(t)), ...(open ? [el('span', { class: 'soft' }, W().open)] : []));
        next.disabled = !n;
      };
      const row = (p, k) => {
        const name = k.name ? `${p.name}, ${k.name}` : p.name, out = el('output', null, String(picked.get(k.id) || 0));
        const move = (by) => () => {
          own = 0;
          if (by > 0 && !picked.has(k.id) && picked.size >= menu.most) { put(said, W().tooMany); return; }
          const n = Math.max(0, Math.min(99, (picked.get(k.id) || 0) + by)); if (n) picked.set(k.id, n); else picked.delete(k.id); out.textContent = n; fresh(); show(); };
        return el('div', { class: 'kind' }, el('span', { dir: 'auto' }, k.name ? el('b', null, k.name) : null, el('span', { class: k.price === null ? 'soft' : '' }, k.shown || W().noPrice)),
          k.stock ? el('span', { class: 'step' }, el('button', { type: 'button', 'aria-label': fill(W().less, name), onclick: move(-1) }, '−'), out, el('button', { type: 'button', 'aria-label': fill(W().more, name), onclick: move(1) }, '+')) : el('span', { class: 'none' }, W().soldOut, menu.tell ? el('button', { class: 'tell', type: 'button', 'aria-label': `${name}: ${W().tellMe}`, onclick: () => tell(k.id).catch((e) => put(said, el('span', { class: 'err' }, e.say || cfg.text.error))) }, W().tellMe) : null));
      };
      page(W().pick, el('p', { class: 'soft' }, W().notice), el('ul', { class: 'goods' }, ...menu.products.map((p) => el('li', { 'data-id': p.id },
        el('div', { class: 'top2' }, p.photo ? el('img', { src: `${base}/w/v1/${key}/photo/${p.photo}`, alt: '', loading: 'lazy', width: '72', height: '72', onerror: (e) => e.target.remove() }) : null, el('div', { dir: 'auto' }, el('h3', { lang: p.lang || null }, p.name), p.about ? el('p', { class: 'soft' }, p.about) : null)),
        ...p.kinds.map((k) => row(p, k))))));
      foot = el('div', { class: 'sum' }, said, next); box.append(foot); show();
      // Somebody who pressed the button beside one product lands on that one.
      const near = about && pan.querySelector(`[data-id="${about}"]`); if (near && near.scrollIntoView) near.scrollIntoView({ block: 'center' });
      // With the keyboard, the next press already counts for that product.
      const plus = near && near.querySelector('.step button:last-child'); if (plus) plus.focus({ preventScroll: true });
    };

    // An error belongs to one field, and goes when that field is changed.
    const ids = (input) => (input.getAttribute('aria-describedby') || '').split(' ').filter((i) => i && i !== 'f-err');
    const right = (input) => { if (!input.hasAttribute('aria-invalid')) return; input.removeAttribute('aria-invalid'); const l = ids(input); if (l.length) input.setAttribute('aria-describedby', l.join(' ')); else input.removeAttribute('aria-describedby'); const e = pan && pan.querySelector('#f-err'); if (e) e.hidden = true; };
    const field = (name, label, { hint = '', area = false, options, ...more } = {}) => {
      const id = `f-${name}`, input = options ? el('select', { id, ...more }, ...options.map(([v, t]) => el('option', { value: v }, t))) : el(area ? 'textarea' : 'input', { id, 'aria-describedby': hint ? `${id}-h` : null, ...more });
      input.value = typed[name] === undefined ? (options ? '' : input.value) : typed[name];
      // The shop gets a corrected name, phone number or place for the same request. Another day or thing is another request.
      input.addEventListener('input', () => { typed[name] = input.value; right(input); if (['day', 'time', 'nights', 'people', 'what'].includes(name)) fresh(); });
      return { name, input, node: el('div', { class: 'fd' }, el('label', { for: id }, label), hint ? el('small', { id: `${id}-h` }, hint) : null, input) };
    };
    const BAD = { badGoes: 'goes', notThere: 'goes', badName: 'name', badPhone: 'phone', badPlace: 'place', badDay: 'day', badTime: 'time', badNumber: 'nights', badRoom: 'what', badEmail: 'email', taken: 'day', shutDay: 'day' };
    const details = (mode) => {
      const order = mode === 'order', w = order ? W() : Object.assign({}, W(), menu.asked), all = [];
      const add = (...a) => { const f = field(...a); all.push(f); return f.node; };
      // Where people use the Ethiopian clock and calendar, a time is picked from a list that shows both clocks, and a day shows both dates.
      const dayField = (label) => {
        const f = field('day', label, { type: 'date', min: menu.today, max: menu.last, required: true }); all.push(f);
        if (menu.months) { const both = el('small', { id: 'f-day-both', role: 'status' }), say = () => { both.textContent = local(f.input.value); }; f.input.setAttribute('aria-describedby', 'f-day-both'); f.input.addEventListener('input', say); say(); f.node.append(both); }
        return f.node;
      };
      const sumLine = el('p', { dir: 'auto' }), sumAll = el('b', { role: 'status' }), addUp = () => {
        const a = goes(), t = total();
        sumLine.textContent = typed.goes === 'pickup' ? menu.says.pickedUp : a && a.no ? menu.says.notThere : a ? `${menu.says.delivery}, ${a.name}: ${a.fee === null ? w.noPrice : fee(t) ? money(fee(t)) : menu.says.free}` : ''; sumLine.hidden = !sumLine.textContent;
        sumAll.textContent = `${w.total}: ${whole() === null ? '…' : money(whole())}${(a && !a.no && a.fee === null) || kinds().some((k) => picked.get(k.id) && k.price === null) ? ` (${w.open})` : ''}`;
      };
      const list = order && el('div', { class: 'req' }, el('p', { dir: 'auto' }, kinds().filter((k) => picked.get(k.id)).map((k) => `${picked.get(k.id)} × ${k.full}${k.per}: ${k.price === null ? w.noPrice : money(k.price * picked.get(k.id))}`).join('\n')), sumLine, sumAll, el('button', { type: 'button', onclick: () => goods() }, w.change));
      const can = kinds().filter((k) => k.stock), book = !order && menu.book ? menu.book[mode] : null, rooms = mode === 'stay' && book ? can.filter((k) => book.indexOf(k.id) >= 0) : null;
      const what = !order && can.length ? add('what', rooms ? menu.ask.room : w.what, { required: !!rooms, options: [['', rooms ? '…' : w.nothing], ...(rooms || can).map((k) => [k.id, k.shown ? `${k.full}: ${k.shown}` : k.full])] }) : null;
      const picks = book ? el('p', { class: 'soft', role: 'status' }) : null;
      const when = order ? null : book ? el('div', { class: 'pair wide' }, add('day', mode === 'stay' ? w.arrive : w.day, { options: [['', '…']], required: true }), mode === 'stay' ? add('nights', w.nights, { options: [['', '…']], required: true }) : add('time', w.time, { options: [['', '…']], required: true }), add('people', w.people, { type: 'number', min: '1', max: '99', inputmode: 'numeric', value: '1' })) : el('div', { class: menu.times ? 'pair wide' : 'pair' }, dayField(mode === 'stay' ? w.arrive : w.day), mode === 'stay' ? add('nights', w.nights, { type: 'number', min: '1', max: '60', inputmode: 'numeric', required: true, value: '1' }) : add('time', w.time, menu.times ? { options: [['', '…'], ...menu.times], required: true } : { type: 'time', step: '900', required: true }), add('people', w.people, { type: 'number', min: '1', max: '99', inputmode: 'numeric', value: '1' }));
      // Only what is still free stands in the lists. Another service or room has other free times.
      const by = (name) => all.find((f) => f.name === name).input, fillIn = (input, options, keep) => { put(input, el('option', { value: '' }, '…'), ...options.map(([v, t]) => el('option', { value: v }, t))); input.value = options.some(([v]) => String(v) === String(keep)) ? keep : ''; };
      let free = [], asked = 0;
      const second = () => { const d = free.find((f) => f.day === by('day').value), part = mode === 'stay' ? 'nights' : 'time'; fillIn(by(part), !d ? [] : d.times || Array.from({ length: d.most }, (_, i) => [i + 1, String(i + 1)]), typed[part]); };
      const look = async () => {
        const me = ++asked, kind = what ? by('what').value : ''; free = []; fillIn(by('day'), [], ''); second(); if (rooms && !kind) { picks.textContent = ''; return; }
        picks.textContent = menu.ask.looking;
        try { const r = await api(`free?mode=${mode}&lang=${encodeURIComponent(cfg.lang)}${kind ? `&kind=${kind}` : ''}`); if (me !== asked) return; free = r.days; fillIn(by('day'), free.map((d) => [d.day, d.shown]), typed.day); second(); picks.textContent = free.length ? '' : menu.ask.none; } catch { if (me === asked) picks.textContent = cfg.text.error; }
      };
      const err = el('p', { class: 'err', id: 'f-err', role: 'alert', hidden: true }), send = el('button', { class: 'go', type: 'submit' }, w.send), busy = el('p', { class: 'soft', role: 'status' });
      const form = el('form', { class: 'pan', style: null, novalidate: true, onsubmit: async (e) => {
        e.preventDefault(); if (send.disabled) return;
        send.disabled = true; err.hidden = true; busy.textContent = w.sending; for (const f of all) right(f.input);
        const v = {}; for (const f of all) v[f.name] = f.input.value.trim(); const num = (x) => (x ? Number(x) : undefined);
        try {
          const r = await api('order', { chat: chat(), lang: cfg.lang, idem, kind: mode, name: v.name, phone: v.phone, place: v.place, note: v.note, day: v.day, time: v.time, nights: num(v.nights), people: num(v.people), email: v.email, total: order ? whole() : undefined, goes: order && many() ? v.goes : undefined, currency: menu.currency, lines: order ? [...picked].map(([kind, count]) => ({ kind, count })) : v.what ? [{ kind: Number(v.what), count: 1 }] : [] });
          picked.clear(); delete typed.note; fresh(); leave(); sent(r);
        } catch (x) {
          if (x.chat) keep(x.chat);
          err.textContent = x.message && x.status !== 429 && x.status ? x.message : x.status === 429 ? cfg.text.slow : x.status ? cfg.text.error : menu.says.lost; err.hidden = false; send.disabled = false; busy.textContent = '';
          const bad = all.find((f) => f.name === (x.field || BAD[x.what])); if (bad) { bad.input.setAttribute('aria-invalid', 'true'); bad.input.setAttribute('aria-describedby', [...ids(bad.input), 'f-err'].join(' ')); bad.input.focus(); }
          if (x.what === 'taken') { await look(); by('day').focus(); }
          // The shop changed something while this customer was choosing. They see it before they send it again.
          if (['badGoes', 'notThere'].includes(x.what) && (v.goes || !many())) { const said = err.textContent; await load(); if (!goes()) delete typed.goes; fresh(); details(mode); pan.insertBefore(el('p', { class: 'err', role: 'alert' }, said), pan.children[2]); return; }
          if (x.what === 'changed') { const said = err.textContent; await load(); for (const k of kinds()) if (!k.stock) picked.delete(k.id); for (const id of picked.keys()) if (!kinds().some((k) => k.id === id)) picked.delete(id); fresh(); if (order) goods(); else details(mode); pan.insertBefore(el('p', { class: 'err', role: 'alert' }, said), pan.children[2]); }
        }
      } }, list, what, when, picks, add('name', w.name, { autocomplete: 'name', maxlength: '80', required: true }), add('phone', w.phone, { type: 'tel', autocomplete: 'tel', inputmode: 'tel', maxlength: '25', required: true, dir: 'ltr' }),
      order && many() ? add('goes', menu.says.goes, { required: true, options: [['', '…'], ...menu.areas.map((a) => [a.id, a.shown]), ...(menu.pickup ? [['pickup', menu.says.pickup]] : [])] }) : null,
      order ? add('place', many() ? menu.says.street : w.place, { hint: many() ? '' : w.placeHint, autocomplete: 'street-address', maxlength: '200', required: true }) : null, add('note', `${w.note} (${w.optional})`, { area: true, maxlength: '300' }), order ? null : add('email', `${menu.ask.email} (${w.optional})`, { type: 'email', autocomplete: 'email', maxlength: '200', dir: 'ltr' }), el('p', { class: 'told' }, (!order && book && menu.ask.atOnce) || w.notice), el('p', { class: 'soft' }, w.keep), err, send, busy);
      if (order) {
        const g = all.find((f) => f.name === 'goes'), p = all.find((f) => f.name === 'place'), turn = () => { p.node.hidden = many() && (typed.goes === 'pickup' || !typed.goes); p.input.required = !p.node.hidden; addUp(); };
        if (g) g.input.addEventListener('input', () => { fresh(); turn(); });
        turn();
      }
      if (book) { by('day').addEventListener('input', () => { typed[mode === 'stay' ? 'nights' : 'time'] = ''; second(); }); if (what) by('what').addEventListener('input', look); look(); }
      form.classList.remove('pan'); form.classList.add('goods');
      page(order ? w.send : w[mode], form);
    };
    const mine = (requests, told) => {
      const said = el('p', { class: told ? 'told' : 'err', role: 'alert', hidden: !told }, told || '');
      page(cfg.mine, said, ...requests.map((r) => {
        // "Take it back" says which request it means, and says so when it did not work.
        // One that is confirmed goes with a second press, so that a thumb by mistake loses nobody their place.
        let sure = !r.sure;
        const back = !r.can ? null : el('button', { type: 'button', 'aria-label': `${r.act}: ${r.number}`, onclick: async () => {
          if (!sure) { sure = true; back.textContent = r.sure; back.setAttribute('aria-label', `${r.sure}: ${r.number}`); return; }
          back.disabled = true; said.hidden = true;
          try {
            const x = await api('take-back', { chat: chat(), id: r.id, ask: r.can === 'ask', lang: cfg.lang }), now = x.requests.find((o) => o.id === r.id);
            mine(x.requests, now ? (r.can === 'ask' && now.note) || `${now.number}: ${now.says}` : ''); sent(null);
          } catch (e) { said.className = 'err'; said.textContent = e.status === 429 ? cfg.text.slow : cfg.text.error; said.hidden = false; back.disabled = false; }
        } }, r.act);
        return el('div', { class: 'req' }, el('h3', null, r.number), el('span', null, el('span', { class: `tag ${r.status}` }, r.says)), el('p', { dir: 'auto' }, r.lines), r.note ? el('p', { class: 'soft', dir: 'auto' }, r.note) : null, r.pay ? el('span', null, el('span', { class: `tag ${r.paid ? 'done' : ''}` }, r.pay)) : null, r.link ? el('a', { class: 'lk', href: r.link, target: '_blank', rel: 'noopener' }, menu.says ? menu.says.ask : r.number) : null, back);
      }));
    };
    // Something is sold out. The customer hears once when it is back, in Telegram or by email, and the way back leads to where they came from.
    const tell = async (id) => {
      const from = pan && pan.querySelector('ul.goods') && menu.products.find((p) => p.kinds.some((k) => k.id === id));
      let r; try { r = await api(`tell?kind=${id}&lang=${encodeURIComponent(cfg.lang)}`); } catch (e) { throw Object.assign(new Error('gone'), { say: e.status === 404 ? W().tellGone : '' }); }
      const input = el('input', { id: 'f-mail', type: 'email', autocomplete: 'email', maxlength: '200', dir: 'ltr', required: true }), err = el('p', { class: 'err', id: 'f-err', role: 'alert', hidden: true }), send = el('button', { class: r.tg ? 'alt' : 'go', type: 'submit' }, W().tellGo);
      input.addEventListener('input', () => right(input));
      const form = el('form', { class: 'goods', novalidate: true, onsubmit: async (e) => {
        e.preventDefault(); if (send.disabled) return; send.disabled = true; err.hidden = true;
        try { const x = await api('tell', { kind: id, email: input.value.trim(), lang: cfg.lang }), said = el('p', { class: 'told', role: 'status', tabindex: '-1' }, x.said); put(form, said); said.focus({ preventScroll: true }); } catch (x) {
          err.textContent = x.status === 429 ? cfg.text.slow : (x.status && x.message) || cfg.text.error; err.hidden = false; send.disabled = false;
          if (x.what === 'tellBad') { input.setAttribute('aria-invalid', 'true'); input.setAttribute('aria-describedby', 'f-err'); input.focus(); }
        }
      } }, el('div', { class: 'fd' }, el('label', { for: 'f-mail' }, r.tg ? `${W().tellOr}: ${W().tellMail}` : W().tellMail), input), err, send);
      if (from) way = () => goods(from.id);
      page(W().tellMe, el('h3', { dir: 'auto', lang: r.lang || null }, r.name), ...(r.there ? [el('p', { class: 'told' }, W().tellThere)] : [el('p', { class: 'soft' }, W().tellHow), r.tg ? el('a', { class: 'go', href: r.tg, target: '_blank', rel: 'noopener' }, W().tellTg) : null, r.mail ? form : null]).filter(Boolean));
    };
    const load = async () => { menu = await api(`menu?lang=${encodeURIComponent(cfg.lang)}`); };
    const go = async (what, about) => {
      await load();
      // A product with one price is picked already. The customer still sees the number and the total, and changes them here.
      // The one that was picked this way before, and never touched, makes room for it.
      if (what === 'order' && about && own && picked.get(own) === 1) { picked.delete(own); own = 0; }
      const one = what === 'order' && about && menu.products.find((p) => p.id === about && p.kinds.length === 1 && p.kinds[0].stock); if (one && !picked.has(one.kinds[0].id) && picked.size < menu.most) { own = one.kinds[0].id; picked.set(own, 1); fresh(); }
      // The shop may have turned this off while the page was open.
      if (what === 'tell') return tell(about);
      if (what !== 'mine' && !menu.modes.includes(what)) throw Object.assign(new Error('shut'), { say: menu.text.shut });
      if (what === 'mine') return mine((await api('requests', { chat: chat(), lang: cfg.lang })).requests);
      return what === 'order' ? goods(about) : details(what);
    };
    go.leave = leave;
    return go;
  };
})();
