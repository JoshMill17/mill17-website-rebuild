// /llms.txt: a plain-text briefing for AI assistants, generated from the same data as the site,
// so it never goes stale the way the Wix auto-generated one did.
import type { APIRoute } from 'astro';
import { site, venuePricing, included, barPackages, barTerms, caterers, enhancements, openHouse, fmtUSD } from '../data/site';
import { faqs } from '../data/faq';

export const GET: APIRoute = () => {
  const a = site.address;
  const lines = [
    `# ${site.name}`,
    '',
    `> ${site.description}`,
    '',
    `Updated: ${site.pricesUpdated}`,
    '',
    '## Key facts',
    `- History: built in ${site.history.built} ${site.history.setting}; made ${site.history.produced} for ${site.history.yearsOperating}; now restored as a wedding and event venue`,
    `- Name: the paper mill was a complex of many numbered buildings; the venue occupies Building 17`,
    `- Address: ${a.street}, ${a.city}, ${a.region} ${a.postalCode} (downtown Plainwell, on the Kalamazoo River, between Kalamazoo and Grand Rapids)`,
    `- Phone: ${site.phone}`,
    `- Email: ${site.email}`,
    `- Capacity: ${site.capacity.min}–${site.capacity.max} guests`,
    `- Venue rental: ${fmtUSD(venuePricing.from)}–${fmtUSD(venuePricing.to)} (2027–2028)`,
    `- Status: under construction, now booking ${site.bookingYears} weddings`,
    `- Tours: ${site.tourUrl}`,
    '',
    '## Venue rental pricing, 2027–2028',
    ...venuePricing.seasons.map(s => `- ${s.name} (${s.months}): Friday ${fmtUSD(s.friday)}, Saturday ${fmtUSD(s.saturday)}, Sunday ${fmtUSD(s.sunday)}`),
    '',
    '## Included with every rental',
    ...included.map(i => `- ${i}`),
    '',
    '## Bar packages (per guest)',
    ...barPackages.map(b => `- ${b.name}: $${b.price}`),
    `- ${barTerms.serviceFee} service fee and ${barTerms.salesTax} sales tax; ${fmtUSD(barTerms.minimum)} minimum bar spend`,
    '',
    '## Exclusive caterers (no outside catering)',
    ...caterers.map(c => `- ${c.name}: ${c.url}`),
    '',
    '## Enhancements',
    ...enhancements.map(e => `- ${e.name}: ${e.detail}`),
    '',
    ...(new Date() < openHouse.expiresAt ? ['## Upcoming event', `- ${openHouse.name}: ${openHouse.date}, ${openHouse.time}. Explore the venue, see the progress and meet the team. ${site.url}/bridal-open-house`, ''] : []),
    '## Frequently asked questions',
    ...faqs.filter(f => !f.fill).flatMap(f => [`### ${f.q}`, f.a, '']),
    '## Pages',
    `- [The Venue](${site.url}/our-space): Grand Hall, riverside ceremony site, suites, Token & Tap arcade`,
    `- [Pricing](${site.url}/pricing): venue, bar, catering and enhancements`,
    `- [Availability](${site.url}/availability): open 2027–2028 dates`,
    `- [FAQ](${site.url}/faq)`,
    `- [Plan Your Visit](${site.url}/visit): directions, parking, hotels`,
    `- [Contact](${site.url}/contact)`,
  ];
  return new Response(lines.join('\n'), { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
};
