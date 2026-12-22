# Your launch steps

Do these in order. Everything works from a phone browser. Each account, payment and set of terms is yours to accept.

Nothing is online yet, and nothing costs money until step 2.

## 1. Pick the name and buy a web address

- The working name is **Melsi**, from the Amharic word for "answer". Only a quick web search was done. Check that no company in your field uses it before you pay for anything.
- Buy a domain, such as `yourname.com`. Many cost about $10 to $15 a year.

## 2. Put the app on a server (Railway)

1. Open railway.com, sign in with GitHub, and pick the **Hobby** plan. It is $5 a month and includes $5 of use.
2. Make a new project from your GitHub repo **Digital-building**. The first start fails, because the settings are missing. That is expected.
3. Add a **volume** to the service, with the mount path `/data`. Without it, all data is lost at each update.
4. Open the service's **Variables** and add these:

| Name | Value |
|---|---|
| `NODE_ENV` | `production` |
| `BASE_URL` | `https://yourname.com` |
| `APP_SECRET` | 40 or more random letters and numbers. A password manager can make it. Save it somewhere safe. |
| `ADMIN_EMAILS` | your own email address |
| `TRUST_PROXY_HOPS` | `1` |
| `DATA_DIR` | `/data` |
| `COMPANY_NAME`, `LEGAL_COUNTRY`, `SUPPORT_EMAIL` | your details, shown on the site |

5. In the service's network settings, add your domain. Railway shows what to type at the place where you bought it.
6. Keep it at **one** copy (one replica). The app is made for one server.

The app starts after steps 3 and 4 below are done too. If it does not start, the log says in plain words which setting is missing.

## 3. Connect the AI

- **Claude (made and tested for this):** open platform.claude.com, make an account, add a little credit and make an API key. Add it as `ANTHROPIC_API_KEY`. Set a monthly limit there too.
- **Check your country first.** One Anthropic page lists Ethiopia as supported, and another page of theirs does not. The sign-up shows you which is right.
- **If you can't sign up:** use any AI service that is "OpenAI-compatible". Set `AI_PROVIDER=openai-compatible`, `AI_COMPATIBLE_URL`, `AI_COMPATIBLE_KEY`, `AI_MODEL`, `AI_PRICE_IN` and `AI_PRICE_OUT`.

## 4. Connect email (Resend)

1. Open resend.com, make an account and add your domain. It gives you a few records to add where you bought the domain.
2. Make an API key. Add `RESEND_API_KEY`, and `EMAIL_FROM` such as `Melsi <hello@yourname.com>`.
3. The free plan sends 3,000 emails a month, and 100 a day.

## 5. Test it yourself

1. Open your site and sign up with your `ADMIN_EMAILS` address. An **Admin** link appears at the top.
2. On **Admin**, press **Test it now** (AI) and **Send me a test** (email).
3. Press **Run the accuracy test**. It asks 55 questions and costs a few cents. **Don't open to customers if it says that any answer told the visitor something wrong.** Tell me what it shows and I can fix it.
4. Make a test shop, write a few facts, and ask it questions from your phone.
5. Make a Telegram bot and a private test channel, connect it, and post something.

## 6. Check the words

- Read the Amharic and Afaan Oromo lines in the chat box. No native speaker has checked them. They are in `src/lang.js`.
- Read **/terms** and **/privacy**. Both say "Draft". Fill in the parts in [square brackets], such as your refund rule and hosting company. A lawyer's look is wise, because you sell worldwide.
- When you are happy, set `LEGAL_REVIEWED` to `true`. The "Draft" line goes away.

## 7. Connect payments (Polar)

1. Open polar.sh, make an account and an organization. Polar checks who you are before it pays you out. It lists Ethiopia, and pays through Stripe Connect Express. Confirm in your account that payouts to your bank work.
2. To practise first, use sandbox.polar.sh and set `POLAR_SERVER` to `sandbox`.
3. Make an access token that may read and write products, checkouts, subscriptions, customers, customer sessions and webhooks. Add it as `POLAR_ACCESS_TOKEN`.
4. On **Admin**, press **Create my plans in Polar**. It makes the three plans and the connection.
5. Buy a plan once yourself, check that it turns on, then cancel it.

## 8. Open

- Tell a few shops you know, and help the first five set up by hand. You learn what they ask.
- Each day, look at **Admin**. Each week, download the backup there and keep it private. It has no photos in it.

## What it costs each month

| What | Cost |
|---|---|
| Railway | $5, more if you grow past the included use |
| Resend | $0 at first, then $20 |
| AI | about $1 to $3 for each 1,000 answers. This is an estimate until you run it. It stops at $5 a day unless you change the limit. |
| Domain | about $1, paid by the year |
| Polar | 5% and 50 cents for each payment, and 1.5% more for cards from outside the US |

So a start costs roughly **$6 to $10 a month**. From a $19 plan, about $17 is left after Polar's fee, before AI cost and your own taxes. No sales are promised: the app only earns when shops buy it.

Prices were read on 22 December 2026. Check them when you sign up.
