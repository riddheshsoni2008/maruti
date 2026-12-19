# Maruti Jewellers — Gold Hisab

Simple ledger for a gold manufacturing business.

- **Karigar** — gold given to each karigar and gold returned, with balance.
- **Clients** — gold and money to receive from / pay to each client.
- **Suppliers** — people I take stock from to show clients: gold taken and given
  back, money to pay and paid, with balance.
- **My Gold** — gold with me right now, plus my own stock entries (opening stock, bought, sold).
- **Expenses** — daily expenses, month by month.
- **Dashboard** — gold in hand, all pending dues, today's expenses.

Gold is entered as weight (g) + touch (%). Fine gold = weight × touch ÷ 100, and
all balances are kept in fine gold.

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
