/* The text of a row of the chats list, read from the BUILT styles.
 *   T1  phone: the name 16 / 26, the message line 15 / 22, and with the two paddings the row is 76
 *   T2  desktop keeps its own four sizes
 *   T3  the name, the message line and the column at the end read these tokens, so that they move together
 * LIMIT: it reads the text of the style sheets; what a phone draws is a walk card. Breaks: breaks.mjs in this folder. */
export default async function (h) {
  const { ok, root, readFileSync, join, stripCssComments } = h;
  const css = (n) => stripCssComments(readFileSync(join(root, n), 'utf8'));
  const tok = css('Spixi/Resources/Raw/html/spixi.tokens.css'), page = css('Spixi/Resources/Raw/html/index.html');
  const vars = (sel) => { const o = {}; for (const m of tok.matchAll(/([^{}]+)\{([^{}]*)\}/g)) if (m[1].trim() === sel) for (const d of m[2].matchAll(/(--[\w-]+):\s*([^;]+);/g)) o[d[1]] = d[2].trim(); return o; };
  const phone = vars(':root'), desk = vars(':root[data-desktop]'), px = (k) => parseFloat(phone[k]);
  const rule = (sel) => (page.match(new RegExp('(?:^|\\})\\s*' + sel.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + ' \\{([^}]*)\\}', 'm')) || [])[1] || '';
  const row = (id, what, r) => ok(Object.values(r).every(Boolean), 'lean1 (' + id + '): ' + what + ' — ' + JSON.stringify(r));
  row('T1', 'on a phone the name is 16 / 26 and the message line 15 / 22, and a row stays 76 high', {
    name: phone['--row-name-size'] === '16px' && phone['--row-name-line-height'] === '26px', text: phone['--row-text-size'] === '15px' && phone['--row-text-line-height'] === '22px',
    high: 2 * px('--row-pad-y') + px('--row-name-line-height') + px('--row-text-line-height') === 76 });
  row('T2', 'a computer keeps its own sizes of a row', {
    name: desk['--row-name-size'] === 'var(--font-size-body-lg)' && desk['--row-name-line-height'] === 'var(--line-height-body-lg)', text: desk['--row-text-size'] === 'var(--font-size-body-sm)' && desk['--row-text-line-height'] === 'var(--line-height-body-sm)' });
  const ex = rule('.c-excerpt'), nm = rule('.c-chatlist-item__name');
  row('T3', 'the lines of a row and the column at its end read the same tokens', {
    name: /font-size: var\(--row-name-size\);\s*line-height: var\(--row-name-line-height\);/.test(nm), text: /font-size: var\(--row-text-size\);\s*line-height: var\(--row-text-line-height\);/.test(ex),
    end: /min-height: calc\(var\(--row-name-line-height\) \+ var\(--row-text-line-height\)\);/.test(rule('.c-chatlist-item__right')), badges: /height: var\(--row-text-line-height\);/.test(rule('.c-chatlist-item__indicators')) });
}
