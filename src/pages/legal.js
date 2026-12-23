// Drafts. They describe what the app really does, but a lawyer or the owner must review them before launch.
import { html } from '../html.js';
import { INVITE_PRIVACY, INVITE_TERMS } from '../invites.js';
import { PLANS, TRIAL_DAYS } from '../plans.js';
import { T, lang, later } from '../i18n.js';
const n = (x) => x.toLocaleString('en-US');

const draft = () => html`<div class="draft" role="note"><div class="wrap"><p>Draft for review. The owner of this website has not approved this page yet.</p></div></div>`;
// The English text is the one that counts. The translations say so.
const binding = () => lang() !== 'en' && html`<div class="wrap prose"><div class="note"><p>This is a translation, to help you read. The English text is the one that counts. <a href="?lang=en">Read it in English</a></p></div></div>`;
const banner = (app) => html`${app.config.legalReviewed ? '' : draft()}${binding()}`;
const who = (app) => app.config.companyName || '[your name or company]';
// Added by itself while a yearly plan is on sale. Admin shows it to the app's owner before that.
export const YEAR_TERMS = later('A plan that you pay for a whole year is different: it renews every year until you cancel, and then runs until the end of the year you paid for. The AI answers and posts still count by the month.');
const mail = (app) => app.config.supportEmail || '[your support email]';
const place = (app) => app.config.legalCountry || '[your country]';

export const privacy = (app) => html`${banner(app)}<div class="wrap prose"><h1>Privacy</h1>
<p>${app.config.appName} is run by ${who(app)} in ${place(app)}. This page says what we keep, why, and for how long.</p>
<h2>If you ask a question in a shop's chat</h2>
<p>The shop decides what its chat is for, and we handle your chat on the shop's behalf.</p>
<ul><li>We keep your questions, the answers, and the time. We don't ask for your name.</li><li>If you write to a shop's Telegram bot, we also keep the number of your Telegram chat, so that the answer can reach you.</li><li>If you want the reply by email, we keep the address you type, and the shop can see it.</li><li>We use your internet address for a short time in memory to stop abuse. We don't store it with your chat.</li><li>Your browser keeps a code that lets you see your own chat again. It isn't used to follow you on other websites.</li><li>Chats are deleted ${app.config.chatRetentionDays} days after the last message. Questions that the shop has to answer are deleted with them. If a shop saves its reply as a fact, that fact stays.</li></ul>
<p>Please don't type private details, such as card numbers or health information, into a chat.</p>
<h2>If you send a request to a shop</h2>
<p>A request is an order, or a day and time that you ask for. The shop decides about it, and we handle it on the shop's behalf.</p>
<ul><li>We keep what you asked for, your name, your phone number, the place and your note. The shop sees them in its account, by email, and in its own Telegram.</li><li>We delete the name, phone number, place and note 30 days after the request is done or cancelled, and 90 days after you made it at the latest. What was asked for and its value stay without them, for the shop's report.</li><li>Copies in the shop's own email and Telegram are in the shop's hands.</li><li>If you stop in the middle of a request in Telegram, what you wrote is deleted after about two days.</li><li>We don't ask for card or bank details, and a request that seems to hold a card number is not saved.</li><li>The AI service does not get your request.</li></ul>
<h2>If you have an account</h2>
<ul>${app.invites.on() && html`<li>${T(INVITE_PRIVACY)}</li>`}<li>We keep your email address, a scrambled form of your password, your shop's facts and settings, your posts, and how much you use.</li><li>The photo in a post is deleted 90 days after the post went out, or earlier if your space for photos is full.</li><li>If you connect Telegram, we keep your bot's token in encrypted form, and the number of your own Telegram chat if you want questions there.</li><li>We keep these until you delete them or your account. Backups are deleted after 7 days.</li><li>After you delete your account, we keep one scrambled code made from your email address, so that each mailbox gets one free trial. The address can't be read from it.</li></ul>
<h2>Who else handles the information</h2>
<ul><li><b>The AI service</b> gets the question, the last few messages of that chat, and the shop's facts, to write the answer.</li><li><b>The email service</b> gets the address and text of each email we send.</li><li><b>Polar</b> sells the plans and handles payments. We never see card numbers.</li><li><b>Telegram</b> gets the posts that shops plan for it, and carries the messages between you and a shop's bot.</li><li><b>Our hosting company</b> stores the data. ${app.config.hosting ? T`It is ${app.config.hosting}.` : '[Name the company and the country where the server is.]'}</li>${app.setup.get().outside && html`<li><b>An outside storage company</b> may keep copies of our backups, so that nothing is lost if our server breaks. Each copy is locked before it leaves our server, and the company can't read it. We delete each copy after about 7 days.</li>`}</ul>
<p>We don't sell personal information, and we don't show ads.</p>
<h2>Cookies</h2><p>We use one cookie, to keep you signed in to your account. The chat box sets no cookies.</p>
<h2>Your choices</h2><p>In your account you can download everything we keep for you, and delete your account. If you used a shop's chat, ask that shop, or write to us at ${mail(app)}. Depending on where you live, you may also have the right to complain to a data protection office.</p>
<h2>Changes</h2><p>We put changes on this page, and email account holders about important ones. Last changed: ${app.config.legalDate || '[date]'}.</p></div>`;

export const terms = (app) => html`${banner(app)}<div class="wrap prose"><h1>Terms</h1>
<p>These terms are between you and ${who(app)} in ${place(app)}, who runs ${app.config.appName}. By making an account, you agree to them.</p>
<h2>What you get</h2><p>A chat box that answers questions from facts you write, and a planner for social posts. Your plan sets how many answers, websites and posts you get each month.</p>
<h2>AI answers can be wrong</h2><p>We check each answer against your facts, but we can't promise that every answer is right. You are responsible for the facts you write, for checking what the chat says, and for what you tell your customers. Don't use the chat for medical, legal, financial or emergency advice.</p>
<h2>What you may not do</h2><ul><li>Break the law, mislead people, or pretend to be someone else.</li><li>Send spam, or post to channels you don't run.</li><li>Collect private details that you don't need.</li><li>Attack the service, get around its limits, or resell it without our written agreement.</li></ul><p>We may pause an account that does these things. We tell you why, unless the law stops us.</p>
<h2>Free trial and payment</h2><ul><li>The trial lasts ${TRIAL_DAYS} days and includes ${PLANS.trial.answers} AI answers. It ends by itself, and nothing is charged.</li><li>There is also a limit for one day, so that one account can't slow the service down for everyone. It is ${PLANS.trial.day} AI answers in the trial, and a fifth of the month's answers on a paid plan${app.sale.list().length ? ` (${app.sale.list().map((k) => T`${n(PLANS[k].day)} on ${PLANS[k].name}`).join(', ')})` : ''}. It counts for your whole account, also when you have several shops. After that, the chat passes questions to you until the next day begins (midnight UTC).</li><li>Paid plans renew every month until you cancel. Polar is the seller and takes the payment.</li>${app.sale.years().length > 0 && html`<li>${T(YEAR_TERMS)}</li>`}${app.invites.on() && html`<li>${T(INVITE_TERMS)}</li>`}<li>You can cancel at any time. The plan then runs until the end of the month you paid for.</li><li>${app.config.refunds || '[Refunds: write your own rule here, for example a full refund within 14 days of the first payment.]'}</li><li>We tell you by email at least 30 days before a price goes up.</li></ul>
<h2>Your content</h2><p>Your facts, chats and posts stay yours. You let us store and use them only to run the service for you. You can download them or delete them at any time.</p>
<h2>Social networks</h2><p>Posts go through other companies' services, such as Telegram. They can refuse a post or change their rules. We show you when a post did not go out.</p>
<h2>If something goes wrong</h2><p>We work to keep the service running, but it can be down at times. As far as the law allows, we aren't liable for lost sales or other indirect losses, and our total liability is limited to what you paid in the last 12 months. Nothing here takes away rights that the law gives you as a consumer.</p>
<h2>Ending</h2><p>You can delete your account at any time. We may close the service with at least 30 days' notice by email.</p>
<h2>Law</h2><p>The law of ${place(app)} applies. Questions: ${mail(app)}. Last changed: ${app.config.legalDate || '[date]'}.</p></div>`;
