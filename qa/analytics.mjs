// Verifies the GTM gate and dataLayer events with all Google traffic mocked (nothing leaves the machine).
import puppeteer from 'puppeteer-core'; import { createServer } from 'node:http'; import { readFileSync, existsSync, statSync } from 'node:fs'; import { join, extname } from 'node:path';
const dist = process.argv[2] || 'dist-gtm'; const T = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.webp': 'image/webp', '.jpg': 'image/jpeg', '.png': 'image/png', '.woff2': 'font/woff2' };
const srv = createServer((q, s) => { if (q.method === 'POST') { s.writeHead(200, { 'Content-Type': 'application/json' }); return s.end('{"ok":true}'); }
  let p = decodeURIComponent(q.url.split('?')[0]); if (p === '/') p = '/index'; let f = join(dist, p); if (!existsSync(f) || statSync(f).isDirectory()) f += '.html';
  if (!existsSync(f)) { s.writeHead(404); return s.end(); } s.writeHead(200, { 'Content-Type': T[extname(f)] || 'application/octet-stream' }); s.end(readFileSync(f)); }).listen(8799);
const b = await puppeteer.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe' });
const open = async (url, w = 1280) => { const p = await b.newPage(); await p.setViewport({ width: w, height: 800 }); const google = [];
  await p.setRequestInterception(true);
  p.on('request', r => { const u = r.url(); if (/google|doubleclick|hbportal|vimeo/.test(u)) { if (/googletagmanager/.test(u)) google.push(u); return r.respond({ status: 200, contentType: 'text/javascript', body: '' }); } r.continue(); });
  await p.evaluateOnNewDocument(() => { try { localStorage.setItem('m17-open-house-seen', String(Date.now())); } catch {} }); // no open house popup
  await p.evaluateOnNewDocument(() => { document.addEventListener('click', e => { const a = e.target.closest('a'); if (a && !a.href.startsWith(location.origin)) e.preventDefault(); }); });
  await p.goto(url, { waitUntil: 'load' }); return { p, google }; };
const events = p => p.evaluate(() => (window.dataLayer || []).filter(x => x && x.event).map(x => JSON.stringify(x)));
const out = [];
// 1) not the production host -> GTM must not load
{ const { p, google } = await open('http://127.0.0.1:8799/'); out.push(['localhost: GTM requests', google.length, 'gtm.js in dataLayer', (await events(p)).filter(e => e.includes('gtm.js')).length]); await p.close(); }
// 2) ?gtm_debug (GTM Preview) -> loads once; consent default set
{ const { p, google } = await open('http://127.0.0.1:8799/?gtm_debug=x');
  const consent = await p.evaluate(() => JSON.stringify([...window.dataLayer].find(x => x[0] === 'consent')));
  out.push(['?gtm_debug: GTM requests', google.length, 'gtm.js events', (await events(p)).filter(e => e.includes('gtm.js')).length, 'consent', consent]);
  await p.click('a.tour[data-track="tour_click"]').catch(() => {}); await p.click('footer a[href^="tel:"]'); await p.click('footer a[href^="mailto:"]');
  out.push(['clicks: header tour, footer phone, footer email', (await events(p)).filter(e => !e.includes('gtm.js'))]); await p.close(); }
// 3) mobile tour bar click
{ const { p } = await open('http://127.0.0.1:8799/pricing?gtm_debug=x', 390); await p.click('.tour-bar .go'); out.push(['mobile tour bar click', (await events(p)).filter(e => !e.includes('gtm.js'))]); await p.close(); }
// 4) inquiry: the form itself is HoneyBook's (mocked out here). Loading /contact counts no lead; landing on
//    /contact/thanks (HoneyBook's after-submit redirect) counts exactly one, and a reload adds none.
{ const { p } = await open('http://127.0.0.1:8799/contact?gtm_debug=x');
  out.push(['/contact load: generate_lead events', (await events(p)).filter(e => e.includes('generate_lead')).length]); await p.close(); }
{ const { p } = await open('http://127.0.0.1:8799/contact/thanks?gtm_debug=x');
  const e1 = (await events(p)).filter(e => !e.includes('gtm.js'));
  await p.reload({ waitUntil: 'load' }); const e2 = (await events(p)).filter(e => e.includes('generate_lead'));
  out.push(['/contact/thanks events', e1], ['/contact/thanks reload: generate_lead events', e2.length]); await p.close(); }
// 5) page views: static pages, one gtm.js per page load, no client-side router
{ const { p } = await open('http://127.0.0.1:8799/pricing?gtm_debug=x');
  out.push(['second page load, gtm.js count', (await events(p)).filter(e => e.includes('gtm.js')).length]); await p.close(); }
// 6) consent: analytics denied until the visitor accepts; Accept pushes an update; a returning visitor's choice
//    is the default on the next page, before GTM loads. (Runs last: pages share localStorage.)
{ const consentOf = p => p.evaluate(() => [...window.dataLayer].filter(x => x && x[0] === 'consent').map(x => `${x[1]}:${x[2].analytics_storage}`));
  const { p } = await open('http://127.0.0.1:8799/pricing?gtm_debug=x');
  await p.evaluate(() => localStorage.removeItem('m17-consent')); await p.reload({ waitUntil: 'load' });
  const first = await consentOf(p); const bannerShown = await p.$eval('[data-consent]', n => !n.hidden);
  await p.click('[data-consent-choice="granted"]'); const afterAccept = await consentOf(p);
  const choiceEvt = (await events(p)).filter(e => e.includes('consent_choice'));
  await p.goto('http://127.0.0.1:8799/faq?gtm_debug=x', { waitUntil: 'load' }); const nextPage = await consentOf(p);
  out.push(['consent first visit (banner shown)', bannerShown, first], ['after Accept', afterAccept, choiceEvt], ['next page (returning, granted)', nextPage]);
  await p.evaluate(() => localStorage.removeItem('m17-consent')); await p.close(); }
for (const r of out) console.log(r.map(x => typeof x === 'string' ? x : JSON.stringify(x)).join('  '));
await b.close(); srv.close();
