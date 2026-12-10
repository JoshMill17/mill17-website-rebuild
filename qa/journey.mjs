// Journey + keyboard checks in Chromium and WebKit (Playwright emulation, not real devices).
import { chromium, webkit } from 'playwright';
const base = process.argv[2]; const results = [];
const log = (eng, k, v) => { results.push([eng, k, v]); console.log(eng.padEnd(8), k.padEnd(48), v); };
for (const [eng, type] of [['chromium', chromium], ['webkit', webkit]]) {
  const browser = await type.launch(eng === 'chromium' ? { executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe' } : {});
  // --- mobile: menu, overflow, primary CTA
  for (const w of [320, 390]) {
    const ctx = await browser.newContext({ viewport: { width: w, height: 700 }, isMobile: eng === 'chromium', hasTouch: true });
    const p = await ctx.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message)); p.on('console', m => m.type() === 'error' && errs.push(m.text()));
    for (const r of ['/', '/pricing', '/availability', '/contact', '/gallery', '/our-space', '/journal/wedding-venue-cost-kalamazoo']) {
      await p.goto(base + r, { waitUntil: 'load' });
      const ov = await p.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
      if (ov > 0) log(eng, `${r} @${w} horizontal overflow`, ov + 'px');
    }
    await p.goto(base + '/', { waitUntil: 'load' });
    await p.click('[data-menu]'); const open = await p.isVisible('#mobile-nav');
    await p.keyboard.press('Escape'); const afterEsc = await p.isVisible('#mobile-nav');
    log(eng, `@${w} menu opens / closes on Escape`, `${open} / ${!afterEsc}`);
    const tour = await p.$eval('.tour-bar .go', a => ({ href: a.href, vis: getComputedStyle(a.parentElement).display }));
    log(eng, `@${w} sticky tour bar`, tour.vis + ' -> ' + tour.href.slice(0, 50));
    // landscape
    await p.setViewportSize({ width: 740, height: 360 }); await p.goto(base + '/', { waitUntil: 'load' });
    await p.evaluate(() => window.scrollTo(0, 400)); await p.waitForTimeout(300);
    const land = await p.evaluate(() => { const r = document.querySelector('.top').getBoundingClientRect(); const t = Math.max(0, Math.min(r.bottom, innerHeight) - Math.max(r.top, 0)); const tb = document.querySelector('.tour-bar').getBoundingClientRect().height; return Math.round((t + tb) / innerHeight * 100); });
    log(eng, `@landscape 740x360 sticky chrome covers (scrolled)`, land + '% of viewport');
    if (errs.length) log(eng, `@${w} JS errors`, [...new Set(errs)].join(' | ').slice(0, 200));
    await ctx.close();
  }
  // --- desktop keyboard
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } }); const p = await ctx.newPage();
  await p.goto(base + '/', { waitUntil: 'load' });
  const order = [];
  for (let i = 0; i < 12; i++) { await p.keyboard.press('Tab'); order.push(await p.evaluate(() => { const e = document.activeElement; const cs = getComputedStyle(e); return `${e.tagName.toLowerCase()}:${(e.textContent || e.getAttribute('aria-label') || '').trim().slice(0, 18)}${cs.outlineStyle === 'none' && cs.boxShadow === 'none' ? '[NO-FOCUS-RING]' : ''}`; })); }
  log(eng, 'home tab order (first 12)', order.join(' > '));
  await p.goto(base + '/gallery', { waitUntil: 'load' });
  await p.focus('.tile'); await p.keyboard.press('Enter'); const dlg = await p.isVisible('dialog[open]');
  const inDlg = await p.evaluate(() => !!document.activeElement.closest('dialog'));
  await p.keyboard.press('Escape'); const back = await p.evaluate(() => document.activeElement.classList.contains('tile'));
  log(eng, 'gallery lightbox open / focus inside / Esc returns focus', `${dlg} / ${inDlg} / ${back}`);
  await p.goto(base + '/contact', { waitUntil: 'load' });
  await p.click('form [type=submit]');
  const st = await p.evaluate(() => ({ thanks: !document.querySelector('[data-thanks]').hidden, invalid: [...document.querySelectorAll('form :invalid')].map(e => e.name), described: [...document.querySelectorAll('form [aria-invalid=true]')].map(e => e.name + '->' + (e.getAttribute('aria-describedby') || 'none')) }));
  log(eng, 'contact empty submit', JSON.stringify(st));
  await p.fill('[name=name]', 'QA Test'); await p.fill('[name=email]', 'qa@example.test'); await p.click('form [type=submit]');
  const st2 = await p.evaluate(() => ({ thanks: !document.querySelector('[data-thanks]').hidden, url: location.href }));
  log(eng, 'contact valid submit (no endpoint)', JSON.stringify(st2));
  await p.goto(base + '/availability', { waitUntil: 'load' });
  const cal = await p.evaluate(() => document.querySelectorAll('button.day').length);
  await p.click('button.day:not([disabled])'); const pick = await p.isVisible('[data-picked]');
  log(eng, 'availability: date buttons / pick shows CTA', `${cal} / ${pick}`);
  await ctx.close(); await browser.close();
}
