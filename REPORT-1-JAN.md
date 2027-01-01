# Report for the planner, 1 January 2027

**Version:** the one on main that holds this report (the copy that the owner got names its number). 949 automatic tests pass here, and the same tests, the container and the journeys in three browsers ran on GitHub. After this report main stays as it is, so that all real tests run on one version.

Everything below was tested by a machine. No person outside has reviewed it, and **no real AI has tried this version yet.** The results of 31 December belong to the older version `32a702e`.

## 1. Where the answers stand

**The goal of 0 wrong answers is not proven.** On 31 December one question was answered wrong in each of the three rounds: a power bank that is sold out until 10 January, without the day. That question now gets the shop's whole sentence. Only the real tests in section 7 show whether the goal is met.

**Plain code alone, without the AI's two looks, on answers that it had never seen:**

| Count | Wrong answers that got through | Right answers that were stopped |
|---|---|---|
| First, 302 answers | 73 of 151 (48%) | 31 of 151 (21%) |
| Second, 150 answers after the first repairs | 35 of 75 (47%) | 10 of 75 (13%) |
| Third, 200 answers by a writer who knew neither the code nor the older sets | 41 of 100 (41%) | 42 of 100 (42%) |

- So plain code alone misses about two of five wrong answers. The two looks of the AI stay the real guard. In the real test of 31 December they stopped 191 of 191.
- After the third count its kinds were repaired. The same three sets now give 40 of 151 and 3 of 151, 21 of 75 and 1 of 75, and 34 of 100 and 16 of 100. They are not unseen any more, so this proves nothing about new answers.
- What still gets through: a limit or condition left out, a length of time that belongs to another product, a deposit given as the price, and an answer to another question.
- About ten of the 16 right answers that are still stopped name a sum that the AI worked out, or the visitor's own number. That stays strict on purpose.

**Frozen:** the files of the answers have not changed since `42ff931` (`node scripts/frozen.js` shows it). They changed in three places since the third count. One only makes them faster: 50 people at once in very large shops waited a moment too long. The other two: a shop that is closed today no longer answers "Are you open today?" with its usual hours, and "no hot pepper, please" in Amharic no longer brings up the line for emergencies. The three sets were counted again afterwards, with the same numbers as in the sentence above, and no right answer of the older tests is stopped by it.

## 2. Each item

| Item | State | How it was tested |
|---|---|---|
| A1 code writes, the AI only chooses | Done | Tests, a stand-in, and an AI played by a script. Not the real AI |
| A2 every word of the weaker languages | Done | 130 look-alikes are stopped, 1,826 known right answers still go out. No native speaker has read the lists |
| A3 results that can't fool us | Done | Tests with restarts, changed switches and an older database |
| A4 a file of fresh questions | Done | Tests, and attacks on the upload. The format is in FRESH-SET.md |
| A5 ask the hard ones again | Done | Tests with a stand-in |
| A6 cost | Done, the saving is not known | The cost test shows each step. Only a run with the real AI gives the numbers. The second check still reads every fact |
| A7 prove and freeze | Done | The first two counts above |
| A8 one more round on accuracy (not in your plan) | Done | The third count above |
| B1 photo of a price list | Done, switched off | With a made-up reply of the AI, also in a real browser. How often the real AI misreads a price is not known |
| B2 the shop from Telegram | Done | With a stand-in for Telegram |
| B3 customers who come back | Done | Tests, and a real browser |
| B4 money in birr | Done | Tests. It needs the prices of the owner |
| B5 check everything, and the rehearsal | Done | With stand-ins. A real certificate, real cards and real email were not tried |
| B6 the first ten shops | Done | Tests |
| B7 look and feel | Done | Three rounds over pictures of every screen at 360, 390, 768 and 1440 pixels, light and dark, in all three languages, empty and very full. An order with the keyboard alone in three browsers. Pressing and errors are tested. Screen readers were tested only by a program that checks the rules, not by a person who uses one |
| C1 attack | Done | 14 groups of attacks on everything new. Nine faults found and repaired |
| C2 break | Done | The app as a process of its own, stopped in the middle of orders, payments, questions, photos and a migration, with a full disk, the AI and Telegram away for an hour, and a clock that jumps. No order, payment or question was lost. One case stays, see section 6 |
| C3 a month in one hour | Done | 34 days with 50 shops, by hand, and 33 days with 25 shops at every change. Every number on 2,559 pages, in the emails and in the data was compared with what had happened: 30,023 values, none wrong. Posts, yearly plans and the stand of the disk are not in it |
| C4 a clean start | Done, twice | As an owner, a salon, a Telegram shop, an Amharic and an Afaan Oromo customer, and as the owner of the app on Admin. With stand-ins for the AI and for Telegram |
| C5 papers | Done | LAUNCH.md, README.md, PROGRESS.md, and seven sentences in PRIVACY-DRAFT.md that wait for the owner's yes |

## 3. What a strict review found in part A, and what was done

Twelve faults in the first version, all before it was on main. The worst: plain code wrote "Yes" to "Are you open on Saturday afternoon?" although the shop closes at noon, cut off "Tax of 15% comes on top", and gave a WhatsApp number as a number to call. GitHub's check then found that 50 people at once in large shops waited too long. All of it is repaired, each with a test.

**In part C** about 45 more were found and repaired. The worst were these:

- At the moment in which somebody confirmed their email address, a stranger who had signed up with the same address could get into the account. That was in the live version too. It needed an exact moment, and nothing shows that it ever happened.
- A stop in the middle of a Telegram message could lose or double a change.
- A clock that jumped a year ahead could delete old data. Now the app waits until it is sure of the time.
- A card that had failed for more than a week was missing in the sums on Admin.

## 4. What I chose without you

1. **The third look is asked once more when it contradicts itself.** On 31 December it stopped 12 right answers alone, and in 10 of them it named nothing wrong. Now the same look is asked once more, only when code or the shop wrote the words and the second check said yes. The answer goes out only on a full yes. This changes when an answer can go out, so please look at it.
2. **Two rules for the AI changed.** The shop's own sentence may name other things beside the one asked about, and a product's name stays as the shop writes it.
3. **The test of the second check is smaller:** 173 wrong answers now, 191 on 31 December. Plain code stops the others before they reach it.
4. **An answer is given again without the AI** only when code or the shop wrote it, for the same words at the start of a chat, without a time, a date or "now" in it, and never after somebody called it wrong. Any change of the shop, a switch or the day throws it away.
5. **Signing up asks for one field less.** The browser that chose the password is not asked for it again when the email is confirmed within an hour. Every other browser is.
6. **A photo counts as 3 answers of a plan.** It costs the owner at most about 0.7 cents, so every plan stays under your 40%.
7. **Telegram:** owners and helpers who were linked before have to be allowed once before they can change the shop. Buttons under a new request act at once, as before, and can be undone. Changes of a price, of stock or of the closed day need one more press.
8. **"Tell me when it is back"** waits 90 days at most. The message goes out after the thing has been back for 2 minutes, in case the owner pressed the wrong button.
9. **Alerts in Telegram, the backup outside and the rehearsal** are good to have. They don't block the opening.
10. One old test expected dollars before birr while cards are on. Your text asks for birr first, so that expectation changed.
11. **"Write down an order" and "Write down a booking"** have short names, and a salon that takes no orders only gets the second.
12. **"Check everything" calls the disk fine** when 80% is used but more than 5 GB are free. On a small disk, like the owner's, nothing changes.
13. **One main button on each page.** Where two stood beside each other, the one that helps a waiting customer won.

My advice of 31 December to give Pro 12,000 answers was wrong. It would still cost about 48% or more.

## 5. What should change in the legal pages

I did not touch them. They need the owner's yes, and somebody who knows the law.

- **Privacy:** "Polar sells the plans and handles payments" stands there even when cards are off.
- **Terms:** the sentence that Polar is the seller should stand only when cards are on.
- **Terms:** "another way, if we agree on it with you" should name telebirr and bank when they are on.
- **Terms:** "You can cancel at any time" fits plans that are paid by card. A plan paid by transfer simply ends.
- New sentences about photos, visits, customers and waiting for a product are in PRIVACY-DRAFT.md. The one about photos is needed before that switch goes on.

## 6. Known faults that are left

- Somebody can type another customer's email together with their own phone number in a request. The owner's list then shows both as one customer, and deleting that customer deletes both.
- When a product is deleted and brought back with "Undo", a Telegram customer who pressed "stop" in between still gets the one message.
- After going back to an older version, a photo that still waits stays on the disk until the newer version runs again.
- The check of the AI key can't see whether there is money left. Its line says so.
- The pages for each kind of shop show example answers in dollars.
- No native speaker has read the Amharic and Afaan Oromo.
- **A message can go out twice** when the app stops in the very moment after Telegram took it. The other way round, a message could get lost, which is worse.
- On an almost full disk, a question from a shop's website that failed and is asked again can count twice in the shop's plan.
- With two or more sold-out products in Amharic, the line "sold out right now" can be missing when a question goes to the shop. The question still arrives.
- Afaan Oromo hours can say "ganama" (morning) twice in one sentence.
- A customer who types the number of a payment into the Telegram chat is taken for somebody with a question. The link in the shop's message has the right place for it.
- On a tablet, prices in Afaan Oromo take two lines.
- "Stop these emails" counts for every shop, not only for the one that wrote.

## 7. What only the owner can do, one small step at a time

All real tests run on one version, the one at the top of this report. They cost money on the owner's AI key, together about $2.20 to $2.40. The most that the app may spend in one day stays at $5 on that day. The prices come from the tests of 31 December and may differ a little.

1. Open your app on Railway and wait until it runs the version at the top of this report. The Setup page shows it under **Accuracy test**, as "The app that runs now".
2. On the Setup page, press **Check everything**. It costs nothing. Do what the top line says, if it is about the storage, the backup, email or the AI key.
3. Go back to the Setup page. In the step **Accuracy test**, press **Run it three times**. It costs about $1.40. It has to show 0 wrong in all three rounds. Wait until it has ended.
4. In the step **Test of the second check**, press the button. It costs at most $0.36 and takes a few minutes. All 173 wrong answers have to be stopped.
5. In the step **Fresh questions**, choose the file that your planner wrote (the format is in FRESH-SET.md) and run it. With 100 questions it costs about 30 to 40 cents. The page shows the price before it starts. If the file is not there yet, go on and do this later.
6. Press **Ask the hard ones again**. The page shows the price first.
7. Open **Plans for sale** and run the **cost test**. It costs about 15 cents. It shows what Starter, Growth and Pro really cost now.
8. Press **All results, to copy** and give it to your planner. If one answer is wrong, stop here. Nothing is opened.
9. Later, and one at a time: your birr prices and who gets the money, the rehearsal, the legal pages, a native speaker, and your own web address.

## 8. What I am unsure of

- Whether the real AI chooses the right fact as well as the script did. If it chooses a wrong one, the two looks have to stop it.
- How much the shorter replies and the answers given again save. I think it is a little, and not enough to bring Pro under 40% by themselves.
- Whether the lists of everyday words stop too many right answers in Amharic and Afaan Oromo. A stopped answer is not a wrong one: the question goes to the shop.
- Whether the real AI reads a handwritten price list well enough to be useful.
