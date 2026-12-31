// /chat-knowledge.json: everything the website chat assistant (functions/api/chat.js) may answer from.
// Built from the same data as the pages, so the assistant can't drift from the site: change a fact
// in src/data/site.ts or src/data/faq.ts and the next build updates both.
import type { APIRoute } from 'astro';
import { site, venuePricing, included, barPackages, barTerms, caterers, enhancements, openHouse, fmtUSD } from '../data/site';
import { faqs } from '../data/faq';
import { chatPages } from '../data/chat';


const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
// Season for a month, read from the season's "April – December" style range in site.ts.
function seasonFor(month: string) {
  const i = MONTHS.indexOf(month);
  const hit = venuePricing.seasons.find(s => {
    const [from, to] = s.months.split(/\s*[–-]\s*/).map(m => MONTHS.indexOf(m.trim()));
    return from <= to ? i >= from && i <= to : i >= from || i <= to;
  });
  if (!hit) throw new Error(`No pricing season covers ${month}: check venuePricing.seasons[].months in site.ts`);
  return hit;
}

export const GET: APIRoute = () => {
  const a = site.address;
  const upcomingOpenHouse = new Date() < openHouse.expiresAt;
  const facts = [
    `VENUE: ${site.name} ("${site.shortName}"). ${site.description}`,
    `ADDRESS: ${a.street}, ${a.city}, ${a.region} ${a.postalCode}. Downtown Plainwell on the Kalamazoo River, just off US-131 between Kalamazoo and Grand Rapids.`,
    `CONTACT: phone ${site.phone}; email ${site.email}; office hours ${site.officeHours}. Inquiries: the form at /contact. Tours: schedule online with the "Schedule a tour" button (${site.tourUrl}).`,
    `STATUS: under construction; opens ${site.opening}; booking weddings for ${site.bookingYears}.`,
    `HISTORY: built in ${site.history.built} ${site.history.setting}; a paper mill that made ${site.history.produced} for ${site.history.yearsOperating}. The name: ${site.history.whySeventeen}.`,
    `CAPACITY: ${site.capacity.min}–${site.capacity.max} guests in the climate-controlled Grand Hall. Dance floor sized to the party, the whole space can be used, minimum 30 x 30 ft.`,
    `TIMING: exclusive access from ${site.accessFrom}; ${site.endTime}. One wedding per day, Friday through Sunday.`,
    `VENUE RENTAL ${venuePricing.label.replace(/ venue rental$/, '')} (prices updated ${site.pricesUpdated}): ` +
      venuePricing.seasons.map(s => `${s.name} (${s.months}): Friday ${fmtUSD(s.friday)}, Saturday ${fmtUSD(s.saturday)}, Sunday ${fmtUSD(s.sunday)}`).join('; ') +
      `. Range ${fmtUSD(venuePricing.from)}–${fmtUSD(venuePricing.to)}. Weekday (Monday–Thursday) and holiday dates, and non-wedding events, are quoted on request.`,
    // Spelled out per month so the model never has to work out which season a month is in (it got this wrong).
    `VENUE RENTAL BY MONTH: ${MONTHS.map(m => { const s = seasonFor(m); return `${m} (${s.name.toLowerCase()}): Friday ${fmtUSD(s.friday)}, Saturday ${fmtUSD(s.saturday)}, Sunday ${fmtUSD(s.sunday)}`; }).join('; ')}. Cheapest: an off-season Sunday, ${fmtUSD(venuePricing.from)}.`,
    `BOOKING: a 50% deposit reserves the date; the balance is due six months before the event. Availability for a specific date is confirmed by the Mill 17 team (see /availability, then schedule a tour). The assistant cannot see the booking calendar.`,
    `INCLUDED WITH EVERY RENTAL: ${included.join('; ')}.`,
    `BAR (in-house only, no outside alcohol), per guest: ${barPackages.map(b => `${b.name} $${b.price} (${b.detail})`).join('; ')}. Plus ${barTerms.serviceFee} service fee and ${barTerms.salesTax} sales tax; ${fmtUSD(barTerms.minimum)} minimum bar spend. Also available: ${barTerms.extras.join(', ').toLowerCase()}.`,
    `CATERING: exclusive, from these five caterers only: ${caterers.map(c => c.name).join(', ')}. Each sets its own per-guest pricing and is contracted directly. No outside caterers. No catering price range is published.`,
    `ENHANCEMENTS (optional; priced on request): ${enhancements.map(e => `${e.name}: ${e.detail}`).join(' ')}`,
    `TOKEN & TAP is the private retro arcade (a "bar-cade"), an optional enhancement. It is NOT the name of the bar service.`,
    `OTHER EVENTS: engagement parties, bridal showers, quinceañeras, bar and bat mitzvahs, corporate events (holiday parties, dinners, team gatherings) and milestone celebrations, up to ${site.capacity.max} guests. Pricing quoted on request.`,
    `VENDORS: couples choose their own photographer, videographer, DJ or band, florist, planner, officiant, hair and makeup and décor. Catering must be one of the five exclusive caterers. Ask the team on a tour for recommended vendors.`,
    `TRAVEL: drive times from Mill 17: ${site.drives.map(([c, t]) => `${c} ${t}`).join(', ')}. Airports: ${site.airports.map(([n, t]) => `${n} ${t}`).join('; ')}. Free on-site parking.`,
    `HOTELS: ${site.hotels.map(h => `${h.name}, ${h.address} (${h.drive} away)`).join('; ')}. No room blocks are published.`,
    `ACCESSIBILITY: fully accessible for every guest, with an elevator serving all levels.`,
    ...(upcomingOpenHouse ? [`EVENT: ${openHouse.name}, ${openHouse.date}, ${openHouse.time}, at Mill 17 (still under construction): explore the venue, see the progress and meet the team. GIVEAWAY: ${openHouse.giveaway} ${openHouse.giveawayTerms} Responding to the Facebook event does not enter anyone. The prize details and eligibility rules are not published yet. Guest parking for this event: ${openHouse.parking.address} (the venue address is ${site.address.street}). Details on /bridal-open-house.`] : []),
    `SOCIAL: Instagram ${site.social.instagram}; Facebook ${site.social.facebook}.`,
  ];
  const body = {
    updated: site.pricesUpdated,
    contact: { phone: site.phone, email: site.email, tourUrl: site.tourUrl },
    pages: chatPages.map(([path, , about]) => ({ path, about })),
    facts,
    faqs: faqs.filter(f => !f.fill).map(f => ({ q: f.q, a: f.a })),
  };
  return new Response(JSON.stringify(body), { headers: { 'Content-Type': 'application/json; charset=utf-8' } });
};
