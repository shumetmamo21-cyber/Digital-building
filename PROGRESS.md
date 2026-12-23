# Progress

Last updated: 23 December 2026

## Works, and is tested automatically

- **Chat box:** one line on any website, or a link of its own. Eight languages for buttons and set lines. Works on phone and desktop, by keyboard, and on sites with strict security rules.
- **Telegram bot (new):** a shop's own bot answers customers with the same checks. Questions it can't answer go to the owner's Telegram, and a reply there reaches the customer.
- **Answers:** only from the shop's facts, with a plain-code check and a second AI check. Unknown questions go to the owner, whose reply reaches the visitor and can become a fact.
- **Easy facts (new):** seven quick questions, or facts found by AI in a pasted text or a page of the shop's own website. The owner checks them before they are saved.
- **Posts:** Telegram with text or photo at a planned time, honest status, reminders by email for other networks. **New:** three ideas from the shop's facts, posts written from a few words, and posts that repeat every week.
- **Poster (new):** a page to print, with a code that customers scan to open the chat.
- **Owner's pages:** a new menu at the bottom on phones. Sign-up, email confirmation, password reset, facts, questions, chats, try-out, weekly report, settings, data download, account deletion.
- **Setup page (new):** you connect the AI, email, payments and web address in the browser. Each step tries what you paste before it is saved.
- **Backup and restore (new):** one downloaded file brings the whole app back on a new server, except photos in posts.
- **Payments:** three monthly plans, change, cancel, failed payment, late or forged payment messages. You can also give a shop a free plan.
- **Safety:** customers can't see each other's data, limits for each visitor and shop, a daily AI cost limit, tricked or wrong AI answers are stopped.

## New in Phase 1 (safe to open)

- **Alerts:** the app emails all admins when something breaks, at most once in 6 hours for each kind of problem. It also shows them at the top of Admin, and in the owner's own Telegram if connected.
- **Fair AI limit:** each account has its own limit for one day: 30 answers in the trial, 200 on Starter, 800 on Growth, 3,000 on Pro. Trials together get 40% of the day's money at most. The last 30% is kept for shops that asked little that day.
- **True AI cost:** the five times higher price above 100,000 tokens is counted. Facts that would go over that line are refused when they are saved, with the reason. Nothing is left out silently.
- **Opening gate:** "Open my app" stays closed until every setup step is done and the accuracy test is clean, and lists what is missing.
- **Pause and news:** pause an account with a reason, and one careful way to email all account holders.
- **Two-step sign-in** for admins, with recovery codes and a last way back through the server's settings.
- **Outside copies:** a locked daily copy to S3 storage, photos included. A new server can take everything back from it.

## Test results

- Automatic tests: 183 of 183 pass.
- Browser checks: 30 of 30 pass on GitHub: ten journeys, each in Chrome at desktop size, Chrome at phone size, and Safari's engine at phone size. They check that each page fits the screen and can be used with a screen reader.
- The container builds, starts, is set up and restarts on GitHub.
- Four strict reviews since the first version found 23, then 28, then 10, then 20 problems. All are fixed except one, which stands under "Later" in PLAN.md.
- The data of the older version was opened with this one, and nothing was lost. The older version was also started once by hand on the newer data, and it ran.
- A restore from an outside copy brought back every account, shop, fact, post and photo on an empty server. The storage was a stand-in that checks each signature.
- The pictures of each screen were looked through. The newest ones are on the `pictures` branch.

No app is free of all errors. These checks make them rare, and the parts below still need a real try.

## Not tested yet

- **Real AI answers.** There was no AI key, so a simple stand-in took its place. The accuracy test has 55 questions, and 19 of them must be passed on instead of answered. It is one press on the Setup page.
- **How many tokens Amharic really takes.** There is no way to count them without an AI key. The app measures it by itself when you connect the AI, and shows it on Admin.
- **A real outside storage and a real authenticator app.** The codes match the official test numbers.
- **Real Telegram, Polar, Resend and Railway accounts.** Copies of these services were used, built from their own documents.
- **Amharic and Afaan Oromo wording.** A native speaker has to read it.
- **Many customers at once.** No load test on a real server was done.
- **The name.** No trademark check was done.

## Not in this version

- Automatic posting to Facebook, Instagram, LinkedIn, TikTok, X and WhatsApp. Each needs approval from the network, a fee, or has no official way.
- The owner's pages are in English only.
- More than one server at a time, team members on one account, and yearly plans.
- Photos in the data download and in the backup file you download. The outside copy has them.

## Next

See the checklist in [PLAN.md](PLAN.md). Phase 2 starts when the owner has brought the planner's answer.
