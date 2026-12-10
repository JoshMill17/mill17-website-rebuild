// Build-time switches. All optional; see README "Environment variables".
// Values are read when the site is built (Cloudflare Pages → Settings → Variables), not at runtime.

/** Preview mode: noindex, sample calendar data, "proof of concept" notes. Set PUBLIC_POC=false at launch. */
export const isPOC = import.meta.env.PUBLIC_POC !== 'false';

/** Where the inquiry form POSTs (JSON). Unset: the form hands off to the visitor's email app instead. */
export const inquiryEndpoint: string = import.meta.env.PUBLIC_INQUIRY_ENDPOINT || '';

/** Google Tag Manager container (GTM-XXXXXXX). Unset: no tags load at all. */
export const gtmId: string = import.meta.env.PUBLIC_GTM_ID || '';

/** Bridal Open House RSVP form. Unset: RSVP goes by email. */
export const rsvpUrl: string = import.meta.env.PUBLIC_RSVP_URL || '';

/** The only hostname allowed to load analytics, so previews and local testing never reach reporting. */
export const productionHost = 'www.mill17events.com';
