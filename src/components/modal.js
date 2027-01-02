/** A dialog. createModal({ title, body, content, actions: [{ label, type, intent, onClick, autofocus }], role, host,
 * lightDismiss = false, escDismiss = true, onDismiss, strings }); openModal(el), closeModal(el). `body` is a text,
 * `content` an element below it.
 * A tap outside does not close it, Esc does. An action whose onClick returns false leaves it open. For something
 * that destroys: role 'alertdialog', and the focus on the SAFE button. */
import { getStrings } from './strings-runtime.js';
import { openOverlay, dismissOverlay, setOverlayOpts, overlayId } from './overlay.js';
import { createButton } from './button.js';

export function createModal({
  title = '', body = '', content = null, actions = [], role = 'dialog', host,
  lightDismiss = false, escDismiss = true, onDismiss, strings = getStrings(),
} = {}) {
  const el = document.createElement('section');
  el.className = 'c-modal';
  el.setAttribute('role', role);
  el.setAttribute('aria-modal', 'true');
  el.tabIndex = -1;

  if (title) {
    const t = document.createElement('h2');
    t.className = 'c-modal__title t-heading-xs';
    t.textContent = title;
    t.id = overlayId('c-modal-title');
    el.setAttribute('aria-labelledby', t.id);
    el.append(t);
  } else {
    el.setAttribute('aria-label', strings.modal || 'Dialog');
    if (role === 'alertdialog') {
      console.warn('c-modal: role=alertdialog without a title — SRs announce alert dialogs by their label; provide one');
    }
  }

  if (body) {
    const b = document.createElement('p');
    b.className = 'c-modal__body';
    b.textContent = body;
    b.id = overlayId('c-modal-body');
    el.setAttribute('aria-describedby', b.id);
    el.append(b);
  }

  if (content) el.append(content);

  if (actions.length) {
    const row = document.createElement('div');
    row.className = 'c-modal__actions';
    for (const a of actions) {
      const btn = createButton({
        label: a.label, type: a.type || 'text', intent: a.intent, size: 44,
        onClick: () => {
          const keep = a.onClick ? a.onClick() : undefined;
          if (keep !== false) dismissOverlay(el);
        },
      });
      if (a.autofocus) btn.dataset.autofocus = '';
      row.append(btn);
    }
    el.append(row);
  }

  setOverlayOpts(el, { host, lightDismiss, escDismiss, onDismiss });
  return el;
}

export function openModal(el) { openOverlay(el); }
export function closeModal(el) { dismissOverlay(el); }
