/* ==== A NEW MESSAGE CHANGES ONE ROW OF THE CHATS LIST (patchChatRows, src/components/chats-shell.js) ====
 * On the BUILT index.html in jsdom (pins-s11/a-kit), with the pushes that C# makes: addChats for the whole list, one addChat for one chat.
 *   a1  a phone: the row of a new message goes to its place, and every OTHER element of the list is the same object as before: the first, a middle
 *       and the last row, behind a pinned one, inside the pinned ones, a request card between the rows, a draft, the same row again, two messages of
 *       one chat in one frame, a row that goes down after a delete
 *   a2  what stands open on another row stays: a swipe that is open, a long press that waits, the focus; the focus of the row that moves goes along
 *   a3  where the whole list is drawn: two chats in one frame, an open menu, a chat that a chip lets in, a chat with no row yet. The order is right
 *   a4  a desktop: the heads and their numbers keep their elements; a message for a folded part changes nothing in the list
 *   a5  equal result: 60 chats and 20 mixed events, each as one push, give the same page as the whole list of that moment: every row with its text,
 *       its order, its counts, its photo; the number on the tab and on the chips
 * Deliberate breaks: breaks.mjs, beside this file.
 * LIMITS: jsdom has no layout, so nothing here says that a row does not JUMP on the screen; the C# half is b-cs.mjs. */
import { aKit } from '../pins-s11/a-kit.mjs';
const NOW = Date.UTC(2026, 9, 14, 12, 0, 0), T = NOW / 1000;
const addr = (i) => '4Row' + String(i).padStart(3, '0') + 'abcdefghijkmnopqrstuvwxyzABCDEFGHJKLMNPQRSTUVW';
const PNG = (c) => 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk' + c + 'AAAABJRU5ErkJggg==';
/* one chat as C# keeps it, and the arguments of its row (HomePage.updateChat) */
const chat = (i, over = {}) => ({ a: addr(i), name: 'Name ' + i, t: T - 60 * (i + 1), online: false, text: 'text ' + i, type: '', unread: 0, kind: '', mention: false, ek: 'text', who: '', heart: false, photo: '', ...over });
const args = (c, typing = '') => [c.a, c.name, c.t, c.photo ? '' : 'img/spixiavatar.png', c.online, c.text, c.type, c.unread, c.kind, c.mention ? 'True' : 'False', c.ek, c.who, c.heart ? 'True' : 'False', typing].map(String);
const flushOf = (chats, requests = []) => JSON.stringify({ strs: [], items: [
  ...chats.slice().sort((x, y) => y.t - x.t).flatMap((c) => [...(c.photo ? [{ f: 'setAvatarFor', a: [c.a, c.photo] }] : []), { f: 'addChat', a: args(c).slice(0, 13) }]),
  ...requests.map((r) => ({ f: 'addRequest', a: [r.a, r.name, '', String(r.t)] }))] });

export default async function (h) {
  const { ok } = h;
  const K = aKit(h);
  const all = (r) => Object.values(r).every((x) => x === true);
  const listOf = (d) => d.querySelector('.c-chats-list');
  const key = (n) => (n.classList.contains('c-chats-section') ? 'S:' + n.dataset.section + ':' + n.dataset.count
    : n.classList.contains('c-contact-request') ? 'R:' + n.dataset.requestAddress : (n.classList.contains('c-chatlist-item') ? n : n.querySelector('.c-chatlist-item'))?.dataset.address);
  const rowOf = (d, c) => listOf(d).querySelector('.c-chatlist-item[data-address="' + c.a + '"]');
  const frame = (W) => new Promise((done) => W.requestAnimationFrame(() => W.requestAnimationFrame(() => done())));
  /* runs `act`; → what changed: the keys in order, and the keys whose element is another object now (or is new) */
  const watch = async (s, act) => {
    const before = new Map(Array.from(listOf(s.d).children).map((n) => [key(n), n]));
    await act(); await frame(s.W);
    const now = Array.from(listOf(s.d).children);
    return { order: now.map(key), other: now.filter((n) => before.get(key(n)) !== n).map(key) };
  };
  const same = (x, y) => JSON.stringify(x) === JSON.stringify(y);
  const boot = async (chats, { desktop = false, requests = [], storage = {} } = {}) => {
    const s = await K.boot('index.html', { desktop, wait: 1200, now: NOW, storage });
    s.push('addChats', flushOf(chats, requests)); await frame(s.W);
    return s;
  };
  const say = (s, c, over) => { Object.assign(c, over); s.push('addChat', ...args(c)); };
  const guard = async (name, run) => { try { await run(); } catch (e) { ok(false, name + ' threw: ' + (e && e.stack || e)); } };

  await guard('onerow1 a1', async () => {
    const C = [0, 1, 2, 3, 4, 5].map((i) => chat(i)), R = { a: addr(90), name: 'Rita', t: T - 150 };
    const s = await boot(C, { requests: [R], storage: { 'spixi.pins': JSON.stringify([C[4].a, C[5].a]), ['spixi.draft.' + C[3].a]: 'not sent yet' } });
    const r = {}, n = {};
    const only = (w, c, order) => same(w.other, [c.a]) && same(w.order, order);
    const [c0, c1, c2, c3, p4, p5] = C, req = 'R:' + R.a;
    n.start = Array.from(listOf(s.d).children).map(key);
    r.start = same(n.start, [p4.a, p5.a, c0.a, c1.a, req, c2.a, c3.a]);   // the card stands by its time (T - 150) between the chats
    r.firstStays = only(await watch(s, () => say(s, c0, { t: T + 1, text: 'first' })), c0, [p4.a, p5.a, c0.a, c1.a, req, c2.a, c3.a]) && /first/.test(rowOf(s.d, c0).textContent);
    r.middleUp = only(await watch(s, () => say(s, c2, { t: T + 2, text: 'middle', unread: 3 })), c2, [p4.a, p5.a, c2.a, c0.a, c1.a, req, c3.a])
      && rowOf(s.d, c2).querySelector('.c-indicator[data-variant="count"]').textContent === '3';
    r.lastUpWithDraft = only(await watch(s, () => say(s, c3, { t: T + 3, text: 'last' })), c3, [p4.a, p5.a, c3.a, c2.a, c0.a, c1.a, req]) && /not sent yet/.test(rowOf(s.d, c3).textContent);
    r.insidePinned = only(await watch(s, () => say(s, p5, { t: T + 4 })), p5, [p5.a, p4.a, c3.a, c2.a, c0.a, c1.a, req]);
    r.sameRowAgain = only(await watch(s, () => say(s, p5, { t: T + 5, text: 'again' })), p5, [p5.a, p4.a, c3.a, c2.a, c0.a, c1.a, req]) && /again/.test(rowOf(s.d, p5).textContent);
    r.twoOfOneChat = only(await watch(s, () => { say(s, c1, { t: T + 6, text: 'one' }); say(s, c1, { t: T + 7, text: 'two' }); }), c1, [p5.a, p4.a, c1.a, c3.a, c2.a, c0.a, req]) && /two/.test(rowOf(s.d, c1).textContent);
    r.downAfterDelete = only(await watch(s, () => say(s, c1, { t: T + 2.5, text: 'older' })), c1, [p5.a, p4.a, c3.a, c1.a, c2.a, c0.a, req]);
    r.noErr = K.noErr(s.errs);
    ok(all(r), 'onerow1 a1 (phone): a message takes ONE row to its place and every other element stays the same object — ' + JSON.stringify(r) + (all(r) ? '' : JSON.stringify(n)) + ' errs: ' + s.errs.slice(0, 2).join(' | '));
    s.close();
  });

  await guard('onerow1 a2', async () => {
    const C = [0, 1, 2, 3].map((i) => chat(i));
    const s = await boot(C), { W, d } = s, r = {};
    d.hasFocus = () => true;                                                // jsdom says no when the focused element goes
    const ev = (el, type, x, y = 0) => el.dispatchEvent(Object.assign(new W.MouseEvent(type, { bubbles: true, cancelable: true, button: 0, clientX: x, clientY: y }), { pointerId: 1 }));
    const wrap = rowOf(d, C[1]).closest('.c-swipe'), content = wrap.querySelector('.c-swipe__content');
    ev(content, 'pointerdown', 200); ev(content, 'pointermove', 150); ev(content, 'pointermove', 110); ev(content, 'pointerup', 110);
    r.swipeWasOpen = wrap.dataset.open === '' && /translateX\(-/.test(content.style.transform);
    rowOf(d, C[2]).focus();
    r.focusWas = d.activeElement === rowOf(d, C[2]);
    say(s, C[3], { t: T + 1, text: 'new' }); await frame(W);
    r.moved = key(listOf(d).firstElementChild) === C[3].a;
    r.swipeStays = wrap.isConnected && wrap.dataset.open === '' && /translateX\(-/.test(content.style.transform);
    r.focusStays = d.activeElement === rowOf(d, C[2]);
    ev(rowOf(d, C[0]), 'pointerdown', 10);                                  // a long press that waits (a press on another row closes the swipe)
    await K.sleep(100);
    say(s, C[2], { t: T + 2, text: 'new too' }); await frame(W);
    r.focusGoesAlong = key(listOf(d).firstElementChild) === C[2].a && d.activeElement === rowOf(d, C[2]);
    await K.sleep(650);
    r.pressOpensItsMenu = !!d.querySelector('.c-msgmenu__item');
    r.noErr = K.noErr(s.errs);
    ok(all(r), 'onerow1 a2 (phone): an open swipe, a long press that waits and the focus of other rows go on while a row moves — ' + JSON.stringify(r));
    s.close();
  });

  await guard('onerow1 a3', async () => {
    const C = [0, 1, 2, 3, 4].map((i) => chat(i, { unread: i === 1 || i === 2 ? 1 : 0 }));
    const s = await boot(C), { W, d } = s, r = {};
    let w = await watch(s, () => { say(s, C[3], { t: T + 1 }); say(s, C[4], { t: T + 2 }); });
    r.twoChats = same(w.order, [4, 3, 0, 1, 2].map((i) => C[i].a)) && w.other.length === 5;
    const fresh = chat(70, { t: T + 3 });
    w = await watch(s, () => say(s, fresh, {}));
    r.newChat = same(w.order, [fresh.a, ...[4, 3, 0, 1, 2].map((i) => C[i].a)]);
    Array.from(d.querySelectorAll('.c-chip[data-filter="unread"]')).pop().click(); await frame(W);
    r.chip = same(Array.from(listOf(d).children).map(key), [C[1].a, C[2].a]);
    w = await watch(s, () => say(s, C[2], { t: T + 4, unread: 2 }));
    r.movesUnderTheChip = same(w.order, [C[2].a, C[1].a]) && same(w.other, [C[2].a]);
    w = await watch(s, () => say(s, C[0], { t: T + 5, unread: 1 }));
    r.comesIn = same(w.order, [C[0].a, C[2].a, C[1].a]);
    Array.from(d.querySelectorAll('.c-chip[data-filter="all"]')).pop().click(); await frame(W);
    W.Element.prototype.getBoundingClientRect = () => ({ left: 0, top: 100, width: 390, height: 72, right: 390, bottom: 172, x: 0, y: 100 });   // a row that can be measured: only then the menu stands at it
    rowOf(d, C[1]).dispatchEvent(new W.MouseEvent('contextmenu', { bubbles: true, cancelable: true, clientX: 5, clientY: 5 })); await K.sleep(60);
    const lifted = () => Array.from(listOf(d).querySelectorAll('[data-menu-lift="row"]')).map(key);
    r.menuLifts = same(lifted(), [C[1].a]);
    w = await watch(s, () => say(s, C[3], { t: T + 6 }));
    r.underAMenu = w.order[0] === C[3].a && w.other.length === w.order.length && same(lifted(), [C[1].a]);
    r.noErr = K.noErr(s.errs);
    ok(all(r), 'onerow1 a3 (phone): two chats in one frame, a new chat, a chat that a chip lets in and an open menu draw the whole list, in the right order — ' + JSON.stringify(r));
    s.close();
  });

  await guard('onerow1 a4', async () => {
    const C = [0, 1, 2, 3, 4].map((i) => chat(i));
    const s = await boot(C, { desktop: true, storage: { 'spixi.pins': JSON.stringify([C[0].a, C[1].a]) } }), { d } = s, r = {};
    let w = await watch(s, () => say(s, C[4], { t: T + 1 }));
    r.behindItsHead = same(w.order, ['S:pinned:2', C[0].a, C[1].a, 'S:chats:3', C[4].a, C[2].a, C[3].a]) && same(w.other, [C[4].a]);
    w = await watch(s, () => say(s, C[1], { t: T + 2 }));
    r.insidePinned = same(w.order, ['S:pinned:2', C[1].a, C[0].a, 'S:chats:3', C[4].a, C[2].a, C[3].a]) && same(w.other, [C[1].a]);
    d.querySelector('.c-chats-section[data-section="chats"]').click(); await frame(s.W);
    w = await watch(s, () => say(s, C[3], { t: T + 3 }));
    r.folded = same(w.order, ['S:pinned:2', C[1].a, C[0].a, 'S:chats:3']) && w.other.length === 0;
    w = await watch(s, () => say(s, chat(71, { t: T + 4 }), {}));
    r.numberOfAHead = same(w.order, ['S:pinned:2', C[1].a, C[0].a, 'S:chats:4']);
    d.querySelector('.c-chats-section[data-section="chats"]').click(); await frame(s.W);
    r.unfolded = same(Array.from(listOf(d).children).map(key).slice(4), [addr(71), C[3].a, C[4].a, C[2].a]);
    r.noErr = K.noErr(s.errs);
    ok(all(r), 'onerow1 a4 (desktop): a row moves inside its part, the heads keep their elements, a folded part stays folded and its number is right — ' + JSON.stringify(r));
    s.close();
  });

  await guard('onerow1 a5', async () => {
    const C = Array.from({ length: 60 }, (_, i) => chat(i, { kind: i % 7 === 3 ? 'group' : i % 11 === 5 ? 'bot' : '', photo: i % 3 === 0 ? PNG(String.fromCharCode(65 + i % 26)) : '', unread: i % 9 === 4 ? 2 : 0, online: i % 5 === 0 }));
    const pins = JSON.stringify([C[7].a, C[33].a]), draft = { ['spixi.draft.' + C[20].a]: 'half a sentence' };
    const mut = [{ f: 'addContact', a: [C[12].a, C[12].name, '', 'false', '0', 'contact', ''] }, { f: 'setChatMuted', a: [C[12].a, '1'] }];
    const r = {};
    for (const desktop of [false, true]) {
      const start = C.map((c) => ({ ...c }));
      const at = (i) => start[i];
      const s = await boot(start, { desktop, storage: { 'spixi.pins': pins, ...draft } });
      s.push('addContacts', JSON.stringify({ strs: [], items: mut })); await K.sleep(120);
      const events = [
        () => say(s, at(40), { t: T + 1, text: 'hello', unread: 1 }), () => say(s, at(59), { t: T + 2, text: 'from the end', unread: 1 }),
        () => say(s, at(3), { t: T + 3, text: 'in a group', who: 'George', unread: 4, mention: true }), () => say(s, at(33), { t: T + 4, text: 'a pinned one' }),
        () => say(s, at(20), { t: T + 5, text: 'under a draft', unread: 1 }), () => say(s, at(8), { t: T + 6, text: 'Photo', ek: 'photo' }),
        () => say(s, at(9), { t: T + 7, text: '🎤 Voice message (0:12)' }), () => say(s, at(40), { type: 'read', unread: 0, text: 'mine', t: T + 8 }),
        () => say(s, at(12), { t: T + 9, text: 'muted', unread: 6 }), () => say(s, at(10), { type: 'default', text: 'sending', t: T + 10 }),
        () => say(s, at(10), { type: 'confirmed' }), () => say(s, at(10), { type: 'failed' }),
        () => say(s, at(59), { unread: 0 }), () => say(s, at(3), { unread: 0, mention: false }),
        () => say(s, at(5), { heart: true }), () => say(s, at(25), { t: T + 11, text: 'Missed call', ek: 'call-missed', unread: 1 }),
        () => say(s, at(8), { t: T - 60 * 9, text: 'text 8', ek: 'text' }), () => say(s, at(0), { name: 'Another name', t: T + 12 }),
        () => { start.push(chat(75, { t: T + 13, text: 'a new chat', unread: 1 })); say(s, start[60], {}); }, () => { at(3).photo = PNG('z'); s.push('setAvatarFor', at(3).a, at(3).photo); say(s, at(3), { t: T + 14 }); },
      ];
      for (const e of events) { e(); await frame(s.W); }
      const look = (x) => ({ list: listOf(x.d).innerHTML, tab: x.d.querySelector('[data-id="chats"] .c-bottomnav__badge, [data-id="chats"] .c-rail__badge')?.textContent, chips: Array.from(x.d.querySelectorAll('.c-chip[data-filter]')).map((c) => c.dataset.filter + c.hidden + c.textContent).join() });
      const one = look(s);
      const f = await boot(start, { desktop, storage: { 'spixi.pins': pins, ...draft } });
      f.push('addContacts', JSON.stringify({ strs: [], items: mut })); await K.sleep(120);
      const whole = look(f), p = desktop ? 'desktop ' : 'phone ';
      const rows = (x) => Array.from(listOf(x.d).children), ra = rows(s), rb = rows(f);
      r[p + 'rows'] = ra.length === rb.length && ra.length === (desktop ? 63 : 61);
      r[p + 'order'] = same(ra.map(key), rb.map(key));
      const off = ra.findIndex((n, i) => n.outerHTML !== rb[i]?.outerHTML);
      r[p + 'each row'] = off === -1 ? true : 'row ' + off + ' ' + ra[off].outerHTML.slice(0, 600) + ' <> ' + rb[off]?.outerHTML.slice(0, 600);
      r[p + 'photos'] = ra.filter((n) => n.querySelector('img')).length === rb.filter((n) => n.querySelector('img')).length && ra.filter((n) => n.querySelector('img')).length >= 20;
      r[p + 'tab and chips'] = one.tab === whole.tab && one.chips === whole.chips && !!one.tab;
      r[p + 'no error'] = K.noErr(s.errs) && K.noErr(f.errs);
      s.close(); f.close();
    }
    ok(all(r), 'onerow1 a5: 60 chats and 20 mixed events, one push each, give the page that the whole list gives (text, order, counts, photos, the tab, the chips), on a phone and on a desktop — ' + JSON.stringify(r).slice(0, 2500));
  });
}
