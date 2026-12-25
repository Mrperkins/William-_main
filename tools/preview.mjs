/* Makes preview/: a copy of every page that works on GitHub Pages, with no server behind it.
   Run it after changing anything in public/ or src/preview.js:  node tools/preview.mjs
   The portal shows invented businesses. Forms, payment and sign-in don't do anything here. */
import { readFileSync, writeFileSync, mkdirSync, rmSync } from 'node:fs';
import { site } from '../src/preview.js';
const PAGES = ['index', 'how', 'book', 'signup', 'checkup', 'login', 'demo', 'sample-report', 'sample-month', 'sample-email', 'admin'];
const LEADS = JSON.parse(readFileSync('tools/preview-leads.json', 'utf8'));
rmSync('preview', { recursive: true, force: true }); mkdirSync('preview');
const links = (t) => t
  .replace(/(["'(=])\/(img|fonts)\//g, '$1../public/$2/').replace(/(["'(=])\/(hanken\.woff2|icon\.svg|rt\.js)/g, '$1../public/$2')
  .replace(/(["'])\/(how|book|signup|checkup|login|demo|sample-report|sample-month|sample-email|admin)(?=["'?#])/g, '$1$2.html').replace(/(href=["']|: ')\/(#[\w-]*)?(?=["'])/g, '$1index.html$2');
const leads = LEADS.map((l, i) => ({ ...l, id: 'lead-' + i, date: '2026-12-25', status: 'new', score: 9 - (i % 4), source: '', site: '', contactEmail: i % 3 ? '' : 'owner@example.com', look: 'trades', reasons: ['An invented business, so you can see how this screen works.'], subject: 'A sample website for ' + l.name, email: 'Hello,\n\nWe made a sample of what a website for ' + l.name + ' could look like: [preview link]\n\nWilliam & Main' }));
const research = LEADS.map((l, i) => ({ id: 'res-' + i, date: '2026-12-25', status: 'new', name: l.name, trade: l.kind, kind: l.kind, town: l.town, phone: l.phone, hours: l.hours, rating: 4.4 + (i % 6) / 10, reviews: 40 + i * 37, blurb: l.about, gaps: ['Invented for this preview.'], call: [], pkg: 'Get Booked', why: 'Invented for this preview.', fit: 9 - (i % 5), sources: [] }));
/* Stands in for the server. Changes last until the page is reloaded. */
const shim = `<script>(()=>{const D={leads:${JSON.stringify(leads)},research:${JSON.stringify(research)},clients:[],work:[],people:[],payments:[],checkups:[],settings:[]},real=window.fetch,R=(o,s=200)=>new Response(JSON.stringify(o),{status:s,headers:{'content-type':'application/json'}});window.fetch=async(u,o={})=>{const p=String(u);if(!p.startsWith('/api/'))return real(u,o);const b=o.body?JSON.parse(o.body):{};if(p==='/api/admin/all')return R(D);if(p==='/api/admin/status')return R({email:false,stripe:false,jobber:false,live:false});if(p==='/api/admin/doc'){const[c,id]=b.path.split('/'),i=D[c].findIndex(x=>x.id===id);if(b.op==='del'){if(i>=0)D[c].splice(i,1)}else if(b.op==='up'&&i>=0)D[c][i]={...D[c][i],...b.data};else if(i>=0)D[c][i]={...b.data,id};else D[c].push({...b.data,id});return R({ok:true})}if(p==='/api/slots')return R({taken:[]});return R({error:'This is a preview, so nothing is sent or charged.'},400)}})()</script>`;
for (const p of PAGES) {
  let t = links(readFileSync('public/' + p + '.html', 'utf8')).replace('<head>', '<head><meta name="robots" content="noindex">');
  if (p === 'admin') t = t.replace(/(new URL\(')\/(fonts|img)/g, '$1../public/$2');
  t = t.replace('</head>', shim.replace(/<\/(?!script>$)/g, '<\\/') + '</head>'); if (!t.includes('window.fetch=async')) throw Error(p);
  writeFileSync('preview/' + p + '.html', t);
}
LEADS.forEach((l, i) => writeFileSync(`preview/site-${i + 1}.html`, links(site(l))));
const row = (h, t, d) => `<li><a href="${h}">${t}</a><span>${d}</span></li>`;
writeFileSync('preview/start.html', `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="robots" content="noindex"><meta name="viewport" content="width=device-width,initial-scale=1"><title>William &amp; Main preview</title><link rel="icon" href="../public/icon.svg"><style>@font-face{font-family:"Hanken Grotesk";font-weight:100 900;src:url(../public/hanken.woff2)}body{margin:0;background:#05080f;color:#fff;font:400 18px/1.5 "Hanken Grotesk",Arial,sans-serif}main{max-width:900px;margin:auto;padding:clamp(40px,7vw,90px) 22px}h1{font-size:clamp(34px,5vw,56px);font-weight:300;letter-spacing:-.035em;line-height:1.05;margin:0}h2{font-size:24px;font-weight:400;letter-spacing:-.02em;margin:52px 0 8px}p{color:#c3cbd9;max-width:36em}ul{list-style:none;margin:0;padding:0}li{border-top:1px solid #ffffff2e;display:flex;flex-wrap:wrap;gap:2px 28px;padding:4px 0}a{color:#fff;flex:0 0 270px;padding:12px 0;text-underline-offset:5px}span{color:#b9c2d2;padding:12px 0;flex:1 1 260px}</style></head><body><main><h1>Preview</h1><p>Everything built so far. Nothing here sends, books or charges.</p>
<h2>The website</h2><ul>${row('index.html', 'Home page', 'Prices, packages and questions')}${row('how.html', 'How it works', 'From sign-up to live')}${row('signup.html', 'Sign up', 'Payment opens once Stripe is connected')}${row('checkup.html', 'Marketing checkup', 'The $149 review')}${row('sample-report.html', 'Sample checkup', 'On letterhead')}${row('book.html', 'Book a call', 'The calendar')}</ul>
<h2>Dashboards</h2><ul>${row('demo.html', 'Client dashboard', 'With sample numbers')}${row('admin.html', 'Your portal', 'With invented businesses')}${row('sample-month.html', 'Monthly report', 'Design only')}${row('sample-email.html', 'Welcome email', 'Design only')}</ul>
<h2>Sample client websites</h2><ul>${LEADS.map((l, i) => row(`site-${i + 1}.html`, l.name.replace(/&/g, '&amp;'), l.kind + ', ' + l.town)).join('')}</ul></main></body></html>`);
writeFileSync('index.html', '<!doctype html><meta charset="utf-8"><meta name="robots" content="noindex"><meta http-equiv="refresh" content="0;url=preview/start.html"><title>William &amp; Main preview</title><a href="preview/start.html">Open the preview</a>\n');
writeFileSync('.nojekyll', '');
console.log(PAGES.length + ' pages and ' + LEADS.length + ' sample sites');
