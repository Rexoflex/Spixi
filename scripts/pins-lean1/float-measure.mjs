/* The cost of the floating date in a scroll: two built html folders side by side. BY HAND, not a pin and not in the smoke.
 *   PLAYWRIGHT_MODULE=<…/playwright/index.mjs> node scripts/pins-lean1/float-measure.mjs <htmlDir A> <htmlDir B> [<rounds, 6>] [<messages, 1000>]
 * A = the pages of this tree built without the line that puts the element into chat.html, B = the pages with it.
 * The chat page in Chromium at the size of a phone, the processor 4 times slower, a chat of 1,000 messages of 125 days; per round A and B in turn, eight
 * drags of a finger with their run-out through the history. It gives for each: frames, frames over 32 ms, the longest frame, the long tasks (over 50 ms) and the time of script,
 * style and layout (Performance.getMetrics); at the end the mean of B - A over the rounds with its standard error. It sees the frames of the page, not those that the compositor drops. Run it alone on the machine. LIMIT: a computer draws without the graphics chip of a phone; the phone is a walk card. */
import { readFileSync, readdirSync, mkdtempSync, symlinkSync, writeFileSync, rmSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { tmpdir } from 'node:os';
import { pathToFileURL } from 'node:url';
const { chromium } = await import(pathToFileURL(process.env.PLAYWRIGHT_MODULE).href);
const [A, B, rounds = 6, many = 1000] = process.argv.slice(2), NOW = Math.floor(Date.now() / 1000), PEER = 'addrPeer0000000000000000000000000000000000000000';
const work = mkdtempSync(join(tmpdir(), 'float-'));
const prep = (dir, tag) => { const to = mkdtempSync(join(work, tag)); for (const n of readdirSync(dir)) { if (n === 'chat.html') writeFileSync(join(to, n), readFileSync(join(dir, n), 'utf8').replace(/\*SL\{SpixiThemeName\}/g, 'light').replace(/\*SL\{SpixiPlatform\}/g, 'android').replace(/\*SL\{[^}]*\}/g, '')); else symlinkSync(resolve(dir, n), join(to, n)); } return to; };
const WORDS = ['Are we still on for tomorrow?', 'Yes, see you there', 'I will bring the coffee and a cake, and the rest of the plates that we left at your place last week', 'Ok'];
const items = Array.from({ length: +many }, (_, i) => { const mine = i % 3 === 0; return { f: mine ? 'addMe' : 'addThem', a: [(0x100000 + i).toString(16).padStart(32, '0'), mine ? 'addrSelf' : PEER, mine ? 'Me' : 'Ana', '', WORDS[i % 4] + ' ' + i, String(NOW - 86400 * Math.floor((many - 1 - i) / 8) - 18000 + (i % 8) * 600), 'True', 'True', 'True', 'False', 'False', mine ? '' : 'contact', '', '', '', '', '', ''] }; });
const b64 = (s) => Buffer.from(String(s), 'utf8').toString('base64'), browser = await chromium.launch({ args: ['--allow-file-access-from-files'] });
async function run(dir) {
  const ctx = await browser.newContext({ viewport: { width: 412, height: 915 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, userAgent: 'Mozilla/5.0 (Linux; Android 14; SM-A528B; wv) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/140.0.0.0 Mobile Safari/537.36' });
  const page = await ctx.newPage(), cdp = await ctx.newCDPSession(page);
  await page.addInitScript(() => { navigation.addEventListener('navigate', (e) => { if (String(e.destination.url).startsWith('ixian:')) e.preventDefault(); }); window.__long = []; new PerformanceObserver((l) => { for (const e of l.getEntries()) window.__long.push(Math.round(e.duration)); }).observe({ entryTypes: ['longtask'] }); });
  await page.goto(pathToFileURL(join(dir, 'chat.html')).href);
  const push = (fn, ...a) => page.evaluate('executeUiCommand(' + fn + a.map((x) => ",'" + b64(x) + "'").join('') + ')');
  for (const a of [['onChatScreenReady', PEER], ['setNickname', 'Ana'], ['setChatMode', '0', '0.00000000', '', 'False'], ['clearMessages', 'false'], ['addMessages', JSON.stringify({ strs: [], items }), 'append'], ['messagesDone'], ['onChatScreenLoaded']]) await push(...a);
  await page.waitForTimeout(2500); await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 }); await cdp.send('Performance.enable');
  const metric = async () => Object.fromEntries((await cdp.send('Performance.getMetrics')).metrics.map((m) => [m.name, m.value]));
  await page.evaluate(() => { window.__long.length = 0; window.__f = []; let last = 0; const t = (n) => { if (last) window.__f.push(n - last); last = n; window.__raf = requestAnimationFrame(t); }; requestAnimationFrame(t); });
  const m0 = await metric(), touch = (type, y) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: y == null ? [] : [{ x: 200, y }] });
  for (let k = 0; k < 8; k++) { await touch('touchStart', 200); for (let i = 1; i <= 16; i++) { await touch('touchMove', 200 + i * 38); await page.waitForTimeout(10); } await touch('touchEnd'); await page.waitForTimeout(700); }
  const m1 = await metric(), r = await page.evaluate(() => { cancelAnimationFrame(window.__raf); const f = window.__f, e = document.querySelector('.c-floatdate'); return { frames: f.length, slow: f.filter((x) => x > 32).length, max: Math.round(Math.max(...f)), long: window.__long, at: Math.round(document.getElementById('messages').scrollTop), says: e ? e.dataset.state + ' ' + e.textContent : '-' }; });
  for (const k of ['ScriptDuration', 'LayoutDuration', 'RecalcStyleDuration', 'TaskDuration']) r[k.replace('Duration', '')] = Math.round((m1[k] - m0[k]) * 1000);
  await ctx.close(); return r;
}
const dirs = { A: prep(A, 'a'), B: prep(B, 'b') }, all = { A: [], B: [] };
await run(dirs.A);   // the first start of the browser is not counted
for (let i = 0; i < +rounds; i++) for (const k of i % 2 ? ['B', 'A'] : ['A', 'B']) { const r = await run(dirs[k]); all[k].push(r); console.log(i, k, JSON.stringify(r)); }
const mid = (l) => { const s = [...l].sort((x, y) => x - y); return s[Math.floor(s.length / 2)]; };
for (const k of ['A', 'B']) console.log('median', k, JSON.stringify(Object.fromEntries(['frames', 'slow', 'max', 'Script', 'Layout', 'RecalcStyle', 'Task'].map((f) => [f, mid(all[k].map((r) => r[f]))]).concat([['longTasks', all[k].map((r) => r.long.length).join()], ['longest', Math.max(0, ...all[k].flatMap((r) => r.long))]]))));
for (const f of ['frames', 'slow', 'Script', 'Layout', 'RecalcStyle', 'Task']) { const d = all.A.map((a, i) => all.B[i][f] - a[f]), n = d.length, m = d.reduce((x, y) => x + y, 0) / n, e = Math.sqrt(d.reduce((x, y) => x + (y - m) ** 2, 0) / (n - 1) / n); console.log('B - A', f, m.toFixed(1), '±', e.toFixed(1), 'of', (all.A.reduce((x, y) => x + y[f], 0) / n).toFixed(1)); }
await browser.close(); rmSync(work, { recursive: true, force: true });
