// Generates responsive WebP variants of every photo in public/images/ into public/images/v/.
// Figure.astro serves them with srcset/sizes; the original JPEG stays as the fallback and as the
// stable URL used in structured data and link previews.
//
//   npm run images      (re-run whenever a photo in public/images/ is added or replaced)
//
// Variants are committed, so the Cloudflare build doesn't depend on image tooling.
import sharp from 'sharp';
import { readdirSync, mkdirSync, statSync, existsSync } from 'node:fs';
import { join, parse } from 'node:path';

export const WIDTHS = [480, 800, 1200];
const src = new URL('../public/images/', import.meta.url).pathname.replace(/^\/(\w:)/, '$1');
const out = join(src, 'v');
mkdirSync(out, { recursive: true });

let made = 0;
for (const file of readdirSync(src).filter(f => /\.jpe?g$/i.test(f))) {
  const input = join(src, file);
  const { width } = await sharp(input).metadata();
  // Skip a full-size copy when it is barely larger than the biggest standard width.
  const widths = [...WIDTHS.filter(w => w < width), ...(width - WIDTHS.at(-1) > 150 || width < WIDTHS.at(-1) ? [width] : [])];
  // WebP only: AVIF saved under 10% on these already-compressed JPEGs, not worth doubling the files.
  for (const w of widths) for (const [fmt, opts] of [['webp', { quality: 72, effort: 6 }]]) {
    const dest = join(out, `${parse(file).name}-${w}.${fmt}`);
    if (existsSync(dest) && statSync(dest).mtimeMs > statSync(input).mtimeMs) continue;
    await sharp(input).resize({ width: w, withoutEnlargement: true })[fmt](opts).toFile(dest);
    made++;
  }
}
console.log(`images: ${made} variant(s) written to public/images/v/`);
