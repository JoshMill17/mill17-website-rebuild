// Generates the 1200x630 social share image and the favicon with headless Chrome.
// Usage: npm run og   (needs puppeteer-core; set CHROME_PATH if Chrome isn't in the default spot)
import puppeteer from 'puppeteer-core';
import { readFileSync, mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url));
const b64 = f => readFileSync(root + f).toString('base64');
const font = (pkg, file) => `url(data:font/woff2;base64,${b64(`node_modules/@fontsource/${pkg}/files/${file}`)})`;
const css = `
  @font-face { font-family: C; src: ${font('cormorant-garamond', 'cormorant-garamond-latin-500-normal.woff2')}; }
  @font-face { font-family: CI; src: ${font('cormorant-garamond', 'cormorant-garamond-latin-400-italic.woff2')}; }
  @font-face { font-family: J; src: ${font('jost', 'jost-latin-500-normal.woff2')}; }
  body { margin: 0; }`;
const photo = `data:image/jpeg;base64,${b64('public/images/mill17-exterior-riverfront-sunset.jpg')}`;
const logo = `data:image/png;base64,${b64('public/images/mill17-logo-light.png')}`;

const og = `<style>${css}
  .c { width: 1200px; height: 630px; position: relative; background: url(${photo}) center 60%/cover; color: #fff8ef; font-family: J; }
  .c::after { content: ''; position: absolute; inset: 0; background: linear-gradient(90deg, rgba(30,32,27,.9) 0%, rgba(30,32,27,.55) 55%, rgba(30,32,27,.1) 100%); }
  .t { position: absolute; z-index: 1; left: 72px; top: 70px; width: 680px; }
  img { height: 120px; }
  .e { font-size: 18px; letter-spacing: .22em; text-transform: uppercase; color: #c9a15a; margin: 36px 0 14px; }
  h1 { font-family: C; font-weight: 500; font-size: 66px; line-height: 1.05; margin: 0; }
  p { font-family: CI; font-size: 30px; color: #f1e1d0; margin: 18px 0 0; }
</style><div class="c"><div class="t"><img src="${logo}"><div class="e">Plainwell, Michigan</div>
<h1>Historic riverfront wedding venue</h1><p>Up to 320 guests · Now booking 2027 &amp; 2028</p></div></div>`;

const icon = `<style>${css} .i { width: 512px; height: 512px; background: #2f322a; display: flex; align-items: center; justify-content: center; color: #c9a15a; font-family: C; font-size: 300px; line-height: 1; border-radius: 0; }</style><div class="i">17</div>`;

const browser = await puppeteer.launch({ executablePath: process.env.CHROME_PATH || 'C:/Program Files/Google/Chrome/Application/chrome.exe' });
const page = await browser.newPage();
mkdirSync(root + 'public/og', { recursive: true });
await page.setViewport({ width: 1200, height: 630 });
await page.setContent(og, { waitUntil: 'load' }); await page.evaluate(() => document.fonts.ready);
await page.screenshot({ path: root + 'public/og/mill17-og.jpg', type: 'jpeg', quality: 86 });
await page.setViewport({ width: 512, height: 512 });
await page.setContent(icon, { waitUntil: 'load' }); await page.evaluate(() => document.fonts.ready);
await page.screenshot({ path: root + 'public/favicon.png', type: 'png' });
await page.setViewport({ width: 180, height: 180, deviceScaleFactor: 1 });
await page.setContent(icon.replace('512px; height: 512px', '180px; height: 180px').replace('300px', '106px'), { waitUntil: 'load' });
await page.evaluate(() => document.fonts.ready);
await page.screenshot({ path: root + 'public/apple-touch-icon.png', type: 'png' });
await browser.close();
console.log('Wrote public/og/mill17-og.jpg, public/favicon.png, public/apple-touch-icon.png');
