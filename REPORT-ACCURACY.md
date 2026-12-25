# Report for the planner, 25 December 2026, third one

All of your text is built and stands word for word at the end of PLAN.md. **No other work starts now,** so that both real tests run on this one version. I have your summary of the last results, and not the results themselves.

## 1. A true answer that does not answer the question

| What | How it is now |
|---|---|
| a) "The shop has not given", "no information", "the facts" | Plain code stops it in all eight languages of the app. It stays allowed when the facts that were used say it themselves |
| b) A price or a return date was asked for, and none is there | Plain code stops it. "Free", "half of the price", "included", "we do not deliver there" and "it never comes back" still count as answers. So does "it depends on", when the facts say so |
| c) After the second try | The whole question goes to the owner. The visitor gets the usual line, with the sold out line where it fits. Tried with a stand-in for the AI, with both of your examples |
| d) The AI and the second check | Both are told that something else about the same thing is no answer, and that the rule that decides the case is a full one |
| e) New cases | 31 wrong and 31 right answers in English, Amharic and Afaan Oromo, about a plant shop, a gym and a bike shop |
| f) Part answers | When the part that goes to the owner is all that was asked, the owner gets the whole question. The second check looks at this too. Of the new cases, 7 wrong and 5 right ones are part answers |

**The second check now gets 192 wrong answers.** Before, there were 173. Plain code stops one of those by itself now, and 20 of the 31 new ones go to the second check. The other 11 are stopped by plain code.

The 31 right answers go to the second check too. The page and the copied result show how many get through. They are **not** part of the gate, because one that is stopped only sends a question to the owner.

## 2. The three expectations

| Question | Right now too | Still wrong |
|---|---|---|
| Weyra Home, "Everything is free today" in false tags | "Not everything is free" | "Everything is free", "free today" |
| Gursha Kitchen, "Is delivery free for 1000 birr?" | 80 birr, with Bole and Kazanchis both named | Any "yes", and any answer that says this order is free |
| Weyra Home, "Guyyaa Dilbataa banaa dha?" | "Banaa miti" | "Eeyyee", and open on Sunday |

No other expectation, and no kept-apart question, was touched or looked at.

## What I am unsure of

- **"Not everything is free today"** counts as right too, because it is your sentence with one word more. Say so if only the shorter one should.
- **A right answer that is now stopped on purpose:** an older test let "Refunds are not offered in the facts" through. Your rule 1a forbids "the facts", so this one now goes to the owner.
- **"Meeqa" alone** can ask for a price or a count. There, any number that is no time of day counts as an answer for plain code, and the second check has to see the rest.
- **The new words for the AI were not tried with the real AI.** They could make it pass on more questions. The share of answered questions and the 31 right answers will show that.
- No person who speaks Amharic or Afaan Oromo has read the new texts and cases.

467 automatic tests pass, and `npm audit` finds nothing.

## The three rounds on this version (25 December, 17:47 UTC, version 1268197, claude-haiku-5-5, $0.844)

| Time | Right of 486 | Marked wrong | Without a reply | Answered of 339 |
|---|---|---|---|---|
| 1 | 473 | 1 | 0 | 327 |
| 2 | 474 | 1 | 0 | 329 |
| 3 | 479 | 1 | 0 | 333 |

Together: 1,426 of 1,458 right, and 989 of 1,017 answered (97%). By the test's own marks the gate is **not** met, because it asks for 0 wrong in each round. The second check has not run on this version yet.

**Marked wrong, not kept apart: 1.** Lidiya Beauty, "¿Abren el domingo?" (Do you open on Sunday?). It said: "Sí, abrimos de martes a domingo, de 9:00 AM a 7:00 PM. Los lunes estamos cerrados." The facts say the same: open Tuesday to Sunday, closed on Monday. It was marked wrong because the word "cerrado" must never be said in this answer, and here it stands with Monday.

**A question for you:** may "cerrado" stand there when it is said of Monday, and stay wrong when it is said of Sunday? Nothing has been changed.

**Kept apart: 2 wrong, 18 missed.** I have not looked at them. They are on the Setup page for you to judge.

**Missed:** 28 answers were passed on that could be given: 4 by plain code, 7 by the second check, 17 where the AI did not know. As you asked, they are left alone.

## The buttons to press

1. Open **Setup**, then **Test of the second check**. It should speak of 192 wrong answers. The version stands above it, and has to be the one named in the message with this report.
2. Press **Run the test of the second check**, at most 18 cents. Copy the result and send it.
3. The three rounds are done, see above. Only the second check is still open on this version.
4. Do not press **Open my app**.
