/* The list under the title on the BUILT chat page in Chromium: BY HAND, not a pin and not in the smoke (it needs Playwright).
 *   node scripts/pins-selector2/looks.mjs <folder> [--html <the built html folder of the base>]
 * Pictures of threads and channels: phone (light, dark, right to left, 320 px, a wide font, on its side) and computer (wide, narrow).
 * Measures, exit 1 when one is wrong:
 *   M1 each row and button is at least 44 px high and inside the list · M2 the list is inside the window, "New thread" stays in view over 60
 *   threads and the open one is in view · M3 a name of any length leaves the arrow and the number in view · M4 text on its ground at least
 *   4.5 : 1 · M5 phone: from edge to edge under the bar with no line between, over the field; computer: 8 px under the bar · M6 (--html) a
 *   chat without threads has the same pixels on both · M7 a list that changes while it is open keeps its place and its focus; the turn of the
 *   phone keeps it inside · M8 the open with the processor four times slower: the edge only goes down, no message moves, no task over
 *   50 ms that the base has not · M9 reduced motion: nothing moves · M10 the keyboard alone · M11 at the end of the list no fade lies over the last row
 *   M12 a short thread stands at the message field as the main chat does; a list whose rows come late grows and never shows its full height first
 * LIMITS: the Chromium of a computer, not a WebView of a phone. */
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { browser, open, sleep } from '../pins-ag3/lab.mjs';
const dir = process.argv[2] || 'looks'; mkdirSync(dir, { recursive: true });
const at = process.argv.indexOf('--html'), other = at > 0 ? process.argv[at + 1] : null;
const NOW = Math.floor(Date.now() / 864e5) * 86400 - 40000, bad = [];
const check = (id, good, facts) => { console.log((good ? 'ok    ' : 'WRONG ') + id + ' ' + facts); if (!good) bad.push(id); };
const LONG = 'Compare the three heat pumps for the old house and tell me wh';
const ROWS = [
  { n: 0, name: '', unread: 0, own: true, ts: NOW, kind: 'app', text: '' },
  { n: 5, name: LONG.slice(0, 60), unread: 2, own: true, ts: NOW - 3600, kind: '', text: 'I found 14 GB in old exports. Shall I list them?' },
  { n: 6, name: 'Flight on Tuesday', unread: 0, own: true, ts: NOW - 90000, kind: 'file', text: '' },
  { n: 7, name: '', unread: 120, own: false, ts: NOW - 260000, kind: '', text: 'The nightly check is red: disk 91 % full.' },
];
const MANY = ROWS.concat(Array.from({ length: 56 }, (_, i) => ({ n: 100 + i, name: 'Question ' + i, unread: i % 9 ? 0 : 1, own: true, ts: NOW - 300000 - i * 7000, kind: '', text: i < 36 ? 'Answer ' + i : '' })));
const CHANNELS = 'general|flying-spots|repairs|photos|weather|meetups|rules|beginners|batteries|marketplace|video-editing|off-topic'.split('|');
const NOTE = 'A room for people who fly small drones at the lake. Be kind, and keep your distance to the birds.';
const title = (s) => s.page.locator('.c-topbar__identity-wrap');
const threads = async (o, rows, shown = '6', name = 'Flight on Tuesday') => { const s = await open({ scale: 2, state: ['1', '0', '1', '1'], ...o }); if (o.css) await s.page.addStyleTag({ content: o.css }); await s.push('setThreads', '2', shown, name, '122', '1'); await sleep(1900);   // no messages follow here, so the page draws its log anew after a while (HEAD_WAIT_MS)
  s.fill = () => s.push('addThreads', JSON.stringify(rows), '0', rows.length > 50 ? '1' : '0'); return s; };
const room = async (o) => { const s = await open({ scale: 2, mode: '3', state: null, ...o }); if (o.css) await s.page.addStyleTag({ content: o.css }); await s.push('setChatMode', '3', '0', '', 'False', NOTE); await s.push('setSelectedChannel', '3', '', 'photos'); await s.push('setChannelSelectorStatus', 'false'); await s.push('messagesDone'); await sleep(200);
  s.fill = async () => { for (let i = 0; i < CHANNELS.length; i++) await s.push('addChannelToSelector', String(i), CHANNELS[i], '', i === 2 || i === 5 ? 'True' : 'False'); }; return s; };
const measure = (s) => s.read(() => {
  const q = (x) => document.querySelector(x), box = (n) => n.getBoundingClientRect(), panel = box(q('.c-titlepanel__box')), scroll = q('.c-titlepanel__scroll'), all = [...document.querySelectorAll('.c-titlepanel button')], foot = q('.c-titlepanel__foot'), here = q('.c-titlepanel__row[aria-current]');
  const lum = (c) => { const f = c.map((v) => { const x = v / 255; return x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4; }); return 0.2126 * f[0] + 0.7152 * f[1] + 0.0722 * f[2]; };
  const pen = document.createElement('canvas').getContext('2d', { willReadFrequently: true }); pen.canvas.width = pen.canvas.height = 1;
  const rgba = (c) => { pen.clearRect(0, 0, 1, 1); pen.fillStyle = c; pen.fillRect(0, 0, 1, 1); const d = pen.getImageData(0, 0, 1, 1).data; return [d[0], d[1], d[2], d[3] / 255]; };
  const ground = (n) => { const stack = []; for (let e = n; e; e = e.parentElement) { const st = getComputedStyle(e), wash = /^linear-gradient\((rgba?\([^)]*\)), \1\)$/.exec(st.backgroundImage), c = rgba(st.backgroundColor); if (wash) stack.push(rgba(wash[1])); if (c[3] > 0) stack.push(c); if (c[3] >= 0.999) break; } return stack.reduceRight((b, c) => [0, 1, 2].map((i) => c[i] * c[3] + b[i] * (1 - c[3])), [255, 255, 255]); };
  let low = [99, ''];
  for (const n of document.querySelectorAll('.c-titlepanel__name, .c-titlepanel__line, .c-titlepanel__time, .c-titlepanel__count, .c-titlepanel__sign, .c-titlepanel__note, .c-titlepanel__foot .c-button__label, .c-titlepanel__row--more, .c-titlepanel__why p, .c-titlepanel-title')) { if (!n.offsetWidth) continue; const g = ground(n), i = rgba(getComputedStyle(n).color), ink = [0, 1, 2].map((k) => i[k] * i[3] + g[k] * (1 - i[3])), a = lum(ink), b = lum(g), r = (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05); if (r < low[0]) low = [Math.round(r * 100) / 100, n.className]; }
  const field = box(q('.c-composer__input')), on = document.elementFromPoint(field.left + 10, field.top + field.height / 2), bar = q('.c-topbar'), name = box(q('.c-topbar__name')), arrow = box(q('.c-titlepanel-arrow')), mark = q('.c-topbar .c-titlepanel__count, .c-topbar .c-titlepanel__point'), wrap = box(q('.c-topbar__identity-wrap')), m = mark && box(mark);
  return { panel: [panel.left, panel.top, panel.right, panel.bottom].map(Math.round), win: [innerWidth, innerHeight], small: Math.min(...all.map((n) => box(n).height)), out: all.filter((n) => box(n).left < panel.left - 0.5 || box(n).right > panel.right + 0.5).length,
    foot: foot ? box(foot).bottom <= panel.bottom + 1 && box(foot).top >= panel.top : true, here: !!here && box(here).top >= box(scroll).top - 1 && box(here).bottom <= box(scroll).bottom + 1, low, bar: Math.round(box(bar).bottom), sameGround: getComputedStyle(bar).backgroundColor === getComputedStyle(q('.c-titlepanel__box')).backgroundColor && getComputedStyle(bar).borderBottomColor === getComputedStyle(bar).backgroundColor,
    field: !!on && !!on.closest('.c-titlepanel'), name: arrow.width >= 14 && arrow.left >= wrap.left - 0.5 && arrow.right <= wrap.right + 0.5 && (!m || (m.width >= 6 && m.left >= wrap.left - 0.5 && m.right <= wrap.right + 0.5)) && name.width > 0, more: q('.c-titlepanel__box').dataset.more !== undefined };
});

const WIDE = '* { font-family: "DejaVu Sans", Verdana, sans-serif !important; }';
const ONLY = process.env.LOOKS_ONLY, FORMS = ONLY ? {} : { light: {}, dark: { dark: true }, rtl: { rtl: true }, small: { width: 320, height: 568 }, font: { css: WIDE }, side: { width: 780, height: 360 }, big: { css: ':root { --font-size-body-md: 26px; --line-height-body-md: 36px; --font-size-body-sm: 22px; --line-height-body-sm: 30px; --font-size-body-xs: 20px; --line-height-body-xs: 26px; }' }, wide: { desktop: true }, 'wide-dark': { desktop: true, dark: true }, 'wide-rtl': { desktop: true, rtl: true }, narrow: { desktop: true, width: 360, height: 620 } };
for (const [form, o] of Object.entries(FORMS)) for (const [kind, make] of Object.entries({ threads: () => threads(o, ROWS), many: () => threads(o, MANY, '130', LONG), channels: () => room(o) })) {
  const id = form + ' ' + kind, s = await make(); if (kind !== 'many') await s.shot(join(dir, form + '-' + kind + '-title.png'));
  await s.tap(title(s)); await sleep(60); await s.fill(); await sleep(700); await s.page.mouse.move(2, 2); await s.shot(join(dir, form + '-' + kind + '.png')); const m = await measure(s);
  check('M1 ' + id, m.small >= 44 && m.out === 0, 'smallest ' + m.small + ', outside ' + m.out);
  check('M2 ' + id, m.panel[0] >= 0 && m.panel[2] <= m.win[0] && m.panel[3] <= m.win[1] && m.foot && m.here, JSON.stringify([m.panel, m.win, m.foot, m.here]));
  check('M3 ' + id, m.name, 'arrow and mark in view');
  check('M4 ' + id, m.low[0] >= 4.5, JSON.stringify(m.low));
  check('M5 ' + id, o.desktop ? m.panel[1] === m.bar + 8 : m.panel[0] === 0 && m.panel[2] === m.win[0] && m.panel[1] === m.bar && m.sameGround && m.field, JSON.stringify([m.panel, m.bar, m.sameGround, m.field]));
  if (o.desktop) {   // the same text under a mouse that rests on it and presses it
    for (const sel of ['.c-titlepanel__row[aria-current]', '.c-titlepanel__row:not([aria-current])', '.c-titlepanel__row--more', '.c-titlepanel__foot button']) {
      const b = await s.read((q) => { const n = [...document.querySelectorAll(q)].find((x) => { const r = x.getBoundingClientRect(); return document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2)?.closest('button') === x; }), r = n && n.getBoundingClientRect(); return r && [r.left + r.width / 2, r.top + r.height / 2]; }, sel); if (!b) continue;
      await s.page.mouse.move(b[0], b[1]); await sleep(250); const hover = (await measure(s)).low; await s.page.mouse.down(); await sleep(250); const press = (await measure(s)).low; await s.page.mouse.move(2, 2); await s.page.mouse.up(); await sleep(60);
      check('M4 ' + id + ' ' + sel, hover[0] >= 4.5 && press[0] >= 4.5, 'mouse ' + JSON.stringify(hover) + ', pressed ' + JSON.stringify(press));
    }
  }
  const end = await s.read(async () => { const c = document.querySelector('.c-titlepanel__scroll'); c.scrollTop = 1e6; await new Promise((r) => setTimeout(r, 300)); return document.querySelector('.c-titlepanel__box').dataset.more === undefined; }); check('M11 ' + id, end, 'no fade at the end');
  if (s.errs.length) check('errors ' + id, false, s.errs.join(' ')); await s.close();
}
{ /* the first page, and only the main chat */
  for (const [form, o] of Object.entries({ light: {}, dark: { dark: true }, small: { width: 320, height: 568 }, wide: { desktop: true } })) {
    const s = await threads(o, [ROWS[0]], '0', ''); await s.tap(title(s)); await sleep(60); await s.fill(); await sleep(700); await s.shot(join(dir, form + '-one.png')); await s.page.keyboard.press('Escape'); await sleep(400);
    await s.push('setThreads', '2', '9', '', '0', '1'); await s.push('clearMessages', 'false'); await s.push('messagesDone'); await s.push('onChatScreenLoaded'); await sleep(600); await s.shot(join(dir, form + '-first.png')); await s.close();
  }
}
{ /* M12 */
  const gap = async (s, ...rows) => { await s.push('clearMessages', 'false'); for (const [id, t] of rows) await s.push('addThem', id, 'addrPeer', 'Atlas', '', t, String(NOW), 'True', 'True', 'True', 'False', 'False'); await s.push('messagesDone'); await s.push('onChatScreenLoaded'); await sleep(700); return s.read(() => Math.round(document.querySelector('.c-composer').getBoundingClientRect().top - [...document.querySelectorAll('#messages > [data-msgid]')].pop().getBoundingClientRect().bottom)); };
  const s = await open({ rows: 2 }), main = await gap(s, ['g1', 'one'], ['g2', 'two']); await s.push('setThreads', '2', '5', 'T', '0', '1'); const thread = await gap(s, ['h1', 'one'], ['h2', 'two']); await s.shot(join(dir, 'short.png')); check('M12', main === thread && thread < 20, 'the last message to the field: main chat ' + main + ' px, thread ' + thread + ' px'); await s.close();
  /* the rows come after the list said that it loads: it grows, and never shows its full height first */
  for (const [form, make] of Object.entries({ phone: () => threads({}, MANY), wide: () => threads({ desktop: true }, MANY) })) { const t = await make(); await t.tap(title(t)); await sleep(450); await t.read(() => { window.__h = []; const step = () => { const b = document.querySelector('.c-titlepanel__box'), cut = /inset\(-40px -40px ([\d.]+)px/.exec(getComputedStyle(b).clipPath); window.__h.push(b.offsetHeight - (cut ? Math.round(+cut[1]) : 0)); if (window.__h.length < 60) requestAnimationFrame(step); }; requestAnimationFrame(step); }); await t.fill(); await sleep(900); const f = await t.read(() => window.__h);
    check('M12 grows ' + form, f.every((x, i) => !i || x >= f[i - 1] - 1), f.slice(0, 30).join()); await t.close(); }
}
{ /* M7 */
  const s = await threads({}, MANY, '6'); await s.tap(title(s)); await sleep(60); await s.fill(); await sleep(600);
  const place = () => s.read(() => { const c = document.querySelector('.c-titlepanel__scroll'), a = document.activeElement; return [Math.round(c.scrollTop), a.dataset.n || a.className, document.querySelector('.c-titlepanel__box').offsetHeight]; });
  await s.read(() => { document.querySelector('.c-titlepanel__scroll').scrollTop = 900; document.querySelector('.c-titlepanel__row[data-n="115"]').focus({ preventScroll: true }); }); const was = await place();
  await s.push('setThreads', '2', '6', 'Flight on Tuesday', '123', '1'); await s.push('addThreads', JSON.stringify(MANY.map((r) => (r.n === 115 ? { ...r, unread: 9 } : r))), '0', '0'); await sleep(80); const now = await place(); check('M7 change', JSON.stringify(was) === JSON.stringify(now), JSON.stringify([was, now]));
  await s.push('addThem', 'new1', 'addrPeer', 'Atlas', '', 'a message while it is open', String(NOW), 'True', 'True', 'True', 'False', 'False'); await s.push('showWarning', 'Connecting to Ixian Platform...'); await s.push('setAgentChat', '1', '1', '1', '1'); await sleep(300); await s.shot(join(dir, 'connecting.png')); const m = await measure(s);
  check('M7 bar', m.panel[1] === m.bar && m.sameGround, JSON.stringify([m.panel, m.bar])); await s.page.setViewportSize({ width: 844, height: 390 }); await sleep(300); const t = await measure(s); check('M7 turn', t.panel[2] === 844 && t.panel[3] <= 390 && t.panel[1] === t.bar && t.foot, JSON.stringify([t.panel, t.bar])); await s.shot(join(dir, 'turned.png')); await s.close();
}
/* M8: each painted frame of an open; `pages` = this tree and, with --html, the base */
const movie = async (html, desktop, make, css) => {
  const s = await make({ scale: 1, desktop, rows: 60, ...(html ? { html } : {}) }); const cdp = await s.ctx.newCDPSession(s.page); await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
  await s.read((c) => { window.__f = []; window.__long = []; new PerformanceObserver((l) => l.getEntries().forEach((e) => window.__long.push(Math.round(e.duration)))).observe({ entryTypes: ['longtask'] });
    const marks = [...document.querySelectorAll('#messages > [data-msgid]')].slice(-6), step = () => { const p = document.querySelector(c), r = p && p.getBoundingClientRect(), st = p && getComputedStyle(p), low = st ? st.clipPath.replace(/ round.*/, '') : '', pc = +(/([-\d.]+)%/.exec(low) || [0, 0])[1], px = pc ? (/([-+]) ([\d.]+)px/.exec(low) || []) : [0, '+', (/ ([-\d.]+)px\)?$/.exec(low) || [0, 0])[1]], cut = r ? Math.max(0, r.height * pc / 100 + (px[1] === '-' ? -1 : 1) * (+px[2] || 0)) : 0; window.__f.push([Math.round(performance.now()), r ? Math.round(r.bottom - cut) : 0, st ? +st.opacity : 0, marks.map((n) => Math.round(n.getBoundingClientRect().top * 10)).join()]); if (window.__f.length < 400) requestAnimationFrame(step); }; requestAnimationFrame(step); }, css);
  await s.tap(title(s)); await s.fill(); await sleep(1500); const f = await s.read(() => [window.__f, window.__long]); await s.close(); return f;
};
for (const [kind, make] of Object.entries({ threads: (o) => threads(o, MANY), channels: room })) for (const desktop of [false, true]) {
  /* a busy computer adds a long task now and then: three films of each, and the quietest one counts */
  const films = [], bases = []; for (let i = 0; i < 3; i++) { films.push(await movie(null, desktop, make, '.c-titlepanel__box')); if (other) bases.push((await movie(other, desktop, make, '.chat-channel-panel'))[1]); }
  const worst = (l) => Math.max(0, ...l), calm = Math.min(...films.map((f) => worst(f[1]))), base = other ? Math.min(...bases.map(worst)) : null;
  const facts = films.map(([f]) => { const seen = f.filter((x) => x[1]), moving = seen.filter((x, i) => i && (x[1] !== seen[i - 1][1] || x[2] !== seen[i - 1][2])); return { down: seen.every((x, i) => !i || (desktop ? x[2] >= seen[i - 1][2] - 0.001 : x[1] >= seen[i - 1][1] - 1)), still: new Set(f.map((x) => x[3])).size === 1, frames: moving.length }; });
  check('M8 ' + kind + (desktop ? ' wide' : ' phone'), facts.every((x) => x.down && x.still) && Math.max(...facts.map((x) => x.frames)) >= 5 && (base === null || calm <= Math.max(50, base + 10)), 'frames in motion ' + facts.map((x) => x.frames).join() + ', longest task ' + calm + ' ms' + (other ? ' (base ' + base + ' ms)' : ''));
}
{ /* M9 */
  const s = await threads({}, ROWS); await s.page.emulateMedia({ reducedMotion: 'reduce' }); await s.tap(title(s)); await s.fill(); await sleep(60); const r = await s.read(() => [document.getAnimations().filter((a) => a.effect && a.effect.target && a.effect.target.closest('.c-titlepanel, .c-topbar, #messages')).length, getComputedStyle(document.querySelector('.c-titlepanel__box')).clipPath]); check('M9', r[0] === 0 && r[1].includes('-48px'), JSON.stringify(r)); await s.close();
}
{ /* M10 */
  const s = await threads({ desktop: true }, ROWS), on = () => s.read(() => { const a = document.activeElement; return [a.dataset.n || a.dataset.act || (a.matches('.c-topbar__identity-wrap') ? 'title' : a.matches('.c-composer__input') ? 'field' : a.className), getComputedStyle(a).outlineStyle]; });
  await title(s).focus(); await s.page.keyboard.press('Enter'); await sleep(60); await s.fill(); await sleep(300); const steps = [await on()]; await s.shot(join(dir, 'keys.png')); for (const k of ['ArrowDown', 'End', 'Tab', 'Shift+Tab', 'Home']) { await s.page.keyboard.press(k); steps.push(await on()); }
  await s.page.keyboard.press('Escape'); steps.push(await on()); check('M10', steps.map((x) => x[0]).join() === '6,7,new,0,new,0,title' && steps.every((x) => x[1] !== 'none'), JSON.stringify(steps)); await s.close();
}
if (other) for (const [form, o] of Object.entries({ agent: {}, person: { state: null, dark: true }, wide: { desktop: true }, room: { mode: '2', state: null } })) {
  const pics = []; for (const html of [undefined, other]) { const s = await open({ ...o, ...(html ? { html } : {}) }); await s.push('setThreads', '0'); await sleep(300); pics.push(await s.page.screenshot()); await s.close(); }
  check('M6 ' + form, pics[0].equals(pics[1]), pics.map((p) => p.length).join(' = '));
}
await browser.close();
console.log(bad.length ? 'LOOKS WRONG: ' + bad.join(', ') : 'LOOKS all as they must be'); process.exit(bad.length ? 1 : 0);
