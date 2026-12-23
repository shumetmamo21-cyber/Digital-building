// The pages that save the owner work.
import test from 'node:test';
import assert from 'node:assert/strict';
import { scriptedAi, startApp } from './helpers.js';
import { PageError, htmlToText, isPublic, readPage } from '../src/webpage.js';

const DAY = 86400000;
const setup = async (t, o = {}) => { const s = await startApp(o); t.after(s.stop); return s; };
const facts = (s, o) => s.db.all('SELECT topic, body FROM facts WHERE shop_id=? ORDER BY id', o.shopId).map((f) => [f.topic, f.body]);

test('ready questions become facts', async (t) => {
  const s = await setup(t), o = await s.owner('o@example.com', { facts: [] }); assert.match((await o.get(o.at('/facts/start'))).html, /When are you open\?/); assert.equal((await o.post(o.at('/facts/start'), {})).status, 422);
  await o.post(o.at('/facts/start'), { q0: 'ከሰኞ እስከ ቅዳሜ', q3: ' Cash or card ' }); assert.deepEqual(facts(s, o), [['Opening hours', 'ከሰኞ እስከ ቅዳሜ'], ['Ways to pay', 'Cash or card']]);
  const h = (await o.get(o.at('/facts/start'))).html; assert.match(h, /You have these 2/); assert.ok(!h.includes('name="q0"') && !h.includes('name="q3"') && h.includes('name="q1"'), 'only what is missing is asked'); assert.match(h, /When are you open\?<\/b><p class="body" dir="auto">Opening hours: ከሰኞ እስከ ቅዳሜ/);
});
test('facts from a text: checked against the text, reviewed, then saved', async (t) => {
  let reply = { facts: [{ topic: 'Pots', fact: 'A pot is $8.' }, { topic: 'Rugs', fact: 'A rug is $99.' }, { topic: '', fact: 'x' }, { topic: '<b>Hours</b>', fact: 'Open at 9 AM.' }] };
  const s = await setup(t, { ai: scriptedAi(() => reply) }), o = await s.owner('o@example.com', { facts: [] }), source = 'Our pots cost $8 each. We open at 9 AM every day. Welcome!';
  const sent = await o.post(o.at('/facts/find'), { source }); assert.equal(sent.status, 303); assert.equal(sent.headers.get('location'), o.at('/facts/check')); const r = await o.get(o.at('/facts/check')); assert.equal(r.status, 200); assert.match(r.html, /Check these 2 facts/); assert.match(r.html, /1 fact was left out/); assert.ok(!r.html.includes('$99')); assert.ok(!r.html.includes('<b>Hours')); assert.equal(facts(s, o).length, 0, 'nothing is saved before the owner says so');
  await o.post(o.at('/facts/found'), { use: ['0'], t0: 'Pots', b0: 'A pot is $8, hand made.', t1: 'Hours', b1: 'x' }); assert.deepEqual(facts(s, o), [['Pots', 'A pot is $8, hand made.']]); assert.equal(s.db.get('SELECT answers n FROM usage WHERE account_id=?', o.account().id).n, 1);
  reply = { facts: [] }; assert.match((await o.post(o.at('/facts/find'), { source })).html, /No facts were found/); reply = null; const e = await o.post(o.at('/facts/find'), { source }); assert.match(e.html, /AI did not respond/); assert.ok(e.html.includes(source), 'the text is still there'); assert.equal(s.db.get('SELECT answers n FROM usage WHERE account_id=?', o.account().id).n, 2);
  s.db.run('UPDATE usage SET answers=100'); assert.match((await o.post(o.at('/facts/find'), { source })).html, /used up/);
});
test('facts from a page of the shop’s own website, and from nowhere else', async (t) => {
  const s = await setup(t), o = await s.owner('o@example.com', { facts: [] }); let asked; s.app.readPage = async (u, hosts) => { asked = [u, hosts]; return 'Delivery: We deliver in 2 days for $5.\nReturns: You can return it within 7 days.'; };
  assert.equal((await o.post(o.at('/facts/find'), { url: 'weyra.example/delivery' })).status, 303); assert.match((await o.get(o.at('/facts/check'))).html, /Check these 2 facts/); assert.deepEqual(asked, ['weyra.example/delivery', ['weyra.example']]); s.app.readPage = async () => { throw new PageError('Your website could not be reached.'); }; assert.match((await o.post(o.at('/facts/find'), { url: 'weyra.example' })).html, /could not be reached/);
  const html = '<html><head><title>Shop</title><style>p{}</style></head><body><nav>Home</nav><script>var a="$1"</script><h1>Prices &amp; more</h1><table><tr><td>Pot</td><td>450&nbsp;birr</td></tr></table><p>Caf&#233; &#x1F600;</p><p>Same</p><p>Same</p></body></html>'; assert.equal(htmlToText(html), 'Shop\nHome\nPrices & more\nPot | 450 birr |\nCafé 😀\nSame');
  for (const ip of ['127.0.0.1', '10.1.2.3', '192.168.1.1', '172.20.0.1', '169.254.169.254', '100.64.1.1', '0.0.0.0', '224.0.0.1', '::1', 'fe80::1', 'fc00::1', '::ffff:127.0.0.1', '::ffff:7f00:1', '64:ff9b::7f00:1', '2002:7f00:1::', 'x']) assert.equal(isPublic(ip), false, ip); for (const ip of ['8.8.8.8', '172.32.0.1', '2606:4700::1111']) assert.equal(isPublic(ip), true, ip);
  const page = (body, type = 'text/html; charset=utf-8') => ({ body: Buffer.from(body), type }), long = `<p>${'We sell pots and rugs. '.repeat(10)}</p>`, one = (r) => async () => r;
  for (const bad of ['evil.example', 'http://weyra.example:8080/', 'http://user:pw@weyra.example/', 'file:///etc/passwd', 'ftp://weyra.example', 'https://weyra.example.evil.example/', 'http://127.0.0.1/', '']) await assert.rejects(readPage(bad, ['weyra.example'], one(page(long))), PageError, bad);
  assert.match(await readPage('www.weyra.example/a', ['weyra.example'], one(page(long))), /pots and rugs/); await assert.rejects(readPage('weyra.example', ['weyra.example'], one({ to: 'http://169.254.169.254/latest' })), /another website/); let n = 0; assert.match(await readPage('weyra.example', ['weyra.example'], async () => (n++ ? page(long) : { to: '/home' })), /pots/); await assert.rejects(readPage('weyra.example', ['weyra.example'], one({ to: '/loop' })), /keeps sending/); await assert.rejects(readPage('weyra.example', ['weyra.example'], one(page('<div id="app"></div>'))), /almost no text/);
  assert.match(await readPage('weyra.example', ['weyra.example'], one(page('<meta charset="latin1">' + long, 'text/html'))), /pots/); await assert.rejects(readPage('localhost', ['localhost']), PageError, 'the real reader refuses this machine');
});
test('AI writes a post from an idea, and only from what is true', async (t) => {
  let post = 'New baskets are here! Delivery in Addis Ababa is 150 birr.'; const s = await setup(t, { ai: scriptedAi(() => ({ post })) }), o = await s.owner(), last = () => s.db.get('SELECT * FROM posts ORDER BY id DESC');
  assert.match((await o.post(o.at('/posts/write'), { idea: 'New baskets, mention delivery' })).headers.get('location'), /ok=written/); assert.equal(last().body, post); assert.equal(last().status, 'draft'); post = 'Everything 50% off!'; assert.match((await o.post(o.at('/posts/write'), { idea: 'New baskets' })).headers.get('location'), /ok=unchecked/); assert.equal(last().body, 'New baskets', 'an invented discount is thrown away');
  post = undefined; assert.match((await o.post(o.at('/posts/write'), { idea: 'New rugs' })).headers.get('location'), /unchecked/); assert.equal(last().body, 'New rugs');
});
test('three ideas for the week, planned with one press each', async (t) => {
  const s = await setup(t), o = await s.owner(); await o.post(o.at('/channels/reminder'), { network: 'facebook' }); await s.widget(o.shop(), 'ask', { question: 'Can I return an item?' }); await o.post(o.at('/posts/week')); const p = s.db.all('SELECT * FROM posts ORDER BY due_at'); assert.equal(p.length, 3); assert.deepEqual(p.map((x) => new Date(x.due_at).toISOString()), ['2026-12-22T07:00:00.000Z', '2026-12-24T07:00:00.000Z', '2026-12-26T07:00:00.000Z']); assert.ok(p.every((x) => x.status === 'draft')); assert.equal(new Set(p.map((x) => x.fact_id)).size, 3); assert.match(p[0].body, /return/, 'what customers ask about most comes first');
  s.clock.t += 2 * DAY; await s.app.posts.run(); assert.equal(s.db.get("SELECT count(*) n FROM posts WHERE status='draft'").n, 3, 'an idea never goes out by itself'); s.clock.t -= 2 * DAY; const h = (await o.get(o.at('/posts'))).html; assert.match(h, /Idea for Tue, 22 Dec/); await o.post(o.at(`/posts/${p[1].id}/plan`)); assert.equal(s.db.get('SELECT status FROM posts WHERE id=?', p[1].id).status, 'planned'); assert.equal(s.db.get('SELECT due_at d FROM posts WHERE id=?', p[1].id).d, p[1].due_at);
  const e = await s.owner('e@example.com', { shop: 'E', website: 'e.example', facts: [] }); assert.match((await e.post(e.at('/posts/week'))).headers.get('location'), /nofacts/);
});
test('a weekly post plans itself again at the same local time, also when clocks change', async (t) => {
  const s = await setup(t), o = await s.owner('o@example.com', { zone: 'Europe/Paris' }); s.clock.t = Date.parse('2027-03-20T10:00:00Z'); s.db.run('UPDATE sessions SET expires_at=?', s.clock.t + 90 * DAY); s.db.run('UPDATE accounts SET free=1'); await o.post(o.at('/channels/reminder'), { network: 'facebook' }); const ch = String(s.db.get('SELECT id FROM channels').id);
  await o.post(o.at('/posts/new'), { body: 'Weekly', channel: ch, do: 'plan', date: '2027-03-22', time: '09:00', weekly: 'yes' }); assert.match((await o.get(o.at('/posts'))).html, /every week/); const all = () => s.db.all('SELECT * FROM posts ORDER BY id'), due = (i) => new Date(all()[i].due_at).toISOString(); assert.equal(due(0), '2027-03-22T08:00:00.000Z');
  s.clock.t = Date.parse(due(0)) + 1000; await s.app.posts.run(); await s.app.mailer.flush(); assert.equal(all().length, 2); assert.equal(due(1), '2027-03-29T07:00:00.000Z', 'nine o’clock stays nine o’clock'); await s.app.posts.run(); assert.equal(all().length, 2); s.app.posts.settle(all()[0].id); assert.equal(all().length, 2, 'never planned twice');
  assert.match((await o.get(o.at(`/posts/${all()[0].id}`))).html, /See the next one/); await o.post(o.at(`/posts/${all()[1].id}`), { body: 'Weekly', channel: ch, do: 'plan', date: '2027-03-29', time: '09:00' }); s.clock.t = Date.parse(due(1)) + 1000; await s.app.posts.run(); await s.app.mailer.flush(); assert.equal(all().length, 2, 'unticking ends it');
});
test('the poster holds the right code, and the menu reaches every page', async (t) => {
  const s = await setup(t), o = await s.owner(), p = (await o.get(o.at('/poster'))).html; assert.match(p, new RegExp(`/c/${o.shop().key}</p>`)); assert.match(p, /<path d="M4 4h1v1h-1z/); const more = (await o.get(o.at('/more'))).html; for (const m of more.split('<main')[1].matchAll(/href="(\/app[^"]*)"/g)) assert.equal((await o.get(m[1])).status < 400, true, m[1]);
  const f = JSON.parse((await o.get('/app.webmanifest')).html); assert.equal(f.start_url, '/app'); for (const i of f.icons) assert.equal((await fetch(s.base + i.src)).headers.get('content-type'), 'image/png');
});
