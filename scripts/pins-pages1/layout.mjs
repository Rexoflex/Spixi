/* pages1, what only an engine with a layout can say: the BUILT pages in Chromium. BY HAND, not a pin, not in the smoke:
 *   PLAYWRIGHT_MODULE=<path of playwright/index.mjs> node scripts/pins-pages1/layout.mjs [<tree>]
 *   M1 the Tab key with a panel over the home page (phone and computer): 60 steps, none on a control under the panel · M2 a call that rings, a name of 400 characters, a
 *      phone on its side and a text of 200 %: Accept and Decline are whole and can be pressed · M3 a dialog with a link of 1200 characters: the buttons are whole, the
 *      text scrolls · M4 a big amount is whole from 320 px · M5 the arrow keys move a long text of the first start
 *   M6 a short code block with large text: inside its bubble, Copy inside the block in one line, no sideways scroll
 * PASS = every line "ok". LIMITS: the Chromium of a computer, not an Android WebView, WebKit or WebView2. */
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { addr } from './kit.mjs';
const tree = resolve(process.argv[2] || join(dirname(fileURLToPath(import.meta.url)), '..', '..'));
const pw = await import(process.env.PLAYWRIGHT_MODULE ? pathToFileURL(process.env.PLAYWRIGHT_MODULE).href : 'playwright');
const browser = await pw.chromium.launch({ args: ['--allow-file-access-from-files'] }), sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const UA = 'Mozilla/5.0 (Linux; Android 14; SM-A528B) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/129.0 Mobile Safari/537.36';
let bad = 0;
const say = (id, what, good, got) => { if (!good) bad++; console.log((good ? 'ok   ' : 'BAD  ') + id + ' ' + what + ' — ' + got); };
async function open(file, { width, height, zoom = 1 }) {
  const desktop = width >= 900, ctx = await browser.newContext({ viewport: { width, height }, ...(desktop ? {} : { userAgent: UA, hasTouch: true, isMobile: true }) }), page = await ctx.newPage();
  await page.goto(pathToFileURL(join(tree, 'Spixi/Resources/Raw/html', file)).href + (desktop ? '?desktop=1' : '?mobile=1')); await sleep(700);
  await page.evaluate(([desktop, zoom]) => {
    if (desktop) document.documentElement.dataset.desktop = '';
    const b64 = (x) => btoa(unescape(encodeURIComponent(String(x)))); window.__push = (fn, ...a) => window.executeUiCommand(window[fn], ...a.map(b64));
    if (zoom === 1) return; const cs = getComputedStyle(document.documentElement); let out = '';   // the sizes of the text, as a font scale gives them
    for (const sheet of document.styleSheets) { let rules = []; try { rules = sheet.cssRules; } catch (e) { /* none */ } for (const r of rules) for (const p of r.style || []) { const m = /^--(?:font-size|line-height)-/.test(p) && /^([\d.]+)(px|rem)$/.exec(cs.getPropertyValue(p).trim()); if (m) out += p + ':' + m[1] * zoom + m[2] + ' !important;'; } }
    const st = document.createElement('style'); st.textContent = ':root{' + out + '}'; document.head.append(st);
  }, [desktop, zoom]);
  return { page, push: (...a) => page.evaluate((x) => window.__push(...x), a), close: () => ctx.close() };
}
/* a button is whole when all of it is in the window and a press on its middle finds it */
const whole = (page, sel) => page.evaluate((q) => [...document.querySelectorAll(q)].map((b) => { const r = b.getBoundingClientRect(), n = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2); return Math.round(Math.min(r.bottom, innerHeight) - Math.max(r.top, 0)) + '/' + Math.round(r.height) + (n && b.contains(n) ? '' : ' covered'); }), sel);
const fine = (list, n) => list.length === n && list.every((x) => { const m = /^(\d+)\/(\d+)$/.exec(x); return m && m[1] === m[2]; });
for (const [width, height] of [[390, 844], [1000, 800]]) for (const name of ['New chat', 'Contacts', 'Send', 'Receive', 'Add app']) {
  const L = await open('index.html', { width, height }); await L.push('setCaps', 'composeSend,sharedMedia'); await L.push('setAddress', addr(19)); await L.push('setBalance', '12', '1', 'Me'); await L.push('clearChats');
  for (let i = 0; i < 9; i++) await L.push('addChat', addr(i), 'Person ' + i, '1700000000', '', 'false', 'words', 'text', '0', '', 'False', '', '', 'False'); await L.push('clearChatsDone');
  const tab = { Send: 'wallet', Receive: 'wallet', 'Add app': 'apps' }[name]; if (tab) await L.page.evaluate((t) => document.querySelector('.c-bottomnav__item[data-id="' + t + '"]').click(), tab); await sleep(300);
  await L.page.getByRole('button', { name, exact: true }).locator('visible=true').first().focus(); await L.page.keyboard.press('Enter'); await sleep(450); let under = 0, inside = 0;
  for (let i = 0; i < 60; i++) { await L.page.keyboard.press('Tab'); const w = await L.page.evaluate(() => { const a = document.activeElement; return !a || a === document.body ? 'none' : a.closest('.contacts-takeover, .wallet-takeover, .c-sheet') ? 'in' : a.closest('.c-bottomnav--rail') ? 'rail' : 'under'; }); if (w === 'under') under++; if (w === 'in') inside++; }
  say('M1', name + ' ' + width, under === 0 && inside > 0, under + ' under, ' + inside + ' in'); await L.close();
}
for (const [width, height, zoom] of [[640, 360, 1], [360, 440, 1], [800, 360, 1], [360, 640, 1], [360, 640, 2], [320, 568, 1], [1000, 700, 1]]) {
  const L = await open('call.html', { width, height, zoom }); await L.push('setCallUi', 'ring', 'Ana Maria '.repeat(40), '', '0', '0', 's', addr(3)); await sleep(400); const got = await whole(L.page, '.c-callin__circle'); say('M2', width + 'x' + height + ' x' + zoom, fine(got, 2), got.join(' ')); await L.close();
}
for (const [width, height, zoom] of [[360, 640, 1], [360, 780, 2], [640, 360, 1], [1000, 700, 1]]) {
  const L = await open('chat.html', { width, height, zoom }); await L.push('onChatScreenReady', addr(3)); await L.push('setChatMode', '0', '0', '', 'False'); await L.push('clearMessages', 'false'); await L.push('addThem', 'u1', addr(3), 'Ana', '', 'https://example.org/' + 'a1b2c3d4e/'.repeat(118), '1700000000', 'True', 'True', 'True', 'False', 'False'); await L.push('messagesDone'); await L.push('onChatScreenLoaded'); await sleep(500);
  await L.page.evaluate(() => document.querySelector('#messages .c-bubble__link').click()); await sleep(450); const got = await whole(L.page, '.c-modal__actions button'), room = await L.page.evaluate(() => { const m = document.querySelector('.c-modal'), n = [m, ...m.querySelectorAll('*')].find((x) => x.scrollHeight > x.clientHeight + 8 && /auto|scroll/.test(getComputedStyle(x).overflowY)), r = m.getBoundingClientRect(); return [!!n || r.height < innerHeight - 40, r.top >= 0 && r.bottom <= innerHeight + 1].join(); });
  say('M3', width + 'x' + height + ' x' + zoom, fine(got, 2) && room === 'true,true', got.join(' ') + ' ' + room); await L.close();
}
for (const width of [320, 360, 390, 1000]) {
  const L = await open('index.html', { width, height: 800 });
  const cut = await L.page.evaluate(async (to) => { const S = window.Spixi, host = document.createElement('div'), body = document.createElement('div'), out = []; host.className = 'wallet-takeover'; body.className = 'wallet-takeover__body'; host.append(body); document.body.append(host);
    const v = S.createWalletSend({ contacts: [], balance: 1e9, fee: 0.1, host: document.body, lockedRecipient: { name: 'Ana', address: to } }); body.append(v); await new Promise((r) => setTimeout(r, 200)); const d = v.querySelector('.c-amount');
    for (const a of ['5', '12345.12345678', '1234567.12345678', '123456789012345.12345678']) { S.setAmountDisplay(d, a); await new Promise((r) => setTimeout(r, 40)); const q = d.querySelector('.c-amount__num').getBoundingClientRect(); if (q.left < -0.5 || q.right > innerWidth + 0.5) out.push(a); } return out; }, addr(3));
  say('M4', width + ' px', !cut.length, cut.join(' ') || 'whole'); await L.close();
}
{
  const L = await open('intro.html', { width: 390, height: 844 }); await L.page.locator('.c-launch__link', { hasText: /term/i }).first().click(); await sleep(600); for (let i = 0; i < 6; i++) await L.page.keyboard.press('Tab');
  const at = await L.page.evaluate(() => { const n = document.querySelector('.c-sheet [tabindex="0"][role="region"]'); if (n) n.focus(); return !!n; }); for (let i = 0; i < 5; i++) await L.page.keyboard.press('ArrowDown'); await sleep(400);
  const top = await L.page.evaluate(() => Math.max(...[...document.querySelectorAll('.c-sheet, .c-sheet *')].map((n) => n.scrollTop))); say('M5', 'Terms', at && top > 50, 'scrolled ' + Math.round(top)); await L.close();
}
for (const [width, scale] of [[320, 1.5], [360, 1.375], [1000, 1.5]]) {
  const L = await open('chat.html', { width, height: 700 }); await L.push('onChatScreenReady', addr(3)); await L.push('setChatMode', '1', '0', '', 'False'); await L.page.evaluate((x) => { document.documentElement.style.setProperty('--chat-text-scale', String(x)); window.SL.copy = 'Копировать'; }, scale); await L.push('clearMessages', 'false');
  await L.push('addThem', 'u1', addr(4), 'Ana', '', '```\nx\n```', '1700000000', 'True', 'True', 'True', 'False', 'False'); await L.push('addMe', 'u2', addr(5), 'Me', '', '```\nx\n```', '1700000000', 'True', 'True', 'True', 'False', 'False', '', '', '', '', ''); await L.push('messagesDone'); await L.push('onChatScreenLoaded'); await sleep(500);
  const got = await L.page.evaluate(() => { const log = document.querySelector('#messages'), out = [log.scrollWidth - log.clientWidth]; for (const b of document.querySelectorAll('.c-fmt-block')) { const r = b.closest('.c-bubble').getBoundingClientRect(), p = b.querySelector('pre').getBoundingClientRect(), c = b.querySelector('.c-code-copy').getBoundingClientRect(); out.push(Math.round(Math.max(0, p.right - r.right, r.left - p.left)), Math.round(Math.max(0, p.left - c.left)), c.height > 40 ? 1 : 0); } return out; });
  say('M6', 'a short code at ' + width + ' px, text x' + scale, got.length === 7 && got.every((x) => x === 0), got.join()); await L.close();
}
await browser.close(); console.log(bad ? bad + ' BAD' : 'LAYOUT: all ok'); process.exitCode = bad ? 1 : 0;
