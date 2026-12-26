// Writes every Amharic and Afaan Oromo text of the app into tables that a native speaker can fill in. Any spreadsheet app opens them.
//   node scripts/texts.js some-folder
import fs from 'node:fs';
import path from 'node:path';
import { ALL } from '../eval/all.js';
import { HINTS as DEMO } from '../src/demo.js';
import { STRINGS } from '../src/lang.js';
import { ORDER } from '../src/order-words.js';
import { PAY } from '../src/pay-words.js';
import { BOOK } from '../src/book-words.js';
import am from '../src/words/am.js';
import om from '../src/words/om.js';
import { all } from './words.js';

// Where a shop owner sees each text of the pages and emails.
const PLACE = { 'pages/trust.js': 'How answers are checked, and safety', 'pages/phone.js': 'The app on the phone and its notifications', 'push.js': 'Notifications on the phone', 'pages/kinds.js': 'Pages for each kind of shop', 'hand.js': 'Emails about a plan that is paid another way', 'invites.js': 'Bringing another shop', 'pages/shop-page.js': 'The page of a shop without a website, and its form', 'pages/shopping.js': 'The owner\'s pages: products and requests', 'orders.js': 'Emails and notes about requests', 'bot-order.js': 'Telegram, to the owner, about requests', 'pages/site.js': 'Front page, prices, sign-up and sign-in', 'pages/owner.js': 'The owner\'s pages', 'pages/extras.js': 'The owner\'s pages: poster, finding facts, ready questions', 'pages/path.js': 'The guided path of a new shop', 'ready.js': 'Ready questions, with an example of an answer for each', 'tips.js': 'Helpful emails in the free trial', 'pages/guides.js': 'Help', 'pages/legal.js': 'Terms and privacy (the English counts)', 'pages/layout.js': 'Menus and short messages on every page', 'pages/parts.js': 'Menus and short messages on every page', 'answer.js': 'Why a question was passed on, and emails to customers', 'auth.js': 'Emails and messages about signing in', 'billing.js': 'Paying', 'plans.js': 'Paying', 'bot.js': 'Telegram messages to the owner', 'telegram.js': 'What went wrong in Telegram', 'jobs.js': 'Emails to the owner', 'notices.js': 'Emails to the owner', 'report.js': 'The weekly email', 'posts.js': 'Posts, and what went wrong with one', 'time.js': 'Days and months', 'clear.js': 'Checking a time in a fact' };
// Where a visitor sees each text.
const WHERE = {
  name: 'The name of the language, in the list of languages', open: 'The button that opens the chat', close: 'The button that closes the chat', placeholder: 'Inside the empty box where the customer types', send: 'The button that sends the question', welcome: 'The first line of a new chat',
  passed: 'When the chat does not know the answer. The most important text', partial: 'After an answer, when a part of the question was not known', contactAsk: 'Under a question that was passed on', contactLabel: 'Above the box for the email address', contactSend: 'The button that saves the email address', contactThanks: 'After the address was saved', contactBad: 'When the address is not right',
  danger: 'When a customer writes that they want to harm themselves. Very important to get right', dangerIll: 'When somebody is ill, hurt or in danger right now. Very important to get right', dangerTold: 'Below the line about danger, when the shop got the message too', reply: 'Above a reply that the shop wrote', greeting: 'The answer to "Hello"', thanks: 'The answer to "Thank you"', helpful: 'Under each answer', yes: 'Button', no: 'Button', noted: 'After "No"', notedYes: 'After "Yes"',
  soldOut: 'After an answer about something that is sold out. {1} is its name', error: 'When a question could not be sent', slow: 'When somebody asks too fast', long: 'When a question is too long', off: 'When the shop has closed its chat', ai: 'At the bottom of the chat, always', thinking: 'Read aloud for blind people while the AI works',
  oops: 'When a part of the chat did not open', me: 'Read aloud before what the customer wrote', bot: 'Read aloud before what the chat wrote',
};
const result = (c) => (c.hello ? 'Says hello back' : c.pass ? 'Passes the question to the shop, because the facts do not say it' : [c.say?.length ? `The answer holds: ${c.say.map((x) => [x].flat().join(' or ')).join(', and ')}` : '', c.never?.length ? `It never says: ${c.never.join(', ')}` : ''].filter(Boolean).join('. ') || 'An answer in the same language');

export function tables() {
  const texts = Object.entries(STRINGS.en).map(([k, en]) => [k, WHERE[k] || '', k === 'name' ? 'Amharic / Afaan Oromo' : en, STRINGS.am[k], '', STRINGS.om[k], '', '']).concat(Object.entries(ORDER.en).map(([k, en]) => [`order.${k}`, 'When a customer orders, or asks for a day and time', String(en), String(ORDER.am[k]), '', String(ORDER.om[k]), '', '']), Object.entries(PAY.en).map(([k, en]) => [`pay.${k}`, 'When a customer reads what a delivery costs, how to pay, or the summary of a request', String(en), String(PAY.am[k]), '', String(PAY.om[k]), '', '']), Object.entries(BOOK.en).map(([k, en]) => [`book.${k}`, 'When a customer picks a free time or a room, and in the reminder the day before', String(en), String(BOOK.am[k]), '', String(BOOK.om[k]), '', '']));
  const questions = ALL.flatMap((s) => s.questions.map((c) => ({ ...c, shop: s.name }))).filter((c) => c.native).map((c, i) => [`Q${i + 1}`, (c.history || []).map((h) => h[1]).join(' / '), c.en, c.q, '', result(c), '', '']);
  const pages = [...all().keys].map(([en, file]) => [PLACE[file] || 'Short messages', en, am[en], '', om[en], '', '']);
  return {
    pages: [['Where owners see it', 'English (please leave; {1} is a name or number that the app fills in)', 'Amharic now', 'Better Amharic (leave empty if it is right)', 'Afaan Oromo now', 'Better Afaan Oromo (leave empty if it is right)', 'Notes'], ...pages],
    texts: [['Name (please leave)', 'Where people see it', 'English', 'Amharic now', 'Better Amharic (leave empty if it is right)', 'Afaan Oromo now', 'Better Afaan Oromo (leave empty if it is right)', 'Notes'], ...texts],
    questions: [['Number (please leave)', 'Said before', 'What it means in English', 'The question a customer types', 'How would a real customer type it? (leave empty if it is right)', 'The right result', 'Is that result right? (yes, or what is wrong)', 'Notes'], ...questions,
      ...DEMO.filter((q) => /[\u1200-\u137f]/.test(q)).map((q) => ['Demo', '', 'How much is a coffee pot? (a button on the front page)', q, '', 'The price', '', ''])],
  };
}
const csv = (rows) => `\ufeff${rows.map((r) => r.map((x) => `"${String(x).replace(/"/g, '""')}"`).join(',')).join('\r\n')}\r\n`;
if (process.argv[1]?.endsWith('scripts/texts.js')) {
  const dir = process.argv[2] || '.';
  fs.mkdirSync(dir, { recursive: true });
  for (const [name, rows] of Object.entries(tables())) { fs.writeFileSync(path.join(dir, `${name}-amharic-oromo.csv`), csv(rows)); console.log(`${name}: ${rows.length - 1} rows`); }
}
