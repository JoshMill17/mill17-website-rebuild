// Structured data (JSON-LD) builders. Facts come from site.ts so markup never drifts from the page copy.
import { site, venuePricing, openHouse, fmtUSD } from './site';
import { images } from './images';
import type { Faq } from './faq';

const abs = (path: string) => new URL(path, site.url).href;
export const venueId = `${site.url}/#venue`;

export function venueSchema() {
  const sameAs = Object.values(site.social).filter(Boolean);
  return {
    '@context': 'https://schema.org',
    '@type': ['EventVenue', 'LocalBusiness'],
    '@id': venueId,
    name: site.name,
    alternateName: site.shortName,
    description: site.description,
    url: site.url + '/',
    telephone: site.phoneE164,
    email: site.email,
    address: {
      '@type': 'PostalAddress',
      streetAddress: site.address.street,
      addressLocality: site.address.city,
      addressRegion: site.address.region,
      postalCode: site.address.postalCode,
      addressCountry: site.address.country,
    },
    ...(site.geo ? { geo: { '@type': 'GeoCoordinates', latitude: site.geo.lat, longitude: site.geo.lng } } : {}),
    image: [abs(images.exterior.src), abs(images.ceremony.src), abs(images.hallReception.src)],
    logo: abs('/images/mill17-logo-dark.png'),
    priceRange: `${fmtUSD(venuePricing.from)}–${fmtUSD(venuePricing.to)} venue rental`,
    maximumAttendeeCapacity: site.capacity.max,
    amenityFeature: [
      'Riverside ceremony site', 'Two getting-ready suites', 'Climate-controlled Grand Hall',
      'Free on-site parking', 'In-house bar service', 'Private retro arcade bar',
    ].map(name => ({ '@type': 'LocationFeatureSpecification', name, value: true })),
    sameAs,
  };
}

export function breadcrumbSchema(trail: { name: string; path: string }[]) {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [{ name: 'Home', path: '/' }, ...trail].map((t, i) => ({
      '@type': 'ListItem', position: i + 1, name: t.name, item: abs(t.path),
    })),
  };
}

// Only answered questions go into FAQPage markup; [fill in] answers are held back.
export function faqSchema(faqs: Faq[]) {
  return {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: faqs.filter(f => !f.fill).map(f => ({
      '@type': 'Question', name: f.q, acceptedAnswer: { '@type': 'Answer', text: f.a },
    })),
  };
}

export function openHouseSchema() {
  return {
    '@context': 'https://schema.org',
    '@type': 'Event',
    name: `${openHouse.name} at ${site.shortName}`,
    description: 'Explore our historic wedding venue, see the exciting progress taking place, meet our team, and envision your special day at Mill 17.',
    startDate: openHouse.start,
    endDate: openHouse.end,
    eventAttendanceMode: 'https://schema.org/OfflineEventAttendanceMode',
    eventStatus: 'https://schema.org/EventScheduled',
    location: { '@id': venueId, '@type': 'Place', name: site.name, address: `${site.address.street}, ${site.address.city}, ${site.address.region} ${site.address.postalCode}` },
    organizer: { '@id': venueId, '@type': 'Organization', name: site.name, url: site.url },
    image: [abs(images.exterior.src)],
    url: abs('/bridal-open-house'),
  };
}
