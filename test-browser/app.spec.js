import http from 'node:http';
import fs from 'node:fs';
import AxeBuilder from '@axe-core/playwright';
import { expect, test as base } from '@playwright/test';
import { costTest, startApp } from '../test/helpers.js';
import { fakeS3 } from '../test/fake-s3.js';
import { codeAt } from '../src/totp.js';

// Each test gets its own copy of the app, and fails if a page shows a script error.
const test = base.extend({
  s: async ({}, use) => { const s = await startApp(); await use(s); await s.stop(); },
  page: async ({ page }, use) => {
    const errors = [];
    page.tool = 0;
    page.on('pageerror', (e) => errors.push(String(e)));
    page.on('console', (m) => {       if (m.type() !== 'error' || /Failed to load resource/.test(m.text())) return;
      // In Safari, taking a picture adds a style tag to the page, and our security policy refuses it. Only that message, and only while a picture is taken, is left out.
      if (page.tool && /Refused to apply a stylesheet/.test(m.text())) return;
      errors.push(m.text());
    });
    await use(page);
    expect(errors, 'no script errors').toEqual([]);
  },
});
const PW = 'correct horse battery';
const withTool = async (page, fn) => { page.tool++; try { return await fn(); } finally { await page.waitForTimeout(150); page.tool--; } };
const shot = (page, name) => withTool(page, async () => {
  fs.mkdirSync('screenshots', { recursive: true });
  await page.screenshot({ path: `screenshots/${test.info().project.name}-${name}.png`, fullPage: true });
});
const fits = async (page, name) => {
  const wide = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  expect(wide, `${name} fits the screen`).toBeLessThanOrEqual(0);
};
const accessible = async (page, name) => {
  // A button that is still changing its color is looked at when it has settled.
  await page.evaluate(() => Promise.race([new Promise((r) => { setTimeout(r, 1000); }), Promise.all(document.getAnimations().map((a) => a.finished.catch(() => {})))]));
  const r = await withTool(page, () => new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze());
  expect(r.violations.map((v) => `${name}: ${v.id}: ${v.nodes.map((n) => `${n.target.join(' ')} ${JSON.stringify(n.any[0]?.data || '').slice(0, 200)}`).join(' | ')}`)).toEqual([]);
};
const signIn = async (page, s, o) => {
  await page.goto(s.base + '/login');
  await page.getByLabel('Email address').fill(o.email);
  await page.getByLabel('Password').fill(PW);
  await page.getByRole('button', { name: 'Sign in' }).click();
  await page.waitForURL(/\/app\//);
};
// A shop's own website, on another address than the app.
async function shopSite(s, shop, { csp = '', attrs = '' } = {}) {
  const server = http.createServer((q, r) => {
    r.writeHead(200, { 'content-type': 'text/html', ...(csp ? { 'content-security-policy': csp } : {}) });
    r.end(`<!doctype html><html lang="en"><head><title>Shop</title><meta name="viewport" content="width=device-width,initial-scale=1"></head><body><h1>My shop</h1><p>${'Pots and baskets. '.repeat(300)}</p><script src="${s.base}/widget.js" data-shop="${shop.key}" ${attrs} async></script></body></html>`);
  });
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  return { url: `http://localhost:${server.address().port}/`, close: () => new Promise((r) => { server.closeAllConnections(); server.close(r); }) };
}

test('a new owner signs up, and has a chat to share a few presses later', async ({ page, s, browser }) => {
  await page.goto(s.base + '/');
  await page.getByRole('link', { name: 'Start free' }).first().click();
  await page.getByLabel('Your email address').fill('new@example.com');
  await page.getByLabel('Choose a password').fill(PW);
  await page.getByRole('checkbox').check();
  await page.getByRole('button', { name: 'Create my account' }).click();
  await expect(page.getByRole('heading', { name: 'Check your email' })).toBeVisible();
  const link = (await s.mails()).at(-1).text.match(/http\S+confirm\S+/)[0];
  await page.goto(link);
  // This browser chose the password a minute ago, so it is not asked again. Any other one is asked.
  await expect(page.getByLabel('The password you chose')).toHaveCount(0); const stranger = await browser.newContext(), there = await stranger.newPage(); await there.goto(link); await expect(there.getByLabel('The password you chose')).toBeVisible(); await stranger.close();
  await page.getByRole('button', { name: 'Confirm and sign in' }).click();
  await page.getByLabel('Shop name').fill('Sunny Pots');
  // From here on, each press on something that leads on is counted.
  let presses = 0; const press = async (what) => { presses++; await what.click(); }, button = (name) => page.getByRole('button', { name, exact: true });
  await page.getByLabel('What kind of shop is it?').selectOption('crafts');
  await expect(page.getByLabel('Website')).toBeHidden(); await page.getByText('Language, website and time zone').click(); await page.getByLabel('Website').fill('sunny.example');
  await press(button('Continue'));
  await expect(page.getByRole('heading', { name: 'What should the chat know?' })).toBeVisible(); await expect(page.getByText('Step 2 of 4')).toBeVisible();
  s.app.readSite = async () => [{ path: '/', text: 'Opening hours: We are open Monday to Friday, 9 AM to 5 PM.\nOur pots: Every pot is made by hand from clay.' }, { path: '/delivery', text: 'Delivery: Delivery costs $5 and takes 2 days.' }];
  await press(button('Read my website'));
  await expect(page.getByRole('heading', { name: 'Check these 3 facts' })).toBeVisible(); await expect(page.getByText('From the page /delivery')).toBeVisible();
  // The phone goes away in the middle, and the owner goes on at a computer.
  const later = await browser.newContext({ storageState: await page.context().storageState() }), other = await later.newPage();
  await other.goto(page.url().replace(/\/facts.*/, '')); await other.getByRole('link', { name: 'Go on where you stopped' }).click(); await other.getByRole('link', { name: 'Go on checking it' }).click(); await expect(other.getByRole('heading', { name: 'Check these 3 facts' })).toBeVisible(); await later.close();
  await page.locator('#b1').fill('Every pot is made by hand from red clay.'); await press(button('Save the ticked facts'));
  await expect(page.getByRole('heading', { name: 'Ask it something' })).toBeVisible();
  await page.getByLabel('Question').fill('How much is delivery?'); await press(button('Ask'));
  await expect(page.locator('.talk')).toContainText('$5'); await expect(page.getByRole('heading', { name: 'It used' })).toBeVisible();
  await press(button('Go on'));
  await expect(page.getByRole('heading', { name: 'Show it to your customers' })).toBeVisible(); await expect(page.locator('#link')).toContainText('/c/'); const link2 = await page.locator('#link').textContent();
  await press(button('Finish'));
  await expect(page.getByText('Your chat is ready.')).toBeVisible(); expect(presses, 'presses from the name to a chat to share').toBeLessThanOrEqual(7);
  // What was shared works for a customer who is not signed in.
  const guest = await browser.newContext(), chat = await guest.newPage(); await chat.goto(link2.trim()); await expect(chat.locator('#solo-chat')).toBeVisible(); await guest.close();
  expect(s.db.get('SELECT body FROM facts WHERE topic=?', 'Our pots').body).toBe('Every pot is made by hand from red clay.');
});

test('a photo of a price list: one choice, and each line stands beside it', async ({ page, s }) => {
  const o = await s.owner('o@example.com', { facts: [] }); s.config.ai.photoList = true; s.config.ai.provider = 'anthropic'; let got;
  // What a real AI would say is written here. The picture is a real one, and the browser makes it smaller by itself.
  s.app.lists.read = async (photo) => { got = photo; return { lines: [['Shiro', '120 birr', true], ['Tibs', '35?', false], ...Array.from({ length: 12 }, (_, i) => [`Dish number ${i + 1}`, String(100 + i), true])].map(([name, said, clear]) => ({ name, kind: '', said, unit: '', stock: 1, clear })), more: false, cost: 0 }; };
  await signIn(page, s, o); await page.goto(s.base + o.at('/start?at=facts')); await accessible(page, 'the photo card'); await fits(page, 'the photo card'); await shot(page, 'photo-card');
  const picture = await withTool(page, () => page.screenshot()); await page.locator('#list-photo').setInputFiles({ name: 'menu.png', mimeType: 'image/png', buffer: picture });
  await expect(page.getByRole('heading', { name: 'Check these 14 products' })).toBeVisible(); expect(got.type).toBe('image/jpeg'); const photo = page.getByRole('link', { name: 'Your photo' });
  await expect.poll(() => photo.locator('img').evaluate((i) => i.naturalWidth)).toBeGreaterThan(100); await accessible(page, 'the list beside the photo'); await fits(page, 'the list beside the photo'); await shot(page, 'photo-list');
  await page.locator('#n13').scrollIntoViewIfNeeded(); await expect(photo).toBeInViewport(); await expect(page.locator('#p1')).toHaveValue('');
  await page.getByLabel('I held each line against the photo').check(); await page.getByRole('button', { name: 'Save these products' }).click(); await expect(page.getByRole('alert')).toContainText('“Tibs” has no price');
  await page.locator('#p1').fill('350'); await page.getByLabel('I held each line against the photo').check(); await page.getByRole('button', { name: 'Save these products' }).click(); await expect(page.getByRole('heading', { name: 'Ask it something' })).toBeVisible();
  await page.getByRole('button', { name: /^What does .+ cost\?$/ }).click(); await expect(page.locator('.talk')).toContainText('birr'); expect(s.db.get('SELECT count(*) n FROM photo_lists').n).toBe(0);
});

test('a customer uses the chat box on a shop’s website', async ({ page, s }) => {
  const o = await s.owner(), site = await shopSite(s, o.shop());
  await page.goto(site.url);
  await page.getByRole('button', { name: 'Ask a question' }).click();
  const box = page.getByRole('dialog', { name: 'Weyra Home' });
  await expect(box.getByRole('textbox')).toBeFocused();
  await box.getByRole('textbox').fill('How much is delivery?');
  await page.keyboard.press('Enter');
  await expect(box).toContainText('150 birr');
  await expect(box.getByRole('button', { name: 'Yes', exact: true })).toBeVisible();
  await shot(page, 'chat-box');
  await box.getByRole('textbox').fill('Do you wrap gifts?');
  await box.getByRole('button', { name: 'Send' }).click();
  await box.getByLabel('Want the reply by email?').fill('me@example.com');
  await box.getByRole('button', { name: 'Save' }).click();
  await expect(box).toContainText('can now email you');
  const inside = await box.evaluate((e) => { const r = e.getBoundingClientRect(); return r.left >= 0 && r.top >= 0 && r.right <= innerWidth + 1 && r.bottom <= innerHeight + 1; });
  expect(inside, 'the box is fully on the screen').toBe(true);
  await expect(box.getByRole('textbox', { name: 'Type your question' })).toBeFocused();
  await accessible(page, 'chat box');
  await page.keyboard.press('Escape');
  await expect(box).toBeHidden();
  await fits(page, 'shop website');
  await page.reload();
  await page.getByRole('button', { name: 'Ask a question' }).click();
  await expect(page.getByRole('dialog')).toContainText('Do you wrap gifts?');
  await site.close();
});

test('the chat box works on a website with a strict security policy', async ({ page, s }) => {
  const o = await s.owner(), site = await shopSite(s, o.shop(), { csp: `default-src 'none'; script-src ${s.base}; connect-src ${s.base}` });
  await page.goto(site.url);
  const button = page.getByRole('button', { name: 'Ask a question' });
  await expect(button).toBeVisible();
  expect(await button.evaluate((e) => getComputedStyle(e).position), 'its styles are applied').toBe('fixed');
  await button.click();
  await page.getByRole('dialog').getByRole('textbox').fill('Can I return an item?');
  await page.keyboard.press('Enter');
  await expect(page.getByRole('dialog')).toContainText('within 7 days');
  await site.close();
});

test('the demo on the front page answers in Amharic', async ({ page, s }) => {
  s.db.run("INSERT INTO facts(shop_id,topic,body,created_at,updated_at) SELECT id,'ጀበና','ትንሽ ጀበና 450 ብር ነው።',0,0 FROM shops WHERE key=?", s.app.demoKey);
  await page.goto(s.base + '/');
  const box = page.getByRole('region', { name: 'Weyra Home' });
  await box.getByRole('button', { name: 'ጀበና ስንት ነው?' }).click();
  await expect(box).toContainText('450 ብር');
  await shot(page, 'home');
});

test('every public page fits the screen and is accessible', async ({ page, s }) => {
  for (const p of ['/', '/pricing', '/guides', '/guides?q=price', '/guides?q=zebra', '/guides/website', '/guides/telegram', '/guides/posts', '/privacy', '/terms', '/login', '/signup', '/forgot', '/nope']) {
    await page.goto(s.base + p);
    await fits(page, p);
    await accessible(page, p);
    if (p === '/pricing' || p === '/signup') await shot(page, p.slice(1));
  }
});

test('every owner page fits the screen and is accessible', async ({ page, s }) => {
  // There are many pages by now, and Safari on a busy computer took a little over a minute.
  test.setTimeout(150000);
  const o = await s.owner('boss@example.com'), shop = o.shop();
  for (const q of ['How much is delivery?', 'Do you wrap gifts?', 'Averyveryveryveryveryveryveryveryveryveryveryveryverylongwordwithoutspaces?']) await s.widget(shop, 'ask', { question: q });
  await o.post(o.at('/channels/reminder'), { network: 'facebook' });
  const ch = String(s.db.get('SELECT id FROM channels').id);
  await o.post(o.at('/posts/new'), { body: 'New pots are in.', channel: ch, do: 'plan', date: '2026-12-22', time: '10:00' });
  await o.post(o.at('/posts/new'), { body: 'Done one', channel: ch, do: 'now' });
  await s.app.posts.run();
  await signIn(page, s, o);
  const [p1, p2] = s.db.all('SELECT id FROM posts ORDER BY id').map((p) => p.id), chat = s.db.get('SELECT id FROM chats').id;
  for (const p of ['', '/facts', '/try', '/questions', '/chats', `/chats/${chat}`, '/report', '/install', '/settings', '/posts', '/posts/new', `/posts/${p1}`, `/posts/${p2}`, '/channels', '/facts/start', '/facts/find', '/start', '/start?at=try', '/start?at=share', '/telegram', '/more', '/poster', '/products', '/products/new', '/products/many', '/requests'].map(o.at).concat('/app/billing', '/app/account', '/admin')) {
    await page.goto(s.base + p);
    await fits(page, p);
    await accessible(page, p);
    await shot(page, p.replace(/^\/(app\/)?(s\/\d+)?\/?/, '').replace(/\W+/g, '-') || 'overview');
  }
});

test('the app’s owner sets everything up in the browser, on a new server', async ({ page }) => {
  const s = await startApp({ env: { ADMIN_EMAILS: '', AI_PROVIDER: '', EMAIL_PROVIDER: '', RESEND_API_KEY: '', EMAIL_FROM: '', SETUP_CODE: 'my-own-code' }, before: (c) => { c.setupWanted = true; c.signupsOpen = false; c.ai.provider = 'none'; c.email.provider = 'none'; } });
  await page.goto(s.base + '/');
  await expect(page.getByRole('heading', { name: 'Your new app is running' })).toBeVisible();
  await accessible(page, 'setup'); await fits(page, 'setup'); await shot(page, 'setup');
  await page.locator('#code').fill('my-own-code');
  await page.getByLabel('Your email address').fill('me@example.com');
  await page.getByLabel('Choose a password').fill(PW);
  await page.getByRole('button', { name: 'Start' }).click();
  await expect(page.getByRole('heading', { name: 'Set up your app' })).toBeVisible();
  await page.getByLabel('Your own name, or your company').fill('Me');
  await page.getByLabel('Your country').fill('Ethiopia');
  await page.getByLabel('Email address for customers').fill('help@me.example');
  await page.getByRole('button', { name: 'Save', exact: true }).click();
  await expect(page.getByText('Customers write to help@me.example')).toBeVisible();
  await accessible(page, 'setup steps'); await fits(page, 'setup steps'); await shot(page, 'setup-steps');
  await s.stop();
});

test('on a phone, the menu at the bottom reaches every part', async ({ page, s }) => {
  const o = await s.owner();
  await s.widget(o.shop(), 'ask', { question: 'Do you wrap gifts?' });
  await signIn(page, s, o);
  const phone = page.viewportSize().width < 1000, menu = page.getByRole('navigation', { name: phone ? 'Main parts' : 'Shop' });
  for (const [name, title] of [['Questions', 'Questions for you'], ['Facts', 'Facts'], ['Posts', 'Posts'], ...(phone ? [['More', 'More']] : [['Settings', 'Settings']])]) {
    await menu.getByRole('link', { name }).click();
    await expect(page.getByRole('heading', { name: title, exact: true, level: 1 })).toBeVisible();
  }
  if (phone) { await page.getByRole('link', { name: 'Settings' }).click(); await expect(page.getByRole('heading', { name: 'Settings', level: 1 })).toBeVisible(); }
});

test('an owner plans a post with a photo, and replies to a question', async ({ page, s }) => {
  const o = await s.owner();
  await o.post(o.at('/channels/reminder'), { network: 'facebook' });
  await s.widget(o.shop(), 'ask', { question: 'Do you wrap gifts?' });
  await signIn(page, s, o);
  await page.goto(s.base + o.at('/posts/new'));
  await page.getByLabel('Text').fill('Fresh baskets this week.');
  await expect(page.locator('#post-count')).toContainText('4,072 characters left');
  const png = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==', 'base64');
  await page.getByLabel('Photo', { exact: false }).setInputFiles({ name: 'a.png', mimeType: 'image/png', buffer: png });
  await expect(page.getByText('Photo added.')).toBeVisible();
  await expect(page.locator('#post-count')).toContainText('1,000 characters left');
  await page.getByLabel('Day').fill('2026-12-23');
  await page.getByLabel('Time', { exact: true }).fill('09:30');
  await page.getByRole('button', { name: 'Plan this post' }).click();
  await expect(page.getByText('Your post is planned.')).toBeVisible();
  await expect(page.getByText('Wed, 23 Dec 2026')).toBeVisible();
  expect(s.db.get('SELECT photo FROM posts').photo).toMatch(/\.png$/);
  await page.goto(s.base + o.at('/questions'));
  await page.getByLabel('Your reply').fill('Yes, for 30 birr.');
  await page.getByRole('button', { name: 'Send reply' }).click();
  await expect(page.getByText('saved as a fact')).toBeVisible();
  page.once('dialog', (d) => d.accept());
  await page.goto(s.base + o.at('/facts'));
  await page.getByRole('listitem').filter({ hasText: 'for 30 birr' }).getByRole('button', { name: 'Delete' }).click();
  await expect(page.getByText('Deleted.')).toBeVisible(); await expect(page.locator('.note.undo')).toBeFocused(); await fits(page, 'undo'); await accessible(page, 'undo'); await shot(page, 'undo');
  await page.getByRole('button', { name: 'Undo' }).click(); await expect(page.getByText('It is back.')).toBeVisible(); await expect(page.getByRole('listitem').filter({ hasText: 'for 30 birr' })).toBeVisible();
  // One reply is open at a time, and what was typed in the other one stays.
  for (const q of ['Do you sell elephants?', 'Can you repair violins?']) await s.widget(o.shop(), 'ask', { question: q });
  await page.goto(s.base + o.at('/questions')); const forms = page.locator('details.answer'), box = (i) => forms.nth(i).locator('textarea'); await expect(forms).toHaveCount(2); await expect(box(0)).toBeVisible(); await expect(box(1)).toBeHidden();
  await box(0).fill('Not yet'); await forms.nth(1).locator('summary').click(); await expect(box(1)).toBeVisible(); await expect(box(0)).toBeHidden(); await forms.nth(0).locator('summary').click(); await expect(box(0)).toHaveValue('Not yet'); await expect(box(1)).toBeHidden(); await accessible(page, 'questions'); await shot(page, 'questions-open');
});

test('the owner’s safety pages fit the screen and are accessible', async ({ page, s }) => {
  const store = await fakeS3(), boss = await s.owner('boss@example.com', { shop: null }), o = await s.owner('a-shop-with-a-rather-long-address@example.com'), id = o.account().id;
  const look = async (p, name) => { await page.goto(s.base + p); await fits(page, p); await accessible(page, p); await shot(page, name); };
  s.app.alerts.raise('payment_lost', 'averyveryverylongreferencewithoutanyspaces'.repeat(4));
  await signIn(page, s, boss).catch(() => {});
  await page.goto(s.base + '/admin');
  await expect(page.getByText('Someone paid without an account here')).toBeVisible();
  await look('/admin', 'admin-alert');
  await page.goto(s.base + '/admin/check'); await page.getByRole('button', { name: 'Check everything' }).click(); await expect(page.getByText('Everything was tried')).toBeVisible({ timeout: 40000 });
  s.app.rehearsal.start({ email: 'boss@example.com' });
  for (const [p, name] of [['/admin/check', 'check'], ['/admin/rehearsal', 'rehearsal'], ['/admin/alerts', 'alerts'], ['/admin/accounts', 'accounts'], [`/admin/account/${id}`, 'account-one'], ['/admin/outside', 'outside'], ['/admin/news', 'news']]) await look(p, name);

  // Two-step sign-in, from the first press to signing in with it.
  await look('/admin/two-step', 'two-step');
  await page.getByLabel('Your password').fill(PW);
  await page.getByRole('button', { name: 'Start' }).click();
  const secret = (await page.locator('#key').textContent()).replace(/\s/g, ''), code = () => codeAt(secret, Math.floor(s.clock.t / 30000));
  await fits(page, 'scan'); await accessible(page, 'scan'); await shot(page, 'two-step-scan');
  await page.getByLabel('Code from your phone').fill(code());
  await page.getByRole('button', { name: 'Turn it on' }).click();
  await expect(page.getByText('Save these ten recovery codes now')).toBeVisible();
  await fits(page, 'codes'); await accessible(page, 'codes'); await shot(page, 'two-step-codes');
  await page.getByRole('link', { name: 'I saved them' }).click();
  s.clock.t += 60000;
  await page.context().clearCookies();
  await page.goto(s.base + '/login');
  await page.getByLabel('Email address').fill(boss.email);
  await page.getByLabel('Password').fill(PW);
  await page.getByRole('button', { name: 'Sign in' }).click();
  await expect(page.getByLabel('Code from your authenticator app')).toBeVisible();
  await fits(page, 'second step'); await accessible(page, 'second step'); await shot(page, 'two-step-login');
  await page.getByLabel('Code from your authenticator app').fill(code());
  await page.getByRole('button', { name: 'Sign in' }).click();
  await page.waitForURL(/\/app/);

  // News for everyone.
  await page.goto(s.base + '/admin/news');
  await page.getByLabel('Subject').fill('A new price from May');
  await page.getByLabel('Text', { exact: true }).fill('Hello\n\nFrom May 1, Starter costs $20.');
  await page.getByRole('button', { name: 'Save and look at it' }).click();
  await expect(page.getByText('From May 1, Starter costs $20.').first()).toBeVisible();
  await page.getByRole('button', { name: 'Send me a test' }).click();
  // The answer to the press is a new page, so the check waits for it.
  await expect(page.getByLabel('Type the number of people')).toBeVisible();
  await fits(page, 'news one'); await accessible(page, 'news one'); await shot(page, 'news-one');
  await page.getByLabel('Type the number of people').fill('2');
  await page.getByRole('button', { name: 'Send it to everyone' }).click();
  await expect(page.getByRole('heading', { name: 'Sending' })).toBeVisible();

  // An outside storage.
  await page.goto(s.base + '/admin/outside');
  for (const [label, k] of [['Address of the storage', 'endpoint'], ['Region', 'region'], ['Name of the bucket', 'bucket'], ['Access key ID', 'keyId'], ['Secret access key', 'secretKey']]) await page.getByLabel(label, { exact: label === 'Access key ID' || label === 'Secret access key' }).fill(store.form[k]);
  await page.getByLabel('Your password').fill(PW);
  await page.getByRole('button', { name: 'Try it and save' }).click();
  await expect(page.getByText('Save this backup key now')).toBeVisible();
  await fits(page, 'backup key'); await accessible(page, 'backup key'); await shot(page, 'outside-key');
  await s.app.outside.running;
  await look('/admin/outside', 'outside-on');

  // A paused account, as its owner sees it.
  page.once('dialog', (d) => d.accept());
  await page.goto(`${s.base}/admin/account/${id}`);
  await page.getByLabel('Reason').fill('Your shop sells things that our terms do not allow.');
  await page.getByRole('button', { name: 'Pause this account' }).click();
  await expect(page.getByText('Paused on')).toBeVisible();
  await page.context().clearCookies();
  await signIn(page, s, o);
  await expect(page.getByText('Your account is paused.')).toBeVisible();
  await fits(page, 'paused'); await accessible(page, 'paused'); await shot(page, 'paused');
  const site = await shopSite(s, o.shop());
  await page.goto(site.url);
  await page.getByRole('button', { name: 'Ask a question' }).click();
  // It says so at once, and offers no place to type a question that nobody would answer.
  await expect(page.getByRole('dialog')).toContainText(/closed/i);
  await expect(page.getByRole('dialog').getByRole('textbox')).toHaveCount(0);
  await site.close(); await store.close();
});

test('plans for sale, private links for testers and a sign-up with one of them', async ({ page, s, browser }) => {
  const boss = await s.owner('boss@example.com', { shop: null }), look = async (p, name) => { await page.goto(s.base + p); await fits(page, p); await accessible(page, p); await shot(page, name); };
  await signIn(page, s, boss).catch(() => {});
  s.db.run("DELETE FROM settings WHERE name IN ('on_sale','cost_test')");
  await look('/admin/plans', 'plans-new');
  s.app.ai = { ...s.app.ai, name: 'anthropic' }; costTest(s, 0.35); await look('/admin/plans', 'plans-tested');
  await page.locator('li', { hasText: 'Growth,' }).getByRole('button', { name: 'Put it on sale' }).click(); await expect(page.locator('li', { hasText: 'Growth,' }).getByRole('button', { name: 'Take it off sale' })).toBeVisible();
  await page.locator('li', { hasText: 'Growth,' }).getByRole('button', { name: 'Take it off sale' }).click(); await expect(page.locator('li', { hasText: 'Growth,' }).getByRole('button', { name: 'Put it on sale' })).toBeVisible();
  await page.goto(`${s.base}/pricing`); await expect(page.getByRole('heading', { name: 'Starter' })).toBeVisible(); await fits(page, 'one plan'); await accessible(page, 'one plan'); await shot(page, 'pricing-one-plan');

  s.config.signupsOpen = false; s.config.production = true;
  await look('/admin/testers', 'testers-empty');
  await page.getByRole('button', { name: /link/i }).first().click();
  const link = await page.locator('#link').innerText(); expect(link).toMatch(/invite=/);
  await fits(page, 'the link'); await accessible(page, 'the link'); await shot(page, 'testers-link');
  // The tester opens it in a browser of their own.
  const other = await browser.newContext(), tester = await other.newPage(); await tester.goto(s.base + new URL(link).pathname + new URL(link).search);
  await fits(tester, 'sign-up by link'); await accessible(Object.assign(tester, { tool: 0 }), 'sign-up by link'); await shot(tester, 'signup-by-link');
  await tester.getByLabel('Email address').fill('a-tester-with-a-long-address@example.com'); await tester.getByLabel('Password').fill(PW); await tester.getByRole('checkbox').check(); await tester.getByRole('button', { name: 'Create my account' }).click();
  await expect.poll(() => s.db.get("SELECT count(*) n FROM accounts WHERE tester=1").n).toBe(1); await other.close();
  await look('/admin/testers', 'testers-one'); await look('/admin', 'admin-with-tester');
});

test('an owner settles a time, a clash and an old date with one press each', async ({ page, s }) => {
  const o = await s.owner('et@example.com', { facts: [['የሥራ ሰዓት', 'ከጠዋቱ 2:30 እስከ ምሽቱ 1:00 ክፍት ነን።'], ['Lunch', 'We take a break at 6:30.'], ['Small pot', 'A small pot costs 450 birr.'], ['Small pots', 'A small pot costs 500 birr.'], ['Holiday', 'We are closed on 1 March 2026.']] });
  s.db.run("UPDATE shops SET timezone='Africa/Addis_Ababa'");
  // Until the owner has chosen, a customer gets neither of the two prices.
  await s.widget(o.shop(), 'ask', { question: 'How much is a small pot?' });
  expect(s.db.get("SELECT status FROM messages WHERE role='bot' ORDER BY id DESC LIMIT 1").status).toBe('passed');
  await signIn(page, s, o);
  await page.goto(s.base + o.at('/facts'));
  await expect(page.getByText('The chat says: 8:30 AM').first()).toBeVisible();
  await expect(page.getByRole('heading', { name: /^Please look at these/ })).toBeVisible();
  await fits(page, 'look'); await accessible(page, 'look'); await shot(page, 'look');
  await page.getByRole('button', { name: '12:30 PM', exact: false }).first().click();
  await expect(page.getByText('Lunch: which one do you mean?')).toHaveCount(0);
  page.once('dialog', (d) => d.accept());
  await page.getByRole('button', { name: 'Keep this, delete the other' }).last().click();
  await expect(page.getByText('These two disagree')).toHaveCount(0);
  await page.getByRole('button', { name: 'It is still right' }).click();
  await expect(page.getByRole('heading', { name: /^Please look at/ })).toHaveCount(0);
  await page.getByRole('link', { name: 'Not right?' }).first().click();
  await expect(page.getByRole('heading', { name: 'Which time is it?' })).toBeVisible();
  await fits(page, 'which-time'); await accessible(page, 'which-time'); await shot(page, 'which-time');
  // The person behind the shop tries the chat, and sees where each answer came from.
  await s.widget(o.shop(), 'ask', { question: 'How much is a small pot?' });
  const chat = s.db.get('SELECT id FROM chats ORDER BY id DESC').id;
  await page.goto(s.base + o.at(`/chats/${chat}`));
  await page.locator('details.from summary').first().click();
  await expect(page.locator('details.from').first()).toContainText('A small pot costs 500 birr.');
  await fits(page, 'chat-with-facts'); await accessible(page, 'chat-with-facts'); await shot(page, 'chat-with-facts');
});

test('an owner turns notifications on for the phone, and off again', async ({ page, s }) => {
  const o = await s.owner(), sent = []; s.app.fetchPush = async (url) => { sent.push(url); return { status: 201 }; }; await signIn(page, s, o);
  // A browser under test gets no address from its maker, so this part of the browser is a stand-in. Everything else is real.
  await page.addInitScript(() => {
    if (!('PushManager' in window) || !('Notification' in window)) return;
    const key = Uint8Array.from(atob('BCVxsr7N/eNgVRqvHtD0zTZsEc6+VV+JvLexhqUzORcxaOzi6+AYWXvTBHm4bjyPjs7Vd8pZGH6SRpkNtoIAiw4='), (c) => c.charCodeAt(0)); let now = null;
    Notification.requestPermission = async () => 'granted'; PushManager.prototype.getSubscription = async () => now;
    PushManager.prototype.subscribe = async () => (now = { endpoint: 'https://fcm.googleapis.com/fcm/send/test', getKey: (k) => (k === 'auth' ? new Uint8Array(16) : key), unsubscribe: async () => { now = null; return true; } });
  });
  await page.goto(s.base + '/app/phone'); await fits(page, 'phone'); await accessible(page, 'phone'); await shot(page, 'phone');
  if (!(await page.locator('#push').isVisible())) { await expect(page.getByText("This browser can't show notifications.")).toBeVisible(); return; }
  await page.getByRole('checkbox', { name: /A stopped payment/ }).uncheck(); await page.getByLabel('Quiet from').fill(''); await page.getByLabel('Quiet until').fill(''); await page.getByRole('button', { name: 'Turn on for this phone' }).click(); await expect(page.getByText('Notifications are on for this phone.')).toBeVisible();
  await expect(page.getByRole('checkbox', { name: /A stopped payment/ })).not.toBeChecked(); await expect(page.getByRole('checkbox', { name: /A new question/ })).toBeChecked(); await accessible(page, 'phone on'); await shot(page, 'phone-on');
  await page.getByRole('button', { name: 'Send me a test' }).click(); await expect(page.getByText('A test is on its way')).toBeVisible(); expect(sent.length).toBe(1);
  await page.getByRole('button', { name: 'Turn off notifications' }).click(); await expect(page.getByText('Notifications are off for that phone.')).toBeVisible(); expect(s.db.get('SELECT count(*) n FROM phones').n).toBe(0);
});
test('an owner makes a page for the shop, looks at it and turns it on, and a customer orders there', async ({ page, s }) => {
  const o = await s.owner(); await o.post(o.at('/products/new'), { name: 'Coffee beans', unit: 'kg', kid: '', kprice: '800', kstock: '0', do: 'save' }); await o.post(o.at('/products/settings'), { asks: 'order', currency: 'ETB' }); await signIn(page, s, o);
  await page.goto(s.base + o.at('/page')); await page.getByLabel('One line about your shop').fill('Coffee from Yirgacheffe, roasted each morning'); await page.getByLabel('Monday: opens at').fill('08:30'); await page.getByLabel('Monday: closes at').fill('18:00'); await page.getByRole('button', { name: /Use Monday/ }).click(); await expect(page.getByLabel('Saturday: closes at')).toHaveValue('18:00'); await expect(page.getByLabel('Sunday: opens at')).toHaveValue('');
  await page.getByLabel('Where you are').fill('Bole Road, Selam Building'); await page.getByLabel('Phone number for customers').fill('0911 23 45 67'); await fits(page, 'page form'); await accessible(page, 'page form'); await page.getByRole('button', { name: 'Save and see how it looks' }).click();
  await expect(page.getByText('Only you see this.')).toBeVisible(); await expect(page.getByRole('heading', { name: 'Weyra Home' })).toBeVisible(); await page.getByRole('button', { name: 'Turn the page on' }).click(); await expect(page.getByText('Your page is on. Its link')).toBeVisible();
  // The fact of this shop gives other hours, so the owner is asked, and one press sets both right.
  await expect(page.getByRole('heading', { name: 'Your page and your facts give different hours' })).toBeVisible(); await fits(page, 'page and facts'); await accessible(page, 'page and facts'); await shot(page, 'page-truth'); await page.getByRole('button', { name: 'This is right. Change the fact' }).click(); await expect(page.getByText('Saved. Your page and your chat go by this now.')).toBeVisible();
  await page.context().clearCookies(); await page.goto(`${s.base}/c/${o.shop().key}`); await expect(page.getByText('Open now')).toBeVisible(); await fits(page, 'shop page'); await accessible(page, 'shop page'); await shot(page, 'shop-page'); await expect(page.getByRole('link', { name: 'Call' })).toHaveAttribute('href', 'tel:0911234567');
  // On a phone, the way to the chat is a bar of its own, and the button that floats is gone.
  await expect(page.locator('[data-shop-chat] .fab')).toHaveCount(1); if (page.viewportSize().width < 1100) { await expect(page.locator('[data-shop-chat] .fab')).toBeHidden(); await expect(page.locator('.askbar a')).toBeVisible(); } await page.getByRole('link', { name: 'Order: Coffee beans' }).click(); const box = page.getByRole('dialog', { name: 'Weyra Home' }); await expect(box.locator('.sum b')).toHaveText('800 birr'); await shot(page, 'shop-page-order');
  await box.locator('.sum .go').click(); await box.locator('#f-name').fill('Sara'); await box.locator('#f-phone').fill('0911234567'); await box.locator('#f-place').fill('Bole'); await box.locator('.pan form .go').click(); await expect(box.locator('.m.order')).toContainText('It is not confirmed yet');
  await box.getByRole('button', { name: 'Close' }).click(); await expect(box).toBeHidden(); await page.getByRole('link', { name: 'Ask a question' }).click(); await expect(box.locator('#q')).toBeFocused();
});
test('an order gets paid: the shop writes its places and accounts, the customer sees the fee, pays, and the shop marks it', async ({ page, s }) => {
  const o = await s.owner(); await o.post(o.at('/products/new'), { name: 'Coffee beans', unit: 'kg', kid: '', kprice: '800', kstock: '0', do: 'save' }); await o.post(o.at('/products/settings'), { asks: 'order', currency: 'ETB' }); const site = await shopSite(s, o.shop(), { csp: `default-src 'none'; script-src ${s.base}; connect-src ${s.base}; img-src ${s.base}` }); await signIn(page, s, o);
  await page.goto(s.base + o.at('/products')); await page.getByRole('link', { name: 'Where do you deliver?' }).click(); await page.getByLabel('Place 1').fill('Bole'); await page.getByLabel('It costs, in birr 1').fill('150'); await page.getByLabel('Free for orders from 1').fill('2000'); await page.getByRole('button', { name: 'Save' }).click(); await expect(page.getByText('Delivery to Bole costs 150 birr. From 2,000 birr on, it is free.')).toBeVisible(); await page.getByRole('button', { name: 'Add this fact' }).click(); await expect(page.getByText('The chat knows these places and prices')).toBeVisible();
  await page.getByRole('link', { name: 'How customers pay you' }).first().click(); await page.getByLabel('Your telebirr number').fill('0911 22 33 44'); await page.getByLabel('The name on it').fill('Weyra Home'); await page.getByLabel('Your password').fill('correct horse battery'); await fits(page, 'pay'); await accessible(page, 'pay'); await page.getByRole('button', { name: 'Save' }).click(); await expect(page.getByText('We sent you an email about the change')).toBeVisible();
  await page.goto(site.url); await page.getByRole('button', { name: 'Ask a question' }).click(); const box = page.getByRole('dialog', { name: 'Weyra Home' }); await box.getByRole('button', { name: 'See products and order' }).click(); await box.locator('.step button:last-child').first().click(); await box.locator('.sum .go').click(); await box.locator('#f-goes').selectOption({ index: 1 }); await expect(box.locator('.pan')).toContainText('950 birr');
  await box.locator('#f-name').fill('Sara'); await box.locator('#f-phone').fill('0911234567'); await box.locator('#f-place').fill('Blue gate'); await accessible(page, 'details with a fee'); await box.locator('.pan form .go').click(); await expect(box.locator('.m.order')).toContainText('950 birr');
  await page.goto(s.base + o.at('/requests')); await page.getByRole('button', { name: 'Confirm: Request 101' }).click(); await expect(page.getByText('Confirmed. The customer reads it in the chat box')).toBeVisible();
  await page.goto(site.url); await page.getByRole('button', { name: 'Ask a question' }).click(); const link = await page.getByRole('dialog').locator('.m.order').last().textContent(); const url = /http\S+\/r\/[\w-]+/.exec(link)[0]; await page.goto(url); await expect(page.getByText('telebirr:')).toBeVisible(); await page.locator('#ref').fill('FT25361ABCD9'); await page.getByRole('button', { name: 'Send it to the shop' }).click(); await expect(page.getByRole('status')).toContainText('FT25361ABCD9'); await fits(page, 'summary'); await accessible(page, 'summary');
  await page.goto(s.base + o.at('/requests?show=confirmed')); await expect(page.getByText('FT25361ABCD9')).toBeVisible(); await page.getByRole('button', { name: 'It is paid: Request 101' }).click(); await expect(page.getByText('Marked as paid. The customer reads it')).toBeVisible(); await page.goto(url); await expect(page.locator('.tag', { hasText: 'Paid' })).toBeVisible(); await expect(page.locator('#ref')).toHaveCount(0);
  await site.close();
});
test('a booking: the owner writes the hours, two customers want the same time, and the week shows it', async ({ page, s }) => {
  const o = await s.owner(); await o.post(o.at('/products/new'), { name: 'Haircut', kid: '', kprice: '300', kstock: '0', do: 'save' }); const site = await shopSite(s, o.shop(), { csp: `default-src 'none'; script-src ${s.base}; connect-src ${s.base}; img-src ${s.base}` }); await signIn(page, s, o);
  await page.goto(s.base + o.at('/products')); await page.getByRole('link', { name: 'Hours and rooms' }).click(); await page.getByLabel('Tuesday: opens at').fill('09:00'); await page.getByLabel('Tuesday: closes at').fill('10:00'); await fits(page, 'hours and rooms'); await accessible(page, 'hours and rooms'); await page.getByRole('button', { name: 'Save' }).click(); await expect(page.getByText('Customers now see only what is still free')).toBeVisible();
  await page.goto(site.url); await page.getByRole('button', { name: 'Ask a question' }).click(); const box = page.getByRole('dialog', { name: 'Weyra Home' }); await box.getByRole('button', { name: 'Ask for a day and time' }).click(); await expect(box.locator('#f-day option')).not.toHaveCount(1); await box.locator('#f-day').selectOption({ index: 1 }); await expect(box.locator('#f-time option')).toHaveCount(2); await box.locator('#f-time').selectOption({ index: 1 }); await box.locator('#f-name').fill('Sara'); await box.locator('#f-phone').fill('0911234567'); await accessible(page, 'a free time');
  // Somebody else is faster.
  const day = await box.locator('#f-day').inputValue(); expect((await s.widget(o.shop(), 'order', { lang: 'en', idem: 'd'.repeat(24), kind: 'visit', name: 'Hana', phone: '0911000222', day, time: '09:00', lines: [] })).status).toBe(200); await box.locator('.pan form .go').click(); await expect(box.locator('.pan .err')).toContainText('Somebody else just took that'); await expect(box.locator('#f-day')).toBeFocused(); await expect(box.locator('#f-name')).toHaveValue('Sara'); await box.locator('#f-day').selectOption({ index: 1 }); await box.locator('#f-time').selectOption({ index: 1 }); await box.locator('.pan form .go').click(); await expect(box.locator('.m.order')).toContainText('It is not confirmed yet');
  await page.goto(`${s.base}${o.at('/bookings')}?day=${day}`); await expect(page.getByText('Hana')).toBeVisible(); await page.getByRole('link', { name: 'A week' }).click(); await expect(page.getByText('Hana')).toBeVisible(); await expect(page.getByText('Sara')).toHaveCount(0); await page.getByRole('link', { name: 'The next week' }).click(); await expect(page.getByText('Sara')).toBeVisible();
  await site.close();
});
test('a customer orders in the chat box, the owner confirms it, and the customer sees it', async ({ page, s }) => {
  const o = await s.owner(), site = await shopSite(s, o.shop(), { csp: `default-src 'none'; script-src ${s.base}; connect-src ${s.base}; img-src ${s.base}` });
  await signIn(page, s, o);
  // The owner pastes a price list, checks it, and lets customers order.
  await page.goto(s.base + o.at('/products')); await page.getByRole('link', { name: 'Add a whole list' }).first().click();
  await page.getByLabel('Your list').fill('Clay pot (small) - 450 birr\nClay pot (large) - 700 birr\nCoffee beans - 800 birr per kg'); await page.getByRole('button', { name: 'Read the list' }).click();
  await expect(page.getByRole('heading', { name: /^Check these/ })).toBeVisible(); await page.getByRole('button', { name: 'Save these products' }).click();
  await expect(page.getByRole('heading', { name: 'Coffee beans' })).toBeVisible(); await page.getByRole('button', { name: 'Clay pot, large: mark as sold out' }).click(); await expect(page.getByRole('button', { name: 'Clay pot, large: mark as in stock again' })).toBeVisible();
  await page.getByRole('checkbox', { name: 'Order products' }).check(); await page.getByRole('checkbox', { name: 'Order products' }).locator('xpath=ancestor::form').getByRole('button').click(); await expect(page.getByText('Saved.')).toBeVisible();
  await fits(page, 'products'); await accessible(page, 'products'); await shot(page, 'products');
  // The customer picks two pots and a kilo of coffee.
  await page.goto(site.url); await page.getByRole('button', { name: 'Ask a question' }).click(); const box = page.getByRole('dialog', { name: 'Weyra Home' });
  await box.getByRole('button', { name: 'See products and order' }).click(); await expect(box.getByRole('listitem')).toHaveCount(2); await expect(box).toContainText('Sold out');
  const plus = box.locator('.step button:last-child'); await plus.first().click(); await plus.first().click(); await plus.nth(1).click(); await expect(box.locator('.sum b')).toHaveText('1,700 birr'); await accessible(page, 'pick'); await shot(page, 'order-pick');
  await box.locator('.sum .go').click(); await box.locator('#f-name').fill('Sara'); await box.locator('#f-phone').fill('0911234567'); await box.locator('#f-place').fill('Bole, near the church'); await accessible(page, 'details'); await box.locator('.pan form .go').click();
  await expect(box.locator('.m.order')).toContainText('It is not confirmed yet'); await shot(page, 'order-sent');
  // The owner confirms it. The customer sees it on the next visit.
  await page.goto(s.base + o.at('/requests')); await expect(page.getByRole('heading', { name: 'Request 101' })).toBeVisible(); await expect(page.locator('main')).toContainText('1,700 birr'); await fits(page, 'requests'); await accessible(page, 'requests'); await shot(page, 'requests');
  await page.getByRole('button', { name: 'Confirm: Request 101' }).click(); await expect(page.getByText('Confirmed. The customer reads it in the chat box')).toBeVisible();
  await page.goto(site.url); await page.getByRole('button', { name: 'Ask a question' }).click(); await expect(page.getByRole('dialog').locator('.m.order')).toHaveCount(2);
  await page.getByRole('dialog').locator('.acts button').last().click(); await expect(page.getByRole('dialog').locator('.tag.confirmed')).toBeVisible();
  await site.close();
});

test('customers who come back: one waits for a sold out thing, and the owner has a list with a private note', async ({ page, s }) => {
  const o = await s.owner(), { key } = o.shop(); await o.post(o.at('/products/new'), { name: 'Coffee beans', unit: 'kg', kid: '', kprice: '800', kstock: '0', do: 'save' }); await o.post(o.at('/products/settings'), { asks: 'order', currency: 'ETB' }); const kind = s.db.get('SELECT id FROM kinds').id;
  const sent = await s.widget(o.shop(), 'order', { lang: 'en', idem: 'a'.repeat(24), kind: 'order', currency: 'ETB', name: 'Sara', phone: '0911 23 45 67', place: 'Bole', total: 80000, lines: [{ kind, count: 1 }] }); expect(sent.status, JSON.stringify(sent.data)).toBe(200);
  s.db.run('UPDATE kinds SET stock=0 WHERE id=?', kind);
  // The customer types an address, and presses the link in the email.
  await page.goto(`${s.base}/c/${key}/back/${kind}`); await fits(page, 'tell me'); await accessible(page, 'tell me'); await shot(page, 'tell-me'); await page.locator('#email').fill('sara@example.org'); await page.locator('form button').click(); await expect(page.locator('.note.good')).toBeVisible();
  const mail = s.db.get("SELECT off_url, id FROM outbox WHERE to_addr='sara@example.org'"); expect(mail).toBeTruthy(); await page.goto(mail.off_url.replace(/^https?:\/\/[^/]+/, s.base)); await fits(page, 'never again'); await accessible(page, 'never again'); await expect(page.locator('form button')).toBeVisible();
  await signIn(page, s, o); await page.goto(s.base + o.at('/customers')); await expect(page.getByRole('heading', { name: 'Sara' })).toBeVisible(); await fits(page, 'customers'); await accessible(page, 'customers'); await shot(page, 'customers');
  await page.getByRole('link', { name: 'Open: Sara' }).click(); await page.locator('#note').fill('Likes it strong'); await fits(page, 'one customer'); await accessible(page, 'one customer'); await shot(page, 'customer'); await page.getByRole('button', { name: 'Save the note' }).click(); await expect(page.locator('#note')).toHaveValue('Likes it strong');
  await page.getByRole('link', { name: 'Delete this customer' }).click(); await expect(page.getByRole('heading', { name: 'Delete Sara for good?' })).toBeVisible(); await fits(page, 'delete a customer'); await accessible(page, 'delete a customer'); await page.getByRole('button', { name: 'Delete for good' }).click(); await expect(page.getByText('No customers yet')).toBeVisible();
});

test('a price in birr stands on one line in each language, on a small phone and on a tablet', async ({ page, s }) => {
  s.app.ai = { ...s.app.ai, name: 'anthropic' }; costTest(s, 0.1); const boss = await s.owner('boss@example.com', { shop: null });
  expect((await boss.post('/admin/transfers', { on: 'yes', telebirr: '0911 22 33 44', telebirrName: 'Example Name', bank0: 'Commercial Bank of Ethiopia', number0: '1000123456789', name0: 'Example Name Trading', rate: '150', price_starter: '2900', price_growth: '5900', price_pro: '14900', password: 'correct horse battery' })).status).toBe(303);
  for (const lang of ['en', 'am', 'om']) for (const width of [360, 768, 1100]) {
    await page.context().addCookies([{ name: 'lang', value: lang, url: s.base }]); await page.setViewportSize({ width, height: 900 }); await page.goto(`${s.base}/pricing`); await page.evaluate(() => document.fonts.ready.then(() => null)); await fits(page, `prices ${lang} ${width}`);
    // The first line of the price, without the small words below it.
    const lines = await page.locator('.plan .price').evaluateAll((all) => all.map((p) => { const r = document.createRange(); r.selectNodeContents(p.firstChild); return new Set([...r.getClientRects()].map((x) => Math.round(x.top))).size; })); expect(lines, `${lang} ${width}`).toEqual([1, 1, 1]);
  }
});
