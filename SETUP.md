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

## 4. Stripe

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

A paid checkup shows up under Clients with a due date five business days out. Copy the prompt into your AI tool, paste the answer back, test their phone and website yourself, read every line, then send it. If they sign up with the same email within 30 days of the report, the $149 comes off their setup fee by itself.

## 9. Tap-to-review stands and cards

Have the factory write a numbered link on each piece, `https://YOUR-ADDRESS/r/001`, `/r/002` and so on, with a matching QR code. In your portal, open a client, press Edit, and add their Google review link and the numbers you sent them. You can change where a piece goes at any time.

## 10. Changing a price

Ask for it to be changed in `src/prices.js`. That one file sets the site, the portal and what Stripe charges. The New Year offer turns itself off at the end of January 31, 2027, Central time.
