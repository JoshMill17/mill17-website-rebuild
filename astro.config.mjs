import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';

// Proof of concept. The canonical site is the production domain so URLs,
// canonical tags and structured data match what the real launch will use.
export default defineConfig({
  site: 'https://www.mill17events.com',
  trailingSlash: 'never',
  build: { format: 'file' },
  integrations: [sitemap()],
  devToolbar: { enabled: false },
});
