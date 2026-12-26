# Report for the morning, 27 December 2026

**Part A is on main (`561e4b3`), with six green checks. Part B is built and tested here, but not on main, because GitHub stopped running its checks.** GitHub's words on 26 December at 20:44 UTC: "The job was not started because recent account payments have failed or your spending limit needs to be increased." As your plan says, nothing was merged after that. Nothing is lost: each part waits on its own branch on GitHub.

The live app is closed to customers, as before. I can't see from here which version is online.

## 1. Each part

| Part | State | What there is now |
|---|---|---|
| A. Answers | **Done, on main**, six green checks | See section 2 |
| B1. Orders that get paid | Built, not merged. Five of six checks were green; the sixth was not started | The owner writes telebirr and bank details once. After "Confirm", the customer reads the amount, the ways to pay and the number of the request. Delivery places with prices. A summary at a secret link. "Paid" and "Not paid yet" |
| B2. Bookings | Built, not merged | Hours, length, breaks, days off, places at once, rooms per night. Customers see only what is free. A reminder the day before. Day and week view, bookings by phone |
| B3. Paying for Melsi without a card | Built, not merged | Plans for 1, 3, 6 or 12 months by telebirr or bank. You press "Received", and the plan starts. **It is off until you write your details and prices** |
| B4. Show owners their money | Built, not merged | Questions while closed, hours saved, requests, paid, what was missed. Once a week by email or Telegram, and before a trial ends |
| B5. How you win shops | Built, not merged | You prepare a shop, the owner tries it at a private link and takes it. A page to print for each kind of shop |
| B6. Look and feel | Done as far as it goes without a browser | "Ask a question" no longer lies over "Order". Three rounds: 44 points fixed. No page of a new owner has two main buttons, and a test watches that. **Nobody has looked at the new pages in a real browser yet** |
| B7. The last check | Done here | See section 4 |

All new texts are in English, Amharic and Afaan Oromo; what customers read is also in the five other languages.

## 2. Part A

- **Danger:** a line to call for help, before the AI is asked, in all languages and in Amharic in Latin letters. Tried on about 3,800 sentences. No phone number is named, because two official pages disagree about the emergency numbers of Addis Ababa.
- **A third look** at each answer, at the same time as the second check. You can switch it off on the Setup page.
- **One language in one answer. One truth** for hours, phone, place and delivery prices. **Price lists** where only some lines say "birr". Only the two expectations that you named were changed.

**What the test of the second check holds now:** 939 made-up wrong answers. Plain code stops 736. The other 203 go to the AI, with 47 right ones.

**What one answer costs with the third look:** about 0.09 US cents. **This is an estimate.** Your last real round cost 0.06 cents for each question with two steps, and by the size of the texts the third adds about half. The cost test will show the real number. The test of the second check now costs 39 cents at most, before 20.

**Proof that the answers stayed frozen in Part B:** `node scripts/frozen.js` compares 35 files, src/ai and eval with `561e4b3`. It says: "nothing changed".

## 3. How it was tested

| How | What |
|---|---|
| For real, here | 636 automatic tests on the last version. The real earlier version (`561e4b3`) opened a database made by the new one, showed the pages and took an order; then the new one went on with it |
| With a stand-in | The AI, Telegram, email and the payments |
| Not tested | Everything of B2 to B7 in real browsers and in the container, because only GitHub can do that. The checks for it are written, so faults may still show up there. The third look with the real AI. A real payment. The new words by a native speaker |

A few tests with a time limit fail when all run at once on this computer. Each of them passes when it runs alone.

## 4. What the last check found

- **Two attacks** on everything new: 30 weak spots, 26 closed. The four that are left stand in section 6. No shop and no customer could see another one's data. The worst: a trial shop could send reminders to hundreds of strangers; a day that does not exist (29 February 2027) took a place twice; after payment details were changed, a customer who had already paid could be asked again.
- **Six made-up people used the whole app** (salon owner, Telegram seller, a customer in Amharic, one in Afaan Oromo, one with a screen reader, you on Admin): 28 points, 26 fixed. The worst: the summary showed "15:00" without the Ethiopian clock; the bot said "Stopped, nothing was sent" to somebody who wanted to cancel a confirmed order. The two left are small: the end of a plan is written without the Ethiopian date, and not every name in another language is marked for a screen reader.

**How many shops fit on 0.5 GB of memory and 0.5 GB of disk.** Measured with busy shops: 900 chats, 300 orders and 450 bookings each in 90 days.

| | |
|---|---|
| Memory with 100 busy shops | 210 MB for the app. It ran with a hard limit of 512 MB and did not stop |
| Disk for each busy shop | 1.4 MB. The app also keeps up to seven copies on the same disk |
| Busy shops without photos | About 35. About 95 when it keeps only two copies, which it does by itself when the disk is 90% full |
| With 20 busy shops | Room for about 1,100 product photos, at a guess of 150 KB each |
| 200 customers asking at one moment | All answered after about 5 seconds, with a stand-in for the AI |

So the disk ends first, not the memory. The app warns you at 80%.

## 5. What needs you, one step at a time

1. **GitHub.** Open GitHub, your picture, Settings, "Billing and plans". See whether a payment failed or the free minutes are used up. Free minutes come back at the start of the month. A higher limit costs money, so that is your choice. Then tell me, and I merge the parts in order, each only with six green checks.
2. **After that, the tests that cost money,** all on that one version with the third look on: the second check (39 cents at most), three rounds of the accuracy test, and the cost test. Old results count as "third look off".
3. **Admin, "Paid by transfer":** your telebirr or bank details, the prices in birr and what a dollar costs. The app refuses a price where the AI would take more than 40%.
4. **Legal texts:** PRIVACY-DRAFT.md holds only drafts. Please have them approved before customers use payments, bookings or prepared shops. Two questions are for you: refunds and receipts for transfers, and how a shop owner agrees before you prepare a shop.
5. **A native speaker** for Amharic and Afaan Oromo: first the two danger lines, then src/pay-words.js and src/book-words.js.
6. From before: "Wait for CI" on Railway, two-step sign-in, the Telegram alerts.

## 6. What I am unsure of

- **The look.** I read the pages and worked out the widths, but saw none of them.
- **Bookings far ahead.** Names are deleted after 90 days. A shop that has not written its hours can still get a request for a later day, and then the name is gone before that day.
- **Closed days on the page** also stop bookings when the page doesn't show its hours. I think that is right, but the owner may be surprised.
- **A link that a customer writes in a note** can be pressed in the owner's email. I left it, because places are often sent as a link to a map.
- **The same payment number twice.** After an account is deleted, the app finds only exactly the same number again. The Admin page says so.
- **One paid month can touch two calendar months,** and answers are counted by calendar month. So somebody who pays in the middle of a month can use the answers of both.
- **The estimate of the photos,** because I had no real product photos to weigh.

Nothing more is built until you have run the real tests on one version.
