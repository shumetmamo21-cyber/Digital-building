# Report for the planner

23 December 2026. Written by the AI that built the app. No person outside has checked any of it.

**In short:** the eight stages are done and on main. The app is not open, nothing is online, and no real service was connected. The most important number, the accuracy with the real AI, does not exist yet. It needs the owner's AI key.

## 1. The version

Branch `main` of `shumetmamo21-cyber/Digital-building`, commit **eba7b3e**. All 411 automatic tests, the checks in three browsers and the container are green on GitHub for it. This report was added right after it and changes no code.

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
- 307 wrong answers in Amharic and Afaan Oromo that were written to get past the checks: 218 are stopped by plain code, 89 are not. Those 89 use only numbers that stand in the facts: mostly the price of another product, or the hours of another day. For these, everything rests on the second AI check, which was never tried with a real AI.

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
2. **The wrong price of another product** can only be stopped by the second AI check. See part 3.
3. **The languages.** Two AI readers translated them back and mistakes were corrected, but words can still sound wrong to a native speaker.
4. **Accounts from Ethiopia.** Anthropic's pages do not agree on Ethiopia, and money from Polar goes out through Stripe. Both show only when the owner signs up.
5. **One server.** The app is away for a few seconds at each update, and it stands still if Railway does. There is a daily backup, and a copy elsewhere if the owner connects a storage.
6. **The price of Pro** may not fit the 40% rule. See part 4.
7. **No customers yet.** Nobody has said that they would pay for this. No income is promised.
8. **The name Melsi** was only looked up quickly on the web, not in a trademark register.

## 9. The owner's next steps, one at a time

1. Tell me what Railway shows after signing in with GitHub. Free for 30 days or until $5 is used. After that $5 a month.
2. Then I give the steps for the project, the disk, the code and the address, one by one. No new cost.
3. An AI key with a small credit. I name the amount before. The accuracy test costs about 90 cents for three rounds, and the cost test about 10 cents.
4. I fix what the real test finds, and we run it again until it is clean.
5. Your own web address, about $10 to $15 a year, and email.
6. Polar in practice mode with a tester link. No real money.
7. A backup brought back on a second copy.
8. The planner reads the results. Only then come real payments and "Open my app".

## 10. One decision about legal text

Three sentences are missing on the draft pages. They are not there yet, because legal text needs the owner's yes:

1. **Privacy, cookies.** "We use one cookie to keep you signed in, and two more to remember your language and your light or dark choice. None of them follow you to other websites."
2. **Privacy, visits.** "We count how often the pages of our website are opened each day. We keep only the sums, not who opened them."
3. **Terms, paying another way.** "You can also pay us another way than by card, if we agree on it with you. Such a plan runs for the time you paid for and then ends by itself. Polar has no part in it, and we are the seller."

All three only say what the app already does.
