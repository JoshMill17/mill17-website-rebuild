// Lighthouse mobile (default throttling: Moto G Power, slow 4G), N runs per route, median.
import lighthouse from 'lighthouse'; import * as chromeLauncher from 'chrome-launcher'; import { writeFileSync, mkdirSync } from 'node:fs';
const [base, label, runs = 3] = process.argv.slice(2);
const routes = ['/', '/pricing', '/gallery', '/our-space', '/contact', '/journal/wedding-venue-cost-kalamazoo'];
mkdirSync(`reports/lh-${label}`, { recursive: true });
const chrome = await chromeLauncher.launch({ chromePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', chromeFlags: ['--headless=new'] });
const rows = [];
for (const r of routes) { const res = [];
  for (let i = 0; i < +runs; i++) {
    const { lhr, report } = await lighthouse(base + r, { port: chrome.port, output: 'html', onlyCategories: ['performance', 'accessibility', 'best-practices', 'seo'] });
    if (i === 0) writeFileSync(`reports/lh-${label}/${r === '/' ? 'home' : r.slice(1).replace(/\//g, '_')}.html`, report);
    const a = lhr.audits;
    res.push({ perf: lhr.categories.performance.score * 100, a11y: lhr.categories.accessibility.score * 100, bp: lhr.categories['best-practices'].score * 100, seo: lhr.categories.seo.score * 100,
      lcp: a['largest-contentful-paint'].numericValue, fcp: a['first-contentful-paint'].numericValue, cls: a['cumulative-layout-shift'].numericValue, tbt: a['total-blocking-time'].numericValue,
      bytes: a['total-byte-weight'].numericValue, lcpEl: a['largest-contentful-paint-element']?.details?.items?.[0]?.items?.[0]?.node?.snippet?.slice(0, 90),
      cls_src: (a['layout-shifts']?.details?.items || []).slice(0, 2).map(x => x.node?.snippet?.slice(0, 60) + ' ' + x.score?.toFixed(3)) });
  }
  const med = k => res.map(x => x[k]).sort((a, b) => a - b)[Math.floor(res.length / 2)];
  const row = { route: r, perf: med('perf'), lcp: Math.round(med('lcp')), fcp: Math.round(med('fcp')), cls: +med('cls').toFixed(3), tbt: Math.round(med('tbt')), kb: Math.round(med('bytes') / 1024), a11y: med('a11y'), bp: med('bp'), seo: med('seo'), lcpEl: res[0].lcpEl, clsSrc: res[0].cls_src, lcpRuns: res.map(x => Math.round(x.lcp)) };
  rows.push(row); console.log(JSON.stringify(row));
}
await chrome.kill(); writeFileSync(`reports/lh-${label}/summary.json`, JSON.stringify(rows, null, 2));
