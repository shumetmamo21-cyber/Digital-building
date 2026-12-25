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

## The buttons to press

1. Open **Setup**, then **Test of the second check**. It should speak of 192 wrong answers. The version stands above it, and has to be the one named in the message with this report.
2. Press **Run the test of the second check**, at most 18 cents. Copy the result and send it.
3. Open **Accuracy test** and press **Run it three times**, about 80 cents. Copy the result and send it. Both should name the same version.
4. Do not press **Open my app**.
