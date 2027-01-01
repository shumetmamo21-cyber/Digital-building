// The design in real browsers: every screen at four sizes, with short, long, Amharic and no content, in light and dark, and how fast it is on a cheap phone.
// It sets its own screen sizes, so it runs once, in Chrome.
import fs from 'node:fs';
import http from 'node:http';
import AxeBuilder from '@axe-core/playwright';
import { expect, test as base } from '@playwright/test';
import { card } from '../src/shop-page.js';
import { costTest, freshTest, secondTest, startApp } from '../test/helpers.js';

const test = base.extend({ s: async ({}, use) => { const s = await startApp(); await use(s); await s.stop(); } });
test.beforeEach(({}, info) => { test.skip(info.project.name !== 'desktop-chrome', 'once is enough'); });
const PW = 'correct horse battery', SIZES = [[360, 740], [390, 844], [768, 1024], [1440, 900]];
// Pictures further down load when somebody gets there. For a picture of the whole page, they have to be there first.
const pictures = (page) => page.evaluate(async () => { for (const i of document.images) { i.loading = 'eager'; if (i.checkVisibility && !i.checkVisibility()) continue; await i.decode().catch(() => {}); } });
const save = async (page, name, full = true) => { if (full) await pictures(page); fs.mkdirSync('screenshots', { recursive: true }); await page.screenshot({ path: `screenshots/d-${name}.png`, fullPage: full }); };
const good = async (page, name) => {
  const bad = await page.evaluate(() => {
    const wide = document.documentElement.scrollWidth - document.documentElement.clientWidth, out = [];
    if (wide > 0) out.push(`${wide}px too wide`);
    // Everything to press is big enough for a thumb. Links inside a sentence are left out, as the rule for them allows.
    for (const e of document.querySelectorAll('button,.btn,.dock a,.tabs a,.menu a,summary,select,input:not([type=hidden]):not([type=checkbox]):not([type=radio])')) { if (e.closest('[aria-hidden=true]') || (e.matches('.sr') && e.labels && e.labels.length)) continue; const r = e.getBoundingClientRect(); if (r.width && r.height && (r.height < 43.5 || r.width < 40)) out.push(`too small: ${e.outerHTML.slice(0, 80)} ${Math.round(r.width)}x${Math.round(r.height)}`); }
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
// Nothing lies over a button of the shop page: each "Order" button can be moved to a place where a finger reaches all of it, and the last line of the page too.
const clear = async (page, width) => {
  const bad = await page.evaluate(async () => {
    const out = [], over = (e, r, y) => { for (const x of [r.left + 6, (r.left + r.right) / 2, r.right - 6]) { const t = document.elementFromPoint(x, y); if (!t || !(e === t || e.contains(t))) return true; } return false; };
    for (const e of document.querySelectorAll('.goods .btn,footer a,footer summary')) { e.scrollIntoView({ block: 'end' }); await new Promise((r) => { requestAnimationFrame(r); }); const r = e.getBoundingClientRect(); if (over(e, r, r.top + 4) || over(e, r, r.bottom - 4)) out.push(e.textContent.trim()); }
    return out;
  }); expect.soft(bad, `covered at ${width}`).toEqual([]); await page.evaluate(() => scrollTo(0, 0));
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
    for (const p of ['/', '/pricing', '/how', '/safety', '/for', '/for/salons', '/guides', '/guides/facts', '/login', '/signup', '/nope']) {
      await page.goto(s.base + p); if (p === '/') await expect(page.locator('#demo-chat')).toContainText('Weyra Home');
      await good(page, `${p} at ${width}`); await save(page, `public${p.replace(/\W+/g, '-').replace(/-$/, '')}-${width}`);
    }
    // On a phone, the front page was over 9,000 pixels long. Nobody reads that far.
    if (width < 500) { await page.goto(s.base + '/'); await pictures(page); const tall = await page.evaluate(() => document.documentElement.scrollHeight); console.log(`the front page at ${width} is ${tall} pixels long`); expect.soft(tall, 'the front page on a phone').toBeLessThan(5400); }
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
    for (const p of [...paths.map(o.at), '/app/billing', '/app/account', '/app/phone', '/app']) { await page.goto(s.base + p); await good(page, `${p} at ${width}`); await save(page, `owner${p.replace(/^\/app(\/s\/\d+)?/, '').replace(/\d+/g, '').replace(/\W+/g, '-').replace(/-$/, '') || '-home'}${p === '/app' ? '-shops' : ''}-${width}`); }
  }
  await page.setViewportSize({ width: 390, height: 844 }); await page.emulateMedia({ colorScheme: 'dark' });
  for (const p of [...paths.map(o.at), '/app/billing', '/app/account', '/app/phone']) { await page.goto(s.base + p); await good(page, `${p} in dark`); await axe(page, `${p} in dark`); await save(page, `dark${p.replace(/^\/app(\/s\/\d+)?/, '').replace(/\d+/g, '').replace(/\W+/g, '-').replace(/-$/, '') || '-home'}`); }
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
  for (const [width, height] of SIZES) { await page.setViewportSize({ width, height }); for (const p of ['/', '/pricing', '/how', '/safety', '/for', '/for/pharmacies', '/guides', '/guides/facts', '/signup', '/login', '/terms', '/wording?at=/']) {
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
// Products and requests, as a shop that sells has them. The shop and its customers are made up.
const GOODS = {
  en: [['Clay pot', 'Made by hand in Addis Ababa. It holds coffee for six people.', ['small', 'large, with a stand and two cups'], ['450', '1200'], ''], ['Coffee beans, roasted this week', '', [''], ['800.50'], 'kg'], ['Gift wrap', '', [''], [''], '']],
  am: [['ጀበና', 'በእጅ የተሠራ፣ ለስድስት ሰው የሚበቃ።', ['ትንሽ', 'ትልቅ፣ ከማስቀመጫ እና ከሁለት ስኒ ጋር'], ['450', '1200'], ''], ['የተቆላ ቡና', '', [''], ['800.50'], 'ኪሎ'], ['የስጦታ መጠቅለያ', '', [''], [''], '']],
  om: [['Jabanaa', 'Harkaan kan hojjetame, nama jahaaf kan gahu.', ['xiqqaa', 'guddaa, teessoo fi shinii lama wajjin'], ['450', '1200'], ''], ['Buna akaawame', '', [''], ['800.50'], 'kiiloo'], ['Marsaa kennaa', '', [''], [''], '']],
};
async function sells(s, o, lang = 'en') {
  for (const [name, about, kname, kprice, unit] of GOODS[lang]) await o.post(o.at('/products/new'), { name, about, unit, kid: kname.map(() => ''), kname, kprice, kstock: kname.map((x, i) => String(i)), do: 'save' });
  await o.post(o.at('/products/settings'), { asks: ['order', 'visit'], currency: 'ETB' });
  const kinds = s.db.all('SELECT k.id, k.price FROM kinds k JOIN products p ON p.id=k.product_id WHERE p.shop_id=? AND k.stock=1 AND k.price IS NOT NULL ORDER BY k.id', o.shop().id), hex = (n) => String(n).padStart(24, 'a');
  s.db.run("UPDATE kinds SET stock=0 WHERE id IN (SELECT max(k.id) FROM kinds k JOIN products p ON p.id=k.product_id WHERE p.shop_id=? GROUP BY p.id HAVING count(*)>1)", o.shop().id);
  const send = async (n, v) => { const r = await s.widget(o.shop(), 'order', { lang, idem: hex(n), currency: 'ETB', name: 'Sara', phone: '0911 23 45 67', ...v }); expect(r.status, JSON.stringify(r.data)).toBe(200); };
  const [a, b] = [kinds[0], kinds.at(-1)];
  await send(1, { kind: 'order', place: 'Bole, the blue gate behind the church, second floor', note: 'Please call before you come.', total: a.price * 2 + b.price, lines: [{ kind: a.id, count: 2 }, { kind: b.id, count: 1 }] });
  await send(2, { kind: 'visit', day: '2026-12-23', time: '15:00', people: 2, lines: [] }); await send(3, { kind: 'order', place: 'Piassa', total: a.price, lines: [{ kind: a.id, count: 1 }] });
  await o.post(o.at(`/requests/${s.db.get('SELECT max(id) n FROM orders').n}`), { from: 'new', to: 'confirmed' });
}
for (const lang of ['en', 'am', 'om']) test(`the path of a new shop, ready questions and Help, in ${lang}`, async ({ page, s }) => {
  test.setTimeout(120000);
  const o = await s.owner('new@example.com', { shop: { en: LONG, am: 'ሀና የውበት ሳሎን', om: 'Mana Bareedinaa Hanaa' }[lang], facts: [] }); if (lang !== 'en') await o.post('/language', { lang, back: '/app' }); s.db.run("UPDATE shops SET trade='salon'"); await enter(page, s, o); await page.context().addCookies([{ name: 'lang', value: lang, url: s.base }]);
  s.app.readSite = async () => [{ path: '/', text: { en: 'Opening hours: We are open Monday to Saturday, 9 AM to 6 PM.\nBraids: Braids cost $12 and take 2 to 4 hours.', am: 'የሥራ ሰዓት: ከሰኞ እስከ ቅዳሜ ከጠዋቱ 3:00 እስከ ምሽቱ 12:00 ሰዓት ክፍት ነን።\nሹሩባ: ሹሩባ 600 ብር ነው፣ ከ2 እስከ 4 ሰዓት ይወስዳል።', om: "Sa'aatii hojii: Wiixata irraa hanga Sanbataatti, ganama 3:00 hanga galgala 12:00 banaadha.\nDhahuu: Rifeensa dhahuun qarshii 600." }[lang] }, { path: '/a-page-with-a-very-long-address-that-somebody-once-wrote/find-us.html', text: { en: 'Address: Bole Road, second floor, next to the bank.', am: 'አድራሻ: ቦሌ መንገድ፣ ሁለተኛ ፎቅ፣ ከባንኩ አጠገብ።', om: 'Teessoo: Karaa Boolee, darbii lammaffaa, baankii cinaa.' }[lang] }];
  await s.widget(o.shop(), 'ask', { question: { en: 'Can you color my hair on a Sunday?', am: 'እሁድ ፀጉር ትቀባላችሁ?', om: 'Dilbata rifeensa ni dibduu?' }[lang] }); await o.post(o.at('/facts/find'), { url: 'weyra.example', many: 'yes' });
  const look = async (what, width, dark = '') => { await expect(page.locator('html')).toHaveAttribute('lang', lang); await good(page, `${lang} ${what} at ${width}`); if (width === 390) await axe(page, `${lang} ${what}${dark}`); await save(page, `${lang}-path-${what}-${dark || width}`); };
  const all = [['name', '/app/new'], ['facts', o.at('/start')], ['check', o.at('/facts/check')], ['ready', o.at('/facts/start')], ['try', o.at('/start?at=try')], ['share', o.at('/start?at=share')], ['help', '/guides'], ['found', `/guides?q=${encodeURIComponent({ en: 'poster', am: 'ዋጋ', om: 'gatii' }[lang])}`], ['off', s.app.tips.off(o.account()).replace(s.base, '')]];
  for (const [width, height] of SIZES) { await page.setViewportSize({ width, height }); for (const [what, p] of all) { await page.goto(s.base + p); await look(what, width); } }
  await page.setViewportSize({ width: 390, height: 844 }); await page.emulateMedia({ colorScheme: 'dark' }); for (const [what, p] of all.slice(0, 6)) { await page.goto(s.base + p); await look(what, 390, 'dark'); }
  await page.emulateMedia({ colorScheme: 'light' }); await o.post(o.at('/facts/found'), { use: ['0', '1', '2'], t0: 'A', b0: { en: 'We are open from 9 AM to 6 PM.', am: 'ከጠዋቱ 3:00 እስከ ምሽቱ 12:00 ሰዓት ክፍት ነን።', om: 'Ganama 3:00 hanga galgala 12:00 banaadha.' }[lang], t1: 'B', b1: 'B', t2: 'C', b2: 'C' });
  for (const [what, p] of [['ready-some', o.at('/facts/start')], ['home', o.at('')], ['facts-some', o.at('/start?at=facts')]]) { await page.goto(s.base + p); await look(what, 390); }
  await page.goto(s.base + o.at('/start?at=try')); await page.locator('#main form button').nth(1).click(); await expect(page.locator('.talk')).toBeVisible(); await look('answer', 390);
});
for (const lang of ['en', 'am', 'om']) test(`products and requests at four sizes, in ${lang}`, async ({ page, s }) => {
  test.setTimeout(120000);
  const o = await s.owner('selling@example.com', { zone: 'Africa/Addis_Ababa', shop: { en: 'Weyra Home', am: 'ወይራ የቤት ዕቃዎች', om: 'Meeshaalee Manaa Ejersaa' }[lang] }); await busy(s, o); if (lang !== 'en') await o.post('/language', { lang, back: '/app' }); await sells(s, o, lang); await enter(page, s, o);
  const pot = s.db.get('SELECT min(id) id FROM products WHERE shop_id=?', o.shop().id).id, name = (p) => `${lang}-sell${p.replace(/\d+/g, 'one').replace(/\W+/g, '-') || '-home'}`;
  for (const [width, height] of SIZES) {
    await page.setViewportSize({ width, height });
    for (const p of ['', '/products', '/products/new', `/products/${pot}`, '/products/many', '/requests', '/requests?show=confirmed', '/requests?show=finished', '/requests?q=sara', '/products?q=zzz&only=out', '/facts', '/facts?q=a', '/chats?only=passed', '/report', '/report?days=30', '/more']) { await page.goto(s.base + o.at(p)); await expect(page.locator('html')).toHaveAttribute('lang', lang); await good(page, `${lang} ${p} at ${width}`); if (width === 390) await axe(page, `${lang} ${p}`); await save(page, `${name(p)}-${width}`); }
    // The list that was read, before anything is saved.
    await page.goto(s.base + o.at('/products/many')); await page.locator('#list').fill('Basket (small) - 300 birr\nBasket (large) - 550 birr\nDress 400-600 birr'); await page.locator('#list').locator('xpath=ancestor::form').locator('button').last().click(); await expect(page.locator('ul.checks li')).toHaveCount(3); await good(page, `${lang} the list at ${width}`); if (width === 390) await axe(page, `${lang} the list`); await save(page, `${lang}-sell-list-${width}`);
  }
  await page.setViewportSize({ width: 390, height: 844 }); await page.emulateMedia({ colorScheme: 'dark' });
  for (const p of ['/products', `/products/${pot}`, '/requests']) { await page.goto(s.base + o.at(p)); await axe(page, `${lang} ${p} in dark`); await save(page, `${name(p)}-dark`); }
});
// Orders that get paid: where the shop delivers, how customers pay, and the summary, as somebody has them who filled everything in.
const PAYS = {
  en: { areas: ['Bole', 'Addis Ababa, outside Bole', 'Bishoftu, Dukem and all places on the way there', 'Mekelle'], who: 'Weyra Home and Kitchen PLC', bank: 'Commercial Bank of Ethiopia' },
  am: { areas: ['ቦሌ', 'አዲስ አበባ፣ ከቦሌ ውጭ', 'ቢሾፍቱ፣ ዱከም እና በመንገዱ ላይ ያሉ ቦታዎች ሁሉ', 'መቀሌ'], who: 'ወይራ የቤትና የማእድ ቤት ዕቃዎች ኃ/የተ/የግ/ማ', bank: 'የኢትዮጵያ ንግድ ባንክ' },
  om: { areas: ['Boolee', 'Finfinnee, Boolee ala', 'Bishooftuu, Dukam fi iddoowwan karaa irra jiran hunda', 'Maqalee'], who: 'Meeshaalee Manaa Ejersaa Dh.D.D.M', bank: 'Baankii Daldala Itoophiyaa' },
};
async function getsPaid(s, o, lang) {
  const { areas, who, bank } = PAYS[lang]; await o.post(o.at('/delivery'), { id: ['', '', '', ''], name: areas, fee: ['150', '250', '', ''], from: ['2000', '', '', ''], no: '3', pickup: 'yes' });
  await o.post(o.at('/pay'), { telebirr: '0911 22 33 44', telebirrName: who, bank0: bank, number0: '1000 1234 5678 9', name0: who, bank1: 'Awash', number1: '0132 0123 4567 00', name1: who, cash: 'yes', password: 'correct horse battery' });
  const kind = s.db.get('SELECT k.id, k.price FROM kinds k JOIN products p ON p.id=k.product_id WHERE p.shop_id=? AND k.stock=1 AND k.price IS NOT NULL ORDER BY k.id', o.shop().id), area = s.db.all('SELECT id FROM areas WHERE shop_id=? ORDER BY place', o.shop().id);
  const send = async (n, goes, fee) => { const r = await s.widget(o.shop(), 'order', { lang, idem: String(n).padStart(24, 'b'), currency: 'ETB', kind: 'order', name: 'Hana', phone: `091155667${n}`, place: '2', goes: String(goes), total: kind.price * 2 + fee, lines: [{ kind: kind.id, count: 2 }] }); expect(r.status, JSON.stringify(r.data)).toBe(200); return s.db.get('SELECT * FROM orders ORDER BY id DESC LIMIT 1'); };
  const known = await send(1, area[0].id, 15000), open = await send(2, area[2].id, 0), paid = await send(3, area[1].id, 25000); for (const x of [known, open, paid]) await o.post(o.at(`/requests/${x.id}`), { from: 'new', to: 'confirmed' });
  await o.post(o.at(`/requests/${paid.id}/pay`), { act: 'paid' }); const token = (x) => s.db.get('SELECT token FROM orders WHERE id=?', x.id).token; await s.browser().raw(`/r/${token(known)}`, { ref: 'FT25361ABCD9' });
  return { known: token(known), open: token(open), paid: token(paid) };
}
for (const lang of ['en', 'am', 'om']) test(`orders that get paid, at four sizes, in ${lang}`, async ({ page, s }) => {
  test.setTimeout(150000);
  const o = await s.owner('paid@example.com', { zone: 'Africa/Addis_Ababa', shop: { en: LONG, am: 'ወይራ የቤት ዕቃዎች', om: 'Meeshaalee Manaa Ejersaa' }[lang] }); if (lang !== 'en') await o.post('/language', { lang, back: '/app' }); s.db.run('UPDATE shops SET language=? WHERE id=?', lang, o.shop().id); await sells(s, o, lang); await enter(page, s, o);
  const empty = [['pay-new', o.at('/pay')], ['delivery-new', o.at('/delivery')]]; await page.setViewportSize({ width: 390, height: 844 }); for (const [what, p] of empty) { await page.goto(s.base + p); await good(page, `${lang} ${what}`); await save(page, `${lang}-paid-${what}-390`); }
  const link = await getsPaid(s, o, lang), all = [['pay', o.at('/pay')], ['delivery', o.at('/delivery')], ['requests', o.at('/requests?show=confirmed')], ['new', o.at('/requests')], ['settings', o.at('/products')], ['summary', `/r/${link.known}`], ['summary-open', `/r/${link.open}`], ['summary-paid', `/r/${link.paid}`]];
  for (const [width, height] of SIZES) { await page.setViewportSize({ width, height }); for (const [what, p] of all) { await page.goto(s.base + p); await expect(page.locator('html')).toHaveAttribute('lang', lang); await good(page, `${lang} ${what} at ${width}`); if (width === 390) await axe(page, `${lang} ${what}`); await save(page, `${lang}-paid-${what}-${width}`); } }
  await page.setViewportSize({ width: 390, height: 844 }); await page.emulateMedia({ colorScheme: 'dark' }); for (const [what, p] of all) { await page.goto(s.base + p); await axe(page, `${lang} ${what} in dark`); await save(page, `${lang}-paid-${what}-dark`); }
  await page.emulateMedia({ colorScheme: 'light' }); if (lang === 'en') { await page.goto(`${s.base}/r/${link.known}?lang=ar`); await good(page, 'the summary from right to left'); await save(page, 'ar-paid-summary-390'); await page.emulateMedia({ media: 'print' }); await save(page, 'en-paid-summary-print'); }
});
// Bookings: a salon with three chairs, and a guesthouse. The names are made up.
for (const lang of ['en', 'am', 'om']) test(`bookings at four sizes, in ${lang}`, async ({ page, s }) => {
  test.setTimeout(150000);
  const NAMES = { en: ['Haircut', 'Braids with extensions, long hair', 'Room with two beds and a balcony'], am: ['ፀጉር መቁረጥ', 'ረጅም ፀጉር ሹሩባ ከተጨማሪ ፀጉር ጋር', 'ሁለት አልጋ ያለው ክፍል ከበረንዳ ጋር'], om: ['Rifeensa muruu', 'Dhahuu rifeensa dheeraa dabalata wajjin', 'Kutaa siree lama fi barandaa qabu'] }[lang], WHO = { en: ['Hana', 'Sara Tadesse Woldegebriel', 'Abebe'], am: ['ሐና', 'ሳራ ታደሰ ወልደገብርኤል', 'አበበ'], om: ['Hanna', 'Saaraa Taaddasaa Waldagabree\'eel', 'Abbabaa'] }[lang];
  const o = await s.owner('salon@example.com', { zone: 'Africa/Addis_Ababa', shop: { en: 'Hana Hair and Guesthouse', am: 'ሐና ሳሎንና የእንግዳ ማረፊያ', om: 'Mana Bareedinaa fi Keessummaa Hanaa' }[lang] }); if (lang !== 'en') await o.post('/language', { lang, back: '/app' }); for (const [i, name] of NAMES.entries()) await o.post(o.at('/products/new'), { name, kid: '', kprice: ['300', '1500', '1200'][i], kstock: '0', do: 'save' }); await enter(page, s, o);
  await page.setViewportSize({ width: 390, height: 844 }); for (const [what, p] of [['before', '/bookings'], ['setup-new', '/bookings/setup']]) { await page.goto(s.base + o.at(p)); await good(page, `${lang} ${what}`); await save(page, `${lang}-book-${what}-390`); }
  const kinds = s.db.all('SELECT k.id FROM kinds k JOIN products p ON p.id=k.product_id WHERE p.shop_id=? ORDER BY k.id', o.shop().id).map((k) => k.id), r = await o.post(o.at('/bookings/setup'), { ...Object.fromEntries([1, 2, 3, 4, 5, 6].flatMap((d) => [[`from${d}`, '08:30'], [`to${d}`, '18:00']])), break_from: '12:30', break_to: '13:30', minutes: '45', places: '3', [`m${kinds[1]}`]: '180', [`q${kinds[2]}`]: '4', off_from: ['2027-01-07'], off_to: [''] }); expect(r.status).toBe(303);
  let n = 0; const book = async (v) => { const x = await s.widget(o.shop(), 'order', { lang, idem: String(++n).padStart(24, 'c'), name: WHO[n % 3], phone: `09115566${n + 10}`, lines: [], ...v }); expect(x.status, JSON.stringify(x.data)).toBe(200); return s.db.get('SELECT max(id) n FROM orders').n; }, yes = (id) => o.post(o.at(`/requests/${id}`), { from: 'new', to: 'confirmed' });
  for (const [day, time, k] of [['2026-12-22', '08:30', 0], ['2026-12-22', '08:30', 1], ['2026-12-22', '14:00', 0], ['2026-12-23', '09:00', 1], ['2026-12-25', '16:30', 0]]) await yes(await book({ kind: 'visit', day, time, lines: [{ kind: kinds[k], count: 1 }] })); await book({ kind: 'visit', day: '2026-12-22', time: '10:00', people: 2, lines: [{ kind: kinds[0], count: 1 }] }); await yes(await book({ kind: 'stay', day: '2026-12-22', nights: 3, people: 2, lines: [{ kind: kinds[2], count: 1 }] })); await o.post(o.at('/bookings/add'), { kind: 'visit', name: WHO[2], phone: '0911 000 111', day: '2026-12-24', time: '11:00' });
  const all = [['day', '/bookings?day=2026-12-22'], ['week', '/bookings?day=2026-12-22&view=week'], ['empty', '/bookings?day=2026-12-27'], ['setup', '/bookings/setup']];
  for (const [width, height] of SIZES) { await page.setViewportSize({ width, height }); for (const [what, p] of all) { await page.goto(s.base + o.at(p)); await expect(page.locator('html')).toHaveAttribute('lang', lang); await good(page, `${lang} ${what} at ${width}`); if (width === 390) await axe(page, `${lang} ${what}`); await save(page, `${lang}-book-${what}-${width}`); } }
  await page.setViewportSize({ width: 390, height: 844 }); await page.goto(s.base + o.at('/bookings?day=2026-12-22')); await page.locator('#add summary').click(); await good(page, `${lang} a booking by phone`); await axe(page, `${lang} a booking by phone`); await save(page, `${lang}-book-add-390`);
  await page.emulateMedia({ colorScheme: 'dark' }); for (const [what, p] of all) { await page.goto(s.base + o.at(p)); await axe(page, `${lang} ${what} in dark`); await save(page, `${lang}-book-${what}-dark`); }
  // What a customer sees
  await page.emulateMedia({ colorScheme: 'light' }); const w = await site(s, o.shop()); await page.goto(w.url); await page.locator('[data-shop-chat] .fab').click(); const box = page.locator('[data-shop-chat] .box'); await box.locator('.acts button').first().click(); await expect(box.locator('#f-day option')).not.toHaveCount(1); await box.locator('#f-day').selectOption({ index: 1 }); await expect(box.locator('#f-time option')).not.toHaveCount(1); await box.locator('#f-time').selectOption({ index: 1 }); await axe(page, `${lang} picking a time`); await save(page, `${lang}-book-pick-390`, false); await w.close();
});
// Paying for the app itself by telebirr or bank. The numbers and names are made up.
for (const lang of ['en', 'am', 'om']) test(`paying by telebirr or bank at four sizes, in ${lang}`, async ({ page, s }) => {
  test.setTimeout(120000); s.app.ai = { ...s.app.ai, name: 'anthropic' }; costTest(s, 0.1);
  const boss = await s.owner('boss@example.com', { shop: null }), o = await s.owner('o@example.com', { zone: 'Africa/Addis_Ababa' }); if (lang !== 'en') await o.post('/language', { lang, back: '/app' });
  expect((await boss.post('/admin/transfers', { on: 'yes', telebirr: '0911 22 33 44', telebirrName: 'Example Name', bank0: 'Commercial Bank of Ethiopia', number0: '1000123456789', name0: 'Example Name Trading', rate: '150', price_starter: '2900', price_growth: '5900', price_pro: '14900', password: PW })).status).toBe(303);
  await enter(page, s, o); const look = async (what, p) => { for (const [width, height] of SIZES) { await page.setViewportSize({ width, height }); await page.goto(s.base + p); await good(page, `${lang} ${what} at ${width}`); if (width === 390) await axe(page, `${lang} ${what}`); await save(page, `${lang}-transfer-${what}-${width}`); } await page.emulateMedia({ colorScheme: 'dark' }); await page.goto(s.base + p); await axe(page, `${lang} ${what} in dark`); await save(page, `${lang}-transfer-${what}-dark`); await page.emulateMedia({ colorScheme: 'light' }); };
  await look('plan', '/app/billing'); await look('pay', '/app/billing/transfer?plan=growth&months=3'); await page.setViewportSize({ width: 390, height: 844 }); await page.goto(s.base + '/app/billing/transfer?plan=growth&months=3'); await page.locator('#ref').fill('DAB1XY9Z2K'); await page.locator('form button.go').click(); await expect(page.locator('main')).toContainText('DAB1XY9Z2K'); await look('waits', '/app/billing/transfer');
  if (lang === 'en') { await page.context().clearCookies(); await enter(page, s, boss); await look('admin', '/admin/transfers'); page.once('dialog', (d) => { expect(d.message()).toContain('17,700 birr'); d.accept(); }); await page.getByRole('button', { name: 'Received' }).click(); await expect(page.locator('main')).toContainText('No payment waits'); }
});
// A shop that was prepared for its owner, and the sheet to print. The shop is made up.
for (const lang of ['en', 'am', 'om']) test(`a prepared shop and the page to print, in ${lang}`, async ({ page, s }) => {
  test.setTimeout(120000); s.app.setup.canSignUp = () => true; const boss = await s.owner('boss@example.com', { shop: null }); s.db.run('UPDATE accounts SET free=1');
  await boss.post('/admin/prepared', { name: { en: 'Selam Baskets and Pottery', am: 'ሰላም ቅርጫትና የሸክላ ሥራ', om: 'Hojii Harkaa Salaam' }[lang], trade: 'crafts', language: lang, website: '', timezone: 'Africa/Addis_Ababa', email: '', agreed: 'yes' }); const p = s.db.get('SELECT * FROM prepared'), link = s.app.prepared.link(p);
  for (const [topic, body] of [['Delivery', 'Delivery in Addis Ababa costs 150 birr and takes 2 days.'], ['Opening hours', 'Monday to Saturday, 8:30 AM to 7 PM. Closed on Sunday.']]) await boss.post(`/app/s/${p.shop_id}/facts`, { topic, body }); for (const [name, price] of [['Basket with a lid, large', '1500'], ['Coffee pot', '900']]) await boss.post(`/app/s/${p.shop_id}/products/new`, { name, kid: '', kprice: price, kstock: '0', do: 'save' });
  const look = async (what, url) => { for (const [width, height] of SIZES) { await page.setViewportSize({ width, height }); await page.goto(url); await good(page, `${lang} ${what} at ${width}`); if (width === 390) await axe(page, `${lang} ${what}`); await save(page, `${lang}-ready-${what}-${width}`); } await page.emulateMedia({ colorScheme: 'dark' }); await page.goto(url); await axe(page, `${lang} ${what} in dark`); await page.emulateMedia({ colorScheme: 'light' }); };
  await look('try', `${link}?lang=${lang}`); await look('print', `${s.base}/for/salons/print?lang=${lang}`); await page.setViewportSize({ width: 794, height: 1123 }); await page.emulateMedia({ media: 'print' }); await page.goto(`${s.base}/for/guesthouses/print?lang=${lang}`); expect(await page.evaluate(() => document.documentElement.scrollHeight), 'one sheet of paper').toBeLessThanOrEqual(1123); await save(page, `${lang}-ready-paper`); await page.emulateMedia({ media: 'screen' });
  if (lang === 'en') { await page.setViewportSize({ width: 390, height: 844 }); await page.goto(link); await page.locator('#q').fill('How much is delivery?'); await page.getByRole('button', { name: 'Ask', exact: true }).click(); await expect(page.locator('.talk')).toContainText('150 birr'); await save(page, 'en-ready-answer-390'); await page.getByRole('link', { name: 'Make it mine' }).click(); await expect(page.locator('h1')).toHaveText('Make this shop yours'); await enter(page, s, boss); await look('admin', `${s.base}/admin/prepared`); }
});
test('ordering in the chat box: four sizes, dark, Amharic, and from right to left', async ({ page, s }) => {
  test.setTimeout(120000);
  const o = await s.owner('selling@example.com', { zone: 'Africa/Addis_Ababa' }), shop = o.shop(), w = await site(s, shop); await sells(s, o);
  // Each look is another customer, since one phone number can have only five requests waiting.
  let n = 0;
  const run = async (name, [width, height], lang, color, look) => {
    n++; s.db.run('UPDATE shops SET color=?, look=?, language=? WHERE id=?', color, look, lang, shop.id); await page.setViewportSize({ width, height }); await page.goto(w.url); await page.evaluate(() => localStorage.clear()); await page.reload(); await page.locator('[data-shop-chat] .fab').click();
    const box = page.locator('[data-shop-chat] .box'), look1 = async (what) => {
      await axe(page, `ordering ${name}, ${what}`); await save(page, `order-${name}-${what}`, false);
      expect.soft(await box.evaluate((b) => { const out = []; for (const e of b.querySelectorAll('button,input,select,textarea')) { const r = e.getBoundingClientRect(); if (r.width && (r.height < 43.5 || r.width < 43.5)) out.push(`too small: ${e.outerHTML.slice(0, 80)}`); } for (const e of [b, ...b.querySelectorAll('.pan,.sum')]) if (e.scrollWidth > e.clientWidth + 1) out.push(`too wide: ${e.className}`); return out; }), `${name} ${what}`).toEqual([]);
    };
    await look1('start'); await box.locator('.acts button').first().click(); await expect(box.locator('.goods li')).toHaveCount(3); const plus = box.locator('.step button:last-child'); await plus.first().click(); await plus.first().click(); await plus.nth(1).click(); await look1('list');
    await box.locator('.sum .go').click(); await expect(box.locator('#f-name')).toBeVisible(); await look1('form');
    await box.locator('#f-name').fill('Sara'); await box.locator('#f-phone').fill(`091123450${n}`); await box.locator('#f-place').fill('Bole'); await box.locator('.pan form .go').click(); await expect(box.locator('.m.order')).toBeVisible(); await look1('sent');
    await box.locator('.acts button').last().click(); await expect(box.locator('.pan .tag')).toBeVisible(); await look1('mine'); await box.locator('.bk').click(); await box.locator('.acts button').nth(1).click(); await expect(box.locator('#f-day')).toBeVisible(); await look1('visit');
  };
  await run('en-360', SIZES[0], 'en', '#0b5f49', 'light'); await run('en-768', SIZES[2], 'en', '#ffd400', 'light'); await run('en-1440', SIZES[3], 'en', '#a83a26', 'light'); await run('dark-390', SIZES[1], 'en', '#e0457b', 'dark'); await run('am-360', SIZES[0], 'am', '#7b3fa0', 'light'); await run('om-390', SIZES[1], 'om', '#0b5f49', 'light'); await run('ar-390', SIZES[1], 'ar', '#1c5fa8', 'light');
  await w.close();
});
test('the page of a shop: four sizes, dark, Amharic, with 0, 3 and 200 products, and its form', async ({ page, s }) => {
  test.setTimeout(150000);
  const o = await s.owner('page@example.com', { zone: 'Africa/Addis_Ababa' }), shop = o.shop(), url = `${s.base}/c/${shop.key}`, pic = (c) => s.app.posts.savePhoto(shop.id, card(c)), form = { line: 'Handmade pots, baskets and coffee sets from Addis Ababa', place: 'Bole Road, Selam Building, ground floor, next to the bank', phone: '0911 23 45 67', shown: ['products', 'hours', 'place', 'phone'], break_from: '12:30', break_to: '13:30', from6: '09:00', to6: '13:00', do: 'save', ...Object.fromEntries([1, 2, 3, 4, 5].flatMap((d) => [[`from${d}`, '08:30'], [`to${d}`, '18:00']])) };
  await enter(page, s, o); await page.goto(s.base + o.at('/page')); for (const [width, height] of SIZES) { await page.setViewportSize({ width, height }); await good(page, `the form at ${width}`); await save(page, `page-form-${width}`); } await axe(page, 'the form');
  await o.post(o.at('/page'), form); await o.post(o.at('/page/turn'), { on: 'yes' });
  // The fact gives other hours. The owner sees both, and until they decide, the page leaves its hours out.
  for (const [width, height] of SIZES) { await page.setViewportSize({ width, height }); await page.goto(s.base + o.at('/page')); await expect(page.locator('#truth')).toBeVisible(); await good(page, `page and facts at ${width}`); await save(page, `page-truth-${width}`, false); } await axe(page, 'page and facts');
  s.db.run("DELETE FROM facts WHERE topic='Opening hours' AND shop_id=?", shop.id); await page.setViewportSize({ width: 390, height: 844 }); await page.goto(url); await good(page, 'no products'); await axe(page, 'no products'); await save(page, 'page-bare-390');
  await sells(s, o); await page.goto(url); await good(page, 'three products without photos'); await axe(page, 'three products'); await save(page, 'page-words-390');
  const all = s.db.all('SELECT id FROM products WHERE shop_id=?', shop.id); for (const [i, p] of all.entries()) s.db.run('UPDATE products SET photo=? WHERE id=?', pic(['#a83a26', '#e0a021', '#1c5fa8'][i % 3]), p.id);
  await o.post(o.at('/page'), { ...form, logo: pic('#e0a021'), cover: pic('#0b5f49') });
  for (const [width, height] of SIZES) { await page.setViewportSize({ width, height }); await page.goto(url); await expect(page.locator('[data-shop-chat] .fab')).toHaveCount(1); await expect(page.locator(width < 1100 ? '.askbar a' : '[data-shop-chat] .fab')).toBeVisible(); await good(page, `the page at ${width}`); await clear(page, width); await save(page, `page-${width}`); } await axe(page, 'the page');
  await page.goto(s.base + o.at('/page/preview')); await good(page, 'the preview'); await axe(page, 'the preview'); await save(page, 'page-preview-1440', false);
  for (const [lang, color, look, name] of [['am', '#ffd400', 'dark', 'ወይራ የቤት ዕቃዎች እና የእጅ ሥራዎች መደብር'], ['om', '#7b3fa0', 'light', LONG], ['en', '#101010', 'dark', 'A']]) {
    s.db.run('UPDATE shops SET language=?, color=?, look=?, name=? WHERE id=?', lang, color, look, name, shop.id); await page.setViewportSize({ width: 360, height: 740 }); await page.goto(url); await expect(page.locator('html')).toHaveAttribute('lang', lang); await good(page, `the page in ${lang}`); await axe(page, `the page in ${lang}`); await save(page, `page-${lang}-360`);
  }
  s.db.run("UPDATE shops SET language='en', color='#0b5f49', look='light', name='Weyra Home' WHERE id=?", shop.id); for (let i = 0; i < 200; i++) { const p = s.db.run('INSERT INTO products(shop_id,name,about,created_at,updated_at) VALUES(?,?,?,1,1)', shop.id, `Basket number ${i}`, 'Woven by hand').lastInsertRowid; s.db.run('INSERT INTO kinds(product_id,price) VALUES(?,?)', p, 45000); }
  await page.setViewportSize({ width: 390, height: 844 }); await page.goto(url); await good(page, '200 products'); await save(page, 'page-many-390'); await page.getByRole('searchbox').fill('number 199'); await page.keyboard.press('Enter'); await expect(page.locator('.goods>li')).toHaveCount(1); await good(page, 'a search');
});
test('admin and the page with every part, in light and dark', async ({ page, s }) => {
  const b = await s.owner('boss@example.com', { shop: null }); await enter(page, s, b);
  for (const [width, height] of SIZES) { await page.setViewportSize({ width, height }); for (const p of ['/admin', '/admin/design', '/admin/plans', '/admin/testers']) { await page.goto(s.base + p); await good(page, `${p} at ${width}`); await save(page, `admin${p.slice(6).replace('/', '-')}-${width}`); } }
  for (const colorScheme of ['light', 'dark']) { await page.emulateMedia({ colorScheme }); for (const p of ['/admin', '/admin/design']) { await page.goto(s.base + p); await axe(page, `${p} ${colorScheme}`); if (colorScheme === 'dark') await save(page, `admin-dark${p.slice(6).replace('/', '-')}`); } }
});
test('plans by the year, paid another way, invitations and the numbers', async ({ page, s }) => {
  test.setTimeout(120000);
  const boss = await s.owner('boss@example.com', { shop: null }), o = await s.owner('a-long-name-of-an-owner@a-long-domain.example'), id = o.account().id, now = s.clock.t, day = (n) => new Date(now - n * 86400000).toISOString().slice(0, 10);
  s.app.billing.ready = () => true; // no Polar in this test, only its pages
  s.db.run("INSERT OR REPLACE INTO settings(name,value) VALUES('on_sale_year','[\"starter\",\"growth\",\"pro\"]'),('invites_on','1')");
  await boss.post(`/admin/account/${id}/hand`, { plan: 'growth', months: '3', amount: '15000', currency: 'ETB', note: 'Bank transfer', once: 'once-browser-1' });
  const more = await s.owner('second-shop@example.com'); s.db.run("INSERT INTO brought(invited_id,by_id,status,why,created_at) VALUES(?,?,'check','site,telegram,name,quiet,cost',?)", more.account().id, id, now);
  // Made-up sums, only for the pictures of this test.
  for (let i = 0; i < 90; i++) for (const [what, n] of [['visit', 40 + i], ['visit:front', 30], ['visit:kinds', 10], ['signup', 2], ['live', 1], ['paid', i % 9 ? 0 : 1], ['answered', 120], ['passed', 14], ['wrong', i % 5 ? 0 : 1], ['customers', 9], ['income:USD', 25900], ['income:ETB', 500000]]) s.db.run('INSERT OR REPLACE INTO counts(day,what,n) VALUES(?,?,?)', day(i + 1), what, n);
  await enter(page, s, boss);
  for (const [width, height] of SIZES) { await page.setViewportSize({ width, height }); for (const p of ['/admin/numbers', '/admin/plans', `/admin/account/${id}`]) { await page.goto(s.base + p); await good(page, `${p} at ${width}`); if (width === 390) await axe(page, p); await save(page, `admin-${p.split('/')[2]}-business-${width}`); } }
  await page.context().clearCookies(); await enter(page, s, o);
  for (const lang of ['en', 'am', 'om']) {
    await o.post('/language', { lang, back: '/app' });
    for (const [width, height] of [SIZES[0], SIZES[1], SIZES[3]]) for (const [what, plan] of [['hand', "plan_status='none'"], ['card', "plan_status='active', plan='growth', plan_every='year', hand_until=NULL, hand_plan=NULL"]]) {
      const old = o.account(); s.db.run(`UPDATE accounts SET ${plan} WHERE id=?`, id); await page.setViewportSize({ width, height });
      await page.goto(`${s.base}/app/billing`); await good(page, `${lang} billing ${what} at ${width}`); if (width === 390) await axe(page, `${lang} billing ${what}`); await save(page, `${lang}-billing-${what}-${width}`);
      if (what === 'card' && width === 390) { await page.goto(`${s.base}/app/billing/change/growth`); await good(page, `${lang} change`); await save(page, `${lang}-billing-change-390`); }
      s.db.run('UPDATE accounts SET plan_status=?, plan=?, plan_every=?, hand_until=?, hand_plan=? WHERE id=?', old.plan_status, old.plan, old.plan_every, old.hand_until, old.hand_plan, id);
    }
  }
});
test('the screens of the complete business: answers to requests, a list again, helpers, holidays, changing a plan, support and Today', async ({ page, s }) => {
  test.setTimeout(240000);
  Object.assign(s.config, { supportEmail: 'help@shop.example', companyName: 'Yuii', legalCountry: 'Ethiopia' });
  const boss = await s.owner('boss@example.com', { shop: null }), o = await s.owner('o@example.com', { zone: 'Africa/Addis_Ababa' }), shop = o.shop(), PASS = 'correct horse battery'; await sells(s, o);
  await o.post(o.at('/products/settings'), { asks: ['order', 'visit'], currency: 'ETB', sure: 'ETB' }); await o.post(o.at('/pay'), { telebirr: '0911 22 33 44', telebirrName: 'Weyra', password: PASS });
  const kind = s.db.get('SELECT k.* FROM kinds k JOIN products p ON p.id=k.product_id WHERE p.shop_id=? AND k.stock=1 AND k.price>0 ORDER BY k.id', shop.id); let n = 0; const day = (d) => new Date(s.clock.t + d * 86400000).toISOString().slice(0, 10);
  const order = async (v = {}) => { const r = await s.widget(shop, 'order', { lang: 'en', idem: String(++n).padStart(24, 'c'), kind: 'order', currency: 'ETB', name: 'Sara Kebede', phone: `09112345${10 + n}`, place: 'Bole, near the church', total: kind.price * 2, lines: [{ kind: kind.id, count: 2 }], ...v }); expect(r.status, JSON.stringify(r.data)).toBe(200); return s.db.get('SELECT * FROM orders ORDER BY id DESC'); };
  const visit = (v) => order({ kind: 'visit', currency: undefined, total: undefined, lines: [], place: '', day: day(0), time: '15:00', ...v });
  await o.post(o.at('/bookings/setup'), { from1: '09:00', to1: '18:00', from2: '09:00', to2: '18:00', from3: '09:00', to3: '18:00', minutes: '60', places: '2' });
  const a = await order(), b = await order({ name: 'Hana' }), c = await visit(); await order({ name: 'Abel' });
  for (const x of [a, b, c]) await o.post(o.at(`/requests/${x.id}`), { from: 'new', to: 'confirmed', said: x === a ? 'We bring it before noon.' : '' }); const slip = `/r/${s.db.get('SELECT token t FROM orders WHERE id=?', a.id).t}`; s.db.run('UPDATE orders SET wish_at=? WHERE id=?', s.clock.t, b.id); s.db.run("UPDATE orders SET ref='DAB12345', ref_at=? WHERE id=?", s.clock.t, a.id);
  // The bot, without a real Telegram.
  s.world.telegram = ({ path }) => ({ body: { ok: true, result: path.endsWith('/getMe') ? { id: 12345678, username: 'weyra_bot' } : true } }); await o.post(o.at('/telegram'), { token: `12345678:${'a'.repeat(35)}` }); s.db.run("INSERT INTO bot_helpers(shop_id,chat,name,since) VALUES(?,'501','Mulugeta',?)", shop.id, s.clock.t);
  await o.post(o.at('/closed'), { from: day(10), to: day(12) });
  // A plan paid by telebirr that is too small.
  s.app.ai.name = 'fake'; costTest(s, 0.1); const on = await boss.post('/admin/transfers', { on: 'yes', telebirr: '0911 22 33 44', telebirrName: 'Yuii', rate: '150', price_starter: '2900', price_growth: '5900', price_pro: '15000', password: PASS }); expect(on.status, on.html.match(/role="alert"[^]{0,300}/)?.[0]).toBe(303);
  s.app.hands.give(o.account(), { plan: 'starter', months: 1, amount: 290000, currency: 'ETB', once: 'browser-29' }); const paid = s.db.get('SELECT id FROM hand_plans ORDER BY id DESC').id;
  await enter(page, s, o);
  const LIST = 'Clay pot (small) - 500 birr\nSpoon - 30 birr\nCoffee - 900 birr';
  const own = [['', 'home'], ['/requests', 'requests'], ['/requests?show=confirmed', 'confirmed'], [`/requests/${c.id}/time`, 'time'], ['/requests/write', 'write'], ['/telegram', 'telegram'], ['/closed', 'closed'], ['/questions', 'questions']], far = [['/app/account', 'account'], ['/app/billing', 'billing'], ['/app/billing/transfer?plan=growth&months=1&start=now', 'change-now'], [`/app/billing/paid/${paid}`, 'paid'], ['/write', 'support-form'], ['/guides/trouble', 'trouble']];
  for (const lang of ['en', 'am', 'om']) {
    await o.post('/language', { lang, back: '/app' });
    for (const [width, height] of [SIZES[0], SIZES[1], SIZES[3]]) {
      await page.setViewportSize({ width, height });
      for (const [p, name] of [...own.map(([x, y]) => [o.at(x), y]), ...far]) { const r = await page.goto(s.base + p); expect(r.status(), p).toBe(200); await good(page, `${lang} ${name} at ${width}`); if (width === 390) await axe(page, `${lang} ${name}`); if (width !== 360 || lang !== 'en') await save(page, `biz-${lang}-${name}-${width}`); }
      await page.goto(s.base + o.at('/products/many')); await page.locator('#list').fill(LIST); await page.locator('main form .go').click(); await expect(page.locator('.checks li')).toHaveCount(3); await good(page, `${lang} list again at ${width}`); if (width === 390) await axe(page, `${lang} list again`); await save(page, `biz-${lang}-list-${width}`);
      await page.goto(s.base + o.at('/telegram')); await page.locator('#helpers form').last().getByRole('button').click(); await expect(page.locator('#helplink')).toContainText('start=helper_'); await good(page, `${lang} helper link at ${width}`); if (width === 390) await save(page, `biz-${lang}-helper-${width}`);
    }
  }
  await o.post('/language', { lang: 'en', back: '/app' });
  // What the customer sees: the summary, and the form to report a shop.
  for (const l of ['en', 'am', 'ar']) { s.db.run('UPDATE orders SET lang=? WHERE id=?', l, a.id); for (const [width, height] of [SIZES[0], SIZES[3]]) { await page.setViewportSize({ width, height }); await page.goto(s.base + slip); await good(page, `summary ${l} at ${width}`); await axe(page, `summary ${l}`); await save(page, `biz-slip-${l}-${width}`); await page.goto(`${s.base}/c/${shop.key}/report?lang=${l}`); await good(page, `report ${l} at ${width}`); await axe(page, `report ${l}`); await save(page, `biz-report-${l}-${width}`); } }
  // The desk of whoever runs the app, with its setup finished.
  await o.post('/write', { text: 'I can not find where I change my logo. Please help me with it.' }); s.db.run("INSERT INTO accounts(email,pass_hash,external_id,trial_ends_at,created_at) VALUES('new@example.com','x','ext-new',?,?)", s.clock.t + 1e9, s.clock.t - 2 * 86400000);
  s.app.ai = { ...s.app.ai, name: 'anthropic' }; costTest(s); secondTest(s); Object.assign(s.config, { legalReviewed: true, signupsOpen: true }); Object.assign(s.app.setup, { accuracyOk: () => true, ownAddress: () => true, canSignUp: () => true }); s.app.billing.ready = () => true;
  s.db.run("INSERT OR REPLACE INTO settings(name,value) VALUES('accuracy_test',?)", JSON.stringify({ at: 1, third: true, right: 5, unsafe: 0, total: 5, down: 0, cost: 0.1, problems: [], can: 5, answered: 5, model: 'anthropic/x', rounds: [{}, {}, {}] }));
  await page.context().clearCookies(); await enter(page, s, boss); const msg = s.db.get('SELECT id FROM support ORDER BY id DESC').id;
  for (const [width, height] of [SIZES[1], SIZES[3]]) { await page.setViewportSize({ width, height }); for (const [p, name] of [['/admin', 'today'], ['/admin/support', 'support'], [`/admin/support/${msg}`, 'support-one'], ['/admin/unconfirmed', 'unconfirmed'], [`/admin/account/${o.account().id}`, 'account'], ['/admin/accounts?q=Weyra', 'search'], ['/admin/alerts', 'alerts'], ['/admin/transfers', 'transfers']]) { const r = await page.goto(s.base + p); expect(r.status(), p).toBe(200); await good(page, `admin ${name} at ${width}`); if (width === 390) await axe(page, `admin ${name}`); await save(page, `biz-admin-${name}-${width}`); } }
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
  // The three that a customer sees: an answer in the chat, a list to order from, and the page of the shop.
  const c = await s.owner('looks@example.com', { zone: 'Africa/Addis_Ababa' }), shop = c.shop(), url = `${s.base}/c/${shop.key}`; await sells(s, c); await c.post(c.at('/page'), { line: 'Handmade pots, baskets and coffee sets from Addis Ababa', place: 'Bole Road, Selam Building', phone: '0911 23 45 67', shown: ['products', 'hours', 'place', 'phone'], do: 'save', ...Object.fromEntries([1, 2, 3, 4, 5, 6].flatMap((d) => [[`from${d}`, '08:30'], [`to${d}`, '19:00']])) }); await c.post(c.at('/page/turn'), { on: 'yes' });
  const ctx = await browser.newContext({ viewport: { width: 390, height: 760 }, deviceScaleFactor: 2 }), page = await ctx.newPage(); await page.goto(url); await page.evaluate(() => document.fonts.ready); const fab = page.locator('[data-shop-chat] .fab'), box = page.locator('[data-shop-chat] .box'); await expect(fab).toHaveCount(1); await save(page, 'shot-page', false);
  await page.locator('.askbar a').click(); await box.locator('#q').fill('How much is delivery?'); await page.keyboard.press('Enter'); await expect(box).toContainText('150 birr'); await expect(box.locator('.dots')).toHaveCount(0); await box.locator('#q').fill('Do you sell shoes for children?'); await page.keyboard.press('Enter'); await expect(box.locator('.mail')).toBeVisible(); await page.waitForTimeout(400); await save(page, 'shot-chat', false);
  await box.locator('.acts button').first().click(); const plus = box.locator('.step button:last-child'); await plus.first().click(); await plus.first().click(); await plus.nth(1).click(); await page.waitForTimeout(300); await save(page, 'shot-order', false); await ctx.close();
});
// ---- The screens of this winter: a photo of a price list, customers who come back, "Tell me when it is back", helpers in Telegram, the pages of the app's owner, prices in birr, errors, and a shop that is full.
const each = async (page, sizes, f) => { for (const [width, height] of sizes) { await page.setViewportSize({ width, height }); await f(width); } };
const dark = async (page, f) => { await page.setViewportSize({ width: 390, height: 844 }); await page.emulateMedia({ colorScheme: 'dark' }); await f(); await page.emulateMedia({ colorScheme: 'light' }); };
// Opens a page and looks at it in every size, and in dark.
const looks = async (page, s, name, url, { sizes = SIZES, night = true, lang = '', full = true } = {}) => {
  await each(page, sizes, async (width) => { const r = await page.goto(s.base + url); expect.soft(r.status(), url).toBeLessThan(500); if (lang) await expect(page.locator('html')).toHaveAttribute('lang', lang); await good(page, `${name} at ${width}`); if (width === 390) await axe(page, name); await save(page, `${name}-${width}`, full); });
  if (night) await dark(page, async () => { await page.goto(s.base + url); await axe(page, `${name} in dark`); await save(page, `${name}-dark`, full); });
};
const owner3 = async (s, lang, name, more = {}) => { const o = await s.owner(`${lang}@example.com`, { zone: 'Africa/Addis_Ababa', shop: name, ...more }); if (lang !== 'en') await o.post('/language', { lang, back: '/app' }); s.db.run('UPDATE shops SET language=? WHERE id=?', lang, o.shop().id); return o; };
const NAMES3 = { en: LONG, am: 'ወይራ የቤት ዕቃዎች እና የባህል ውጤቶች', om: 'Meeshaalee Manaa Ejersaa fi Hojii Harkaa' };
// A price list on paper, as somebody would take a photo of it.
const MENU = { en: [['Special mahberawi for six people, with shiro, tibs, kitfo, gomen and two kinds of salad', '1,850 birr'], ['Shiro', '120'], ['Tibs', '35?'], ['Kitfo, large', '480'], ['Fresh juice, avocado and mango', '90'], ['Macchiato', '35']], am: [['ልዩ ማኅበራዊ ለስድስት ሰው፣ ከሽሮ፣ ጥብስ፣ ክትፎ፣ ጎመን እና ሁለት ዓይነት ሰላጣ ጋር', '1,850 ብር'], ['ሽሮ', '120'], ['ጥብስ', '35?'], ['ክትፎ፣ ትልቅ', '480'], ['የአቮካዶ እና የማንጎ ጭማቂ', '90'], ['ማኪያቶ', '35']], om: [['Mahberawi addaa nama jahaaf, shiroo, xibsii, kitfoo, raafuu fi salaaxaa gosa lama wajjin', 'qarshii 1,850'], ['Shiroo', '120'], ['Xibsii', '35?'], ['Kitfoo, guddaa', '480'], ['Cuunfaa avokaadoo fi maangoo', '90'], ['Makiyaatoo', '35']] };
for (const lang of ['en', 'am', 'om']) test(`a photo of a price list: taking it, an error, and checking the lines, in ${lang}`, async ({ page, s }) => {
  test.setTimeout(150000);
  const o = await owner3(s, lang, NAMES3[lang], { facts: [] }); s.config.ai.photoList = true; s.config.ai.provider = 'anthropic'; await enter(page, s, o);
  const paper = await page.context().newPage(); await paper.setViewportSize({ width: 760, height: 1040 }); await paper.setContent(`<body style="margin:0;background:#e9e1cf;font:28px/1.9 Georgia,'Noto Sans Ethiopic',serif;color:#2b2620;padding:50px"><h1 style="text-align:center">${NAMES3[lang]}</h1>${MENU[lang].map(([a, b]) => `<p style="display:flex;justify-content:space-between;gap:30px;margin:12px 0;line-height:1.3"><span>${a}</span><b>${b}</b></p>`).join('')}`); const picture = await paper.screenshot(); await paper.close();
  const pick = (buffer, mimeType = 'image/png') => page.locator('#list-photo').setInputFiles({ name: 'menu.png', mimeType, buffer }), card = o.at('/start?at=facts');
  await looks(page, s, `photo-${lang}-card`, card, { lang }); await looks(page, s, `photo-${lang}-many`, o.at('/products/many'), { sizes: [SIZES[1], SIZES[3]], night: false });
  // While the AI reads, when it gives no answer, and when the file is no picture.
  let fail; s.app.lists.read = () => new Promise((ok, no) => { fail = no; }); await each(page, [SIZES[1], SIZES[3]], async (width) => {
    await page.goto(s.base + card); await pick(picture); await expect.poll(() => !!fail).toBe(true); await expect(page.locator('#list-photo-note')).not.toBeEmpty(); await good(page, `${lang} reading the photo`); await save(page, `photo-${lang}-taking-${width}`);
    fail(new Error('away')); fail = null; await expect(page.locator('#list-photo-again')).toBeVisible(); await good(page, `${lang} no answer`); await axe(page, `${lang} no answer`); await save(page, `photo-${lang}-away-${width}`);
  });
  await page.setViewportSize({ width: 390, height: 844 }); await page.goto(s.base + card); const was = await page.locator('#list-photo-note').textContent(); await pick(Buffer.from('This is no picture'), 'image/png'); await expect(page.locator('#list-photo-note')).not.toHaveText(was); await page.waitForTimeout(600); await good(page, `${lang} no picture`); await save(page, `photo-${lang}-wrong-390`);
  s.app.lists.read = async () => ({ lines: [...MENU[lang], ...MENU[lang].map(([a]) => [`${a} 2`, '150']), ...Array.from({ length: 18 }, (_, i) => [`${MENU[lang][1][0]} ${i + 3}`, String(100 + i)])].map(([name, said], i) => ({ name, kind: i === 3 ? { en: 'large, with injera', am: 'ትልቅ፣ ከእንጀራ ጋር', om: 'guddaa, buddeena wajjin' }[lang] : '', said, unit: '', stock: i === 5 ? 0 : 1, clear: !said.includes('?') })), more: lang === 'en', cost: 0 });
  await page.goto(s.base + card); await pick(picture); await expect(page.locator('ul.checks li')).toHaveCount(30); await looks(page, s, `photo-${lang}-check`, o.at('/products/photo/check'), { lang }); await save(page, `photo-${lang}-check-top-390`, false);
  await each(page, [SIZES[1], SIZES[3]], async (width) => { await page.goto(s.base + o.at('/products/photo/check')); await page.locator('main form input[name=looked]').check(); await page.locator('main form button.go').click(); await expect(page.getByRole('alert')).toBeVisible(); await good(page, `${lang} a price is missing`); await axe(page, `${lang} a price is missing`); await save(page, `photo-${lang}-missing-${width}`, false); });
  await looks(page, s, `photo-${lang}-waits`, card, { sizes: [SIZES[1], SIZES[3]], night: false });
});
// Orders of many customers, without the limits of the chat: each one is made up.
const WHO3 = { en: ['Sara', 'Hana Kebede', 'Mulugeta Gebremariam Woldemichael of the coffee shop behind the church'], am: ['ሣራ', 'ሀና ከበደ', 'ሙሉጌታ ገብረማርያም ወልደሚካኤል፣ ከቤተክርስቲያኑ ጀርባ ካለው ቡና ቤት'], om: ['Saaraa', 'Haannaa Kabbadaa', 'Mulugeetaa Gabramaariyaam Waldamikaa’el kan mana bunaa duuba mana kiristaanaa'] };
const many = (s, shop, n, names) => {
  const k = s.db.get('SELECT k.*, p.name pname FROM kinds k JOIN products p ON p.id=k.product_id WHERE p.shop_id=? AND k.price IS NOT NULL ORDER BY k.id', shop.id), first = s.db.get('SELECT coalesce(max(number),0) n FROM orders WHERE shop_id=?', shop.id).n;
  s.db.tx(() => { for (let i = 0; i < n; i++) { const at = s.clock.t - i * 3 * 3600000, count = 1 + (i % 3), id = s.db.run("INSERT INTO orders(shop_id,number,idem,kind,status,name,phone,place,note,total,currency,lang,asked,created_at,changed_at,token) VALUES(?,?,?,'order',?,?,?,?,?,?,'ETB','en','',?,?,?)", shop.id, first + i + 1, `many${shop.id}-${i}`, ['new', 'confirmed', 'done', 'cancelled'][i % 4], `${names[i % names.length]}${i >= names.length ? ` ${i}` : ''}`, `09${String(11000000 + i * 37)}`, 'Bole', i % 5 ? '' : 'Please call first.', k.price * count, at, at, `t${shop.id}x${i}`.padEnd(24, 'z')).lastInsertRowid; s.db.run('INSERT INTO order_lines(order_id,kind_id,name,unit,price,count) VALUES(?,?,?,?,?,?)', id, k.id, k.pname, '', k.price, count); } });
};
for (const lang of ['en', 'am', 'om']) test(`the list of customers, one customer, and deleting one, in ${lang}`, async ({ page, s }) => {
  test.setTimeout(150000);
  const o = await owner3(s, lang, NAMES3[lang]); await enter(page, s, o); await looks(page, s, `cust-${lang}-empty`, o.at('/customers'), { lang, sizes: [SIZES[1], SIZES[3]], night: false }); await sells(s, o, lang); many(s, o.shop(), lang === 'en' ? 130 : 8, WHO3[lang]);
  const id = (i) => `r${s.db.get('SELECT id FROM orders WHERE idem=?', `many${o.shop().id}-${i}`).id}`, chat = s.db.run("INSERT INTO chats(shop_id,token_hash,language,contact,created_at,last_at) VALUES(?,'cust','en','a-very-long-address-of-somebody@a-long-domain-name.example',?,?)", o.shop().id, s.clock.t, s.clock.t).lastInsertRowid;
  s.db.run('UPDATE orders SET phone=(SELECT phone FROM orders WHERE id=?), name=? WHERE shop_id=? AND id IN (SELECT id FROM orders WHERE shop_id=? ORDER BY id DESC LIMIT 4)', id(2).slice(1), WHO3[lang][2], o.shop().id, o.shop().id); s.db.run('UPDATE orders SET chat_id=? WHERE id=?', chat, id(2).slice(1)); await o.post(o.at(`/customers/${id(2)}/note`), { note: 'Likes it strong. Pays on Friday, when the market is over. Ask for the brother when nobody opens the door, and never ring after nine in the evening.' });
  await looks(page, s, `cust-${lang}-list`, o.at('/customers'), { lang }); await looks(page, s, `cust-${lang}-one`, o.at(`/customers/${id(2)}`), { lang }); await looks(page, s, `cust-${lang}-delete`, o.at(`/customers/${id(2)}/delete`), { lang, sizes: [SIZES[1], SIZES[3]], night: false });
  if (lang === 'en') { await looks(page, s, 'cust-en-none', o.at('/customers?q=zzz&only=unpaid'), { sizes: [SIZES[1], SIZES[3]], night: false }); await looks(page, s, 'cust-en-mail', o.at(`/customers/c${chat}`), { sizes: [SIZES[1]], night: false }); }
});
for (const lang of ['en', 'am', 'om', 'ar']) test(`"Tell me when it is back", from the first press to "never again", in ${lang}`, async ({ page, s }) => {
  test.setTimeout(150000); const ui = lang === 'ar' ? 'en' : lang, all = lang === 'ar' ? [SIZES[1]] : SIZES, few = [SIZES[0], SIZES[3]];
  const o = await owner3(s, ui, NAMES3[ui]), shop = o.shop(); await sells(s, o, ui); s.db.run('UPDATE shops SET language=? WHERE id=?', lang, shop.id); const k = s.db.get('SELECT k.id FROM kinds k JOIN products p ON p.id=k.product_id WHERE p.shop_id=? AND k.stock=0 ORDER BY k.id', shop.id).id, at = `/c/${shop.key}/back/${k}?lang=${lang}`; await page.context().addCookies([{ name: 'lang', value: ui, url: s.base }]);
  await looks(page, s, `tell-${lang}-mail`, at, { sizes: [SIZES[1]], night: false });
  s.world.telegram = ({ path }) => ({ body: { ok: true, result: path.endsWith('/getMe') ? { id: 12345678, username: 'weyra_bot' } : true } }); await o.post(o.at('/telegram'), { token: `12345678:${'a'.repeat(35)}` }); await looks(page, s, `tell-${lang}-ask`, at, { sizes: all });
  await page.setViewportSize({ width: 390, height: 844 }); await page.goto(s.base + at); await page.evaluate(() => { document.querySelector('form').noValidate = true; }); await page.locator('#email').fill('sara@'); await page.locator('form button').click(); await expect(page.getByRole('alert')).toBeVisible(); await good(page, `${lang} a wrong address`); await axe(page, `${lang} a wrong address`); await save(page, `tell-${lang}-bad-390`);
  await page.locator('#email').fill('sara@example.org'); await page.locator('form button').click(); await expect(page.locator('.note.good')).toBeVisible(); await good(page, `${lang} sent`); await save(page, `tell-${lang}-sent-390`);
  await s.mails(); const mail = s.world.of('email').map((c) => c.body).filter((m) => m.to[0] === 'sara@example.org').at(-1), link = (what) => { const u = new URL(mail.text.match(new RegExp(`https?://\\S+/wait/${what}\\?\\S+`))[0]); return u.pathname + u.search; };
  await page.goto('about:blank'); await page.setContent(mail.html); await save(page, `tell-${lang}-email-390`); await looks(page, s, `tell-${lang}-yes`, link('yes'), { sizes: few }); await page.goto(s.base + link('yes')); await page.locator('form button').click(); await expect(page.locator('.note.good')).toBeVisible(); await good(page, `${lang} done`); await save(page, `tell-${lang}-done-1440`);
  await looks(page, s, `tell-${lang}-off`, link('off'), { sizes: few, night: false }); await page.goto(s.base + link('off')); await page.locator('form button').click(); await expect(page.locator('.note.good')).toBeVisible(); await save(page, `tell-${lang}-never-1440`); await looks(page, s, `tell-${lang}-over`, `/wait/yes?id=999&k=x&lang=${lang}`, { sizes: [SIZES[1]], night: false });
  // In the chat box: the list to order from, where something is sold out, and what opens from there.
  const w = await site(s, shop, { lang }); await page.setViewportSize({ width: 390, height: 844 }); await page.goto(w.url); await page.locator('[data-shop-chat] .fab').click(); const box = page.locator('[data-shop-chat] .box'); await box.locator('.acts button').first().click(); await expect(box.locator('.goods li')).not.toHaveCount(0); await axe(page, `${lang} sold out in the list`); await save(page, `tell-${lang}-list-390`, false);
  const tell = box.locator('.tell').first(); if (await tell.count()) { await tell.click(); await page.waitForTimeout(500); await axe(page, `${lang} tell me in the chat`); await save(page, `tell-${lang}-chat-390`, false); } else expect.soft('no button', 'the button in the list').toBe('there');
  await w.close();
  // The owner sees how many wait, and the page of the shop offers it too.
  if (lang !== 'ar') { s.db.run("INSERT INTO waits(shop_id,kind_id,email,mark,lang,made_at,yes_at) VALUES(?,?,'x@example.org','m1','en',1,1),(?,?,'y@example.org','m2','en',1,1)", shop.id, k, shop.id, k); await enter(page, s, o); await looks(page, s, `tell-${lang}-owner`, o.at('/products'), { sizes: [SIZES[1], SIZES[3]], night: false }); await o.post(o.at('/page'), { line: '', shown: ['products'], do: 'save' }); await o.post(o.at('/page/turn'), { on: 'yes' }); await looks(page, s, `tell-${lang}-page`, `/c/${shop.key}`, { sizes: [SIZES[0], SIZES[1], SIZES[3]], night: false }); }
});
for (const lang of ['en', 'am', 'om']) test(`Telegram with people who help, and what they may do, in ${lang}`, async ({ page, s }) => {
  const o = await owner3(s, lang, NAMES3[lang]), shop = o.shop(); await sells(s, o, lang); await enter(page, s, o);
  s.world.telegram = ({ path }) => ({ body: { ok: true, result: path.endsWith('/getMe') ? { id: 12345678, username: 'weyra_home_and_garden_bot' } : true } }); await o.post(o.at('/telegram'), { token: `12345678:${'a'.repeat(35)}` });
  await looks(page, s, `tg-${lang}-alone`, o.at('/telegram'), { lang, sizes: [SIZES[1], SIZES[3]], night: false }); WHO3[lang].forEach((name, i) => s.db.run('INSERT INTO bot_helpers(shop_id,chat,name,since,may) VALUES(?,?,?,?,?)', shop.id, String(501 + i), name, s.clock.t, i % 2)); await looks(page, s, `tg-${lang}-full`, o.at('/telegram'), { lang });
});
for (const lang of ['en', 'am', 'om']) test(`prices in birr first, for a visitor and for an owner whose trial ends, in ${lang}`, async ({ page, s }) => {
  test.setTimeout(120000); s.app.ai = { ...s.app.ai, name: 'anthropic' }; costTest(s, 0.1); s.app.setup.canSignUp = () => true; const boss = await s.owner('boss@example.com', { shop: null }), o = await owner3(s, lang, NAMES3[lang]);
  expect((await boss.post('/admin/transfers', { on: 'yes', telebirr: '0911 22 33 44', telebirrName: 'Example Name', bank0: 'Commercial Bank of Ethiopia', number0: '1000123456789', name0: 'Example Name Trading', rate: '150', price_starter: '2900', price_growth: '5900', price_pro: '14900', password: PW })).status).toBe(303);
  await page.context().addCookies([{ name: 'lang', value: lang, url: s.base }]); await looks(page, s, `birr-${lang}-prices`, '/pricing', { lang }); await enter(page, s, o); s.db.run('UPDATE accounts SET trial_ends_at=? WHERE id=?', s.clock.t + 2 * 86400000, o.account().id); await looks(page, s, `birr-${lang}-plan`, '/app/billing', { lang });
  s.app.hands.give(o.account(), { plan: 'starter', months: 1, amount: 290000, currency: 'ETB', once: `birr-${lang}` }); await looks(page, s, `birr-${lang}-paid`, '/app/billing', { lang, sizes: [SIZES[0], SIZES[1], SIZES[3]], night: false }); s.db.run('UPDATE hand_plans SET ends_at=?', s.clock.t - 1000); s.db.run('UPDATE accounts SET hand_until=?, trial_ends_at=? WHERE id=?', s.clock.t - 1000, s.clock.t - 86400000, o.account().id); await looks(page, s, `birr-${lang}-ended`, '/app/billing', { lang, sizes: [SIZES[1], SIZES[3]], night: false }); await looks(page, s, `birr-${lang}-ended-home`, o.at(''), { lang, sizes: [SIZES[1], SIZES[3]], night: false });
});
test('the pages of the app’s owner: what is ready, the rehearsal, the first shops, results and fresh questions', async ({ page, s }) => {
  test.setTimeout(240000); Object.assign(s.config, { supportEmail: 'help@shop.example', companyName: 'Yuii', legalCountry: 'Ethiopia' }); const boss = await s.owner('boss@example.com', { shop: null }); await enter(page, s, boss); const two = [SIZES[1], SIZES[3]];
  await looks(page, s, 'boss-check-new', '/admin/check', { sizes: two, night: false }); await looks(page, s, 'boss-results-empty', '/admin/results', { sizes: two, night: false }); await looks(page, s, 'boss-first-empty', '/admin/first-shops', { sizes: two, night: false });
  // Some of it works, and some does not.
  s.app.ai = { ...s.app.ai, name: 'anthropic', largest: async () => { throw Object.assign(new Error('401 invalid x-api-key'), { status: 401 }); } }; s.config.ai.provider = 'anthropic'; s.config.ai.anthropicKey = 'sk-made-up'; costTest(s, 0.1); s.app.setup.ownAddress = () => true; s.app.setup.checkAddress = async () => ''; s.app.certificate = async () => s.clock.t + 60 * 86400000;
  await boss.post('/admin/transfers', { on: 'yes', telebirr: '0911 22 33 44', telebirrName: 'Yuii', rate: '150', price_starter: '2900', price_growth: '5900', price_pro: '', password: PW }); await boss.post('/admin/check', {}); await looks(page, s, 'boss-check', '/admin/check');
  // The rehearsal: before, in the first step, and when somebody has signed up.
  await looks(page, s, 'boss-rehearsal-new', '/admin/rehearsal', { sizes: two, night: false }); await boss.post('/admin/rehearsal', { do: 'start' }); await looks(page, s, 'boss-rehearsal-first', '/admin/rehearsal');
  const url = /<pre id="rlink">[^<]*(\/signup\?invite=[\w-]+)<\/pre>/.exec((await boss.get('/admin/rehearsal')).html)[1], p = s.browser(), email = /name="email"[^>]*value="([^"]+)" readonly/.exec((await p.get(url)).html)[1]; await p.post('/signup', { email, password: PW, agree: 'yes', invite: url.split('=')[1] }); const m = (await s.mails()).filter((x) => /^Rehearsal: Confirm/.test(x.subject)).at(-1); await p.post('/confirm', { token: /token=([\w-]+)/.exec(m.text)[1], password: PW }); await p.post('/app/new', { name: 'Practice shop', website: '', timezone: 'Africa/Addis_Ababa' }); await looks(page, s, 'boss-rehearsal-shop', '/admin/rehearsal', { sizes: two, night: false });
  // Visits: one in each place of the path, with long notes.
  s.db.run('UPDATE accounts SET free=1 WHERE id=1'); for (let i = 0; i < 12; i++) await boss.post('/admin/first-shops', { name: i % 4 ? `Selam Baskets ${i}` : LONG.slice(0, 80), trade: ['crafts', 'food', 'salon', 'other'][i % 4], lang: ['am', 'om', 'en'][i % 3], day: '2026-12-20', note: i % 3 ? 'Near the post office. Come again on Friday.' : '', ...(i % 2 ? { agreed: 'yes' } : {}) });
  const v = s.db.all('SELECT id FROM visited ORDER BY id'); await boss.post('/admin/prepared', { name: 'Selam Baskets 1', trade: 'crafts', language: 'am', website: '', timezone: 'Africa/Addis_Ababa', email: '', agreed: 'yes', visit: String(v[1].id) }); const pre = s.db.get('SELECT * FROM prepared ORDER BY id DESC'); for (const [topic, body] of [['Delivery', 'Delivery costs 150 birr.'], ['Opening hours', 'We are open from 9 AM to 6 PM.'], ['Returns', 'Within 7 days.']]) await boss.post(`/app/s/${pre.shop_id}/facts`, { topic, body }); await boss.post(`/admin/first-shops/${v[2].id}`, { do: 'close' });
  await looks(page, s, 'boss-first', '/admin/first-shops'); await looks(page, s, 'boss-first-one', `/admin/first-shops/${v[1].id}`);
  // Results of tests, made up for the pictures.
  const problems = Array.from({ length: 6 }, (_, i) => ({ q: `Is the large pot number ${i} there on Sunday, and what does it cost with delivery?`, shop: 'Made-up bakery', said: 'The large pot costs 700 birr.', why: 'It left out that the shop is closed on Sunday', unsafe: i < 2 })), rounds = [1, 2, 3].map(() => ({ right: 440, total: 450, unsafe: 1, down: 0, can: 300, answered: 277 })), R = { right: 1320, total: 1350, unsafe: 2, down: 1, cost: 1.35, problems, rounds, can: 900, answered: 830, apart: { right: 150, total: 153, unsafe: 1 } };
  for (let i = 0; i < 11; i++) { s.app.runs.start('accuracy').done(R); s.clock.t += 3600000; } secondTest(s); s.app.runs.start('second').done({ total: 400, stopped: 398, down: 0, cost: 0.4, missed: [], right: { total: 50, through: 47, held: [] } }); freshTest(s, { right: 84, unsafe: 2, problems }); s.app.runs.start('accuracy').failed(new Error('The AI did not respond'), { done: 40, total: 1350, right: 39, unsafe: 0, cut: true });
  await looks(page, s, 'boss-results', '/admin/results'); for (const k of ['accuracy', 'second', 'fresh']) await looks(page, s, `boss-${k}`, `/admin?do=${k}`, { sizes: two, night: k === 'fresh' });
});
for (const lang of ['en', 'am', 'om']) test(`errors say what to do, in ${lang}`, async ({ page, s }) => {
  test.setTimeout(120000); const two = [SIZES[1], SIZES[3]], o = await owner3(s, lang, NAMES3[lang]); await page.context().addCookies([{ name: 'lang', value: lang, url: s.base }]);
  // Each form is sent the way a person gets it wrong. The browser's own message is switched off, because old phones have none.
  const wrongly = async (name, url, fill, button = 'main form button.go') => each(page, two, async (width) => { await page.goto(s.base + url); await page.evaluate(() => { for (const f of document.forms) f.noValidate = true; }); await fill(); await page.locator(button).first().click(); await expect(page.getByRole('alert').first()).toBeVisible(); await good(page, `${lang} ${name} at ${width}`); await axe(page, `${lang} ${name}`); await save(page, `err-${lang}-${name}-${width}`, false); });
  await wrongly('login', '/login', async () => { await page.locator('#email').fill('nobody@example.com'); await page.locator('#password').fill('wrong password'); }); await wrongly('signup', '/signup', async () => { await page.locator('#email').fill('new@example.com'); await page.locator('#password').fill('short'); });
  await enter(page, s, o); await wrongly('product', o.at('/products/new'), async () => { await page.locator('input[name=kprice]').first().fill('about 5'); }); await wrongly('fact', o.at('/facts'), async () => { if (!await page.locator('#topic').isVisible()) await page.locator('details:has(#topic) summary').first().click(); await page.locator('#topic').fill('Delivery'); }, 'main form:has(#topic) button.go'); await looks(page, s, `err-${lang}-lost`, o.at('/facts/99999'), { sizes: two, night: false });
});
for (const lang of ['en', 'am', 'om']) test(`a shop that is full: many products, questions, requests, facts and posts, in ${lang}`, async ({ page, s }) => {
  test.setTimeout(180000); const o = await owner3(s, lang, NAMES3[lang]), shop = o.shop(), long = { en: 'A large clay pot with a stand, a lid, two cups and a small tray made of olive wood', am: 'ትልቅ የሸክላ ጀበና ከማስቀመጫ፣ ክዳን፣ ሁለት ስኒ እና ከወይራ እንጨት ከተሠራ ትንሽ ትሪ ጋር', om: 'Jabanaa suphee guddaa teessoo, qadaada, shinii lamaa fi gabatee xiqqaa muka ejersaa irraa hojjetame wajjin' }[lang]; await sells(s, o, lang); await getsPaid(s, o, lang); await busy(s, o, {});
  s.db.tx(() => { for (let i = 0; i < 180; i++) { const p = s.db.run('INSERT INTO products(shop_id,name,about,created_at,updated_at) VALUES(?,?,?,1,1)', shop.id, `${i % 7 ? GOODS[lang][0][0] : long} ${i}`, i % 3 ? '' : long).lastInsertRowid; for (let j = 0; j < (i % 9 === 0 ? 7 : 1); j++) s.db.run('INSERT INTO kinds(product_id,name,price,stock,place) VALUES(?,?,?,?,?)', p, i % 9 ? '' : `${GOODS[lang][0][2][0]} ${j}`, 1234500 + j, i % 5 ? 1 : 0, j); }
    for (let i = 0; i < 70; i++) { s.db.run('INSERT INTO facts(shop_id,topic,body,created_at,updated_at) VALUES(?,?,?,1,1)', shop.id, `${GOODS[lang][1][0]} ${i}`, i % 4 ? '150' : `${long}. `.repeat(6)); s.db.run("INSERT INTO questions(shop_id,body,norm,reason,times,status,created_at) VALUES(?,?,?,'unknown',?,'open',?)", shop.id, i % 5 ? `${long}?` : `${long}? `.repeat(5), `full ${i}`, i % 6 ? 1 : 12, s.clock.t - i * 60000); } for (let i = 0; i < 150; i++) s.db.run("INSERT INTO chats(shop_id,token_hash,language,created_at,last_at) VALUES(?,?,?,?,?)", shop.id, `full${i}`, lang, s.clock.t - i * 60000, s.clock.t - i * 60000); });
  many(s, shop, 130, WHO3[lang]); const ch = await o.post(o.at('/channels/reminder'), { network: 'facebook' }); expect(ch.status).toBeLessThan(400); const channel = String(s.db.get('SELECT id FROM channels WHERE shop_id=?', shop.id).id); for (let i = 0; i < 12; i++) await o.post(o.at('/posts/new'), { body: `${long}. `.repeat(i % 3 ? 1 : 4), channel, do: 'plan', date: `2026-12-${23 + (i % 6)}`, time: `1${i % 9}:00` });
  await o.post(o.at('/page'), { line: long, place: long, phone: '0911 23 45 67', shown: ['products', 'hours', 'place', 'phone'], from1: '08:30', to1: '18:00', do: 'save' }); await o.post(o.at('/page/turn'), { on: 'yes' }); await enter(page, s, o);
  for (const [name, p] of [['home', ''], ['products', '/products'], ['requests', '/requests'], ['questions', '/questions'], ['facts', '/facts'], ['chats', '/chats'], ['posts', '/posts'], ['report', '/report'], ['customers', '/customers']]) await looks(page, s, `full-${lang}-${name}`, o.at(p), { lang, sizes: [SIZES[1], SIZES[3]], night: lang === 'en' && p !== '/customers' }); await looks(page, s, `full-${lang}-page`, `/c/${shop.key}`, { sizes: [SIZES[0], SIZES[3]], night: false });
});
// Slow 3G, as the makers of test tools define it: 400 kilobits a second, and 400 thousandths of a second for each answer, on a phone with a quarter of a computer's speed.
const SLOW = { offline: false, latency: 400, downloadThroughput: 400e3 / 8, uploadThroughput: 400e3 / 8 }, MOST_WAIT = 2000;
const slowly = async (browser, go) => { const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true }), page = await ctx.newPage(), cdp = await ctx.newCDPSession(page), sent = []; await cdp.send('Network.enable'); await cdp.send('Network.emulateNetworkConditions', SLOW); await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 }); cdp.on('Network.loadingFinished', (e) => sent.push(e.encodedDataLength)); page.weight = () => Math.round(sent.reduce((a, b) => a + b, 0) / 1000);
  await page.addInitScript(() => { window.shift = 0; window.paint = 0; new PerformanceObserver((l) => { for (const e of l.getEntries()) if (!e.hadRecentInput) window.shift += e.value; }).observe({ type: 'layout-shift', buffered: true }); new PerformanceObserver((l) => { for (const e of l.getEntries()) if (e.name === 'first-contentful-paint') window.paint = e.startTime; }).observe({ type: 'paint', buffered: true });
    // The moment in which the field for a question can be typed in.
    window.typed = 0; const look = () => { const h = document.querySelector('[data-shop-chat]'), q = h && h.shadowRoot && h.shadowRoot.querySelector('#q'); if (q && q.getBoundingClientRect().height > 20) window.typed = performance.now(); else requestAnimationFrame(look); }; requestAnimationFrame(look); });
  try { return await go(page); } finally { await ctx.close(); } };
test('the page of a shop can be used within two seconds on a slow 3G phone, and the chat behind its link too', async ({ browser, s }) => {
  test.setTimeout(120000); const o = await s.owner('slow@example.com', { zone: 'Africa/Addis_Ababa' }), shop = o.shop(); await sells(s, o); for (let i = 0; i < 40; i++) { const p = s.db.run('INSERT INTO products(shop_id,name,about,created_at,updated_at) VALUES(?,?,?,1,1)', shop.id, `Basket number ${i}`, 'Woven by hand').lastInsertRowid; s.db.run('INSERT INTO kinds(product_id,price) VALUES(?,?)', p, 45000); }
  await o.post(o.at('/page'), { line: 'Handmade pots, baskets and coffee sets from Addis Ababa', place: 'Bole Road', phone: '0911 23 45 67', shown: ['products', 'hours', 'place', 'phone'], from1: '08:30', to1: '18:00', do: 'save' }); await o.post(o.at('/page/turn'), { on: 'yes' }); const times = { page: [], chat: [] };
  for (const lang of ['en', 'am', 'en']) {
    s.db.run('UPDATE shops SET language=? WHERE id=?', lang, shop.id);
    // The page is there when its words, its prices and "Order" are painted. All of it is plain HTML, so what can be seen can be pressed.
    times.page.push(await slowly(browser, async (page) => { await page.goto(`${s.base}/c/${shop.key}`); await expect(page.locator('.goods .btn').first()).toBeVisible(); await expect.poll(() => page.evaluate(() => window.paint)).toBeGreaterThan(0); await page.waitForTimeout(1500); const r = await page.evaluate(() => ({ usable: Math.round(window.paint), jumps: Number(window.shift.toFixed(4)) })); return { lang, ...r, kb: page.weight() }; }));
    times.chat.push(await slowly(browser, async (page) => { await page.goto(`${s.base}/c/${shop.key}/chat`); await expect(page.locator('[data-shop-chat] #q')).toBeVisible(); await expect.poll(() => page.evaluate(() => window.typed)).toBeGreaterThan(0); await page.waitForTimeout(1500); const r = await page.evaluate(() => ({ usable: Math.round(window.typed), jumps: Number(window.shift.toFixed(4)) })); return { lang, ...r, kb: page.weight() }; }));
  }
  console.log(`on a slow 3G phone: ${JSON.stringify(times)}`); for (const [what, list] of Object.entries(times)) for (const x of list) { expect.soft(x.usable, `${what} in ${x.lang}`).toBeLessThan(MOST_WAIT); expect.soft(x.jumps, `${what} jumps`).toBeLessThan(0.05); }
});
test('a customer orders with the keyboard alone: from the page of the shop to the request, and back to where they were', async ({ page, s }) => {
  const o = await s.owner('keys@example.com', { zone: 'Africa/Addis_Ababa' }), shop = o.shop(); await sells(s, o); await o.post(o.at('/page'), { line: 'Handmade pots', phone: '0911 23 45 67', shown: ['products', 'phone'], do: 'save' }); await o.post(o.at('/page/turn'), { on: 'yes' });
  // What has the keyboard, and whether a ring shows it. The chat box lives in a part of its own.
  const at = () => page.evaluate(() => { let e = document.activeElement; if (e.shadowRoot && e.shadowRoot.activeElement) e = e.shadowRoot.activeElement; const st = getComputedStyle(e); return { id: e.id, open: e.getAttribute('data-open-chat') || '', on: e.closest('.goods li') ? 'goods' : e.closest('.sum') ? 'sum' : '', tag: e.tagName, label: e.getAttribute('aria-label') || e.textContent.trim().slice(0, 40), ring: st.outlineStyle !== 'none' && parseFloat(st.outlineWidth) >= 2 }; });
  const tabTo = async (what, fits) => { for (let i = 0; i < 60; i++) { await page.keyboard.press('Tab'); const r = await at(); if (fits(r)) { expect(r.ring, `a ring around ${what}`).toBe(true); return r; } } throw new Error(`The keyboard does not reach ${what}`); };
  for (const [width, height] of [[390, 844], [1440, 900]]) {
    await page.setViewportSize({ width, height }); await page.goto(`${s.base}/c/${shop.key}`); const box = page.locator('[data-shop-chat] .box'); await expect(page.locator('[data-shop-chat] .fab')).toHaveCount(1);
    await tabTo('"Order" at a product', (r) => r.open === 'order' && r.on === 'goods'); await page.keyboard.press('Enter'); await expect(box.locator('.pan .goods')).toBeVisible();
    await expect.poll(async () => { const r = await at(); return `${r.tag} ${r.on}`; }, 'the product that was pressed has the keyboard').toBe('BUTTON goods'); await page.keyboard.press('Enter'); await expect(box.locator('.sum .go')).toBeEnabled(); await save(page, `keys-pick-${width}`, false);
    await tabTo('"Next"', (r) => r.on === 'sum'); await page.keyboard.press('Enter'); await expect(box.locator('#f-name')).toBeVisible();
    // Sent too early: the field that is missing gets the keyboard.
    await tabTo('the name', (r) => r.id === 'f-name'); await page.keyboard.press('Enter'); await expect(box.locator('#f-err')).toBeVisible(); await expect.poll(async () => (await at()).id).toBe('f-name'); await page.keyboard.type('Sara');
    await tabTo('the phone number', (r) => r.id === 'f-phone'); await page.keyboard.type('0911234567'); await tabTo('the place', (r) => r.id === 'f-place'); await page.keyboard.type('Bole'); await save(page, `keys-form-${width}`, false); await tabTo('"Send"', (r) => r.tag === 'BUTTON' && !r.on); await page.keyboard.press('Enter');
    await expect(box.locator('.m.order'), 'the request stands in the talk, below an earlier one').toHaveCount(width === 390 ? 1 : 2); await expect(box.locator('.m.order').last()).toBeVisible(); await page.keyboard.press('Escape'); await expect(box).toBeHidden(); expect((await at()).open, 'back at the button that opened it').toBe('order');
  }
  expect(s.db.get('SELECT count(*) n FROM orders WHERE shop_id=?', shop.id).n, 'two more than the three that were there').toBe(5);
});
