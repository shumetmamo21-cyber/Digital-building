import { html } from '../html.js';
import { NETWORKS } from '../posts.js';
import { PLANS, TRIAL_DAYS } from '../plans.js';
import { T, later } from '../i18n.js';

const snippet = (app) => `<script src="${app.config.baseUrl}/widget.js" data-shop="YOUR-KEY" async></script>`;
export const GUIDES = later({
  start: {
    title: 'Get started', about: 'From a new account to a working chat, in five steps.',
    body: () => html`<ol><li><b>Add your shop.</b> Give its name, website and time zone.</li><li><b>Answer seven quick questions.</b> Opening hours, delivery, prices and so on. Each answer becomes a fact, and you can skip any of them.</li><li><b>Open Try it</b> and ask what a customer would ask. You see which facts each answer used.</li><li><b>Open Share the chat.</b> Paste one line into your site, share your chat link, or print a poster with a code to scan. You can also let your own Telegram bot answer.</li><li><b>Check Questions</b> each day. Reply once, and keep the reply as a fact.</li></ol>`,
  },
  facts: {
    title: 'Write good facts', about: 'Clear facts give right answers. Here is how to write them.',
    body: () => html`<p>The chat knows only what you write. It doesn't guess, so a missing fact becomes a question for you.</p>
<h2>Four rules</h2><ol><li><b>One subject for each fact.</b> Keep delivery and returns apart.</li><li><b>Give the numbers.</b> "Delivery in the city costs 150 birr and takes 1 to 2 days" is better than "Delivery is fast and cheap".</li><li><b>Say the conditions.</b> "Returns within 7 days, unused, with the receipt."</li><li><b>Don't write two different answers.</b> If two facts disagree, the chat passes the question to you.</li></ol>
<h2>Example</h2><p><b>Subject:</b> Delivery<br><b>Fact:</b> We deliver anywhere in Addis Ababa in 1 to 2 days for 150 birr. Other cities take 3 to 5 days and cost 300 birr.</p>
<h2>Use what you already have</h2><p>Open <b>Facts</b>, then <b>Find facts in my text or website</b>. Paste a price list or a message you send often, or give the address of one page of your website. The AI makes a list, and you check it before anything is saved.</p>
<h2>Which language?</h2><p>Write in the language you know best. The chat answers in the customer's language. For names of products and places, add the spelling your customers use.</p>
<h2>Prices that change</h2><p>Change the fact when the price changes. The next answer uses the new price at once.</p>
<h2>Don't write secrets</h2><p>Anything in a fact can be told to a customer. Leave out passwords, private phone numbers and what you pay your suppliers.</p>`,
  },
  products: {
    title: 'Products and requests', about: 'Exact prices in the chat, and orders that you confirm.',
    body: () => html`<h2>Add what you sell</h2><p>Open <b>Products</b>. Add one with its price, or press <b>Add a whole list</b> and paste your price list, one product on each line. A table file from Excel or Google Sheets works too. You check everything before it is saved.</p>
<p>A product can have sizes or kinds, each with its own price. The chat uses these prices exactly. When something is gone, press <b>Mark as sold out</b>, and the chat says so from the next question on.</p>
<h2>Let customers order</h2><p>On the same page, tick <b>Order products</b>. A button then shows in your chat box and in your Telegram bot. Customers pick what they want and leave a name, a phone number and a place. The app adds up the total with your prices of that moment.</p>
<h2>A day and time, or a stay</h2><p>For a salon, a clinic or a restaurant, tick <b>Ask for a day and time</b>. For a guesthouse, tick <b>Ask for a stay</b>.</p>
<h2>It is a request until you confirm it</h2><ol><li>The request comes to <b>Requests</b>, to your email, and to your Telegram if it is connected.</li><li>Press <b>Confirm</b>, or say that you can't. The customer sees it in the chat.</li><li>When everything is delivered and paid, press <b>It is done</b>. Your report then counts its value.</li></ol><p>The app takes no payment for you. Agree with the customer how they pay, as you do today.</p>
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
<h2>No website</h2><p>Share your chat link in your Telegram, Instagram or Facebook profile. It is a page with only your chat on it. You can also print a poster with a code to scan, for your door or counter.</p>
<h2>If the chat doesn't show</h2><ul><li>Check the website list in Settings, and that the chat is turned on.</li><li>Clear your website's cache, then reload the page.</li><li>If your site has a content security policy, allow <code>${app.config.baseUrl}</code> in <code>script-src</code> and <code>connect-src</code>.</li></ul>`,
  },
  bot: {
    title: 'Answer customers on Telegram', about: 'Your own bot answers from your facts, and brings the rest to you.',
    body: () => html`<p>Customers write to your bot the way they write to a friend. It gives the same checked answers as the chat box.</p>
<h2>Make your bot</h2><ol><li>In Telegram, open <b>@BotFather</b>. Check for the blue tick next to its name.</li><li>Send <code>/newbot</code>. Pick a name, then a username that ends in "bot".</li><li>Copy the token it sends you.</li><li>In this app, open <b>Telegram</b> and paste the token. Your bot answers from then on.</li></ol>
<h2>Get questions on your own phone</h2><p>On the same page, press <b>Send questions to my Telegram</b>, then <b>Start</b>. When the bot doesn't know something, the question comes to you. Use Telegram's Reply on that message, and the customer gets your answer. One more press saves it as a fact.</p>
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
    body: () => html`<h2>Free trial</h2><p>${TRIAL_DAYS} days and ${PLANS.trial.answers} AI answers, without a card. Nothing is charged when it ends. Your chat then passes every question to you.</p>
<h2>Start or change a plan</h2><p>Open <b>Plan</b> and pick one. Polar, the payment company, takes the payment on its own page. When you change plans in the middle of a month, Polar works out the difference.</p>
<h2>Cancel</h2><p>Open <b>Plan</b>, then <b>Cancel, invoices and card</b>. The plan runs until the end of the month you paid for.</p>
<h2>If a payment fails</h2><p>Your plan keeps working for 7 days while you update your card. After that, your chat passes every question to you until the payment goes through.</p>`,
  },
});
