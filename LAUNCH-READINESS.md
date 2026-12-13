# Mill 17 launch readiness

**Date:** December 13, 2026 · **Build:** `main` at `85a12c3` (pushed): the chat assistant (merged in `8153ae4`), the open house pop-up and HubSpot RSVP (`70a4d63`), the privacy policy (`aa8aec1`), pop-up-on-home-only plus a cookie consent banner (`15d80ea`), a compact phone banner (`ec746e3`) and the decided consent stance (`708c310`, visible time only in `85a12c3`), all by a parallel session, plus this session's launch-QA fixes (`f07829f`) · **Scope:** the www.mill17events.com rebuild, an Astro static site on Cloudflare Pages with one Pages Function (`/api/chat`)

This replaces the December 10 report. Since then:
- the 44 `[fill in]` placeholders were answered
- the contact form moved to HoneyBook
- a chat assistant was added
- the open house got a pop-up invitation and a HubSpot RSVP form
- a privacy policy was published

## Verdict: CONDITIONAL GO

The site is ready on engineering: content, search, accessibility and the primary journey. Nothing on www.mill17events.com has been verified yet: it still serves the old site, and DNS has not moved. Launch once these five conditions hold:

1. **Settle the giveaway wording.**
   - The $500 giveaway still says "terms and conditions apply" with no terms on the site (#4c).
   - The pop-up and the cookie banner are fixed: the pop-up appears on the home page only, at the start of a visit, and the banner is compact on phones.
2. **Have the venue approve the privacy policy.** `/privacy` is published and linked from every footer. It covers HoneyBook, HubSpot and reCAPTCHA, GA4 and the Cloudflare chat. The wording is new, though, and someone at Mill 17 should confirm it's accurate. I didn't review it as legal advice.
3. **Redeploy after the open house.** The open house ends Sunday, Dec 20 at 6 PM. The home banner, `/bridal-open-house`, its Event markup, `llms.txt` and the chat's knowledge all switch to "past event" only at build time. Redeploy that evening, or launch after Dec 20.
4. **Pass the production checklist below.** It covers indexability, redirects, the HoneyBook form landing a lead, and tags arriving in GA4.
5. **Decide on the chat at launch.** (Merged to `main`, 44/44 tests, `check:launch` no blockers.) It's built, tested and safe to ship. The Workers AI binding is set for Production and Preview. On Workers Free, if the daily allowance runs out it answers from the FAQ instead of billing. Confirm you want it live on day one (see Decisions).

The few things that matter most:
- **The chat's no-AI fallback gave wrong answers to the questions it suggests.** "Where can our guests stay?" returned the guest-capacity answer, and "Is there a deposit?" returned nothing. **Fixed** and covered by a regression test.
- **On phones the full-screen chat let keyboard and screen-reader users wander into the hidden page behind it.** Its own hidden launcher also stayed focusable. **Fixed**: it is modal on phones and non-modal on desktop, with tests.
- **The cookie banner and pop-up are fixed.** On a first visit the banner is 118 px tall on phones, the pop-up shows only on the home page, and neither slows the page. The open items are the giveaway rules (#4c) and one test RSVP (#4e).
- **Privacy policy:** published (`/privacy`); venue to confirm the wording.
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
| 3 | `/contact` HoneyBook embed | HoneyBook injects its form iframe with no `title`; axe "frame-title" (serious) at 390 and 1440 px | Page script names the iframe "Mill 17 inquiry form" as soon as it appears | Done (`f07829f`) | **Fixed ✔︎**. Locally axe 0 (`browser-after-2026-12-13.txt`). On the deployed `chatbot` preview the iframe title reads "Mill 17 inquiry form" in Chromium and WebKit. |
| 4 | Release | The chat work was on `chatbot` only. (`129b8d4` has a wrong commit message, a copy of the previous one, recorded in the follow-up rather than rewriting pushed history.) | Merged to `main` (`8153ae4`) and pushed | Done | **Fixed ✔︎**. On `main` (`aa8aec1`): clean `npm ci`, build, 44/44 tests twice, `check:launch` no blockers; crawl, journeys and axe on the production build (`qa/reports/*-main-2026-12-13.*`) |
| 4a | Chat, live AI answers | On the deployed preview, Workers AI answered "How much does a Saturday wedding in June cost?" with "I don't have that detail". The real answer is $10,500, and price is couples' first question. | Chat session: month-by-month rates in the knowledge, a rule to give exact figures, model `@cf/google/gemma-4-26b-a4b-it` with thinking off (it returned empty or cut-off replies with thinking on), and a test for every month. The larger model uses more of the free daily allowance per reply. | Done (`835b644`, `6f15e0a`) | **Fixed ✔︎** on the preview. The chat session reports June Saturday $10,500, March Friday $8,500 and cheapest $8,000 (off-season Sunday), the rain plan, no outside wine, no date confirmation, and Spanish. My own check with a new wording, "What would a Friday in October cost us?", got "$9,500 … prime season" (correct). |
| 5 | Site-wide | No privacy policy page. Needed for GA4's terms, the HoneyBook form (personal data), HubSpot RSVPs and the chat (questions go to Cloudflare Workers AI; the function stores nothing) | `/privacy` added (parallel session, `aa8aec1`), linked from every footer and in the sitemap | Done; venue to confirm the wording | **Fixed ✔︎** technically: 200, indexable, axe clean, no overflow at 320 and 1440 px. **Content needs the venue's approval.** |
| 4b | Open house pop-up (`OpenHousePopup.astro`) | It opened 2.5 s into the first visit on every page, and its photo became the page's main content (LCP): `/pricing` mobile went from 176 ms to 2,876 ms | Now renders only on `/`, and only when the home page starts the visit (parallel session, `15d80ea`) | Done | **Fixed ✔︎**. Fresh-profile Lighthouse mobile, median of 3: `/` 2.35 s (LCP is the hero photo), `/pricing` 1.38 s (intro text); the pop-up is never the LCP element (`qa/reports/lh-main-15d80ea/`). Journeys in Chromium and WebKit: shown on `/`, focus inside, Escape closes, not again, none when the visit starts on `/pricing` (`journey-main-15d80ea.txt`). |
| 4c | `/bridal-open-house`, pop-up | The page and pop-up promote a $500 giveaway with "terms and conditions apply", but no terms exist on the site. The old Wix `/official-rules` covers a different giveaway (the 2027 venue rental, entries closed Sept 30) and is redirected to `/pricing`. | Supply rules for the $500 prize and link them, or remove the line and any implied drawing | You / Mill 17 | **Blocked ✖** (needs you) |
| 4d | Pop-up on `/contact` and `/availability` | It interrupted couples mid-inquiry or picking a date | Home page only (`15d80ea`) | Done | **Fixed ✔︎**. No pop-up markup off `/` |
| 4e | HubSpot RSVP tracking (`/bridal-open-house`) | (a) The message origin check was unanchored, so another site could fake a lead. (b) RSVP counting listens for HubSpot's legacy `hsFormCallback` message, which the newer `hs-form-frame` embed may not send, so RSVPs may never be counted. RSVPs share `generate_lead` with inquiries (`form_name` tells them apart). | (a) Anchored (`15d80ea`). (b) Verify with one test RSVP you approve; consider a separate `open_house_rsvp` event. | Parallel session; you approve the test | (a) **Fixed ✔︎**. (b) **Open**, unverified |
| 4f | Cookie banner on phones (`Consent.astro`) | It was 207–231 px tall on phones. With the sticky header and tour bar, fixed UI covered 79% of a 320×568 screen (48% at 390×844), and the banner sat over the chat launcher. | One line with inline buttons at ≤640 px; the chat launcher is hidden until the visitor chooses (parallel session, `ec746e3`) | Done | **Fixed ✔︎**. Chromium and WebKit: banner 118 px, buttons 40 px; fixed UI 59% at 320×568 (mostly the header and tour bar), 47% at 375×667, 37% at 390×844; no launcher overlap; launcher back after a choice; no horizontal scroll at any width |
| 4g | Cookie banner focus | After Accept or Decline, keyboard focus stayed on the now-hidden button | Focus returns to the "Cookie settings" link when reopened from it, otherwise to `#main` (`ec746e3`) | Done | **Fixed ✔︎**. Chromium and WebKit, 5 widths: first choice → `main`; reopen then Decline → "Cookie settings" link |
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
- axe at `129b8d4`: only the `frame-title` item (`browser-chatbot-preview-2026-12-13.txt`). Fixed in `f07829f` and confirmed on the preview.
- live `/api/chat` answers from Workers AI (`X-Chat-Source: ai`). At `129b8d4` the hotels answer was correct but the price answer failed; at `6f15e0a` the price answer is correct (#4a).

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
- **Workers AI:** tested locally with a stub; the FAQ fallback was tested for real through the emulator. On the deployed preview I made only 3 live AI calls, to spare the free daily allowance.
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
| `email_click`, `directions_click`, `rsvp_click` | `mailto:`, Get directions, RSVP email fallback links | `link_location`, `page_path` | No |
| `generate_lead` (`form_name=open_house_rsvp`) | HubSpot RSVP submitted on `/bridal-open-house` (until Dec 20). **Unverified** (#4e). It shares the key event with inquiries. | `form_name` | Shares `generate_lead` |
| `popup_view`, `popup_click` | Open house pop-up shown (home page, start of a visit) and its "Learn more & RSVP" clicked | `popup_name`, `page_path` | No |
| `consent_choice` | Accept or Decline in the cookie banner, or 20 s undecided | `consent` (granted/denied), `method` (click/timeout) | No |
| `chat_open`, `chat_question`, `chat_link` | First chat open per tab, each question, each link clicked in a reply | `page_path`, `question_source` (typed/suggestion); **never the question text** | No |

**GA4 receipt (needs your container and property):**
1. In GTM, add a GA4 Google tag on All Pages, plus GA4 event tags with trigger Custom Event = each event name above, passing the parameters. Click **Preview** and enter `https://www.mill17events.com`.
2. In Tag Assistant, load `/`. Expect one `gtm.js` and one GA4 config. Click **Book a Tour**: expect one `tour_click` with `link_location=header`. At phone width, tap **Call**: expect one `phone_click` with `link_location=tour_bar`.
3. In GA4 → Admin → DebugView, the same events appear within about a minute, under the measurement ID you expect.
4. Send one inquiry marked **TEST** through `/contact`. Expect it in HoneyBook, and one `generate_lead` in DebugView. Delete the test lead. Add your IPs under Data streams → Define internal traffic, and set the filter to Active.
5. Mark `tour_click`, `phone_click` and `generate_lead` as key events.

**Consent: decided by you (built in `708c310`):** notice with opt-out, analytics turning on after 20 seconds.
- A cookie banner shows on every page until the visitor chooses. Its wording says analytics cookies "turn on unless you decline", and the privacy policy says the same.
- Analytics storage is **denied** until a choice. Accept, or 20 seconds undecided with the page on screen (counted across pages; time in a background tab doesn't count), records `granted`. Advertising storage is always denied.
- Decline and the footer's "Cookie settings" link turn analytics off at any time. Reopening the banner from that link never auto-accepts.
- The 20-second timer waits while focus or the pointer is in the banner.
- Verified with Google mocked (`qa/analytics.mjs`): first visit `default: denied`; Accept → `update: granted` plus one `consent_choice`; next page `default: granted`.
- Verified in Chromium on the production build (one-off scripts, Dec 13):
  - 11 s on `/faq`, then `/pricing`: not accepted at 15 s; `granted` at 20 s, with `consent_choice` `method=timeout`, and focus not moved
  - focus on Decline for 27 s: still undecided
  - Decline at 5 s: stays `denied`
  - reopened from Cookie settings and left 25 s: no change

**Things to know about this choice (not blockers):**
- Treating silence as agreement is an opt-out model. It's not consent under GDPR or the EU/UK cookie rules, so it suits a US-focused venue. If you start marketing to EU or UK visitors, revisit it. This isn't legal advice; your own counsel should confirm it.
- **Background tabs: fixed ✔︎ (`85a12c3`).** Before the fix, a tab the visitor hadn't looked at could auto-accept. Now only time on screen counts. Checked in Chromium, with tab visibility emulated by a script (a background tab wasn't actually tested):
  - 10 s visible, then 15 s hidden: still undecided; `granted` about 10 s after becoming visible again
  - hidden from load for 30 s: undecided
  - 11 s on `/faq`, then `/pricing`: `granted` at 20 s total

**Effect on reporting:**
- GA4 sees almost everyone who stays 20 seconds or clicks Accept. It misses visitors who decline or leave sooner.
- `consent_choice` with `method` (`click` or `timeout`) shows how many chose explicitly.
- Compare lead counts with HoneyBook, not GA4 alone.

---

## Launch-day checklist

**Before cutover**

1. **Commit and gate.** Approve and merge the `chatbot` commit plus today's fixes to `main`. In the repo, run `npm ci`, then `npm run build`, `npm test` and `npm run check:launch`. Expect 36/36 and **No blockers**. Stop if not.
2. **Production variables.** Cloudflare → Workers & Pages → mill17-website-rebuild → Settings → Variables (Production):
   - set `PUBLIC_POC=false` and `PUBLIC_GTM_ID`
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
   - In a private window, the cookie banner shows. Decline hides it, and it stays hidden on the next page. In a second private window, leave the banner alone for 20 seconds: it closes, and DebugView shows `consent_choice` with `method=timeout`.
   - **Before Dec 20 only:** in a private window opened on `/`, wait for the open house pop-up, close it, and reload: it shouldn't return. On `/bridal-open-house`, submit one RSVP marked **TEST**. It should arrive in HubSpot, with one `generate_lead` (`form_name=open_house_rsvp`) in DebugView. Then delete the test contact.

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
2. **Privacy policy:** `/privacy` is live on `main`. Have the venue confirm it's accurate, particularly what HoneyBook, HubSpot, GA4 and the chat collect.
3. **Chat on day one?**
   - Options: Workers AI on, as configured now; FAQ-only (`CHAT_AI=off`); or the chat off until after launch.
   - Also confirm the Cloudflare plan: on Workers Free, an exhausted allowance falls back to the FAQ instead of billing.
4. **Analytics and consent:**
   - GTM container and GA4 property, or their IDs
   - consent stance: **decided**. A notice banner with opt-out; analytics turns on after 20 s undecided (see the measurement plan). Revisit it if you start marketing to EU or UK visitors
5. **Launch date relative to Dec 20.** Launching before means:
   - verifying the HubSpot RSVP (#4e)
   - a redeploy after 6 PM on the 20th

   Launching after avoids both.
5a. **$500 giveaway rules.** Send the official rules for the open house prize, or approve removing "terms and conditions apply". The old Wix rules cover the 2027 venue-rental giveaway, not this prize.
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
