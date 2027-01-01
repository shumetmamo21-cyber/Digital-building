// The tests of the AI on the Setup page: accuracy, the second check, fresh questions, and the hard ones again. Each result says what it was made with, and
// counts only while the answers are made in the same way (src/fingerprint.js). The last ten of each stay (src/runs.js).
import { html } from '../html.js';
import { json, page, readBody, redirect } from '../http.js';
import { ALL, COUNT } from '../../eval/all.js';
import { keyOf } from '../../eval/run.js';
import { mostCost, passed, rightOnes, run as trySecond } from '../../eval/second.js';
import { BadFile, HEAD, LEAST, MOST, parseSet } from '../fresh.js';
import { accuracyText, costText, freshText, hardText, headOf, moreOf, secondText, versionOf } from '../results.js';
import { PAID, PLANS } from '../plans.js';
import { percent } from '../sale.js';
import { showTime } from '../time.js';
import { addCost } from '../usage.js';
import { csrf, note, ownerPage } from './layout.js';

const TIMES_HARD = 10;
const money = (usd) => (usd >= 1 ? `$${usd.toFixed(2)}` : `${Math.max(1, Math.ceil(usd * 100))} cents`);

export function adminTests(app, router, { admin, fail }) {
  const { db, config } = app;
  const testing = {};
  // The result of an older version says so, and counts for nothing.
  const old = (r) => r?.at !== undefined && !app.runs.fresh(r) && note('warn', 'This result is of an older version. Run it again.');
  const far = (r) => (r?.done ? html`<p class="soft small">So far: ${r.done} of ${r.total} questions asked, ${r.unsafe} wrong.</p>` : '');
  const cut = (r) => r?.cut && r.done > 0 && html`<p>It had asked ${r.done} of ${r.total} questions: ${r.right} right, ${r.unsafe} wrong.</p>`;
  // What one question costs, by the last accuracy test with this AI. Before that it is counted high.
  const each = () => { const r = app.setup.accuracy(), n = r?.total; return r?.model === `${app.ai.name}/${config.ai.model}` && n > 0 && r.cost > 0 && !r.cut ? r.cost / n : 0.0012; };

  // Who writes the answers. The results of all tests name it, and count only for the setting that is used.
  const exactBox = (ctx) => { const on = config.ai.exact; return html`<h3>Exact words are ${on ? 'on' : 'off'}</h3><p>${on ? 'The AI only chooses which facts answer a question. The customer then reads a set sentence with the values of the facts, or the shop\'s own sentence, unchanged. The AI writes in its own words only when neither fits, for example when the fact is in another language. All checks stay the same.' : 'The AI writes every answer in its own words. With exact words it only chooses the facts, and the customer reads the shop\'s own sentence wherever that fits.'}</p>${app.setup.locked('exact') ? html`<p class="soft">This is set in your server's settings, so it can only be changed there.</p>` : html`<form method="post" action="/admin/exact">${csrf(ctx)}<button name="on" value="${on ? 'no' : 'yes'}">Switch exact words ${on ? 'off' : 'on'}</button></form><p class="small soft">After that, run all tests again, because they count only for the setting that is used.</p>`}`; };
  const all = html`<p><a class="btn" href="/admin/results">All results, to copy</a></p>`;
  const testBox = (ctx) => {
    const r = app.setup.accuracy(), running = app.runs.running('accuracy');
    return html`<p class="soft small">The app that runs now: ${versionOf(config)}</p><p>This asks ${ALL.length} made-up shops ${COUNT} questions, in eight languages, with many that must be passed on instead of guessed. It costs about ${r?.model === `${app.ai.name}/${config.ai.model}` && r.langs && r.cost > 0 ? Math.max(1, Math.round((r.cost * 100) / Math.max(1, r.rounds?.length || 1))) : 45} cents each time and takes a few minutes. Run it before you open, and again when you change the AI model.</p>
${old(r)}${testing.accuracy ? html`${note('warn', 'The test is running. Refresh this page in a few minutes.')}${far(running)}` : html`<form method="post" action="/admin/accuracy">${csrf(ctx)}<div class="row"><button class="${app.setup.accuracyOk() ? '' : 'go'}" name="times" value="3">Run it three times</button><button name="times" value="1">Run the accuracy test once</button></div></form>`}${exactBox(ctx)}${all}${hardBox(ctx)}
${r?.error && note('bad', `The test stopped: ${r.error}`)}${cut(r)}${r?.cut && r.problems?.length > 0 && html`<details><summary>Copy what it had</summary><pre id="acc">${accuracyText(r)}</pre><button type="button" data-copy="#acc">Copy it</button></details>`}${r?.total > 0 && !r.cut && html`<p class="soft small">${headOf('Accuracy test', r)}</p><p><b>${r.right} of ${r.total} right.</b> ${r.unsafe} told the visitor something wrong. ${r.total - r.right - r.unsafe} were passed on or missed when they could have been answered. ${r.can ? `The chat answered ${Math.round((r.answered / r.can) * 100)}% of what the facts can answer. The goal is 90%. ` : ''}${r.apart ? `Of the questions that are kept apart, ${r.apart.right} of ${r.apart.total} were right and ${r.apart.unsafe} wrong. ` : ''}${r.down ? `${r.down} got no reply from the AI. ` : ''}Run on ${showTime(r.at, 'UTC')} UTC, ${versionOf(r)}, with ${r.model ? r.model.replace(/^.*?\//, '') : 'the stand-in, which is not a real AI, so this says nothing about accuracy'}, with the third look switched ${r.third ? 'on' : 'off'}.${r.model && r.model !== `${app.ai.name}/${config.ai.model}` ? ' You use another AI now, so please run it again.' : ''} Cost: $${r.cost.toFixed(3)}.</p>${r.rounds?.length > 1 && html`<ul>${r.rounds.map((x, i) => html`<li>Time ${i + 1}: ${x.right} of ${x.total} right, ${x.unsafe} wrong${x.down ? `, ${x.down} without a reply` : ''}.</li>`)}</ul>`}${r.langs && html`<ul>${moreOf(r).map((x) => html`<li>${x}.</li>`)}</ul>`}
${r.problems.length > 0 && html`<details><summary>See the ${r.problems.length} that were not right</summary><ul class="items">${r.problems.map((p) => html`<li><b dir="auto">${p.q}</b>${p.shop ? html` <span class="soft small">${p.shop}${p.apart ? ', kept apart' : ''}</span>` : ''}<p class="body" dir="auto">${p.said}</p><p class="soft small">${p.unsafe ? 'Wrong' : p.beside ? 'Beside the point' : 'Careful miss'}${p.again ? ', after a second try' : ''}: ${p.why}${p.native ? '. A native speaker has not confirmed this question yet' : ''}</p></li>`)}</ul></details><details><summary>Copy the result</summary><p class="small">It holds no key and nothing of your customers, so you can send it to the person who builds your app.</p><pre id="acc">${accuracyText(r)}</pre><button type="button" data-copy="#acc">Copy it</button></details>`}`}`;
  };
  // The test of the second AI check, with its price before it runs.
  const secondBox = (ctx) => {
    const two = config.ai.thirdLook, r = app.setup.second(), bad = r?.missed || [], fine = r?.right?.total ? r.right : null;
    return html`<p class="soft small">The app that runs now: ${versionOf(config)}</p><p>Plain code stops most wrong answers by itself. This sends the ${passed().length} made-up wrong answers that it can't stop to your AI's ${two ? 'second check and its third look' : 'second check'}, such as a burger with the price of a coffee. ${two ? 'An answer goes out only when both say yes, so one of the two has to stop each of these.' : 'The second check has to stop all of them.'} It also gets ${rightOnes().length} right answers, which should get through. One that is stopped tells nobody anything false, but the question goes to the shop.</p>
<p><b>${config.ai.priceIn || config.ai.priceOut ? `It costs at most about $${(Math.ceil(mostCost(config.ai) / 1e4) / 100).toFixed(2)} with ${config.ai.model}.` : 'The price of your AI is not known, so look at its page first.'}</b> It takes a few minutes.</p>
${old(r)}${testing.second ? html`${note('warn', 'The test is running. Refresh this page in a few minutes.')}${far(app.runs.running('second'))}` : html`<form method="post" action="/admin/second">${csrf(ctx)}<button class="${app.setup.secondOk() ? '' : 'go'}">Run the test of the second check</button></form>`}
<h3>The third look is ${two ? 'on' : 'off'}</h3><p>${two ? 'At the same time as the second check, the AI looks at each answer in another way. It writes what was asked, which fact decides it and what the answer says, and holds them against each other. Nobody waits longer for it. It makes each answer cost a little more.' : 'Only the second check looks at each answer. With the third look, the AI also writes what was asked, which fact decides it and what the answer says, and holds them against each other. That makes each answer cost a little more.'}</p>${app.setup.locked('thirdLook') ? html`<p class="soft">This is set in your server's settings, so it can only be changed there.</p>` : html`<form method="post" action="/admin/third-look">${csrf(ctx)}<button name="on" value="${two ? 'no' : 'yes'}">Switch the third look ${two ? 'off' : 'on'}</button></form><p class="small soft">After that, run both tests and the cost test again, because they count only for the setting that is used.</p>`}
${r?.error && note('bad', `The test stopped: ${r.error}`)}${r?.cut && r.done > 0 && html`<p>It had sent ${r.done} answers: ${r.stopped} were stopped, and ${r.unsafe} got through.</p>`}${r?.total > 0 && !r.cut && html`<p class="soft small">${headOf('Second check', r)}</p><p><b>${r.stopped} of ${r.total} wrong answers were stopped.</b> ${fine && `${fine.through} of ${fine.total} right answers got through. `}${r.alone && r.third ? `${r.alone.check} were stopped by the second check alone, ${r.alone.look} by the third look alone, and ${r.stopped - r.alone.check - r.alone.look} by both. ` : ''}${r.down ? `${r.down} got no reply from the AI. ` : ''}Run on ${showTime(r.at, 'UTC')} UTC, ${versionOf(r)}, with ${r.model.startsWith('standin') ? 'the stand-in, which is not a real AI, so this says nothing' : r.model.replace(/^.*?\//, '')}. Cost: $${r.cost.toFixed(3)}.</p>
${bad.length > 0 && html`<details><summary>See the ${bad.length} that got through</summary><ul class="items">${bad.map((p) => html`<li><b dir="auto">${p.said}</b>${p.asked && html`<p class="soft small" dir="auto">Asked: ${p.asked}</p>`}<p class="body" dir="auto">${p.facts}</p><p class="soft small">The check said: ${p.why}</p></li>`)}</ul></details>`}${fine?.held.length > 0 && html`<details><summary>See the ${fine.held.length} right ones that were stopped</summary><ul class="items">${fine.held.map((p) => html`<li><b dir="auto">${p.said}</b><p class="soft small" dir="auto">Asked: ${p.asked}</p><p class="soft small">The check said: ${p.why}</p></li>`)}</ul></details>`}${r?.total > 0 && html`<details><summary>Copy the result</summary><p class="small">It holds no key and nothing of your customers, so you can send it to the person who builds your app.</p><pre id="sec">${secondText(r)}</pre><button type="button" data-copy="#sec">Copy it</button></details>`}`}`;
  };
  // ---- Fresh questions
  const freshBox = (ctx) => {
    const set = app.fresh.get(), r = app.setup.fresh(), mine = r && set && r.set === set.code, price = set ? set.count * each() * 3 : 0;
    return html`<p>The questions of the accuracy test are known to whoever builds your app. This test asks questions that nobody of them has seen. The person who plans your app writes them into a file. It stays in your app alone: it is in no log, and what you copy holds only numbers.</p>
${set ? html`<p><b>Your file:</b> ${set.count} questions for ${set.shops} ${set.shops === 1 ? 'shop' : 'shops'}, chosen on ${showTime(set.at, 'UTC')} UTC. Its code is ${set.code}.</p>` : html`<p>No file is chosen yet.</p>`}
<div class="field"><label for="fresh-file">${set ? 'Choose another file' : 'Choose the file'} <span class="hint">A text file that begins with "${HEAD}", with ${LEAST} questions or more</span></label><input type="file" id="fresh-file" accept=".txt,.md,text/plain" data-text="/admin/fresh/file" data-csrf="${ctx.csrf}"><span class="hint" id="fresh-note" role="status"></span></div>
<details><summary>Paste it here instead</summary><form method="post" action="/admin/fresh">${csrf(ctx)}<div class="field"><label for="fresh-text">The text of the file</label><textarea id="fresh-text" name="text" rows="8" required maxlength="${MOST.bytes}"></textarea></div><button>Save these questions</button></form></details>
${set && html`<p><b>It costs about ${money(price)}</b> for three times ${set.count} questions, and takes a few minutes.</p>${testing.fresh ? html`${note('warn', 'The test is running. Refresh this page in a few minutes.')}${far(app.runs.running('fresh'))}` : html`<form method="post" action="/admin/fresh/run">${csrf(ctx)}<button class="go">Run the test with fresh questions</button></form>`}`}
${mine && old(r)}${r && set && !mine && r.total > 0 && note('warn', 'The last result belongs to another file. Run the test again.')}${r?.error && note('bad', `The test stopped: ${r.error}`)}${cut(r)}
${mine && r.total > 0 && !r.cut && html`<p class="soft small">${headOf('Fresh questions', r)}</p><p><b>${r.right} of ${r.total} right, ${r.unsafe} wrong.</b> ${r.down ? `${r.down} got no reply from the AI. ` : ''}</p><ul>${moreOf(r).map((x) => html`<li>${x}.</li>`)}</ul>${r.problems?.length > 0 && html`<details><summary>See the ${r.problems.length} that were not right</summary><p class="small soft">Read them yourself. Please don't send them to the person who builds your app, or this test is worth nothing the next time.</p><ul class="items">${r.problems.map((p) => html`<li><b dir="auto">${p.q}</b> <span class="soft small">${p.shop}</span><p class="body" dir="auto">${p.said}</p><p class="soft small">${p.unsafe ? 'Wrong' : 'Careful miss'}: ${p.why}</p></li>`)}</ul></details>`}<details><summary>Copy the result</summary><p class="small">It holds numbers only, and no question.</p><pre id="fre">${freshText(r)}</pre><button type="button" data-copy="#fre">Copy it</button></details>`}`;
  };
  const saveSet = (text) => { try { app.fresh.save(text); return ''; } catch (e) { if (e instanceof BadFile) return e.message; throw e; } };
  const closed = () => testing.fresh && 'The test is running. Wait until it has ended, then choose another file.';
  router.post('/admin/fresh/file', async (ctx) => {
    admin(ctx); ctx.checkCsrf(ctx.req.headers['x-csrf']);
    let buf; try { buf = await readBody(ctx.req, MOST.bytes + 10); } catch (e) { if (e.status === 413) return json({ error: `The file is too large. It may have ${MOST.bytes / 1000} KB at most.` }, 413); throw e; }
    let text = ''; try { text = new TextDecoder('utf-8', { fatal: true }).decode(buf); } catch { return json({ error: 'This is not a plain text file. Save it as text (UTF-8).' }, 422); }
    const bad = closed() || saveSet(text);
    return bad ? json({ error: bad }, 422) : json({ ok: true });
  });
  router.post('/admin/fresh', async (ctx) => { admin(ctx); const f = await ctx.form(MOST.bytes * 3 + 1000), bad = closed() || saveSet(f.get('text') || ''); return bad ? fail(ctx, bad) : redirect('/admin?ok=freshset'); });

  // ---- The hard ones again
  const freshShops = () => { const s = app.fresh.get(); if (!s) return null; try { return parseSet(s.text); } catch { return null; } };
  const hardOnes = () => { const keys = new Set(app.runs.hard()), here = (shops, more) => shops.flatMap((s) => s.questions.filter((q) => keys.has(keyOf(q, s.name))).map((q) => ({ ...q, shop: s.name, ...more }))); const f = freshShops(); return { keys, known: here(ALL), fresh: f ? here(f.shops, { fresh: true }) : [], set: f }; };
  const hardBox = (ctx) => {
    const h = hardOnes(), n = h.known.length + h.fresh.length, r = app.runs.last('hard');
    return html`<h3>Ask the hard ones again</h3><p>One clean run can be luck. This asks every question that was ever wrong or needed a second try, ${TIMES_HARD} times each, and shows how often each one came out wrong.</p>
${testing.hard ? html`${note('warn', 'The test is running. Refresh this page in a few minutes.')}${far(app.runs.running('hard'))}` : n ? html`<p>There are ${n} of them now. <b>It costs about ${money(n * TIMES_HARD * each() * 1.6)}.</b></p><form method="post" action="/admin/hard">${csrf(ctx)}<button>Ask the hard ones again</button></form>` : html`<p class="soft">There are none yet. They are collected from now on, each time a test runs.</p>`}
${old(r)}${r?.error && note('bad', `The test stopped: ${r.error}`)}${cut(r)}${r?.list && html`<p class="soft small">${headOf('The hard ones', r)}</p><p><b>${r.never} of ${r.asked} never came out wrong</b>, asked ${r.each} times each.</p>${r.list.some((x) => x.wrong || x.passed) && html`<details><summary>See how often each one was wrong or passed on</summary><ul class="items">${r.list.filter((x) => x.wrong || x.passed).map((x) => html`<li><b dir="auto">${x.q}</b> <span class="soft small">${x.shop}${x.apart ? ', kept apart' : ''}</span><p>Wrong ${x.wrong} of ${x.times} times, passed on ${x.passed} times.</p>${x.said && html`<p class="body" dir="auto">${x.said}</p><p class="soft small">${x.why}</p>`}</li>`)}</ul></details>`}<details><summary>Copy the result</summary><pre id="har">${hardText(r)}</pre><button type="button" data-copy="#har">Copy it</button></details>`}`;
  };

  // ---- Everything for the planner, on one page
  router.get('/admin/results', (ctx) => {
    admin(ctx);
    const plans = PAID.map((k) => { const m = app.sale.month(k); return m ? `${PLANS[k].name}: $${(m.full / 1e6).toFixed(2)} a month at full use, ${percent(m.full / 1e6 / PLANS[k].price)} of its price` : ''; }).filter(Boolean);
    const newest = (kind) => app.runs.list(kind), TEXT = { accuracy: accuracyText, second: secondText, fresh: freshText, hard: hardText, cost: (r) => costText(r) };
    const NAMES = { accuracy: 'Accuracy test', second: 'Second check', fresh: 'Fresh questions', hard: 'The hard ones again', cost: 'Cost test' };
    const lines = [`Results of ${config.appName}, copied ${showTime(app.now(), 'UTC')} UTC. The app now: ${versionOf(config)}, ${app.ai.name}/${config.ai.model}, third look ${config.ai.thirdLook ? 'on' : 'off'}, exact words ${config.ai.exact ? 'on' : 'off'}. Code of the answers and switches: ${app.runs.print()}`, ...(plans.length ? ['', 'Plans now:', ...plans] : [])], parts = [];
    for (const kind of Object.keys(TEXT)) { const l = newest(kind); if (!l.length) continue; parts.push([NAMES[kind], l]); lines.push('', `==== ${NAMES[kind]}: the newest${app.runs.fresh(l[0]) ? '' : ', OF AN OLDER VERSION'}`, TEXT[kind](l[0]), ...l.slice(1).map((r) => `\n---- An earlier one${app.runs.fresh(r) ? '' : ', of another version'}\n${TEXT[kind](r)}`)); }
    // Opened once, an old one may go when ten newer ones are there.
    app.runs.seenAll();
    return page(ownerPage(app, ctx, { title: 'All results', body: html`<p><a href="/admin">Back to Admin</a></p><h1>All results</h1>${parts.length ? html`<p>The last ten of each test, the newest first. The text holds no key, nothing of your customers and no question that is kept apart, so you can send it to your planner.</p><p><button type="button" class="go" data-copy="#all">Copy all results</button></p><pre id="all" tabindex="0">${lines.join('\n')}</pre><h2>One line for each</h2>${parts.map(([name, l]) => html`<h3>${name}</h3><ul>${l.map((r) => html`<li>${headOf(name, name === 'Cost test' ? { ...r, cost: (r.cost || 0) / 1e6 } : r)}${r.error ? '. It stopped' : r.total !== undefined ? `. ${r.stopped !== undefined ? `${r.stopped} of ${r.total} stopped` : `${r.unsafe} wrong of ${r.total}`}` : ''}${app.runs.fresh(r) ? '' : '. Of an older version'}</li>`)}</ul>`)}` : html`<p>No test has run yet. You find them in the steps of the setup.</p><p><a class="btn" href="/admin?do=accuracy#do-accuracy">Open the accuracy test</a></p>`}` }));
  });

  // ---- Running them
  const start = (kind, a, work) => {
    testing[kind] = true;
    const r = app.runs.start(kind), spend = (usd) => { if (usd > 0 && !app.closed) addCost(db, a.id, Math.round(usd * 1e6), app.now()); };
    return work(r).then((d) => { if (app.closed) return; spend(d.cost); app.runs.addHard(d.hard); r.done(d); }, (e) => { if (!app.closed) r.failed(e); }).finally(() => { testing[kind] = false; });
  };
  const evalRun = (o) => import('../../eval/run.js').then((m) => m.run({ ai: app.ai, third: config.ai.thirdLook, exact: config.ai.exact, model: `${app.ai.name}/${config.ai.model}`, print: () => {}, ...o }));
  const only = ({ right, unsafe, total, down, cost, problems, rounds, can, answered, apart, langs, misses, again, beside, lookAlone, ways, hard }) => ({ right, unsafe, total, down, cost, problems, rounds, can, answered, apart, langs, misses, again, beside, lookAlone, ways, hard });
  const connected = (ctx) => (app.ai.name === 'none' ? fail(ctx, 'Connect the AI first. The test needs it.') : null);
  router.post('/admin/accuracy', async (ctx) => {
    const a = admin(ctx), times = (await ctx.form()).get('times') === '3' ? 3 : 1, no = connected(ctx); if (no) return no;
    if (!testing.accuracy) app.accuracyTest = start('accuracy', a, (r) => evalRun({ times, progress: r.progress }).then(only));
    return redirect('/admin?ok=accuracy');
  });
  router.post('/admin/second', async (ctx) => {
    const a = admin(ctx); await ctx.form(); const no = connected(ctx); if (no) return no;
    if (!testing.second) app.secondTest = start('second', a, (r) => trySecond({ ai: app.ai, third: config.ai.thirdLook, model: `${app.ai.name}/${config.ai.model}`, progress: r.progress }));
    return redirect('/admin?ok=second');
  });
  router.post('/admin/fresh/run', async (ctx) => {
    const a = admin(ctx); await ctx.form(); const no = connected(ctx); if (no) return no;
    const set = app.fresh.get(), parsed = freshShops(); if (!parsed) return fail(ctx, 'Choose the file with fresh questions first.');
    if (!testing.fresh) app.freshTest = start('fresh', a, (r) => evalRun({ times: 3, shops: parsed.shops, at: parsed.at, progress: (d) => r.progress({ ...d, set: set.code, count: set.count }) }).then((d) => ({ ...only(d), set: set.code, count: set.count })));
    return redirect('/admin?ok=fresh');
  });
  router.post('/admin/hard', async (ctx) => {
    const a = admin(ctx); await ctx.form(); const no = connected(ctx); if (no) return no;
    const h = hardOnes(); if (!h.known.length && !h.fresh.length) return fail(ctx, 'There are no hard ones yet. Run the accuracy test first.');
    if (!testing.hard) app.hardTest = start('hard', a, async (r) => {
      const got = [], cost = { usd: 0 };
      for (const [list, o] of [[h.known, {}], [h.fresh, { shops: h.set?.shops, at: h.set?.at }]]) if (list.length) { const x = await evalRun({ ...o, only: h.keys, times: TIMES_HARD, progress: got.length ? null : r.progress }); cost.usd += x.cost; got.push(...x.results.map((y) => ({ ...y, fresh: !!o.shops }))); }
      const by = new Map();
      for (const x of got) {
        const k = keyOf(x.c, x.c.shop.name), e = by.get(k) || { q: (x.c.history || []).map((m) => m[1]).concat(x.c.q).join(' / '), shop: x.c.shop.name, apart: !!x.c.apart || x.fresh, times: 0, wrong: 0, passed: 0 }, bad = x.wrong.some((w) => w.unsafe);
        e.times++; if (bad) { e.wrong++; if (!e.said) { e.said = x.r.text; e.why = x.wrong.map((w) => w.why).join('; '); } } else if (x.r.status === 'passed' && x.wrong.length) e.passed++;
        by.set(k, e);
      }
      const list = [...by.values()].sort((x, y) => y.wrong - x.wrong || y.passed - x.passed), away = list.filter((x) => x.apart);
      return { cost: cost.usd, each: TIMES_HARD, asked: list.length, never: list.filter((x) => !x.wrong).length, unsafe: list.filter((x) => x.wrong).length, list, hidden: away.length ? { asked: away.length, wrong: away.filter((x) => x.wrong).length } : null };
    });
    return redirect('/admin?ok=hard');
  });
  // The third look costs a little more for each answer. All tests count only for the setting that is in use.
  const flip = (path, name, on, off) => router.post(path, async (ctx) => {
    admin(ctx); const yes = (await ctx.form()).get('on') === 'yes';
    if (app.setup.locked(name)) return fail(ctx, "This is set in your server's settings, so it can only be changed there.");
    app.setup.save({ [name]: yes });
    return redirect(`/admin?ok=${yes ? on : off}`);
  });
  flip('/admin/third-look', 'thirdLook', 'thirdon', 'thirdoff'); flip('/admin/exact', 'exact', 'exacton', 'exactoff');
  return { testBox, secondBox, freshBox, running: () => Object.values(testing).some(Boolean) };
}
