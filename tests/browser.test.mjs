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

test('inquiry form: empty submit marks fields invalid and shows no success', { skip: !CHROME && 'Chrome not found' }, async () => {
  const p = await page('/contact', 1280);
  await p.click('[data-submit]');
  const s = await p.evaluate(() => ({
    thanks: !document.querySelector('[data-thanks]').hidden,
    invalid: [...document.querySelectorAll('[aria-invalid="true"]')].map(e => e.name),
    errorsShown: [...document.querySelectorAll('.err:not([hidden])')].map(e => e.id),
    focused: document.activeElement?.name,
  }));
  assert.equal(s.thanks, false);
  assert.deepEqual(s.invalid.sort(), ['email', 'name']);
  assert.deepEqual(s.errorsShown.sort(), ['e-email', 'e-name']);
  assert.equal(s.focused, 'name');
  await p.close();
});

test('inquiry form: a failed endpoint keeps the details and shows an error, not a success', { skip: !CHROME && 'Chrome not found' }, async () => {
  const p = await page('/contact', 1280);
  await p.evaluate(() => { document.querySelector('[data-form]').dataset.endpoint = '/__qa-endpoint-that-fails'; });
  await p.type('#f-name', 'QA Test'); await p.type('#f-email', 'qa@example.test');
  await p.click('[data-submit]');
  await p.waitForFunction(() => document.querySelector('[data-status]').textContent.trim().length > 0);
  const s = await p.evaluate(() => ({ thanks: !document.querySelector('[data-thanks]').hidden, name: document.querySelector('#f-name').value, status: document.querySelector('[data-status]').textContent }));
  assert.equal(s.thanks, false);
  assert.equal(s.name, 'QA Test');
  assert.match(s.status, /didn't go through/);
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
