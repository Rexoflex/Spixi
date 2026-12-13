/* fixb7 item 2 — the Chats filter chip edge fade, rendered on the BUILT home shell (Spixi/Resources/Raw/html/index.html) in Chromium.
 * BY HAND, not a pin, not in the smoke:  PLAYWRIGHT_MODULE=/opt/npm-tools/node_modules/playwright/index.mjs node scripts/pins-fixb7/b-chips-render.mjs [--out <dir>]  (default out: docs/renders/fixb7-chips)
 * Per locale (sl, de, ru) x width (phone 360 with `?mobile=1`; Mac list pane 440 with `?desktop=1`) x theme (light, dark): the shell is booted
 * the way the app does (C# pushes by executeUiCommand, base64 arguments), three chats and ONE pending request are pushed (the Requests chip
 * appears), the top of the page is saved as <locale>-<width>-<theme>.png. Plus one scrolled-to-the-middle picture (sl, 360, light + dark) and
 * the measurements printed per case: the row's scrollWidth / clientWidth, the fade classes, the computed mask, the row height with and without the
 * fade classes, and the keyboard walk (Tab through every chip: each focused chip lies inside the row, clear of a fade that is on).
 * Exit 1 when a measurement is off. LIMITS: Chromium desktop engine, not the Android / iOS / Windows WebView; the Mac pane is a 440 px viewport
 * of the desktop layout (the rail included), not the native split view. */
import { mkdirSync } from 'node:fs';
import { join, resolve, dirname } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
const here = dirname(fileURLToPath(import.meta.url));
const repo = resolve(here, '..', '..', '..');
const arg = (n, d) => { const i = process.argv.indexOf(n); return i > -1 && process.argv[i + 1] ? process.argv[i + 1] : d; };
const out = resolve(arg('--out', join(here, '..', '..', 'docs/renders/fixb7-chips')));
mkdirSync(out, { recursive: true });
const PWM = process.env.PLAYWRIGHT_MODULE || 'playwright';
const pw = await import(PWM.startsWith('/') ? pathToFileURL(PWM).href : PWM);
const FILE = 'file://' + join(repo, 'Spixi/Resources/Raw/html/index.html');
const PHONE_UA = 'Mozilla/5.0 (Linux; Android 14; SM-S911B) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/129.0 Mobile Safari/537.36';
const DESK_UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0 Safari/537.36';
const LOCALES = { sl: 'sl-si', de: 'de-de', ru: 'ru-ru', en: 'en-us' };
const WIDTHS = { 360: { w: 360, h: 640, ua: PHONE_UA, q: 'mobile=1', touch: true }, 440: { w: 440, h: 700, ua: DESK_UA, q: 'desktop=1', touch: false } };
const b64 = (s) => Buffer.from(String(s), 'utf8').toString('base64');
const browser = await pw.chromium.launch({ args: ['--allow-file-access-from-files', '--hide-scrollbars', '--font-render-hinting=none', '--disable-lcd-text'] });
let bad = 0;
const fail = (m) => { bad += 1; console.log('  ✗ ' + m); };

async function open(loc, wkey, theme) {
  const d = WIDTHS[wkey];
  const ctx = await browser.newContext({ viewport: { width: d.w, height: d.h }, userAgent: d.ua, hasTouch: d.touch, deviceScaleFactor: 1, colorScheme: theme });
  const page = await ctx.newPage();
  await page.goto(FILE + '?' + d.q + '&lang=' + LOCALES[loc]);
  await page.waitForFunction(() => typeof window.executeUiCommand === 'function' && document.querySelector('.c-chats-header__filters'));
  await page.evaluate(([t]) => document.documentElement.setAttribute('data-theme', t), [theme]);
  const TS = String(Math.floor(Date.now() / 1000));
  const push = (fn, ...a) => page.evaluate(([f, args]) => window.executeUiCommand(window[f], ...args), [fn, a.map((x) => b64(x))]);
  await push('clearChats'); await push('clearRequests');
  for (const [a, n, m] of [['A1', 'Mira', 'chess tonight?'], ['B1', 'Jonas', 'thursday'], ['C1', 'Ana', 'ok']]) await push('addChat', a, n, TS, 'img/spixiavatar.png', 'false', m, '', '0', '', 'False', 'text', '');
  await push('addRequest', 'RQ1', 'Rita', 'img/spixiavatar.png', TS);
  await push('clearChatsDone');
  await page.waitForFunction(() => { const r = document.querySelector('.c-chip[data-filter="requests"]'); return r && r.style.display !== 'none'; });
  await page.waitForTimeout(400);
  return { page, ctx };
}
const measure = (page) => page.evaluate(() => {
  const row = document.querySelector('.c-chats-header__filters');
  const cs = getComputedStyle(row);
  const h = () => row.getBoundingClientRect().height;
  const withCls = h();
  const had = ['is-fade-l', 'is-fade-r'].filter((c) => row.classList.contains(c));
  row.classList.remove('is-fade-l', 'is-fade-r'); const none = h();
  row.classList.add('is-fade-l', 'is-fade-r'); const both = h();
  row.classList.remove('is-fade-l', 'is-fade-r'); had.forEach((c) => row.classList.add(c));
  return { sw: row.scrollWidth, cw: row.clientWidth, left: Math.round(row.scrollLeft), cls: had.join(' '), mask: cs.webkitMaskImage || cs.maskImage, hNow: withCls, hNone: none, hBoth: both,
    chips: [...row.querySelectorAll('.c-chip')].filter((c) => c.style.display !== 'none').map((c) => c.textContent.trim()) };
});
const crop = (page, w) => page.screenshot({ clip: { x: 0, y: 0, width: w, height: 230 } });

for (const loc of ['sl', 'de', 'ru', 'en']) for (const wkey of [360, 440]) for (const theme of ['light', 'dark']) {
  const tag = loc + '-' + wkey + '-' + theme;
  const { page, ctx } = await open(loc, wkey, theme);
  const m = await measure(page);
  const overflow = m.sw > m.cw + 1;
  console.log(tag + ': sw ' + m.sw + ' cw ' + m.cw + ' left ' + m.left + ' classes [' + m.cls + '] chips ' + m.chips.join('|') + ' height ' + m.hNone + '/' + m.hBoth);
  if (m.hNone !== m.hBoth || m.hNow !== m.hNone) fail(tag + ': the row height changes with the fade classes');
  if (overflow && m.cls !== 'is-fade-r') fail(tag + ': a chip is cut on the right at the start but the classes are [' + m.cls + ']');
  if (!overflow && m.cls !== '') fail(tag + ': every chip fits but the classes are [' + m.cls + ']');
  if (m.cls && !/linear-gradient/.test(m.mask || '')) fail(tag + ': a fade class is on but the computed mask is ' + m.mask);
  await page.screenshot({ clip: { x: 0, y: 0, width: WIDTHS[wkey].w, height: 230 }, path: join(out, tag + '.png') });
  /* the middle and the far end by a real scroll (the scroll event of the engine, not a call) */
  if (overflow) {
    await page.evaluate(() => { const r = document.querySelector('.c-chats-header__filters'); r.scrollLeft = (r.scrollWidth - r.clientWidth) / 2; });
    await page.waitForTimeout(250);
    const mid = await measure(page);
    if (mid.cls !== 'is-fade-l is-fade-r') fail(tag + ': scrolled to the middle, classes [' + mid.cls + ']');
    if (loc === 'sl') await page.screenshot({ clip: { x: 0, y: 0, width: WIDTHS[wkey].w, height: 230 }, path: join(out, 'scrolled-middle-' + tag + '.png') });
    await page.evaluate(() => { const r = document.querySelector('.c-chats-header__filters'); r.scrollLeft = r.scrollWidth; });
    await page.waitForTimeout(250);
    const end = await measure(page);
    if (end.cls !== 'is-fade-l') fail(tag + ': scrolled to the end, classes [' + end.cls + ']');
    await page.evaluate(() => { document.querySelector('.c-chats-header__filters').scrollLeft = 0; });
    await page.waitForTimeout(250);
    const back = await measure(page);
    if (back.cls !== 'is-fade-r') fail(tag + ': scrolled back to the start, classes [' + back.cls + ']');
    /* the keyboard: Tab from the first chip through every chip; each focused chip is fully inside the row and clear of a fade that is on */
    await page.focus('.c-chats-header__filters .c-chip');
    const n = m.chips.length;
    for (let i = 0; i < n; i++) {
      await page.waitForTimeout(300);
      const r = await page.evaluate(() => {
        const row = document.querySelector('.c-chats-header__filters'); const a = document.activeElement; const rr = row.getBoundingClientRect(); const cr = a.getBoundingClientRect();
        return { label: a.textContent.trim(), inRow: row.contains(a), l: cr.left - rr.left, r: rr.right - cr.right, fl: row.classList.contains('is-fade-l'), fr: row.classList.contains('is-fade-r') };
      });
      if (!r.inRow) fail(tag + ': Tab ' + i + ' left the row (' + r.label + ')');
      else if (r.l < (r.fl ? 24 : 0) - 0.5 || r.r < (r.fr ? 24 : 0) - 0.5) fail(tag + ': chip "' + r.label + '" is under a fade or cut (left gap ' + r.l.toFixed(1) + ' right gap ' + r.r.toFixed(1) + ' classes ' + (r.fl ? 'l' : '') + (r.fr ? 'r' : '') + ')');
      if (i < n - 1) await page.keyboard.press('Tab');
    }
  }
  await ctx.close();
}
/* every chip fits (English, Mac pane, no request pending): no fade; the request arrives: the fade appears; it is answered: the fade goes */
{
  const { page, ctx } = await open('en', 440, 'light');
  const withReq = await measure(page);
  const b64x = (s2) => Buffer.from(String(s2), 'utf8').toString('base64');
  await page.evaluate((a) => { window.executeUiCommand(window.clearChats); window.executeUiCommand(window.clearRequests); window.executeUiCommand(window.clearChatsDone); }, 0);
  await page.waitForFunction(() => document.querySelector('.c-chip[data-filter="requests"]').style.display === 'none');
  await page.waitForTimeout(300);
  const without = await measure(page);
  console.log('en-440 fit: with the request [' + withReq.cls + '] sw ' + withReq.sw + ' cw ' + withReq.cw + ' | without it [' + without.cls + '] sw ' + without.sw + ' cw ' + without.cw);
  if (withReq.cls !== 'is-fade-r') fail('en-440: with the Requests chip the right fade is missing');
  if (without.sw > without.cw + 1 || without.cls !== '') fail('en-440: without the Requests chip every chip must fit with no fade, got [' + without.cls + ']');
  await ctx.close();
}
await browser.close();
console.log(bad ? 'RENDER CHECKS: ' + bad + ' off' : 'RENDER CHECKS: all as planned');
process.exit(bad ? 1 : 0);
