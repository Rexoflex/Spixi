/** The lock screen, the same screen to confirm an action, and the screen that changes the password.
 * A password lives only in its field, as short as possible: it is cleared on success, on Back and when the page is
 * hidden. Nothing here writes to a log or to a storage. The page only sends what the user typed; C# checks it.
 * createLockScreen({ mode, biometrics, onUnlock, onBiometricRetry, onCancel, strings }); setLockMode(el, mode) with
 * 'unlock' | 'confirm' | 'locked'. onUnlock(password, ctrl): ctrl.done() or ctrl.fail(msg); without an answer the
 * button is free again after UNLOCK_RELEASE_MS.
 * createEncPassScreen({ onChangePassword(old, new, ctrl), onBack, strings, host }). */
import { getStrings } from './strings-runtime.js';
import { icon } from './icons.js';
import { createTopbar } from './topbar.js';
import { createButton, setLoading, setSuccess } from './button.js';
import { createModal, openModal } from './modal.js';
import { topOverlayEl } from './overlay.js';

const lockState = new WeakMap(); // el → { mode, inFlight, els, opts }

// C# splits the command for a new password at this text, so a password that holds it is refused here. lock-page.js
// builds the command with the same constant.
export const ENC_DELIM = '--1ec4ce59e0535704d4--';
export const ENC_MIN = 10;         // the shortest password that C# takes; launch-shell.js uses it too
const UNLOCK_RELEASE_MS = 1600;    // after this time without an answer the button is free again

function lockCtrl(onDone, onFail) {              // one answer only
  let used = false;
  return {
    done: (payload) => { if (used) return; used = true; onDone(payload); },
    fail: (msg) => { if (used) return; used = true; onFail(msg); },
  };
}

/** A password field with our own button to show it, because not every WebView has one. mask() hides it again. The
 * pages of the first start use it too. */
export function passwordField({ label, current = false, strings = getStrings() }) {
  const wrap = document.createElement('div');
  wrap.className = 'c-lock__field';
  const input = document.createElement('input');
  input.type = 'password';
  input.className = 'c-lock__input';
  // 'off' for the password of now: nobody shall offer to save it. 'new-password' for a new one: nobody shall fill in
  // the old one.
  input.autocomplete = current ? 'off' : 'new-password';
  input.spellcheck = false;
  input.placeholder = label;
  input.setAttribute('aria-label', label);

  const reveal = document.createElement('button');
  reveal.type = 'button';
  reveal.className = 'c-lock__reveal';
  reveal.setAttribute('aria-pressed', 'false');
  reveal.setAttribute('aria-label', strings.showPassword || 'Show password');
  reveal.append(icon('eye', { size: 20 }));
  const setGlyph = (shown) => {
    reveal.textContent = '';
    reveal.append(icon(shown ? 'eye-off' : 'eye', { size: 20 }));
  };
  reveal.addEventListener('click', () => {
    const show = input.type === 'password';
    input.type = show ? 'text' : 'password';
    reveal.setAttribute('aria-pressed', String(show));
    reveal.setAttribute('aria-label', show
      ? (strings.hidePassword || 'Hide password')
      : (strings.showPassword || 'Show password'));
    setGlyph(show);
    input.focus();
  });
  const mask = () => {
    if (input.type === 'password') return;
    input.type = 'password';
    reveal.setAttribute('aria-pressed', 'false');
    reveal.setAttribute('aria-label', strings.showPassword || 'Show password');
    setGlyph(false);
  };
  wrap.append(input, reveal);
  return { wrap, input, mask };
}

function lockSync(st) {
  const { title, copy, hatch, cancel } = st.els;
  const { strings } = st.opts;
  const confirm = st.mode === 'confirm';
  /* 'locked' is the lock of the whole app, when it comes back to the front. It has neither Cancel nor the way to
   * another wallet: the only way on is the password. */
  const appLock = st.mode === 'locked';
  st.els.root.dataset.mode = st.mode;
  // The whole APP is locked, not only the wallet; the password is the one of the wallet.
  title.textContent = confirm
    ? (strings.confirmTitle || 'Confirm it’s you')
    : (strings.lockTitle || 'Spixi is locked');
  copy.textContent = confirm
    ? (strings.confirmCopy || 'Enter your wallet password to continue.')
    : (strings.lockCopy || 'Enter your wallet password to unlock.');
  hatch.hidden = confirm || appLock;             // only on the lock screen
  cancel.hidden = !confirm;                      // only to confirm an action
}

export function createLockScreen({
  mode = 'unlock', biometrics = false, onUnlock, onBiometricRetry,
  onCancel, strings = getStrings(),
} = {}) {
  const el = document.createElement('section');
  el.className = 'c-lock';                       // no bar: there is no way back from here
  // Dark in both themes: the attribute sets the dark tokens for this part only.
  el.dataset.theme = 'dark';

  // The name of the app in the upper part, the field and the button below it, the other ways at the foot; the sizes are
  // in lock-shell.css.
  const brand = document.createElement('div');
  brand.className = 'c-lock__brand';

  const logo = document.createElement('span');
  logo.className = 'c-lock__logo';
  logo.setAttribute('aria-hidden', 'true');
  logo.append(icon('logo', { size: 56 }));
  brand.append(logo);

  const title = document.createElement('h1');
  title.className = 'c-lock__title';
  const copy = document.createElement('p');
  copy.className = 'c-lock__copy';
  brand.append(title, copy);

  const form = document.createElement('div');
  form.className = 'c-lock__form';

  const pwField = passwordField({ label: strings.walletPassword || 'Wallet password', current: true, strings });
  const input = pwField.input;
  form.append(pwField.wrap);

  // The field is cleared when the page is left. An app in the background gets no `pagehide`, only a hidden page, so
  // both are heard. Nobody tells this screen when it is taken out, so the listeners go at the first event after that.
  const onGone = (e) => {
    if (!el.isConnected) { window.removeEventListener('pagehide', onGone); document.removeEventListener('visibilitychange', onGone); return; }
    if (e.type !== 'pagehide' && !document.hidden) return;
    input.value = '';
    pwField.mask();
  };
  window.addEventListener('pagehide', onGone);
  document.addEventListener('visibilitychange', onGone);

  const err = document.createElement('p');
  err.className = 'c-lock__error';
  err.setAttribute('role', 'alert');
  err.hidden = true;
  form.append(err);

  const unlockBtn = createButton({ label: strings.unlock || 'Unlock', size: 56, width: 'full' });
  form.append(unlockBtn);

  let bio = null;
  if (biometrics && onBiometricRetry) {          // not on Windows
    bio = createButton({
      label: strings.bioRetry || 'Try fingerprint again',
      type: 'outline', size: 56, width: 'full',
    });
    bio.addEventListener('click', () => {
      // ixian:onload again: C# then asks for the fingerprint once more.
      try { onBiometricRetry(); } catch { /* nothing to undo */ }
    });
    form.append(bio);
  }

  const tail = document.createElement('div');
  tail.className = 'c-lock__tail';

  // For a user who wants another wallet: a sheet that says how.
  /* The sheet only explains and closes. Nothing is sent, and this screen stays. */
  const hatch = document.createElement('button');
  hatch.type = 'button';
  hatch.className = 'c-lock__hatch';
  hatch.textContent = strings.otherWallet || 'Use a different wallet…';
  hatch.addEventListener('click', () => {
    /* Two paragraphs in ONE text: the empty line between them shows through white-space: pre-line on this sheet
     * only. */
    const way = createModal({
      title: strings.otherWalletWayTitle || 'One account per device',
      body: strings.otherWalletWayBody
        || 'Spixi already has an account on this device. To use another one, delete this account first: unlock Spixi, then Account › Delete data… › Delete account.\n\nForgot the password? Remove Spixi’s data from this device: Android: clear Spixi’s storage in Settings; iPhone: delete the app; Windows or Mac: delete the Spixi folder in Documents. Without your backup file and password, this account cannot be recovered.',
      role: 'alertdialog',
      host: el.closest('.demo-phone') || undefined,
      actions: [
        { label: strings.ok || 'OK', type: 'fill', autofocus: true },   // only closes the sheet
      ],
    });
    way.classList.add('c-lock__way');
    openModal(way);
  });
  tail.append(hatch);

  // Cancel: C# ends the action without the password.
  const cancel = createButton({ label: strings.cancel || 'Cancel', type: 'text', size: 56, width: 'full' });
  cancel.addEventListener('click', () => {
    input.value = '';                            // a password does not stay after Cancel
    pwField.mask();
    try { if (onCancel) onCancel(); } catch { /* nothing to undo */ }
  });
  tail.append(cancel);

  const spacer = document.createElement('div');
  spacer.className = 'c-lock__spacer';
  spacer.setAttribute('aria-hidden', 'true');

  el.append(brand, form, spacer, tail);

  const st = {
    mode: mode === 'confirm' ? 'confirm' : 'unlock',
    inFlight: false,
    opts: { onUnlock, strings },
    els: { root: el, title, copy, hatch, cancel, input, err, unlockBtn },
  };
  lockState.set(el, st);

  const setError = (msg) => { err.textContent = msg; err.hidden = !msg; };

  const submit = () => {
    if (st.inFlight) return;
    const pass = input.value;                    // not trimmed: a password can start or end with a blank
    if (!pass) {
      setError(strings.passwordEmpty || 'Enter your wallet password.');
      input.focus();
      return;
    }
    setError('');
    st.inFlight = true;
    input.disabled = true;
    if (bio) bio.disabled = true;
    setLoading(unlockBtn, true);
    let settled = false;
    const restore = () => {
      st.inFlight = false;
      input.disabled = false;
      if (bio) bio.disabled = false;
      setLoading(unlockBtn, false);
      focusField();                              // a field that was off has lost the cursor
    };
    // C# tells a wrong password with a window of the system and not with a call. So without an answer the button is
    // free again, and the text stays.
    const release = setTimeout(() => { if (!settled) { settled = true; restore(); } }, UNLOCK_RELEASE_MS);
    const ctrl = lockCtrl(
      () => {                                    // right: C# replaces the page
        if (settled) return;
        settled = true;
        clearTimeout(release);
        st.inFlight = false;                     // the button shows it; the field stays off
        setLoading(unlockBtn, false);
        setSuccess(unlockBtn, { label: strings.unlocked || 'Unlocked' });
        input.value = '';                        // the page goes: clear it
        pwField.mask();
      },
      (msg) => {
        if (settled) return;
        settled = true;
        clearTimeout(release);
        restore();
        setError(msg || strings.unlockFailed || 'That password didn’t unlock the wallet.');
        input.focus();
      },
    );
    try {
      if (onUnlock) onUnlock(pass, ctrl);
    } catch { ctrl.fail(); }                     // a throw of the page must not leave the button off
  };
  unlockBtn.addEventListener('click', submit);
  input.addEventListener('input', () => setError(''));

  /* The keys stay on this screen. On a desktop the field has the cursor at once, also when C# gives the focus to
   * this WebView; on a phone no keyboard opens by itself. Enter counts there when it is RELEASED: after the right
   * password C# gives the focus to the page below, where a key that is still down would go on typing. Not on the
   * demo pages. */
  const desktop = () => document.documentElement.hasAttribute('data-desktop') && !el.closest('.demo-phone');
  const focusField = () => {
    const at = document.activeElement;
    if (!el.isConnected || !desktop() || topOverlayEl() || input.disabled || input.closest('[hidden]')) return;
    if (!at || at === document.body) input.focus({ preventScroll: true });
  };
  let enterHeld = null;                          // where Enter went down
  el.addEventListener('keydown', (e) => {
    if (e.key !== 'Enter' || ![input, unlockBtn, cancel].includes(e.target)) return;
    if (desktop()) { e.preventDefault(); enterHeld = e.target; } else if (e.target === input) submit();
  });
  el.addEventListener('keyup', (e) => {
    const on = enterHeld;
    if (e.key !== 'Enter' || !on) return;
    enterHeld = null;
    if (on === cancel) cancel.click(); else submit();
  });
  el.addEventListener('focusout', () => { enterHeld = null; });
  /* Tab stays on this screen. An open sheet holds it by itself (overlay.js). */
  const onTab = (e) => {
    if (!el.isConnected) { document.removeEventListener('keydown', onTab); return; }
    if (e.key !== 'Tab' || topOverlayEl()) return;
    const at = document.activeElement;
    if (!el.contains(at) && (el.closest('.demo-phone') || (at && at !== document.body))) return;
    const stops = [...el.querySelectorAll('button, input')].filter((n) => !n.disabled && !n.closest('[hidden]'));
    const i = stops.indexOf(at);
    const step = e.shiftKey ? -1 : 1;
    e.preventDefault();
    if (stops.length) stops[i < 0 ? (e.shiftKey ? stops.length - 1 : 0) : (i + step + stops.length) % stops.length].focus();
  };
  document.addEventListener('keydown', onTab);
  const onWindowFocus = () => {
    if (!el.isConnected) { window.removeEventListener('focus', onWindowFocus); return; }
    focusField();
  };
  window.addEventListener('focus', onWindowFocus);
  queueMicrotask(focusField);                    // the caller puts the screen into the page right after this
  new MutationObserver(focusField).observe(el, { attributes: true, attributeFilter: ['hidden'] });   // the form was hidden while the system asked for the finger

  lockSync(st);
  return el;
}

/** From C#: setJustConfirm and setAppLock. */
export function setLockMode(el, mode) {
  const st = lockState.get(el);
  if (!st || (mode !== 'unlock' && mode !== 'confirm' && mode !== 'locked') || st.mode === mode) return;
  st.mode = mode;
  lockSync(st);
}

/* ——— another password ——— */

export function createEncPassScreen({
  onChangePassword, onBack, strings = getStrings(), host,
} = {}) {
  const el = document.createElement('section');
  el.className = 'c-encpass';

  const scrub = () => {                          // the texts, and hidden again
    cur.value = ''; next.value = ''; repeat.value = '';
    curF.mask(); nextF.mask(); repF.mask();
  };

  // `pagehide` comes to the window only; both ways out take the listener away.
  const onPageHide = () => scrub();
  window.addEventListener('pagehide', onPageHide);
  const teardown = () => window.removeEventListener('pagehide', onPageHide);

  el.append(createTopbar({
    variant: 'view',
    title: strings.changePassword || 'Change Spixi password',
    onBack: () => { scrub(); teardown(); if (onBack) onBack(); },
    backLabel: strings.back || 'Back',
  }));

  const body = document.createElement('div');
  body.className = 'c-encpass__body u-scroll';

  const note = document.createElement('p');
  note.className = 'c-encpass__note';
  note.textContent = strings.encpassNote
    || 'This is the password that encrypts your wallet on this device. Spixi can’t recover it for you.';
  body.append(note);

  const card = document.createElement('div');
  card.className = 'c-encpass__card';
  const curF = passwordField({ label: strings.currentPassword || 'Current password', current: true, strings });
  const nextF = passwordField({ label: strings.newPassword || 'New password', strings });
  const repF = passwordField({ label: strings.encpassRepeat || 'Repeat new password', strings });
  const cur = curF.input, next = nextF.input, repeat = repF.input;
  card.append(curF.wrap, nextF.wrap, repF.wrap);

  const err = document.createElement('p');
  err.className = 'c-lock__error';
  err.setAttribute('role', 'alert');
  err.hidden = true;
  card.append(err);
  body.append(card);
  el.append(body);

  const footer = document.createElement('div');
  footer.className = 'c-encpass__footer';
  const saveBtn = createButton({ label: strings.changeCta || 'Change password', size: 56, width: 'full' });
  footer.append(saveBtn);
  el.append(footer);

  const setError = (msg, focusEl) => {
    err.textContent = msg;
    err.hidden = !msg;
    if (msg && focusEl) focusEl.focus();
  };

  let inFlight = false;
  const submit = () => {
    if (inFlight) return;
    const o = cur.value, n = next.value, r = repeat.value;
    if (!o) return setError(strings.currentEmpty || 'Enter your current password.', cur);
    if (!n) return setError(strings.newEmpty || 'Enter a new password.', next);
    if (n.length < ENC_MIN) {
      return setError((strings.encpassTooShort || 'The new password needs at least {n} characters.').replace('{n}', String(ENC_MIN)), next);
    }
    if (n !== r) return setError(strings.encpassMismatch || 'The new passwords don’t match.', repeat);
    if (n === o) return setError(strings.sameAsOld || 'The new password matches the current one.', next);
    if (o.includes(ENC_DELIM) || n.includes(ENC_DELIM)) {
      // C# would split at the wrong place: never sent
      return setError(strings.badPassword || 'That password contains an unsupported character sequence.', next);
    }
    setError('');
    inFlight = true;
    cur.disabled = true; next.disabled = true; repeat.disabled = true;
    setLoading(saveBtn, true);
    const restore = () => {
      inFlight = false;
      cur.disabled = false; next.disabled = false; repeat.disabled = false;
      setLoading(saveBtn, false);
    };
    const ctrl = lockCtrl(
      () => {
        restore();
        scrub();                                 // cleared on success
        setSuccess(saveBtn, { label: strings.passwordChanged || 'Password changed' });
        setTimeout(() => { teardown(); if (onBack) onBack(); }, 900); // the user sees that it worked
      },
      (msg) => {
        restore();
        setError(msg || strings.wrongCurrent || 'That current password isn’t right.', cur);
      },
    );
    try {
      if (onChangePassword) onChangePassword(o, n, ctrl); else ctrl.done();
    } catch { ctrl.fail(); }                     // a throw of the page must not leave the button off
  };
  saveBtn.addEventListener('click', submit);
  repeat.addEventListener('keydown', (e) => { if (e.key === 'Enter') submit(); });
  cur.addEventListener('input', () => setError(''));
  next.addEventListener('input', () => setError(''));
  repeat.addEventListener('input', () => setError(''));

  /* Must be called when this screen is taken out without its own Back: the Account page lives on, and the passwords
   * would stay in the fields. It can be called more than once. */
  el.release = () => { scrub(); teardown(); };

  return el;
}
