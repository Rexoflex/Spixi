/** A sheet from the foot of the page. createSheet({ title, content, host, lightDismiss = true, escDismiss = true,
 * onDismiss, strings, blurDismiss = false }); openSheet(el); closeSheet(el, { instant }). The options are the ones
 * of overlay.js. Without a title strings.sheet names it. */
import { getStrings } from './strings-runtime.js';
import { openOverlay, dismissOverlay, setOverlayOpts, overlayId } from './overlay.js';

export function createSheet({
  title = '', content = null, host, lightDismiss = true, escDismiss = true,
  onDismiss, strings = getStrings(), blurDismiss = false,
} = {}) {
  const el = document.createElement('section');
  el.className = 'c-sheet';
  el.setAttribute('role', 'dialog');
  el.setAttribute('aria-modal', 'true');
  el.tabIndex = -1;

  const handle = document.createElement('span');
  handle.className = 'c-sheet__handle';
  handle.setAttribute('aria-hidden', 'true');
  el.append(handle);

  if (title) {
    const t = document.createElement('h2');
    t.className = 'c-sheet__title t-heading-xs';
    t.textContent = title;
    t.id = overlayId('c-sheet-title');
    el.setAttribute('aria-labelledby', t.id);
    el.append(t);
  } else {
    el.setAttribute('aria-label', strings.sheet || 'Menu');
  }

  const body = document.createElement('div');
  body.className = 'c-sheet__content';
  if (content) body.append(content);
  el.append(body);

  setOverlayOpts(el, { host, lightDismiss, escDismiss, onDismiss, blurDismiss });
  return el;
}

export function openSheet(el) { openOverlay(el); }
export function closeSheet(el, opts) { dismissOverlay(el, opts); }   // { instant }: without the slide
