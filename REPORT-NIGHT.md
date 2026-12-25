# Report for the morning, 26 December 2026

**All five parts and Part A are done.** It stands on main, in the last commit of 25 December. Every merge had six green checks on GitHub. The live app is closed to customers, as before. I can't see it from here, so I don't know if this version is already online there.

## 1. Each part

| Part | State | What there is now |
|---|---|---|
| A. Accuracy | Done | See section 2 |
| B1. A page for shops without a website | Done | Products, prices, hours, place, phone and the chat on one page. The shop's old link opens it once the owner turns it on |
| B2. The owner's phone | Done | The app on the home screen, and free notifications with quiet hours. They never hold a customer's name, number or words |
| B3. Faster daily work | Done | Search and filters, "Undo" for one minute, table files, reports for 7, 30 and 90 days, one open reply at a time |
| B4. Front page, prices, trust | Done | The phone page went from about 9,000 to about 4,900 pixels, with real pictures of the app. The plans stand side by side. New pages: `/how` (how answers are checked) and `/safety` |
| B5. The last check | Done | See section 4 |

All new texts are in English, Amharic and Afaan Oromo.

## 2. What changed in Part A

- **Amharic in Latin letters:** the AI and the second check now get the meaning of about 260 words, with many ways to spell each.
- **Contact, place and opening hours:** plain code sees such questions. An answer without the number, the place or the hours is stopped.
- **The second check** first says what was asked, then looks if the answer fits it.
- **A shop's own rule can answer a question about a price,** such as "the price depends on the size, ask us".
- **Four expectations** were changed, only the ones your text names. With the earlier ones, that makes 14. No kept-apart question was looked at or changed.

**What the second check gets now:** 203 wrong answers (192 before) and 47 right ones. The right ones are not part of the gate. It costs about 20 US cents at most.

**The answers stayed frozen in Part B.** `node scripts/frozen.js` compares 30 files, src/ai and eval with commit `72a6805`, the end of Part A. It says: "nothing changed".

## 3. How it was tested

| How | What |
|---|---|
| For real | 528 automatic tests, Chrome and Safari on GitHub at 360, 390, 768 and 1440 pixels, light and dark, in three languages, and accessibility checks. A database from yesterday's version was opened with the new one, and the other way round |
| With a stand-in | The AI, Telegram, email, payments, storage for backups, and the service that carries notifications |
| Not tested | The new words with the real AI. Notifications and the home screen on a real phone. Table files in the real Excel. The new texts by somebody who speaks Amharic or Afaan Oromo. Large numbers of shops at once |

## 4. What the last check found

- **An attack** found 6 weak spots. No shop could see another shop's data. The worst two: an owner's sign-in could travel along with pictures that other computers on the way may keep, and a photo stayed public after its product was hidden.
- **Five made-up people** (a new owner, two customers, somebody with a screen reader, and the Admin) found 20 places where they got stuck.
- **A strict review of my fixes** found 8 more.
- **Old data, going back and backups:** no line was lost. Three smaller faults: a downloaded backup has no photos, and Admin now says so. Deleted words stayed readable inside the database file, and now they don't. Going back to a version from before last night deletes the logos and large pictures of shop pages, and LAUNCH.md now warns of it.

All of this is fixed and has its own tests, except the list in section 6.

**Two older tests were changed,** because they described the old behaviour. A product's photo is now public only while its page or its list for ordering is open. And a paused owner now reads that the page is closed because of the pause.

## 5. What needs you, one step at a time

1. **Press the test of the second check** on Admin. It costs about 20 cents at most.
2. If it passes, **press the accuracy test with three rounds.** The last one cost $0.84.
3. **Send me both results.** They need to show this version.
4. **Read `/how` and `/safety`** on your app. They are not legal texts, but they speak for you.
5. **Read PRIVACY-DRAFT.md.** It holds new sentences for the privacy page. The page itself is unchanged, and it should say this before you open the app.
6. **Try the notifications on your phone:** More, On your phone, Turn on for this phone, Send me a test.

After that, the setup goes on where we stopped: "Wait for CI" on Railway, then the two-step sign-in.

## 6. What I am unsure of, for the planner

These need the frozen files, so I left them out:

- **Danger in words the app doesn't know.** With "My baby drank bleach", "I cannot breathe", or a child who ate soap (in Amharic or Afaan Oromo), the chat does not say at once to call for help. **I suggest to do this first.**
- **Two facts that disagree in other words** are not always noticed, such as 150 birr in one and 200 birr in another for delivery.
- **A pasted price list** where one line says "birr" and the next doesn't loses that price. The owner sees the empty box before saving.

And three more:

- About 29 rare right answers from my own 1,300 cases still go to the owner instead of the customer. That is the safe side.
- The new words for the AI could change how much it answers. Only the three rounds can show that.
- A customer can ask for a day when the shop is closed. It stands under "Later" in PLAN.md.

I have stopped here, so that both tests run on one version.
