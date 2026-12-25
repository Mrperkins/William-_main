/* Moves the daily research between this repository and the live portal.
   node tools/feed.mjs send   posts feed/inbox/*.json from the last 14 days (safe to repeat; nothing is added twice)
   node tools/feed.mjs fetch  saves what the owner picked and decided to feed/state.json
   Needs SITE_URL and IMPORT_KEY. Without them it does nothing. */
import { readdirSync, readFileSync, writeFileSync, existsSync } from 'node:fs';
const { SITE_URL, IMPORT_KEY } = process.env, dir = 'feed/inbox/';
if (!SITE_URL || !IMPORT_KEY) { console.log('The site is not connected yet: SITE_URL and IMPORT_KEY are not set.'); process.exit(0); }
const call = async (path, body) => { const r = await fetch(new URL(path, SITE_URL), { method: body ? 'POST' : 'GET', headers: { authorization: 'Bearer ' + IMPORT_KEY, 'content-type': 'application/json' }, body: body && JSON.stringify(body) }); if (!r.ok) throw Error(path + ' answered ' + r.status); return r.json(); };
/* The research names real businesses, so none of it moves while the repository is public. */
const repo = process.env.GITHUB_REPOSITORY; if (repo && (await fetch('https://api.github.com/repos/' + repo)).ok) { console.log('This repository is public. Make it private before connecting the research.'); process.exit(0); }
if (process.argv[2] === 'send') {
  const since = new Date(Date.now() - 14 * 864e5).toISOString().slice(0, 10), files = existsSync(dir) ? readdirSync(dir).filter((f) => /^\d{4}-\d\d-\d\d.*\.json$/.test(f) && f >= since).sort() : [];
  for (const f of files) { const n = await call('/api/import', JSON.parse(readFileSync(dir + f, 'utf8'))); console.log(f, JSON.stringify(n)); }
} else writeFileSync('feed/state.json', JSON.stringify(await call('/api/feed'), null, 1) + '\n');
