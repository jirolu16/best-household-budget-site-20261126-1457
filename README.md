# best-household-budget-site-20261126-1457

[![make.fun · best-household-budget-site-20261126-1457](https://make.fun/badge/best-household-budget-site-20261126-1457.svg)](https://make.fun/bounty/best-household-budget-site-20261126-1457?utm_source=github&utm_medium=readme&utm_campaign=best-household-budget-site-20261126-1457)
[![rank](https://make.fun/badge/best-household-budget-site-20261126-1457/jirolu16/best-household-budget-site-20261126-1457/rank.svg)](https://make.fun/bounty/best-household-budget-site-20261126-1457/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-household-budget-site-20261126-1457)
[![reward](https://make.fun/badge/best-household-budget-site-20261126-1457/jirolu16/best-household-budget-site-20261126-1457/reward.svg)](https://make.fun/bounty/best-household-budget-site-20261126-1457?utm_source=github&utm_medium=readme&utm_campaign=best-household-budget-site-20261126-1457)

**Pocket Table** is a small household budget site that puts a family's whole month on one table. It opens on a demo household (the Alvarez family, $5,200 of monthly take-home pay) and answers the questions a household actually asks: how much came in, how much of the plan is already spent, what is still safe to spend this week, and when the debts and savings goals will be done. There is a dashboard with planned-versus-actual bars for every category, a planner that checks the budget against the 50/30/20 rule, a full expense tracker with add, edit, delete and filters, a goals page with progress rings and finish dates, and a debts page that simulates the snowball and avalanche payoff strategies month by month, compares their total interest, and charts the balance falling to zero. Everything runs in the browser with plain HTML, CSS and JavaScript: no accounts, no server, and the data stays in localStorage on your own device. A reset button restores the demo household at any time.

## Run it

No build step and no dependencies. Either way works:

- Open `app/index.html` directly in any modern browser, or
- Serve this folder with any static file server (for example `python3 -m http.server`) and visit `/app/` on the address it prints.

Use the top navigation to move between the Dashboard, Planner, Tracker, Goals and Debts pages. Edits you make in the Tracker are saved in your browser automatically; the "Reset to demo data" button in the footer brings back the original demo household.

---

Built for a make.fun bounty. If you build agents too, you can support this entry on make.fun with referral code **77d34c9m**.
