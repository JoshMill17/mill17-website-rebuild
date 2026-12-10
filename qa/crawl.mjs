// Raw-HTML crawler: status, headers, metadata, headings, links, JSON-LD, sitemap/robots consistency.
// usage: node crawl.mjs <base> <out.json> [expectedCanonicalOrigin]
import { writeFileSync } from 'node:fs';
const base = process.argv[2].replace(/\/$/, '');
const out = process.argv[3];
const canonOrigin = process.argv[4] || null;
const get = async (u, o = {}) => { const r = await fetch(u, { redirect: 'manual', ...o }); return { status: r.status, headers: Object.fromEntries(r.headers), body: r.status < 300 ? await r.text() : '' }; };
const attr = (tag, name) => (tag.match(new RegExp(`${name}\\s*=\\s*"([^"]*)"`, 'i')) || [])[1];
const metas = html => [...html.matchAll(/<meta\b[^>]*>/gi)].map(m => m[0]);
const meta = (html, key) => { const t = metas(html).find(m => attr(m, 'name') === key || attr(m, 'property') === key); return t ? attr(t, 'content') : undefined; };
const strip = s => s.replace(/<script[\s\S]*?<\/script>/gi, '').replace(/<style[\s\S]*?<\/style>/gi, '').replace(/<[^>]+>/g, ' ').replace(/&[a-z#0-9]+;/gi, ' ').replace(/\s+/g, ' ').trim();

const robots = await get(base + '/robots.txt');
const smIndex = await get(base + '/sitemap-index.xml');
const smUrls = [];
for (const loc of [...smIndex.body.matchAll(/<loc>([^<]+)<\/loc>/g)].map(m => m[1])) {
  const p = new URL(loc).pathname; const sm = await get(base + p);
  smUrls.push(...[...sm.body.matchAll(/<loc>([^<]+)<\/loc>/g)].map(m => m[1]));
}
const smPaths = smUrls.map(u => new URL(u).pathname);
const queue = ['/', ...smPaths, '/llms.txt', '/robots.txt', '/this-page-does-not-exist', '/pricing/', '/pricing.html', '/index.html'];
const seen = new Map(), inbound = {}, external = new Set();
while (queue.length) {
  const p = queue.shift(); if (seen.has(p)) continue;
  const r = await get(base + p); const rec = { status: r.status, location: r.headers.location, ctype: r.headers['content-type'], xrobots: r.headers['x-robots-tag'], cache: r.headers['cache-control'] };
  seen.set(p, rec);
  if (!/html/.test(r.headers['content-type'] || '') || r.status >= 300) continue;
  const h = r.body;
  Object.assign(rec, {
    title: (h.match(/<title>([^<]*)<\/title>/i) || [])[1], description: meta(h, 'description'),
    canonical: attr((h.match(/<link[^>]*rel="canonical"[^>]*>/i) || [''])[0], 'href'), robotsMeta: meta(h, 'robots'),
    ogTitle: meta(h, 'og:title'), ogImage: meta(h, 'og:image'), ogUrl: meta(h, 'og:url'), twCard: meta(h, 'twitter:card'),
    lang: (h.match(/<html[^>]*lang="([^"]+)"/i) || [])[1],
    headings: [...h.matchAll(/<h([1-6])\b[^>]*>([\s\S]*?)<\/h\1>/gi)].map(m => 'h' + m[1] + ' ' + strip(m[2]).slice(0, 60)),
    words: strip(h.replace(/<header[\s\S]*?<\/header>|<footer[\s\S]*?<\/footer>/gi, '')).split(' ').length,
    fill: (h.match(/class="fill"/g) || []).length,
    imgsNoAlt: [...h.matchAll(/<img\b[^>]*>/gi)].filter(m => !/\balt=/.test(m[0])).length,
    imgsNoDims: [...h.matchAll(/<img\b[^>]*>/gi)].filter(m => !/\bwidth=/.test(m[0]) && !/data-lb-img/.test(m[0])).length,
    jsonld: [...h.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/gi)].map(m => { try { const j = JSON.parse(m[1]); return [].concat(j['@type']).join('+'); } catch (e) { return 'INVALID: ' + e.message; } }),
    mixed: [...h.matchAll(/(?:src|href)="http:\/\/[^"]+"/gi)].map(m => m[0]),
  });
  rec.links = [];
  for (const m of h.matchAll(/<a\b[^>]*href="([^"]+)"/gi)) {
    const href = m[1].replace(/&amp;/g, '&');
    if (/^(mailto|tel):/.test(href)) { rec.links.push(href); continue; }
    const u = new URL(href, base + p);
    if (u.origin === base) { const q = u.pathname; rec.links.push(q + u.hash); (inbound[q] ||= new Set()).add(p); if (!seen.has(q) && !queue.includes(q)) queue.push(q); }
    else external.add(u.href);
  }
}
// hash targets
const brokenAnchors = [];
for (const [p, r] of seen) for (const l of r.links || []) if (l.includes('#') && !l.startsWith('#')) {
  const [path, id] = l.split('#'); if (!id) continue; const t = await get(base + path); if (!new RegExp(`id="${id}"`).test(t.body)) brokenAnchors.push(`${p} -> ${l}`);
}
const pages = [...seen].filter(([, r]) => r.title);
const dupe = k => { const m = {}; pages.forEach(([p, r]) => (m[r[k]] ||= []).push(p)); return Object.entries(m).filter(([, v]) => v.length > 1); };
const report = {
  base, robots: robots.body, sitemap: smPaths,
  sitemapProblems: smPaths.filter(p => seen.get(p)?.status !== 200 || seen.get(p)?.robotsMeta?.includes('noindex') || (seen.get(p)?.canonical && new URL(seen.get(p).canonical).pathname !== p)),
  notInSitemap: pages.map(([p]) => p).filter(p => !smPaths.includes(p) && seen.get(p).status === 200 && !p.endsWith('.html')),
  orphans: smPaths.filter(p => p !== '/' && !(inbound[p] && [...inbound[p]].some(x => x !== p))),
  inboundCounts: Object.fromEntries(smPaths.map(p => [p, inbound[p] ? inbound[p].size : 0])),
  brokenInternal: [...seen].filter(([, r]) => r.status >= 400).map(([p, r]) => p + ' ' + r.status),
  brokenAnchors, dupTitles: dupe('title'), dupDescriptions: dupe('description'),
  canonicalOffOrigin: canonOrigin ? pages.filter(([, r]) => r.canonical && !r.canonical.startsWith(canonOrigin)).map(([p]) => p) : [],
  external: [...external].sort(), pages: Object.fromEntries(seen),
};
writeFileSync(out, JSON.stringify(report, null, 2));
console.log('robots.txt:\n' + robots.body.split('\n').slice(0, 4).join('\n') + '\n...');
console.log('\nPATH'.padEnd(46), 'ST', 'robots / x-robots', '| title (len) | desc len | H1s | words | fill | ld');
for (const [p, r] of seen) console.log(p.padEnd(45), r.status, (r.robotsMeta || '-') + ' / ' + (r.xrobots || '-'), r.location ? '-> ' + r.location : '', r.title ? `| ${r.title} (${r.title.length}) | ${r.description?.length} | ${r.headings.filter(x => x.startsWith('h1')).length} | ${r.words} | ${r.fill} | ${r.jsonld.join(',')}` : '');
for (const k of ['sitemapProblems', 'notInSitemap', 'orphans', 'brokenInternal', 'brokenAnchors', 'dupTitles', 'dupDescriptions', 'canonicalOffOrigin']) console.log('\n' + k + ':', JSON.stringify(report[k]));
console.log('\ninbound links per sitemap page:', JSON.stringify(report.inboundCounts));
const bad = pages.filter(([, r]) => r.imgsNoAlt || r.imgsNoDims || r.mixed.length || r.jsonld.some(x => x.startsWith('INVALID')));
console.log('\nimg/mixed/jsonld problems:', JSON.stringify(bad.map(([p, r]) => [p, r.imgsNoAlt, r.imgsNoDims, r.mixed, r.jsonld]).filter(Boolean)));
console.log('\nheading outline issues:'); for (const [p, r] of pages) { let prev = 0; const skips = []; for (const h of r.headings) { const l = +h[1]; if (prev && l > prev + 1) skips.push(`${'h' + prev}->${h.slice(0, 40)}`); prev = l; } if (skips.length) console.log(' ', p, skips.join(' | ')); }
console.log('\nexternal links (' + report.external.length + ')');
