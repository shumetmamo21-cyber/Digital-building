# Report for the planner, 30 December 2026

This report replaces all earlier ones. You need nothing else to read it.

**In short**

- **One complete version is on main: `32a702e`.** It holds the corrected answers and the whole business app. All six GitHub checks are green.
- **Its real AI tests have not run yet.** The last real tests, on 29 December, still had **2 wrong answers in 1,458**. The goal is 0. Everything they showed is fixed, but only new tests can prove it. There is a place for their results in section 5.
- **Cost:** Pro used 61% of its price for AI. The limit is 40%. My estimate is about 50% now, so Pro still does not fit. You decide (section 4).
- **The business app is complete as far as I can find.** A third round from A to Z, on the evening of 30 December, found eight small things. They are fixed or built, and wait beside main (section 3).
- The app is closed to customers, and no real payment is taken.

I can't see from here which version is online. The Setup page shows it.

## 1. The three real tests of 29 December, version `55eaeb6`

AI: claude-haiku-5-5, third look on.

| Test | Result |
|---|---|
| Second check and third look | **203 of 203** wrong answers stopped, none without a reply. $0.225 |
| Who stopped them | Both 200, the second check alone 3, the third look alone 0 |
| Right answers that got through | **Only 30 of 47.** About 12 of the 17 others were held back by the third look alone |
| Accuracy, three rounds of 486 | 463, 471 and 472 right. **1, 0 and 1 wrong** |
| Answered, of what the facts can answer | 317, 323 and 325 of 339, about 95%. The goal is 90% |
| Cost of the three rounds | $1.324 |

By language, over the three rounds:

| Language | Right | Wrong |
|---|---|---|
| English | 913 of 942 | 0 |
| Amharic | 265 of 270 | 0 |
| Afaan Oromo | 138 of 153 | **2** |
| The others | 90 of 93 | 0 |

Of the questions that are kept apart, 231 of 252 were right and 1 was wrong. I have not read those questions.

The wrong answer that I could see was in Afaan Oromo. It said "Dilbata dukkana dha" for a shop that is closed on Sunday. That means "Sunday is dark". The AI had mixed up two words.

| Plan at full use | AI cost a month | Share of the price |
|---|---|---|
| Starter, $19 | $2.69 | 14% |
| Growth, $39 | $13.61 | 35% |
| Pro, $99 | $60.18 | **61%** |

## 2. What changed in the answers since those tests

Each fix is for a kind of mistake, not for one question. No test question was copied into the instructions for the AI. No expectation of the test was changed.

**After the real tests of 29 December**

- **Open or closed needs a clear word.** "Sunday is dark" can't go out any more.
- **The third look was too strict.** It held back good answers such as "We do not accept cards". Now it has to name what is wrong before it says no.
- **The danger line was too eager.** 109 of 1,093 ordinary questions were taken for danger, such as "How much is the car from the airport?". Now none of these is.
- **Prices in Arabic** with vowel signs, and **units with endings** in Afaan Oromo, are read rightly.
- **When the AI answers in a wrong form,** it is asked once more.

**In the last night**

- **The price of another amount.** "Two kilos cost 800 birr", where the fact says 800 for one kilo, is now stopped by plain code. The same goes for nights, people and pieces, in all eight languages. This was an open point in my last report.
- **Yes for no.** "Yes, you can pay by card", where the fact says no cards, is stopped by plain code. So are the opposite of the facts about money back, animals, breakfast, delivery to a place, sold out things, open days, holidays and the floor.
- **Danger, by kinds.** Somebody who fell, drowns, is shut in, lies on the ground, is missing or was taken now gets the line to call for help, also in Afaan Oromo. This was an open point too.
- **Right answers that were held back by mistake** go out again, such as two prices for two numbers of people in one sentence.

At the end I wrote 145 fresh answers and 96 fresh sentences that no rule had seen. They showed 12 small faults, and those are fixed. Of the 70 wrong answers among them, plain code alone now stops 66. The other 4 need the two looks of the AI. All 75 right ones pass.

**One number changed.** The test of the second check has **191 wrong answers now, not 203**. Plain code stops the other 12 earlier, so the AI is not asked about them.

**Not proven:** all of this ran without the real AI. It shows that the code works, not how the real AI answers.

## 3. What was built for the business

I used the app as a shop owner, as a customer and as the owner of Melsi. These 24 things were missing. They are built and on main now.

**For customers**

- They learn at once that a request is confirmed. The owner sends it by SMS or another app from their own phone, with one press. No paid service.
- They can cancel, or ask to cancel, in the chat, in Telegram and on the summary page. That page now shows the shop's phone number too.
- They read true words about who sees their details.
- They can report a shop that cheats.

**For shop owners**

- A new price list changes the prices that are there. Before, it added every product a second time, and the chat became silent about both prices.
- "Money given back" and "Did not come". A line of their own to the customer. Another time for a booking. An order that came by phone.
- A reply about one customer's own order is no longer saved by itself as a fact for everybody.
- Up to three people who help in Telegram.
- Closed days are told once, and the chat, the page and the bookings know them.
- Home shows today's bookings, payments to look for, and what was never marked as done.
- Another email address, a notice when the password changed, and emails that can be answered.
- A larger plan now, also when they pay by telebirr. The days that are left are taken off the price. A list "What you paid", with pages to print. They say that they are no tax receipt.
- "Update your card" from the first day after a failed payment. Two emails after a trial, not more.
- A guide "When something goes wrong".

**For you, the owner of Melsi**

- "Today" on top of Admin: who needs you, and why. One message in the morning, only when something is there.
- Support messages with your answers in one place. A search by the name of a shop. An account can get another email address. People who never confirmed their email are shown.
- **The app can open without Polar** when payment by telebirr or bank is switched on. Both AI tests, the 40% rule and your own press on "Open my app" are still needed.

**In the last night:** the Admin pages for payments and prepared shops can be reached on a phone. "Today" stays on top when sign-ups are closed again. The page says how to give money back for a plan paid by telebirr. And while new accounts are closed, the front pages say so.

**The last round, from A to Z. It waits on the branch `stage-az`.** Main stays as it is, so that the real tests run on one version. No file that the answers use was changed, so their results count for this branch too.

What was tried:

- **Every page and every form.** About 180 pages were opened and 109 forms were sent: filled in, empty, and with odd things in them. Nothing broke, and no link leads nowhere.
- **The same as somebody else.** Another shop owner and a visitor tried every page and form of a shop and of Admin. Nothing opened and nothing changed.
- **A lost server.** The app ran for real, was stopped hard, and came back on an empty disk from the downloaded backup.
- **Four months of one shop,** hour by hour, and every email read.

What was fixed or built:

1. A plan paid by telebirr does not renew by itself. Its reminder now says what the chat did in the last 30 days, and one link leads to paying again.
2. Whoever pays can copy the telebirr or bank number with one press: customers of a shop, and shop owners who pay for Melsi.
3. A voice message in Telegram gets a clear answer in the customer's language: the bot only reads text.
4. Products stand in the order of their numbers. "Pot 2" comes before "Pot 10".
5. Somebody who never added a shop no longer gets emails about "your chat".
6. The owner of Melsi gets no tips and trial emails about their own app.
7. The Setup page said that one round of the accuracy test costs 25 cents. It is about 45.
8. One email said "you used 1 AI answers".

Three tests that depended on the date or on chance are repaired.

## 4. What you decide

**A. Pro costs too much.** These are my estimates. The cost test shows the real numbers.

| | Starter | Growth | Pro |
|---|---|---|---|
| With the third look | about $2.60, 13% | about $11.80, 30% | about $50, **50%** |
| Without the third look | about $1.80, 9% | about $8.90, 23% | about $40, **40%** |

Ways to bring Pro under 40%:

1. **Fewer answers in Pro:** about 12,000 a month in place of 15,000. The third look stays. This is what I would do, because it takes nothing from safety.
2. **A higher price:** about $125 a month in place of $99.
3. **Switch the third look off.** Pro is then right at the limit. In the last test the third look stopped nothing that the second check had not stopped. But one test of 203 is not much proof.
4. **Open with Starter and Growth only.** Pro stays off sale. The app allows that today.

Growth and Pro are off sale until you say so.

**B. Does the third look stay?** The new accuracy test shows how many right answers it held back, and how many wrong ones only it stopped. Decide with those two numbers.

**C. When may `stage-az` go to main?** I would do it right after the real tests.

**D. Done, for your information:** the business app is on main together with the answers. The owner allowed merges when all checks are green. I joined them so that the real tests run only once, on the version that will open.

**Careful choices that I made without you**

- The third look was repaired and kept on.
- The second check still reads every fact of a shop, although that costs more. The third look reads only the facts that matter, and only in very large shops. A shorter list missed deciding facts in 72 of 220 tries.
- An unclear word for "closed" stops an answer, even when a reader might understand it.
- "Did not come" sends the customer nothing.
- People who help in Telegram can answer, but can't make facts.

## 5. The place for the new test results

The owner fills this in, or sends the three pictures of the results.

| Test on `32a702e` | Goal | Result |
|---|---|---|
| Wrong answers stopped by the second check and third look | 191 of 191 | |
| Right answers that got through | clearly more than 30 of 47 | |
| Wrong answers in the three rounds | 0, 0 and 0 | |
| Answered, of what the facts can answer | 90% or more | |
| AI cost of Starter, Growth and Pro | under 40% each | |

## 6. How it was tested

| How | What |
|---|---|
| For real, on GitHub | 759 automatic tests on main and more on `stage-az`, the container, and the pages in Chrome on a computer, Chrome on a phone and Safari on a phone |
| For real, on my side | A database made by the business version was opened by the version before it, `dcfed72`, which showed the pages and took an order. So going back one version works. Nothing in the stored data changed since |
| By attack | Two strict reviews of the business part found about 30 weak spots. Each has a test now. Nobody got into another account or saw another shop's data |
| With a stand-in | The AI, Telegram, email and all payments |
| **Not tested** | These answers with the real AI. A real payment. A real SMS from a phone. The words by a native speaker |

## 7. What only the owner can do, one step at a time

1. Open the Setup page. Under "Accuracy test" it has to say **version `32a702e`**.
2. Press **Run the test of the second check**. $0.39 at most.
3. Press **Run it three times** under "Accuracy test". About $1.40.
4. Run the **cost test** in "Plans for sale". About $0.15.
5. Send all three results to you and to me. Leave "Open my app" alone.
6. Decide section 4 with you.
7. Write the telebirr or bank details and the prices in birr in Admin, "Paid by transfer".
8. Read and approve the legal texts. PRIVACY-DRAFT.md holds drafts only. Open questions are in it, such as refunds and tax receipts.
9. Find a native speaker for Amharic and Afaan Oromo. First the two danger lines, then the words about payments, bookings and reports.
10. Before opening: "Wait for CI" on Railway, two-step sign-in, Telegram alerts, a web address of its own, and one restore of a backup on a second copy.

## 8. What I am unsure of

- **Whether this version gives 0 wrong answers.** Even three clean rounds are strong proof, not a promise, because an AI doesn't always answer in the same way.
- **Afaan Oromo** is the weakest language: 138 of 153 right on 29 December. Both wrong answers were in it. Much was fixed for it, but no native speaker has read it.
- **Whether the new plain rules hold back right answers** that I did not think of. Then the question goes to the shop owner, which is slow but safe. The share of answered questions in the test shows it.
- **Danger said in a very unusual way** can still be missed.
- **If an email change does not reach Polar,** card receipts keep going to the old address. That call was never tried with the real Polar.
- **Payments by hand in another currency** than the prices can't be changed to a larger plan by the app. The page says to write to support.
- **What a shop owner writes to a customer** is not checked by the AI. It is shown as the shop's own words.
