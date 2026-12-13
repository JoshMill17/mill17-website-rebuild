// FAQ content. Answers lead with the answer (GEO: easy for AI assistants to quote).
// `fill: true` marks answers the Mill 17 team still needs to supply; those render with a
// visible [fill in] note and are left OUT of the FAQPage structured data until answered.
import { site, venuePricing, barTerms, caterers, fmtUSD } from './site';

export interface Faq { q: string; a: string; group: string; fill?: boolean }

export const faqs: Faq[] = [
  // The venue
  { group: 'The venue', q: 'How many guests can Mill 17 hold?',
    a: `Mill 17 hosts ${site.capacity.min} to ${site.capacity.max} guests in its climate-controlled Grand Hall, with ceremonies on the riverside grounds along the Kalamazoo River.` },
  { group: 'The venue', q: 'What is the history of the Mill 17 building?',
    a: `Mill 17 is a restored paper mill. It was built in ${site.history.built} ${site.history.setting} in Plainwell, Michigan, and made ${site.history.produced} for ${site.history.yearsOperating}.` },
  { group: 'The venue', q: 'Why is it called Mill 17?',
    a: 'The paper mill was a sprawling complex made up of many numbered buildings. The venue is Building 17, so the name comes straight from the mill itself.' },
  { group: 'The venue', q: 'Where is Mill 17?',
    a: `Mill 17 is at ${site.address.street}, ${site.address.city}, ${site.address.region} ${site.address.postalCode}, in downtown Plainwell on the Kalamazoo River, between Kalamazoo and Grand Rapids.` },
  { group: 'The venue', q: 'When does Mill 17 open?',
    a: 'Mill 17 opens in spring 2027 and is booking weddings for 2027 and 2028.' },
  { group: 'The venue', q: 'Is there a place to get ready on site?',
    a: 'Yes. Mill 17 has two private getting-ready suites, one for each side of the wedding party, included with every venue rental.' },
  { group: 'The venue', q: 'Is there parking?',
    a: 'Yes. Complimentary on-site parking is included with every rental.' },
  { group: 'The venue', q: 'Is the venue accessible?',
    a: 'Yes. Mill 17 is fully accessible for every guest, with an elevator serving all levels.' },

  // Pricing & booking
  { group: 'Pricing & booking', q: 'How much does it cost to get married at Mill 17?',
    a: `Venue rental for 2027–2028 ranges from ${fmtUSD(venuePricing.from)} to ${fmtUSD(venuePricing.to)}. Prime season (April–December) is $9,000 on Sundays, $9,500 on Fridays and $10,500 on Saturdays. Off season (January–March) is $8,000, $8,500 and $9,500. Catering and bar are priced separately.` },
  { group: 'Pricing & booking', q: "What's included in the venue rental?",
    a: 'Exclusive access from 9 AM, two getting-ready suites, guest and specialty tables, chairs, floor-length linens in black, white or ivory, professional setup and teardown, the riverside ceremony site, on-site parking and basic audiovisual support.' },
  { group: 'Pricing & booking', q: "What isn't included?",
    a: 'Catering, bar service, décor, florals, photography, music and officiant are booked separately. Catering comes from one of five approved caterers; bar service is managed in-house.' },
  { group: 'Pricing & booking', q: 'How do we reserve a date?',
    a: `Check open dates on the Availability page, then schedule a private tour. A 50% deposit reserves your date, and the balance is due six months before your event.` },
  { group: 'Pricing & booking', q: 'Can we tour the venue?',
    a: `Yes. Schedule a private tour online or call ${site.phone}.` },

  // Food & drink
  { group: 'Food & drink', q: 'Can we bring our own caterer?',
    a: `No. Couples choose from five approved caterers: ${caterers.map(c => c.name).join(', ').replace(/, ([^,]*)$/, ' and $1')}.` },
  { group: 'Food & drink', q: 'How does the bar work?',
    a: `Bar service is managed in-house, with packages from $23 to $33 per person. A ${barTerms.serviceFee} service fee and ${barTerms.salesTax} sales tax apply, with a ${fmtUSD(barTerms.minimum)} minimum bar spend.` },
  { group: 'Food & drink', q: 'Can we bring our own alcohol?',
    a: "No. All alcohol is served through Mill 17's in-house bar service; outside alcohol isn't permitted." },

  // The day
  { group: 'The day', q: 'Can we have our ceremony outside?',
    a: 'Yes. The riverside ceremony grounds on the Kalamazoo River are available at no additional site fee. If rain is in the forecast, let us know two days ahead and we\'ll set the ceremony up in the Grand Hall. If the call is made on the day, guests sit at the reception layout in the Grand Hall for the ceremony.' },
  { group: 'The day', q: 'What time can we arrive, and when does the event end?',
    a: 'Couples have exclusive access from 9 AM. Music ends at 11 PM, and guests depart by midnight.' },
  { group: 'The day', q: 'Can we choose our own photographer, DJ and florist?',
    a: 'Yes. You are free to choose your own music, décor, photography and planning professionals.' },
  { group: 'The day', q: 'Are there décor restrictions?',
    a: 'Enclosed candles, wall hangings, petal tosses and an outdoor sparkler send-off are all welcome. Glitter and confetti are not allowed.' },
  { group: 'The day', q: 'Can we hold our rehearsal at Mill 17?',
    a: 'Yes. Rehearsals run one hour at Mill 17 the day before your wedding, scheduled with our team.' },
  { group: 'The day', q: 'Are there hotels nearby?',
    a: `Yes. ${site.hotels.map(h => `${h.name} is ${h.drive} away`).join(', and ')}. See Plan Your Visit for addresses.` },
];

// Homepage preview, picked by question so reordering the list above can't change it.
const pick = (start: string) => faqs.find(f => f.q.startsWith(start))!;
export const faqPreview = [
  pick('How much does it cost'), pick('Can we bring our own caterer'),
  pick('Can we bring our own alcohol'), pick('Can we choose our own photographer'),
];
