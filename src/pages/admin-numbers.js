// The numbers that matter, for the app's owner: who comes, who stays, what comes in, what the AI costs, and what it got wrong.
import { html } from '../html.js';
import { page } from '../http.js';
import { GROUPS } from '../numbers.js';
import { ownerPage } from './layout.js';

const n = (x) => Number(x || 0).toLocaleString('en-US');
const usd = (micro) => `$${((micro || 0) / 1e6).toFixed(2)}`;
export const amount = (currency, hundredths) => { const v = (hundredths / 100).toLocaleString('en-US', { maximumFractionDigits: hundredths % 100 ? 2 : 0, minimumFractionDigits: hundredths % 100 ? 2 : 0 }); return currency === 'USD' ? `$${v}` : `${v} ${currency}`; };
export const incomeText = (list) => (list.length ? list.map((r) => amount(r.currency, r.n)).join(' and ') : '$0');
// "12%", or a dash when there is nothing to divide by.
const part = (a, b) => (b > 0 ? `${((a || 0) / b * 100).toFixed((a || 0) / b < 0.1 && a ? 1 : 0)}%` : '–');
const NAMES = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
export function adminNumbers(app, router, { admin }) {
  router.get('/admin/numbers', (ctx) => {
    admin(ctx);
    app.numbers.work();
    const now = app.numbers.last(30), before = app.numbers.last(30, 1), { customers, list: money } = app.numbers.income(), months = app.numbers.months();
    const tile = (value, label, was) => html`<div><b>${value}</b>${label}${was !== undefined && html`<br><small class="soft">${was} in the 30 days before</small>`}</div>`;
    const answers = (x) => (x.answered || 0) + (x.passed || 0);
    const row = (m) => html`<tr><td>${NAMES[Number(m.month.slice(5)) - 1]} ${m.month.slice(0, 4)}</td><td>${n(m.visit)}</td><td>${n(m.signup)}</td><td>${n(m.live)}</td><td>${n(m.paid)}</td><td>${part(m.converted, m.signup)}</td><td>${n(m.lost)}</td><td>${m.customers === null ? '–' : n(m.customers)}</td><td>${m.customers === null ? '–' : incomeText(m.income)}</td><td>${usd(m.ai)}</td><td>${n(answers(m))}</td><td>${n(m.wrong)}</td></tr>`;
    return page(ownerPage(app, ctx, { title: 'Numbers', body: html`<p><a href="/admin">Back to Admin</a></p><h1>Numbers</h1>
<h2>Now</h2><div class="nums">${tile(incomeText(money), 'comes in for a month, before fees')}${tile(n(customers), 'paying customers')}</div>
<h2>The last 30 days</h2><div class="nums">${tile(n(now.visit), 'visits', n(before.visit))}${tile(n(now.signup), 'sign-ups', n(before.signup))}${tile(n(now.live), 'shops went live', n(before.live))}${tile(n(now.paid), 'first payments', n(before.paid))}${tile(n(now.lost), 'customers lost', n(before.lost))}${now.back > 0 && tile(n(now.back), 'came back')}${tile(usd(now.ai), 'AI cost', usd(before.ai))}${tile(n(now.wrong), 'answers marked as wrong', n(before.wrong))}</div>
<p>${answers(now) > 0 ? `The chats got ${n(answers(now))} questions. They answered ${part(now.answered, answers(now))} and passed on the rest. Customers marked ${part(now.wrong, now.answered)} of the answers as wrong.` : 'No customer has asked a chat anything in this time.'}</p>
${now.visit > 0 && html`<h2>Where visits begin</h2><ul>${Object.entries(GROUPS).filter(([k]) => now[`visit:${k}`]).sort((a, b) => now[`visit:${b[0]}`] - now[`visit:${a[0]}`]).map(([k, label]) => html`<li>${label}: ${n(now[`visit:${k}`])}</li>`)}</ul>`}
<h2>Month by month</h2><div class="scroll" role="region" aria-label="Month by month" tabindex="0"><table><thead><tr><th>Month</th><th>Visits</th><th>Sign-ups</th><th>Went live</th><th>First payments</th><th>Of its sign-ups, paid by now</th><th>Lost</th><th>Customers at the end</th><th>Income for a month</th><th>AI cost</th><th>Questions</th><th>Marked wrong</th></tr></thead><tbody>${months.length ? months.map(row) : html`<tr><td colspan="12">Nothing yet.</td></tr>`}</tbody></table></div>
<h2>How this is counted</h2><ul><li>A visit is a page of your website that somebody opens from outside. The app sees no person in it: it keeps only the sum of each day, sets no cookie for it and follows nobody. So one person who comes twice is two visits. Known robots are left out, and others may slip in.</li><li>Visits count from the day this page was added. The rest was worked out from what was still there on that day. So months before it can be too low, because old chats and deleted accounts are gone.</li><li>Test accounts, free plans, practice payments and your own account are no customers and bring no income.</li><li>A payment for several months, or for a year, is spread over its months.</li><li>"Marked wrong" is what customers say. An answer that is wrong and that nobody marked is not in it.</li><li>Days begin at midnight UTC, which is 3 AM in Addis Ababa.</li></ul>` }));
  });
}
