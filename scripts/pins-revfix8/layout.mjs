/* revfix8, what only an engine with a layout can say: each new text in its place, at 320 px, in the 14 languages. BY HAND, not a pin, not in the smoke:
 *   PLAYWRIGHT_MODULE=<path of playwright/index.mjs> node scripts/pins-revfix8/layout.mjs [<tree>] [<folder for pictures>]
 * Each line: the text is whole (nothing cut or clipped, no sideways scroll) and the buttons beside it are in the window.
 * PASS = every line "ok". LIMITS: the Chromium of a computer, the fonts of this machine; the native dialogs are not looked at. */
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
const tree = resolve(process.argv[2] || join(dirname(fileURLToPath(import.meta.url)), '..', '..')), pics = process.argv[3];
const pw = await import(process.env.PLAYWRIGHT_MODULE ? pathToFileURL(process.env.PLAYWRIGHT_MODULE).href : 'playwright'), P = pw.chromium ? pw : pw.default;
const browser = await P.chromium.launch({ args: ['--allow-file-access-from-files'] }), sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const UA = 'Mozilla/5.0 (Linux; Android 14; SM-A528B) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/129.0 Mobile Safari/537.36', W = 320, H = 568;
let bad = 0;
const ctx = await browser.newContext({ viewport: { width: W, height: H }, userAgent: UA, hasTouch: true, isMobile: true });
async function open(file) {
  const page = await ctx.newPage(); await page.goto(pathToFileURL(join(tree, 'Spixi/Resources/Raw/html', file)).href + '?mobile=1'); await sleep(700);
  await page.evaluate(() => { const b64 = (x) => btoa(unescape(encodeURIComponent(String(x)))); window.__push = (fn, ...a) => window.executeUiCommand(window[fn], ...a.map(b64)); window.__dict = (c) => (c === 'en-us' ? window.SpixiStrings.enUS : window.SpixiStrings.locales[c]);
    /* what is wrong with a text and with the buttons beside it: '' = nothing */
    window.__look = (el, btns) => { if (!el) return 'missing'; const out = [], r = el.getBoundingClientRect(); if (!r.width || !r.height) out.push('no box'); if (el.scrollWidth > el.clientWidth + 1 && getComputedStyle(el).display !== 'inline') out.push('cut ' + el.scrollWidth + '/' + el.clientWidth);
      if (r.left < -1 || r.right > innerWidth + 1) out.push('beside the window'); if (document.documentElement.scrollWidth > innerWidth) out.push('sideways'); for (const b of btns || []) { const q = b.getBoundingClientRect(); if (q.top < -1 || q.bottom > innerHeight + 1 || q.left < -1 || q.right > innerWidth + 1 || b.scrollWidth > b.clientWidth + 1) out.push('button ' + b.textContent.trim()); } return out.join(', '); }; });
  return page;
}
const chat = await open('chat.html'), home = await open('index.html'), intro = await open('intro.html');
const langs = await home.evaluate(() => ['en-us', ...Object.keys(window.SpixiStrings.locales)]);
await chat.evaluate(() => { window.__push('onChatScreenReady', 'addrRoom'); window.__push('setCaps', 'reply,media'); window.__push('clearMessages', 'false'); window.__push('messagesDone'); window.__push('onChatScreenLoaded'); });
const shot = async (page, name) => { if (pics) await page.screenshot({ path: join(pics, name + '.png') }); };
for (const c of langs) {
  const got = {};
  await chat.evaluate((c) => { window.SL = window.__dict(c); window.__push('setChatMode', '0', '0', '', 'False'); window.__push('setChatMode', '3', '0', '', 'False', '', 'True', 'False'); }, c); await sleep(200);
  Object.assign(got, await chat.evaluate(() => ({ 'room title': window.__look(document.querySelector('.c-sysnotice__title')), 'room text': window.__look(document.querySelector('.c-sysnotice__text')), 'one notice': document.querySelectorAll('.c-sysnotice').length === 1 ? '' : 'more' }))); await shot(chat, 'room-' + c);
  got['restore'] = await intro.evaluate(async (c) => { const S = window.Spixi; document.querySelector('.__t')?.remove(); const box = document.createElement('div'); box.className = '__t'; box.style.cssText = 'position:fixed;inset:0;z-index:99'; const l = S.createLaunchShell({ view: 'restore', strings: window.__dict(c) }); l.style.height = '100%'; box.append(l); document.body.append(box);
    await new Promise((r) => setTimeout(r, 120)); const v = l.querySelector('[data-launch-view="restore"]'), n = [...v.querySelectorAll('.c-launch__fnote')].pop(), b = v.querySelector('.c-launch__footer .c-button'), body = v.querySelector('.c-launch__body'); body.scrollTop = 1e5; await new Promise((r) => setTimeout(r, 60)); const q = n.getBoundingClientRect(), f = b.getBoundingClientRect(); return window.__look(n, [b]) + (q.bottom > f.top + 1 ? ' under the button' : ''); }, c); await shot(intro, 'restore-' + c);
  Object.assign(got, await home.evaluate(async (c) => { const S = window.Spixi, D = window.__dict(c), out = {}, wait = (ms) => new Promise((r) => setTimeout(r, ms)), last = (q) => [...document.querySelectorAll(q)].pop();
    const box = document.createElement('div'); box.style.cssText = 'position:fixed;inset:0;z-index:50;background:var(--surface-page, #fff);overflow:auto'; document.body.append(box); const put = async (el) => { box.replaceChildren(el); await wait(40); return el; };
    for (const amOwner of [true, false]) { const i = await put(S.createChatInfo({ kind: 'group', amOwner, members: [], memberCount: 3, onLeave() {}, host: document.body, strings: D })); [...i.querySelectorAll('button')].find((b) => b.textContent.includes(D.leaveGroup)).click(); await wait(260); const m = last('.c-modal'); out['info ' + (amOwner ? 'owner' : 'member')] = window.__look(m.querySelector('.c-modal__body'), m.querySelectorAll('.c-modal__actions button')); S.closeModal(m); await wait(260); }
    S.openDeleteFlow({ chat: { type: 'group', name: 'Group', address: 'g', amOwner: true }, host: document.body, strings: D }); await wait(260); { const m = last('.c-modal'); out.row = window.__look([...m.querySelectorAll('.c-delete-chat__body')].pop(), m.querySelectorAll('.c-modal__actions button')); S.closeModal(m); await wait(260); }
    out.app = window.__look((await put(S.createAppDetails({ app: { name: 'Chess' }, host: document.body, strings: D }))).querySelector('.c-app-details__trust span'));
    const hub = await put(S.createSettingsHub({ capabilities: { globalNotifications: true }, onNotifications() {}, strings: D })), sub = [...hub.querySelectorAll('*')].find((n) => !n.children.length && n.textContent === D.notificationsSub); out.hub = window.__look(sub);
    const rc = await put(S.createWalletReceive({ address: 'a'.repeat(50), contacts: [{ name: 'Ann', address: 'b' }], onSendRequest() {}, strings: D, host: document.body })), q = rc.querySelector('input'); q.value = 'zzz'; q.dispatchEvent(new Event('input', { bubbles: true })); await wait(260); out.receive = window.__look(rc.querySelector('.c-wallet-receive__none'));
    const card = await put(S.createHintCard({ tip: 'quantum', strings: D })); await wait(400); out.tip = window.__look(card.querySelector('.c-glass-card__title'));
    const list = await put(S.createChatsList({ chats: [{ address: 'p', name: 'Ann', pinned: true, timestamp: Date.now() }], requests: [], filter: 'all', query: '' }, { host: document.body, strings: D, capabilities: { pin: true, mute: true } })); out.swipe = [...list.querySelectorAll('.c-swipe__label')].map((n) => window.__look(n).replace(/beside the window(, )?|button.*/g, '')).filter(Boolean).join(';');
    box.remove(); return out; }, c));
  const wrong = Object.entries(got).filter(([, v]) => v); bad += wrong.length; console.log((wrong.length ? 'BAD  ' : 'ok   ') + c + (wrong.length ? ' — ' + JSON.stringify(Object.fromEntries(wrong)) : ''));
}
await browser.close(); console.log(bad ? bad + ' BAD' : 'every line ok'); process.exit(bad ? 1 : 0);
