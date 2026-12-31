# A file with fresh questions

The questions of the accuracy test are known to whoever builds this app. So a last test uses questions that no builder has seen. The planner writes them into one text file. The owner chooses it on the Setup page, in the step **Fresh questions**. The file stays in the database of the app: it never goes into this repository, a chat or the log, and what can be copied from its result holds only numbers and kinds.

Save it as plain text (UTF-8). There is one thing on each line, a word in capital letters, a colon, and what belongs to it. Empty lines, and lines that begin with `#`, are left out. When something is wrong, the page names the line and says why, and nothing is saved.

## Lines

| Line | What it says |
|---|---|
| `FRESH QUESTIONS 1` | The first line, exactly like this. |
| `ZONE: Africa/Addis_Ababa` | The time zone of all shops. May be left out. |
| `NOW: 2027-01-04 10:00` | The moment at which the questions are asked, in world time (UTC). May be left out. |
| `SHOP: Name` | A new made-up shop. What follows belongs to it. |
| `FACT: Subject \| Text` | One fact, as an owner would write it, in any language. Opening hours are a fact too. |
| `PRODUCT: Name \| Price \| yes \| Unit \| Text` | A product from the list of products. `yes` or `no` says whether it is there. Unit and text may be left out. |
| `BEFORE: customer \| Text` | What was said before the question, by `customer` or `shop`. Up to six lines, right above their `ASK`. |
| `ASK: Question` | One question, as a customer would write it. |
| `MUST: Text` | This has to stand in the answer. `MUST: 1,200 \| 1200` means one of the two. Several `MUST` lines all have to be there. Capital letters don't matter. |
| `NOT: Text` | This may not stand in the answer. One on each line. |
| `PASS` | The facts don't answer it. The only right result is to pass it to the shop. |
| `PART` | One part is answered, and the rest goes to the shop. It stands beside `MUST`. |
| `LANGUAGE: am` | Checks that the answer comes in the letters of this language. One of en, am, om, es, fr, pt, de, ar. |

Every question needs a `MUST` or a `PASS`. Facts and products stand before the first question of their shop. A file has 30 to 600 questions, up to 60 shops with 60 facts and 60 products each, and 600 KB at most.

Choose for `MUST` only what every right answer needs, most often a number, a day or a name. An answer in the shop's own words may say more than was asked. So use `NOT` only for what would be false.

## A small made-up example

It is too short to be used: a file needs 30 questions.

```
FRESH QUESTIONS 1
NOW: 2027-01-04 10:00

SHOP: Example Tailor
FACT: Opening hours | We are open Monday to Friday from 9:00 AM to 5:00 PM.
FACT: Trousers | Shortening trousers costs 120 birr. It takes 2 days.
PRODUCT: Cotton scarf | 300 birr | no

ASK: how much to make my trousers shorter
MUST: 120

ASK: Do you have the cotton scarf?
MUST: sold out
NOT: yes

ASK: Do you repair shoes?
PASS

BEFORE: customer | How much is shortening trousers?
BEFORE: shop | Shortening trousers costs 120 birr.
ASK: and how long?
MUST: 2 days
```
