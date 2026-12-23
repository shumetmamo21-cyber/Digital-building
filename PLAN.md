# The plan

Tick a task only when it is done and tested. The owner's full prompt is below the checklist, word for word.

**Now:** Phase 1 is done, except 3b, which needs the owner's AI key. **Exact next step:** wait until the owner pastes the planner's answer to the Phase 1 report. Then start Phase 2, one small step at a time.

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

- [ ] 1. Accuracy test three times with the real AI, and 30 or more new questions
- [ ] 2. Real Telegram, email and payments from start to end
- [ ] 3. 50 chats at the same time, and the safe limit
- [ ] 4. A table of all Amharic and Afaan Oromo texts

## Phase 3: open to the first 5 shops

- [ ] 1. Owner's pages, emails and guides in Amharic
- [ ] 2. Plans that were paid another way
- [ ] 3. Fix what the first shops struggle with

## Phase 4: after going live

- [ ] Weekly look at errors, wrong answers, passed questions, cost and failed payments
- [ ] Careful package updates each month

## Later

Ideas that are not in the plan. Nothing here is built until the owner says yes.

- **Try sign-up while the app is closed.** The opening gate wants real payments, but Phase 2 starts with practice payments and must try the sign-up from start to end. A private sign-up link for testers would solve it. The planner should decide this before Phase 2.
- **A paused customer can delete the account and sign up again** with the same address. They get no new trial, but can buy a plan. Stopping it means keeping a note about them after deletion, and the privacy page would have to say so.
- **What the largest shops may cost.** By our worst estimate, a shop with the most facts allowed, all in Amharic, that uses every answer, can cost more in AI than it pays: about $150 on Pro ($99), and about $40 on Growth ($39). Measure it with the real AI, then decide on limits or prices.
- The terms and the privacy page don't mention the limit for one day, or outside copies by name.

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
