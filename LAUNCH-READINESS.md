# Mill 17 launch readiness

**Date:** December 10, 2026 · **Build:** working tree on top of `73f287a` (not yet committed) · **Scope:** www.mill17events.com rebuild (Astro static site on Cloudflare Pages)

## Verdict: NO-GO today. Engineering is ready; content is not.

The site is technically ready to launch:
- builds cleanly from a fresh install
- redirects every old Wix URL
- serves correct canonical URLs, robots signals and sitemaps in a production build
- has no automated accessibility violations at serious or critical level
- loads the mobile hero about twice as fast as before

It cannot launch today for one reason: **44 visible `[fill in]` placeholders on 10 pages**, facts only the Mill 17 team can supply. It becomes a **GO** once these are done:

1. **Placeholders resolved.** Every `[fill in]` is answered, or its sentence is removed. `npm run check:launch` must report **No blockers**.
2. **Production smoke test passed.** The launch-day checklist below passes on www.mill17events.com. Nothing here has been checked on the production host yet; it does not point at this site.

The few things that matter most before launch:

1. **Fill the 44 placeholders.** Most are in Plan Your Visit (11), Vendors (8), Pricing (7) and FAQ (9). They are the alcohol policy, rain plan, end time, deposit schedule, hotels, accessibility details and office hours: exactly what couples, and AI assistants answering for them, ask first.
2. **Choose where inquiries go.** The form is now safe: it can no longer pretend to send. But until `PUBLIC_INQUIRY_ENDPOINT` is set, it only opens the visitor's email app. A HoneyBook form or endpoint gives you a real, trackable lead.
3. **Publish a privacy policy** before turning on GA4 (Google's terms require one, and the form collects personal data). Decide the consent stance (see Decisions).
4. **Do the domain cutover with the checklist below**, including the one-line `_redirects` change and the production `npm run check:launch` and `check:redirects` runs.

---

## Issue list

Status key:
- **Fixed ✔︎**: fixed and verified locally
- **Fixed ◐**: fixed, not verifiable until production
- **Blocked ✖**: needs you or the venue
- **N/A**: not applicable

### P0: blocks launch

| # | Where | Issue and impact | Fix / next action | Owner | Status and evidence |
|---|---|---|---|---|---|
| 1 | 10 pages (`/`, `/faq`, `/pricing`, `/vendors`, `/visit`, `/our-space`, `/contact`, `/events`, two journal posts) | 44 striped `[fill in]` markers would show to visitors and to search and AI crawlers as unfinished copy | Supply the facts in `src/data/site.ts`, `src/data/faq.ts` and the pages, or delete the sentences | Mill 17 team; I can make the edits | **Blocked ✖**. `npm run check:launch` lists every page and count |
| 2 | `/contact` | **Was:** "Thank you, we'll be in touch" appeared after submit, but nothing was sent. Every inquiry would have been lost. | Now POSTs to `PUBLIC_INQUIRY_ENDPOINT` and shows success **only** on a 2xx. On failure it keeps the details and shows phone and email. With no endpoint set, it opens the visitor's email app with the inquiry filled in. | Done | **Fixed ✔︎**. `tests/browser.test.mjs` (failed endpoint, empty submit) and `qa/reports/analytics-after.txt` (mock 200 gives one `generate_lead`) |
| 3 | `/availability` | **Was:** invented "Booked/Limited" dates would mislead couples in production | Sample data shows only in preview builds. Production shows a rate calendar ("Tour & check this date") plus a crawlable rates table | Done; connect real data later (P2) | **Fixed ✔︎**. `qa/screenshots/availability-390.jpg`; the launch gate fails on "Sample calendar" |
| 4 | All pages except `/` | **Was:** canonical and `og:url` pointed at `/pricing.html`, a URL that 308-redirects. Search engines would get conflicting signals on every page. | Base layout strips `.html` | Done | **Fixed ✔︎**. Crawl shows 14/14 canonicals clean (`qa/reports/crawl-production-after.json`); test "canonical and og:url…" |

### P1: fix before launch

| # | Where | Issue and impact | Fix / next action | Owner | Status and evidence |
|---|---|---|---|---|---|
| 5 | Inquiry destination | Email hand-off works, but leads aren't captured in a CRM or counted as `generate_lead` | Pick HoneyBook (embedded form, or an endpoint or Zap that accepts JSON) and set `PUBLIC_INQUIRY_ENDPOINT`. If you embed HoneyBook's own widget instead, I'll swap the form for it. | You | **Blocked ✖** (decision) |
| 6 | Site-wide | No privacy policy page; needed for GA4 and the form | Venue supplies the policy text; I add `/privacy` and a footer link | Mill 17 / you | **Blocked ✖** |
| 7 | Analytics | No measurement existed | GTM loader added. It is gated to the production hostname, with consent defaults. Click and lead events go to the dataLayer (plan below). Needs a GTM container and GA4 property. | You (access) | Code **Fixed ✔︎** locally with Google mocked; receipt in GA4 **unverified**, since no container or property exists |
| 8 | `/bridal-open-house` | RSVP is a `mailto:` link | Set `PUBLIC_RSVP_URL` to the live RSVP form, or leave it if email RSVPs are fine. Only matters until Dec 20. | You | Code ready; **Blocked ✖** (URL) |
| 9 | Off-site | Google Business Profile, The Knot, WeddingWire and Pinterest URLs (`sameAs`), and `geo` coordinates are empty. The old Wix site and Facebook must show the same name, address and phone. | Claim or verify the profiles; send the URLs and map pin | Mill 17 | **Blocked ✖**. I did not edit any off-site profile. |
| 10 | Images (all pages) | **Was:** one JPEG per image (165–332 KB) at every screen size; the hero was preloaded on every page | Responsive WebP (480/800/1200/full) via `Figure.astro`; the hero is preloaded on `/` only; the first gallery row loads eagerly | Done | **Fixed ✔︎**. Lighthouse table below |
| 11 | Every page | **Was:** colour contrast failed. Eyebrows read 4.1:1 on linen, footer headings 1.8:1 on loam, calendar days 2.0:1. | `--brass-deep` darkened to `#7d5a20` (4.9:1 on linen); a lighter brass for loam (4.6:1); darker closed days | Done | **Fixed ✔︎**. axe: 0 contrast violations (`qa/reports/browser-axe-after.txt`) |
| 12 | `/availability`, `/gallery` | **Was:** invalid ARIA grid (38 critical axe nodes); button names didn't match visible text (23 nodes) | Real buttons with full date and rate names; gallery tiles named by alt text plus visible label | Done | **Fixed ✔︎**. axe; test "no invalid ARIA grid roles" |
| 13 | Header (mobile menu) | Escape didn't close the menu; focus wasn't managed | Escape closes and returns focus; the menu closes if the screen widens | Done | **Fixed ✔︎** in Chromium and WebKit (`qa/reports/journey-after.txt`); browser test |
| 14 | Announcement bar | **Was:** rendered hidden, then shown by JS, pushing the page down (CLS 0.067); also kept advertising the event if the site wasn't rebuilt after Dec 20 | Renders visible; a dismissal applies before paint; it removes itself after the event | Done | **Fixed ✔︎**. CLS 0.067 → 0 on `/pricing` and `/gallery` |
| 15 | Preview vs production hosts | After launch, the production build is also served at `*.pages.dev`, creating a duplicate site | `X-Robots-Tag: noindex` on every `pages.dev` host (`_headers`), plus a ready-to-enable pages.dev → www redirect | Done; enable redirect at launch | **Fixed ◐**. Verified in Cloudflare's local emulator with a `pages.dev` Host header; confirm on the real host |
| 16 | `/journal/*` | Each guide had only one internal link (from `/journal`) | Linked from `/our-space` (riverside) and `/pricing` (cost guide) | Done | **Fixed ✔︎**. Crawl inbound counts are now 2 |
| 17 | 320px phones | Rate tables overflowed by 21–39 px (WebKit home, journal post) | Tighter cells at ≤380 px | Done | **Fixed ✔︎**. Browser test at 320 px; WebKit journey |
| 18 | Short landscape phones | Sticky header plus tour bar covered 49% of a 740×360 screen | Header scrolls away when height ≤520 px | Done | **Fixed ✔︎**. 16% after scrolling, Chromium and WebKit |

### P2: can follow launch

| # | Where | Issue | Next action | Status |
|---|---|---|---|---|
| 19 | Dependencies | `npm audit`: Astro 5.18 has advisories; the fix is Astro 7 (major). Each affects SSR, server islands, view transitions, the image endpoint or request input. This site uses none of them: it is fully static and built from repo data. `puppeteer-core` advisories are dev-only. | Upgrade to Astro 7 in its own change after launch, and re-run `npm test` and `qa/` | Not exploitable as built; **open** |
| 20 | `/availability` | Rates only, with no real open or booked status | Connect HoneyBook availability (or keep rates plus a tour CTA) | Open |
| 21 | Security headers | CSP limits framing, `<base>` and plugins only | Once GTM tags are final, add a `script-src`/`frame-src` allowlist (GTM, GA, Vimeo, Google Maps, HoneyBook) | Open |
| 22 | Imagery | 10 of 12 images are labeled renderings | Replace with real photography after the first events; run `npm run images` | Open |
| 23 | Cosmetic | Gallery square tiles sit 3 px lower than wide tiles (pre-existing); 11 px uppercase table headers on 320 px phones | Polish | Open |
| 24 | Inline scripts | Three pages pass build data through `define:vars` | Switch to `data-*` attributes when upgrading Astro | Open |

Already fine:
- **Old URLs:** 9 Wix URLs inventoried (sitemap, link crawl and 40 probed paths). 5 keep their path, and 4 plus 15 aliases redirect, all in one hop (`npm run check:redirects`).
- **Status codes:** real 404s. `.html` and trailing-slash variants 308 to the clean URL.
- **Search basics:** unique titles and descriptions, one H1 per page, JSON-LD parses, the sitemap lists exactly the 14 indexable 200 pages, and `robots.txt` points at the right sitemap per host.
- **Content in raw HTML:** all copy is in the raw HTML. Only the interactive calendar grid needs JS, and the same rates are now in a static table.
- **Not applicable:** checkout and payments (no e-commerce), and client-side routing.

---

## Before / after

**Test conditions:** production-mode build (`PUBLIC_POC=false`) served by Cloudflare's local Pages emulator (`wrangler pages dev`, which applies `_headers` and `_redirects`). Lighthouse 12 uses its mobile profile: emulated Moto G Power, simulated slow 4G, 4× CPU. Figures are the **median of 3 runs** and are lab data only. **No field data exists yet:** the site has no real traffic, so check CrUX and Search Console Core Web Vitals about 28 days after launch.

| Route | LCP (s) | Transfer | CLS | Perf | A11y | axe serious/critical @390 | LCP element |
|---|---|---|---|---|---|---|---|
| `/` | 4.83 → **2.35** | 1,396 → **487 KB** | 0 → 0.024 | 82 → **97** | 96 → **100** | 1 rule (6 nodes) → **0** | hero photo (now 800w WebP) |
| `/gallery` | 6.63 → **2.89** | 2,900 → **622 KB** | 0.069 → **0** | 75 → **95** | 96 → **100** | 2 rules (13) → **0** | first tile (was lazy-loaded) |
| `/our-space` | 3.57 → **2.45** | 2,544 → **806 KB** | 0.028 → 0.027 | 91 → **97** | 96 → **100** | 1 rule (6) → **0** | hero rendering |
| `/pricing` | 1.22 → 1.31 | 669 → **218 KB** | 0.067 → **0** | 92 → **100** | 96 → **100** | 1 rule (4) → **0** | intro text |
| `/contact` | 1.26 → 1.39 | 932 → **604 KB** | 0 → 0 | 100 → 100 | 96 → **100** | 1 rule (3) → **0** | intro text |
| `/journal/wedding-venue-cost-kalamazoo` | 1.17 → 1.76 | 762 → **242 KB** | 0 → 0 | 93 → **100** | 96 → **100** | 1 rule (3) → **0** | H1 |
| `/availability` | n/a | n/a | n/a | n/a | n/a | 4 rules (66) → **0** | n/a |

Total blocking time was 300+ ms on `/pricing` and the journal post. It is now 0 ms on every route measured. Text-LCP pages moved ±0.5 s between runs: that is noise, not a regression.

**Performance budgets** (check after any design or content change; re-measure with `qa/lh.mjs`):

| Budget | Limit | Now |
|---|---|---|
| Mobile LCP, lab, largest templates | ≤ 2.5 s | 1.3–2.9 s (gallery 2.9 s is over: P2, trim the first-row images) |
| CLS | ≤ 0.05 | ≤ 0.027 |
| Transfer, home / gallery / other | ≤ 600 / 800 / 400 KB | 487 / 622 / 218–806 KB (`/our-space` 806 KB and `/contact` 604 KB are over: Chrome starts lazy images and the map embed early because they sit within its lazy-load distance; P2) |
| Site JavaScript | ≤ 30 KB | ~3 KB external + small inline |
| Any single delivered image | ≤ 250 KB | largest variant 213 KB |

**Evidence (in this repo):**
- `qa/reports/lighthouse-{before,after}.json`
- `qa/reports/crawl-production-{before,after}.json`
- `qa/reports/browser-axe-{before,after}.txt`
- `qa/reports/journey-after.txt`
- `qa/reports/analytics-after.txt`
- screenshots in `qa/screenshots/`
- full-page before/after shots and HTML Lighthouse reports were generated during QA but not committed; re-run `qa/` to regenerate them

**Coverage:**
- 14 routes at 320, 375, 390, 768 and 1440 px in Chromium (headless Chrome), plus WebKit (Playwright) at 320 and 390 px and 740×360 landscape.
- All of this is **emulation; no real-device testing was done**.
- Screen-reader output was not tested with NVDA or VoiceOver; names, roles and focus were checked through the accessibility tree and keyboard runs.
- No lint or type-check tooling is configured in the repo, so none was run. The build, 15 regression tests, the crawl, axe, Lighthouse and the journey scripts were all run.

---

## Measurement plan

The business goal is couples booking a tour or sending an inquiry. Events are pushed to `dataLayer` by `src/scripts/track.ts` and leave the browser only through GTM. They carry no names, emails, phone numbers or message text (verified: `PII in any dataLayer entry false`).

| Event | Trigger (precise) | Parameters | Key event? |
|---|---|---|---|
| `page_view` | GA4 Configuration/Google tag on GTM **All Pages** (one per page load; no client-side routing) | GA4 defaults | No |
| `tour_click` | Click on any `[data-track="tour_click"]` link (header, mobile tour bar, hero, calendar, footer, contact) to the HoneyBook scheduler. This is a **hand-off, not a booking**. | `link_location` (header, tour_bar, main, footer), `page_path`, `link_text` | **Yes** (primary) |
| `phone_click` | Click on any `tel:` link | `link_location`, `page_path` | **Yes** |
| `generate_lead` | Inquiry endpoint returned 2xx. **The only confirmed lead.** | `form_name`, `event_type` | **Yes** |
| `inquiry_email_handoff` | Valid form submitted with no endpoint configured (email app opened) | `form_name`, `event_type` | No (unconfirmed) |
| `form_start` / `form_error` | First input in the form / endpoint failure | `form_name` | No |
| `email_click`, `directions_click`, `rsvp_click` | `mailto:`, Get directions, and open house RSVP links | `link_location`, `page_path` | No |

**Where it's configured:** `PUBLIC_GTM_ID` (build-time). The GTM container is published by you.

**Why QA and preview traffic stays out:**
- GTM loads only on `www.mill17events.com`, or when GTM Preview adds `?gtm_debug`.
- pages.dev, localhost and test builds never load it. This was verified: on 127.0.0.1 there were 0 GTM requests, and with `?gtm_debug` exactly one.

**Verified so far:**
- dataLayer pushes and the GTM request, with Google mocked.

**Not yet verified:**
- Receipt in the correct GA4 property, which requires your container and property. To check it:
  1. In GTM, create GA4 event tags for the events above, triggered by Custom Event = event name. Pass the parameters as event parameters. Click **Preview**, enter `https://www.mill17events.com`, and confirm.
  2. In Tag Assistant, load `/`. Expect **one** `gtm.js` plus your GA4 config tag firing once. Click **Book a Tour**, and expect one `tour_click` with `link_location=header`. On a phone-width window, tap **Call**, and expect one `phone_click` with `link_location=tour_bar`.
  3. In GA4 Admin → DebugView, the same events appear within about a minute, under the right property (check the measurement ID).
  4. Send one real test inquiry, clearly marked as a test, to confirm `generate_lead` arrives once and the lead lands in HoneyBook. Then delete the test lead and add your IP under GA4 → Data streams → Define internal traffic, and set the filter to Active.
  5. Mark `tour_click`, `phone_click` and `generate_lead` as key events in GA4.

**Consent (as built):**
- analytics storage is granted and advertising storage is denied (Consent Mode v2 defaults); there is no banner
- this is a policy choice for you to confirm (see Decisions)

---

## Launch-day checklist

**Before cutover**

1. **Run the launch gate.** In a terminal in the repo, run `npm ci`, then `npm test` (after `npm run build`), then `npm run check:launch` with the production variables set in your shell. Expect 15/15 tests passing and **No blockers**. Do not launch if any blocker remains.
2. **Set production variables.** In Cloudflare dashboard → Workers & Pages → mill17-website-rebuild → Settings → Variables (Production), set:
   - `PUBLIC_POC=false`
   - `PUBLIC_INQUIRY_ENDPOINT`
   - `PUBLIC_GTM_ID`
   - optionally `PUBLIC_RSVP_URL`

   Then trigger a deploy. Expect a green build, and pages on the pages.dev URL now with no `noindex` meta, but with an `X-Robots-Tag: noindex` header: check with `curl -I`.
3. **Prepare rollback.** Note the current Wix DNS records (screenshot them) and the last good Pages deployment. Rollback = Pages → Deployments → previous deployment → "Rollback", and/or restore the Wix DNS.

**Cutover**

4. **Add the custom domains.** In Pages → Custom domains, add `www.mill17events.com` and `mill17events.com`. Then add a Redirect Rule (Cloudflare zone): apex → `https://www.mill17events.com/$1`, 301. Expect both to show **Active** with SSL issued.
5. **Turn on the preview redirect.** Uncomment the last line of `public/_redirects` (pages.dev → www), commit and deploy. Expect `https://mill17-website-rebuild-emh.pages.dev/pricing` to 301 to `https://www.mill17events.com/pricing`.

**Verify production** (roll back if any of steps 6–9 fails and can't be fixed within the hour)

6. **Redirects.** Run `npm run check:redirects -- https://www.mill17events.com`. Expect "All redirects check out". Also check that `http://` and the apex 301 to `https://www.`.
7. **Indexability.** Run `curl -sI https://www.mill17events.com/pricing` and view-source on 3 pages. Expect:
   - 200
   - no `X-Robots-Tag`
   - no `noindex` meta
   - canonical = `https://www.mill17events.com/pricing`
   - `/robots.txt` → `Sitemap: https://www.mill17events.com/sitemap-index.xml`
   - `/sitemap-0.xml` lists 14 www URLs
   - `/nope` → 404
8. **Primary journey, on a real iPhone and a real Android.**
   - Open `/`, then Schedule a Tour → the HoneyBook scheduler loads.
   - Call → the dialer opens.
   - `/contact` → submit one marked **test** inquiry → the thank-you appears **and** the lead arrives in HoneyBook or the inbox.
   - `/availability` → pick a date → its rate shows.

   **If the inquiry doesn't arrive, roll back or unset `PUBLIC_INQUIRY_ENDPOINT`**: the form falls back to email hand-off.
9. **Tags.** Run steps 2–3 of the GA4 verification above in GTM Preview and DebugView. Publish the GTM container only after they pass. Expect one `page_view` per load and one event per click.

**After it's live**

10. **Search Console and Bing.** Verify the domain property (DNS TXT) and submit `https://www.mill17events.com/sitemap-index.xml`. Use URL Inspection on `/`, `/pricing` and `/availability` → "URL is available to Google". Import into Bing Webmaster Tools.
11. **Structured data and previews.** Run Google Rich Results Test on `/`, `/faq`, `/bridal-open-house` (until Dec 20) and the cost guide, and the Schema.org validator on the same. Expect no errors.
    - The `EventVenue`/`LocalBusiness`, `BreadcrumbList` and `Article` markup is valid.
    - FAQ rich results are limited by Google to government and health sites, so `FAQPage` will validate but won't show as a rich result.
    - Paste a URL into iMessage or Slack to confirm the link-preview card.
12. **Monitoring pass.** Do this at day 1, day 7 and day 28:
    - Search Console: Pages report (indexed count heading to 14, no "Duplicate, Google chose different canonical"), 404s from old URLs, Core Web Vitals once there is field data
    - GA4: `tour_click`, `phone_click` and `generate_lead` volume against HoneyBook's actual inquiries and tours
    - Cloudflare: Pages → Functions/analytics for 4xx/5xx
    - CrUX or PageSpeed Insights field data at about 28 days; target LCP ≤ 2.5 s and CLS ≤ 0.1 at the 75th percentile

**Roll back immediately if:** the inquiry or tour hand-off fails, the site shows `noindex` or `[fill in]` in production, or 5xx errors appear. Re-pointing DNS to Wix is the full rollback; Pages "Rollback" covers a bad deploy.

---

## Decisions and access I need from you

1. **Venue facts for the 44 placeholders.** These are the P0. Fastest path: a 20-minute call with the venue, or answers in a doc, and I'll make the edits.
2. **Inquiry destination.** Choose one:
   - a HoneyBook embedded form (I replace ours)
   - an endpoint or Zap URL that accepts JSON (set `PUBLIC_INQUIRY_ENDPOINT`)
   - keep the email hand-off
3. **Analytics and consent.**
   - Do you want GA4 at all?
   - If so, I need GTM container and GA4 property access (or the IDs), plus a privacy policy.
   - Confirm "analytics on, ads off, no banner" (common for US-only venues), or ask for a consent banner.
4. **AI crawler policy.** `robots.txt` currently allows every crawler, including the training crawlers (`GPTBot`, `Google-Extended`, `Applebot-Extended`, `ClaudeBot`) as well as AI search crawlers.
   - Allowing search crawlers helps the venue get cited.
   - Allowing training crawlers is a separate choice with no ranking benefit.
   - Tell me if you want training crawlers blocked.
   - `llms.txt` exists but is not a ranking signal.
5. **Cloudflare and DNS access** on launch day: the custom domain, the redirect rule, and production variables.
6. **Off-site profiles.** The venue's Google Business Profile, The Knot and WeddingWire listings, and the map pin coordinates.

**Not done, by design** (per the brief):
- nothing was pushed or deployed
- no DNS or production settings changed
- no GTM container published and no sitemap submitted
- no live form submissions or conversions

The existing pages.dev preview still runs the previous commit; none of these fixes are live there yet.
