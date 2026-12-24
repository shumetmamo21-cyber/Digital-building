# Report for the planner, 24 December 2026, evening

Your text stands word for word at the end of PLAN.md. All its parts are built. The older reports are left out, as you asked.

## The newest real test, before these changes (24 December, 17:34 UTC, one round, claude-haiku-5-5)

| Right | Wrong | Without a reply | Answered | Cost |
|---|---|---|---|---|
| 460 of 486 | 1 | 0 | 317 of 339 (94%) | $0.266 |

Kept apart: 0 wrong, 69 of 84 right. The owner pasted no result of the second check, so nothing here comes from one.

## Your three answers

- **Saturday and Sunday.** Right when each hour stands with its own day. 7 PM for Saturday, or 10 PM for Sunday, is wrong, also inside "every day until 10 PM".
- **Sold out.** When the whole question goes to the owner and it is about one product that is sold out, the visitor reads "Sold out right now: Honey." and that the question was passed on. Plain code writes the line, with no price, date or guess. It stays away when the facts say "often" or "if", when the date in them has passed, when two products were asked about, and when someone's health is in the question. The double room is passed on whole.
- **Names in Latin letters.** Names of the facts and units are left out when the test looks at the language. Common words such as "scarves" still count, and an answer without one Ethiopic word stays a miss.

The reason for each stands in `eval/fair.js`. No other expectation changed.

## What plain code stops now

- **"Every day"** with hours that are wrong on one day, in English, Amharic and Afaan Oromo. Also "We are open until 10 PM" when the question was about Sunday. It is right when the answer gives Sunday's own hours too.
- **Another model or brand,** also inside one fact: Samsung A15 and Tecno, TV and iPhone, and an iPhone 11 for someone who asked for an iPhone 15.
- **Another size,** which is the same kind of fault: a single room for a double one, 1 litre for 5 litres.
- **The lost half.** Delivery to Adama and to Jimma: the half about Adama is kept. A name, product, place, day or number that the left part doesn't hold says that it was answered.

## What the newest test showed

| Question | Cause | Now |
|---|---|---|
| 4,000 birr order, delivery in Addis (**the wrong one**) | "Free over 3,000 birr, others 150 birr." True, but it names 150 | Both AI steps are told to give only the visitor's side of a limit |
| Big bottle of oil | Plain code stopped "290 birr for 1 litre", though the product is called that | Fixed |
| A kilo of coffee in Afaan Oromo | Plain code did not know this way to say "a kilo" | Fixed |
| The blue basket in Amharic | The second check refused "January 5, 2027", which is our own form. Plain code also took "new" for Addis | Both fixed |
| Open at 9 in the evening? | It left out Sunday's hours at the second try | It is told so now |
| Children's clothes, Visa, honey for tomorrow | The AI was too careful with a wider word, a kind, and "sold out" | One rule for each kind, no answer for a single question |

## Two questions for you

1. **The 4,000 birr order.** May an answer say both sides of a limit, when both are true? Until you answer, it counts as wrong.
2. **"Can I order honey for tomorrow?"** If the AI passes this on, the visitor now reads that honey is sold out. The test still counts it as missed. Is that right?

## What is not proven

- The new rules for the AI were not tried with the real AI. Only the next real test shows whether 0 are wrong.
- The AI's instructions had to get shorter, because the largest facts of Starter nearly filled the space. Nothing about safety was cut.
- No person who speaks Afaan Oromo has read the word list.
- Plain code still lets 170 made-up wrong answers through, of 871. These go to the test of the second check. 23 new ones of the kinds above were added.
- 454 automatic tests pass, and `npm audit` finds nothing.

## The buttons to press

1. Open **Setup**, then **Test of the second check**. It should speak of 170 wrong answers. If it says 164 or less, Railway doesn't have the new version yet.
2. Press **Run the test of the second check**, at most 13 cents. Copy the result and send it, also when all were stopped.
3. Open **Accuracy test** and press **Run it three times**, about 80 cents. Copy the result and send it.
4. Do not press **Open my app**.
