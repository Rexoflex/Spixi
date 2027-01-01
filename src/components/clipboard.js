/** The one way to copy a text. copyText(text) → a promise, true ONLY when something was copied: nobody may show a
 * tick for less. */

import { topOverlayEl } from './overlay.js';

/* Copies with a hidden text field and execCommand, for a page on file:// in WebKit, where navigator.clipboard does
 * not exist. */
export function execCopyText(text) {
  /* In an open sheet the field must stand INSIDE the sheet: outside, overlay.js would take the focus back, nothing
   * would be selected, and execCommand would still say true. So the copy counts only when the field has the focus.
   * iOS needs setSelectionRange. Afterwards the focus goes back. */
  const prev = document.activeElement;
  let ta = null;
  try {
    ta = document.createElement('textarea');
    ta.value = text;
    ta.setAttribute('readonly', '');
    ta.setAttribute('aria-hidden', 'true');
    ta.tabIndex = -1;
    ta.style.position = 'fixed'; ta.style.top = '-9999px'; ta.style.opacity = '0';
    // The sheet on top, from the stack and not from the focus: that can be on <body> while a sheet is open.
    const host = topOverlayEl() || document.body;
    host.appendChild(ta);
    ta.focus({ preventScroll: true });
    ta.select();
    try { ta.setSelectionRange(0, text.length); } catch (e) { /* the line below decides */ }
    if (document.activeElement !== ta) return false;   // nothing is selected: nothing is copied
    const done = document.execCommand && document.execCommand('copy');
    return !!done;
  } catch (e) {
    return false;
  } finally {
    if (ta && ta.parentNode) ta.parentNode.removeChild(ta);
    if (prev && prev !== document.body && prev.isConnected && typeof prev.focus === 'function') {
      try { prev.focus({ preventScroll: true }); } catch (e) { /* the control can be gone */ }
    }
  }
}

/* For every "Copy" in the app. */
export function copyText(text) {
  if (!text) return Promise.resolve(false);
  /* First through C# (native.js): in WebKit the two ways below can say that they copied what no other app can paste.
   * null = no answer, or the text is too long: then in the page. */
  const native = (typeof window !== 'undefined') ? window.__spixiNativeCopy : null;
  if (typeof native === 'function') {
    let pending = null;
    try { pending = native(String(text)); } catch (e) { pending = null; }
    if (pending && typeof pending.then === 'function') {
      /* The answer of C# is final: false means that the system refused, and another try would be too late, outside
       * the tap. */
      return pending.then((ok) => (ok === null ? copyInPage(text) : ok === true), () => copyInPage(text));
    }
  }
  return copyInPage(text);   // no bridge or too long: in the page, still within the tap
}

/* In the page: the clipboard of the browser, else execCommand. */
function copyInPage(text) {
  try {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      return navigator.clipboard.writeText(text).then(() => true, () => execCopyText(text));
    }
  } catch (e) { /* then execCommand */ }
  return Promise.resolve(execCopyText(text));
}

