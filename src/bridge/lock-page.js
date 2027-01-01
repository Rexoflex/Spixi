/** The lock screen and the page for a new password, with their commands for C#. ixian:unlock:<password> ·
 * ixian:change = Cancel, only when an action is confirmed · ixian:onload again = ask for the finger once more ·
 * ixian:changepass:<ENC_DELIM><old><ENC_DELIM><new>, with the delimiter in front too, because C# takes the parts 1
 * and 2.
 * C# tells a wrong password in a window of the system and sends nothing. So the screen frees its button after some
 * time; for the new password this file does it after RELEASE_MS. When it worked, C# closes the page.
 * `SPIXI_ENV.biometrics` says whether the button for the finger shows. */
import { createLockScreen, createEncPassScreen, setLockMode, ENC_DELIM } from '../components/lock-shell.js';
import { createNativeBridge } from './native.js';

const RELEASE_MS = 1600;                         // the same time as on the lock screen

export function mountLockPage({ host, bridge, strings, mode, biometrics } = {}) {
  const br = bridge || createNativeBridge();
  const sl = strings || (typeof window !== 'undefined' && window.SL) || {};
  const bio = biometrics !== undefined
    ? !!biometrics
    : !!(typeof window !== 'undefined' && window.SPIXI_ENV && window.SPIXI_ENV.biometrics);
  let unlockCtrl = null;                         // the last one that waits

  const el = createLockScreen({
    mode: mode || 'unlock',
    biometrics: bio,
    strings: sl,
    onUnlock(password, ctrl) {
      unlockCtrl = ctrl;
      br.send('ixian:unlock:' + password);       // as it was typed; C# checks it
      // No ctrl.done(): a wrong password shows a window of the system and the button is free again after a time; with
      // the right one C# replaces the page.
    },
    onBiometricRetry() {
      br.send('ixian:onload');                   // once more on purpose
    },
    onCancel() { br.send('ixian:change'); },            // C# ends the action without the password
  });

  br.exposeAll({
    // setJustConfirm("True"): to confirm an action.
    setJustConfirm(v) { setLockMode(el, String(v).toLowerCase() === 'true' ? 'confirm' : 'unlock'); },
    /* setAppLock("True"), after setJustConfirm: the lock of the whole app. This screen has no Cancel and no other
     * way out. */
    setAppLock(v) { if (String(v).toLowerCase() === 'true') setLockMode(el, 'locked'); },
    // for a wrong password; C# does not call it yet
    unlockFailed(msg) { if (unlockCtrl) unlockCtrl.fail(msg); },
  });

  (host || document.body).append(el);
  br.ready();
  return { el, bridge: br };
}

export function mountEncPassPage({ host, bridge, strings } = {}) {
  const br = bridge || createNativeBridge();
  const sl = strings || (typeof window !== 'undefined' && window.SL) || {};
  let passCtrl = null;

  const el = createEncPassScreen({
    strings: sl,
    onChangePassword(oldPass, newPass, ctrl) {
      passCtrl = ctrl;
      // the delimiter in front too
      br.send('ixian:changepass:' + ENC_DELIM + oldPass + ENC_DELIM + newPass);
      // C# closes the page when it worked and stays when it did not: then the form is free again.
      setTimeout(() => { if (passCtrl === ctrl) { passCtrl = null; ctrl.fail(); } }, RELEASE_MS);
    },
    onBack() { br.send('ixian:back'); },         // C# closes the page
  });

  br.exposeAll({
    // C# does not call it yet
    changePassFailed(msg) { if (passCtrl) { const c = passCtrl; passCtrl = null; c.fail(msg); } },
  });

  (host || document.body).append(el);
  br.ready();
  return { el, bridge: br };
}
