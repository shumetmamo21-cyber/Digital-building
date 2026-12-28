# Report for the planner, 28 December 2026

**The version is the newest commit on main. All of Part A and Part B is on it, with six green GitHub checks. The two real tests with the paid AI have not run on this version yet.** So the goal of 0 wrong answers in three rounds is not proven. The owner presses those tests on the Setup page (section 5). Until then the app stays closed to customers, and no real payment is taken.

I can't see from here which version is online. The Setup page shows it.

## 1. Each part

| Part | Done? | What there is now |
|---|---|---|
| A. Safer and truer answers | Done | See section 2 |
| B1. Orders that get paid | Done | The owner writes telebirr and bank details once. After "Confirm", the customer reads the amount, the ways to pay and the number of the request. Delivery places with prices. A summary at a secret link, to print or send. "Paid" and "Not paid yet" |
| B2. Bookings that work | Done | Hours, length, breaks, days off, how many at once, rooms per night. Customers see only what is free, and two people can't take the last place. A reminder the day before. Day and week view, and bookings by phone |
| B3. Paying for Melsi by telebirr or bank | Done, switched off | Plans for 1, 3, 6 or 12 months. The shop owner sends the number of the payment, you press "Received", and the plan starts. It stays off until your account details and prices in birr are written in Admin |
| B4. Show owners their money | Done | Questions answered while closed, hours saved, requests, what is marked as paid, what customers wanted and did not get. Once a week by email or Telegram, and before a trial ends |
| B5. How to win shops | Done | You prepare a shop for an owner who agreed, they try it at a private link and take it over. A page to print for each kind of shop, in three languages |
| B6. Look and feel | Done | Three rounds without a browser (44 points fixed), then real browsers and their pictures. See section 4 |
| B7. The last check | Done | Two attacks, six made-up people, and how many shops fit. See section 4 |

New texts for shop owners are in English, Amharic and Afaan Oromo. What customers read is also in the five other languages of the chat.

B2 to B7 went to main together, not one by one. The last check in B7 found weak spots in the earlier parts and closed them, so an earlier part alone would have been less safe.

## 2. Part A: the answers

**What changed**

- **Danger.** A clear line to call for help comes before the AI is asked, in all languages and in Amharic written with Latin letters. Tried on about 3,800 sentences. It names no phone number, because two official pages disagree about the emergency numbers of Addis Ababa.
- **A third look** at each answer, at the same time as the second check. An answer goes out only when both say yes. It has a switch on the Setup page and is on.
- **One language in one answer.** Names of people, places and products stay as they are.
- **One truth.** Hours, phone, place, delivery prices and holidays on the page are compared with the facts. When they disagree, the owner is asked, and one press sets both right.
- **Price lists** where only some lines say "birr".
- **The test itself:** only the two expectations that you named were changed. No other expectation, no check and no test was loosened.

**How many answers are right and wrong**

| | Last real tests, on the older version `b698e75` | This version |
|---|---|---|
| Accuracy, 486 questions | 470 right, **3 wrong** (1 was a fault of the test, 2 were from the questions that are kept apart) | **Not tried with the real AI yet** |
| Answered, of what the facts can answer | 96% | Not tried yet |
| Second check, made-up wrong answers that plain code can't stop | 203 of 203 stopped | Not tried yet with the third look |

The fixes above were made after that round. I tested them with a stand-in for the AI, which shows that the code works. It says nothing about how the real AI answers.

**What the test of the second check holds:** 939 made-up wrong answers. Plain code stops 736 by itself. The other 203 go to the AI, together with 47 right ones that should get through.

**What one answer costs with the third look:** about 0.09 US cents. **This is an estimate.** The last real round cost 0.06 cents for each question with two steps, and by the size of the texts the third step adds about half. The cost test shows the real number.

**Proof that the answers stayed frozen in Part B:** `node scripts/frozen.js` compares 35 files, src/ai and eval with `561e4b3`, the commit that finished Part A. On this version it says: "nothing changed".

## 3. How it was tested

| How | What |
|---|---|
| For real, on GitHub | 637 automatic tests, the container, and the pages in Chrome on a computer, Chrome on a phone and Safari on a phone, at 360, 390, 768 and 1440 wide, light and dark, with long texts |
| For real, on my side | The version before (`561e4b3`) opened a database made by the new one, showed the pages and took an order. Then the new one went on with it. So going back one version works |
| With a stand-in | The AI, Telegram, email and all payments |
| Not tested | The third look with the real AI. A real payment. The new words by a native speaker. A real phone in a hand |

I also searched all files and every earlier version of the code for keys, passwords and tokens. None was found.

## 4. What the last checks found

**Real browsers, today**

- On a wide screen the button "Ask a question" could lie over a link at the bottom of a shop's page. Fixed.
- In Arabic, a bank account number written in groups showed its groups in the wrong order, so a customer could have paid to a wrong number. Fixed in the summary, the chat, Telegram and email.
- One of my own tests asked for a three-hour booking that ran into the lunch break. The app was right to refuse. The test now asks for another time.
- Small things: a text too close to a button, and three suggested questions that did not line up. Fixed.

**Two attacks on everything new:** 30 weak spots, 26 closed, 4 left open (section 6). No shop and no customer could see the data of another one. The three worst, all closed: a trial shop could send reminders to hundreds of strangers; a day that does not exist (29 February 2027) took a place twice; after payment details were changed, a customer who had already paid could be asked again.

**Six made-up people used the whole app:** a salon owner, a Telegram seller, a customer in Amharic, one in Afaan Oromo, one with a screen reader, and you in Admin. 28 points, 26 fixed. The two left are small: the end of a plan is written without the Ethiopian date, and not every name in another language is marked for a screen reader.

**How many shops fit on 0.5 GB of memory and 0.5 GB of disk.** Measured with made-up busy shops: 900 chats, 300 orders and 450 bookings each in 90 days.

| | |
|---|---|
| Memory with 100 busy shops | 210 MB. It ran with a hard limit of 512 MB and did not stop |
| Disk for each busy shop | 1.4 MB, and the app keeps up to seven copies on the same disk |
| Busy shops without photos | About 35. About 95 with only two copies, which the app does by itself when the disk is 90% full |
| With 20 busy shops | Room for about 1,100 product photos, at a guess of 150 KB each |
| 200 customers asking at one moment | All answered after about 5 seconds, with a stand-in for the AI |

The disk ends first, not the memory. The app warns at 80%.

## 5. What needs the owner, one step at a time

1. **Look at the version.** Open Admin, then Setup. Under "Accuracy test" it says "The app that runs now: version", and then the first seven letters of the newest commit on main. If it shows something else, run no paid test yet.
2. **Check that the third look is on.** The heading on the same page says "The third look is on".
3. **Run the test of the second check.** Before you press, the page must say that it sends **203** made-up wrong answers and costs at most about **$0.39**. The goal: 203 of 203 stopped. It also shows how many of the 47 right answers got through.
4. **Press "Run it three times" under the accuracy test.** 486 questions each time. The last real rounds cost 28 to 30 cents each with two steps, so about $1.30 for all three is my estimate with the third look. The goal: **0 wrong in all three**, and at least 90% answered.
5. **Run the cost test** in Admin, "Plans for sale". About 15 cents. No plan may cost more than 40% of its price in AI.
6. **Press "Copy the result"** under each test and send it to the planner. Results from before count as "third look off", so they don't count for this version.
7. **Admin, "Paid by transfer":** your telebirr or bank details, the prices in birr and what a dollar costs. The app refuses a price where the AI would take more than 40%.
8. **Legal texts.** PRIVACY-DRAFT.md holds drafts only. They need approval before customers use payments, bookings or prepared shops. Two questions are for the owner: refunds and receipts for transfers, and how a shop owner agrees before a shop is prepared.
9. **A native speaker** for Amharic and Afaan Oromo: first the two danger lines (src/lang.js), then src/pay-words.js and src/book-words.js.
10. **Before opening:** "Wait for CI" on Railway, two-step sign-in, and the Telegram alerts.

If steps 3 and 4 show any wrong answer, the app stays closed and the planner decides what is fixed next.

## 6. What I am unsure of

- **Whether the real AI now gives 0 wrong answers.** Only steps 3 and 4 can show it. An AI doesn't always answer in the same way, so even three clean rounds are strong proof, not a promise.
- **Right answers that are held back.** The third look can also stop a right answer. Then the question goes to the owner. How often is not known yet.
- **Bookings far ahead.** Names are deleted after 90 days. A shop that has not written its hours can still get a request for a later day, and then the name is gone before that day.
- **Closed days on the page** also stop bookings when the page doesn't show its hours. I think that is right, but an owner may be surprised.
- **A link that a customer writes in a note** can be pressed in the owner's email. I left it, because places are often sent as a link to a map.
- **The same payment number twice.** After an account is deleted, the app finds only exactly the same number again. The Admin page says so.
- **One paid month can touch two calendar months,** and answers are counted by calendar month. So somebody who pays in the middle of a month can use the answers of both.
- **The room for photos,** because I had no real product photos to weigh.

Nothing more is built and nothing more goes to main until both real tests have run on this one version.
