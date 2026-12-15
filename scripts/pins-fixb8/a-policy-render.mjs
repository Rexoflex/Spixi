/* fixb8 renders (NOT a pin, NOT in smoke; by hand): the Privacy Policy sheet of the BUILT settings shell in Chromium, light and dark.
 *   PLAYWRIGHT_MODULE=/opt/npm-tools/node_modules/playwright/index.mjs node scripts/pins-fixb8/a-policy-render.mjs [--out <dir>]
 * Real clicks: About → "Privacy Policy" (the card "Legal and support"). Phone = 412 × 915 (touch), desktop = 1280 × 860. Pictures:
 * s44-<size>-<theme>.png (§ 4.4, the paragraph "Turning it off" whole); in light only head-… (the top) and s11-… (§ 11 at the top). Prints the two new texts as the sheet shows them.
 * LIMITS: Chromium desktop engine, not the Android / iOS WebView or WebView2; no C# push (the hub shows no account data). */
import { join, dirname, resolve } from 'node:path';
import { mkdirSync } from 'node:fs';
import { fileURLToPath, pathToFileURL } from 'node:url';

const repo = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..');
const i = process.argv.indexOf('--out');
const out = resolve(i > -1 && process.argv[i + 1] ? process.argv[i + 1] : join(repo, 'docs/renders/fixb8-policy'));
mkdirSync(out, { recursive: true });
const PWM = process.env.PLAYWRIGHT_MODULE || 'playwright';
const pw = await import(PWM.startsWith('/') ? pathToFileURL(PWM).href : PWM);
const url = pathToFileURL(join(repo, 'Spixi/Resources/Raw/html/settings.html')).href;
const browser = await pw.chromium.launch({ args: ['--allow-file-access-from-files'], executablePath: process.env.CHROME || undefined });
const SIZES = { phone: { viewport: { width: 412, height: 915 }, isMobile: true, hasTouch: true, userAgent: 'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Mobile Safari/537.36' }, desktop: { viewport: { width: 1280, height: 860 } } };
for (const [size, o] of Object.entries(SIZES)) for (const theme of ['light', 'dark']) {
  const ctx = await browser.newContext({ ...o, deviceScaleFactor: 1, colorScheme: theme, locale: 'en-US' });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e.message)));
  await page.addInitScript((t) => { try { localStorage.setItem('spixi.appearance', t === 'light' ? '1' : '2'); } catch (e) { /* none */ } }, theme);
  await page.goto(url, { waitUntil: 'load' });
  await page.getByRole('button', { name: /^About/ }).first().click();
  await page.getByRole('button', { name: 'Privacy Policy' }).first().click();
  const body = page.locator('.c-launch__terms-body');
  await body.waitFor({ timeout: 5000 });
  await page.waitForTimeout(500);
  const shot = async (name) => { await page.waitForTimeout(150); await page.screenshot({ path: join(out, name + '-' + size + '-' + theme + '.png') }); };
  if (theme === 'light') await shot('head');
  for (const [name, start] of [['s44', 'Turning it off.'], ['s11', '11. Retention']]) {
    if (name === 's11' && theme === 'dark') continue;
    await body.locator(name === 's44' ? 'p' : 'h4').filter({ hasText: start }).first().evaluate((el, b) => el.scrollIntoView({ block: b }), name === 's44' ? 'center' : 'start');
    await shot(name);
  }
  const seen = await body.evaluate((b) => [...b.querySelectorAll('p, li')].map((p) => p.textContent).filter((t) => /^(Last updated|Turning it off|Push tokens at OneSignal)/.test(t)));
  console.log(size + ' ' + theme + ': ' + (errors.length ? 'ERRORS ' + JSON.stringify(errors) : 'no page error') + (theme === 'light' ? '\n  ' + seen.join('\n  ') : ''));
  await ctx.close();
}
await browser.close();
