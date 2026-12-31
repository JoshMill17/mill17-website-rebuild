// Single source of truth for venue facts.
// Every page, the "At a glance" block, the FAQ and the structured data read from here,
// so a fact changes in one place and stays consistent everywhere (key for SEO and AI search).
//
// Values set to `null` are facts only the Mill 17 team can supply. They render as
// visible [fill in] markers on the site (see components/Fill.astro).

// A Vimeo video. From https://vimeo.com/123456789/abcdef1234 the id is '123456789' and the hash is
// 'abcdef1234' (only unlisted videos have a hash). ratio defaults to 16/9.
export interface VimeoRef { id: string; hash?: string; ratio?: string }

export const site = {
  name: 'Mill 17 Weddings & Events',
  shortName: 'Mill 17',
  url: import.meta.env.SITE.replace(/\/$/, ''), // set in astro.config.mjs (preview host or production)
  tagline: 'Where history meets modern elegance.',
  description:
    'Historic riverfront wedding and event venue in a restored 1887 paper mill on the Kalamazoo River in Plainwell, Michigan. Grand Hall for up to 320 guests, riverside ceremony site and two getting-ready suites.',

  // Contact: one format, used everywhere (NAP consistency)
  phone: '(269) 359-0286',
  phoneE164: '+12693590286',
  email: 'info@mill17events.com',
  address: {
    street: '140 W. Allegan St.',
    city: 'Plainwell',
    region: 'MI',
    postalCode: '49080',
    country: 'US',
  },
  mapsUrl: 'https://www.google.com/maps/search/?api=1&query=140+W+Allegan+St+Plainwell+MI+49080',
  geo: null as null | { lat: number; lng: number }, // [fill in] from Google Maps
  tourUrl: 'https://mill17.hbportal.co/schedule/6aeca2647ef52e5726923c76',
  // Mill 17's HoneyBook contact form (the same form the old Wix site embeds). Inquiries land in
  // HoneyBook as new leads. Its fields and its after-submit redirect are edited in HoneyBook, not here.
  honeybookFormId: '693b034887a07000368af924',
  social: {
    instagram: 'https://www.instagram.com/mill17events.mi/',
    facebook: 'https://www.facebook.com/Mill17Events',
    pinterest: null as string | null,
    theKnot: null as string | null,
    weddingWire: null as string | null,
  },

  // Exterior video on the homepage (unlisted on Vimeo, so the hash is required).
  // Set this to null to take the section off the page.
  exteriorVideo: { id: '1149088967', hash: '7ebfebe51a', ratio: '256/135' } as VimeoRef | null,

  // Venue facts (from the live Pricing page, Dec 2026)
  capacity: { min: 100, max: 320 },
  accessFrom: '9 AM',
  endTime: 'music ends at 11 PM and guests depart by midnight',
  opening: 'spring 2027',
  officeHours: 'Monday–Thursday, 9 AM–5 PM (Friday through Sunday the team is hosting events)',
  hotels: [
    { name: 'Holiday Inn Express Plainwell', address: '371 12th St., Plainwell, MI 49080', drive: 'about 5 minutes' },
    { name: 'Gun Lake Casino Resort', address: '1123 129th Ave., Wayland, MI 49348', drive: 'about 20 minutes' },
  ],
  // Approximate drive times from Mill 17 (approved Dec 2026; Mill 17 to confirm).
  drives: [
    ['Kalamazoo', 'about 20 min'], ['Battle Creek', 'about 35 min'], ['Grand Rapids', 'about 40 min'],
    ['Holland', 'about 50 min'], ['Lansing', 'about 1 hr 15 min'], ['Chicago', 'about 2 hr 45 min'],
  ] as [string, string][],
  airports: [
    ['Kalamazoo/Battle Creek International (AZO)', 'about 25 min'],
    ['Gerald R. Ford International, Grand Rapids (GRR)', 'about 40 min'],
  ] as [string, string][],
  bookingYears: '2027 & 2028',
  pricesUpdated: 'December 2026',

  history: {
    built: '1887',
    setting: 'on the millrace beside the Kalamazoo River',
    produced: 'fine, book and specialty papers',
    yearsOperating: 'more than 110 years',
    // The paper mill was a sprawling complex of numbered buildings; the venue is Building 17.
    whySeventeen: 'Building 17, one of the many buildings that made up the sprawling paper mill complex, and the one your celebration now calls home',
  },
};

export const venuePricing = {
  label: '2027–2028 venue rental',
  seasons: [
    { name: 'Prime season', months: 'April – December', friday: 9500, saturday: 10500, sunday: 9000 },
    { name: 'Off season', months: 'January – March', friday: 8500, saturday: 9500, sunday: 8000 },
  ],
  from: 8000,
  to: 10500,
};

export const included = [
  'Exclusive venue access beginning at 9 AM',
  'Two private getting-ready suites',
  'Guest tables, specialty tables and chairs',
  'Floor-length linens in black, white or ivory',
  'Professional setup and teardown',
  'Climate-controlled Grand Hall',
  'Riverside ceremony grounds at no additional site fee',
  'Complimentary on-site parking',
  'Basic audiovisual support',
];

export const barPackages = [
  { name: 'Beer & Wine', price: 23, detail: 'A selection of beer and wine. Add two specialty drinks for $2 per person.' },
  { name: 'House Bar', price: 27, detail: 'Beer, wine and house spirits.' },
  { name: 'Mid-Level Bar', price: 29, detail: 'Beer, wine and premium spirits.' },
  { name: 'Elevated Bar', price: 33, detail: 'Beer, wine and top-shelf spirits.' },
];
export const barTerms = {
  serviceFee: '20%',
  salesTax: '6%',
  minimum: 2500,
  extras: ['Champagne toasts', 'Specialty drinks', 'Mocktails', 'Non-alcoholic beverages'],
};

export const caterers = [
  { name: 'Distinctive Catering', url: 'https://distinctivecatering.com/' },
  { name: 'KJ Catering', url: 'https://kjcatering.net/' },
  { name: 'All In Hospitality', url: 'https://www.allinhospitality.com/' },
  { name: 'Millennium Catering & Events', url: 'https://www.eventsbymillennium.com/' },
  { name: 'Radisson Catering', url: 'https://www.radissoncatering.com/' },
];

export const enhancements = [
  { name: 'Token & Tap Retro Arcade', detail: 'A private bar-cade with retro arcade games, for cocktail hour or an elevated after-party.', image: 'arcade' },
  { name: 'Continental Breakfast & Mimosas', detail: 'Light bites and celebratory drinks in your private suites while you get ready.', image: 'candles' },
  { name: 'Walk-Away Service', detail: 'End the night stress-free while our team carefully packs your décor.', image: 'table' },
  { name: 'Late-Night Gourmet Pizza Station', detail: 'Keep the energy going with locally sourced gourmet pizzas.', image: 'pizza' },
];

export const openHouse = {
  name: 'Bridal Open House',
  date: 'Saturday, January 23, 2027',
  time: '10 AM – 1 PM',
  start: '2027-01-23T10:00:00-05:00',
  end: '2027-01-23T13:00:00-05:00',
  // The popup stops at this moment in the browser; the rest of the site switches to the post-event
  // version at the next build after it.
  endsAt: new Date('2027-01-23T13:00:00-05:00'),
  facebookUrl: 'https://www.facebook.com/events/1593495859496439/',
  // Entry is in person at the event only: a Facebook response is not an entry.
  giveaway: 'Attend our Bridal Open House and enter our wedding giveaway in person for a chance to celebrate your special day at Mill 17.',
  giveawayTerms: 'Official giveaway rules and eligibility requirements apply.',
  parking: 'Parking and entrance information will be shared prior to the event.', // replace when confirmed
  // Also promote the event in the announcement bar (every page) and the home page banner section?
  siteWidePromo: false,
};

export const fmtUSD = (n: number) => '$' + n.toLocaleString('en-US');
