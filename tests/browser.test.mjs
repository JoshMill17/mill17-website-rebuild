// Browser regression checks on the built site, in local Chrome via puppeteer-core.
// Skips (does not fail) when Chrome isn't installed, e.g. in Cloudflare's build image.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { readFileSync, existsSync, statSync } from 'node:fs';
import { join, extname } from 'node:path';

const CHROME = [process.env.CHROME_PATH, 'C:/Program Files/Google/Chrome/Application/chrome.exe',
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', '/usr/bin/google-chrome'].find(p => p && existsSync(p));
const dist = new URL('../dist/', import.meta.url).pathname.replace(/^\/(\w:)/, '$1');
const types = { '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript', '.webp': 'image/webp', '.jpg': 'image/jpeg', '.png': 'image/png', '.woff2': 'font/woff2' };
let server, browser, base;

before(async () => {
  if (!CHROME) return;
  server = createServer((req, res) => {
    let p = decodeURIComponent(req.url.split('?')[0]); if (p === '/') p = '/index';
    let f = join(dist, p); if (!existsSync(f) || statSync(f).isDirectory()) f += '.html';
    if (!existsSync(f)) { res.writeHead(404); return res.end(); }
    res.writeHead(200, { 'Content-Type': types[extname(f)] || 'application/octet-stream' }); res.end(readFileSync(f));
  }).listen(0);
  base = `http://127.0.0.1:${server.address().port}`;
  const { default: puppeteer } = await import('puppeteer-core');
  browser = await puppeteer.launch({ executablePath: CHROME });
});
after(async () => { await browser?.close(); server?.close(); });

const page = async (path, width = 390) => {
  const p = await browser.newPage();
  await p.setViewport({ width, height: 800, isMobile: width < 768, hasTouch: width < 768 });
  await p.goto(base + path, { waitUntil: 'load' });
  return p;
};

test('mobile menu: opens, closes on Escape and returns focus to the button', { skip: !CHROME && 'Chrome not found' }, async () => {
  const p = await page('/');
  await p.click('[data-menu]');
  assert.equal(await p.$eval('#mobile-nav', n => n.hidden), false);
  await p.keyboard.press('Escape');
  assert.equal(await p.$eval('#mobile-nav', n => n.hidden), true);
  assert.equal(await p.evaluate(() => document.activeElement?.hasAttribute('data-menu')), true);
  await p.close();
});

test('no horizontal scrolling at 320px on key pages', { skip: !CHROME && 'Chrome not found' }, async () => {
  for (const path of ['/', '/pricing', '/availability', '/contact', '/gallery', '/our-space', '/journal/wedding-venue-cost-kalamazoo']) {
    const p = await page(path, 320);
    const over = await p.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    assert.equal(over, 0, `${path} scrolls sideways by ${over}px at 320px`);
    await p.close();
  }
});

test('inquiry form: if HoneyBook is blocked, phone and email appear instead of an empty space', { skip: !CHROME && 'Chrome not found' }, async () => {
  const p = await browser.newPage();
  await p.setRequestInterception(true);
  p.on('request', r => /honeybook\.com/.test(r.url()) ? r.abort() : r.continue());
  await p.setViewport({ width: 1280, height: 800 });
  await p.goto(base + '/contact', { waitUntil: 'load' });
  await p.waitForFunction(() => !document.querySelector('[data-hb-fallback]').hidden, { timeout: 15000 });
  assert.match(await p.$eval('[data-hb-fallback]', e => e.textContent), /\(269\) 359-0286/);
  await p.close();
});

test('thanks page: counts one lead per tab, not one per reload', { skip: !CHROME && 'Chrome not found' }, async () => {
  const p = await page('/contact/thanks', 1280);
  const count = () => p.evaluate(() => (window.dataLayer || []).filter(e => e.event === 'generate_lead').length);
  assert.equal(await count(), 1);
  await p.reload({ waitUntil: 'load' });
  assert.equal(await count(), 0);
  await p.close();
});

test('availability: choosing a date shows its rate and the tour call to action', { skip: !CHROME && 'Chrome not found' }, async () => {
  const p = await page('/availability', 1280);
  await p.click('button.day:not([disabled])');
  const s = await p.evaluate(() => ({ shown: !document.querySelector('[data-picked]').hidden, rate: document.querySelector('[data-pick-rate]').textContent }));
  assert.equal(s.shown, true);
  assert.match(s.rate, /Venue rental: \$\d/);
  await p.close();
});
