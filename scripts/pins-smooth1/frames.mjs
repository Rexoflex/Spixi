/* What each frame shows when a part opens or closes in its place, on the BUILT shells, with the processor four times slower. NOT in smoke; by hand:
 *   PLAYWRIGHT_MODULE=<playwright/index.mjs> node scripts/pins-smooth1/frames.mjs [--html <built html folder>] [--only <word>] [--cpu 4] [--print]
 *   way     no frame stands higher or lower than on the way from the start to the end, and none goes back
 *   long    the tasks over 50 ms after the tap are printed; compare with --html of the base
 *   howto · payments · details · add · receipt     the parts of unfold.js
 * Exit 1 on a miss. LIMITS: lab.mjs. */
import { open, record, sleep, browser, NOW, PEER, ADDRESS, hex, root } from './lab.mjs';
import { join } from 'node:path';
const arg = (n, d) => { const i = process.argv.indexOf(n); return i > -1 ? process.argv[i + 1] : d; };
const only = arg('--only', ''), html = arg('--html', join(root, 'Spixi/Resources/Raw/html')), cpu = Number(arg('--cpu', 4)), print = process.argv.includes('--print');
let good = 0, bad = 0;
const ok = (c, m) => { if (c) good++; else bad++; console.log((c ? 'ok   ' : 'MISS ') + m); };
const part = async (name, fn) => { if (!only || only === name) { console.log('== ' + name); await fn(); } };
const r1 = (v) => (v == null ? '-' : v.toFixed(1));

/* the frames after the act: from, to, the frames between, how far one is off the way, how far one goes back */
function way(rec, sel, edge = 0) {
  const v = rec.frames.filter((f) => f.t >= rec.from - 30 && f.y[sel]).map((f) => f.y[sel][edge]);
  const a = v[0], b = v[v.length - 1], up = b >= a ? 1 : -1;
  let off = 0, back = 0, step = 0;
  for (let i = 1; i < v.length; i++) {
    off = Math.max(off, (v[i] - Math.max(a, b)), (Math.min(a, b) - v[i]));
    back = Math.max(back, (v[i - 1] - v[i]) * up); step = Math.max(step, Math.abs(v[i] - v[i - 1]));
  }
  return { a, b, n: new Set(v.map((x) => Math.round(x))).size, off, back, step, dist: Math.abs(b - a) };
}
const smooth = (w) => w.off <= 1 && w.back <= 1 && (w.dist < 2 || (w.n >= 3 && w.step <= 0.8 * w.dist));
const say = (w) => r1(w.a) + ' → ' + r1(w.b) + ', ' + w.n + ' places, off ' + r1(w.off) + ', back ' + r1(w.back) + ', largest step ' + r1(w.step);
const late = (rec) => rec.long.filter(([at]) => at >= rec.from).map((x) => x[1]);
const dump = (rec, sels) => { if (!print) return; let last = ''; for (const f of rec.frames) if (f.t >= rec.from - 20) { const l = sels.map((q) => (f.y[q] ? r1(f.y[q][0]) + '/' + r1(f.y[q][1]) : '-')).join('  '); if (l !== last) console.log('      ' + Math.round(f.t - rec.from) + '  ' + l); last = l; } };
/* ── the parts of unfold.js: `rows` = what must go smoothly, `still` = what must not move ── */
async function unfolds(s, name, act, { rows = [], still = [], ms = 600 }) {
  const all = [...rows, ...still], rec = await record(s, all, act, ms); dump(rec, all);
  for (const q of rows) { const w = way(rec, q); ok(smooth(w) && w.dist > 5, name + ', ' + q + ': ' + say(w)); }
  for (const q of still) { const w = way(rec, q); ok(w.dist <= 1 && w.off <= 1, name + ', ' + q + ' stays: off ' + r1(Math.max(w.off, w.dist))); }
  console.log('     tasks over 50 ms ' + JSON.stringify(late(rec)));
  return rec;
}
const head = (n) => '.c-settings-howto__item:nth-child(' + n + ') .c-settings-howto__head';
const howto = async (o = {}) => {
  const s = await open({ shell: 'settings', html, cpu, push: [['setCaps', 'settingsApply'], ['setNickname', 'Ana'], ['setVersion', '0.9.30'], ['setAddress', ADDRESS]], ...o });
  await s.read(() => document.querySelector('.c-settings__row[data-setting-key="howto"]').click()); await sleep(600); return s;
};
await part('howto', async () => {
  const s = await howto(), shut = (n) => s.read((q) => { const p = document.querySelector(q).nextElementSibling; return p.hidden && !p.childNodes.length && !p.style.cssText && !p.inert; }, head(n));
  await unfolds(s, 'step 2 opens', () => s.tap(head(2)), { rows: [head(3), head(6)], still: [head(1), head(2)] });
  ok(await s.read((q) => { const p = document.querySelector(q).nextElementSibling; return !p.style.cssText && !!p.querySelector('svg, img') && p.getBoundingClientRect().height > 150; }, head(2)), 'step 2 has its own height at the end');
  await unfolds(s, 'step 5 opens under it, step 2 closes, nothing to scroll', () => s.tap(head(5)), { rows: [head(3), head(5), head(6)], still: [head(1), head(2)] });
  ok(await shut(2), 'step 2 is empty, hidden and has no style of the motion');
  await s.read(() => { const b = document.querySelector('.c-settings-howto .c-settings__body, .c-settings-howto'); let n = document.querySelector('.c-settings-howto__steps'); while (n && !/auto|scroll/.test(getComputedStyle(n).overflowY)) n = n.parentElement; n.scrollTop = 0; });
  await s.tap(head(1)); await sleep(500); await s.page.setViewportSize({ width: 412, height: 560 }); await sleep(300);
  const room = await s.read(() => { let n = document.querySelector('.c-settings-howto__steps'); while (n && !/auto|scroll/.test(getComputedStyle(n).overflowY)) n = n.parentElement; n.scrollTop = n.scrollHeight; return n.scrollTop; });
  await sleep(200); const tall = await s.read((q) => document.querySelector(q).nextElementSibling.getBoundingClientRect().height, head(1));
  ok(room >= tall, 'there is ' + r1(room) + ' to scroll for the ' + r1(tall) + ' of step 1');
  await unfolds(s, 'step 5 opens, step 1 closes above it, the page can scroll', () => s.tap(head(5)), { still: [head(5)] });
  const rec = await record(s, [head(6)], async () => { await s.tap(head(5)); await sleep(60); await s.read((q) => document.querySelector(q).click(), head(5)); }, 800);
  ok(way(rec, head(6)).step < 100, 'no step over 100: ' + r1(way(rec, head(6)).step)); ok(await s.read((q) => { const n = document.querySelector(q); return n.getAttribute('aria-expanded') === 'true' && !n.nextElementSibling.hidden && !n.nextElementSibling.inert; }, head(5)), 'closed and opened again: it is open');
  ok(!s.errs.length, 'no page error ' + s.errs); await s.close();
  const q = await howto({ reduced: true }); const r = await record(q, [head(3)], () => q.tap(head(2))); ok(way(r, head(3)).n === 2, 'reduced motion: at once ' + say(way(r, head(3)))); await q.close();
});
await part('payments', async () => {
  const s = await open({ shell: 'contact_details', html, cpu, push: [['setContext', 'chat'], ['setRelation', 'contact'], ['setCaps', 'composeSend,composeRequest'], ['setAddress', PEER], ['setNickname', 'Ana Kovač'], ['showIndicator', 'true', '0'], ['setContactNotifications', 'True'], ['clearRecentActivity'],
    ...[0, 1, 2, 3, 4, 5, 6].map((i) => ['addPaymentActivity', hex(0xbeef00 + i), i % 2 ? 'Received' : 'Sent', String(NOW - i * 86400), (12.5 * (i + 1)).toFixed(8), 'true', i % 2 ? 'in' : 'out'])] });
  const T = '.c-chat-info__txs-toggle', U = '.c-chat-info__danger';
  await unfolds(s, 'opens', () => s.tap(T), { rows: [U], still: [T] }); await unfolds(s, 'closes', () => s.tap(T), { rows: [U], still: [T] });
  ok(!s.errs.length && await s.read(() => document.querySelector('.c-chat-info__txs-list').hidden), 'hidden at the end, no page error ' + s.errs); await s.close();
});
const TEXT = 'A calm place for a list that two people keep together. '.repeat(9);
await part('details', async () => {
  const s = await open({ shell: 'app_details', html, cpu, push: [['init', 'Two lists', '', 'Example', TEXT, '1.0.0', 'https://example.com/app.spixi', '1.2 MB', 'SingleUser,MultiUser', 'appid.example', 'True', 'True', 'True', 'False']] });
  const M = '.c-app-details__more', T = '.c-app-details__desc', A = '.c-app-details__advanced', G = '.c-app-details__danger';
  await unfolds(s, 'Read more opens', () => s.tap(M), { rows: [M, A], still: [T] }); await unfolds(s, 'Read less', () => s.tap(M), { rows: [M, A], still: [T] });
  await s.read((q) => document.querySelector(q).scrollIntoView({ block: 'end' }), G); await sleep(200);
  const st = () => s.read((q) => { const a = document.querySelector(q), b = a.lastElementChild; return [a.open, b.hidden || !b.getClientRects().length, b.style.cssText, b.inert].join(); }, A);
  await s.page.locator(A + ' > summary').focus();
  await unfolds(s, 'Advanced opens (Enter)', () => s.page.keyboard.press('Enter'), { rows: [G], still: [A] }); ok((await st()) === 'true,false,,false', 'Advanced is open: ' + await st());
  await unfolds(s, 'Advanced closes (Space)', () => s.page.keyboard.press('Space'), { rows: [G], still: [A] }); ok((await st()) === 'false,true,,false', 'Advanced is closed: ' + await st());
  ok(!s.errs.length, 'no page error ' + s.errs); await s.close();
});
await part('add', async () => {
  const s = await open({ shell: 'app_new', html, cpu }), P = '.c-apps-add__method[data-method="link"]', W = '.c-apps-add__trust';
  await unfolds(s, 'Paste link', () => s.tap(P), { rows: [W], still: [P] });
  ok(await s.read(() => document.activeElement.className === 'c-apps-add__input' && document.querySelector('.c-apps-add__field').scrollTop === 0) && !s.errs.length, 'the focus is in the field ' + s.errs); await s.close();
});
await part('receipt', async () => {
  const T = '.c-txsheet__disclose', H = '.c-txsheet__amount';
  for (const [name, height] of [['a sheet with room', 915], ['a sheet at its height cap', 430]]) {
    const s = await open({ shell: 'index', html, cpu, height });
    await s.read(([a, id]) => window.Spixi.openTxSheet({ tx: { amount: '+12.5', name: 'Ana', address: a, txid: id, fee: '0.0001 IXI', status: 'confirmed', direction: 'in', timeText: '12:04' }, host: document.body, onExplorer() {} }), [ADDRESS, hex(7)]); await sleep(700);
    for (const k of ['opens', 'closes']) await unfolds(s, name + ', ' + k, () => s.read((q) => document.querySelector(q).click(), T), { rows: height > 800 ? [H] : [], still: [T] });
    ok(!s.errs.length, 'no page error ' + s.errs); await s.close();
  }
});
await browser.close();
console.log((bad ? 'FAIL ' : 'PASS ') + good + ' ok, ' + bad + ' missed');
process.exit(bad ? 1 : 0);
