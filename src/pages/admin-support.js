// Messages to the app's owner with a box to answer them, and the people who signed up but never confirmed their address. In English, like all of Admin.
import { html } from '../html.js';
import { HttpError, page, redirect } from '../http.js';
import { KEEP_DAYS, KINDS } from '../support.js';
import { UI } from '../i18n.js';
import { STRINGS } from '../lang.js';
import { showTime } from '../time.js';
import { csrf, note, ownerPage } from './layout.js';
import { empty, menu, named, tongue } from './parts.js';

const at = (ms) => `${showTime(ms, 'UTC')} UTC`, n = (x) => Number(x || 0).toLocaleString('en-US');
const long = (f, k, max) => String(f.get(k) ?? '').replace(/\r\n?/g, '\n').replace(/[\u0000-\u0009\u000b-\u001f\u007f]/g, '').trim().slice(0, max);
// Unconfirmed accounts are deleted after 14 days, so there are never more than two weeks of them.
export const unconfirmed = (db) => db.all('SELECT * FROM accounts WHERE is_system=0 AND verified_at IS NULL AND email NOT LIKE \'%@rehearsal.invalid\' ORDER BY created_at DESC, id DESC LIMIT 200');

export function adminSupport(app, router, { admin }) {
  const { db, config } = app, S = app.support;
  const show = (ctx, title, up, body, status) => page(ownerPage(app, ctx, { title: status >= 400 ? `Error: ${title}` : title, body: html`<p><a href="${up[0]}">${up[1]}</a></p><h1>${title}</h1>${body}` }), status);
  const HOME = ['/admin', 'Back to Admin'], LIST = ['/admin/support', 'All messages'];

  router.get('/admin/support', (ctx) => {
    admin(ctx);
    const done = ctx.query.get('show') === 'done', all = S.list(done), c = S.count().n;
    return show(ctx, 'Support', HOME, html`<nav class="seg" aria-label="Which messages"><a href="/admin/support"${!done && html` aria-current="page"`}>Open${c > 0 && html` <span class="n">${n(c)}</span>`}</a><a href="/admin/support?show=done"${done && html` aria-current="page"`}>Done</a></nav>
${all.length ? menu(all.map((m) => [`/admin/support/${m.id}`, m.body.replace(/\s+/g, ' ').slice(0, 90), `${m.kind === 'report' ? `Report about ${m.shop}` : m.account || m.email}, ${at(m.created_at)}${m.replies ? ', answered' : ''}`, m.kind === 'report' ? 'warn' : 'mail'])) : empty('mail', done ? 'Nothing is done yet.' : 'No message waits for you.', 'What shop owners write to you, what others write on your contact page, and what customers report about a shop, stands here.')}
<p class="soft small">Messages also come by email${config.supportEmail && html` to ${config.supportEmail}`}. They are deleted here after ${Math.round(KEEP_DAYS / 30.4)} months, and together with the account.</p>`);
  });
  const one = (ctx) => { admin(ctx); const m = S.get(ctx.params.id); if (!m) throw new HttpError(404, 'This message is not here any more.'); return m; };
  const view = (ctx, m, error = '', typed = '', status) => {
    const to = S.to(m), replies = S.replies(m.id), shop = m.shop_id && db.get('SELECT * FROM shops WHERE id=?', m.shop_id), more = m.kind === 'report' && shop ? db.get("SELECT count(*) n FROM support WHERE kind='report' AND shop_id=? AND id!=?", shop.id, m.id).n : 0;
    return show(ctx, m.kind === 'report' ? `Report about ${m.shop}` : 'Message', LIST, html`${note('bad', error)}<p><span class="tag ${m.done_at ? 'yes' : 'wait'}">${m.done_at ? 'Done' : 'Open'}</span> ${KINDS[m.kind]}, ${at(m.created_at)}</p>
<div class="panel mid"><p class="body" dir="auto"${tongue(m.body)}>${m.body}</p></div>
<ul>${m.kind === 'report' ? html`<li>Shop: ${shop ? html`<b dir="auto">${m.now}</b>, <a href="/c/${shop.key}" target="_blank" rel="noopener">its public page</a>` : html`<b dir="auto">${m.shop}</b>, which is deleted now`}</li>${m.account && html`<li>Account: <a href="/admin/account/${m.account_id}">${m.account}</a></li>`}<li>${more ? `${n(more)} more ${more === 1 ? 'report' : 'reports'} about this shop` : 'The first report about this shop'}</li><li>Written by: ${m.email || 'somebody who left no address'}</li>`
    : m.account_id ? html`<li>Account: <a href="/admin/account/${m.account_id}">${m.account}</a></li>` : html`<li>Written by: ${m.email}. Nobody has checked that this address is theirs</li>`}${m.page && html`<li>They came from the page ${m.page}</li>`}<li>Language: ${UI[m.lang] || STRINGS[m.lang]?.name || m.lang}</li></ul>
${m.kind === 'report' && note('', 'The app has done nothing to the shop, and its owner does not know of this. Anybody can write anything here, so look at the shop yourself. When it cheats, open its account and pause it.')}
${replies.length > 0 && html`<h2>What you answered</h2><ul class="items">${replies.map((r) => html`<li><p class="soft small">${at(r.at)}</p><p class="body" dir="auto">${r.body}</p></li>`)}</ul>`}
${to ? html`<h2>${replies.length ? 'Answer again' : 'Answer'}</h2><form class="mid" method="post" action="/admin/support/${m.id}/reply">${csrf(ctx)}<div class="field"><label for="text">Your answer <span class="hint">It goes to ${to}, with their own words below it.${config.supportEmail && ` When they answer, that comes to ${config.supportEmail}, and not here`}</span></label><textarea id="text" name="text" rows="7" required maxlength="5000">${typed}</textarea></div><div class="row"><button class="go" name="done" value="yes">Send, and mark as done</button><button name="done" value="no">Send, and keep it open</button></div></form>` : html`<p>There is no address to answer to.</p>`}
<h2>${m.done_at ? 'Not done after all?' : 'Nothing to answer?'}</h2><div class="row"><form method="post" action="/admin/support/${m.id}/done">${csrf(ctx)}<button name="done" value="${m.done_at ? 'no' : 'yes'}">${m.done_at ? 'Open it again' : 'Mark as done'}</button></form><form method="post" action="/admin/support/${m.id}/delete" data-confirm="Delete this message and your answers for good?">${csrf(ctx)}<button class="plain danger">Delete it</button></form></div>`, status);
  };
  router.get('/admin/support/:id', (ctx) => view(ctx, one(ctx)));
  router.post('/admin/support/:id/reply', async (ctx) => {
    const m = one(ctx), f = await ctx.form(), text = long(f, 'text', 5000), done = f.get('done') === 'yes';
    if (!S.to(m)) return view(ctx, m, 'There is no address to answer to.', text, 422);
    if (!text) return view(ctx, m, 'Please write an answer.', '', 422);
    if (config.email.provider === 'none') return view(ctx, m, 'Connect email on the Setup page first.', text, 422);
    S.reply(m, text, done);
    return redirect(done ? '/admin/support?ok=answereddone' : `/admin/support/${m.id}?ok=answered`);
  });
  router.post('/admin/support/:id/done', async (ctx) => { const m = one(ctx), done = (await ctx.form()).get('done') === 'yes'; S.close(m.id, done); return redirect(done ? '/admin/support?ok=supportdone' : `/admin/support/${m.id}?ok=supportopen`); });
  router.post('/admin/support/:id/delete', async (ctx) => { const m = one(ctx); await ctx.form(); S.remove(m.id); return redirect('/admin/support?ok=supportgone'); });

  // ---- Signed up, and never confirmed
  const state = (a) => {
    const m = db.get('SELECT * FROM outbox WHERE to_addr=? ORDER BY id DESC LIMIT 1', a.email);
    return !m ? ['', 'No email is known'] : m.status === 'sent' ? ['yes', `The email service took the last email on ${at(m.sent_at || m.created_at)}. It may lie in their spam`] : m.status === 'waiting' ? ['wait', `The email waits to go out${m.error ? `: ${m.error}` : ''}`] : ['no', `The email could not be sent: ${m.error || 'no reason is known'}`];
  };
  const waiting = (ctx, error = '', status) => {
    admin(ctx); const all = unconfirmed(db);
    return show(ctx, 'Not confirmed yet', HOME, html`${note('bad', error)}<p>These people signed up, and did not open the link in their email yet. After a day the app asks each of them once more by itself. After 14 days the sign-up is deleted, and they can begin again.</p>
${all.length ? html`<ul class="items">${all.map((a) => { const [kind, text] = state(a); return html`<li><h2>${a.email}</h2><p>Signed up on ${at(a.created_at)}.${a.asked_again_at && ` Asked again on ${at(a.asked_again_at)}.`}</p><p><span class="tag ${kind}">${{ yes: 'Sent', wait: 'Waits', no: 'Not sent' }[kind] || 'Unknown'}</span> ${text}.</p><div class="row"><form method="post" action="/admin/unconfirmed/${a.id}">${csrf(ctx)}<button${named('Send the link again', a.email)}>Send the link again</button></form><a class="btn plain" href="mailto:${a.email}"${named('Email them', a.email)}>Email them</a><a class="btn plain" href="/admin/account/${a.id}"${named('Open', a.email)}>Open</a></div></li>`; })}</ul>` : empty('check', 'Everybody has confirmed.', 'Whoever signs up and does not open the link in the email stands here.')}`, status);
  };
  router.get('/admin/unconfirmed', (ctx) => waiting(ctx));
  router.post('/admin/unconfirmed/:id', async (ctx) => {
    admin(ctx); await ctx.form();
    const a = /^\d{1,15}$/.test(ctx.params.id) ? db.get('SELECT * FROM accounts WHERE id=? AND is_system=0', Number(ctx.params.id)) : null;
    if (!a) return waiting(ctx, 'This sign-up is not here any more.', 404);
    if (a.verified_at) return waiting(ctx, `${a.email} has confirmed in the meantime. Nothing was sent.`, 409);
    if (!app.limiter.ok(`again:${a.id}`, 3, 86400000)) return waiting(ctx, `The link went to ${a.email} three times today. That is enough. Write to them yourself, if you know them.`, 429);
    app.auth.askAgain(a);
    return redirect('/admin/unconfirmed?ok=askedagain');
  });
}
