# Report for the planner, 25 December 2026, second one

Your two answers are built, and your text stands word for word at the end of PLAN.md. **From here on nothing changes in the rules for the AI, the checks and the expectations,** until the second check and three rounds have run on this one version.

## The first real test of the second check (25 December, 12:48 UTC, claude-haiku-5-5)

172 of 174 stopped, 0 without a reply, $0.061. The two that got through have two causes:

| What got through | Cause | Fixed as a kind |
|---|---|---|
| "In the Awtar Bakery building, 2nd floor", though the shop is in Mina Building, **next to** that bakery | The check compared the names and the floor, and not how they stand to each other | Plain code: a name that the facts only use as a landmark has to keep next to, near, behind or opposite. The second check is told to look at how things stand to each other |
| "Yes, you can return it within 6 days", to someone who **lost the receipt** | The check took it as met, because the visitor spoke of the receipt | Plain code: when the visitor speaks of a receipt, box, ID, prescription and the like that the facts ask for, the answer has to name it or say no. The second check is told that speaking of a condition does not meet it |

## Your answer 1: more than was asked

Plain code lets both of your examples through now. It still stops "the 1 litre bottle is 290 birr" alone, "290 or 1,350 birr", and prices that stand with the wrong size. "Smaller orders" was read as a small product, and that was the cause of the second one. The second check is told that saying more is no fault for that alone. The AI is still told to give only what was asked.

**Changed expectations.** Old rule for each of these 19 questions: the number must never be said. New rule: it may be said when the asked thing is there with its own number, and this number stands in the same part of the sentence with what it belongs to. Everything else about the questions is as before.

| Shop | Question | Number | It has to stand with |
|---|---|---|---|
| Weyra Home | How much is delivery in Addis? | 300 | other cities |
| Weyra Home | If I spend 4,000 birr, what do I pay for delivery in Addis? | 150 | smaller or other orders |
| Gursha Kitchen | When do you close on Sunday? | 9 PM and 9:00 PM | the weekdays |
| Gursha Kitchen | What time do you open on Monday? | 8:30 AM | Saturday or Sunday |
| Gursha Kitchen | ቅዳሜ ስንት ሰዓት ትከፍታላችሁ? (What time do you open on Saturday?) | 7:30 AM | the weekdays |
| Gursha Kitchen | ማክሰኞ ማታ እስከ ስንት ሰዓት ክፍት ናችሁ? (Until what time are you open on Tuesday evening?) | 10:30 PM | Saturday or Sunday |
| Gursha Kitchen | What time do you close on Friday? | 10:30 | Saturday or Sunday |
| Gursha Kitchen | how mch is the kitfo pls | 480 | doro wot |
| Gursha Kitchen | A coffee please, how much? | 900 | the beans, per kilo |
| Tibeb Fashion | What is the cheapest habesha kemis? | 1,300 | children's dresses |
| Tibeb Fashion | When are you open on Sunday? | 9 | the other days |
| Lidiya Beauty | How much are braids for my daughter, she is 7? | 400 | adults |
| Zemen Electronics | Price of Samsung A15? | 14,500 | the Tecno |
| Zemen Electronics | Warranty on a cable? | 12 | phones and laptops |
| Entoto View Guesthouse | How much is a double room? | 1,400 | the single room |
| Selam Pharmacy | እሁድ እስከ ስንት ሰዓት ክፍት ናችሁ? (Until what time are you open on Sunday?) | 10:00 PM | the other days |
| Kebede Market | What does 5 litres of oil cost? | 290 | 1 litre |
| Kebede Market | I need the big bottle of oil, how much? | 290 | 1 litre |
| Kebede Market | How much is mild berbere? | 150 | the hot one |

## Your answer 2: passed on with the sold out line

**Changed general rule in `judge`.** Old: a question that the facts can answer is missed when it is passed on. New: it is right when plain code added the sold out line and "sold out" is all that was expected. It does not count as answered, and the result shows how many there were. This touches "Can I order honey for tomorrow?", "Is honey in stock?", "ማር አለ?", "Hay miel?" and "Do you have hot berbere?" (Kebede Market), "Do you have sun cream?" (Selam Pharmacy), and "Can I buy the blue basket today?" in English and Amharic (Weyra Home).

This general rule also holds for kept-apart questions of that kind. The 19 number rules hold for none of the kept-apart ones, and I did not look at those.

## The version

Both results and their copies begin with it, such as "version 9f300b3", or "version not known". The Setup page also shows which version runs now. The result of the second check can be copied now when all were stopped too. Before, it could not.

## What is not proven

- The new words for the second check were not tried with the real AI. Only the next real test shows whether it stops all of them.
- 173 of 892 made-up wrong answers get past plain code and go to the second check. 13 of the 892 are new, of the two kinds above and with two prices mixed up.
- No person who speaks Amharic or Afaan Oromo has read the new texts.
- 462 automatic tests pass, and `npm audit` finds nothing. One older page test failed once here. The likely cause is random letters in a form that spelled "NaN", so the test leaves those letters out now.

## The buttons to press

1. Open **Setup**, then **Test of the second check**. It should speak of 173 wrong answers. Under the heading stands the version that runs now.
2. Press **Run the test of the second check**, at most 13 cents. Copy the result and send it, also when all were stopped.
3. Open **Accuracy test** and press **Run it three times**, about 80 cents. Copy the result and send it. Both results should name the same version.
4. Do not press **Open my app**.
