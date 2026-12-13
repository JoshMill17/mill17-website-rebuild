// Launch gate: builds the site exactly as production will (PUBLIC_POC=false) into .launch-check/
// and fails if anything that must not reach www.mill17events.com is still there.
//
//   npm run check:launch
//
// Uses the same PUBLIC_* variables you will set in Cloudflare Pages, so set them in your shell first
// to check the real configuration (e.g. $env:PUBLIC_GTM_ID='GTM-XXXXXXX' in PowerShell).
import { execSync } from 'node:child_process';
import { readFileSync, readdirSync, statSync, rmSync } from 'node:fs';
import { join, relative } from 'node:path';

const root = new URL('..', import.meta.url).pathname.replace(/^\/(\w:)/, '$1');
const out = join(root, '.launch-check');
const ORIGIN = 'https://www.mill17events.com';
rmSync(out, { recursive: true, force: true });
execSync(`npx astro build --outDir "${out}"`, { cwd: root, stdio: 'ignore', env: { ...process.env, PUBLIC_POC: 'false', SITE_URL: '' } });

const walk = d => readdirSync(d).flatMap(f => statSync(join(d, f)).isDirectory() ? walk(join(d, f)) : [join(d, f)]);
const pages = walk(out).filter(f => f.endsWith('.html')).map(f => ({ path: '/' + relative(out, f).replace(/\\/g, '/').replace(/(index)?\.html$/, ''), html: readFileSync(f, 'utf8') }));
const blockers = [], warnings = [];

for (const p of pages) {
  const fills = (p.html.match(/<mark class="fill"/g) || []).length;
  if (fills) blockers.push(`${p.path}: ${fills} [fill in] marker(s) visible to visitors`);
  if (!['/404', '/contact/thanks'].includes(p.path) && /<meta name="robots" content="[^"]*noindex/.test(p.html)) blockers.push(`${p.path}: noindex in a production build`);
  if (/proof of concept/i.test(p.html)) blockers.push(`${p.path}: "proof of concept" text`);
  if (/Sample calendar/.test(p.html)) blockers.push(`${p.path}: sample calendar data`);
  const canonical = (p.html.match(/<link rel="canonical" href="([^"]+)"/) || [])[1];
  if (p.path !== '/404' && (!canonical?.startsWith(ORIGIN) || canonical.endsWith('.html'))) blockers.push(`${p.path}: canonical ${canonical}`);
  const leaks = p.html.match(/https?:\/\/(localhost|127\.0\.0\.1|[\w-]+\.pages\.dev)[^"'\s<]*/g);
  if (leaks) blockers.push(`${p.path}: preview/local URL in page: ${[...new Set(leaks)].slice(0, 2).join(', ')}`);
}
const sitemap = walk(out).filter(f => /sitemap-\d+\.xml$/.test(f)).map(f => readFileSync(f, 'utf8')).join('');
for (const loc of sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)) if (!loc[1].startsWith(ORIGIN)) blockers.push(`sitemap lists ${loc[1]}`);
if (!readFileSync(join(out, 'robots.txt'), 'utf8').includes(`Sitemap: ${ORIGIN}/sitemap-index.xml`)) blockers.push('robots.txt does not point at the production sitemap');

const contact = pages.find(p => p.path === '/contact')?.html || '';
if (!/class="hb-p-[0-9a-f]{24}-1/.test(contact) || !contact.includes('placement-controller.min.js')) blockers.push('/contact: HoneyBook inquiry form embed missing');
if (!pages.some(p => p.path === '/contact/thanks')) blockers.push('/contact/thanks missing: HoneyBook\'s after-submit redirect would 404');
warnings.push('Manual step: in HoneyBook, set the contact form\'s after-submit redirect to https://www.mill17events.com/contact/thanks (only once the domain points at this site)');
if (!process.env.PUBLIC_GTM_ID) warnings.push('PUBLIC_GTM_ID not set: no analytics will load');
if (!process.env.PUBLIC_RSVP_URL && new Date() < new Date('2026-12-20T18:00:00-05:00')) warnings.push('PUBLIC_RSVP_URL not set: open house RSVP goes by email');
if (/^# https:\/\/mill17-website-rebuild\.pages\.dev/m.test(readFileSync(join(root, 'public/_redirects'), 'utf8'))) warnings.push('pages.dev -> www redirect in public/_redirects is still commented out (uncomment once the custom domain is live)');

rmSync(out, { recursive: true, force: true });
console.log(`Launch check: ${pages.length} pages built with PUBLIC_POC=false\n`);
if (blockers.length) { console.log(`BLOCKERS (${blockers.length}):`); blockers.forEach(b => console.log('  ✗ ' + b)); }
if (warnings.length) { console.log(`\nWARNINGS (${warnings.length}):`); warnings.forEach(w => console.log('  ! ' + w)); }
if (!blockers.length) console.log('\nNo blockers.');
process.exit(blockers.length ? 1 : 0);
