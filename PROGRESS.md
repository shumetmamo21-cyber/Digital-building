# Progress

Last updated: 22 December 2026

## Works, and is tested automatically

- **Chat box:** one line on any website, or a link of its own. Eight languages for buttons and set lines. Works on phone and desktop, by keyboard, and on sites with strict security rules.
- **Answers:** only from the shop's facts, with a plain-code check and a second AI check. Unknown questions go to the owner, whose reply reaches the visitor and can become a fact.
- **Owner's pages:** sign-up, email confirmation, password reset, facts, questions, chats, try-out, weekly report, settings, data download, account deletion.
- **Safety:** customers can't see each other's data, limits for each visitor and shop, a daily AI cost limit, tricked or wrong AI answers are stopped.
- **Payments:** three monthly plans, change, cancel, failed payment, late or forged payment messages.
- **Posts:** Telegram with text or photo at a planned time, honest status, reminders by email for other networks.
- **Admin page:** what is still to connect, test buttons, the accuracy test, customers, income, AI cost, backup.
- **Website:** front page with a live demo, prices, six guides, draft terms and privacy.

## Test results

- Automatic tests: 82 of 82 pass.
- Browser checks: 21 of 21 pass on GitHub: seven journeys, each in Chrome at desktop size, Chrome at phone size, and Safari's engine at phone size. They click through sign-up, facts, the chat, a post and a reply, and check that each page fits the screen and can be used with a screen reader.
- The container builds, starts and answers on GitHub.
- A strict second review found 23 problems. All are fixed, and each fix has a test where one was possible.

## Not tested yet

- **Real AI answers.** There was no AI key, so a simple stand-in took its place. The accuracy test has 55 questions, and 19 of them must be passed on instead of answered. It is ready on the Admin page.
- **Real Telegram, Polar and Resend accounts.** Copies of these services were used, built from their own documents.
- **Amharic and Afaan Oromo wording.** A native speaker has to read it.
- **Many customers at once.** No load test on a real server was done.
- **The look, by eye.** The browser pictures are saved on GitHub under Actions, in the newest run, as "screenshots". Nobody has looked through them yet. Only a rough layout picture was checked.
- **The name.** No trademark check was done.

## Not in this version

- Automatic posting to Facebook, Instagram, LinkedIn, TikTok, X and WhatsApp. Each needs approval from the network, a fee, or has no official way.
- Reading facts from a website by itself. Owners type or paste them.
- The owner's pages are in English only.
- More than one server at a time, team members on one account, and yearly plans.
- Photos in the data download and in the backup.

## Next

1. The launch steps in [LAUNCH.md](LAUNCH.md).
2. Run the accuracy test with the real AI, and fix what it finds.
3. After the first shops: read facts from a website, and the owner's pages in Amharic.
