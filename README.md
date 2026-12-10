# Mill 17 Website Rebuild: proof of concept

A working rebuild of [mill17events.com](https://www.mill17events.com), built from the *Mill 17 Website Elevation Guide* (December 2026). It implements the guide's design system, page structure, and SEO/GEO plan as a real, fast, static site.

## Run it

```powershell
npm install
npm run dev      # http://localhost:4321
npm run build    # static site in dist/
npm run og       # regenerate the social share image and favicon (needs Chrome)
```

## What's here

| Page | Path | Notes |
|---|---|---|
| Home | `/` | Nine-section layout from the guide: hero, at-a-glance facts, story, spaces, pricing teaser, open-house banner, FAQ preview, Instagram strip, closing tour CTA |
| The Venue | `/our-space` | Replaces the blank live page. Grand Hall, riverside ceremony, suites, Token & Tap, what's included, Vimeo tour |
| Pricing | `/pricing` | Venue, bar, catering and enhancements, plus an interactive **venue + bar estimator** |
| Availability | `/availability` | Interactive 2027–2028 calendar with per-date rates (**sample data**; connect to HoneyBook) |
| Gallery | `/gallery` | Filterable masonry grid and lightbox; every rendering is labeled |
| FAQ | `/faq` | 20 answer-first questions, grouped |
| Contact | `/contact` | Inquiry form (not wired yet), tour CTA, map |
| Plan Your Visit | `/visit` | Directions, drive times, airports, hotels |
| Vendors | `/vendors` | Five caterers + recommended-vendor slots |
| Celebrations | `/events` | Non-wedding events |
| Bridal Open House | `/bridal-open-house` | Switches to a thank-you version automatically after Dec 20, 2026 |
| Journal | `/journal` | Two GEO articles: venue cost guide and riverside ceremony guide |
| llms.txt | `/llms.txt` | Generated from site data, so it never goes stale |

## How it's organized

- **`src/data/site.ts`**: every venue fact in one place (NAP, capacity, prices, bar, caterers). Pages, FAQ, structured data and llms.txt all read from it. Change a price once and it updates everywhere.
- **`src/data/images.ts`**: every image with descriptive alt text and its kind (`rendering`, `enhanced`, `photo`). Renderings are labeled on-image automatically.
- **`src/data/faq.ts`**: FAQ copy. Answers marked `fill: true` are hidden from FAQPage schema until answered.
- **`src/data/schema.ts`**: JSON-LD for EventVenue/LocalBusiness, FAQPage, BreadcrumbList, Event, Article, OfferCatalog, ImageGallery.
- **`src/styles/global.css`**: the design tokens: 8 colors, 2 typefaces (Cormorant Garamond + Jost, self-hosted), type scale, 3 button styles.

## `[fill in]` markers

Striped gold markers flag facts only the Mill 17 team can supply. Search the code for `[fill in` or `null` in `site.ts`. The main ones:

- Mill history: year built, what it made, why "17"
- Opening date, end time/curfew, rain plan, rehearsal policy
- Deposit/payment schedule, weekday/holiday rates, enhancement prices, typical catering range
- Outside-alcohol and décor policies, accessibility details
- Drive times, hotels, local recommendations, geo coordinates
- Recommended vendors (photo, DJ, florals, planners…)
- Pinterest / The Knot / WeddingWire profile URLs

## Before launch

1. Fill the markers above; replace renderings with real photos as they come.
2. Decide the logo wording ("Wedding" vs "Weddings") and supply an SVG logo.
3. Wire the contact form and availability calendar to HoneyBook (or the chosen CRM).
4. Set `PUBLIC_POC=false` so the `noindex` tag is removed; until then the POC stays out of search engines.
5. Redirects: every old Wix URL is already mapped in `public/_redirects` (301s). At launch:
   - point both `mill17events.com` and `www.mill17events.com` at this Pages project (Custom domains), with the bare domain redirecting to `www`;
   - uncomment the last rule in `public/_redirects` so the pages.dev preview forwards to the real domain;
   - run `npm run check:redirects -- https://www.mill17events.com` and confirm it passes;
   - submit the sitemap to Google Search Console and Bing Webmaster Tools.
6. Validate structured data with Google's Rich Results Test.

## Hosting

Deployed on **Cloudflare Pages**, connected to this GitHub repo: every push to `main` redeploys.

| Setting | Value |
|---|---|
| Framework preset | Astro |
| Build command | `npm run build` |
| Output directory | `dist` |
| Node version | 20 (from `.node-version`) |

While `PUBLIC_POC` is unset, every absolute URL (canonical, link-preview image, structured data, sitemap) uses `https://mill17-website-rebuild.pages.dev` and pages carry `noindex`. At launch set `PUBLIC_POC=false` in the Pages project and all URLs switch to www.mill17events.com. `SITE_URL` overrides both.

If the venue stays on Wix, use this site as the exact design and content spec.
