/** The info page of a contact, a group or a bot room, in order: hero (photo, name, nickname, address), quick actions,
 * settings and sections, members, groups in common, payments, the destructive card, shared items.
 * `context`: 'chat' = opened over a conversation · 'contact' = opened from the contacts or from a member; there
 * Message leads and Request can show. A room shows Message only when the host gives onMessage: contact_details.html
 * gives none for 'chat' (from the chat, or the row menu of the list). A section needs its data and its capability. An
 * async callback gets (payload, ctrl) with a one-shot ctrl: done() or fail(text), once for each try. */
import { getStrings } from './strings-runtime.js';
import { icon } from './icons.js';
import { createAvatar, realNick, setAvatarBadge, truncateAddressMiddle, safeImageSrc } from './avatar.js';
import { createButton, setLoading } from './button.js';
import { createTopbar } from './topbar.js';
import { createBadge } from './badge.js';
import { createSearchField } from './search-field.js';
import { createTxItem } from './txlist-item.js';
import { unfold } from './unfold.js';
import { createModal, openModal } from './modal.js';
import { overlayId, setOverlayOpts, dismissOverlay } from './overlay.js';
import { createSheet, openSheet, closeSheet } from './sheet.js';
import { openMemberSheet } from './member-sheet.js';
import { openMediaViewer } from './media-viewer.js';
import { formatLastSeen } from './timestamp.js';
import { createSharedSection } from './shared-items.js';
import { p1Shown } from './p1.js';   // temporary, goes out with the other [P1] log lines
import { onceCtrl } from './once-ctrl.js';

const SEARCH_FROM = 8;         // the search shows from 8 members; it is a filter, all members are listed without it
/* A room with at most this many members lists them above the shared items. A larger one lists them last and gets one
 * row above the shared items that jumps to them. */
const MEMBERS_FIRST_MAX = 11;
const TX_PREVIEW = 5;          // open, the payments show the newest 5
const SELF_DESTRUCT_OPTIONS = [        // in seconds; 0 = off. C# has no word for this yet
  { value: 0, key: 'sdOff', label: 'Off' },
  { value: 3600, key: 'sdHour', label: '1 hour' },
  { value: 86400, key: 'sdDay', label: '1 day' },
  { value: 604800, key: 'sdWeek', label: '1 week' },
];

function sectionLabel(text) {
  const l = document.createElement('h3');
  l.className = 'c-chat-info__label';
  l.textContent = text;
  return l;
}

/* A section: a wrapper with the label outside and one card with the rows. `cls` lands on the wrapper, so a selector
 * for a section (`__members`, `__txs`, `__danger` …) finds the section and not the card. */
function groupCard({ label, cls } = {}) {
  const wrap = document.createElement('div');
  wrap.className = 'c-chat-info__group' + (cls ? ' ' + cls : '');
  if (label) wrap.append(sectionLabel(label));
  const card = document.createElement('div');
  card.className = 'c-chat-info__card';
  wrap.append(card);
  return { wrap, card };
}

/* The icon of a row: one colour, no disc. The discs belong to the settings screens. The colour is a role in the
 * stylesheet: neutral, or error under [data-tone="error"]. */
function rowGlyph(glyph) {
  const g = icon(glyph, { size: 22 });
  g.classList.add('c-chat-info__row-glyph');
  return g;
}

/* A tile of the action row. The whole tile is the button: a glyph with a label inside.
 * A tile that toggles (Mute) tells its state by its label only. With aria-pressed as well, a screen reader would say
 * "Unmute, pressed": the action and the opposite state. */
function infoQuickAction({ glyph, label, onClick, action }) {
  const b = document.createElement('button');
  b.type = 'button';
  b.className = 'c-chat-info__qa';
  if (action) b.dataset.action = action;
  const g = icon(glyph, { size: 22 });
  g.classList.add('c-chat-info__qa-glyph');
  const lab = document.createElement('span');
  lab.className = 'c-chat-info__qa-label';
  lab.textContent = label;
  b.append(g, lab);
  if (onClick) b.addEventListener('click', onClick);
  return b;
}
/* At most four equal tiles: a fifth would be narrower than the word "Message" on a small phone. */
const QA_MAX = 4;

export function createChatInfo({
  kind = 'contact',              // 'contact' | 'group' | 'bot'
  context = 'chat',              // 'chat' | 'contact'
  name = '',
  address = '',
  avatar = null,                 // the photo of the hero; null, or a source that does not load, gives the gradient
  avatarSeed = '',               // what the colour is taken from when it is not the name
  online = false,                // the green dot on the avatar, 1:1 only
  shared = null,                 // the shared photos, files and links (parseSharedItems); null = no answer yet
  onSharedOpen = null,           // (item) → the host applies its rule for a tap: a link asks first
  onSharedAll = null,            // (kind) → the page "See all" at that kind
  onSharedMenu = null,           // (item) → the long-press menu of the host
  sharedTab = '',                // the kind to start on; the host keeps the pick over a rebuild
  onSharedTab = null,            // (kind) → the host remembers it
  lastSeen = 0,                  // when the contact was seen last, in local Unix seconds (0 = not known)
  agentChat = '',                // 1:1: '1' | '0' = the row "Show as agent chat" at this position; '' = no row (setChatInfoAgent)
  onAgentChat = null,            // ('1' | '0') → the host tells C#
  nickname = '',                 // 1:1: the user's own name for the contact. The name that the contact gave can be anything: the address is the truth
  memberCount = 0,
  members = [],                  // [{ name, address, admin, owner, relation }]
  blind = false,                 // the room hides who its members are
  amOwner = false,               // the user owns this group; C# sends it for himself only, so a blind group can have it too
  onGroupPhoto = null,           // owner of a group only: the camera button on the photo → ixian:groupPhoto
  notifications = true,
  media = [],                    // [{ id, thumb, kind }]
  allowRemoteImages = false,     // a remote http(s) thumb loads only when the host allows it;
                                 // a data:image/ thumb always may
  txs = [],                      // the payments with this contact (options of txlist-item), newest first
  selfDestruct = 0,              // the time after which messages disappear, in seconds; 0 = off
  capabilities = {},             // { notifications, media, admin, presence, selfDestruct }
  host,                          // where sheets and dialogs mount
  onBack,
  onNickname,                    // (nick, ctrl)
  onMessage,                     // open the 1:1 chat
  onCall,                        // start a voice call, 1:1 only
  onPay,                         // open the send page
  /* Shown only with context 'contact'. In a chat the same action stands in the attach sheet of the composer. With
   * Request the row can be full (Message, Call, Pay, Request); then Mute steps out. */
  onRequest,
  onAddressSheet,               // the address under the name opens the address sheet
  onNotifications,               // (next, ctrl): shown at once, taken back on fail
  onSelfDestruct,                // (seconds, ctrl), at each pick
  onMediaOpen, onMediaAll,
  onMemberAction,                // ('kick'|'ban', member, ctrl)
  onContactRequest,              // for the member sheet
  onViewContact,                 // for the member sheet: a contact opens his contact page
  onDeleteHistory, onRemoveContact, onLeave,   // (ctrl)
  hasThreads = () => false,      // 1:1: the chat has more than the main chat, asked when "Delete chat history" is tapped
  /* The host asks the question for Remove itself: contact details opens its remove sheet, which also names the
   * shared groups. A confirm of this component in front of it would ask the same thing two times. */
  removeContactOwnsConfirm = false,
  loading = false,               // the members are still on the way: skeleton rows, not an empty section
  sharedGroups = undefined,      // 1:1: [{ name, address }] of the groups that both are in; undefined or null = not known, [] = none: no section in each case
  onOpenGroup,                   // opens the chat of that group
  onTx,
  onTxAll,                       // the whole list of payments
  strings = getStrings(),
} = {}) {
  const given = kind === 'group' ? name : realNick(name, address);      // the name that the contact gave himself
  const shownName = () => nickname || given || (kind === 'group' ? '' : truncateAddressMiddle(address, 9, 6));
  const memberName = (m) => realNick(m.name, m.address)
    || (blind && kind === 'group' ? (strings.hiddenMember || 'Hidden member') : truncateAddressMiddle(m.address));
  const el = document.createElement('div');
  el.className = 'c-chat-info';
  el.dataset.kind = kind;
  el.dataset.context = context;

  el.append(createTopbar({
    variant: 'view',
    title: context === 'contact'
      ? (strings.contactDetails || 'Contact details')
      : (kind === 'group' ? (strings.groupInfo || 'Group info') : (strings.chatInfo || 'Chat info')),
    onBack,
  }));

  const body = document.createElement('div');
  body.className = 'c-chat-info__body u-scroll';
  el.append(body);

  // For short messages to a screen reader: a name that was saved, a notification setting that went back. Hidden by
  // clipping.
  const live = document.createElement('p');
  live.className = 'c-chat-info__live';
  live.setAttribute('aria-live', 'polite');
  el.append(live);

  /* ——— hero ——— */
  const hero = document.createElement('div');
  hero.className = 'c-chat-info__hero';
  /* Presence is for 1:1 only: C# sends none for a room, and the test of `kind` keeps a host from showing a dot
   * there. */
  /* 80: the hero is a centred profile block; chat-info.css scales the initials and the dot for this size */
  const heroAvatar = createAvatar({
    src: avatar, name: name, address: avatarSeed || address, size: 80,
    online: kind === 'contact' && !!online,
    group: kind !== 'contact', // a room wears the group glyph
  });
  /* A photo opens in the media viewer, so the avatar gets a button around it. A gradient avatar is no button. When
   * the photo does not load, avatar.js puts the gradient in and the button goes out, so no "View photo" stands there
   * without a photo. */
  if (avatar) {
    const view = document.createElement('button');
    view.type = 'button';
    view.className = 'c-chat-info__avatar-view';
    view.setAttribute('aria-label', strings.viewPhoto || 'View photo');
    view.append(heroAvatar);
    view.addEventListener('click', () => openMediaViewer({
      host: host || el.closest('.demo-phone') || undefined,
      src: avatar,
      alt: shownName(),
      kind: 'image',
      strings,
    }));
    // avatar.js swaps the broken image in its own listener, which was added first and so runs first
    const heroImg = heroAvatar.querySelector('.c-avatar__img');
    if (heroImg) heroImg.addEventListener('error', () => view.replaceWith(heroAvatar), { once: true });
    hero.append(view);
  } else {
    hero.append(heroAvatar);
  }
  /* The owner of a group can change its photo: a camera button on the edge of the avatar. Groups only: in a bot room
   * C# cannot say for sure who the owner is. The button stands beside the viewer button, never inside it, because
   * buttons cannot nest. */
  if (amOwner && kind === 'group' && onGroupPhoto) {
    const wrap = document.createElement('span');
    wrap.className = 'c-chat-info__avatar-wrap';
    wrap.append(hero.firstElementChild);           // the viewer button or the plain avatar; the swap of a broken photo works in here too
    const badge = document.createElement('button');
    badge.type = 'button';
    badge.className = 'c-chat-info__photo-badge';
    badge.setAttribute('aria-label', strings.changeGroupPhoto || 'Change group photo');
    const disc = document.createElement('span');
    disc.className = 'c-chat-info__photo-badge-disc';
    disc.append(icon('photo', { size: 18 }));
    badge.append(disc);
    badge.addEventListener('click', () => onGroupPhoto());
    wrap.append(badge);
    hero.prepend(wrap);
  }
  const idCol = document.createElement('div');
  idCol.className = 'c-chat-info__id';
  const nameRow = document.createElement('div');
  nameRow.className = 'c-chat-info__name-row';
  const nameEl = document.createElement('span');
  nameEl.className = 'c-chat-info__name';
  nameEl.textContent = shownName();
  nameRow.append(nameEl);
  idCol.append(nameRow);
  const sub = document.createElement('span');
  sub.className = 'c-chat-info__sub';
  if (kind === 'group') {
    // a whole phrase as the key, so that a language with other plural rules can translate the line as one
    const n = memberCount || members.length;
    sub.textContent = n === 1 ? (strings.memberOne || '1 member') : `${n} ${strings.members || 'members'}`;
  } else if (nickname && nickname !== given) {
    sub.textContent = given;       // with a nickname the name that the contact gave stays visible
  }
  // Always in the DOM: a nickname that is set later writes here. Hidden when empty.
  sub.hidden = !sub.textContent;
  idCol.append(sub);
  /* "last seen …", 1:1 only. Always in the DOM for setChatInfoPresence, hidden when online or not known. */
  if (kind === 'contact') {
    const presence = document.createElement('span');
    presence.className = 'c-chat-info__presence';
    presence.textContent = online ? '' : formatLastSeen(lastSeen, strings);
    presence.hidden = !presence.textContent;
    idCol.append(presence);
  }
  /* The address under the name, short; a tap opens the address sheet (the whole address, copy, QR). Nothing else on
   * the page shows it. A group has none: its id is local and not a wallet address. A blind room hides who is who.
   * Without a handler it is a plain line. */
  if (address && kind !== 'group' && !blind) {
    const addrRow = document.createElement(onAddressSheet ? 'button' : 'span');
    if (onAddressSheet) addrRow.type = 'button';
    addrRow.className = 'c-chat-info__addr-row c-chat-info__hero-addr';
    const addrVal = document.createElement('span');
    addrVal.className = 'c-chat-info__addr-value';
    addrVal.textContent = truncateAddressMiddle(address, 9, 6);
    addrRow.append(addrVal);
    if (onAddressSheet) {
      // the glyph says what opens: a QR code
      addrRow.append(icon('qrcode', { size: 16 }));
      // The name for a screen reader contains the visible text (WCAG 2.5.3) and stays short: the whole address would be
      // read at every focus.
      addrRow.setAttribute('aria-label', (strings.contactSpixiAddress || 'Spixi address') + ', ' + addrVal.textContent);
      addrRow.addEventListener('click', () => onAddressSheet({ address }));
    }
    idCol.append(addrRow);
  }
  /* "You are the owner" stands in the hero only for a blind group: C# sends no owner address there, so no row can
   * have the Owner chip. In another group the own row has the chip, and a second sign would say the same. */
  // Groups only: C# cannot say for sure who owns a bot room.
  if (amOwner && blind && kind === 'group') {
    const selfRole = createBadge({ type: 'info', weight: 'tonal', label: strings.youAreOwner || 'You are the owner' });
    selfRole.classList.add('c-chat-info__self-role');
    idCol.append(selfRole);
  }
  hero.append(idCol);
  body.append(hero);

  /* The nickname: a name that only this user sees (ixian:userdefinednick). */
  if (kind !== 'group' && onNickname) {
    const pencil = createButton({
      type: 'text', size: 44, icon: icon('pencil', { size: 18 }),
      ariaLabel: strings.editNickname || 'Edit nickname',
      onClick: startNickEdit,
    });
    pencil.classList.add('c-chat-info__nick-edit');
    /* An empty block as wide as the pencil stands before the name, so that the name is in the middle and not the
     * pair. It shows and hides with the pencil. */
    const ghost = document.createElement('span');
    ghost.className = 'c-chat-info__nick-ghost';
    ghost.setAttribute('aria-hidden', 'true');
    nameRow.insertBefore(ghost, nameEl);
    nameRow.append(pencil);

    var nickErr = document.createElement('span');   // declared with var: it is used again at each edit
    nickErr.className = 'c-chat-info__nick-error';
    nickErr.setAttribute('role', 'alert');
    nickErr.hidden = true;
    idCol.append(nickErr);

    const nickHint = document.createElement('span');
    nickHint.className = 'c-chat-info__nick-hint';
    nickHint.id = overlayId('c-chat-info-nick-hint');
    nickHint.textContent = strings.nicknameResetHint || 'Leave it empty to use the contact’s own name.';
    nickHint.hidden = true;
    nameRow.after(nickHint);

    /* The field opens with the name that is shown; a contact without a name opens it empty. Saved as it opened, it
       sends nothing. Saved empty, it sends '' = back to the contact's own name. */
    function startNickEdit() {
      if (nameRow.querySelector('.c-chat-info__nick-input')) return;
      nickErr.hidden = true;
      nickHint.hidden = false;
      const opened = nickname || given;
      const input = document.createElement('input');
      input.className = 'c-chat-info__nick-input';
      input.type = 'text';
      input.value = opened;
      const start = input.value.trim();               // as the field holds it: a line break of the name is not in it
      input.setAttribute('aria-label', strings.nickname || 'Nickname');
      input.setAttribute('aria-describedby', nickHint.id);
      input.placeholder = (nickname && given) || strings.nickname || 'Nickname';
      nameEl.hidden = true;
      pencil.hidden = true;
      ghost.hidden = true;
      nameRow.insertBefore(input, nameEl);
      input.focus();
      let closed = false;
      let committing = false;      // Enter disables the field, Chrome then sends blur, and blur
                                   // commits too: one edit must give one ctrl
      /* After a key the focus goes back to the pencil, but never from another control; the page does not scroll for it. */
      const pencilFocus = () => { if (document.activeElement === document.body) pencil.focus({ preventScroll: true }); };
      const closeEdit = () => {
        if (closed) return;
        closed = true;
        input.remove();
        nickHint.hidden = true;
        nameEl.hidden = false;
        pencil.hidden = false;
        ghost.hidden = false;
      };
      const commit = (byKey) => {
        if (closed || committing) return;
        const nick = input.value.trim();
        if (nick === start) { closeEdit(); return; }
        committing = true;
        input.disabled = true;                        // locked until the answer
        onNickname(nick, onceCtrl(
          () => {
            nickname = nick;
            nameEl.textContent = shownName();
            sub.textContent = (nickname && nickname !== given) ? given : '';
            sub.hidden = !sub.textContent;
            closeEdit();
            if (byKey) pencilFocus();                 // left by a tap or by Tab: the focus is where the user went
          },
          (msg) => {
            committing = false;
            input.disabled = false;
            nickErr.textContent = msg || strings.nicknameFailed || 'Couldn’t save the nickname.';
            nickErr.hidden = false;
            input.focus();
          },
        ));
      };
      input.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') { e.preventDefault(); commit(true); if (closed) pencilFocus(); }
        else if (e.key === 'Escape') {
          e.stopPropagation();
          if (committing) return;   // no way out while the answer is open:
                                    // it must land on the field
          closeEdit();
          pencilFocus();
        }
      });
      input.addEventListener('blur', () => commit(false));         // leaving the field saves, like Enter
    }
  }

  /* A room that got an onMessage shows Message: from the contacts this is the only way into its chat when the
   * history was deleted. Pay, Call and Request are for 1:1: no room has an address that can be paid. */
  /* The row: Message (from the contacts) · Call (1:1) · Pay (when the host gives it) · Request · Mute (with the
   * capability and its callback); at most QA_MAX. */
  const roomKind = kind === 'group' || kind === 'bot';
  const roomMessageOnly = roomKind && !!onMessage;
  const canMute = !!(capabilities.notifications && onNotifications);
  {
    const money = document.createElement('div');
    money.className = 'c-chat-info__money';
    if ((context === 'contact' || roomMessageOnly) && onMessage) {
      const msg = infoQuickAction({
        glyph: 'messages', label: strings.message || 'Message', onClick: () => onMessage(), action: 'message',
      });
      msg.classList.add('c-chat-info__message');
      money.append(msg);
    }
    /* 1:1 only: there is no call to a group. A host that cannot place a call gives no onCall, and the tile is not
     * there. */
    if (onCall && !roomKind) money.append(infoQuickAction({
      glyph: 'phone', label: strings.callAction || 'Call', onClick: () => onCall(), action: 'call',
    }));
    if (onPay && !roomKind) money.append(infoQuickAction({
      glyph: 'arrow-up-right', label: strings.pay || 'Pay', onClick: () => onPay(), action: 'pay',
    }));
    /* only with context 'contact', see the option */
    const requestTile = context === 'contact' && !roomKind && !!onRequest;
    if (requestTile) money.append(infoQuickAction({
      glyph: 'arrow-down-left', label: strings.request || 'Request', onClick: () => onRequest(), action: 'request',
    }));
    /* Mute changes at once and goes back on ctrl.fail; the live region says that it failed. The label and the glyph
     * say what the tap will do; data-muted is for the stylesheet. */
    /* Mute steps out only when the row is full: without a call there is still room for it. */
    if (canMute && money.childElementCount < QA_MAX) {
      let muted = !notifications;
      let inFlight = false;
      const mute = infoQuickAction({
        glyph: muted ? 'bell-off' : 'bell',
        label: muted ? (strings.unmute || 'Unmute') : (strings.mute || 'Mute'),
        action: 'mute',
      });
      mute.dataset.muted = String(muted);              // before any tap
      const paint = () => {
        mute.dataset.muted = String(muted);
        const g = icon(muted ? 'bell-off' : 'bell', { size: 22 });
        g.classList.add('c-chat-info__qa-glyph');      // an svg: classList only, its className cannot be written
        mute.querySelector('.c-chat-info__qa-glyph').replaceWith(g);
        mute.querySelector('.c-chat-info__qa-label').textContent =
          muted ? (strings.unmute || 'Unmute') : (strings.mute || 'Mute');
      };
      mute.addEventListener('click', () => {
        if (inFlight) return;                          // one at a time
        inFlight = true;
        muted = !muted;
        paint();                                       // at once
        // the callback wants "notifications on"; muted means off
        onNotifications(!muted, onceCtrl(
          () => { inFlight = false; },
          () => {                                      // back on fail
            muted = !muted;
            paint();
            live.textContent = strings.notifFailed || 'Couldn’t update notifications.';
            inFlight = false;
          },
        ));
      });
      money.append(mute);
    }
    // The conditions above never give five. If a new tile breaks that, the row is cut and the console says so. No
    // throw: this runs in a rebuild of the host, where a throw would leave the start ring on screen for good.
    while (money.childElementCount > QA_MAX) {
      // eslint-disable-next-line no-console
      console.error('c-chat-info: action row exceeds ' + QA_MAX + ' tiles (#876) — dropping', money.lastElementChild.dataset.action);
      money.lastElementChild.remove();
    }
    // a tile that stands alone hugs its label; over the whole width it would look like a main button
    money.dataset.count = String(money.childElementCount);
    // no empty row: its padding would show
    if (money.childElementCount) body.append(money);
  }

  /* ——— disappearing messages: a rule of the chat, so only with context 'chat'; no command of C# for it yet ——— */
  if (context === 'chat' && capabilities.selfDestruct && onSelfDestruct) {
    const sdRow = document.createElement('button');
    sdRow.type = 'button';
    sdRow.className = 'c-chat-info__row c-chat-info__setting';
    const sdLab = document.createElement('span');
    sdLab.className = 'c-chat-info__row-label';
    sdLab.append(rowGlyph('hourglass-empty'),
      document.createTextNode(strings.selfDestruct || 'Disappearing messages'));
    const sdVal = document.createElement('span');
    sdVal.className = 'c-chat-info__setting-value';
    const sdLabelFor = (v) => {
      const o = SELF_DESTRUCT_OPTIONS.find((x) => x.value === v) || SELF_DESTRUCT_OPTIONS[0];
      return strings[o.key] || o.label;
    };
    sdVal.textContent = sdLabelFor(selfDestruct);
    sdRow.append(sdLab, sdVal, icon('chevron-right', { size: 18 }));
    sdRow.addEventListener('click', () => {
      const wrap = document.createElement('div');
      wrap.className = 'c-chat-info__sd';
      wrap.setAttribute('role', 'radiogroup');
      wrap.setAttribute('aria-label', strings.selfDestruct || 'Disappearing messages');
      const hint = document.createElement('p');
      hint.className = 'c-chat-info__sd-hint';
      hint.textContent = strings.selfDestructHint ||
        'New messages in this chat disappear for everyone after the selected time.';
      wrap.append(hint);
      let inFlight = false;                    // one at a time
      for (const o of SELF_DESTRUCT_OPTIONS) {
        const opt = document.createElement('button');
        opt.type = 'button';
        opt.className = 'c-chat-info__sd-option';
        opt.setAttribute('role', 'radio');
        opt.setAttribute('aria-checked', String(o.value === selfDestruct));
        const lab = document.createElement('span');
        lab.className = 'c-chat-info__sd-option-label';
        lab.textContent = strings[o.key] || o.label;
        // a fixed place for the check or the ring, so the label never moves
        const status = document.createElement('span');
        status.className = 'c-chat-info__sd-status';
        const tick = icon('check', { size: 18 });
        tick.classList.add('c-chat-info__sd-check');
        status.append(tick);
        opt.append(lab, status);
        opt.addEventListener('click', () => {
          if (inFlight || o.value === selfDestruct) return;
          inFlight = true;
          opt.dataset.loading = '';
          opt.setAttribute('aria-busy', 'true');
          const spinner = document.createElement('span');
          spinner.className = 'c-button__spinner';       // the ring of the button; its colour comes from this place
          spinner.setAttribute('aria-hidden', 'true');
          status.append(spinner);
          onSelfDestruct(o.value, onceCtrl(
            () => {
              selfDestruct = o.value;
              sdVal.textContent = sdLabelFor(o.value);
              closeSheet(sheet);
              live.textContent = (strings.selfDestruct || 'Disappearing messages') + ': ' + sdLabelFor(o.value);
            },
            (msg) => {
              inFlight = false;
              opt.removeAttribute('aria-busy');
              delete opt.dataset.loading;
              spinner.remove();
              live.textContent = msg || strings.selfDestructFailed || 'Couldn’t update disappearing messages.';
            },
          ));
        });
        wrap.append(opt);
      }
      const sheet = createSheet({
        content: wrap, host: host || el.closest('.demo-phone') || undefined,
        title: strings.selfDestruct || 'Disappearing messages', strings,
      });
      openSheet(sheet);
    });
    // A card of its own: the gap to the next section belongs to the wrapper, so the pressed state of the button does
    // not fill it.
    const sdSection = groupCard({ cls: 'c-chat-info__setting-section' });
    sdSection.card.append(sdRow);
    body.append(sdSection.wrap);
  }

  /* ——— shared photos, files and links: built here, placed by kind ——— */
  const sharedSec = Array.isArray(shared) && shared.length
    ? createSharedSection({ items: shared, strings, onOpen: onSharedOpen, onAll: onSharedAll, onMenu: onSharedMenu, tab: sharedTab, onTab: onSharedTab })
    : null;
  /* In a room it stands above the members, whose list can be very long; a small room moves its members above it
   * (MEMBERS_FIRST_MAX). In a 1:1 it comes last, see below. */
  if (sharedSec && roomKind) body.append(sharedSec);

  /* ——— shared media of a demo host (capabilities.media); C# sends none ——— */
  if (capabilities.media && media.length) {
    const { wrap: sec, card: mediaCard } = groupCard({ cls: 'c-chat-info__media' });
    const head = document.createElement('div');
    head.className = 'c-chat-info__media-head';
    head.append(sectionLabel(strings.sharedMedia || 'Shared media'));
    if (onMediaAll) {
      const all = createButton({ label: strings.seeAll || 'See all', type: 'text', size: 32, onClick: () => onMediaAll() });
      head.append(all);
    }
    sec.prepend(head);
    const strip = document.createElement('div');
    strip.className = 'c-chat-info__media-strip';
    for (const item of media) {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'c-chat-info__media-thumb';
      // The thumb can come from the other person: a source that is refused leaves the glyph of the kind.
      const thumbSrc = safeImageSrc(item.thumb, { allowRemote: allowRemoteImages });
      if (thumbSrc) {
        const img = document.createElement('img');
        img.src = thumbSrc;
        img.alt = '';
        b.append(img);
      } else {
        b.append(icon(item.kind === 'file' ? 'file-isr' : 'photo', { size: 24 }));
      }
      b.setAttribute('aria-label', (strings.openMedia || 'Open') + ' ' + (item.kind || 'media'));
      if (onMediaOpen) b.addEventListener('click', () => onMediaOpen(item));
      strip.append(b);
    }
    mediaCard.append(strip);
    body.append(sec);
  }

  /* ——— members of a group or a bot room; a row opens the member sheet ——— */
  if ((kind === 'group' || kind === 'bot') && (members.length || kind === 'bot' || loading)) {
    let count = memberCount || members.length;
    // renderMembers writes the count again through countLabel
    const { wrap: sec, card: membersCard } = groupCard({
      label: (strings.membersTitle || 'Members') + ' (' + count + ')', cls: 'c-chat-info__members',
    });
    const countLabel = sec.querySelector('.c-chat-info__label');
    let query = '';
    let listEl = document.createElement('div');
    listEl.className = 'c-chat-info__member-list';
    // No cap: the whole list is there and the page scrolls. The search is a filter for a longer list.
    if (members.length >= SEARCH_FROM) {
      const search = createSearchField({
        placeholder: strings.searchMembers || 'Search members',
        onInput: (v) => { query = (v || '').trim().toLowerCase(); renderMembers(); },
      });
      membersCard.append(search);
    }
    membersCard.append(listEl);
    body.append(sec);
    /* Where the list stands depends on its size. Up to MEMBERS_FIRST_MAX it moves above the shared items. A longer
     * list stays last, and one row above the shared items jumps to it; the focus goes to its label, not to the
     * search field, so no keyboard opens. Without shared items there is nothing to jump over. */
    const sharedAnchor = body.querySelector(':scope > .c-shared, :scope > .c-chat-info__media');
    let membersJump = null;   // removeMemberRow writes its count
    let jumpWrap = null;      // removeMemberRow takes it away when the room gets small enough
    if (sharedAnchor && count <= MEMBERS_FIRST_MAX) {
      body.insertBefore(sec, sharedAnchor);
    } else if (sharedAnchor) {
      const jump = groupCard({ cls: 'c-chat-info__members-jump' });
      membersJump = document.createElement('button');
      membersJump.type = 'button';
      membersJump.className = 'c-chat-info__row c-chat-info__setting';
      const jLab = document.createElement('span');
      jLab.className = 'c-chat-info__row-label';
      const jText = document.createElement('span');
      jText.className = 'c-chat-info__members-jump-text';
      jText.textContent = countLabel.textContent;
      jLab.append(rowGlyph('users'), jText);
      membersJump.append(jLab, icon('chevron-right', { size: 18 }));
      membersJump.addEventListener('click', () => {
        const reduce = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
        try { sec.scrollIntoView({ block: 'start', behavior: reduce ? 'auto' : 'smooth' }); } catch (e) { sec.scrollIntoView(); }
        countLabel.setAttribute('tabindex', '-1');
        countLabel.focus({ preventScroll: true });
      });
      jump.card.append(membersJump);
      jumpWrap = jump.wrap;
      body.insertBefore(jump.wrap, sharedAnchor);
    }

    const memberSheetFor = (m) => openMemberSheet({
      host: host || el.closest('.demo-phone') || undefined,
      // the sheet shows the same Owner or Admin chip as the row
      member: { name: m.name, address: m.address, avatar: (blind && kind === 'group') ? null : m.avatar, owner: m.owner, admin: m.admin },
      blind: blind && kind === 'group',                 // as the row: only a blind GROUP hides its members, a bot room does not
      relation: m.relation || 'none',
      // Marked as pending at once: opened again, the sheet must not offer a second request. Only a stranger gets the
      // request; the own row ('self') and an unknown value get none.
      onRequest: (onContactRequest && (m.relation || 'none') === 'none')
        ? () => { m.relation = 'pending'; onContactRequest(m); } : undefined,
      // a contact opens his contact page
      onViewContact,
      /* Remove and Ban are for bot rooms only. The bot server holds the list of its members and acts on them. A
       * private group has no server: the apps of the members get the message, and Ixian-Core does nothing with it,
       * so the button would claim a removal that did not happen.
       * Test `kind`, not the type of the friend: C# sends "bot" for a bot room, whose Friend has the type Normal
       * with `bot` true. */
      actions: capabilities.admin && kind === 'bot' && onMemberAction && !m.admin && !m.owner ? [   // never the owner or an admin
        {
          label: strings.kick || 'Kick', glyph: 'circle-x', destructive: true,
          onClick: () => confirmAction({
            title: (strings.kickTitle || 'Kick') + ' ' + memberName(m) + '?',
            bodyText: strings.kickBody || 'They can be re-invited later.',
            confirmLabel: strings.kick || 'Kick',
            run: (ctrl) => onMemberAction('kick', m, ctrl),
            onDone: () => removeMemberRow(m),   // a row that stays would offer it again
          }),
        },
        {
          label: strings.ban || 'Ban', glyph: 'cancel', destructive: true,
          onClick: () => confirmAction({
            title: (strings.banTitle || 'Ban') + ' ' + memberName(m) + '?',
            bodyText: strings.banBody || 'They won’t be able to rejoin this group.',
            confirmLabel: strings.ban || 'Ban',
            run: (ctrl) => onMemberAction('ban', m, ctrl),
            onDone: () => removeMemberRow(m),   // a row that stays would offer it again
          }),
        },
      ] : [],
      strings,
    });

    // The row of a member who was removed goes at once.
    function removeMemberRow(m) {
      const i = members.indexOf(m);
      if (i === -1) return;
      members.splice(i, 1);
      count = Math.max(0, count - 1);
      countLabel.textContent = (strings.membersTitle || 'Members') + ' (' + count + ')';
      if (membersJump) membersJump.querySelector('.c-chat-info__members-jump-text').textContent = countLabel.textContent;
      // the line in the hero has a singular too
      sub.textContent = count === 1 ? (strings.memberOne || '1 member') : count + ' ' + (strings.members || 'members');
      /* A room that gets small enough is placed again at once: the jump row goes, the list moves above the shared
       * items. */
      if (jumpWrap && count <= MEMBERS_FIRST_MAX && jumpWrap.parentNode === body) {
        body.insertBefore(sec, jumpWrap);
        jumpWrap.remove();
        jumpWrap = null;
        membersJump = null;
      }
      renderMembers();
    }

    /* one skeleton row, for the start and for the end of a list that still fills */
    function skeletonRow(width) {
      const sk = document.createElement('div');
      sk.className = 'c-chat-info__member c-chat-info__member--skeleton';
      sk.setAttribute('aria-hidden', 'true');
      const av = document.createElement('span'); av.className = 'c-chat-info__skeleton-avatar';
      const ln = document.createElement('span'); ln.className = 'c-chat-info__skeleton-line';
      ln.style.width = width;
      sk.append(av, ln);
      return sk;
    }

    /* The list fills in parts: 24 rows at once (a phone shows about 12), then 24 in each frame, with a short
     * skeleton at the end. A bot room can have some 500 members, and one pass would hold the first paint. 24 rows
     * take about 2 ms on a desktop; with a phone eight times slower they still fit in one frame.
     * A new render (search, a removed member) raises fillToken and ends the fill before it; a list that left the
     * page stops too. */
    const FILL_FIRST = 24, FILL_BATCH = 24;
    let fillToken = 0;

    function renderMembers() {
      fillToken++;                       // ends a fill that still runs
      const token = fillToken;
      listEl.replaceChildren();
      /* While the members arrive (ixian:loadContacts → addContact for each) the section shows skeleton rows: never
       * more than the count, which comes first, and at most 8. aria-busy says that the region loads; the rows are
       * hidden for a screen reader. */
      if (loading && !members.length) {
        listEl.setAttribute('aria-busy', 'true');
        const n = Math.max(3, Math.min(count || 3, 8));
        for (let i = 0; i < n; i++) listEl.append(skeletonRow((58 + (i % 3) * 14) + '%'));
        return;
      }
      listEl.removeAttribute('aria-busy');
      const matches = (query
        ? members.filter((m) =>
            realNick(m.name, m.address).toLowerCase().includes(query) ||
            (!blind && (m.address || '').toLowerCase().includes(query)))   // a member without a name can be found by his address
        : [...members])
        .sort((a, b) => (realNick(a.name, a.address) || a.address || '').localeCompare(realNick(b.name, b.address) || b.address || ''));
      let fillAt = 0;
      const buildSome = (limit) => {
        const frag = document.createDocumentFragment();
        const end = Math.min(fillAt + limit, matches.length);
        for (; fillAt < end; fillAt++) frag.append(memberRow(matches[fillAt]));
        return frag;
      };
      listEl.append(buildSome(FILL_FIRST));
      if (fillAt < matches.length) {
        listEl.setAttribute('aria-busy', 'true');
        const tail = document.createElement('div');
        tail.className = 'c-chat-info__member-fill';
        tail.setAttribute('aria-hidden', 'true');
        for (let k = 0; k < Math.min(matches.length - fillAt, 6); k++) tail.append(skeletonRow((58 + (k % 3) * 14) + '%'));
        listEl.append(tail);
        const step = () => {
          if (token !== fillToken || !listEl.isConnected) return;   // replaced, or not on the page
          listEl.insertBefore(buildSome(FILL_BATCH), tail);
          if (fillAt < matches.length) requestAnimationFrame(step);
          else { tail.remove(); listEl.removeAttribute('aria-busy'); }
        };
        requestAnimationFrame(step);
      }
      if (!matches.length) {
        const none = document.createElement('div');
        none.className = 'c-chat-info__member-note';
        // C# gets the members of a bot room only under 500 users: an empty list there means "not known", not "no
        // match".
        none.textContent = (!members.length && kind === 'bot')
          ? (strings.membersNotSynced || 'Members are not listed for this room yet.')
          : (strings.noMembers || 'No members match.');
        listEl.append(none);
      }
    }

    function memberRow(m) {
        const row = document.createElement('button');
        row.type = 'button';
        row.className = 'c-chat-info__member';
        /* A blind group hides its members: no photo and no address (C# sends '[Unknown]'). A bot room is not hidden:
         * the name, else the short address, with the photo. */
        const maskRow = blind && kind === 'group';
        row.append(createAvatar({ src: maskRow ? null : m.avatar, name: m.name, address: maskRow ? '' : m.address, size: 40 }));
        const nm = document.createElement('span');
        nm.className = 'c-chat-info__member-name';
        nm.textContent = memberName(m);
        row.append(nm);
        if (m.owner) {
          // a blind group gets no owner from C#
          const b = createBadge({ type: 'info', weight: 'tonal', label: strings.owner || 'Owner' });
          b.classList.add('c-chat-info__member-badge');
          row.append(b);
        } else if (m.admin) {
          const b = createBadge({ type: 'info', weight: 'tonal', label: strings.admin || 'Admin' });
          b.classList.add('c-chat-info__member-badge');
          row.append(b);
        }
        row.append(icon('chevron-right', { size: 18 }));
        row.addEventListener('click', () => memberSheetFor(m));
        return row;
    }
    renderMembers();
  }

  /* ——— groups that both are in (1:1 only) ———
   * ixian:sharedGroups → setSharedGroups. Core refuses to remove a contact while there is such a group, so this list
   * also shows what the remove sheet will ask about. */
  if (kind === 'contact' && sharedGroups && sharedGroups.length) {
    const { wrap: sec, card: sharedCard } = groupCard({
      label: strings.sharedGroupsTitle || 'Groups you are both in', cls: 'c-chat-info__shared',
    });
    const list = document.createElement('div');
    list.className = 'c-chat-info__shared-list';
    for (const g of sharedGroups) {
      const row = document.createElement('button');
      row.type = 'button';
      row.className = 'c-chat-info__member c-chat-info__shared-row';
      row.append(createAvatar({ name: g.name || '', address: g.address || '', size: 40, group: true }));
      const nm = document.createElement('span');
      nm.className = 'c-chat-info__member-name';
      nm.textContent = g.name || truncateAddressMiddle(g.address || '');
      row.append(nm);
      if (onOpenGroup) { row.append(icon('chevron-right', { size: 18 })); row.addEventListener('click', () => onOpenGroup(g)); }
      else row.disabled = true;
      list.append(row);
    }
    sharedCard.append(list);
    body.append(sec);
  }

  /* ——— payments with this contact, closed at the start: open = the newest TX_PREVIEW and "View all"; without
   * onTxAll the whole list ——— */
  if (kind !== 'group' && txs.length) {
    // the button is the title of this section, so there is no label outside
    const { wrap: sec, card: txsCard } = groupCard({ cls: 'c-chat-info__txs' });
    const toggle = document.createElement('button');
    toggle.type = 'button';
    toggle.className = 'c-chat-info__txs-toggle';
    toggle.setAttribute('aria-expanded', 'false');
    toggle.append(rowGlyph('wallet'),
      document.createTextNode((strings.payments || 'Payments') + ' (' + txs.length + ')'));
    const chev = icon('chevron-down', { size: 18 });
    chev.classList.add('c-chat-info__txs-chevron');
    toggle.append(chev);
    const list = document.createElement('div');
    list.className = 'c-chat-info__txs-list';
    list.hidden = true;
    list.id = overlayId('c-chat-info-txs');
    toggle.setAttribute('aria-controls', list.id);
    let built = false;
    toggle.addEventListener('click', () => {
      const open = toggle.getAttribute('aria-expanded') !== 'true';
      if (open && !built) {                    // built at the first opening
        for (const tx of txs.slice(0, TX_PREVIEW)) {
          list.append(createTxItem({ ...tx, onClick: onTx ? () => onTx(tx) : tx.onClick, strings }));
        }
        if (txs.length > TX_PREVIEW) {
          if (onTxAll) {
            const all = document.createElement('button');
            all.type = 'button';
            all.className = 'c-chat-info__txs-all u-hover';
            all.textContent = (strings.viewAllPayments || 'View all {n} payments')
              .split('{n}').join(String(txs.length));
            all.addEventListener('click', () => onTxAll());
            list.append(all);
          } else {
            for (const tx of txs.slice(TX_PREVIEW)) {
              list.append(createTxItem({ ...tx, onClick: onTx ? () => onTx(tx) : tx.onClick, strings }));
            }
          }
        }
        built = true;
      }
      unfold(list, open);
      toggle.setAttribute('aria-expanded', String(open));
      try { p1Shown(open ? 'chatinfo-txs-open' : 'chatinfo-txs-close'); } catch (e) {}   // temporary, goes out with the other [P1] log lines
    });
    txsCard.append(toggle, list);
    body.append(sec);
  }

  /* ——— the destructive card: each row opens a confirm that locks while it works ——— */
  /* `danger` is the section, the rows go into its card. */
  const { wrap: danger, card: dangerCard } = groupCard({ cls: 'c-chat-info__danger' });
  /* The rows look like every other row here. data-tone="error" colours the label and the glyph of what cannot be
   * undone, with no fill; "quiet" is the normal look. */
  const dangerRow = (label, glyph, buildOpts, { tone = 'error' } = {}) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'c-chat-info__row c-chat-info__row--action';
    b.dataset.tone = tone;
    const lab = document.createElement('span');
    lab.className = 'c-chat-info__row-label';
    lab.append(rowGlyph(glyph), document.createTextNode(label));
    b.append(lab, icon('chevron-right', { size: 18 }));
    // built at the tap: the title must have the nickname of now, not the one from when the page was built
    b.addEventListener('click', () => {
      const o = buildOpts();
      /* A descriptor with `own` opens its own question, for example the remove sheet. `run` gets no ctrl: nothing
       * here waits for it. */
      if (o && o.own) { o.run(); return; }
      confirmAction(o);
    });
    dangerCard.append(b);
  };
  // both contexts have it
  if (kind !== 'group' && onDeleteHistory) {
    dangerRow(strings.deleteHistory || 'Delete chat history', 'trash', () => ({
      title: strings.deleteHistoryTitle || 'Delete chat history?',
      bodyText: (strings.deleteHistoryBody || 'Messages are removed from this device. The contact keeps their copy.') + (hasThreads() ? ' ' + (strings.threadsDeleted || 'This also deletes all threads in this chat.') : ''),
      confirmLabel: strings.deleteConfirm || 'Delete',
      run: (ctrl) => onDeleteHistory(ctrl),
    }), { tone: 'quiet' });
  }
  if (kind !== 'group' && onRemoveContact) {
    dangerRow(strings.removeContact || 'Remove contact', 'circle-x', () => ({
      own: removeContactOwnsConfirm,
      title: strings.removeContactTitle || 'Remove ' + (shownName() || 'contact') + '?',
      bodyText: strings.removeContactBody || 'Removes the contact and your chat. Adding them again needs a new contact request.',
      confirmLabel: strings.removeConfirm || 'Remove',
      run: (ctrl) => onRemoveContact(ctrl),
    }));
  }
  /* C# handles ixian:leave for a group and for a bot room. */
  if ((kind === 'group' || kind === 'bot') && onLeave) {
    dangerRow(strings.leaveGroup || 'Leave group', 'arrow-back-up', () => ({
      title: strings.leaveTitle || 'Leave this group?',
      bodyText: amOwner && kind === 'group'
        ? (strings.leaveOwnerBody || 'You own this group. If you leave, the group and its messages are removed from your device and from the devices of all members.')
        : (strings.leaveBody || 'You stop receiving its messages. Your copy of the chat is removed from this device.'),
      confirmLabel: strings.leaveConfirm || 'Leave',
      run: (ctrl) => onLeave(ctrl),
    }));
  }
  /* Where the card stands depends on what comes below. In a room it stands under the actions, above the members:
   * after a list with no limit nobody would reach Leave. In a 1:1 it stands at the end of the details. */
  if (dangerCard.childElementCount) {
    if (roomKind) {
      const moneyRow = body.querySelector('.c-chat-info__money');
      (moneyRow || hero).insertAdjacentElement('afterend', danger);
    } else {
      body.append(danger);
    }
  }
  /* The shared items of a 1:1 are the last block, because they can be many: the destructive card stands above them. */
  if (sharedSec && !roomKind) body.append(sharedSec);
  if (agentChat) setChatInfoAgent(el, { agentChat, onAgentChat, online, lastSeen }, strings);

  /* The confirm: an alertdialog with the focus on Cancel. Confirm works once and shows the ring; until C# answers
   * the dialog cannot be closed. */
  function confirmAction({ title, bodyText, confirmLabel, run, onDone }) {
    let inFlight = false;
    const err = document.createElement('p');
    err.className = 'c-chat-info__confirm-error';
    err.setAttribute('role', 'alert');
    err.hidden = true;
    const modal = createModal({
      title,
      body: bodyText,
      content: err,
      role: 'alertdialog',
      host: host || el.closest('.demo-phone') || undefined,
      actions: [
        { label: strings.cancel || 'Cancel', type: 'text', autofocus: true,
          onClick: () => (inFlight ? false : undefined) },   // no Cancel while it works
        {
          label: confirmLabel, type: 'fill', intent: 'destructive',
          onClick: () => {
            if (inFlight) return false;
            inFlight = true;
            err.hidden = true;
            const btns = modal.querySelectorAll('.c-modal__actions .c-button');
            const confirmBtn = btns[btns.length - 1];
            setLoading(confirmBtn, true);
            setOverlayOpts(modal, { escDismiss: false, lightDismiss: false });
            const fail = (msg) => {
              inFlight = false;
              setLoading(confirmBtn, false);
              setOverlayOpts(modal, { escDismiss: true });
              err.textContent = msg || strings.actionFailed || 'Something went wrong. Try again.';
              err.hidden = false;
              confirmBtn.focus();                        // the focus stays in the dialog
            };
            // a throw of the host would leave a dialog that nobody can close: it counts as a fail
            try {
              run(onceCtrl(
                () => { dismissOverlay(modal); if (onDone) onDone(); },
                fail,
              ));
            } catch (ex) {
              fail();
            }
            return false;                                // the dialog closes only on ctrl.done
          },
        },
      ],
      strings,
    });
    openModal(modal);
    return modal;
  }

  return el;
}

/** Presence on the hero, in place and for 1:1 only. It can change every few seconds: a rebuild of the page for it
 * would cost too much and would take the focus. */
export function setChatInfoPresence(el, online, lastSeen = 0, strings = getStrings()) {
  if (!el) return;
  const avatar = el.querySelector('.c-chat-info__hero .c-avatar');
  const agent = !!avatar && avatar.hasAttribute('data-agent');
  /* the line "last seen …" follows; a room has none */
  const line = el.querySelector('.c-chat-info__presence');
  if (line) {
    let t = online ? '' : formatLastSeen(lastSeen, strings);
    /* an agent has no green dot, so its line also says "Online" */
    if (agent) t = [strings.agentLabel || 'Agent', online ? (strings.agentOnline || 'Online') : t].filter(Boolean).join(' · ');
    if (line.textContent !== t) line.textContent = t;
    line.hidden = !t;
  }
  if (!avatar) return;
  setAvatarBadge(avatar, { online, agent });
  const mark = avatar.querySelector('.c-agent-mark');
  if (mark && !mark.hasAttribute('aria-hidden')) mark.setAttribute('aria-hidden', 'true');   // the line under the name says "Agent"
}

/** The agent chat of a 1:1: the switch row, the mark on the hero and the word in the line under the name.
 *  In place, as setChatInfoPresence: a rebuild would take the focus from the switch.
 *  agentChat: '1' | '0' = the row shows, at this position · anything else = no row, no mark. */
export function setChatInfoAgent(el, { agentChat = '', onAgentChat = null, online = false, lastSeen = 0 } = {}, strings = getStrings()) {
  const avatar = el && el.dataset.kind === 'contact' ? el.querySelector('.c-chat-info__hero .c-avatar') : null;
  if (!avatar) return;
  const on = agentChat === '1';
  avatar.toggleAttribute('data-agent', on);
  setChatInfoPresence(el, online, lastSeen, strings);

  let row = el.querySelector('.c-agent-look');
  if (!on && agentChat !== '0') {
    /* switched off at a contact that makes no claim, the row goes: the focus stays in the panel */
    const body = row && row.contains(document.activeElement) ? el.querySelector('.c-chat-info__body') : null;
    if (body) { body.tabIndex = -1; body.focus({ preventScroll: true }); }
    if (row) row.remove();
    return;
  }
  if (!row) {
    const { wrap, card } = groupCard({ cls: 'c-agent-look' });
    const line = document.createElement('div');
    line.className = 'c-chat-info__row c-agent-look__row';
    const label = document.createElement('span');
    label.className = 'c-chat-info__row-label';
    const text = document.createElement('span');
    text.className = 'c-agent-look__text';
    const title = document.createElement('span');
    title.id = overlayId('agent-look');
    title.textContent = strings.agentShow || 'Show as agent chat';
    const help = document.createElement('span');
    help.className = 'c-agent-look__help';
    help.id = overlayId('agent-look-help');
    help.textContent = strings.agentSwitchHelp || 'Gives this chat its own look, shows when the agent is working and lets you stop it.';
    text.append(title, help);
    label.append(rowGlyph('message'), text);
    const sw = document.createElement('button');
    sw.type = 'button';
    sw.className = 'c-contacts-group__switch';
    sw.setAttribute('role', 'switch');
    sw.setAttribute('aria-labelledby', title.id);
    sw.setAttribute('aria-describedby', help.id);
    const knob = document.createElement('span');
    knob.className = 'c-contacts-group__switch-knob';
    sw.append(knob);
    sw.addEventListener('click', () => {
      const next = sw.getAttribute('aria-checked') !== 'true';
      sw.setAttribute('aria-checked', String(next));
      if (onAgentChat) onAgentChat(next ? '1' : '0');
    });
    line.append(label, sw);
    card.append(line);
    const danger = el.querySelector('.c-chat-info__danger');
    if (danger) danger.before(wrap); else el.querySelector('.c-chat-info__body').append(wrap);
    row = wrap;
  }
  row.querySelector('[role="switch"]').setAttribute('aria-checked', String(on));
}
