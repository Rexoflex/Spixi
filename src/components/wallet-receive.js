/** Ask for IXI, in two steps like Send. Step 1: "Show my address" and the contacts to ask, several at once. Step 2:
 * the amount on the keypad, and one button that sends. There is no fee and no test of the balance: a request is a
 * message. The address itself stands in the sheet openAddressSheet, further down.
 * onSendRequest({ contact, amount }) runs ONE TIME FOR EACH contact (ixian:sendrequest:<address>:<amount>), with the
 * plain amount; false or a throw means that this one did not go. Those stay ticked, and the button tries them again.
 * Only when all went out comes onRequestsSent({ amount, contacts, text }), and the page closes this view.
 * view._stepBack(): Back from step 2 to step 1. setRequestAmount(el, amount) sets the amount from outside. */
import { getStrings } from './strings-runtime.js';
import { createButton } from './button.js';
import { createSearchField } from './search-field.js';
import { createQrSvg } from './qr.js';
import { closeSheet } from './sheet.js';
import { openSoftSheet, createSheetStatus, sheetPart } from './soft-sheet.js';   // the look of the address sheet
import { canonicalAmount, groupAmountDisplay, toUnits, fromUnits, fiatLine } from './money.js';
import { icon } from './icons.js';
import { copyText } from './clipboard.js';
import { createAvatar, realNick } from './avatar.js';
import { createContactRow, setContactRowChecked, createGlyphRow, contactDisplayName } from './contact-row.js';   // the shared row of a contact
import { createAmountPad, createAmountDisplay } from './amount-pad.js';   // the keypad of Send

/** '', '0' and '0.' cannot be asked for */
function requestable(amount) {
  return !!amount && /[1-9]/.test(amount);
}

export function createWalletReceive({
  address = '', contacts = [], strings = getStrings(), host,
  fiatPrice = null,          // the price from C#, as a plain decimal; without it no fiat line
  onShare, onSendRequest, onRequestsSent,
} = {}) {
  const el = document.createElement('div');
  el.className = 'c-wallet-receive';
  /* what was used last in this view: it decides where the focus goes in toStep1 */
  let modality = null;
  el.addEventListener('pointerdown', (e) => { modality = e.pointerType || 'mouse'; }, true);
  el.addEventListener('keydown', () => { modality = 'keyboard'; }, true);
  /* selected = the addresses that are ticked; sending = one run at a time; step 1 = who, 2 = how much */
  const state = { amount: '', contactQuery: '', selected: new Set(), sending: false, step: 1, done: false };

  /* Without an address there is no code: one that looks right and holds nothing would be worse. */
  if (!String(address).trim()) {
    const none = document.createElement('p');
    none.className = 'c-wallet-receive__none';
    none.setAttribute('role', 'note');
    none.textContent = strings.noOwnAddress || 'Your address isn’t available yet.';
    el.append(none);
    return el;
  }

  /* For a screen reader: the result of a request, not each key. */
  const live = document.createElement('p');
  live.className = 'c-wallet-receive__live';
  live.setAttribute('aria-live', 'polite');
  el.append(live);

  /* ——— step 1 ——— */
  const step1 = document.createElement('section');
  step1.className = 'c-wallet-receive__step c-wallet-receive__step--who';
  /* Opens the sheet with the address. Its code holds no amount. */
  const addrCard = document.createElement('div');
  addrCard.className = 'c-wallet-receive__addrcard';
  const addrBtn = createGlyphRow({
    glyph: 'qrcode', label: strings.showMyAddress || 'Show my address',
    className: 'c-wallet-receive__addrbtn',
    onClick: () => openAddressSheet({ address, strings, host, onShare }),
  });
  const addrSub = document.createElement('span');
  addrSub.className = 'c-contact-row__sub';
  addrSub.textContent = strings.addressAnyAmount || 'QR for any amount';
  const addrCol = addrBtn.querySelector('.c-contact-row__col');
  if (addrCol) addrCol.append(addrSub);
  addrCard.append(addrBtn);
  step1.append(addrCard);
  el.append(step1);

  /* The contacts to ask. Without onSendRequest they are not there at all: a button that does nothing would claim
   * that a request went out. */
  let rows = null;
  let hint = null;
  let result = null;
  let cta = null;
  let ctaLabel = null;
  let next = null;
  let nextLabel = null;
  let step2 = null;
  let chip = null;
  let pad = null;
  let display = null;
  let fiat = null;
  let ctaWrap = null;
  if (onSendRequest) {
    const askBox = document.createElement('div');
    askBox.className = 'c-wallet-receive__ask';
    // The list is never off: a tick sends nothing. The line above it says what is missing.
    const askLabel = document.createElement('h2');
    askLabel.className = 'c-wallet-receive__asklabel';
    askLabel.textContent = strings.requestFromWho || 'Who to request from';
    askLabel.tabIndex = -1;                                // takes the focus after a tap, so that no keyboard opens
    hint = document.createElement('p');
    hint.className = 'c-wallet-receive__hint';
    // The line changes between the rule and the count, which is all that a screen reader hears of a tick.
    hint.setAttribute('role', 'status');
    askBox.append(askLabel, hint);
    const search = createSearchField({
      placeholder: strings.searchContacts || 'Search contacts',
      onInput: (v) => renderContacts(v),
      /* No onSubmit: Enter in a search must not send a request to whoever stands first. */
      strings,
    });
    askBox.append(search);
    rows = document.createElement('div');
    rows.className = 'c-wallet-receive__contacts';
    /* a group of checkboxes */
    rows.setAttribute('role', 'group');
    rows.setAttribute('aria-label', strings.requestFromWho || 'Who to request from');
    askBox.append(rows);
    step1.append(askBox);

    /* ——— step 2 ——— */
    step2 = document.createElement('section');
    step2.className = 'c-wallet-receive__step c-wallet-receive__step--amount';
    step2.hidden = true;
    chip = document.createElement('button');
    chip.type = 'button';
    chip.className = 'c-wallet-receive__chip';
    chip.addEventListener('click', () => toStep1());
    step2.append(chip);
    const amtBox = document.createElement('div');
    amtBox.className = 'c-wallet-receive__amountbox';
    display = createAmountDisplay({ className: 'c-wallet-receive__amount', strings });
    display.setAttribute('aria-label', strings.requestAmount || 'Request an amount');
    fiat = document.createElement('p');
    fiat.className = 'c-wallet-receive__fiat';
    fiat.hidden = true;
    amtBox.append(display, fiat);
    step2.append(amtBox);
    const note = document.createElement('p');
    note.className = 'c-wallet-receive__note';
    note.textContent = strings.requestIsMessage || 'A request is a message. Nothing moves until they pay.';
    step2.append(note);
    el.append(step2);

    /* The result, to be seen: all went, or some did not. Hidden for a screen reader, which hears it from the region
     * above. */
    result = document.createElement('p');
    result.className = 'c-wallet-receive__result';
    result.setAttribute('aria-hidden', 'true');
    result.hidden = true;
    el.append(result);

    /* the one button of step 1, off until someone is ticked */
    next = createButton({
      label: strings.requestContinue || 'Continue ({n})',
      type: 'fill', size: 56, width: 'full', disabled: true,
      onClick: () => { if (selectedContacts().length) toStep2(); },
    });
    next.classList.add('c-wallet-receive__next');
    nextLabel = next.querySelector('.c-button__label');
    /* The button says how much and to how many; its label has the whole sentence. */
    cta = createButton({
      label: strings.sendRequest || 'Send request',
      type: 'fill', size: 56, width: 'full',
      disabled: true,
      onClick: () => sendRequests(),
    });
    cta.classList.add('c-wallet-receive__cta');
    ctaLabel = cta.querySelector('.c-button__label');
    pad = createAmountPad({
      display, strings, decimals: 8,
      onChange: (raw) => {
        state.amount = raw;
        // another amount: the old result goes, the ticks stay
        if (result && !result.hidden) showResult('', 'ok');
        sync();
      },
    });
    /* the bar at the foot, as in Send */
    ctaWrap = document.createElement('div');
    ctaWrap.className = 'c-money-cta c-wallet-receive__bar';
    ctaWrap.append(next, pad, cta);
    el.append(ctaWrap);
  }

  function selectedContacts() {
    // From ALL contacts, not from the rows on screen: a search must not lose what was ticked before it.
    return contacts.filter((c) => c && c.address && state.selected.has(c.address));
  }

  function showStep(n) {
    state.step = n;
    el.dataset.step = String(n);
    if (!step2) return;
    step1.hidden = n !== 1;
    step2.hidden = n !== 2;
    next.hidden = n !== 1;
    pad.hidden = n !== 2;
    cta.hidden = n !== 2;
    if (n === 2) pad._keysOn(() => state.step === 2, { primary: () => cta });   // Enter = send, when it is on
    else pad._keysOff();
  }
  function renderChip() {
    if (!chip) return;
    const picks = selectedContacts();
    chip.textContent = '';
    const lbl = document.createElement('span');
    lbl.className = 'c-wallet-receive__chiplabel';
    lbl.textContent = strings.moneyFrom || 'From';
    const stack = document.createElement('span');
    stack.className = 'c-wallet-receive__stack';
    for (const c of picks.slice(0, 3)) stack.append(createAvatar({ name: c.name || '', address: c.address, src: c.avatar || null, size: 24 }));
    const names = document.createElement('span');
    names.className = 'c-wallet-receive__chipnames';
    names.textContent = picks.map((c) => contactDisplayName(c)).join(', ');
    const chev = document.createElement('span');
    chev.className = 'c-wallet-receive__chipchev';
    chev.append(icon('chevron-down', { size: 16 }));
    chip.append(lbl, stack, names, chev);
    chip.setAttribute('aria-label', (strings.moneyFrom || 'From') + ': ' + names.textContent);
  }
  function toStep2() {
    renderChip();
    showStep(2);
    syncCta();
    try { display.focus(); } catch (e) { /* jsdom */ }
  }
  function toStep1() {
    if (state.step !== 2 || state.sending) return false;
    showStep(1);
    syncCta();
    // The search takes the focus only from a keyboard or on a desktop: on a phone the keyboard would open. Else the
    // heading takes it.
    const si = step1.querySelector('.c-wallet-receive__ask input');
    const kb = modality === 'keyboard' || document.documentElement.hasAttribute('data-desktop');
    if (si && kb) si.focus();
    else { const hd = step1.querySelector('.c-wallet-receive__asklabel'); if (hd) { try { hd.focus(); } catch (e) { /* jsdom */ } } }
    return true;
  }
  /* Back of the host: step 2 → step 1. After all went out the view closes, so Back is for the host. */
  el._stepBack = () => (state.done ? false : toStep1());

  function syncCta() {
    const n = state.selected.size;
    const amount = requestable(state.amount) ? canonicalAmount(state.amount) : '';
    const ready = !!amount && n > 0;
    if (hint) {
      // The line stays and only changes its words: without it the list would jump.
      hint.textContent = n ? (strings.selectedCount || '{n} selected').split('{n}').join(String(n))
        : (strings.requestPickContacts || 'Pick at least one contact.');
    }
    if (next) {
      next.disabled = n === 0;
      if (nextLabel) nextLabel.textContent = (strings.requestContinue || 'Continue ({n})').split('{n}').join(String(n));
    }
    if (!cta) return;
    cta.disabled = !ready || state.sending;
    if (ctaLabel) {
      ctaLabel.textContent = ready
        ? (strings.requestCta || 'Request {a} IXI ({n})')
          .split('{a}').join(groupAmountDisplay(amount)).split('{n}').join(String(n))
        : (strings.sendRequest || 'Send request');
    }
    cta.setAttribute('aria-label', ready
      ? (strings.requestCtaLabel || 'Request {a} IXI from {n} selected')
        .split('{a}').join(groupAmountDisplay(amount)).split('{n}').join(String(n))
      : (strings.sendRequest || 'Send request'));
  }

  /** The result on screen and for a screen reader; tone 'ok' | 'error'. */
  function showResult(text, tone) {
    live.textContent = text || '';
    if (!result) return;
    result.textContent = text || '';
    result.dataset.tone = tone || 'ok';
    result.hidden = !text;
  }

  /* The one way to send. It sends one after the other and does not leave the page when one failed. `state.sending`
   * keeps a double tap out. */
  function sendRequests() {
    if (state.sending) return;                             // one run at a time
    // Tested here too: a click made by code must not ask for nothing, or nobody.
    if (!requestable(state.amount)) return;
    const targets = selectedContacts();
    if (!targets.length) return;
    const amount = canonicalAmount(state.amount);
    state.sending = true;
    syncCta();
    showResult('', 'ok');
    const failed = [];
    for (const c of targets) {
      let sent = true;
      // One that fails does not stop the others.
      try { sent = onSendRequest({ contact: c, amount }) !== false; }
      catch (e) { sent = false; }
      if (sent) state.selected.delete(c.address); else failed.push(c);
    }
    state.sending = false;
    const sentCount = targets.length - failed.length;
    renderContacts(state.contactQuery);                    // those that went lose their tick
    if (failed.length) {
      // Stay here: the ones that failed are still ticked, and the button tries exactly them again.
      renderChip();
      showResult(sentCount
        ? (strings.requestSentPartly || 'Sent to {n}. The rest are still selected. Try again.')
          .split('{n}').join(String(sentCount))
        : (strings.requestFailed || 'Couldn’t send the request. Check the address and try again.'),
        'error');
      syncCta();
      return;
    }
    const text = sentCount === 1
      ? (strings.requestSentTo || 'Request for {a} IXI sent to {name}')
        .split('{a}').join(groupAmountDisplay(amount)).split('{name}').join(contactDisplayName(targets[0]))
      : (strings.requestSentToMany || 'Request for {a} IXI sent to {n} contacts')
        .split('{a}').join(groupAmountDisplay(amount)).split('{n}').join(String(sentCount));
    // All went out: the amount goes too, so that nothing can be sent twice.
    if (pad) pad._set('', { silent: true });
    state.amount = '';
    if (onRequestsSent) {
      // the page shows a message and closes this view, so Back is for the host now
      state.done = true;
      sync();
      showResult(text, 'ok');
      onRequestsSent({ amount, contacts: targets, text });
      return;
    }
    // without that callback the line here is the answer, and step 1 starts anew
    showStep(1);
    sync();
    showResult(text, 'ok');
  }

  function renderContacts(q) {
    if (!rows) return;                                   // no onSendRequest, no contacts
    state.contactQuery = q || '';
    const needle = state.contactQuery.trim().toLocaleLowerCase();
    rows.textContent = '';
    const list = contacts.filter((c) => !needle
      || realNick(c.name, c.address).toLocaleLowerCase().includes(needle)
      || (c.address || '').toLocaleLowerCase().includes(needle));
    // Only 50 rows at once, for a very long list; a line below says to type more.
    const cap = 50;
    for (const c of list.slice(0, cap)) {
      /* The shared row as a checkbox. */
      const b = createContactRow({
        contact: c, strings, select: 'checkbox', checked: state.selected.has(c.address),
        className: 'c-wallet-receive__contact',
      });
      if (b.disabled) { rows.append(b); continue; }        // a row that is off cannot be ticked
      b.addEventListener('click', () => {
        // A tick sends nothing. It changes in place, so the row keeps the focus.
        const on = !state.selected.has(c.address);
        if (on) state.selected.add(c.address); else state.selected.delete(c.address);
        setContactRowChecked(b, on);
        if (result && !result.hidden) showResult('', 'ok');   // another tick: the old result goes
        syncCta();
      });
      rows.append(b);
    }
    if (list.length > cap) {
      const more = document.createElement('p');
      more.className = 'c-wallet-receive__none';
      more.setAttribute('role', 'note');
      more.textContent = (strings.moreContacts || '{n} more. Keep typing to narrow it down')
        .split('{n}').join(String(list.length - cap));
      rows.append(more);
    }
    if (!list.length && needle) {
      const none = document.createElement('p');
      none.className = 'c-wallet-receive__none';
      none.setAttribute('role', 'note');
      none.textContent = (strings.noContactMatchRequest || 'No one in this list matches “{q}”.').split('{q}').join(q);
      rows.append(none);
    }
    syncCta();                                             // the line above the list is right again
  }

  /* The fiat line, only with a price from C#. */
  const priceU = (() => {
    const t = String(fiatPrice == null ? '' : fiatPrice).trim();
    if (!/^\d+(\.\d+)?$/.test(t)) return null;
    const u = toUnits(t);
    return u > 0n ? u : null;
  })();
  function sync() {
    if (fiat) {
      const a = toUnits(canonicalAmount(state.amount) || '0');
      const line = (priceU !== null && a > 0n) ? fiatLine(fromUnits((a * priceU) / 100000000n), '', fromUnits(a)) : '';
      fiat.hidden = !line;
      fiat.textContent = line ? (strings.fiatApprox || '≈ {f}').split('{f}').join(line) : '';
    }
    syncCta();
  }
  el._setAmount = (v) => { if (pad) pad._set(v); };      // for setRequestAmount

  showStep(1);
  sync();
  renderContacts('');
  return el;
}

/* ————————————————————————— the address sheet ————————————————————————— */

let addrSheetLive = null;   // one at a time

/**
 * The one sheet with an Ixian address: photo and name, the QR code, the short address, one line, Copy and Share.
 *
 *   subject — 'self' (my address) or 'peer' (the address of a contact). A contact's sheet has no Share, because the app's
 *             share sends the user's own address, and no safety line, because that line is about the reader's own wallet.
 *   title   — in place of "Your Ixian address" / "Ixian address"
 *   name, avatar — whose address it is. Without a name the title is the headline.
 *   onShare({ address, amount, value }) — none on a computer; Copy then has the whole width
 * No address: no sheet, and never a code that nobody can use. The code holds no amount.
 */
export function openAddressSheet({ address = '', strings = getStrings(), host, onShare, subject = 'self', title = '', name = '', avatar = null } = {}) {
  const full = String(address);
  if (!full.trim()) return null;
  if (addrSheetLive && !addrSheetLive.isConnected) addrSheetLive = null;   // it went together with its page
  if (addrSheetLive) return addrSheetLive;

  const peer = subject === 'peer';
  const heading = title || (peer ? (strings.peerAddressTitle || 'Ixian address') : (strings.addressInfoTitle || 'Your Ixian address'));
  const who = String(name || '').trim();
  const qrValue = full + ':ixi';

  const content = sheetPart('div', 'c-addr');
  if (who || avatar) {
    const photo = createAvatar({ src: avatar, name: who, address: full, size: 72 });
    photo.classList.add('c-soft-sheet__photo');
    photo.setAttribute('aria-hidden', 'true');
    content.append(photo);
  }
  content.append(sheetPart('h2', 'c-soft-sheet__name', who || heading));
  if (who) content.append(sheetPart('p', 'c-soft-sheet__sub', heading));

  const code = sheetPart('div', 'c-addr__code');
  code.append(createQrSvg(qrValue, {
    label: peer
      ? (strings.peerQrLabel || 'QR code: this contact’s Ixian address')
      : (strings.qrReceiveLabel || 'QR code: your Ixian address'),
  }));
  content.append(code);

  /* The short form is a button that opens the whole address. The whole address is text, not a button, so that it can be
     selected; a tap on it, without a selection, folds it again. */
  const short = sheetPart('button', 'c-addr__short', full.length > 20 ? full.slice(0, 8) + ' … ' + full.slice(-8) : full);
  short.type = 'button';
  short.setAttribute('aria-label', full);
  const whole = sheetPart('p', 'c-addr__whole', full);
  whole.tabIndex = 0;
  const setWhole = (on) => {
    const had = document.activeElement === short;
    short.hidden = on;
    whole.hidden = !on;
    if (on && had) whole.focus({ preventScroll: true });   // the button that had the focus is gone
  };
  setWhole(false);
  short.addEventListener('click', () => setWhole(true));
  const fold = () => { setWhole(false); short.focus({ preventScroll: true }); };
  whole.addEventListener('click', () => { if (!String(window.getSelection && window.getSelection()).length) fold(); });
  whole.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); fold(); } });
  const lineText = peer
    ? (strings.addrLinePeer || 'Scan the code or copy the address to send IXI.')
    : (strings.addrLine || 'Let someone scan the code, or share your address. Then they can add you or send you IXI.');
  const line = sheetPart('p', 'c-addr__line', lineText);
  const status = createSheetStatus();
  content.append(short, whole, line, status);
  if (!peer) {
    const safe = sheetPart('p', 'c-addr__safe');
    safe.append(icon('shield-lock', { size: 18 }), sheetPart('span', '', strings.addrSafe || 'Safe to share. It can’t open your wallet.'));
    content.append(safe);
  }

  const copy = createButton({
    label: peer ? (strings.copyAddress || 'Copy address') : (strings.copy || 'Copy'),
    type: 'tonal', size: 56, width: 'full', icon: icon('copy', { size: 20 }),
  });
  const copyLabel = copy.querySelector('.c-button__label'), copyIdle = copyLabel.textContent;
  const showCopy = (glyph, text) => {
    const g = icon(glyph, { size: 20 });
    g.classList.add('c-button__icon');
    copy.querySelector('.c-button__icon').replaceWith(g);
    copyLabel.textContent = text;
  };
  let copyTimer = null;
  copy.addEventListener('click', () => copyText(full).then((copied) => {
    clearTimeout(copyTimer);
    if (!copied) {   // the whole address is on screen then, and the line says what to do
      showCopy('copy', copyIdle);
      setWhole(true);
      line.textContent = status.textContent = strings.copyFailed || 'Couldn’t copy. Select the address text instead';
      line.dataset.state = 'fail';
      if (line.scrollIntoView) line.scrollIntoView({ block: 'nearest' });   // on a small phone it stands under the buttons
      return;
    }
    line.textContent = lineText;
    delete line.dataset.state;
    showCopy('check', strings.txCopied || 'Copied');
    status.textContent = strings.txCopied || 'Copied';
    copyTimer = setTimeout(() => { showCopy('copy', copyIdle); status.textContent = ''; }, 1400);
  }));
  const actions = [copy];
  if (onShare && !peer) actions.push(createButton({
    label: strings.share || 'Share', type: 'fill', size: 56, width: 'full', icon: icon('share-3', { size: 20 }),
    onClick: () => onShare({ address, amount: null, value: qrValue }),
  }));

  addrSheetLive = openSoftSheet({ label: heading, content, actions, look: 'tall', host, strings, onDismiss: () => { addrSheetLive = null; } });
  return addrSheetLive;
}

/** The page that opened the address sheet closes it when it goes. Without one, nothing happens. */
export function closeAddressSheet() {
  const live = addrSheetLive;
  addrSheetLive = null;
  if (live && live.isConnected) { try { closeSheet(live); } catch (e) { /* it closes already */ } }
}

/** Sets the amount from outside. A Number is written out first: String(1e-7) is '1e-7', and the signs taken out would
 * make 17 of it. */
export function setRequestAmount(el, amount) {
  if (!el || typeof el._setAmount !== 'function') return el;
  const plain = typeof amount === 'number'
    ? amount.toFixed(8).replace(/\.?0+$/, '')              // 1e-7 → '0.0000001', 17 → '17'
    : String(amount == null ? '' : amount);
  // It goes to the keypad, which holds the plain form with a '.'.
  el._setAmount(plain);
  return el;
}
