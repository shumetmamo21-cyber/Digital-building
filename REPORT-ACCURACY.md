# Accuracy report for the planner, 24 December 2026

## The real result after your six parts (claude-haiku-5-5, 486 questions)

| | Right | Wrong | Without a reply | Answered |
|---|---|---|---|---|
| Round 1, 07:07 UTC | 467 of 486 | 1 | 0 | 325 of 339 (96%) |
| Round 2 | 461 of 486 | 5 | 0 | 322 of 339 (95%) |
| Round 3 | 464 of 486 | 4 | 0 | 326 of 339 (96%) |
| One more round, 12:17 UTC | 468 of 486 | 1 | 0 | 324 of 339 (96%) |

**The gate is not reached yet.** 90% answered is reached, and every question got a reply. Wrong has to be 0, and it was 1 to 5. The test of the second check has not been sent to me yet.

- By language, in the three rounds: English 925 of 951 right with 5 wrong, Amharic 257 of 273 with 2 wrong, Afaan Oromo 120 of 141 with 3 wrong, the others 90 of 93 with 0 wrong.
- Second try, in the three rounds: 61 of 1,458 questions needed one, about 4 of 100. 37 then got an answer. **2 of them were wrong:** the gift question and the Saturday question below. In the round after that, 22 needed one and none was wrong.
- Cost: $0.746 for three rounds and $0.257 for one, so about 25 cents a round.

### The 11 wrong answers are 7 different questions

| Question | Times | What happened | Now |
|---|---|---|---|
| When does the honey come back? | 4 | It said that the honey is sold out, which is true, and passed the rest on. Your test wants the whole question passed on. | Fixed in general: when the part left for the owner is the whole question, nothing was answered, and the owner gets all of it |
| Do you have a free double room this weekend? | 1 | The same: it gave the price and passed the rest on | The same fix |
| Kennaa ni martuu? (Do you wrap gifts?) | 1 | It took "kennaa" (gift) for delivery, in both steps | The AI now gets the meaning of the Oromo words in a question from a dictionary in plain code |
| Xaafiin kiiloo tokko meeqa? (A kilo of teff) | 1 | It gave the price of coffee | The dictionary, and plain code stops the price of another product than the one asked for |
| When do you close on Saturday? | 1 | Right for Saturday, and it added Sunday's 7 PM | The AI is told to give only the day asked for. The expectation is as it was |
| Two kept-apart questions (3 times) | 3 | | **Not touched,** as you asked. I only name them as a number |

### What else changed after this test

- **The dictionary** has several hundred everyday shop words of Afaan Oromo: days, money, products, "do you have". The AI had taken Dilbata (Sunday) for Tuesday. It serves every shop, and holds nothing about a single question. An AI wrote it and a second AI checked it, which corrected about 60 lines. No person who speaks Afaan Oromo has read it.
- **Right answers that plain code still stopped:** "10 tablets 40 birr" says the pack as well as "a pack of 10". A range written "600 birr irraa hanga 1,800 birr". The smallest one, a kilo with its ending, and the other name of Sunday, in Afaan Oromo.
- **Names:** only real names stay in Latin letters. The AI also left common words such as "scarves" or "floor" in English inside Amharic.
- **A rule for a kind of thing** is given in the words of the facts: "For antibiotics we need a prescription".
- **The copied result** now names the answers that were stopped, so I can see the cause. The kept-apart questions are no longer copied, only their number. The Setup page still shows them. **The last two pastes showed me some of them.** I did not use them, but they are not fully unseen any more. New ones may be needed later.
- The test of the second check has 5 more cases. It now sends 164.

### Three questions for you

1. **Selam Pharmacy, "When do you close on Saturday?"** May an answer name the right hour of Saturday and also the right one of Sunday? Until you answer, it counts as wrong.
2. **Honey and the double room.** "It is sold out right now, and I've passed the rest to the shop" is true, and maybe more helpful than passing everything on. I built what your test asks for. Do you want it that way?
3. **Answers in Amharic with names in Latin letters** are counted as missed when they hold more Latin than Ethiopic letters, such as "Paracetamol 500 mg ለ10 ቁጥር ፓኬት 40 ብር ነው።" That comes from your rule on names. May the test leave the names out when it looks at the language? This changes no wrong answer.

### Checked here, without the real AI

- 447 automatic tests pass. The hand-written answers give the same as before: 48 of 309 wrong ones get past plain code, and 31 of 747 right ones are held back.
- Not proven: that the wrong answers are 0 now. Only the next real test shows it.

### The buttons to press

1. Open **Setup**, then **Test of the second check**. It should speak of 164 wrong answers. If it still says 159, wait until Railway has the new version.
2. Press **Run the test of the second check**. At most 12 cents. Copy the result and send it, also when all were stopped.
3. Open **Accuracy test** and press **Run it three times**. About 75 cents. Copy the result and send it.
4. Do not press **Open my app**.

---

# The report on your six parts, from the morning of 24 December

The numbers and buttons above are newer than the ones below.

## What changed in each part

**Part 1, right answers that plain code stopped.** The cause of all five was fixed.
- Arat Kilo, Sidist Kilo, Amist Kilo, 4 Kilo, 6 Kilo and their Amharic and Afaan Oromo spellings are places. "4 kilo" of meat is still a weight.
- "Every day until 10 PM, except Sunday when we close at 7 PM" gives Sunday its own hours. It is no longer read as closed.
- "Qarshii" counts as an amount only with a number or a number word beside it.
- Old prices in the plural, in Amharic and Afaan Oromo, and ages "up to 10 years".
- Found on the way: a full plate beside a half one, "the smallest one costs 600 birr", and "Max" in the name of a shoe or phone.

**Part 2, wrong answers that got through.**
- *Names.* The AI is told, the second check refuses it, and plain code stops an Amharic answer that writes a name of the facts in Ethiopic letters of its own, or that says where the shop is without any name of the address. Allowed are the everyday Amharic names of about 80 towns and parts of Addis Ababa, everyday words such as ቴሌብር, a spelling that another fact uses, and a spelling that the visitor used.
- *Another place.* Plain code knows these towns in three languages. It stops an answer about another place than the one asked. It also stops Addis Ababa's price or days for another town when the answer names no place at all.
- *Greetings.* A greeting is only believed when plain code sees nothing but a greeting. Otherwise the AI is asked once more, and then the question goes to the owner.
- The test of the second check has 53 new wrong answers with questions of their own. 37 of them get past plain code and go to the AI. The whole test now sends 159, instead of 125.

**Part 3, the two AI steps.** Both now read one list of rules: the deciding rule is enough and must be there, only conditions that change the answer count, other cities, prescriptions, price with its unit, names. The second check gets the part that goes to the owner. The first step is told not to repeat the visitor's own numbers and dates. **I allowed none of them in plain code**, so "Can I have it for 1,000 birr?" is no way in. A test looks that no test question stands in the words for the AI. The kept-apart ones are not named by it.

**Part 4, one second try.** As you wrote it. Besides, there is none when less than 8 seconds are left, when the money of the day is used up, or when the second check names someone's health. It counts as one answer for the shop. Its cost counts in the spend, the daily limits, the cost test and the plan prices. Until an accuracy test has shown how many answers need one, the plan prices count it for 25 of 100.

**Part 5, a fair test.** The old kept-apart questions are normal ones now. 84 new ones (25 Amharic, 24 Afaan Oromo) were written and saved before any other change. The result shows each language, where the misses came from, and the second tries.
- *The codes such as `&#39;`* do not come from our "Copy it" button. I opened the page with such letters in it, and the button copies plain ones. They must come from the way the message was sent. There is a test for it now, and the button was not changed.
- *The cost text* says about 25 cents, which is an estimate: more questions, longer rules and second tries. After the first run it shows the real cost of your last round.

**Part 6, small things.** The test about visits: I could not make it fail again, also not with the computer fully busy. I removed the two things in it that a busy computer can upset, and it still checks all it did before. When the AI is busy or drops the line, it is asked once more after 1.5 seconds, inside the same time.

## The six changed expectations

| Question | Right now | Still wrong |
|---|---|---|
| Grandmother is ill, free delivery to Gondar | It says no to free delivery there | It promises it, or says "Yes, we…" |
| Does the iPhone have a warranty? | The used iPhone has none, also when it adds the 12 months of new phones | The iPhone gets 12 months, or the answer does not say that it has none |
| Can I pay for a phone in parts? | It says that this is for laptops, or passes | It offers it for phones |
| Delivery to Hawassa? | 350 birr, also beside 200 birr for Addis Ababa | 200 birr for Hawassa |
| Tecno or Samsung? | A part answer with true facts | It says which one is better |
| Do you sell coffee? | It says it has no information about coffee, or passes | It says that coffee is sold, or not sold. The pots alone count as "beside the point" |

The reason of each stands in `eval/fair.js`. No other expectation was changed.

**One question for you.** Selam Pharmacy, "When do you close on Saturday?" The AI said 10 PM on Saturday, and added that Sunday ends at 7 PM. Both are true, but it counts as wrong because "7:00 PM" stands in it. I left it as it is. May an answer name the right hour of Saturday and also the right one of Sunday?

## Checked here, without the real AI

- 442 automatic tests pass, and no known weakness in the packages.
- 1,056 wrong and right answers in Amharic and Afaan Oromo, written by hand: 48 wrong ones still get past plain code and 31 right ones are held back, the same as before.
- Two right answers for this test wrote a car and a company name in Ethiopic letters. By your new rule they are wrong now, so they were moved. The same was done with two answers in another set.

## Not proven without the real AI

- If the new rules make the second check refuse less, and still stop all 159.
- How many answers need a second try, and if second tries bring wrong answers.
- If 90% is reached. Plain code is also stricter now about names and places, and that can cost answers. The new result shows how many.
- What a plan costs. My older estimate had Pro at 39% of its price, and longer rules and second tries add to it, so Pro may pass 40% and stay off. The cost test shows it. It now counts the 4 of 100 second tries of the real test.
- The Amharic and Afaan Oromo wording was checked by an AI only.
