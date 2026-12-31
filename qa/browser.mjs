// Chromium QA: overflow, console errors, failed requests, tap targets, axe, raw-vs-rendered, screenshots.
// usage: node browser.mjs <base> <label>
import puppeteer from 'puppeteer-core';
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
const base = process.argv[2].replace(/\/$/, ''), label = process.argv[3] || 'run';
const routes = ['/', '/our-space', '/pricing', '/availability', '/gallery', '/faq', '/contact', '/visit', '/vendors', '/events', '/bridal-open-house', '/journal', '/journal/wedding-venue-cost-kalamazoo', '/privacy', '/this-page-does-not-exist'];
const views = [[320, 640], [375, 667], [390, 844], [768, 1024], [1440, 900]];
const shotRoutes = ['/', '/pricing', '/availability', '/contact', '/journal/wedding-venue-cost-kalamazoo'];
const axeSrc = readFileSync(new URL('./node_modules/axe-core/axe.min.js', import.meta.url), 'utf8');
mkdirSync(`shots/${label}`, { recursive: true });
const b = await puppeteer.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe' });
const out = {};
for (const r of routes) for (const [w, h] of views) {
  const p = await b.newPage(); const key = `${r} @${w}`; const rec = out[key] = { console: [], failed: [] };
  // The open house invitation is a modal shown on the home page at most once a day;
  // mark it as already seen so it doesn't cover what we're checking. The cookie banner stays, so axe audits it.
  // Clear any consent choice so the banner shows on every page and axe audits it. (The banner
  // accepts on its own after 20 s undecided, which would otherwise hide it for every later page.)
  await p.evaluateOnNewDocument(() => { try { localStorage.setItem('m17-open-house-seen', String(Date.now())); localStorage.removeItem('m17-consent'); } catch {} });
  await p.setViewport({ width: w, height: h, isMobile: w < 768, hasTouch: w < 1024, deviceScaleFactor: w < 768 ? 2 : 1 });
  p.on('console', m => { if (['error', 'warning'].includes(m.type())) rec.console.push(m.type() + ': ' + m.text().slice(0, 160)); });
  p.on('pageerror', e => rec.console.push('pageerror: ' + e.message.slice(0, 160)));
  p.on('requestfailed', q => { const u = q.url(); if (!/google\.com\/maps|vimeo|gstatic|googleapis/.test(u) || true) rec.failed.push(q.failure()?.errorText + ' ' + u.slice(0, 120)); });
  p.on('response', s => { if (s.status() >= 400 && !s.url().endsWith(r)) rec.failed.push(s.status() + ' ' + s.url().slice(0, 120)); });
  const resp = await p.goto(base + r, { waitUntil: 'networkidle2', timeout: 60000 }); rec.status = resp.status();
  await p.evaluate(async () => { for (let y = 0; y < document.body.scrollHeight; y += 500) { window.scrollTo(0, y); await new Promise(x => setTimeout(x, 40)); } window.scrollTo(0, 0); });
  await new Promise(x => setTimeout(x, 400));
  Object.assign(rec, await p.evaluate(() => {
    const vw = document.documentElement.clientWidth;
    const over = [...document.querySelectorAll('body *')].filter(e => { const b = e.getBoundingClientRect(); const cs = getComputedStyle(e); return b.width && b.right > vw + 1 && cs.position !== 'fixed' && !e.closest('[hidden],dialog:not([open])'); })
      .filter(e => !e.parentElement || e.parentElement.getBoundingClientRect().right <= vw + 1).map(e => e.tagName.toLowerCase() + '.' + [...e.classList].join('.') + ' r=' + Math.round(e.getBoundingClientRect().right)).slice(0, 5);
    const small = [...document.querySelectorAll('a[href],button,input,select,textarea,[role=button]')].filter(e => { const b = e.getBoundingClientRect(); const cs = getComputedStyle(e); return b.width > 0 && b.height > 0 && cs.visibility !== 'hidden' && (b.width < 24 || b.height < 24) && !(e.closest('p,li,address,td,dd,figcaption,small,.caption') && e.tagName === 'A'); })
      .map(e => `${e.tagName.toLowerCase()}${e.className ? '.' + String(e.className).split(' ')[0] : ''} "${(e.textContent || e.getAttribute('aria-label') || '').trim().slice(0, 20)}" ${Math.round(e.getBoundingClientRect().width)}x${Math.round(e.getBoundingClientRect().height)}`);
    const minFont = Math.min(...[...document.querySelectorAll('p,li,a,span,td,th,label,small,button')].filter(e => e.offsetParent && e.textContent.trim() && e.children.length === 0).map(e => parseFloat(getComputedStyle(e).fontSize)));
    return { hScroll: document.documentElement.scrollWidth > vw, over, small: [...new Set(small)].slice(0, 8), minFont, renderedText: document.body.innerText.replace(/\s+/g, ' ').length };
  }));
  if (w === 390 || w === 1440) {
    await p.addScriptTag({ content: axeSrc });
    const ax = await p.evaluate(async () => { const r = await axe.run(document, { runOnly: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice'] }); return r.violations.map(v => `${v.impact} ${v.id} (${v.nodes.length}): ${v.nodes.slice(0, 3).map(n => n.target.join(' ')).join(' | ')}`); });
    rec.axe = ax;
  }
  if (shotRoutes.includes(r) && (w === 390 || w === 1440)) await p.screenshot({ path: `shots/${label}/${r === '/' ? 'home' : r.slice(1).replace(/\//g, '_')}-${w}.jpg`, type: 'jpeg', quality: 60, fullPage: true });
  await p.close();
}
await b.close();
writeFileSync(`reports/browser-${label}.json`, JSON.stringify(out, null, 2));
for (const [k, v] of Object.entries(out)) {
  const bits = [];
  if (v.status !== 200) bits.push('status ' + v.status);
  if (v.hScroll || v.over.length) bits.push('OVERFLOW ' + v.over.join(', '));
  if (v.console.length) bits.push('console: ' + [...new Set(v.console)].join(' || '));
  if (v.failed.length) bits.push('failed: ' + [...new Set(v.failed)].join(' || '));
  if (v.small.length) bits.push('small targets: ' + v.small.join(', '));
  if (v.minFont < 12) bits.push('minFont ' + v.minFont);
  if (v.axe?.length) bits.push('axe: ' + v.axe.join(' || '));
  if (bits.length) console.log(k + '\n   ' + bits.join('\n   '));
}
