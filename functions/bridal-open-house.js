// GET /bridal-open-house: the event page until the open house expires, then the post-event page at the
// same URL. The date is checked on every request, so the switch needs no deploy.
import { openHouseOver } from '../src/data/open-house.js';

export async function onRequest({ request, env, next }) {
  if (!openHouseOver()) return next();
  return env.ASSETS.fetch(new URL('/bridal-open-house-ended', request.url), { method: request.method });
}
