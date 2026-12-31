/**
 * c-floatdate — the day of the messages at the top of a log, while the user scrolls it.
 * Mount INSIDE .c-chat-canvas (the positioning context), beside the scroller, and pass the scroller as `target`.
 *
 * createFloatDate({ target }) → div (hidden from a screen reader, takes no tap)
 *
 * It says what the last date pill above the top says, in the same words. It comes with a scroll that a finger, a wheel,
 * a key or the scroll bar started, never with one of the page's own (a new message, an open chat), and goes
 * FLOAT_QUIET_MS after the last scroll event. While a real date pill stands at its place it is not there.
 *
 * Cost: at most one look for each frame, and only while it is live. One look reads the place of the date pills alone,
 * by halves (about seven of a hundred), and writes only when the day changes. No message is read or changed.
 */
const FLOAT_QUIET_MS = 1000;    // from the last scroll event to the fade
const FLOAT_INPUT_MS = 300;     // a scroll event this soon after the user's input is the user's
const FLOAT_TOP = 8;            // the place under the upper edge = the inset in float-date.css
const FLOAT_GAP = 4;            // the air between it and a real pill

export function createFloatDate({ target }) {
  const el = document.createElement('div');
  el.className = 'c-floatdate';
  el.setAttribute('aria-hidden', 'true');
  const pill = document.createElement('span');
  pill.className = 'c-datesep__pill';
  el.append(pill);

  const seps = target.getElementsByClassName('c-datesep');   // a live list: older, deleted and new messages need no word from the page
  let inputAt = -Infinity, held = false;                     // the user's hand on the log
  let live = false, lastAt = 0, frame = 0, timer = 0;

  /* 'on' = shown · 'off' = fades out · 'same' = a real pill stands there: gone at once */
  const show = (state) => { if (el.dataset.state !== state) el.dataset.state = state; };

  function look() {
    frame = 0;
    if (!live) return;
    const at = target.scrollTop;
    const topOf = (i) => seps[i].firstElementChild.offsetTop - at;
    const high = seps.length ? seps[0].firstElementChild.offsetHeight : 0;
    let lo = 0, hi = seps.length;                            // the number of pills that begin above the lower edge of the place
    while (lo < hi) {
      const mid = (lo + hi) >> 1;
      if (topOf(mid) < FLOAT_TOP + high + FLOAT_GAP) lo = mid + 1; else hi = mid;
    }
    if (!lo) { show('off'); return; }                        // above the first day
    if (topOf(lo - 1) > FLOAT_TOP - high - FLOAT_GAP) { show('same'); return; }
    const day = seps[lo - 1].textContent;
    if (pill.textContent !== day) pill.textContent = day;
    show('on');
  }
  const lookSoon = () => { if (!frame) frame = requestAnimationFrame(look); };
  const changed = new MutationObserver(lookSoon);

  function rest() {
    const left = lastAt + FLOAT_QUIET_MS - performance.now();
    if (left > 0) { timer = setTimeout(rest, left); return; }
    timer = 0;
    live = false;
    changed.disconnect();
    show('off');
  }
  target.addEventListener('scroll', () => {
    const now = performance.now();
    if (!live) {
      if (!held && now - inputAt > FLOAT_INPUT_MS) return;
      live = true;
      changed.observe(target, { childList: true });
    }
    lastAt = now;
    if (!timer) timer = setTimeout(rest, FLOAT_QUIET_MS);
    lookSoon();
  }, { passive: true });

  const input = () => { inputAt = performance.now(); };
  for (const type of ['touchmove', 'wheel', 'keydown']) target.addEventListener(type, input, { passive: true });
  /* the scroll bar: the press is seen, its release may not be, so a move without a button ends it too */
  target.addEventListener('pointerdown', (e) => { if (e.pointerType === 'mouse') held = true; }, { passive: true });
  const free = () => { held = false; };
  window.addEventListener('pointerup', free, { passive: true });
  window.addEventListener('blur', free);
  target.addEventListener('pointermove', (e) => { if (held && !e.buttons) free(); }, { passive: true });
  return el;
}
