/* Puts the site online. GitHub runs this from "Put the site online"; it can also be run by hand.
   Makes the database the first time, updates it, publishes the site, saves the keys, and adds Stripe's web address by itself.
   Needs CLOUDFLARE_API_TOKEN and CLOUDFLARE_ACCOUNT_ID. Every other key is optional and switches its part on. */
import { execFileSync } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';
import { randomBytes } from 'node:crypto';
const env = process.env, NAME = 'william-and-main', KEYS = ['ADMIN_EMAIL', 'SECRET_KEY', 'IMPORT_KEY', 'EMAIL_KEY', 'EMAIL_FROM', 'STRIPE_SECRET_KEY', 'STRIPE_PUBLISHABLE_KEY', 'STRIPE_WEBHOOK_SECRET', 'JOBBER_CLIENT_ID', 'JOBBER_CLIENT_SECRET', 'JOBBER_VERSION', 'CLAUDE_KEY', 'SPEED_KEY'];
const say = (t) => { console.log(t); if (env.GITHUB_STEP_SUMMARY) writeFileSync(env.GITHUB_STEP_SUMMARY, t + '\n\n', { flag: 'a' }); };
const stop = (t) => { say('**Stopped.** ' + t); process.exit(1); };
const run = (a, input) => { try { return execFileSync(env.WRANGLER || 'npx', [...(env.WRANGLER ? [] : ['wrangler']), ...a], { encoding: 'utf8', input, stdio: ['pipe', 'pipe', 'pipe'] }); } catch (x) { const m = String(x.stderr || '') + String(x.stdout || ''); throw Error(m.slice(-1500)); } };
const val = (k) => (env[k] || '').trim(), hide = (s) => { if (env.GITHUB_ACTIONS && s) console.log('::add-mask::' + s); return s; };
const need = ['CLOUDFLARE_API_TOKEN', 'CLOUDFLARE_ACCOUNT_ID', 'ADMIN_EMAIL'].filter((k) => !val(k)); if (need.length) stop('Add these under Settings, Secrets and variables, Actions first: ' + need.join(', ') + '.');
const domain = val('SITE_DOMAIN').toLowerCase().replace(/^https?:\/\//, '').replace(/^www\./, '').replace(/\/.*$/, ''); if (domain && !/^[a-z0-9-]+(\.[a-z0-9-]+)+$/.test(domain)) stop('SITE_DOMAIN should look like example.com.');
if (val('STRIPE_SECRET_KEY') && !/^(sk|rk)_(test|live)_/.test(val('STRIPE_SECRET_KEY'))) stop('STRIPE_SECRET_KEY should start with sk_test_ or sk_live_. The two Stripe keys may be swapped.');
if (val('STRIPE_PUBLISHABLE_KEY') && !/^pk_(test|live)_/.test(val('STRIPE_PUBLISHABLE_KEY'))) stop('STRIPE_PUBLISHABLE_KEY should start with pk_test_ or pk_live_.');
if (val('STRIPE_SECRET_KEY') && val('STRIPE_PUBLISHABLE_KEY') && val('STRIPE_SECRET_KEY').includes('_test_') !== val('STRIPE_PUBLISHABLE_KEY').includes('_test_')) stop('One Stripe key is for testing and the other is live. Use two of the same kind.');
try {
  const db = () => JSON.parse(run(['d1', 'list', '--json'])).find((x) => x.name === NAME);
  let d = db(); if (!d) { run(['d1', 'create', NAME]); d = db(); say('Made the database.'); } if (!d) stop('Cloudflare did not make the database. Check that the token can edit D1.');
  const conf = JSON.parse(readFileSync('wrangler.jsonc', 'utf8')); conf.d1_databases[0].database_id = d.uuid || d.database_id; if (domain) { conf.routes = [domain, 'www.' + domain].map((pattern) => ({ pattern, custom_domain: true })); conf.vars = { ...conf.vars, SITE_DOMAIN: domain, SITE_URL: 'https://' + domain }; }
  /* Website reviews need Cloudflare's browser, and a timer that finishes any that were left halfway. */
  if (val('CLAUDE_KEY')) { conf.browser = { binding: 'BROWSER' }; conf.triggers = { crons: ['*/5 * * * *'] }; }
  if (!env.DRY) writeFileSync('wrangler.jsonc', JSON.stringify(conf, null, 2) + '\n');
  run(['d1', 'migrations', 'apply', NAME, '--remote']);
  /* Every client website that is live gets its own web address attached too. */
  let theirs = []; try { theirs = JSON.parse(run(['d1', 'execute', NAME, '--remote', '--json', '--command', "SELECT json FROM docs WHERE coll='sites'"]))[0].results.map((x) => JSON.parse(x.json)).filter((x) => x.status === 'live' && x.domain).map((x) => hide(x.domain)); } catch {}
  const withClients = (l) => { if (!env.DRY && domain) writeFileSync('wrangler.jsonc', JSON.stringify({ ...conf, routes: [...conf.routes, ...l.flatMap((x) => [x, 'www.' + x]).map((pattern) => ({ pattern, custom_domain: true }))] }, null, 2) + '\n'); return run(['deploy']); };
  let out; try { out = withClients(theirs); if (theirs.length) say(theirs.length + ' client ' + (theirs.length === 1 ? 'website is' : 'websites are') + ' on their own web address.'); } catch (x) { if (!theirs.length) throw x; const good = []; for (const t of theirs) try { withClients([...good, t]); good.push(t); } catch {} out = withClients(good); say('**' + (theirs.length - good.length) + ' client web address could not be attached.** It has to be in the same Cloudflare account first.'); }
  const url = domain ? 'https://' + domain : (out.match(/https:\/\/[\w.-]+\.workers\.dev/) || [''])[0];
  const have = new Set(JSON.parse(run(['secret', 'list', '--format', 'json'])).map((x) => x.name)), put = Object.fromEntries(KEYS.filter(val).map((k) => [k, val(k)]));
  if (!have.has('SECRET_KEY') && !put.SECRET_KEY) put.SECRET_KEY = hide(randomBytes(36).toString('base64url'));
  if (put.STRIPE_SECRET_KEY && !put.STRIPE_WEBHOOK_SECRET && url) {
    const api = env.STRIPE_API || 'https://api.stripe.com', hook = url + '/hooks/stripe', call = async (p, m = 'GET', b) => { const r = await fetch(api + '/v1/' + p, { method: m, headers: { authorization: 'Bearer ' + put.STRIPE_SECRET_KEY, 'content-type': 'application/x-www-form-urlencoded' }, body: b }), j = await r.json(); if (!r.ok) throw Error('Stripe said: ' + (j.error?.message || r.status)); return j; };
    const old = (await call('webhook_endpoints?limit=100')).data.filter((x) => x.url === hook);
    if (!old.length || !have.has('STRIPE_WEBHOOK_SECRET')) {
      for (const o of old) await call('webhook_endpoints/' + o.id, 'DELETE');
      const b = new URLSearchParams({ url: hook, description: 'William & Main website' }); ['checkout.session.completed', 'checkout.session.async_payment_succeeded', 'invoice.paid', 'invoice.payment_failed', 'customer.subscription.deleted'].forEach((x) => b.append('enabled_events[]', x));
      put.STRIPE_WEBHOOK_SECRET = hide((await call('webhook_endpoints', 'POST', b)).secret); say('Connected Stripe to the site.');
    }
  }
  run(['secret', 'bulk'], JSON.stringify(put));
  const on = (l) => l.every((k) => put[k] || have.has(k));
  say(`**The site is online${url ? ' at ' + url : ''}.**\n\nSign in at ${url || 'your address'}/login with your ADMIN_EMAIL.\n\n- Email: ${on(['EMAIL_KEY', 'EMAIL_FROM']) ? 'on' : 'off, so sign-in links cannot be sent yet. Add EMAIL_KEY and EMAIL_FROM'}\n- Website reviews: ${on(['CLAUDE_KEY']) ? 'on' + (on(['SPEED_KEY']) ? ', with Google\'s speed test' : ', without the speed test. Add SPEED_KEY for that') : 'off. Add CLAUDE_KEY'}\n- Payments: ${on(['STRIPE_SECRET_KEY', 'STRIPE_PUBLISHABLE_KEY']) ? (put.STRIPE_SECRET_KEY || '').includes('_live_') ? 'on, with real cards' : 'on, in test mode' : 'off'}\n- Jobber: ${on(['JOBBER_CLIENT_ID', 'JOBBER_CLIENT_SECRET', 'JOBBER_VERSION']) ? 'on' : 'off'}`);
} catch (x) {
  const m = x.message; console.log(m);
  stop(/authentication|10000|9109|Unauthorized/i.test(m) ? 'Cloudflare did not accept the token. Make a new one with the "Edit Cloudflare Workers" template, plus D1 Edit, and check the account ID.' : /zone|custom domain|100117/i.test(m) ? 'Cloudflare could not attach ' + domain + '. The web address has to be in the same Cloudflare account, and the token has to cover it.' : /Stripe said/.test(m) ? m : 'Something went wrong. The details are in the log above. Send them to Claude.');
}
