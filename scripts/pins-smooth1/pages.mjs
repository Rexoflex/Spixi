/* The names and the digits of the lists on the BUILT shells, in the font of today and in a stand-in with the weights 400, 500 and 700 only. NOT in
 * smoke; by hand:
 *   PLAYWRIGHT_MODULE=<playwright/index.mjs> node scripts/pins-smooth1/pages.mjs --base <the html folder of the base> --font <folder with
 *     montserrat-latin-{400,500,700}-normal.woff2> [--out <folder for pictures>]
 *   no row gets higher · no name is cut earlier · the amounts end on one straight line · a running number has one width
 * Exit 1 on a miss. LIMITS: lab.mjs; the stand-in is Montserrat, not the font of a phone. */
import { readFileSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { open, sleep, browser, NOW, PEER, ADDRESS, hex, root } from './lab.mjs';
const arg = (n) => { const i = process.argv.indexOf(n); return i > -1 ? process.argv[i + 1] : ''; };
const base = arg('--base'), fonts = arg('--font'), out = arg('--out'), html = join(root, 'Spixi/Resources/Raw/html');
if (!base || !fonts) { console.error('usage: pages.mjs --base <html folder> --font <folder>'); process.exit(2); }
if (out) mkdirSync(out, { recursive: true });
const face = [400, 500, 700].map((w) => '@font-face { font-family: Stand; font-weight: ' + w + '; src: url(data:font/woff2;base64,' + readFileSync(join(fonts, 'montserrat-latin-' + w + '-normal.woff2')).toString('base64') + ') format("woff2"); }').join('\n');
const FONTS = [['today', ''], ['standin', face + '\n:root, :root[data-desktop] { --font-ui: Stand, sans-serif !important; }']];
let good = 0, bad = 0;
const ok = (c, m) => { if (c) good++; else { bad++; console.log('MISS ' + m); } };

const NAMES = ['Ana Kovač', 'Jonas Weber', 'Mira Novak', 'Aleksandra Konstantinopoulou-Müller', 'Lea Horvat', 'Tomaž Kranjc', 'Ivana Petrović', 'Luka Zupan'];
const FILES = ['IMG_20261101_120400.jpg', 'report-2026.pdf', 'notes.txt', 'archive.zip', 'contract with a long name for the row.docx', 'scan_0007.png'];
const home = [['selectTab', 'tab1'], ['setAddress', ADDRESS], ['setHideBalance', 'False'], ['setCaps', 'composeSend,hints,updateHelp,hintHelp'], ['setBalance', '1234.56789012', '345.67', 'Me'], ['showWarning', '']];
const contacts = NAMES.map((n, i) => ['addContact', 'addr' + hex(0xc000 + i, 44), n, '', i % 3 ? 'False' : 'True', '0', 'contact', '']);
const click = (q) => async (s) => { await s.read((x) => document.querySelector(x).click(), q); await sleep(700); };
const hub = [['setCaps', 'settingsApply,downloadsInline'], ['setNickname', 'Ana Kovač'], ['setVersion', '0.9.30'], ['setAddress', ADDRESS]];
const PAGES = [
  { id: 'wallet', shell: 'index', rows: '.c-txlist-item', names: '.c-txlist-item__name', ends: '.c-txlist-item__amount', then: async (s) => { await click('.c-bottomnav__item[data-id="wallet"]')(s); await s.push('clearPaymentActivity', 'all'); for (let i = 0; i < 9; i++) await s.push('addPaymentActivity', hex(0xdead0000 + i), String(i % 2), i % 4 === 3 ? '1' + hex(0xabcdef + i * 7919, 40).replace(/0/g, 'x') : NAMES[i % 8], String(NOW - i * 5400), (411.111111 / (i + 1)).toFixed(8), (17.71 * i).toFixed(2), i ? 'true' : 'false'); await s.push('clearPaymentActivityDone'); await sleep(700); }, push: home },
  { id: 'apps', shell: 'index', rows: '.c-app-item', names: '.c-app-item__name', then: click('.c-bottomnav__item[data-id="apps"]'), push: [...home, ['clearApps'], ...['Two lists', 'Whiteboard', 'Chess', 'A mini app with a very long name for one row', 'Split the bill'].map((n, i) => ['addApp', 'app' + i, n, '', 'Example', 'True', i % 2 ? 'True' : 'False']), ['clearAppsDone']] },
  { id: 'contacts', shell: 'index', rows: '.c-contacts__row', names: '.c-contacts__name', then: click('#fab'), push: [...home, ['clearContacts'], ...contacts] },
  { id: 'howto', shell: 'settings', rows: '.c-settings-links__row', names: '.c-settings-links__label', then: click('.c-settings__row[data-setting-key="howto"]'), push: hub },
  { id: 'downloads', shell: 'settings', rows: '.c-settings-dl__row', names: '.c-file-name', then: async (s) => { await click('.c-settings__row[data-setting-key="downloads"]')(s); await s.push('clearFiles'); for (let i = 0; i < FILES.length; i++) await s.push('addFile', FILES[i], String(NOW - i * 7200), String(18000 + i * 93117)); await sleep(700); }, push: hub },
  { id: 'chatinfo', shell: 'contact_details', rows: '.c-txlist-item', names: '.c-txlist-item__name', ends: '.c-txlist-item__amount', then: click('.c-chat-info__txs-toggle'), push: [['setContext', 'chat'], ['setRelation', 'contact'], ['setCaps', 'composeSend'], ['setAddress', PEER], ['setNickname', 'Ana Kovač'], ['clearRecentActivity'], ...[0, 1, 2, 3, 4].map((i) => ['addPaymentActivity', hex(0xbeef00 + i), i % 2 ? 'Received' : 'Sent', String(NOW - i * 86400), (11.11 * (i + 1)).toFixed(8), 'true', i % 2 ? 'in' : 'out'])] },
];
const look = (s, p) => s.read(([rows, names, ends]) => {
  const vis = (q) => (q ? [...document.querySelectorAll(q)].filter((n) => n.getClientRects().length) : []);
  return { rows: vis(rows).map((n) => +n.getBoundingClientRect().height.toFixed(2)), cut: vis(names).map((n) => n.scrollWidth - n.clientWidth), weight: [...new Set(vis(names).map((n) => getComputedStyle(n).fontWeight))].join(), ends: vis(ends).map((n) => +n.getBoundingClientRect().right.toFixed(2)) };
}, [p.rows, p.names, p.ends || '']);

for (const [fname, css] of FONTS) for (const width of [412, 320]) for (const p of PAGES) {
  const got = {};
  for (const [side, dir] of [['base', base], ['new', html]]) for (const dark of width === 412 ? [false, true] : [false]) {
    const s = await open({ shell: p.shell, html: dir, push: p.push, css, dark, width, height: 860, scale: out ? 2 : 1 });
    if (p.then) await p.then(s);
    if (!dark) got[side] = await look(s, p);
    if (out && width === 412) await s.page.screenshot({ path: join(out, [p.id, fname, dark ? 'dark' : 'light', side].join('-') + '.png'), animations: 'disabled' });
    ok(!s.errs.length, p.id + ' page error ' + s.errs); await s.close();
  }
  const a = got.base, b = got.new, at = p.id + ', ' + fname + ', ' + width + ' px: ';
  ok(b.rows.length > 1 && a.rows.join() === b.rows.join(), at + 'the rows keep their heights — ' + a.rows + ' / ' + b.rows);
  ok(b.cut.every((c, i) => c <= Math.max(0, a.cut[i])), at + 'no name is cut earlier — ' + a.cut + ' / ' + b.cut);
  ok(b.weight === '500', at + 'the weight of the names is ' + a.weight + ' → ' + b.weight);
  if (p.ends) ok(new Set(b.ends).size === 1, at + 'the amounts end on one line — ' + b.ends);
  console.log('done ' + at + b.rows.length + ' rows, weight ' + a.weight + ' → ' + b.weight + ', cut before ' + a.cut.filter((c) => c > 0).length + ', now ' + b.cut.filter((c) => c > 0).length);
}

/* a running number: the text of each rule of base.css, with the digits 1 and 8 */
{
  const s = await open({ shell: 'chat', html, css: FONTS[1][1], push: [] });
  await s.read(() => Promise.all([400, 500, 700].map((x) => document.fonts.load(x + ' 16px Stand'))));
  const w = await s.read(() => ['c-callbar__state', 'c-callscreen__state', 'c-composer__rec-time', 'c-composer__counter', 'c-voice__time', 'c-scanprog__pct', 'c-amount__row', 'c-tipsheet__custom', 'c-chatlist-item__time'].map((c) => {
    const n = document.createElement('span'); n.className = c; n.style.cssText = 'position:absolute;display:inline-block;width:auto;min-width:0;max-width:none;white-space:pre'; document.body.append(n);
    const at = (t) => { n.textContent = t; return n.getBoundingClientRect().width; }, r = [c, at('11:11'), at('48:08')]; n.remove(); return r;
  }));
  for (const [c, x, y] of w) { const runs = c !== 'c-chatlist-item__time'; ok(runs ? Math.abs(x - y) < 0.1 : y - x > 1, c + ': 11:11 is ' + x.toFixed(2) + ', 48:08 is ' + y.toFixed(2)); }
  console.log('a running number: ' + w.map(([c, x, y]) => c + ' ' + x.toFixed(1) + '/' + y.toFixed(1)).join(' · ')); await s.close();
}
await browser.close();
console.log((bad ? 'FAIL ' : 'PASS ') + good + ' ok, ' + bad + ' missed');
process.exit(bad ? 1 : 0);
