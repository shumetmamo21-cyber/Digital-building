// The design in real browsers: every screen at four sizes, with short, long, Amharic and no content, in light and dark, and how fast it is on a cheap phone.
// It sets its own screen sizes, so it runs once, in Chrome.
import fs from 'node:fs';
import http from 'node:http';
import AxeBuilder from '@axe-core/playwright';
import { expect, test as base } from '@playwright/test';
import { startApp } from '../test/helpers.js';

const test = base.extend({ s: async ({}, use) => { const s = await startApp(); await use(s); await s.stop(); } });
test.beforeEach(({}, info) => { test.skip(info.project.name !== 'desktop-chrome', 'once is enough'); });
const PW = 'correct horse battery', SIZES = [[360, 740], [390, 844], [768, 1024], [1440, 900]];
const save = async (page, name, full = true) => { fs.mkdirSync('screenshots', { recursive: true }); await page.screenshot({ path: `screenshots/d-${name}.png`, fullPage: full }); };
const good = async (page, name) => {
  const bad = await page.evaluate(() => {
    const wide = document.documentElement.scrollWidth - document.documentElement.clientWidth, out = [];
    if (wide > 0) out.push(`${wide}px too wide`);
    // Everything to press is big enough for a thumb. Links inside a sentence are left out, as the rule for them allows.
    for (const e of document.querySelectorAll('button,.btn,.dock a,.tabs a,.menu a,summary,select,input:not([type=hidden]):not([type=checkbox]):not([type=radio])')) { const r = e.getBoundingClientRect(); if (r.width && r.height && (r.height < 43.5 || r.width < 40)) out.push(`too small: ${e.outerHTML.slice(0, 80)} ${Math.round(r.width)}x${Math.round(r.height)}`); }
    // No text is cut off inside its box.
    for (const e of document.querySelectorAll('button,.btn,h1,h2,h3,.tag,.stat,.dock span')) if (e.scrollWidth > e.clientWidth + 1 && e.clientWidth && getComputedStyle(e).display !== 'inline' && getComputedStyle(e).overflow !== 'hidden') out.push(`cut: ${e.textContent.slice(0, 60)}`);
    // Words next to each other in the bottom bar don't touch, and the top bar of a public page is one line.
    const dock = [...document.querySelectorAll('.dock a>span:not(.n)')].map((e) => e.getBoundingClientRect()).filter((r) => r.width);
    dock.forEach((r, i) => { if (r.left < 0 || r.right > innerWidth || (i && r.left < dock[i - 1].right + 2)) out.push(`the bottom bar is too full at ${i + 1}`); });
    const top = document.querySelector('.top .wrap'); if (top && top.getBoundingClientRect().height > 80) out.push('the top bar takes two lines');
    return out;
  });
  expect.soft(bad, name).toEqual([]);
};
const axe = async (page, name) => { const r = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze(); expect.soft(r.violations.map((v) => `${name}: ${v.id}: ${v.nodes.map((n) => `${n.target.join(' ')} ${n.any?.[0]?.message || ''}`).join(' | ')}`)).toEqual([]); };
const enter = async (page, s, o) => { await page.context().addCookies([...o.jar].map(([name, value]) => ({ name, value, url: s.base }))); };
// A shop that has been open for a while. Its name and its customers are made up.
async function busy(s, o, { questions = [], days = 14 } = {}) {
  const shop = o.shop(), chat = Number(s.db.run("INSERT INTO chats(shop_id,token_hash,language,created_at,last_at) VALUES(?,?,'en',?,?)", shop.id, `busy${shop.id}`, s.clock.t, s.clock.t).lastInsertRowid);
  for (let d = 0; d < days; d++) for (let i = 0; i < [6, 9, 4, 11, 8, 14, 3][d % 7]; i++) { const at = s.clock.t - d * 86400000 - i * 600000; s.db.run("INSERT INTO messages(chat_id,role,body,created_at) VALUES(?,'visitor','How much is delivery?',?)", chat, at); s.db.run("INSERT INTO messages(chat_id,role,body,status,created_at) VALUES(?,'bot','Delivery in Addis Ababa is 150 birr.',?,?)", chat, i % 6 === 5 ? 'passed' : 'answered', at); }
  for (const q of questions) await s.widget(shop, 'ask', { question: q });
  await o.post(o.at('/try'), { q: 'How much is delivery?' });
  s.db.run('UPDATE shops SET seen_at=?, seen_origin=? WHERE id=?', s.clock.t - 3600000, 'https://weyra.example', shop.id);
  return shop;
}
async function site(s, shop, { body = '', lang = 'en', dir = 'ltr', script = true } = {}) {
  const server = http.createServer((q, r) => { r.writeHead(200, { 'content-type': 'text/html' }); r.end(`<!doctype html><html lang="${lang}" dir="${dir}"><head><title>Shop</title><meta name="viewport" content="width=device-width,initial-scale=1"></head><body>${body || `<h1>My shop</h1><p>${'Pots and baskets. '.repeat(120)}</p>`}${script ? `<script src="${s.base}/widget.js" data-shop="${shop.key}" async></script>` : ''}</body></html>`); });
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  return { url: `http://localhost:${server.address().port}/`, close: () => new Promise((r) => { server.closeAllConnections(); server.close(r); }) };
}
const LONG = 'Weyra Home and Garden, handmade pottery, baskets and coffee sets from the whole country';

test('public pages at four sizes', async ({ page, s }) => {
  for (const [width, height] of SIZES) {
    await page.setViewportSize({ width, height });
    for (const p of ['/', '/pricing', '/guides', '/guides/facts', '/login', '/signup', '/nope']) {
      await page.goto(s.base + p); if (p === '/') await expect(page.locator('#demo-chat')).toContainText('Weyra Home');
      await good(page, `${p} at ${width}`); await save(page, `public${p.replace(/\W+/g, '-').replace(/-$/, '')}-${width}`);
    }
    // The menu stays on one line.
    await page.goto(s.base + '/'); expect(await page.locator('.top nav').evaluate((e) => e.getBoundingClientRect().height)).toBeLessThan(60);
  }
});
test('owner pages at four sizes, with long names and in dark', async ({ page, s }) => {
  test.setTimeout(150000);
  const o = await s.owner('someone-with-a-long-address@a-long-shop-name.example', { shop: LONG }); await busy(s, o, { questions: ['Do you wrap gifts?', 'Can I pay when the parcel arrives, and can my sister collect it for me on Saturday afternoon if I am not at home?', 'Averyveryveryveryveryveryveryveryverylongword?'] }); await enter(page, s, o);
  const chat = s.db.get('SELECT id FROM chats').id, paths = ['', '/questions', '/facts', '/try', '/chats', `/chats/${chat}`, '/report', '/posts', '/posts/new', '/channels', '/install', '/settings', '/telegram', '/more', '/facts/start', '/facts/find', '/poster'];
  for (const [width, height] of SIZES) {
    await page.setViewportSize({ width, height });
    for (const p of [...paths.map(o.at), '/app/billing', '/app/account', '/app']) { await page.goto(s.base + p); await good(page, `${p} at ${width}`); await save(page, `owner${p.replace(/^\/app(\/s\/\d+)?/, '').replace(/\d+/g, '').replace(/\W+/g, '-').replace(/-$/, '') || '-home'}${p === '/app' ? '-shops' : ''}-${width}`); }
  }
  await page.setViewportSize({ width: 390, height: 844 }); await page.emulateMedia({ colorScheme: 'dark' });
  for (const p of [...paths.map(o.at), '/app/billing', '/app/account']) { await page.goto(s.base + p); await good(page, `${p} in dark`); await axe(page, `${p} in dark`); await save(page, `dark${p.replace(/^\/app(\/s\/\d+)?/, '').replace(/\d+/g, '').replace(/\W+/g, '-').replace(/-$/, '') || '-home'}`); }
});
test('an empty shop, and one in Amharic', async ({ page, s }) => {
  const e = await s.owner('empty@example.com', { shop: 'New', facts: [] }); await enter(page, s, e);
  for (const [width, height] of [SIZES[1], SIZES[3]]) { await page.setViewportSize({ width, height }); for (const p of ['', '/questions', '/facts', '/chats', '/posts', '/report']) { await page.goto(s.base + e.at(p)); await good(page, `empty ${p} at ${width}`); await axe(page, `empty ${p}`); await save(page, `empty${p.replace('/', '-') || '-home'}-${width}`); } }
  await page.context().clearCookies();
  const a = await s.owner('am@example.com', { shop: 'ወይራ የቤት ዕቃዎች እና የባህል ውጤቶች', facts: [['የማድረሻ ዋጋ', 'በአዲስ አበባ ውስጥ በ1 ወይም 2 ቀን በ150 ብር እናደርሳለን። ወደ ሌሎች ከተሞች በ3 እስከ 5 ቀን በ300 ብር እንልካለን።'], ['የሥራ ሰዓት', 'ከሰኞ እስከ ቅዳሜ ከጠዋቱ 2:30 እስከ ምሽቱ 1:00 ክፍት ነን።'], ['ጀበና', 'ትንሽ ጀበና 450 ብር፣ ትልቅ ጀበና 700 ብር ነው።']] }); await busy(s, a, { questions: ['ስጦታ ትጠቀልላላችሁ?', 'እሁድ ዕለት ክፍት ናችሁ ወይስ ዝግ? ከሥራ በኋላ ብቻ ነው መምጣት የምችለው።'] }); await enter(page, s, a);
  for (const [width, height] of SIZES) { await page.setViewportSize({ width, height }); for (const p of ['', '/questions', '/facts', '/chats']) { await page.goto(s.base + a.at(p)); await good(page, `Amharic ${p} at ${width}`); await save(page, `amharic${p.replace('/', '-') || '-home'}-${width}`); } }
});
for (const [lang, name] of [['am', 'Amharic'], ['om', 'Afaan Oromo']]) test(`every page in ${name} at four sizes`, async ({ page, s }) => {
  test.setTimeout(150000);
  const o = await s.owner('hana@example.com', { shop: lang === 'am' ? 'ወይራ የቤት ዕቃዎች' : 'Meeshaalee Manaa Ejersaa' }); await busy(s, o, { questions: ['Do you wrap gifts?', 'Can I pay when the parcel arrives?'] }); await o.post('/language', { lang, back: '/app' });
  await page.context().addCookies([{ name: 'lang', value: lang, url: s.base }]);
  for (const [width, height] of SIZES) { await page.setViewportSize({ width, height }); for (const p of ['/', '/pricing', '/guides', '/guides/facts', '/signup', '/login', '/terms', '/wording?at=/']) {
    await page.goto(s.base + p); await expect(page.locator('html')).toHaveAttribute('lang', lang); await good(page, `${lang} ${p} at ${width}`); await save(page, `${lang}-public${p.replace(/\?.*/, '').replace(/\W+/g, '-').replace(/-$/, '')}-${width}`);
    if (p === '/') expect(await page.locator('.top nav').evaluate((e) => e.getBoundingClientRect().height)).toBeLessThan(60);
  } }
  await enter(page, s, o); const chat = s.db.get('SELECT id FROM chats').id;
  for (const [width, height] of SIZES) { await page.setViewportSize({ width, height }); for (const p of [...['', '/questions', '/facts', '/facts/start', '/facts/find', '/try', '/chats', `/chats/${chat}`, '/report', '/posts', '/posts/new', '/channels', '/install', '/settings', '/telegram', '/more', '/poster'].map(o.at), '/app/billing', '/app/account', '/app/new']) {
    await page.goto(s.base + p); await expect(page.locator('html')).toHaveAttribute('lang', lang); await good(page, `${lang} ${p} at ${width}`); if (width === 390) await axe(page, `${lang} ${p}`); await save(page, `${lang}-owner${p.replace(/^\/app(\/s\/\d+)?/, '').replace(/\d+/g, '').replace(/\W+/g, '-').replace(/-$/, '') || '-home'}-${width}`);
  } }
});
test('the language is picked in the bar at the top, with the mouse, a finger or the keyboard', async ({ page, s }) => {
  const errors = []; page.on('pageerror', (e) => errors.push(String(e)));
  await page.setViewportSize({ width: 360, height: 740 }); await page.goto(`${s.base}/pricing`); await page.locator('.top .tongues summary').click(); const menu = page.locator('.top .tongues form'); await expect(menu).toBeVisible();
  const box = await menu.boundingBox(); expect(box.x).toBeGreaterThanOrEqual(0); expect(box.x + box.width).toBeLessThanOrEqual(360); await save(page, 'tongues-360', false); await good(page, 'the open menu');
  await page.getByRole('button', { name: 'አማርኛ' }).click(); await expect(page).toHaveURL(/\/pricing$/); await expect(page.locator('html')).toHaveAttribute('lang', 'am');
  const o = await s.owner('kebede@example.com'); await page.context().clearCookies(); await enter(page, s, o); await page.goto(s.base + o.at('/posts/new')); await page.locator('.bar .tongues summary').focus(); await page.keyboard.press('Enter'); await page.keyboard.press('Tab'); await page.keyboard.press('Tab'); await page.keyboard.press('Tab'); await page.keyboard.press('Enter');
  await expect(page.locator('html')).toHaveAttribute('lang', 'om'); await expect(page).toHaveURL(/\/posts\/new$/); await page.locator('#post-text').fill('Akkam'); await expect(page.locator('#post-count')).toContainText('4,091'); await expect(page.locator('#post-count')).not.toContainText('characters'); expect(errors).toEqual([]);
});
test('admin and the page with every part, in light and dark', async ({ page, s }) => {
  const b = await s.owner('boss@example.com', { shop: null }); await enter(page, s, b);
  for (const [width, height] of SIZES) { await page.setViewportSize({ width, height }); for (const p of ['/admin', '/admin/design', '/admin/plans', '/admin/testers']) { await page.goto(s.base + p); await good(page, `${p} at ${width}`); await save(page, `admin${p.slice(6).replace('/', '-')}-${width}`); } }
  for (const colorScheme of ['light', 'dark']) { await page.emulateMedia({ colorScheme }); for (const p of ['/admin', '/admin/design']) { await page.goto(s.base + p); await axe(page, `${p} ${colorScheme}`); if (colorScheme === 'dark') await save(page, `admin-dark${p.slice(6).replace('/', '-')}`); } }
});
test('the chat box: any color, light and dark, long names, Amharic, and Arabic from right to left', async ({ page, s }) => {
  const o = await s.owner(), shop = o.shop(), w = await site(s, shop);
  const run = async (name, set, [width, height], lang = 'en', q = 'How much is delivery?') => {
    s.clock.t += 61000; // one visitor may ask twelve questions a minute
    s.db.run('UPDATE shops SET color=?, look=?, name=?, language=?, suggestions=? WHERE id=?', set.color, set.look || 'light', set.name || 'Weyra Home', lang, JSON.stringify(set.hints || []), shop.id);
    await page.setViewportSize({ width, height }); await page.goto(w.url); await page.evaluate(() => localStorage.clear()); await page.reload();
    const fab = page.locator('[data-shop-chat] .fab'); await expect(fab).toBeVisible(); await save(page, `chat-${name}-closed`, false); await fab.click();
    const box = page.locator('[data-shop-chat] .box'); await box.locator('#q').fill(q); await page.keyboard.press('Enter'); await expect(box.locator('.dots')).toHaveCount(0); await box.locator('#q').fill('Do you wrap gifts, and do you have this in red?'); await page.keyboard.press('Enter'); await expect(box.locator('.mail')).toBeVisible();
    await axe(page, `chat ${name}`); await save(page, `chat-${name}`, false);
    const small = await box.evaluate((b) => [...b.querySelectorAll('button,input')].filter((e) => { const r = e.getBoundingClientRect(); return r.width && (r.height < 43.5 || r.width < 43.5); }).map((e) => e.outerHTML.slice(0, 80))); expect(small).toEqual([]);
    return box;
  };
  await run('green-390', { color: '#0b5f49', hints: ['How much is delivery?', 'Are you open on Sunday?'] }, SIZES[1]);
  await run('green-1440', { color: '#0b5f49' }, SIZES[3]); await run('yellow-1440', { color: '#ffd400' }, SIZES[3]); await run('white-768', { color: '#ffffff' }, SIZES[2]); await run('black-dark-390', { color: '#000000', look: 'dark' }, SIZES[1]); await run('pink-dark-1440', { color: '#e0457b', look: 'dark' }, SIZES[3]);
  await run('long-360', { color: '#a83a26', name: LONG }, SIZES[0]); await run('amharic-360', { color: '#7b3fa0', name: 'ወይራ የቤት ዕቃዎች እና የባህል ውጤቶች' }, SIZES[0], 'am');
  const ar = await run('arabic-390', { color: '#1c5fa8', name: 'متجر ويرا' }, SIZES[1], 'ar'); expect(await ar.evaluate((b) => { const f = b.querySelector('#q').getBoundingClientRect(), g = b.querySelector('.form .go').getBoundingClientRect(); return g.right <= f.left; }), 'the button to send is on the left').toBe(true);
  // With the look that follows the phone, a dark phone gets a dark chat.
  await page.emulateMedia({ colorScheme: 'dark' }); const auto = await run('auto-dark-390', { color: '#0b5f49', look: 'auto' }, SIZES[1]); expect(await auto.evaluate((b) => getComputedStyle(b).backgroundColor)).toBe('rgb(28, 23, 18)');
  await w.close();
});
test('a shop’s own website is not slowed down, and nothing on it moves', async ({ page, s }) => {
  const o = await s.owner(), w = await site(s, o.shop()), sent = []; page.on('request', (r) => { if (r.url().startsWith(s.base)) sent.push(new URL(r.url()).pathname.replace(/\/w\/v1\/[^/]+/, '/w')); });
  await page.addInitScript(() => { window.moved = 0; new PerformanceObserver((l) => { for (const e of l.getEntries()) window.moved += e.value; }).observe({ type: 'layout-shift', buffered: true }); window.long = 0; new PerformanceObserver((l) => { for (const e of l.getEntries()) window.long += e.duration; }).observe({ type: 'longtask', buffered: true }); });
  const cdp = await page.context().newCDPSession(page); await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
  await page.goto(w.url); await expect(page.locator('[data-shop-chat] .fab')).toBeVisible(); await page.waitForTimeout(600);
  expect(sent.sort(), 'only two small requests before anybody opens the chat').toEqual(['/w/config', '/widget.js']); expect(await page.evaluate(() => window.moved)).toBe(0);
  const long = await page.evaluate(() => window.long); console.log(`chat box on a shop's page: ${Math.round(long)} ms of long tasks on a slow phone`); expect(long).toBeLessThan(200);
  await page.locator('[data-shop-chat] .fab').click(); await expect.poll(() => sent.some((x) => x.includes('figtree'))).toBe(true); await w.close();
});
test('the front page is quick on a cheap phone with slow internet, and nothing jumps', async ({ browser, s }) => {
  const times = [];
  for (let i = 0; i < 3; i++) {
    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true }), page = await ctx.newPage(), cdp = await ctx.newCDPSession(page);
    await cdp.send('Network.enable'); await cdp.send('Network.emulateNetworkConditions', { offline: false, latency: 150, downloadThroughput: (1.6e6 / 8) * 0.9, uploadThroughput: (750e3 / 8) * 0.9 }); await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
    await page.addInitScript(() => { window.shift = 0; window.lcp = 0; new PerformanceObserver((l) => { for (const e of l.getEntries()) if (!e.hadRecentInput) window.shift += e.value; }).observe({ type: 'layout-shift', buffered: true }); new PerformanceObserver((l) => { window.lcp = l.getEntries().at(-1).startTime; }).observe({ type: 'largest-contentful-paint', buffered: true }); });
    await page.goto(s.base + '/'); await expect(page.locator('#demo-chat')).toContainText('Weyra Home', { timeout: 15000 }); await page.waitForTimeout(800);
    const { lcp, shift } = await page.evaluate(() => ({ lcp: window.lcp, shift: window.shift })); times.push({ lcp: Math.round(lcp), shift: Number(shift.toFixed(4)) }); await ctx.close();
  }
  console.log(`front page on a slow phone: ${JSON.stringify(times)}`); fs.mkdirSync('screenshots', { recursive: true });
  for (const x of times) { expect(x.lcp).toBeLessThan(2500); expect(x.shift).toBeLessThan(0.02); }
});
test('everything works with the keyboard alone, and with large letters', async ({ page, s }) => {
  const o = await s.owner(); await busy(s, o, { questions: ['Do you wrap gifts?'] }); await enter(page, s, o); await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(s.base + o.at('')); await page.keyboard.press('Tab'); await expect(page.getByRole('link', { name: 'Skip to the page' })).toBeFocused(); expect(await page.evaluate(() => document.activeElement.getBoundingClientRect().left)).toBeGreaterThanOrEqual(0);
  const seen = new Set(); for (let i = 0; i < 40; i++) { await page.keyboard.press('Tab'); const r = await page.evaluate(() => { const e = document.activeElement, st = getComputedStyle(e); return { t: (e.textContent || e.id).trim().slice(0, 30), ring: st.outlineStyle !== 'none' && parseFloat(st.outlineWidth) >= 2 }; }); if (r.t && r.t.length < 30) { expect(r.ring, `a ring around ${r.t}`).toBe(true); seen.add(r.t); } } for (const x of ['Reply', 'Facts', 'More']) expect([...seen].some((t) => t.startsWith(x)), x).toBe(true);
  // Letters twice as large, as people set them on their phone.
  for (const p of ['', '/questions', '/facts', '/settings', '/more']) { await page.goto(s.base + o.at(p)); await page.evaluate(() => { document.documentElement.style.fontSize = '32px'; }); const wide = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth); expect.soft(wide, `${p} with large letters`).toBeLessThanOrEqual(0); await save(page, `large${p.replace('/', '-') || '-home'}`); }
  await page.goto(s.base + '/'); await page.evaluate(() => { document.documentElement.style.fontSize = '32px'; }); expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(0); await save(page, 'large-front');
});
// The pictures on the front page. scripts/shots.py cuts them to size.
test('pictures of the product for the front page', async ({ browser, s }) => {
  const o = await s.owner(); await o.post(o.at('/channels/reminder'), { network: 'facebook' }); const ch = String(s.db.get('SELECT id FROM channels').id);
  for (const [body, date, time] of [['Small coffee pots are back. Each one is made by hand.', '2026-12-22', '10:00'], ['We are open on Saturday until 7 PM. Come and see the new baskets.', '2026-12-25', '17:30'], ['Need a gift this week? We deliver in Addis Ababa in 1 to 2 days.', '2026-12-26', '09:00']]) await o.post(o.at('/posts/new'), { body, channel: ch, do: 'plan', date, time }); await busy(s, o, { questions: ['Do you wrap gifts?', 'Can I pay when the parcel arrives?'] });
  for (const [name, p, width, height, scale] of [['questions', '/questions', 390, 760, 2], ['posts', '/posts', 820, 900, 2]]) { const ctx = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: scale }), page = await ctx.newPage(); await enter(page, s, o); await page.goto(s.base + o.at(p)); await page.evaluate(() => document.fonts.ready); await save(page, `shot-${name}`, false); await ctx.close(); }
});
