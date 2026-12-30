/* Chat appearance with the largest text on a phone of 360 px, on the BUILT page in Chromium: BY HAND, not a pin and not in the smoke (it needs Playwright).
 *   node scripts/pins-scanfix/looks.mjs <folder for the pictures>
 * Light and dark, sizes 16 and 24, and with 24 the words of the 14 languages: nothing outside a row that scrolls is wider than the window, the two messages of the preview do not meet, the number and the slider are inside their row, the words of the preview are inside their bubbles, the pointer of the slider stands at its end.
 * Exit 1 when one is wrong. LIMITS: the Chromium of a computer, not an Android WebView or WebKit. */
import { mkdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { browser, open, sleep, root } from '../pins-smooth1/lab.mjs';
const dir = process.argv[2] || 'looks'; mkdirSync(dir, { recursive: true });
let wrong = 0;
for (const dark of [false, true]) for (const size of [16, 24]) {
  const s = await open({ shell: 'settings', width: 360, height: 780, scale: 2, dark, settle: 900 });
  await s.page.evaluate(() => { const b = [...document.querySelectorAll('button')].find((x) => /^\s*Chat appearance/.test(x.textContent || '')); b.click(); }); await sleep(700);
  await s.page.evaluate((v) => { const r = document.querySelector('.c-settings-appearance__size input[type="range"]'); r.value = String(v); r.dispatchEvent(new Event('input', { bubbles: true })); r.dispatchEvent(new Event('change', { bubbles: true })); }, size); await sleep(500);
  const seen = await s.page.evaluate(() => {
    const el = document.querySelector('.c-settings-appearance'), row = el.querySelector('.c-settings-appearance__size'), card = row.closest('.c-settings__section'), range = row.querySelector('input'), box = (n) => n.getBoundingClientRect(), c = box(card);
    const texts = [...el.querySelectorAll('.c-settings-appearance__preview *')].filter((n) => n.childElementCount === 0 && n.textContent.trim() && box(n).width);
    return { wide: document.documentElement.scrollWidth, out: [...el.querySelectorAll('*')].filter((n) => box(n).width && (box(n).right > innerWidth + 0.5 || box(n).left < -0.5) && !n.closest('.c-settings-appearance__preview') && ![...function* () { for (let p = n.parentElement; p && p !== el; p = p.parentElement) if (/auto|scroll/.test(getComputedStyle(p).overflowX) && p.scrollWidth > p.clientWidth) yield p; }()].length).length, row: [...row.children].every((n) => box(n).left >= c.left && box(n).right <= c.right), apart: [...row.children].every((n, i, a) => !i || box(a[i - 1]).right <= box(n).left + 0.5),
      preview: texts.filter((n) => { const b = n.closest('[class*="bubble"]') || n.closest('.c-settings-appearance__preview'); return box(n).right > box(b).right + 0.5 || box(n).left < box(b).left - 0.5; }).length, apartBubbles: Math.round(box(el.querySelector('.c-settings-appearance__bubble[data-side="sent"]:not(.c-settings-appearance__bubble--more)')).top - box(el.querySelector('.c-settings-appearance__bubble[data-side="received"]')).bottom), font: getComputedStyle(el.querySelector('.c-settings-appearance__bubble')).fontSize, height: el.querySelector('.c-settings-appearance__preview').clientHeight, number: row.querySelector('output').textContent, name: range.getAttribute('aria-valuetext'), at: getComputedStyle(range).getPropertyValue('--p').trim() };
  });
  const good = seen.wide <= 360 && !seen.out && seen.row && seen.apart && !seen.preview && seen.number === String(size) && seen.name === size + ' px' && Math.abs(parseFloat(seen.at) - (size === 24 ? 100 : 33.33)) < 0.1 && seen.apartBubbles >= 7 && seen.font === size + 'px' && !s.errs.length;
  if (!good) wrong++; console.log((good ? 'ok    ' : 'WRONG ') + (dark ? 'dark ' : 'light ') + size + ' ' + JSON.stringify(seen) + ' ' + JSON.stringify(s.errs));
  if (size === 24) for (const l of 'cn-cn de-de es-co fr-fr id-id it-it ja-jp lt-lt pt-br ru-ru sl-si sq-al sr-sp'.split(' ')) {
    const t = JSON.parse(readFileSync(join(root, 'src/strings/' + l + '.json'), 'utf8'));
    const gap = await s.page.evaluate(async ([a, b]) => { const [x, y] = ['received', 'sent'].map((k) => document.querySelector('.c-settings-appearance__bubble[data-side="' + k + '"]:not(.c-settings-appearance__bubble--more)')); x.children[1].textContent = a; y.children[0].textContent = b; await new Promise((r) => setTimeout(r, 120)); return Math.round(y.getBoundingClientRect().top - x.getBoundingClientRect().bottom); }, [t.previewIncoming, t.previewOutgoing]);
    if (gap < 7) wrong++; console.log((gap < 7 ? 'WRONG ' : 'ok    ') + l + ' the space between the two messages: ' + gap + ' px');
  }
  await s.page.screenshot({ path: join(dir, (dark ? 'dark-' : 'light-') + size + '.png') }); await s.close();
}
await browser.close(); process.exit(wrong ? 1 : 0);
