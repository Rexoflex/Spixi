/* revfix2 — Tab in the BUILT lock page in a REAL Chromium (by hand; NOT in the smoke). Real key events, 12 Tabs and 12 Shift+Tabs, desktop
 * and phone user agent: after each the focused element is inside `.c-lock` and visible. Then desktop: Enter down + three repeats send nothing,
 * the release sends (seen as the page's own latch: the field is disabled). --break = the copy of the page without the Tab handler: must be red.
 * PLAYWRIGHT_MODULE=/opt/npm-tools/node_modules/playwright/index.mjs node scripts/pins-revfix2/b-shell-render.mjs [--break] */
import { dirname, join, resolve } from 'node:path';
import { readFileSync, unlinkSync, writeFileSync } from 'node:fs';
import { fileURLToPath, pathToFileURL } from 'node:url';
const repo = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..'), dir = join(repo, 'Spixi/Resources/Raw/html');
const pw = await import(pathToFileURL(process.env.PLAYWRIGHT_MODULE || '/opt/npm-tools/node_modules/playwright/index.mjs').href);
const BREAK = process.argv.includes('--break');
const copy = join(dir, '.revfix2-lock.html'), bundle = join(dir, '.revfix2-bundle.js');
let html = readFileSync(join(dir, 'lock.html'), 'utf8').replaceAll('*SL{LockAuthPending}', '0').replaceAll('*SL{language-code}', 'en-us').replaceAll('*SL{SpixiThemeName}', 'dark').replace(/\*SL\{[^}]*\}/g, '0');
if (BREAK) {
  const js = readFileSync(join(dir, 'spixi.bundle.js'), 'utf8'), a = "document.addEventListener('keydown', onTab);";
  if (js.split(a).length !== 2 || !html.includes('spixi.bundle.js')) { console.error('--break found nothing to change'); process.exit(2); }
  writeFileSync(bundle, js.replace(a, '')); html = html.replaceAll('spixi.bundle.js', '.revfix2-bundle.js');
}
writeFileSync(copy, html);
process.on('exit', () => { for (const f of [copy, bundle]) try { unlinkSync(f); } catch (e) { /* not made */ } });
const UAS = { desktop: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/129.0 Safari/537.36', phone: 'Mozilla/5.0 (Linux; Android 14) AppleWebKit/537.36 Chrome/129.0 Mobile Safari/537.36' };
const browser = await pw.chromium.launch();
let red = 0;
const row = (good, text) => { console.log((good ? 'ok   ' : 'RED  ') + text); if (!good) red++; };
for (const [kind, userAgent] of Object.entries(UAS)) {
  const page = await browser.newPage({ userAgent, viewport: { width: 900, height: 800 } });
  const errs = []; page.on('pageerror', (e) => errs.push(e.message));
  await page.goto(pathToFileURL(copy).href);
  await page.waitForSelector('.c-lock input');
  await page.evaluate(() => window.setAppLock('True'));
  const at = () => page.evaluate(() => { const a = document.activeElement, l = document.querySelector('.c-lock'); const r = a.getBoundingClientRect(); return { inside: l.contains(a) && a !== l && r.width > 0 && r.height > 0, name: a.tagName + '.' + a.className.split(' ')[0] }; });
  const first = await at();
  row(kind === 'desktop' ? first.name.startsWith('INPUT') : !first.inside, kind + ': at boot the focus is ' + first.name);
  for (const k of ['Tab', 'Shift+Tab']) {
    const names = []; let inside = true;
    for (let i = 0; i < 12; i++) { await page.keyboard.press(k); const s = await at(); inside = inside && s.inside; names.push(s.name); }
    row(inside && new Set(names).size === 3, kind + ': 12 × ' + k + ' stay inside, stops: ' + [...new Set(names)].join(' → '));
  }
  if (kind === 'desktop') {
    const busy = () => page.evaluate(() => document.querySelector('.c-lock input').disabled);
    await page.focus('.c-lock input'); await page.keyboard.type('secret words');
    for (let i = 0; i < 4; i++) await page.keyboard.down('Enter');
    row(!(await busy()), 'desktop: Enter held down (3 repeats) has not sent');
    await page.keyboard.up('Enter');
    row(await busy(), 'desktop: the release sent');
    await page.waitForFunction(() => !document.querySelector('.c-lock input').disabled);
    row((await at()).name.startsWith('INPUT'), 'desktop: after a wrong password the field has the caret again');
  }
  row(errs.length === 0, kind + ': no page error ' + errs.join(' | '));
  await page.close();
}
await browser.close();
console.log(red ? 'RED ' + red : 'all green');
process.exit(red ? 1 : 0);
