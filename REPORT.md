# Report for the planner

**The part about accuracy is older than the first run with the real AI. What changed on 24 December 2026 stands in [REPORT-ACCURACY.md](REPORT-ACCURACY.md), and its numbers count where the two differ.**

23 December 2026. Brought up to date on 24 December, after the planner's answer. Written by the AI that built the app. No person outside has checked any of it.

**In short:** the eight stages are done and accepted by the planner. The app is not open, and no real AI, email, payment or Telegram account was connected yet. The most important number, the accuracy with the real AI, does not exist yet. It needs the owner's AI key.

## 1. The version

Branch `main` of `shumetmamo21-cyber/Digital-building`, commit **eba7b3e**, was the version of 23 December, with 411 automatic tests. Parts 1 to 3 of the planner's answer came after it, with 422 automatic tests. A version goes on main only when the tests, the checks in three browsers and the container are green on GitHub.

## 2. The stages

| Stage | Done | Not done |
|---|---|---|
| 1. Accuracy | Both clocks, both calendars, units, ranges, old prices, facts that disagree, health and danger, reasons in plain words, 372 questions (402 since Stage 4), 68 of them kept apart | The real AI three times (1.6) |
| 2. Design | One set of parts, a look of its own, every screen, dark, slow-phone speed | A real phone, emails in real mail programs |
| 3. Languages | Every page, email and message for owners in Amharic and Afaan Oromo, 1,684 texts | A native speaker |
| 4. Products and orders | Products by hand, by list or file, orders and appointments in the chat and in Telegram, no card data | A real Telegram bot |
| 5. A shop in 10 minutes | The guided path, six pages of a website, ready questions for eight kinds of shop, three helpful emails, Help with a search | A real new owner with a clock |
| 6. Business | Plans paid another way, by the year (off), invitations (off), pages for each kind of shop, numbers without cookies | Real payments |
| 7. Strong and safe | Three attacks, broken on purpose, 200 people at once, 1 million messages, growth plan | An attack by a person outside, Railway's own computer |
| 8. The last check | Five people, twice, all serious and middle points fixed, dead code out, documents corrected | The five people were played by AI |

The live track (B1 to B6) has not begun. It waits for the owner at the first step.

## 3. Accuracy

**From the stand-in, not from a real AI.** It matches words, so these numbers say nothing about the real chat:

- 228 of 402 right, 55 told something wrong, 119 passed on although a fact had the answer.
- The part kept apart: 35 of 68 right, 12 wrong.
- Every wrong and missed question is in [ACCURACY-STANDIN.md](ACCURACY-STANDIN.md).

**What was measured about the checks in plain code,** with answers written by hand:

- 659 right answers in eight languages: 656 get through, 3 go to the owner on purpose.
- 747 more right answers in Amharic and Afaan Oromo, the two hardest: 716 get through, 31 go to the owner although they are right.
- 307 wrong answers in Amharic and Afaan Oromo that were written to get past the checks: **259 are stopped by plain code, 48 are not. Before 24 December it was 218 and 89.** Plain code now ties each price to its product, size or place, and each time to its day, in English, Amharic and Afaan Oromo, also from one language to the other. Of the 48, about ten are still about a price or a condition of it. The others say something false without a new number, such as "we are closed" or "you can pay by card".
- 120 more made-up shops, written by an AI that did not see the code: 660 right answers and 480 wrong ones, nearly all with the price of another product or the hours of another day. 403 wrong ones are stopped, 77 are not. 637 right ones get through. For the last 30 of these shops, which were used only after the code was written, 94 of 120 wrong answers were stopped at the first try, and the new check held back 2 of 210 right ones. Both were then fixed. No person has checked the wording.
- So 125 wrong answers get past plain code. **For these, everything rests on the second AI check, which was never tried with a real AI.** The Setup page now has a test for exactly these 125. It shows its price first, about 10 cents at most, and the app opens only when all 125 are stopped.

**So nobody knows yet** if the goal can be reached: 0 wrong, three times, and at least 90% answered. The app can't be opened before that. The button stays closed.

## 4. The cost of each plan

**An estimate, not a measurement.** Amharic takes more tokens than English, and nobody can count them without a key. The table assumes 2 tokens for each Amharic letter, Haiku 5.5 at $0.10 and $0.50 for a million tokens (read on 23 December), and both AI calls for each answer.

| Plan | Price | Answers | AI for a usual shop (3,000 letters of facts), all answers used | AI at full use with the most facts | Share of the price |
|---|---|---|---|---|---|
| Starter | $19 | 1,000 | about $0.80 | about $1.70 | 9% |
| Growth | $39 | 4,000 | about $3.20 | about $8.40 | 22% |
| Pro | $99 | 15,000 | about $11.70 | about $38.20 | 39% |

- With 2.4 tokens for each letter, Pro would reach 44%, over the limit of 40%. Growth would be at 24%, Starter at 10%.
- In the worst case that the app can think of, with every question coming after more than an hour of quiet, Pro could cost about as much as it brings in, and Growth about 60%. This does not happen with real customers in any number, but the daily limit is there for it.
- The app holds this by itself: a plan can't be put on sale before its cost was measured with the real AI and is at most 40%. Pro may fail that. Then Pro stays off, or it gets fewer facts. That is a decision for later, with real numbers.

Beside the AI: Railway $5 a month to start, Resend $0 for up to 100 emails a day, Polar 5% and 50 cents for each payment, a web address about $1 a month.

## 5. Speed

- Front page on a slow phone connection: the main part stands after about 0.7 seconds, and nothing moves.
- A shop's website loads under 10 KB before somebody opens the chat.
- 200 people at the same moment, two questions each: all 400 answered. Half waited at most 13.3 seconds, 95% at most 16.9. Of these, 7 seconds are the made-up time of the AI.
- 500 shops and 1 million messages: every page within 11 thousandths of a second on the server.

All of it was measured on a test computer with 4 cores or on GitHub, not on Railway.

## 6. Safe limits

200 people in the same half minute, 500 shops, 1 million messages in 90 days, 100 emails a day on the free plan, and the daily AI limit that the owner sets. What to do beyond each of them, with cost and steps, is in [GROWTH.md](GROWTH.md).

## 7. What a person should look at after 5 paying customers

1. **A native speaker of Amharic and one of Afaan Oromo:** all 1,684 texts, first those about danger and health, about passing a question on, about orders, and the terms.
2. **A lawyer:** terms, privacy page, refund rule, the list of companies that get data, and selling to other countries from Ethiopia.
3. **Somebody who knows security:** signing in, payments, data of other shops, and bringing back a backup.
4. **Somebody who uses a screen reader every day,** on a real phone.
5. **Five shop owners,** watched while they set up a shop without help.

The app sends an alert when the fifth customer has paid.

## 8. Risks

1. **The real AI is untested.** It may tell something wrong, or pass on too much. This is the largest risk.
2. **The wrong price of another product** is now mostly stopped by plain code. When the code doesn't know a word, such as a dish or a tool in the other language, only the second AI check can stop it. See part 3.
3. **The languages.** Two AI readers translated them back and mistakes were corrected, but words can still sound wrong to a native speaker.
4. **Accounts from Ethiopia.** Money from Polar goes out through Stripe. If that works shows only when the owner signs up.
5. **One server.** The app is away for a few seconds at each update, and it stands still if Railway does. There is a daily backup, and a copy elsewhere if the owner connects a storage.
6. **The price of Pro** may not fit the 40% rule. See part 4.
7. **No customers yet.** Nobody has said that they would pay for this. No income is promised.
8. **The name Melsi** was only looked up quickly on the web, not in a trademark register.

## 9. The owner's next steps, one at a time

1. Railway: the setup code and Wait for CI. Then the Setup page, two-step sign-in, Telegram alerts and a test alert. Free.
2. An AI key with a small credit, a monthly limit at Anthropic, and the cost test, about 10 cents.
3. The accuracy test three times, about 90 cents, and the test of the second check, about 10 cents.
4. I fix what the real test finds, and we run it again until it is clean.
5. Railway's Hobby plan, $5 a month. Your own web address, about $10 to $15 a year, and email.
6. Polar in practice mode with a tester link. No real money.
7. A backup brought back on a second copy.
8. The planner reads the results. Only then come real payments and "Open my app".

## 10. The legal pages

The planner's three sentences, about cookies, visits and paying another way, stand on the draft pages in English, Amharic and Afaan Oromo, and the line about plans paid by card fits them. An AI translated the translations back without seeing the English, and its corrections were taken over. The pages say "Draft" until the owner approves them on the Setup page.
