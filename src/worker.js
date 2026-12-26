import { price, SV, TAP, CHECKUP, CREDIT_DAYS, FIRST, TERMS } from './prices.js';
import { report } from './report.js';
import { site } from './preview.js';
import { SECTIONS } from './questions.js';
import { clientHost, clientPreview, clientDo, adminSite, me, photo } from './clients.js';
import { reviewAsk, reviewOn, reviewPage, reviewStream, reviewTimer } from './review.js';
import { legal, LEGAL_VERSION } from './legal.js';
import { email } from './emails.js';
import { COLLS, DAY, b64, clean, cookie, enc, fail, get, hash, isAdmin, isMail, iso, json, key, list, lock, mac, mail, merge, now, once, owner, put, rand, same, setC, slug, stripe, token, tooMany, un64, unlock, usd, who } from './core.js';

/* What can be sold right now. Real cards need approved terms; anything that depends on call answering waits until the owner has tested it. */
const liveKey = (e) => !/^(sk|rk)_test/.test(e.STRIPE_SECRET_KEY || 'sk_test');
const canPay = (e, s) => !!(e.STRIPE_SECRET_KEY && e.STRIPE_PUBLISHABLE_KEY) && (!liveKey(e) || !!s.termsOk), callsOk = (e, s) => !!s.callsOk || !liveKey(e);
/* Stripe's test mode takes no real card, so only the signed-in owner sees the payment form until live keys are in. */
const openFor = async (e, r, s) => canPay(e, s) && (liveKey(e) || e.DEV === '1' || isAdmin(e, await who(e, r)));
/* How many of the first-client places are open. Test sign-ups don't use one up. */
const left = async (e) => Math.max(0, FIRST - (await list(e, 'clients')).filter((c) => c.half && c.real).length);
const NOTYET = "Online payment isn't open yet. Email us and we'll get you started.";

/* Sign-up and payment */
const credit = async (e, m) => (await list(e, 'checkups')).find((c) => c.mail === m && c.paid && !c.used && now() < Date.parse(c.sent || iso()) + (CREDIT_DAYS + 1) * DAY);
async function checkupPay(e, r, url, b) {
  if (!await openFor(e, r, (await get(e, 'settings', 'main')) || {})) return fail(NOTYET, 503);
  const f = {}; for (const k of ['biz', 'owner', 'phone', 'place', 'trade', 'url', 'runs', 'dom', 'gbp']) f[k] = clean(b[k]); f.pays = clean(b.pays, 1500); f.worry = clean(b.worry, 1500); f.mail = clean(b.mail).toLowerCase();
  if (!f.biz || !f.owner || !f.place) return fail('Add your name, business name, and town and state.'); if (!isMail(f.mail)) return fail('Check your email address.');
  if (await tooMany(e, 'pay:' + (r.headers.get('cf-connecting-ip') || 'x'), 20, 36e5)) return fail('Too many tries. Please wait an hour, or email us.', 429);
  const id = slug(f.biz) + '-' + rand().slice(0, 22).toLowerCase().replace(/[^a-z0-9]/g, 'x'); await put(e, 'asks', id, { ...f, at: iso() });
  const s = await stripe(e, 'checkout/sessions', { ui_mode: 'embedded_page', mode: 'payment', customer_email: f.mail, client_reference_id: id, line_items: { 0: { quantity: 1, price_data: { currency: 'usd', unit_amount: CHECKUP * 100, product_data: { name: 'William & Main: Marketing checkup' } } } }, metadata: { checkup: id }, return_url: url.origin + '/checkup?done=1' }, id);
  return json({ clientSecret: s.client_secret, publishableKey: e.STRIPE_PUBLISHABLE_KEY });
}
/* While something can't be bought online: a name, a way to reply, and what they chose. No agreement and no payment. */
async function wants(e, r, url, b) {
  const name = clean(b.name, 120), reach = clean(b.reach, 160), open = b.checkup === true ? 0 : await left(e), p = b.checkup === true ? null : price(b.svc, { term: +b.term, half: open > 0 });
  if (!name) return fail('Add your name.'); if (!isMail(reach) && reach.replace(/\D/g, '').length < 10) return fail('Add an email address, or a phone number with the area code.');
  if (!p && b.checkup !== true) return fail('Choose at least one service.');
  if (await tooMany(e, 'want:' + (r.headers.get('cf-connecting-ip') || 'x'), 6, 36e5)) return fail('We have your request. Please wait an hour before sending another.', 429);
  const what = p ? `${p.name}${p.name === 'Single services' ? ' (' + p.svc.map((x) => SV[x][0]).join(', ') + ')' : ''}: ${usd(p.mo)} a month${TERMS[b.term] ? ' on a ' + +b.term + '-month contract' : ', month to month'}, ${usd(p.fee)} setup${p.half ? ' as one of your first five' : ''}` : `Marketing checkup: ${usd(CHECKUP)} once`;
  await put(e, 'people', 'want-' + now() + '-' + rand().slice(0, 4).replace(/\W/g, 'x'), { name, how: reach, why: 'Asked about a plan on the website. ' + what, at: iso(), done: false });
  await mail(e, e.ADMIN_EMAIL, 'New request: ' + name.replace(/[\r\n]+/g, ' '), `${name} asked about a plan.\n\n${what}\nReach them at: ${reach}\n\nNothing has been paid or agreed.\n\n${url.origin}/admin`);
  return json({ ok: true });
}
async function checkupPaid(e, s, origin) {
  const id = s.metadata.checkup, u = await get(e, 'asks', id); if (!u || s.payment_status !== 'paid') return; const { id: _, at, ...f } = u;
  await once(e, 'payments', id + '-checkup', { client: id, who: f.biz, amount: CHECKUP, kind: 'once', at: iso() });
  if (!await once(e, 'checkups', id, { ...f, on: iso(), paid: true, used: false, status: 'new' })) return;
  await mail(e, f.mail, 'Your marketing checkup', `Hello ${f.owner.split(' ')[0]},\n\nThank you. Your payment of ${usd(CHECKUP)} went through, and we're starting on the checkup for ${f.biz}.\n\nYour report will arrive by email within five business days. If you remember another bill or have a question you want answered, reply to this email.\n\nWilliam & Main`);
  await mail(e, e.ADMIN_EMAIL, `New checkup: ${f.biz}, ${f.place}`, `${f.owner} paid ${usd(CHECKUP)} for a marketing checkup. The report is due in five business days.\n\nWebsite: ${f.url || 'None given'}\nEmail: ${f.mail}\n\nOpen the portal: ${origin}/admin`);
}
async function checkout(e, r, url, b) {
  const set = (await get(e, 'settings', 'main')) || {}; if (!await openFor(e, r, set)) return fail(NOTYET, 503);
  if (!callsOk(e, set) && (b.svc || []).some((x) => x === 'calls' || x === 'follow')) return fail('Call answering and follow-ups open soon. Choose Get Found or Get Booked for now, and add them later.');
  /* The page says which price it showed. If the last half-price setup went while they were typing, say so instead of charging something else. */
  const term = TERMS[b.term] ? +b.term : 0, open = await left(e), p = price(b.svc, { term, half: b.half === true && open > 0 }), f = {}; for (const k of ['biz', 'owner', 'place', 'trade', 'phone', 'best', 'url']) f[k] = clean(b[k]); f.mail = clean(b.mail).toLowerCase();
  if (!p) return fail('Choose at least one service.'); const add = b.tap === true && !p.tap ? TAP : 0; if (!f.biz || !f.owner || !f.phone) return fail('Add your name, business name and phone number.'); if (!isMail(f.mail)) return fail('Check your email address.'); if (b.half === true && !open) return fail('Our first five places have just filled, so setup is no longer half off. Reload the page to see the current price. Nothing was charged.', 409); if (b.agree !== true) return fail('Please agree to the monthly price first.');
  if (await tooMany(e, 'pay:' + (r.headers.get('cf-connecting-ip') || 'x'), 20, 36e5)) return fail('Too many tries. Please wait an hour, or email us.', 429);
  const id = slug(f.biz) + '-' + rand().slice(0, 8).toLowerCase().replace(/[^a-z0-9]/g, 'x'), back = await token(e, 'intake', id, 60 * DAY), item = (name, amt, rec) => ({ quantity: 1, price_data: { currency: 'usd', unit_amount: amt * 100, product_data: { name }, ...(rec ? { recurring: { interval: 'month' } } : {}) } });
  const had = await credit(e, f.mail), off = had ? Math.min(CHECKUP, p.fee) : 0, due = p.fee - off;
  await put(e, 'signups', id, { ...f, svc: p.svc, buy: p.name, mo: p.mo, base: p.base, full: p.full, term, half: p.half, fee: due, off, had: off ? had.id : '', tap: p.tap || !!add, tapFee: add, at: iso(), agreed: new Date().toISOString(), terms: LEGAL_VERSION });
  const s = await stripe(e, 'checkout/sessions', { ui_mode: 'embedded_page', mode: 'subscription', customer_email: f.mail, client_reference_id: id, line_items: Object.assign({}, [item('William & Main: ' + p.name + (term ? ', ' + term + '-month contract' : ''), p.mo, 1), due && item(off ? 'One-time setup, less your ' + usd(off) + ' checkup' : 'One-time setup', due), add && item('Tap-to-review set', add)].filter(Boolean)), subscription_data: { trial_period_days: 30, metadata: { signup: id } }, metadata: { signup: id }, return_url: url.origin + '/welcome?session_id={CHECKOUT_SESSION_ID}' }, id);
  return json({ clientSecret: s.client_secret, publishableKey: e.STRIPE_PUBLISHABLE_KEY, off }, 200, { 'set-cookie': setC('wm_i', back, 60 * 86400, url) });
}
/* What they agreed to, in the same words everywhere. */
const terms = (u) => u.term ? [`You chose a ${u.term}-month contract, which saves you ${usd(u.base - u.mo)} a month. It covers your first ${u.term} monthly payments. We email you twice before it ends. Then you can extend it, or carry on month to month at the regular ${usd(u.base)}. It never renews by itself.`, `You can leave early. You'd pay back what the contract has saved you so far, and nothing for the months that are left.`] : [];
async function paid(e, s, origin) {
  if (s.metadata?.checkup) return checkupPaid(e, s, origin);
  const id = s.metadata?.signup, u = id && await get(e, 'signups', id); if (!u || !['paid', 'no_payment_required'].includes(s.payment_status)) return;
  const acc = { google: 'Google listing', site: 'Web address', booking: 'Jobber', ads: 'Google Ads' }, c = { biz: u.biz, owner: u.owner, place: u.place, trade: u.trade, phone: u.phone, mail: u.mail, best: u.best, url: u.url, on: iso(), svc: u.svc, buy: u.buy, mo: u.mo, base: u.base || u.mo, full: u.full ?? u.fee, term: u.term || 0, termPaid: 0, terms: 1, half: !!u.half, real: liveKey(e) || e.DEV === '1', fee: u.fee, tap: !!u.tap, review: '', tag: '', status: 'setup', fresh: true, facts: [], access: u.svc.filter((x) => acc[x]).map((x) => ({ k: acc[x], v: 'Not yet' })), extra: [], sum: '', note: '', needsRead: !!u.url, stripe: { customer: s.customer || '', sub: s.subscription || '' } };
  const one = u.fee + (u.tapFee || 0); if (one) await once(e, 'payments', id + '-setup', { client: id, amount: one, kind: 'once', at: iso() });
  if (!await once(e, 'clients', id, c)) return; if (u.had) await merge(e, 'checkups', u.had, { used: true });
  const deal = terms(u);
  const link = origin + '/welcome?t=' + await token(e, 'intake', id, 60 * DAY);
  await mail(e, u.mail, 'Welcome to William & Main', `Hello ${u.owner.split(' ')[0]},\n\nThank you for signing up. ${one ? `Your payment of ${usd(one)} went through${u.tapFee ? ', including your tap-to-review set' : ''}. ` : ''} Your monthly price of ${usd(u.mo)} starts in 30 days.${deal.map((x) => '\n\n' + x).join('')}\n\nThe next step is a few short questions about ${u.biz}. Your answers save as you go, and you can skip anything you don't know:\n${link}\n\nWilliam & Main`, email({ origin, photo: 'h-dawn.webp', title: `You're in, ${u.owner.split(' ')[0]}.`, lines: [`Thank you for signing up. We've started on ${u.biz}.`, "We need one thing from you: a few questions about your prices, hours and customers. It saves as you go, so do it in pieces if that's easier."], button: ['Answer the questions', link], rows: [['You chose', u.buy], ...(one ? [['Paid today', usd(one)]] : []), ['First monthly bill', new Intl.DateTimeFormat('en-US', { timeZone: 'UTC', month: 'long', day: 'numeric' }).format(Date.parse(iso()) + 30 * DAY) + ', ' + usd(u.mo)], ['Contract', u.term ? u.term + ' months' : 'None, month to month']], after: [...deal, "Nothing goes live until you've looked it over."], address: ((await get(e, 'settings', 'main')) || {}).address }));
  await mail(e, e.ADMIN_EMAIL, `New sign-up: ${u.biz}, ${u.place}`, `${u.owner} from ${u.place} signed up for ${u.buy}${u.term ? ' on a ' + u.term + '-month contract' : ''}.\n\n${usd(u.fee)} setup${u.half ? ', half off as one of your first five' : ''}${u.off ? ' (after a ' + usd(u.off) + ' checkup credit)' : ''}${u.tapFee ? ' and a $' + u.tapFee + ' tap-to-review set' : ''}, then ${usd(u.mo)} a month.\nPhone: ${u.phone}\nEmail: ${u.mail}\nBest time: ${u.best || 'Not given'}\nWebsite: ${u.url || 'None given'}\n\nOpen the portal: ${origin}/admin`);
}
/* A contract is a number of monthly payments, so it stays right even if we moved their first bill. */
async function setPrice(e, c, mo, tag) {
  const s = await stripe(e, 'subscriptions/' + c.stripe.sub), it = s.items.data[0];
  await stripe(e, 'subscriptions/' + c.stripe.sub, { proration_behavior: 'none', items: { 0: { id: it.id, price_data: { currency: 'usd', product: it.price.product, unit_amount: mo * 100, recurring: { interval: 'month' } } } } }, 'price-' + tag);
}
async function monthPaid(e, c, inv, origin) {
  if (!c.term || c.lastInv === inv || await get(e, 'payments', inv)) return;
  const n = (c.termPaid || 0) + 1, left = c.term - n, base = c.base || c.mo, go = origin + '/dashboard#account', hi = 'Hello ' + String(c.owner || '').split(' ')[0] + ',\n\n';
  const how = `You can extend for 3, 6 or 12 months from your dashboard, under Account:\n${go}\n\nIf you do nothing, you carry on month to month at the regular ${usd(base)} and can leave any time. Nothing renews by itself.\n\nWilliam & Main`;
  if (left > 0) { await merge(e, 'clients', c.id, { termPaid: n, lastInv: inv }); if (left === 1 && !c.next) await mail(e, c.mail, 'Your contract is almost done', hi + `Your ${c.term}-month contract has one payment left. ${how}`); return; }
  if (c.next) { const t = c.next, mo = price(c.svc, { term: t })?.mo || c.mo; await setPrice(e, c, c.nextMo || mo, inv); await merge(e, 'clients', c.id, { term: t, termPaid: 0, terms: (c.terms || 1) + 1, mo: c.nextMo || mo, next: 0, nextMo: 0, lastInv: inv }); await mail(e, c.mail, 'Your new contract has started', hi + `Your ${t}-month contract starts with your next payment, at ${usd(c.nextMo || mo)} a month.\n\nWilliam & Main`); }
  else { await setPrice(e, c, base, inv); await merge(e, 'clients', c.id, { term: 0, termPaid: 0, mo: base, lastInv: inv }); await mail(e, c.mail, 'Your contract is complete', hi + `That was the last payment on your ${c.term}-month contract. From next month you're month to month at ${usd(base)}, and you can leave any time.\n\nWant the lower price back? Extend for 3, 6 or 12 months from your dashboard, under Account:\n${go}\n\nWilliam & Main`); await once(e, 'people', 'term-' + inv, { name: c.biz, how: c.phone || c.mail, why: `Finished their ${c.term}-month contract. Now month to month at ${usd(base)}. A good time to ask how it's going.`, at: iso(), done: false }); }
}
/* A client asks to extend, or to start a contract from month to month. */
async function extend(e, c, b) {
  const t = +b.term, off = TERMS[t]; if (!t || !off) return fail('Choose 3, 6 or 12 months.'); if (b.agree !== true) return fail('Please agree first.'); if (!c.stripe?.sub) return fail('Email us and we will set this up for you.');
  /* The price they were promised stays the starting point, even if the site's prices have changed since. */
  const base = c.base || c.mo, now0 = price(c.svc), mo = now0 && now0.base === base ? price(c.svc, { term: t }).mo : Math.round(base * (100 - off) / 100), note = { log: [...(c.log || []), { t: `Agreed to ${t} months at ${usd(mo)} a month`, at: iso() }].slice(-60) };
  if (c.term) await merge(e, 'clients', c.id, { next: t, nextMo: mo, ...note });
  else { await setPrice(e, c, mo, c.id + '-' + (c.terms || 1) + '-' + t); await merge(e, 'clients', c.id, { term: t, termPaid: 0, terms: (c.terms || 1) + 1, mo, base, ...note }); }
  await once(e, 'people', 'extend-' + c.id + '-' + (c.terms || 1), { name: c.biz, how: c.phone || c.mail, why: `Chose a ${t}-month contract at ${usd(mo)} a month.`, at: iso(), done: false });
  await mail(e, c.mail, 'Your contract with William & Main', `Hello ${String(c.owner || '').split(' ')[0]},\n\nYou chose ${t} months at ${usd(mo)} a month. It ${c.term ? 'starts when your current contract ends' : 'starts with your next payment'}. After that you can extend again, or carry on month to month at ${usd(base)}. It never renews by itself.\n\nYou can leave early. You'd pay back what the contract has saved you so far, and nothing for the months that are left.\n\nWilliam & Main`);
  return json({ ok: true });
}
async function stripeHook(e, r, origin) {
  const raw = await r.text(), sig = Object.groupBy((r.headers.get('stripe-signature') || '').split(',').map((x) => x.split('=')), (x) => x[0]), t = sig.t?.[0]?.[1];
  if (!e.STRIPE_WEBHOOK_SECRET || !t || Math.abs(now() / 1000 - t) > 300) return fail('bad signature');
  const want = [...await mac(e.STRIPE_WEBHOOK_SECRET, t + '.' + raw)].map((x) => x.toString(16).padStart(2, '0')).join('');
  if (!(sig.v1 || []).some((x) => same(enc.encode(x[1] || ''), enc.encode(want)))) return fail('bad signature');
  const ev = JSON.parse(raw), o = ev.data.object, sub = o.parent?.subscription_details?.subscription || o.subscription, find = async () => sub && (await list(e, 'clients')).find((c) => c.stripe?.sub === sub);
  if (ev.type === 'checkout.session.completed' || ev.type === 'checkout.session.async_payment_succeeded') await paid(e, o, origin);
  else if (ev.type === 'invoice.paid' && o.billing_reason !== 'subscription_create' && o.amount_paid > 0) { const c = await find(); if (c) { await monthPaid(e, c, o.id, origin); await once(e, 'payments', o.id, { client: c.id, amount: o.amount_paid / 100, kind: 'monthly', at: iso() }); } }
  else if (ev.type === 'invoice.payment_failed') { const c = await find(); if (c && await once(e, 'people', 'pay-' + o.id, { name: c.biz, how: c.phone || c.mail, why: 'Their monthly payment did not go through', at: iso(), done: false })) await mail(e, e.ADMIN_EMAIL, 'Payment problem: ' + c.biz, `The monthly payment for ${c.biz} did not go through. Stripe will try again.\n\n${origin}/admin`); }
  else if (ev.type === 'customer.subscription.deleted') { const c = (await list(e, 'clients')).find((x) => x.stripe?.sub === o.id); if (c && await once(e, 'people', 'end-' + o.id, { name: c.biz, how: c.phone || c.mail, why: 'Their subscription has ended', at: iso(), done: false })) await mail(e, e.ADMIN_EMAIL, 'Subscription ended: ' + c.biz, `${c.biz} is no longer subscribed.\n\n${origin}/admin`); }
  return json({ ok: true });
}

/* The setup questions */
const secsFor = (svc) => SECTIONS.filter((s) => !s.s || s.s.some((x) => svc.includes(x))).map((s) => ({ ...s, f: s.f.filter((f) => !f.s || f.s.some((x) => svc.includes(x))) })).filter((s) => s.f.length);
async function intake(e, r, b) {
  const id = await owner(e, 'intake', cookie(r, 'wm_i')); if (!id) return fail('This link has expired. Email us and we will send a new one.', 401);
  const u = await get(e, 'signups', id); if (!u) return fail('Not found', 404);
  const secs = secsFor(u.svc), a = (await get(e, 'intake', id)) || { a: {} };
  if (!b) return json({ biz: u.biz, first: u.owner.split(' ')[0], paid: !!await get(e, 'clients', id), sections: secs, answers: a.a, done: !!a.done });
  const ok = new Set(secs.flatMap((s) => s.f.map((f) => f.id))), n = { ...a.a }; for (const k in b.answers || {}) if (ok.has(k)) n[k] = Array.isArray(b.answers[k]) ? b.answers[k].slice(0, 40).map((x) => Array.isArray(x) ? x.slice(0, 6).map((y) => clean(y)) : clean(x)) : clean(b.answers[k], 3000);
  await put(e, 'intake', id, { a: n, done: !!b.done || !!a.done, at: iso() });
  const c = await get(e, 'clients', id); if (c) {
    const s = (v) => Array.isArray(v) ? v.map((x) => Array.isArray(x) ? x.filter(Boolean).join(', ') : x).filter(Boolean).join('; ') : v, m = [['What they do', s(n.svc) || n.trade], ['Area', n.area], ['Hours', s(n.hrs)], ['Prices', s(n.svc)], ['Wants more of', n.best], ['Never takes', n.never], ['Service call fee', n.fee], ['Emergencies', n.emergw || n.emerg], ['Licenses', n.lic], ['Tracks jobs in', s(n.now)], ['Web address held by', [n.dom, n.reg].filter(Boolean).join(', ')], ['Google listing', n.gbp], ['Ad budget', n.bud]].filter((x) => x[1]).map(([k, v]) => ({ k, v: String(v).slice(0, 600), s: 'Owner' }));
    await merge(e, 'clients', id, { facts: c.facts.filter((f) => !m.some((x) => x.k === f.k)).concat(m) });
    if (b.done && !a.done) { await once(e, 'people', 'ready-' + id, { name: c.biz, how: c.phone || c.mail, why: 'Finished their setup questions. Read them and start.', at: iso(), done: false }); await mail(e, e.ADMIN_EMAIL, c.biz + ' finished the setup questions', 'Everything they told you is on their profile.'); }
  }
  return json({ ok: true });
}

/* Booking a call. The same open days as the calendar on the page. */
const off = (u, z) => { const p = {}; new Intl.DateTimeFormat('en-US', { timeZone: z, hourCycle: 'h23', year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric' }).formatToParts(u).forEach((x) => { p[x.type] = +x.value; }); return Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute) - u; };
export const openSlot = (u, drive) => { const z = 'America/Chicago', d = new Date(u + off(u, z)), day = Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()); return u % 6e4 === 0 && u > now() + 12 * 36e5 && u < now() + 400 * DAY && d.getUTCMinutes() === 0 && [10, 11, 13, 14, 16, 17].includes(d.getUTCHours()) && ((Math.round((day - Date.parse(drive)) / DAY) % 16) + 16) % 16 >= 6; };
async function book(e, r, b) {
  const u = +b.slot, f = { name: clean(b.name), mail: clean(b.mail).toLowerCase(), phone: clean(b.phone), about: clean(b.about, 500) }, drive = (await get(e, 'settings', 'main'))?.shift || '2026-12-24';
  if (!f.name || !f.phone) return fail('Add your name and phone number.'); if (!isMail(f.mail)) return fail('Check your email address.'); if (!openSlot(u, drive)) return fail('That time is not open. Please choose another.');
  if (await tooMany(e, 'book:' + (r.headers.get('cf-connecting-ip') || 'x'), 5, 36e5)) return fail('Too many tries. Please email us.', 429);
  if (!await once(e, 'bookings', String(u), f)) return fail('Someone just took that time. Please choose another.', 409);
  const say = (z) => new Intl.DateTimeFormat('en-US', { timeZone: z, weekday: 'long', month: 'long', day: 'numeric', hour: 'numeric', minute: '2-digit', timeZoneName: 'short' }).format(u);
  let z = 'America/Chicago'; try { new Intl.DateTimeFormat('en', { timeZone: b.tz }); z = b.tz || z; } catch {}
  await put(e, 'people', 'call-' + u, { name: f.name, how: f.phone, why: 'Booked a call for ' + say('America/Chicago') + (f.about ? '. ' + f.about : ''), at: iso(), done: false });
  await mail(e, f.mail, 'Your call with William & Main', `Hello ${f.name.split(' ')[0]},\n\nYour call is booked for ${say(z)}. We'll call you at ${f.phone}.\n\nNeed to change it? Reply to this email.\n\nWilliam & Main`);
  await mail(e, e.ADMIN_EMAIL, 'Call booked: ' + f.name, `${say('America/Chicago')}\n${f.phone}\n${f.mail}\n\n${f.about}`); return json({ ok: true });
}

/* Jobber */
const JB = (e) => e.JOBBER_API || 'https://api.getjobber.com';
async function jbToken(e, b) { const r = await fetch(JB(e) + '/api/oauth/token', { method: 'POST', headers: { 'content-type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams({ client_id: e.JOBBER_CLIENT_ID, client_secret: e.JOBBER_CLIENT_SECRET, ...b }) }); if (!r.ok) throw Error('jobber ' + r.status); return r.json(); }
export async function jobber(e, client, query, variables) {
  const row = await get(e, 'jobber', client); if (!row) throw Error('not connected'); let k = await unlock(e, row.keys);
  if (k.exp < now() + 6e4) { const t = await jbToken(e, { grant_type: 'refresh_token', refresh_token: k.refresh }); k = { access: t.access_token, refresh: t.refresh_token || k.refresh, exp: now() + (t.expires_in || 3600) * 1e3 }; await merge(e, 'jobber', client, { keys: await lock(e, k) }); }
  const r = await fetch(JB(e) + '/api/graphql', { method: 'POST', headers: { authorization: 'Bearer ' + k.access, 'content-type': 'application/json', 'X-JOBBER-GRAPHQL-VERSION': e.JOBBER_VERSION || '' }, body: JSON.stringify({ query, variables }) }); const d = await r.json(); if (!r.ok || d.errors) throw Error('jobber ' + r.status); return d.data;
}
const say = (t, m, link = '/dashboard') => new Response(`<!doctype html><meta name="viewport" content="width=device-width"><title>${t}</title><body style="margin:0;min-height:100vh;display:grid;place-items:center;background:#05080f;color:#fff;font:20px/1.5 Arial,sans-serif"><main style="padding:24px;max-width:32em"><h1 style="font-weight:300">${t}</h1><p>${m}</p><p><a href="${link}" style="color:#fff">Continue</a></p></main>`, { headers: { 'content-type': 'text/html;charset=utf-8', 'cache-control': 'no-store' } });
async function jobberPages(e, r, url, w) {
  if (!e.JOBBER_CLIENT_ID || !e.JOBBER_CLIENT_SECRET || !e.SECRET_KEY) return say("Jobber isn't switched on yet", "We'll email you when it is ready to connect.", '/');
  if (url.pathname === '/jobber/connect') {
    const cs = await list(e, 'clients'), id = isAdmin(e, w) ? url.searchParams.get('client') : cs.find((c) => c.mail === w)?.id; if (!id || !cs.some((c) => c.id === id)) return Response.redirect(url.origin + '/login', 302);
    const v = rand(), st = await token(e, 'jobber', JSON.stringify({ id, v }), 9e5), ch = b64(await crypto.subtle.digest('SHA-256', enc.encode(v))).replace(/[+/=]/g, (c) => ({ '+': '-', '/': '_', '=': '' })[c]);
    return new Response(null, { status: 302, headers: { location: JB(e) + '/api/oauth/authorize?' + new URLSearchParams({ response_type: 'code', client_id: e.JOBBER_CLIENT_ID, redirect_uri: url.origin + '/jobber/callback', state: st, code_challenge: ch, code_challenge_method: 'S256' }), 'set-cookie': setC('wm_j', st, 900, url) } });
  }
  const st = url.searchParams.get('state') || '', o = st && st === cookie(r, 'wm_j') && await owner(e, 'jobber', st, true); if (!o || !url.searchParams.get('code')) return say('Jobber did not connect', 'Nothing was changed. You can try again.');
  const { id, v } = JSON.parse(o), t = await jbToken(e, { grant_type: 'authorization_code', code: url.searchParams.get('code'), redirect_uri: url.origin + '/jobber/callback', code_verifier: v });
  await put(e, 'jobber', id, { keys: await lock(e, { access: t.access_token, refresh: t.refresh_token, exp: now() + (t.expires_in || 3600) * 1e3 }), on: iso(), account: '' });
  try { const a = await jobber(e, id, '{ account { id name } }'); await merge(e, 'jobber', id, { account: a.account.id, name: a.account.name }); } catch (x) { console.log(x.message); }
  const c = await get(e, 'clients', id); await merge(e, 'clients', id, { access: (c.access || []).filter((x) => x.k !== 'Jobber').concat([{ k: 'Jobber', v: 'Connected' }]) }); return say('Jobber is connected', 'New jobs and changes will stay in step from here.', isAdmin(e, w) ? '/admin' : '/dashboard');
}
async function jobberHook(e, r, ctx) {
  const raw = await r.text(); let got; try { got = un64(r.headers.get('x-jobber-hmac-sha256') || ''); } catch { return fail('bad signature', 401); }
  if (!e.JOBBER_CLIENT_SECRET || !same(got, await mac(e.JOBBER_CLIENT_SECRET, raw))) return fail('bad signature', 401);
  ctx.waitUntil((async () => { const h = JSON.parse(raw).data.webHookEvent, row = (await list(e, 'jobber')).find((x) => x.account === h.accountId); if (!row) return;
    if (h.topic === 'APP_DISCONNECT') { await e.DB.prepare("DELETE FROM docs WHERE coll='jobber' AND id=?").bind(row.id).run(); const c = await get(e, 'clients', row.id); if (c) { await merge(e, 'clients', row.id, { access: c.access.map((x) => x.k === 'Jobber' ? { k: 'Jobber', v: 'Disconnected' } : x) }); await put(e, 'people', 'jobber-' + row.id, { name: c.biz, how: c.phone || c.mail, why: 'Jobber was disconnected', at: iso(), done: false }); } }
    else await once(e, 'activity', [row.id, h.topic, h.itemId, h.occurredAt].join('_'), { client: row.id, topic: h.topic, item: h.itemId, at: h.occurredAt }); })().catch((x) => console.log(x.message)));
  return json({ ok: true });
}

/* Everything the private portal can do */
async function admin(e, r, url, path) {
  if (path === 'all') { const o = {}; await Promise.all(COLLS.map(async (c) => { o[c] = (await list(e, c)).map(({ stripe: _, ...d }) => d); })); return json(o); }
  if (path === 'status') return json({ review: reviewOn(e), email: !!(e.EMAIL_KEY && e.EMAIL_FROM), stripe: !!(e.STRIPE_SECRET_KEY && e.STRIPE_PUBLISHABLE_KEY && e.STRIPE_WEBHOOK_SECRET), jobber: !!(e.JOBBER_CLIENT_ID && e.JOBBER_CLIENT_SECRET && e.JOBBER_VERSION && e.SECRET_KEY), feed: !!e.IMPORT_KEY, domain: e.SITE_DOMAIN || '', live: !/^sk_test|^rk_test/.test(e.STRIPE_SECRET_KEY || 'sk_test') });
  if (/^(photo|site\/\w+|month\/\w+)$/.test(path) && r.method === 'POST') return adminSite(e, r, url, path);
  if (path === 'doc' && r.method === 'POST') { const b = await r.json(), [c, id] = String(b.path || '').split('/'); if (!COLLS.includes(c) || !/^[\w-]{1,140}$/.test(id || '')) return fail('Not allowed'); if (JSON.stringify(b.data || {}).length > 2e5) return fail('Too long', 413);
    if (b.op === 'del') { await e.DB.prepare('DELETE FROM docs WHERE coll=? AND id=?').bind(c, id).run(); return json({ ok: true }); } const d = { ...b.data }; delete d.id; const cur = await get(e, c, id); if (c === 'clients' && cur?.stripe) d.stripe = cur.stripe;
    if (b.op === 'up') return await merge(e, c, id, d) ? json({ ok: true }) : fail('Not found', 404); await put(e, c, id, d); return json({ ok: true }); }
  return fail('Not found', 404);
}
/* The daily research comes in here, and what the owner decided goes back out. It can add and fill in; it can't undo a decision, send anything or see payments. */
const fed = (e, r) => !!e.IMPORT_KEY && same(enc.encode(r.headers.get('authorization') || ''), enc.encode('Bearer ' + e.IMPORT_KEY));
async function bring(e, r) {
  if (!fed(e, r)) return fail('Not allowed', 401);
  const b = await r.json(), n = { leads: 0, research: 0, filled: 0, checkups: 0, replies: 0, clients: 0 };
  const rows = (k) => (Array.isArray(b[k]) ? b[k] : []).slice(0, 200).filter((x) => x && /^[a-z0-9-]{3,120}$/.test(x.id || '') && JSON.stringify(x).length < 4e4);
  for (const { id, status, note, ...d } of rows('research')) {
    if (!d.name) continue;
    if (await once(e, 'research', id, { ...d, status: ['want', 'passed'].includes(status) ? status : 'new', ...(note ? { note } : {}) })) { n.research++; continue; }
    const o = await get(e, 'research', id); if (o.needsRead && d.needsRead === false) { await merge(e, 'research', id, d); n.filled++; }
  }
  for (const { id, status, sentAt, decidedAt, from, ...d } of rows('leads')) {
    if (!d.name || !await once(e, 'leads', id, { ...d, status: 'new' })) continue; n.leads++;
    const o = await get(e, 'research', from || id); if (o && o.status === 'want') await merge(e, 'research', o.id, { status: 'out', leadId: id });
  }
  for (const x of rows('checkups')) { const o = await get(e, 'checkups', x.id); if (o && o.status === 'new' && x.report && typeof x.report === 'object') { await merge(e, 'checkups', x.id, { report: x.report, status: 'draft' }); n.checkups++; } }
  for (const x of rows('replies')) { const o = await get(e, 'leads', x.id); if (!o || o.status !== 'sent') continue; await merge(e, 'leads', x.id, { status: x.no ? 'no' : 'replied' }); if (!x.no) await once(e, 'people', 'lead-' + x.id, { name: o.name, how: o.contactEmail || o.phone || '', why: clean(x.why, 400), at: iso(), done: false }); n.replies++; }
  for (const x of rows('clients')) { const o = await get(e, 'clients', x.id); if (!o || !o.needsRead) continue; const f = (Array.isArray(x.facts) ? x.facts : []).slice(0, 30).map((y) => ({ k: clean(y.k, 60), v: clean(y.v, 400), s: clean(y.s, 40) })).filter((y) => y.k && y.v); await merge(e, 'clients', x.id, { facts: [...(o.facts || []), ...f], needsRead: false, ...(x.sum ? { sum: clean(x.sum, 300) } : {}) }); n.clients++; }
  return json({ added: n.leads, ...n });
}
async function feedState(e, r) {
  if (!fed(e, r)) return fail('Not allowed', 401);
  const [L, R, K, C, s] = [await list(e, 'leads'), await list(e, 'research'), await list(e, 'checkups'), await list(e, 'clients'), (await get(e, 'settings', 'main')) || {}];
  return json({ at: new Date().toISOString(), settings: Object.fromEntries(['trades', 'area', 'count', 'rtrades', 'rarea', 'rcount'].map((k) => [k, s[k] ?? ''])),
    leads: L.map((x) => ({ id: x.id, name: x.name, town: x.town, status: x.status, ...(x.status === 'sent' ? { contactEmail: x.contactEmail, sentAt: x.sentAt } : {}) })),
    research: R.map((x) => x.status === 'want' || x.needsRead ? x : { id: x.id, name: x.name, town: x.town, trade: x.trade, status: x.status }),
    checkups: K.filter((x) => x.status === 'new').map((x) => Object.fromEntries(['id', 'biz', 'place', 'trade', 'url', 'pays', 'runs', 'dom', 'gbp', 'worry', 'on'].map((k) => [k, x[k] ?? '']))),
    clients: C.map((x) => ({ id: x.id, name: x.biz, ...(x.needsRead ? { needsRead: true, url: x.url, facts: x.facts } : {}) })) });
}

const googleLink = (s) => { try { const u = new URL(s); return u.protocol === 'https:' && ['g.page', 'google.com', 'www.google.com', 'search.google.com', 'maps.google.com', 'maps.app.goo.gl', 'share.google'].includes(u.hostname) ? u.href : ''; } catch { return ''; } };
const HEAD = { 'x-content-type-options': 'nosniff', 'referrer-policy': 'strict-origin-when-cross-origin', 'x-frame-options': 'SAMEORIGIN' };
async function route(r, e, ctx) {
  const url = new URL(r.url), p = url.pathname, post = r.method === 'POST', page = async (f, extra = {}) => { const a = await e.ASSETS.fetch(new Request(url.origin + f)), h = new Headers(a.headers); h.set('cache-control', 'private, no-store'); for (const k in extra) h.set(k, extra[k]); return new Response(a.body, { status: a.status, headers: h }); };
  if (e.SITE_DOMAIN && url.hostname.replace(/^www\./, '') !== e.SITE_DOMAIN && !/^(localhost|127\.0\.0\.1)$|\.workers\.dev$/.test(url.hostname) || e.DEV === '1' && r.headers.get('x-test-host')) { const u = new URL(url); if (e.DEV === '1' && r.headers.get('x-test-host')) u.hostname = r.headers.get('x-test-host'); const a = await clientHost(e, r, u); return a || say('This website is not here yet', 'Please check the address.', '/'); }
  if (e.SITE_DOMAIN && url.hostname === 'www.' + e.SITE_DOMAIN && !post) return Response.redirect('https://' + e.SITE_DOMAIN + p + url.search, 301);
  if (p === '/hooks/stripe' && post) return stripeHook(e, r, url.origin);
  if (p === '/hooks/jobber' && post) return jobberHook(e, r, ctx);
  if (p === '/api/import' && post) return bring(e, r);
  if (p === '/api/feed' && !post) return feedState(e, r);
  if (post && (r.headers.get('origin') !== url.origin || !(r.headers.get('content-type') || '').startsWith('application/json'))) return fail('Not allowed', 403);
  if (p === '/api/login' && post) { const m = clean((await r.json()).mail).toLowerCase(); if (!isMail(m)) return fail('Check your email address.'); if (await tooMany(e, 'in:' + m, 4, 9e5) || await tooMany(e, 'ip:' + (r.headers.get('cf-connecting-ip') || 'x'), 20, 36e5)) return fail('Too many tries. Please wait 15 minutes.', 429);
    if (isAdmin(e, m) || (await list(e, 'clients')).some((c) => c.mail === m)) { const t = await token(e, 'link', m, 9e5); ctx.waitUntil(mail(e, m, 'Your sign-in link', `Use this link to sign in to William & Main. It works once, for 15 minutes.\n\n${url.origin}/in?t=${t}\n\nIf you didn't ask for it, you can ignore this email.`)); } return json({ ok: true }); }
  if (p === '/in') return page('/in', { 'referrer-policy': 'no-referrer' });
  if (p === '/api/in' && post) { const m = await owner(e, 'link', String((await r.json()).t || ''), true); if (!m) return fail('That link has expired or was already used.', 401); return json({ go: isAdmin(e, m) ? '/admin' : '/dashboard' }, 200, { 'set-cookie': setC('wm', await token(e, 'session', m, 30 * DAY), 30 * 86400, url) }); }
  if (p === '/api/out' && post) { await e.DB.prepare('DELETE FROM tokens WHERE hash=?').bind(await hash(cookie(r, 'wm') || '-')).run(); return json({ ok: true }, 200, { 'set-cookie': setC('wm', '', 0, url) }); }
  if (p === '/api/checkout' && post) return checkout(e, r, url, await r.json());
  if (p === '/api/review' && post) return reviewAsk(e, r, await r.json());
  if (p === '/api/review/run' && post) return reviewStream(e, ctx, clean((await r.json()).id, 40), url.origin);
  if (p.startsWith('/review/')) { const [id, pic] = p.slice(8).split('/'), c = /^[\w-]{20,40}$/.test(id) && await get(e, 'reviews', id); if (!c || c.status !== 'done') return say('This review isn\'t here', 'It may still be on its way to your email.', '/review'); if (pic) { const s = ['phone', 'desk'].includes(pic) && await get(e, 'shots', id + '-' + pic); return s ? new Response(un64(s.d), { headers: { 'content-type': 'image/jpeg', 'cache-control': 'private, max-age=86400', 'x-robots-tag': 'noindex' } }) : fail('Not found', 404); } const set = (await get(e, 'settings', 'main')) || {}; return new Response(reviewPage(c, { from: set.from, address: set.address, phone: '/review/' + id + '/phone', desk: c.desk ? '/review/' + id + '/desk' : '', face: '@font-face{font-family:"Hanken Grotesk";font-weight:100 900;src:url(/hanken.woff2)}' }), { headers: { 'content-type': 'text/html;charset=utf-8', 'cache-control': 'private, no-store', 'x-robots-tag': 'noindex', 'referrer-policy': 'no-referrer' } }); }
  if (p === '/api/want' && post) return wants(e, r, url, await r.json());
  if (p === '/api/checkup' && post) return checkupPay(e, r, url, await r.json());
  if (p.startsWith('/report/')) { const id = p.slice(8), set = (await get(e, 'settings', 'main')) || {}, c = /^[\w-]{10,140}$/.test(id) && await get(e, 'checkups', id); return c && c.status === 'sent' ? new Response(report(c, { from: set.from, address: set.address, face: '@font-face{font-family:"Hanken Grotesk";font-weight:100 900;src:url(/hanken.woff2)}' }), { headers: { 'content-type': 'text/html;charset=utf-8', 'x-robots-tag': 'noindex, nofollow', 'referrer-policy': 'no-referrer', 'cache-control': 'private, no-store' } }) : say("That report isn't here", 'Check the link in your email, or reply to it and we will help.', '/'); }
  if (p === '/api/start' && post) { const t = String((await r.json()).t || ''); return await owner(e, 'intake', t) ? json({ ok: true }, 200, { 'set-cookie': setC('wm_i', t, 60 * 86400, url) }) : fail('This link has expired.', 401); }
  if (p === '/api/intake') return intake(e, r, post ? await r.json() : null);
  if (p === '/api/book' && post) return book(e, r, await r.json());
  if (p === '/api/slots') return json({ taken: (await e.DB.prepare("SELECT id FROM docs WHERE coll='bookings'").all()).results.map((x) => +x.id) });
  if (p.startsWith('/f/')) return photo(e, p.slice(3));
  if (p === '/terms' || p === '/privacy') return new Response(legal(p.slice(1), (await get(e, 'settings', 'main')) || {}), { headers: { 'content-type': 'text/html;charset=utf-8', 'cache-control': 'public, max-age=300' } });
  if (p === '/api/open') { const s = (await get(e, 'settings', 'main')) || {}; return json({ pay: await openFor(e, r, s), test: !liveKey(e) && e.DEV !== '1', calls: callsOk(e, s), left: await left(e), review: reviewOn(e), mail: s.from || '', card: !!(e.STRIPE_SECRET_KEY && e.STRIPE_PUBLISHABLE_KEY) }); }
  if (p === '/api/site-test' && post) return json({ say: 'This is your preview, so nothing was sent. On the live site, it lands in your dashboard and your email.' });
  if (p.startsWith('/preview/')) { const l = await get(e, 'leads', p.slice(9)); return l && !['skipped', 'no'].includes(l.status) ? new Response(site(l), { headers: { 'content-type': 'text/html;charset=utf-8', 'x-robots-tag': 'noindex, nofollow', 'cache-control': 'public, max-age=300' } }) : say('This preview is no longer here', 'Email us if you would like to see it again.', '/'); }
  /* Review stands and cards carry these links, so where one goes can change without reprinting it. */
  if (p.startsWith('/r/')) { const n = p.slice(3).toLowerCase(), c = /^[a-z0-9]{1,12}$/.test(n) && (await list(e, 'clients')).find((x) => (x.tag || '').toLowerCase().split(/[\s,]+/).includes(n)), to = c && googleLink(c.review); return to ? new Response(null, { status: 302, headers: { location: to, 'cache-control': 'no-store', 'x-robots-tag': 'noindex' } }) : say("This one isn't set up yet", 'Please ask the business for their review link.', '/'); }
  const w = await who(e, r);
  if (p.startsWith('/site/')) return await clientPreview(e, url, w) || Response.redirect(url.origin + '/login', 302);
  if (p.startsWith('/jobber/')) return jobberPages(e, r, url, w);
  if (p.startsWith('/api/admin/')) return isAdmin(e, w) ? admin(e, r, url, p.slice(11)) : fail('Sign in first', 401);
  if (p === '/admin' || p === '/admin.html') return isAdmin(e, w) ? page('/admin') : Response.redirect(url.origin + '/login', 302);
  if (p === '/studio' || p === '/studio.html') return isAdmin(e, w) ? page('/studio') : Response.redirect(url.origin + '/login', 302);
  if (p === '/api/me') { const x = await me(e, w); if (!x) return fail('Sign in first', 401); return json(x.d, 200, x.c.stripe ? { 'set-cookie': setC('wm_i', await token(e, 'intake', x.c.id, DAY), 86400, url) } : {}); }
  if (p === '/api/my/extend' && post) { const c = w && (await list(e, 'clients')).find((x) => x.mail === w); return c ? extend(e, c, await r.json()) : fail('Sign in first', 401); }
  if (/^\/api\/my\/(request|approve|billing)$/.test(p) && post) return clientDo(e, r, url, w, p.slice(8));
  if (p === '/api/ask' && post) { const c = w && (await list(e, 'clients')).find((x) => x.mail === w), t = clean((await r.json()).text, 1000); if (!c) return fail('Sign in first', 401); if (!t) return fail('Tell us what to change.'); if (await tooMany(e, 'ask:' + c.id, 20, DAY)) return fail('That is a lot for one day. Please email us.', 429); await put(e, 'people', 'ask-' + now(), { name: c.biz, how: c.phone || c.mail, why: 'Asked for a change: ' + t, at: iso(), done: false }); await mail(e, e.ADMIN_EMAIL, c.biz + ' asked for a change', t); return json({ ok: true }); }
  if (p === '/dashboard' || p === '/dashboard.html') return isAdmin(e, w) ? Response.redirect(url.origin + '/admin', 302) : w ? page('/dashboard') : Response.redirect(url.origin + '/login', 302);
  if (p.startsWith('/api/')) return fail('Not found', 404);
  return e.ASSETS.fetch(r);
}
export default { async scheduled(ev, e) { try { await reviewTimer(e, e.SITE_URL || ''); } catch (x) { console.log('timer', x.message); } }, async fetch(r, e, ctx) { let a; try { a = await route(r, e, ctx); } catch (x) { console.log('error', x.message); a = fail('Something went wrong on our side. Please try again.', 500); } const h = new Headers(a.headers); for (const k in HEAD) if (!h.has(k)) h.set(k, HEAD[k]); return new Response(a.body, { status: a.status, headers: h }); } };
