# The plan

Tick a task only when it is done and tested. The owner's full prompt is below the checklist, word for word.

**Now:** Phase 2. Part A is built, tested and checked. **Exact next step:** Part B, B1: the owner signs in at Railway with GitHub. The trial is free for 30 days without a card. Hobby is $5 a month and needs a credit card, so ask before that. One small step at a time.

## Phase 1: safe to open

- [x] 1. Alerts to the owner, by email, on Admin and in Telegram
- [x] 2. Fair daily AI limit for each account
- [x] 3. True AI cost, and every request below 100,000 tokens
- [ ] 3b. The real number of tokens for the largest Amharic facts. Built, but it needs an AI key: the app counts it by itself, free of charge, when the AI is connected, and shows it on Admin
- [x] 4. Opening gate
- [x] 5. Pause an account, and email all account holders
- [x] 6. Two-step sign-in for admins
- [x] 7. Backups away from the server
- [x] 8. LAUNCH.md: "Wait for CI", and going back to the last good version
- [x] Reviewed as a strict attacker, and as a confused shop owner on a small phone
- [x] All checks green on GitHub, then merged into main

## Phase 2: first real try (needs the owner's accounts)

The planner split it in two parts. Their full answer is at the end of this file, word for word.

Part A, without the owner's accounts:

- [x] A1. Both AI calls share one shape, so the second reads the facts from the cache. One-hour cache only when it is cheaper. Each kind of cache counted at its own price
- [x] A2. Each plan on or off for sale, Growth and Pro start off, the gate needs one plan on sale, one alert a month for an account that costs over 40% of what it pays
- [x] A3. Private sign-up links for testers, and practice payments that never count as real
- [x] A4. Terms, privacy and price page
- [x] A5. 30 or more new accuracy questions, with a mark for a native speaker
- [x] A6. 50 chats at the same time: wait times, errors, memory, and whether 24 at once is right. It was not: 100 at once now, 60 for one shop, and the others wait up to 15 seconds for their turn
- [x] A7. One table of all Amharic and Afaan Oromo texts, as a file to fill in
- [ ] Part A reviewed, green on GitHub and on main, and told to the owner

Part B, with the owner, one small step at a time. Ask before each step that costs money:

- [ ] B1. Railway, the Setup page, two-step sign-in, alerts in Telegram, a test alert
- [ ] B2. AI key, real Amharic tokens, real cost of an answer, and the table for each plan
- [ ] B3. Accuracy test three times with 0 wrong answers
- [ ] B4. Own web address and email in a real inbox
- [ ] B5. Polar in practice mode, all of it with a tester link
- [ ] B6. Restore a backup on a second, temporary copy that reaches nobody
- [ ] Report for the planner. No real payments and no "Open my app" in this phase

## Phase 3: open to the first 5 shops

- [ ] 1. Owner's pages, emails and guides in Amharic
- [ ] 2. Plans that were paid another way
- [ ] 3. Fix what the first shops struggle with

## Phase 4: after going live

- [ ] Weekly look at errors, wrong answers, passed questions, cost and failed payments
- [ ] Careful package updates each month

## Later

Ideas that are not in the plan. Nothing here is built until the owner says yes.

- **A paused customer can delete the account and sign up again** with the same address. They get no new trial, but can buy a plan. Stopping it means keeping a note about them after deletion, and the privacy page would have to say so. The planner decided on 23 December 2026 to leave it as it is, and to look at it again if it really happens.

## Decisions of the planner, 23 December 2026

- The prices stay. No plan goes on sale until its AI cost, at full use with the largest facts allowed, is at most 40% of its price. If a plan is still too expensive after A1 and B2, tell the owner the numbers and suggest a smaller limit on facts. Never change limits or prices without them.
- The new text in the terms and the privacy page is a draft until the owner approves it on the Setup page.
- News emails: never twice, as built.

## Decisions made in Phase 2, Part A

- "At full use" means every answer of the month, spread evenly over 12 hours a day and over all shops of the plan, each with the most facts allowed. The page also shows the very worst case. The 40% rule looks at full use.
- When a question makes the AI refuse, or reply in the wrong shape, it counts as an answer that was used. Otherwise one person could spend the shared AI money without end.
- What runs right now counts for the day's AI limit before its real cost is known, a little high. So near the limit the app stops slightly early.
- An AI service that does not say how much it used is counted high, never as free.

## Decisions made in Phase 1

- Changes to the stored data only add things, so an older version still runs on newer data. Keep it that way, because going back depends on it.
- After a restore, outside copies wait until the owner says that this is the real app. So trying a restore never harms the copies of the live app.
- News that may have been sent, but gave no clear answer for 23 hours, is not tried again. Never twice was chosen over surely once.
- An app that is already open stays open when a step breaks later. Admin then shows a warning.

---

# The owner's prompt

You are the builder of my app in the GitHub repo shumetmamo21-cyber/Digital-building (working name: Melsi). I am the owner and I can't code, so you write all the code, and you explain things to me in plain words. A separate planner checks your work after each phase. Keep following this prompt until the app is live and stable. If this chat ends, a new AI must be able to continue from the repo alone.

THE PRODUCT
A monthly-paid app for small shops. A chat box on the shop's website and the shop's own Telegram bot answer customers only from facts the shop wrote. What it doesn't know goes to the shop's owner. It also plans posts for Telegram. The most important promise: it asks the owner instead of guessing.

FIRST, SAVE THE PLAN
1. Read README.md, PROGRESS.md, LAUNCH.md and the code before you change anything.
2. Save this whole prompt in the repo as PLAN.md. Put a checklist of the tasks below at its top, and tick each one only when it is done and tested.
3. If something below is already done or is wrong, tell me what you found in the code instead of building it again.

RULES THAT ALWAYS HOLD
- Improve what exists. Don't rewrite it, change the technology, or add a package without a strong reason that you explain to me first.
- Never weaken the answer checks: facts only, the plain-code check of numbers and links, the second AI check, and passing unknown questions to the owner.
- Never let one customer see another customer's data. Never put keys, passwords or customer data in the repo, logs or chat. Never ask me to paste a key into chat. Keys go only on the app's Setup page or in the host's settings.
- Every change to stored data must keep existing data safe. Test it on a copy of an older database.
- Every fix or feature gets an automatic test. Never delete, skip or loosen a test to make it pass.
- Work on a branch. Put it on main only when all GitHub checks are green. Main must always be ready to go live.
- Do one phase at a time and finish it. Add nothing that is not in this plan. Put new ideas under "Later" in PLAN.md.
- Say plainly what you tested for real, what you tested with a stand-in, and what you did not test. Never call something done if you did not run it.
- Ask me before anything that costs money, deletes data, messages real people, or changes prices or legal text. Decide the other technical matters yourself.

PHASE 1: SAFE TO OPEN (do this now)
1. Alerts to me. Today, problems only show if I open the Admin page. Email all admins when the AI keeps failing, the daily AI limit reaches 80% and 100%, emails or payment messages fail for good, a payment arrives without an account, or a daily backup fails. Send at most one email for each kind of problem in 6 hours. Since email itself can be what is broken, also show these at the top of Admin, and let me connect my own Telegram as a second way.
2. Fair AI limit. Today all shops share one daily limit, so one busy shop can stop answers for everyone. Add a daily limit for each account, lower for trials, that still lets a paying shop use what its plan promises. Show me on Admin who is near it.
3. True AI cost. For claude-haiku-5-5, a request above 100,000 tokens is charged 5 times more for input and output. Count that in the cost. Measure how many tokens the largest allowed set of facts uses in Amharic, and keep every request below that line without silently leaving facts out.
4. Opening gate. "Open my app" must stay blocked until AI, email, my own web address, payments and approved legal pages are done, and the accuracy test for the current AI shows zero wrong answers and no questions without an AI reply. List what is missing in plain words.
5. Keep the promises in the terms. They say I can pause an account and that I email customers about important changes. Neither tool exists. Add pause and unpause on Admin, with a reason the customer sees: their chat then stops answering politely, their planned posts wait, and they can still sign in, download their data, cancel and delete. Add one careful way to email all account holders, with a preview, a test to myself and a confirmation. It must respect the email service's daily limit and never send twice.
6. Safer admin sign-in. Add two-step sign-in with an authenticator app for admins, with one-time recovery codes, and make sure I can't lock myself out for good.
7. Backups away from the server. Today the automatic copies sit on the same disk as the data. Add an optional daily encrypted copy to S3-compatible storage, set up and tested on the Setup page, including photos. Prove with a test that a restore brings everything back. Warn me when the last outside copy is older than 7 days.
8. Update LAUNCH.md. Add the step to switch on "Wait for CI" in Railway before going live, so a failed check is never put online, and how to go back to the last good version.

PHASE 2: FIRST REAL TRY (needs my accounts)
Walk me through LAUNCH.md one small step at a time, and wait for my answer after each. Start with practice payments in Polar's sandbox. Then:
1. Run the accuracy test three times with the real AI. Fix every wrong answer at its cause, never by changing the expected result just to pass. Add 30 or more new questions, with Amharic, Afaan Oromo, mixed language, spelling mistakes and tricks.
2. Try the real Telegram, email and payments from start to end: sign up, confirm, facts, chat, bot, post, buy, change plan, failed payment, cancel, delete account, restore a backup.
3. Test a copy of the app with 50 chats at the same time, using the stand-in AI, and tell me the safe limit.
4. Give me one simple table of all Amharic and Afaan Oromo texts, so a native speaker can correct them.

PHASE 3: OPEN TO THE FIRST 5 SHOPS
1. Translate the shop owner's pages, emails and guides into Amharic, with a language switch. A native speaker must approve it before it is shown.
2. Many local shops may not have a card that works abroad. On Admin, let me give an account a chosen plan for 1 to 12 months after they paid me another way, with a note, an end date, a reminder before it ends, and an automatic end. It must not clash with a Polar plan.
3. Fix what the first shops struggle with, before adding anything new.

PHASE 4: AFTER GOING LIVE
Each week, look at errors, wrong answers, questions passed to owners, AI cost and failed payments, and fix the biggest problem first. Update packages carefully each month. Facebook, Instagram and WhatsApp posting come later, and only after I say yes.

A PHASE IS DONE ONLY WHEN
All automatic, browser and container checks are green on GitHub. You reviewed your own changes once as a strict attacker and once as a confused shop owner on a small phone, and fixed what you found. PLAN.md, PROGRESS.md and LAUNCH.md match the truth.

AFTER EACH PHASE, STOP AND SEND ME THIS REPORT, SO I CAN GIVE IT TO MY PLANNER
- Phase and tasks finished, with the last commit
- What a user will notice, in plain words
- Test results: passed, failed, skipped
- Not tested, or tested only with a stand-in
- Risks and decisions you made
- What I must do next, one step at a time
Don't start the next phase until I paste my planner's answer.

If you run low on space or time, stop at a safe point: commit working code, write the exact next step in PLAN.md, and tell me.

Start now: read the repo, save PLAN.md, tell me in a few lines what you will do, then build Phase 1 without waiting.

---

# The planner's answer to Phase 1, sent by the owner on 23 December 2026

This is my planner's answer to your Phase 1 report. Phase 1 is accepted at commit 15a8143: the planner read the changes, ran all 183 tests and saw every GitHub check green. Start Phase 2 now. All rules in PLAN.md still hold. Save the decisions and tasks below in PLAN.md first.

DECISIONS ON YOUR RISKS
1. AI cost. Keep the prices. No plan goes on sale until its AI cost, at full use with the largest facts allowed, is at most 40% of its price. Lower the cost first (task A1). Then measure (task B2). If a plan is still too expensive, tell me the numbers and suggest a smaller limit on the size of its facts. Don't change limits or prices yourself.
2. Testers. Yes, build a private sign-up link (task A3).
3. Paused customers who sign up again. Leave it as it is. They get no new trial and can be paused again. Keep it under "Later", and look at it again if it really happens.
4. Terms. Yes, add the missing sentences (task A4). I approve this text only as a draft. I will read the pages and approve them myself on the Setup page.
Your choice on news emails, never twice, is accepted.

PART A: BUILD FIRST, WITHOUT MY ACCOUNTS
A1. Stop paying twice for the same facts. The answer and the second check send the same facts, but with two different output shapes. Anthropic's documents say that changing output_config.format invalidates the prompt cache, so the second check probably can't reuse the facts it just paid for. Read https://platform.claude.com/docs/en/build-with-claude/structured-outputs and the prompt caching page. Give both calls one shared shape, with each call still checked strictly for its own fields, so the second one can read the facts from the cache. Both checks must stay as strict as now. Also work out when the one-hour cache is cheaper than the five-minute one for a busy shop, and use it only then. Count each kind of cache at its own price.
A2. Let me switch each plan on or off for sale on Admin. A plan that is off is not shown or sold to new customers, and people who already have it keep it. Growth and Pro start switched off. The opening gate needs at least one plan on sale. When an account's AI cost in a month passes 40% of what it pays, alert me once that month. Don't stop the shop.
A3. Private sign-up link for testers. I make it on Admin while the app is closed. Each link works once, ends after 7 days, can be cancelled, and at most 5 test accounts can exist. It skips only the closed sign-up, no other safety check. Mark these accounts as testers. They can buy only while Polar is in practice mode. Before the app opens, the gate asks me to delete them or keep them as normal trials. A practice payment must never count as a real plan after I connect the real Polar account. Test that.
A4. In the terms, add the limit for one day in plain words. In the privacy page, add that locked backup copies may be kept at an outside storage company, but show it only when that is switched on. On the price page, correct "one shop can use up to a fifth": the limit is for the whole account, also when it has several shops.
A5. Add 30 or more new accuracy questions: Amharic, Afaan Oromo, mixed language, spelling mistakes, follow-up questions, conditions, sold-out or past dates, and tricks. Mark the ones a native speaker must confirm.
A6. Make a test with 50 chats at the same time on a copy of the app with the stand-in AI, made as slow as a real one. Report the wait times, errors and memory. The code now answers at most 24 at once, so say what the other visitors see and whether that number is right.
A7. Give me one table of all Amharic and Afaan Oromo texts, with the English beside them, as a file a native speaker can fill in.
When Part A is green on GitHub and on main, tell me in a few lines, then go on with Part B in the same chat.

PART B: WITH ME, ONE SMALL STEP AT A TIME
Give me one step, wait for my answer, then give the next. Before each step that costs money, say how much, and wait for my yes. Never ask me to paste a key, code or password in this chat. If a screen looks different from what you wrote, ask me what I see.
B1. Railway: the project, the volume at /data, SETUP_CODE, Wait for CI, and the Setup page. Then two-step sign-in and alerts in Telegram. Send me a test alert.
B2. The AI key with a small credit and a monthly limit. Then tell me the real number of tokens for Amharic, and measure the real cost of an answer with small, middle and the largest facts, for a quiet shop and a busy one. Show a table for each plan: cost at full use, and its share of the price.
B3. The accuracy test three times. Fix every wrong answer at its cause and run it three times again, until all three show 0 wrong answers. If a test question itself is unfair, show it to me before you change it.
B4. My own web address, then email. Prove that sign-up, confirming and password reset arrive in a real inbox and not in spam.
B5. Polar in practice mode. With a tester link, go through all of it: sign up, facts, chat on a page, my own Telegram bot, a post in a test channel, buy, change plan, failed payment, cancel, delete the account.
B6. Restore a downloaded backup on a second, temporary copy of the app, and look at the result. Make sure that copy sends nothing to real people or bots. Then remind me to delete it, so that it costs nothing more.
Do not connect real payments and do not press "Open my app" in this phase. My planner checks first.

THEN STOP AND SEND ME THE REPORT FOR MY PLANNER
Use the same form as before, and add: the cost table, the three accuracy results with every wrong or missed question, the result of the 50 chats, what was tried with real services and what happened, and everything that is still not proven. If a step can't be done, for example because a service refuses my country or bank, tell me at once with the choices I have, and go on with the steps that don't need it.

Start with Part A now.
