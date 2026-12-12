# Early-access sign-ups

The form on `/soon` posts to `/api/early-access`, which saves each sign-up to one of two places. You choose with `LEADS_STORE` in `.env.local` (this machine) or in your host's environment settings (when deployed). If it isn't set, nothing is saved and the visitor sees "We couldn't save your seat just now".

Each row holds: time, email, team size, what they'd build first (optional), and the page they signed up on. One row per email: signing up twice is acknowledged but not duplicated.

## Option A: a CSV file you open in Excel (works now)

```
LEADS_STORE=csv
# optional, default .data/early-access.csv
LEADS_CSV_PATH=.data/early-access.csv
```

Open `.data/early-access.csv` in Excel. Use this when the site runs on a machine you control (`npm run build && npm start`). It does **not** work on Vercel or other serverless hosts: their disk is wiped between requests. Use option B there.

## Option B: a Google Sheet (recommended once deployed)

About three minutes, once:

1. Create a Google Sheet, for example "Wingman sign-ups".
2. In the sheet: **Extensions → Apps Script**. Delete what's there and paste all of the Apps Script `early-access-sheet.gs` (kept out of this repository; the owners have it). Save.
3. In the Apps Script editor: **Project Settings (gear) → Script properties → Add script property**. Name `SECRET`, value: a long random string (for example from a password manager). Save.
4. **Deploy → New deployment → Select type: Web app**. Execute as **Me**, Who has access **Anyone**. Deploy, approve the permissions, and copy the **Web app URL** (it ends in `/exec`).
5. Set these where the site runs (never commit them):

```
LEADS_STORE=sheet
LEADS_SHEET_WEBHOOK=https://script.google.com/macros/s/…/exec
LEADS_SHEET_SECRET=the same long random string as step 3
```

6. Restart the site and submit one test email on `/soon`. A "Sign-ups" tab appears in the sheet with the row.

"Anyone" access is safe here: the script refuses any request without the secret, and the secret lives only in the server's environment, never in the browser.

## What the visitor sees

| Server answer | Message on the page |
|---|---|
| ok | Your seat is held. We'll write to you when the room opens. |
| ok, already signed up | You're already on the list. Your seat is held. |
| invalid_email | Enter an email address like name@company.com. |
| rate_limited (over 5 tries in 10 minutes from one address) | Too many tries from here. Wait a few minutes, then try again. |
| not_configured / store_failed | We couldn't save your seat just now. Please try again in a minute. |

The exact reason for a failure is written to the server log (`[early-access] …`), never shown to the visitor.
