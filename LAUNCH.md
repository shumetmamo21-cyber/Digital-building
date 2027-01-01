# Your launch steps

Do these in order. Everything works from a phone browser, and you never touch code. Each account, payment and set of terms is yours to accept.

**Does the app run for you already?** Then you don't need steps 1 and 2. Begin with "What to do next" right below. Is this a new start? Then begin with step 1. Nothing costs money before you add credit for the AI or change to a paid Railway plan.

## What to do next, one small step at a time

Written on 1 January 2027. The page **Setup** always shows your one next step at the top, so you can also just follow that. Do one, stop, and come back later. Everything stays saved.

1. Wait until Railway has put the newest version online. Open your app and **Setup** (later it is called **Admin**).
2. Look at the top: **Your next step**. All results of older versions count for nothing now, because the code of the answers has changed. So it asks for the tests again.
3. In the step **Accuracy test**, press **Run it three times**. About $1.40, some minutes. Wait until it has ended before you go on.
4. In the step **Test of the second check**, press the button. At most about 36 cents.
5. In the step **Fresh questions**, choose the file that your planner wrote, then press the button. The price stands there first. With 100 questions it is about 30 to 40 cents.
6. On **Plans for sale**, press **Run the cost test**. About 15 cents.
7. In the step **Accuracy test**, open **All results, to copy**. Press **Copy all results**, and send that to your planner. Stop here until you have an answer. If one answer was wrong, don't open.
8. Read [PRIVACY-DRAFT.md](PRIVACY-DRAFT.md). The short list at the top has seven sentences. Say yes, no or what to change for each.
9. Go on with the steps that are left on the Setup page: email, web address, payments, terms and privacy.
10. Turn on **Two-step sign-in** and **Alerts in Telegram**. They stand under **Keep it safe** on the same page. The next step at the top doesn't ask for them, so do it now.
11. Press **Check everything**, then do the **Rehearsal**. It takes about ten minutes.
12. Only then the page offers **Open my app**. Read step 5 below before you press it.

The tests together cost about $2.20 to $2.40. They count in the most that the app may spend in one day, so leave that at $5 on this day.

## 1. Pick the name

- The working name is **Melsi**, from the Amharic word for "answer". Only a quick web search was done. Check that no company in your field uses it.
- You need your own web address before you open to customers, because email needs it. Many cost about $10 to $15 a year. You can start step 2 without one.

## 2. Put the app online (Railway)

1. Open railway.com and sign in with GitHub. A new account may get a trial: $5 of use for 30 days. After it, or without it, you have the **Free** plan: $5 of use each month, no card. If Railway cannot confirm your GitHub account, the app may not reach the AI, email or Telegram. Then only the paid plan helps. The Free plan holds 0.5 GB of memory and 0.5 GB of storage. That is enough for trying the app. ([Railway's page about it](https://docs.railway.com/pricing/free-plan))
2. Railway only lists the repos it may see. If **Digital-building** is missing, tap **Configure GitHub App**, give it access on GitHub, save, and tap **Refresh** in Railway.
3. Make a project from **Digital-building**. Look twice at the name, because Railway starts it straight away. The first start is only a try, and the app then asks for a volume.
4. Attach a **volume** to the service. Type `/data` as the mount path. This is where your data is kept.
5. Open **Variables** and add two:
   - `SETUP_CODE`, with a code you make up, 8 characters or more. Remember it for a minute.
   - `RAILWAY_DEPLOYMENT_DRAINING_SECONDS`, with the value `20`. It lets the app finish what it is doing before an update.
6. Open **Settings**. Under **Healthcheck**, type `/healthz`. Under **Networking**, press **Generate Domain**.
7. Press **Deploy** to apply the changes. Wait until it says the app is running, then open that address.

**The Free plan is enough to try the app, and not enough to open it.** There the app falls asleep after 5 to 10 quiet minutes, so planned posts and alerts come late, and your own web address can't be used. It is fine for the Setup page, the AI and the accuracy tests. Before the step **Web address**, and before you open, change to the **Hobby** plan: $5 a month, which includes $5 of use, and it needs a card. Then look in **Settings** that **Serverless** is off.

Keep it at **one** copy (one replica). The app is made for one server.

**Then switch on "Wait for CI", before you go on.** Every change to the app is first checked on GitHub. With this switch, Railway waits for those checks, and a change that fails is never put online.

1. In Railway, open your service, then **Settings**.
2. Find the part about the GitHub source, where the branch **main** stands.
3. Switch on **Wait for CI**. If it isn't there, Railway may first ask you to accept new permissions for GitHub.

## 3. Follow the Setup page

Your new app opens on its own setup page. Type your code, your email and a password. At the top stands your one next step, and only that step is open below. Each step tries what you paste at once, and says in plain words if something is wrong.

| Step | What you need |
|---|---|
| **Your name and details** | The app's name, your name or company, country, and an email address for customers |
| **AI** | A key from platform.claude.com, with a little credit on the account. Set a monthly limit there too. The most the app spends in one day is on the same step, and you can change it at any time. Below it stands the switch **Photo of a price list**. It is off. Leave it off until you have read what stands under "Try the photo" in step 4. |
| **Accuracy test** | Press **Run it three times**. It asks 486 questions about eight made-up shops each time, takes a few minutes, and costs about 45 cents each time, so about $1.40 for three. It shows each language apart, who wrote the wrong answers, where the misses came from, and how many answers needed a second try. The switch **Exact words** stands there too. Leave it on: then the AI only chooses the facts, and plain code or the shop's own sentence is the answer. **Don't open if any answer told the visitor something wrong,** or if it answered less than 90% of what the facts can answer. Tell me what it shows, and I can fix it. |
| **Test of the second check** | Press it once. It sends 173 made-up wrong answers that plain code can't stop to the two looks that your AI takes at each answer (the second check and the third look), such as a burger with the price of a coffee. The price stands beside the button, about 36 cents at most with both. **The app opens only when all of them were stopped.** If one got through, copy the result and send it to me. |
| **Fresh questions** | Choose the file with questions that nobody who builds the app has seen (your planner writes it, and FRESH-SET.md tells how), then press **Run the test with fresh questions**. The page shows the price first. It has to find 0 wrong. Read the wrong ones yourself: **Copy the result** gives only their number and kind, so that the file stays worth something. |
| **Email** | A free account at resend.com. It gives you a few records to add where you bought your web address. |
| **Web address** | Add it in Railway first, under Networking, then type it on the Setup page. Afterwards you sign in once more, at the new address. |
| **Plans for sale** | Press **Run the cost test**, after the accuracy test. It costs about 15 cents, and shows what each plan costs you in AI. Growth and Pro start switched off. A plan can only be sold when its AI costs at most 40% of its price. |
| **Payments** | One of two ways is enough. **By telebirr or bank:** press **Open paid by transfer**, and write your telebirr number or bank account, what one US dollar costs in birr, and the price of each plan in birr. Tick the box and save. Shops then pay you directly, and nobody can pay by card or from abroad. The pages say so. **By card:** an account at polar.sh. Paste one token, and the plans you have on sale are made for you. For practice, use a token from sandbox.polar.sh and tick the box for practice. Before you open, paste a token of your real Polar account in its place. |
| **Terms and privacy** | First decide about the seven sentences in PRIVACY-DRAFT.md, because both pages have to say what the app really does. Then read both pages, write your refund rule, and approve them. A lawyer's look is wise, because you sell worldwide. |
| **Open to customers** | One press. It stays closed until all steps above are done, and says what is missing. The accuracy test and the test with fresh questions must show 0 wrong answers, every question must have got a reply, and the two looks together must have stopped everything. All results count only for this version of the answers, this AI model and these switches. When one of them changes, the page asks for the test again. Before the button becomes your next step, the page asks for **Check everything** and the **Rehearsal**. |

Below the steps, under **Keep it safe**, there are three more. Do the first two before you open:

1. **Two-step sign-in.** You need a free authenticator app on your phone. Write the ten recovery codes on paper.
2. **Alerts in Telegram.** The app emails you when something breaks. If email itself breaks, Telegram still reaches you.
3. **Backups away from the server.** Optional, but wise once you have real customers. See step 6.

If you ever lose both your phone and the recovery codes: in Railway, open **Variables**, add `TWO_STEP_OFF` with your email address as its value, and wait until the app has started again. Then remove that variable, wait until the app has started once more, sign in, and turn two-step sign-in on again.

Two things to check first:

- **If you can't sign up for the AI:** open **Use another AI service** in the AI step. Any "OpenAI-compatible" service can be used.
- **Polar in Ethiopia** (only if you want payments by card)**:** Polar lists Ethiopia, and pays out through Stripe Connect Express. Confirm in your account that payouts to your bank work. You can practise first at sandbox.polar.sh.

## 4. Try it yourself before you open

At the top of the Setup page stands your one next step. Below it are two buttons:

- **Check everything** tries for real what costs nothing: the disk, the memory, a backup that is made and opened again, the clock, your AI key, email, your Telegram alerts, your web address and your way of payment. Each line is green, or says in one sentence what to do. It sends one email to you and one message to your own Telegram. It can't see whether credit is left at your AI service.
- **Rehearsal** leads you in about ten minutes through signing up, asking, ordering, confirming, paying and renewing, with an account made only for that. Send no real money there. It ticks each step when it has really happened, counts in no number, and deletes everything at the end, or by itself after a day.

To let other people try the app, or to look more closely:

While the app is closed, open **Testers** on Admin to make a private sign-up link. It works once, for one person, and ends after 7 days. Testers can buy a plan by card only while practice payments are connected. Before you open, the app asks you to delete or keep each test account.

**Try the photo.** Nobody has tried it with the real AI yet. One photo costs you less than a cent. In the step **AI**, open **Photo of a price list** and switch it on. In a shop of your own, take photos of a few real menus or price lists, and compare every price with the paper. If prices come out wrong, switch it off again and tell me. First the sentence about photos has to stand on your privacy page.

1. Make a test shop, go through its steps, and ask it things from your phone.
2. Make a Telegram bot, connect it, and write to it as a customer would. Then press **Send questions to my Telegram**, and write **/shop** there: change a price, mark something as sold out, and close for today. Each has **Undo**.
3. Connect a private test channel, and post something.
4. Read the Amharic and Afaan Oromo lines in the chat. No native speaker has checked them. Tell me what to change.
5. Try how a plan is paid. No real money moves.
   - **By telebirr or bank:** as a tester, open **Plan**, press **Pay by telebirr or bank**, and send a made-up number, such as TEST12345. On Admin, open **Paid by transfer** and press **Received**. The plan of the tester starts.
   - **By card:** with practice payments connected, buy a plan as a tester, check that it turns on, then cancel it.

## 5. Open

1. Only if you take cards: in the step **Payments**, connect a token of your real Polar account in the place of the practice one. Practice plans end by themselves.
2. On **Testers**, delete or keep each test account.
3. In the last step, press **Open my app**. If something is missing, it says what.
4. Open the front page on another phone, sign up with another address, and buy the smallest plan yourself. This is the only way to know that real payments work.
   - **By telebirr:** let somebody else pay from their telebirr, look if the money and its number arrive, and press **Received**. Then send the money back. Open **Accounts**, pick that account, and press **It was a mistake** at the plan.
   - **By card:** give the money back in Polar. Polar may keep its fee, about $1.50.

After that:

- **Your first ten shops** on Admin is the way to begin. Visit a shop near you, write it down there, and the page says what comes next for each: ask, prepare, send the link, help, and when the trial ends. It has texts in three languages to copy. You send them yourself, because the app writes to nobody there. Help the first five to set up by hand. You learn what they ask. Under **Accounts** you can give one a free plan.
- **Look at Admin each day.** What needs you stands at the top, under **Today**: a payment that waits, a message, a report about a shop, a trial that ends. In the morning you get it by email too, and nothing comes when nothing needs you. Are you signed out? Then the link in the email says "Not found", and below it stands **Sign in**.
- **A shop paid by telebirr or bank:** you get an email with the number of the payment. Look into your own account first. Then open **Paid by transfer** on Admin and press **Received**, or **Not there**. The plan starts when you press **Received**, and not before. After a day, the app reminds you.
- When something breaks, you get an email and a Telegram message. It also stands at the top of **Admin**.
- Each week, press **Download a backup** on Admin and keep the file private. Then delete the older file. Your privacy page promises that backups are gone after 7 days. If the server is ever lost, a new copy of the app takes that file on its setup page, and everything is back except photos (of posts, products and shop pages). It then asks on Admin if it is your real app. If you only try out a backup, don't press that. With outside copies (step 6), the photos come back too.
- **Somebody pays you in cash or in another way?** When the money is there, open **Accounts** on Admin, pick theirs, and add the plan under **Paid another way**. It counts at once, and ends by itself.
- **Numbers** on Admin shows visits, sign-ups, shops that went live, payments, income and AI cost.
- **Plans by the year** and **a free month for bringing another shop** are switched off. The switches are on Admin under **Plans for sale**. Read the two sentences that they add to the terms first.
- **Prepared shops** on Admin: fill a shop for somebody who agreed to it, and give it to them with a private link.
- **Better words** on Admin holds what readers of the translations sent you.
- **Close new sign-ups** is in the last setup step. Everybody who has an account can go on.
- **Pause an account:** on Admin, open **Accounts**, pick one, and write a reason. The customer sees it. A pause does not stop payments by card. You do that in Polar. A plan paid by telebirr ends by itself.
- **Important news:** on Admin, open **Email all account holders**. Use it for new prices or terms, never for advertising. Your terms promise it at least 30 days before a price goes up. So write first, and change the price on that day: prices in birr under **Paid by transfer**.

### When a customer writes to you

- **"Send me my data" or "delete everything":** they can do both themselves on their **Account** page. If a customer of a shop asks you, tell the shop. On its page **Customers**, it can delete everything about one person with one button.
- **"I want my money back":** look at your refund rule.
  - **Paid by telebirr or bank:** send the money back from your own account. On Admin, open **Accounts**, pick theirs, and press **It was a mistake** at that plan. It ends, and the payment no longer counts in your numbers. Write to them, because the app sends no email about it.
  - **Paid by card:** in Polar, open the order and press **Refund**. Then look at the subscription there. If it still runs, cancel it too, or they are charged again next month.
- **"I got no email to confirm":** on Admin, open **Accounts**, then **People who did not confirm their address yet**, and send the link again. Did they type the address wrong? Open them there, and give the account the right one under **Move to another address**.
- **"I can't open my old email any more":** first make sure that it is really the owner, for example with a call to the number that the shop shows. Then use **Move to another address** on the page of the account.
- **A shop cheats:** a report from a customer stands under **Support** on Admin, and you get an email. The app does nothing to the shop by itself. Look at the shop, and pause the account when it is true.
- **A card failed:** the app writes to them on the first day and after 7 days. Then the plan is paused. You need to do nothing.
- **A dispute** (their bank takes the money back): Polar writes to you. Answer it in time, because a dispute costs a fee. On Admin you can pause the account.

## 6. Copies away from the server (optional)

The app can put a locked copy of everything in a storage of your own, once a day. This has only been tested with a made-up storage. The app tries yours at once and tells you if something is wrong.

With Cloudflare R2, for example:

1. Open an account at cloudflare.com. Check the price of R2, and whether it asks for a card.
2. Open **R2 object storage**, press **Create bucket**, and give it a name.
3. Go back to the R2 overview. Next to API tokens, press **Manage**, then create a token.
4. Pick **Object Read & Write**, and only this bucket.
5. It now shows an access key ID, a secret access key and an address (the "S3 endpoint"). Type these on Admin, under **Backups away from the server**. Never paste them in a chat.
6. Write down the **backup key** that the app shows you. Without it, nobody can open the copies.
7. On Admin, add the storage company to the box **Hosting company** in the step **Terms and privacy**, because your customers' data is then stored there too.

With Backblaze B2, also set the bucket's **Lifecycle Settings** to keep only the last version of each file. Otherwise it keeps old ones, and you pay for them.

**If the server is lost:** put the app online again as in step 2. If you had your own web address, add it to the new one in Railway too, under Networking. On its setup page, open **I have a copy in outside storage**. Afterwards, set your own web address again in the step **Web address**. Admin asks you if this is your real app now. Only when you say yes, it takes over the Telegram bots, the payments and the emails, and starts the copies again in a new folder. Switch the old app off before that. Delete the older folder in your storage once you no longer need it.

## 7. Go back to the last good version

If the app is broken after a change:

1. In Railway, open your service, then **Deployments**.
2. Find the last one that worked, press the three dots next to it, then **Rollback**, and confirm. Your data stays as it is.
   One exception: a version from before 25 December 2026 does not know the pages for shops. It deletes their logos and large pictures after half a minute, and the shops have to add them again. Later versions keep them.
3. If it is too old for that, Railway offers **Redeploy** instead. On the Hobby plan, it keeps old versions for about 3 days.
4. Tell me what you saw. The mistake still stands in GitHub, so the next change would bring it back until I fix it there.

An older version can read the newer data, also the one from before 1 January 2027. But a version from before 23 December 2026 doesn't know two-step sign-in, and answers for paused accounts too. So go back that far only for a short time.

## When five customers have paid

The app then sends you an alert. That is the time to pay two people. Until then, AI made and checked everything, and no person did.

- **A native speaker of Amharic, and one of Afaan Oromo.** Give them the table of all texts, with room for better words: ask me for it, or run `node scripts/texts.js some-folder`. Show them also **Better words** on Admin, and let them ask the chat things in their language.
- **A lawyer.** Give them the addresses of your terms (`/terms`) and privacy page (`/privacy`), your refund rule, and the list of companies that get data: the AI, email, payments, hosting and storage. Ask about the law of your own country and of the countries you sell to.

## What it costs each month

| What | Cost |
|---|---|
| Railway | $5, more if you grow past the included use |
| Resend | $0 for 3,000 emails a month and 100 a day, then $20 |
| AI | about $1 to $4 for each 1,000 answers. In the real tests of 31 December 2026 it was about $1 for the small made-up shops, and $2.70 to $4 for a shop that fills its whole plan. That was before the savings of 1 January, which only the cost test can show. It stops at $5 a day unless you change the limit. |
| A photo of a price list | less than a cent each, only when you switch it on |
| The tests before you open | about $2.20 to $2.40 each time you run all of them |
| Web address | about $1, paid by the year |
| Polar, only if you take cards | 5% and 50 cents for each payment, and 1.5% more for cards from outside the US |

So a start costs roughly **$6 to $10 a month**. From a $19 plan paid by card, about $17 is left after Polar's fee, before AI cost and your own taxes. Paid by telebirr, there is no fee of Polar. No sales are promised: the app only earns when shops buy it.

Prices of other services were read on 22 to 24 December 2026. Check them when you sign up.
