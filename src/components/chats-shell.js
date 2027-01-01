/** The chats list: the model and how it is drawn. Filter and search work on the model, never on the DOM.
 * chat: { name, address, online, pinned, muted, favorite, type, timestamp, status, unread, mention, handshaking,
 * request, agent, agentOffline, excerpt: { type, text, sender } }; state: { chats, requests, filter, query, fold }.
 * `request` = a request of ours without an answer; `handshaking` = an accepted one that cannot be opened until the
 * page calls completeHandshake. An action that needs C# shows only with its capability. */
import { getStrings } from './strings-runtime.js';
import { createChatItem, trackRowHover, snapRowHover, carryRowHover, restoreRowFocus, clearRowHover } from './chatlist-item.js';   // the hover and the focus stay on their row when it is replaced
import { realNick, setAvatarBadge } from './avatar.js';
import { createContactRequest } from './contact-request.js';
import { attachChatRowMenu, liftedRowAddress, repaintRowGhost, clearChatRowMenuTimers } from './chats-row-menu.js';   // a menu that is open keeps its row lifted when the list is drawn again
import { wrapChatRowSwipe, closeChatRowSwipe } from './chats-swipe.js';
import { createEmptyState } from './empty-state.js';
import { icon } from './icons.js';

/* —————————————————————— the model (no DOM) —————————————————————— */

/** Unread for the chip "Unread" and for the numbers on the chips: a message or a mention, muted or not. */
export function isUnreadChat(chat) { return (chat.unread || 0) > 0 || !!chat.mention; }

/** Does a chat pass the chip? Requests have their own rule. */
export function chatMatchesFilter(chat, filter) {
  switch (filter) {
    case 'unread': return isUnreadChat(chat);
    case 'favorites': return !!chat.favorite;          // from C# (setChatFavorite)
    case 'groups': return chat.type === 'group';
    // our own open requests stand with the incoming cards; `request` stays true also when a draft takes the place of
    // the text
    case 'requests': return !!(chat.request || (chat.excerpt && chat.excerpt.type === 'request'));
    case 'agents': return !!chat.agent;
    case 'all':
    default: return true;
  }
}

/** Searches in the name, or the address, and in the last text. An empty search finds all. */
export function chatMatchesQuery(item, needle) {
  const q = (needle || '').trim().toLocaleLowerCase();
  if (!q) return true;
  const name = (realNick(item.name, item.address) || item.address || '').toLocaleLowerCase();
  if (name.includes(q)) return true;
  const ex = item.excerpt && item.excerpt.text;
  return typeof ex === 'string' && ex.toLocaleLowerCase().includes(q);
}

/** Requests show under All and under Requests. Under All they stand by their time between the chats, not on top: an
 * accepted one then goes up as the newest. */
export function orderedRequests(state) {
  const f = state.filter;
  if (f !== 'all' && f !== 'requests') return [];
  return (state.requests || []).filter(Boolean).filter((r) => chatMatchesQuery(r, state.query));
}

/** The chats that show: chip and search, pinned first, then the newest. */
export function orderedChats(state) {
  return (state.chats || [])
    .filter(Boolean)                                    // C# can leave a hole
    .filter((c) => chatMatchesFilter(c, state.filter) && chatMatchesQuery(c, state.query))
    .slice()                                            // never change the list itself
    .sort((a, b) => {
      const pinDelta = (b.pinned ? 1 : 0) - (a.pinned ? 1 : 0);
      if (pinDelta) return pinDelta;
      return (b.timestamp || 0) - (a.timestamp || 0);
    });
}

/** The whole list in order: the pinned chats, then requests and the other chats by time. Under Requests: the incoming
 * cards and our own open requests, newest first. Returns { kind: 'chat' | 'request', item } for each. */
export function orderedTimeline(state) {
  const reqs = orderedRequests(state);
  const chats = orderedChats(state);
  const pinned = chats.filter((c) => c.pinned).map((c) => ({ kind: 'chat', item: c }));
  const flow = [
    ...chats.filter((c) => !c.pinned).map((c) => ({ ts: c.timestamp || 0, kind: 'chat', item: c })),
    ...reqs.map((r) => ({ ts: r.timestamp || 0, kind: 'request', item: r })),
  ]
    .sort((a, b) => b.ts - a.ts)                          // newest first; with the same time the chat comes first
    .map(({ kind, item }) => ({ kind, item }));
  return [...pinned, ...flow];
}

/* What is on the page, in order: one plan for the whole drawing and for the change of a single row, so that both
 * always agree.
 * On a desktop with `sections` and a pinned chat the list has two heads, "Pinned · n" and "Chats · n", and each can
 * be folded: its rows are not drawn then. The numbers count rows, not unread messages. */
export function chatsRenderPlan(state, opts = {}) {
  const timeline = orderedTimeline(state);
  /* Under another chip or a search there are no heads: a folded part must never hide what was searched for. */
  if (!opts.sections || (state.query || '').trim() || (state.filter || 'all') !== 'all') return timeline;
  const isPinned = (e) => e.kind === 'chat' && !!e.item.pinned;
  const pinned = timeline.filter(isPinned);
  if (!pinned.length) return timeline;
  const rest = timeline.filter((e) => !isPinned(e));
  const fold = state.fold || {};
  const plan = [{ kind: 'section', key: 'pinned', count: pinned.length, folded: !!fold.pinned }];
  if (!fold.pinned) plan.push(...pinned);
  if (rest.length) {
    plan.push({ kind: 'section', key: 'chats', count: rest.length, folded: !!fold.chats });
    if (!fold.chats) plan.push(...rest);
  }
  return plan;
}

/** All unread messages without the muted chats; a mention alone counts as 1. For the number on the tab Chats. */
export function chatsUnreadTotal(chats) {
  return (chats || []).filter(Boolean).reduce((n, c) => {
    if (c.muted) return n;
    const u = Math.max(0, c.unread || 0);            // a wrong number below 0 must not lower the sum
    return n + (u || (c.mention ? 1 : 0));
  }, 0);
}

/* ————————————————————————————— drawing ————————————————————————————— */

/** The line for a chip or a search that finds nothing. A list with no chat at all is another case: chatsEmptyState. */
function chatsEmptyCopy(state, strings) {
  const q = (state.query || '').trim();
  // split and join, not replace(): a "$&" in the search would be read as a command there.
  if (q) return (strings.chatsEmptySearch || 'No chats match “{q}”').split('{q}').join(q);
  switch (state.filter) {
    case 'unread': return strings.chatsEmptyUnread || 'No unread chats';
    case 'groups': return strings.chatsEmptyGroups || 'No groups yet';
    case 'favorites': return strings.chatsEmptyFavorites || 'No favorites yet';
    case 'agents': return strings.chatsEmptyAgents || 'No agent chats yet';
    case 'requests': return strings.chatsEmptyRequests || 'No pending requests';
    case 'all':
    default: return strings.chatsEmptyAll || 'No chats yet';
  }
}

/** No chat at all. Only then the drawing and the button: under a search they would look as if the chats were gone. */
function chatsIsZero(state) {
  return (state.filter || 'all') === 'all' && !(state.query || '').trim();
}

function chatsEmptyState(state, strings, opts = {}) {
  if (chatsIsZero(state)) {
    // "No chats yet" says something about the account, and while C# sends its list (clearChats, then addChat for each)
    // nobody knows. With `zeroReady: false` nothing shows; the page opens it at the end of the list. A search that
    // finds nothing always shows its line.
    if (opts.zeroReady === false) return null;
    return createEmptyState({
      illustration: opts.emptyArt !== undefined ? opts.emptyArt : 'chatsEmpty',   // a name in illustrations.js
      glyph: 'messages',                            // in place of the drawing when it is missing
      title: strings.chatsEmptyAll || 'No chats yet',
      body: strings.chatsEmptyBody
        || 'Pick a contact and say hi. Messages go straight to their device, end-to-end encrypted.',
      actionLabel: strings.chatsEmptyCta || 'Start a chat',
      actionIcon: 'message-plus',
      onAction: opts.onNewChat,
      /* The way into the Spixi community. It stands here because the list of a new user is empty and it is still
       * here tomorrow. Nothing is added before a tap (ixian:joinBot). With the first chat the whole block is gone. */
      secondaryLabel: opts.onJoinBot ? (strings.chatsEmptyJoinCta || 'Join the Spixi community') : '',
      secondaryIcon: 'users',
      onSecondary: opts.onJoinBot || null,
    });
  }
  const el = document.createElement('div');
  el.className = 'c-chats-empty';
  el.setAttribute('role', 'note');
  el.textContent = chatsEmptyCopy(state, strings);
  return el;
}

/* Photos that are decoded already. Every drawing builds all rows anew, and a new <img> decodes its picture again,
 * which flickers. So the avatar element of the last drawing is used again while photo, kind and name are the same;
 * the dot is changed in place.
 * The fields are compared one by one: to join them would copy the whole picture for each row. At most
 * AVATAR_CACHE_MAX stay, and only those that the last drawing did not use go out, so a search throws nothing away. */
const avatarCaches = new WeakMap();
const AVATAR_CACHE_MAX = 128;
function avatarCacheFor(listEl) {
  let c = avatarCaches.get(listEl);
  if (!c) { c = new Map(); avatarCaches.set(listEl, c); }
  return c;
}

/* One builder for the whole drawing and for the change of one row. */
function buildChatRequestNode(r, opts, strings) {
  const node = createContactRequest({
    ...r, strings, host: opts.host,
    onAccept: opts.onRequestAccept ? (row) => opts.onRequestAccept(r, row) : undefined,
    onDecline: opts.onRequestDecline ? () => opts.onRequestDecline(r) : undefined,
  });
  if (r && r.address) node.dataset.requestAddress = String(r.address);   // patchChatRows finds the card by it
  return node;
}

/** One chat row, with its swipe wrapper when it has one. `ctx` = { strings, caps, avCache, avatarSeen, liftedRow }. */
function buildChatRowNode(listEl, state, c, opts, ctx) {
  const { strings, caps, avCache, avatarSeen, liftedRow } = ctx;
  // A chat whose connection is still being set up cannot be opened: the tap goes to onHandshakeBlocked.
  const onClick = c.handshaking
    ? (opts.onHandshakeBlocked ? () => opts.onHandshakeBlocked(c) : undefined)
    : (opts.onOpen ? () => opts.onOpen(c) : undefined);
  const el = createChatItem({ ...c, strings, onClick });
  // Takes the avatar that is decoded already. The name counts, because a photo that fails shows initials.
  if (c.address && c.avatar && !avatarSeen.has(c.address)) {
    avatarSeen.add(c.address);
    const nm = realNick(c.name, c.address);
    const fresh = el.querySelector('.c-avatar');
    const hit = avCache.get(c.address);
    if (fresh && hit && hit.src === c.avatar && hit.group === (c.type === 'group') && hit.name === nm) {
      setAvatarBadge(hit.el, c);                                // the dot or the mark changes in place
      fresh.replaceWith(hit.el);
    } else if (fresh) {
      avCache.set(c.address, { el: fresh, src: c.avatar, group: c.type === 'group', name: nm });
    }
  }
  if (c.pinned) el.dataset.pinned = '';                // for the stylesheet
  if (c.muted) el.dataset.muted = '';
  if (c.handshaking) {                                 // accepted already: nothing here can take that back
    el.dataset.handshaking = ''; el.setAttribute('aria-busy', 'true');
    /* On a desktop this row gets the wrapper too, without actions, so that its hover stays like on every row. */
    if (opts.hoverActions && c.address) return wrapChatRowActions(listEl, state, c, el, el, opts, strings, caps, true);
    return el;
  }
  if (opts.rowMenu !== false) {                        // a long press or a right click opens the menu
    attachChatRowMenu(el, {
      chat: c, host: opts.host, strings, capabilities: caps,
      onLongPress: opts.onRowLongPress,                // a vibration, for a finger only
      onNeedGroups: opts.onNeedGroups,                 // the sheet "Remove contact" asks C# for the groups that both are in
      onAction: (action, detail) => applyChatRowAction(listEl, state, c, action, opts, detail),
    });
  }
  // the swipe; without a capability the row comes back as it is
  let node = wrapChatRowSwipe(el, {
    chat: c, capabilities: caps, strings,
    onAction: (action, detail) => applyChatRowAction(listEl, state, c, action, opts, detail),
  });
  if (opts.hoverActions && c.address) node = wrapChatRowActions(listEl, state, c, el, node, opts, strings, caps);   // on a desktop
  /* The list is drawn again at each message, also while a menu is open: its row must stay above the dark layer. */
  if (c.address && c.address === liftedRow) {
    node.dataset.menuLift = 'row';
  }
  return node;
}

/* The head of a part: a button that folds it; aria-expanded says the state. state.fold holds it, and the page keeps
 * it for this device (onFold). */
function buildSectionHead(listEl, state, sec, opts, strings) {
  const b = document.createElement('button');
  b.type = 'button';
  b.className = 'c-chats-section';
  b.dataset.section = sec.key;
  b.dataset.count = String(sec.count);   // patchChatRows compares it: the number of a folded part can change too
  b.setAttribute('aria-expanded', sec.folded ? 'false' : 'true');
  b.append(icon(sec.folded ? 'chevron-right' : 'chevron-down', { size: 16 }));
  const label = document.createElement('span');
  label.className = 'c-chats-section__label';
  label.textContent = sec.key === 'pinned' ? (strings.pinnedSection || 'Pinned') : (strings.chats || 'Chats');
  const count = document.createElement('span');
  count.className = 'c-chats-section__count';
  count.textContent = String(sec.count);
  b.append(label, count);
  b.addEventListener('click', () => {
    const fold = { ...(state.fold || {}) };
    fold[sec.key] = !fold[sec.key];
    state.fold = fold;
    if (opts.onFold) { try { opts.onFold(sec.key, fold[sec.key]); } catch (e) { /* a throw of the page must not stop the fold */ } }
    renderChatsList(listEl, state, opts);   // the head is built anew and gets the focus back there
  });
  return b;
}

/* The actions beside a row under the mouse: pin, mute, info, more. They stand BESIDE the row in a wrapper, because a
 * button cannot hold a button. They do the same as the menu, and "more" opens the menu itself. No stop for the Tab
 * key: from the keyboard the menu key on the row does all of it. */
function wrapChatRowActions(listEl, state, c, row, node, opts, strings, caps, bare = false) {
  const wrap = document.createElement('div');
  wrap.className = 'c-chatlist-row';
  wrap.dataset.rowAddress = String(c.address || '');
  const bar = document.createElement('span');
  bar.className = 'c-chatlist-row__acts';
  const add = (action, glyph, label, run) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'c-chatlist-row__act';
    b.dataset.action = action;
    b.tabIndex = -1;
    b.setAttribute('aria-label', label);
    b.title = label;
    b.append(icon(glyph, { size: 18 }));
    b.addEventListener('click', (e) => { e.stopPropagation(); run(b); });
    bar.append(b);
  };
  const act = (action) => applyChatRowAction(listEl, state, c, action, opts);
  if (bare) {                                           // its connection is being set up: the wrapper alone
    wrap.dataset.acts = '0';
    wrap.append(node, bar);
    return wrap;
  }
  /* pin moves the row, and the hover does not go along */
  if (caps.pin) add('pin', c.pinned ? 'pinned-off' : 'pin', c.pinned ? (strings.unpin || 'Unpin') : (strings.pin || 'Pin'), () => { clearRowHover(listEl); act('pin'); clearRowHover(listEl); });
  if (caps.mute) add('mute', c.muted ? 'bell' : 'bell-off', c.muted ? (strings.unmute || 'Unmute') : (strings.mute || 'Mute'), () => act('mute'));
  add('info', 'info-circle', strings.chatInfo || 'Chat info', () => act('info'));
  if (opts.rowMenu !== false) {
    add('more', 'dots', strings.moreOptions || 'More options', (b) => {
      let x = 0;
      let y = 0;
      try { const r = b.getBoundingClientRect(); x = r.left + r.width / 2; y = r.top + r.height / 2; } catch (e) { /* no layout */ }
      /* Like a real right click: pointerdown first, then contextmenu. Without the pointerdown the row would still
       * think of the click before and open nothing. Button 2 neither paints a press nor starts a long press. */
      const P = typeof PointerEvent === 'function' ? PointerEvent : MouseEvent;
      row.dispatchEvent(new P('pointerdown', { bubbles: true, cancelable: true, button: 2, buttons: 2, clientX: x, clientY: y, pointerType: 'mouse' }));
      row.dispatchEvent(new MouseEvent('contextmenu', { bubbles: true, cancelable: true, clientX: x, clientY: y }));
    });
  }
  wrap.dataset.acts = String(bar.children.length);   // how much room the text leaves for the buttons (chatlist-item.css)
  wrap.append(node, bar);
  return wrap;
}

/** Draws the whole list. patchChatRows changes single rows. */
export function renderChatsList(listEl, state, opts = {}) {
  const strings = opts.strings || getStrings();
  const caps = opts.capabilities || {};
  closeChatRowSwipe();                                   // an open swipe closes before its row goes
  /* Every long press that still waits ends: the release would go to a new row, and the timer of the old one would
   * open a menu later (chats-row-menu.js). */
  const hoverSnap = snapRowHover(trackChatsHover(listEl, opts)); // the row under the mouse and the focused row
  /* a head with the focus gives it to the new one */
  let secFocus = '';
  try {
    const ae = typeof document !== 'undefined' ? document.activeElement : null;
    if (ae && ae.classList && ae.classList.contains('c-chats-section') && listEl.contains(ae)) secFocus = ae.dataset.section || '';
  } catch (e) { /* no document */ }
  clearChatRowMenuTimers();
  listEl.textContent = '';                               // the old rows go with their listeners
  const ctx = {
    strings, caps,
    avCache: avatarCacheFor(listEl),                     // the decoded photos
    avatarSeen: new Set(),                               // an address that comes twice: one element cannot stand at two places
    liftedRow: liftedRowAddress(),                       // read one time for each drawing
  };

  // the pinned ones, then the rest by time, with the heads on a desktop
  const plan = chatsRenderPlan(state, opts);
  for (const entry of plan) {
    if (entry.kind === 'section') { listEl.append(buildSectionHead(listEl, state, entry, opts, strings)); continue; }
    const { kind, item } = entry;
    if (kind === 'request') { listEl.append(buildChatRequestNode(item, opts, strings)); continue; }
    const node = buildChatRowNode(listEl, state, item, opts, ctx);
    carryRowHover(listEl, node, hoverSnap);              // before it goes in, so that its first picture has the hover already
    listEl.append(node);
    /* The copy of a lifted row follows too: it stands at a fixed place, and another chat can be there now. AFTER the
     * row is in the list, because an element outside the page measures 0 and the copy would be gone. */
    if (!item.handshaking && item.address && item.address === ctx.liftedRow) {
      try { repaintRowGhost(node); } catch (e) { /* only for the look */ }
    }
  }
  // Above the limit, the photos that this drawing did not use go out.
  const { avCache, avatarSeen } = ctx;
  if (avCache.size > AVATAR_CACHE_MAX) {
    for (const k of avCache.keys()) {
      if (avCache.size <= AVATAR_CACHE_MAX) break;
      if (!avatarSeen.has(k)) avCache.delete(k);
    }
  }

  if (!plan.length) {
    const emptyEl = chatsEmptyState(state, strings, opts);
    if (emptyEl) listEl.append(emptyEl);           // null: still loading
  }
  restoreRowFocus(listEl, hoverSnap);                    // a focused row gets its focus back
  /* The same rule as for a row: a page without the focus never takes it (on a desktop the user types in the chat
   * pane), and a focus that went elsewhere stays there. */
  if (secFocus) {
    let mayFocus = true;
    try {
      if (typeof document.hasFocus === 'function' && !document.hasFocus()) mayFocus = false;
      const ae = document.activeElement;
      if (ae && ae !== document.body && ae.isConnected) mayFocus = false;
    } catch (e) { mayFocus = false; }
    const head = mayFocus ? Array.from(listEl.querySelectorAll('.c-chats-section')).find((h) => h.dataset.section === secFocus) : null;
    if (head) { try { head.focus({ preventScroll: true }); } catch (e) { /* gone */ } }
  }
  return listEl;
}

/* Which element counts as "under the mouse", and its key, the address. */
function trackChatsHover(listEl, opts = {}) {
  /* With the actions on a desktop it is the wrapper of the row and its buttons: on a button the mouse is still on
   * the row. */
  if (opts.hoverActions) trackRowHover(listEl, '.c-chatlist-row', (row) => row.dataset.rowAddress || '');
  else trackRowHover(listEl, '.c-chatlist-item', (row) => row.dataset.address || '');
  return listEl;
}

/* The key of an element of the list, and of an entry of the plan: a request, a head or a chat. null = it has none. */
function chatRowNodeKey(node) {
  if (!node || node.nodeType !== 1) return null;
  if (node.classList.contains('c-contact-request')) return 'r:' + (node.dataset.requestAddress || '');
  if (node.classList.contains('c-chats-section')) return 's:' + (node.dataset.section || '');   // a head
  const btn = node.classList.contains('c-chatlist-item') ? node : node.querySelector('.c-chatlist-item');
  return btn && btn.dataset.address ? 'c:' + btn.dataset.address : null;
}
function planEntryKey({ kind, key, item }) {
  if (kind === 'section') return 's:' + key;
  return item && item.address ? (kind === 'request' ? 'r:' : 'c:') + item.address : null;
}

/* The one row that stands at another place than in the plan: { from, to }, or null when more than that is different. A
 * new message takes a chat up (the last element that differs comes to the first place that differs), a deleted one can
 * take it down. Only a row of `want` may move. */
function oneRowMoved(have, keys, want) {
  const first = keys.findIndex((k, i) => k !== have[i]);
  let last = keys.length - 1;
  while (last > first && keys[last] === have[last]) last--;
  for (const [from, to] of [[last, first], [first, last]]) {
    if (have[from] !== keys[to] || have[from].slice(0, 2) !== 'c:' || !want.has(have[from].slice(2))) continue;
    const after = have.slice();
    after.splice(to, 0, after.splice(from, 1)[0]);
    if (after.every((k, i) => k === keys[i])) return { from, to };
  }
  return null;
}

/** Changes single rows: a state, "is typing", a reaction, a photo in place, and a new message, which also takes ONE of
 * the rows to its new place. Every other row keeps its element, so an open swipe, a long press, the hover and the focus
 * stay there. Anything else (two rows that move, a row that is not there, another number in a head, a request card, a
 * row under an open menu, a move while a menu is open) returns false, and the caller draws the whole list. */
export function patchChatRows(listEl, state, addresses, opts = {}) {
  const want = new Set((addresses || []).filter(Boolean).map(String));
  const timeline = chatsRenderPlan(state, opts);   // the same plan as the whole drawing
  const kids = Array.from(listEl.children);
  if (!timeline.length || kids.length !== timeline.length) return false;
  const keys = timeline.map(planEntryKey);
  const have = kids.map(chatRowNodeKey);
  if (keys.includes(null) || have.includes(null) || new Set(keys).size !== keys.length) return false;   // no key, or one key twice: draw all
  const liftedRow = liftedRowAddress();
  let moved = -1;
  if (keys.some((k, i) => k !== have[i])) {
    const move = liftedRow ? null : oneRowMoved(have, keys, want);   // the copy of a lifted row stands at a fixed place
    if (!move) return false;
    kids.splice(move.to, 0, kids.splice(move.from, 1)[0]);           // from here on in the order of the plan
    moved = move.to;
  }
  const targets = [];
  for (let i = 0; i < timeline.length; i++) {
    const { kind, count, item } = timeline[i];
    if (kind === 'section') {
      if (kids[i].dataset.count !== String(count)) return false;     // another number in a head: draw all
    } else if (want.has(String(item.address))) {
      if (kind === 'request' || item.address === liftedRow) return false;
      targets.push(i);
    }
  }
  if (!targets.length) return true;                        // nothing of it is on the page, and the page is right
  const ctx = {
    strings: opts.strings || getStrings(),
    caps: opts.capabilities || {},
    avCache: avatarCacheFor(listEl),
    avatarSeen: new Set(),
    liftedRow,
  };
  // A new element has no :hover until the mouse moves, so the hover and the focus are carried over.
  const hoverSnap = snapRowHover(trackChatsHover(listEl, opts), targets.map((i) => kids[i]));
  for (const i of targets) {
    const node = buildChatRowNode(listEl, state, timeline[i].item, opts, ctx);
    carryRowHover(listEl, node, hoverSnap);
    if (i === moved) {
      kids[i].remove();
      listEl.insertBefore(node, kids[i + 1] || null);      // the rows behind it are still the old ones: the loop goes forward
    } else {
      kids[i].replaceWith(node);
    }
  }
  restoreRowFocus(listEl, hoverSnap);
  return true;
}

/** An action from the menu, the swipe or the buttons: changes the model, tells the page (onPersist, which sends the
 * command to C#) and draws again. 'deleteContact' removes the same row as 'delete'; only the command is another one.
 * 'info' changes nothing. `detail` has the choices of the delete question. */
export function applyChatRowAction(listEl, state, chat, action, opts = {}, detail = {}) {
  switch (action) {
    case 'pin': chat.pinned = !chat.pinned; break;
    case 'mute': chat.muted = !chat.muted; break;
    case 'favorite': chat.favorite = !chat.favorite; break;   // C# keeps it and answers with setChatFavorite
    /* There is no 'markRead': C# has no command for it, the number would come back, and the other person would get
     * no receipt. */
    // What goes besides the row (media, the contact) stands in `detail` and `action`.
    case 'delete':
    case 'deleteContact':
    case 'revokeRequest': state.chats = (state.chats || []).filter((c) => c !== chat); break;   // a hidden request goes too
    case 'info': if (opts.onChatInfo) opts.onChatInfo(chat); return;   // no change of the model
    default: return;
  }
  if (opts.onPersist) opts.onPersist(action, chat, detail);      // C# keeps it
  renderChatsList(listEl, state, opts);
  if (opts.onModelChange) opts.onModelChange(state);
}

/* ————————————————————— a request that was accepted ————————————————————— */

/** Accepts a request: it leaves the list, and a chat with `handshaking` comes in ("Setting up a secure connection…").
 * Returns that chat for completeHandshake, or null when the request is gone already (a double tap). */
export function acceptContactRequest(listEl, state, req, opts = {}) {
  if (!req || (state.requests || []).indexOf(req) === -1) return null;
  const strings = opts.strings || getStrings();
  state.requests = (state.requests || []).filter((r) => r !== req);
  const chat = {
    name: req.name, nick: req.nick, address: req.address, avatar: req.avatar,
    type: 'direct', timestamp: Date.now(), handshaking: true, unread: 0, mention: false,
    excerpt: { type: 'typing', text: strings.handshakeEstablishing || 'Setting up a secure connection…' },
  };
  state.chats = [chat, ...(state.chats || [])];
  renderChatsList(listEl, state, opts);
  if (opts.onModelChange) opts.onModelChange(state);
  return chat;
}

/** Ends "Setting up a secure connection…": the chat can be opened and goes to the top. The home page calls it after
 * 3 seconds; C# sends no sign for it. Nothing happens for a chat that was deleted in the meantime. */
export function completeHandshake(listEl, state, chat, opts = {}) {
  if (!chat || (state.chats || []).indexOf(chat) === -1 || !chat.handshaking) return;
  const strings = opts.strings || getStrings();
  chat.handshaking = false;
  chat.excerpt = { type: 'text', text: strings.handshakeReady || '' };   // empty until a message comes
  chat.timestamp = Date.now();
  renderChatsList(listEl, state, opts);
  if (opts.onModelChange) opts.onModelChange(state);
}

/** Builds the list and draws it. */
export function createChatsList(state, opts = {}) {
  const el = document.createElement('div');
  el.className = 'c-chats-list';
  renderChatsList(el, state, opts);
  return el;
}

/* change the state, draw, return the list */

export function setChatsFilter(listEl, state, filter, opts) {
  state.filter = filter;
  return renderChatsList(listEl, state, opts);
}

export function setChatsQuery(listEl, state, query, opts) {
  state.query = query;
  return renderChatsList(listEl, state, opts);
}
