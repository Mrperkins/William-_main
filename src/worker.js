import { price, SV, TAP, CHECKUP, CREDIT_DAYS } from './prices.js';
import { report } from './report.js';
import { site } from './preview.js';
import { SECTIONS } from './questions.js';

const COLLS = ['research', 'checkups', 'leads', 'clients', 'work', 'people', 'payments', 'settings'];
const DAY = 864e5, enc = new TextEncoder(), now = () => Date.now(), iso = (t = now()) => new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Chicago', year: 'numeric', month: '2-digit', day: '2-digit' }).format(t);
const json = (o, s = 200, h = {}) => new Response(JSON.stringify(o), { status: s, headers: { 'content-type': 'application/json', 'cache-control': 'no-store', ...h } });
const fail = (m, s = 400) => json({ error: m }, s);
const b64 = (b) => btoa(String.fromCharCode(...new Uint8Array(b))), un64 = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
const rand = () => b64(crypto.getRandomValues(new Uint8Array(32))).replace(/[+/=]/g, (c) => ({ '+': '-', '/': '_', '=': '' })[c]);
const hash = async (s) => b64(await crypto.subtle.digest('SHA-256', enc.encode(s)));
const mac = async (k, s) => new Uint8Array(await crypto.subtle.sign('HMAC', await crypto.subtle.importKey('raw', enc.encode(k), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']), enc.encode(s)));
const same = (a, b) => a.length === b.length && a.reduce((t, x, i) => t | (x ^ b[i]), 0) === 0;
const clean = (v, n = 200) => String(v ?? '').replace(/[\u0000-\u0008\u000b-\u001f]/g, '').trim().slice(0, n), isMail = (s) => /^[^\s@<>,;"]+@[^\s@<>,;"]+\.[^\s@<>,;"]+$/.test(s);
const slug = (s) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 50) || 'client';
const cookie = (r, n) => (r.headers.get('cookie') || '').split(/;\s*/).map((x) => x.split('=')).find((x) => x[0] === n)?.[1] || '';
const setC = (n, v, age, url) => `${n}=${v}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${age}${url.protocol === 'https:' ? '; Secure' : ''}`;
const usd = (n) => '$' + Number(n).toLocaleString('en-US');

/* Stored records */
const put = (e, c, id, d) => e.DB.prepare('INSERT INTO docs(coll,id,json,at) VALUES(?,?,?,?) ON CONFLICT(coll,id) DO UPDATE SET json=excluded.json,at=excluded.at').bind(c, id, JSON.stringify(d), now()).run();
const once = async (e, c, id, d) => (await e.DB.prepare('INSERT OR IGNORE INTO docs(coll,id,json,at) VALUES(?,?,?,?)').bind(c, id, JSON.stringify(d), now()).run()).meta.changes > 0;
const get = async (e, c, id) => { const r = await e.DB.prepare('SELECT json FROM docs WHERE coll=? AND id=?').bind(c, id).first(); return r && { ...JSON.parse(r.json), id }; };
const list = async (e, c) => (await e.DB.prepare('SELECT id,json FROM docs WHERE coll=?').bind(c).all()).results.map((r) => ({ ...JSON.parse(r.json), id: r.id }));
const merge = async (e, c, id, d) => { const o = await get(e, c, id); if (!o) return false; const n = { ...o, ...d }; delete n.id; await put(e, c, id, n); return true; };
const tooMany = async (e, k, max, ms) => { const t = now(); await e.DB.prepare('DELETE FROM hits WHERE exp<?').bind(t).run(); const r = await e.DB.prepare('INSERT INTO hits(k,n,exp) VALUES(?,1,?) ON CONFLICT(k) DO UPDATE SET n=n+1 RETURNING n').bind(k, t + ms).first(); return r.n > max; };

/* Tokens: only a fingerprint is stored */
const token = async (e, kind, who, ms) => { const t = rand(); await e.DB.prepare('INSERT INTO tokens(hash,kind,who,exp) VALUES(?,?,?,?)').bind(await hash(t), kind, who, now() + ms).run(); return t; };
const owner = async (e, kind, t, use) => { if (!t) return null; const h = await hash(t), q = use ? 'DELETE FROM tokens WHERE hash=? AND kind=? AND exp>? RETURNING who' : 'SELECT who FROM tokens WHERE hash=? AND kind=? AND exp>?'; return (await e.DB.prepare(q).bind(h, kind, now()).first())?.who || null; };
const who = async (e, r) => owner(e, 'session', cookie(r, 'wm'));
const isAdmin = (e, w) => !!w && !!e.ADMIN_EMAIL && w === e.ADMIN_EMAIL.toLowerCase();

/* Jobber keys are kept locked with SECRET_KEY */
const key = async (e) => crypto.subtle.importKey('raw', await crypto.subtle.digest('SHA-256', enc.encode(e.SECRET_KEY)), 'AES-GCM', false, ['encrypt', 'decrypt']);
const lock = async (e, o) => { const iv = crypto.getRandomValues(new Uint8Array(12)); return b64(iv) + '.' + b64(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, await key(e), enc.encode(JSON.stringify(o)))); };
const unlock = async (e, s) => { const [iv, d] = s.split('.').map(un64); return JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv }, await key(e), d))); };

async function mail(e, to, subject, text) {
  if (!e.EMAIL_KEY || !e.EMAIL_FROM) { if (e.DEV === '1') console.log('EMAIL to ' + to + '\n' + subject + '\n' + text); return false; }
  const r = await fetch((e.EMAIL_API || 'https://api.resend.com') + '/emails', { method: 'POST', headers: { authorization: 'Bearer ' + e.EMAIL_KEY, 'content-type': 'application/json' }, body: JSON.stringify({ from: 'William & Main <' + e.EMAIL_FROM + '>', to: [to], subject, text, reply_to: e.EMAIL_FROM }) });
  if (!r.ok) console.log('email failed', r.status); return r.ok;
}
const flat = (o, p = '', out = new URLSearchParams()) => { for (const k in o) { const n = p ? `${p}[${k}]` : k, v = o[k]; if (v && typeof v === 'object') flat(v, n, out); else if (v !== undefined) out.append(n, v); } return out; };
async function stripe(e, path, body, idem) {
  const r = await fetch((e.STRIPE_API || 'https://api.stripe.com') + '/v1/' + path, { method: body ? 'POST' : 'GET', headers: { authorization: 'Bearer ' + e.STRIPE_SECRET_KEY, ...(body ? { 'content-type': 'application/x-www-form-urlencoded' } : {}), ...(idem ? { 'idempotency-key': idem } : {}) }, body: body && flat(body).toString() });
  const d = await r.json(); if (!r.ok) { console.log('stripe', r.status, d.error?.code || d.error?.type); throw Error('stripe'); } return d;
}

/* Sign-up and payment */
const credit = async (e, m) => (await list(e, 'checkups')).find((c) => c.mail === m && c.paid && !c.used && now() < Date.parse(c.sent || iso()) + (CREDIT_DAYS + 1) * DAY);
async function checkupPay(e, r, url, b) {
  if (!e.STRIPE_SECRET_KEY || !e.STRIPE_PUBLISHABLE_KEY) return fail("Online payment isn't open yet. Email us and we'll get you started.", 503);
  const f = {}; for (const k of ['biz', 'owner', 'phone', 'place', 'trade', 'url', 'runs', 'dom', 'gbp']) f[k] = clean(b[k]); f.pays = clean(b.pays, 1500); f.worry = clean(b.worry, 1500); f.mail = clean(b.mail).toLowerCase();
  if (!f.biz || !f.owner || !f.place) return fail('Add your name, business name, and town and state.'); if (!isMail(f.mail)) return fail('Check your email address.');
  if (await tooMany(e, 'pay:' + (r.headers.get('cf-connecting-ip') || 'x'), 20, 36e5)) return fail('Too many tries. Please wait an hour, or email us.', 429);
  const id = slug(f.biz) + '-' + rand().slice(0, 22).toLowerCase().replace(/[^a-z0-9]/g, 'x'); await put(e, 'asks', id, { ...f, at: iso() });
  const s = await stripe(e, 'checkout/sessions', { ui_mode: 'embedded_page', mode: 'payment', customer_email: f.mail, client_reference_id: id, line_items: { 0: { quantity: 1, price_data: { currency: 'usd', unit_amount: CHECKUP * 100, product_data: { name: 'William & Main: Marketing checkup' } } } }, metadata: { checkup: id }, return_url: url.origin + '/checkup?done=1' }, id);
  return json({ clientSecret: s.client_secret, publishableKey: e.STRIPE_PUBLISHABLE_KEY });
}
async function checkupPaid(e, s, origin) {
  const id = s.metadata.checkup, u = await get(e, 'asks', id); if (!u || s.payment_status !== 'paid') return; const { id: _, at, ...f } = u;
  await once(e, 'payments', id + '-checkup', { client: id, who: f.biz, amount: CHECKUP, kind: 'once', at: iso() });
  if (!await once(e, 'checkups', id, { ...f, on: iso(), paid: true, used: false, status: 'new' })) return;
  await mail(e, f.mail, 'Your marketing checkup', `Hello ${f.owner.split(' ')[0]},\n\nThank you. Your payment of ${usd(CHECKUP)} went through, and we're starting on the checkup for ${f.biz}.\n\nYour report will arrive by email within five business days. If you remember another bill or have a question you want answered, reply to this email.\n\nWilliam & Main`);
  await mail(e, e.ADMIN_EMAIL, `New checkup: ${f.biz}, ${f.place}`, `${f.owner} paid ${usd(CHECKUP)} for a marketing checkup. The report is due in five business days.\n\nWebsite: ${f.url || 'None given'}\nEmail: ${f.mail}\n\nOpen the portal: ${origin}/admin`);
}
async function checkout(e, r, url, b) {
  if (!e.STRIPE_SECRET_KEY || !e.STRIPE_PUBLISHABLE_KEY) return fail("Online payment isn't open yet. Email us and we'll get you started.", 503);
  const p = price(b.svc), f = {}; for (const k of ['biz', 'owner', 'place', 'trade', 'phone', 'best', 'url']) f[k] = clean(b[k]); f.mail = clean(b.mail).toLowerCase();
  if (!p) return fail('Choose at least one service.'); const add = b.tap === true && !p.tap ? TAP : 0; if (!f.biz || !f.owner || !f.phone) return fail('Add your name, business name and phone number.'); if (!isMail(f.mail)) return fail('Check your email address.'); if (b.agree !== true) return fail('Please agree to the monthly price first.');
  if (await tooMany(e, 'pay:' + (r.headers.get('cf-connecting-ip') || 'x'), 20, 36e5)) return fail('Too many tries. Please wait an hour, or email us.', 429);
  const id = slug(f.biz) + '-' + rand().slice(0, 8).toLowerCase().replace(/[^a-z0-9]/g, 'x'), back = await token(e, 'intake', id, 60 * DAY), item = (name, amt, rec) => ({ quantity: 1, price_data: { currency: 'usd', unit_amount: amt * 100, product_data: { name }, ...(rec ? { recurring: { interval: 'month' } } : {}) } });
  const had = await credit(e, f.mail), off = had ? Math.min(CHECKUP, p.fee) : 0, due = p.fee - off;
  await put(e, 'signups', id, { ...f, svc: p.svc, buy: p.name, mo: p.mo, fee: due, off, had: off ? had.id : '', tap: p.tap || !!add, tapFee: add, at: iso(), agreed: new Date().toISOString() });
  const s = await stripe(e, 'checkout/sessions', { ui_mode: 'embedded_page', mode: 'subscription', customer_email: f.mail, client_reference_id: id, line_items: { 0: item('William & Main: ' + p.name, p.mo, 1), ...(due ? { 1: item(off ? 'One-time setup, less your ' + usd(off) + ' checkup' : 'One-time setup', due) } : {}), ...(add ? { 2: item('Tap-to-review set', add) } : {}) }, subscription_data: { trial_period_days: 30, metadata: { signup: id } }, metadata: { signup: id }, return_url: url.origin + '/welcome?session_id={CHECKOUT_SESSION_ID}' }, id);
  return json({ clientSecret: s.client_secret, publishableKey: e.STRIPE_PUBLISHABLE_KEY, off }, 200, { 'set-cookie': setC('wm_i', back, 60 * 86400, url) });
}
async function paid(e, s, origin) {
  if (s.metadata?.checkup) return checkupPaid(e, s, origin);
  const id = s.metadata?.signup, u = id && await get(e, 'signups', id); if (!u || !['paid', 'no_payment_required'].includes(s.payment_status)) return;
  const acc = { google: 'Google listing', site: 'Web address', booking: 'Jobber', ads: 'Google Ads' }, c = { biz: u.biz, owner: u.owner, place: u.place, trade: u.trade, phone: u.phone, mail: u.mail, best: u.best, url: u.url, on: iso(), svc: u.svc, buy: u.buy, mo: u.mo, fee: u.fee, tap: !!u.tap, review: '', tag: '', status: 'setup', fresh: true, facts: [], access: u.svc.filter((x) => acc[x]).map((x) => ({ k: acc[x], v: 'Not yet' })), extra: [], sum: '', note: '', needsRead: !!u.url, stripe: { customer: s.customer || '', sub: s.subscription || '' } };
  const one = u.fee + (u.tapFee || 0); if (one) await once(e, 'payments', id + '-setup', { client: id, amount: one, kind: 'once', at: iso() });
  if (!await once(e, 'clients', id, c)) return; if (u.had) await merge(e, 'checkups', u.had, { used: true });
  const link = origin + '/welcome?t=' + await token(e, 'intake', id, 60 * DAY);
  await mail(e, u.mail, 'Welcome to William & Main', `Hello ${u.owner.split(' ')[0]},\n\nThank you for signing up. ${one ? `Your payment of ${usd(one)} went through${u.tapFee ? ', including your tap-to-review set' : ''}. ` : ''} Your monthly price of ${usd(u.mo)} starts in 30 days.\n\nThe next step is a few short questions about ${u.biz}. Your answers save as you go, and you can skip anything you don't know:\n${link}\n\nWilliam & Main`);
  await mail(e, e.ADMIN_EMAIL, `New sign-up: ${u.biz}, ${u.place}`, `${u.owner} from ${u.place} signed up for ${u.buy}.\n\n${usd(u.fee)} setup${u.off ? ' (after a ' + usd(u.off) + ' checkup credit)' : ''}${u.tapFee ? ' and a $' + u.tapFee + ' tap-to-review set' : ''}, then ${usd(u.mo)} a month.\nPhone: ${u.phone}\nEmail: ${u.mail}\nBest time: ${u.best || 'Not given'}\nWebsite: ${u.url || 'None given'}\n\nOpen the portal: ${origin}/admin`);
}
async function stripeHook(e, r, origin) {
  const raw = await r.text(), sig = Object.groupBy((r.headers.get('stripe-signature') || '').split(',').map((x) => x.split('=')), (x) => x[0]), t = sig.t?.[0]?.[1];
  if (!e.STRIPE_WEBHOOK_SECRET || !t || Math.abs(now() / 1000 - t) > 300) return fail('bad signature');
  const want = [...await mac(e.STRIPE_WEBHOOK_SECRET, t + '.' + raw)].map((x) => x.toString(16).padStart(2, '0')).join('');
  if (!(sig.v1 || []).some((x) => same(enc.encode(x[1] || ''), enc.encode(want)))) return fail('bad signature');
  const ev = JSON.parse(raw), o = ev.data.object, sub = o.parent?.subscription_details?.subscription || o.subscription, find = async () => sub && (await list(e, 'clients')).find((c) => c.stripe?.sub === sub);
  if (ev.type === 'checkout.session.completed' || ev.type === 'checkout.session.async_payment_succeeded') await paid(e, o, origin);
  else if (ev.type === 'invoice.paid' && o.billing_reason !== 'subscription_create' && o.amount_paid > 0) { const c = await find(); if (c) await once(e, 'payments', o.id, { client: c.id, amount: o.amount_paid / 100, kind: 'monthly', at: iso() }); }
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

/* Booking a call. The same shift pattern as the calendar on the page. */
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
  if (path === 'status') return json({ email: !!(e.EMAIL_KEY && e.EMAIL_FROM), stripe: !!(e.STRIPE_SECRET_KEY && e.STRIPE_PUBLISHABLE_KEY && e.STRIPE_WEBHOOK_SECRET), jobber: !!(e.JOBBER_CLIENT_ID && e.JOBBER_CLIENT_SECRET && e.JOBBER_VERSION && e.SECRET_KEY), live: !/^sk_test|^rk_test/.test(e.STRIPE_SECRET_KEY || 'sk_test') });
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
  if (p === '/api/checkup' && post) return checkupPay(e, r, url, await r.json());
  if (p.startsWith('/report/')) { const id = p.slice(8), set = (await get(e, 'settings', 'main')) || {}, c = /^[\w-]{10,140}$/.test(id) && await get(e, 'checkups', id); return c && c.status === 'sent' ? new Response(report(c, { from: set.from, address: set.address, face: '@font-face{font-family:"Hanken Grotesk";font-weight:100 900;src:url(/hanken.woff2)}' }), { headers: { 'content-type': 'text/html;charset=utf-8', 'x-robots-tag': 'noindex, nofollow', 'referrer-policy': 'no-referrer', 'cache-control': 'private, no-store' } }) : say("That report isn't here", 'Check the link in your email, or reply to it and we will help.', '/'); }
  if (p === '/api/start' && post) { const t = String((await r.json()).t || ''); return await owner(e, 'intake', t) ? json({ ok: true }, 200, { 'set-cookie': setC('wm_i', t, 60 * 86400, url) }) : fail('This link has expired.', 401); }
  if (p === '/api/intake') return intake(e, r, post ? await r.json() : null);
  if (p === '/api/book' && post) return book(e, r, await r.json());
  if (p === '/api/slots') return json({ taken: (await e.DB.prepare("SELECT id FROM docs WHERE coll='bookings'").all()).results.map((x) => +x.id) });
  if (p.startsWith('/preview/')) { const l = await get(e, 'leads', p.slice(9)); return l && !['skipped', 'no'].includes(l.status) ? new Response(site(l), { headers: { 'content-type': 'text/html;charset=utf-8', 'x-robots-tag': 'noindex, nofollow', 'cache-control': 'public, max-age=300' } }) : say('This preview is no longer here', 'Email us if you would like to see it again.', '/'); }
  /* Review stands and cards carry these links, so where one goes can change without reprinting it. */
  if (p.startsWith('/r/')) { const n = p.slice(3).toLowerCase(), c = /^[a-z0-9]{1,12}$/.test(n) && (await list(e, 'clients')).find((x) => (x.tag || '').toLowerCase().split(/[\s,]+/).includes(n)), to = c && googleLink(c.review); return to ? new Response(null, { status: 302, headers: { location: to, 'cache-control': 'no-store', 'x-robots-tag': 'noindex' } }) : say("This one isn't set up yet", 'Please ask the business for their review link.', '/'); }
  const w = await who(e, r);
  if (p.startsWith('/jobber/')) return jobberPages(e, r, url, w);
  if (p.startsWith('/api/admin/')) return isAdmin(e, w) ? admin(e, r, url, p.slice(11)) : fail('Sign in first', 401);
  if (p === '/admin' || p === '/admin.html') return isAdmin(e, w) ? page('/admin') : Response.redirect(url.origin + '/login', 302);
  if (p === '/api/me') { const c = w && (await list(e, 'clients')).find((x) => x.mail === w); if (!c) return fail('Sign in first', 401); const s = await get(e, 'intake', c.id), h = c.stripe ? { 'set-cookie': setC('wm_i', await token(e, 'intake', c.id, DAY), 86400, url) } : {};
    return json({ biz: c.biz, live: c.status === 'live', asked: !c.stripe || !!s?.done, jobber: c.access?.find((x) => x.k === 'Jobber')?.v, svc: c.svc.map((x) => SV[x][0]), buy: c.buy, mo: c.mo, fee: c.fee, first: new Intl.DateTimeFormat('en-US', { timeZone: 'UTC', month: 'long', day: 'numeric' }).format(Date.parse(c.on) + 30 * DAY) }, 200, h); }
  if (p === '/api/ask' && post) { const c = w && (await list(e, 'clients')).find((x) => x.mail === w), t = clean((await r.json()).text, 1000); if (!c) return fail('Sign in first', 401); if (!t) return fail('Tell us what to change.'); if (await tooMany(e, 'ask:' + c.id, 20, DAY)) return fail('That is a lot for one day. Please email us.', 429); await put(e, 'people', 'ask-' + now(), { name: c.biz, how: c.phone || c.mail, why: 'Asked for a change: ' + t, at: iso(), done: false }); await mail(e, e.ADMIN_EMAIL, c.biz + ' asked for a change', t); return json({ ok: true }); }
  if (p === '/dashboard' || p === '/dashboard.html') return isAdmin(e, w) ? Response.redirect(url.origin + '/admin', 302) : w ? page('/dashboard') : Response.redirect(url.origin + '/login', 302);
  if (p.startsWith('/api/')) return fail('Not found', 404);
  return e.ASSETS.fetch(r);
}
export default { async fetch(r, e, ctx) { let a; try { a = await route(r, e, ctx); } catch (x) { console.log('error', x.message); a = fail('Something went wrong on our side. Please try again.', 500); } const h = new Headers(a.headers); for (const k in HEAD) if (!h.has(k)) h.set(k, HEAD[k]); return new Response(a.body, { status: a.status, headers: h }); } };
