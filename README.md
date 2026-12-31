# Mill 17 Website Rebuild: proof of concept

A working rebuild of [mill17events.com](https://www.mill17events.com), built from the *Mill 17 Website Elevation Guide* (December 2026). It implements the guide's design system, page structure, and SEO/GEO plan as a real, fast, static site.

## Run it

```powershell
npm install
npm run dev      # http://localhost:4321
npm run build    # static site in dist/
npm run og       # regenerate the social share image and favicon (needs Chrome)
npm run images   # regenerate responsive WebP variants after adding or replacing a photo
npm test         # after a build: static checks on dist/ plus browser checks (skipped without Chrome)
npm run check:launch   # builds as production (PUBLIC_POC=false); fails on anything that must not ship
npm run check:redirects -- https://www.mill17events.com   # verifies every redirect on a live host
```

Launch status, open issues and the launch-day checklist are in **[LAUNCH-READINESS.md](LAUNCH-READINESS.md)**. The re-runnable QA tooling (crawler, axe, Lighthouse, WebKit journeys, analytics checks) lives in `qa/`, with its own dependencies so it never touches the site build.

## Environment variables

Set these in Cloudflare Pages → Settings → Variables and secrets (Production). They are read at build time, so redeploy after changing one. None are secret: every `PUBLIC_` value ends up in the page source.

| Variable | Preview | Production | What it does |
|---|---|---|---|
| `PUBLIC_POC` | unset | `false` | Unset = preview mode: `noindex`, sample calendar data, proof-of-concept notes, URLs on pages.dev |
| `PUBLIC_GTM_ID` | unset | `GTM-XXXXXXX` | Loads Google Tag Manager, only on www.mill17events.com (or with `?gtm_debug` from GTM Preview) |
| `SITE_URL` | | | Overrides the site origin (rarely needed) |
| `CHAT_MODEL` | optional | runtime | Workers AI model for the chat assistant. Default `@cf/google/gemma-4-26b-a4b-it` (~250 free answers a day); `@cf/meta/llama-3.1-8b-instruct-fp8-fast` is cheaper (~400) but less accurate |
| `CHAT_AI` | optional | runtime | `off` makes the chat answer from the FAQ only (no AI calls) |

### Chat assistant

The "Questions? Ask us" chat (`src/components/Chat.astro`) posts to the Pages Function `functions/api/chat.js`, which answers with Cloudflare Workers AI. It needs a **Workers AI binding named `AI`** (Pages project → Settings → Bindings, for both Production and Preview). Without the binding, or when Workers AI errors or the free allowance (10,000 neurons a day, about 250 answers with the default model) runs out, it answers from the FAQ by keyword match instead.

What it knows is `/chat-knowledge.json`, generated at build time from `src/data/site.ts` and `src/data/faq.ts`, so editing a fact there updates the chat on the next deploy. Because it's generated at build time, date-based facts (the Bridal Open House) drop out only on the next deploy after the event. Nothing visitors type is stored or sent to analytics; only `chat_open` and `chat_question` events are counted.

## What's here

| Page | Path | Notes |
|---|---|---|
| Home | `/` | Nine-section layout from the guide: hero, at-a-glance facts, story, spaces, pricing teaser, open-house banner, FAQ preview, Instagram strip, closing tour CTA |
| The Venue | `/our-space` | Replaces the blank live page. Grand Hall, riverside ceremony, suites, Token & Tap, what's included, Vimeo tour |
| Pricing | `/pricing` | Venue, bar, catering and enhancements, plus an interactive **venue + bar estimator** |
| Availability | `/availability` | Interactive 2027–2028 rate calendar. Preview shows **sample** open/booked dates; production shows rates only (HoneyBook can't publish booked dates), and "Tour & check this date" goes to the HoneyBook tour scheduler |
| Gallery | `/gallery` | Filterable masonry grid and lightbox; every rendering is labeled |
| FAQ | `/faq` | 20 answer-first questions, grouped |
| Contact | `/contact` | Mill 17's **HoneyBook contact form** (embedded; inquiries arrive in HoneyBook as leads), tour CTA, map. Shows phone and email if HoneyBook fails to load |
| Thank you | `/contact/thanks` | Where HoneyBook sends visitors after they submit (set at launch). Counts the lead (`generate_lead`); `noindex` and kept out of the sitemap |
| Plan Your Visit | `/visit` | Directions, drive times, airports, hotels |
| Vendors | `/vendors` | Five caterers + recommended-vendor slots |
| Celebrations | `/events` | Non-wedding events |
| Bridal Open House | `/bridal-open-house` | January 23, 2027 event. On January 24, 12:00 AM Eastern, the page switches to its post-event version and the home page popup stops, with no deploy. To run another open house, update `src/data/open-house.js` |
| Journal | `/journal` | Two GEO articles: venue cost guide and riverside ceremony guide |
| llms.txt | `/llms.txt` | Generated from site data, so it never goes stale |

## How it's organized

- **`src/data/site.ts`**: every venue fact in one place (NAP, capacity, prices, bar, caterers). Pages, FAQ, structured data and llms.txt all read from it. Change a price once and it updates everywhere.
- **`src/data/images.ts`**: every image with descriptive alt text and its kind (`rendering`, `enhanced`, `photo`). Renderings are labeled on-image automatically. `Figure.astro` serves responsive WebP from `public/images/v/` (made by `npm run images`).
- **`src/data/env.ts`**: the build-time switches listed above.
- **`src/scripts/track.ts`**: analytics events (dataLayer). Nothing is sent unless GTM is configured.
- **`src/data/faq.ts`**: FAQ copy. Answers marked `fill: true` are hidden from FAQPage schema until answered.
- **`src/data/schema.ts`**: JSON-LD for EventVenue/LocalBusiness, FAQPage, BreadcrumbList, Event, Article, OfferCatalog, ImageGallery.
- **`src/styles/global.css`**: the design tokens: 8 colors, 2 typefaces (Cormorant Garamond + Jost, self-hosted), type scale, 3 button styles.

## `[fill in]` markers

Striped gold markers flag facts only the Mill 17 team can supply. Search the code for `[fill in` or `null` in `site.ts`. The main ones:


- Opening date, end time/curfew, rain plan, rehearsal policy
- Deposit/payment schedule, weekday/holiday rates, enhancement prices, typical catering range
- Outside-alcohol and décor policies, accessibility details
- Drive times, hotels, local recommendations, geo coordinates
- Recommended vendors (photo, DJ, florals, planners…)
- Pinterest / The Knot / WeddingWire profile URLs

## Before launch

1. Fill the markers above; replace renderings with real photos as they come.
2. Decide the logo wording ("Wedding" vs "Weddings") and supply an SVG logo.
3. HoneyBook: the contact form and tour scheduler are already Mill 17's own (`honeybookFormId` and `tourUrl` in `site.ts`). Once www.mill17events.com points at this site, open the contact form in HoneyBook and set its after-submit redirect ("Your own custom URL") to `https://www.mill17events.com/contact/thanks`, then send one test inquiry and confirm it lands in HoneyBook. Don't change the redirect before the domain moves: the old Wix site uses the same form.
4. Set `PUBLIC_POC=false` so the `noindex` tag is removed; until then the POC stays out of search engines.
5. Redirects: every old Wix URL is already mapped in `public/_redirects` (301s). At launch:
   - point both `mill17events.com` and `www.mill17events.com` at this Pages project (Custom domains), with the bare domain redirecting to `www`;
   - the pages.dev preview stays reachable but out of search (noindex header, canonical to www); Pages `_redirects` cannot redirect a whole domain, so use a Cloudflare Bulk Redirect if a hard redirect is wanted;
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

While `PUBLIC_POC` is unset, every absolute URL (canonical, link-preview image, structured data, sitemap) uses `https://mill17-website-rebuild-emh.pages.dev` and pages carry `noindex`. At launch set `PUBLIC_POC=false` in the Pages project and all URLs switch to www.mill17events.com. `SITE_URL` overrides both.

If the venue stays on Wix, use this site as the exact design and content spec.
