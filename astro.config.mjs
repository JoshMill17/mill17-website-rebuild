import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';

// While this is a proof of concept (PUBLIC_POC is not 'false'), absolute URLs (canonical,
// link-preview image, structured data, sitemap) point at the Cloudflare Pages preview host.
// At launch: set PUBLIC_POC=false and every URL switches to the production domain.
// SITE_URL overrides both.
const isPOC = process.env.PUBLIC_POC !== 'false';
const site = process.env.SITE_URL || (isPOC ? 'https://mill17-website-rebuild-emh.pages.dev' : 'https://www.mill17events.com');

export default defineConfig({
  site,
  trailingSlash: 'never',
  build: { format: 'file' },
  // /contact/thanks is only reached after a HoneyBook submission (and is noindex), so it stays out of the sitemap.
  // So does the post-event open house page, which is only served at /bridal-open-house.
  integrations: [sitemap({ filter: page => !/\/(contact\/thanks|bridal-open-house-ended)$/.test(page) })],
  devToolbar: { enabled: false },
});
