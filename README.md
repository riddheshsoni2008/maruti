# Maruti Jewellers — Gold Hisab

Simple ledger for a gold manufacturing business.

- **Karigar** — gold given to each karigar and gold returned, with balance.
- **Clients** — gold and money to receive from / pay to each client.
- **Suppliers** — people I take stock from to show clients: gold taken and given
  back, money to pay and paid, with balance.
- **My Gold** — gold with me right now, plus my own stock entries (opening stock, bought, sold).
- **Expenses** — daily expenses, month by month.
- **Orders** — each order with its wastage, the karigar's small ghat entries
  (with a warning near and over the limit) and my gold profit on it.
- **Salary** — karigar monthly salary, advances (upad) and what is left to pay.
- **Reports** — month profit in gold and rupees, client balances, karigar ghat.
- **Calculator** — what-if tool: change wastage, ghat or rate and see the profit.
- **Settings** — gold rate (for 10 g), default wastage, ghat limit, ghat penalty.
- **Dashboard** — this month's profit, ghat warnings, gold in hand, all pending
  dues, today's expenses.

Gold is entered as weight (g) + touch (%). Fine gold = weight × touch ÷ 100, and
all balances are kept in fine gold.

Order maths (all in `lib/calc.ts`): fine to take from the client = weight ×
(touch + wastage) ÷ 100. Ghat limit = weight ÷ 100 g × the limit in Settings.
My gold profit = wastage fine − ghat. Rupees = gold profit × rate for 10 g ÷ 10.

## Setup

1. Copy `.env.example` to `.env.local` and fill in the three values:
   - `MONGODB_URI` — your MongoDB connection string
   - `APP_PIN` — the PIN asked when the site opens (min 6 characters)
   - `SESSION_SECRET` — a random string, make one with `openssl rand -hex 32`
2. Run it:

```bash
npm install
npm run dev
```

Open http://localhost:3000 and enter the PIN.

## Putting it online

Deploy to any Node hosting (for example Vercel) and set the same three values as
environment variables there. Never commit `.env.local`.

## Safety

- The whole site is locked behind the PIN. Without it no page and no data is served.
- 5 wrong PIN tries from one place (20 in total) lock the PIN screen for 15 minutes.
- The database is only ever reached from the server. The MongoDB URL, the PIN and
  the secret are never sent to the browser, and there are no public keys.
- Every save and delete checks the PIN session again and validates the input.
- Nothing runs in the background: no cron jobs, no timers.
# maruti
