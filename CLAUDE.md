# William & Main

A done-for-you website, Google listing, booking and call-answering service for small and medium businesses across the US. This repository is the whole website: public pages, sign-up and payment, setup questions, client dashboard, owner's portal, sample websites and marketing checkups. The owner is Ashanti. He is not a developer, so explain things plainly and tell him exactly what to click.

The design is approved. Pictures of it are in `docs/screens/`. Don't restyle anything unless he asks.

## How it runs

One Cloudflare Worker (`src/worker.js`) with a D1 database and static files in `public/`. No framework and no build step. Hosting is Cloudflare only.

- `npm install`, copy `.dev.vars.example` to `.dev.vars`, then `npm run dev`.
- `SETUP.md` is the owner's step-by-step guide to going live. Keep it true when something changes.

| Path | What it is |
|---|---|
| `src/worker.js` | Every route: sign-up, Stripe, sign-in links, questions, portal, Jobber, bookings, previews, reports |
| `src/prices.js` | Prices, packages, the New Year offer, the checkup price. What Stripe charges |
| `src/questions.js` | Setup questions, asked only for the services bought |
| `src/preview.js` | Sample websites: small four or five page sites. `KIND` (22 kinds of business), `FORM` (the form each one needs), `TYPE`, `TOP`. The name and town pick the design, so the same business always gets the same one |
| `tools/feed.mjs`, `.github/workflows/feed.yml` | Moves daily research into the live portal and the owner's picks back. `POST /api/import` and `GET /api/feed` |
| `feed/inbox/` | One file for each research run. `feed/state.json` is written by the workflow. Don't edit either by hand |
| `tools/preview.mjs`, `preview/` | A copy of every page that works on GitHub Pages without a server. `.github/workflows/preview.yml` publishes it. Run `node tools/preview.mjs` after changing a page, and never edit `preview/` by hand |
| `src/report.js` | The checkup report and its text version |
| `public/index.html`, `how.html`, `demo.html`, `book.html` | A `<template>` with `{{values}}`, and a small component class at the bottom that fills it. `public/rt.js` is the runtime |
| `public/admin.html` | The owner's portal, same pattern. It carries its own copies of the preview and report code |
| `public/signup.html`, `checkup.html`, `welcome.html`, `dashboard.html`, `login.html` | Plain pages with a short script each |
| `public/sample-month.html`, `sample-email.html` | Designs only. Nothing sends them yet |
| `tests/` | End-to-end test and a stand-in for Stripe, email and Jobber |

These files were generated once from design sources. From here on, this repository is the source. Edit the files directly.

## What works, and how well it's been tested

Tested end to end with stand-ins only, never with real accounts: sign-up, payment, the welcome email, setup questions, sign-in links, the portal, bookings around his open days, the checkup and its credit, sample website links, the research feed, and connecting Jobber.

## What's left, in order

1. Put price data in one place. Prices now live in `src/prices.js`, `public/index.html`, `public/how.html`, `public/signup.html` and `public/admin.html`. Serve them from `src/prices.js`. Do the same for the copies of `preview.js` and `report.js` inside `admin.html`.
2. Terms of service and privacy pages. The owner has a draft. Ask him for the approved text, and link both pages in the footer and beside the sign-up checkbox.
3. Real accounts, in test mode first: Stripe, email sending, then Jobber. He enters every key himself.
4. The real client dashboard. `public/demo.html` is the approved design. `public/dashboard.html` is what clients see now: setup status, change requests and billing. Bring in live numbers from Jobber, one tab at a time. Never show sample numbers to a real client.
5. Website bookings into Jobber.
6. The welcome email and the monthly report, using the two sample designs.
7. Work the sample-site engine into real client websites: real photos, real calendar, forms that send, and each client's own web address.
8. Fix alt text, page titles and link previews, and run a phone speed test on the home page.

Call answering, spam screening and quote and invoice follow-ups are run through Jobber (its Receptionist add-on and Connect plan), not by this code. Don't sell them on the site until he has tested them on a real account.

## Tools clients already use

The promise on the site is "Keep the tools you already use". The owner wants William & Main to be the one company a client deals with, not one more tool. Build in this order, and only sell what has been tested on a real account.

1. **Put their booking page on the site.** This needs no approval. Store the link or code from the `blink` setup question on the client, then show it on their Book page in place of our form. Checked on December 25, 2026: Housecall Pro (page link), Square Appointments (widget, button or link), Vagaro (widget), Booksy (widget), OpenTable (widget), Resy (widget; needs their venue number and key), Toast Tables (link), ServiceTitan (scheduler code; Scheduling Pro is a paid add-on, and the web address has to be approved there).
2. **Live numbers on the dashboard.** Jobber first, then Square, then Housecall Pro. Square's booking interface needs the client's paid Appointments plan to create bookings for them. Housecall Pro's needs their MAX plan. Vagaro turns access on inside the client's own account. ServiceTitan and Booksy give access through partner programs, so leave them until a client needs one.
3. Give every tool the same small shape (connect, read bookings, add a booking, disconnect), so a new one doesn't change the dashboard.

## Rules

- Never ask a customer for a password, Social Security number, bank number or card number. Cards are only ever typed into Stripe's form, which stays embedded in our page.
- Never put a key in the code or in a commit. `.dev.vars` and Cloudflare secrets only.
- Nothing goes to a prospect or a client until he approves it. No code path may send outreach by itself.
- Outreach emails keep the mailing address, the advertisement notice and the way to opt out.
- Statistics on the site need a source that says what we say. The small numbers link straight to each study.
- Sample websites use only facts the business has published, say they aren't the official site, and stay out of search engines.
- The research feed may add a business or fill in a missing profile. It may never overwrite what the owner decided, and it never returns payments or customer contact details.
- This repository is public for now so the owner can click through `preview/` on GitHub Pages. Until he makes it private and turns Pages off, no real business, customer or research row may be committed, and `feed/inbox/` stays empty. Tests, docs, previews and screenshots always use invented names.
- A sample website has to look like a premium site made for that one business: its own pages, form, words and layout. Normal sizes, open space, today's hours and the next openings near the top. If a new trade needs a different form, add one to `FORM`; don't reuse a general one.
- Made-up reviews, results or client names never go on the site. Sample screens say they're samples.
- Phone first. Check every change at 390 and 1280 wide.
- Colors: near-black `#05080f`, navy `#0d1320`, light `#eef1f6`, blue `#1551cf`, yellow `#ffc65c`. Type: Hanken Grotesk. Hairlines and open space, not boxes. Buttons have 8px corners. Underlined tabs, not pills. Photos carry a black tint, never blue. No emoji.
- Plain words. Short sentences. No hype, no jargon.

## Testing

Needs Python with Playwright. In three terminals: `node tests/fake.mjs`, `npm run dev -- --port 8788`, then `python3 tests/e2e.py`. It should end with `85 ok` and `BAD []`. Clear the local database between runs:

`npx wrangler d1 execute william-and-main --local --command "DELETE FROM docs; DELETE FROM tokens; DELETE FROM hits"`
