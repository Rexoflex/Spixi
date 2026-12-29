/* ==== look1 b-welcome — the first welcome screen has the picked colours (ruling 3267); the other three did not change ====
 * The scene layer out of the BUILT bundle, parsed by jsdom:
 *   w1 picked — the bubble, the three signs and their badges, the moon, its spots and its light: colours and places; no pink line; no star of the drawing touches the moon.
 *   w2 rest   — the layer without the two drawings of screen 1 is the layer of train 10 (SHA-256). A change of another screen makes this hash again.
 *   w3 edge   — the light reaches into screen 2, so the new one shows on screen 1 only (--p = 0), and the old one, with its old numbers, from screen 2 on; the moon stands in front of the
 *               stars of screen 2 on screen 1 only.
 * LIMITS: numbers and colours, not a picture. By hand on 2026-12-28 in Chromium, at rest: the pictures of screens 2 to 4 were the same bytes as before at 320, 360, 390, 412, 500 and 844 px
 * (scale 2), 1280 and 1920 px (scale 1); at 600 and 700 px, and on narrow pages with scale 1, edges were rounded another way. Deliberate breaks (#802): scripts/pins-look1/breaks.mjs. */
import { createHash } from 'node:crypto';

export default async function ({ ok, root, readFileSync, join, JSDOM }) {
  const row = (id, text, keys) => { const bad = Object.keys(keys).filter((k) => keys[k] !== true); ok(bad.length === 0, '★ look1 ' + id + ' ' + text + ' — failing: ' + JSON.stringify(bad)); };
  const m = /^ {2}welcomeLayer: \{ cls: 'wl', b: '([^']*)'/m.exec(readFileSync(join(root, 'Spixi/Resources/Raw/html/spixi.bundle.js'), 'utf8'));
  const box = new JSDOM('<div id="wl">' + (m ? m[1] : '') + '</div>').window.document.getElementById('wl');
  const air = box.querySelector('.wl-air > svg'), bubble = box.querySelector('.wl-props > svg');
  const none = { getAttribute: () => null, querySelectorAll: () => [], querySelector: () => null };
  const A = air || none, B = bubble || none, at = (e, ...n) => (e ? n.map((x) => e.getAttribute(x)).join(' ') : ''), fills = (svg, sel, n) => [...svg.querySelectorAll(sel)].map((e) => e.getAttribute(n || 'fill'));
  const stops = (svg, e) => (e ? fills(svg, '[id="' + (/url\(#([^)]+)\)/.exec(e.getAttribute('fill') || '') || [])[1] + '"] stop', 'stop-color').join(' ') : '');
  const lights = [...A.querySelectorAll('circle[r="210"]')], light = lights.find((e) => at(e, 'cx') === '257'), old = lights.find((e) => at(e, 'cx') === '195');
  const moon = A.querySelector('circle[r="75.6"]'), stars = [...A.querySelectorAll('circle')].filter((e) => at(e, 'fill') === '#fff');
  const signs = [...B.querySelectorAll('g[transform="scale(1.42)"]')], badge = [...B.querySelectorAll('circle[cx="18"]')].map((e) => at(e, 'cy', 'r', 'fill'));
  const face = [...B.querySelectorAll('path')].filter((e) => /^url\(#w0z/.test(e.getAttribute('fill') || ''));

  row('w1', 'screen 1: a blue bubble, white signs with a dark badge and a golden line, a warm moon higher and to the right', {
    bubble: face.length === 5 && face.every((e) => stops(B, e) === '#8792ff #5a5cf0') && fills(B, 'path').includes('#3a36b8'),
    signs: signs.length === 3 && signs.every((e) => at(e, 'fill') === '#fff') && fills(B, 'g[transform="scale(1.42)"] [stroke]', 'stroke').join() === '#5f64f2,#5f64f2' && fills(B, 'g[transform="scale(1.42)"] circle, g[transform="scale(1.42)"] path[fill="#5f64f2"]').join() === '#5f64f2,#5f64f2',
    badges: badge.join() === Array(3).fill('17 14 #6468f3,17 11 #241b85').join() && fills(B, 'path[d="M13.200 21.800L22.800 12.200"]', 'stroke').join() === '#ffd98a,#ffd98a,#ffd98a',
    noLine: !!m && !/L22 -22|#f0508c/.test(B.innerHTML || 'L22 -22'),
    moon: at(moon, 'cx', 'cy') === '257 76' && stops(A, moon) === '#ffeecb #ffb98f' && [...A.querySelectorAll('g[fill="#ee9a78"] circle')].map((e) => at(e, 'cx', 'cy', 'r')).join() === '218.3 47.2 10.8,293.9 27.4 7.2,308.3 74.2 11.7,202.1 86.8 5.4',
    light: at(light, 'cy') === '68' && stops(A, light) === '#ffd6b0 #ffd6b0 #ffd6b0',
    stars: stars.length === 19 && stars.every((e) => Math.hypot(e.getAttribute('cx') - 257, e.getAttribute('cy') - 76) > 75.6 + Number(e.getAttribute('r'))),
  });
  const css = (e, k) => (e ? e.style.getPropertyValue(k) : ''), z = /^--i:0;z-index:calc\(1 - var\(--p\)\)$/.test(at(air, 'style'));
  row('w3', 'the edge of screen 2: the old light there, the new one and the moon in front on screen 1 only', {
    fresh: lights.length === 2 && css(light, 'opacity') === 'calc(1 - var(--p))', kept: css(old, 'opacity') === 'var(--p)' && at(old, 'cy') === '108' && stops(A, old) === '#ffd3f2 #ffd3f2 #ffd3f2', front: z,
  });
  if (air) air.remove();
  if (bubble) bubble.remove();
  row('w2', 'the rest of the layer is the one of train 10', { hash: createHash('sha256').update(box.innerHTML).digest('hex') === '8324b633d5540fe8d2a84fde1873aac1638434de971c8767e0efbabfdf908f7a' });
}
