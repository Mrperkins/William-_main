# Putting William & Main online

Everything here can be done from your phone. The same list, with links, copy buttons and boxes to tick, is in your portal: **Today, Open the to-do list**.

You make each account and enter each key yourself. Never paste a key into a chat or an email. Keys go in one place: GitHub, this repository, **Settings, Secrets and variables, Actions**.

## 1. What goes in GitHub

| Name | What it is | When |
|---|---|---|
| CLOUDFLARE_API_TOKEN | Cloudflare, My Profile, API Tokens, "Edit Cloudflare Workers", plus D1 Edit | Before going online |
| CLOUDFLARE_ACCOUNT_ID | Cloudflare, Workers & Pages, on the right | Before going online |
| ADMIN_EMAIL | The email you will sign in to the portal with | Before going online |
| EMAIL_KEY, EMAIL_FROM | From Resend. The second is your frontdesk@ address | Before going online |
| STRIPE_SECRET_KEY, STRIPE_PUBLISHABLE_KEY | Test keys first, then the live ones | To take payments |
| JOBBER_CLIENT_ID, JOBBER_CLIENT_SECRET, JOBBER_VERSION | Jobber's Developer Center | To connect Jobber |
| IMPORT_KEY | A long random text. Your to-do list makes one | For the daily research |

Under the **Variables** tab, add `SITE_DOMAIN` (williamandmain.com) and, for the research, `SITE_URL` (https://williamandmain.com).

## 2. The button

Open **Actions, Put the site online, Run workflow**. It takes two or three minutes. It makes the database, puts the site up, attaches your web address, and connects Stripe's alerts. If something is missing it says what, in plain words. Press it again any time you change a key.

## 3. What stays off until you say so

- **Real cards.** With live Stripe keys, nobody can pay until you tick "I approve the terms and privacy policy" in Settings.
- **Call answering and follow-ups.** With live keys, the two bigger packages can't be bought until you tick "Call answering is tested".
- **Emails to prospects.** Each one waits for your approval.

## Free website reviews

- Off until you add `CLAUDE_KEY` in GitHub and press the button. The steps are in your portal's to-do list.
- Each one costs about 20 cents, paid from the credit in your Claude Console account. The site does 25 a day at most.
- Cloudflare's free plan includes 10 minutes of browser time a day. If reviews stop partway, the $5 a month Workers plan is the likely fix.
- Each review shows up under People in your portal, with a link to read it. Nothing else is sent to them unless you send it.
- To start charging or to stop, ask Claude.

## 4. Stripe

- **Contracts.** The site counts each monthly payment. It emails the client when one payment is left and again at the last one. They can extend from their dashboard. If they don't, their price goes back to the regular one and they're month to month.
- **If someone leaves early.** Their profile in the portal shows what they owe back: only the contract discount so far. Nothing is charged by itself. You decide, then send it as an invoice from Stripe.
- Sign in to your portal first, in the same browser. In test mode only you can see the payment form.
- In test mode, sign up on your own site with the card 4242 4242 4242 4242.
- Turn on Apple Pay, Google Pay and Link under Settings, Payment methods.
- The page where clients change their card and see invoices sets itself up the first time someone opens it.
- If a client's setup is running late, open their subscription and move the trial end date before day 30.

## 5. Jobber

In the Developer Center, the callback address is your web address plus `/jobber/callback`, and the webhook address is your web address plus `/hooks/jobber`. Turn on refresh token rotation. Choose the client, request, job and invoice topics, and APP_DISCONNECT.

Working after that: connecting, staying connected, and telling you if a client disconnects. Not built until there is a real account to test on: Jobber's numbers on the client dashboard, and sending website bookings into Jobber. Jobber also limits how many paying customers can connect before it approves an app.

## 6. Daily research into your portal

Nothing moves while this repository is public, because the research names real businesses. Once your site is online, make the repository private (Settings, General, at the bottom), turn off Pages, add `IMPORT_KEY` and `SITE_URL`, and press the button in part 2 again.

## 7. A client's website

1. In the portal, open the client and press **Website and reports**.
2. Press **Fill in from their answers**. Fix the words, add their photos, and save.
3. Press **Ask them to look**. They approve it from their dashboard.
4. Type their web address. To run on your Cloudflare account, the address has to be in that account. Put it live, then press the button in part 2 again.
5. Log what you did for them there. It goes in their dashboard and the monthly report, which you read before it is sent.

## 8. Marketing checkups

A paid checkup shows up under Clients with a due date five business days out. Copy the prompt into your AI tool, paste the answer back, test their phone and website yourself, read every line, then send it. If they sign up with the same email within 30 days of the report, the $199 comes off their setup fee by itself.

## 9. Tap-to-review stands and cards

Have the factory write a numbered link on each piece, `https://YOUR-ADDRESS/r/001`, `/r/002` and so on, with a matching QR code. In your portal, open a client, press Edit, and add their Google review link and the numbers you sent them. You can change where a piece goes at any time.

## 10. Changing a price

Ask for it to be changed in `src/prices.js`. That one file sets the site, the portal and what Stripe charges. Package setup is half off for the first five clients. The site counts real sign-ups and drops the offer once five places are taken. Test sign-ups don't count. Contracts take 10% off for 3 months, 15% for 6 and 20% for 12. If you want to change any of these, ask Claude, because the wording on the pages has to change too.
