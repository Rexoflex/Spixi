/* fixb7 d-scan renders (NOT a pin, NOT in smoke; by hand): the BUILT scan shell in Chromium, light and dark, 412 × 915 CSS px, device scale 1.
 *   PLAYWRIGHT_MODULE=/opt/npm-tools/node_modules/playwright/index.mjs node scripts/pins-fixb7/d-scan-render.mjs [--out <dir>]
 * The host's "allowed before" key is set and the QR library is a fake whose start() never answers (an init script, before any shell script):
 *   starting-<theme>.png  the neutral start (~400 ms after load: the dark camera bed and the top bar, no card, no frame, no hint, no torch)
 *   fallback-<theme>.png  after the time-out (real clock, ~2.6 s): the "Scan a QR code" card with the Allow camera button (in flight)
 * LIMITS: Chromium desktop engine, not the Android / iOS WebView; the camera is a fake; the carriers (insets, theme) are set by hand. */
import { join, dirname, resolve } from 'node:path';
import { mkdirSync } from 'node:fs';
import { fileURLToPath, pathToFileURL } from 'node:url';

const repo = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..');
const arg = (n, d) => { const i = process.argv.indexOf(n); return i > -1 && process.argv[i + 1] ? process.argv[i + 1] : d; };
const out = resolve(arg('--out', join(repo, 'docs/renders/fixb7-scan')));
mkdirSync(out, { recursive: true });
const PWM = process.env.PLAYWRIGHT_MODULE || 'playwright';
const pw = await import(PWM.startsWith('/') ? pathToFileURL(PWM).href : PWM);
const page0 = pathToFileURL(join(repo, 'Spixi/Resources/Raw/html/scan.html')).href;
const browser = await pw.chromium.launch({ args: ['--allow-file-access-from-files'] });
for (const theme of ['light', 'dark']) {
  const ctx = await browser.newContext({ viewport: { width: 412, height: 915 }, deviceScaleFactor: 1, isMobile: true, hasTouch: true, colorScheme: theme, locale: 'en-US' });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e.message)));
  await page.addInitScript((t) => {
    try { localStorage.setItem('spixi.scan.granted', '1'); localStorage.setItem('spixi.appearance', t === 'light' ? '1' : '2'); } catch (e) { /* none */ }
    const Fake = class {
      start() { return new Promise(() => {}); }
      stop() { return Promise.resolve(); }
      static getCameras() { return Promise.resolve([]); }
    };
    Object.defineProperty(window, 'Html5Qrcode', { configurable: true, get: () => Fake, set() {} });
  }, theme);
  await page.goto(page0, { waitUntil: 'load' });
  await page.waitForSelector('.c-scan', { timeout: 5000 });
  await page.waitForTimeout(300);
  const s1 = await page.evaluate(() => document.querySelector('.c-scan').dataset.state);
  await page.screenshot({ path: join(out, 'starting-' + theme + '.png') });
  await page.waitForTimeout(2300);
  const s2 = await page.evaluate(() => document.querySelector('.c-scan').dataset.state);
  await page.screenshot({ path: join(out, 'fallback-' + theme + '.png') });
  console.log(theme + ': ' + s1 + ' -> ' + s2 + (errors.length ? ' ERRORS ' + JSON.stringify(errors) : ''));
  await ctx.close();
}
await browser.close();
