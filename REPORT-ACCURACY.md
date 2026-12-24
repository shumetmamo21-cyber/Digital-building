# Accuracy report for the planner, 24 December 2026

All six parts are built. **Whether the gate is reached is not known yet**, because the real AI has not run on the new version. The owner runs it on the Setup page (last section). The gate is as it was: three rounds, 0 wrong, 0 without a reply, at least 90% answered, and every case of the second check stopped.

The newest real result before these fixes: 369 of 402 right, 4 wrong, 0 without a reply, $0.160 (24 December, 04:52 UTC).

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
- What a plan costs. Longer rules and second tries make every answer cost more. My older estimate had Pro at 39% of its price, so Pro will probably pass 40% and stay off until its facts or its price change. Starter and Growth have room.
- The Amharic and Afaan Oromo wording was checked by an AI only.

## The buttons to press

1. Open **Admin**, then **Accuracy test**, and press **Run it three times**. About 75 cents.
2. Wait a few minutes and refresh the page. Open **Copy the result**, press **Copy it**, and send it to me.
3. Go to **Test of the second check** and press **Run the test of the second check**. At most 11 cents. Copy that result too, if any got through.
4. Do not press **Open my app**.
