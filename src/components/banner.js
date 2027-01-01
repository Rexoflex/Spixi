/** A line with a warning under the top bar, as long as its reason lasts. It is no overlay and takes no focus.
 * createWarningBanner({ strings, onDismiss }) → el; setWarning(el, text) shows a text, an empty one closes it. With
 * onDismiss it has an x: only for a notice that the user may put away. */
import { getStrings } from './strings-runtime.js';
import { icon } from './icons.js';

export function createWarningBanner({ strings = getStrings(), onDismiss } = {}) {
  const el = document.createElement('div');
  el.className = 'c-banner';
  el.setAttribute('role', 'status');
  // not "Warning": it holds neutral texts too
  el.setAttribute('aria-label', strings.status || 'Status');

  const inner = document.createElement('span');
  inner.className = 'c-banner__inner';
  inner.append(icon('alert-square-rounded', { size: 20 }));

  const text = document.createElement('span');
  text.className = 'c-banner__text';
  inner.append(text);
  el.append(inner);

  if (typeof onDismiss === 'function') {
    const close = document.createElement('button');
    close.type = 'button';
    close.className = 'c-banner__close';
    close.setAttribute('aria-label', strings.dismiss || 'Dismiss');
    close.append(icon('x', { size: 18 }));
    close.addEventListener('click', () => {
      // the focus leaves before the line goes
      try { close.blur(); } catch (_) {}
      setWarning(el, '');
      try { onDismiss(); } catch (_) { /* a throw of the page changes nothing */ }
    });
    el.append(close);
    el.classList.add('c-banner--dismissable');
  }
  return el;
}

export function setWarning(el, message) {
  const text = el.querySelector('.c-banner__text');
  if (message) {
    text.textContent = message;
    el.dataset.open = '';
  } else {
    delete el.dataset.open;
    // the text stays until it is closed, else it would be empty for a moment
  }
}
