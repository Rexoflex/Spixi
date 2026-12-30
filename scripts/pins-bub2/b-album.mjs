/* The album: one size from the first photo to the last. The BUILT chat.html in jsdom. Breaks: breaks.mjs.
 *   A1 the first live photo of four: a mosaic of four, three quiet places, no cell moves when a photo comes (its place becomes its cell, by the number of the photo, also out of order) · A2 one button in the
 *   middle: number and size, one tap asks for each waiting photo once; then the ring, "0 of 4" to "4 of 4" (here: gone), its value for a screen reader; Paused; a photo tapped alone has its own ring · A3 a wrong
 *   count: the places go after 120 s, one time · A4 no places: a chat that is opened later, my own album, the switch off (no cap `albumGeo`) · A5 one, two and ten photos, eleven · A6 the button's right click opens
 *   the menu of the first photo; a caption stays under the photos; another chat starts with nothing
 *   · A7 photos of the album that were stored before, or that come in a load, are never a place too, nor is a deleted one · A8 a photo whose sender went away does not take the button from the others; a photo that
 *   was tapped alone stays alone after a load, and one that ran before the chat was opened again; a second tap counts its own photos · A9 when C# loads by itself the ring counts the album from its first photo, with no button and no gap between two photos; the keys go on when the button goes.
 * LIMITS: jsdom has no layout: the measured size (288 by 236 from the first to the last photo) is of Chrome, docs/review-brief-bub2.md. The 120 s are a moved clock. */
import { photoKit } from './kit.mjs';
export default async function (h) {
  const { ok } = h, K = photoKit(h), J = JSON.stringify;
  const come = (s, id, i, o = {}) => s.push(...K.photo(id, { i, ...o }));
  const ring = (s) => { const g = s.grid() || {}; return g.load + ' ' + g.text; };
  const order = (s) => [...s.d.querySelectorAll('.c-mgrid > .c-mgrid__cell')].map((c) => (c.matches('.c-mgrid__place') ? '_' : (/IMG_(\w+)\./.exec(c.querySelector('.c-mbubble').getAttribute('aria-label')) || [])[1])).join();
  const none = (s) => s.d.createElement('i');   // a broken page gives a red row, not a stop
  const geo = (s) => { const g = s.d.querySelector('.c-mgrid') || none(s); return g.getAttribute('style') + [...g.querySelectorAll('.c-mgrid__cell')].map((c) => c.dataset.row).join(''); };
  const load = (s) => s.d.querySelector('.c-mgrid__load') || none(s);
  {
    const s = await K.open([K.text('t1', { text: 'hi' })]), got = {};
    come(s, 'b02', 2); await s.wait(60); got.one = s.g() + ' ' + order(s); const size = geo(s), place = s.d.querySelector('.c-mgrid__place') || none(s); got.quiet = String(place.getAttribute('aria-hidden')) + place.querySelectorAll('button').length + s.d.querySelectorAll('.c-mbubble__time').length;
    come(s, 'b00', 0); come(s, 'b03', 3); await s.wait(60); got.three = s.g() + ' ' + order(s); got.same = geo(s) === size; come(s, 'b01', 1); await s.wait(60); got.four = s.g() + ' ' + order(s); got.still = geo(s) === size;
    ok(J(got) === J({ one: '4,4,3,wait,1 photo · 2.3 MB _,_,b02,_', quiet: got.quiet.startsWith('true0') ? got.quiet : 'true0', three: '4,4,1,wait,3 photos · 6.9 MB b00,_,b02,b03', same: true, four: '4,4,0,wait,4 photos · 9.2 MB b00,b01,b02,b03', still: true }), 'bub2 (A1): the album has its size from the first photo on — ' + J(got));
    s.sent.length = 0; load(s).click(); if (load(s).matches('button')) load(s).click(); const g2 = {}; g2.asked = (await s.out(/acceptfile/i)).split(',').length; g2.run = s.g(); g2.role = [load(s).getAttribute('role'), load(s).getAttribute('aria-valuetext'), load(s).getAttribute('aria-label')].join();
    s.push('updateFile', 'fb01', '40', 'False'); s.push('updateFile', 'fb00', '100', 'True'); await s.wait(60); g2.one = s.g() + ' ' + load(s).getAttribute('aria-valuenow'); for (const id of ['b01', 'b02']) s.push('updateFile', 'f' + id, '100', 'True'); await s.wait(60); g2.three = s.g();
    s.push('updateFile', 'fb03', '100', 'True'); await s.wait(60); g2.all = s.g(); g2.still = geo(s) === size;
    ok(J(g2) === J({ asked: 4, run: '4,4,0,run,0 of 4', role: 'progressbar,0 of 4,Loading', one: '4,4,0,run,1 of 4 1', three: '4,4,0,run,3 of 4', all: '4,4,0,,', still: true }), 'bub2 (A2): one button, then one ring that counts — ' + J(g2));
    s.W.close();
  }
  {
    const s = await K.open([]), got = {}; for (const i of [0, 1, 2, 3]) come(s, 'b0' + i, i); await s.wait(60); s.sent.length = 0;
    s.tap('b01'); got.alone = (await s.out(/acceptfile/i)).split(',').length + ' ' + s.g() + ' ' + s.d.querySelectorAll('.c-mgrid__cell[data-alone]').length; s.push('updateFile', 'fb01', '30', 'False'); await s.wait(60); got.ticks = s.g(); load(s).click(); got.rest = (await s.out(/acceptfile/i)).split(',').length + ' ' + s.g();
    for (const id of ['b00', 'b02', 'b03']) s.push('updateFile', 'f' + id, '100', 'True'); await s.wait(60); got.end = s.g() + s.d.querySelectorAll('.c-mgrid__cell[data-alone]').length;
    ok(J(got) === J({ alone: '1 4,4,0,wait,4 photos · 9.2 MB 0', ticks: '4,4,0,wait,3 photos · 6.9 MB', rest: '3 4,4,0,run,0 of 3', end: '4,4,0,,1' }), 'bub2 (A2b): a photo that was tapped alone is not of the ring — ' + J(got)); s.W.close();
  }
  {
    const s = await K.open([K.text('t1', { text: 'hi' })]), got = {}, D = s.W.Date.now, real = s.W.setTimeout, late = []; s.W.setTimeout = (fn, ms, ...a) => (ms >= 120000 ? late.push(fn) : real.call(s.W, fn, ms, ...a));
    const grids = () => [...s.d.querySelectorAll('.c-mgrid')].map((g) => g.dataset.n + '/' + g.querySelectorAll('.c-mgrid__place').length).join();
    come(s, 'b00', 0); come(s, 'b01', 1); await s.wait(60); got.before = grids() + ' ' + late.length;
    s.W.Date.now = () => D() + 119000; come(s, 'b02', 2); await s.wait(60); got.at119 = grids(); s.W.Date.now = () => D() + 121000; late[0](); await s.wait(60); got.at121 = grids();
    come(s, 'b03', 3); await s.wait(60); got.late = grids() + ' ' + late.length;
    ok(J(got) === J({ before: '4/2 1', at119: '4/1', at121: '3/0', late: '4/0 1' }), 'bub2 (A3): a photo that never came keeps its place for 120 s, not longer — ' + J(got)); s.W.close();
  }
  {
    const got = {}, two = [K.photo('b00', { i: 0 }), K.photo('b01', { i: 1 })];
    let s = await K.open(two); got.later = s.g(); s.W.close();
    s = await K.open([]); for (const i of [0, 1]) s.push(...K.photo('b0' + i, { i, me: 1, done: 1 })); await s.wait(60); got.mine = s.g(); s.W.close();
    s = await K.open([], { caps: K.CAPS.replace(',albumGeo', '') }); s.push(...K.photo('b00', { i: 0 })); await s.wait(60); got.off1 = s.g(); s.push(...K.photo('b01', { i: 1 })); await s.wait(60); got.off2 = s.g(); s.W.close();
    ok(J(got) === J({ later: '2,2,0,wait,2 photos · 4.6 MB', mine: '2,2,0,,', off1: 'none', off2: '2,2,0,wait,2 photos · 4.6 MB' }), 'bub2 (A4): places only while an album comes in, and only with the switch — ' + J(got));
  }
  {
    const got = {}; for (const [n, stated] of [[1, 1], [2, 2], [10, 10], [11, 11], [3, 99]]) { const s = await K.open([]); for (let i = 0; i < n; i++) s.push(...K.photo('b' + String(i).padStart(2, '0'), { i, n: stated })); await s.wait(60); got[n + '/' + stated] = s.g(); s.W.close(); }
    ok(J(got) === J({ '1/1': 'none', '2/2': '2,2,0,wait,2 photos · 4.6 MB', '10/10': '10,10,0,wait,10 photos · 23 MB', '11/11': 'none', '3/99': 'none' }), 'bub2 (A5): one to ten photos; a count that no sender of ours can name is no album — ' + J(got));
  }
  {
    const s = await K.open([]); for (const i of [0, 1, 2]) come(s, 'b0' + i, i, { n: 3, cap: 'ca' }); s.push(...K.text('ca', { text: 'Lunch' })); await s.wait(60); const got = {};
    got.caption = s.d.querySelectorAll('.c-mgrid').length + ' ' + /Lunch/.test(s.d.querySelector('.c-mgrid').parentNode.textContent) + ' ' + !!s.row('ca'); load(s).dispatchEvent(new s.W.MouseEvent('contextmenu', { bubbles: true, cancelable: true, clientX: 9, clientY: 9 })); await s.wait(80); got.menu = !!s.d.querySelector('.c-msgmenu');
    s.key('Escape'); await s.wait(300); s.push('onChatScreenReady', 'addrOther'); s.push('clearMessages', 'false'); s.push('messagesDone'); come(s, 'c01', 1, { n: 3 }); await s.wait(80); got.next = s.g() + ' ' + order(s);
    ok(J(got) === J({ caption: '1 true false', menu: true, next: '3,3,2,wait,1 photo · 2.3 MB _,c01,_' }), 'bub2 (A6): the caption, the menu under the button, another chat — ' + J(got)); s.W.close();
  }
  {
    const got = {}, s = await K.open([K.photo('b00', { i: 0 }), K.photo('b01', { i: 1 })]); come(s, 'b02', 2); await s.wait(60); got.mixed = s.g() + ' ' + order(s); come(s, 'b03', 3); await s.wait(60); got.all = s.g(); s.push('deleteMessage', 'b03'); await s.wait(60); got.deleted = s.g(); s.W.close();
    const f = await K.open([]); come(f, 'b00', 0); await f.wait(60); f.push('clearMessages', 'false'); for (const i of [0, 1]) f.push(...K.photo('b0' + i, { i })); f.push('messagesDone'); await f.wait(80); got.load = f.g() + ' ' + order(f); f.W.close();
    ok(J(got) === J({ mixed: '4,4,1,wait,3 photos · 6.9 MB b00,b01,b02,_', all: '4,4,0,wait,4 photos · 9.2 MB', deleted: '3,3,0,wait,3 photos · 6.9 MB', load: '4,4,2,wait,2 photos · 4.6 MB b00,b01,_,_' }), 'bub2 (A7): a photo that is here is never a place too — ' + J(got));
  }
  {
    const got = {}, s = await K.open([K.photo('b00', { i: 0, transfer: 'paused:40' }), ...[1, 2, 3].map((i) => K.photo('b0' + i, { i }))]); got.away = s.g(); await s.out(/./); load(s).click(); got.asks = (await s.out(/acceptfile/i)).split(',').length + ' ' + s.g(); s.W.close();
    const a = await K.open([0, 1, 2].map((i) => K.photo('b0' + i, { i, n: 3 }))); a.tap('b01'); a.push('updateFile', 'fb01', '30', 'False'); await a.wait(60); a.push('clearMessages', 'false'); for (const i of [0, 1, 2]) a.push(...K.photo('b0' + i, { i, n: 3 })); a.push('messagesDone'); a.push('updateFile', 'fb01', '40', 'False'); await a.wait(80); got.alone = a.g() + ' ' + a.d.querySelectorAll('.c-mgrid__cell[data-alone]').length; a.W.close();
    const o = await K.open([K.photo('b00', { i: 0, transfer: 'live:30' }), ...[1, 2, 3].map((i) => K.photo('b0' + i, { i }))]); got.opened = o.g(); o.W.close();
    const w = await K.open([0, 1].map((i) => K.photo('b0' + i, { i }))); load(w).click(); for (const i of [2, 3]) w.push(...K.photo('b0' + i, { i })); for (const i of [0, 1]) w.push('updateFile', 'fb0' + i, '100', 'True'); await w.wait(60); got.rest = w.g(); load(w).click(); await w.wait(60); got.second = w.g(); w.W.close();
    ok(J(got) === J({ away: '4,4,0,wait,3 photos · 6.9 MB', asks: '3 4,4,0,run,0 of 4', alone: '3,3,0,wait,2 photos · 4.6 MB 1', opened: '4,4,0,wait,3 photos · 6.9 MB', rest: '4,4,0,wait,2 photos · 4.6 MB', second: '4,4,0,run,0 of 2' }), 'bub2 (A8): the photos that wait can be loaded beside one that does not come — ' + J(got));
  }
  {
    const got = [], s = await K.open([]), step = async () => { await s.wait(60); got.push(ring(s)); };
    come(s, 'b00', 0); s.push('updateFile', 'fb00', '20', 'False'); await step(); s.push('updateFile', 'fb00', '100', 'True'); await step();
    come(s, 'b01', 1); await step(); s.push('updateFile', 'fb01', '100', 'True'); come(s, 'b02', 2); come(s, 'b03', 3); await step(); for (const id of ['fb02', 'fb03']) { s.push('updateFile', id, '50', 'False'); s.push('updateFile', id, '100', 'True'); } await step(); s.W.close();
    const f = await K.open([]); come(f, 'b00', 0, { n: 2 }); come(f, 'b01', 1, { n: 2 }); await f.wait(60); load(f).focus(); load(f).click(); await f.wait(60); got.push((f.d.activeElement.getAttribute('aria-label') || '').includes('b00')); f.W.close();
    const r = await K.open([0, 1].map((i) => K.photo('b0' + i, { i, done: 1 }))); come(r, 'b02', 2); r.push('updateFile', 'fb02', '20', 'False'); await r.wait(60); got.push(ring(r)); r.W.close();
    const t = await K.open([]); come(t, 'b00', 0); await t.wait(60); load(t).click(); come(t, 'b01', 1); t.push('updateFile', 'fb01', '20', 'False'); await t.wait(60); got.push(ring(t)); t.W.close();
    ok(J(got) === J(['run 0 of 4', 'run 1 of 4', 'run 1 of 4', 'run 2 of 4', ' ', true, 'run 2 of 4', 'run 0 of 4']), 'bub2 (A9): photos that load by themselves: one ring from the first to the last — ' + J(got));
  }
}
