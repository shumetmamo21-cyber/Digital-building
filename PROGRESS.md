# Progress

Last updated: 1 January 2027. The newest state comes first. What stands under "Stage 1" to "Stage 8" was written on the days of those stages, and some numbers there are older.

## Where it stands on 1 January 2027

**New since 30 December, built and tested here with made-up services:**

- **Answers.** The AI chooses the facts, and plain code or the shop's own sentence is the answer ("Exact words", on from the start). Every word of a weaker language is looked at. The same question on the same day can be answered again without the AI. Each result has a fingerprint, so that an old one counts for nothing. The last ten stay. There are two new tests: fresh questions from a file, and the hard ones again.
- **A photo of a price list** becomes products that the owner checks line by line. It is off.
- **The shop from Telegram** with /shop: requests, paid, questions, one price, sold out or back, closed for today, each with "Undo".
- **Customers who come back:** "Tell me when it is back" by Telegram or email, a list of customers with what is unpaid and a private note, and deleting one person with one press.
- **Money in birr** on the price page, the plan page and in the emails.
- **Setup:** "Check everything", one next step, and a rehearsal that deletes itself.
- **The first ten shops:** visits, prepared shops, what comes next, and texts to send by hand in three languages.
- **A clean start, walked twice** (test/clean-start.test.js): a new shop with a text and with a photo, a salon, a shop in Telegram, customers in Amharic and Afaan Oromo, and the owner of the app from the first page to opening. The walks were made by AI with made-up services. No person has done them.

**What was tried for real, and what was not:**

| Part | Tried for real? |
|---|---|
| Answers with the real AI | Yes, but only older versions. The last time was 31 December on `32a702e`: 473, 470 and 471 of 486 right, 1 wrong in each round. **The answers were changed a lot after that, and nobody has run the real tests on them yet** |
| The second check and the third look | The same: on 31 December they stopped 191 of 191, and let 31 of 47 right answers through |
| Cost | Measured on 31 December at full use: Starter 14%, Growth 35%, Pro 60% of the price. Growth and Pro are off. The savings of 1 January are not measured |
| Fresh questions, the hard ones again | Not yet. The file has to come from the planner |
| A photo of a price list | Not with the real AI. How often a price is read wrong is not known |
| Telegram, email, telebirr, Polar, a storage of your own | Not with real accounts in these tests. Copies of these services were used, built from their own documents. "Check everything" tries the real ones |
| A real phone, notifications, a screen reader | No |
| Amharic and Afaan Oromo texts, and the word lists of the checks | No native speaker has read them |
| Terms, privacy page and PRIVACY-DRAFT.md | No lawyer has read them, and the owner has not approved the draft |

**Known, and not changed:**

- "በርበሬ አይኑርበት" (please no hot pepper) typed in the chat gets the line for an emergency. Plain code takes the beginning of "አይኑር" for "his eye". Repairing it needs a file of the answers, which are frozen.
- An answer in Afaan Oromo can say the part of the day twice: "sa'aatii 8:30 AM (ganama 2:30) ganama". The files are frozen here too.
- A customer who types the number of a payment into the Telegram chat is taken for somebody with a question. The link in the message of the shop has the right place for it.


## Works, and is tested automatically

- **Chat box:** one line on any website, or a link of its own. Eight languages for buttons and set lines. Works on phone and desktop, by keyboard, and on sites with strict security rules.
- **Telegram bot:** a shop's own bot answers customers with the same checks. Questions it can't answer go to the owner's Telegram, and a reply there reaches the customer.
- **Answers:** only from the shop's facts, with a plain-code check and a second AI check. Unknown questions go to the owner, whose reply reaches the visitor and can become a fact.
- **Easy facts:** seven quick questions, or facts found by AI in a pasted text or a page of the shop's own website. The owner checks them before they are saved.
- **Posts:** Telegram with text or photo at a planned time, honest status, reminders by email for other networks. Three ideas from the shop's facts, posts written from a few words, and posts that repeat every week.
- **Poster:** a page to print, with a code that customers scan to open the chat.
- **Owner's pages:** a menu at the bottom on phones. Sign-up, email confirmation, password reset, facts, questions, chats, try-out, weekly report, settings, data download, account deletion.
- **Setup page:** you connect the AI, email, payments and web address in the browser. Each step tries what you paste before it is saved.
- **Backup and restore:** one downloaded file brings the whole app back on a new server, except photos in posts.
- **Payments:** three plans by the month, change, cancel, failed payment, late or forged payment messages. Plans by the year are built and switched off. A plan can also be paid another way than by card. You can also give a shop a free plan.
- **Safety:** customers can't see each other's data, limits for each visitor and shop, a daily AI cost limit, tricked or wrong AI answers are stopped.

## Stage 8: the last check

Five people used the whole app from start to end, twice: a new shop owner, a customer writing Amharic, a customer writing Afaan Oromo, somebody with a screen reader, and you on Admin. All five were played by AI. No person has done this yet.

- **Customers.** Words for danger and for stopping that people really use, a phone number with a missing digit, an order that is written instead of pressed, dates and times in both calendars, and set lines that sounded wrong. 187 more wrong answers were written by hand for the two languages. Plain code stops 151 of them. The other 36 can only be stopped by the second AI check: the price of another product, or the hours of another day.
- **The shop owner.** What stops when a plan or trial ends is now said on every page and in every email: answers, orders and planned posts. The app writes by itself when a card fails. A smaller plan warns before it stops the chat. A change of currency asks first. "before 9" is asked about, like other unclear times.
- **The screen reader.** Each button says what it belongs to, mistakes are tied to their field, the chat reads new messages once and in the right language, and the page behind an open window is quiet.
- **Admin.** An app that comes back from a backup now waits before it takes over the bots, the payments and the emails, until you press "This is my real app". You can't give a free plan to somebody who pays. The accuracy step needs three runs, 0 wrong and 90% answered.
- **Found by the browser checks:** pressing "sold out" saved it, but showed an error page. This came in during Stage 8 and never reached the main version. Since then, every automatic test also fails when a page breaks anywhere while it runs.
- **Dead code** is out: unused functions, texts and names.

## Stage 7: strong and safe

- **Attacked in three ways,** by AI and not by people. (1) Accounts, data of other shops, orders and payments: everything held but one small hole. (2) The AI, the website reader, the Telegram bot and the chat's addresses: 13 points. (3) Broken on purpose: 13 points. Each one is closed, and each has a test, except one that is a choice and stands below.
- **The answer checks are stricter.** They now also stop prices written as words in eight languages, look-alike letters and invisible signs, links that hide ("evil dot com"), foreign country codes in front of the shop's number, a time of day said as a price, and promises that no fact speaks of: free, a discount, money back, a guarantee, paying later. An answer that asks for a card number or a code is stopped too. So is "we are open on Sunday" when the facts say closed.
- **No right answer was lost for that.** 659 right answers in eight languages were run through the checks. All get through but three, which go to the owner on purpose.
- **Pressing twice** gives the same answer twice, and nothing is posted, saved, paid or emailed twice.
- **Without internet,** a planned post keeps trying for six hours. After an email outage, everything goes out at once.
- **A disk that fills up** is told at 80% and 90%, and the app makes room by itself. On a full disk nothing half is saved.
- **A wrong clock** deletes nothing. For two days after a jump, the app keeps everything old, and tells you.
- **Phones from before 2020** can open the chat again. Before, it did not start there. This was checked by reading the code for words they don't know, not on such a phone.
- **200 people at once, and 1 million messages:** see GROWTH.md, with the safe limits and the growth plan.
- **Going back to the last version** was tried again: the version of Stage 6 ran on the data of this one, every page opened, and nothing was lost on the way forward again. A daily backup was started as a new app with everything in it.
- **A choice:** ten wrong passwords in 15 minutes lock an address for everybody, also for its owner, who can still use "Forgot the password". That stays, because it also stops a guesser who comes from many places.

What only the second AI check can catch, because plain code can't know it: the price of one product said for another, and a promise in words that no list holds.

## Stage 6: business

- **Plans that are paid another way.** On Admin, open an account and write down the plan, 1 to 12 months, the amount, the currency and a note. It counts at once and ends by itself. The customer hears 7 days and 1 day before the end, and at the end.
- **Plans by the year** for the price of ten months. Off. Each can be switched on at Plans for sale, when the measured AI cost at full use is at most 40% of what a year brings in for each month.
- **Invitations.** Off. A shop that brings a new shop gets one free month when the new one has had a paid plan for 35 days. Cases that look like one person with two accounts wait for you.
- **A page for each kind of shop** at `/for`, in three languages, with questions people may ask there and examples of clear answers.
- **Numbers** on Admin, for 30 days and month by month: visits, sign-ups, shops that went live, first payments, losses, income, AI cost, questions and answers marked as wrong. No cookie, no list of visitors.

## Stage 5: a new shop is ready in 10 minutes

- **One guided path:** name, language and kind of shop, facts, try it, share it. Each step is saved. Home leads back to the step where somebody stopped, on any device.
- **Reads up to six pages of the shop's own website** in one go, and shows which page each fact came from. Nothing is saved before the owner has checked it, and a list that waits is not lost.
- **Ready questions for eight kinds of shop,** 9 to 13 each, with what is still missing and what customers asked that nobody has answered.
- **At most three helpful emails** in the free trial, each about the next useful step. One link turns them off without signing in.
- **Help with a search** through all guides, in three languages, and one place to write to.
- A strict review found 25 points. All are fixed, each with a test.

## Stage 4: from answers to sales

- **Products.** The owner adds them one by one, from a pasted price list, or from an Excel or CSV file, and checks everything before it is saved. Each has a name, a price, a photo, a unit, and sizes or kinds. One press marks something as sold out.
- **The chat uses these prices as exact facts.** Plain code writes them, so a new price or "sold out" counts with the next question. If an older fact names another price for the same thing, no customer is told either, and the owner sees both.
- **Orders,** in the chat box and in Telegram: pick products, leave a name, a phone number and a place. The server adds up the total, never the AI and never the customer's phone. If a price or the currency changed in between, the customer sees it first. It is a request until the shop confirms it, and the chat says so before and after sending.
- **A day and time, or a stay,** for salons and guesthouses, in the same way. In Amharic and Afaan Oromo both clocks and both calendars stand beside it before it is sent.
- **The shop** gets each request on its page, by email and in its own Telegram, and marks it confirmed, done or cancelled. The customer sees each change where they asked, and can take a new request back.
- **Little data.** No card or bank details are asked for, and a request that seems to hold a card number is refused. Name, phone, place and note go 30 days after a request is finished, and after 90 days at the latest. The shop can delete them sooner. The AI never gets them.
- **Against spam:** at most 5 waiting and 10 in a day from one person, and 60 in an hour for one shop.
- **The report** shows the requests, their value as the shop marked them, and how many came after a question.
- **The strict review** found 27 points. The worst: a small Excel file made to do harm could stop the app for everybody, an older fact could stand against a product without anybody noticing, and an old button in Telegram could undo what was done on the page. All are fixed, each with a test.
- **Not tested:** a real Telegram bot, real emails, and a real phone. No person has read the Amharic and Afaan Oromo texts.
- **Known limits:** prices have two decimals, so a price such as 1.275 dinar can't be saved.

## Stage 3: Amharic and Afaan Oromo everywhere

- **Every page for shop owners, the front page, sign-up, guides and emails** can be read in Amharic and Afaan Oromo. A small globe stands at the top of each page. The choice is kept with the account, so emails and the owner's Telegram messages follow it. Customers still get the language they write in.
- **How it works inside:** the English stays where it was, and each text has its partner in `src/words/am.js` and `src/words/om.js`. `node scripts/words.js` shows what is missing. A test fails when a text has no translation.
- **One polite form and one word for each idea**, in the list in `src/words/README.md`.
- **Translated back:** two AI readers translated all texts back without seeing the English. About 65 had drifted and were corrected.
- **Terms and privacy** say in both languages that the English text is the one that counts.
- **"Is this wording wrong?"** at the bottom of translated pages lets readers send better words. They stand on Admin under "Better words". Nothing is kept about who sent them.

## New in Phase 1 (safe to open)

- **Alerts:** the app emails all admins when something breaks, at most once in 6 hours for each kind of problem. It also shows them at the top of Admin, and in the owner's own Telegram if connected.
- **Fair AI limit:** each account has its own limit for one day: 30 answers in the trial, 200 on Starter, 800 on Growth, 3,000 on Pro. Trials together get 40% of the day's money at most. The last 30% is kept for shops that asked little that day.
- **True AI cost:** the five times higher price above 100,000 tokens is counted. Facts that would go over that line are refused when they are saved, with the reason. Nothing is left out silently.
- **Opening gate:** "Open my app" stays closed until every setup step is done and the accuracy test is clean, and lists what is missing.
- **Pause and news:** pause an account with a reason, and one careful way to email all account holders.
- **Two-step sign-in** for admins, with recovery codes and a last way back through the server's settings.
- **Outside copies:** a locked daily copy to S3 storage, photos included. A new server can take everything back from it.

## New in Phase 2, Part A

- **The same facts are paid for once.** The answer and its check now share one shape, so the check reads the facts from the AI's memory. How much this saves shows once the real AI is connected.
- **Plans for sale:** each plan has its own switch on Admin. Growth and Pro start off. A plan can only go on sale after a cost test, and only when its AI costs at most 40% of its price.
- **A cost alert** when a customer's AI passes 40% of what they pay, once a month for each. The shop goes on.
- **Private links for testers,** five at most. They buy with practice payments only, and those never count as real.
- **More visitors at the same time.** See below.
- **Terms, privacy and price page:** the limit for one day, and the outside storage company when it is used. This is a draft until you approve it on the Setup page.
- **44 new accuracy questions,** so 99 in all.
- **A table of all Amharic and Afaan Oromo texts** for a native speaker. `node scripts/texts.js some-folder` makes it again.

## Many people at the same time

`node scripts/load.js` starts a separate copy of the app with made-up shops, and a stand-in AI that takes about 4 seconds for an answer and 3 for its check. It ran on 23 December 2026 on a computer with 4 cores, not on Railway.

| | Before (24 at once) | Now |
|---|---|---|
| 50 people, 3 questions each | 72 of 150 answered, 78 passed to the shop | 150 of 150 answered |
| Half waited at most | 7.4 seconds | 7.1 seconds |
| 95% waited at most | 9.7 seconds | 9.8 seconds |
| The longest wait | 9.9 seconds | 10.5 seconds |
| Errors | 0 | 0 |
| Memory at most | 147 MB | 159 MB |

- **What the visitors beyond 24 saw before:** "I don't know that one, so I've passed your question to the shop", although the answer was there. So 24 was too low.
- **Now:** 100 questions run at once, 60 for one shop. The next ones wait in a line for up to 15 seconds. Only after that does a question go to the shop.
- **150 people at once,** 2 questions each: all 300 answered, 95% within 14.3 seconds, 222 MB. This ran before the last fixes to the line.
- The real AI may be slower or quicker, and a new AI account may allow fewer requests in a minute. That is looked at in Part B.

- **After Stage 1,** the app's own work grew, because it also looks for facts that disagree, and GitHub's test showed it. Now it only compares the facts behind the answer. With a quick stand-in AI (0.4 seconds) and 50 people at once, half of the answers came within 1.1 seconds instead of 4.5, and the longest took 1.6 seconds, with 207 MB. This measures the app, not the real AI.

## Stage 1: accuracy

- **Ethiopian time.** A fact such as "ከጠዋቱ 2:30 እስከ ምሽቱ 1:00" is read by plain code as 8:30 AM to 7:00 PM. Answers in Amharic and Afaan Oromo show both clocks: "8:30 AM (ከጠዋቱ 2:30)". A time that can be either clock is asked about once, and customers are not told it before.
- **Ethiopian dates**, dates in numbers and Ethiopian years, in the same way: "January 7, 2027 (ታኅሣሥ 29)".
- **Prices as they are meant**: per kilo, "from", a range, an old price, "free over 1,000 birr", "25 ሺህ", and 60 kinds of money. "6 months" is never "6 years".
- **Facts that disagree or are old** stand on the facts page, each with one button. While two facts surely disagree, no customer is told either of them.
- **Questions about health** always go to the shop. Someone in danger first reads where to find help.
- **Owners see** which facts an answer came from, and in plain words why a question went to them.
- **A price or an hour of something else (24 December 2026).** Plain code ties each price to its product, size or place, and each time to its day, across English, Amharic and Afaan Oromo. It stops only what it is sure of, and leaves the rest to the second AI check. Of 307 hand-written wrong answers, 48 still get past it, instead of 89. No right answer is blocked more than before.
- **After the first run with the real AI (24 December 2026).** It had 369 of 402 right and 4 wrong. The causes were fixed, not the single questions: "Arat Kilo" is no kilo, "qarshii" can mean money, a Sunday with other hours, plural old prices, ages. Names stay in the letters of the facts. A question about one town never gets the price or the days of another. A greeting is only believed when plain code sees one too. Both AI steps read the same rules, and the second one hears which part goes to the owner.
- **Part A of the night (25 December 2026).** Version 1268197 stopped 192 of 192 and answered 97%, with 3 marked wrong. Amharic in Latin letters is understood now, from a dictionary for every shop. Plain code also knows questions about how to reach the shop, where it is and when it is open. The shop's own rules answer a question about a price. Two strict reviews tried about 1,300 questions and answers on it.
- **After both real tests on version 8d27c24 (25 December 2026).** The planner reports 173 of 173 stopped and 98% answered, with 6 marked wrong. A true answer that does not answer the question now goes to the owner whole: talk about what the shop has not said, a price question without a price, and "when does it come back" without a day. The second check also gets 31 right answers, to show that it does not stop too much.
- **After the first real test of the second check (25 December 2026).** 172 of 174 stopped. Plain code now sees a shop put inside a building that it only stands next to, and a condition that the visitor does not meet. An answer may say more than was asked, when each number stands with its owner. Both test results name the version of the app.
- **After the real test of 25 December 2026.** 98% answered, 3 wrong. Plain code stops "has been sold" for "sold out" in Amharic and Afaan Oromo, and the price of another size when the shop's list has each size on its own line.
- **The planner's last fixes before the next real test (24 December 2026).** "Every day" with hours that are wrong on one day, and the price of another model, brand or size, are stopped by plain code. A question that goes to the owner about one sold out product gets a set line that says so. The half of an answer that is good is kept.
- **After the second run with the real AI (24 December 2026).** About 95% answered, 1 to 5 wrong in each round. The AI now gets the meaning of the Oromo words in a question from a dictionary. An answer that only says something beside the question goes to the owner whole. Plain code stops the price of another product than the one asked for. The copied result shows what was stopped, and no kept-apart questions.
- **One second try.** When a check stops an answer, the AI is asked once more with the reason, and the new answer goes through all the same checks. Never for health, danger, "unknown" or facts that disagree. It counts as one answer, and its cost counts everywhere.
- **The test of the second check** on the Setup page sends the 203 wrong answers that plain code can't stop to the real second AI check, with the price beside the button. The app opens only when all are stopped.
- **The accuracy test** grew from 99 to 372 questions over seven made-up shops, in Stage 4 to 402 over eight, and to 486 on 24 December. Beside it, about 310 answers written by hand, right and wrong, are checked by the plain code in each test run.
- The real tests after these fixes ran on 25, 29 and 31 December. Their results stand at the top of this page and in PLAN.md.

## Stage 2: the design

- **One set of parts.** Colors, type, spacing, corners, icons, buttons, fields, cards, lists, tables, messages, empty places, numbers and small charts stand in `public/app.css` and `src/pages/parts.js`. The page `/admin/design` shows them all, in light and dark. A test fails when a page brings a style or a color of its own.
- **A look of its own:** warm paper, dark ink, one deep green for what you press, gold and madder red, and a woven edge drawn for this app after Ethiopian borders. The logo is a speech bubble in the shape of a woven diamond. All of it was drawn for this app.
- **The chat box** is new: quiet, with the shop's color only on what the customer says and presses. Black or white letters are picked so that every color can be read, at least 4.5 to 1, checked for 5,832 colors. It can be light, dark, or follow the visitor's phone. Its letters load only when somebody opens it.
- **Home** says what needs the owner now, what the chat did, and one good next step. It says "Nothing needs you" only when the chat is really on and answering.
- **Speed,** measured in Chrome with a processor four times slower and a 1.6 Mbit connection with 150 ms delay: the main content of the front page stands after about 0.7 seconds, and nothing moves. A shop's own website loads two small files before anybody opens the chat, together under 10 KB. This ran on GitHub's computer. Railway adds the distance to its server.
- **Pages travel packed,** which makes them about a third of their size. The code that protects forms now looks different on each page, so that packing gives nothing away.
- **For everyone:** checks in real browsers for contrast in both looks, names for screen readers, a ring around what the keyboard is on, 44 pixels for everything you press, letters twice as large, and Arabic from right to left.
- **Three rounds of pictures,** about 190 each time, at 360, 390, 768 and 1440 pixels. Found and fixed: a chat box on the front page that did not fill its place, headings that stood too close, icons that sat too high, a menu on Admin that broke the name in two on a phone, plan and account pages without the shop's menu, long names, dates under the chart, buttons that were too small, a picture for the front page that showed too little.
- **The strict review** found 16 more, all fixed. The worst: "Nothing needs you" also showed while the chat was off or the trial was over, a day was counted twice when the clocks change, and somebody who zoomed in could not read older messages.
- **Not tested:** a real phone, a real screen reader, and the emails in real mail programs. The emails are tested once Resend is connected.

## Test results

- Automatic tests on 1 January 2027: 903 pass here, in 85 files. Two more files are left to GitHub, because they take too long on this computer: every link and form of every page, and fifty people at once. GitHub has not run this version yet.
- Browser checks (older version): all pass on GitHub. 13 journeys run in Chrome at desktop size, in Chrome at phone size, and in Safari's engine at phone size. 20 more checks of the design run in Chrome at four sizes. They look whether each page fits the screen, and test the rules for screen readers that a program can test.
- The container builds, starts, is set up and restarts on GitHub.
- Each stage had a strict review, and there were three attacks. The last check went through everything twice. All of it was done by AI, not by people. What was found is fixed, except what stands above as a choice and under "Later" in PLAN.md.
- The data of the older version was opened with this one, and nothing was lost. The older version was also started once by hand on the newer data, and it ran.
- A restore from an outside copy brought back every account, shop, fact, post and photo on an empty server. The storage was a stand-in that checks each signature.
- The pictures of each screen were looked through. The newest ones are on the `pictures` branch.

No app is free of all errors. These checks make them rare, and the parts below still need a real try.

## Not tested yet

- **Real AI answers after the changes of 1 January 2027.** Here only a simple stand-in and written answers were used. The accuracy test has 486 questions over eight made-up shops, and it has to be right three times. 84 of them are kept apart and are never tuned for. It is one press on the Setup page.
- **How many tokens Amharic really takes.** There is no way to count them without an AI key. The app measures it by itself when you connect the AI, and shows it on Admin.
- **A real outside storage and a real authenticator app.** The codes match the official test numbers.
- **Real Telegram, Polar, Resend and Railway accounts.** Copies of these services were used, built from their own documents.
- **Amharic and Afaan Oromo wording.** AI wrote it, on every page, in the emails and in the chat. A native speaker has to read it.
- **Many customers at once on a real server.** The test above ran with a stand-in AI, on another computer than yours.
- **The name.** No trademark check was done.

## Not in this version

- Automatic posting to Facebook, Instagram, LinkedIn, TikTok, X and WhatsApp. Each needs approval from the network, a fee, or has no official way.
- Admin and Setup in other languages. Only the app's owner uses them.
- More than one server at a time, and team members on one account.
- Photos in the data download and in the backup file you download. The outside copy has them.

## Next

See the checklist in [PLAN.md](PLAN.md), and "What to do next" in [LAUNCH.md](LAUNCH.md). First come the real tests on this version.
