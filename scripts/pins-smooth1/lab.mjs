/* The BUILT shells in Chromium with C#'s language and pushes: the shared part of frames.mjs and pages.mjs. NOT a pin module, NOT in
 * smoke (it needs Playwright).
 * LIMITS: the Chromium of a computer, not an Android WebView, WebKit or WebView2; a keyboard is a smaller window; the processor is
 * slowed by the browser's own switch, not by a slow phone. */
import { readFileSync, writeFileSync, mkdtempSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { tmpdir } from 'node:os';
import { fileURLToPath, pathToFileURL } from 'node:url';
export const root = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const pw = await import(process.env.PLAYWRIGHT_MODULE ? pathToFileURL(process.env.PLAYWRIGHT_MODULE).href : 'playwright');
export const browser = await pw.chromium.launch({ args: ['--allow-file-access-from-files'] });
export const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const UA = 'Mozilla/5.0 (Linux; Android 14; SM-A528B; wv) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/140.0.0.0 Mobile Safari/537.36';

const table = { AndroidInsetTop: '24', AndroidInsetBottom: '48', AndroidInsetLeft: '0', AndroidInsetRight: '0', SpixiP1: '0', hourCycle: 'h23', devMode: 'false' };
for (const line of readFileSync(join(root, 'Spixi/Resources/Raw/lang/en-us.txt'), 'utf8').split(/\r?\n/)) {
  const k = line.indexOf('=');
  if (k > 0 && !line.startsWith(';')) table[line.slice(0, k).trim()] = line.slice(k + 1).trim();
}

export const NOW = Math.floor(Date.now() / 864e5) * 86400 - 40000;
export const PEER = 'addrPeer0000000000000000000000000000000000000000';
export const ADDRESS = '1AbCdEfGhJkLmNpQrStUvWxYz23456789aBcDeFgHiJkLmNoP';
export const hex = (n, w = 64) => n.toString(16).padStart(w, '0');

/* open({ shell, html, push: [[fn, …args], …], css, … }): the page after its boot and the pushes */
export async function open({ shell, html = join(root, 'Spixi/Resources/Raw/html'), push = [], css = '', width = 412, height = 915, scale = 1, dark = false, desktop = false, rtl = false, reduced = false, cpu = 1, settle = 900 }) {
  const ctx = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: scale, colorScheme: dark ? 'dark' : 'light', locale: 'en-US', timezoneId: 'UTC',
    reducedMotion: reduced ? 'reduce' : 'no-preference', ...(desktop ? {} : { userAgent: UA, hasTouch: true, isMobile: true }) });
  const page = await ctx.newPage(), errs = [];
  page.on('pageerror', (e) => errs.push(String(e)));
  await page.addInitScript((dk) => { try { localStorage.setItem('spixi.appearance', dk ? '2' : '1'); } catch (e) { /* none */ } }, dark);
  const plat = desktop ? 'windows' : 'android', name = dark ? 'dark' : 'light';
  await page.route(/^ixian:/, (r) => r.abort());
  await page.route((u) => u.href.includes('/' + shell + '.html'), (r) => r.fulfill({ contentType: 'text/html; charset=utf-8',
    body: readFileSync(join(html, shell + '.html'), 'utf8').replace(/\*SL\{([^}]*)\}/g, (_, k) => (k === 'SpixiPlatform' ? plat : k === 'SpixiThemeName' ? name : desktop && /^AndroidInset/.test(k) ? '0' : table[k] || '')) }));
  await page.goto(pathToFileURL(join(html, shell + '.html')).href + (desktop ? '?desktop=1' : '?mobile=1'));
  await sleep(settle);
  await page.evaluate(([calls, style, desk, right]) => {
    if (desk) document.documentElement.dataset.desktop = '';
    if (right) document.documentElement.dir = 'rtl';
    if (style) document.head.append(Object.assign(document.createElement('style'), { textContent: style }));
    const b64 = (x) => (x == null ? null : btoa(unescape(encodeURIComponent(String(x)))));
    window.__push = (fn, ...a) => window.executeUiCommand(window[fn], ...a.map(b64));
    for (const c of calls) window.__push(...c);
  }, [push, css, desktop, rtl]);
  await sleep(500);
  if (cpu > 1) await (await ctx.newCDPSession(page)).send('Emulation.setCPUThrottlingRate', { rate: cpu });
  const tap = async (sel) => { const l = page.locator(sel).first(); return desktop ? l.click() : l.tap(); };
  return { page, ctx, errs, tap, push: (...a) => page.evaluate((x) => window.__push(...x), a), read: (fn, a) => page.evaluate(fn, a), close: () => ctx.close() };
}

/* record(page, sels, act, ms): what each painted frame shows: { t, y: { sel: [top, bottom] } }, the long tasks, and the layouts of the
   page. The read comes after the frame's own work (a message that the frame posts), so it is what the frame painted. */
export async function record(s, sels, act, ms = 700) {
  await s.page.evaluate((list) => {
    const R = window.__rec = { frames: [], long: [], on: true };
    const read = () => { const y = {}; for (const q of list) { const n = document.querySelector(q); const r = n && n.getClientRects().length ? n.getBoundingClientRect() : null; y[q] = r ? [r.top, r.bottom] : null; } R.frames.push({ t: performance.now(), y }); };
    R.obs = new PerformanceObserver((l) => { for (const e of l.getEntries()) R.long.push([Math.round(e.startTime), Math.round(e.duration)]); });
    R.obs.observe({ entryTypes: ['longtask'] });
    const ch = new MessageChannel(); ch.port1.onmessage = read;
    const tick = () => { if (!R.on) return; ch.port2.postMessage(0); requestAnimationFrame(tick); };
    read(); requestAnimationFrame(tick);
  }, sels);
  await sleep(120);
  const t0 = await s.page.evaluate(() => performance.now());
  await act();
  await sleep(ms);
  return s.page.evaluate((from) => { const R = window.__rec; R.on = false; R.obs.disconnect(); return { frames: R.frames, long: R.long, from }; }, t0);
}
export const save = (name, buf) => { const d = mkdtempSync(join(tmpdir(), 'smooth1-')); writeFileSync(join(d, name), buf); return join(d, name); };
