// The Bridal Open House: every date, link and line of copy that changes from one event to the next.
// Plain JavaScript because both the site build and the Cloudflare Pages Functions import it.
//
// At `expiresAt` everything switches off by itself, with no deploy:
//   - the home page popup stops (OpenHousePopup.astro checks the date in the browser);
//   - /bridal-open-house serves the post-event page (functions/bridal-open-house.js checks it on
//     Cloudflare; the page to serve is built from src/pages/bridal-open-house-ended.astro);
//   - the chat stops mentioning the event (functions/api/chat.js).
//
// To run another open house: update the values below (and the SEO title and description in
// src/pages/bridal-open-house.astro), then deploy. The popup and event page come back on their own.
export const openHouse = {
  name: 'Bridal Open House',
  month: 'January', // used in the post-event message
  date: 'Saturday, January 23, 2027',
  time: '10 AM – 1 PM',
  start: '2027-01-23T10:00:00-05:00',
  end: '2027-01-23T13:00:00-05:00',
  // Sunday, January 24, 2027, 12:00 AM Eastern. Eastern time is -05:00 in winter, -04:00 in summer.
  expiresAt: new Date('2027-01-24T00:00:00-05:00'),
  facebookUrl: 'https://www.facebook.com/events/1593495859496439/',
  // Entry is in person at the event only: a Facebook response is not an entry.
  giveaway: 'Attend our Bridal Open House and enter our wedding giveaway in person for a chance to celebrate your special day at Mill 17.',
  giveawayTerms: 'Official giveaway rules and eligibility requirements apply.',
  // Guests park here; the venue itself is at site.address (140 W. Allegan St.). Both are correct.
  parking: {
    address: '211 N. Main St., Plainwell, MI 49080',
    mapsUrl: 'https://www.google.com/maps/search/?api=1&query=211+N+Main+St+Plainwell+MI+49080',
  },
  // Also promote the event in the announcement bar (every page) and the home page banner section?
  siteWidePromo: false,
};

export const openHouseOver = (now = Date.now()) => now >= openHouse.expiresAt.getTime();
