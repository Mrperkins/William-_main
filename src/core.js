/* Helpers every part of the server shares: answers, stored records, sign-in tokens, email. */
/* What the portal can read and write. */
export const COLLS = ['research', 'checkups', 'leads', 'clients', 'work', 'people', 'payments', 'settings', 'sites', 'requests', 'months'];
export const DAY = 864e5, enc = new TextEncoder(), now = () => Date.now(), iso = (t = now()) => new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Chicago', year: 'numeric', month: '2-digit', day: '2-digit' }).format(t);
export const json = (o, s = 200, h = {}) => new Response(JSON.stringify(o), { status: s, headers: { 'content-type': 'application/json', 'cache-control': 'no-store', ...h } });
export const fail = (m, s = 400) => json({ error: m }, s);
export const b64 = (b) => btoa(String.fromCharCode(...new Uint8Array(b))), un64 = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
export const rand = () => b64(crypto.getRandomValues(new Uint8Array(32))).replace(/[+/=]/g, (c) => ({ '+': '-', '/': '_', '=': '' })[c]);
export const hash = async (s) => b64(await crypto.subtle.digest('SHA-256', enc.encode(s)));
export const mac = async (k, s) => new Uint8Array(await crypto.subtle.sign('HMAC', await crypto.subtle.importKey('raw', enc.encode(k), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']), enc.encode(s)));
export const same = (a, b) => a.length === b.length && a.reduce((t, x, i) => t | (x ^ b[i]), 0) === 0;
export const clean = (v, n = 200) => String(v ?? '').replace(/[\u0000-\u0008\u000b-\u001f]/g, '').trim().slice(0, n), isMail = (s) => /^[^\s@<>,;"]+@[^\s@<>,;"]+\.[^\s@<>,;"]+$/.test(s);
export const slug = (s) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 50) || 'client';
export const cookie = (r, n) => (r.headers.get('cookie') || '').split(/;\s*/).map((x) => x.split('=')).find((x) => x[0] === n)?.[1] || '';
export const setC = (n, v, age, url) => `${n}=${v}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${age}${url.protocol === 'https:' ? '; Secure' : ''}`;
export const usd = (n) => '$' + Number(n).toLocaleString('en-US');

/* Stored records */
export const put = (e, c, id, d) => e.DB.prepare('INSERT INTO docs(coll,id,json,at) VALUES(?,?,?,?) ON CONFLICT(coll,id) DO UPDATE SET json=excluded.json,at=excluded.at').bind(c, id, JSON.stringify(d), now()).run();
export const once = async (e, c, id, d) => (await e.DB.prepare('INSERT OR IGNORE INTO docs(coll,id,json,at) VALUES(?,?,?,?)').bind(c, id, JSON.stringify(d), now()).run()).meta.changes > 0;
export const get = async (e, c, id) => { const r = await e.DB.prepare('SELECT json FROM docs WHERE coll=? AND id=?').bind(c, id).first(); return r && { ...JSON.parse(r.json), id }; };
export const list = async (e, c) => (await e.DB.prepare('SELECT id,json FROM docs WHERE coll=?').bind(c).all()).results.map((r) => ({ ...JSON.parse(r.json), id: r.id }));
export const merge = async (e, c, id, d) => { const o = await get(e, c, id); if (!o) return false; const n = { ...o, ...d }; delete n.id; await put(e, c, id, n); return true; };
export const tooMany = async (e, k, max, ms) => { const t = now(); await e.DB.prepare('DELETE FROM hits WHERE exp<?').bind(t).run(); const r = await e.DB.prepare('INSERT INTO hits(k,n,exp) VALUES(?,1,?) ON CONFLICT(k) DO UPDATE SET n=n+1 RETURNING n').bind(k, t + ms).first(); return r.n > max; };

/* Tokens: only a fingerprint is stored */
export const token = async (e, kind, who, ms) => { const t = rand(); await e.DB.prepare('INSERT INTO tokens(hash,kind,who,exp) VALUES(?,?,?,?)').bind(await hash(t), kind, who, now() + ms).run(); return t; };
export const owner = async (e, kind, t, use) => { if (!t) return null; const h = await hash(t), q = use ? 'DELETE FROM tokens WHERE hash=? AND kind=? AND exp>? RETURNING who' : 'SELECT who FROM tokens WHERE hash=? AND kind=? AND exp>?'; return (await e.DB.prepare(q).bind(h, kind, now()).first())?.who || null; };
export const who = async (e, r) => owner(e, 'session', cookie(r, 'wm'));
export const isAdmin = (e, w) => !!w && !!e.ADMIN_EMAIL && w === e.ADMIN_EMAIL.toLowerCase();

/* Jobber keys are kept locked with SECRET_KEY */
export const key = async (e) => crypto.subtle.importKey('raw', await crypto.subtle.digest('SHA-256', enc.encode(e.SECRET_KEY)), 'AES-GCM', false, ['encrypt', 'decrypt']);
export const lock = async (e, o) => { const iv = crypto.getRandomValues(new Uint8Array(12)); return b64(iv) + '.' + b64(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, await key(e), enc.encode(JSON.stringify(o)))); };
export const unlock = async (e, s) => { const [iv, d] = s.split('.').map(un64); return JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv }, await key(e), d))); };

/* html is optional: the designed version of the same words. */
export async function mail(e, to, subject, text, html, reply) {
  if (!e.EMAIL_KEY || !e.EMAIL_FROM) { if (e.DEV === '1') console.log('EMAIL to ' + to + '\n' + subject + '\n' + text); return false; }
  const r = await fetch((e.EMAIL_API || 'https://api.resend.com') + '/emails', { method: 'POST', headers: { authorization: 'Bearer ' + e.EMAIL_KEY, 'content-type': 'application/json' }, body: JSON.stringify({ from: 'William & Main <' + e.EMAIL_FROM + '>', to: [to], subject, text, ...(html ? { html } : {}), reply_to: reply || e.EMAIL_FROM }) });
  if (!r.ok) console.log('email failed', r.status); return r.ok;
}

/* Stripe */
const flat = (o, p = '', out = new URLSearchParams()) => { for (const k in o) { const n = p ? `${p}[${k}]` : k, v = o[k]; if (v && typeof v === 'object') flat(v, n, out); else if (v !== undefined) out.append(n, v); } return out; };
export async function stripe(e, path, body, idem) {
  const r = await fetch((e.STRIPE_API || 'https://api.stripe.com') + '/v1/' + path, { method: body ? 'POST' : 'GET', headers: { authorization: 'Bearer ' + e.STRIPE_SECRET_KEY, ...(body ? { 'content-type': 'application/x-www-form-urlencoded' } : {}), ...(idem ? { 'idempotency-key': idem } : {}) }, body: body && flat(body).toString() });
  const d = await r.json(); if (!r.ok) { console.log('stripe', r.status, d.error?.code || d.error?.type); throw Error('stripe'); } return d;
}
