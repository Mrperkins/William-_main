/* Everything a client gets: their real website, the requests it brings in, their dashboard and their monthly report. */
import { site } from './preview.js';
import { SV, price, TERMS } from './prices.js';
import { email } from './emails.js';
import { DAY, clean, fail, get, isAdmin, isMail, iso, json, list, mail, merge, now, once, put, rand, token, tooMany, usd, un64, b64, stripe, hash } from './core.js';

/* Stripe's billing page: change a card and see invoices. Cancelling stays a message to us, so nobody loses a site by a stray tap.
   Made once for each Stripe key, so test and live each get their own. */
const billingPage = async (e, url) => {
  const id = 'billing-' + (await hash(e.STRIPE_SECRET_KEY)).slice(0, 16), had = await get(e, 'bits', id); if (had?.conf) return had.conf;
  const x = await stripe(e, 'billing_portal/configurations', { business_profile: { privacy_policy_url: url.origin + '/privacy', terms_of_service_url: url.origin + '/terms' }, features: { payment_method_update: { enabled: true }, invoice_history: { enabled: true }, customer_update: { enabled: true, allowed_updates: ['email', 'address', 'phone'] }, subscription_cancel: { enabled: false } } });
  await put(e, 'bits', id, { conf: x.id }); return x.id;
};
const PAGES = ['services', 'gallery', 'book', 'visit'];
const ZONES = { Eastern: 'America/New_York', Central: 'America/Chicago', Mountain: 'America/Denver', Arizona: 'America/Phoenix', Pacific: 'America/Los_Angeles', Alaska: 'America/Anchorage', Hawaii: 'Pacific/Honolulu' };
const parts = (z, t = now()) => Object.fromEntries(new Intl.DateTimeFormat('en-US', { timeZone: z || 'America/Chicago', hourCycle: 'h23', year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric' }).formatToParts(t).map((x) => [x.type, +x.value]));
/* The business's own clock, so "today" is right for them wherever the server is. */
const wall = (z) => { const p = parts(z); return Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute); };
const nice = (d) => new Intl.DateTimeFormat('en-US', { timeZone: 'UTC', weekday: 'long', month: 'long', day: 'numeric' }).format(Date.parse(d));
const clock = (n) => { const x = Math.floor(n / 60), m = n % 60; return (x % 12 || 12) + (m ? ':' + String(m).padStart(2, '0') : '') + (x < 12 ? ' am' : ' pm'); };
const html = (t, h = {}) => new Response(t, { headers: { 'content-type': 'text/html;charset=utf-8', ...h } });
const mine = async (e, w) => w && (await list(e, 'clients')).find((c) => c.mail === w);
const takenBy = async (e, id) => (await e.DB.prepare("SELECT id FROM docs WHERE coll='slots' AND id LIKE ?").bind(id + '/%').all()).results.map((x) => x.id.slice(id.length + 1));

/* ---- Their website ---- */
async function pageOf(e, s, page, o) {
  return site(s, wall(s.tz), { page, taken: await takenBy(e, s.id), ...o });
}
/* A visitor on a client's own web address. Only that client's site answers here: no portal, no other client. */
export async function clientHost(e, r, url) {
  const host = url.hostname.replace(/^www\./, ''), s = (await list(e, 'sites')).find((x) => x.status === 'live' && x.domain === host); if (!s) return null;
  const p = url.pathname.replace(/\/$/, '') || '/', origin = 'https://' + s.domain;
  if (p.startsWith('/f/')) return photo(e, p.slice(3));
  if (/^\/(fonts|img)\//.test(p)) return e.ASSETS.fetch(r);
  if (p === '/robots.txt') return new Response('User-agent: *\nAllow: /\nSitemap: ' + origin + '/sitemap.xml\n', { headers: { 'content-type': 'text/plain' } });
  if (p === '/sitemap.xml') return new Response('<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">' + ['', ...PAGES.filter((x) => x !== 'gallery' || (s.photos || []).length > 2)].map((x) => '<url><loc>' + origin + '/' + x + '</loc></url>').join('') + '</urlset>', { headers: { 'content-type': 'application/xml' } });
  if (p === '/api/request' && r.method === 'POST') return ask(e, r, url, s);
  const page = p === '/' ? 'home' : p.slice(1); if (page !== 'home' && !PAGES.includes(page)) return Response.redirect(url.origin + '/', 302);
  return html(await pageOf(e, s, page, { base: '', post: '/api/request', index: true, origin }), { 'cache-control': 'public, max-age=60' });
}
/* The same site before it goes live, for the client and the owner only. */
export async function clientPreview(e, url, w) {
  const [, , id, page = 'home'] = url.pathname.split('/'), s = await get(e, 'sites', id || ''), c = s && await get(e, 'clients', id);
  if (!s || !c || !(isAdmin(e, w) || c.mail === w)) return null;
  return html(await pageOf(e, s, PAGES.includes(page) ? page : 'home', { base: '/site/' + id, post: '/api/site-test', index: false, origin: url.origin + '/site/' + id }), { 'cache-control': 'private, no-store', 'x-robots-tag': 'noindex' });
}
/* Someone filled in the form on a client's website. */
async function ask(e, r, url, s) {
  const b = await r.json(), ip = r.headers.get('cf-connecting-ip') || 'x', name = clean(b.name, 120), phone = clean(b.phone, 40), from = clean(b.mail, 160).toLowerCase();
  if (b.hp) return json({ say: 'Thank you. We have it.' });
  if (!name || phone.replace(/\D/g, '').length < 7) return fail('Add your name and phone number.'); if (from && !isMail(from)) return fail('Check your email address, or leave it empty.');
  if (await tooMany(e, 'rq:' + ip, 6, 36e5) || await tooMany(e, 'rqs:' + s.id, 200, DAY)) return fail('That is a lot of requests. Please call us instead.', 429);
  const lines = (Array.isArray(b.lines) ? b.lines : []).slice(0, 14).map((x) => [clean(x?.[0], 80), clean(x?.[1], 1200)]).filter((x) => x[0] && x[1]), c = await get(e, 'clients', s.id);
  let day = '', time = null;
  if (b.day) {
    /* The site itself decides what is open: hours, notice, daily limit, holidays and times already taken. */
    day = clean(b.day, 10); time = +b.time; const open = await pageOf(e, s, 'book', { only: true });
    if (!open[day]?.includes(time) || !await once(e, 'slots', s.id + '/' + day + ' ' + time, { name, at: now() })) return fail('Someone just took that time. Please pick another.', 409);
  }
  const id = s.id + '-' + now().toString(36) + rand().slice(0, 4).toLowerCase().replace(/[^a-z0-9]/g, 'x'), when = day ? nice(day) + ' at ' + clock(time) : '';
  await put(e, 'requests', id, { client: s.id, name, phone, mail: from, lines, day, time, at: now(), hour: parts(s.tz).hour, status: 'new', value: 0 });
  if (c) { const link = (e.SITE_URL || 'https://' + (e.SITE_DOMAIN || url.host)) + '/dashboard#requests', rows = [['Name', name], ['Phone', phone], ...(from ? [['Email', from]] : []), ...(when ? [['Wants', when]] : []), ...lines]; await mail(e, c.mail, 'New request from your website: ' + name, rows.map((x) => x.join(': ')).join('\n') + '\n\nCall them back soon. The first business to answer usually gets the job.\n\n' + link, email({ origin: new URL(link).origin, title: name + ' sent a request', lines: ['It came in through your website. Call them back soon.'], rows, button: ['Open your dashboard', link] }), from || undefined); }
  return json({ say: `Thank you, ${name.split(' ')[0]}. ${s.name} has your request${when ? ' for ' + when : ''}, and will call or email to confirm.` });
}

/* ---- Photos. They are shrunk in the browser before they get here. ---- */
export async function photo(e, id) {
  const f = /^[a-z0-9-]{10,80}$/.test(id) && await get(e, 'files', id); if (!f) return new Response('Not found', { status: 404 });
  return new Response(un64(f.data), { headers: { 'content-type': f.type, 'cache-control': 'public, max-age=31536000, immutable', 'x-content-type-options': 'nosniff' } });
}

/* ---- The owner's side: build it, ask the client, put it live, report on it ---- */
const NUM = { 'Same day is fine': 1, 'One day': 1, 'Two days': 2, 'Three days or more': 3 };
async function fill(e, id) {
  const c = await get(e, 'clients', id), a = ((await get(e, 'intake', id)) || {}).a || {}, rows = Array.isArray(a.svc) ? a.svc.filter((x) => x[0]) : [], shop = a.showaddr && !a.showaddr.startsWith('No');
  return { name: a.dba || c.biz, kind: a.trade || c.trade || '', town: c.place || '', phone: a.pubphone || c.phone || '', address: shop ? a.addr || '' : '', tz: ZONES[a.tz] || 'America/Chicago', headline: '', intro: '', services: rows.map((x) => [x[0], '', /^\$?\d/.test(x[1] || '') ? (x[1][0] === '$' ? x[1] : '$' + x[1]) : ''].join('|').replace(/\|+$/, '')), facts: [a.since && 'Since ' + a.since, a.lic && 'Licensed', /insured/i.test(a.ins || '') && !/no/i.test(a.ins || '') && 'Insured'].filter(Boolean), about: [a.story, a.why].filter(Boolean).join(' '), hours: Array.isArray(a.hrs) ? a.hrs.filter((x) => x[1]).map((x) => x[0] + ' ' + x[1]).join(', ') : '', lead: NUM[a.lead] || 1, max: +a.max || 0, blink: /^https:\/\//.test(a.blink || '') ? a.blink : '' };
}
const SITE = ['name', 'kind', 'photo', 'form', 'town', 'phone', 'address', 'tz', 'headline', 'intro', 'about', 'hours', 'blink', 'domain'];
export async function adminSite(e, r, url, path) {
  if (path === 'photo') { const b = await r.json(), m = /^data:(image\/(?:webp|jpeg|png));base64,([A-Za-z0-9+/=]+)$/.exec(b.data || ''); if (!m || m[2].length > 1.2e6) return fail('That photo did not load. Try a JPG.'); const id = 'p' + now().toString(36) + rand().toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 14); await put(e, 'files', id, { type: m[1], data: m[2] }); return json({ url: '/f/' + id }); }
  const b = await r.json(), id = clean(b.client, 140), c = await get(e, 'clients', id); if (!c) return fail('Not found', 404); const s = await get(e, 'sites', id), set = (await get(e, 'settings', 'main')) || {};
  if (path === 'site/fill') return json(await fill(e, id));
  if (path === 'site/save') {
    const d = {}; for (const k of SITE) d[k] = clean(b.site[k], k === 'about' ? 2000 : 400); d.domain = d.domain.toLowerCase().replace(/^https?:\/\//, '').replace(/^www\./, '').replace(/\/.*$/, ''); d.lead = Math.max(1, +b.site.lead || 1); d.max = Math.max(0, +b.site.max || 0);
    for (const k of ['services', 'facts']) d[k] = (Array.isArray(b.site[k]) ? b.site[k] : []).slice(0, 12).map((x) => clean(x, 200)).filter(Boolean); d.photos = (Array.isArray(b.site.photos) ? b.site.photos : []).filter((x) => /^\/f\/[a-z0-9-]+$/.test(x)).slice(0, 24); d.blocks = (Array.isArray(b.site.blocks) ? b.site.blocks : []).slice(0, 3).map((x) => ({ t: clean(x.t, 80), p: clean(x.p, 600) })).filter((x) => x.t && x.p);
    if (!d.name || !d.phone) return fail('The website needs at least a name and a phone number.'); if (d.blink && !/^https:\/\//.test(d.blink)) return fail('The booking page link should start with https://');
    if (d.domain && (await list(e, 'sites')).some((x) => x.id !== id && x.domain === d.domain)) return fail('Another client already uses that web address.');
    await put(e, 'sites', id, { ...(s || { status: 'draft' }), ...d, id: undefined, saved: iso() }); return json({ ok: true });
  }
  if (path === 'site/ask') { if (!s) return fail('Save the website first.'); await merge(e, 'sites', id, { status: s.status === 'live' ? 'live' : 'review', asked: iso(), approved: '' }); const link = url.origin + '/in?t=' + await token(e, 'link', c.mail, 7 * DAY); await mail(e, c.mail, 'Your new website is ready to look at', `Hello ${c.owner.split(' ')[0]},\n\nThe website for ${c.biz} is ready for you to look over. Nothing goes live until you say so.\n\nSign in, open Website, and press Approve or tell us what to change:\n${link}\n\nThe link works once, for a week.\n\nWilliam & Main`, email({ origin: url.origin, photo: 'h-dawn.webp', title: 'Your website is ready to look at', lines: [`Hello ${c.owner.split(' ')[0]}.`, `We built the website for ${c.biz}. Look it over on your phone. Nothing goes live until you say so.`], button: ['Look at your website', link], after: ['Want something changed? Tell us from the same page. The link works once, for a week.'], address: set.address })); return json({ ok: true }); }
  if (path === 'site/live') { if (b.on === false) { await merge(e, 'sites', id, { status: 'review' }); return json({ ok: true }); } if (!s?.approved) return fail(c.biz + ' has not approved it yet.'); if (!/^[a-z0-9-]+(\.[a-z0-9-]+)+$/.test(s.domain || '')) return fail('Add their web address first.'); await merge(e, 'sites', id, { status: 'live', live: iso() }); return json({ ok: true }); }
  if (path === 'month/make') { const m = /^\d{4}-\d\d$/.test(b.m) ? b.m : iso().slice(0, 7), old = await get(e, 'months', id + '_' + m); await put(e, 'months', id + '_' + m, { client: id, biz: c.biz, m, mo: c.mo, did: (c.log || []).filter((x) => x.at.startsWith(m)).map((x) => x.t), next: '', status: 'draft', ...(old || {}), id: undefined, ...await numbers(e, id, m) }); return json(await get(e, 'months', id + '_' + m)); }
  if (path === 'month/send') { const mid = id + '_' + clean(b.m, 7), x = await get(e, 'months', mid); if (!x) return fail('Make the report first.'); if (!x.did.length && !x.next) return fail('Add what you did this month first.'); await merge(e, 'months', mid, { status: 'sent', sent: iso() }); const link = url.origin + '/dashboard#results', n = monthName(x.m); await mail(e, c.mail, `${n}: how ${c.biz} did`, `Hello ${c.owner.split(' ')[0]},\n\n${x.asks} ${x.asks === 1 ? 'request' : 'requests'} came in through your website in ${n}${x.value ? ', and you marked ' + usd(x.value) + ' as won' : ''}.\n\nWhat we did:\n${x.did.map((y) => '- ' + y).join('\n')}${x.next ? '\n\nWorth doing next:\n' + x.next : ''}\n\nSee it all: ${link}\n\nWilliam & Main`, email({ origin: url.origin, photo: 'h-van.webp', title: `${n} at ${c.biz}`, rows: [['Requests from your website', String(x.asks)], ['Before 8 or after 5', String(x.late)], ...(x.value ? [['Marked as won', usd(x.value)]] : []), ['Your bill', usd(c.mo)]], lines: ['Here is what came in, and what we did.'], after: [...x.did.map((y) => y + (/[.!?]$/.test(y) ? '' : '.')), ...(x.next ? ['Worth doing next: ' + x.next] : [])], button: ['See the full report', link], address: set.address })); return json({ ok: true }); }
  return fail('Not found', 404);
}
const monthName = (m) => new Intl.DateTimeFormat('en-US', { timeZone: 'UTC', month: 'long', year: 'numeric' }).format(Date.parse(m + '-01'));
async function numbers(e, id, m) { const l = (await list(e, 'requests')).filter((x) => x.client === id && iso(x.at).startsWith(m)); return { asks: l.length, booked: l.filter((x) => x.day).length, late: l.filter((x) => x.hour < 8 || x.hour >= 17).length, won: l.filter((x) => x.status === 'won').length, value: l.reduce((t, x) => t + (x.status === 'won' ? +x.value || 0 : 0), 0) }; }

/* ---- Their dashboard. Everything on it is real: if there is nothing yet, it says so. ---- */
export async function me(e, w) {
  const c = await mine(e, w); if (!c) return null; const q = await get(e, 'intake', c.id), s = await get(e, 'sites', c.id), first = Date.parse(c.on) + 30 * DAY;
  return { c, d: { biz: c.biz, owner: c.owner.split(' ')[0], live: c.status === 'live', asked: !c.stripe || !!q?.done, jobber: c.access?.find((x) => x.k === 'Jobber')?.v, svc: c.svc.map((x) => SV[x][0]), buy: c.buy, mo: c.mo, fee: c.fee, full: c.full, base: c.base || c.mo, save: (c.base || c.mo) - c.mo, term: c.term || 0, termPaid: c.termPaid || 0, next: c.next || 0, offers: c.stripe?.sub ? [3, 6, 12].map((t) => { const b = c.base || c.mo, p = price(c.svc); return [t, p && p.base === b ? price(c.svc, { term: t }).mo : Math.round(b * (100 - TERMS[t]) / 100)]; }) : [], today: iso(), first: new Intl.DateTimeFormat('en-US', { timeZone: 'UTC', month: 'long', day: 'numeric', year: 'numeric' }).format(first), pays: !!c.stripe?.customer && !!e.STRIPE_SECRET_KEY,
    site: s ? { status: s.status, approved: s.approved || '', domain: s.domain || '', blink: !!s.blink, url: s.status === 'live' ? 'https://' + s.domain : '/site/' + c.id, look: '/site/' + c.id } : null,
    requests: (await list(e, 'requests')).filter((x) => x.client === c.id).sort((a, b) => b.at - a.at).slice(0, 300).map(({ client: _, hour: __, ...x }) => ({ ...x, on: iso(x.at) })),
    log: (c.log || []).slice(-12).reverse(), months: (await list(e, 'months')).filter((x) => x.client === c.id && x.status === 'sent').sort((a, b) => b.m.localeCompare(a.m)).map((x) => ({ ...x, name: monthName(x.m) })) } };
}
export async function clientDo(e, r, url, w, path) {
  const c = await mine(e, w); if (!c) return fail('Sign in first', 401); const b = await r.json();
  if (path === 'request') { const q = await get(e, 'requests', clean(b.id, 160)); if (!q || q.client !== c.id || !['new', 'called', 'won', 'no'].includes(b.status)) return fail('Not found', 404); await merge(e, 'requests', q.id, { status: b.status, value: b.status === 'won' ? Math.min(1e6, Math.max(0, Math.round(+b.value || 0))) : 0 }); if (b.status === 'no' && q.day) await e.DB.prepare("DELETE FROM docs WHERE coll='slots' AND id=?").bind(c.id + '/' + q.day + ' ' + q.time).run(); return json({ ok: true }); }
  if (path === 'approve') { const s = await get(e, 'sites', c.id); if (!s || !s.asked) return fail('Your website is not ready yet.'); await merge(e, 'sites', c.id, { approved: iso() }); await put(e, 'people', 'site-' + c.id, { name: c.biz, how: c.phone || c.mail, why: 'Approved their website. Put it live from their profile.', at: iso(), done: false }); await mail(e, e.ADMIN_EMAIL, c.biz + ' approved their website', 'Put it live from their profile:\n' + url.origin + '/admin'); return json({ ok: true }); }
  if (path === 'billing') { if (!c.stripe?.customer) return fail('Email us and we will help with your bill.'); const x = await stripe(e, 'billing_portal/sessions', { customer: c.stripe.customer, return_url: url.origin + '/dashboard#account', configuration: await billingPage(e, url) }); return json({ url: x.url }); }
  return fail('Not found', 404);
}
