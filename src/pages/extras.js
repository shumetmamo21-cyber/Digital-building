// Pages that save the owner work: ready questions, facts from a text or website, ideas for posts, the Telegram bot and the poster.
import { html, raw } from '../html.js';
import { HttpError, page } from '../http.js';
import { clearFact } from '../clear.js';
import { addFact, clearAll } from '../facts.js';
import { checkPost, clean, reader } from '../guard.js';
import { STRINGS, pickLang } from '../lang.js';
import { N, T, later, listed, pageLang } from '../i18n.js';
import { localParts, localToUtc } from '../time.js';
import { TelegramError, whatWentWrong } from '../telegram.js';
import { addCost, giveBack, stopToday, take } from '../usage.js';
import { PageError, cleanDomain, readPage, readSite } from '../webpage.js';
import { coverage, readyFor } from '../ready.js';
import { goTo, way } from './path.js';
import { report } from '../report.js';
import { csrf, note, posterPage, signOut } from './layout.js';
import { head, icon, menu } from './parts.js';
import { qrOf } from './admin-tools.js';


export function extraRoutes(app, router, { own, row, show, back, text, plan, planNote, roomFor, tooLong, channelsOf }) {
  const { db, config, posts } = app;
  const insert = (shop, topic, body) => addFact(db, shop, topic, body, app.now());
  // Saves all of them, or none. One that is already there, word for word, is not added twice.
  const addAll = async (ctx, shop, rows) => {
    let error = await tooLong(shop, rows);
    if (error) return error;
    try {
      db.tx(() => { for (const [t, b] of rows) {
        if (db.get('SELECT 1 FROM facts WHERE shop_id=? AND topic=? AND body=?', shop.id, t, b)) continue;
        error = roomFor(ctx, shop, t, b);
        if (error) throw new Error('full');
        insert(shop, t, b);
      } });
    } catch (e) { if (!error) throw e; }
    return error;
  };
  const tooMany = (shop) => db.get("SELECT count(*) n FROM posts WHERE shop_id=? AND status IN ('draft','planned')", shop.id).n > 497;
  const allowed = (a, n = 1) => { if (app.limiter.used(`helper:${a.id}`) + n > 20) throw new HttpError(429, 'That is a lot in one hour. Please wait a while, then try again.'); for (let i = 0; i < n; i++) app.limiter.ok(`helper:${a.id}`, 20, 3600000); };
  // One AI job for the owner. It counts as one answer, and costs nothing when it fails.
  const job = async (ctx, fn) => {
    const now = app.now(), a = ctx.account;
    const stop = stopToday(db, config, a, now);
    if (stop) return { problem: stop === 'day' ? T('Your account has reached its limit for today. Please try again tomorrow.') : T('The AI has reached its limit for today. Please try again tomorrow.') };
    if (!take(db, a, 'answers', now)) return { problem: T("This month's AI answers are used up, or your plan has ended.") };
    try {
      const r = await fn();
      app.alerts.ai();
      addCost(db, a.id, r.cost, now);
      return { data: r.data };
    } catch (e) {
      addCost(db, a.id, e.cost || 0, now, true);
      giveBack(db, a.id, 'answers', now);
      if (e.tooLong) return { problem: T('Your facts are too long for the AI to read in one go. Shorten or delete a few first.') };
      app.alerts.ai(e);
      app.log('ai_failed', { account: a.id, error: String(e.message).slice(0, 200) });
      return { problem: T('The AI did not respond. Please try again in a minute.') };
    }
  };

  // ---- Ready questions for this kind of shop, and what is still missing
  const quickPage = (ctx, shop, typed = {}, error = '', status) => {
    const { have, missing } = coverage(db, shop), at = `/app/s/${shop.id}`, open = db.all("SELECT id, body FROM questions WHERE shop_id=? AND status='open' ORDER BY times DESC, id DESC LIMIT 5", shop.id), many = db.get("SELECT count(*) n FROM questions WHERE shop_id=? AND status='open'", shop.id).n;
    const field = (q) => html`<div class="field"><label for="q${q.i}">${q.ask}</label><textarea id="q${q.i}" name="q${q.i}" rows="2" maxlength="1500" placeholder="${q.sample}">${typed[q.i] || ''}</textarea></div>`;
    // What somebody typed never disappears, also when a fact about it came in the meantime.
    const fields = [...missing, ...have.filter((q) => typed[q.i])], rest = have.filter((q) => !typed[q.i]);
    return show(ctx, { title: T('Ready questions'), shop, tab: shop.step ? '' : 'facts', body: html`${shop.step && way('facts', shop)}${head('Ready questions', 'Customers of a shop like yours ask these most. Answer the ones that fit, in your own language, and leave the rest empty. Each answer becomes a fact.')}${note('bad', error)}
${open.length > 0 && html`<div class="card"><h2>${N(many, 'A customer asked this, and nobody has answered yet', 'Customers asked these, and nobody has answered yet')}</h2><ul>${open.map((q) => html`<li dir="auto">${q.body}</li>`)}</ul><a class="btn go" href="${at}/questions">${N(many, 'Answer it', 'Answer them')}</a></div>`}
${fields.length ? html`<form class="mid card" method="post" action="${at}/facts/start">${csrf(ctx)}<h2>${N(fields.length, 'This one is still missing', 'These {1} are still missing')}</h2>${fields.map(field)}<div class="row"><button class="go">Save my answers</button><a class="btn plain" href="${at}/${shop.step ? 'start?at=facts' : 'facts'}">${shop.step ? T('Back') : T('Skip')}</a></div></form>` : html`<div class="calm"><span class="tile">${icon('check')}</span><p><b>Nothing is missing here.</b> Your facts say something about each of these questions.</p></div>`}
${rest.length > 0 && html`<h2>${N(rest.length, 'You have this one', 'You have these {1}')}</h2><p class="soft small">Found by the words in your facts. Please check that they say enough.</p><ul class="items">${rest.map((q) => html`<li><b>${q.ask}</b>${q.fact.kind_id ? html`<p class="body">The prices of your products say it.</p><a href="${at}/products">Open products</a>` : html`<p class="body" dir="auto">${q.fact.topic}: ${q.fact.body}</p><a href="${at}/facts/${q.fact.id}">Change this fact</a>`}</li>`)}</ul>`}
${!shop.trade && html`<p class="soft small">Say in <a href="${at}/settings">Settings</a> what kind of shop it is, and more questions that fit come here.</p>`}` }, status);
  };
  router.get('/app/s/:shop/facts/start', (ctx) => quickPage(ctx, own(ctx)));
  router.post('/app/s/:shop/facts/start', async (ctx) => {
    const shop = own(ctx), f = await ctx.form(), ready = readyFor(shop), typed = ready.map((q) => text(f, `q${q.i}`, 1500)), rows = ready.map((q) => [q.topic, typed[q.i]]).filter(([, b]) => b);
    if (!rows.length) return quickPage(ctx, shop, typed, T('Please answer at least one question, or press Skip.'), 422);
    const error = await addAll(ctx, shop, rows);
    if (error) return quickPage(ctx, shop, typed, T`${error} Nothing was saved yet.`, 422);
    if (shop.step) { goTo(db, shop, 'try'); return back(shop, 'start?at=try', 'saved'); }
    return back(shop, 'facts', 'quick');
  });

  // ---- Facts from a text or a page of the shop's website
  const findPage = (ctx, shop, { error = '', typed = '', url = '' } = {}, status) => {
    const domains = JSON.parse(shop.domains);
    return show(ctx, { title: T('Find facts'), shop, tab: shop.step ? '' : 'facts', body: html`${shop.step && way('facts', shop)}${head('Find facts in what you have', "The AI makes a list of facts from your text. You check the list before anything is saved. Each time uses one of this month's answers.")}${planNote(ctx)}${note('bad', error)}<div class="two"><div class="panel"><h2>From a text</h2><form method="post" action="/app/s/${shop.id}/facts/find" data-wait="Reading your text…">${csrf(ctx)}<div class="field"><label for="source">Paste it here <span class="hint">A price list, a product description, or messages you send often</span></label><textarea id="source" name="source" rows="9" required maxlength="30000">${typed}</textarea></div><button class="go">Find the facts</button></form></div>
<div class="panel"><h2>From your website</h2>${domains.length ? html`<form method="post" action="/app/s/${shop.id}/facts/find" data-wait="Reading your page…">${csrf(ctx)}<div class="field"><label for="url">Address of a page <span class="hint">On ${listed(domains)}</span></label><input id="url" name="url" required maxlength="300" inputmode="url" value="${url || domains[0]}"></div><label class="check"><input type="checkbox" name="many" value="yes" checked><span>Also read up to five more pages that look useful, such as prices, delivery and contact</span></label><button class="go">Read it</button></form>` : html`<p>Add your website in <a href="/app/s/${shop.id}/settings">Settings</a> first.</p>`}</div></div>` }, status);
  };
  router.get('/app/s/:shop/facts/find', (ctx) => findPage(ctx, own(ctx)));
  router.post('/app/s/:shop/facts/find', async (ctx) => {
    let shop = own(ctx);
    const f = await ctx.form(), url = text(f, 'url', 300);
    let source = text(f, 'source', 30000), pages = [];
    // On the guided path, the address that is typed here is the shop's website when it has none yet.
    if (url && shop.step && shop.domains === '[]') { const d = cleanDomain(url.replace(/^(?:https?:\/\/)?([^/?#]+).*$/i, '$1')); if (d) shop = { ...shop, domains: JSON.stringify([d]) }; }
    if (url) {
      if (!app.limiter.ok(`page:${ctx.account.id}`, 20, 3600000)) throw new HttpError(429, 'That is a lot of pages in one hour. Please wait a while.');
      try { if (f.get('many') === 'yes') { pages = await (app.readSite || readSite)(url, JSON.parse(shop.domains)); source = pages.map((p) => p.text).join('\n\n').slice(0, 30000); } else source = await (app.readPage || readPage)(url, JSON.parse(shop.domains)); } catch (e) { if (!(e instanceof PageError)) throw e; return findPage(ctx, shop, { error: e.message, url }, 422); }
    }
    if (source.length < 15) return findPage(ctx, shop, { error: T('Please paste a longer text.'), typed: source }, 422);
    // It could be read, so it is the shop's own from now on.
    if (url) db.run("UPDATE shops SET domains=? WHERE id=? AND domains='[]'", shop.domains, shop.id);
    allowed(ctx.account);
    const r = await job(ctx, () => app.ai.facts({ shop, text: source }));
    if (r.problem) return findPage(ctx, shop, { error: r.problem, typed: url ? '' : source, url }, 422);
    // Every number, price and link has to stand in the text it came from. What fails is left out, and the page says so.
    const all = (Array.isArray(r.data.facts) ? r.data.facts : []).slice(0, 40).map((x) => ({ topic: clean(x?.topic).replace(/\s+/g, ' ').slice(0, 120), body: clean(x?.fact).slice(0, 1500) })).filter((x) => x.topic && x.body);
    const wrong = reader([source]), good = all.filter((x) => !wrong(`${x.topic}\n${x.body}`)), dropped = all.length - good.length;
    if (!good.length) return findPage(ctx, shop, { error: T('No facts were found in it. Try a text with prices, times or rules in it.'), typed: url ? '' : source, url }, 422);
    // The list is kept until the owner has checked it, so that nothing is lost when the phone goes away in between.
    const mine = new Set(db.all('SELECT topic, body FROM facts WHERE shop_id=?', shop.id).map((x) => `${x.topic}\n${x.body}`)), left = good.filter((x) => !mine.has(`${x.topic}\n${x.body}`)).map((x) => ({ ...x, from: pages.length > 1 ? cameFrom(x, pages) : '' }));
    if (!left.length) return findPage(ctx, shop, { error: T('Everything in it stands in your facts already.'), typed: url ? '' : source, url }, 422);
    db.run('INSERT INTO finds(shop_id,data,at) VALUES(?,?,?) ON CONFLICT(shop_id) DO UPDATE SET data=excluded.data, at=excluded.at', shop.id, JSON.stringify({ facts: left, dropped, pages: pages.map((p) => p.path) }), app.now());
    return back(shop, 'facts/check');
  });
  // The page of the website that says it: the one that shares the most words and numbers with the fact. A word that stands on every page says little.
  const cameFrom = (x, pages) => {
    const words = [...new Set(`${x.topic} ${x.body}`.toLowerCase().match(/[\p{L}\p{M}\p{N}]{2,}/gu) || [])], lows = pages.map((p) => p.text.toLowerCase()), sum = pages.map(() => 0);
    for (const w of words) { const on = lows.map((l) => l.includes(w)), n = on.filter(Boolean).length; on.forEach((yes, i) => { if (yes) sum[i] += 1 / n; }); }
    return pages.map((p, i) => [sum[i], p.path]).reduce((a, b) => (b[0] > a[0] ? b : a))[1];
  };
  const checkFacts = (ctx, shop, typed = null, error = '', status) => {
    const row = db.get('SELECT * FROM finds WHERE shop_id=?', shop.id);
    // Saved in another tab, or too old: what was typed is still shown again when it can't be saved.
    if (!row && !typed) return back(shop, shop.step ? 'start?at=facts' : 'facts/find');
    const { facts, dropped, pages } = row ? JSON.parse(row.data) : { facts: Array.from({ length: 40 }, (_, i) => i).filter((i) => typed.has(`b${i}`)).map(() => ({ topic: '', body: '' })), dropped: 0, pages: [] }, topics = new Set(db.all('SELECT topic FROM facts WHERE shop_id=?', shop.id).map((f) => f.topic.toLowerCase())), val = (i, k, was) => typed?.get(`${k}${i}`) ?? was, on = new Set(typed ? typed.getAll('use') : facts.map((_, i) => String(i)));
    return show(ctx, { title: T('Check the facts'), shop, tab: shop.step ? '' : 'facts', body: html`${shop.step && way('facts', shop)}<h1>${N(facts.length, 'Check this fact', 'Check these {1} facts')}</h1><p>Untick or change what isn't right. Nothing is saved until you press the button.</p>${note('bad', error)}${pages.length > 1 && html`<p class="soft small">${T`These pages of your website were read: ${listed(pages)}`}</p>`}${dropped > 0 && note('warn', N(dropped, '{1} fact was left out, because a number or link in it did not match your text.', '{1} facts were left out, because a number or link in them did not match your text.'))}<form class="mid" method="post" action="/app/s/${shop.id}/facts/found">${csrf(ctx)}<ul class="items">${facts.map((x, i) => html`<li><label class="check"><input type="checkbox" name="use" value="${i}"${on.has(String(i)) ? raw(' checked') : ''}><span>Use this</span></label><div class="field"><label for="t${i}">Subject${topics.has(x.topic.toLowerCase()) && html` <span class="hint">You already have a fact with this subject</span>`}</label><input id="t${i}" name="t${i}" maxlength="120" value="${val(i, 't', x.topic)}"></div><div class="field"><label for="b${i}">Fact${x.from && html` <span class="hint">${T`From the page ${x.from}`}</span>`}</label><textarea id="b${i}" name="b${i}" rows="3" maxlength="1500">${val(i, 'b', x.body)}</textarea></div></li>`)}</ul><div class="row"><button class="go">Save the ticked facts</button></div></form><form method="post" action="/app/s/${shop.id}/facts/found">${csrf(ctx)}<button class="plain" name="drop" value="yes">Throw this list away</button></form>` }, status);
  };
  router.get('/app/s/:shop/facts/check', (ctx) => checkFacts(ctx, own(ctx)));
  router.post('/app/s/:shop/facts/found', async (ctx) => {
    const shop = own(ctx), f = await ctx.form(), after = (ok) => { db.run('DELETE FROM finds WHERE shop_id=?', shop.id); return shop.step ? back(shop, `start?at=${ok ? 'try' : 'facts'}`, ok) : back(shop, 'facts', ok); };
    if (f.get('drop')) return after('');
    const rows = f.getAll('use').filter((i) => /^\d{1,2}$/.test(i)).map((i) => [text(f, `t${i}`, 120), text(f, `b${i}`, 1500)]).filter(([t, b]) => t && b);
    if (!rows.length) return checkFacts(ctx, shop, f, T('Tick at least one fact, or throw the list away.'), 422);
    const error = await addAll(ctx, shop, rows);
    if (error) return checkFacts(ctx, shop, f, T`${error} Nothing was saved. Untick a few, and try again.`, 422);
    goTo(db, shop, 'try');
    return after('saved');
  });

  // ---- Posts written by the AI
  const language = (shop) => (shop.language === 'auto' ? 'the language of the idea' : STRINGS[shop.language].name);
  router.post('/app/s/:shop/posts/write', async (ctx) => {
    const shop = own(ctx), idea = text(await ctx.form(), 'idea', 600);
    if (!idea) return back(shop, 'posts/new');
    if (tooMany(shop)) return back(shop, 'posts', 'full');
    allowed(ctx.account);
    const facts = db.all('SELECT * FROM facts WHERE shop_id=? ORDER BY id', shop.id), r = await job(ctx, () => app.ai.write({ shop, facts: clearAll(facts, shop), idea, language: language(shop) }));
    const t = r.problem ? '' : checkPost(r.data?.post, facts, shop, [idea]), ok = !!t;
    const id = posts.save(shop, null, { text: ok ? t : idea, photo: null, channels: channelsOf(shop).map((c) => c.id), due: undefined });
    return back(shop, `posts/${id}`, ok ? 'written' : r.problem ? 'notwritten' : 'unchecked');
  });
  // Three drafts from the facts that customers ask about most, with a time for each. The owner decides what goes out.
  router.post('/app/s/:shop/posts/week', async (ctx) => {
    const shop = own(ctx), now = app.now();
    await ctx.form();
    const used = new Set(db.all('SELECT fact_id FROM posts WHERE shop_id=? AND fact_id IS NOT NULL AND created_at>?', shop.id, now - 30 * 86400000).map((p) => p.fact_id));
    const all = [...report(db, shop, now).top.map((x) => x.fact), ...db.all('SELECT * FROM facts WHERE shop_id=? ORDER BY updated_at DESC', shop.id)].filter((f, i, a) => a.findIndex((x) => x.id === f.id) === i);
    const picked = [...all.filter((f) => !used.has(f.id)), ...all.filter((f) => used.has(f.id))].slice(0, 3);
    if (!picked.length) return back(shop, 'posts', 'nofacts');
    if (tooMany(shop)) return back(shop, 'posts', 'full');
    allowed(ctx.account, picked.length);
    const channels = channelsOf(shop).map((c) => c.id), base = Date.parse(localParts(now, shop.timezone).date + 'T00:00:00Z');
    await Promise.all(picked.map(async (fact, i) => {
      const r = await job(ctx, () => app.ai.post({ shop, fact: clearFact(fact, shop), language: shop.language === 'auto' ? 'the same language as the fact' : STRINGS[shop.language].name, note: '' })), t = checkPost(r.data?.post, [fact], shop), ok = !!t;
      const day = new Date(base + (1 + i * 2) * 86400000).toISOString().slice(0, 10);
      if (db.get('SELECT 1 FROM shops WHERE id=?', shop.id)) posts.save(shop, null, { text: ok ? t : fact.body, photo: null, channels, due: undefined, idea: localToUtc(day, '10:00', shop.timezone), factId: fact.id });
    }));
    return back(shop, 'posts', 'ideas');
  });
  router.post('/app/s/:shop/posts/:id/plan', async (ctx) => {
    const shop = own(ctx), p = row('posts', ctx.params.id, shop.id);
    await ctx.form();
    const channels = db.all('SELECT channel_id id FROM targets WHERE post_id=?', p.id).map((c) => c.id);
    if (p.status !== 'draft' || !p.due_at || posts.problems({ text: p.body, photo: p.photo, channels, due: p.due_at }).length) return back(shop, `posts/${p.id}`);
    posts.save(shop, p.id, { text: p.body, photo: p.photo, channels, due: p.due_at, repeats: p.repeats });
    return back(shop, 'posts', 'planned');
  });

  // ---- The Telegram bot
  const botPage = (ctx, shop, error = '', status) => {
    const b = app.bots.get(shop.id);
    return show(ctx, { title: T('Telegram'), shop, tab: 'telegram', body: html`${head('Answer customers on Telegram', b && !b.problem ? '' : "Customers write to your bot, and it answers from your facts, day and night. What it doesn't know comes to you.")}${note('bad', error || T(b?.problem) || '')}${b && !b.problem ? html`<div class="note good"><p><b>@${b.username} is answering.</b> It uses the same facts and the same checks as your chat box.</p></div>
<div class="card"><h2>${icon('share')} Share your bot</h2><pre id="tglink">${app.bots.link(b)}</pre><div class="row"><button type="button" class="go" data-copy="#tglink">Copy the link</button><a class="btn" href="${app.bots.link(b)}" target="_blank" rel="noopener">Open it</a><a class="btn" href="/app/s/${shop.id}/poster?to=telegram">Print a poster</a></div></div>
<div class="card"><h2>${icon('questions')} Get questions in your own Telegram</h2>${b.owner_chat ? html`<p>Questions that the bot can't answer go to <b>${b.owner_name || T('you')}</b> in Telegram. Reply to the message, and the customer gets your answer.</p><form method="post" action="/app/s/${shop.id}/telegram/forget">${csrf(ctx)}<button>Stop sending them to me</button></form>` : html`<p>Open this on the phone with your own Telegram, and press Start. Questions then come to you there, and you answer with a reply. This link is only for you, so don't share it.</p><a class="btn go" href="${app.bots.link(b, true)}" target="_blank" rel="noopener">Send questions to my Telegram</a>`}</div>
<h2 class="after">Turn it off</h2><form method="post" action="/app/s/${shop.id}/telegram/stop" data-confirm="Stop answering customers on Telegram?">${csrf(ctx)}<button class="plain danger">Disconnect this bot</button></form>` : html`<div class="card mid"><h2>${icon('telegram')} Connect a bot</h2><ol><li>In Telegram, open <b>@BotFather</b> and send <code>/newbot</code>.</li><li>Pick a name, then a username that ends in "bot".</li><li>Copy the token it sends you, and paste it here.</li></ol><form class="narrow" method="post" action="/app/s/${shop.id}/telegram">${csrf(ctx)}<div class="field"><label for="token">Bot token</label><input id="token" name="token" required maxlength="100" autocomplete="off" autocapitalize="none" spellcheck="false"></div><button class="go">Connect my bot</button></form><p class="soft small">If the bot already works somewhere else, it stops working there.</p></div>`}` }, status);
  };
  router.get('/app/s/:shop/telegram', (ctx) => botPage(ctx, own(ctx)));
  router.post('/app/s/:shop/telegram', async (ctx) => {
    const shop = own(ctx), token = text(await ctx.form(), 'token', 100);
    if (!/^\d{5,15}:[\w-]{30,60}$/.test(token)) return botPage(ctx, shop, T('That does not look like a bot token. It has numbers, a colon, then letters.'), 422);
    if (!app.limiter.ok(`tg:${ctx.account.id}`, 15, 600000)) throw new HttpError(429, 'Too many tries. Please wait ten minutes.');
    try { await app.bots.connect(shop, token); } catch (e) {
      if (!(e instanceof TelegramError)) throw e;
      return botPage(ctx, shop, [401, 404].includes(e.code) ? T('Telegram does not accept this bot token. Copy it again from @BotFather.') : whatWentWrong(e.message), 422);
    }
    return back(shop, 'telegram', 'bot');
  });
  router.post('/app/s/:shop/telegram/stop', async (ctx) => { const shop = own(ctx); await ctx.form(); await app.bots.disconnect(shop); return back(shop, 'telegram', 'botoff'); });
  router.post('/app/s/:shop/telegram/forget', async (ctx) => { const shop = own(ctx); await ctx.form(); app.bots.forgetOwner(shop.id); return back(shop, 'telegram', 'saved'); });

  // ---- Everything else, for the menu on a phone
  router.get('/app/s/:shop/more', (ctx) => {
    const shop = own(ctx), s = `/app/s/${shop.id}`, many = db.get('SELECT count(*) n FROM shops WHERE account_id=?', shop.account_id).n > 1;
    return show(ctx, { title: T('More'), shop, tab: 'more', body: html`<h1>More</h1>${menu([[`${s}/products`, 'Products', 'What you sell, with exact prices', 'bag'], [`${s}/requests`, 'Requests', 'Orders and visits that customers ask for', 'inbox'], ...(shop.asks ? [[`${s}/posts`, 'Posts', 'Plan what your shop says', 'posts']] : []), [`${s}/try`, 'Try it', 'Ask what a customer would ask', 'try'], [`${s}/install`, 'Share the chat', 'Website, link and poster', 'share'], [`${s}/telegram`, 'Telegram', 'Let your bot answer customers', 'telegram'], [`${s}/chats`, 'Chats', 'Read what customers asked', 'chats'], [`${s}/report`, 'Report', 'Your last seven days', 'report'], [`${s}/settings`, 'Settings', 'Name, colors, languages and emails', 'settings']])}
<h2>Your account</h2>${menu([...(many ? [['/app', 'All my shops', '', 'bag']] : []), ['/app/new', 'Add a shop', '', 'plus'], ['/app/billing', 'Plan and payments', plan(ctx).name, 'plan'], ['/app/account', 'Account', ctx.account.email, 'account'], ...(ctx.isAdmin ? [['/admin', 'Admin', 'Your whole app', 'admin']] : []), ['/guides', 'Help', 'Guides, a search, and how to reach us', 'help']])}${signOut(ctx)}` });
  });

  // ---- A poster to print
  router.get('/app/s/:shop/poster', (ctx) => {
    const shop = own(ctx), b = app.bots.get(shop.id), tg = ctx.query.get('to') === 'telegram' && b, link = tg ? app.bots.link(b) : `${config.baseUrl}/c/${shop.key}`, l = pickLang(shop.language === 'auto' ? pageLang() : shop.language);
    return page(posterPage(app, { title: T`Poster for ${shop.name}`, body: html`<div class="poster-tools"><button type="button" class="go" data-print>Print it</button><a class="btn" href="/app/s/${shop.id}/${tg ? 'telegram' : 'install'}">Back</a></div><main class="poster" lang="${l}"><div class="hem"></div><p class="poster-shop">${shop.name}</p><h1>${STRINGS[l].open}</h1><div class="poster-code">${qrOf(link, T`Code that opens ${link}`)}</div><p class="poster-link">${link.replace(/^https?:\/\//, '')}</p><div class="hem end"></div></main>` }));
  });
}
