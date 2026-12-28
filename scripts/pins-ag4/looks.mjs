/* "Working" and Stop on the BUILT pages in Chromium: BY HAND, not a pin and not in the smoke (it needs Playwright).
 *   node scripts/pins-ag4/looks.mjs <folder> [--html <another built html folder>]
 * Pictures: the line, the button, a running stop and the two lines that a stop leaves, on a phone (light, dark, RTL, 320 px with the largest
 * text, reduced motion) and in a wide window. Measures, exit 1 when one is wrong:
 *   M1 the line is whole in the log, over the field; its label is cut and nothing scrolls sideways
 *   M2 the words on their ground have at least 4.5 : 1, the square of Stop on its disc 3 : 1
 *   M3 Stop has the place and the size of Send (44 px), also in the large field
 *   M4 the answer takes the place of the line: it is whole in view over the field, and the line is gone
 *   M5 reduced motion: nothing moves
 *   M7 a new label does not move a reader who scrolled up; one at the end stays there
 *   M6 (with --html <the pages of the base>) a chat with no state has the same pixels on both
 * LIMITS: the Chromium of a computer, not a WebView of a phone. */
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { browser, open, sleep } from '../pins-ag3/lab.mjs';
const dir = process.argv[2] || 'looks'; mkdirSync(dir, { recursive: true });
const at = process.argv.indexOf('--html'), other = at > 0 ? process.argv[at + 1] : null, bad = [];
const check = (id, good, facts) => { console.log((good ? 'ok    ' : 'WRONG ') + id + ' ' + facts); if (!good) bad.push(id); };
const CASES = { light: {}, dark: { dark: true }, rtl: { rtl: true }, small: { width: 320, height: 568, store: { 'spixi.chat.textsize': '3' } }, still: { still: true }, wide: { desktop: true }, 'wide-dark': { desktop: true, dark: true } };
const facts = (q) => {
  const rgba = (c) => { const v = document.createElement('canvas').getContext('2d'); v.canvas.width = v.canvas.height = 1; v.fillStyle = c; v.fillRect(0, 0, 1, 1); const d = v.getImageData(0, 0, 1, 1).data; return [d[0], d[1], d[2], d[3] / 255]; };
  const ground = (n) => { const st = []; for (let e = n; e; e = e.parentElement) { const c = rgba(getComputedStyle(e).backgroundColor); if (c[3] > 0) st.push(c); if (c[3] >= 0.999) break; } return st.reduceRight((b, c) => [0, 1, 2].map((i) => c[i] * c[3] + b[i] * (1 - c[3])), [255, 255, 255]); };
  const lum = (c) => { const f = c.map((v) => { const x = v / 255; return x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4; }); return 0.2126 * f[0] + 0.7152 * f[1] + 0.0722 * f[2]; };
  const n = document.querySelector(q); if (!n) return null;
  const r = n.getBoundingClientRect(), a = lum(rgba(getComputedStyle(n).color).slice(0, 3)), b = lum(ground(n));
  return { x: r.x, y: r.y, w: r.width, h: r.height, r: r.right, b: r.bottom, ratio: (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05), side: document.scrollingElement.scrollWidth - innerWidth, moving: n.getAnimations({ subtree: true }).filter((x) => x.playState === 'running').length, cut: n.scrollWidth > n.clientWidth };
};
for (const [name, { still, ...o }] of Object.entries(CASES)) {
  const s = await open({ scale: 2, ...o }), f = (q) => s.read(facts, q), W = o.width || (o.desktop ? 900 : 390);
  if (still) await s.page.emulateMedia({ reducedMotion: 'reduce' });
  const send = await f('.c-composer__action');
  const work = (...a) => s.push('setAgentWork', '1', '0', ...a);
  await work('1', name === 'small' ? 'delete_the_oldest_files…' : 'terminal', '1', '', ''); await sleep(700); await s.shot(join(dir, name + '-working.png'));
  const line = await f('.c-agent-work'), words = await f('.c-agent-work__words'), field = await f('.c-composer__field'), stop = await f('.c-composer__action');
  check('M1 ' + name, line.x >= 0 && line.r <= W + 0.5 && line.b <= field.y + 0.5 && line.side <= 0, JSON.stringify([line.x, line.r, line.b, field.y]));
  check('M2 ' + name, words.ratio >= 4.5 && stop.ratio >= 3, words.ratio.toFixed(1) + ' ' + stop.ratio.toFixed(1));
  check('M3 ' + name, Math.abs(stop.x - send.x) < 0.5 && Math.abs(stop.y - send.y) < 0.5 && stop.w === 44 && stop.h === 44, JSON.stringify([stop.x - send.x, stop.y - send.y, stop.w, stop.h]));
  if (still) check('M5 line', line.moving === 0, line.moving + ' moving');
  await s.push('addThem', 'answer', 'addrPeer', 'Atlas', '', 'All three backups are there.', String(Math.floor(Date.now() / 864e5) * 86400 - 38000), 'True', 'True', 'True', 'False', 'False'); await s.push('setAgentWork', '0'); await sleep(500);
  const text = await s.read(() => { const b = [...document.querySelectorAll('.messages > .c-bubble-row')].pop().querySelector('.c-bubble__text').getBoundingClientRect(); return [b.top, b.bottom]; });
  check('M4 ' + name, text[0] < line.b && text[1] <= field.y && !(await f('.c-agent-work')), 'the line at ' + line.y.toFixed(0) + ', the words at ' + text[0].toFixed(0));
  await work('1', 'terminal', '2', '', 'answer'); await sleep(250); await s.shot(join(dir, name + '-stopping.png'));
  const busy = await f('.c-composer__action'); if (still) check('M5 button', busy.moving === 0, busy.moving + ' moving');
  await s.page.hover('.c-composer__action'); await sleep(250); const under = await f('.c-composer__action'); check('M2 ' + name + ' busy, under the mouse', under.ratio >= 4.5, under.ratio.toFixed(1)); await s.page.mouse.move(5, 5);
  for (const note of ['stopped', 'silent']) { await work('0', '', '0', note, 'answer'); await sleep(250); await s.shot(join(dir, name + '-' + note + '.png')); const n = await f('.c-agent-note'); check('M1 ' + name + ' ' + note, n.x >= 0 && n.r <= W + 0.5 && n.b <= field.y + 0.5 && n.ratio >= 4.5, JSON.stringify([n.x, n.r, n.b, n.ratio])); }
  const top = (by) => s.read((d) => { const l = document.querySelector('.messages'); if (d) l.scrollTop = l.scrollHeight - l.clientHeight - d; return Math.round(l.scrollHeight - l.clientHeight - l.scrollTop); }, by);
  await work('1', 'one', '1', '', ''); await sleep(250); await s.page.mouse.wheel(0, 0); const end = await top(0), up = await top(120); await sleep(900); await work('1', 'two', '1', '', ''); await sleep(250); const stays = await top(0);
  check('M7 ' + name, end <= 24 && (up < 100 || stays === up), 'at the end ' + end + ', scrolled up ' + up + ', after a new label ' + stays);
  if (s.errs.length) check('errors ' + name, false, s.errs.join(' '));
  await s.close();
}
if (other) for (const [name, o] of Object.entries({ agent: {}, person: { state: null, dark: true }, wide: { desktop: true } })) {
  const pics = []; for (const html of [undefined, other]) { const s = await open({ ...o, ...(html ? { html } : {}) }); if (!html) await s.push('setAgentWork', '0'); await sleep(300); pics.push(await s.page.screenshot()); await s.close(); }
  check('M6 ' + name, pics[0].equals(pics[1]), pics.map((p) => p.length).join(' = '));
}
await browser.close();
console.log(bad.length ? 'LOOKS WRONG: ' + bad.join(', ') : 'LOOKS all as they must be'); process.exit(bad.length ? 1 : 0);
