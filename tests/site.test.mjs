// Static checks over the built site (run after `npm run build`; `npm test` does both).
// Fast, no browser needed. Each test guards a problem found in launch QA.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, existsSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';

const dist = new URL('../dist/', import.meta.url).pathname.replace(/^\/(\w:)/, '$1');
assert.ok(existsSync(join(dist, 'index.html')), 'dist/ is missing: run `npm run build` first');

const walk = d => readdirSync(d).flatMap(f => statSync(join(d, f)).isDirectory() ? walk(join(d, f)) : [join(d, f)]);
const pages = walk(dist).filter(f => f.endsWith('.html')).map(file => {
  const rel = relative(dist, file).replace(/\\/g, '/');
  const path = rel === 'index.html' ? '/' : '/' + rel.replace(/\.html$/, '');
  return { file, path, html: readFileSync(file, 'utf8') };
});
const content = pages.filter(p => p.path !== '/404');
const attr = (html, re) => (html.match(re) || [])[1];

test('every page has a title, a description and exactly one H1', () => {
  for (const p of content) {
    assert.ok(attr(p.html, /<title>([^<]+)<\/title>/), `${p.path}: missing <title>`);
    assert.ok(attr(p.html, /<meta name="description" content="([^"]{50,})"/), `${p.path}: missing or short description`);
    assert.equal((p.html.match(/<h1[\s>]/g) || []).length, 1, `${p.path}: needs exactly one <h1>`);
  }
});

test('titles and descriptions are unique', () => {
  for (const key of [/<title>([^<]+)<\/title>/, /<meta name="description" content="([^"]+)"/]) {
    const seen = new Map();
    for (const p of content) { const v = attr(p.html, key); assert.ok(!seen.has(v), `${p.path} duplicates ${seen.get(v)}: ${v}`); seen.set(v, p.path); }
  }
});

test('canonical and og:url are the clean URL of the page itself (no .html)', () => {
  for (const p of content) {
    const canonical = attr(p.html, /<link rel="canonical" href="([^"]+)"/);
    assert.ok(canonical, `${p.path}: no canonical`);
    assert.ok(!canonical.endsWith('.html'), `${p.path}: canonical ends in .html (${canonical})`);
    assert.equal(new URL(canonical).pathname, p.path, `${p.path}: canonical points elsewhere (${canonical})`);
    assert.equal(attr(p.html, /<meta property="og:url" content="([^"]+)"/), canonical, `${p.path}: og:url != canonical`);
  }
});

test('structured data parses as JSON', () => {
  for (const p of pages) for (const m of p.html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g))
    assert.doesNotThrow(() => JSON.parse(m[1]), `${p.path}: invalid JSON-LD`);
});

test('every image has alt text and reserved dimensions, and every srcset file exists', () => {
  for (const p of pages) {
    for (const [tag] of p.html.matchAll(/<img\b[^>]*>/g)) {
      if (tag.includes('data-lb-img')) continue; // lightbox, filled in by script
      assert.match(tag, /\balt="/, `${p.path}: <img> without alt: ${tag.slice(0, 80)}`);
      assert.match(tag, /\bwidth="\d+"[^>]*\bheight="\d+"/, `${p.path}: <img> without width/height: ${tag.slice(0, 80)}`);
    }
    for (const m of p.html.matchAll(/srcset="([^"]+)"/g)) for (const c of m[1].split(',')) {
      const url = c.trim().split(' ')[0];
      assert.ok(existsSync(join(dist, url)), `${p.path}: srcset file missing: ${url}`);
    }
  }
});

test('the hero image is preloaded on the home page only', () => {
  for (const p of content) {
    const preloads = (p.html.match(/rel="preload" as="image"/g) || []).length;
    assert.equal(preloads, p.path === '/' ? 1 : 0, `${p.path}: ${preloads} image preload(s)`);
  }
});

test('internal links and fragment targets resolve', () => {
  const paths = new Set(pages.map(p => p.path));
  for (const p of pages) for (const m of p.html.matchAll(/<a\b[^>]*href="(\/[^"]*)"/g)) {
    const [path, hash] = m[1].split('#');
    const clean = path.replace(/\/$/, '') || '/';
    const isFile = existsSync(join(dist, clean));
    assert.ok(paths.has(clean) || isFile, `${p.path}: broken link ${m[1]}`);
    if (hash && paths.has(clean)) assert.match(pages.find(x => x.path === clean).html, new RegExp(`id="${hash}"`), `${p.path}: missing #${hash} on ${clean}`);
  }
});

test('redirect targets exist', () => {
  const rules = readFileSync(join(dist, '_redirects'), 'utf8').split('\n').map(l => l.trim()).filter(l => l.startsWith('/')).map(l => l.split(/\s+/));
  const paths = new Set(pages.map(p => p.path));
  for (const [from, to] of rules) if (to.startsWith('/')) assert.ok(paths.has(to), `_redirects ${from} -> ${to}: target not built`);
});

test('availability calendar uses no invalid ARIA grid roles', () => {
  const html = pages.find(p => p.path === '/availability').html;
  assert.doesNotMatch(html, /role="(grid|gridcell|columnheader)"/);
});

test('contact page embeds Mill 17\'s HoneyBook form, with a phone/email fallback', () => {
  const html = pages.find(p => p.path === '/contact').html;
  assert.match(html, /class="hb-p-693b034887a07000368af924-1/, 'HoneyBook placement div missing');
  assert.match(html, /placement-controller\.min\.js/, 'HoneyBook loader script missing');
  assert.match(html, /data-hb-fallback[^>]*hidden/, 'fallback message missing or visible by default');
  assert.doesNotMatch(html, /<form\b(?![^>]*data-chat-form)/, 'a second (non-HoneyBook) inquiry form is still on the page');
});

test('/contact/thanks exists, is noindex, counts the lead and is not in the sitemap', () => {
  const p = pages.find(x => x.path === '/contact/thanks');
  assert.ok(p, '/contact/thanks not built: HoneyBook\'s after-submit redirect would 404');
  assert.match(p.html, /<meta name="robots" content="[^"]*noindex/);
  // Astro may inline the page script or bundle it into /_astro/*.js: look in both.
  const scripts = [p.html, ...[...p.html.matchAll(/<script[^>]*src="(\/_astro\/[^"]+)"/g)].map(m => readFileSync(join(dist, m[1]), 'utf8'))];
  assert.ok(scripts.some(s => s.includes('generate_lead')), '/contact/thanks does not fire generate_lead');
  const sitemap = walk(dist).filter(f => /sitemap-\d+\.xml$/.test(f)).map(f => readFileSync(f, 'utf8')).join('');
  assert.doesNotMatch(sitemap, /\/contact\/thanks/);
});

test('open house page: RSVPs go to Mill 17\'s HubSpot form, with an email fallback, and the details match the Wix page', () => {
  const html = pages.find(p => p.path === '/bridal-open-house').html;
  if (!/data-rsvp-form/.test(html)) return; // after the event the page switches to its thank-you version
  assert.match(html, /class="hs-form-frame[^"]*"[^>]*data-form-id="52b8235e-27b4-431c-897d-e7d0db931831"[^>]*data-portal-id="51308913"/, 'HubSpot RSVP form missing');
  assert.match(html, /js\.hsforms\.net\/forms\/embed\/51308913\.js/, 'HubSpot loader missing');
  assert.match(html, /data-rsvp-fallback[^>]*hidden/, 'email fallback missing or visible by default');
  for (const text of ['Free admission', 'No booking commitment', '$500', 'terms and conditions apply', 'under construction', 'Schedule a private tour']) {
    assert.ok(html.includes(text), `open house page is missing: ${text}`);
  }
});

test('open house invitation is only on the home page', () => {
  const home = pages.find(x => x.path === '/').html;
  if (!/<dialog[^>]*class="oh/.test(home)) return; // event over: no invitation anywhere
  for (const p of content) if (p.path !== '/') assert.doesNotMatch(p.html, /<dialog[^>]*class="oh/, `${p.path} should not carry the invitation`);
});

test('privacy policy exists, is linked from every page footer and names the services the site uses', () => {
  const html = pages.find(p => p.path === '/privacy')?.html;
  assert.ok(html, '/privacy is missing');
  for (const name of ['HoneyBook', 'HubSpot', 'Cloudflare', 'Google Analytics', 'reCAPTCHA', 'do not sell']) assert.ok(html.includes(name), `privacy policy doesn't mention ${name}`);
  for (const p of content) assert.match(p.html, /<footer[\s\S]*href="\/privacy"/, `${p.path} has no privacy link in its footer`);
});

test('cookie banner is on every page, hidden until the browser checks for a stored choice, with a Cookie settings link', () => {
  for (const p of content) {
    assert.match(p.html, /<section[^>]*data-consent[^>]*hidden/, `${p.path} is missing the cookie banner`);
    assert.match(p.html, /<footer[\s\S]*data-consent-open/, `${p.path} has no Cookie settings link`);
  }
});
