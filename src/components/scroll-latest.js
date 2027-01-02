/** The button over a chat that leads to the newest message, with the number of unread ones. It shows by itself when
 * the log is far enough up. createScrollToLatest({ target, strings }) → button, to be put into .c-chat-canvas;
 * setScrollLatestCount(el, count, strings), where 0 hides the number. */
import { getStrings } from './strings-runtime.js';
import { icon } from './icons.js';
import { formatCount } from './chatlist-item.js';

const SHOW_THRESHOLD = 200; // px from the end

export function createScrollToLatest({ target, strings = getStrings() } = {}) {
  const el = document.createElement('button');
  el.type = 'button';
  el.className = 'c-scroll-latest';
  el.setAttribute('aria-label', strings.scrollToLatest || 'Scroll to latest messages');
  el.append(icon('chevron-down', { size: 22 }));

  if (target) {
    const sync = () => {
      const away = target.scrollHeight - target.scrollTop - target.clientHeight;
      el.toggleAttribute('data-visible', away > SHOW_THRESHOLD);
    };
    target.addEventListener('scroll', sync, { passive: true });
    sync();
    el.addEventListener('click', () => {
      target.scrollTo({
        top: target.scrollHeight,
        behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth',
      });
    });
  }
  return el;
}

/** The number; 99+ above 99. */
export function setScrollLatestCount(el, count, strings = getStrings()) {
  let badge = el.querySelector('.c-scroll-latest__badge');
  if (!count) {
    if (badge) badge.remove();
    el.setAttribute('aria-label', strings.scrollToLatest || 'Scroll to latest messages');
    return;
  }
  if (!badge) {
    badge = document.createElement('span');
    badge.className = 'c-scroll-latest__badge';
    badge.setAttribute('aria-hidden', 'true'); // the label of the button says it
    el.append(badge);
  }
  badge.textContent = formatCount(count);
  el.setAttribute('aria-label',
    (strings.scrollToLatest || 'Scroll to latest messages') + ', ' +
    formatCount(count) + ' ' + (strings.unread || 'unread'));
}
