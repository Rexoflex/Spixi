/* Every place that shows the name of a contact, on the BUILT pages in jsdom. NOT a pin module: a-names.mjs and looks.mjs use it.
 * const p = await openPlaces(h); const seen = await p.read(name, address); p.close();
 *   seen[place] = { text, html }: what the place shows for a contact of that nickname and that address. `h.root` = the tree, `h.now` = the time of the rows (seconds). */
import { b2Kit } from '../pins-s9/b2-kit.mjs';
export async function openPlaces(h) {
  const { sleep } = h, K = b2Kit(h), NOW = h.now || Math.floor(Date.now() / 1000), ME = '1SeLf' + 'q7'.repeat(22);
  const [home, chat, call, pay, info, group] = [await K.boot('index.html', { query: 'mobile=1' }), await K.boot('chat.html'), await K.boot('call.html', { wait: 400 }), await K.boot('wallet_sent.html', { wait: 400 }), await K.boot('contact_details.html', { wait: 400 }), await K.boot('chat.html')];
  const S = home.W.Spixi, d = home.d, words = (n) => (n ? n.textContent.replace(/\s+/g, ' ').trim() : '(nothing)');
  /* the clock of a call and the class of the opening move are not of the name */
  const still = (x) => x.replace(/ data-open=""/g, '').replace(/>\d+:\d\d( ·|<)/g, '>0:00$1');
  const seenIn = (n) => ({ text: [words(n), ...(n ? [n, ...n.querySelectorAll('[aria-label], [placeholder]')].map((x) => (x.getAttribute('aria-label') || '') + ' ' + (x.getAttribute('placeholder') || '')) : [])].join(' | '), html: n ? still(n.outerHTML) : '' });
  let k = 0;
  /* a busy computer: wait until `is` holds (at most 6 s), then until the markup stays the same */
  const settle = async (page, is, ms = 60) => { for (let i = 0; i < 100 && !is(); i++) await sleep(60); for (let i = 0, was = ''; i < 40; i++) { await sleep(ms); const now = page.d.body.innerHTML; if (now === was) return; was = now; } };
  const read = async (name, address) => {
    const c = { name, nick: name, address, avatar: null, online: false }, out = {}, id = String(++k).padStart(4, '0');
    const put = (place, node) => { out[place] = seenIn(node); }, last = (page, sel) => [...page.d.querySelectorAll(sel)].pop() || null;
    const drop = () => { for (const n of [...d.body.querySelectorAll('.c-sheet, .c-modal, .c-overlay__scrim, .c-scrim, .test-box')]) n.remove(); };
    const box = (node) => { const b = d.createElement('div'); b.className = 'test-box'; b.append(node); d.body.append(b); return node; };
    /* the components, with the bundle that the pages have */
    put('chat row', S.createChatItem({ ...c, type: 'direct', timestamp: NOW * 1000, excerpt: { type: 'text', text: 'hi' }, onClick() {} }));
    put('request card', S.createContactRequest({ ...c, timestamp: NOW * 1000, onAccept() {}, onDecline() {} }));
    put('contact row', S.createContactRow({ contact: c, onClick() {} })); put('contact row to tick', S.createContactRow({ contact: c, select: 'checkbox' }));
    put('contacts', box(S.createContactsPicker({ contacts: [c, { ...c, name: 'Zoe', address: ME }], mode: 'browse', onSelect() {} })));
    put('waiting contact', S.createPendingContact(c));
    const add = box(S.createAddContact({ onAdd() {}, onViewContact() {}, onAddAgain() {} })); S.setAddContactAddress(add, address); S.setAddContactKnown(add, 'contact', address, name, address, 'addagain'); put('known contact', add.querySelector('.c-contacts-add__known') || add);
    S.openMemberSheet({ host: d.body, member: c, relation: 'contact' }); put('member sheet, title', last(home, '.c-member__id')); drop();
    const send = box(S.createWalletSend({ contacts: [c], balance: null, fee: null, host: d.body, lockedRecipient: c, onQuote() {}, onSend() {} })); put('send, picked', send.querySelector('.c-wallet-send__picked') || send); drop();
    S.openPaymentReview({ recipient: { ...c, contact: true }, amount: '1', fee: '0.1', balance: '9', host: d.body, onConfirm() {} }); put('send, review name', last(home, '.c-sendreview__name')); drop();
    S.openTipSheet({ message: {}, recipient: c, host: d.body, onTip() {} }); put('tip', last(home, '.c-tipsheet__head')); drop();
    S.openTxSheet({ tx: { ...c, txid: 't', status: 'confirmed', direction: 'in', amount: '+1', contact: true }, host: d.body }); put('payment, head', last(home, '.c-txsheet__head')); drop();
    put('contact info, head', S.createChatInfo({ kind: 'contact', name, address }).querySelector('.c-chat-info__id'));
    put('group info, member', S.createChatInfo({ kind: 'group', name: 'Trip', members: [c], memberCount: 1 }).querySelector('.c-chat-info__member'));
    S.openDeleteFlow({ chat: { ...c, type: 'direct' }, host: d.body, onAction() {} }); put('delete chat, head', last(home, '.c-delete-chat__peer')); drop();
    S.openRemoveContactSheet({ chat: { ...c, type: 'contact' }, host: d.body, onRemove() {} }); put('remove contact, head', last(home, '.c-delete-chat__peer')); drop();
    /* the home page */
    home.push('clearContacts'); home.push('addContact', address, name, '', 'false', '0', 'contact', '');
    home.push('clearChats'); home.push('addChat', address, name, String(NOW), '', 'false', 'You are now connected with ' + name + '.', '', '0', 'text', '0', 'connected'); home.push('addChat', 'room', 'Trip', String(NOW), 'img/spixi-group-avatar.png', 'false', 'hello', '', '0', 'group', '0', 'text', name); home.push('clearChatsDone');
    home.push('clearPaymentActivity', 'all'); home.push('addPaymentActivity', 'tx' + id, '1', name, String(NOW), '5', '0', 'true'); home.push('clearPaymentActivityDone');
    const rowOf = (a) => [...d.querySelectorAll('#chats-view .c-chatlist-item')].find((n) => n.dataset.address === a) || null; await settle(home, () => rowOf(address) && rowOf('room') && d.querySelector('#wallet-view .c-txlist-item[data-txid="tx' + id + '"]'), 130);
    put('chats list', rowOf(address)); put('chats list, a room', rowOf('room'));
    const tx = d.querySelector('#wallet-view .c-txlist-item'); put('wallet row', tx); if (tx) { tx.click(); await sleep(120); put('wallet sheet, head', last(home, '.c-txsheet__head')); drop(); }
    home.push('addChatReaction', address, name, 'like', String(NOW + 1), ''); await settle(home, () => /Reacted/.test(words(rowOf(address)))); put('chats list, a reaction', rowOf(address));
    /* a 1:1 chat */
    chat.push('onChatScreenReady', address); chat.push('setChatMode', '0', '0', '', 'False'); chat.push('setNickname', name); chat.push('clearMessages', 'false');
    chat.push('addThem', '01', address, '', '', 'You are now connected with ' + name + '.', String(NOW), 'True', 'True', 'True', 'False', 'False'); chat.push('addThem', 'a' + id, address, '', '', 'one', String(NOW + 1), 'True', 'True', 'True', 'False', 'False');
    chat.push('addMe', 'b' + id, ME, 'Me', '', 'two', String(NOW + 2), 'True', 'True', 'True', 'False', 'False', '', 'a' + id, '', '', ''); chat.push('messagesDone'); chat.push('onChatScreenLoaded'); await settle(chat, () => chat.d.querySelector('[data-msgid="b' + id + '"] .c-bubble__reply'));
    put('chat, title', chat.d.querySelector('.c-topbar__identity-wrap')); put('chat, quote', chat.d.querySelector('.c-bubble__reply')); put('chat, messages', chat.d.querySelector('#messages'));
    /* a group: the member list, a message, the typing line */
    group.push('onChatScreenReady', 'room' + id); group.push('setChatMode', '1', '0', '', 'False'); group.push('setNickname', 'Trip'); group.push('addContact', address, name, '', '0', 'contact'); group.push('clearMessages', 'false');
    group.push('addThem', 'c' + id, address, name, '', 'one', String(NOW + 1), 'True', 'True', 'True', 'False', 'False'); group.push('messagesDone'); group.push('onChatScreenLoaded'); await settle(group, () => group.d.querySelector('[data-msgid="c' + id + '"]'));
    put('group, messages', group.d.querySelector('#messages')); group.push('showUserTyping', address, name); await settle(group, () => group.d.querySelector('.c-topbar__sub[data-typing], .c-topbar__sub')); put('group, typing', group.d.querySelector('.c-topbar__sub'));
    /* the call page: it rings, the card, the full screen */
    call.push('setCallCaps', '1', '1', '1', '1'); call.push('setCallAudio', '0', '0', '0', '0', '0'); call.push('setCallUi', 'ring', name, '', 'Incoming call', '0', 's' + id, address); await sleep(30); put('call, it rings', call.d.querySelector('.c-callin'));
    call.push('setCallUi', 'incall', name, '', 'In call - ' + name, String(NOW), 's' + id, address); await sleep(30); put('call, card', call.d.querySelector('.c-callbar'));
    call.push('setCallAudio', '0', '0', '0', '1', '0'); call.push('setCallUi', 'incall', name, '', 'In call - ' + name, String(NOW), 's' + id, address); await sleep(30); put('call, full', call.d.querySelector('.c-callscreen'));
    /* the payment page */
    pay.push('clearEntries'); pay.push('addEntry', address, name, '', '5', '0', '10:00', 'send', 'true'); pay.push('setData', '5', '0.1', '10:00', 'tx' + id, 'true'); pay.push('setHideBalance', 'False'); await settle(pay, () => pay.d.querySelector('.c-txsheet__head')); put('payment page, head', pay.d.querySelector('.c-txsheet__head'));
    /* the contact page */
    info.push('setAddress', address); info.push('setNickname', name); await settle(info, () => info.d.querySelector('.c-chat-info__id'), 200); put('contact page, head', info.d.querySelector('.c-chat-info__id')); const row = info.d.querySelector('.c-chat-info__hero-addr'); if (row) { row.click(); await sleep(30); put('contact page, address card', last(info, '.c-sheet')); for (const n of info.d.querySelectorAll('.c-sheet')) n.remove(); }
    return out;
  };
  const errs = () => [home, chat, call, pay, info, group].flatMap((p) => p.errs);
  return { read, errs, home, close: () => { for (const p of [home, chat, call, pay, info, group]) p.W.close(); } };
}
