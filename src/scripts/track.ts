// Analytics events, pushed to the GTM dataLayer. Measurement plan: LAUNCH-READINESS.md, section 7.
//
// Nothing here sends data by itself: events only leave the browser if Google Tag Manager is loaded
// (PUBLIC_GTM_ID set AND the page is on the production host; see Base.astro).
// Never pass personal data (names, emails, phone numbers, free text) as parameters.

type Params = Record<string, string | number | undefined>;
declare global { interface Window { dataLayer?: unknown[] } }

export function track(event: string, params: Params = {}) {
  (window.dataLayer = window.dataLayer || []).push({ event, ...params });
}

// One delegated listener for the site's handoff clicks.
//  - tour_click:      [data-track="tour_click"] links to the HoneyBook tour scheduler (key event)
//  - phone_click:     tel: links (key event)
//  - email_click:     mailto: links
//  - directions_click / other [data-track] values
// link_location says where on the page it was (header, tour_bar, footer, main) without any PII.
export function initClickTracking() {
  document.addEventListener('click', e => {
    const a = (e.target as Element | null)?.closest?.('a[href]') as HTMLAnchorElement | null;
    if (!a) return;
    const where = a.closest('[data-header]') ? 'header' : a.closest('.tour-bar') ? 'tour_bar' : a.closest('footer') ? 'footer' : a.closest('.notice') ? 'notice' : 'main';
    const href = a.getAttribute('href') || '';
    const name = a.dataset.track || (href.startsWith('tel:') ? 'phone_click' : href.startsWith('mailto:') ? 'email_click' : '');
    if (!name) return;
    track(name, { link_location: where, page_path: location.pathname, link_text: (a.textContent || '').trim().slice(0, 40) });
  }, { capture: true });
}
