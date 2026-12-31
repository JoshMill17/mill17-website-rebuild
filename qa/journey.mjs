// Journey + keyboard checks in Chromium and WebKit (Playwright emulation, not real devices).
import { chromium, webkit } from 'playwright';
const base = process.argv[2]; const results = [];
const log = (eng, k, v) => { results.push([eng, k, v]); console.log(eng.padEnd(8), k.padEnd(48), v); };
for (const [eng, type] of [['chromium', chromium], ['webkit', webkit]]) {
  const browser = await type.launch(eng === 'chromium' ? { executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe' } : {});
  // --- mobile: menu, overflow, primary CTA
  for (const w of [320, 390]) {
    const ctx = await browser.newContext({ viewport: { width: w, height: 700 }, isMobile: eng === 'chromium', hasTouch: true });
    await ctx.addInitScript(() => { try { localStorage.setItem('m17-open-house-seen', String(Date.now())); localStorage.setItem('m17-consent', 'denied'); } catch {} });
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
  // --- first visit on a phone: open house invitation (home page only) and the cookie banner
  {
    const fresh = async () => { const c = await browser.newContext({ viewport: { width: 320, height: 568 }, isMobile: eng === 'chromium', hasTouch: true }); return [c, await c.newPage()]; };
    if (Date.now() < Date.parse('2027-01-24T00:00:00-05:00')) {
      let [pc, pp] = await fresh();
      await pp.addInitScript(() => { try { localStorage.setItem('m17-consent', 'denied'); } catch {} }); // keep the 20 s auto-accept out of it
      await pp.goto(base + '/', { waitUntil: 'load' });
      const shown = await pp.waitForSelector('dialog.oh[open]', { timeout: 8000 }).then(() => true, () => false);
      const inside = shown && await pp.evaluate(() => !!document.activeElement?.closest('dialog.oh'));
      await pp.keyboard.press('Escape'); const closed = !(await pp.isVisible('dialog.oh[open]'));
      await pp.reload({ waitUntil: 'load' }); await pp.waitForTimeout(6000); const again = await pp.isVisible('dialog.oh[open]');
      log(eng, 'popup on / : shown / focus inside / Esc closes / not again', `${shown} / ${inside} / ${closed} / ${!again}`);
      await pc.close();
      [pc, pp] = await fresh();
      await pp.addInitScript(() => { try { localStorage.setItem('m17-consent', 'denied'); } catch {} });
      await pp.goto(base + '/pricing', { waitUntil: 'load' }); await pp.waitForTimeout(6000);
      log(eng, 'popup when entering on /pricing (expect false)', String(await pp.isVisible('dialog.oh[open]')));
      await pc.close();
    }
    const [cc, cp] = await fresh();
    await cp.addInitScript(() => { try { localStorage.setItem('m17-open-house-seen', String(Date.now())); } catch {} });
    await cp.goto(base + '/pricing', { waitUntil: 'load' }); await cp.waitForTimeout(600);
    const banner = await cp.isVisible('[data-consent]');
    const cover = await cp.evaluate(() => { const vh = innerHeight; const els = ['[data-consent]', '.tour-bar', '.top', '[data-chat-open]'].map(s => document.querySelector(s)).filter(Boolean);
      const rows = new Set(); for (const e of els) { const b = e.getBoundingClientRect(); if (getComputedStyle(e).display === 'none' || !b.height) continue; for (let y = Math.max(0, Math.floor(b.top)); y < Math.min(vh, b.bottom); y++) rows.add(y); } return Math.round(rows.size / vh * 100); });
    const [launcher, box] = await cp.evaluate(() => ['[data-chat-open]', '[data-consent]'].map(s => document.querySelector(s).getBoundingClientRect().toJSON()));
    const overlap = !(launcher.right <= box.left || launcher.left >= box.right || launcher.bottom <= box.top || launcher.top >= box.bottom);
    await cp.focus('[data-consent-choice="granted"]'); await cp.keyboard.press('Enter');
    const after = await cp.evaluate(() => ({ hidden: document.querySelector('[data-consent]').hidden, stored: localStorage.getItem('m17-consent'), focus: document.activeElement === document.body ? 'body (lost)' : document.activeElement.tagName }));
    await cp.reload({ waitUntil: 'load' }); const back = await cp.isVisible('[data-consent]');
    await cp.click('[data-consent-open]'); const reopened = await cp.isVisible('[data-consent]');
    log(eng, 'consent @320x568: shown / screen covered / overlaps chat launcher', `${banner} / ${cover}% / ${overlap}`);
    log(eng, 'consent: Enter on Accept -> hidden, stored, focus after', `${after.hidden} / ${after.stored} / ${after.focus}`);
    log(eng, 'consent: gone after reload / footer link reopens', `${!back} / ${reopened}`);
    await cc.close();
  }
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } }); const p = await ctx.newPage();
  await ctx.addInitScript(() => { try { localStorage.setItem('m17-open-house-seen', String(Date.now())); localStorage.setItem('m17-consent', 'denied'); } catch {} });
  await p.goto(base + '/', { waitUntil: 'load' });
  const order = [];
  for (let i = 0; i < 12; i++) { await p.keyboard.press('Tab'); order.push(await p.evaluate(() => { const e = document.activeElement; const cs = getComputedStyle(e); return `${e.tagName.toLowerCase()}:${(e.textContent || e.getAttribute('aria-label') || '').trim().slice(0, 18)}${cs.outlineStyle === 'none' && cs.boxShadow === 'none' ? '[NO-FOCUS-RING]' : ''}`; })); }
  log(eng, 'home tab order (first 12)', order.join(' > '));
  await p.goto(base + '/gallery', { waitUntil: 'load' });
  await p.focus('.tile'); await p.keyboard.press('Enter'); const dlg = await p.isVisible('dialog[open]');
  const inDlg = await p.evaluate(() => !!document.activeElement.closest('dialog'));
  await p.keyboard.press('Escape'); const back = await p.evaluate(() => document.activeElement.classList.contains('tile'));
  log(eng, 'gallery lightbox open / focus inside / Esc returns focus', `${dlg} / ${inDlg} / ${back}`);
  // Contact is Mill 17's HoneyBook form (third-party iframe). Never submitted here: a real submission is a real lead.
  await p.goto(base + '/contact', { waitUntil: 'load' });
  const hb = await p.waitForSelector('[data-hb-form] iframe', { timeout: 20000 }).then(() => true, () => false);
  const hbTitle = hb ? await p.$eval('[data-hb-form] iframe', f => f.getAttribute('title')) : null;
  log(eng, 'contact: HoneyBook form loads / iframe title', `${hb} / ${hbTitle}`);
  const blocked = await ctx.newPage(); await blocked.route(/honeybook\.com/, r => r.abort());
  await blocked.goto(base + '/contact', { waitUntil: 'load' }); await blocked.waitForTimeout(10500);
  log(eng, 'contact: HoneyBook blocked -> phone/email shown', String(await blocked.isVisible('[data-hb-fallback]')));
  await blocked.close();
  await p.goto(base + '/availability', { waitUntil: 'load' });
  const cal = await p.evaluate(() => document.querySelectorAll('button.day').length);
  await p.click('button.day:not([disabled])'); const pick = await p.isVisible('[data-picked]');
  log(eng, 'availability: date buttons / pick shows CTA', `${cal} / ${pick}`);
  await ctx.close(); await browser.close();
}
