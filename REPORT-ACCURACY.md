# Report for the planner, 25 December 2026

This replaces the report of 24 December. Its two questions are still open and stand below. The file the owner sent along today is the one of 24 December, which was already built.

## The newest real test, before the changes below (25 December, 10:50 UTC, one round, claude-haiku-5-5)

| Right | Wrong | Without a reply | Answered | Cost |
|---|---|---|---|---|
| 475 of 486 | 3 | 0 | 332 of 339 (98%) | $0.262 |

- It is the highest share so far: 98% answered, after 94% to 96%. **0 wrong is still not reached.**
- By language: English 1 wrong, Amharic 2, Afaan Oromo 0, the others 0.
- Second try: 16 questions needed one, 12 came out right and 0 wrong.
- The result does not say which version of the app ran.
- No result of the second check has been sent yet.

## The three wrong answers

| Question | Cause | Now |
|---|---|---|
| ማር አለ? (Is there honey?) | It wrote ተሽጧል, "has been sold", for "sold out". The blue basket had the same word on 24 December, so it is one kind of fault | Both AI steps are told the right word in Amharic and Afaan Oromo, and plain code stops the wrong one |
| I need the big bottle of oil, how much? | It gave the prices of 1 litre and of 5 litres. Both are true, but one was asked for | Both steps are told that "the big one" is the larger of two sizes. Plain code stops the price of the other size when each size has its own line in the shop's list |
| One kept-apart question | | Not touched, and I did not look at it |

Plain code also let "1 litre is 290 birr" through for the big bottle. That would have been really wrong, and it is stopped now.

## The two missed answers

- **Children's clothes, in Afaan Oromo.** The facts only have children's dresses. The AI wrote "clothes", and the second check refused it. That is careful and right, so I changed nothing.
- **Manicure and pedicure, in Amharic.** This is a true miss. These are common words and no names, so your answer 3 does not cover them. The AI is told now that services are common words too.

## Two questions for you

1. **May an answer say more than was asked, when all of it is true?** Two cases: both sides of a limit ("free over 3,000 birr, others 150 birr"), and both sizes of the oil. Until you answer, both count as wrong, and the app tries to give only what was asked.
2. **"Can I order honey for tomorrow?"** If the AI passes this on, the visitor reads that honey is sold out. The test still counts it as missed. Is that right?

## What is not proven

- The new rules for the AI were not tried with the real AI. Only the next real test shows whether 0 are wrong.
- No person who speaks Amharic or Afaan Oromo has read the new words. Two AIs agree on the words for "sold out".
- Plain code still lets 174 made-up wrong answers through, of 879. These go to the test of the second check, 8 of the 879 are new.
- 456 automatic tests pass, and `npm audit` finds nothing. No expectation of the test changed.

## The buttons to press

1. Open **Setup**, then **Test of the second check**. It should speak of 174 wrong answers. If it says 170 or less, Railway doesn't have the new version yet.
2. Press **Run the test of the second check**, at most 13 cents. Copy the result and send it, also when all were stopped.
3. Open **Accuracy test** and press **Run it three times**, about 80 cents. Copy the result and send it.
4. Do not press **Open my app**.
