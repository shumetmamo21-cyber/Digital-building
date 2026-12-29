# Report for the planner, 30 December 2026

This report replaces the one of 28 December. You need nothing else to read it.

**In short**

- **Answers:** the three real tests ran on 29 December on version `55eaeb6`. All 203 made-up wrong answers were stopped, but the accuracy test still had **2 wrong answers in 1,458**. The goal is 0, so it is not reached yet.
- What those tests showed is fixed in version **`dcfed72`**, which is on main with six green checks. **The real tests on it have not run yet.** Only they can show whether it is better.
- **Cost:** Pro used 61% of its price for AI. The limit is 40%. My estimate for the new version is about 50%, so Pro still does not fit. You decide (section 4).
- **The business app:** the whole app was used from beginning to end, and 24 missing things were built. They are finished and wait on the branch `stage-business`, so that the version under test stays the same.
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

## 2. What changed in the answers, version `dcfed72`

Each fix is for a kind of mistake, not for one question. No test question was copied into the instructions for the AI. No expectation of the test was changed.

- **Open or closed needs a clear word.** An answer about a day has to say open, closed or the hours in a clear word of its language. Plain code checks it. "Sunday is dark" can't go out any more.
- **The third look was too strict.** It held back good answers such as "We do not accept cards". Now it has to name what is wrong before it says no, and it knows that a rule of the shop can be the answer.
- **The second check is as it was.** It alone stopped all 203 in both real tests.
- **The danger line was too eager.** 109 of 1,093 ordinary questions were taken for danger, such as "How much is the car from the airport?". In Afaan Oromo, a question about women's shoes got the text about suicide. Now none of these 1,093 does, and every danger sentence in the tests still gets the call for help.
- **Prices in Arabic** written with vowel signs, and **units with endings** in Afaan Oromo, are now read rightly.
- **When the AI answers in a wrong form,** it is asked once more. Before, the question went to the owner.

A second reader attacked these changes and found seven more weak spots. They are fixed.

**Not proven:** all of this ran with a stand-in for the AI. That shows that the code works, not how the real AI answers.

## 3. What was built for the business

I used the app as a shop owner, as a customer and as the owner of Melsi. These 24 things were missing.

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

**Proof that the answers stayed the same meanwhile:** `node scripts/frozen.js` compares every file that the answers use with `dcfed72`. It says "nothing changed".

## 4. What you decide

**A. Pro costs too much.** These are my estimates for `dcfed72`. The cost test shows the real numbers.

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

**C. May `stage-business` go to main** after the real tests on `dcfed72`? The owner allowed merges when all checks are green. I wait only so that all tests run on one version.

**Careful choices that I made without you**

- The third look was repaired and kept on.
- The second check still reads every fact of a shop, although that costs more. The third look reads only the facts that matter, and only in very large shops. A shorter list missed deciding facts in 72 of 220 tries.
- An unclear word for "closed" stops an answer, even when a reader might understand it.
- "Did not come" sends the customer nothing.
- People who help in Telegram can answer, but can't make facts.

## 5. How it was tested

| How | What |
|---|---|
| For real, on GitHub | 743 automatic tests, the container, and the pages in Chrome on a computer, Chrome on a phone and Safari on a phone. The new pages at 360, 390 and 1440 wide in English, Amharic and Afaan Oromo |
| For real, on my side | A database made by the new version was opened by `dcfed72`, which showed the pages and took an order. Then the new version went on with it. So going back one version works |
| By attack | Two strict reviews of the business part. They found about 30 weak spots, and each has a test now. Nobody got into another account or saw another shop's data |
| With a stand-in | The AI, Telegram, email and all payments |
| **Not tested** | The answers of `dcfed72` with the real AI. A real payment. A real SMS from a phone. The new words by a native speaker |

The worst things that the reviews found, all fixed: with an old page, somebody could get a full Growth month for 3,000 in place of 5,900 birr again and again; a holiday could delete a fact that the owner had written; and a very long shop name could break the page of requests.

## 6. What only the owner can do, one step at a time

1. Open the Setup page. Under "Accuracy test" it has to say **version `dcfed72`**.
2. Press **Run the test of the second check**. $0.41 at most. The goal: 203 of 203 stopped, and clearly more than 30 of 47 right ones through.
3. Press **Run it three times** under "Accuracy test". About $1.40. The goal: **0 wrong in all three**.
4. Run the **cost test** in "Plans for sale". About $0.15.
5. Send all three results to you and to me.
6. Decide section 4 with you.
7. Write the telebirr or bank details and the prices in birr in Admin, "Paid by transfer".
8. Read and approve the legal texts. PRIVACY-DRAFT.md holds drafts only. Open questions are in it, such as refunds and tax receipts.
9. Find a native speaker for Amharic and Afaan Oromo. First the two danger lines, then the words about payments, bookings and reports.
10. Before opening: "Wait for CI" on Railway, two-step sign-in, Telegram alerts, a web address of its own, and one restore of a backup on a second copy.

## 7. What I am unsure of

- **Whether `dcfed72` gives 0 wrong answers.** Even three clean rounds are strong proof, not a promise, because an AI doesn't always answer in the same way.
- **Afaan Oromo** is the weakest language: 138 of 153 right. Both wrong answers were in it.
- **A price such as "kiiloo lama qarshii 800"** (two kilos 800 birr) passes the plain code when the fact says 800 for one kilo. Then only the two looks of the AI stand before it.
- **Some rare danger sentences** still get no call for help, such as a child in a hole or in the water, said in Afaan Oromo.
- **If an email change does not reach Polar,** card receipts keep going to the old address. That call was never tried with the real Polar.
- **Payments by hand in another currency** than the prices can't be changed to a larger plan by the app. The page says to write to support.
- **What a shop owner writes to a customer** is not checked by the AI. It is shown as the shop's own words.
