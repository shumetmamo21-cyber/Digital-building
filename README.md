# Melsi (working name)

An app for small shops, sold by the month.

- **Answers:** a chat box for any website, added with one line, and the shop's own Telegram bot. Both answer from the shop's own facts, in the visitor's language. What it doesn't know goes to the shop's owner.
- **Posts:** a planner that posts to Telegram by itself, and emails a reminder for the other networks.

**The plan:** [PLAN.md](PLAN.md). **Start here:** [LAUNCH.md](LAUNCH.md) has your steps and costs. [PROGRESS.md](PROGRESS.md) says what works, what was tested, and what was not. The files that begin with REPORT are the reports for the planner. [PRIVACY-DRAFT.md](PRIVACY-DRAFT.md) holds sentences that the owner still has to approve. [GROWTH.md](GROWTH.md) says how much this server can carry, and what comes after.

## Run it on a computer

You need Node 22.13 or newer.

```
npm ci
npm run dev
```

Open http://localhost:3000. With no settings, a stand-in replaces the AI and emails are written to the screen.

| Command | What it does |
|---|---|
| `npm test` | All automatic tests, a few minutes |
| `npm run test:browser` | The same app in real Chrome and Safari engines, on desktop and phone sizes. Run `npx playwright install` once first. |
| `npm run eval` | The accuracy test. With a real AI key it costs about 45 cents for each round. |

GitHub runs the first two, and builds the container, at every change. `node scripts/frozen.js` says whether a file that the answers use was changed since they were last counted. Then the real tests have to run again.

## How an answer is made

1. The AI gets the shop's facts and the question, and chooses the facts that answer it. With "Exact words" on, which is how the app starts, the answer is a set sentence from plain code or the shop's own sentence. Only where neither fits, the AI writes in its own words.
2. Plain code checks that each number, time, price, currency, phone number and link in the answer stands in those facts.
3. The AI checks the answer against the facts a second time. At the same moment it takes a third look in another way, unless that is switched off.
4. If any step fails, the visitor is told that the question went to the shop, and the owner gets it.

This makes wrong answers rare, not impossible.

## Where things are

| Folder | What |
|---|---|
| `src/answer.js`, `src/guard.js`, `src/ai/` | Answers and their checks |
| `src/posts.js`, `src/telegram.js` | The post planner |
| `src/bot.js` | The shop's Telegram bot |
| `src/clock.js`, `src/calendar.js`, `src/clear.js` | Both clocks and both calendars: each time and date of a fact in one clear form |
| `src/meaning.js`, `src/money.js`, `src/digits.js` | Prices as they are meant: per kilo, from, old price, conditions, 60 kinds of money, and digits of other scripts |
| `src/claims.js` | Promises that no fact speaks of, days of the week, hidden links |
| `src/why.js` | Why a question went to the owner, in plain words |
| `src/lang.js`, `src/i18n.js`, `src/words/` | The eight languages of the chat, and the pages in Amharic and Afaan Oromo |
| `src/facts.js`, `src/health.js` | Facts that disagree or are out of date, and questions about health |
| `src/payers.js` | Tells the owner when the fifth real customer has paid |
| `src/webpage.js` | Reads up to six pages of a shop's website, to find facts in them |
| `src/ready.js` | Ready questions for each kind of shop, and which of them its facts cover |
| `src/tips.js` | The helpful emails of the free trial |
| `src/exact.js`, `src/left.js`, `src/given.js` | Exact words: who writes the answer, what it must not leave out, and when the same answer may be given again without the AI |
| `src/everyday.js`, `src/belongs.js`, `src/anchors.js`, `src/howmany.js`, `src/yesno.js`, `src/shut.js`, `src/sold.js` | More checks by plain code: every word of a weaker language, whose price or day it is, amounts, yes for no, closed days, and sold out |
| `src/photo-list.js`, `src/pages/photo-list.js` | A photo of a price list becomes products that the owner checks. Off until the app's owner switches it on |
| `src/bot-shop.js` | The owner runs the shop from Telegram with /shop |
| `src/waits.js`, `src/pages/wait.js` | "Tell me when it is back" |
| `src/customers.js`, `src/pages/customers.js` | The list of a shop's customers, with private notes, and deleting one person |
| `src/first-shops.js`, `src/hand-texts.js`, `src/pages/admin-first.js` | The way to the first ten shops, and the texts to send by hand |
| `src/runs.js`, `src/results.js`, `src/fingerprint.js`, `src/fresh.js`, `src/pages/admin-tests.js` | Results of the tests, when a result is too old, and the file of fresh questions ([FRESH-SET.md](FRESH-SET.md)) |
| `src/pages/path.js` | The guided path of a new shop |
| `src/setup.js`, `src/restore.js` | The Setup page, backup and restore |
| `src/billing.js`, `src/plans.js`, `src/usage.js` | Plans, Polar, and the fair daily AI limit |
| `src/transfer.js`, `src/pages/admin-transfer.js` | Plans that shops pay by telebirr or bank, and the page where the app's owner says that the money came |
| `src/today.js`, `src/support.js` | What needs the app's owner today, and messages and reports with their answers |
| `src/getpaid.js`, `src/bookings.js`, `src/pages/holiday.js` | How a shop gets paid by its customers, bookings with hours and rooms, and closed days |
| `src/shop-page.js`, `src/truth.js` | The page of a shop, and where it and the facts say different things |
| `src/danger.js` | Somebody in danger reads first to call for help |
| `src/prepared.js`, `src/worth.js`, `src/push.js` | Shops that are filled for somebody, what the chat brought in, and notifications on a phone |
| `src/hand.js`, `src/invites.js` | Plans that are paid another way, and a free month for an invitation |
| `src/numbers.js`, `src/report.js` | The numbers for the app's owner, and the weekly report for each shop |
| `src/jobs.js`, `src/email.js`, `src/limits.js` | Work in the background, emails that wait and try again, limits for each visitor |
| `src/sale.js`, `src/ai/price.js` | Which plans are for sale, and what each costs in AI |
| `src/testers.js` | Private sign-up links |
| `src/check.js`, `src/try-copy.js`, `src/pages/admin-check.js` | "Check everything", the one next step, and the backup that is made only to see that it opens |
| `src/rehearsal.js` | The made-up account with which the app's owner plays through the app once |
| `src/paying.js` | The price and the sentences about paying, the same on every page and in every email |
| `src/alerts.js`, `src/letters.js`, `src/notices.js` | Alerts to the app's owner, news to all account holders, and emails about one account |
| `src/totp.js` | Two-step sign-in |
| `src/outside.js` | The daily copy in outside storage, and bringing it back |
| `src/pages/` | All pages, guides, terms and privacy |
| `src/products.js`, `src/sheet.js` | Products, their facts, and reading a pasted list or a table file |
| `src/orders.js`, `src/bot-order.js`, `src/order-words.js` | Requests from customers, in the chat box and in Telegram |
| `public/widget.js`, `public/order.js` | The chat box, and its part for ordering, which loads only when somebody opens it |
| `src/whose.js`, `src/hours.js` | Whether a price belongs to that product, and hours to that day |
| `eval/second.js` | The test of the second AI check. Run `node eval/second.js` after a change to the checks, to renew its list |
| `eval/` | The accuracy test: eight made-up shops and 486 questions. `eval/apart.json` holds 84 that nobody ever tunes for, and `eval/fair.js` the expectations that the planner changed, with the reason of each |
| `scripts/load.js`, `scripts/big.js` | Many people asking at the same time, and a very large database, on a throwaway copy |
| `scripts/words.js` | Lists every text without a translation |
| `scripts/shots.py`, `scripts/draw.py` | Cut the pictures of the front page, and draw the icons |
| `scripts/save-copy.sh` | Copies the source to another folder, without data or keys |
| `scripts/texts.js` | The table of Amharic and Afaan Oromo texts for a native speaker |
| `test/`, `test-browser/` | Tests |

All data is in one SQLite file in `DATA_DIR`. Settings are listed in `.env.example`. It runs on two packages: Anthropic's, and one that draws codes to scan.
