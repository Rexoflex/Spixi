/** The menu of a message: a row of quick reactions and the actions, in a sheet. A long press of 500 ms (stopped by a
 * move of more than 10 px), a right click or the button with three dots opens it. Each action shows only when C# has
 * it.
 * openMessageMenu({ row, host, text, detail, capabilities, onAction, strings }): onAction(action, arg) with 'react'
 * (arg = the emoji) | 'reply' | 'edit' | 'copy' | 'select' | 'tip' | 'delete' | 'report'.
 * At the end of this file: how a reply starts without the menu (a swipe on a phone, a double click on a computer). */
import { getStrings } from './strings-runtime.js';
import { icon } from './icons.js';
import { createSheet, openSheet, closeSheet } from './sheet.js';
import { setOverlayOpts, isEditableEl, topOverlayEl } from './overlay.js';
import { copyText } from './clipboard.js';
import { anchorSheetToRow } from './desktop-anchors.js';   // on a phone the menu stands at the message

/* The shell sends a reaction as its PLACE in this list (ixian:contextAction:react:<id>:<i>). ReactionSet.Quick in C#
 * has the same six in the same order: change both, or every reaction is a wrong one. */
export const QUICK_REACTIONS = ['👍', '❤️', '😂', '😮', '😢', '🔥'];

/* The part of a row that is the message. The menu marks it, and the press is heard on it: both must ask here, else
 * the mark could stand on another element than the one that was pressed. It is a mark and no selection: a selection
 * would bring back the one of WebKit. */
export function messageMenuTarget(row) {
  if (!row) return null;
  return (row.querySelector && row.querySelector('.c-bubble, .c-tcard, .c-fbubble, .c-mbubble')) || row;
}
const LONG_PRESS_MS = 500;
/* WebKit does not move the focus at a long press, so the guard below is not for iOS and Mac */
const WEBKIT_HOST = () => /^(ios|maccatalyst)$/.test(document.documentElement.getAttribute('data-platform') || '');
const MOVE_CANCEL_PX = 10;   // a longer way is a scroll

/* One record of the press, for every surface with a long press. Android sends `contextmenu` from its own detector,
 * also for a finger that rested before it began to scroll: a touch that moved, was taken away or saw its list scroll
 * opens nothing.
 * It stands on the DOCUMENT, because a message of C# builds the rows again in the middle of a press, and the new row
 * knows of no press. The path is taken at the start, so a scroll still counts for a row that is gone. A new
 * pointerdown or a key starts anew, so a mouse and the menu key always work. */
const pressDocs = new WeakMap();   // document → { last: the press of now or the last one, or null }
function pressStateOf(doc) {
  let st = pressDocs.get(doc);
  if (st) return st;
  st = { last: null, byId: new Map() };
  pressDocs.set(doc, st);
  const begin = (e) => {
    const rec = {
      id: e.pointerId, type: e.pointerType || '', x: e.clientX, y: e.clientY,
      path: typeof e.composedPath === 'function' ? e.composedPath() : [],
      moved: false, cancelled: false, scrolled: false, ended: false,
    };
    st.byId.clear();   // a new press: older fingers do not count
    st.byId.set(rec.id, rec);
    st.last = rec;
  };
  const recOf = (e) => st.byId.get(e.pointerId) || null;
  doc.addEventListener('pointerdown', begin, true);
  doc.addEventListener('pointermove', (e) => {
    const r = recOf(e);
    if (r && !r.ended && (Math.abs(e.clientX - r.x) > MOVE_CANCEL_PX || Math.abs(e.clientY - r.y) > MOVE_CANCEL_PX)) r.moved = true;
  }, true);
  doc.addEventListener('pointercancel', (e) => { const r = recOf(e); if (r) { r.cancelled = true; r.ended = true; r.endedAt = Date.now(); } }, true);
  doc.addEventListener('pointerup', (e) => { const r = recOf(e); if (r) { r.ended = true; r.endedAt = Date.now(); } }, true);   // kept: Windows sends contextmenu for a touch at the release
  doc.addEventListener('keydown', () => { st.last = null; st.byId.clear(); }, true);
  doc.addEventListener('scroll', (e) => {   // capture, because a scroll does not bubble
    const r = st.last;
    if (!r || r.ended || r.type !== 'touch') return;
    if (r.path.indexOf(e.target) !== -1) r.scrolled = true;   // document and window stand at the end of the path, so a scroll of the page counts too
  }, true);
  return st;
}
const PRESS_STALE_MS = 1000;   // longer than Windows needs after the release, shorter than a second press
export function attachTouchPressGuard(node) {
  const st = pressStateOf((node && node.ownerDocument) || document);
  return {
    /** true = this was a touch that became a scroll: its menu does not open. */
    /* A press that is over counts only for PRESS_STALE_MS: TalkBack opens a menu without any pointer event, and an
     * old scroll must not stop that. */
    voids() { const r = st.last; return !!r && r.type === 'touch' && (r.moved || r.cancelled || r.scrolled) && (!r.ended || Date.now() - (r.endedAt || 0) < PRESS_STALE_MS); },
  };
}

/** The quick reactions, here and over a photo in full screen. `mine` = my reaction, '' = none. There is one for each
 * person and it cannot be taken back: then only that emoji shows, pressed, and a tap does nothing. */
export function createReactRow({ reactions = QUICK_REACTIONS, mine = '', onPick, strings = getStrings() } = {}) {
  const row = document.createElement('div');
  row.className = 'c-msgmenu__reacts';
  row.setAttribute('role', 'group');
  row.setAttribute('aria-label', strings.react || 'React');
  for (const emoji of (mine ? [mine] : reactions)) {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'c-msgmenu__react';
    b.setAttribute('aria-label', (strings.reactWith || 'React with') + ' ' + emoji);
    const em = document.createElement('span');
    em.setAttribute('aria-hidden', 'true');
    em.textContent = emoji;
    b.append(em);
    if (mine) {
      b.setAttribute('aria-pressed', 'true');
      b.setAttribute('aria-disabled', 'true');
    } else b.addEventListener('click', () => onPick(emoji));
    row.append(b);
  }
  return row;
}

export function openMessageMenu({
  row,
  host,
  text = '',
  /* A line above the actions that is only read, for example who has the message. Empty = no line. */
  detail = '',   // a text, or a function that is called when the menu opens
  capabilities = {},
  reactions = QUICK_REACTIONS,   // C# sends each as like:<emoji>, the heart as "like:" alone
  /* My reaction, '' = none (createReactRow). A text, or a function that is called when the menu opens. */
  reacted = '',
  onAction,
  strings = getStrings(),
} = {}) {
  const content = document.createElement('div');
  content.className = 'c-msgmenu';

  const act = (action, arg) => {
    /* Only after a reaction the field must not get the focus back (overlay.js). Copy, Select, Tip and Delete keep
     * it, Reply and Edit give it to the field. */
    if (action === 'react') setOverlayOpts(sheet, { closedByReaction: true });
    closeSheet(sheet);
    if (action === 'copy' && !onAction) {
      // without onAction the page copies by itself
      copyText(text);
      return;
    }
    if (onAction) onAction(action, arg);
  };

  // the reactions stand above the actions
  const mine = String((typeof reacted === 'function' ? (() => { try { return reacted(); } catch (e) { return ''; } })() : reacted) || '');
  const reacts = createReactRow({ reactions, mine, onPick: (emoji) => act('react', emoji), strings });
  content.append(reacts);

  // The line that is only read: no stop for the keyboard.
  /* A row is wired one time, when it is drawn, and `detail` can change later: then it must be a function, else the
   * menu would show an old answer. */
  const detailText = typeof detail === 'function' ? (() => {
    try { return detail(); } catch (e) { return ''; }
  })() : detail;
  if (detailText) {
    const d = document.createElement('p');
    d.className = 'c-msgmenu__detail';
    d.setAttribute('role', 'note');
    d.textContent = detailText;
    content.append(d);
  }

  const list = document.createElement('div');
  list.className = 'c-msgmenu__list';
  const item = (glyph, label, action, destructive = false) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'c-msgmenu__item';
    if (destructive) b.dataset.destructive = '';
    b.append(icon(glyph, { size: 20 }), document.createTextNode(label));
    b.addEventListener('click', () => act(action));
    list.append(b);
  };

  // each action with its capability
  if (capabilities.reply) item('arrow-back-up', strings.reply || 'Reply', 'reply');
  if (capabilities.edit) item('pencil', strings.edit || 'Edit', 'edit'); // own messages only, the caller decides
  if (text) item('copy', strings.copy || 'Copy', 'copy');
  // Select also for a message without text: it can be deleted too.
  if (capabilities.select) item('checks', strings.select || 'Select', 'select');
  if (capabilities.tip !== false) item('heart-handshake', strings.tip || 'Tip', 'tip');
  // What destroys stands last. `delete: false` hides Delete where C# would do nothing, for example on the message of
  // another member in a bot room.
  if (capabilities.delete !== false) item('trash', strings.deleteMessage || 'Delete', 'delete', true);
  if (capabilities.report) item('alert-square-rounded', strings.report || 'Report', 'report', true);

  content.append(list);

  /* The message stands above the dark layer while the menu is open, with a ring. The ring goes on the bubble, which
   * has the round corners; the lift goes on the ROW, because the reactions, the photo and the name belong to it.
   * Both go in onDismiss, which runs on every way out (an action, a tap outside, Esc, Back). A lifted row takes no
   * pointer: one that stays could not be tapped any more. */
  const tinted = messageMenuTarget(row);
  if (tinted && tinted.dataset) tinted.dataset.menuTarget = '';
  if (row && row.dataset) row.dataset.menuLift = '';
  const untint = () => {
    if (tinted && tinted.dataset) delete tinted.dataset.menuTarget;
    if (row && row.dataset) delete row.dataset.menuLift;
  };

  const sheet = createSheet({ content, host, strings, onDismiss: untint });
  /* A long press while the user types must not close the keyboard: the field keeps the focus. */
  setOverlayOpts(sheet, { keepEditableFocus: true, blurDismiss: true });   // blurDismiss: a click in another pane of the desktop closes the menu
  /* After a reaction that began with a touch the field gets no focus, else the keyboard of Android would open. */
  setOverlayOpts(sheet, { touchNoEditable: true });
  openSheet(sheet);
  /* On a phone the menu stands above the message when there is room, so that it never covers it, in line with the
   * bubble. On a computer it stands where the click was (desktop-anchors.js). */
  anchorSheetToRow(sheet, row, { host, align: tinted });
  return sheet;
}

/** The long press and the right click of one message. */
export function attachMessageMenu(row, opts = {}) {
  const target = messageMenuTarget(row);   // the one that the menu marks
  const press = attachTouchPressGuard(target);   // a touch that became a scroll opens nothing
  let timer = null;
  let startX = 0;
  let startY = 0;
  let fired = false;
  let guarded = false;   // this press was held back to keep the focus of a field; the log line below reads it

  const cancel = () => { if (timer) { clearTimeout(timer); timer = null; } };
  /* In select mode every press belongs to the selection. Asked at the press, because the mode can change between two
   * drawings of the row. */
  const selecting = () => !!(row.closest && row.closest('[data-selecting]'));
  /* A log line about the focus and the keyboard; it goes out with the other probes */
  const kbdiag = (via) => {
    try {
      const tag = (n) => (n ? n.tagName + (n.className && typeof n.className === 'string' ? '.' + n.className.split(' ')[0] : '') : 'null');
      console.log('[KBDIAG] open via=' + via + ' guarded=' + guarded + ' ae=' + tag(document.activeElement));
      setTimeout(() => { console.log('[KBDIAG] +400ms ae=' + tag(document.activeElement)); }, 400);
    } catch (err) { /* never break the press */ }
  };

  target.addEventListener('pointerdown', (e) => {
    // Each press starts anew. After a right click no click follows, and the next one would be lost.
    fired = false;
    guarded = false;
    if (e.button !== 0) return; // the right button opens the menu through contextmenu
    /* Chromium moves the focus at a long press without an event, and the keyboard would close. Only a pointerdown
     * that is held back stops that; click and contextmenu still come. So: touch or pen only, only while a field has
     * the focus, not in select mode, not on WebKit. A plain tap still takes the focus away, in the click below. */
    guarded = (e.pointerType === 'touch' || e.pointerType === 'pen') && !selecting() && !WEBKIT_HOST()
      && isEditableEl(document.activeElement);
    if (guarded) e.preventDefault();
    // On a computer only a finger can press long; a held mouse button opens nothing.
    if (document.documentElement.hasAttribute('data-desktop') && e.pointerType !== 'touch') return;
    startX = e.clientX;
    startY = e.clientY;
    cancel();
    timer = setTimeout(() => {
      timer = null;
      /* a row that was replaced, or a press that became a scroll, opens nothing */
      if (!target.isConnected || press.voids()) return;
      if (selecting()) return;          // the press belongs to the selection
      fired = true;
      kbdiag('timer');
      openMessageMenu({ row, ...opts });
    }, LONG_PRESS_MS);
  });
  target.addEventListener('pointermove', (e) => {
    if (timer && (Math.abs(e.clientX - startX) > MOVE_CANCEL_PX ||
                  Math.abs(e.clientY - startY) > MOVE_CANCEL_PX)) cancel();
  });
  target.addEventListener('pointerup', cancel);
  target.addEventListener('pointercancel', () => { cancel(); guarded = false; });   // it became a scroll
  // The release after a long press must not open a file or press a button in the message.
  target.addEventListener('click', (e) => {
    if (fired) {
      e.preventDefault();
      e.stopPropagation();
      fired = false;
      return;
    }
    /* a tap that was held back: take the focus away now */
    if (guarded) {
      guarded = false;
      const f = document.activeElement;
      if (isEditableEl(f)) {
        f.blur();
        const to = e.target && e.target.closest && e.target.closest('button:not(:disabled), a[href], input:not(:disabled), select, textarea, [tabindex]');
        if (to instanceof HTMLElement) to.focus({ preventScroll: true });
      }
    }
  }, true);

  target.addEventListener('contextmenu', (e) => {
    e.preventDefault();
    if (press.voids()) return;          // Android sends it for its own long press, also for one that became a scroll
    if (selecting()) return;            // the press belongs to the selection
    // Android sends contextmenu at the same moment as the timer above runs out: the first one opens the menu.
    if (fired) return;
    cancel();
    fired = true;
    kbdiag('contextmenu');
    openMessageMenu({ row, ...opts });
  });
}

/* ═══ A reply without the menu: a swipe on a phone, a double click on a computer ═══ Both call onReply, like the
 * menu, which stays for who can do neither. The swipe is a press that MOVED: the same 10 px stop the long press, so
 * a press is a swipe, a scroll or a long press, never two of them. Touch only, because a mouse marks text. Not
 * within REPLY_SWIPE_EDGE_PX of the left edge, which belongs to the back swipe of iOS. It counts from
 * REPLY_SWIPE_TRIGGER_PX sideways and more than two times the way up or down. A press that goes up or down first is
 * a scroll. Not in select mode, not under an overlay. With reduced motion the row does not follow. */
export const REPLY_SWIPE_EDGE_PX = 24;
export const REPLY_SWIPE_TRIGGER_PX = 56;
export const REPLY_SWIPE_MAX_PX = 72;
/* longer than the way back (--duration-200), else the arrow would vanish on its way */
export const REPLY_SWIPE_SETTLE_MS = 260;
const REPLY_SWIPE_CLICK_GUARD_MS = 400;   // a click that the browser sends after a swipe does nothing
const REPLY_SWIPE_ROWS_SWEEP = 200;   // from this many on, rows that are gone are cleared out
const replyReduceMotion = () => {
  try { return typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { return false; }
};
const replyGestureBlocked = (row) => !!(row.closest && row.closest('[data-selecting]')) || !!topOverlayEl();

/* The state of a swipe stands on the document, with the KEY of its message: a message of C# builds the rows again in
 * the middle of a swipe, and the new row goes on with it. When the message is gone, the swipe ends. The fingers are
 * counted here too: a second one ends the swipe. */
const swipeDocs = new WeakMap();   // document → { touches: Set<pointerId>, g: the swipe of now or null, rows: Map<key, {row, onReply}> }
function swipeStateOf(doc) {
  let st = swipeDocs.get(doc);
  if (st) return st;
  st = { touches: new Set(), g: null, rows: new Map() };
  swipeDocs.set(doc, st);
  const cur = () => { const g = st.g; if (!g) return null; const e = st.rows.get(g.key); return e && e.row.isConnected ? e : null; };
  const standDown = () => {
    const g = st.g;
    st.g = null;
    if (g && g.lastRow) replySwipeSettle(g.lastRow);
  };
  doc.addEventListener('pointerdown', (e) => {
    if (e.pointerType !== 'touch') return;
    /* The first finger of a touch: none other is down. An id that is still here lost its end event, and would stop
     * every swipe. */
    if (e.isPrimary) st.touches.clear();
    st.touches.add(e.pointerId);
    if (st.touches.size > 1) standDown();   // a second finger
  }, true);
  doc.addEventListener('pointermove', (e) => {
    const g = st.g;
    if (!g || e.pointerId !== g.id) return;
    const entry = cur();
    if (!entry) { standDown(); return; }                          // the message is gone
    if (replyGestureBlocked(entry.row)) { standDown(); return; }   // an overlay or select mode came in between
    g.dx = e.clientX - g.x;
    g.dy = e.clientY - g.y;
    if (g.state === 'pending') {
      const ax = Math.abs(g.dx), ay = Math.abs(g.dy);
      if (ay > MOVE_CANCEL_PX && ay >= ax) { st.g = null; return; }   // up or down: a scroll
      if (g.dx < -MOVE_CANCEL_PX) { st.g = null; return; }            // to the left: nothing
      if (g.dx > MOVE_CANCEL_PX && g.dx > 2 * ay) g.state = 'swipe';
      else return;
    }
    if (g.lastRow && g.lastRow !== entry.row) replySwipeSettle(g.lastRow, true);   // the row before goes back to rest
    g.lastRow = entry.row;
    replySwipePaint(entry.row, g.dx - MOVE_CANCEL_PX, g.follow);   // without the first 10 px, so that the row does not jump
  }, true);
  const end = (e, cancelled) => {
    st.touches.delete(e.pointerId);
    const g = st.g;
    if (!g || e.pointerId !== g.id) return;
    const entry = cur();   // read before g is cleared: cur() needs it
    st.g = null;
    const fire = !cancelled && !!entry && g.state === 'swipe' && g.dx - MOVE_CANCEL_PX >= REPLY_SWIPE_TRIGGER_PX && g.dx > 2 * Math.abs(g.dy)   // what the user sees decides: the arrow is full, the reply starts
      && !replyGestureBlocked(entry.row);
    if (g.state === 'swipe') { st.swallowUntil = Date.now() + REPLY_SWIPE_CLICK_GUARD_MS; st.swallowKey = g.key; }
    if (g.lastRow) replySwipeSettle(g.lastRow);
    if (entry && entry.row !== g.lastRow) replySwipeSettle(entry.row);
    if (fire) entry.onReply();
  };
  doc.addEventListener('pointerup', (e) => end(e, false), true);
  doc.addEventListener('pointercancel', (e) => end(e, true), true);   // the browser took the press for a scroll
  doc.addEventListener('click', (e) => {   // the click after a swipe does nothing,
    if (Date.now() >= (st.swallowUntil || 0)) return;   // on the row of the swipe only
    const entry = st.rows.get(st.swallowKey);
    if (!entry || !e.target || !entry.row.contains(e.target)) return;
    e.preventDefault(); e.stopPropagation(); st.swallowUntil = 0;
  }, true);
  return st;
}
function replySwipePaint(row, dx, follow) {
  const x = Math.max(0, Math.min(REPLY_SWIPE_MAX_PX, dx));
  if (!row.querySelector(':scope > .c-reply-swipe')) {
    const glyph = document.createElement('span');
    glyph.className = 'c-reply-swipe';
    glyph.setAttribute('aria-hidden', 'true');   // decoration: the menu has the word
    glyph.append(icon('arrow-back-up', { size: 20 }));
    row.append(glyph);
  }
  clearTimeout(row._replySettle);
  row.removeAttribute('data-reply-return');
  row.dataset.replySwipe = '';
  if (follow) row.style.setProperty('--reply-swipe-x', x + 'px');   // follows the finger
  row.style.setProperty('--reply-swipe-p', String(Math.min(1, x / REPLY_SWIPE_TRIGGER_PX)));
  if (x >= REPLY_SWIPE_TRIGGER_PX) row.dataset.replyArmed = ''; else delete row.dataset.replyArmed;
}
function replySwipeSettle(row, now) {
  if (!row || !row.hasAttribute('data-reply-swipe')) return;
  const clear = () => {
    row.removeAttribute('data-reply-swipe');
    row.removeAttribute('data-reply-return');
    row.style.removeProperty('--reply-swipe-x');
    row.style.removeProperty('--reply-swipe-p');
    const glyph = row.querySelector(':scope > .c-reply-swipe');
    if (glyph) glyph.remove();
  };
  delete row.dataset.replyArmed;
  clearTimeout(row._replySettle);
  if (now) { clear(); return; }
  row.dataset.replyReturn = '';                 // the way back, as a transition in the stylesheet
  row.style.setProperty('--reply-swipe-x', '0px');
  row.style.setProperty('--reply-swipe-p', '0');
  row._replySettle = setTimeout(clear, REPLY_SWIPE_SETTLE_MS);    // after the way back nothing stays on the row
}

/* attachReplySwipe(row, { key, onReply }): `key` = the id of the message, so that a row that is built again takes
 * over its swipe. */
export function attachReplySwipe(row, { key, onReply } = {}) {
  if (!row || typeof onReply !== 'function') return;
  const doc = row.ownerDocument || document;
  const st = swipeStateOf(doc);
  const k = key != null ? String(key) : row;
  st.rows.set(k, { row, onReply });             // the newest row for this message counts
  row.dataset.swipeReply = '';   // touch-action pan-y (message-bubble.css): sideways comes to us, up and down scrolls
  row.addEventListener('pointerdown', (e) => {
    if (e.pointerType !== 'touch') return;        // a mouse or a pen marks text
    if (e.button !== 0 && e.button !== undefined) return;
    /* Rows that are gone are cleared out here and not when a row is attached: at that time the new rows are not in
     * the document yet. */
    if (st.rows.size > REPLY_SWIPE_ROWS_SWEEP) {
      for (const [kk, v] of st.rows) { if (!v.row.isConnected) st.rows.delete(kk); }
    }
    if (st.touches.size > 1) return;              // this finger is counted already
    if (e.clientX <= REPLY_SWIPE_EDGE_PX) return; // the strip of the back swipe
    if (replyGestureBlocked(row)) return;
    st.g = { id: e.pointerId, key: k, x: e.clientX, y: e.clientY, state: 'pending', dx: 0, dy: 0, follow: !replyReduceMotion(), lastRow: null };
  });
}

/* The button with three dots beside a message on a computer. It shows when the mouse is on the row (data-hover too,
 * which the page sets on a row that was built again under the mouse) and with the focus. It opens the same menu.
 * From the keyboard the focus comes back to it; a mouse press leaves the focus in the message field.
 * Not a stop for the Tab key on each row: the page sets that for the current row only. */
export function createMoreButton({ onOpen, strings = getStrings() } = {}) {
  const b = document.createElement('button');
  b.type = 'button';
  b.className = 'c-bubble-row__more';
  b.tabIndex = -1;
  const name = strings.moreOptions || 'More options';
  b.setAttribute('aria-label', name);
  b.setAttribute('aria-haspopup', 'dialog');
  b.title = name;
  b.append(icon('dots', { size: 18 }));
  b.addEventListener('mousedown', (e) => e.preventDefault());
  b.addEventListener('click', (e) => {
    e.stopPropagation();
    /* The menu stands where a right click was (desktop-anchors.js): the row gets one at the place of the button. */
    const r = b.getBoundingClientRect(), row = b.parentElement;
    if (row) row.dispatchEvent(new MouseEvent('contextmenu', { bubbles: true, cancelable: true, clientX: r.left + r.width / 2, clientY: r.top + r.height / 2 }));
    /* the second click of a double click must not hit a line of the menu that has just opened */
    const second = (ev) => { if (ev.detail > 1) { ev.preventDefault(); ev.stopPropagation(); } };
    document.addEventListener('click', second, true);
    setTimeout(() => document.removeEventListener('click', second, true), 600);
    onOpen();
  });
  return b;
}
/* The button stands beside the BUBBLE: after a received one, before a sent one, and outside the Retry button of a
 * failed one. */
export function placeMoreButton(row) {
  const b = row && row.querySelector(':scope > .c-bubble-row__more');
  const t = messageMenuTarget(row);
  if (!b || !t || t === row) return;
  const rr = row.getBoundingClientRect();
  const tr = t.getBoundingClientRect();
  const size = b.offsetWidth || 32;
  const gap = 4;
  const retry = row.querySelector('.c-bubble-retry');
  const by = retry ? retry.getBoundingClientRect() : tr;   // on the outer side of Retry, in a right-to-left page too
  const x = (retry ? by.left < tr.left : row.dataset.direction === 'sent') ? by.left - rr.left - size - gap : by.right - rr.left + gap;
  const y = tr.top - rr.top + Math.max(0, (tr.height - size) / 2);
  row.style.setProperty('--more-btn-x', Math.round(x) + 'px');   // measured
  row.style.setProperty('--more-btn-y', Math.round(y) + 'px');
}

/* The double click of a computer: on a TEXT message or on the free space beside it, never on a link, a button or the
 * photo. The second mousedown is held back there, else the browser would mark a word. */
const REPLY_DBL_CONTROLS = 'button, a, input, textarea, select, label, [role="button"], [contenteditable], img, video, audio';
/* A card, a picture or a voice message has an action of its own at a click, so a double click there is no reply. */
const textRow = (row) => { const t = messageMenuTarget(row); return !!t && t !== row && t.classList.contains('c-bubble') && !t.querySelector('.c-voice'); };
function replyDblTarget(row, target) {
  if (!target || !target.closest) return false;
  if (!textRow(row)) return false;
  if (target === row) return true;                                        // the free space of the row
  if (target.closest(REPLY_DBL_CONTROLS)) return false;
  if (target.closest('.c-bubble-row__gutter')) return true;               // beside the photo, not the photo
  const bubble = target.closest('.c-bubble');
  return !!bubble && row.contains(bubble);                                // the text or the time of a bubble
}
export function attachReplyDoubleClick(row, { onReply } = {}) {
  if (!row || typeof onReply !== 'function') return;
  const eligible = (e) => document.documentElement.hasAttribute('data-desktop')
    && (e.button === 0 || e.button === undefined)
    && !replyGestureBlocked(row)
    && replyDblTarget(row, e.target);
  row.addEventListener('mousedown', (e) => { if (e.detail === 2 && eligible(e)) e.preventDefault(); });   // only the second press of two; a third still marks the line
  row.addEventListener('dblclick', (e) => {
    if (!eligible(e)) return;
    e.preventDefault();
    try { const sel = window.getSelection && window.getSelection(); if (sel && !sel.isCollapsed) sel.removeAllRanges(); } catch (err) {}
    onReply();
  });
}
