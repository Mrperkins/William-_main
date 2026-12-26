/* Keeps copies in step. Run it after any change:  npm run build
   1. Prices: src/prices.js is the source. The home page, how it works, sign-up and the portal are updated to match.
   2. src/preview.js, src/report.js and src/launch.js are copied into the portal page.
   3. preview/ is remade for GitHub Pages, and build/portal.html is made for the copy that runs inside Claude.
   npm run check does the same comparison and fails if something is out of step. */
import { readFileSync as rd, writeFileSync as wr, readdirSync, mkdirSync, existsSync } from 'node:fs';
import { SV, PL, DEAL, TAP, CHECKUP, FIRST, TERMS } from '../src/prices.js';
import { reviewPage } from '../src/review.js';
import { SAMPLE_REVIEW } from '../src/review-sample.js';
const check = process.argv.includes('check'), off = [];
const save = (p, t) => { if (rd(p, 'utf8') === t) return; if (check) off.push(p); else wr(p, t); };
const between = (t, name, body) => { const a = `/* <${name}> */\n`, z = `\n/* </${name}> */`, i = t.indexOf(a), j = t.indexOf(z); if (i < 0 || j < i) throw Error('missing marker ' + name); return t.slice(0, i + a.length) + body + t.slice(j); };
const strip = (p) => rd(p, 'utf8').replace(/^\/\* The sample website shown[^\n]*\n/, '').replace(/^const PF = [^\n]*\n/m, '').replace(/\n?export \{[^}]*\};?\s*$/, '').trim();
const prices = (t, p) => {
  const swap = (re, to) => { if (!re.test(t)) throw Error(p + ' has no ' + re); t = t.replace(re, to); };
  for (const k in SV) swap(new RegExp(`(\\b${k}:\\s*\\['[^']+',\\s*)\\d+(,\\s*)\\d+`), `$1${SV[k][1]}$2${SV[k][2]}`);
  for (const [n, mo, fee] of PL) swap(new RegExp(`(\\['${n}',\\s*)\\d+(,\\s*)\\d+(,\\s*\\[|,\\s*ALL)`), `$1${mo}$2${fee}$3`);
  if (p !== 'signup') swap(/const FIRST = \d+, TERMS = \{[^}]*\}/, `const FIRST = ${FIRST}, TERMS = { ${Object.entries(TERMS).map((x) => x.join(': ')).join(', ')} }`);
  return t;
};
for (const f of ['index', 'how', 'signup']) save(`public/${f}.html`, prices(rd(`public/${f}.html`, 'utf8'), f));
let a = prices(rd('public/admin.html', 'utf8'), 'admin'); for (const n of ['preview', 'report', 'launch']) a = between(a, 'shared:' + n, strip(`src/${n}.js`)); save('public/admin.html', a);
const face = '@font-face{font-family:"Hanken Grotesk";font-weight:100 900;src:url(/hanken.woff2)}', samp = 'public/sample-review.html'; if (!existsSync(samp)) wr(samp, ''); save(samp, reviewPage(SAMPLE_REVIEW, { sample: true, phone: '/img/rv-phone.webp', desk: '/img/rv-desk.webp', face }));
if (check) { if (off.length) { console.log('Out of step: ' + off.join(', ') + '. Run npm run build.'); process.exit(1); } console.log('Everything is in step.'); process.exit(0); }
/* The Claude copy: its own storage, and every font and photo inside the file. */
const b64 = (p) => rd(p).toString('base64'), photos = readdirSync('tools/portal-photos'), used = new Set([...rd('src/preview.js', 'utf8').matchAll(/\['(\w+)',\d+,'[^']*',[\d.]+,'(\w+)'\]/g)].flatMap((m) => [m[1], m[2]]));
const map = (l, dir, mime, ext) => JSON.stringify(Object.fromEntries(l.map((n) => [n, `data:${mime};base64,${b64(dir + n + ext)}`])));
let c = between(a, 'store', rd('tools/store-claude.js', 'utf8').trim());
const urls = "PF=k=>new URL('/fonts/'+k+'.woff2',location.href).href,PI=k=>new URL('/img/p/'+k+'.webp',location.href).href"; if (!c.includes(urls)) throw Error('photo addresses changed');
c = c.replace(urls, () => `_pf=${map([...used], 'public/fonts/', 'font/woff2', '.woff2')},_pi=${map(photos.map((f) => f.slice(0, -5)).filter((n) => !n.startsWith('h-')), 'tools/portal-photos/', 'image/webp', '.webp')},PF=k=>_pf[k],PI=k=>_pi[k]`).replace(/url\(\/img\/(h-\w+)\.webp\)/g, (_, n) => `url(data:image/webp;base64,${b64('tools/portal-photos/' + n + '.webp')})`);
mkdirSync('build', { recursive: true }); wr('build/portal.html', c); console.log('build/portal.html ' + Math.round(c.length / 1e4) / 100 + ' MB, fonts: ' + [...used].join(' '));
await import('./preview.mjs');
