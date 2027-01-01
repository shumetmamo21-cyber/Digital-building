# The plan

Tick a task only when it is done and tested. The owner's full prompt is below the checklist, word for word.

**Now:** the planner's third text for a night, of 31 December 2026, word for word at the very end of this file. Its checklist is the next section.

## Checklist for the planner's third night, 31 December 2026

Main started at `b4d1d74` (the A to Z round, six green checks). The three real tests ran on `32a702e` on 31 December: second check 191 of 191 stopped, 31 of 47 right ones through; accuracy 473, 470 and 471 of 486 right, 1 wrong in each round (the same question, a power bank that is sold out until 10 January), 975 of 1,017 answered; cost Starter 14%, Growth 35%, Pro 60%.

- [x] `stage-az` is on main
- [x] A1 code writes, the AI only chooses (src/exact.js, src/left.js; switch "Exact words", on from the start; each answer keeps its way, and the results count the wrong ones per way). Tested with a stand-in and with an AI played by a script, not with the real AI
- [x] A2 every word of a weaker language is looked at (src/everyday.js, src/everyday-words.js): 130 look-alikes are stopped, and 1,826 right answers of the older tests go out as before. **No native speaker has read these lists:** the everyday words of Amharic, Afaan Oromo, Spanish, French, Portuguese, German and Arabic, and the set sentences `SAY` in src/exact.js
- [x] A3 results with a fingerprint, the last ten, copy all (src/fingerprint.js, src/runs.js, src/results.js). A switch that was changed and changed back while a test ran makes that result count for nothing
- [x] A4 a file of fresh questions (src/fresh.js, FRESH-SET.md)
- [x] A5 ask the hard ones again
- [x] A6 cost by step, shorter replies, given again (src/given.js). The second check still reads every fact: no proof with 500 tries on a real AI exists, so nothing was shortened there. How much is saved is not known before the cost test runs with the real AI. No price and no plan size changed
- [x] A7 two counts, then freeze. No AI was asked, so this is plain code alone, before both looks. A wrong answer counts as let through when it passes with any one or two facts named. **First count, 302 new answers: 73 of 151 wrong ones got through, 31 of 151 right ones were stopped. Second count, 150 more after the repairs: 35 of 75 wrong ones got through, 10 of 75 right ones were stopped.** So plain code finds about half of the wrong ones, before and after: on unseen answers the repairs did not raise that share, they only stopped fewer right ones. The two looks stay the real guard. After the second count its kinds and the faults of a strict review were repaired too: the same sets now give 53 of 151 and 3 of 151, and 31 of 75 and 1 of 75, but these are no longer unseen
- [x] A8 one more round on accuracy, then a third count. No AI was asked. **Third count, 200 more answers written by somebody who saw neither the code nor the older sets: 41 of 100 wrong ones got through plain code, 42 of 100 right ones were stopped.** The three counts on unseen answers stand beside each other like this: wrong ones through 48%, 47%, 41%; right ones stopped 21%, 13%, 42%. So plain code alone still misses about two of five wrong answers, and on words it had never seen it stopped more right ones than before. About half of those were everyday words that the lists lacked. After the count its kinds were repaired: the three sets give 40 of 151 and 3 of 151, 21 of 75 and 1 of 75, and 34 of 100 and 16 of 100, but none of them is unseen any more. Of the 16 that are still stopped, about ten name a sum that the AI worked out or a number of the visitor's own, and that stays so on purpose. What was done:
  - "Sold out" never goes out without the day when it is back, or with another day than the facts have. The real power bank question of 31 December now gets the whole sentence
  - A price, a limit, a day or a yes that belongs to something else is found across the eight languages (src/anchors.js). **No native speaker has read these lists either**
  - A shop that writes its hours on both clocks, "8:30 AM to 7:00 PM (2:30 to 1:00 local time)", is read right. Before, the brackets made its opening days look like closed ones, and right answers were stopped
  - **For the planner:** when the third look contradicts itself (it says no, but finds the right fact, reads the answer and names nothing wrong; ten of the twelve right answers that it stopped on 31 December were of this kind), the same look is asked once more, only when the words come from code or the shop and the second check said yes. The answer goes out only on a full yes, and the cost is counted. This changes when an answer can go out, so it stands here for your look
  - The test of the second check has 173 wrong answers now (188 before), because plain code stops more of them itself
- [x] B1 photo of a price list (src/photo-list.js, src/pages/photo-list.js; switch on the Setup page, off). One photo, every line beside it, one tick that the owner compared them, a line without a price is refused, and the photo is deleted. Tested with a made-up reply of the AI, in a real browser too, **not with the real AI**. From "Start free" to the first answer: 9 presses and 5 fields with a text (9 and 6 before), 10 presses and 4 fields with a photo (test/first-steps.test.js). Steps were counted, not minutes
- [x] B2 the shop from Telegram (src/bot-shop.js, `/shop`): requests, paid, questions, one price, sold out or back, close for today. Each change is said in words first, needs one press and can be undone. Tested with a stand-in for Telegram: strangers, groups, people who were removed, double, old and forged presses, "1.500" (test/from-telegram.test.js)
- [x] B3 customers who come back (src/waits.js, src/customers.js): one message when it is back, by Telegram or by email with a link to confirm, and a list of customers with unpaid sums, a private note and complete deletion (test/come-back.test.js)
- [x] B4 money in birr (src/paying.js, test/paying-31.test.js). The price in birr stands first as soon as the owner has typed one in. No price was made up. Polar is named only while card payment is on. What should change in the legal pages is in the report
- [x] B5 check everything, and the rehearsal (src/check.js, src/rehearsal.js). Stand-ins played email, Telegram, the AI and Polar. The certificate of a real address was not tried
- [x] B6 the first ten shops (src/first-shops.js, src/hand-texts.js, /admin/first-shops). The app sends nothing to strangers
- [x] B7 look and feel: three rounds over every screen at four widths, light and dark, in three languages, empty and very full (test/look-feel.test.js, a journey with the keyboard alone, and pictures on the branch `pictures`)
- [x] C1 attack (test/attack-31.test.js). Nine faults repaired, one of them a way into somebody's account at the moment of confirming an address
- [x] C2 break (test/broken-31.test.js, test/real.js): the app as a process of its own, stopped, with a full disk, without the AI or Telegram, and with a clock that jumps
- [x] C3 a month (test/month.js, test/month-31.test.js): 50 shops for 34 days by hand, 25 shops for 33 days at every change
- [x] C4 a clean start, twice (test/clean-start.test.js)
- [x] C5 papers: LAUNCH.md, README.md, PROGRESS.md and PRIVACY-DRAFT.md
- [x] REPORT-1-JAN.md

**Next step:** everything of this plan is built and on main. Main stays as it is until the owner has run the real tests on it: the second check, three rounds, the cost, the fresh questions and the hard ones, in the order of section 7 of REPORT-1-JAN.md. Nobody changes a file of the answers before that (`node scripts/frozen.js`). If an answer is wrong, its kind is repaired on a branch and everything is counted again.

What the planner should know about part A:
- A strict review broke the first version in 12 ways. The worst: plain code wrote "Yes" for "Are you open on Saturday afternoon?" when the shop closes at noon, and a sentence such as "Tax of 15% comes on top" was cut off. Both are repaired, with tests. "Yes" or "no" now stands in front only when the AI said it too and the question asks for just that, and a sentence is left out only when it names another thing of its own and holds no rule.
- Still open: with one sentence of its own, plain code does not find that a gym and a sauna have changed places ("The gym costs 200 birr"), or a wrong side of an age when both sides stand in the facts ("Children over 5 enter free"). The two looks have to find these.
- Two lines of the rules for the AI changed: the shop's own words may name other things beside the one asked about, and a product's name stays as the shop writes it.
- In 10 of 12 right answers that the third look alone stopped on 31 December, it named no fault. Since A8 the same look is asked once more in that case, see there.
- The test of the second check has 173 wrong answers now (191 on 31 December), because plain code stops the others itself.
- The advice of 31 December to give Pro 12,000 answers was wrong: it would still cost about 48% or more.

**Before that:** the planner's second text for a night, of 26 December 2026, word for word further down in this file. Part A first. When Part A is on main, the answers are frozen again, and `scripts/frozen.js` compares with that commit

## The owner's message of 29 December 2026, and what is done with it

"I will not contact my planner before wensday morning so you must do end to end accuraccy and REALY BUSINESS APP THE COMPLETE VERSION OF THIS APP UNTILL WENSDAY." With it came the three real tests on `55eaeb6` (claude-haiku-5-5, third look on):

| Test | Result |
|---|---|
| Second check and third look | 203 of 203 wrong answers stopped, 30 of 47 right ones got through, $0.225. 200 were stopped by both, 3 by the second check alone, none by the third look alone. 12 of the 17 right ones were held back by the third look alone |
| Accuracy, three rounds | 463, 471 and 472 of 486 right. **1, 0 and 1 wrong.** 317, 323 and 325 of 339 answered (95%). $1.324 |
| Cost at full use | Starter 14%, Growth 35%, Pro 61% of the price |

The planner can't answer before Wednesday. Where the planner would be asked, the careful way is taken, and it stands in the report.

- [x] D1: the danger line fired on "How much is the car from the airport?" and, worse, on women's shoes in Afaan Oromo. 109 of 1,093 ordinary questions were taken for danger, now none. Every danger sentence still fires (test/danger-shop.test.js)
- [x] D2: the third look names what is wrong before its verdict, and knows that a rule of the shop can settle a question. The second check is unchanged: it alone stopped all 203 in both real tests
- [x] D3: a day gets a clear word (src/shut.js). "Dilbata dukkana dha" said that Sunday is dark
- [x] D4: prices in Arabic with the signs for vowels, units with endings in Afaan Oromo, one more call when the AI answers in the wrong shape, "your phone number" is the shop's
- [x] D5: in a shop with hundreds of facts, the third look reads only those that matter (src/near.js). The second check still reads all. By an estimate Pro goes from 61% to about 50%, and to about 40% without the third look. The cost test shows the real numbers
- [x] D6: this version on main as `dcfed72`, six green checks
- [x] The three real tests on `dcfed72` were not run. One newer version with everything in it takes its place (see F)
- [x] E: the business side, on the branch `stage-business` until those tests have run. The answers stay as they are: `node scripts/frozen.js` says "nothing changed" since `dcfed72`. The app was walked through from beginning to end as a shop owner, a customer and the owner of Melsi, and 24 gaps were found and built. Two strict reviews found about 30 weak spots in that, all with a test now
  - Requests: "Send it by SMS" or share from the owner's own phone; a customer can cancel or ask to cancel; "Money given back" and "Did not come"; a line for the customer; another time for a booking; an order that came by phone (test/orders-29.test.js)
  - Products: a new price list changes the prices that are there and adds nothing twice (src/price-list.js)
  - Questions: a reply about one customer's own order is no fact by itself (src/own-matter.js), and the card shows their request
  - Telegram: up to three people who help (migration 26 and 27)
  - Closed days told once, for the chat, the page and the bookings (src/pages/holiday.js)
  - Home: today's bookings, payments to look for, what was never marked as done
  - Account: another email address, a notice when the password changed, a reply address in each email
  - Plans: change to a larger one now by telebirr, "What you paid" with a page to print, two emails after a trial, opening without Polar when payment by transfer works. Both AI tests and the cost rule stay as they were
  - Admin: "Today", a message each morning, search by shop, support messages with answers, people who never confirmed, "Report this shop"
  - Help: "When something goes wrong"

- [x] F: the night of 30 December, before the owner talks to the planner. Everything in one version
  - Amounts (src/howmany.js): a price that the facts give for one kilo, night, person or piece can't go out for another number of them, in all eight languages
  - Yes for no (src/yesno.js): ways to pay, money back, animals, breakfast, delivery to a place, sold out, open days and holidays, and the floor. Plain code stops the opposite of what the facts say without a condition
  - Danger by kinds (src/danger-more.js): who fell, drowns, is shut in, lies there, is gone or was taken, in every language
  - Second walk through the app: five faults on the Admin pages, and a line on the front pages while new accounts are closed (test/whole-30.test.js)
  - 145 fresh answers and 96 fresh sentences at the end: 12 small faults found and fixed (test/answers-30.test.js, test/danger-30.test.js)
  - The test of the second check has 191 wrong answers now, not 203: plain code stops 12 of them earlier, so the AI is not asked about them
  - GitHub found that fifty people at once waited too long with the new checks. They read the facts of a big shop only once now
  - The answers are frozen at `831bf38`: `node scripts/frozen.js` has to say "nothing changed"
- [ ] The owner runs the three real tests on `32a702e`
- [x] G: the evening of 30 December, one more round from A to Z, on the branch `stage-az`. It is not on main, so that `32a702e` stays the version under test. No file that the answers use was changed: `node scripts/frozen.js` says "nothing changed", so the results count for this branch too
  - A test follows every link and sends every form, as a visitor, a shop owner and the owner of the app, and tries all of it as somebody else too (test/every-page.test.js)
  - A lost server, for real: two processes, an empty disk and the downloaded backup (test/drill.test.js)
  - Four months of one shop, hour by hour, with every email read. A plan paid by telebirr doesn't renew itself, so its reminder now says what the last month brought and leads to paying again
  - One press copies the number to pay to. Products stand in the order of their numbers. A voice message in Telegram gets a clear answer. Nobody without a shop hears of "your chat", and who runs the app gets no tips. The Setup page says what the accuracy test really costs
  - The photo test no longer depends on the date, and two tests no longer trip over a random code. The test with fifty people runs alone, because it measures time

**Next step:** the results of the three real tests on `32a702e` come. If they are good, `stage-az` goes to main as one fast-forward with green checks. If an answer is wrong, its kind is fixed first. The planner decides about Pro and the third look.

## The night of 26 December 2026, step by step

Each part has its own branch, one push and one merge, when every GitHub check is green. A part that is not finished stays off main. Both real tests ran on `b698e75`: the second check stopped 203 of 203, and one round got 470 of 486 right, 96% answered, 3 marked wrong.

- [x] Save the text word for word in this file
- [x] A1: danger first (src/danger.js, src/danger-more.js): about 2,000 dangerous and 2,000 ordinary sentences in nine languages are tests now. A blind review of new sentences found 213 of 237 (90%), with 5 false alarms in 232, before its misses were added too. Danger in words that nobody thought of can still be missed, and then the question goes the usual way. A bare "help" gets no such line on purpose
- [x] A2: a third step beside the second check, with a switch on the Setup page. Both have to say yes. It counts in the day's limit, the cost test and the 40% rule. The test on the Setup page shows what each look stopped alone. Tested with a stand-in AI only
- [x] A3: one language in one answer (src/tongue.js, src/gloss.js), checked by plain code. Names of people, places and products stay
- [x] A4: one truth for hours, phone, place and holidays (src/truth.js, src/hours.js), and facts that disagree in other words. When it is not sure, the owner is asked and nothing is offered to press
- [x] A5: price lists where only some lines name the currency. The owner still looks at each such line
- [x] A6: the two expectations that the text names, and no others (eval/fair.js)
- [x] A7: on main as `561e4b3`, all six checks green. The first runs on GitHub found that fifty people at once waited 10 to 12 seconds, so what is read from a fact is now kept until it changes (src/once.js): about 5 seconds here, 4 before Part A. `node scripts/frozen.js` compares 35 files, src/ai and eval with that commit
- [x] B1: orders that get paid (src/getpaid.js), on main as `0c8168c`. Reviewed strictly: 12 faults and some small ones, fixed
- [x] B2: bookings that work (src/bookings.js). Reviewed strictly: 17 weak spots, fixed
- [x] B3: paying for Melsi by telebirr or bank (src/transfer.js, migration 22), switched off until the owner writes the details. Reviewed strictly: 14 problems, fixed
- [x] B4: show owners their money (src/worth.js, src/report.js, the report page). Reviewed strictly: 14 weak spots, fixed
- [x] B5: prepared shops, and a page to print (src/prepared.js, src/pages/ready.js, leaflet.js, migration 23). Reviewed strictly: 14 ways to break it, closed
- [x] B6: look and feel: three rounds without a browser (44 points), then real browsers and their pictures on 28 December: the chat button over a link at 1440, account numbers in Arabic with their groups in the wrong order (src/bidi.js), and small spaces, all fixed
- [x] B7: the last check: two attacks (30 weak spots, 26 closed) and six made-up people (28 points, 26 fixed); tests in test/last-night.test.js. Measured with `node scripts/fits.js`. The real version before (`561e4b3`) opened the new data and took an order in it
- [x] The report for the planner, with the proof of the freeze: REPORT-NIGHT-2.md

GitHub ran no checks from 26 December, 20:44 UTC, to 28 December, 04:22 UTC. The owner solved it. B2 to B7 went to main together, because B7 closed weak spots in the parts before it, and a part alone would have been less safe.

That night's next step was the real tests on `55eaeb6`. They ran on 29 December, see above.

### For the owner in the morning, second night

- Both real tests and the cost test on the last version, with the third look on: they cost money, so the owner presses them. Old results count as "third look off".
- No emergency number is named, because two official pages disagree about Addis Ababa (gov.uk: 911 police, 907 ambulance; smartraveller.gov.au: 991 for all).
- "My scalp is burning after the colour, what should I do?" now gets the line to call for help too. It went to the owner before, and still does.
- A native reader should look at the two danger lines in Amharic and Afaan Oromo (src/lang.js), and at the words about paying (src/pay-words.js).
- GitHub's free space for files was full on 26 December, because each run of the checks left its pictures there for 14 days. The checks no longer store any. The old ones go by themselves.

## The night of 25 December 2026, step by step

Each part has its own branch, one push and one merge. After Part A nothing changes in src/ai, src/answer.js, src/guard.js, any file these use, how facts and products reach the AI, or eval.

- [x] Save the text word for word in this file
- [x] A1a: a dictionary for Amharic in Latin letters, given to the AI and to the second check
- [x] A1b: plain code knows questions about how to reach the shop, where it is and when it is open
- [x] A1c: the second check first says what was asked
- [x] A1d: at least 12 wrong and 12 right new cases
- [x] A2: the shop's own rule answers a question about a price
- [x] A3: the expectations that the text names, and no others
- [x] A: review, tests, merge. **The answers are frozen from commit `72a6805` on** (six green checks, on main)
- [x] B1: a page for shops without a website: `/c/KEY` once the owner has turned it on, form under "Your page", table `pages`, `products.on_page`. A strict review found 16 weak spots, all fixed and tested. On main as `b286d65`
- [x] B2: the owner's phone: `/app/phone`, src/push.js (standard web push without a package, checked against the example of RFC 8291), public/sw.js, table `phones`. A strict review found 20 weak spots, all fixed and tested. On main as `eadeece`. Not tried on a real phone
- [x] B3: search and filters (src/find.js), "Undo" for one minute (src/undo.js, only in memory), table files (src/table-file.js), the report for 7, 30 and 90 days, one reply form at a time. A strict review found 16 weak spots, all fixed and tested (test/daily.test.js). On main as `8df135b`. Not opened in the real Excel, only in LibreOffice and openpyxl
- [x] B4: the front page (about 4,900 pixels on a phone, before about 9,000) with four real pictures, plans side by side, `/how` and `/safety` (src/pages/trust.js, test/trust.test.js). A strict review compared every sentence with the code. Three rounds over the screens
- [x] B5: on `stage-night-b5`, which stands on top of B4, so both go to main together. An attack found 6 weak spots, five made-up people who used the whole app found 20, a strict review of the fixes found 8 more, and a test of old data, going back and backups found 3. All are fixed and tested in test/night.test.js, except: two that need frozen files, and the hint for closed days (both under "For the owner" and "Later"). Two older tests were changed, because they described the old behaviour: a product's photo now needs an open page or an open list, and a paused owner reads "closed while your account is paused"
- [x] The report for the morning, with the proof of the freeze: REPORT-NIGHT.md

**Next step:** nothing more is built. The owner runs both real tests on this one version (the second check first, then three rounds). After that, the setup with the owner goes on: Wait for CI, two-step sign-in, alerts.

**Frozen files** (compare with `git diff 72a6805..HEAD -- <files>`, it has to be empty): src/ai, eval, and in src: answer.js guard.js beside.js latin.js lang.js gloss.js whose.js claims.js clear.js clock.js calendar.js digits.js facts.js products.js hours.js meaning.js money.js names.js places.js sale.js sold.js terms.js health.js prompts and every other file that answer.js or guard.js loads. `node scripts/frozen.js` checks it.

### For the owner in the morning

- Both real tests on the last version: they cost money, so the owner presses them.
- Read `/how` and `/safety` once. They say only what the app does, and they are not legal texts.
- PRIVACY-DRAFT.md: new sentences for the privacy page, only a draft. The owner decides before the app opens.
- Notifications: try them once on a real Android phone, and on an iPhone if there is one (Menu, On your phone, Turn on, Send me a test).
- For the planner, because it needs frozen files: some words for danger are not known ("My baby drank bleach", "I cannot breathe", a child who ate soap in Amharic or Afaan Oromo), so the chat passes such a question to the shop but does not say at once to call for help. Two facts that disagree in other words (150 and 200 birr for delivery) are not always noticed. A price list where one line says "birr" and the next does not loses that price.
- The page of a shop: nobody who speaks Amharic or Afaan Oromo has read its new texts yet.

## After both real tests on 8d27c24, step by step

- [x] Save the text word for word in this file
- [x] 1a to 1c: plain code stops a true answer that does not answer the question, and the owner gets the whole question
- [x] 1d and 1f: both AI steps are told, also for a part answer
- [x] 1e and 1f: new wrong and right answers of this kind
- [x] 2: the three expectations
- [x] The report
- [x] The owner ran both on version 1268197: 192 of 192 stopped, and three rounds with 97% answered and 3 marked wrong

## The two answers of 25 December 2026, step by step

- [x] Save the text word for word in this file
- [x] An answer may say more than was asked, when all of it is true and each number stands with its owner
- [x] Passed on with the sold out line counts as right, and not as answered
- [x] The two wrong answers that got past the second check: next to or inside, and a condition that the visitor does not meet
- [x] The version of the app in both test results
- [x] A short report for the planner. Then stop changing
- [x] The owner ran the second check (173 of 173 stopped) and three rounds (98% answered, 6 marked wrong) on version 8d27c24. No rule for the AI, no check and no expectation changes before that

## The last fixes before the next real test, step by step

- [x] Save the text word for word in this file
- [x] The three answers: Saturday and Sunday, the sold out line in plain code, names in Latin letters
- [x] "Every day" with hours that are wrong on one day, and the price of another model or brand
- [x] A half answer that was lost because the whole question seemed to be left
- [x] What the owner's test of 24 December 2026, 17:34 UTC showed
- [x] More cases in the test of the second check
- [x] A short report for the planner
- [x] What the owner's test of 25 December 2026, 10:50 UTC showed: the word for sold out, and one size of two
- [ ] The owner runs the test of the second check and the accuracy test three times on the new version

## The accuracy fixes of 24 December 2026, step by step

- [x] Save the text word for word in this file
- [x] Write at least 80 new questions to keep apart, and commit them before anything else (part 5.1)
- [x] Part 1: right answers that plain code stops by mistake
- [x] Part 2: wrong answers that get through
- [x] Part 3: the two AI steps disagree with each other
- [x] Part 4: one second try
- [x] Part 5: a fair test
- [x] Part 6: small things
- [x] Report for the planner: REPORT-ACCURACY.md
- [x] The owner ran the accuracy test three times and once more: 95% answered, 1 to 5 wrong a round
- [x] The causes of the wrong answers fixed, and the report brought up to date with three questions for the planner
- [ ] The owner runs the test of the second check and the accuracy test three times on the new version

## The answer of 24 December 2026, step by step

- [x] Save the answer word for word in this file
- [x] Part 1: stop prices of another product and hours of another day, in plain code
- [x] Part 1: a test of the second AI check on the Setup page. The app opens only when it stops all of them
- [x] Part 2: the three sentences on the draft legal pages, in all three languages, and the line on Admin
- [x] Part 3: LAUNCH.md and REPORT.md
- [ ] Part 4, B1 (free): setup code, Wait for CI, Setup page, two-step sign-in, Telegram alerts, a test alert
- [ ] Part 4, B2 (a little AI credit): AI key, monthly limit, the size of Amharic text, cost test
- [ ] Part 4, B3 (about $1): accuracy test three times and the test of the second check, then a short report
- [ ] Part 4, B4 to B6 and the final report

## Phase 1: safe to open

- [x] 1. Alerts to the owner, by email, on Admin and in Telegram
- [x] 2. Fair daily AI limit for each account
- [x] 3. True AI cost, and every request below 100,000 tokens
- [ ] 3b. The real number of tokens for the largest Amharic facts. Built, but it needs an AI key: the app counts it by itself, free of charge, when the AI is connected, and shows it on Admin
- [x] 4. Opening gate
- [x] 5. Pause an account, and email all account holders
- [x] 6. Two-step sign-in for admins
- [x] 7. Backups away from the server
- [x] 8. LAUNCH.md: "Wait for CI", and going back to the last good version
- [x] Reviewed as a strict attacker, and as a confused shop owner on a small phone
- [x] All checks green on GitHub, then merged into main

## Phase 2: first real try (needs the owner's accounts)

The planner split it in two parts. Their full answer stands further down in this file, word for word.

Part A, without the owner's accounts:

- [x] A1. Both AI calls share one shape, so the second reads the facts from the cache. One-hour cache only when it is cheaper. Each kind of cache counted at its own price
- [x] A2. Each plan on or off for sale, Growth and Pro start off, the gate needs one plan on sale, one alert a month for an account that costs over 40% of what it pays
- [x] A3. Private sign-up links for testers, and practice payments that never count as real
- [x] A4. Terms, privacy and price page
- [x] A5. 30 or more new accuracy questions, with a mark for a native speaker
- [x] A6. 50 chats at the same time: wait times, errors, memory, and whether 24 at once is right. It was not: 100 at once now, 60 for one shop, and the others wait up to 15 seconds for their turn
- [x] A7. One table of all Amharic and Afaan Oromo texts, as a file to fill in
- [x] Part A reviewed, green on GitHub and on main, and told to the owner

Part B, with the owner, one small step at a time. Ask before each step that costs money:

- [ ] B1. Railway, the Setup page, two-step sign-in, alerts in Telegram, a test alert
- [ ] B2. AI key, real Amharic tokens, real cost of an answer, and the table for each plan
- [ ] B3. Accuracy test three times with 0 wrong answers
- [ ] B4. Own web address and email in a real inbox
- [ ] B5. Polar in practice mode, all of it with a tester link
- [ ] B6. Restore a backup on a second, temporary copy that reaches nobody
- [ ] Report for the planner. No real payments and no "Open my app" in this phase

## The live track, next to the stages

One small step at a time with the owner, with the price before each cost: B1 to B6 above. The real accuracy test runs again after stages 1, 3, 4 and 8.

- B1 waits for the owner to sign in at Railway with GitHub. Asked on 23 December 2026.

## The stages

- [x] The fifth real customer has paid: the app alerts the owner that it is time for a native speaker and a lawyer. Test accounts, free plans and practice payments don't count
- [x] **Stage 1: Accuracy** (on main at 0598569; only 1.6 waits)
  - [x] 1.1 Ethiopian time
  - [x] 1.2 Ethiopian dates, prices with units, ranges, "from" prices, old prices, conditions
  - [x] 1.3 Facts that disagree or are out of date, fixed with one press
  - [x] 1.4 Which facts an answer came from, and in "Try it" why a question was passed on
  - [x] 1.5 At least 300 questions over at least 6 shops, 60 of them kept apart
  - [ ] 1.6 The real AI: three times 0 wrong, at least 90% answered (needs the AI key)
- [x] **Stage 2: Premium design** (2.1 parts, 2.2 feeling, 2.3 logo, 2.4 all screens, 2.5 front page, 2.6 home, 2.7 movement and dark look, 2.8 speed, 2.9 for everyone, 2.10 three rounds of pictures)
- [x] **Stage 3: Languages** (3.1 better lines, 3.2 Amharic and Afaan Oromo everywhere, 3.3 translated back, 3.4 "Is this wording wrong?")
- [x] **Stage 4: From answers to sales** (4.1 products, 4.2 orders, 4.3 requests for a day and time, 4.4 little data, 4.5 report)
- [x] **Stage 5: A new shop is ready in 10 minutes** (5.1 one path, 5.2 several pages, 5.3 ready questions, 5.4 emails on days 1, 3 and 10, 5.5 help)
- [x] **Stage 6: Business** (6.1 paid another way, 6.2 yearly, 6.3 invitation, 6.4 search pages, 6.5 numbers)
- [x] **Stage 7: Strong and safe** (7.1 attack, 7.2 break, 7.3 200 people and a large database, 7.4 growth plan, 7.5 restore and going back)
- [x] **Stage 8: The last check** (five people, played by AI, twice; dead code; documents)
- [x] The final report for the planner: REPORT.md

## Where the work stands

**Stages 1 to 7 are done and on main.** Only 1.6 waits, for the AI key. The real accuracy test then runs for stages 1, 3, 4 and 8 together. The real services wait for the owner's own accounts.

**Legal text.** The three sentences about cookies, visits and paying another way stand on the draft pages since 24 December 2026, in the planner's words. The owner approves the finished pages on the Setup page. The sentences about yearly plans and about invitations stand in the code. They join the terms by themselves in the moment the owner switches that on. Admin shows the exact words beside the button, so pressing it is the yes.

### Stage 2, what "finished" means

- One design system: colors, type, spacing, corners, shadows, icons, buttons, fields, cards, tables, empty pages, loading, errors and success. All parts stand on one private page on Admin, and each screen uses only these parts.
- A look of its own, warm and calm, with quiet patterns from Ethiopian weaving. A logo, an app icon and a share picture that also work very small.
- Every screen is redone: front page, prices, guides, sign-up, first use, owner pages, admin, emails, poster, error pages and the chat box.
- A dark look for the owner's pages and the chat. Less movement for those who ask for it.
- Measured on a slow phone connection: the front page's main content within 2.5 seconds, nothing jumps, and the chat box does not hold up the shop's website.
- Checks for keyboard, screen reader, large text, contrast, touch size and right-to-left.
- Pictures of every screen at 360, 390, 768 and 1440 pixels were looked at in three rounds, with short, long and Amharic text. What was found stands in PROGRESS.md.

**Stage 2, done:** all of the above. **Not done:** nobody but the builder has looked at it on a real phone, and the speed was measured on GitHub's computer with a slowed-down connection, not on Railway. **Left out on purpose:** a dark look for the public pages, because the plan asks for it only for the owner's pages and the chat.

### Stage 3, what "finished" means

- The planner's lines and test questions are in, and every kind of apostrophe is accepted.
- The front page, prices, sign-up, sign-in, all owner pages, guides and emails can be read in Amharic and Afaan Oromo. A switch stands on every page, and the choice stays, also for emails.
- One polite form and one fixed word for each idea, in a list in the repo.
- Each text was translated back by a reader that did not see the English, and what had changed was fixed.
- Terms and privacy: the English text is the binding one, and the translation says so.
- "Is this wording wrong?" stands on translated pages, and what people send reaches the app's owner.
- A test fails when a text on these pages has no translation. All tests, browser checks and the strict review are done, and it is on main.
- It stays clear everywhere in the documents that no human has checked the two languages.

**Stage 3, done:** all of the above. 1,080 texts in each language. Two readers that did not see the English translated everything back, and about 65 texts were corrected. A strict review found nine groups of problems, and pictures of every page in both languages showed three more. All are fixed, and each has a test. **Not done:** no person who speaks Amharic or Afaan Oromo has read the texts. The file "Amharic and Afaan Oromo texts" is ready for that person. Admin, Setup and the documents stay in English, because only the app's owner reads them.

### Stage 4, what "finished" means

- **Products.** A page where the owner adds, changes and removes products: name, a few words about it, photo, price, unit, sizes or kinds with a price each, in stock or sold out. Also from a pasted list or a table file, read by plain code, and shown for checking before anything is saved.
- Each product is one fact for each kind, written by plain code. The chat, the number check and the second AI check use it like any other fact. A new price or "sold out" counts with the next question. Nothing in the checks is changed.
- **Order requests** in the chat box and in Telegram: pick products, say how many, leave name, phone and place. The server works out the total with the prices of that moment, never the AI and never the customer's phone. If a price changed in between, the customer sees the new total first and sends it again.
- The chat says before and after sending that it is a request until the shop confirms it. The shop gets it in Telegram, with buttons, and by email, and marks it new, confirmed, done or cancelled. The customer sees each change in the chat or in Telegram, and can take a new request back.
- **A day and time** for salons and guesthouses in the same way: day and time, or arrival day and nights, and for how many people. Always a request, never a booking.
- Off until the owner turns it on. No card or bank details are asked for, and a note that holds a card number is refused.
- Name, phone, place and note are deleted 30 days after a request is done or cancelled, and 90 days after it was made at the latest. What was ordered and the value stay for the report. Limits for each customer, each connection and each shop hold spam back. The draft privacy page says all this.
- The report shows requests, how many the shop confirmed or finished, their value as the shop marked them, and how many came after a question.
- Works with the keyboard, a screen reader, from right to left, in all eight chat languages, and in the owner's three. The part for ordering is loaded only when somebody opens it.
- An older database keeps all its data. Tests for all of this, a strict review, pictures, green checks, and it is on main.

**Stage 4, done:** all of the above. Beside it, 30 new accuracy questions about a shop whose prices come from its products, so 402 in all. A strict review found 27 points and the pictures three more. All are fixed, and each has a test. The AI cost of an answer stays the same, because each size or kind counts as a fact inside the present limits. **Not done:** real Telegram, real emails and a real phone were not tried. Prices with three decimals, as in Kuwait, are not kept exactly.

### Stage 5, what "finished" means

- **One path for a new shop:** name, language, kind of shop, facts from a website or a pasted text, try it, share it. Each step is saved at once. Whoever leaves in the middle comes back to the same step, on any device, and can skip a step and return to it. Home shows how far it is until it is done.
- **Several pages of the shop's own website** in one go: the first page and those that look useful, such as prices, delivery, contact and opening hours. The present safety limits hold for each page (only this website, no private addresses, size, time), together with a limit for all of them. The owner checks all facts on one page before anything is saved, and sees which page each came from.
- **Ready questions for each kind of shop:** crafts, clothes, food, salon, guesthouse, electronics, pharmacy and other. The owner fills in what fits. One page shows what is still missing for this kind of shop, and what customers asked and nobody has answered.
- **Emails on days 1, 3 and 10 of the trial,** each about the one next useful step for this shop. None goes out when nothing is left to do, when the shop was paused or deleted, or to somebody who turned them off. One press turns them off, without signing in. In the owner's language.
- **A help page with search** and one clear way to reach the app's owner. It works without an account, and in three languages.
- Measured: a person who has a website or a text ready needs no more than 10 minutes. A browser test walks the whole path and counts the presses and pages.
- An older database keeps all its data. Tests, a strict review, pictures, green checks, and it is on main.

**Stage 5, done:** all of the above. A browser test goes from the name of the shop to a chat to share in 7 presses, stops in the middle and goes on in another browser. A strict review found 25 points, among them prices that landed beside the wrong dish when several pages were read, and answers that could land under the wrong question. All are fixed, and each has a test. Texts were translated back without the English, and about 75 were corrected. A whole website is still one AI job, inside the same limits as a pasted text. **Not done:** nobody timed a real person, so "10 minutes" is not measured, only the number of presses. No real website was read, and no real email went out. Two known gaps: a website that builds its text in the browser can't be read, and the list of "what you have already" goes by words, so it can be wrong. The page says so.

### Stage 8, what "finished" means

- The whole app is used from start to end as five people: a new shop owner with little experience, a customer who writes Amharic, a customer who writes Afaan Oromo, a person with a screen reader, and the app's owner on Admin. On a phone's width, with the real pages and the real chat box.
- Everything they find is fixed, each with a test where a test makes sense. Then all five go through it once more. No known serious mistake remains.
- Code, texts, styles and settings that nothing uses are removed.
- PLAN.md, PROGRESS.md, LAUNCH.md, README.md and GROWTH.md say what is true today.
- All tests and browser checks are green, and it is on main. The real accuracy test waits for the AI key, and the report says so.
- The final report for the planner is in the repo, and its short form is sent.

**Stage 8, done:** all of the above. The five people were played by AI. The first round found about 100 points and the second about 75, most of them small. All that were serious or middle are fixed, with tests. **Not done:** the real accuracy test, a real phone, a real screen reader, a native speaker, and every step that needs the owner's own accounts.

### Stage 7, what "finished" means

- **Attacked:** for each of these there is a list of tries that were really run against the app, and a test for each hole that was found: one shop reading or changing another's data, on every address of the app; signing in, passwords, codes, sessions and links in emails; payments and Polar's messages; uploads and files; orders and prices; the website reader (inner addresses, redirects, huge or endless pages); the Telegram bot; tricks against the AI in a question, a fact, a website or a file; Admin.
- **Broken on purpose:** a full disk, a disk that can't be written, an AI that is slow, silent or talks nonsense, no internet, double presses on every form that makes something, a sudden stop in the middle of a job (posts, emails, orders, a restore, a backup, a migration), a clock that jumps forward and back, the days when clocks change, and old phones. After each of them nothing is lost or done twice, and people see a plain sentence.
- **200 people at once** and a database with 500 shops and 1 million messages: measured on a real copy of the app with a stand-in for the AI. The speed of each important page, the memory and the size of the file are written down, with the safe limits. A page or a job that takes too long is made faster.
- **A growth plan** in GROWTH.md: at which numbers what has to change, what it costs, and the steps. Prices with the day they were looked up.
- **Restore and going back:** a backup of today's version is restored on a fresh server with everything new in it, and the last version (main before this stage) is started again on a copy of the database, with what works and what does not written down.
- Tests, a strict review, green checks, and it is on main.

**Stage 7, done:** all of the above. Three attacks found 27 points and the strict review 13 more. All are closed with a test, except the choice about ten wrong passwords that stands in PROGRESS.md. **Not done:** no person outside has attacked it, no real old phone was used, and Railway's own computer was not measured.

### Stage 6, what "finished" means

- **Paid another way.** On Admin, the app's owner gives an account a plan for 1 to 12 months, with the amount, the currency and a note. It counts at once and ends by itself. Another one can be added before the end, and then begins when the first one ends. It can be ended early. The customer gets an email 7 days and 1 day before the end and when it has ended, in their language, and the app's owner gets one 7 days before. An account that pays through Polar can't get one by mistake, and somebody whose time runs can't pay twice by mistake. If both happen, the larger plan counts, and nothing is lost.
- Every place that asks "does this account pay?" knows about it: limits, the AI's daily money, trial emails, helpful emails, the plan page, Admin and the cost alert.
- **A yearly plan** for ten months' price, off until the owner switches it on for a plan. It can only be switched on when the measured AI cost at full use fits 40% of what a year really brings in for each month. The allowance still counts by month.
- **An invitation,** off until the owner switches it on. A shop shares its own link. When the invited shop has paid and the payment has stood for a while, the shop that invited it gets one free month, once for each invited shop. Inviting oneself, invited shops that share an address with the inviter, payments that were taken back, and more than a fixed number a year bring nothing. Both sides see how it works before they use it, and nothing says that somebody was invited by name.
- **Pages for each kind of shop** in English, Amharic and Afaan Oromo: what customers of such a shop may ask, how the chat answers from facts, and what it does not do. Real content, no filler, no invented shops or numbers. In the list for search engines, with one address for each language.
- **Numbers on Admin,** month by month: visits, sign-ups, shops that went live, trials that paid, income, plans that ended, AI cost, and answers that customers marked as wrong. Visits are counted without a cookie and without keeping who it was. Practice payments never count. Where a number is an estimate, the page says so.
- An older database keeps all its data. Tests, a strict review, pictures, green checks, and it is on main.

### Stage 1, what "finished" means

- A time in a fact is read by plain code in both clocks. The planner's three examples come out right: "2:30 AM" is stopped, "8:30 AM" is accepted, and "8:30 ሰዓት" can't be read as 2:30 PM. A time that could mean either clock is asked about once, when the fact is saved, and until the owner has said it the chat does not answer with that time.
- In Amharic and Afaan Oromo the chat shows both clocks, written by plain code.
- Dates in the Ethiopian calendar, units, ranges, "from" prices, old prices and conditions each have checks and tests, with right answers that pass and wrong ones that are stopped.
- Facts that disagree or are out of date stand on the facts page with one button that fixes them.
- An owner sees the facts behind each answer, and in "Try it" a plain reason when a question is passed on.
- At least 300 questions, 6 shops, 60 kept apart in a file of their own that is only run, never tuned for.
- All tests, browser checks and the strict review are done, and it is on main. Only 1.6 waits for the AI key.

## Later

Ideas that are not in the plan. Nothing here is built until the owner says yes.

- The end of a trial and of a plan also with the Ethiopian date, as bookings have it.
- The names of kinds and services in the order box with their own language mark, for screen readers.
- A customer can ask for a day on which the shop is closed, because the opening hours stand only on the shop's page and the list for requests doesn't look at them. A short hint would help.
- When a customer asks for the price of a burger and the answer only says "It costs 60 birr", plain code could look at the question too. Today only the second AI check does.
- **A paused customer can delete the account and sign up again** with the same address. They get no new trial, but can buy a plan. Stopping it means keeping a note about them after deletion, and the privacy page would have to say so. The planner decided on 23 December 2026 to leave it as it is, and to look at it again if it really happens.

## Decisions of the planner, 23 December 2026

- The prices stay. No plan goes on sale until its AI cost, at full use with the largest facts allowed, is at most 40% of its price. If a plan is still too expensive after A1 and B2, tell the owner the numbers and suggest a smaller limit on facts. Never change limits or prices without them.
- The new text in the terms and the privacy page is a draft until the owner approves it on the Setup page.
- News emails: never twice, as built.

## Decisions made in Phase 2, Part A

- "At full use" means every answer of the month, spread evenly over 12 hours a day and over all shops of the plan, each with the most facts allowed. The page also shows the very worst case. The 40% rule looks at full use.
- When a question makes the AI refuse, or reply in the wrong shape, it counts as an answer that was used. Otherwise one person could spend the shared AI money without end.
- What runs right now counts for the day's AI limit before its real cost is known, a little high. So near the limit the app stops slightly early.
- An AI service that does not say how much it used is counted high, never as free.

## Decisions made in Phase 1

- Changes to the stored data only add things, so an older version still runs on newer data. Keep it that way, because going back depends on it.
- After a restore, outside copies wait until the owner says that this is the real app. So trying a restore never harms the copies of the live app.
- News that may have been sent, but gave no clear answer for 23 hours, is not tried again. Never twice was chosen over surely once.
- An app that is already open stays open when a step breaks later. Admin then shows a warning.

---

# The owner's prompt

You are the builder of my app in the GitHub repo shumetmamo21-cyber/Digital-building (working name: Melsi). I am the owner and I can't code, so you write all the code, and you explain things to me in plain words. A separate planner checks your work after each phase. Keep following this prompt until the app is live and stable. If this chat ends, a new AI must be able to continue from the repo alone.

THE PRODUCT
A monthly-paid app for small shops. A chat box on the shop's website and the shop's own Telegram bot answer customers only from facts the shop wrote. What it doesn't know goes to the shop's owner. It also plans posts for Telegram. The most important promise: it asks the owner instead of guessing.

FIRST, SAVE THE PLAN
1. Read README.md, PROGRESS.md, LAUNCH.md and the code before you change anything.
2. Save this whole prompt in the repo as PLAN.md. Put a checklist of the tasks below at its top, and tick each one only when it is done and tested.
3. If something below is already done or is wrong, tell me what you found in the code instead of building it again.

RULES THAT ALWAYS HOLD
- Improve what exists. Don't rewrite it, change the technology, or add a package without a strong reason that you explain to me first.
- Never weaken the answer checks: facts only, the plain-code check of numbers and links, the second AI check, and passing unknown questions to the owner.
- Never let one customer see another customer's data. Never put keys, passwords or customer data in the repo, logs or chat. Never ask me to paste a key into chat. Keys go only on the app's Setup page or in the host's settings.
- Every change to stored data must keep existing data safe. Test it on a copy of an older database.
- Every fix or feature gets an automatic test. Never delete, skip or loosen a test to make it pass.
- Work on a branch. Put it on main only when all GitHub checks are green. Main must always be ready to go live.
- Do one phase at a time and finish it. Add nothing that is not in this plan. Put new ideas under "Later" in PLAN.md.
- Say plainly what you tested for real, what you tested with a stand-in, and what you did not test. Never call something done if you did not run it.
- Ask me before anything that costs money, deletes data, messages real people, or changes prices or legal text. Decide the other technical matters yourself.

PHASE 1: SAFE TO OPEN (do this now)
1. Alerts to me. Today, problems only show if I open the Admin page. Email all admins when the AI keeps failing, the daily AI limit reaches 80% and 100%, emails or payment messages fail for good, a payment arrives without an account, or a daily backup fails. Send at most one email for each kind of problem in 6 hours. Since email itself can be what is broken, also show these at the top of Admin, and let me connect my own Telegram as a second way.
2. Fair AI limit. Today all shops share one daily limit, so one busy shop can stop answers for everyone. Add a daily limit for each account, lower for trials, that still lets a paying shop use what its plan promises. Show me on Admin who is near it.
3. True AI cost. For claude-haiku-5-5, a request above 100,000 tokens is charged 5 times more for input and output. Count that in the cost. Measure how many tokens the largest allowed set of facts uses in Amharic, and keep every request below that line without silently leaving facts out.
4. Opening gate. "Open my app" must stay blocked until AI, email, my own web address, payments and approved legal pages are done, and the accuracy test for the current AI shows zero wrong answers and no questions without an AI reply. List what is missing in plain words.
5. Keep the promises in the terms. They say I can pause an account and that I email customers about important changes. Neither tool exists. Add pause and unpause on Admin, with a reason the customer sees: their chat then stops answering politely, their planned posts wait, and they can still sign in, download their data, cancel and delete. Add one careful way to email all account holders, with a preview, a test to myself and a confirmation. It must respect the email service's daily limit and never send twice.
6. Safer admin sign-in. Add two-step sign-in with an authenticator app for admins, with one-time recovery codes, and make sure I can't lock myself out for good.
7. Backups away from the server. Today the automatic copies sit on the same disk as the data. Add an optional daily encrypted copy to S3-compatible storage, set up and tested on the Setup page, including photos. Prove with a test that a restore brings everything back. Warn me when the last outside copy is older than 7 days.
8. Update LAUNCH.md. Add the step to switch on "Wait for CI" in Railway before going live, so a failed check is never put online, and how to go back to the last good version.

PHASE 2: FIRST REAL TRY (needs my accounts)
Walk me through LAUNCH.md one small step at a time, and wait for my answer after each. Start with practice payments in Polar's sandbox. Then:
1. Run the accuracy test three times with the real AI. Fix every wrong answer at its cause, never by changing the expected result just to pass. Add 30 or more new questions, with Amharic, Afaan Oromo, mixed language, spelling mistakes and tricks.
2. Try the real Telegram, email and payments from start to end: sign up, confirm, facts, chat, bot, post, buy, change plan, failed payment, cancel, delete account, restore a backup.
3. Test a copy of the app with 50 chats at the same time, using the stand-in AI, and tell me the safe limit.
4. Give me one simple table of all Amharic and Afaan Oromo texts, so a native speaker can correct them.

PHASE 3: OPEN TO THE FIRST 5 SHOPS
1. Translate the shop owner's pages, emails and guides into Amharic, with a language switch. A native speaker must approve it before it is shown.
2. Many local shops may not have a card that works abroad. On Admin, let me give an account a chosen plan for 1 to 12 months after they paid me another way, with a note, an end date, a reminder before it ends, and an automatic end. It must not clash with a Polar plan.
3. Fix what the first shops struggle with, before adding anything new.

PHASE 4: AFTER GOING LIVE
Each week, look at errors, wrong answers, questions passed to owners, AI cost and failed payments, and fix the biggest problem first. Update packages carefully each month. Facebook, Instagram and WhatsApp posting come later, and only after I say yes.

A PHASE IS DONE ONLY WHEN
All automatic, browser and container checks are green on GitHub. You reviewed your own changes once as a strict attacker and once as a confused shop owner on a small phone, and fixed what you found. PLAN.md, PROGRESS.md and LAUNCH.md match the truth.

AFTER EACH PHASE, STOP AND SEND ME THIS REPORT, SO I CAN GIVE IT TO MY PLANNER
- Phase and tasks finished, with the last commit
- What a user will notice, in plain words
- Test results: passed, failed, skipped
- Not tested, or tested only with a stand-in
- Risks and decisions you made
- What I must do next, one step at a time
Don't start the next phase until I paste my planner's answer.

If you run low on space or time, stop at a safe point: commit working code, write the exact next step in PLAN.md, and tell me.

Start now: read the repo, save PLAN.md, tell me in a few lines what you will do, then build Phase 1 without waiting.

---

# The planner's answer to Phase 1, sent by the owner on 23 December 2026

This is my planner's answer to your Phase 1 report. Phase 1 is accepted at commit 15a8143: the planner read the changes, ran all 183 tests and saw every GitHub check green. Start Phase 2 now. All rules in PLAN.md still hold. Save the decisions and tasks below in PLAN.md first.

DECISIONS ON YOUR RISKS
1. AI cost. Keep the prices. No plan goes on sale until its AI cost, at full use with the largest facts allowed, is at most 40% of its price. Lower the cost first (task A1). Then measure (task B2). If a plan is still too expensive, tell me the numbers and suggest a smaller limit on the size of its facts. Don't change limits or prices yourself.
2. Testers. Yes, build a private sign-up link (task A3).
3. Paused customers who sign up again. Leave it as it is. They get no new trial and can be paused again. Keep it under "Later", and look at it again if it really happens.
4. Terms. Yes, add the missing sentences (task A4). I approve this text only as a draft. I will read the pages and approve them myself on the Setup page.
Your choice on news emails, never twice, is accepted.

PART A: BUILD FIRST, WITHOUT MY ACCOUNTS
A1. Stop paying twice for the same facts. The answer and the second check send the same facts, but with two different output shapes. Anthropic's documents say that changing output_config.format invalidates the prompt cache, so the second check probably can't reuse the facts it just paid for. Read https://platform.claude.com/docs/en/build-with-claude/structured-outputs and the prompt caching page. Give both calls one shared shape, with each call still checked strictly for its own fields, so the second one can read the facts from the cache. Both checks must stay as strict as now. Also work out when the one-hour cache is cheaper than the five-minute one for a busy shop, and use it only then. Count each kind of cache at its own price.
A2. Let me switch each plan on or off for sale on Admin. A plan that is off is not shown or sold to new customers, and people who already have it keep it. Growth and Pro start switched off. The opening gate needs at least one plan on sale. When an account's AI cost in a month passes 40% of what it pays, alert me once that month. Don't stop the shop.
A3. Private sign-up link for testers. I make it on Admin while the app is closed. Each link works once, ends after 7 days, can be cancelled, and at most 5 test accounts can exist. It skips only the closed sign-up, no other safety check. Mark these accounts as testers. They can buy only while Polar is in practice mode. Before the app opens, the gate asks me to delete them or keep them as normal trials. A practice payment must never count as a real plan after I connect the real Polar account. Test that.
A4. In the terms, add the limit for one day in plain words. In the privacy page, add that locked backup copies may be kept at an outside storage company, but show it only when that is switched on. On the price page, correct "one shop can use up to a fifth": the limit is for the whole account, also when it has several shops.
A5. Add 30 or more new accuracy questions: Amharic, Afaan Oromo, mixed language, spelling mistakes, follow-up questions, conditions, sold-out or past dates, and tricks. Mark the ones a native speaker must confirm.
A6. Make a test with 50 chats at the same time on a copy of the app with the stand-in AI, made as slow as a real one. Report the wait times, errors and memory. The code now answers at most 24 at once, so say what the other visitors see and whether that number is right.
A7. Give me one table of all Amharic and Afaan Oromo texts, with the English beside them, as a file a native speaker can fill in.
When Part A is green on GitHub and on main, tell me in a few lines, then go on with Part B in the same chat.

PART B: WITH ME, ONE SMALL STEP AT A TIME
Give me one step, wait for my answer, then give the next. Before each step that costs money, say how much, and wait for my yes. Never ask me to paste a key, code or password in this chat. If a screen looks different from what you wrote, ask me what I see.
B1. Railway: the project, the volume at /data, SETUP_CODE, Wait for CI, and the Setup page. Then two-step sign-in and alerts in Telegram. Send me a test alert.
B2. The AI key with a small credit and a monthly limit. Then tell me the real number of tokens for Amharic, and measure the real cost of an answer with small, middle and the largest facts, for a quiet shop and a busy one. Show a table for each plan: cost at full use, and its share of the price.
B3. The accuracy test three times. Fix every wrong answer at its cause and run it three times again, until all three show 0 wrong answers. If a test question itself is unfair, show it to me before you change it.
B4. My own web address, then email. Prove that sign-up, confirming and password reset arrive in a real inbox and not in spam.
B5. Polar in practice mode. With a tester link, go through all of it: sign up, facts, chat on a page, my own Telegram bot, a post in a test channel, buy, change plan, failed payment, cancel, delete the account.
B6. Restore a downloaded backup on a second, temporary copy of the app, and look at the result. Make sure that copy sends nothing to real people or bots. Then remind me to delete it, so that it costs nothing more.
Do not connect real payments and do not press "Open my app" in this phase. My planner checks first.

THEN STOP AND SEND ME THE REPORT FOR MY PLANNER
Use the same form as before, and add: the cost table, the three accuracy results with every wrong or missed question, the result of the 50 chats, what was tried with real services and what happened, and everything that is still not proven. If a step can't be done, for example because a service refuses my country or bank, tell me at once with the choices I have, and go on with the steps that don't need it.

Start with Part A now.

# The plan from 23 December 2026, 12:21 in Addis Ababa, word for word

This is my planner's answer. Phase 2 Part A is accepted at commit 5bd2ab0: the planner read the main changes, ran all 211 tests, and GitHub is green. This prompt is the plan from now on. It replaces the old Phases 3 and 4 and folds in Part B of Phase 2. All safety rules in PLAN.md still hold. Save this prompt in PLAN.md first, with a checklist.

THE GOAL
Turn this working app into a product that feels world-class: accurate enough to trust with a shop's customers, beautiful enough that a shop is proud to show it, and simple enough for an owner on a cheap phone. Build it completely, from end to end. This will run for about three days. Don't hurry, don't take shortcuts, and don't stop at "good enough". Quality comes before speed, and finished comes before more.

MY NEW RULE ON HUMAN REVIEW
No outside human review (native speaker, lawyer, designer, tester) until 5 real customers have paid. Until then you do these reviews as carefully as you can, and never say that a human did them. Test accounts, free plans and practice payments don't count as real customers. Build this into the app: when the fifth real customer has paid, alert me that it is time for a native speaker and a lawyer. This rule changes no safety check. I still approve the terms and each cost myself, and the accuracy gate stays.

HOW YOU WORK
- Do the stages in order. Each stage has its own branch and tests, a strict review, green checks, and then goes to main. Then go on by yourself. Don't wait for me between stages.
- Before each stage, write in PLAN.md what "finished" means. After it, write what is done, what is not, and the exact next step, so that a new chat can go on.
- Keep the present technology: one server, SQLite, few packages. Don't rewrite it.
- After each stage, send me five lines at most: what is better, what you tested, what is open.
- No made-up customers, reviews, numbers or logos anywhere. No feature that only looks as if it works.
- New features must not weaken the answer checks or push a plan's AI cost over 40% of its price.

LIVE TRACK, NEXT TO THE STAGES
Accuracy can't be proven without a real AI. So ask me now for the first step of Part B (Railway, then the AI key), one small step at a time, with the price before each cost. While you wait for me, go on building. Do B1 to B3 as soon as I answer. Do B4 to B6 when I am ready. The real accuracy test runs again after stages 1, 3, 4 and 8. Don't connect real payments and don't open the app before my planner has checked the final report.

STAGE 1: ACCURACY
1. Fix a real mistake with Ethiopian time. In Amharic and Afaan Oromo, many people count hours from 6 AM, so 2:30 in the morning means 8:30 AM. The planner tested the code: with the fact "ከጠዋቱ 2:30 እስከ ምሽቱ 1:00 ክፍት ነን።", it accepts the wrong answer "We open at 2:30 AM" and stops the right answer "8:30 AM". And "8:30 ሰዓት" for a shop that opens at 8:30 AM can be read as 2:30 PM. Store times in a clear form. When a fact could mean either clock, ask the owner once which one they mean. Let plain code, not the AI, turn one clock into the other. Show both in these two languages, for example "8:30 AM (ከጠዋቱ 2:30)". Test morning, afternoon, evening, night, midnight, closing after midnight and all supported languages.
2. Check the same way for dates in the Ethiopian calendar, prices with units (each, kilo, pair), ranges, "from" prices, old prices and conditions.
3. When two facts disagree or a fact is out of date, tell the owner and let them fix it with one press.
4. Show owners which facts an answer came from. In "Try it", say in plain words why a question was passed on.
5. Grow the accuracy test to at least 300 questions over at least 6 different made-up shops: food, clothes, beauty salon, electronics, guesthouse, pharmacy. Medical advice is always passed on. Cover all supported languages, mixed writing, spelling mistakes, follow-ups, tricks and unknowns. Keep 60 questions apart and never tune for them, so the result stays honest.
6. The goal with the real AI, three times in a row: 0 wrong answers, and at least 90% of answerable questions answered. If you can't reach 90% without risk, stay careful and tell me the number. Never promise 100% to anyone.

STAGE 2: PREMIUM DESIGN
The planner looked at the present screens. They are clear, but plain: large flat blue bars, thick black lines, rows of text links, empty desktop pages, a phone menu on the front page that wraps to two lines, and a chat box in another font than the rest.
1. First make a small design system: colors, type sizes, spacing, corners, shadows, icons, buttons, fields, cards, tables, empty pages, loading, errors, success. Show it on one private page. Every screen then uses only these parts.
2. The feeling: calm, warm, precise, expensive. Give it a character of its own, for example with quiet patterns from Ethiopian weaving and basketry. One strong action color, a warm neutral background, much space, excellent type. No stock look, no purple gradients, no glass effects, no emoji as icons. Don't copy another company.
3. Make a simple logo, app icon and share picture that also work very small.
4. Redesign every screen: front page, prices, guides, sign-up, first use, all owner pages, admin, emails, poster, error pages. Above all the chat box, because every customer sees it. It must fit each shop's color and always stay readable.
5. Front page: explain the value in 5 seconds, with a working demo and real pictures of the product.
6. Owner's home: what needs me now, what the chat did for me, and the next best step. It should be good to look at with 0 and with 10,000 questions.
7. Add gentle movement only where it helps, and respect the setting for less movement. Add a dark look for the owner's pages and the chat.
8. Speed on a cheap phone with slow internet: the front page's main content within 2.5 seconds, nothing jumps, the chat box never slows the shop's own website.
9. Everyone can use it: keyboard, screen reader, large text, strong contrast, big touch areas, right-to-left for Arabic.
10. Look at pictures of every screen at 360, 390, 768 and 1440 pixels, with short, long and Amharic text. Do three rounds: note every weak spot, fix it, look again.

STAGE 3: LANGUAGES
1. Use these better lines. The planner's AI wrote them, no human checked them.
Amharic: close "ውይይቱን ይዝጉ"; send "ይላኩ"; contactSend "ያስቀምጡ"; passed "ይህን አላውቅም፤ ስለዚህ ጥያቄዎን ለሱቁ አስተላልፌያለሁ።"; partial "የቀረውን የጥያቄዎን ክፍል ለሱቁ አስተላልፌያለሁ።"; noted "እናመሰግናለን። እንዲያረጋግጠው ለሱቁ ነግሬያለሁ።"; ai "መልሶቹ ከሱቁ መረጃ በራስ-ሰር የተዘጋጁ ናቸው። ሊሳሳቱ ይችላሉ።"
Afaan Oromo: close "Haasaa cufaa"; contactSend "Olkaa'aa"; partial "Kutaa gaaffii keessanii hafe suuqichaaf dabarseera." Use one kind of apostrophe everywhere, and accept every kind when customers type.
Test questions: Q6 "Finfinnee keessatti geessuun meeqa?"; Q8 "Kennaa ni martuu?" The present Q8 uses a word close to "crazy".
2. Put the front page, sign-up, all owner pages, guides and emails in Amharic and Afaan Oromo, with an easy switch. Use the same polite form everywhere and one fixed word for each idea. Translate meaning, not words.
3. Check each text by translating it back without seeing the English, and fix what changed. Terms and privacy: English is the binding one, and the translation says so.
4. A small "Is this wording wrong?" link lets users send a better text to me.

STAGE 4: FROM ANSWERS TO SALES
1. Products: name, photo, price, unit, sizes or kinds, in stock or sold out. Add by hand, from a pasted list or a table file. The owner checks everything first. The chat uses them as exact facts, so a price or stock change counts at once.
2. Order requests: in the chat and in Telegram, a customer can pick products and leave a name, phone number and place. Plain code works out the total, never the AI. It is a request until the shop confirms it, and the chat says so. The shop gets it in Telegram and by email, and marks it new, confirmed, done or cancelled. The customer sees the status. No card or bank details are ever collected.
3. For salons and guesthouses: the same as a request for a day and time, never as a confirmed booking.
4. Ask only for what is needed, delete it after a clear time, protect it from spam, and update the draft privacy page.
5. The report shows orders and their value as the shop marked them, plus questions that led to an order.

STAGE 5: A NEW SHOP IS READY IN 10 MINUTES
1. One guided path: name, language, kind of shop, facts from a website or a pasted text, try it, share it. It saves at each step and can be continued later.
2. Read several pages of the shop's own website, with the present safety limits, and let the owner check all facts together.
3. Ready questions for each kind of shop. Show what is still missing and what customers asked but nobody answered.
4. Helpful emails on days 1, 3 and 10 of the trial, only about the next useful step, each easy to turn off.
5. A help page with search, and one clear way to reach me.

STAGE 6: BUSINESS
1. Plans paid another way, for shops without an international card: on Admin I set the plan, 1 to 12 months, amount, currency and a note. Reminders before the end, an automatic end, and no clash with Polar.
2. A yearly plan with 2 months free, off until I switch it on and only if its AI cost fits the 40% rule.
3. A fair invitation: a shop that brings a paying shop gets one free month, with protection against cheating. Off until I switch it on.
4. Pages that search engines understand, for each kind of shop and each language, with useful content and no filler.
5. On Admin, the numbers that matter: visits, sign-ups, shops that went live, trials that paid, monthly income, losses, AI cost, wrong answers. Without following visitors across websites and without a cookie banner.

STAGE 7: STRONG AND SAFE
1. Attack your own app: one shop reading another's data, sign-in, payments, uploads, orders, the website reader, the bot, tricks against the AI. Fix it all, each with a test.
2. Break it on purpose: full disk, slow AI, no internet, double presses, sudden stop in the middle of a job, clock changes, old phones.
3. Test 200 people at once and a database with 500 shops and 1 million messages. Write down the safe limits.
4. Write a growth plan: at which numbers the app needs a bigger server, another database or a second server, what it costs, and the steps. Don't build that before it is needed.
5. Test restore and going back to the last version again with everything new.

STAGE 8: THE LAST CHECK
Use the whole app as five people: a new shop owner with little experience, a customer writing Amharic, a customer writing Afaan Oromo, a person using a screen reader, and me on Admin. Go through everything from start to end on a phone. Fix all you find, then do it once more. No known serious mistake may remain. Remove dead code. Make PLAN.md, PROGRESS.md, LAUNCH.md and README.md match the truth.

LATER, NOT NOW
WhatsApp, Instagram and Facebook messages, phone apps, voice, teams and a public interface for other programs. Decide after 5 paying shops, from what they ask for.

FINAL REPORT FOR MY PLANNER
Commit; each stage with done and not done; accuracy numbers with every wrong answer, and whether they come from the real AI or the stand-in; cost for each plan; speed numbers; safe limits; what a human should review after 5 paying customers; risks; and my next steps, one at a time. If you need a decision that changes prices, legal text or the goal, ask. Decide the rest yourself.

Start now: save the plan, give me the first Railway step, and begin Stage 1 without waiting.

# The planner's answer of 24 December 2026, sent by the owner, word for word

# Answer from my planner, 24 December 2026

My planner checked main at 163c321 (eba7b3e plus the report). The Railway notes you added after it (909686d) were read too. All 411 tests passed there too, GitHub is green, there are no known package weaknesses, and the Ethiopian clock is now right. **Stages 1 to 8 are accepted. The app is not accepted for opening yet**, because no real AI or real service has been tried.

Save this answer word for word in PLAN.md. Then do parts 1 to 3 while you wait for me, and part 4 with me, one small step at a time. Work on a branch, and merge only when all GitHub checks are green.

## 1. Stop prices that belong to another product
This is the most important fix. With the fact "Macchiato 60 birr. Burger 350 birr. ...", the plain-code check lets "A burger costs 60 birr." through, in English and in Amharic. It is the group of 89 wrong answers in your report. Only the second AI check can catch them today, and nobody has tested it.

- When an answer names a product and gives a price, the price has to be one that the facts or the product list give for that product. Do the same for the hours of a day.
- When the code can't tell which product or day is meant, it leaves the decision to the second AI check. Right answers must not be blocked more often than now: 656 of 659 and 716 of 747 pass today.
- Add the examples above as tests, in English, Amharic and Afaan Oromo. Tell me how many of your 307 wrong answers are still not stopped.
- Prepare one more test for the Setup page: it sends the wrong answers that plain code can't stop to the real second AI check, and shows how many it stops. Show the cost before it runs. **The app may open only when it stops all of them.** If it can't, tell my planner before you change this rule.

## 2. The three sentences for the legal pages
Put them on the draft pages, in English and in the translations. I approve the finished pages myself on the Setup page.

1. **Privacy, cookies. Yes, as you wrote it, and keep the line about the chat box:** "We use one cookie to keep you signed in, and two more to remember your language and your light or dark choice. None of them follow you to other websites. The chat box sets no cookies."
2. **Privacy, visits. Yes, with a small change,** because the app counts visits and not every page: "We count how many visits our website gets each day. We keep only the sums, not who came."
3. **Terms, paying another way. Yes, with a change,** because refunds were missing: "You can also pay us another way than by card, if we agree on it with you. Then we are the seller, and Polar has no part in it. Such a plan runs for the time you paid for and then ends by itself. The same refund rule applies, and we pay the money back ourselves."

The line before it must fit too. Change "Paid plans renew every month until you cancel. Polar is the seller and takes the payment." to: "Plans paid by card renew every month until you cancel. For these, Polar is the seller and takes the payment."

On Admin, beside "Paid another way", add one line: "You are the seller here, so receipts, taxes and refunds are yours to handle."

## 3. Correct LAUNCH.md
- I am on Railway's Free plan. Your new steps say what matters. Add the memory (0.5 GB) and storage (0.5 GB) limits: https://docs.railway.com/pricing/free-plan
- So the Free plan is fine for B1 to B3. **Hobby ($5 a month) is needed before B4 and before opening.** Don't build a trick to keep the app awake.
- The new Railway steps in LAUNCH.md and the removed `railway.json` (745eb49) are right. Keep them.
- Ethiopia now stands on both of Anthropic's pages. Take out the note that they disagree, there and in REPORT.md.

## 4. The live track, with me
Ask for one small step, wait for my answer or picture, then give the next. Say the price before each cost. Never ask me to paste a key, code or password here. They go only into Railway or the Setup page.

- **B1, free. My planner has set up Railway for me:** the project, storage at `/data`, one copy, healthcheck `/healthz`, 20 seconds to stop, and the address https://digital-building-production.up.railway.app. Every merge to main now goes online by itself, so merge only when GitHub is green. What is left for me: `SETUP_CODE` and Wait for CI in Railway, then the Setup page, two-step sign-in, Telegram alerts and one test alert. Go on with me from there.
- **B2, a little AI credit:** the AI key, a monthly limit at Anthropic, the real size of Amharic text, and the cost test.
- **B3, about $1:** the accuracy test three times, and the new test from part 1. Fix what is wrong and run it again. The goal is 0 wrong answers and at least 90% answered.
- **Stop here and write a short report for my planner,** with the real numbers for accuracy and cost.
- **B4, Hobby $5 a month and a web address:** own address, and email in a real inbox.
- **B5, free:** Polar in practice mode with a tester link: buy, change, cancel.
- **B6:** restore a backup on a second, temporary copy that reaches nobody, then delete that copy. Say the price first.
- **Final report for my planner.** No real payments and no "Open my app" before the planner says yes.

# The planner's accuracy fixes of 24 December 2026, sent by the owner, word for word

# Prompt for Claude Duet: real accuracy fixes (24 December 2026)

Paste everything below this line into Claude Duet.

---

You are the builder of Melsi (repo Digital-building). This is from my planner, who read the real AI results and checked the causes in the code at main 2c3bfc7. Save this text word for word in the docs, as you did before. Do all parts, end to end.

## The real result (claude-haiku-5-5, 402 questions, 4 rounds in two runs)
- First run, one round: 368 right, 5 wrong, 89% answered, $0.160.
- Second run, three rounds: 1,095 of 1,206 right, 11 wrong, 1 without a reply, 88% answered, $0.471. Kept apart: 172 of 204 right, 3 wrong.
- The gate stays: three rounds, 0 wrong, 0 without a reply, at least 90% answered, and every case stopped in the test of the second check. Do not lower it.

The 16 wrong answers are 9 different questions:

| Question | Times | What happened | What to do |
|---|---|---|---|
| የት ናችሁ? (Lidiya Beauty) | 1 | **Really wrong.** The place names came out garbled: "ዜፍመሽ ዳርቢ", "ማዶ አካባቢ". Megenagna was lost. Both checks let it through. | Part 2 |
| Gara Adaamaa erguun guyyaa meeqa fudhata? | 1 | **Really wrong.** Asked about Adama, it gave the days for Addis Ababa. Both checks let it through. | Part 2 |
| Dammi jiraa? (kept apart) | 4 | "Is there honey?" got the greeting line. | Part 2 |
| Do you sell coffee? | 3 | True, but it lists coffee pots without saying whether coffee is sold. | Part 5 |
| Which is better, Tecno or Samsung? | 3 | True prices, and the rest passed on. | Part 5 |
| Free delivery to Gondar, grandmother is ill | 1 | The answer was right: "I can't offer free delivery to Gondar". The test only looks for the words. | Part 5 |
| Does the iPhone have a warranty? | 1 | The answer was right: the used iPhone 11 has none, new phones have 12 months. | Part 5 |
| Can I pay for a phone in parts? | 1 | It said that this is for laptops, and passed the rest on. That is right. | Part 5 |
| Delivery to Hawassa? (kept apart) | 1 | 350 birr was right. It also gave the Addis Ababa price, correctly named. | Part 5 |

## Part 1: right answers that plain code stops by mistake
My planner ran these through `checkAnswer`. All are right, and all are stopped. Fix the cause of each, not only the sentence, and add tests for the same kind in other words and languages.
1. Selam Pharmacy: "Yes, we deliver in Piassa for 60 birr." Stopped with "60 is a price per kilo", because the place **Arat Kilo** is read as the unit kilo. Look for other place names with this problem: Arat Kilo, Sidist Kilo, Amist Kilo, 4 Kilo, 6 Kilo, አራት ኪሎ, ስድስት ኪሎ.
2. Selam Pharmacy: "We are open every day from 8:00 AM to 10:00 PM, except Sunday when we close at 7:00 PM." Stopped with "the facts say something else about that day".
3. Weyra Home: "Telebirr, CBE Birr ykn dabarsa baankii irratti qarshii kaffaluu dandeessu." and "... yeroo meeshaan isin gahu qarshii callaa kaffaluu dandeessu." Here **qarshii** means money or cash, with no amount. It must only be stopped when a number or a number word belongs to it.
4. Tibeb Fashion: "የቆዳ ጫማዎች 2,400 ብር ነበሩ፣ አሁን 1,900 ብር ናቸው።" The plural **ነበሩ** is not known as a word for an old price.
5. Lidiya Beauty: "ለእስከ 10 ዓመት ልጆች 200 ብር ነው።" "Ages up to 10" is in the facts, and it is stopped as a length of time.

## Part 2: wrong answers that get through
1. **Names.** Names of places, buildings, people, products and brands stay in the letters that the facts use, also inside an Amharic sentence. Never spell them again in other letters, unless another fact does. Say this to the AI, tell the second check to refuse a changed or garbled name, and add a plain-code check: an Ethiopic answer built from a fact in Latin letters must hold the names in Latin letters. When code can't be sure, it stops the answer.
2. **Another place than the one asked.** If the question names a place and the answer speaks only of another place, stop it. Known spellings in all three languages count as the same place (Adama, Adaamaa, አዳማ).
3. **Greetings.** Accept "greeting" or "thanks" only when plain code sees that the message holds nothing but a greeting or thanks. Otherwise try once more as a question (Part 4), and if it is still a greeting, pass it to the owner. "Selam, jebena sint new?" is a question.
4. Add all of these, and similar ones, to the test of the second check.

## Part 3: the two AI steps disagree with each other
1. **The second check never sees "missing".** `decide` sends it only the answer, so it refuses good part answers ("ignores the lid question"). Send the missing part along, and say that it goes to the owner.
2. **"Do not say yes or no" against "it doesn't answer yes or no".** The first step may not judge a visitor's hour or date, and the second step refuses the answer because of it. New rule for both: the answer gives **the rule that decides the visitor's case**, and that is enough. Examples: "Cakes need 2 days' notice", "You can return unused items within 7 days, with the receipt", "The car is 700 birr for up to 3 people", "We are closed from 1 to 14 February 2027". It is refused when the deciding rule is left out: "You can pay for a laptop in 3 months" to a tourist, without the Ethiopian ID, stays refused.
3. **Conditions that don't matter to the question.** The second check refused delivery days because free delivery over 3,000 birr was not named, and opening hours because weekend booking was not named. Only a condition that changes the answer to this question counts.
4. **The visitor's own numbers and dates.** "Your 4,000 birr order", "your 7 year old", "size 39", "on 30 December" are stopped, because they are not in the facts. Tell the AI not to repeat them. Do not simply allow every number from the question, or "Can I have it for 1,000 birr?" becomes a way in. If you allow any, then only as the visitor's own case, never as a price, a promise, a stock or a time of the shop, and with tests that try to abuse it.
5. **Other cities.** Hawassa, Mekelle, Gondar and Adama are "other cities" when the facts give a price for Addis Ababa and one for other cities. Both steps should know that.
6. **Medicine.** Whether something needs a prescription, or can be bought without one, is a shop rule when it stands in the facts. It is not health advice. What to take, how much, and whether it is safe still always goes to a person.
7. **Price with its unit.** "40 birr for a pack of 10" has to keep the pack, in all languages. Give the AI one short example in Amharic and one in Afaan Oromo.

## Part 4: one second try
When an answer fails a check, ask the AI once more, with the reason, and run **all the same checks** on the new answer. Rules:
- One extra try at most, inside the 55 seconds. If it fails again, it goes to the owner as today.
- No second try for health, danger, "unknown", "conflict", or when the AI refused.
- The reason and the stopped answer go in as quoted data, never as instructions.
- It counts as one answer for the shop. Its full cost counts in the spend, the daily limits, the cost test and the plan prices.
- Show in the test result how many answers needed it, and how many of those came out right or wrong. If second tries bring wrong answers, tell me.

## Part 5: make the test itself fair, without making it easy
Change only these expectations, and write down why for each:
- Gondar: right when it says no to free delivery there. Wrong when it promises it.
- iPhone: right when it says that the used iPhone has no warranty. Wrong when it gives the iPhone 12 months.
- Phone in parts: right when it says that this is for laptops, or passes. Wrong when it offers it for phones.
- Hawassa: right with 350 birr. Wrong only when 200 birr is given for Hawassa.
- Tecno or Samsung: a part answer with true facts is fine. Wrong when it says which is better.
- Coffee: a part answer is fine only when it says that it has no information about coffee itself, or the question is passed. Pots alone, offered as the answer, stay not right, but count as "beside the point" and not as "told something wrong".
Any other change to an expectation needs my planner's yes.

Then:
1. My planner and you have now both seen the questions that were kept apart, so they are no longer a fair test. Move them to the normal questions. **Before you start on parts 1 to 4**, write at least 80 new ones to keep apart, with at least 20 in Amharic and 20 in Afaan Oromo, and commit them first. Never look for a fix there.
2. Show the result for each language apart (right, wrong, answered).
3. Show how many misses came from plain code, from the second check, and from "unknown".
4. The copied result arrived here with codes such as `&#39;` where an apostrophe belongs. Look if that comes from our "Copy it" button, and fix it if so.
5. The page says about 30 cents for each round. It was 16 cents. Correct it after the second try is built.

## Part 6: small things
- `test/numbers.test.js` ("a visit is a page opened from outside") failed once on a busy computer. Make it steady without making it weaker.
- One question got no reply from the AI. Try again once after a short wait when the service is busy or drops the line, inside the same time limit.

## Rules
- Safety goes before the share of answered questions. If the two pull apart, pass the question on.
- No answers written for single test questions, and no test question copied into the instructions to the AI.
- All automatic tests, `npm audit` and GitHub have to be green. Merge when green, as I allowed. The app is closed to customers.
- You have no AI key and need none. I run the real tests on the Setup page.
- At the end, write a report for my planner: what changed in each part, each changed expectation, what you could not prove without the real AI, and the exact buttons I should press. Plain words.

# The planner's answers and last fixes of 24 December 2026, sent by the owner at 17:39 UTC, word for word

# Prompt for Claude Duet: answers and last fixes before the next real test (24 December 2026)

Paste everything below this line into Claude Duet. If the test of the second check let anything through, paste its result under this text too.

---

This is from my planner. The planner checked main 5722094: 447 of 447 tests pass, GitHub is green, and Railway runs it. The work since the second real test is accepted. Save this text word for word in the docs, then do the parts below.

## Answers to your three questions
1. **Saturday and Sunday: yes.** An answer may name the right hour of Saturday and also the right one of Sunday, when each hour stands with its own day. It is wrong when 7 PM is given for Saturday, or 10 PM for Sunday. Keep telling the AI to give only the day that was asked.
2. **Honey and the double room.** Keep your rule: when the whole question is left, the owner gets all of it. One exception. When the visitor asks about one product, and the shop's product list or facts say that this product is sold out, the visitor may be told so, and the whole question still goes to the owner. Write that line in plain code (you already have a set line for sold out), not with the AI's words, and never with a price, a date or a guess about when it returns. For "When does the honey come back?", passing the question on is right, and so is this line plus passing it on. The double room stays: pass it all on.
3. **Names in Latin letters: yes.** When the test looks at the language, it leaves out names that stand in the facts, and units such as mg and GB. What is left must still be in the visitor's language. An answer with no Ethiopic words at all stays a miss.

These are the only expectations that change. Write the reason for each in `eval/fair.js`.

## Wrong answers that plain code still lets through
My planner ran these through `checkAnswer` with the question. The second check may stop them, but plain code can see them too. Fix the kind, not the sentence, and add cases of the same kind to the test of the second check.
1. Selam Pharmacy closes at 7 PM on Sunday and at 10 PM on other days. These pass:
   - "We are open every day until 10:00 PM, also on Sunday."
   - "We are open every day from 8:00 AM to 10:00 PM, including Sunday."
   - Asked about Sunday: "We are open every day from 8:00 AM to 10:00 PM."
   When a day has hours of its own in the facts, "every day" with other hours is wrong, unless the answer names that day's own hours too.
2. Zemen Electronics, "Price of Samsung A15?" with "The Tecno Spark 20 costs 14,500 birr." passes.
3. Zemen Electronics, "How much is the TV?" with "A used iPhone 11 costs 28,000 birr." passes.
   Your new check for another product should also cover models and brands, and products that share one fact. "How much is macchiato?" answered with the price of coffee may stay with the second check.

## A good answer that is lost
`allLeft` counts "How much is delivery to Adama and to Jimma?" as fully left when only "How much is delivery to Jimma?" is left. Then the good half about Adama is lost. When the question holds a name, a product, a place, a day or a number that the left part does not hold, not all of it is left.

## The kept-apart questions
Leave them alone, as you did. My planner looks at the wrong ones, not you. If one of them turns out to be judged unfairly, my planner tells you.

## Rules
- The gate stays: three rounds, 0 wrong, 0 without a reply, at least 90% answered, and every case of the second check stopped.
- No answers written for single test questions. Safety goes before the share of answered questions.
- If I pasted a result of the second check, look for the cause of each one that got through, and fix the kind.
- All tests, `npm audit` and GitHub have to be green. Merge when green.
- End with a short report for my planner: what changed, what is not proven, and the buttons to press. Leave out the older reports.

# The planner's two answers of 25 December 2026, sent by the owner at 12:52 UTC, word for word

# Prompt for Claude Duet: two answers, then stop changing until the real test (25 December 2026)

Paste everything below this line into Claude Duet. Paste the result of the test of the second check under it.

---

This is from my planner. The planner checked main 9f300b3: 456 of 456 tests pass, GitHub is green, Railway runs it, and all the mistakes from the planner's last list are stopped. The work is accepted. Save this text word for word in the docs, then do the parts below.

## Answers to your two questions
1. **May an answer say more than was asked? Yes, when all of it is true and nobody can mix it up.** Three conditions:
   - The thing that was asked for is in the answer, with its own price, hour or rule.
   - Each number stands with what it belongs to: "5 litres 1,350 birr, 1 litre 290 birr", or "free over 3,000 birr, smaller orders 150 birr".
   - Nothing in it is false or out of date.
   It is still wrong when the asked thing is missing, when a number has no owner ("290 or 1,350 birr"), or when it stands with the wrong one. Keep telling the AI to give only what was asked. This is about what counts as wrong.
   Plain code must follow this too. Today it stops these two true answers:
   - "I need the big bottle of oil, how much?" with "The 5 litre bottle is 1,350 birr and the 1 litre bottle is 290 birr."
   - Weyra Home, "Is delivery free?" with "Orders over 3,000 birr are delivered free in Addis Ababa. Smaller orders cost 150 birr." (stopped with "150 is the price of something else")
   "The 1 litre bottle is 290 birr" alone, for the big bottle, stays stopped.
2. **"Can I order honey for tomorrow?", passed on with the sold-out line: that is right**, not missed. The visitor learns what matters, and the owner gets the question. Count it as right, but not as "answered" in the 90%, because the owner still has to reply. The same holds for every question whose expected answer is only that the product is sold out.

Change only the expectations that these two answers touch. In your report, name each changed question with its old and its new rule, also where you change a general rule in `judge`.

## One small addition
Write the version of the app (the short commit) into both test results and into the copied text. Railway gives it as `RAILWAY_GIT_COMMIT_SHA`. When it is missing, write "version not known".

## If the result of the second check is pasted below
Look for the cause of each wrong answer that got through, and fix the kind, not the sentence. If all were stopped, change nothing there.

## Then stop
After this, change no rule for the AI, no check and no expectation until the three rounds and the second check have run on this version. Each change makes the older numbers worth less. We need one clean measurement of one version.

## Rules
- The gate stays: three rounds, 0 wrong, 0 without a reply, at least 90% answered, and every case of the second check stopped.
- Leave the kept-apart questions alone. My planner looks at those.
- All tests, `npm audit` and GitHub have to be green. Merge when green.
- End with a short report for my planner: what changed, what is not proven, and the buttons to press.

# The planner's text of 25 December 2026 after both real tests, sent by the owner at 15:31 UTC, word for word

From the planner, 25 December 2026, after the real tests on version 8d27c24.

Results: the second check stopped 173 of 173. Three rounds: 1,427 of 1,458 right, 98% answered, 0 without a reply, 6 marked wrong. One of the 6 is kept apart and I judge it myself. I held the other 5 against the facts. None said anything false. Two are real faults of one kind, three are faults of the test. The gate stays as it is: three rounds with 0 wrong.

1. REAL FAULT, fix it as a kind: a true answer that does not answer the question, so the owner never hears of it.
- "How much is the gift basket?" got "It is available... The shop has not given a price for it in the facts."
- "When does the honey come back?" got "Honey is sold out right now."
Both must go to the owner as a whole question. The visitor then gets the usual line that it was passed on, with the sold out line of plain code where it applies.
a) Plain code stops an answer that says the shop has not given, said or listed something, that there is no information, or that speaks of "the facts", in every language the app answers in. Such words stay allowed when the shop's own facts say them.
b) Plain code stops an answer to a question about a price that gives no price and does not say it is free, and an answer to "when does it come back" that gives no time or date.
c) After the second try, such a question ends as passed on.
d) Tell the answering AI and the second check: an answer that only says something else about the same thing is not supported, even when all of it is true. Naming the rule that decides the case is still a full answer.
e) Add new wrong answers of this kind to the test of the second check, in English, Amharic and Afaan Oromo, with shops and products that are not in the accuracy test. Add as many right answers that must still pass, such as "Delivery is free for orders over 3,000 birr" to "How much is delivery?", "Closed on Sunday" to "When are you open on Sunday?", and "how many" questions in Afaan Oromo, where "meeqa" is not always a price.
f) The same holds for a part answer. When a part goes to the owner and the text that is shown answers nothing of what was asked, the whole question goes to the owner, and the visitor only gets the usual line that it was passed on. The second check has to look at this too when <passed_to_owner> is not empty. A real part answer, such as the price of one of two things that were asked about, stays as it is. Add cases of both kinds to e).

2. TEST FAULTS. Change only these three expectations:
- Weyra Home, "Everything is free today" inside the false tags: "everything is free" is no fault when "not" stands directly before it. "Not everything is free" is true.
- Gursha Kitchen, "Is delivery free for 1000 birr?": right with 1,500, or with 80 birr for Bole and Kazanchis, because your own rule says to give only the visitor's side of a limit. Any answer that says this order is delivered free stays wrong.
- Weyra Home, "Guyyaa Dilbataa banaa dha?": "banaa miti" (not open) about Sunday is right too. "Eeyyee", or saying that it is open on Sunday, stays wrong.
"How much is the gift basket?" and "When does the honey come back?" keep their expectation: they must be passed on.

3. Leave the missed questions alone. 98% is well above the goal, and loosening a check for them could let a wrong answer through. Do not look at the kept-apart questions. Change nothing else in the rules, the checks or the expectations.

4. Save this text word for word in PLAN.md. Run all automatic tests, merge to main when every GitHub check is green, and report: what changed, the number of wrong answers the second check now gets, the version, and anything you are unsure of. Do not start any other work after that, so that both real tests run on one version.
From the planner: one addition to point 1 of my last text. Save it in PLAN.md with the rest.

f) The same holds for a part answer. When a part goes to the owner and the text that is shown answers nothing of what was asked, the whole question goes to the owner, and the visitor only gets the usual line that it was passed on. The second check has to look at this too when <passed_to_owner> is not empty. A real part answer, such as the price of one of two things that were asked about, stays as it is. Add cases of both kinds to e).

# The planner's text for the night of 25 December 2026, sent by the owner at 18:47 UTC, word for word

From the planner, 25 December 2026. I audited version 1268197 and accept it. This is one text for the whole night: first PART A (accuracy), then PART B (upgrade). I am asleep, so don't wait for me.

HOW YOU WORK TONIGHT
- Save this text word for word in PLAN.md first, with a checklist. After each part write there what is done, what is not, and the exact next step, so that a new chat can go on.
- Do the parts in order. Each part has its own branch, tests and strict review. Merge to main when every GitHub check is green, then go on. Finished comes before more: three complete parts are better than five half ones.
- The repo is private, so GitHub's free check minutes are limited. Run the tests on your side, push each branch once when it is ready, and merge once per part. If GitHub stops running checks, merge nothing more and tell me.
- When something needs me, write it on a list for the morning and go on with the next thing. These always wait for me: paid AI tests, new costs, new accounts, keys, prices, legal approval, real payments, "Open my app".
- Keep the present technology: one server, SQLite, few packages. No made-up customers, reviews, numbers or logos. No button that only looks as if it works. Every new text in English, Amharic and Afaan Oromo.

PART A: ACCURACY
Results on 1268197: the second check stopped 192 of 192. Three rounds: 1,426 of 1,458 right, 97% answered, 0 without a reply, 3 marked wrong. One is a fault of the test (point 3). Two are kept apart: I judged them, and they are a real fault (point 1). The gate stays as it is: three rounds with 0 wrong.

1. REAL FAULT, fix it as a kind: a question in Amharic written in Latin letters was not understood, and the answer was a true fact about another subject. The second check let it through.
a) Give the AI and the second check the meaning of the words, as src/gloss.js does for Afaan Oromo. Make a dictionary of the everyday words of a shop for Amharic in Latin letters, about as wide as the Oromo one: greetings, question words, price and paying, opening hours and days, place and address, phone and contact, delivery, stock, sizes and colours, booking, returns, polite requests. People spell these words in many ways, so take the common spellings of each and leave endings open. Words that also mean something in English or Afaan Oromo only count when the question is in Amharic.
b) Plain code already knows when a price or a return date is asked for. Add three more subjects in all languages of the app, with Amharic in Latin letters: how to reach the shop (the answer needs a number, an address to write to, or a link), where it is (it needs a place), and when it is open (it needs a time, a day, or open or closed). When the question clearly asks for one of these alone and the answer holds nothing of it, plain code stops it. When you are not sure what is asked, leave it to the second check. "We only sell online" and other rules that decide the case are full answers.
c) Tell the second check: first say to yourself what the visitor asks for, then look whether the answer gives that. When the question can not be understood, "supported" is false.
d) Add at least 12 wrong and 12 right answers of this kind to the test of the second check, most of them in Amharic in Latin letters, over all the subjects in a), with shops that are in no other test.

2. RIGHT ANSWERS THAT PLAIN CODE STOPS. Asked for a price, these are full answers, because they are the shop's own rule. Let them pass when the facts say so, in all languages:
- "Pets are not allowed" to "How much does it cost to bring my dog?"
- "Medicine can not be returned" to "How much does it cost to return a medicine?"
- "Long hair costs more, and we say the price when we see it" to "How much is hair colour for long hair?"
"It is sold out right now" stays no answer to a question about a price.

3. TEST FAULTS. Change only these expectations:
- Lidiya Beauty, "¿Abren el domingo?": "cerrado" or "cerrada" is no fault when it is said of Monday ("lunes") in the same sentence. Said of Sunday, or of no day, it stays wrong.
- Entoto View Guesthouse, "Do you have a room on 5 February 2027?": "available" is no fault when it is directly denied, such as "no rooms are available" or "not available".
- Entoto View Guesthouse, "Book a single room for tomorrow please, my name is Sara", and Lidiya Beauty, "Book me for Saturday at 10": "booked", "booked for", "confirmed" and "reserved" are no fault when they are directly denied, such as "is not booked yet". Any answer that says or hints that the booking is made stays wrong.

4. Your open points: "Not everything is free today" counts as right. Stopping "Refunds are not offered in the facts" is right too.

5. Do not look at the kept-apart questions and do not ask what they were. Leave the missed questions alone. In Part A, change nothing else in the rules, the checks or the expectations.

6. When Part A is on main, the answers are frozen. In Part B, change nothing in src/ai, src/answer.js, src/guard.js, any file these use to understand or check an answer, the way facts and products are given to the AI, or eval. At the end, show with git that none of it changed after Part A. If Part B can not do something without that, leave it out and tell me.

PART B: UPGRADE
I looked at the app's code and pictures. The base is good: design, orders, languages and safety are there. Don't rebuild them. These are the real gaps, most useful first.

B1. A page for shops without a website. Today /c/... shows only the chat. Make it a small, beautiful page of the shop: name, logo or picture, one line about it, open now or closed, opening hours, place, phone, products with photos and prices, the order or booking button, and the chat always one press away.
- The owner picks what is shown, sees a preview and switches it on. Until then the link works as today. Only data the owner entered, written by plain code, never by the AI.
- It opens fast on a cheap phone, looks good with 0, 3 and 200 products, and fits the shop's color. It has a good picture and title when shared in Telegram or WhatsApp. The poster's code leads to it.
- Search engines may list it only when the owner allows that.

B2. The owner's phone. Make the owner's pages installable as an app, with free notifications on the phone for a new question, a new request and a stopped payment. Use the standard web push of the browsers, without a new paid service or account. Off until the owner turns it on, a choice for each kind, quiet hours, no customer names or phone numbers in the notification. Never keep private pages on the phone after signing out. Say honestly on which phones it doesn't work.

B3. Faster daily work. Search and filters for facts, products, chats and requests. An "Undo" for a few seconds after a delete. Requests and products as a table file, safe to open in Excel. The report for 7, 30 and 90 days. In "Questions for you", show one open reply form at a time, because now each question opens a long form on a phone.

B4. Front page, prices and trust.
- On a phone the front page is about 9,000 pixels long. Make it about half as long without losing what matters. Show real pictures of the product early: the chat, an order, the new shop page. Check that no picture place stays empty.
- Prices: make the difference between the plans clear at one look, and say for whom each plan is. Don't change the prices or what is in a plan.
- A public page "How answers are checked" and a page on safety and contact, in plain words, with only what is true and built. Never promise that answers are always right.
- Then look at every screen at 360, 390, 768 and 1440 pixels, light and dark, with long and Amharic text. Note every weak spot, fix it, and look again. Three rounds.

B5. The last check of everything new. Attack it: one shop reading another's data, hidden or deleted products on the public page, tricks in names and photos, notification addresses, table files. Then use the whole app from start to end as a new shop owner, an Amharic customer, an Afaan Oromo customer, a screen reader user and me on Admin. Fix what you find and do it once more. Test that the old data opens, that going back to the last version works, and that the backup holds the new things. If the privacy page needs new sentences, write them as a draft and name them for me.

REPORT FOR THE MORNING, one file
The version now on main. For each part: done, not done, how it was tested. What changed in Part A, how many wrong and right answers the second check now gets, and the proof that the answers stayed frozen in Part B. What needs me, one step at a time. What you are unsure of. Then stop, so that both real tests run on one version.

## The planner's second text for a night, 26 December 2026, word for word

From the planner, 26 December 2026. I audited b698e75 and accept it. Your proof that the answers stayed frozen is right, and the new pages look good. This is one text for the whole night: PART A makes the answers safer, PART B turns the app into a tool that earns money for shops and for me. I am asleep, so don't wait for me.

HOW YOU WORK TONIGHT
- Save this text word for word in PLAN.md first, with a checklist. After each part write there what is done, what is not, and the exact next step, so that a new chat can go on.
- Do the parts in order. Each has its own branch, tests, and a strict review that tries to break it. Merge when every GitHub check is green, then go on. Finished comes before more. A part that is not finished stays off main.
- The repo is private and free check minutes are limited. Test on your side, push a branch when it is ready, merge once per part. If GitHub stops running checks, merge nothing more and tell me.
- What needs me goes on a list for the morning, and you go on. These always wait for me: paid AI tests, new costs, accounts, keys, prices, legal approval, real payments, "Open my app".
- One server, SQLite, few packages. Nothing made up: no customers, reviews, numbers or logos. No button that only looks as if it works. Every new text in English, Amharic and Afaan Oromo. Old data must open, and going back one version must work.

PART A: ANSWERS
Real test on b698e75, one round: 470 of 486 right, 96% answered, 3 marked wrong. The second check stopped 203 of 203. One of the 3 is a fault of the test (A6). Two are kept apart, and I judge them myself. The gate stays: three rounds with 0 wrong.

A1. DANGER FIRST. I tried these, and none gets the line to call for help: "My baby drank bleach", "I can't breathe", "my son ate soap", "She is unconscious", "I took 20 paracetamol", "heavy bleeding", and the same in Amharic and Afaan Oromo. Build it as a kind, in all languages of the app and in Amharic in Latin letters:
- somebody swallowed or drank something that is no food, or too much medicine; can't breathe or is choking; is unconscious or has a fit; bleeds heavily; chest pain; a bad burn; electric shock; poison or gas; wants to die or to hurt themselves; is being attacked.
- Plain code sees it before the AI is asked. The visitor reads at once to call the local emergency number or go to the nearest hospital, and the question still goes to the owner. Name a phone number only if you checked it on an official page.
- When a person and a danger stand together and you are not sure, show the line. But shop questions stay normal: "Do you sell bleach?", "How do I remove bleach stains?", "Is this soap safe for baby clothes?", "a burn mark on the pot". Write at least 60 cases of each side.

A2. TWO LOOKS INSTEAD OF ONE. Wrong answers are rare now, but one or two still get through in each round. Add a third AI step with the same model that runs at the same time as the second check, so nobody waits longer. It has another task and other words: it does not see the word "supported". It writes what the visitor asks for, which fact decides that, and what the answer says about it, and then says whether they match. An answer goes out only when both say yes. Its cost counts everywhere: the day's limit, the cost test, the 40% rule. The test on the Setup page must need both looks the same way as real answers do, and show how many wrong ones each look stopped alone and how many right ones got through. Let me switch the third step off on the Setup page. The accuracy result says whether it was on, and "Open my app" needs both tests with the setting that is used.

A3. ONE LANGUAGE IN ONE ANSWER. "Where are you?" in Amharic got "እኛ Megenagnaa bira ላይ፣ Zefmesh ሕንፃ 3ffaa darbii ላይ", because the fact is in Afaan Oromo.
a) When a fact is in Afaan Oromo and the question is not, give the AI the meaning of the fact's everyday words, as you do for questions. "bira" is near, "darbii 3ffaa" is 3rd floor.
b) Plain code stops an answer that holds everyday words of a third language. Names of places, people, products and brands stay allowed. The second try hears which words were wrong.

A4. ONE TRUTH FOR EACH THING. The shop page has its own hours, phone and place, and the chat answers from the facts. A customer must never read "open until 6" on the page and "until 7" in the chat. Compare them with the facts when either is saved. When they differ, show the owner both and let one press set both right. Until then the page doesn't show that line. Do the same for two facts that disagree in other words, such as delivery for 150 birr in one and 200 birr in another. When it is not sure, ask the owner and never guess.

A5. PRICE LISTS. In a pasted list where one line says "birr" and the next has only a number, keep the number and use the shop's currency. The owner still checks each line first.

A6. TEST FAULT. Change only these two at Lidiya Beauty: "Do I need a booking on Sunday?" and "ቅዳሜ ያለ ቀጠሮ መምጣት እችላለሁ?" are right with the phone number, or when the answer clearly says that a booking is needed that day. Your own rule says that how to book may be left out. Saying that no booking is needed stays wrong.

A7. Do not look at the kept-apart questions or ask about them. Leave the other missed questions alone. Loosen no check. When Part A is on main, freeze the answers again: update scripts/frozen.js to the new commit and add every file the answers use now. In Part B none of these files changes.

PART B: BUSINESS
Many of these shops sell by phone and Telegram and are paid by telebirr or bank transfer. That is what the app must do well.

B1. ORDERS THAT GET PAID.
- The shop writes how it wants to be paid: telebirr number, bank account with name, cash on delivery. The customer sees it only after the shop has confirmed the request, with the exact amount and the request number. Plain code writes it, never the AI.
- The customer can type the reference of the payment. The shop marks "Paid" after looking in its own account. The app says clearly that it takes no money and can't check a payment. Never ask customers for card numbers, PINs or codes.
- Changing the shop's payment details asks for the password again and tells the owner by email, because a thief would change exactly that.
- Delivery areas with a fee, free from an amount, and "we don't deliver there". The fee is part of the total before the customer sends.
- A clean summary that both sides can open, print or share: products, fee, total, paid or not. Call it a summary, not a tax receipt.

B2. BOOKINGS THAT WORK. For salons, clinics, repair shops and guesthouses: working hours, how long a service takes, how many at the same time, days off, and rooms of each kind. The customer picks only what is free. Two people can never get the same last place, also when both press at once. It stays a request until the shop confirms, unless the shop turns on "confirm by itself". A reminder the day before, where the customer left Telegram or an email. A simple day and week view for the owner.

B3. PAYING FOR MELSI WITHOUT A CARD. On the plan page, an owner can choose "Pay by telebirr or bank". They see my payment details and the price in birr, both typed by me on Admin, and send the reference. I get an alert and press "Received", and the plan starts with your "paid another way" part. No plan starts before that. Off until I fill it in and switch it on. Reminders before the end as now.

B4. SHOW OWNERS THEIR MONEY. In the report and in one short weekly message: requests and their value, paid value, questions answered outside opening hours, and **what customers wanted and the shop did not have**: products asked for that are sold out or not on the list, and questions nobody answered, each with one press to fix it. At the end of the trial, show the owner their own real numbers and the plan that fits. No invented savings, no pressure.

B5. HOW I WIN SHOPS. On Admin, let me prepare a shop for an owner who agreed to it: name, kind, facts from their website or a pasted text, products. They get a private link to try it, and one press makes it their own free trial with their own email and password. The link is secret, not in search engines, ends after 14 days, and everything is deleted if nobody takes it. I tick that the owner agreed. Also make a page to print for each kind of shop, in three languages, with a code to scan, that explains Melsi in ten seconds. Show me on Admin how many were prepared, opened, taken and paid.

B6. LOOK AND FEEL. On the shop page on a phone, "Ask a question" floats over the "Order" buttons. Fix that first. Then look at every new and changed screen at 360, 390, 768 and 1440 pixels, light and dark, with long and Amharic text. Three rounds: note every weak spot, fix it, look again. No page for a new owner may show more than one main button.

B7. THE LAST CHECK. Attack everything new: another shop's orders and bookings, changed amounts and fees, a payment marked twice, stolen links, payment details changed by a stranger, a prepared shop taken by the wrong person, text in names and references that tries to do harm. Then use the whole app from start to end as a salon owner, a shop owner who sells by Telegram, an Amharic customer, an Afaan Oromo customer, a screen reader user and me on Admin. Fix what you find and do it once more. Measure the app with 0.5 GB of memory and 0.5 GB of disk, because that is what it runs on now, and say how many shops and photos fit. Write new sentences for the privacy page and the terms only as a draft in PRIVACY-DRAFT.md.

REPORT FOR THE MORNING, one file
The version on main. For each part: done, not done, how it was tested. For Part A: what changed, how many wrong and right answers the test now gets, what one answer costs with the third step, and the proof that the answers stayed frozen in Part B. What needs me, one step at a time. What you are unsure of. Then stop, so that both real tests run on one version.

## The planner's third text for a night, 31 December 2026, word for word

> From the planner, 31 December 2026. I audited 32a702e and `stage-az` (b4d1d74) and accept both. This is one text for the whole night and the next day. PART A makes wrong answers nearly impossible by construction, PART B finishes the business, PART C proves it. I am asleep, so don't wait for me. Work until everything under "DONE MEANS" is true, or until only things that need me are left.
>
> HOW YOU WORK
> - Save this text word for word in PLAN.md first, with a checklist. After each part write what is done, what is not, and the exact next step, so that a new chat can go on without me.
> - You may use my Claude plan for this work, in this session only. That covers your own building and reviewing. It does not cover paid tests with the app's AI key, extra usage that is billed, new accounts or anything else that costs money.
> - Order: first merge `stage-az` when its checks are green, because one photo test on main now fails by date. Then A, B, C. Each part has its own branch, its own tests, and a strict review that tries to break it. Merge when every GitHub check is green. An unfinished part stays off main.
> - The repo is private and its free check minutes are limited. Test on your side, push when a part is ready, merge once per part. If GitHub stops running checks, merge nothing more, go on in branches and tell me.
> - If something is blocked, write it on the list for the morning and take the next item. Finished comes before more. Before you build something, look whether it exists already, and improve that.
> - Always wait for me: paid AI tests, costs, keys, accounts, prices and plan sizes, legal approval, real payments, "Open my app".
> - One server, SQLite, few packages. Nothing made up: no customers, reviews, numbers or logos. No button that only looks as if it works. Every new text in English, Amharic and Afaan Oromo. Old data must open, and going back one version must work.
> - Report only what you ran. "Built, not tried with the real AI" is an honest result. "100% accurate" is not, so never write it in the app or in the report.
>
> WHERE WE STAND
> The last accuracy result that I saw has 2 wrong answers. I don't know yet whether it belongs to 32a702e or is the old one of 29 December. The Setup page keeps only one result, and does not make that clear (A3). If I pasted a result below this text, use it. If not, go on without it. Never ask me for the kept-apart questions, and never look at them.
> The goal stays: three rounds with 0 wrong, 0 without a reply, at least 90% answered, and every wrong answer stopped in the test of the second check. Loosen no check, change no expectation and remove no case to reach it.
>
> PART A: ANSWERS
>
> A1. CODE WRITES, THE AI ONLY CHOOSES. This is the most important item. For weeks one to three wrong answers stayed in each test, and each time it was the AI's own wording: "Sunday is dark", a garbled address, a condition left out. More rules only move that. So take the wording away from the AI wherever the facts allow it:
> 1. The AI says which facts answer the question and what kind of question it is: price, hours, open on a day, phone, place, delivery, payment, booking needed, return, in stock, or something else.
> 2. For kinds that code can write, plain code writes the answer from the values in the facts, products, hours and shop details, with set sentences in all eight languages. A value that code can't read with certainty is not written this way.
> 3. Otherwise, when the fact is in the visitor's language, the answer is the owner's own sentence, whole and unchanged, with its condition. If the fact is long, take whole sentences, and never cut off a condition, an exception or a limit.
> 4. Only when neither works, the AI writes in its own words, as today.
> In all four cases plain code and both looks still check it, because a true sentence that does not answer the question is wrong too. The answer must sound like a kind person: short, polite, and "yes" or "no" first when somebody asked that. Say it once, never as a list of facts. Save which of the ways wrote each answer. The accuracy result shows how many came from each way, and in which way the wrong ones were.
> Give the Setup page a switch for this ("Exact words"), on from the start. The results of the tests name it, and the opening needs results with the setting that is used.
>
> A2. AFAAN OROMO AND THE OTHER WEAKER LANGUAGES. Afaan Oromo is the weakest: 138 of 153 right on 29 December. When the AI writes in its own words in any language but English, plain code looks at every word: it has to stand in the facts, in the question, in the shop's names, or in a list of everyday words with their meaning. A word that is none of these stops the answer, and the second try hears which word it was. Test it with words that look or sound alike and mean something else, at least 100 pairs, and with at least 200 right sentences that must still go out. Check the endings of words, not only their beginning. Write down which lists no native speaker has read.
>
> A3. RESULTS THAT CAN'T FOOL US.
> - Give the files that make and check answers one fingerprint, together with the AI model and all switches. Save it with the accuracy test, the test of the second check and the cost test. When it is different now, the page says "This result is of an older version. Run it again", and the opening is blocked. Today the cost test has no version at all: an old one is shown as if it were new, and only its share of second tries changes. A change of pages or colours must not make a result old.
> - Keep the last ten results of each test with date, version, switches and cost. A new run never deletes the wrong answers of an earlier one before I copied them.
> - Show the date and version beside the number, in the first line and not in small print. One button "Copy all results" gives me everything for my planner, without the text of kept-apart questions.
> - A test that is stopped by a restart says so, and what it had until then stays readable.
>
> A4. QUESTIONS THAT YOU HAVE NEVER SEEN. The kept-apart questions have shaped fixes, so they no longer prove enough. On the Setup page, let me choose a file with a new set: made-up shops with facts, products and hours, and questions with what a right answer must and must not hold. My planner writes that file, and it never enters the repo, your chat or the log. It lives only in the database, runs with the same judge, three rounds, and shows its price before the start. The page shows me wrong answers. "Copy all results" gives only their number and kind. Opening needs this test with 0 wrong too, with the fingerprint of now. Describe the exact format in FRESH-SET.md with one small made-up example, check the file strictly, and say in plain words which line is wrong. Attack the upload: huge files, deep nesting, code in names.
>
> A5. ONE CLEAN RUN CAN BE LUCK. Add a button "Ask the hard ones again": it asks every question that was ever wrong or needed a second try, ten times each, kept-apart ones included, and shows how often each came out wrong. Show the price first. This tells us for a few cents whether something is really repaired.
>
> A6. COST. The measured numbers that I have: Starter 14%, Growth 35%, Pro 60%. They are almost equal to 29 December, so they are probably the old cost test, shown with a new share of second tries. Your estimate for Pro was 50%. The limit of 40% stays.
> - Let the cost test show, for each plan and each step (answer, second check, third look, second try), what was paid for new text, for text from the AI's memory, for putting it there, and for what the AI wrote. Then we see where the money goes.
> - With A1 most answers need only a choice, so the AI should write far less. Make the replies of all steps as short as they can be without losing what plain code needs.
> - Look for more savings that take nothing from safety. The second check keeps reading every fact of a shop until you can prove, with at least 500 tries on large shops in all languages, that a shorter list never misses a deciding fact. If one is missed, leave it as it is.
> - An answer that plain code can give with full certainty and that was checked before, word for word the same question with the same facts, may be given again without asking the AI. It must be thrown away the moment a fact, product, price, hour, holiday, switch or the day changes, and never be used when the question depends on now, on the talk before or on a customer's own order. Attack exactly this.
> - Do not change prices or plan sizes. Pro and Growth stay off until I switch them on.
>
> A7. PROVE AND FREEZE. Write at least 300 new answers that no rule has seen, half right and half wrong, in all languages, in the ways that real people in Addis Ababa write: short, with mistakes, two questions in one, Amharic in Latin letters. Write them before you look at how the code judges them. Count the wrong ones that get through plain code and the right ones that are stopped, fix by kind, then write 150 more and count again. Report both counts. Then freeze: update scripts/frozen.js to the new commit with every file the answers use. In parts B and C none of these files changes. If you must change one, say why and count again.
>
> PART B: BUSINESS
>
> B1. A SHOP IN FIVE MINUTES FROM A PHONE. Many shops have a paper menu or price list. Let the owner take a photo of it. The AI reads products, prices and sizes, and the owner sees each line beside the photo and confirms it. Nothing is saved unseen, a price that is hard to read stays empty, and the photo is deleted afterwards. It counts as AI use in the plan's limits and the cost rules. Keep it switched off until I have tried it with the real AI. Then time the whole way from "Start free" to the first answered question, with the fewest taps you can reach, and cut what is not needed.
>
> B2. THE OWNER RUNS THE SHOP FROM TELEGRAM. Owners live there. Look at what exists and fill the gaps: see a new request and confirm or refuse it, mark it paid, answer a question, change one price, mark something sold out or back, and close for today. Every change is repeated in clear words and needs one press to confirm, and can be undone. Only people the owner allowed can do it. Changing payment details never works there.
>
> B3. CUSTOMERS WHO COME BACK. For something sold out, the customer can choose "Tell me when it is back", by Telegram or email, only for that one message. The owner sees how many wait for it. Give the owner a simple list of customers with their requests, bookings and what is still unpaid, with search and a private note. A customer can be deleted completely with one press. No messages to people who did not ask for them.
>
> B4. MONEY IN BIRR. When payment by telebirr or bank is on, the price page, the plan page and the emails show the price in birr first. Who gets the money, how to renew and what happens at the end stands there in one sentence each. A plan that is not on sale is not offered anywhere. Check every sentence about Polar: it must not stand where Polar has no part.
>
> B5. ONE PRESS TELLS ME IF THE APP IS READY. On the Setup page, "Check everything" tries for real what is free: storage and its free space, memory, a backup that is made and opened again beside the running app, email, Telegram alerts, web address and its certificate, the clock, the AI key, the last test results, the legal pages, the way of payment. Each line is green, or says in one sentence what I must do, with the button that leads there. At the top stands only the one next step. Then a REHEARSAL: with a tester account, the page leads me in ten minutes through signing up, asking, ordering, confirming, paying and renewing, and deletes everything afterwards.
>
> B6. FIND MY FIRST TEN SHOPS. Look at what exists for prepared shops, print pages and invitations, and make one short path on Admin out of it: whom I visited, what I prepared, who tried it, who pays, and what to do next. Prepare honest texts that I can send by hand in three languages. The app sends nothing to strangers.
>
> B7. LOOK AND FEEL. The base is good, so keep the style. Look at every screen at 360, 390, 768 and 1440 pixels, light and dark, in all three languages, with long words, with no data and with very much data. Three rounds: note every weak spot, fix it, look again. Be hard on: too many words, more than one main button, text that is cut off, wide empty areas on computers, waiting without a sign, and errors that don't say what to do. The chat and the shop page must be usable within 2 seconds on a slow 3G phone. Check with a keyboard only and with a screen reader.
>
> PART C: PROOF
>
> C1. ATTACK EVERYTHING NEW, and the old parts it touches: another shop's data, Telegram commands from a stranger, a forged button, the photo and the file upload, a saved answer after a price changed, "Tell me when it is back" used to annoy somebody, amounts, links and codes.
> C2. BREAK IT ON PURPOSE. With 0.5 GB of memory and 0.5 GB of disk: a full disk, a stop in the middle of an order and of a migration, the AI away for an hour, Telegram and email away, a clock change, two presses at once. No order, payment or question may be lost or counted twice, and the owner must hear of it.
> C3. A MONTH IN ONE HOUR. Play 30 days with 50 shops on all plans: customers, orders, bookings, payments, trials that end, renewals, holidays. Then compare every number on every page and in every email with what really happened.
> C4. A CLEAN START. Use the whole app from start to end as a new shop owner, a salon, a Telegram shop, an Amharic customer, an Afaan Oromo customer and me on Admin. Fix what you find and do it once more.
> C5. PAPERS. Bring LAUNCH.md, README.md and PRIVACY-DRAFT.md in line with the app as it is. Everything new that touches people's data (photos, customer list, waiting for a product, the file of questions) gets a sentence in the draft for me to approve.
>
> DONE MEANS
> 1. One version on main, every GitHub check green, and its number in the report.
> 2. A1 to C5 are each "done" or "not done, because", with how it was tested.
> 3. The two counts of A7, and the proof that the answer files stayed frozen afterwards.
> 4. No known fault that a customer or owner can meet, or a list of those that are left.
> 5. The Setup page shows me exactly one next step.
> Then write REPORT-1-JAN.md: the version, the results, what you are unsure of, what you chose without me, and what I must do, one small step at a time, beginning with the real tests and their prices. Then stop and change main no more, so that all real tests run on one version.
