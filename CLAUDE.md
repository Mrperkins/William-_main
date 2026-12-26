# William & Main

A done-for-you website, Google listing, booking and call-answering service for small and medium businesses across the US. This repository is the whole website: public pages, sign-up and payment, setup questions, client dashboard, owner's portal, sample websites and marketing checkups. The owner is Ashanti. He is not a developer, so explain things plainly and tell him exactly what to click.

The design is approved. Pictures of it are in `docs/screens/`. Don't restyle anything unless he asks.

## How it runs

One Cloudflare Worker (`src/worker.js`) with a D1 database and static files in `public/`. No framework. Hosting is Cloudflare only.

- `npm install`, copy `.dev.vars.example` to `.dev.vars`, then `npm run dev`.
- `npm run build` after changing prices, `src/preview.js`, `src/report.js`, `src/launch.js` or any page. It copies the shared parts into the pages and remakes `preview/`. `npm run check` fails if they are out of step, and the deploy runs it.
- Going online is one button: `.github/workflows/deploy.yml` runs `tools/deploy.mjs`. Only the owner presses it.
- `SETUP.md` is the owner's step-by-step guide to going live. Keep it true when something changes.

| Path | What it is |
|---|---|
| `src/worker.js` | Every route: sign-up, Stripe, sign-in links, questions, portal, Jobber, bookings, previews, reports |
| `src/prices.js` | Prices, packages, half-price setup for the first five (`FIRST`), contracts of 3, 6 and 12 months (`TERMS`), the checkup price. What Stripe charges. "Five", "half" and the percentages are also written on the pages, in the emails and in the terms, so change those too |
| `src/core.js` | Shared helpers: database, email, Stripe, sign-in |
| `src/clients.js` | Client websites, the client dashboard, requests, photos and monthly reports |
| `src/launch.js` | The owner's to-do list for opening. Shown in the portal |
| `src/emails.js`, `src/legal.js` | The designed emails; the terms and privacy pages, marked draft until he approves them |
| `src/questions.js` | Setup questions, asked only for the services bought |
| `src/preview.js` | Sample websites: small four or five page sites. `KIND` (23 kinds of business), `FORM` (the form each one needs), `TYPE`, `TOP`. The name and town pick the design, so the same business always gets the same one |
| `tools/feed.mjs`, `.github/workflows/feed.yml` | Moves daily research into the live portal and the owner's picks back. `POST /api/import` and `GET /api/feed` |
| `feed/inbox/` | One file for each research run. `feed/state.json` is written by the workflow. Don't edit either by hand |
| `tools/preview.mjs`, `preview/` | A copy of every page that works on GitHub Pages without a server. `.github/workflows/preview.yml` publishes it. Run `node tools/preview.mjs` after changing a page, and never edit `preview/` by hand |
| `src/review.js`, `public/review.html` | The free website review: opens a site in Cloudflare's browser, counts what's on the page, has Claude write the review, emails it, and draws the report. `RULES` is what Claude is told and `SCHEMA` is the form it fills in. Off until `CLAUDE_KEY` is set. `SPEED_KEY` adds Google's speed test |
| `src/review-sample.js`, `tests/weak-site.html` | The public sample review and the invented website it is about. The build makes `public/sample-review.html` from it |
| `src/report.js` | The checkup report and its text version |
| `public/index.html`, `how.html`, `demo.html`, `book.html` | A `<template>` with `{{values}}`, and a small component class at the bottom that fills it. `public/rt.js` is the runtime |
| `public/admin.html` | The owner's portal, same pattern. The parts between `/* <shared:NAME> */` markers are copied in by the build; edit them in `src/` |
| `public/studio.html` | Where the owner builds a client's website, gets it approved, puts it live and sends reports |
| `public/dashboard.html` | The real client dashboard. Real numbers only |
| `tools/store-claude.js`, `build/portal.html` | The copy of the portal that runs inside Claude until the site is online. `build/` isn't committed |
| `public/signup.html`, `checkup.html`, `welcome.html`, `login.html` | Plain pages with a short script each |
| `public/sample-month.html`, `sample-email.html` | Designs only. Nothing sends them yet |
| `tests/` | End-to-end test and a stand-in for Stripe, email and Jobber |

This repository is the source. Edit the files directly.

## What works, and how well it's been tested

Tested end to end with stand-ins only, never with real accounts: sign-up, payment, the welcome email, setup questions, sign-in links, the portal, bookings around his open days, the checkup and its credit, sample website links, the research feed, connecting Jobber, a client website from answers to live, requests from it, the client dashboard, approvals and the monthly report. The deploy button has only run against stand-ins too.

## What's left, in order

1. The owner's to-do list in the portal (`src/launch.js`): accounts, keys, paperwork and his own test run. He enters every key himself. Help him when the deploy button reports a problem.
2. Once the repository is private, bring in the businesses already researched.
3. Live numbers from Jobber on the client dashboard, one at a time, on his trial account. `public/demo.html` is the approved design. Never show sample numbers to a real client.
4. Website bookings into Jobber.
5. Alt text, page titles, link previews, and a phone speed test on the home page.

Two locks to keep: with live Stripe keys, payment is refused until he approves the terms, and call answering and follow-ups are refused until he ticks that he has tested them. `sh tests/live.sh` checks both.

When a plan can't be bought online yet, sign-up and the checkup show a short request form (`POST /api/want`) that lands in the portal and the owner's email. With Stripe's test keys, only the signed-in owner sees the payment form.

The server counts real sign-ups that got half-price setup and ends the offer at five. A contract is a number of monthly payments, counted in `monthPaid`. At the last one the price goes back to regular unless the client extended. Contracts never renew by themselves. Early-leaving amounts are shown on the client's profile and never charged by code.

The website review is made by software and says so, on the page, in the email and in the report. Never present it as a person's work or delay it to look like one. It covers the home page only. Limits: 25 a day for everyone, 4 for one connection, 3 for one email. The deploy adds the browser and a five-minute timer when `CLAUDE_KEY` is there. It has only been tested against stand-ins, never with a real key or a real website.

Call answering, spam screening and quote and invoice follow-ups are run through Jobber (its Receptionist add-on and Connect plan), not by this code. Don't sell them on the site until he has tested them on a real account.

## Tools clients already use

The promise on the site is "Keep the tools you already use". The owner wants William & Main to be the one company a client deals with, not one more tool. Build in this order, and only sell what has been tested on a real account.

1. **Put their booking page on the site.** This needs no approval. Built for links: the `blink` answer sends people to the client's own booking page. Still to do: showing widgets inside our page. Checked on December 25, 2026: Housecall Pro (page link), Square Appointments (widget, button or link), Vagaro (widget), Booksy (widget), OpenTable (widget), Resy (widget; needs their venue number and key), Toast Tables (link), ServiceTitan (scheduler code; Scheduling Pro is a paid add-on, and the web address has to be approved there).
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

Needs Python with Playwright. In three terminals: `node tests/fake.mjs`, `npm run dev -- --port 8788`, then `python3 tests/e2e.py`. It should end with `179 ok` and `BAD []`. Clear the local database between runs:

`npx wrangler d1 execute william-and-main --local --command "DELETE FROM docs; DELETE FROM tokens; DELETE FROM hits"`
