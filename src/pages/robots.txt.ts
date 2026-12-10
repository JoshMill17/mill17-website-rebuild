// robots.txt, generated so the sitemap line always matches the current host.
// Search engines and AI assistants are welcome: being quotable is how couples find us.
// (While PUBLIC_POC is on, pages carry noindex so the preview can't compete with the live site.)
import type { APIRoute } from 'astro';

const bots = ['GPTBot', 'OAI-SearchBot', 'ChatGPT-User', 'ClaudeBot', 'Claude-SearchBot', 'PerplexityBot', 'Google-Extended', 'Applebot-Extended', 'Bingbot'];

export const GET: APIRoute = ({ site }) => new Response([
  '# Mill 17 Weddings & Events',
  'User-agent: *',
  'Allow: /',
  '',
  '# AI search and assistant crawlers (explicitly allowed)',
  ...bots.flatMap(b => [`User-agent: ${b}`, 'Allow: /']),
  '',
  `Sitemap: ${new URL('/sitemap-index.xml', site)}`,
  '',
].join('\n'), { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
