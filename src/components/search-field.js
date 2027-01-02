/** The field for a search: a glass in front, a button that clears it while there is a text, and Esc does the same.
 * createSearchField({ placeholder, value, onInput, onSubmit, ariaLabel, strings }).
 * A search must never hide rows after the user has forgotten it. It lives for ONE visit: it stays while he scrolls
 * or opens a result, and goes when he leaves the page (resetSearchFields, called by the pages). Not on blur: a tap
 * on a result is a blur too. While a text is in it, `data-active` colours the field. Chips that filter are another
 * thing and stay. */
import { getStrings } from './strings-runtime.js';
import { icon } from './icons.js';

/* Every field of this file, so that a page can clear them all. One that is gone is taken off at the next reset. */
const searchFieldRegistry = new Set();
/* field → its onInput: a reset must also tell the list. */
const searchFieldNotify = new WeakMap();

/** The button and the colour for the text of now. */
function syncSearchField(el) {
  const input = el.querySelector('.c-search-field__input');
  const clear = el.querySelector('.c-search-field__clear');
  const on = !!(input && input.value.length);
  if (clear) clear.hidden = !on;
  el.toggleAttribute('data-active', on);   // this field filters
  return on;
}

export function createSearchField({
  placeholder = 'Search', value = '', onInput, onSubmit, ariaLabel, strings = getStrings(),
} = {}) {
  const el = document.createElement('div');
  el.className = 'c-search-field';

  const glyph = icon('search', { size: 18 });
  glyph.classList.add('c-search-field__icon');

  const input = document.createElement('input');
  input.type = 'search';
  input.className = 'c-search-field__input';
  input.placeholder = placeholder;
  input.value = value;
  input.setAttribute('aria-label', ariaLabel || placeholder);

  const clear = document.createElement('button');
  clear.type = 'button';
  clear.className = 'c-search-field__clear';
  clear.setAttribute('aria-label', strings.clear || 'Clear search');
  clear.hidden = !value;
  clear.append(icon('x', { size: 18 }));

  const sync = () => syncSearchField(el);

  input.addEventListener('input', () => {
    sync();
    if (onInput) onInput(input.value);
  });
  input.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && onSubmit) onSubmit(input.value);
    else if (e.key === 'Escape' && input.value) {
      e.stopPropagation(); // Esc is used up here and closes nothing above
      setSearchValue(el, '');
      if (onInput) onInput('');
    }
  });
  clear.addEventListener('click', () => {
    setSearchValue(el, '');
    if (onInput) onInput('');
    input.focus();
  });

  el.append(glyph, input, clear);
  if (onInput) searchFieldNotify.set(el, onInput);
  searchFieldRegistry.add(el);
  syncSearchField(el);                   // a text from the start filters already
  return el;
}

/** Sets the text. */
export function setSearchValue(el, v) {
  v = v == null ? '' : String(v);
  const input = el.querySelector('.c-search-field__input');
  input.value = v;
  syncSearchField(el);
}

/** Clears one field and tells its list. True only when there was a text, so that nothing is drawn for nothing. */
export function resetSearchField(el) {
  if (!el || !el.querySelector) return false;
  const input = el.querySelector('.c-search-field__input');
  if (!input || input.value === '') return false;
  input.value = '';
  syncSearchField(el);
  const notify = searchFieldNotify.get(el);
  if (notify) notify('');
  return true;
}

/** For a page that is left: clears every field with a text, but not those inside `keepWithin`, the page that opens.
 * Returns how many were cleared. */
export function resetSearchFields({ keepWithin = null } = {}) {
  let n = 0;
  for (const el of Array.from(searchFieldRegistry)) {
    if (!el.isConnected) { searchFieldRegistry.delete(el); continue; }
    if (keepWithin && keepWithin.contains && keepWithin.contains(el)) continue;
    if (resetSearchField(el)) n += 1;
  }
  return n;
}
