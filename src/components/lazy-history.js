/** Older messages come by themselves when the user nears the top. attachLazyHistory(box, { onLoadMore, threshold,
 * strings, canLoad, spinner, keepPosition }) → { setDone(), check() }.
 * onLoadMore asks for them and puts them in, then resolves: false = there are no more, 0 = nothing came, and then
 * only the next scroll asks again, so an empty answer cannot run in a circle. `threshold` in px, or a function;
 * `canLoad` is asked first. With spinner: false and keepPosition: false the page does these two itself, as the chat
 * does. */
import { getStrings } from './strings-runtime.js';

export function attachLazyHistory(box, { onLoadMore, threshold = 160, strings = getStrings(), canLoad = null, spinner: useSpinner = true, keepPosition = true } = {}) {
  let loading = false;
  let done = false;

  const spinner = () => {
    const row = document.createElement('div');
    row.className = 'c-history-loading';
    row.setAttribute('role', 'status');
    row.setAttribute('aria-label', strings.loadingHistory || 'Loading earlier messages');
    const sp = document.createElement('span');
    sp.className = 'c-history-loading__spinner';
    sp.setAttribute('aria-hidden', 'true');
    row.append(sp);
    return row;
  };

  const limit = () => {
    const t = typeof threshold === 'function' ? threshold() : threshold;
    return Number.isFinite(t) ? t : 160;
  };

  const check = () => {
    if (loading || done || !onLoadMore) return;
    if (canLoad && !canLoad()) return;
    if (box.scrollTop > limit()) return;
    loading = true;
    const h0 = box.scrollHeight; // before anything is added
    const sp = useSpinner ? spinner() : null;
    if (sp) box.prepend(sp);
    Promise.resolve(onLoadMore()).then((result) => {
      if (sp) sp.remove();
      // the message on screen stays where it is
      if (keepPosition) box.scrollTop += box.scrollHeight - h0;
      if (result === false) {
        done = true;
        box.removeEventListener('scroll', check);
      }
      loading = false;
      // a short page can still be near the top: ask again, but not after an empty answer
      if (!done && result !== 0) check();
    }).catch(() => {
      if (sp) sp.remove();
      loading = false; // the next scroll tries again
    });
  };

  box.addEventListener('scroll', check, { passive: true });
  return {
    setDone() {
      done = true;
      box.removeEventListener('scroll', check);
    },
    check,
  };
}
