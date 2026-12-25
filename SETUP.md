# Putting William & Main online

The site works without any of the keys below. Each part switches on when you add its key, and **Settings, What's connected** in your portal shows what is still missing.

You make each account and enter each key yourself. Never paste a key into a chat or an email.

## 1. Accounts to open

| What | Why | Cost |
|---|---|---|
| Namecheap | Your web address | A yearly fee |
| Google Workspace | hello@ your web address | A monthly fee per person |
| Cloudflare | Runs the website and its database | Free to start |
| Stripe | Payments inside your sign-up page | A cut of each payment |
| Resend | Sign-in links and sign-up alerts only | Free to start |
| Jobber, plus its Developer Center | Client schedules | Free trial, then monthly |

Do not send cold outreach through Resend. The portal opens those emails in your Gmail instead.

## 2. Put it online

Move the web address to Cloudflare first (Namecheap, Domain, Nameservers, Custom DNS). Then, on a computer with Node installed, open this folder and run:

```
npm install
npx wrangler login
npx wrangler d1 create william-and-main
```

Copy the `database_id` it prints into `wrangler.jsonc` in place of `PASTE_DATABASE_ID`. Then:

```
npm run db
npm run deploy
```

In Cloudflare, open the project, choose Settings, Domains and Routes, and add your web address.

## 3. Add the keys

Run `npx wrangler secret put NAME` for each one and paste the value when it asks.

| Name | Where it comes from |
|---|---|
| ADMIN_EMAIL | The email you will sign in to the portal with |
| SECRET_KEY | Any long random text. It locks the Jobber keys, so keep a copy |
| EMAIL_KEY, EMAIL_FROM | Resend, after you verify your web address there |
| STRIPE_SECRET_KEY, STRIPE_PUBLISHABLE_KEY | Stripe, Developers, API keys. Use the test keys first |
| STRIPE_WEBHOOK_SECRET | Step 4 |
| JOBBER_CLIENT_ID, JOBBER_CLIENT_SECRET | Step 5 |
| JOBBER_VERSION | The API version date shown in Jobber's Developer Center |
| IMPORT_KEY | Any long random text. It lets the daily research into your portal (step 6) |

## 4. Stripe

1. Developers, Webhooks, add `https://YOUR-ADDRESS/hooks/stripe`.
2. Choose these events: `checkout.session.completed`, `checkout.session.async_payment_succeeded`, `invoice.paid`, `invoice.payment_failed`, `customer.subscription.deleted`.
3. Save its signing secret as STRIPE_WEBHOOK_SECRET.
4. Settings, Payment methods: turn on Apple Pay, Google Pay and Link, and add your web address under payment method domains.
5. Sign up on your own site with the test card 4242 4242 4242 4242. You should get an email and see the client in your portal.
6. Swap in the live keys and a live webhook secret.

If a client's setup is running late, open their subscription in Stripe and move the trial end date before day 30.

## 5. Jobber

1. In Jobber's Developer Center, create an app.
2. Callback URL: `https://YOUR-ADDRESS/jobber/callback`. Turn on refresh token rotation.
3. Webhook URL: `https://YOUR-ADDRESS/hooks/jobber`. Choose the client, request, job and invoice topics, and APP_DISCONNECT.
4. Add the keys from step 3 above.
5. Sign in as a test client and press Connect Jobber.

What works after that: the connection itself, keeping it alive, receiving changes, and telling you if a client disconnects. What still has to be finished against your trial account: turning those changes into the numbers on the client dashboard, and sending website bookings into Jobber. Jobber also limits how many paying customers can connect before it approves an app.

## 6. Daily research into your portal

Each morning's research is saved to this repository, and GitHub passes it to your live portal. Your picks go back the same way. It needs two things from you, once:

1. In GitHub, open the repository, then Settings, Secrets and variables, Actions.
2. Under Secrets, add `IMPORT_KEY` with the same text you gave Cloudflare in step 3.
3. Under Variables, add `SITE_URL` with your web address, such as `https://YOUR-ADDRESS`.
4. Open Actions, Daily research feed, and press Run workflow. Everything found so far should appear in your portal.

Make the repository private first (Settings, General, Danger Zone, Change visibility) and turn off Pages (Settings, Pages). The research names real businesses, and nothing moves while the repository is public.

## 7. Before you take a real payment

- To change a price or the New Year offer, change it in `src/prices.js` (what Stripe charges), on the home page and in the portal together. The offer turns itself off at the end of January 31, 2027, Central time.
- Add your terms of service and privacy policy. They are not written yet.
- Check the name with a trademark search.

## 7. Marketing checkups

A paid checkup shows up under Clients in your portal, with a due date five business days out. Copy the prompt into your AI tool, paste the answer back, test their phone and website yourself, read every line, then send it. The buyer gets a private link. If they sign up with the same email within 30 days of the report, the $149 comes off their setup fee by itself. The price and the 30 days are in `src/prices.js`, and the home page says them too.

## 8. Tap-to-review stands and cards

Have the factory write a numbered link on each piece, `https://YOUR-ADDRESS/r/001`, `/r/002` and so on, with a matching QR code. In your portal, open a client, press Edit, and add their Google review link and the numbers you sent them. You can change where a piece goes at any time.
