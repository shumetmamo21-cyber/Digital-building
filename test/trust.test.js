// The front page, the prices, and the two pages about trust.
import test from 'node:test';
import assert from 'node:assert/strict';
import { startApp } from './helpers.js';
import { PLANS } from '../src/plans.js';
import { KEEP } from '../src/orders.js';

const words = (h) => h.replace(/<script[\s\S]*?<\/script>|<[^>]+>/g, ' ').replace(/&#39;/g, "'").replace(/\s+/g, ' ');
test('every picture on the front page is there, has words for people who cannot see it, and keeps its place while it loads', async (t) => {
  const s = await startApp(); t.after(s.stop); const h = (await s.browser().get('/')).html, pics = [...h.matchAll(/<img [^>]*>/g)].map((m) => m[0]); assert.equal(pics.length, 5);
  for (const p of pics) { const src = /src="([^"]+)"/.exec(p)[1], r = await fetch(s.base + src); assert.equal(r.status, 200, src); assert.equal(r.headers.get('content-type'), 'image/webp'); assert.ok((await r.arrayBuffer()).byteLength < 60000, `${src} is too heavy for a slow phone`); assert.match(p, /alt="[^"]{30,}"/); assert.match(p, /width="\d+" height="\d+"/); }
  // The first ones are seen early, so they don't wait.
  assert.deepEqual(pics.map((p) => /loading="lazy"/.test(p)), [false, false, true, true, true]); assert.match(h, /made-up shop/); assert.ok(words(h).split(' ').length < 560, `${words(h).split(' ').length} words`);
});
test('the prices say for whom each plan is, and the table is made from what a plan really allows', async (t) => {
  const s = await startApp(); t.after(s.stop); const h = (await s.browser().get('/pricing')).html, rows = [...h.matchAll(/<tr role="row"><th scope="row" role="rowheader">(.*?)<\/th>(.*?)<\/tr>/g)].map((m) => [m[1], ...[...m[2].matchAll(/<td role="cell">(.*?)<\/td>/g)].map((x) => x[1])]), of = (f) => ['starter', 'growth', 'pro'].map((k) => f(PLANS[k])), n = (x) => x.toLocaleString('en-US');
  assert.deepEqual(rows.map(([a, ...b]) => [a, b]), [['AI answers a month', of((p) => n(p.answers))], ['That is about, each day', ['33', '133', '500']], ['Shops', of((p) => n(p.shops))], ['Most facts for each shop', of((p) => n(p.facts))], ['Letters in all facts of a shop', of((p) => n(p.factChars))], ['Posts a month', of((p) => n(p.posts))], ['Post channels for each shop', of((p) => n(p.channels))], ['Hide our name in the chat box', ['No', 'Yes', 'Yes']]]);
  for (const x of ['For one shop', 'For one busy shop, or up to 3', 'For up to 10 shops']) assert.ok(words(h).includes(x), x); for (const p of ['$19', '$39', '$99']) assert.ok(h.includes(p));
  assert.doesNotMatch(words(h), /most popular|best value|recommended/i, 'nobody has bought anything yet');
  const one = await startApp({ plans: ['starter'] }); t.after(one.stop); const alone = (await one.browser().get('/pricing')).html; assert.doesNotMatch(alone, /<table/); assert.match(alone, /Up to 300 facts for each shop/); assert.match((await one.browser().get('/')).html, /See the plan/);
});
test('the pages about trust promise nothing, and say only what the app does', async (t) => {
  const s = await startApp({ env: { SUPPORT_EMAIL: 'help@example.com', CHAT_RETENTION_DAYS: '60' } }); t.after(s.stop); const b = s.browser(), how = (await b.get('/how')).html, safe = (await b.get('/safety')).html;
  for (const h of [how, safe, (await b.get('/')).html, (await b.get('/pricing')).html]) assert.doesNotMatch(words(h).replace(/No AI is always right/g, ''), /\b(?:always (?:right|correct)|never wrong|100 ?%|guarantee|certified|unhackable|completely safe|bank[- ]level|military|GDPR|ISO \d)/i);
  assert.match(how, /It can still be wrong/); assert.match(how, /What can still go wrong/); assert.match(how, /href="\/signup"/); assert.match(safe, /deleted 60 days after their last message/); assert.match(safe, /mailto:help@example\.com/); assert.match(how, /href="\/safety"/); assert.match(safe, /href="\/how"/);
  const o = await s.owner(); assert.match((await o.get('/how')).html, /href="\/app">Open my shop/);
  const map = await (await fetch(`${s.base}/sitemap.xml`)).text(); for (const p of ['/how', '/safety']) assert.ok(map.includes(`${p}?lang=am</loc>`), p);
  const none = await startApp({ env: { SUPPORT_EMAIL: '' } }); t.after(none.stop); const h = (await none.browser().get('/safety')).html; assert.match(h, /<h1>Safety<\/h1>/); assert.doesNotMatch(h, /mailto:|write to us/i); const single = await startApp({ env: { AI_DOUBLE_CHECK: 'false' } }); t.after(single.stop); assert.match(how, /The AI looks a second time/); assert.doesNotMatch((await single.browser().get('/how')).html, /second time/, 'a step that is off is not promised');
  // What the pages say about time limits is what the code does.
  assert.deepEqual({ ...KEEP }, { finished: 30 * 86400000, any: 90 * 86400000 });
});
