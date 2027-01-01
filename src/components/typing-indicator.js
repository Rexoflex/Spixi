/** "Is typing", as the last row of a chat. The page puts it in and takes it out (showUserTyping) and keeps it last.
 * createTypingIndicator({ name, strings }) → row; `name` only in a group. */
import { getStrings } from './strings-runtime.js';
export function createTypingIndicator({ name = '', strings = getStrings() } = {}) {
  const row = document.createElement('div');
  // close to the message field, see typing-indicator.css
  row.className = 'c-bubble-row c-bubble-row--typing';
  row.dataset.direction = 'received';
  row.dataset.position = 'single';

  const el = document.createElement('div');
  el.className = 'c-typing';
  // said one time; the dots are decoration
  el.setAttribute('role', 'status');
  el.setAttribute('aria-label',
    name ? name + ' ' + (strings.isTyping || 'is typing…') : (strings.typing || 'Typing…'));

  if (name) {
    const n = document.createElement('span');
    n.className = 'c-typing__name';
    n.setAttribute('aria-hidden', 'true');
    n.textContent = name;
    el.append(n);
  }

  const dots = document.createElement('span');
  dots.className = 'c-typing__dots';
  dots.setAttribute('aria-hidden', 'true');
  for (let i = 0; i < 3; i++) {
    const d = document.createElement('span');
    d.className = 'c-typing__dot';
    dots.append(d);
  }
  el.append(dots);

  row.append(el);
  return row;
}
