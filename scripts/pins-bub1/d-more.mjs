/* bub1, the three dots beside a message on the computer (ruling 3107): the BUILT chat.html in jsdom. Breaks: breaks.mjs.
 *   M1 every kind of row with a menu gets the button when the mouse comes, also with no Reply (C# never said `reply`) and beside Retry; a call card has none; a phone has none; one
 *      button on a row, a named one; sent rows have it before the bubble · M2 it opens the SAME menu as a right click on the bubble: one menu, also after a second click, the same lines, at the same place, Reply first where there is one, the action
 *      goes to that message; the focus goes in and comes back at Escape; a mouse press takes no focus from the message field; the lifted row's button takes no click (its rule) · M3 the keyboard: Tab finds the button of the row that has the focus and of no other; it opens the
 *      menu; a render in between keeps the focus on the button of that message · M4 the double click still starts a reply, and the button does not.
 * LIMITS: jsdom has no layout: the place beside the bubble and beside Retry is measured in Chrome (the review brief). Enter and Space on a real <button> are the browser's click. */
import { bubKit } from './kit.mjs';
export default async function (h) {
  const { ok, sleep } = h, K = bubKit(h);
  const ROWS = [K.text('m1', { text: 'theirs' }), K.text('m2', { text: 'mine', me: 1 }), K.pay('m3', { tx: 'x1' }), K.file('m4'), K.file('m5', { name: 'p.jpg', me: 1, done: 1, pct: 100 }), K.app('m6'), K.text('m7', { text: 'x', voice: '9000' }), K.text('m8', { text: 'https://media.tenor.com/abc/x.gif' }), K.text('m9', { text: 'failed', me: 1, fail: 1 }), K.call('c1', { text: 'Missed call', dec: 1, missed: 1 })];
  const IDS = ['m1', 'm2', 'm3', 'm4', 'm5', 'm6', 'm7', 'm8', 'm9', 'c1'];
  const over = (s, id) => { const E = s.W.PointerEvent || s.W.MouseEvent, t = s.row(id).querySelector('.c-bubble, .c-tcard, .c-fbubble, .c-mbubble'), e = new E('pointerover', { bubbles: true }); if (!e.pointerType) Object.defineProperty(e, 'pointerType', { value: 'mouse' }); t.dispatchEvent(e); return s.row(id).querySelectorAll(':scope > .c-bubble-row__more'); };
  const desk = { mobile: false, before: (x) => { x.d.documentElement.setAttribute('data-desktop', ''); } };
  const lines = (s) => [...s.d.querySelectorAll('.c-msgmenu')].map((m) => [...m.querySelectorAll('.c-msgmenu__item')].map((b) => b.textContent.trim()).join('/')).join(' && ');
  /* where the menu stands: at its row (a right click), not in the middle over a dark page */
  const place = (s) => { const m = s.d.querySelector('.c-msgmenu').closest('.c-sheet'), c = s.d.querySelector('.c-scrim'); return [m.dataset.dtAnchor, m.style.left, c && c.dataset.dtClear !== undefined, (s.d.querySelector('[data-dt-ctx-source]') || { dataset: {} }).dataset.msgid].join(); };
  const esc = async (s) => { (s.d.activeElement || s.d.body).dispatchEvent(new s.W.KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true })); for (let i = 0; i < 40 && s.d.querySelector('.c-msgmenu'); i++) await sleep(50); };
  {
    const s = await K.open(ROWS, { ...desk, caps: 'edit,resend,mediaAutoOff' }), got = {}, order = {};
    for (const id of IDS) { over(s, id); const b = over(s, id); got[id] = b.length; if (b.length) { const k = [...s.row(id).children]; order[id] = k.indexOf(b[0]) < k.findIndex((n) => n.matches('.c-bubble, .c-bubble-line, .c-tcard, .c-fbubble, .c-fbubble__pair, .c-mbubble-anchor') || n.querySelector('.c-bubble')) ? 'before' : 'after'; } }
    const b = s.row('m1').querySelector('.c-bubble-row__more') || s.d.createElement('i'), name = [b.tagName, b.type, b.getAttribute('aria-label'), b.title, s.glyph(b)].join(), retry = !!s.row('m9').querySelector('.c-bubble-retry');
    const p = await K.open(ROWS.slice(0, 2)); p.d.documentElement.removeAttribute('data-desktop'); const phone = over(p, 'm1').length + over(p, 'm2').length; p.W.close();
    ok(IDS.every((id) => got[id] === (id === 'c1' ? 0 : 1)) && ['m2', 'm5', 'm9'].every((id) => order[id] === 'before') && ['m1', 'm3', 'm4', 'm6', 'm7', 'm8'].every((id) => order[id] === 'after') && name === 'BUTTON,button,More options,More options,dots' && retry && !phone,
      'bub1 (M1): every row with a menu gets the three dots on the computer, also with no Reply; a phone gets none — ' + JSON.stringify({ got, order, name, retry, phone }));
    s.W.close();
  }
  {
    const s = await K.open(ROWS, desk), diff = [], heads = {};
    for (const id of IDS.slice(0, 9)) {
      const t = s.row(id).querySelector('.c-bubble, .c-tcard, .c-fbubble, .c-mbubble');
      t.dispatchEvent(new s.W.MouseEvent('pointerdown', { bubbles: true, button: 2 })); t.dispatchEvent(new s.W.MouseEvent('contextmenu', { bubbles: true, cancelable: true })); await sleep(40);
      const right = lines(s) + ' ' + place(s); await esc(s);
      const b = over(s, id)[0]; b.focus(); b.click(); await sleep(60); b.click(); await sleep(40); const dots = lines(s) + ' ' + place(s), inside = !!s.d.activeElement.closest('.c-sheet'); await esc(s);
      heads[id] = dots.split('/')[0];
      if (dots !== right || !dots || / && /.test(dots) || !inside || s.d.activeElement !== b || s.d.querySelector('.c-msgmenu')) diff.push([id, right, dots, inside, s.d.activeElement.className].join(' | '));
    }
    over(s, 'm3')[0].click(); await sleep(60); [...s.d.querySelectorAll('.c-msgmenu__item')].find((x) => x.textContent.trim() === 'Delete').click(); await sleep(400);
    const del = s.verbs(/deleteMessage/).join('+') + (s.d.querySelector('.c-modal') ? 'asks' : '');
    ok(!diff.length && Object.values(heads).every((x) => x === 'Reply') && /^(ixian:contextAction:deleteMessage:m3|asks)$/.test(del), 'bub1 (M2): the three dots open the menu of a right click, one time; the focus goes in and comes back — ' + JSON.stringify({ diff, heads, del }));
    s.W.close();
  }
  {
    const s = await K.open(ROWS.slice(0, 4), desk); s.d.hasFocus = () => true;
    const stops = () => [...s.d.querySelectorAll('.c-bubble-row__more')].filter((b) => b.tabIndex === 0).map((b) => b.closest('[data-msgid]').dataset.msgid).join();
    s.row('m1').focus(); await sleep(30); const a = stops(); s.row('m3').focus(); await sleep(30); const b = stops();
    const dots = s.row('m3').querySelector('.c-bubble-row__more'); dots.focus(); dots.click(); await sleep(60); const open = lines(s) + ' ' + (s.d.querySelector('[data-menu-lift]') || { dataset: {} }).dataset.msgid; await esc(s); const back = s.d.activeElement === dots;
    s.push(...K.text('m0', { text: 'new' })); await sleep(300); const kept = s.d.activeElement, keep = [kept.className, kept.closest('[data-msgid]') && kept.closest('[data-msgid]').dataset.msgid, kept !== dots].join();
    ok(a === 'm1' && b === 'm3' && /^Reply\/.* m3$/.test(open) && back && keep === 'c-bubble-row__more,m3,true', 'bub1 (M3): with the keyboard the three dots of the row that has the focus are one Tab away, and only those — ' + JSON.stringify({ a, b, open, back, keep }));
    s.W.close();
  }
  {
    const s = await K.open(ROWS.slice(0, 2), desk), strip = () => !!s.d.querySelector('.c-composer__ctx');
    over(s, 'm1')[0].click(); await sleep(60); await esc(s); const dots = strip();
    const press = new s.W.MouseEvent('mousedown', { bubbles: true, cancelable: true }); over(s, 'm1')[0].dispatchEvent(press);
    over(s, 'm2')[0].click(); await sleep(60); const line = s.d.querySelector('.c-msgmenu .c-msgmenu__item'); line.dispatchEvent(new s.W.MouseEvent('click', { bubbles: true, cancelable: true, detail: 2 })); await sleep(60);
    const calm = !!s.d.querySelector('.c-msgmenu') && !strip(); await esc(s);
    const held = press.defaultPrevented, reveal = [...s.d.styleSheets].flatMap((sh) => { const out = []; const walk = (rs) => { for (const r of rs) { if (r.cssRules && !r.selectorText) walk(r.cssRules); else if (r.selectorText && /c-bubble-row__more/.test(r.selectorText) && r.style.getPropertyValue('pointer-events')) out.push(r.style.getPropertyValue('pointer-events')); } }; try { walk(sh.cssRules); } catch (e) {} return out; }).join();
    s.row('m1').querySelector('.c-bubble').dispatchEvent(new s.W.MouseEvent('dblclick', { bubbles: true, cancelable: true, button: 0 })); await sleep(60);
    ok(!dots && strip() && calm && held && reveal === 'none,inherit,inherit', 'bub1 (M4): a double click still starts the reply; the button opens the menu only; a mouse press on it takes no focus from the field; on the lifted row it takes no click; the second click of a double click runs no line — ' + JSON.stringify([dots, strip(), calm, held, reveal]));
    s.W.close();
  }
}
