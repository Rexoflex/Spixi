/* The sheets of the address, a payment and "Missing a payment?" MEASURED IN CHROMIUM on the built pages. BY HAND, not a pin module, not in the smoke.
 *   PLAYWRIGHT_MODULE=<…/playwright/index.mjs> [JSQR_MODULE=<…/jsqr/dist/jsQR.js>] node scripts/pins-lastpolish/render.mjs [--base <html dir of the tree before>] [--only R1,R4]
 *   R1 other sheets: fourteen other sheets and dialogs, phone and computer, light and dark, are the same pixel for pixel in the two trees (needs --base)
 *   R2 fit: at each size the sheet stands inside the window, each part can be reached by scrolling and is then whole, and the buttons stay in view (on a phone on its side they scroll too)
 *   R3 code: a decoder reads the address out of the picture of the code, light and dark, at each size; on a computer the code is 185px or wider
 *   R4 contrast: each text of each state holds 4.5 : 1 (large text 3 : 1) on the pixels behind it, light and dark
 *   R5 targets: each control is 44px or higher, its ::after counted; the whole address can be selected and the short one cannot
 *   R6 motion: "See details" opens in a movement of several steps in which the row under the finger stays; with reduced motion at once
 *   R7 words: in each language, at 320 to 412, the words of Copy and Share stand inside their buttons, and the sign of a row that copies stands beside its value; at 360 × 640 the message of a failed copy is in view
 * LIMITS: the Chromium of a computer, not an Android WebView, WebKit or WebView2; a decoder on a picture, not a camera. Exit 0 = all green. */
import { createRequire } from 'node:module';
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { open, browser, sleep, root } from '../pins-smooth1/lab.mjs';
import { ME, PEER } from './a-address.mjs';
const arg = (n) => { const i = process.argv.indexOf(n); return i > 0 ? process.argv[i + 1] : ''; };
const NEW = join(root, 'Spixi/Resources/Raw/html'), BASE = arg('--base'), jsqr = process.env.JSQR_MODULE ? createRequire(import.meta.url)(process.env.JSQR_MODULE) : null;
const only = arg('--only').split(',').filter(Boolean), run = (id) => !only.length || only.includes(id);
let red = 0; const say = (good, text) => { if (!good) red++; console.log((good ? '  ✓ ' : '  ✗ ') + text); };
const ID = '6276945-dtF5wbngiPc43jbAbDpXyZ9QwErTyAbC';
const lab = await browser.newPage();   // reads pictures
await lab.goto('about:blank');
const pixels = (png) => lab.evaluate(async (b) => { const i = new Image(); i.src = 'data:image/png;base64,' + b; await i.decode(); const c = document.createElement('canvas'); c.width = i.width; c.height = i.height; const g = c.getContext('2d'); g.drawImage(i, 0, 0); return { w: i.width, h: i.height, d: [...g.getImageData(0, 0, i.width, i.height).data] }; }, png.toString('base64'));

/* ── R1 ── */
const OTHER = {
  index: {
    'a chat row menu': (S, host) => S.openChatRowMenu({ chat: { id: 'a', name: 'Ana', address: 'x' }, host, capabilities: { delete: true, pin: true, mute: true } }), 'delete a chat': (S, host) => S.openDeleteFlow({ chat: { id: 'a', name: 'Ana', address: 'x' }, host }),
    'an app menu': (S, host) => S.openAppMenu({ app: { id: 'a', name: 'Chess' }, host }), 'the review of a payment': (S, host) => S.openPaymentReview({ host, recipients: [{ name: 'Ana', address: 'addr1addr1addr1', amount: '1' }], amount: '1', fee: '0.01', total: '1.01' }),
    'a moment': (S, host) => S.showMomentSheet({ id: 'firstixi', host }), 'a plain sheet': (S, host) => { const p = document.createElement('p'); p.textContent = 'Text'; const x = S.createSheet({ title: 'A title', content: p, host }); S.openSheet(x); },
    'a dialog': (S, host) => S.openModal(S.createModal({ title: 'Delete?', bodyText: 'It goes.', actions: [{ label: 'Cancel', type: 'text' }, { label: 'Delete' }], host })), 'add a contact': (S, host) => S.openSheet(S.createAddContactSheet({ host })),
  },
  chat: {
    'the attach sheet': (S, host) => S.openAttachSheet({ host, media: true, camera: true }), 'a member': (S, host) => S.openMemberSheet({ host, name: 'Ana', address: 'addr1addr1addr1addr1' }), 'reactions': (S, host) => S.openReactionsSheet({ host, reactions: [{ emoji: '👍', count: 2, names: ['Ana', 'Ben'] }] }),
    'a tip': (S, host) => S.openTipSheet({ host, name: 'Ana', balance: '10' }), 'the channels': (S, host) => S.openChannelSheet({ host, channels: [{ id: 1, name: 'general' }, { id: 2, name: 'help' }] }),
  },
  settings: { 'the language': '[data-setting-key="language"]', 'the theme': '[data-setting-key="theme"]' },
};
if (BASE && run('R1')) {
  if (!existsSync(join(BASE, 'index.html'))) { console.error('render: no built pages in ' + BASE); process.exit(2); }
  let same = 0, count = 0; const bad = [], seen = new Set();
  for (const desktop of [false, true]) for (const dark of [false, true]) for (const [shell, list] of Object.entries(OTHER)) for (const [name, make] of Object.entries(list)) {
    const shots = [];
    for (const html of [BASE, NEW]) {
      const s = await open({ shell, html, dark, desktop, reduced: true, settle: 300, width: desktop ? 1000 : 390, height: desktop ? 668 : 805 });
      const err = await s.page.evaluate(([fn, sel]) => { try { if (sel) { const n = document.querySelector(sel); if (!n) return 'no ' + sel; n.click(); } else (0, eval)('(' + fn + ')')(window.Spixi, document.body); return ''; } catch (e) { return String(e); } }, [String(make), typeof make === 'string' ? make : '']);
      await sleep(450);
      if (err || !(await s.page.locator('.c-sheet[data-open], .c-modal[data-open]').count())) shots.push('none ' + err); else shots.push(await s.page.screenshot());
      await s.close();
    }
    count++; if (Buffer.isBuffer(shots[0]) && Buffer.isBuffer(shots[1])) seen.add(name);
    if (Buffer.isBuffer(shots[0]) && shots[0].equals(shots[1])) same++; else bad.push([name, desktop ? 'computer' : 'phone', dark ? 'dark' : 'light', Buffer.isBuffer(shots[0]) ? 'differs' : shots.join()].join(' '));
  }
  say(!bad.length && seen.size >= 8, 'R1 ' + same + ' of ' + count + ' pictures of ' + seen.size + ' other sheets are the same before and after' + (bad.length ? ': ' + bad.join(' · ') : ''));
}

/* ── the states ── */
const pay = (o) => ({ name: 'Mark Berg', address: PEER, direction: 'out', status: 'confirmed', amount: '-1.00', fiat: '<$0.01', fee: '0.03 IXI', timeText: 'Today, 22:18', txid: ID, ...o });
const STATES = {
  'my address': ['settings', 'address', { address: ME, name: 'Nora Lind' }, 1], 'an address in Wallet': ['index', 'address', { address: ME }, 1], "a contact's address": ['contact_details', 'address', { address: PEER, name: 'Mark Berg', subject: 'peer' }],
  sent: ['index', 'pay', pay({})], received: ['index', 'pay', pay({ direction: 'in', amount: '+25.00', fee: '' })], pending: ['index', 'pay', pay({ status: 'pending' })], failed: ['index', 'pay', pay({ status: 'failed', amount: '1.00' })], unknown: ['index', 'pay', pay({ status: 'unknown' })], hidden: ['index', 'pay', pay({ name: '••••••', address: '', amount: '••••••', fiat: '' })],
  'checked from a day': ['index', 'missing', { state: 'done', since: 1780315200 }], checking: ['index', 'missing', { state: 'scanning', percent: 42 }], starting: ['index', 'missing', { state: 'unknown' }],
};
const show = async (s, [, kind, a, share], more = true) => { await s.page.evaluate(([k, x, sh, m]) => { const S = window.Spixi, host = document.body; document.dispatchEvent(new PointerEvent('pointerdown', { pointerType: 'touch' }));
  if (k === 'address') S.openAddressSheet({ ...x, host, onShare: sh && !document.documentElement.hasAttribute('data-desktop') ? () => {} : undefined });
  if (k === 'pay') { S.openTxSheet({ tx: x, host, onExplorer() {} }); if (m) document.querySelector('.c-txsheet__disclose').click(); }
  if (k === 'missing') S.openMissingTxSheet({ scan: x, host, onExplorer() {} }); }, [kind, a, share, more]); await sleep(500); };

/* ── R2 R3 ── */
const SIZES = [[320, 568, false], [360, 640, false], [390, 805, false], [412, 915, false], [740, 360, false], [1280, 800, true], [1000, 668, true], [800, 400, true], [600, 360, true]];
for (const [w, hh, desktop] of run('R2') ? SIZES : []) {
  const bad = [], sides = [];
  for (const [name, st] of Object.entries(STATES)) for (const dark of name.includes('address') ? [false, true] : [false]) {
    const s = await open({ shell: st[0], width: w, height: hh, desktop, dark, reduced: true, settle: 250, scale: 2 });
    await show(s, st);
    const m = await s.page.evaluate(async () => {
      const sheet = document.querySelector('.c-sheet--soft'), own = sheet.querySelector('.c-soft-sheet__scroll'), fixed = getComputedStyle(own).overflowY !== 'visible', reg = fixed ? own : own.parentElement, box = (n) => n.getBoundingClientRect(), out = [], b = box(sheet);
      if (b.top < -0.5 || b.bottom > innerHeight + 0.5 || b.left < -0.5 || b.right > innerWidth + 0.5) out.push('the sheet leaves the window');
      for (const n of sheet.querySelectorAll('.c-soft-sheet__close' + (fixed ? ', .c-soft-sheet__actions .c-button' : ''))) { const r = box(n); if (r.top < b.top || r.bottom > b.bottom || r.width < 44) out.push(n.className + ' is cut'); }
      if (reg.scrollWidth > reg.clientWidth) out.push('it scrolls sideways');
      for (const n of reg.querySelectorAll('.c-soft-sheet__photo, .c-soft-sheet__name, .c-soft-sheet__sub, .c-addr__code, .c-addr__short, .c-addr__line, .c-addr__safe, .c-txsheet__amount, .c-txsheet__row, .c-misstx__card, .c-misstx__body, .c-soft-sheet__actions')) { n.scrollIntoView({ block: 'center' }); const r = box(n), v = box(reg); if (r.top < v.top - 0.5 || r.bottom > v.bottom + 0.5) out.push((n.className || n.tagName) + ' ' + Math.round(r.height) + ' in ' + Math.round(v.height)); }
      const c = reg.querySelector('.c-addr__code'); if (c) c.scrollIntoView({ block: 'center' });
      return { out, code: c ? box(c.firstElementChild).width : 0 };
    });
    if (m.out.length) bad.push(name + ': ' + m.out.join(', '));
    if (m.code) {
      sides.push(Math.round(m.code)); if (m.code < 184.9) bad.push(name + ' code ' + m.code);
      if (jsqr) { const p = await pixels(await s.page.locator('.c-addr__code').screenshot()), r = jsqr(new Uint8ClampedArray(p.d), p.w, p.h); if (!r || r.data !== st[2].address + ':ixi') bad.push(name + (dark ? ' dark' : ' light') + ': the decoder reads ' + (r ? r.data : 'nothing')); }
    }
    await s.close();
  }
  say(!bad.length, 'R2 R3 ' + w + ' × ' + hh + (desktop ? ' computer' : ' phone') + ': all in reach' + (jsqr ? ', the decoder reads each code' : ' (no decoder given)') + ', code ' + [...new Set(sides)].join('/') + 'px' + (bad.length ? ' — ' + bad.join(' · ') : ''));
}

/* ── R4 R5 ── */
for (const desktop of run('R4') ? [false, true] : []) {
  const low = [], small = []; let least = 99, texts = 0;
  for (const [name, st] of Object.entries(STATES)) for (const dark of [false, true]) {
    const s = await open({ shell: st[0], width: desktop ? 1280 : 390, height: desktop ? 1000 : 1100, desktop, dark, reduced: true, settle: 250 });
    await show(s, st);
    const items = await s.page.evaluate(() => { const sheet = document.querySelector('.c-sheet--soft'), at = sheet.getBoundingClientRect(), out = [];
      const w = document.createTreeWalker(sheet, NodeFilter.SHOW_TEXT); for (let n; (n = w.nextNode());) { const e = n.parentElement, r = document.createRange(); r.selectNodeContents(n); const b = r.getBoundingClientRect(); if (!n.textContent.trim() || b.width < 2 || e.closest('.c-soft-sheet__status, .c-avatar, [hidden]')) continue; const c = getComputedStyle(e); out.push({ t: n.textContent.slice(0, 24), x: b.x - at.x, y: b.y - at.y, w: b.width, h: b.height, c: c.color, big: parseFloat(c.fontSize) >= 24 || (parseFloat(c.fontSize) >= 18.66 && +c.fontWeight >= 700) }); }
      const targets = [...sheet.querySelectorAll('button')].filter((n) => !n.closest('[hidden]') && n.getClientRects().length).map((n) => { const b = n.getBoundingClientRect(), a = getComputedStyle(n, '::after'), grow = a.content !== 'none' && a.position === 'absolute' ? -parseFloat(a.top) - parseFloat(a.bottom) : 0; return [n.textContent || n.className, b.height + Math.max(0, grow || 0), b.width]; });
      const sel = (q) => { const n = sheet.querySelector(q); return n ? getComputedStyle(n).userSelect : ''; };
      return { at: { x: at.x, y: at.y, width: at.width, height: at.height }, out, targets, whole: sel('.c-addr__whole'), short: sel('.c-addr__short') }; });
    await s.page.addStyleTag({ content: '.c-sheet--soft *:not(svg):not(svg *) { color: transparent !important; text-decoration-color: transparent !important; } .c-sheet--soft svg { visibility: hidden; }' });
    const p = await pixels(await s.page.screenshot({ clip: items.at })), lum = (c) => { const f = (v) => { v /= 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }; return 0.2126 * f(c[0]) + 0.7152 * f(c[1]) + 0.0722 * f(c[2]); };
    for (const i of items.out) { const ink = lum(i.c.match(/[\d.]+/g).map(Number)); let worst = 99; for (let y = Math.max(0, Math.floor(i.y)); y < Math.min(p.h, i.y + i.h); y += 2) for (let x = Math.max(0, Math.floor(i.x)); x < Math.min(p.w, i.x + i.w); x += 2) { const k = (y * p.w + x) * 4, g = lum([p.d[k], p.d[k + 1], p.d[k + 2]]); worst = Math.min(worst, (Math.max(ink, g) + 0.05) / (Math.min(ink, g) + 0.05)); }
      texts++; least = Math.min(least, worst); if (worst < (i.big ? 3 : 4.5)) low.push(name + (dark ? ' dark' : ' light') + ' "' + i.t + '" ' + worst.toFixed(2)); }
    for (const [t, hgt, wid] of items.targets) if (hgt < 43.9 || wid < 43.9) small.push(name + ' ' + t + ' ' + Math.round(hgt));
    if (name.includes('address') && (items.whole !== 'text' || (desktop && items.short === 'text'))) small.push(name + ' select ' + items.whole + '/' + items.short);
    await s.close();
  }
  say(!low.length, 'R4 ' + (desktop ? 'computer' : 'phone') + ': ' + texts + ' texts, the least contrast ' + least.toFixed(2) + (low.length ? ' — ' + [...new Set(low)].join(' · ') : ''));
  say(!small.length, 'R5 ' + (desktop ? 'computer' : 'phone') + ': each control is 44px or higher, the whole address can be selected' + (small.length ? ' — ' + [...new Set(small)].join(' · ') : ''));
}

/* ── R6 ── */
for (const reduced of run('R6') ? [false, true] : []) {
  const s = await open({ shell: 'index', width: 390, height: 805, reduced, settle: 300 }); await show(s, STATES.sent, false);
  const f = await s.page.evaluate(() => new Promise((done) => { const t = document.querySelector('.c-txsheet__disclose'), sh = document.querySelector('.c-sheet--soft'), out = [], y0 = t.getBoundingClientRect().top; let n = 0; const tick = () => { out.push([Math.round(sh.getBoundingClientRect().height), Math.abs(t.getBoundingClientRect().top - y0)]); if (++n < 30) requestAnimationFrame(tick); else done(out); }; t.click(); tick(); }));
  const hs = [...new Set(f.map((x) => x[0]))], up = hs.every((v, i) => !i || v >= hs[i - 1]), off = Math.max(...f.map((x) => x[1]));
  say(reduced ? hs.length <= 2 && f.at(-1)[0] === f[1][0] : hs.length >= 4 && up && off <= 1, 'R6 ' + (reduced ? 'reduced motion: at once' : 'the sheet grows in one way, ' + hs.length + ' heights from ' + hs[0] + ' to ' + hs.at(-1) + ', the row moves ' + off.toFixed(1) + 'px'));
  await s.close();
}
/* ── R7 ── */
for (const w of run('R7') ? [320, 360, 375, 390, 412] : []) {
  const bad = []; let least = 99;
  for (const kind of ['my address', 'sent']) {
    const s = await open({ shell: 'index', width: w, height: 700, reduced: true, settle: 250 });
    const r = await s.page.evaluate(async ([pays, x]) => {
      const S = window.Spixi, langs = ['en-us', ...Object.keys(window.SpixiStrings.locales)], out = [], host = document.body; let min = 99;
      for (const lang of langs) {
        const strings = window.SpixiStrings.get(lang), sheet = pays ? S.openTxSheet({ tx: x, host, strings, onExplorer() {} }) : S.openAddressSheet({ ...x, host, strings, onShare() {} });
        if (pays) { sheet.querySelector('.c-txsheet__disclose').click(); for (const n of sheet.querySelectorAll('.c-txsheet__row--copy')) { const v = n.querySelector('.c-txsheet__rowvalue').getBoundingClientRect(), g = n.querySelector('.c-txsheet__copyicon').getBoundingClientRect(); if (g.left < v.right - 1 || g.top > v.bottom || g.bottom < v.top) out.push(lang + ' the sign leaves its value'); } }
        else for (const word of ['', strings.txCopied]) { const c = sheet.querySelector('.c-soft-sheet__actions .c-button__label'); if (word) c.textContent = word; for (const b of sheet.querySelectorAll('.c-soft-sheet__actions .c-button')) { const box = b.getBoundingClientRect(); for (const n of b.querySelectorAll('.c-button__label, .c-button__icon')) { const m = n.getBoundingClientRect(); if (!m.width) continue; const d = Math.min(m.left - box.left, box.right - m.right); min = Math.min(min, d); if (d < 4) out.push(lang + ' ' + b.textContent + ' ' + d.toFixed(1)); } } }
        S.dismissTopOverlay(); await new Promise((f) => setTimeout(f, 60)); for (const n of document.querySelectorAll('.c-sheet, .c-scrim')) n.remove();
      }
      return { out, min, n: langs.length };
    }, [kind === 'sent', STATES[kind][2]]);
    if (r.n < 14) bad.push('only ' + r.n + ' languages'); bad.push(...r.out); least = Math.min(least, r.min); await s.close();
  }
  say(!bad.length, 'R7 ' + w + ': each word stands in its button, at least ' + least.toFixed(1) + 'px from the edge, each sign beside its value' + (bad.length ? ' — ' + bad.join(' · ') : ''));
}
if (run('R7')) {
  const s = await open({ shell: 'index', width: 360, height: 640, reduced: true, settle: 250 }); await s.page.evaluate(() => { window.__spixiNativeCopy = () => Promise.resolve(false); document.execCommand = () => false; }); await show(s, STATES['my address']);
  const r = await s.page.evaluate(async () => { document.querySelector('.c-soft-sheet__actions .c-button').click(); await new Promise((f) => setTimeout(f, 300)); const l = document.querySelector('.c-addr__line'), b = l.getBoundingClientRect(), v = document.querySelector('.c-soft-sheet__scroll').getBoundingClientRect(); return [l.dataset.state, b.top >= v.top, Math.round(v.bottom - b.bottom)]; });
  say(r[0] === 'fail' && r[1] && r[2] >= 8, 'R7 360 × 640: the message of a failed copy is in view, ' + r[2] + 'px above the edge'); await s.close();
}
await browser.close();
console.log('\nRENDER ' + (red ? red + ' red' : 'all green')); process.exit(red ? 1 : 0);
