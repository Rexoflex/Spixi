/* How the keypad of an amount field closes. The decimal keypad of iOS has no key for that, and the app takes the bar
 * above it away. The sheet for a tip uses this; Send and Receive have a keypad of their own. */
/** Enter closes it where there is such a key (not on a desktop: the focus would be lost), and so does a tap on a
 * place of the page that is no control. Never a tap on a button: the keypad would go, the layout would move, and the
 * button would leave the finger before its click. The listener is there only while the field has the focus. */
export function attachAmountKeyboardDismiss(input) {
  if (!input) return input;
  input.setAttribute('enterkeyhint', 'done');
  input.addEventListener('keydown', (e) => {
    if (e.key !== 'Enter' || e.isComposing || e.keyCode === 229) return;
    if (document.documentElement.hasAttribute('data-desktop')) return;
    e.preventDefault();
    try { input.blur(); } catch (err) { /* not focused */ }
  });
  /* At the RELEASE, because a press can be the start of a scroll: it only makes ready, and a move of more than
   * SLOP_PX calls it off. */
  const SLOP_PX = 8;
  input.addEventListener('focus', () => {
    if (document.documentElement.hasAttribute('data-desktop')) return;
    let armed = false, x0 = 0, y0 = 0;
    const interactive = 'input, textarea, select, button, a, label, [role="button"], [contenteditable]';
    const down = (e) => {
      armed = false;
      const t = e && e.target;
      if (!t || t === input) return;
      /* never on a control, see above */
      if (typeof t.closest === 'function' && t.closest(interactive)) return;
      armed = true; x0 = e.clientX || 0; y0 = e.clientY || 0;
    };
    const move = (e) => {
      if (!armed) return;
      if (Math.abs((e.clientX || 0) - x0) > SLOP_PX || Math.abs((e.clientY || 0) - y0) > SLOP_PX) armed = false;
    };
    const up = () => {
      if (!armed) return;
      armed = false;
      try { input.blur(); } catch (err) { /* not focused */ }
    };
    const off = () => {
      document.removeEventListener('pointerdown', down, true);
      document.removeEventListener('pointermove', move, true);
      document.removeEventListener('pointerup', up, true);
      document.removeEventListener('pointercancel', off, true);
    };
    document.addEventListener('pointerdown', down, true);
    document.addEventListener('pointermove', move, true);
    document.addEventListener('pointerup', up, true);
    input.addEventListener('blur', off, { once: true });
    /* A field that is taken out with the focus can go without a blur: then this takes the listeners away. */
    const sweep = setInterval(() => {
      if (!input.isConnected) { off(); clearInterval(sweep); }
    }, 2000);
    input.addEventListener('blur', () => clearInterval(sweep), { once: true });
  });
  return input;
}
