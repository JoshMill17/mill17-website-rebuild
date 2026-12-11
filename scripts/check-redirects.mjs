// Verifies that every URL from the old Wix site, and every redirect in public/_redirects,
// resolves correctly on a deployed copy of this site.
//
//   node scripts/check-redirects.mjs                       # checks the preview host
//   node scripts/check-redirects.mjs https://www.mill17events.com   # after launch
//
// Exit code 1 if anything is wrong, so it can run in CI.
import { readFileSync } from 'node:fs';

const base = (process.argv[2] || 'https://mill17-website-rebuild-emh.pages.dev').replace(/\/$/, '');

// Every URL found on the live Wix site (sitemap + link crawl + probes, Dec 10, 2026).
const legacyUrls = ['/', '/home', '/pricing', '/availability', '/contact', '/bridal-open-house',
  '/win-a-wedding', '/official-rules', '/copy-of-pricing', '/our-space'];

const rules = readFileSync(new URL('../public/_redirects', import.meta.url), 'utf8')
  .split('\n').map(l => l.trim()).filter(l => l && !l.startsWith('#'))
  .map(l => l.split(/\s+/)).filter(([from]) => from.startsWith('/'))
  .map(([from, to, status]) => ({ from, to, status: Number(status || 301) }));

let failures = 0;
const fail = msg => { failures++; console.log('  FAIL ' + msg); };

console.log(`Checking ${base}\n\nRedirect rules (${rules.length}):`);
for (const r of rules) {
  const res = await fetch(base + r.from, { redirect: 'manual' });
  const loc = res.headers.get('location') || '';
  const target = new URL(loc, base + '/');
  const expected = new URL(r.to, base + '/');
  const ok = res.status === r.status && target.href.replace(/\/$/, '') === expected.href.replace(/\/$/, '');
  ok ? console.log(`  ok   ${r.from} -> ${r.to} (${res.status})`) : fail(`${r.from}: got ${res.status} ${loc}, want ${r.status} ${r.to}`);
}

console.log(`\nLegacy Wix URLs (${legacyUrls.length}) must end on a 200 page in at most one hop:`);
for (const path of legacyUrls) {
  let url = base + path, hops = 0, res;
  for (;;) {
    res = await fetch(url, { redirect: 'manual' });
    if (res.status < 300 || res.status >= 400) break;
    url = new URL(res.headers.get('location'), url).href; hops++;
    if (hops > 3) break;
  }
  const ok = res.status === 200 && hops <= 1;
  ok ? console.log(`  ok   ${path} -> ${url.replace(base, '') || '/'} (${hops} hop${hops === 1 ? '' : 's'})`)
     : fail(`${path}: ended ${res.status} at ${url} after ${hops} hops`);
}

console.log(failures ? `\n${failures} problem(s).` : '\nAll redirects check out.');
process.exit(failures ? 1 : 0);
