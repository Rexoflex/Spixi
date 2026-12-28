/* The threads on the BUILT chat page in Chromium: BY HAND, not a pin and not in the smoke (it needs Playwright).
 *   node scripts/pins-agt/looks.mjs <folder> [--html <another built html folder>]
 * Pictures: the title and the panel on a phone (light, dark, RTL, 320 px with the largest text) and in a wide window (light, dark).
 * Measures, exit 1 when one is wrong: M1 every row and button is at least 44 px high and inside the panel · M2 the panel is inside the
 * window and its last row stays in view over 100 rows · M3 a name of any length leaves the arrow and the mark in view · M4 the text of
 * the rows on their ground has at least 4.5 : 1 · M5 the panel lies under the top bar, over the messages and the field.
 * With --html <the pages of the base>: M6 a chat without threads has the same pixels on both.
 * LIMITS: the Chromium of a computer, not a WebView of a phone. */
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { browser, open, sleep } from '../pins-ag3/lab.mjs';
const dir = process.argv[2] || 'looks'; mkdirSync(dir, { recursive: true });
const at = process.argv.indexOf('--html'), other = at > 0 ? process.argv[at + 1] : null;
const NOW = Math.floor(Date.now() / 864e5) * 86400 - 40000, bad = [];
const check = (id, good, facts) => { console.log((good ? 'ok    ' : 'WRONG ') + id + ' ' + facts); if (!good) bad.push(id); };
const ROWS = [
  { n: 0, name: '', unread: 0, own: true, ts: NOW, kind: '', text: 'All three backups finished last night.' },
  { n: 5, name: 'Clean up the photo disk before Friday, and tell me what you would delete', unread: 2, own: true, ts: NOW - 3600, kind: '', text: 'I found 14 GB in old exports. Shall I list them?' },
  { n: 6, name: 'Flight on Tuesday', unread: 0, own: true, ts: NOW - 90000, kind: 'file', text: '' },
  { n: 7, name: '', unread: 120, own: false, ts: NOW - 260000, kind: '', text: 'The nightly check is red: disk 91 % full.' },
];
const LONG = ROWS.concat(Array.from({ length: 96 }, (_, i) => ({ n: 100 + i, name: 'Question ' + i, unread: i % 9 ? 0 : 1, own: true, ts: NOW - 300000 - i * 7000, kind: '', text: 'Answer ' + i })));

for (const [name, o] of Object.entries({ light: {}, dark: { dark: true }, rtl: { rtl: true }, small: { width: 320, height: 568 }, wide: { desktop: true }, 'wide-dark': { desktop: true, dark: true } })) {
  const s = await open({ scale: 2, ...o, state: ['1', '0', '1', '1'] });
  if (name === 'small') await s.page.addStyleTag({ content: 'html { font-size: 200%; }' });
  await s.push('setThreads', '2', '5', ROWS[1].name, '120', '1'); await sleep(200); await s.shot(join(dir, name + '-title.png'));
  const t = await s.read(() => { const b = (q) => { const r = document.querySelector(q).getBoundingClientRect(); return [r.left, r.right, r.width]; }; return { dot: b('.c-topbar__name .chat-channel-unread-dot'), chev: b('.c-topbar__name svg'), bar: b('.c-topbar__identity-wrap') }; });
  check('M3 ' + name, t.dot[2] >= 6 && t.chev[2] >= 14 && [t.dot, t.chev].every((r) => r[0] >= t.bar[0] - 0.5 && r[1] <= t.bar[1] + 0.5), JSON.stringify(t));
  for (const [kind, rows] of [['panel', ROWS], ['long', LONG]]) {
    await s.tap(s.page.locator('.c-topbar__identity-wrap')); await sleep(120);
    await s.push('addThreads', JSON.stringify(rows), '0', kind === 'long' ? '1' : '0'); await sleep(450);
    await s.shot(join(dir, name + '-' + kind + '.png'));
    const m = await s.read(() => {
      const box = (n) => n.getBoundingClientRect(), panel = box(document.querySelector('.chat-channel-panel')), all = [...document.querySelectorAll('.c-agent-th')];
      const lum = (c) => { const f = c.map((v) => { const x = v / 255; return x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4; }); return 0.2126 * f[0] + 0.7152 * f[1] + 0.0722 * f[2]; };
      const rgba = (c) => { const v = document.createElement('canvas').getContext('2d'); v.canvas.width = v.canvas.height = 1; v.fillStyle = c; v.fillRect(0, 0, 1, 1); const d = v.getImageData(0, 0, 1, 1).data; return [d[0], d[1], d[2], d[3] / 255]; };
      const ground = (n) => { const stack = []; for (let e = n; e; e = e.parentElement) { const c = rgba(getComputedStyle(e).backgroundColor); if (c[3] > 0) stack.push(c); if (c[3] >= 0.999) break; } return stack.reduceRight((b, c) => [0, 1, 2].map((i) => c[i] * c[3] + b[i] * (1 - c[3])), [255, 255, 255]); };
      let low = [99, ''];
      for (const n of document.querySelectorAll('.c-agent-th__name, .c-agent-th__line, .c-agent-th__time, .c-agent-th__count')) { const g = ground(n), i = rgba(getComputedStyle(n).color), ink = [0, 1, 2].map((k) => i[k] * i[3] + g[k] * (1 - i[3])), a = lum(ink), b = lum(g), r = (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05); if (r < low[0]) low = [Math.round(r * 100) / 100, n.className]; }
      const last = box(document.querySelector('.c-agent-th--new')), mid = document.elementFromPoint(panel.left + panel.width / 2, panel.top + 40), field = document.querySelector('.c-composer__input').getBoundingClientRect(), on = document.elementFromPoint(field.left + 10, field.top + field.height / 2);
      return { panel: [panel.left, panel.top, panel.right, panel.bottom].map(Math.round), win: [innerWidth, innerHeight], small: Math.min(...all.map((n) => box(n).height)), out: all.filter((n) => box(n).left < panel.left - 0.5 || box(n).right > panel.right + 0.5).length, last: [last.top, last.bottom].map(Math.round), low, top: Math.round(box(document.querySelector('.c-topbar')).bottom), under: !!mid && !!mid.closest('.chat-channel-panel'), field: !!on && !!on.closest('.chat-channel-overlay') };
    });
    check('M1 ' + name + ' ' + kind, m.small >= 44 && m.out === 0, 'smallest ' + m.small + ', outside ' + m.out);
    check('M2 ' + name + ' ' + kind, m.panel[0] >= 0 && m.panel[2] <= m.win[0] && m.panel[3] <= m.win[1] && m.last[1] <= m.panel[3] + 1 && m.last[0] >= m.panel[1], JSON.stringify([m.panel, m.win, m.last]));
    check('M4 ' + name + ' ' + kind, m.low[0] >= 4.5, JSON.stringify(m.low));
    check('M5 ' + name + ' ' + kind, m.panel[1] >= m.top - 1 && m.under && m.field, JSON.stringify([m.panel[1], m.top, m.under, m.field]));
    await s.page.keyboard.press('Escape'); await sleep(400);
  }
  if (s.errs.length) check('errors ' + name, false, s.errs.join(' '));
  await s.close();
}
if (other) for (const [name, o] of Object.entries({ agent: {}, person: { state: null, dark: true }, wide: { desktop: true } })) {
  const pics = []; for (const html of [undefined, other]) { const s = await open({ ...o, ...(html ? { html } : {}) }); if (!html) await s.push('setThreads', '0'); await sleep(300); pics.push(await s.page.screenshot()); await s.close(); }
  check('M6 ' + name, pics[0].equals(pics[1]), pics.map((p) => p.length).join(' = '));
}
await browser.close();
console.log(bad.length ? 'LOOKS WRONG: ' + bad.join(', ') : 'LOOKS all as they must be'); process.exit(bad.length ? 1 : 0);
