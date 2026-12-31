// Browser regression checks on the built site, in local Chrome via puppeteer-core.
// Skips (does not fail) when Chrome isn't installed, e.g. in Cloudflare's build image.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { readFileSync, existsSync, statSync } from 'node:fs';
import { join, extname } from 'node:path';
import { onRequestPost } from '../functions/api/chat.js';
import { openHouse } from '../src/data/open-house.js';

const CHROME = [process.env.CHROME_PATH, 'C:/Program Files/Google/Chrome/Application/chrome.exe',
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', '/usr/bin/google-chrome'].find(p => p && existsSync(p));
const dist = new URL('../dist/', import.meta.url).pathname.replace(/^\/(\w:)/, '$1');
const types = { '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript', '.webp': 'image/webp', '.jpg': 'image/jpeg', '.png': 'image/png', '.woff2': 'font/woff2' };
let server, browser, base;
// /api/chat runs the real Pages Function, with Workers AI stubbed: 'ai' streams a canned reply, 'down' returns a 500.
let chatMode = 'ai';
const chatReply = 'Venue rental runs $8,000 to $10,500. See /pricing for every date, or call (269) 359-0286.';
const chatEnv = () => ({
  ASSETS: { fetch: async u => new Response(readFileSync(join(dist, new URL(u).pathname))) },
  AI: { run: async () => new ReadableStream({ start(c) {
    for (const w of chatReply.split(/(?<= )/)) c.enqueue(new TextEncoder().encode(`data: ${JSON.stringify({ response: w })}\n\n`));
    c.enqueue(new TextEncoder().encode('data: [DONE]\n\n')); c.close();
  } }) },
});
async function chatApi(req, res) {
  if (chatMode === 'down') { res.writeHead(500); return res.end(); }
  const chunks = []; for await (const c of req) chunks.push(c);
  const r = await onRequestPost({ env: chatEnv(), request: new Request(base + '/api/chat', { method: 'POST', headers: req.headers, body: Buffer.concat(chunks) }) });
  res.writeHead(r.status, Object.fromEntries(r.headers)); res.end(Buffer.from(await r.arrayBuffer()));
}

before(async () => {
  if (!CHROME) return;
  server = createServer((req, res) => {
    if (req.method === 'POST' && req.url === '/api/chat') return chatApi(req, res);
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

// Every test page has already seen the open house invitation today, so it can't pop
// up over whatever a test is clicking. The popup's own tests opt back in with { popup: true }.
const newPage = async ({ popup = false, consent = false } = {}) => {
  // Popup tests get a fresh profile (empty localStorage), like a first-time visitor.
  const p = popup || consent ? await (await browser.createBrowserContext()).newPage() : await browser.newPage();
  // Every test page has also already answered the cookie banner, unless a test asks for { consent: true }.
  await p.evaluateOnNewDocument((popup, consent) => { try { if (!popup) localStorage.setItem('m17-open-house-seen', String(Date.now())); if (!consent) localStorage.setItem('m17-consent', 'denied'); } catch {} }, popup, consent);
  return p;
};
const page = async (path, width = 390, opts) => {
  const p = await newPage(opts);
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
  const p = await newPage();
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

// ---------- Chat assistant ----------
// Waits for the opening animation too: clicks during it can land where the panel was a moment ago.
const openChat = async p => {
  await p.click('[data-chat-open]');
  await p.waitForSelector('#chat-panel:not([hidden])');
  await p.$eval('#chat-panel', n => Promise.all(n.getAnimations().map(a => a.finished.catch(() => {}))));
};
const lastBot = p => p.$$eval('.chat-log .msg.bot', n => n.at(-1)?.textContent || '');

test('chat: opens from the launcher, focuses the question box, and Escape closes it back to the launcher', { skip: !CHROME && 'Chrome not found' }, async () => {
  const p = await page('/', 1280);
  await openChat(p);
  assert.equal(await p.evaluate(() => document.activeElement?.id), 'chat-input');
  assert.equal(await p.$eval('[data-chat-open]', b => b.getAttribute('aria-expanded')), 'true');
  assert.equal(await p.$eval('#chat-panel', n => n.getAttribute('aria-modal')), 'false', 'on desktop the chat floats beside the page, non-modal');
  assert.equal(await p.evaluate(() => [...document.body.children].some(n => n.inert)), false, 'desktop page stays usable while the chat is open');
  await p.keyboard.press('Escape');
  assert.equal(await p.$eval('#chat-panel', n => n.hidden), true);
  assert.equal(await p.evaluate(() => document.activeElement?.hasAttribute('data-chat-open')), true);
  await p.close();
});

test('chat: a starter question streams an answer with working links, and the chat follows to the next page', { skip: !CHROME && 'Chrome not found' }, async () => {
  chatMode = 'ai';
  const p = await page('/', 1280);
  await p.evaluate(() => sessionStorage.clear());
  await openChat(p);
  await p.click('[data-chat-starters] [data-q]');
  await p.waitForFunction(() => /10,500/.test(document.querySelectorAll('.chat-log .msg.bot')[1]?.textContent || ''));
  assert.equal(await p.$eval('[data-chat-starters]', n => n.hidden), true, 'starter questions hide once the chat begins');
  assert.equal(await p.$eval('.chat-log .msg.user', n => n.textContent), 'How much does a wedding cost?');
  const hrefs = await p.$$eval('.chat-log .msg.bot a', as => as.map(a => [a.getAttribute('href'), a.textContent]));
  assert.deepEqual(hrefs, [['/pricing', 'Pricing'], ['tel:+12693590286', '(269) 359-0286']]);
  assert.ok(await p.evaluate(() => (window.dataLayer || []).some(e => e.event === 'chat_question' && e.question_source === 'suggestion')));
  assert.ok(!(await p.evaluate(() => JSON.stringify(window.dataLayer || []))).includes('wedding cost'), 'question text must never reach analytics');
  await Promise.all([p.waitForNavigation(), p.click('.chat-log .msg.bot a[href="/pricing"]')]);
  assert.equal(await p.$eval('#chat-panel', n => n.hidden), false, 'chat stays open on the next page (desktop)');
  assert.match(await lastBot(p), /10,500/, 'conversation carries over');
  await p.click('[data-chat-reset]');
  assert.equal(await p.$$eval('.chat-log .msg', n => n.length), 1, 'Start over clears the conversation');
  await p.close();
});

test('chat: typing a question and pressing Enter sends it; model text is never treated as HTML', { skip: !CHROME && 'Chrome not found' }, async () => {
  chatMode = 'ai';
  const p = await page('/faq', 1280);
  await p.evaluate(() => sessionStorage.clear());
  await openChat(p);
  await p.type('#chat-input', '<img src=x onerror=alert(1)>');
  await p.keyboard.press('Enter');
  await p.waitForFunction(() => document.querySelectorAll('.chat-log .msg.bot').length === 2 && !document.querySelector('.chat-log .typing'));
  assert.equal(await p.$eval('#chat-input', i => i.value), '', 'box clears after sending');
  assert.equal(await p.$$eval('.chat-log img', n => n.length), 0, 'typed HTML must render as text');
  assert.match(await p.$eval('.chat-log .msg.user', n => n.textContent), /<img src=x/);
  await p.close();
});

test('chat: if the assistant is down, the visitor gets the phone number instead of a dead end', { skip: !CHROME && 'Chrome not found' }, async () => {
  chatMode = 'down';
  const p = await page('/', 1280);
  await p.evaluate(() => sessionStorage.clear());
  await openChat(p);
  await p.type('#chat-input', 'Do you have a rain plan?');
  await p.keyboard.press('Enter');
  await p.waitForFunction(() => document.querySelectorAll('.chat-log .msg.bot').length === 2);
  assert.match(await lastBot(p), /call \(269\) 359-0286/);
  assert.equal(await p.$eval('[data-chat-send]', b => b.disabled), false, 'can ask again');
  chatMode = 'ai';
  await p.close();
});

test('chat on a phone: the launcher sits above the Call / Tour bar and the chat fills the screen', { skip: !CHROME && 'Chrome not found' }, async () => {
  const p = await page('/pricing', 390);
  await p.evaluate(() => sessionStorage.clear());
  const [launcher, bar] = await p.evaluate(() => ['[data-chat-open]', '.tour-bar'].map(s => document.querySelector(s).getBoundingClientRect().toJSON()));
  assert.ok(launcher.bottom <= bar.top, `launcher (bottom ${launcher.bottom}) overlaps the tour bar (top ${bar.top})`);
  assert.ok(launcher.width >= 44 && launcher.height >= 44, 'launcher is a comfortable tap target');
  await openChat(p);
  await p.evaluate(() => Promise.all(document.getAnimations().map(a => a.finished.catch(() => {}))));
  const panel = await p.$eval('#chat-panel', n => n.getBoundingClientRect().toJSON());
  assert.ok(panel.width === 390 && panel.top === 0 && panel.height >= 800, `panel should fill the screen: ${JSON.stringify(panel)}`);
  assert.equal(await p.evaluate(() => document.documentElement.classList.contains('chat-lock')), true, 'page behind does not scroll');
  // Full-screen on a phone, so it is modal: Tab never lands on the hidden page behind it.
  assert.equal(await p.$eval('#chat-panel', n => n.getAttribute('aria-modal')), 'true');
  for (let i = 0; i < 12; i++) {
    await p.keyboard.press('Tab');
    // Past the last control, focus may go to the browser's own toolbar (activeElement = body): that's fine.
    const where = await p.evaluate(() => { const a = document.activeElement; return !a || a === document.body || a.closest('#chat-panel') ? 'ok' : a.outerHTML.slice(0, 80); });
    assert.equal(where, 'ok', `Tab ${i + 1} reached the hidden page behind the full-screen chat`);
  }
  await p.click('[data-chat-close]');
  assert.equal(await p.evaluate(() => document.documentElement.classList.contains('chat-lock')), false);
  assert.equal(await p.evaluate(() => [...document.body.children].some(n => n.inert)), false, 'page is usable again after closing');
  await p.close();
});

// ---------- Bridal Open House invitation (popup, at most once every 24 hours) ----------
// Only meaningful until the event ends; after that the build leaves the popup out and these skip.
const ohEnds = openHouse.expiresAt.getTime();
const ohSkip = !CHROME ? 'Chrome not found' : Date.now() >= ohEnds ? 'open house is over' : false;
const ohOpen = p => p.waitForSelector('dialog.oh[open]', { timeout: 8000 });

const wait = ms => new Promise(r => setTimeout(r, ms));

test('open house popup: appears about 5 s after the home page loads, Escape closes it, and it returns only after 24 hours', { skip: ohSkip }, async () => {
  const p = await page('/', 1280, { popup: true });
  await wait(3500);
  assert.equal(await p.$eval('dialog.oh', d => d.open), false, 'not shown early');
  await ohOpen(p);
  assert.equal(await p.evaluate(() => !!document.activeElement?.closest('dialog.oh')), true, 'focus moves into the invitation');
  assert.match(await p.$eval('dialog.oh', d => d.textContent), /Saturday, January 23, 2027[\s\S]*10 AM – 1 PM[\s\S]*chance to win your wedding/);
  assert.ok(await p.evaluate(() => (window.dataLayer || []).some(e => e.event === 'popup_view' && e.popup_name === 'open_house')));
  await p.keyboard.press('Escape');
  assert.equal(await p.$eval('dialog.oh', d => d.open), false);
  await p.reload({ waitUntil: 'load' });
  await wait(6000);
  assert.equal(await p.$eval('dialog.oh', d => d.open), false, 'not again within 24 hours');
  await p.evaluate(() => localStorage.setItem('m17-open-house-seen', String(Date.now() - 24 * 3600e3 - 1000)));
  await p.reload({ waitUntil: 'load' });
  await ohOpen(p);
  await p.close();
});

test('open house popup: never shows once the event has ended (January 24, 12:00 AM Eastern)', { skip: ohSkip }, async () => {
  assert.equal(new Date(ohEnds).toISOString(), '2027-01-24T05:00:00.000Z');
  const p = await newPage({ popup: true });
  await p.evaluateOnNewDocument(end => { Date.now = () => end; }, ohEnds);
  await p.goto(base + '/', { waitUntil: 'load' });
  await wait(6000);
  assert.equal(await p.$eval('dialog.oh', d => d.open), false);
  await p.close();
});

test('open house popup: still shows a minute before it ends', { skip: ohSkip }, async () => {
  const p = await newPage({ popup: true });
  await p.evaluateOnNewDocument(t => { Date.now = () => t; }, ohEnds - 60000);
  await p.goto(base + '/', { waitUntil: 'load' });
  await ohOpen(p);
  await p.close();
});

test('open house page: a copy opened after the end switches itself to the post-event page', { skip: ohSkip }, async () => {
  const p = await newPage();
  await p.evaluateOnNewDocument(t => { Date.now = () => t; }, ohEnds);
  await p.goto(base + '/bridal-open-house', { waitUntil: 'load' });
  await p.waitForFunction(() => /Thank you for joining us/.test(document.querySelector('h1').textContent), { timeout: 5000 });
  assert.doesNotMatch(await p.$eval('main', m => m.innerHTML), /facebook|giveaway|parking|January 23/i);
  await p.close();
});

test('open house popup: the close button and the backdrop close it; "Learn More" goes to the open house page', { skip: ohSkip }, async () => {
  let p = await page('/', 390, { popup: true });
  await ohOpen(p);
  await p.click('.oh-close');
  assert.equal(await p.$eval('dialog.oh', d => d.open), false, 'close button closes it');
  await p.close();

  p = await page('/', 1280, { popup: true });
  await ohOpen(p);
  await p.mouse.click(20, 400); // the dimmed backdrop, outside the card
  assert.equal(await p.$eval('dialog.oh', d => d.open), false, 'backdrop click closes it');
  await p.close();

  p = await page('/', 1280, { popup: true });
  await ohOpen(p);
  await p.$eval('dialog.oh', d => Promise.all(d.getAnimations().map(a => a.finished.catch(() => {}))));
  await Promise.all([p.waitForNavigation(), p.click('[data-oh-cta]')]);
  assert.equal(new URL(p.url()).pathname.replace(/\.html$/, ''), '/bridal-open-house');
  await p.close();
});

test('open house popup: does not interrupt a visitor who has the chat open', { skip: ohSkip }, async () => {
  const p = await page('/', 1280, { popup: true });
  await p.click('[data-chat-open]');
  await wait(6000);
  assert.equal(await p.$eval('dialog.oh', d => d.open), false);
  await p.close();
});

// ---------- Cookie consent ----------
test('cookie banner: shows to a new visitor, records the choice in consent mode, stays gone, and reopens from the footer', { skip: !CHROME && 'Chrome not found' }, async () => {
  const p = await page('/faq', 390, { consent: true });
  await p.waitForSelector('[data-consent]:not([hidden])');
  await p.$eval('[data-consent]', el => Promise.all(el.getAnimations().map(a => a.finished.catch(() => {}))));
  const box = await p.$eval('[data-consent]', el => { const r = el.getBoundingClientRect(), bar = document.querySelector('.tour-bar')?.getBoundingClientRect(); return { bottom: r.bottom, barTop: bar?.top ?? innerHeight }; });
  assert.ok(box.bottom <= box.barTop, 'banner sits above the Call / Schedule a Tour bar');
  await p.click('[data-consent-choice="granted"]');
  assert.equal(await p.$eval('[data-consent]', el => el.hidden), true);
  const update = await p.evaluate(() => (window.dataLayer || []).map(e => Array.from(e.length !== undefined && typeof e !== 'string' ? e : [])).find(a => a[0] === 'consent' && a[1] === 'update'));
  assert.deepEqual(update, ['consent', 'update', { analytics_storage: 'granted' }]);
  assert.equal(await p.evaluate(() => localStorage.getItem('m17-consent')), 'granted');
  await p.goto(base + '/pricing', { waitUntil: 'load' });
  assert.equal(await p.$eval('[data-consent]', el => el.hidden), true, 'not asked again');
  await p.$eval('footer [data-consent-open]', a => a.click());
  assert.equal(await p.$eval('[data-consent]', el => el.hidden), false, 'Cookie settings reopens it');
  await p.click('[data-consent-choice="denied"]');
  assert.equal(await p.evaluate(() => localStorage.getItem('m17-consent')), 'denied');
  await p.close();
});

test('cookie banner: compact on small phones, keeps the chat launcher out from under it, and returns keyboard focus after a choice', { skip: !CHROME && 'Chrome not found' }, async () => {
  const p = await page('/faq', 320, { consent: true });
  await p.setViewport({ width: 320, height: 568, isMobile: true, hasTouch: true });
  await p.waitForSelector('[data-consent]:not([hidden])');
  const h = await p.$eval('[data-consent]', el => el.getBoundingClientRect().height);
  assert.ok(h <= 130, `banner is ${h}px tall on a 320x568 phone`);
  assert.equal(await p.$eval('.chat-launch', el => getComputedStyle(el).visibility), 'hidden', 'chat launcher hidden while the banner is open');
  await p.focus('[data-consent-choice="denied"]');
  await p.keyboard.press('Enter');
  assert.equal(await p.evaluate(() => document.activeElement?.id), 'main', 'first-visit choice moves focus to the page content');
  assert.equal(await p.$eval('.chat-launch', el => getComputedStyle(el).visibility), 'visible', 'chat launcher back after choosing');
  await p.focus('footer [data-consent-open]');
  await p.keyboard.press('Enter');
  await p.focus('[data-consent-choice="granted"]');
  await p.keyboard.press('Enter');
  assert.equal(await p.evaluate(() => document.activeElement?.hasAttribute('data-consent-open')), true, 'focus returns to Cookie settings');
  await p.close();
});

test('cookie banner: accepts on its own after 20 seconds of undecided browsing, counted across pages, and says so', { skip: !CHROME && 'Chrome not found' }, async () => {
  // Start as if the banner had already been on screen for 17 s earlier in this visit.
  const p = await newPage({ consent: true });
  await p.evaluateOnNewDocument(() => { if (!sessionStorage.getItem('seeded')) { sessionStorage.setItem('seeded', '1'); sessionStorage.setItem('m17-consent-ms', '17000'); } });
  await p.goto(base + '/faq', { waitUntil: 'load' });
  await p.waitForSelector('[data-consent]:not([hidden])');
  assert.match(await p.$eval('[data-consent]', el => el.textContent), /unless you decline/);
  assert.equal(await p.evaluate(() => localStorage.getItem('m17-consent')), null, 'nothing decided yet');
  await p.goto(base + '/pricing', { waitUntil: 'load' }); // time on /faq carries over
  assert.equal(await p.$eval('[data-consent]', el => el.hidden), false, 'still asking on the next page');
  await p.waitForFunction(() => localStorage.getItem('m17-consent') === 'granted', { timeout: 6000 });
  assert.equal(await p.$eval('[data-consent]', el => el.hidden), true, 'banner closes once accepted');
  assert.ok(await p.evaluate(() => (window.dataLayer || []).some(e => e.event === 'consent_choice' && e.consent === 'granted' && e.method === 'timeout')));
  await p.close();

  // Declining stops the clock for good.
  const q = await page('/faq', 1280, { consent: true });
  await q.waitForSelector('[data-consent]:not([hidden])');
  await q.evaluate(() => sessionStorage.setItem('m17-consent-ms', '19000'));
  await q.click('[data-consent-choice="denied"]');
  await new Promise(r => setTimeout(r, 1500));
  assert.equal(await q.evaluate(() => localStorage.getItem('m17-consent')), 'denied');
  await q.close();
});

test('cookie banner: time in a background tab does not count toward accepting', { skip: !CHROME && 'Chrome not found' }, async () => {
  const p = await page('/faq', 1280, { consent: true });
  // Load as a tab the visitor hasn't looked at yet, with 19 s of the 20 s already used up.
  await p.evaluateOnNewDocument(() => {
    window.__vis = 'hidden';
    Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => window.__vis });
    sessionStorage.setItem('m17-consent-ms', '19000');
  });
  await p.goto(base + '/pricing', { waitUntil: 'load' });
  await new Promise(r => setTimeout(r, 3000));
  assert.equal(await p.evaluate(() => localStorage.getItem('m17-consent')), null, 'hidden tab never accepts');
  await p.evaluate(() => { window.__vis = 'visible'; document.dispatchEvent(new Event('visibilitychange')); });
  assert.equal(await p.evaluate(() => localStorage.getItem('m17-consent')), null, 'not at the instant it becomes visible');
  await p.waitForFunction(() => localStorage.getItem('m17-consent') === 'granted', { timeout: 4000 });
  await p.close();
});
