/** Select several messages, copy or delete them. The bar stands over the top bar of the chat; a tap on a row ticks
 * it, and with no row left the mode ends.
 * The selection is kept by the ID of a message, not by its element, because the page builds all rows again at each
 * change; after that it calls refresh().
 * enterChatSelect(listEl, { initialRow, host, rowSelector, idOf, selectable, deletable, textOf, senderOf, strings,
 * onCopy, onDelete, onExit }) → { exit, refresh, count }. onCopy(count, ok): ok = false means that nothing was
 * copied, and the page must say so. onDelete(items) asks the user and deletes; this file does neither.
 * Copy: one message as it is, several as "Sender: text", one in a line. When such a copy is pasted into the message
 * field, attachSplitPaste(composerEl, { onSendEach, strings }) offers to send it as separate messages. */
import { getStrings } from './strings-runtime.js';
import { createButton } from './button.js';
import { icon } from './icons.js';

let copyBuffer = null;

export function getChatCopyBuffer() { return copyBuffer; }

import { copyText } from './clipboard.js';

let selKeySeq = 0;

/* The tick circle pushes the bubbles aside. To make that smooth: measure, change, measure again, and move each child
 * from its old place to the new one as a transform. The same way back. Without that (reduced motion, no animations)
 * the change is there at once. */
function selectMotionMs() {
  try {
    const raw = getComputedStyle(document.documentElement).getPropertyValue('--duration-200').trim();
    const n = parseFloat(raw);
    if (!isFinite(n)) return 200;
    return /ms$/.test(raw) ? n : (/s$/.test(raw) ? n * 1000 : n);
  } catch (_) { return 0; }
}
function beginSelectFlip(listEl, rowSelector) {
  const ms = selectMotionMs();
  const canAnim = ms > 0 && typeof Element !== 'undefined' && typeof Element.prototype.animate === 'function';
  if (!canAnim) return () => 0;
  const vh = window.innerHeight || document.documentElement.clientHeight || 0;
  const before = [];
  for (const row of listEl.querySelectorAll(rowSelector)) {
    const r = row.getBoundingClientRect();
    if (r.bottom < 0 || r.top > vh) continue;           // not on screen
    for (const c of row.children) before.push([row, c, c.getBoundingClientRect().left]);
  }
  return ({ discIn = false } = {}) => {
    const easing = 'cubic-bezier(0.2, 0, 0, 1)';
    const rows = new Set();
    /* first read all, then write all */
    const moves = [];
    for (const [row, c, x0] of before) {
      if (!c.isConnected) continue;
      rows.add(row);
      const dx = x0 - c.getBoundingClientRect().left;
      if (Math.abs(dx) >= 0.5) moves.push([c, dx]);
    }
    for (const [c, dx] of moves) {
      c.animate([{ transform: 'translateX(' + dx + 'px)' }, { transform: 'none' }], { duration: ms, easing });
    }
    /* Ask first: a browser without `pseudoElement` throws nothing and would fade the whole row. */
    const pseudoOk = typeof KeyframeEffect !== 'undefined' && 'pseudoElement' in KeyframeEffect.prototype;
    if (discIn && pseudoOk) {
      for (const row of rows) {
        if (!row.isConnected || row.getAttribute('role') !== 'checkbox') continue;
        row.animate([{ opacity: 0, transform: 'scale(0.6)' }, { opacity: 1, transform: 'none' }],
          { duration: ms, easing, pseudoElement: '::before' });
        /* the tick comes together with its circle */
        if (row.dataset.selected !== undefined) {
          row.animate([{ opacity: 0 }, { opacity: 1 }], { duration: ms, easing, pseudoElement: '::after' });
        }
      }
    }
    return moves.length;
  };
}

export function enterChatSelect(listEl, {
  initialRow = null, host, rowSelector = '.c-bubble-row',
  idOf = (row) => row.dataset.msgid || '',
  textOf = (row) => row.dataset.copytext || '',
  senderOf = (row) => row.dataset.sender || '',
  selectable = null,                       // default: every row with a text
  deletable = null,                        // may this user delete this row? default: every row
  strings = getStrings(), onCopy, onDelete, onExit,
} = {}) {
  if (!listEl || listEl.dataset.selecting !== undefined) return null;
  /* Measured before the mode is on, played after the rows are ready. */
  const playIn = beginSelectFlip(listEl, rowSelector);
  listEl.dataset.selecting = '';
  /* a mode that ends before it was seen must not slide back */
  let entering = true;
  const hostEl = host || listEl;
  hostEl.classList.add('c-chatselect-host');   // the bar covers the host
  const canSelect = selectable || ((row) => !!textOf(row));
  const canDelete = deletable || (() => true);
  const keys = new Set();                      // the IDs of the ticked messages
  /* The mouse drag over rows (further down); setCount needs to know of it. */
  let drag = null;                             // { anchor, on, moved, baseline: Set }
  let dragSwallowClick = false;

  /* A row without an ID gets one for this session; it does not outlive a new drawing. */
  const keyOf = (row) => {
    const id = idOf(row);
    if (id) return String(id);
    if (!row.dataset.selkey) row.dataset.selkey = 'k' + (++selKeySeq);
    return row.dataset.selkey;
  };

  const bar = document.createElement('header');
  bar.className = 'c-chatselect-bar';
  bar.setAttribute('role', 'toolbar');
  bar.setAttribute('aria-label', strings.selectMessages || 'Select messages');
  const cancel = document.createElement('button');
  cancel.type = 'button';
  cancel.className = 'c-chatselect-bar__cancel';
  cancel.setAttribute('aria-label', strings.cancel || 'Cancel');
  cancel.append(icon('x', { size: 20 }));
  cancel.addEventListener('click', () => exit());
  const count = document.createElement('span');
  count.className = 'c-chatselect-bar__count';
  count.setAttribute('role', 'status');
  count.setAttribute('aria-live', 'polite');
  const actions = document.createElement('div');
  actions.className = 'c-chatselect-bar__actions';
  // Copy is always there, Delete only when the page can delete.
  const copyBtn = createButton({
    type: 'text', size: 44,
    icon: icon('copy'),
    ariaLabel: strings.copy || 'Copy',
    onClick: () => copySelected(),
  });
  actions.append(copyBtn);
  let deleteBtn = null;
  if (onDelete) {
    deleteBtn = createButton({
      type: 'text', size: 44, intent: 'destructive',
      icon: icon('trash'),
      ariaLabel: strings.delete || 'Delete',
      onClick: () => { const items = selectedItems(); if (items.length) onDelete(items); },
    });
    actions.append(deleteBtn);
  }
  bar.append(cancel, count, actions);
  hostEl.append(bar);

  const allRows = () => [...listEl.querySelectorAll(rowSelector)];
  const selectedRows = () => allRows().filter((r) => keys.has(keyOf(r)));
  const selectedItems = () => selectedRows().map((row) => ({
    id: idOf(row), row, text: textOf(row) || '', sender: senderOf(row) || '',
  }));

  const setCount = () => {
    const rows = selectedRows();
    const n = rows.length;
    count.textContent = (strings.selectedCount || '{n} selected').split('{n}').join(String(n));
    // Copy needs a row with a text; Delete needs the right to delete EVERY ticked row, which in a group is not always
    // so.
    copyBtn.disabled = !rows.some((r) => !!textOf(r));
    if (deleteBtn) deleteBtn.disabled = n === 0 || !rows.every((r) => canDelete(r));
    // During a drag the number can be 0 for a moment: the mode must not end then.
    if (n === 0 && !drag) exit();                          // none left: done
  };

  /* The look of a row, and its state for a screen reader: a checkbox that the keyboard can reach. */
  const paint = (row) => {
    const on = keys.has(keyOf(row));
    if (on) row.dataset.selected = '';
    else delete row.dataset.selected;
    row.setAttribute('aria-checked', on ? 'true' : 'false');
  };
  const arm = (row) => {
    row.setAttribute('role', 'checkbox');
    row.tabIndex = 0;
    paint(row);
  };
  const disarm = (row) => {
    row.removeAttribute('role');
    row.removeAttribute('aria-checked');
    row.removeAttribute('tabindex');
    delete row.dataset.selected;
  };

  const toggle = (row) => {
    if (!canSelect(row)) return;                           // nothing to tick
    const k = keyOf(row);
    if (keys.has(k)) keys.delete(k); else keys.add(k);
    paint(row);
    setCount();
  };

  // In the capture phase: a tap must not reach a link or a card in the message.
  const onClick = (e) => {
    const row = e.target.closest(rowSelector);
    if (!row || !listEl.contains(row)) return;
    e.preventDefault();
    e.stopPropagation();
    // the click after a drag: the rows are ticked already
    if (dragSwallowClick) { dragSwallowClick = false; return; }
    toggle(row);
  };
  const onRowKey = (e) => {
    if (e.key !== 'Enter' && e.key !== ' ' && e.key !== 'Spacebar') return;
    const row = e.target.closest(rowSelector);
    if (!row || !listEl.contains(row)) return;
    e.preventDefault();
    e.stopPropagation();
    toggle(row);
  };
  const onKeydown = (e) => { if (e.key === 'Escape') exit(); };

  /* ——— A drag with the mouse over rows ticks them all ——— Only inside this mode: outside it a drag marks text. Only
   * for a mouse: with a finger it is a scroll.
   * The first row gets its other state, and all rows up to the pointer get the same; rows outside keep theirs. The
   * click that follows is swallowed, or it would undo the first row. */
  const rowsBetween = (a, b) => {
    const all = allRows();
    const i = all.indexOf(a), j = all.indexOf(b);
    if (i < 0 || j < 0) return [];
    return all.slice(Math.min(i, j), Math.max(i, j) + 1);
  };
  const onPointerDown = (e) => {
    if (e.pointerType !== 'mouse' || e.button !== 0) return;
    const row = e.target.closest(rowSelector);
    if (!row || !listEl.contains(row) || !canSelect(row)) return;
    // the selection before the drag: the rows are worked out from it at each move
    drag = { anchor: row, on: !keys.has(keyOf(row)), moved: false, baseline: new Set(keys) };
  };
  const onPointerMove = (e) => {
    if (!drag) return;
    const row = e.target.closest(rowSelector);
    if (!row || !listEl.contains(row) || !canSelect(row)) return;
    if (row === drag.anchor && !drag.moved) return;         // still on the first row: a tap
    if (!drag.moved) {
      drag.moved = true;
      listEl.dataset.dragselect = '';                       // no text is marked during a drag (stylesheet)
      const sel = document.getSelection && document.getSelection();
      if (sel && sel.removeAllRanges) { try { sel.removeAllRanges(); } catch (_) {} }
    }
    e.preventDefault();
    const range = rowsBetween(drag.anchor, row);
    const inRange = new Set(range.map(keyOf));
    keys.clear();
    for (const k of drag.baseline) keys.add(k);             // rows outside keep their state
    for (const k of inRange) { if (drag.on) keys.add(k); else keys.delete(k); }
    for (const r of allRows()) paint(r);
    setCount();
  };
  const endDrag = () => {
    if (!drag) return;
    const moved = drag.moved;
    drag = null;
    delete listEl.dataset.dragselect;
    if (moved) dragSwallowClick = true;                     // the click that follows does nothing
    if (!keys.size) exit();                                 // none left: done, now that the drag is over
  };

  listEl.addEventListener('click', onClick, true);
  listEl.addEventListener('keydown', onRowKey, true);
  listEl.addEventListener('pointerdown', onPointerDown, true);
  listEl.addEventListener('pointermove', onPointerMove, true);
  document.addEventListener('pointerup', endDrag, true);
  document.addEventListener('pointercancel', endDrag, true);
  document.addEventListener('keydown', onKeydown);

  /** After the page has built its rows again. */
  function refresh() {
    if (listEl.dataset.selecting === undefined) return;
    const live = new Set();
    for (const row of allRows()) {
      if (!canSelect(row)) { disarm(row); continue; }
      live.add(keyOf(row));
      arm(row);
    }
    for (const k of [...keys]) if (!live.has(k)) keys.delete(k);   // a message that is gone
    setCount();
  }

  function copySelected() {
    const items = selectedItems().filter((it) => it.text);
    if (!items.length) return;
    // one as it is, several as "Sender: text"
    const joined = items.length === 1 ? items[0].text
      : items.map((it) => (it.sender ? it.sender + ': ' : '') + it.text).join('\n');
    copyBuffer = { joined, items: items.map((it) => ({ sender: it.sender, text: it.text })) };
    // The mode ends both ways, but the page hears whether it worked.
    const finish = (ok) => { if (onCopy) onCopy(items.length, ok); };
    // the one way to copy (clipboard.js)
    copyText(joined).then((ok) => finish(ok === true), () => finish(false));
    exit();
  }

  function exit() {
    if (listEl.dataset.selecting === undefined) return;
    const playOut = entering ? () => 0 : beginSelectFlip(listEl, rowSelector);   // the bubbles slide back
    delete listEl.dataset.selecting;
    for (const r of allRows()) disarm(r);
    keys.clear();
    listEl.removeEventListener('click', onClick, true);
    listEl.removeEventListener('keydown', onRowKey, true);
    listEl.removeEventListener('pointerdown', onPointerDown, true);
    listEl.removeEventListener('pointermove', onPointerMove, true);
    document.removeEventListener('pointerup', endDrag, true);
    document.removeEventListener('pointercancel', endDrag, true);
    document.removeEventListener('keydown', onKeydown);
    drag = null;
    dragSwallowClick = false;
    delete listEl.dataset.dragselect;
    hostEl.classList.remove('c-chatselect-host');
    bar.remove();
    playOut();
    if (onExit) onExit();
  }

  for (const row of allRows()) { if (canSelect(row)) arm(row); }
  if (initialRow) toggle(initialRow);
  // Without a row that can be ticked the mode ends at once.
  if (!keys.size) setCount();
  // The slide starts when the rows are ready, and only when the mode is still on.
  entering = false;
  if (listEl.dataset.selecting !== undefined) playIn({ discIn: true });
  return { exit, refresh, count: () => keys.size };
}

/** Watches the message field for a paste of such a copy. It compares the text, so every way to paste counts. */
export function attachSplitPaste(composerEl, { onSendEach, strings = getStrings() } = {}) {
  const input = composerEl && composerEl.querySelector('.c-composer__input');
  if (!input) return () => {};
  let offer = null;

  const removeOffer = () => { if (offer) { offer.remove(); offer = null; } };
  const check = () => {
    const buf = copyBuffer;
    const match = buf && buf.items.length > 1 && input.value.trim() === buf.joined.trim();
    if (!match) { removeOffer(); return; }
    if (offer) return;
    offer = document.createElement('div');
    offer.className = 'c-splitpaste';
    offer.setAttribute('role', 'status');
    const label = document.createElement('span');
    label.className = 'c-splitpaste__label';
    label.textContent = (strings.splitPasteLabel || 'Pasted {n} copied messages').split('{n}').join(String(buf.items.length));
    const go = createButton({
      label: (strings.splitPasteAction || 'Send as {n} separate messages').split('{n}').join(String(buf.items.length)),
      type: 'outline', size: 32,
      onClick: () => {
        const items = buf.items.slice();
        input.value = '';
        input.dispatchEvent(new Event('input', { bubbles: true }));   // the message field must notice it (button, height)
        removeOffer();
        if (onSendEach) onSendEach(items);                 // the texts only, without the names
      },
    });
    const dismiss = document.createElement('button');
    dismiss.type = 'button';
    dismiss.className = 'c-splitpaste__dismiss';
    dismiss.setAttribute('aria-label', strings.dismiss || 'Dismiss');
    dismiss.append(icon('x', { size: 16 }));
    dismiss.addEventListener('click', removeOffer);
    offer.append(label, go, dismiss);
    composerEl.prepend(offer);                             // above the field
  };

  input.addEventListener('input', check);
  input.addEventListener('paste', () => setTimeout(check, 0));
  return () => { removeOffer(); input.removeEventListener('input', check); };
}
