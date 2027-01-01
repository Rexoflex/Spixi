/** A chip: to filter (on or off), to take away (`dismissible`, the whole chip is the button), or only to show
 * something (`readonly`). createChip({ label, size: 'large' | 'small', selected, icon, dismissible, disabled,
 * readonly, onClick, strings }); setChipSelected(el, selected). */
import { getStrings } from './strings-runtime.js';
import { icon } from './icons.js';

const CHIP_ICON_SIZE = { large: 18, small: 14 };   // in front
const CHIP_DISMISS_SIZE = { large: 16, small: 14 }; // at the end

export function createChip({
  label = '', size = 'large', selected = false, icon: leading = null,
  dismissible = false, disabled = false, readonly = false, onClick, strings = getStrings(),
} = {}) {
  const el = document.createElement(readonly ? 'span' : 'button');
  if (!readonly) el.type = 'button';
  el.className = 'c-chip';
  el.dataset.size = size;
  if (readonly) el.dataset.readonly = '';
  else el.disabled = disabled;

  if (leading) {
    const glyph = icon(leading, { size: CHIP_ICON_SIZE[size] || 18 });
    glyph.classList.add('c-chip__icon');
    el.append(glyph);
  }

  const text = document.createElement('span');
  text.className = 'c-chip__label';
  text.textContent = label;
  el.append(text);

  if (readonly) return el;                          // it only shows something

  if (dismissible) {
    // the whole chip is the button, the x is decoration
    el.dataset.dismissible = '';
    el.setAttribute('aria-label', label + ', ' + (strings.remove || 'remove'));
    const x = icon('x', { size: CHIP_DISMISS_SIZE[size] || 16 });
    x.classList.add('c-chip__dismiss');
    el.append(x);
  } else {
    // on or off
    el.setAttribute('aria-pressed', String(!!selected));
  }

  if (onClick) el.addEventListener('click', onClick);
  return el;
}

/** Nothing happens for one that is taken away by a tap. */
export function setChipSelected(el, selected) {
  if (!el.hasAttribute('aria-pressed')) return;
  el.setAttribute('aria-pressed', String(!!selected));
}
