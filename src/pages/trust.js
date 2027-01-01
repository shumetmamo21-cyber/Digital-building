// Two public pages: how an answer is checked, and what keeps a shop's data safe. They say only what the app really does.
import { html } from '../html.js';
import { icon } from './parts.js';
import { T } from '../i18n.js';

export const howPage = ({ start, twice, third }) => html`<div class="wrap prose"><h1>How answers are checked</h1><p class="lead">A wrong price costs you more than a slow reply. So an answer goes through these steps before a customer sees it. It can still be wrong, and this page says how.</p>
<ol class="steps one">
<li><b>Some questions go straight to you</b>Questions that look like they are about somebody's health do. For some clear signs of danger, the chat says at once to call for help. It doesn't know every sign, so it is no emergency service.</li>
<li><b>The AI gets only this</b>It gets the question, the last messages of that chat, your facts and your products. It is told to use nothing else, and to say so when the answer isn't there.</li>
<li><b>Plain code checks the details</b>Every price, time, date, phone number and link has to stand in the facts that were used. When the app notices that two facts disagree, or that a time can be read in two ways, the answer stops.</li>
${twice && html`<li><b>The AI looks a second time</b>In a step of its own, it compares the finished answer with your facts. When it finds something that isn't there, the answer isn't sent.</li>`}
${third && html`<li><b>And a third time, in another way</b>At the same moment, it writes down what was asked, which fact decides that, and what the answer says. When these don't match, the answer isn't sent.</li>`}
<li><b>When a check fails, the question comes to you</b>The AI may try once more, with the same checks. If that fails too, the customer reads that the question went to the shop, and you see why it came to you.</li></ol>
<h2>What can still go wrong</h2><ul>
<li>A fact that is old or wrong gives a wrong answer. The checks compare with your facts, not with the world.</li>
<li>The AI can misunderstand a question, above all a short one, one with spelling mistakes, or one that mixes languages.</li>
<li>The app may not notice that two of your facts disagree.</li>
<li>It can pass a question to you although the answer was there.</li></ul>
<p>So the chat box tells every customer that its answers are automatic and can be wrong. There, one press says that an answer was wrong, and you see it. In Telegram, the bot says so at the start, and has no such button.</p>
<h2>Orders</h2><p>The AI never takes an order. The customer picks from your list, plain code adds up the total, and it counts only when you confirm it.</p>
<h2>How we test it</h2><p>We ask the real AI more than 400 test questions about made-up shops, most of them in English, some in Amharic, Afaan Oromo and other languages. It doesn't get all of them right. What goes wrong there shows us what to make better.</p>
<h2>What you can do</h2><p>Short, clear facts give the best answers. Ask your own chat on the page "Try it" before you share it, and read what customers asked. <a href="/guides/facts">How to write good facts</a></p>
<p><a class="btn go" href="${start}">${start === '/app' ? T('Open my shop') : T('Start free')}</a></p></div>`;

export const safetyPage = ({ config, card, cards = true }) => html`<div class="wrap prose"><h1>${card ? T('Safety and contact') : T('Safety')}</h1><p class="lead">${card ? T('What the app does to keep your shop and your customers safe, and where to write when something is wrong.') : T('What the app does to keep your shop and your customers safe.')}</p>
<h2>Your shop and your customers</h2><ul>
<li><b>Each shop on its own.</b> An account sees only its own shops, chats and requests. Automatic tests try to reach another shop's data each time the app changes, to check that they can't. Whoever runs this app can reach the data, to keep it working.</li>
<li><b>We delete customers' details.</b> The name, phone number, place and note in a request are deleted 30 days after it is finished, and 90 days after it was sent at the latest. Chats are deleted ${config.chatRetentionDays} days after their last message. Copies in the shop's own email and Telegram stay there.</li>
<li><b>The AI service doesn't get the order form.</b> It gets what a customer types in the chat, the last messages there, and the shop's facts and products. It also gets a text or a website when you ask it to find facts in it, and your facts when you ask for a post.${config.ai.photoList && ` ${T('It also gets the photo when you take one of your price list. We delete that photo after 24 hours at the latest.')}`}</li>
<li><b>No ads.</b> We don't show ads, and we don't sell personal information.</li></ul>
<h2>Your account</h2><ul>
<li><b>Passwords.</b> We keep only a scrambled form of your password, which can't be turned back. A long password is still harder to guess.</li>
<li><b>Your Telegram bot.</b> Its key is kept in encrypted form.</li>
<li><b>Copies.</b> Every day the app makes a copy of its data, and it keeps the last 7.</li>
${cards && html`<li><b>Card payments.</b> Polar, a payment company, handles them. We never see your card number.</li>`}
<li><b>Your data is yours.</b> You can download it or delete your account at any time, on the page "Account". Photos are not in the download, so save those yourself.</li></ul>
<h2>If somebody may know your password</h2><p>Change it on the page "Account". All your other devices are signed out at once. If you can't sign in any more, <a href="/forgot">get a new password by email</a>.</p>
${card && html`<h2>If you find a weak spot</h2><p>Please write to us before you tell others. Say what you did and what you saw, and don't try it on somebody else's shop.</p>${card}`}
<p>More about your data: <a href="/privacy">Privacy</a>. More about the answers: <a href="/how">How answers are checked</a>.</p></div>`;
// The short version on the front page.
export const checks = () => html`<ul class="checks3">
<li><span class="tile">${icon('facts')}</span><div><b>Only your facts</b><p>The AI may use what you wrote down, and nothing it knows from elsewhere.</p></div></li>
<li><span class="tile">${icon('search')}</span><div><b>Numbers are checked by plain code</b><p>Every price, time, phone number and link has to stand in the facts it used. If one doesn't, the question goes to you.</p></div></li>
<li><span class="tile">${icon('check')}</span><div><b>A second look</b><p>The AI then checks the answer against your facts again.</p></div></li>
<li><span class="tile">${icon('warn')}</span><div><b>It can still make mistakes</b><p>No AI is always right. The chat tells customers so.</p></div></li></ul>`;
