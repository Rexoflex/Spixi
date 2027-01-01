/** Send IXI in two steps. Step 1: who gets it, from the contacts, an address or a scan. Step 2: the amount on a
 * keypad of our own (amount-pad.js), then Review. The review is a sheet (openPaymentReview), which the chat uses too
 * when a request is paid.
 * The page sends an INTENT only. C# signs, tests the numbers again and shows its own native confirm: that one
 * counts. The fee here is an estimate of C#. `fee: null` = not known yet: then no fee is shown, and Max and Review
 * stay off.
 * onQuote(address, amount) asks C# for the fee, setSendQuote(el, …) brings the answer. onSend(payload, ctrl): done()
 * ends it; fail(text) shows an error and the user can try again; fail('') says nothing, because he cancelled the
 * native confirm. */
import { getStrings } from './strings-runtime.js';
import { createAvatar, realNick, truncateAddressMiddle } from './avatar.js';
import { createButton, setLoading, setSuccess } from './button.js';
import { createSearchField } from './search-field.js';
import { createSheet, openSheet, closeSheet } from './sheet.js';
import { createModal, openModal } from './modal.js';
import { setOverlayOpts, isOverlayOpen } from './overlay.js';
import { icon } from './icons.js';
import { createContactRow, createGlyphRow } from './contact-row.js';
import { createAmountPad, createAmountDisplay } from './amount-pad.js';   // the keypad: no keyboard of the system opens
import { toUnits, fromUnits, strictUnits, canonicalAmount, groupAmountDisplay, fiatLine } from './money.js';
import { foreignAmount } from './money.js';   // the rule for an amount that comes from outside the keypad

let walletSendSeq = 0;                                     // a new id for the address field of each view

export function createWalletSend({
  contacts = [], balance = 0, fee = 0, strings = getStrings(), host,
  lockedRecipient = null,   // { name?, address }: the chat knows who gets it; it cannot be changed
  fiatPrice = null,         // the price from C#, as a plain decimal; without it no fiat line
  onQuickScan, onQuote, onSend, onDone,
  onBeforeReview = null,    // (go, stop): the host may put ONE step before the review; go() opens the review, stop() goes back to the amount
} = {}) {
  // balance and fee are plain numbers, never text made for the screen ('923,852.00'). balance null = not known until
  // the first answer of C#: then there is no "Available" and no Review, and no false "more than your 0 IXI".
  const el = document.createElement('div');
  el.className = 'c-wallet-send';
  const addrFieldId = 'c-wallet-send-addrfield-' + (++walletSendSeq);
  let balU = (balance === null || balance === undefined || balance === '') ? null : toUnits(balance);
  let feeU = (fee === null || fee === undefined) ? null : toUnits(fee);
  const state = { recipient: null, amount: '', sending: false, attempt: 0, review: null, step: 1 };   // review = the one open sheet
  let quoteTimer = null;
  let lastQuoteKey = '';
  let quotedKey = '';                                      // the pair address:amount that the fee belongs to
  let maxForU = null;                                      // the balance that maxSendU was worked out for
  let maxSendU = null;                                     // the most that can be sent, worked out by C# (it answers that to the amount 0)
  let addrErr = false;                                     // C# refused the address
  /* `state.amount` is what stands on the keypad, also "12." in the middle of typing. Everything that leaves this
   * file takes the plain form: C# sends the amount back with its answer, and only the same form can be compared. */
  const canonAmount = () => canonicalAmount(state.amount || '');
  const currentKey = () => (state.recipient ? state.recipient.address + ':' + canonAmount() : '');
  function requestQuote() {
    // Asks when both halves are there, and not two times for the same pair.
    if (!onQuote || !state.recipient) return;
    const a = canonAmount();
    if (!a || amountU() <= 0n) return;
    const key = state.recipient.address + ':' + a;
    if (key === lastQuoteKey) return;
    if (quoteTimer) clearTimeout(quoteTimer);
    quoteTimer = setTimeout(() => {
      quoteTimer = null;
      // test the amount again: it can be empty by now, and an empty one must not be asked
      if (!state.recipient || !state.amount || amountU() <= 0n) return;
      const k = currentKey();
      if (k === lastQuoteKey) return;
      lastQuoteKey = k;
      onQuote(state.recipient.address, canonAmount());
    }, 350);
  }

  /* Tells a screen reader who was picked. It stands outside the two steps, because a region inside a hidden step
   * says nothing. */
  const live = document.createElement('p');
  live.className = 'c-wallet-send__live';
  live.setAttribute('aria-live', 'polite');
  el.append(live);

  /* ——— step 1: who ——— */
  const recSec = document.createElement('section');
  recSec.className = 'c-wallet-send__section c-wallet-send__section--recipient';
  const recTitle = document.createElement('h2');
  recTitle.className = 'c-wallet-send__label';
  recTitle.textContent = strings.sendTo || 'Send to';
  recTitle.tabIndex = -1;                                  // takes the focus after a tap, so that no keyboard opens over the list
  recSec.append(recTitle);

  /* What was used last in this view. Step 1 gives the focus to the search only to a user of a keyboard, or on a
   * desktop: on a phone it would open the keyboard. */
  let modality = null;
  el.addEventListener('pointerdown', (e) => { modality = e.pointerType || 'mouse'; }, true);
  el.addEventListener('keydown', () => { modality = 'keyboard'; }, true);
  const keyboardFocus = () => modality === 'keyboard'
    || (typeof document !== 'undefined' && document.documentElement.hasAttribute('data-desktop'));

  /* the search, the contacts, the field for an address */
  const picker = document.createElement('div');
  picker.className = 'c-wallet-send__picker';
  const search = createSearchField({
    placeholder: strings.searchContacts || 'Search contacts',
    onInput: (v) => renderContacts(v),
    strings,
  });
  picker.append(search);
  // One card for the address row and the contacts, so that all stand on one line.
  const listCard = document.createElement('div');
  listCard.className = 'c-wallet-send__list';
  picker.append(listCard);
  const rows = document.createElement('div');
  rows.className = 'c-wallet-send__contacts';           // goes in below the address row

  // "Send to an address" stands on top, like a contact with a QR glyph in the place of the photo. A tap opens the field
  // under it.
  const addrRow = createGlyphRow({
    glyph: 'qrcode', label: strings.sendToAddress || 'Send to an address',
    className: 'c-wallet-send__contact c-wallet-send__addrrow',
  });
  addrRow.setAttribute('aria-expanded', 'false');
  addrRow.setAttribute('aria-controls', (addrFieldId));   // links the row with the field that it opens
  listCard.append(addrRow);

  const addrField = document.createElement('div');
  addrField.className = 'c-wallet-send__addrfield';
  addrField.id = addrFieldId;
  addrField.hidden = true;
  const addrInput = document.createElement('input');
  addrInput.className = 'c-wallet-send__addrinput';
  addrInput.type = 'text';
  addrInput.autocomplete = 'off';
  addrInput.spellcheck = false;
  addrInput.placeholder = strings.ixianAddress || 'Ixian address';
  addrInput.setAttribute('aria-label', strings.ixianAddress || 'Ixian address');
  addrField.append(addrInput);
  if (onQuickScan) {                                     // no handler, no scan button
    const scanBtn = document.createElement('button');
    scanBtn.type = 'button';
    scanBtn.className = 'c-wallet-send__scan';
    scanBtn.setAttribute('aria-label', strings.scan || 'Scan');
    scanBtn.append(icon('scan', { size: 20 }));
    scanBtn.addEventListener('click', onQuickScan);      // → ixian:sendScan; the result comes through setSendAddress
    addrField.append(scanBtn);
  }
  const addrUse = createButton({
    label: strings.useAddress || 'Use this address', type: 'outline', size: 44, width: 'full',
    onClick: () => {
      const a = addrInput.value.trim();
      if (a.length < 12) { setSendError(el, strings.badAddress || 'That doesn’t look like an Ixian address.'); return; }
      pick({ address: a });
    },
  });
  addrField.append(addrUse);
  listCard.append(addrField);
  addrRow.addEventListener('click', () => {
    const open = addrField.hidden;
    addrField.hidden = !open;
    addrRow.setAttribute('aria-expanded', String(open));
    if (open) addrInput.focus();
  });

  listCard.append(rows);                                 // under the address row

  const errLine = document.createElement('p');
  errLine.className = 'c-wallet-send__error';
  errLine.setAttribute('role', 'alert');
  errLine.hidden = true;
  addrField.append(errLine);   // under the field that it speaks about
  recSec.append(picker);
  el.append(recSec);

  /* ——— step 2: how much ——— */
  const amtSec = document.createElement('section');
  amtSec.className = 'c-wallet-send__section c-wallet-send__section--amount';
  amtSec.hidden = true;

  /* Who gets it: photo, name, short address. A button back to step 1, or plain when the person cannot be changed. */
  const picked = document.createElement(lockedRecipient ? 'div' : 'button');
  picked.className = 'c-wallet-send__picked c-wallet-send__chip';
  if (!lockedRecipient) {
    picked.type = 'button';
    picked.addEventListener('click', () => toStep1());
  } else {
    picked.setAttribute('role', 'group');
  }
  amtSec.append(picked);

  const amtBox = document.createElement('div');
  amtBox.className = 'c-wallet-send__amountbox';
  const amtDisplay = createAmountDisplay({ className: 'c-wallet-send__amount', strings });
  amtDisplay.setAttribute('aria-label', strings.amount || 'Amount');
  const fiat = document.createElement('p');
  fiat.className = 'c-wallet-send__fiat';
  fiat.hidden = true;
  amtBox.append(amtDisplay, fiat);
  amtSec.append(amtBox);
  /* One line when a scanned amount was no plain amount and was not taken. */
  const seedNote = document.createElement('p');
  seedNote.className = 'c-wallet-send__meta c-wallet-send__seednote';
  seedNote.setAttribute('role', 'alert');
  seedNote.hidden = true;
  amtSec.append(seedNote);
  let pendingNote = '';                                    // its text, until its section is on screen

  /* To send everything needs a stop: a question with the focus on Cancel, and only then the amount goes in. Max and
   * "Use max" both ask. */
  const maxCeiling = () => (maxSendU !== null ? maxSendU
    : ((balU !== null && feeU !== null && (!quoteFlow || quotedKey === currentKey())) ? balU - feeU : null));
  function askMax() {
    // The same test as for the two buttons below: with another one a button could be on and do nothing.
    const maxU = maxCeiling();
    if (maxU === null) return;                           // the most is not known yet
    // The warning stands in a line of its own: the amount can still be changed here, but a payment cannot be undone.
    const maxWarn = document.createElement('p');
    maxWarn.className = 'c-wallet-send__max-warn';
    maxWarn.append(icon('alert-square-rounded', { size: 18 }),
      document.createTextNode(strings.paymentsCannotUndo || 'Payments cannot be undone.'));
    openModal(createModal({
      title: strings.maxTitle || 'Send your entire balance?',
      body: (strings.maxBody || 'This fills in everything you have: {m} IXI after the network fee. You would be left with 0 IXI.')
        .split('{m}').join(groupAmountDisplay(fromUnits(maxU > 0n ? maxU : 0n))),
      content: maxWarn,
      role: 'alertdialog', host,
      actions: [
        { label: strings.cancel || 'Cancel', type: 'text', autofocus: true },
        { label: strings.maxConfirm || 'Yes, I understand', type: 'fill', onClick: () => {
          pad._set(fromUnits(maxU > 0n ? maxU : 0n));    // exact units, never too much
        } },
      ],
    }));
  }

  const amtRow = document.createElement('div');
  amtRow.className = 'c-wallet-send__amountrow';
  const availLine = document.createElement('p');
  availLine.className = 'c-wallet-send__meta';
  const renderAvail = () => {
    if (balU === null) { availLine.textContent = ''; return; }   // not known before the first answer
    availLine.textContent = (strings.available || 'Available: {b} IXI').split('{b}').join(groupAmountDisplay(fromUnits(balU)));
  };
  renderAvail();
  const maxBtn = createButton({ label: strings.max || 'Max', type: 'outline', size: 32, onClick: askMax });
  amtRow.append(availLine, maxBtn);
  amtSec.append(amtRow);

  /* more than the balance: one line in red and "Use max" */
  const overRow = document.createElement('div');
  overRow.className = 'c-wallet-send__over';
  overRow.hidden = true;
  const insuff = document.createElement('p');
  insuff.className = 'c-wallet-send__error';
  insuff.setAttribute('role', 'alert');
  const useMax = createButton({ label: strings.useMax || 'Use max', type: 'tonal', size: 32, onClick: askMax });
  useMax.classList.add('c-wallet-send__usemax');
  overRow.append(insuff, useMax);
  amtSec.append(overRow);

  const feeLine = document.createElement('p');
  feeLine.className = 'c-wallet-send__meta c-wallet-send__fee';
  feeLine.setAttribute('role', 'status');                  // a screen reader hears when the fee is there, because then Review is on
  amtSec.append(feeLine);
  el.append(amtSec);

  function pick(recipient) {
    if (!recipient || !recipient.address) return;          // nobody without an address
    state.recipient = recipient;
    errLine.hidden = true;
    addrErr = false;                                       // another person: ask again
    maxSendU = null;
    picked.textContent = '';
    const lbl = document.createElement('span');
    lbl.className = 'c-wallet-send__chiplabel';
    lbl.textContent = strings.moneyTo || 'To';
    picked.append(lbl);
    if (recipient.contact) picked.append(createAvatar({ name: recipient.name, address: recipient.address, src: recipient.avatar || null, size: 24, online: false }));
    else {
      const glyph = document.createElement('span');
      glyph.className = 'c-wallet-send__pickedglyph';
      glyph.append(icon('qrcode', { size: 16 }));
      picked.append(glyph);
    }
    // The name and the short address. The whole address stands in the review, where the user decides.
    const pn = document.createElement('span');
    pn.className = 'c-wallet-send__pickedname';
    const nick = realNick(recipient.name, recipient.address);
    pn.textContent = nick || truncateAddressMiddle(recipient.address, 9, 6);
    picked.append(pn);
    if (nick) {
      const pa = document.createElement('span');
      pa.className = 'c-wallet-send__pickedaddr';
      pa.textContent = truncateAddressMiddle(recipient.address, 9, 6);
      picked.append(pa);
    }
    if (!lockedRecipient) {
      const chev = document.createElement('span');
      chev.className = 'c-wallet-send__chipchev';
      chev.append(icon('chevron-down', { size: 16 }));
      picked.append(chev);
      picked.setAttribute('aria-label', (strings.changeRecipient || 'Change recipient') + ': ' + pn.textContent);
    } else {
      picked.setAttribute('aria-label', (strings.sendTo || 'Send to') + ': ' + pn.textContent);
    }
    live.textContent = (strings.sendTo || 'Send to') + ': ' + pn.textContent;
    addrRow.setAttribute('aria-expanded', 'false');       // the field goes with the picker
    addrField.hidden = true;
    showStep(2);
    sync();
    // Without an amount, ask with '0': C# answers with the balance and the most that can be sent.
    if (onQuote && amountU() <= 0n) onQuote(recipient.address, '0');
    // The focus goes to the amount, which opens no keyboard, or to Review when it is on already.
    focusStep2();
  }
  function focusStep2() {
    if (!cont.disabled) cont.focus();
    else { try { amtDisplay.focus(); } catch (e) { /* jsdom */ } }
  }
  function focusStep1() {
    const si = picker.querySelector('input');
    if (si && keyboardFocus()) si.focus();                 // only for a keyboard or on a desktop
    else { try { recTitle.focus(); } catch (e) { /* jsdom */ } }
  }
  /* The host calls this AFTER it has put the view on the page: a person who is fixed is picked while the view is
   * built, and a focus set then is lost. Step 2: Review when it is on, else the amount; step 1: the search. */
  el._initialFocus = () => (state.step === 2 ? focusStep2() : focusStep1());
  el._pick = pick;                                         // for setSendRecipient
  el._locked = !!lockedRecipient;                          // setSendRecipient must not change a fixed person

  /* Back to step 1. The person and every answer of C# go, so that no old fee shows for the next one. The amount
   * stays. */
  function toStep1() {
    if (lockedRecipient) return false;
    state.recipient = null;
    lastQuoteKey = '';                                     // ask again for the next person
    quotedKey = '';                                        // the old answer belongs to nobody
    feeU = (fee === null || fee === undefined) ? null : toUnits(fee);
    maxSendU = null;
    addrErr = false;
    if (quoteTimer) { clearTimeout(quoteTimer); quoteTimer = null; }
    live.textContent = '';
    seedNote.hidden = true;                                // it belongs to the scan before
    pendingNote = '';
    showStep(1);
    sync();
    focusStep1();
    return true;
  }
  el._toStep1 = toStep1;
  el._stepBack = () => (state.step === 2 && !(state.review && state.review.isOpen()) ? toStep1() : false);

  /* ——— the keypad and Review, in the bar at the foot ——— */
  const pad = createAmountPad({
    display: amtDisplay, strings, decimals: 8,
    onChange: (raw) => { state.amount = raw; if (raw) seedNote.hidden = true; sync(); },
  });
  el._setAmount = (v) => pad._set(v);                      // for the amount out of a scan
  /* The text goes in only when the line is on screen: then a screen reader hears it. */
  function showNote() {
    if (!pendingNote) return;
    seedNote.hidden = false;
    seedNote.textContent = pendingNote;
    pendingNote = '';
  }
  /* An amount from a scan is taken whole as a plain amount (foreignAmount), or not at all, and then the line says
   * so. Nothing is repaired. */
  el._seedForeign = (text) => {
    const a = foreignAmount(text);
    pad._set(a === null ? '' : a);
    seedNote.textContent = '';
    seedNote.hidden = true;
    pendingNote = a === null ? (strings.qrAmountUnread || 'This QR code’s amount could not be read. Enter the amount yourself.') : '';
    if (!amtSec.hidden) showNote();
  };
  const cont = createButton({
    label: strings.reviewSend || 'Review', type: 'fill', size: 56, width: 'full',
    icon: icon('arrow-up-right', { size: 20 }),
    onClick: () => openSendReview(),
  });
  cont.disabled = true;
  const contWrap = document.createElement('div');
  contWrap.className = 'c-wallet-send__actions c-money-cta';   // the bar at the foot that all money pages share (base.css)
  contWrap.hidden = true;
  contWrap.append(pad, cont);
  el.append(contWrap);

  function showStep(n) {
    state.step = n;
    el.dataset.step = String(n);
    recSec.hidden = n !== 1;
    amtSec.hidden = n !== 2;
    contWrap.hidden = n !== 2;
    if (n === 2) showNote();
    // The keys of a real keyboard count only in step 2 and with no sheet over it.
    if (n === 2) pad._keysOn(() => state.step === 2 && !(state.review && state.review.isOpen()), { primary: () => cont });   // Enter = Review when it is on
    else pad._keysOff();
  }

  /* Whole units, no rounding: what stands here is what is sent. Shorter numbers are for lists. */
  const amountU = () => toUnits(state.amount || '0');
  // With onQuote the fee must belong to the pair on screen. A fixed fee, as in a demo, has no pair.
  const quoteFlow = !!onQuote;
  function valid() {
    if (!state.recipient || !state.amount || addrErr) return false;
    if (feeU === null) return false;                       // no fee, no review
    if (balU === null) return false;                       // no balance, no review
    if (quoteFlow && quotedKey !== currentKey()) return false;   // the fee must be the one for THIS pair
    const a = amountU();
    return a > 0n && a + feeU <= balU;
  }
  /* The fiat line: only with a price from C# and only for an amount above 0. It is for reading, never a field. */
  const priceU = (() => {
    const t = String(fiatPrice == null ? '' : fiatPrice).trim();
    if (!/^\d+(\.\d+)?$/.test(t)) return null;
    const u = toUnits(t);
    return u > 0n ? u : null;
  })();
  function renderFiat(a) {
    if (priceU === null || a <= 0n) { fiat.hidden = true; fiat.textContent = ''; return; }
    const line = fiatLine(fromUnits((a * priceU) / 100000000n), '', fromUnits(a));
    fiat.hidden = !line;
    fiat.textContent = line ? (strings.fiatApprox || '≈ {f}').split('{f}').join(line) : '';
  }
  /* Too much, in two stages: 1 = the amount alone is more than the balance, known at once; 2 = the amount and the
   * fee, known with the answer of C#. */
  function showOver(stage) {
    const on = !!stage;
    pad._error(on);
    amtRow.hidden = on;                                     // the red line stands in the place of Available and Max
    if (!on) { overRow.hidden = true; insuff.textContent = ''; return; }
    overRow.hidden = false;                                 // show it before the text goes in: then the alert is read
    insuff.hidden = false;
    insuff.textContent = stage === 1
      ? (strings.sendOverBalance || 'More than your {b} IXI').split('{b}').join(groupAmountDisplay(fromUnits(balU)))
      : (strings.insufficient || 'Not enough IXI to cover this amount plus the network fee.');
  }
  function sync() {
    const a = amountU();
    renderFiat(a);
    const fresh = feeU !== null && (!quoteFlow || quotedKey === currentKey());
    const maxOff = !state.recipient || (maxSendU === null && !fresh);
    const maxDead = maxSendU === null && balU === null;   // without a balance and without a most, Max would do nothing
    maxBtn.disabled = maxOff || maxDead;
    useMax.disabled = maxOff || maxDead;
    if (addrErr) {
      // C# refused the address: say so.
      feeLine.textContent = '';
      pad._error(false);
      amtRow.hidden = false;
      useMax.hidden = true;
      overRow.hidden = false;
      insuff.hidden = false;
      insuff.textContent = strings.badAddress || 'That doesn’t look like an Ixian address.';
      cont.disabled = true;
      return;
    }
    useMax.hidden = false;
    const over1 = balU !== null && a > 0n && a > balU;       // needs no fee
    if (!fresh) {
      // No answer yet: say that, show no number, and above all not the one of another pair.
      feeLine.textContent = (a > 0n && state.recipient)
        ? (strings.feePending || 'Calculating network fee…')
        : (strings.feeNeedsAmount || 'The network fee shows once you enter an amount.');
      showOver(over1 ? 1 : 0);
      cont.disabled = true;
      requestQuote();
      return;
    }
    const total = a > 0n ? a + feeU : feeU;
    // The numbers have the same form as in the line above.
    feeLine.textContent = (strings.feeAndTotal || 'Network fee {f} IXI · Total {t} IXI')
      .split('{f}').join(groupAmountDisplay(fromUnits(feeU))).split('{t}').join(groupAmountDisplay(fromUnits(total)));
    showOver(over1 ? 1 : (balU !== null && a > 0n && a + feeU > balU) ? 2 : 0);
    cont.disabled = !valid();
  }
  sync();

  // The answer of C#. `address` and `amount` come back with it: the fee counts only when both are the ones on screen.
  // An answer without them counts for now.
  // A value that is no plain number is dropped (strictUnits), never thrown: a throw here would leave the page waiting
  // for good.
  el._applySendQuote = ({ fee: qFee, balance: qBal, max: qMax, address: qAddr, amount: qAmt, error: qErr } = {}) => {
    const b = strictUnits(qBal);
    if (b !== null) { balU = b; renderAvail(); }
    const oldMax = b !== null && maxSendU !== null && b !== maxForU;   // another balance: what was "everything" is another number now
    if (oldMax) maxSendU = null;
    const echoed = qAddr !== undefined;
    const matchesRecipient = !echoed || (state.recipient && String(state.recipient.address) === String(qAddr));
    if (qErr === 'address' && matchesRecipient) { addrErr = true; sync(); return; }
    const mx = strictUnits(qMax);
    if (mx !== null && matchesRecipient) { maxSendU = mx; maxForU = balU; }
    else if (oldMax && onQuote && state.recipient) onQuote(state.recipient.address, '0');
    const f = strictUnits(qFee);
    if (f !== null) {
      const key = echoed ? String(qAddr) + ':' + (qAmt == null ? '' : String(qAmt)) : currentKey();
      if (!echoed || key === currentKey()) { feeU = f; quotedKey = key; }
    }
    sync();
  };

  /* ——— the review ——— */
  /* The step of the host before the review. go() tests everything again, because the amount can have changed. */
  function openSendReview() {
    if (!valid() || state.sending) return;
    if (state.review && state.review.isOpen()) return;
    if (typeof onBeforeReview === 'function' && !state.beforeReview) {
      state.beforeReview = true;
      let went = false;
      try {
        onBeforeReview(
          () => { if (went) return; went = true; state.beforeReview = false; if (el.isConnected) openSendReviewNow(); },   // go, if the page is still there
          () => { if (went) return; went = true; state.beforeReview = false; }                         // stop: back to the amount
        );
      } catch (e) { state.beforeReview = false; openSendReviewNow(); }
      return;
    }
    if (state.beforeReview) return;                      // that step is on screen
    openSendReviewNow();
  }
  function openSendReviewNow() {
    if (!valid() || state.sending) return;               // one payment at a time for each view
    // One open review. A double tap would open two, and the second could send again. A sheet that is just sliding out
    // does not count as open.
    if (state.review && state.review.isOpen()) return;
    if (state.review) state.review = null;
    const r = state.recipient;
    const feeAtOpen = feeU;                              // the sheet and what is sent have the same fee
    state.review = openPaymentReview({
      recipient: r, amount: canonAmount(), fee: fromUnits(feeAtOpen), host, strings,   // the review takes the plain form only
      onConfirm: (payload, ctrl) => {
        // one payment at a time
        state.sending = true;
        const attempt = ++state.attempt;                 // an answer to an older try is dropped
        const done = () => { if (attempt !== state.attempt) return; state.sending = false; ctrl.done(); };
        const fail = (msg) => { if (attempt !== state.attempt) return; state.sending = false; ctrl.fail(msg); };
        // A throw of the host is a failure, else no review could open again.
        try { if (onSend) onSend(payload, { done, fail }); else done(); }
        catch (err) { fail(null); }
      },
      onDone: (payload) => { state.review = null; if (onDone) onDone(payload); },
      onCancel: () => { state.review = null; },
    });
    if (!state.review) return;
  }
  // A page that goes must not leave its sheet behind.
  el._closeReview = () => { if (state.review) { state.review.close(true); state.review = null; } };

  function renderContacts(q) {
    const needle = (q || '').trim().toLocaleLowerCase();
    rows.textContent = '';
    const nameOf = (c) => realNick(c.name, c.address);      // found and sorted by the name that the row shows
    const list = contacts.filter((c) => !needle
      || nameOf(c).toLocaleLowerCase().includes(needle)
      || (c.address || '').toLocaleLowerCase().includes(needle))
      .sort((a, b) => (nameOf(a) || a.address || '').localeCompare(nameOf(b) || b.address || ''));
    // All contacts, A to Z; the search makes the list shorter.
    for (const c of list) {
      // The row is the shared one (contact-row.js); the class is only a name for other code.
      rows.append(createContactRow({
        contact: c, strings, className: 'c-wallet-send__contact',
        onClick: () => pick({ ...c, contact: true }),
      }));
    }
    if (!list.length && needle) {
      const none = document.createElement('p');
      none.className = 'c-wallet-send__none';
      none.setAttribute('role', 'note');
      none.textContent = (strings.noContactMatch || 'No contact matches “{q}”. You can paste their address instead.').split('{q}').join(q);
      rows.append(none);
    }
  }

  renderContacts('');
  showStep(1);
  if (lockedRecipient) pick({ ...lockedRecipient, contact: !!lockedRecipient.name });   // from a chat: straight to step 2
  return el;
}

/** The review: who, how much, the fee, the total, Confirm and Cancel. For Send the fee is known; for a request in a
 * chat it is null and C# is asked here (onQuote), and Confirm waits.
 * Returns { sheet, setQuote(quote), close(), isSending(), isOpen() }, or null for an amount that is no number above
 * 0. onConfirm(payload, ctrl): see the head of this file. onDone(payload) after success; onCancel() when it closes
 * without a payment. An answer for another pair is dropped. */
export function openPaymentReview({
  recipient = {}, amount = '', fee = null, balance = null, host, strings = getStrings(),
  onQuote, onConfirm, onDone, onCancel, title, quoteTimeoutMs = 15000,
} = {}) {
  const r = recipient || {};
  // The amount is tested, not trusted: a text that is no number must not throw before the sheet is there, or the caller
  // would wait for good. C# sends plain numbers; anything else is no fee.
  const aU = strictUnits(amount);
  if (aU === null || aU <= 0n) return null;              // no sheet for 0 or no number
  let feeU = (fee === null || fee === undefined || fee === '') ? null : strictUnits(fee);
  let balU = (balance === null || balance === undefined || balance === '') ? null : strictUnits(balance);
  let sending = false;
  let attempt = 0;
  let sent = false;                                      // the end: done() has run
  let failedAttempt = 0;                                 // the try that has failed
  let quoteWait = 0;
  let quoteDead = false;                                 // no answer, or an empty one
  const content = document.createElement('div');
  content.className = 'c-sendreview';

  const who = document.createElement('div');
  who.className = 'c-sendreview__who';
  if (r.contact || r.name) who.append(createAvatar({ name: r.name, address: r.address, src: r.avatar || null, size: 48 }));
  const wt = document.createElement('div');
  wt.className = 'c-sendreview__whotext';
  const wn = document.createElement('div');
  wn.className = 'c-sendreview__name';
  wn.textContent = realNick(r.name, r.address) || strings.address || 'Address';
  const wa = document.createElement('div');
  wa.className = 'c-sendreview__addr';
  wa.textContent = r.address || '';
  wt.append(wn, wa);
  who.append(wt);
  content.append(who);

  const rowsBox = document.createElement('div');
  rowsBox.className = 'c-sendreview__rows';
  const row = (label) => {
    const rr = document.createElement('div');
    rr.className = 'c-sendreview__row';
    const l = document.createElement('span'); l.className = 'c-sendreview__rowlabel'; l.textContent = label;
    const v = document.createElement('span'); v.className = 'c-sendreview__rowvalue';
    rr.append(l, v);
    rowsBox.append(rr);
    return v;
  };
  // Every digit, with separators: a zero too many is seen only here, and what the user approves is what is sent.
  const amountVal = row(strings.amount || 'Amount');
  const feeVal = row(strings.fee || 'Fee');
  const totalVal = row(strings.total || 'Total');
  amountVal.textContent = groupAmountDisplay(fromUnits(aU)) + ' IXI';
  content.append(rowsBox);

  const sheetErr = document.createElement('p');
  sheetErr.className = 'c-wallet-send__error';
  sheetErr.setAttribute('role', 'alert');
  sheetErr.hidden = true;
  content.append(sheetErr);
  const showErr = (msg) => { sheetErr.hidden = false; sheetErr.textContent = msg; };   // show it before the text goes in: then the alert is read
  const clearErr = () => { sheetErr.hidden = true; sheetErr.textContent = ''; };

  const actions = document.createElement('div');
  actions.className = 'c-sendreview__actions';
  let sheet = null;
  const cancel = createButton({ label: strings.cancel || 'Cancel', type: 'text', size: 44,
    onClick: () => { if (!sending) closeSheet(sheet); } });
  const confirm = createButton({ label: strings.confirmSend || 'Confirm & send', type: 'fill', size: 44,
    icon: icon('arrow-up-right', { size: 18 }),
    onClick: (e) => {
      if (e.currentTarget.dataset.acted !== undefined || sending || sent || feeU === null) return;   // one tap, and never without a fee
      e.currentTarget.dataset.acted = '';
      sending = true;
      const my = ++attempt;                              // an answer to an older try is dropped
      // Money is on its way: nothing closes the sheet, no Esc, no tap outside, no Cancel. fail() opens these ways
      // again.
      cancel.disabled = true;
      setOverlayOpts(sheet, { host, lightDismiss: false, escDismiss: false });
      clearErr();
      setLoading(confirm, true);
      const payload = { recipients: [{ address: r.address, name: r.name }], amount: fromUnits(aU), fee: fromUnits(feeU) };
      const done = () => {
        if (my !== attempt || sent || failedAttempt === my) return;   // old, or over already
        sending = false;
        sent = true;                                     // the end: a second done() does nothing
        setLoading(confirm, false);
        setSuccess(confirm, { label: strings.sent || 'Sent' });
        setTimeout(() => { closeSheet(sheet); if (onDone) onDone(payload); }, 900);
      };
      const fail = (msg) => {
        if (my !== attempt || sent || failedAttempt === my) return;
        failedAttempt = my;                              // this try is over, a late done() cannot bring it back
        sending = false;
        setLoading(confirm, false);
        delete confirm.dataset.acted;                    // the user can try again
        cancel.disabled = false;
        setOverlayOpts(sheet, { host, lightDismiss: false, escDismiss: true });
        if (msg === '') {                                // he cancelled the native confirm: say nothing
          clearErr();
          return;
        }
        showErr(msg || strings.sendFailed || 'The payment could not be sent. Please try again.');
      };
      // A throw of the host is a failure: else the sheet would stay with every way out closed.
      try { if (onConfirm) onConfirm(payload, { done, fail }); else done(); }
      catch (err) { fail(null); }
    } });
  actions.append(cancel, confirm);                                 // two short words side by side
  content.append(actions);

  /* The fee, the total and whether Confirm is on. Without a fee: a line that says so, and Confirm off. When the
   * balance does not cover both, an error says it, and it goes when a later answer is better. Nothing changes here
   * while a payment is on its way. */
  let overShown = false;
  function render() {
    if (sending || sent) return;
    if (quoteDead) {
      feeVal.textContent = '—';
      totalVal.textContent = '—';
      confirm.disabled = true;
      return;
    }
    if (feeU === null) {
      feeVal.textContent = strings.feePending || 'Calculating network fee…';
      totalVal.textContent = '—';
      confirm.disabled = true;
      return;
    }
    feeVal.textContent = groupAmountDisplay(fromUnits(feeU)) + ' IXI';
    totalVal.textContent = groupAmountDisplay(fromUnits(aU + feeU)) + ' IXI';
    const over = balU !== null && aU + feeU > balU;
    if (over) { showErr(strings.insufficient || 'Not enough IXI to cover this amount plus the network fee.'); overShown = true; }
    else if (overShown) { clearErr(); overShown = false; }
    confirm.disabled = over;
  }
  render();

  // A tap outside never closes a payment. Esc does, until it is on its way.
  sheet = createSheet({ content, host, strings, lightDismiss: false,
    title: title || strings.reviewTitle || 'Review payment',
    onDismiss: () => { if (quoteWait) { clearTimeout(quoteWait); quoteWait = 0; } if (!sent && onCancel) onCancel(); } });
  openSheet(sheet);
  // No answer, or an empty one (C# has no estimate): the sheet says that it cannot be worked out, and does not wait for
  // ever.
  const quoteFailed = () => {
    if (sending || sent || feeU !== null) return;
    quoteDead = true;
    showErr(strings.feeUnavailable || 'The network fee could not be estimated. Close this and try again.');
    render();
  };
  if (feeU === null && onQuote) {
    onQuote(r.address, fromUnits(aU));
    quoteWait = setTimeout(() => { quoteWait = 0; quoteFailed(); }, quoteTimeoutMs);
  }

  const ctrl = {
    sheet,
    setQuote({ fee: qFee, balance: qBal, error: qErr, address: qAddr, amount: qAmt } = {}) {
      // only for THIS pair
      if (qAddr !== undefined && String(qAddr) !== String(r.address || '')) return;   // letter by letter
      if (qAmt !== undefined && qAmt !== null && String(qAmt) !== '') {
        const echoedU = strictUnits(qAmt);                 // no number never throws
        if (echoedU === null || echoedU !== aU) return;
      }
      if (sending || sent) return;                       // nothing changes while a payment is on its way
      if (quoteWait) { clearTimeout(quoteWait); quoteWait = 0; }
      if (qBal !== null && qBal !== undefined && qBal !== '') { const b = strictUnits(qBal); if (b !== null) balU = b; }
      if (qErr === 'address') {
        quoteDead = true;
        showErr(strings.badAddress || 'That doesn\u2019t look like an Ixian address.');
        render();                                        // the fee row stops saying "Calculating…"
        return;
      }
      const f = (qFee !== null && qFee !== undefined && qFee !== '') ? strictUnits(qFee) : null;
      if (f !== null) { feeU = f; if (quoteDead) { quoteDead = false; clearErr(); } }   // takes away only an error about the fee
      else if (feeU === null) { quoteFailed(); return; } // an empty answer for this pair = no estimate
      render();
    },
    close(force) { if (!sending || force) closeSheet(sheet); },
    isSending() { return sending; },
    // Open = on the stack of overlays: a sheet that slides out is still in the DOM.
    isOpen() { return isOverlayOpen(sheet); },
  };
  return ctrl;
}

/** The result of a scan (ixian:sendScan): `address`, `address:ixi` or `address:send:amount`. */
export function setSendAddress(el, scanned) {
  if (!el) return el;
  if (el._locked) return el;                               // a fixed person is never changed
  const raw = String(scanned || '');
  const parts = raw.split(':');
  const address = parts[0] || '';
  // A scan takes the place of a person who is picked. Back to step 1 first, so that the field can be seen.
  if (typeof el._toStep1 === 'function') el._toStep1();
  const input = el.querySelector('.c-wallet-send__addrinput');
  const field = el.querySelector('.c-wallet-send__addrfield');
  if (field) field.hidden = false;
  const addrRow = el.querySelector('.c-wallet-send__addrrow');
  if (addrRow) addrRow.setAttribute('aria-expanded', 'true');
  if (input) { input.value = address; input.focus(); }
  // The amount out of the code goes to the keypad. With el._strictSeed everything after `send:` is the amount, taken
  // whole or not at all. Without it sanitizeAmount reads it, in the same way in every language: with a '.' each ','
  // goes out; with only ',' the first one is the decimal sign.
  if (el._strictSeed) { if (parts[1] === 'send' && typeof el._seedForeign === 'function') el._seedForeign(parts.slice(2).join(':')); }
  else if (parts[1] === 'send' && parts[2] && typeof el._setAmount === 'function') el._setAmount(parts[2]);
  return el;
}

/** The same for an address that belongs to a contact: the page finds it in its contacts and calls this, so that name
 * and photo show. `scanned` can have an amount behind the address. False when el is no Send page. */
export function setSendRecipient(el, contact, scanned) {
  if (!el || typeof el._pick !== 'function' || !contact || !contact.address) return false;
  if (el._locked) return false;                            // a fixed person is never changed
  if (typeof el._toStep1 === 'function') el._toStep1();    // a scan takes the place of the one who is picked
  const field = el.querySelector('.c-wallet-send__addrfield');
  if (field) field.hidden = true;
  const addrRow = el.querySelector('.c-wallet-send__addrrow');
  if (addrRow) addrRow.setAttribute('aria-expanded', 'false');
  const parts = String(scanned || '').split(':');
  // everything after `send:` is the amount, taken whole or not at all
  if (el._strictSeed) { if (parts[1] === 'send' && typeof el._seedForeign === 'function') el._seedForeign(parts.slice(2).join(':')); }
  else if (parts[1] === 'send' && parts[2] && typeof el._setAmount === 'function') el._setAmount(parts[2]);
  el._pick({ ...contact, contact: true });
  return true;
}

/** The answer of C# about fee and balance, as plain decimals. What is missing stays as it is. */
export function setSendQuote(el, quote) {
  if (el && typeof el._applySendQuote === 'function') el._applySendQuote(quote || {});
  return el;
}

/** An error on the page, set by the host. */
export function setSendError(el, msg) {
  // It shows in the step that is on screen: under the address field, or under the amount.
  const picker = el && el.querySelector('.c-wallet-send__picker');
  const step1 = picker && !picker.closest('[hidden]');
  const err = el && (step1 ? el.querySelector('.c-wallet-send__addrfield .c-wallet-send__error') : el.querySelector('.c-wallet-send__section--amount .c-wallet-send__error'))
    || (el && el.querySelector('.c-wallet-send__error'));
  if (!err) return el;
  if (!step1) { const row = err.closest('.c-wallet-send__over'); if (row) row.hidden = !msg; }
  err.hidden = !msg;                                     // show it before the text goes in: then the alert is read
  err.textContent = msg || '';
  return el;
}
