/** The small sheet with an amount in a chat: openTipSheet({ …, onTip }) gives a tip for a message, openRequestSheet({
 * …, onRequest }) asks the other person for IXI. Who, how much and the one button stand on the same sheet; the
 * button says the amount.
 * A tip is checked against the balance, a request is not: it is the other person's money. While the amount is on its
 * way nothing closes the sheet and nothing in it can be changed. The page sends
 * ixian:contextAction:tip:<message>:<amount> or the command for a request. */
import { getStrings } from './strings-runtime.js';
import { attachAmountKeyboardDismiss } from './amount-keyboard.js';   // on iOS this is the only way to close the keypad
import { createAvatar, realNick, truncateAddressMiddle } from './avatar.js';
import { createButton, setLoading, setSuccess } from './button.js';
import { createChip, setChipSelected } from './chip.js';
import { createSheet, openSheet, closeSheet } from './sheet.js';
import { setOverlayOpts } from './overlay.js';
import { sanitizeAmount, toUnits, canonicalAmount, ungroupAmountInput, amountInputToCanonical, attachAmountPreEdit, groupAmountDisplay, amountCaretAfterFormat } from './money.js';

/** The name of the person who gets the IXI: the nickname, else the address with its middle left out. Never the whole
 * address and never nothing. */
function payeeDisplayName({ name = '', address = '' } = {}) {
  const a = String(address == null ? '' : address).trim();
  return realNick(name, a).trim() || (a ? truncateAddressMiddle(a) : String(name == null ? '' : name).trim());
}

function amountSheetCopy(kind, strings) {
  return kind === 'request' ? {
    title: strings.requestName || 'Request from {name}',
    confirm: strings.requestConfirm || 'Request {a} IXI',
    idle: strings.request || 'Request',
    success: strings.requested || 'Requested',
    fail: strings.requestFailed || 'Couldn’t send the request. Check the address and try again.',
  } : {
    title: strings.tipName || 'Tip {name}',
    confirm: strings.tipConfirm || 'Tip {a} IXI',
    idle: strings.tip || 'Tip',
    success: strings.tipped || 'Tipped',
    fail: strings.tipFailed || 'The tip could not be sent. Please try again.',
  };
}

function openAmountSheet({
  message = {}, recipient = {}, balance = null,
  presets = ['1', '5', '10'], strings = getStrings(), host, onSubmit,
} = {}, kind) {
  const copy = amountSheetCopy(kind, strings);
  const content = document.createElement('div');
  content.className = 'c-tipsheet';
  content.dataset.kind = kind;
  const state = { amount: '', sending: false, attempt: 0 };
  const balU = balance != null ? toUnits(balance) : null;

  /* who it goes to, seen while the user confirms */
  const head = document.createElement('div');
  head.className = 'c-tipsheet__head';
  // The photo too, when the page has one: this is the place where the user checks WHO it is.
  /* One name for the letters in the picture and for the title: C# can send the address as the name of a contact
   * without one. */
  const payeeName = payeeDisplayName(recipient);
  head.append(createAvatar({ name: recipient.name, address: recipient.address, src: recipient.avatar || null, size: 40 }));
  const htext = document.createElement('div');
  htext.className = 'c-tipsheet__headtext';
  /* The name is made safe HERE and not by each page, so that a whole address never stands in the title. */
  const title = document.createElement('h2');
  title.className = 'c-tipsheet__title';
  /* The name has an element of its own, and only that is cut when it is too long: the words around it must stay
   * whole, because they say what happens. In some languages the name does not stand last, so the sentence is split
   * at {name}. */
  {
    const parts = copy.title.split('{name}');
    /* The action has its own element and a lighter look, so that it does not read as a part of the name. */
    const verb = (txt) => {
      const v = document.createElement('span');
      v.className = 'c-tipsheet__titleverb';
      v.textContent = txt;
      return v;
    };
    title.append(verb(parts[0] || ''));
    const nameEl = document.createElement('span');
    nameEl.className = 'c-tipsheet__payee';
    nameEl.textContent = payeeName;
    /* A name that is cut can be read whole with the mouse. */
    nameEl.title = payeeName;
    title.append(nameEl);
    for (let i = 1; i < parts.length; i++) {
      title.append(verb(parts[i] || ''));
      if (i < parts.length - 1) { const n2 = nameEl.cloneNode(true); title.append(n2); }
    }
  }
  htext.append(title);
  if (message.excerpt) {
    const ex = document.createElement('p');
    ex.className = 'c-tipsheet__excerpt';
    ex.textContent = message.excerpt;                      // the message that the tip is for
    htext.append(ex);
  }
  head.append(htext);
  content.append(head);

  /* fixed amounts and "Custom"; aria-pressed says which one is on */
  const chipRow = document.createElement('div');
  chipRow.className = 'c-tipsheet__chips';
  chipRow.setAttribute('role', 'group');
  chipRow.setAttribute('aria-label', strings.tipAmount || 'Amount');
  const chips = [];
  const selectChip = (chip) => { for (const c of chips) setChipSelected(c, c === chip); };
  for (const p of presets) {
    const chip = createChip({
      label: p + ' IXI',
      onClick: (e) => {
        if (state.sending) return;                         // on its way: nothing changes
        selectChip(e.currentTarget);
        customRow.dataset.ghost = '';                      // hidden, but its place stays, so the sheet keeps its height
        customInput.value = '';                            // a fixed amount replaces it
        state.amount = String(p);
        sync();
      },
      strings,
    });
    chips.push(chip);
    chipRow.append(chip);
  }
  const customChip = createChip({
    label: strings.custom || 'Custom',
    onClick: (e) => {
      if (state.sending) return;
      selectChip(e.currentTarget);
      delete customRow.dataset.ghost;                      // its place was there already
      state.amount = sanitizeAmount(ungroupAmountInput(customInput.value));   // a complete text, not one in the middle of typing
      sync();
      customInput.focus();
    },
    strings,
  });
  chips.push(customChip);
  chipRow.append(customChip);
  content.append(chipRow);

  /* The field for another amount; its place is kept while it is hidden. */
  const customRow = document.createElement('div');
  customRow.className = 'c-tipsheet__customrow';
  customRow.dataset.ghost = '';
  const customInput = document.createElement('input');
  customInput.className = 'c-tipsheet__custom';
  customInput.type = 'text';
  customInput.inputMode = 'decimal';
  customInput.placeholder = '0';
  customInput.setAttribute('aria-label', strings.tipAmount || 'Amount');
  /* What the field was before an edit: it tells whether a pasted text replaced everything (money.js). */
  const readPreEdit = attachAmountPreEdit(customInput);
  customInput.addEventListener('input', (e) => {
    if (state.sending) return;
    // The field shows separators, the state holds the plain amount.
    const disp = customInput.value;
    const caret = customInput.selectionStart;
    const v = sanitizeAmount(amountInputToCanonical(disp, caret, e, undefined, !!state.amount, readPreEdit()));   // the part that was replaced decides how the text is read
    const shown = groupAmountDisplay(v);
    if (shown !== disp) {
      customInput.value = shown;
      const c = amountCaretAfterFormat(disp, caret, shown);
      try { customInput.setSelectionRange(c, c); } catch (e) { /* not focused */ }
    }
    state.amount = v;
    sync();
  });
  /* Enter must never send. The keypad of Android has a key that closes it and sends Enter, so a user who only wants
   * the keypad away would pay. Only the button confirms. */
  attachAmountKeyboardDismiss(customInput);
  const unit = document.createElement('span');
  unit.className = 'c-tipsheet__unit';
  unit.textContent = 'IXI';
  customRow.append(customInput, unit);
  content.append(customRow);

  /* "Not enough" and "could not be sent" are two elements. */
  const guard = document.createElement('p');
  guard.className = 'c-tipsheet__error';
  guard.setAttribute('role', 'alert');
  guard.hidden = true;
  content.append(guard);
  const sendErr = document.createElement('p');
  /* its own class, so that it can be told from the one above */
  sendErr.className = 'c-tipsheet__error c-tipsheet__error--send';
  sendErr.setAttribute('role', 'alert');
  sendErr.hidden = true;
  content.append(sendErr);

  /* one button; it says the amount */
  const confirm = createButton({
    label: copy.idle, type: 'fill', size: 44, width: 'full',
    onClick: (e) => {
      if (e.currentTarget.dataset.acted !== undefined || state.sending || !valid()) return;   // one at a time
      e.currentTarget.dataset.acted = '';
      state.sending = true;
      const attempt = ++state.attempt;
      let settled = false;                                 // one answer for each try
      setFrozen(true);
      // IXI on its way: nothing closes the sheet
      setOverlayOpts(sheet, { lightDismiss: false, escDismiss: false });
      sendErr.hidden = true;
      setLoading(confirm, true);
      // a request has no message, so its id is ''
      const payload = { messageId: (message && message.id) || '', amount: canonicalAmount(state.amount) };
      const done = () => {
        if (settled || attempt !== state.attempt) return;  // one answer, and only for the try of now
        settled = true;
        state.sending = false;
        setLoading(confirm, false);
        setSuccess(confirm, { label: copy.success });
        setTimeout(() => closeSheet(sheet), 900);          // the result comes as a message in the chat
      };
      const fail = (msg) => {
        if (settled || attempt !== state.attempt) return;
        settled = true;
        state.sending = false;
        setLoading(confirm, false);
        delete confirm.dataset.acted;                      // it can be tried again
        setFrozen(false);
        setOverlayOpts(sheet, { lightDismiss: true, escDismiss: true });
        /* An empty message means that the user said no in the window of the system: no error is shown. Without any
         * message (undefined, null) the general one shows. */
        if (msg === '') {
          sendErr.hidden = true;
          sendErr.textContent = '';
          return;
        }
        sendErr.hidden = false;                            // first shown, then filled, or a screen reader does not say it
        sendErr.textContent = msg || copy.fail;
      };
      if (onSubmit) onSubmit(payload, { done, fail }); else done();
    },
  });
  confirm.disabled = true;
  content.append(confirm);

  function setFrozen(f) {                                  // on its way: the amount cannot change
    for (const c of chips) c.disabled = f;
    customInput.disabled = f;
  }
  function valid() {
    if (!state.amount || !/[1-9]/.test(state.amount)) return false;
    if (balU != null && toUnits(canonicalAmount(state.amount)) > balU) return false;   // in whole units
    return true;
  }
  function sync() {
    if (state.sending) return;                             // on its way: nothing switches the button on
    const a = canonicalAmount(state.amount);
    const over = !!a && /[1-9]/.test(a) && balU != null && toUnits(a) > balU;
    guard.hidden = !over;
    if (over) guard.textContent = strings.tipInsufficient || 'Not enough IXI for this tip.';
    confirm.disabled = !valid();
    const label = confirm.querySelector('.c-button__label') || confirm;
    // Shown with separators; what is sent is the plain amount.
    label.textContent = valid() ? copy.confirm.split('{a}').join(groupAmountDisplay(a)) : copy.idle;
  }
  sync();

  // It can be closed until the amount is on its way. When it is closed, an answer that comes later counts for nothing.
  const sheet = createSheet({
    content, host, strings, lightDismiss: true,
    onDismiss: () => { state.attempt++; state.sending = false; },
  });
  sheet.setAttribute('aria-label', title.textContent);
  openSheet(sheet);
  return sheet;
}

export function openTipSheet({ onTip, ...opts } = {}) {
  return openAmountSheet({ ...opts, onSubmit: onTip }, 'tip');
}

/** Asks a known person for IXI, from the chat. No test of the balance: the other person pays. */
export function openRequestSheet({ onRequest, ...opts } = {}) {
  return openAmountSheet({ ...opts, balance: null, onSubmit: onRequest }, 'request');
}
