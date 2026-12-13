// Build-time switches. All optional; see README "Environment variables".
// Values are read when the site is built (Cloudflare Pages → Settings → Variables), not at runtime.

/** Preview mode: noindex, sample calendar data, "proof of concept" notes. Set PUBLIC_POC=false at launch. */
export const isPOC = import.meta.env.PUBLIC_POC !== 'false';

/** Google Tag Manager container (GTM-XXXXXXX). Unset: no tags load at all. */
export const gtmId: string = import.meta.env.PUBLIC_GTM_ID || '';


/** The only hostname allowed to load analytics, so previews and local testing never reach reporting. */
export const productionHost = 'www.mill17events.com';
