// One page for each kind of shop: what customers may ask there, what the chat does with it, and what stays with the owner.
// Everything here is true for the app as it is. The answers are examples, and the page says so.
import { html } from '../html.js';
import { T, later } from '../i18n.js';
import { readyFor } from '../ready.js';
import { sampleFor } from './parts.js';

export const KINDS = later({
  'handmade-shops': { trade: 'crafts', title: 'A chat for shops that sell handmade things', about: 'Answers questions about sizes, materials, things made to order and delivery for shops that sell pottery, baskets, jewelry and gifts.',
    lead: 'Each piece is a little different, so people ask before they buy. The chat tells them what you wrote about sizes, materials and waiting times, and brings you the wishes that need your eye.',
    points: [['Made to order', 'Write down what you make to order, how long it takes and what is paid first. A wish you have not written about comes to you, in the customer\'s own words.'], ['Sizes and colors', 'Add a product with its sizes or colors, each with its own price. When the last one is sold, mark it, and the chat says so with the next question.'], ['Gifts from far away', 'People abroad may write in another language, and in the middle of the night. The chat answers from the same facts, and gives prices in your currency.']],
    stays: 'Whether a special wish can be made, and what it costs, is for you to say. The chat does not promise it.' },
  'clothes-shops': { trade: 'clothes', title: 'A chat for clothes and shoe shops', about: 'Answers questions about sizes, prices, returns and delivery for shops that sell clothes and shoes, on a website and in Telegram.',
    lead: '"Do you have it in 42?" is asked again and again. Add your list once, and the chat says which sizes there are, what they cost and what is sold out.',
    points: [['Each size with its price', 'One product can have many sizes, each with its own price and its own "sold out". You change it in one place.'], ['Returns, said the same way each time', 'Write your rule once: how many days, in which state, and who pays the way back. Everybody gets the same answer.'], ['Requests that you confirm', 'A customer picks a size, leaves a name and a number, and sends a request. Nothing is sold until you say yes.']],
    stays: 'The chat has not seen how a dress falls. When somebody asks whether it will suit them, that question comes to you.' },
  'restaurants-and-cafes': { trade: 'food', title: 'A chat for restaurants, cafes and bakeries', about: 'Answers questions about the menu, fasting food, opening hours, tables and delivery for restaurants, cafes and bakeries.',
    lead: 'People want to know whether you are open, what is on the menu today and whether there is fasting food. They ask when your hands are full. The chat answers from your menu and your hours.',
    points: [['The menu with its prices', 'Paste it or pick a table file. A dish that is finished for today is marked with one press.'], ['Open now, or not', 'The chat knows what time it is where you are, also in Ethiopian time. So it can say whether you are open now, and when you open again.'], ['Food to take away or to bring', 'Customers put dishes in a request, and plain code adds up the total. It reaches your phone, and you say yes or no.']],
    stays: 'For somebody with an allergy, the chat repeats only what you wrote about a dish. Write it down with care, and tell people to ask you before they eat.' },
  salons: { trade: 'salon', title: 'A chat for hair and beauty salons', about: 'Answers questions about prices and how long things take for hair and beauty salons, and takes requests for a day and time.',
    lead: 'You can\'t pick up the phone with scissors in your hand. The chat tells people what a cut or braids cost and how long it takes, and lets them ask for a day and time.',
    points: [['A request for a day and time', 'Write your hours, and customers pick from the times that are still free. You confirm each one, or you let it be confirmed by itself.'], ['How long to plan for', 'Write how long each thing takes, and what happens when somebody comes late. People then come at the right time.'], ['In your Telegram as well', 'With a bot of your own, people ask in Telegram, and you answer there with one reply.']],
    stays: 'The chat knows only the bookings that stand in it. When somebody books by phone, write it down there too, or two people may come at the same time.' },
  guesthouses: { trade: 'guesthouse', title: 'A chat for guesthouses and small hotels', about: 'Answers questions about rooms, prices, breakfast and the way from the airport for guesthouses and small hotels, in the guest\'s language.',
    lead: 'Guests write from other time zones and in other languages. The chat answers from your facts while you sleep, and guests can ask for the nights they want.',
    points: [['A request for nights', 'Write how many rooms of each kind you have. The guest picks the day, the nights and a room that is still free, and you say yes or no.'], ['Before the journey', 'From when they can come, where bags can stay, how to get to you from the airport: write it once, and nobody has to wait for it.'], ['Other languages', 'You write in one language. The chat answers in the language of the question, and shows guests that it is an AI.']],
    stays: 'The chat knows only the bookings that stand in it, so write down those from the phone and from other websites too. It takes no payment: guests pay you directly.' },
  'phone-shops': { trade: 'electronics', title: 'A chat for phone and electronics shops', about: 'Answers questions about prices, warranty, repairs and used devices for shops that sell phones, laptops and other electronics.',
    lead: 'Prices change every week, and people ask for the exact model. Change the price once, and the chat uses the new one with the next question.',
    points: [['Exact models', 'Give each model its own line, with its memory, color and price. A question about one of them then finds its own price.'], ['Warranty and repairs', 'Say what is covered, for how long, and what a new screen costs. The chat repeats it, with your numbers and no others.'], ['Used or new', 'Write it on each device. Then nobody drives across the city for something else than they expected.']],
    stays: 'What is wrong with a broken phone can\'t be seen in a chat. Such questions come to you, with the customer\'s email address if they left one.' },
  pharmacies: { trade: 'pharmacy', title: 'A chat for pharmacies', about: 'Answers questions about opening hours, prescriptions and which products are there for pharmacies. It gives no medical advice of its own.',
    lead: 'Are you open on Sunday? Do I need a prescription? Can you get it for tomorrow? The chat answers these from your facts, so that you have time for the people in front of you.',
    points: [['Hours and night duty', 'Add the days on which you are open longer. The chat knows today\'s date and says what is true today.'], ['What is there', 'Keep a short list of what people ask for, with its price. When something is missing, mark it, or say how long it takes to get it.'], ['Paper from the doctor', 'Write for which medicines people have to bring it. They then come with it the first time.']],
    stays: 'The chat gives no advice of its own on which medicine to take, or how much. A question about somebody\'s health that your facts don\'t answer goes to you. In an emergency, people should call for help and not write in a chat.' },
});
export function kindPage(k, { start, inside, currency }) {
  const go = html`<a class="btn go" href="${start}">${inside ? T('My shop') : T('Start free')}</a>`;
  const v = KINDS[k], list = readyFor({ trade: v.trade }), own = list.filter((q) => q.key.includes('-')), all = list.filter((q) => !q.key.includes('-'));
  const pairs = (qs) => html`<dl class="asks">${qs.map((q) => html`<div><dt>${q.ask}</dt><dd>${sampleFor(q.sample, currency)}</dd></div>`)}</dl>`;
  return html`<div class="wrap prose"><p><a href="/for">All kinds of shops</a></p><h1>${T(v.title)}</h1><p class="lead">${T(v.lead)}</p><p class="row">${go}<a class="btn" href="/#demo-chat">Try the chat</a></p>
<h2>What it does for you</h2><ul class="lines">${v.points.map(([a, b]) => html`<li><b>${T(a)}</b>${T(b)}</li>`)}</ul>
<div class="note"><p><b>What stays with you.</b> ${T(v.stays)}</p></div>
<h2>What people may ask in a shop like yours</h2><p>Each question comes with an example of a clear answer. Write your own instead of it, with your own numbers. You find the same list in the app, and each answer you give there becomes a fact.</p>${pairs(own)}
<h3>And in every shop</h3>${pairs(all)}
<h2>How you begin</h2><ol><li>Make an account. You need an email address, and no card.</li><li>Let it read your website or a price list, or answer the questions above. You check everything before it is saved.</li><li>Ask it something yourself, and then share the link with your customers.</li></ol><p>More about it: <a href="/guides/facts">how to write good facts</a>, <a href="/guides/products">products and requests</a> and <a href="/pricing">prices</a>.</p>
<p class="row">${go}</p></div>`;
}
