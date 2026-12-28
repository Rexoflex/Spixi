/* ==== revfix8 b-pages: the texts in their places, on the BUILT pages and the bundle (jsdom) ====
 *   p1 info     chat info: the owner of a private group reads that his leave removes it for all; a member and a bot room read that the own copy goes.
 *   p2 row      home: addChat's kind "owner" is a group (the Groups filter keeps it), and Delete chat and the leave sheet give the owner's text; the
 *               kind "group" gives the member's; the sheet that leaves ticked groups says what happens to an own one.
 *   p3 room     chat: a bot room starts with the notice of a public room and no other; a 1:1, a private and a blind group keep the secure one; before
 *               the type is known the caps decide; the notice follows the type, also when older rows are put in front.
 *   p4 accepted a request that was just accepted has a row with no menu (nothing there could take the accept back).
 *   p5 launch   restore says that older transactions may be missing; a password that holds "<nickname>:" makes an account.
 *   p6 small    the page of a mini app · the Notifications row · the search of Receive · the copy of two messages that failed · a held document.
 * LIMITS: jsdom has no layout: 320 px is scripts/pins-revfix8/layout.mjs (by hand). Breaks: breaks.mjs. */
import { pageKit, addr } from '../pins-pages1/kit.mjs';
import { b1Kit } from '../pins-s9/b1-kit.mjs';
export default async function (h) {
  const { ok, sleep } = h, P = pageKit(h), K = b1Kit(h), text = (n) => (n ? n.textContent.trim() : '');
  const row = (id, what, o) => ok(Object.values(o).every((v) => v === true), '★ revfix8 ' + id + ' ' + what + ' — ' + JSON.stringify(o));
  const OWN = /^You own this group\. If you leave, .* from the devices of all members\.$/, MINE = /^You stop receiving its messages\. Your copy of the chat is removed from this device\.$/;
  const s = await P.home({ chats: [[addr(12), 'Mine', String(P.NOW - 500), '', 'false', 'x', 'text', '0', 'owner', 'False', 'text', '', 'False'], [addr(13), 'Theirs', String(P.NOW - 600), '', 'false', 'y', 'text', '0', 'group', 'False', 'text', '', 'False']] });
  const { W, d } = s, S = W.Spixi, host = () => { const n = d.createElement('div'); d.body.append(n); return n; };
  {
    const ask = (o) => { const at = host(), el = S.createChatInfo({ members: [], memberCount: 3, onLeave() {}, host: at, strings: {}, ...o }); at.append(el);
      [...el.querySelectorAll('button')].find((b) => /Leave group/.test(b.textContent)).click(); const m = [...d.querySelectorAll('.c-modal')].pop(), t = text(m.querySelector('.c-modal__body')); S.closeModal(m); at.remove(); return t; };
    row('p1', 'chat info', { owner: OWN.test(ask({ kind: 'group', amOwner: true })), blind: OWN.test(ask({ kind: 'group', amOwner: true, blind: true })), member: MINE.test(ask({ kind: 'group' })), bot: MINE.test(ask({ kind: 'bot', amOwner: true })) });
  }
  {
    const at = (i) => d.querySelector('.c-chatlist-item[data-address="' + addr(i) + '"]'), flow = async (chat) => { S.openDeleteFlow({ chat, host: d.body, strings: {} }); const m = [...d.querySelectorAll('.c-modal')].pop(), t = [...m.querySelectorAll('.c-delete-chat__body')].map(text).join('|'); S.closeModal(m); await sleep(20); return t; };
    const sheet = async (chat) => { S.openRemoveContactSheet({ chat, host: d.body, strings: {} }); const b = [...d.querySelectorAll('.c-remove-contact')].pop(), t = text(b.querySelector('.c-delete-chat__body')); S.dismissTopOverlay(); await sleep(20); return t; };
    /* the real way: the row's own menu, then Delete chat */
    const menu = async (i) => { at(i).dispatchEvent(new W.MouseEvent('contextmenu', { bubbles: true, cancelable: true })); await sleep(60); const b = [...d.querySelectorAll('.c-msgmenu__item')].find((x) => /Delete chat/.test(x.textContent)); if (!b) return 'no item'; b.click(); await sleep(450);
      const m = [...d.querySelectorAll('.c-modal')].pop(), t = [...m.querySelectorAll('.c-delete-chat__body')].map(text).join('|'); S.closeModal(m); await sleep(450); return t; };
    const own = await menu(12), theirs = await menu(13);
    const g = [...d.querySelectorAll('.c-chats-header .c-chip')].find((c) => c.dataset.filter === 'groups'); if (g) g.click(); await sleep(120); const kept = !!at(12) && !!at(13) && !at(0);
    let ticked = ''; S.openRemoveContactSheet({ chat: { address: addr(1), name: 'Bob', sharedGroups: [{ name: 'G', address: addr(12) }] }, host: d.body, strings: {} }); await sleep(20);
    d.querySelector('.c-remove-contact__row').click(); d.querySelector('.c-remove-contact__cta').click(); await sleep(700); { const m = [...d.querySelectorAll('.c-modal')].pop(); ticked = text(m && m.querySelector('.c-modal__body')); if (m) S.closeModal(m); }
    row('p2', 'the row of the chats list', { own: OWN.test(own) || own, theirs: /^Everyone in the group is told you left/.test(theirs) || theirs, flow: OWN.test(await flow({ type: 'group', address: 'g', amOwner: true })), sheet: OWN.test(await sheet({ type: 'group', address: 'g', amOwner: true })),
      member: /Your copy of the chat is removed/.test(await sheet({ type: 'group', address: 'g' })), kept, ticked: / A group that you own is removed for all its members\.$/.test(ticked) || ticked });
  }
  {
    const look = (x) => [...x.d.querySelectorAll('#messages > .c-sysnotice')].map((c) => text(c.querySelector('.c-sysnotice__title'))).join('|'), body = (x) => text(x.d.querySelector('#messages .c-sysnotice__text'));
    const SEC = 'Encrypted. Peer-to-peer. Yours alone.', o = {}, type = (x, t, raw) => x.push('setChatMode', t, '0', '', 'False', '', 'True', raw || 'False');
    const c = await K.open({ group: true, caps: 'reply,media' }); const seen = {};
    for (const [t, raw] of [['3'], ['1'], ['3', 'True'], ['2', 'True'], ['0']]) { type(c, t, raw); await sleep(160); seen[t + (raw || '')] = look(c); if (t === '3' && !raw) o.words = body(c) === 'This is a public room. Messages here are not end-to-end encrypted. The people who run it can read them.'; }
    o.types = JSON.stringify(seen) === JSON.stringify({ 0: SEC, 1: SEC, 3: 'Public room', '3True': 'Public room', '2True': SEC + '|Blind group' }) || JSON.stringify(seen);
    type(c, '3'); await sleep(120); c.push('clearMessages', 'true'); c.push('addThem', 'dd1', 'addrAna', 'Ana', '', 'late', String(K.T0 + 600), 'True', 'True', 'True', 'False', 'False'); c.push('messagesDone'); await sleep(250); const waits = look(c);
    c.push('messagesDone', 'false'); await sleep(300); o.older = (waits === '' && look(c) === 'Public room') || waits + '/' + look(c); c.W.close();
    const early = async (caps) => { const x = await P.boot('chat.html', { mobile: true }); x.push('onChatScreenReady', 'addrRoom'); x.push('setCaps', caps); x.push('clearMessages', 'false'); x.push('messagesDone'); await sleep(200); const t = look(x); x.W.close(); return t; };
    const room = await early('tipResult,reply,media'), chat = await early('tipResult,reply,edit,media'); o.early = room === 'Public room' || room; o.earlyChat = chat === SEC || chat; row('p3', 'the first notice of a chat', o);
  }
  {
    const state = { chats: [], requests: [{ address: addr(5), name: 'New', timestamp: 1 }], filter: 'all', query: '' }, list = S.createChatsList(state, { host: d.body, strings: {}, capabilities: { pin: true } }); d.body.append(list);
    S.acceptContactRequest(list, state, state.requests[0], { host: d.body, strings: {}, capabilities: { pin: true } }); const r = list.querySelector('[data-handshaking]'), n = d.querySelectorAll('.c-msgmenu').length;
    if (r) for (const e of [new W.MouseEvent('contextmenu', { bubbles: true, cancelable: true }), new W.KeyboardEvent('keydown', { key: 'F10', shiftKey: true, bubbles: true })]) r.dispatchEvent(e);
    await sleep(60); row('p4', 'the row of an accepted request', { row: !!r, noMenu: d.querySelectorAll('.c-msgmenu').length === n, settles: (S.completeHandshake(list, state, state.chats[0], {}), !list.querySelector('[data-handshaking]')) }); list.remove();
  }
  {
    let made = null; const type = (i, v) => { i.value = v; i.dispatchEvent(new W.Event('input', { bubbles: true })); };
    const r = S.createLaunchShell({ view: 'restore', strings: {} }); d.body.append(r); const notes = [...r.querySelectorAll('[data-launch-view="restore"] .c-launch__fnote')].map(text); r.remove();
    const l = S.createLaunchShell({ view: 'create', strings: {}, onCreateAccount(n, p) { made = [n, p]; } }); d.body.append(l); const v = l.querySelector('[data-launch-view="create"]'), [nick] = v.querySelectorAll('input:not([type="password"]):not([type="file"]):not([type="checkbox"])'), pw = [...v.querySelectorAll('input[type="password"]')];
    type(nick, 'b'); nick.dispatchEvent(new W.KeyboardEvent('keydown', { key: 'Enter', bubbles: true })); await sleep(60); for (const i of pw) type(i, 'xxb:yyyyyyyyyy'); await sleep(20);
    const box = v.querySelector('input[type="checkbox"]'); if (box && !box.checked) box.click(); const go = [...v.querySelectorAll('button')].find((b) => /Create my account/.test(b.textContent)); if (go) go.click(); await sleep(60); l.remove();
    row('p5', 'restore and create', { note: notes.length === 2 && notes[1] === 'After a restore, older transactions may not show in the list. That does not change your balance.', made: JSON.stringify(made) === '["b","xxb:yyyyyyyyyy"]' || JSON.stringify(made) });
  }
  {
    const a = S.createAppDetails({ app: { name: 'Chess' }, host: d.body, strings: {} }), hub = S.createSettingsHub({ capabilities: { globalNotifications: true }, onNotifications() {}, strings: {} });
    const rc = S.createWalletReceive({ address: addr(1), contacts: [{ name: 'Ann', address: addr(2) }], onSendRequest() {}, strings: {}, host: d.body }); d.body.append(rc); const q = rc.querySelector('.c-search-field input, input[type="search"]'); if (q) { q.value = 'zzz'; q.dispatchEvent(new W.Event('input', { bubbles: true })); } await sleep(300);
    const none = [...rc.querySelectorAll('.c-wallet-receive__none')].map(text).join('|'); rc.remove();
    /* select one message, then two, with a clipboard that refuses (C# answers copytext with 0) */
    const said = async (ids) => {
      const c = await K.open({ group: false }); c.d.execCommand = () => false;
      const r = K.rowOf(c.d, ids[0]).querySelector('.c-bubble'); r.dispatchEvent(new c.W.MouseEvent('contextmenu', { bubbles: true, cancelable: true })); await sleep(80); const go = [...c.d.querySelectorAll('.c-msgmenu__item')].find((b) => /^Select/.test(text(b))); if (!go) return 'no Select'; go.click(); await sleep(500);
      for (const i of ids.slice(1)) K.rowOf(c.d, i).click(); await sleep(60); const cp = [...c.d.querySelectorAll('button')].find((b) => !b.closest('[hidden], .c-msgmenu') && (b.getAttribute('aria-label') === 'Copy' || text(b) === 'Copy')); if (!cp) return 'no Copy'; cp.click(); await sleep(400);
      const verb = c.sent.filter((v) => v.startsWith('ixian:copytext:')).pop() || ''; c.push('nativeCopyResult', verb.split(':')[2] || '', '0'); await sleep(200); const t = text([...c.d.querySelectorAll('.c-toast')].pop()); c.W.close(); return t; };
    const one = await said(['cc01']), two = await said(['cc01', 'cc02']);
    row('p6', 'small ones', { app: text(a.querySelector('.c-app-details__trust')) === 'Runs inside Spixi. It can send data to other people and services. It cannot pay without your OK.', hub: /Sounds and ringtone/.test(hub.textContent) && !/previews|badges/.test(hub.textContent), none: none === 'No one in this list matches “zzz”.' || none, one: one === 'Couldn’t copy this message.' || one, two: two === 'Couldn’t copy the messages.' || two }); W.close();
  }
}
