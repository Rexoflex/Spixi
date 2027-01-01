/* The row under an open menu stands above the dark layer. The mark goes on `.c-swipe`, the outer element of a row,
 * and not on the row inside: the drawer inside uses transform and will-change, which make a stacking context that
 * would hold the row down, and `.c-swipe` itself cuts at its edge. Without a drawer the row itself gets it.
 * Only when the menu stands at the row (`sheet.dataset.mAnchor`): not for a bottom sheet, not on desktop. The value
 * is 'row', because a chat row needs a ground of its own; a message has none, so that the canvas shows around the
 * bubble (message-menu.css). */
let liveRowLift = null;   // { addr, host, token } of the row that an open menu points at
let rowLiftToken = 0;     // so that the end of an old menu cannot take the mark of a new one

/* One record of the marked row, here and not in the DOM: a message of C# builds the rows again while the menu is
 * open, and a menu that closes is still in the DOM for a moment beside the next one.
 * The release runs over the whole document and at once at an action, not only when the sheet has gone: a marked row
 * takes no pointer, so a chat with a mark that stays could not be opened. */
function releaseRowLift() {
  liveRowLift = null;
  if (typeof document === 'undefined') return;
  try {
    /* first the copies: they are removed, not unmarked */
    const ghosts = document.querySelectorAll('[data-menu-ghost]');
    for (const g of ghosts) { try { g.remove(); } catch (e) {} }
  } catch (e) {}
  try {
    const lifted = document.querySelectorAll('[data-menu-lift="row"]');
    for (const n of lifted) { try { delete n.dataset.menuLift; } catch (e) {} }
  } catch (e) {}
}

/* A copy of the row at the same place, beside the dark layer and not inside the list. On iOS the list is a scroller
 * with a layer of its own, and no z-index lets a row in it stand above something outside. Two siblings keep their
 * order on every engine.
 * Where the mark alone works, the copy covers the row exactly. A row that cannot be measured gets none.
 * The geometry is inline on purpose: a `position` in the stylesheet would compete with the rule for the mark. */
function paintRowGhost(host, lift) {
  if (typeof document === 'undefined' || !host || !lift) return;
  try {
    const r = lift.getBoundingClientRect();
    if (!r || !(r.width > 0) || !(r.height > 0)) return;   // no measure, no copy
    const ghost = lift.cloneNode(true);
    ghost.dataset.menuGhost = '1';
    ghost.setAttribute('aria-hidden', 'true');
    /* the row itself stays for a screen reader; two equal ids would break getElementById */
    try {
      if (ghost.id) ghost.removeAttribute('id');
      const ided = ghost.querySelectorAll('[id]');
      for (const n of ided) n.removeAttribute('id');
    } catch (e) {}
    const st = ghost.style;
    st.position = 'fixed';
    st.left = r.left + 'px';
    st.top = r.top + 'px';
    st.width = r.width + 'px';
    st.height = r.height + 'px';
    st.margin = '0';
    /* the parent of the sheet is the parent of the dark layer too, so the three z-index values order them */
    host.appendChild(ghost);
  } catch (e) { /* only for the look: it must not break the menu */ }
}

function liftPressedRow(sheet, row, address) {
  if (!sheet || !sheet.dataset || sheet.dataset.mAnchor === undefined || !row) return () => {};
  /* The row may have been built again during the long press: take the one that is on screen now. An element that is
   * out of the page measures 0, and there would be no copy. */
  let src = row;
  if (!row.isConnected && address) {
    try {
      const live = document.querySelector('.c-chatlist-item[data-address="' + CSS.escape(String(address)) + '"]');
      if (live) src = live;
    } catch (e) { /* no CSS.escape or an odd address: keep the row */ }
  }
  const lift = (src.closest && src.closest('.c-swipe')) || src;
  if (!lift || !lift.dataset) return () => {};
  releaseRowLift();                       // one mark at a time
  lift.dataset.menuLift = 'row';
  const token = ++rowLiftToken;
  liveRowLift = { addr: address ? String(address) : '', host: sheet.parentNode || null, token };
  paintRowGhost(sheet.parentNode, lift);
  /* The sheet calls this up to 400 ms after it closed: the token keeps it from the mark of a newer menu. */
  return () => { if (liveRowLift && liveRowLift.token === token) releaseRowLift(); };
}

/** The list was built again under an open menu: the copy is made anew for the new row, else an old one would stand
 * over another chat. */
export function repaintRowGhost(node) {
  if (!liveRowLift || !liveRowLift.host || !node) return;
  try {
    const ghosts = document.querySelectorAll('[data-menu-ghost]');
    for (const g of ghosts) { try { g.remove(); } catch (e) {} }
  } catch (e) {}
  const lift = (node.closest && node.closest('.c-swipe')) || node;
  paintRowGhost(liveRowLift.host, lift);
}

/** The address of the row that an open menu points at, or ''. renderChatsList asks for each row and sets the mark
 * again. Empty on desktop and for a bottom sheet. */
export function liftedRowAddress() {
  return liveRowLift ? liveRowLift.addr : '';
}

/** The menu of a chat row: pin, mute, favourite, chat info, delete. A long press of 500 ms (stopped by a move of more
 * than 10 px) or a right click opens it. Each entry with a capability shows only when C# has the command; Chat info
 * is always there. A chat whose connection is being set up has no menu.
 * openChatRowMenu({ chat, row, host, onAction, strings, capabilities }) → sheet. With `row` the menu stands at it on
 * a phone, without it is a bottom sheet. onAction gets 'pin' | 'mute' | 'favorite' | 'info' | 'delete' |
 * 'revokeRequest'. attachChatRowMenu(row, opts) wires a row. */
import { getStrings } from './strings-runtime.js';
import { icon } from './icons.js';
import { createAvatar, realNick } from './avatar.js';
import { createSheet, openSheet, closeSheet } from './sheet.js';
import { createModal, openModal } from './modal.js';
import { createButton } from './button.js';
import { closeChatRowSwipe } from './chats-swipe.js';
import { isOverlayOpen } from './overlay.js';
import { anchorSheetToRow } from './desktop-anchors.js';
import { attachTouchPressGuard } from './message-menu.js';   // a scroll does not open the menu

const CHATMENU_LONG_PRESS_MS = 500;
const CHATMENU_MOVE_CANCEL_PX = 10;   // a longer way is a scroll

/* Whether the row is a room: a room can be left, a person can be removed, and both cannot be undone. `=== true` on
 * purpose: another value must not turn a person into a room. The avatar asks something else (which glyph) and reads
 * `type` alone. */
function isRoomRow(chat) {
  return chat.type === 'group' || chat.type === 'bot' || chat.isGroup === true;
}

export function openChatRowMenu({ chat = {}, row = null, host, onAction, onNeedGroups, strings = getStrings(), capabilities = {} } = {}) {
  closeChatRowSwipe();                              // a row that is swiped open closes when a sheet comes
  const content = document.createElement('div');
  content.className = 'c-msgmenu';
  const list = document.createElement('div');
  list.className = 'c-msgmenu__list';

  const act = (action) => {
    // Before the action: it builds the list again in this same task, and the sheet reports its end much later.
    releaseRowLift();
    closeSheet(sheet);
    if (onAction) onAction(action);
  };
  const item = (glyph, label, onClick, destructive = false) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'c-msgmenu__item';
    if (destructive) b.dataset.destructive = '';
    b.append(icon(glyph, { size: 20 }), document.createTextNode(label));
    b.addEventListener('click', onClick);
    list.append(b);
  };

  // The label and the glyph say what the tap will do.
  if (capabilities.pin) {
    item(chat.pinned ? 'pinned-off' : 'pin',
         chat.pinned ? (strings.unpin || 'Unpin') : (strings.pin || 'Pin'),
         () => act('pin'));
  }
  if (capabilities.mute) {
    item(chat.muted ? 'bell' : 'bell-off',
         chat.muted ? (strings.unmute || 'Unmute') : (strings.mute || 'Mute'),
         () => act('mute'));
  }
  /* C# keeps the favourites (ixian:favchat:<address>:on|off, answer: setChatFavorite). One glyph for both states;
   * the label says which. */
  if (capabilities.favorites) {
    item('heart-plus',
         chat.favorite ? (strings.unfavorite || 'Remove from favorites') : (strings.favorite || 'Add to favorites'),
         () => act('favorite'));
  }
  /* There is no "Mark as read": C# has no command for it, so the badge would come back and the other person would
   * get no receipt. */
  item('info-circle', strings.chatInfo || 'Chat info', () => act('info'));
  // Delete stands last and needs its capability: without the command of C# the row would come back with the next list.
  if (capabilities.delete && chat.request) {
    /* A request that is not answered yet is hidden, not deleted: the contact stays, so that an accept that comes
     * later still works. The words say so. */
    item('eye-off', strings.hideRequest || 'Hide request', () => {
      releaseRowLift();
      closeSheet(sheet);
      openRevokeRequestFlow({ chat, host, onAction, strings });
    });
  } else if (capabilities.delete) {
    item('trash', strings.deleteChat || 'Delete chat', () => {
      releaseRowLift();
      closeSheet(sheet);
      openDeleteFlow({ chat, host, onAction, onNeedGroups, strings });
    }, true);
  }

  content.append(list);
  /* onDismiss runs on every way out (an action, a tap outside, Esc, Back). A mark that stays would leave a chat that
   * nobody can tap. */
  let undoLift = () => {};
  const sheet = createSheet({ content, host, strings, onDismiss: () => undoLift(), blurDismiss: true });
  openSheet(sheet);
  /* on a phone the menu stands at the row; without a row it is a bottom sheet */
  anchorSheetToRow(sheet, row, { host, address: chat && chat.address });
  undoLift = liftPressedRow(sheet, row, chat && chat.address);
  return sheet;
}

/** Photo and name of the person, on top of the questions that delete something. */
function deletePeerHeader(chat, strings) {
  const h = document.createElement('div');
  h.className = 'c-delete-chat__peer';
  h.append(createAvatar({ src: chat.avatar, name: chat.name, address: chat.address, size: 40, group: chat.type === 'group', strings }));
  const nm = document.createElement('span');
  nm.className = 'c-delete-chat__name';
  nm.textContent = realNick(chat.name, chat.address) || chat.address || '';
  h.append(nm);
  return h;
}

/** One line with a box: { row, input }. The row is a button with role=checkbox, and `input.checked` reads it. */
function deleteCheckbox(label, { checked = false, disabled = false } = {}) {
  const row = document.createElement('button');
  row.type = 'button';
  row.className = 'c-delete-chat__opt u-hover';
  row.setAttribute('role', 'checkbox');
  row.setAttribute('aria-checked', String(!!checked));
  if (disabled) { row.disabled = true; row.setAttribute('aria-disabled', 'true'); }
  const txt = document.createElement('span');
  txt.className = 'c-delete-chat__opt-label';
  txt.textContent = label;
  const check = document.createElement('span');
  check.className = 'c-delete-chat__check';
  check.setAttribute('aria-hidden', 'true');
  check.append(icon('check', { size: 16 }));
  row.append(txt, check);
  const api = { row, get checked() { return row.getAttribute('aria-checked') === 'true'; } };
  row.addEventListener('click', () => {
    if (row.disabled) return;
    row.setAttribute('aria-checked', String(!api.checked));
  });
  return { row, input: api };
}

/** Remove a contact, or leave a room. Ixian-Core refuses to remove a contact who is in one of the user's groups, so
 * the sheet lists those groups (onNeedGroups → ixian:sharedGroups:<address> → setRemoveSheetGroups) and offers to
 * leave them. Remove waits until each of them is ticked. A room has no such list.
 * onRemove({ leaveGroups: [addresses] }) comes one time, after the confirm. */
export function openRemoveContactSheet({ chat = {}, host, strings = getStrings(), onNeedGroups, onRemove, onKeep } = {}) {
  const isGroup = isRoomRow(chat);
  const content = document.createElement('div');
  content.className = 'c-remove-contact';
  content.append(deletePeerHeader(chat, strings));

  const body = document.createElement('p');
  body.className = 'c-delete-chat__body';
  body.textContent = isGroup
    ? (chat.amOwner
      ? (strings.leaveOwnerBody || 'You own this group. If you leave, the group and its messages are removed from your device and from the devices of all members.')
      : (strings.leaveGroupBody || 'Leave this group? You stop receiving its messages. Your copy of the chat is removed from this device.'))
    : (strings.removeSheetBody || 'Remove this contact from your device? Their chat and files go with them. They keep their copy.');
  content.append(body);

  /* the groups that both are in, for a person only */
  let groupsEl = null;
  let hint = null;
  const selected = new Set();
  let groups = null;                                     // null = not known yet
  if (!isGroup) {
    groupsEl = document.createElement('div');
    groupsEl.className = 'c-remove-contact__groups';
    const gTitle = document.createElement('h3');
    gTitle.className = 'c-remove-contact__title';
    gTitle.textContent = strings.sharedGroupsTitle || 'Groups you are both in';
    groupsEl.append(gTitle);
    hint = document.createElement('p');
    hint.className = 'c-remove-contact__hint';
    hint.setAttribute('role', 'status');
    hint.textContent = strings.sharedGroupsLoading || 'Checking your groups…';
    groupsEl.append(hint);
    content.append(groupsEl);
  }

  const err = document.createElement('p');
  err.className = 'c-remove-contact__error';
  err.setAttribute('role', 'alert');
  err.hidden = true;
  content.append(err);

  const actions = document.createElement('div');
  actions.className = 'c-remove-contact__actions';
  let sheet = null;
  const keep = createButton({ label: strings.keepContact || 'Keep contact', type: 'text', size: 44,
    onClick: () => { closeSheet(sheet); } });
  const remove = createButton({
    label: isGroup ? (strings.leaveGroup || 'Leave group') : (strings.removeContact || 'Remove contact'),
    type: 'fill', size: 44, intent: 'destructive',
    onClick: () => confirmRemove(),
  });
  remove.classList.add('c-remove-contact__cta');
  const removeLabel = remove.querySelector('.c-button__label');
  actions.append(keep, remove);
  content.append(actions);

  function blockersLeft() {
    if (!groups) return [];
    return groups.filter((g) => !selected.has(g.address));
  }
  function syncCta() {
    if (isGroup) { remove.disabled = false; return; }
    if (groups === null) { remove.disabled = true; return; }   // not known yet: do not remove blind
    const left = blockersLeft().length;
    remove.disabled = left > 0;
    if (removeLabel) {
      removeLabel.textContent = selected.size
        ? (strings.leaveAndRemove || 'Leave {n} & remove').split('{n}').join(String(selected.size))
        : (strings.removeContact || 'Remove contact');
    }
    if (hint) {
      hint.textContent = !groups.length
        ? (strings.noSharedGroupsRemovable || 'No shared groups. This contact can be removed.')
        : (left
          ? (strings.sharedGroupsBlock || 'A contact who is in one of your groups cannot be removed. Tick the groups to leave them first, or keep the contact.')
          : (strings.sharedGroupsReady || 'You will leave the ticked groups and their chats are removed from this device. Then the contact is removed.'));
    }
  }
  function renderGroups() {
    if (!groupsEl) return;
    for (const old of groupsEl.querySelectorAll('.c-remove-contact__row')) old.remove();
    for (const g of groups || []) {
      const row = document.createElement('button');
      row.type = 'button';
      row.className = 'c-remove-contact__row';
      row.setAttribute('role', 'checkbox');
      row.setAttribute('aria-checked', String(selected.has(g.address)));
      row.append(createAvatar({ name: g.name || '', address: g.address || '', size: 40, group: true }));
      const nm = document.createElement('span');
      nm.className = 'c-remove-contact__rowname';
      nm.textContent = g.name || g.address || '';
      const check = document.createElement('span');
      check.className = 'c-delete-chat__check';
      check.setAttribute('aria-hidden', 'true');
      check.append(icon('check', { size: 16 }));
      row.append(nm, check);
      row.addEventListener('click', () => {
        const on = !selected.has(g.address);
        if (on) selected.add(g.address); else selected.delete(g.address);
        row.setAttribute('aria-checked', String(on));
        syncCta();
      });
      groupsEl.insertBefore(row, hint);
    }
    syncCta();
  }
  let fired = false;                                     // one time for each sheet
  function confirmRemove() {
    if (remove.disabled || fired) return;
    const leaveGroups = [...selected];
    // closeSheet does nothing when the sheet has gone already
    const fire = () => { if (fired) return; fired = true; if (onRemove) onRemove({ leaveGroups }); closeSheet(sheet); };
    if (!leaveGroups.length) { fire(); return; }
    /* One question at a time: the sheet closes first, and the confirm opens when it is gone. Both at once would put
     * two red buttons on screen, and a tap outside could reach the wrong one. `_escalating` says that the user goes
     * on, so onKeep must not run. */
    sheet._escalating = () => openLeaveConfirm(leaveGroups, fire);
    closeSheet(sheet);
  }

  function openLeaveConfirm(leaveGroups, fire) {
    openModal(createModal({
      title: (strings.leaveGroupsConfirmTitle || 'Leave {n} groups and remove {name}?')
        .split('{n}').join(String(leaveGroups.length)).split('{name}').join(realNick(chat.name, chat.address) || chat.address || ''),
      // to leave a group deletes its chat on this device: the text says so
      body: strings.leaveGroupsConfirmBody || 'You leave the ticked groups first. Their chats are removed from this device. Then the contact is removed. A group that you own is removed for all its members.',
      role: 'alertdialog', host,
      actions: [
        // The sheet is gone already, so Cancel tells the host the same as closing it does.
        { label: strings.cancel || 'Cancel', type: 'text', autofocus: true,
          onClick: () => { if (onKeep) onKeep(); } },
        { label: strings.leaveAndRemoveConfirm || 'Leave & remove', type: 'fill', intent: 'destructive', onClick: fire },
      ],
    }));
  }

  sheet = createSheet({ content, host, strings,
    title: isGroup ? (strings.leaveGroupTitle || 'Leave group?') : (strings.removeSheetTitle || 'Remove contact?'),
    onDismiss: () => {
      if (liveRemoveSheet === sheet) liveRemoveSheet = null;
      /* This runs when the sheet has gone. Going on to the confirm is not "keep": the confirm answers then. */
      if (sheet._escalating) { const go = sheet._escalating; sheet._escalating = null; go(); return; }
      if (!sheet._removed && onKeep) onKeep();
    } });
  sheet._removed = false;
  sheet._address = chat.address || '';
  liveRemoveSheet = sheet;
  sheet._setGroups = (list) => { groups = (list || []).filter((g) => g && g.address); renderGroups(); };
  sheet._setError = (msg) => { err.hidden = !msg; err.textContent = msg || ''; };
  const origFire = onRemove;
  onRemove = (p) => { sheet._removed = true; if (origFire) origFire(p); };
  syncCta();
  openSheet(sheet);
  if (!isGroup) {
    if (onNeedGroups) {
      onNeedGroups(chat.address);                          // the host asks C#, the answer comes through setRemoveSheetGroups
      // No answer after 4 s: the line says so. Remove stays off, because Core would refuse; the way out is Keep.
      const belt = setTimeout(() => {
        if (groups !== null || !isOverlayOpen(sheet)) return;
        if (hint) hint.textContent = strings.sharedGroupsUnknown || 'Could not check your groups. Keep the contact and try again.';
      }, 4000);
      sheet.addEventListener('transitionend', () => { if (!isOverlayOpen(sheet)) clearTimeout(belt); }, { once: true });
    } else {
      sheet._setGroups(chat.sharedGroups || []);           // a host without C#
    }
  }
  return sheet;
}

/** The answer to onNeedGroups: [{ name, address }] for the open sheet of `address`. An answer for another person, or
 * for a sheet that has gone, is dropped. True when it was taken. */
let liveRemoveSheet = null;
// open = on the stack of overlays: a sheet that slides out is still in the DOM and must not take the answer
export function setRemoveSheetGroups(address, groups) {
  const sh = liveRemoveSheet;
  if (!sh || !isOverlayOpen(sh) || String(sh._address || '') !== String(address || '')) return false;
  sh._setGroups(groups || []);
  return true;
}

/** The result of the command: 'blocked' asks again and names the groups; everything else is a message of the host.
 * True when an open sheet took it. */
export function setRemoveSheetResult(address, status, groups, strings = getStrings()) {
  const sh = liveRemoveSheet;
  if (!sh || !isOverlayOpen(sh) || String(sh._address || '') !== String(address || '')) return false;
  if (status === 'blocked') {
    sh._setGroups(groups || []);
    sh._setError(strings.removeBlockedInline || 'Still a member of the groups above. Tick them to leave first.');
    return true;
  }
  return false;
}

/** Delete a chat: who it is, and what goes. The chat is always ticked; media and files, and "Remove contact" or
 * "Leave group", are for the user to tick. With "Remove contact" the sheet above follows.
 * onAction('delete', { media, leaveGroup }) → ixian:removehistory:<address>, or ixian:leavegroup:<address>, which
 * deletes the history as well. onAction('deleteContact', …) → ixian:removecontact:<address>:<leave>. */
export function openDeleteFlow({ chat = {}, host, onAction, onNeedGroups, strings = getStrings() } = {}) {
  const content = document.createElement('div');
  content.className = 'c-delete-chat';
  content.append(deletePeerHeader(chat, strings));
  const optsWrap = document.createElement('div');
  optsWrap.className = 'c-delete-chat__opts';
  // Always ticked and off: it says what happens. Media and files are a real choice.
  let step1Fired = false;
  const cbChat = deleteCheckbox(strings.deleteChatOpt || 'Delete chat', { checked: true, disabled: true });
  const cbMedia = deleteCheckbox(strings.deleteMediaOpt || 'Delete media & files');
  optsWrap.append(cbChat.row, cbMedia.row);
  /* Never ticked by default: it cannot be undone. A room has no contact to remove. */
  const isGroupChat = isRoomRow(chat);
  const cbContact = isGroupChat ? null : deleteCheckbox(strings.removeContactOpt || 'Remove contact');
  if (cbContact) optsWrap.append(cbContact.row);
  /* For a room the line is "Leave group". Without the tick the chat is deleted and the user is still a member: it
   * comes back with the next message. Never ticked by default: the others see it. */
  const cbLeave = isGroupChat ? deleteCheckbox(strings.leaveGroup || 'Leave group') : null;
  if (cbLeave) optsWrap.append(cbLeave.row);
  content.append(optsWrap);
  if (chat.threads) {
    const note = document.createElement('p');
    note.className = 'c-delete-chat__body';
    note.textContent = strings.threadsDeleted || 'This also deletes all threads in this chat.';
    content.append(note);
  }
  /* The message about leaving waits for members who are offline and takes the user off their list. When the owner
   * leaves, the group is removed for everyone. The text promises no time. */
  if (cbLeave) {
    const note = document.createElement('p');
    note.className = 'c-delete-chat__body';
    note.textContent = chat.amOwner
      ? (strings.leaveOwnerBody || 'You own this group. If you leave, the group and its messages are removed from your device and from the devices of all members.')
      : (strings.leaveGroupNote || 'Everyone in the group is told you left, even if they are offline right now.');
    content.append(note);
  }

  /* No second question for a room: the red button itself changes from "Delete" to "Leave and delete" with the tick,
   * and the note stands beside it. For a person the second sheet has work to do (the groups), here it would only ask
   * again. */
  const modal = createModal({
    title: strings.deleteChatTitle || 'Delete chat?',
    content, role: 'alertdialog', host,
    actions: [
      { label: strings.cancel || 'Cancel', type: 'text', autofocus: true },   // the safe button has the focus
      { label: strings.delete || 'Delete', type: 'fill', intent: 'destructive',
        onClick: () => {
          if (step1Fired) return;                              // one time
          step1Fired = true;
          const media = cbMedia.input.checked;
          // One action, one command: the leave goes along as a flag, because ixian:leavegroup: deletes the history
          // itself.
          const leaveGroup = !!(cbLeave && cbLeave.input.checked);
          if (onAction) onAction('delete', { media, leaveGroup });
          // only with the tick does the sheet for the contact follow
          if (!cbContact || !cbContact.input.checked) return;
          openRemoveContactSheet({
            chat, host, strings, onNeedGroups,
            onRemove: ({ leaveGroups }) => { if (onAction) onAction('deleteContact', { media, leaveGroups }); },
          });
        } },
    ],
  });
  /* The word on the button follows the same box that the action reads. This listener is added after the one that
   * changes the box, so it reads the new value. */
  if (cbLeave) {
    const cta = [...modal.querySelectorAll('.c-modal__actions .c-button')].pop();
    const lab = cta ? cta.querySelector('.c-button__label') : null;
    if (lab) {
      cbLeave.row.addEventListener('click', () => {
        lab.textContent = cbLeave.input.checked
          ? (strings.leaveAndDelete || 'Leave and delete')
          : (strings.delete || 'Delete');
      });
    }
  }
  openModal(modal);
}

/** Hide a request that is not answered yet. To remove the contact would destroy what a later accept needs: the other
 * person would accept and get a chat that never delivers. Hidden, the contact stays, and an accept brings the chat
 * back. Nothing is lost, so nothing is red. The chat page opens this too. */
export function openRevokeRequestFlow({ chat = {}, host, onAction, strings = getStrings() } = {}) {
  const content = document.createElement('div');
  content.className = 'c-delete-chat';
  content.append(deletePeerHeader(chat, strings));
  const body = document.createElement('p');
  body.className = 'c-delete-chat__body';
  body.textContent = strings.hideRequestBody
    || 'The chat is hidden from your list. They still see the request; if they accept it, the chat comes back.';
  content.append(body);
  let fired = false;
  openModal(createModal({
    title: strings.hideRequestTitle || 'Hide this request?',
    content, role: 'alertdialog', host,
    actions: [
      { label: strings.keepContactRequest || 'Keep request', type: 'text', autofocus: true },
      { label: strings.hideRequestConfirm || 'Hide', type: 'fill',
        onClick: () => { if (fired) return; fired = true; if (onAction) onAction('revokeRequest'); } },
    ],
  }));
}

/* A long press that still waits must not outlive its row. The list is built again at each message of C#: the release
 * then goes to the new row, and the timer of the old one would open a menu later, perhaps over another page. So
 * renderChatsList clears every waiting press before it takes the rows out, and a page that goes out of sight does
 * too. A long press can be lost by that; the user can repeat it. */
const armedRowPresses = new Set();

/** Ends every long press that still waits. */
export function clearChatRowMenuTimers() {
  for (const cancel of Array.from(armedRowPresses)) {
    try { cancel(); } catch (e) { /* one broken row must not stop the others */ }
  }
}

if (typeof document !== 'undefined') {
  /* A native page over this one does not always send a pointercancel. */
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) clearChatRowMenuTimers();
  });
  if (typeof window !== 'undefined') window.addEventListener('pagehide', clearChatRowMenuTimers);
}

/** The long press (touch) and the right click of one row. */
export function attachChatRowMenu(row, opts = {}) {
  let timer = null;
  let startX = 0;
  let startY = 0;
  let fired = false;
  let touchDown = false;                        // the last press was a finger: only that one vibrates
  /* One vibration for each menu that a finger opened; the host has the command for it. */
  const buzz = () => { const t = touchDown; touchDown = false; if (t && typeof opts.onLongPress === 'function') { try { opts.onLongPress(); } catch (e) { /* host */ } } };
  const press = attachTouchPressGuard(row);   // a press that became a scroll opens no menu (message-menu.js)

  const cancel = () => {
    if (timer) { clearTimeout(timer); timer = null; }
    armedRowPresses.delete(cancel);
  };

  row.addEventListener('pointerdown', (e) => {
    fired = false;                              // a new press
    touchDown = e.pointerType === 'touch';
    if (e.button !== 0) return;                 // the right button opens the menu through contextmenu
    // On desktop only a finger can press long; a held mouse button opens nothing.
    if (document.documentElement.hasAttribute('data-desktop') && e.pointerType !== 'touch') return;
    startX = e.clientX; startY = e.clientY;
    cancel();
    timer = setTimeout(() => {
      timer = null;
      armedRowPresses.delete(cancel);
      /* A row that was replaced, or a page out of sight, opens no menu. */
      if (document.hidden || !row.isConnected) return;
      if (press.voids()) return;   // this press moved or scrolled
      fired = true;
      openChatRowMenu({ row, ...opts });
      buzz();
    }, CHATMENU_LONG_PRESS_MS);
    armedRowPresses.add(cancel);
  });
  row.addEventListener('pointermove', (e) => {
    if (timer && (Math.abs(e.clientX - startX) > CHATMENU_MOVE_CANCEL_PX ||
                  Math.abs(e.clientY - startY) > CHATMENU_MOVE_CANCEL_PX)) cancel();
  });
  row.addEventListener('pointerup', cancel);
  row.addEventListener('pointercancel', cancel);
  // the release after a long press must not open the chat
  row.addEventListener('click', (e) => {
    if (fired) { e.preventDefault(); e.stopPropagation(); fired = false; }
  }, true);

  row.addEventListener('contextmenu', (e) => {
    e.preventDefault();
    if (press.voids()) return;                  // Android sends contextmenu for its own long press, also when the press became a scroll
    if (fired) return;                          // the long press opened it already
    cancel();
    fired = true;
    openChatRowMenu({ row, ...opts });
    buzz();                                     // Android can open it this way; a right click is no touch
  });

  /* The way from the keyboard: Shift+F10 and the menu key. The long press and the swipe need a pointer, so without
   * this nobody could reach an action of a row with the keyboard. Keep it, whatever stands in the menu. */
  row.addEventListener('keydown', (e) => {
    touchDown = false;                          // a key is no finger
    if (e.key === 'ContextMenu' || (e.shiftKey && e.key === 'F10')) {
      e.preventDefault();
      cancel();
      fired = false;                            // nothing to hold back at the next click
      openChatRowMenu({ row, ...opts });
    }
  });
}
