/* The built chat.html in Chromium, with C#'s pushes: the shared part of the looks and measures of the agent field. NOT a pin module,
 * NOT in smoke (it needs Playwright): layout.mjs uses it.
 * LIMITS: the Chromium of a computer, not an Android WebView, WebKit or WebView2; the keyboard is a smaller window (Android) or the
 * number that C# pushes (iPhone). */
import { join, dirname } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
export const root = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const pw = await import(process.env.PLAYWRIGHT_MODULE ? pathToFileURL(process.env.PLAYWRIGHT_MODULE).href : 'playwright');
export const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
export const browser = await pw.chromium.launch({ args: ['--allow-file-access-from-files'], ...(process.env.SCROLLBARS ? { ignoreDefaultArgs: ['--hide-scrollbars'] } : {}) });
const UA = 'Mozilla/5.0 (Linux; Android 14; SM-A528B) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/129.0 Mobile Safari/537.36';
export const LINES = (n, w = 'line') => Array.from({ length: n }, (_, i) => w + ' ' + (i + 1)).join('\n');

/* state: the arguments of setAgentChat, null = no push · store: localStorage before the page */
export async function open({ html = join(root, 'Spixi/Resources/Raw/html'), desktop = false, width = desktop ? 900 : 390, height = desktop ? 800 : 844, dark = false, rtl = false, state = ['1', '0', '1', '1'],
  mode = '0', rows = 14, scale = 1, store = {}, caps = 'reply,edit,voice,media' } = {}) {
  const ctx = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: scale, colorScheme: dark ? 'dark' : 'light', ...(desktop ? {} : { userAgent: UA, hasTouch: true, isMobile: true }) });
  const page = await ctx.newPage(), errs = [];
  page.on('pageerror', (e) => errs.push(String(e)));
  await page.addInitScript(([st, dk]) => { try { localStorage.setItem('spixi.appearance', dk ? '2' : '1'); for (const k in st) localStorage.setItem(k, st[k]); } catch (e) { /* none */ } window.__sent = []; }, [store, dark]);
  /* the verbs go out as navigations to ixian: */
  await page.route(/^ixian:/, (r) => r.abort());
  page.on('request', () => {});
  await page.goto(pathToFileURL(join(html, 'chat.html')).href + (desktop ? '?desktop=1' : '?mobile=1'));
  await sleep(700);
  await page.evaluate(([state, mode, rows, caps, desktop, rtl]) => {
    if (desktop) document.documentElement.dataset.desktop = '';
    if (rtl) document.documentElement.dir = 'rtl';
    const b64 = (x) => (x == null ? null : btoa(unescape(encodeURIComponent(String(x)))));
    const push = window.__push = (fn, ...a) => window.executeUiCommand(window[fn], ...a.map(b64));
    const T0 = Math.floor(Date.now() / 864e5) * 86400 - 40000;   // the times on the rows do not change between two runs
    push('onChatScreenReady', 'addrPeer'); push('setNickname', 'Atlas'); push('setChatMode', mode, '0', '', 'False'); push('setCaps', caps);
    if (state) push('setAgentChat', ...state);
    push('clearMessages', 'false');
    for (let i = 0; i < rows; i++) {
      if (i % 2) push('addThem', 't' + i, 'addrPeer', 'Atlas', '', 'Answer number ' + i + ': all three backups finished last night. The photo disk is nearly full.', String(T0 + i * 60), 'True', 'True', 'True', 'False', 'False');
      else push('addMe', 'm' + i, 'addrMe', 'Me', '', 'my question ' + i, String(T0 + i * 60), 'True', 'True', 'True', 'False', 'False', '', '', '', '', '');
    }
    push('messagesDone'); push('onChatScreenLoaded');
  }, [state, mode, rows, caps, desktop, rtl]);
  await sleep(500);
  const input = page.locator('#chat-composer .c-composer__input'), size = page.locator('.c-agent-size'), send = page.locator('.c-composer__action');
  const push = (...a) => page.evaluate((x) => window.__push(...x), a);
  const type = async (t) => { await input.focus(); await page.keyboard.insertText(t); await sleep(120); };
  const box = (sel) => page.evaluate((q) => { const n = document.querySelector(q); if (!n) return null; const r = n.getBoundingClientRect(); return { x: r.x, y: r.y, w: r.width, h: r.height, r: r.right, b: r.bottom }; }, sel);
  const read = (fn, a) => page.evaluate(fn, a);
  return { page, ctx, errs, input, size, send, push, type, box, read, tap: (l) => (desktop ? l.click() : l.tap()), shot: (p) => page.screenshot({ path: p }), close: () => ctx.close() };
}
