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

## Test results

- Automatic tests: 151 of 151 pass.
- Browser checks: 27 of 27 pass on GitHub: nine journeys, each in Chrome at desktop size, Chrome at phone size, and Safari's engine at phone size. They check that each page fits the screen and can be used with a screen reader.
- The container builds, starts, is set up and restarts on GitHub.
- Three strict reviews since the first version found 23, then 28, then 10 problems. All are fixed, with a test wherever one was possible.
- The pictures of each screen were looked through. The newest ones are on the `pictures` branch.

No app is free of all errors. These checks make them rare, and the parts below still need a real try.

## Not tested yet

- **Real AI answers.** There was no AI key, so a simple stand-in took its place. The accuracy test has 55 questions, and 19 of them must be passed on instead of answered. It is one press on the Setup page.
- **Real Telegram, Polar, Resend and Railway accounts.** Copies of these services were used, built from their own documents.
- **Amharic and Afaan Oromo wording.** A native speaker has to read it.
- **Many customers at once.** No load test on a real server was done.
- **The name.** No trademark check was done.

## Not in this version

- Automatic posting to Facebook, Instagram, LinkedIn, TikTok, X and WhatsApp. Each needs approval from the network, a fee, or has no official way.
- The owner's pages are in English only.
- More than one server at a time, team members on one account, and yearly plans.
- Photos in the data download and in the backup.

## Next

1. The launch steps in [LAUNCH.md](LAUNCH.md).
2. Run the accuracy test with the real AI, and fix what it finds.
3. After the first shops: the owner's pages in Amharic.
