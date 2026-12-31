// The post-event page only ever appears at /bridal-open-house (see bridal-open-house.js), so its own
// address sends visitors there.
export const onRequest = ({ request }) =>
  new Response(null, { status: 302, headers: { Location: new URL('/bridal-open-house', request.url).href } });
