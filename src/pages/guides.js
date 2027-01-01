import { html, raw } from '../html.js';
import { NETWORKS } from '../posts.js';
import { PLANS, TRIAL_DAYS } from '../plans.js';
import { T, later } from '../i18n.js';
import { sentences } from '../paying.js';

const snippet = (app) => `<script src="${app.config.baseUrl}/widget.js" data-shop="YOUR-KEY" async></script>`;
export const GUIDES = later({
  start: {
    title: 'Get started', about: 'From a new account to a working chat, in five steps.',
    body: () => html`<ol><li><b>Add your shop.</b> Give its name, and say what kind of shop it is.</li><li><b>Tell it what you know.</b> Let it read your website, paste a price list, or answer ready questions for your kind of shop. You check everything before it is saved, and you can skip any of it.</li><li><b>Open Try it</b> and ask what a customer would ask. You see which facts each answer used.</li><li><b>Open Share the chat.</b> Paste one line into your site, share your chat link, or print a poster with a code to scan. You can also let your own Telegram bot answer.</li><li><b>Check Questions</b> each day. Reply once, and keep the reply as a fact.</li></ol>
<h2>Stop and go on later</h2><p>Each step is saved. Open <b>Home</b> on any phone or computer, and press <b>Go on where you stopped</b>.</p>
<h2>What is still missing?</h2><p>Open <b>Facts</b>, then <b>Ready questions</b>. It shows the questions that your facts don't seem to answer yet, and what customers asked that nobody has answered.</p>`,
  },
  facts: {
    title: 'Write good facts', about: 'Clear facts give right answers. Here is how to write them.',
    body: () => html`<p>The chat knows only what you write. It doesn't guess, so a missing fact becomes a question for you.</p>
<h2>Four rules</h2><ol><li><b>One subject for each fact.</b> Keep delivery and returns apart.</li><li><b>Give the numbers.</b> "Delivery in the city costs 150 birr and takes 1 to 2 days" is better than "Delivery is fast and cheap".</li><li><b>Say the conditions.</b> "Returns within 7 days, unused, with the receipt."</li><li><b>Don't write two different answers.</b> If two facts disagree, the chat passes the question to you.</li></ol>
<h2>Example</h2><p><b>Subject:</b> Delivery<br><b>Fact:</b> We deliver anywhere in Addis Ababa in 1 to 2 days for 150 birr. Other cities take 3 to 5 days and cost 300 birr.</p>
<h2>Use what you already have</h2><p>Open <b>Facts</b>, then <b>Find facts in my text or website</b>. Paste a price list or a message you send often, or give the address of your website. It reads that page and up to five more that look useful. The AI makes a list, and you check it before anything is saved.</p>
<h2>Which language?</h2><p>Write in the language you know best. The chat answers in the customer's language. For names of products and places, add the spelling your customers use.</p>
<h2>Prices that change</h2><p>Change the fact when the price changes. The next answer uses the new price at once.</p>
<h2>Don't write secrets</h2><p>Anything in a fact can be told to a customer. Leave out passwords, private phone numbers and what you pay your suppliers.</p>`,
  },
  products: {
    title: 'Products and requests', about: 'Exact prices in the chat, and orders that you confirm.',
    body: () => html`<h2>Add what you sell</h2><p>Open <b>Products</b>. Add one with its price, or press <b>Add a whole list</b> and paste your price list, one product on each line. A table file from Excel or Google Sheets works too. You check everything before it is saved.</p>
<p>A product can have sizes or kinds, each with its own price. The chat uses these prices exactly. When something is gone, press <b>Mark as sold out</b>, and the chat says so from the next question on.</p>
<h2>Tell me when it is back</h2><p>A customer who finds something sold out can ask for one message when it is back, in Telegram or by email. You see how many wait for it under <b>Products</b>, but not who. When you press <b>In stock again</b>, they get that one message a few minutes later, and nothing else.</p>
<h2>Let customers order</h2><p>On the same page, tick <b>Order products</b>. A button then shows in your chat box and in your Telegram bot. Customers pick what they want and leave a name, a phone number and a place. The app adds up the total with your prices of that moment.</p>
<h2>A day and time, or a stay</h2><p>For a salon, a clinic or a restaurant, tick <b>Ask for a day and time</b>. For a guesthouse, tick <b>Ask for a stay</b>.</p><p>Then open <b>Bookings</b> and press <b>Let customers pick free times</b>. Write when you work and how many rooms you have, and customers pick only from what is still free. Write down the bookings from the phone there too.</p>
<h2>It is a request until you confirm it</h2><ol><li>The request comes to <b>Requests</b>, to your email, and to your Telegram if it is connected.</li><li>Press <b>Confirm</b>, or say that you can't. The customer sees it in the chat.</li><li>When everything is delivered, press <b>It is done</b>.</li></ol><h2>When something changes</h2><p>Whoever orders on your website reads your answer in the chat box, when they open it again. With <b>Send it by SMS</b>, they know at once. It goes out from your own phone.</p><p>A customer can ask to cancel. Then you press <b>Cancel it</b> or <b>Keep it</b>. For a booking, press <b>Another time</b> and pick one that is still free. When nobody came, press <b>Did not come</b>, and no message goes out.</p><h2>How you get paid</h2><p>Under Products, open <b>How customers pay you</b> and write the phone number or the bank account that customers pay to. After you confirm a request, the customer reads the amount and how to pay, and can send you the number of the payment. Look into your own account, and then press <b>It is paid</b>. The app takes no payment and can't see your account.</p>
<h2>Your customers</h2><p>Under <b>Customers</b>, you see everybody who asked for something, what is still unpaid, and your own private notes. When somebody asks you to forget them, open their page and press <b>Delete this customer</b>.</p>
<h2>Your customers' details</h2><p>Names, phone numbers and places are deleted 30 days after a request is finished. Write down what you need for longer, such as for your taxes.</p>`,
  },
  website: {
    title: 'Add the chat to your website', about: 'WordPress, Shopify, any other site, or no site at all.',
    body: (app) => html`<p>Your own line, with your key in it, is under <b>Share the chat</b>. It looks like this:</p><pre>${snippet(app)}</pre>
<h2>First, allow your website</h2><p>Open <b>Settings</b> and check that your website's address is in the list. The chat box only works on the addresses in it.</p>
<h2>WordPress</h2><ol><li>Install a plugin that adds code to the footer, such as WPCode.</li><li>Open its header and footer settings.</li><li>Paste your line into the footer box and save.</li></ol><p>On WordPress.com, adding a script needs a plan that allows plugins.</p>
<h2>Shopify</h2><ol><li>Open Online Store, then Themes.</li><li>In the menu next to your theme, choose <b>Edit code</b>.</li><li>Open <b>theme.liquid</b> and paste your line just above <code>&lt;/body&gt;</code>. Save.</li></ol>
<h2>Any other website</h2><p>Paste your line just above <code>&lt;/body&gt;</code> on each page, or in the place your site builder calls "custom code", "footer code" or "embed code".</p>
<h2>Google Tag Manager</h2><p>Use a Custom HTML tag that runs on all pages, with the key inside the address, because Tag Manager can drop the <code>data-shop</code> part:</p><pre>${`<script src="${app.config.baseUrl}/widget.js?shop=YOUR-KEY" async></script>`}</pre>
<h2>No website</h2><p>Share your chat link in your Telegram, Instagram or Facebook profile. It is a page with only your chat on it. You can also print a poster with a code to scan, for your door or counter.</p><p>You can have more than the chat there. Open <b>Your page</b>, fill in your hours, your place and a picture, and look at it. Once you turn it on, the same link and the same poster open a page with your products, your prices, whether you are open now, and your chat.</p>
<h2>If the chat doesn't show</h2><ul><li>Check the website list in Settings, and that the chat is turned on.</li><li>Clear your website's cache, then reload the page.</li><li>If your site has a content security policy, allow <code>${app.config.baseUrl}</code> in <code>script-src</code> and <code>connect-src</code>.</li></ul>`,
  },
  bot: {
    title: 'Answer customers on Telegram', about: 'Your own bot answers from your facts, and brings the rest to you.',
    body: () => html`<p>Customers write to your bot the way they write to a friend. It gives the same checked answers as the chat box.</p>
<h2>Make your bot</h2><ol><li>In Telegram, open <b>@BotFather</b>. Check for the blue tick next to its name.</li><li>Send <code>/newbot</code>. Pick a name, then a username that ends in "bot".</li><li>Copy the token it sends you.</li><li>In this app, open <b>Telegram</b> and paste the token. Your bot answers from then on.</li></ol>
<h2>Get questions on your own phone</h2><p>On the same page, press <b>Send questions to my Telegram</b>, then <b>Start</b>. When the bot doesn't know something, the question comes to you. Use Telegram's Reply on that message, and the customer gets your answer. One more press saves it as a fact.</p>
<h2>Run your shop from Telegram</h2><p>Write <code>/shop</code> to your bot. You see the requests and questions that wait and what is unpaid, and you can change a price, mark something as sold out, or close for today. You read each change before it counts, press once to confirm it, and can take it back with <b>Undo</b>.</p><p>Only you can do this, and helpers whom you allow under <b>Telegram</b> in this app. How customers pay you can't be changed there.</p>
<h2>Share it</h2><p>Put the link of your bot in your channel and your profile, or print the poster. The bot answers in private chats only, not in groups.</p>
<h2>Good to know</h2><ul><li>It reads text. Photos and voice messages get a short hint to write instead.</li><li>One bot works for one shop. If you use it somewhere else too, it stops there.</li><li>Each answer counts, the same as in the chat box.</li></ul>`,
  },
  telegram: {
    title: 'Connect your Telegram channel', about: 'Make your own bot in a minute, and let it post for you.',
    body: () => html`<p>You use your own bot, so only you control who posts in your channel.</p><ol><li>In Telegram, open <b>@BotFather</b>. Check for the blue tick next to its name.</li><li>Send <code>/newbot</code>. Pick a name, then a username that ends in "bot".</li><li>BotFather sends you a token, a long code with a colon in it. Copy it.</li><li>Open your channel, then its settings, then <b>Administrators</b>. Add your new bot, and leave <b>Post messages</b> on.</li><li>In this app, open <b>Posts</b>, then <b>Channels</b>. Paste the token and your channel's @name.</li></ol>
<p>We check the bot at once, without posting anything. The token is stored in encrypted form.</p><h2>A private channel</h2><p>A private channel has no @name. Use its number instead, which starts with -100.</p>
<h2>To stop</h2><p>Remove the channel here, or send <code>/revoke</code> to BotFather, which makes the old token useless.</p>`,
  },
  posts: {
    title: 'Plan your posts', about: 'What posts by itself, what does not, and what each status means.',
    body: () => html`<h2>Posts by itself</h2><p>Telegram channels and groups. Pick a day and time in your shop's time zone, and the post goes out within about a minute of it.</p>
<h2>Less to write</h2><ul><li><b>Let AI write it for you:</b> give your idea in a few words. It uses only your idea and your facts.</li><li><b>Give me 3 ideas:</b> three drafts from the facts customers ask about most, with a day for each. Nothing goes out until you press <b>Plan it for then</b>.</li><li><b>Repeat every week:</b> tick this for a post such as your weekend hours. It goes out at the same time each week until you untick it or delete the next one.</li></ul>
<h2>Not automatic yet</h2><ul>${Object.values(NETWORKS).map((n) => html`<li><b>${n.name}:</b> ${T(n.why)}</li>`)}</ul><p>For these you can add a reminder. We email you the text when it is time, and you post it by hand. We never mark such a post as posted.</p>
<h2>What each status means</h2><ul><li><b>Posted:</b> Telegram confirmed it.</li><li><b>Not posted:</b> it was refused. You see why, and can try again.</li><li><b>Check this one:</b> Telegram didn't answer in time or had a fault, so the post may or may not be there. Look in your channel before you try again.</li><li><b>Missed:</b> our service was down for more than six hours after the planned time, so we held the post back.</li></ul>
<h2>Limits</h2><p>Text can be 4,096 characters, or 1,024 with a photo. Photos can be JPG, PNG or WebP, up to 8 MB.</p>`,
  },
  plans: {
    title: 'Plans and payments', about: 'Trials, changing your plan, cancelling, and failed payments.',
    body: (app) => html`<h2>What it costs</h2><p>The price of each plan, and what is in it, stands on the <a href="/pricing">Prices</a> page. Nothing is charged until you pick a plan yourself.</p>
<h2>Free trial</h2><p>${TRIAL_DAYS} days and ${PLANS.trial.answers} AI answers. You need no card, no bank and no telebirr for it. Nothing is charged when it ends. Your chat then passes every question to you, customers can't send orders or ask for a day, and planned posts don't go out.</p>
${!app.transfers.open && !app.paying.card() && html`<h2>${T('Start a plan')}</h2>${app.paying.ask() || html`<p>${T('Nobody can pay for a plan here yet. You can use the free trial.')}</p>`}`}${app.transfers.open && html`<h2>Pay by telebirr or bank</h2><p>${T('Open Plan and press "Pay by telebirr or bank". Pick a plan and for how long, pay the amount that stands there, and send us the number of the payment. Your plan starts when we have seen the money, and it ends by itself.')}</p>${sentences(app.paying.byBirr())}<p>${T('You can change to a larger plan at any time: press "Change now". What is left of the plan that you have is taken off the price. A smaller plan starts when the one that you have has ended.')}</p>`}
${app.paying.card() && html`<h2>${T('Pay by card, or change that plan')}</h2><p>Open <b>Plan</b> and pick one. Polar, the payment company, takes the payment on its own page. When you change plans in the middle of a month, Polar works out the difference.</p>${sentences(app.paying.byCard())}`}
<h2>Cancel</h2>${app.paying.card() && html`<p>Open <b>Plan</b>, then <b>Cancel, invoices and card</b>. The plan runs until the end of the time you paid for.</p>`}${!app.paying.card() && html`<p>${T('There is nothing to cancel. A plan ends by itself after the time that you paid for, and nothing is ever taken from your account.')} ${T('What you paid stands on the page Plan, and you can print each payment. That page is not a tax invoice.')}</p>`}<p>When you can get a refund, stands in the <a href="/terms">terms</a>.</p>
${app.paying.card() && html`<h2>If a payment fails</h2><p>Your plan keeps working for 7 days while you update your card. After that, and until the payment goes through, your chat passes every question to you, customers can't send orders or ask for a day, and planned posts don't go out.</p>`}`,
  },
  account: {
    title: 'Your account and your emails', about: 'Your password, which emails you get, and your data.',
    body: () => html`<h2>Change your password</h2><p>Open <b>Account</b>, then <b>Change your password</b>. If you forgot it, press <b>Forgot your password?</b> on the page where you sign in.</p>
<h2>Which emails you get</h2><p>Questions from customers and the report on Monday: turn them on or off in the <b>Settings</b> of each shop. The helpful emails of the free trial: turn them off on your <b>Account</b> page, or with the link in each of them.</p>
<h2>Another language</h2><p>Pick the language of your own pages at the top of each page. Customers get theirs by themselves.</p>
<h2>Take your data with you</h2><p>Open <b>Account</b>, then <b>Download</b>. You get one file with everything except the photos.</p>
<h2>Delete everything</h2><p>One shop: open its <b>Settings</b>, and go to the end of the page. The whole account: do the same on <b>Account</b>. Both ask you to confirm it, and nobody can bring it back afterwards.</p>`,
  },
  trouble: {
    title: 'When something goes wrong', about: 'A lost phone, a wrong order, money back, a customer who complains, or a chat that does not answer.',
    body: () => html`<h2>Your phone is lost or stolen</h2><ol><li>On another phone or computer, sign in here. Open <b>Account</b>, then <b>Change your password</b>. The lost phone is signed out at once, and it gets no more notifications from this app.</li><li>Do customers' questions come to your own Telegram on that phone? Then open <b>Telegram</b> in this app, and press <b>Stop sending them to me</b>.</li><li>Is telebirr or your bank on that phone too? Call them right away.</li></ol>
<p>You don't know your password? Press <b>Forgot your password?</b> where you sign in. The link comes by email. If the lost phone can open your mailbox, change the password of your mailbox first.</p>
<h2>You can't open your email any more</h2><p>Customers' questions and the link for a new password go to your mailbox. So give your account another address: sign in here with your old email address and your password. Open <b>Account</b>, and go to <b>Change your email</b>. The link that you have to press comes to the new address.</p><p>Don't you know your password either? Then <a href="/write">write to us</a>, and tell us the name of your shop and your new email address. When we are sure that it is you, we move your account to the new address.</p>
<h2>A helper should not get in any more</h2><p>Everybody who knows your password can open your shop. When a helper leaves, open <b>Account</b>, then <b>Change your password</b>. That signs out everybody else. Do questions also come to the helper's Telegram? Open <b>Telegram</b> in this app, and press <b>Remove</b> beside their name. If the name stands under "Get questions in your own Telegram", press <b>Stop sending them to me</b>.</p>
<h2>An order is wrong</h2><ol><li>Open <b>Requests</b>. Press <b>I can't</b> at a new one, or <b>Cancel it</b> at one that you confirmed.</li><li>In Telegram, the customer hears it at once. On your website, they read it only when they open the chat again. So call them when it is urgent.</li><li>Did you press the wrong button? Open the cancelled one under <b>Requests</b>, and press <b>Open it again</b>.</li></ol><p>Was the price wrong? Change it under <b>Products</b>. The next order uses the new price. Requests that are there already keep the old one.</p>
<h2>A customer wants money back</h2><p>Customers pay you directly, and this app never has their money. So a refund comes from you: send it from your own telebirr or bank account, and write down the number of that payment. Then cancel the request under <b>Requests</b>. If it was marked as paid, press <b>Money given back</b> there, and the customer is told.</p>
<h2>A customer complains</h2><p>Open <b>Chats</b> and read what the customer and the chat wrote. If their question still waits, reply under <b>Questions</b>, and the reply goes to the same chat. Do they want their name and phone number deleted? Then press <b>Delete their details</b> at their request.</p><p>Customers can also report a shop to us. A person reads that, and nothing happens to your shop by itself.</p>
<h2>The chat gave a wrong answer</h2><ol><li>Open <b>Chats</b>, and open that chat. Below the answer stands the fact it came from. Press it, then <b>Change this fact</b>.</li><li>Open <b>Try it</b>, and ask the same question again.</li></ol><p>On your website, customers can say that an answer was wrong. Then it also comes to you under <b>Questions</b>.</p>
<h2>The chat doesn't answer</h2><ul><li><b>It passes every question to you.</b> Open <b>Plan</b>. Your trial or plan may be over, or this month's answers are used up.</li><li><b>It passes some questions to you.</b> Then your facts don't say it yet. Reply once under <b>Questions</b>, and keep the reply as a fact.</li><li><b>Customers don't see the chat.</b> Open <b>Settings</b>. <b>Show the chat to customers</b> needs its tick, and the address of your website has to stand in the list.</li><li><b>Your bot in Telegram is silent.</b> Open <b>Telegram</b>. If something is wrong with the bot, the page says so, and you can connect it again.</li></ul><p>Sometimes the AI doesn't work for a short time. Then questions come to you, and the chat answers again by itself later.</p>`,
  },
});

// ---- Searching the guides
const plain = (s) => s.replace(/<[^>]*>/g, ' ').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&amp;/g, '&').replace(/\s+/g, ' ').replace(/ ([.,:;!?)።፣])/g, '$1').trim();
// Each part of a guide gets a place of its own, so that a link can lead right to it.
export const withPlaces = (body) => { let n = 0; return raw(String(body).replace(/<h2>/g, () => `<h2 id="p${++n}">`)); };
const EMPTY = new Set('a if it its much many this that there have has am get so but by about does did an and are at be can do does for from how i in is it me my not of on or the to what when where which who why will with you your ምን እንዴት እና ነው የት መቼ ማን akkam akkamitti maal eessa yoom fi kan'.split(' '));
// Words that owners use for something that the guides call by another name.
const SAME = [['telebirr', 'card', 'bank'], ['amharic', 'oromo', 'language', 'languages', 'translate'], ['price', 'cost', 'costs', 'money', 'fee'], ['lost', 'stolen', 'theft', 'thief'], ['complain', 'complaint', 'complaints', 'angry'], ['helper', 'employee', 'worker', 'assistant'], ['cancel', 'stop'], ['delete', 'remove', 'erase'], ['change', 'edit', 'correct', 'update'], ['phone', 'mobile', 'telegram'], ['wrong', 'mistake', 'bad', 'error'], ['order', 'request', 'buy', 'booking'], ['photo', 'picture', 'image'], ['website', 'site', 'wordpress', 'shopify', 'page'], ['qr', 'poster', 'print'], ['email', 'mail', 'emails', 'unsubscribe', 'spam', 'newsletter'], ['trial', 'free'], ['login', 'password', 'sign'], ['instagram', 'facebook', 'tiktok']];
const letters = (s) => s.toLowerCase().normalize('NFKC');
// The parts of the guides that fit best, in the reader's language. Plain word matching: an ending more or less still fits.
export function searchGuides(app, q) {
  const words = [...new Set(letters(q).match(/[\p{L}\p{M}\p{N}]+/gu) || [])].filter((w) => !EMPTY.has(w)).slice(0, 8), all = [];
  if (!words.length) return [];
  for (const [guide, g] of Object.entries(GUIDES)) {
    const name = T(g.title), body = String(g.body(app)).split('<h2>');
    body.forEach((s, i) => { const [head, rest] = i ? s.split('</h2>') : ['', s], text = plain(rest); if (text || head) all.push({ guide, name, at: i ? `p${i}` : '', title: i ? plain(head) : name, text: i ? text : `${T(g.about)} ${text}` }); });
  }
  const stem = (w) => (w.length > 6 ? w.slice(0, -2) : w.length > 4 ? w.slice(0, -1) : w), begins = (text, w) => { const at = [...letters(text).matchAll(/[\p{L}\p{M}\p{N}]+/gu)].find((m) => m[0].startsWith(w)); return at ? [at.index, at[0].length] : null; };
  for (const p of all) {
    p.score = 0; p.found = null; let fits = 0;
    for (const w of words) {
      const near = SAME.find((g) => g.includes(w)) || [], score = (x, k) => (begins(p.title, x) ? 6 * k : 0) + (begins(p.name, x) ? 2 * k : 0) + (begins(p.text, x) ? 2 * k : 0), own = score(stem(w), 1), other = own ? 0 : Math.max(0, ...near.map((x) => score(x, 0.5)));
      if (own || other) fits++;
      p.score += own || other; p.found ||= begins(p.text, stem(w)) || near.map((x) => begins(p.text, x)).find(Boolean) || null;
    }
    // A part that has all the words is worth more than one that has one of them twice.
    p.score *= fits / words.length;
  }
  return all.filter((p) => p.score > 0).sort((a, b) => b.score - a.score).slice(0, 8).map((p) => {
    const [at, len] = p.found || [0, 0], from = at > 70 ? p.text.indexOf(' ', at - 60) + 1 : 0, to = Math.max(at + len, p.text.length > from + 160 ? p.text.lastIndexOf(' ', from + 160) : p.text.length);
    return { guide: p.guide, name: p.name, at: p.at, title: p.title, start: (from ? '… ' : '') + p.text.slice(from, at), hit: p.text.slice(at, at + len), end: p.text.slice(at + len, to) + (to < p.text.length ? ' …' : '') };
  });
}
