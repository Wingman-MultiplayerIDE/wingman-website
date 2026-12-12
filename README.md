# Wingman: pre-launch site

The marketing site for Wingman, the multiplayer agentic IDE: one continuous scroll in the "Overprint" style, a launch page that collects sign-ups, and a plans page. It shares no code with the product.

Next.js 16 (App Router) · React 19 · GSAP + Lenis · OGL (WebGL) · Tailwind 4 for the reset only.

## Run it

```bash
npm install
cp .env.example .env.local   # then pick a sign-up store, see below
npm run dev                  # http://localhost:3000
```

Judge motion and smoothness on a production build, not the dev server:

```bash
npm run build && npm start   # http://localhost:3000
```

## Sign-ups (`/soon`)

The form posts to `/api/early-access`. Where sign-ups go is set by `LEADS_STORE`:

- `csv`: rows are added to `.data/early-access.csv`, which opens in Excel. Only for a machine you run yourself.
- `sheet`: rows are added to a Google Sheet through a small Apps Script web app. Use this once deployed.

Setup and every message a visitor can see: [docs/early-access.md](docs/early-access.md). `.data/` holds people's emails and is never committed.

## Environment

All variables are listed in [.env.example](.env.example). `NEXT_PUBLIC_LAUNCH_DATE` (optional) shows a countdown on `/soon`; leave it empty and no date is shown.

## Where things are

| | |
|---|---|
| `app/` | pages (`/`, `/soon`, `/plans`, 404), the sign-up API, global and section styles |
| `components/` | the shell (stage canvas, travelling star), header, loader, hero, sections, footer |
| `lib/engine/` | the scroll and render engine: one clock, the WebGL stage, ground colours, depth, prewarm |
| `lib/content.ts` | all site copy |
| `lib/leads.ts` | sign-up storage |
| `DESIGN.md` | the design record and every decision behind it |

## Before launch

- Set the production domain in `lib/content.ts` (`site.url`).
- Set up the Google Sheet store (docs/early-access.md) and its environment variables on the host.
- Confirm the four pre-register perks in `lib/content.ts` (they are promises to customers).
- Set `site.contact` in `lib/content.ts` to a real inbox: the footer's rights note links to it.
