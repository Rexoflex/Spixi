/* The menu beside a message that is taller than the window, on the BUILT pages in Chromium: BY HAND, not a pin and not in the smoke (it
 * needs Playwright).
 *   node scripts/pins-walkfix13/looks.mjs <folder for the pictures> [--html <the built html folder of another tree>]
 * Windows of three heights, light and dark, a message of mine and of the contact, left to right and right to left. Each click is a real
 * click of the mouse. Exit 1 when one row is wrong:
 *   T1 the three dots: the menu is beside the button, at its height, not on it, inside the window; a second click at the same place closes it
 *   T2 a right click at the start, in the middle and at the end of the window: the menu is 8 px beside the point, at its height or at
 *      the lower edge of the window; a click at the same place closes it
 *   T3 a pane of 360 px: the menu is inside the window and not on what opened it
 *   T4 a short message, and T5 a row of the chats list: the place of each menu, printed for a comparison of two trees
 * LIMITS: the Chromium of a computer, not WebView2 or WebKit. */
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { browser, open, sleep, root } from '../pins-ag3/lab.mjs';
import { open as openShell, browser as second, NOW, ADDRESS } from '../pins-smooth1/lab.mjs';
const dir = process.argv[2] || 'looks'; mkdirSync(dir, { recursive: true });
const at = process.argv.indexOf('--html'), html = at > 0 ? process.argv[at + 1] : join(root, 'Spixi/Resources/Raw/html');
const bad = [], LONG = Array.from({ length: 60 }, (_, i) => 'Line ' + (i + 1) + ' of a long message about the trip').join('\n');
const check = (id, good, facts) => { console.log((good ? 'ok    ' : 'WRONG ') + id + ' ' + JSON.stringify(facts)); if (!good) bad.push(id); };
const menu = (s) => s.page.evaluate(() => { const m = document.querySelector('.c-sheet[data-open] .c-msgmenu'); if (!m) return null; const r = m.closest('.c-sheet').getBoundingClientRect(); return [r.left, r.top, r.right, r.bottom].map(Math.round); });
const shut = async (s) => { await s.page.keyboard.press('Escape'); await sleep(350); };
const inside = (m, w, h) => m[0] >= 0 && m[1] >= 0 && m[2] <= w && m[3] <= h;
const on = (m, x, y) => x > m[0] && x < m[2] && y > m[1] && y < m[3];
const chat = async (o, me, text) => {
  const s = await open({ html, desktop: true, rows: 0, state: null, ...o });
  await s.push('clearMessages', 'false');
  const row = (id, mine, t, i) => s.push(mine ? 'addMe' : 'addThem', id, mine ? 'addrMe' : 'addrPeer', mine ? 'Me' : 'Atlas', '', t, String(NOW + i * 60), 'True', 'True', 'True', 'False', 'False', ...(mine ? ['', '', '', '', ''] : []));
  await row('a', false, text === LONG ? LONG : 'Before', 0); await row('big', me, text, 1); await row('z', false, text === LONG ? LONG : 'After', 2);
  await s.push('messagesDone'); await s.push('onChatScreenLoaded'); await sleep(500);
  s.big = () => s.page.evaluate(() => { const row = document.querySelector('[data-msgid="big"]'), b = row.querySelector('.c-bubble').getBoundingClientRect(), d = row.querySelector(':scope > .c-bubble-row__more'), r = d && d.getBoundingClientRect(); return { b: [b.left, b.top, b.right, b.bottom], d: r && [r.left, r.top, r.right, r.bottom] }; });
  /* puts the middle of the message at the height y of the window */
  s.middleAt = async (y) => { await s.page.evaluate((to) => { const b = document.querySelector('[data-msgid="big"] .c-bubble'); let c = b.parentElement; while (c && !(c.scrollHeight > c.clientHeight + 4 && /auto|scroll/.test(getComputedStyle(c).overflowY))) c = c.parentElement; if (!c) return; const r = b.getBoundingClientRect(); c.scrollTop += (r.top + r.bottom) / 2 - to; }, y); await sleep(250); };
  return s;
};
const dots = async (s) => { const p = await s.big(), y = (Math.max(p.b[1], 70) + Math.min(p.b[3], 300)) / 2; await s.page.mouse.move((p.b[0] + p.b[2]) / 2, y - 3); await s.page.mouse.move((p.b[0] + p.b[2]) / 2, y); await sleep(250); return (await s.big()).d; };

const WIDTH = 900;
await Promise.all([420, 640, 1000].map(async (height) => { for (const dark of [false, true]) for (const me of [false, true]) for (const rtl of [false, true]) {
  const id = [height, dark ? 'dark' : 'light', me ? 'mine' : 'theirs', rtl ? 'rtl' : 'ltr'].join('-');
  const s = await chat({ width: WIDTH, height, dark, rtl }, me, LONG);
  for (const [name, y] of [['start', 110], ['middle', height / 2], ['end', height - 110]]) {
    await s.middleAt(y); const d = await dots(s), x = rtl ? (me ? d[2] - 8 : d[0] + 8) : (d[0] + d[2]) / 2, cy = (d[1] + d[3]) / 2;   // right to left the outer half of the button lies outside the row
    await s.page.mouse.click(x, cy); await sleep(300); const m = await menu(s);
    if (name === 'middle' || height === 640) await s.page.screenshot({ path: join(dir, 'dots-' + id + '-' + name + '.png') });
    const beside = !!m && (Math.abs(m[0] - d[2] - 8) <= 1 || Math.abs(d[0] - m[2] - 8) <= 1), high = !!m && m[1] <= d[1] + 1 && m[3] >= d[3] - 1 && (Math.abs(m[1] - d[1]) <= 1 || Math.abs(m[3] - height + 8) <= 1);
    await sleep(500); await s.page.mouse.click(x, cy); await sleep(400);
    check('T1 ' + id + ' ' + name, beside && high && inside(m, WIDTH, height) && !(await menu(s)), { button: d.map(Math.round), menu: m });
    if (await menu(s)) await shut(s);
  }
  await s.middleAt(height / 2);
  for (const [name, y] of [['start', 80], ['middle', Math.round(height / 2)], ['end', height - 100]]) {
    const p = await s.big(), x = Math.round(me === rtl ? p.b[0] + 40 : p.b[2] - 40);
    await s.page.mouse.click(x, y, { button: 'right' }); await sleep(300); const m = await menu(s);
    if (height === 640) await s.page.screenshot({ path: join(dir, 'right-' + id + '-' + name + '.png') });
    const near = !!m && (m[1] === y || m[3] === height - 8) && (m[0] === x + 8 || m[2] === x - 8);
    await s.page.mouse.click(x, y); await sleep(400);
    check('T2 ' + id + ' ' + name, near && inside(m, WIDTH, height) && !on(m, x, y) && !(await menu(s)), { point: [x, y], menu: m });
    if (await menu(s)) await shut(s);
  }
  if (s.errs.length) check('errors ' + id, false, s.errs); await s.close();
} }));
for (const me of [false, true]) for (const height of [420, 640]) {
  const s = await chat({ width: 360, height }, me, LONG), id = '360x' + height + (me ? ' mine' : ' theirs'); await s.middleAt(height / 2);
  const d = await dots(s); await s.page.mouse.click((d[0] + d[2]) / 2, (d[1] + d[3]) / 2); await sleep(300); let m = await menu(s); await s.page.screenshot({ path: join(dir, 'narrow-' + id.replace(' ', '-') + '.png') });
  check('T3 dots ' + id, !!m && inside(m, 360, height) && (m[0] >= d[2] || m[2] <= d[0] || m[1] >= d[3] || m[3] <= d[1]), { button: d.map(Math.round), menu: m }); await shut(s);
  const p = await s.big(), x = Math.round((p.b[0] + p.b[2]) / 2);
  for (const y of [90, Math.round(height / 2), height - 100]) { await s.page.mouse.click(x, y, { button: 'right' }); await sleep(300); m = await menu(s); check('T3 right ' + id + ' ' + y, !!m && inside(m, 360, height) && !on(m, x, y), { point: [x, y], menu: m }); await shut(s); }
  await s.close();
}
for (const height of [420, 640, 1000]) for (const me of [false, true]) {
  const s = await chat({ width: WIDTH, height }, me, 'A short message'), p = await s.big(), x = Math.round((p.b[0] + p.b[2]) / 2), y = Math.round((p.b[1] + p.b[3]) / 2);
  await s.page.mouse.click(x, y, { button: 'right' }); await sleep(300); const m = await menu(s); await shut(s);
  const d = await dots(s); await s.page.mouse.click((d[0] + d[2]) / 2, (d[1] + d[3]) / 2); await sleep(300); const n = await menu(s);
  console.log('PLACE T4 ' + height + (me ? ' mine' : ' theirs') + ' row ' + JSON.stringify(p.b.map(Math.round)) + ' right ' + JSON.stringify(m) + ' dots ' + JSON.stringify(n)); await s.close();
}
for (const height of [360, 420, 640, 1000]) {
  const rows = Array.from({ length: 12 }, (_, i) => ['addChat', ADDRESS.slice(0, -2) + String.fromCharCode(65 + i) + 'x', 'Contact ' + i, String(NOW - i * 600), '', 'True', 'A message', 'text', '0', 'chat', 'False', '', '', 'False']);
  const s = await openShell({ shell: 'index', html, desktop: true, width: 400, height, push: [['selectTab', 'tab1'], ['setAddress', ADDRESS], ['showWarning', ''], ['clearChats'], ...rows, ['clearChatsDone']] }), out = [];
  const boxes = await s.read(() => [...document.querySelectorAll('.c-chatlist-item')].map((n) => { const r = n.getBoundingClientRect(); return [r.left, r.top, r.right, r.bottom]; }));
  for (const b of boxes) { const y = Math.round((b[1] + b[3]) / 2); if (y < 0 || y > height - 60) continue; await s.page.mouse.click(120, y, { button: 'right' }); await sleep(250); const m = await menu(s); if (m) out.push([y, m[0], m[1], m[3]].join('/')); await shut(s); }
  console.log('PLACE T5 ' + height + ' rows ' + boxes.length + ' ' + out.join(' ')); if (!out.length) await s.page.screenshot({ path: join(dir, 'list-' + height + '.png') }); await s.close();
}
await browser.close(); await second.close();
console.log(bad.length ? 'WRONG: ' + bad.length + '\n' + bad.join('\n') : 'ALL RIGHT'); process.exit(bad.length ? 1 : 0);
