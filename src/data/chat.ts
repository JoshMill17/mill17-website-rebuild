// The website chat assistant: pages it may point visitors to, and its starter questions.
import { openHouse } from './site';

// Pages the assistant may link to. The chat widget only turns these paths into links.
// [path, link text the widget shows, what the page covers (for the assistant)]
export const chatPages: [string, string, string][] = [
  ['/pricing', 'Pricing', 'venue rental, bar packages, catering, enhancements and a cost estimator'],
  ['/availability', 'Availability', 'calendar of 2027–2028 dates with the rate for each date'],
  ['/our-space', 'The Venue', 'the Grand Hall, riverside ceremony site, getting-ready suites and Token & Tap arcade'],
  ['/faq', 'FAQ', 'every frequently asked question'],
  ['/privacy', 'Privacy Policy', 'what information the site and chat collect and how it is used'],
  ['/visit', 'Plan Your Visit', 'directions, parking, drive times, airports and nearby hotels'],
  ['/vendors', 'Vendors', 'the five exclusive caterers'],
  ['/events', 'Celebrations', 'parties, showers, quinceañeras, bar and bat mitzvahs and corporate events'],
  ['/gallery', 'Gallery', 'photos and renderings'],
  ['/contact', 'Contact', 'send an inquiry (HoneyBook form), phone, email and office hours'],
  // Only until the open house ends (checked at build time).
  ...(new Date() < openHouse.expiresAt
    ? [['/bridal-open-house', 'Bridal Open House', `${openHouse.name}, ${openHouse.date}, ${openHouse.time}`] as [string, string, string]]
    : []),
  ['/journal', 'Journal', 'planning articles'],
];

// Starter questions shown when the chat opens.
export const chatStarters = [
  'How much does a wedding cost?',
  'Can we bring our own caterer?',
  'What if it rains on our ceremony?',
  'Where can our guests stay?',
];
