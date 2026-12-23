# When the app grows

What this one small server can carry, at which numbers it needs more, what that costs, and the steps. Nothing here is built ahead of time. The prices were read on 23 December 2026, so check them again before you act.

## What was measured

Both tests ran on 23 December 2026 on a computer with 4 cores, not on Railway, and with a stand-in for the AI that takes about 7 seconds for each answer, as a slow real one would.

**Many people at the same moment** (`node scripts/load.js 200 2`), in shops with the most facts that a plan allows:

| People at the same moment | What they got | Half waited at most | 95% waited at most | Memory at most |
|---|---|---|---|---|
| 200, two questions each | all 400 answered | 13.3 s | 16.9 s | 434 MB |
| 400 | 291 answered, 109 passed to the shop | 14.1 s | 23.5 s | 422 MB |
| 800 | 281 answered, 519 passed to the shop | 13.9 s | 23.3 s | 448 MB |

No errors in any of them, and other pages of the app still opened within 0.1 seconds. A question that is passed on is not lost: the shop's owner gets it.

**A full database** (`node scripts/big.js`): 500 shops with 120 facts each, and 1,002,000 messages. The file is 153 MB. Each page of an owner and of Admin opens within 11 thousandths of a second. The daily backup takes 0.3 seconds, and every other job less than 0.1.

The same with 2,000 shops and 4,008,000 messages: a file of 619 MB. The pages of an owner open within 15 thousandths of a second, Admin within 53. The app stands still for 2.2 seconds during the daily backup and for 0.7 seconds during the daily clean-up.

## The safe limits

| What | Safe up to | What happens beyond it |
|---|---|---|
| People who ask in the same half minute | 200 | From about 300 on, some questions go to the shop's owner instead of being answered |
| Shops | 500 | At 2,000 the app is still quick. It then stands still for about 2 seconds once a day |
| Messages of the last 90 days | 1,000,000 | The same with 4 million. Older chats are deleted after 90 days by themselves |
| Memory | 512 MB | With less than that, the server could stop while 200 people ask |
| Disk | 80% full | You get an alert at 80% and again at 90% |
| Emails with Resend's free plan | 100 a day | Mail waits for the next day, and you get an alert |
| AI spending | the daily limit on the Setup page | Questions go to the shops until midnight UTC, and you get an alert at 80% |

## When to do what

The app watches the first three by itself and tells you. Look at the others once a month.

**1. "The disk of your server is 80% full."** The data, its seven daily copies and the photos of the shops all lie there. Railway's free trial has 0.5 GB, the Hobby plan 5 GB, and the Pro plan 50 GB.
- Cost: $0.15 for each GB in a month. 5 GB cost $0.75 of the $5 that the Hobby plan includes. The Pro plan costs $20 a month and includes $20 of use.
- Steps: in Railway, open the volume, choose a larger size, confirm. The app keeps running. A volume can never be made smaller again, so go up in small steps.

**2. "Emails are not going out", because 100 a day are used up.** My estimate is that this happens at about 60 to 80 active shops.
- Cost: Resend's Pro plan, $20 a month for 50,000 emails.
- Steps: change the plan at Resend. In the app, open **Email all account holders** on Admin and raise **Emails in one day**, or news still goes out at 100 a day.

**3. "80% of today's AI limit is used", on more than two days in a month, with paying customers.**
- Cost: only what is really used. At 40% of the price of each plan at most, or the app tells you.
- Steps: raise the daily limit in the AI step on the Setup page. Anthropic's own first level ends at $500 a month. Before you reach $400, press "Request tier increase" on the Rate limits page of the Claude Console. The next level ends at $1,000. The first level allows 4,000 requests in a minute, and the app at its busiest makes about 1,700, so that limit comes later. A brand-new account can start lower.

**4. Memory stays over 400 MB, or processor use stays over 70% for an hour** (Railway shows both under Metrics). That is what about 200 people in the same half minute need.
- Cost: Railway counts what is used: about $10 for each GB of memory in a month, and $20 for each processor core. My estimate for a busy month of this app is $10 to $20.
- Steps: nothing to press on the Hobby plan, since it gives a service up to 48 GB. Then I raise the number of questions that run at once from 100 to 200, after a new test. That is one line.

**5. The few seconds without the app at each update bother paying shops.** With a disk of its own, Railway stops the old version before it starts the new one.
- Cost: nothing. Steps: put updates on main at night in Addis Ababa. That is enough for a long time.

**6. More than about 2,000 paying shops, or 4 million messages in 90 days, or one server in one place is too little.** Only then does the app need another database (PostgreSQL) and a second server. Railway can't give one disk to two servers, so both steps come together.
- Cost, as an estimate: on Railway roughly $30 to $80 a month for the database and two servers, and about three to four weeks of work, because every place that reads or writes data has to change. At 2,000 shops that pay $19, that is less than 1% of the income.
- Steps: run the size test again with twice as many shops and look which page gets slow first. Often one index solves it for another year. If not: write the same tests against PostgreSQL, change the data part, move a copy, compare every count, run both for a week, then switch on a quiet night. The daily limits and the line of waiting questions, which live in the memory of one server today, move into the database too.

**What not to do before that:** no second server, no other database, no extra services. Each of them costs money each month and can break, and none of them is needed below these numbers.

## How to measure again

```
node scripts/load.js 200 2       200 people at the same moment, about half a minute
node scripts/big.js              500 shops and 1,000,000 messages, about half a minute
node scripts/big.js 2000 4000000 four times as much, about two minutes and 2 GB of free disk
```

Prices from: Railway's page on plans and its page on volumes, Resend's page on pricing (its copy was from October 2026), and Anthropic's page on rate limits.
