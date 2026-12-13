# Mill 17 launch readiness

**Date:** December 13, 2026 · **Build:** working tree on top of `87cc932`, chat assistant committed and pushed on branch `chatbot` (`129b8d4`, owned by a parallel session; preview at https://chatbot.mill17-website-rebuild-emh.pages.dev); this session's fixes outside the chat files are still uncommitted · **Scope:** the www.mill17events.com rebuild, an Astro static site on Cloudflare Pages with one Pages Function (`/api/chat`)

This replaces the December 10 report. Since then, the 44 `[fill in]` placeholders were answered, the contact form moved to HoneyBook, and a chat assistant was added.

## Verdict: CONDITIONAL GO

The site is ready on engineering: content, search, accessibility and the primary journey. Nothing on www.mill17events.com has been verified yet: it still serves the old site, and DNS has not moved. Launch once these five conditions hold:

1. **Ship from a commit.** The chat is pushed on `chatbot`. Two pieces aren't on the branch yet:
   - the chat price-answer follow-up (awaiting approval in the chat session)
   - this session's `contact.astro` fix and QA files (uncommitted)

   Commit both, merge to `main`, and re-run `npm test` and `npm run check:launch` on that commit.
2. **Publish a privacy policy.** HoneyBook collects names, emails and phone numbers. GA4 requires a policy, and visitors' chat questions go to Cloudflare Workers AI. Without one, the site should not run analytics or the chat.
3. **Redeploy after the open house.** The open house ends Sunday, Dec 20 at 6 PM. The home banner, `/bridal-open-house`, its Event markup, `llms.txt` and the chat's knowledge all switch to "past event" only at build time. Redeploy that evening, or launch after Dec 20.
4. **Pass the production checklist below.** It covers indexability, redirects, the HoneyBook form landing a lead, and tags arriving in GA4.
5. **Decide on the chat at launch.** It's built, tested and safe to ship. The Workers AI binding is set for Production and Preview. On Workers Free, if the daily allowance runs out it answers from the FAQ instead of billing. Confirm you want it live on day one (see Decisions).

The few things that matter most:
- **The chat's no-AI fallback gave wrong answers to the questions it suggests.** "Where can our guests stay?" returned the guest-capacity answer, and "Is there a deposit?" returned nothing. **Fixed** and covered by a regression test.
- **On phones the full-screen chat let keyboard and screen-reader users wander into the hidden page behind it.** Its own hidden launcher also stayed focusable. **Fixed**: it is modal on phones and non-modal on desktop, with tests.
- **The privacy policy is the one open item with legal weight.** It needs your text or decision.
- **Production is unverified.** Everything below was tested locally, in Cloudflare's Pages emulator with a production build.

---

## Issue list

Status key:
- **Fixed ✔︎**: fixed and verified locally
- **Fixed ◐**: fixed, can only be confirmed in production
- **Blocked ✖**: needs you or the venue
- **Open**: not done, can follow launch
- **N/A**: not applicable

### P0: blocks launch

None open. The December 10 P0s are closed:
- placeholders: 0 left; `check:launch` reports "No blockers"
- fake form success: the form is now HoneyBook's own
- sample calendar data: preview builds only
- `.html` canonicals: fixed

### P1: fix before launch

| # | Where | Issue and impact | Fix / next action | Owner | Status and evidence |
|---|---|---|---|---|---|
| 1 | Chat → `/api/chat` FAQ fallback (`functions/api/chat.js`) | When Workers AI is unbound, errors, or runs out of free allowance, answers come from keyword matching. The starter button "Where can our guests stay?" returned the capacity FAQ. "Is there a deposit?" got no answer, though the site states a 50% deposit. The `hold→reserve` synonym also sent deposit questions to "How many guests can Mill 17 **hold**?" | Rare words now outweigh common ones (idf), a match must hit the FAQ's question, deposit/payment synonyms added, the ambiguous `hold` synonym removed | Done | **Fixed ✔︎**. `tests/chat.test.mjs`, "every starter question…" (all 4 starters, 2 deposit wordings, off-topic → phone number); 15/15 chat tests |
| 2 | Chat on phones (`Chat.astro`) | The chat covers the screen at ≤640 px, but Tab moved focus to the skip link, header and RSVP behind it. Screen readers could browse the hidden page (`aria-modal="false"`). The faded-out launcher stayed focusable on every screen size: focus on an invisible control. | Modal on phones (page behind is `inert`, `aria-modal="true"`), non-modal floating panel on desktop, re-evaluated on rotate/resize; launcher gets `visibility:hidden` while open (applied by the chat session from my diagnosis) | Done | **Fixed ✔︎**. Browser tests "chat on a phone…" (12 Tabs never reach the page; nothing left inert after closing) and "chat: opens…" (desktop non-modal) |
| 3 | `/contact` HoneyBook embed | HoneyBook injects its form iframe with no `title`; axe "frame-title" (serious) at 390 and 1440 px | Page script names the iframe "Mill 17 inquiry form" as soon as it appears | Done; **not yet committed** | **Fixed ✔︎** locally (`qa/reports/journey-2026-12-13.txt`, `browser-after-2026-12-13.txt`: axe 0). The `chatbot` preview still shows it (title `null`) until this file is committed. |
| 4 | Release | The chat is pushed on `chatbot` (`129b8d4`; its commit message is wrong, a copy of the previous one, and the follow-up commit records that). This session's `contact.astro` fix and `qa/` updates are uncommitted. | Approve the chat follow-up push; commit this session's files; merge `chatbot` to `main`; re-run `npm test`, `check:launch` and `qa/` against the preview | You | **Blocked ✖** (your approval) |
| 4a | Chat, live AI answers | On the deployed preview, Workers AI answered "How much does a Saturday wedding in June cost?" with "I don't have that detail". The real answer is $10,500 (prime season). Price is couples' first question. | Chat session: explicit month-by-month rates in the knowledge, a prompt rule to give exact figures, default model now `@cf/google/gemma-4-26b-a4b-it` (more neurons per reply, so fewer replies before the free allowance switches to FAQ answers), plus a test for every month; 37/37 locally | Chat session; you approve the push | **Fixed ◐**. Not yet deployed; re-test the June Saturday, March Friday and "cheapest date" wordings on the preview |
| 5 | Site-wide | No privacy policy page. Needed for GA4's terms, the HoneyBook form (personal data) and the chat (questions go to Cloudflare Workers AI; the function stores nothing) | Venue supplies or approves the policy text; add `/privacy` and a footer link | Mill 17 / you | **Blocked ✖** |
| 6 | Open house (home banner, `/bridal-open-house`, Event schema, `llms.txt`, chat knowledge) | All switch to post-event content **at build time**. Only the top notice bar removes itself in the browser. Without a rebuild after 6 PM on Dec 20, the site advertises a past event. | Redeploy after 6 PM on Dec 20 (Pages → Deployments → Retry deployment), or set up a Pages deploy hook on a schedule. If launch is after Dec 20, the launch deploy covers it. | You | **Open**, dated |
| 7 | Analytics | GTM and GA4 have no container or property yet | Create them, set `PUBLIC_GTM_ID`, verify per the plan below | You (access) | Code **Fixed ✔︎** with Google mocked; receipt in GA4 **unverified** |
| 8 | HoneyBook redirect | After a submission, HoneyBook must send visitors to `/contact/thanks` (the only confirmed-lead signal) | At cutover only: in HoneyBook, set the form's redirect to `https://www.mill17events.com/contact/thanks`. Before cutover the old Wix site uses the same form. | You | **Fixed ◐**. Page exists, is noindex, and fires `generate_lead` once per tab |
| 9 | Off-site | `geo` coordinates, Pinterest, The Knot and WeddingWire URLs are empty. The Google Business Profile must match the site's name, address and phone. | Claim or verify the profiles; send the URLs and the map pin | Mill 17 | **Blocked ✖**. I edited no off-site profile. |

### P2: can follow launch

| # | Where | Issue | Next action | Status |
|---|---|---|---|---|
| 10 | Dependencies | `npm audit`: 8 advisories (1 critical: Astro `define:vars` script-tag sanitization). Here `define:vars` only carries constants from the repo's own data, never visitor input, so it isn't exploitable as built. Others are build-time (sharp, zod, css-what) or the dev server (esbuild). | Upgrade to Astro 7 (major) in its own change; re-run `npm test` and `qa/` | Open |
| 11 | Performance | Lab mobile LCP on `/`, `/gallery` and `/our-space` is 2.6–2.9 s, over the 2.5 s budget; the LCP element is the hero photo (800w WebP) | Try a 640w/AVIF hero variant and trim gallery first-row images; re-measure | Open |
| 12 | `/contact` weight | 1.4 MB transfer, mostly HoneyBook's form widget (third party) | Accept (it's the conversion form); revisit if field INP or LCP suffer | Open, accepted |
| 13 | `/api/chat` rate limit | 20 questions per 10 min per IP, **per isolate** (best effort) | Add a Cloudflare rate-limiting rule on `/api/chat` if abuse appears | Open |
| 14 | Chat fallback coverage | Some wordings ("where are you located") get "call us" instead of the address FAQ. Safe (never wrong), but less helpful. | Add synonyms as real questions come in | Open |
| 15 | Security headers | CSP limits framing, `<base>` and plugins only | After GTM tags are final, add `script-src`/`frame-src` allowlists (GTM, GA, Vimeo, Google Maps, HoneyBook) and re-run the journeys | Open |
| 16 | Imagery | 10 of 12 images are labeled renderings | Replace with real photos after the first events; `npm run images` | Open |
| 17 | Cosmetic | 11 px eyebrows at 320 px; the `/our-space` sub-nav scrolls sideways with no visible scrollbar hint | Polish | Open |
| 18 | QA tooling | `qa/journey.mjs` still tested the pre-HoneyBook form and crashed on the chat's hidden submit button | Rewritten to check that the HoneyBook form loads, its iframe title, and the blocked-HoneyBook fallback. It never submits, so it never creates a real lead. | **Fixed ✔︎** |
| 19 | Tests | Two chat browser tests failed intermittently: a cancelled CSS animation rejects `animation.finished` | Tolerate cancelled animations in the waits | **Fixed ✔︎**. 36/36 on 3 consecutive runs |

**Branch preview, real Cloudflare** (https://chatbot.mill17-website-rebuild-emh.pages.dev, commit `129b8d4`, preview build):
- `X-Robots-Tag: noindex` on every path of the branch host. This confirms on real Cloudflare that the `*.pages.dev` header rule keeps preview hosts out of search.
- crawl clean (`qa/reports/crawl-chatbot-preview-2026-12-13.json`)
- journeys pass in Chromium and WebKit: menu, tour bar, landscape, lightbox, HoneyBook form plus its blocked fallback, availability (`journey-chatbot-preview-2026-12-13.txt`)
- axe: only the uncommitted `frame-title` item (`browser-chatbot-preview-2026-12-13.txt`)
- live `/api/chat` answers from Workers AI (`X-Chat-Source: ai`). The hotels answer is correct; the price answer failed (#4a).

Checked and fine:
- **Crawl** (`qa/reports/crawl-production-2026-12-13.json`; production build in the Pages emulator, canonical origin www):
  - 14 sitemap URLs, all 200 and indexable, canonical on www
  - unique titles and descriptions, one H1 each
  - no orphans, broken links or broken anchors; JSON-LD parses
  - real 404; `.html` and trailing-slash URLs 308 in one hop
  - `robots.txt` names the right sitemap per host
- **Live preview** (`crawl-preview-live-2026-12-13.json`): every page `noindex` (meta and `X-Robots-Tag`), as it should be.
- **Raw HTML vs hydrated:** every page's copy, links and metadata are in the server HTML. The chat panel and calendar grid are the only script-built UI; the same rates are in a static table.
- **Old URLs:** the 9 Wix URLs are mapped in `public/_redirects` (unchanged since Dec 10; `npm run check:redirects` verifies them on a live host).
- **Security and secrets:**
  - no secrets in the repo, no mixed content
  - HoneyBook, Vimeo and Maps all load under the current `_headers`
  - `/api/chat` rejects other origins (403), non-JSON (415), oversized bodies (413) and GET (404)
  - the chat renders model text as text, never HTML (test)
- **AI discovery and GEO:**
  - `llms.txt`, the FAQ, structured data and the chat knowledge are all generated from `src/data/site.ts`, so prices and policies can't drift apart
  - answers cover what couples ask first: cost, catering, bar, rain plan, end time, deposit, hotels, accessibility
- **N/A:** e-commerce and checkout, client-side routing.

---

## Before / after

**Test conditions:**
- production build (`PUBLIC_POC=false`) served by `wrangler pages dev`, which applies `_headers`/`_redirects` and runs `/api/chat`
- Lighthouse 12 mobile profile (Moto G Power, simulated slow 4G, 4× CPU)
- median of 3 runs; lab data only

**No field data exists:** the site has no traffic yet. Check CrUX or PageSpeed Insights about 28 days after launch.

**Important:** this machine's lab numbers drifted about 0.5–0.7 s from December 10, so those figures aren't comparable. To judge the chat fairly, I measured the last commit (no chat) and today's working tree back to back.

| Route | LCP no chat → with chat (s) | FCP (s) | CLS | Transfer (KB) | Perf | A11y / SEO | LCP element |
|---|---|---|---|---|---|---|---|
| `/` | 2.80 → 2.64 | 1.69 → 1.67 | 0.024 | 487 → 493 | 95 → 96 | 100 / 100 | hero photo |
| `/pricing` | 1.36 → 1.44 | 1.22 → 1.22 | 0 | 218 → 223 | 100 → 100 | 100 / 100 | intro text |
| `/gallery` | 2.72 → 2.86 | 0.92 → 0.91 | 0 | 622 → 651 | 96 → 95 | 100 / 100 | first tile |
| `/our-space` | 2.57 → 2.64 | 1.53 → 1.59 | 0.029 | 806 → 812 | 97 → 96 | 100 / 100 | hero rendering |
| `/contact` | 1.82 → 2.05 | 1.52 → 1.67 | 0 | 1,371 → 1,400 | 99 → 98 | 100 / 100 | intro text |
| `/journal/wedding-venue-cost-kalamazoo` | 2.42 → 2.49 | 1.67 → 1.68 | 0 | 242 → 247 | 97 → 97 | 100 / 100 | H1 |

The chat costs about 5–29 KB and **no measurable paint time**: differences are within run-to-run spread (the home page alone ranged 1.96–3.10 s). Total blocking time is 0 ms on every route.

| axe-core (serious/critical) | Dec 13 before fixes | After |
|---|---|---|
| 14 routes × 5 widths (320–1440) | 1 rule: `frame-title` on `/contact` (390, 1440) | **0** (`qa/reports/browser-after-2026-12-13.txt`) |

**Performance budgets** (re-measure with `qa/lh.mjs` after design or content changes):

| Budget | Limit | Now |
|---|---|---|
| Mobile LCP (lab), largest templates | ≤ 2.5 s | 1.4–2.9 s. **Over:** home, gallery, our-space (P2 #11) |
| CLS | ≤ 0.05 | ≤ 0.029 |
| Transfer, home / gallery / other first-party | ≤ 600 / 800 / 400 KB | 493 / 651 / 223–812 KB (`/our-space` over; `/contact` is mostly HoneyBook) |
| Site JavaScript (first party) | ≤ 30 KB | about 6 KB (chat 5.2 KB, tracking 0.6 KB) + small inline |
| Any single delivered image | ≤ 250 KB | largest variant 213 KB |

**Evidence** (paths relative to the repo):
- `qa/reports/crawl-production-2026-12-13.json`, `crawl-production-after-2026-12-13.json`, `crawl-preview-live-2026-12-13.json`
- `qa/reports/browser-baseline-1213.txt` (before), `browser-after-2026-12-13.txt` (after): axe, overflow, console, failed requests, tap targets
- `qa/reports/journey-2026-12-13.txt`: Chromium and WebKit journeys
- `qa/reports/lighthouse-2026-12-13-ab.json`: the A/B medians; HTML reports in `qa/reports/lh-ab-head/` and `lh-ab-chat/` (gitignored, local only)
- screenshots at 390 and 1440 px for 5 templates: `qa/shots/baseline-1213/` and `qa/shots/after-1213/` (gitignored, local only)

**Coverage:**
- **Chromium** (headless Chrome): 14 routes at 320, 375, 390, 768 and 1440 px.
- **WebKit** (Playwright): 320 and 390 px, plus 740×360 landscape.
- **Emulation only:** no real-device testing.
- **Screen readers:** NVDA and VoiceOver were not run. Names, roles, modality and focus were checked via the DOM and keyboard runs.
- **Workers AI:** tested locally with a stub; the FAQ fallback was tested for real through the emulator. On the deployed preview I made only 2 live AI calls, to spare the free daily allowance.
- **No lint or type-check tooling** exists in the repo, so none was run. Build, 36 tests (×3), `check:launch`, crawl, axe, Lighthouse, journeys and analytics checks were run.

---

## Measurement plan

The business goal is a couple **booking a tour** or **sending an inquiry**. Events are pushed to `dataLayer` (`src/scripts/track.ts`, `Chat.astro`) and leave the browser only through GTM. GTM loads only on `www.mill17events.com`, or with `?gtm_debug` from Tag Assistant, so preview, localhost and QA traffic never reach reporting.

**Verified today**, with Google mocked (`qa/analytics.mjs`):
- 0 GTM requests on localhost; exactly 1 `gtm.js` with `?gtm_debug`, after the consent defaults
- 1 event per click
- `generate_lead` once on `/contact/thanks` and not again on reload

**PII:** events carry no PII and never the chat question text (test asserts it).

| Event | Trigger | Parameters | Key event? |
|---|---|---|---|
| `page_view` | GA4 Google tag on All Pages (one per load; no client-side routing) | defaults | No |
| `tour_click` | Click on a `[data-track="tour_click"]` link to the HoneyBook scheduler (header, tour bar, main, footer, chat). A **hand-off, not a booked tour.** | `link_location`, `page_path`, `link_text` | **Yes** |
| `phone_click` | Click on a `tel:` link | `link_location`, `page_path` | **Yes** |
| `generate_lead` | `/contact/thanks` loaded (HoneyBook's after-submit redirect), once per tab. The best on-site lead signal; still reconcile with HoneyBook's inbox. | `form_name` | **Yes** |
| `email_click`, `directions_click`, `rsvp_click` | `mailto:`, Get directions, RSVP links | `link_location`, `page_path` | No |
| `chat_open`, `chat_question`, `chat_link` | First chat open per tab, each question, each link clicked in a reply | `page_path`, `question_source` (typed/suggestion); **never the question text** | No |

**GA4 receipt (needs your container and property):**
1. In GTM, add a GA4 Google tag on All Pages, plus GA4 event tags with trigger Custom Event = each event name above, passing the parameters. Click **Preview** and enter `https://www.mill17events.com`.
2. In Tag Assistant, load `/`. Expect one `gtm.js` and one GA4 config. Click **Book a Tour**: expect one `tour_click` with `link_location=header`. At phone width, tap **Call**: expect one `phone_click` with `link_location=tour_bar`.
3. In GA4 → Admin → DebugView, the same events appear within about a minute, under the measurement ID you expect.
4. Send one inquiry marked **TEST** through `/contact`. Expect it in HoneyBook, and one `generate_lead` in DebugView. Delete the test lead. Add your IPs under Data streams → Define internal traffic, and set the filter to Active.
5. Mark `tour_click`, `phone_click` and `generate_lead` as key events.

**Consent (as built):**
- analytics storage granted, ads storage denied, no banner
- a policy choice for you (see Decisions)

---

## Launch-day checklist

**Before cutover**

1. **Commit and gate.** Approve and merge the `chatbot` commit plus today's fixes to `main`. In the repo, run `npm ci`, then `npm run build`, `npm test` and `npm run check:launch`. Expect 36/36 and **No blockers**. Stop if not.
2. **Production variables.** Cloudflare → Workers & Pages → mill17-website-rebuild → Settings → Variables (Production):
   - set `PUBLIC_POC=false` and `PUBLIC_GTM_ID`
   - optionally set `PUBLIC_RSVP_URL` (only before Dec 20)
   - confirm the `AI` binding (or `CHAT_AI=off` to launch the chat in FAQ-only mode)

   Redeploy. **Expect:** a green build. `curl -I https://mill17-website-rebuild-emh.pages.dev/pricing` shows `X-Robots-Tag: noindex`, and the HTML has no `noindex` meta.
3. **Rollback prep.** Screenshot the current Wix DNS records and note the last good Pages deployment. **Rollback** = Pages → Deployments → previous → Rollback (bad deploy), or restore the Wix DNS (bad launch).

**Cutover**

4. **Custom domains.** Pages → Custom domains: add `www.mill17events.com` and `mill17events.com`. Add a zone Redirect Rule: apex → `https://www.mill17events.com/$1` (301). **Expect:** both **Active**, SSL issued.
5. **Preview redirect.** Uncomment the last line of `public/_redirects`, commit and deploy. **Expect:** `https://mill17-website-rebuild-emh.pages.dev/pricing` returns 301 to `https://www.mill17events.com/pricing`.
6. **HoneyBook redirect.** In HoneyBook, set the contact form's redirect to `https://www.mill17events.com/contact/thanks`.

**Verify production.** Roll back if any of steps 7–10 fails and can't be fixed within the hour.

7. **Redirects and status codes.** Run `npm run check:redirects -- https://www.mill17events.com`. **Expect:**
   - "All redirects check out"
   - `http://` and the apex 301 to `https://www.`
   - `/nope` returns 404
8. **Indexability.** Run `curl -sI https://www.mill17events.com/pricing` and view-source on `/`, `/pricing` and `/faq`. **Expect:**
   - 200, with no `X-Robots-Tag` and no `noindex` meta
   - canonical = the www URL
   - `/robots.txt` points at `https://www.mill17events.com/sitemap-index.xml`
   - `/sitemap-0.xml` lists 14 www URLs
   - then run `node qa/crawl.mjs https://www.mill17events.com qa/reports/crawl-live.json https://www.mill17events.com`, which should report no problems
9. **Primary journey, on a real iPhone and a real Android:**
   - `/` → **Schedule a Tour**: the HoneyBook scheduler opens
   - **Call**: the dialer opens
   - `/contact`: send one **TEST** inquiry. You land on `/contact/thanks`, **and** the lead appears in HoneyBook.
   - `/availability`: pick a date and its rate shows
   - Open the chat, tap "How much does a wedding cost?": a correct answer with a `/pricing` link. The response header `X-Chat-Source` should be `ai`.

   **If the inquiry doesn't arrive in HoneyBook, roll back.** It is the business.
10. **Tags.** Run GA4 steps 2–4 above in Tag Assistant and DebugView, and publish the GTM container only after they pass. **Expect:** one `page_view` per load and one event per click.

**After it's live**

11. **Search Console and Bing.**
    - verify the domain property (DNS TXT)
    - submit the sitemap
    - URL Inspection on `/`, `/pricing` and `/availability`: "URL is available to Google"
    - import into Bing Webmaster Tools
12. **Structured data and previews.**
    - Rich Results Test and the Schema.org validator on `/`, `/faq` and the cost guide: no errors
    - `FAQPage` will validate but won't show as a rich result: Google limits FAQ results to government and health sites
    - paste a URL into iMessage or Slack to check the preview card
13. **Dec 20, after 6 PM: redeploy** (Pages → Deployments → Retry). **Expect:** `/bridal-open-house` says "Thank you for coming", and the home banner and Event schema are gone.
14. **Monitoring: day 1, day 7, day 28.**
    - **Search Console:** indexed pages heading to 14, no "Duplicate, Google chose different canonical", old-URL 404s
    - **GA4:** `tour_click`, `phone_click` and `generate_lead` against HoneyBook's real inquiries and tours
    - **Cloudflare:** Pages Functions errors and 5xx; Workers AI usage against the 10k neurons/day free allowance (over it, the chat answers from the FAQ)
    - **Day 28:** CrUX or PageSpeed Insights field data; target LCP ≤ 2.5 s, INP ≤ 200 ms, CLS ≤ 0.1 at the 75th percentile

**Roll back immediately if:**
- the inquiry or tour hand-off fails
- production shows `noindex` or a `[fill in]`
- 5xx errors appear

DNS back to Wix is the full rollback; Pages "Rollback" covers a bad deploy.

---

## Decisions and access I need from you

1. **Approve the `chatbot` commit and merge**, then redeploy the preview so I can re-run the QA suite against the real host.
2. **Privacy policy:** text from the venue, or approval of a draft. It should mention HoneyBook, GA4 (if used) and the chat (questions are processed by Cloudflare Workers AI and not stored).
3. **Chat on day one?**
   - Options: Workers AI on, as configured now; FAQ-only (`CHAT_AI=off`); or the chat off until after launch.
   - Also confirm the Cloudflare plan: on Workers Free, an exhausted allowance falls back to the FAQ instead of billing.
4. **Analytics and consent:**
   - GTM container and GA4 property, or their IDs
   - confirm "analytics on, ads off, no banner" (common for US-only venues), or ask for a consent banner
5. **Launch date relative to Dec 20.** Launching before means a redeploy on the 20th, plus `PUBLIC_RSVP_URL` if RSVPs shouldn't go by email.
6. **AI crawler policy.**
   - `robots.txt` allows all crawlers, including training crawlers (`GPTBot`, `Google-Extended`, `Applebot-Extended`, `ClaudeBot`).
   - Allowing AI *search* crawlers helps the venue get cited; allowing *training* is a separate choice with no ranking benefit.
   - Tell me if you want training crawlers blocked.
   - `llms.txt` is accurate, but it isn't a ranking signal.
7. **Cloudflare and DNS access** on launch day.
8. **Off-site profiles:** Google Business Profile, The Knot, WeddingWire, Pinterest URLs and the map pin.

**Not done, by design:**
- nothing was committed, pushed or deployed from this session
- no DNS, Cloudflare, HoneyBook or GTM settings changed
- no live form submissions
- no off-site profiles edited

A parallel session owns the chat files and the `chatbot` branch. Its fixes to chat files were coordinated with it.
