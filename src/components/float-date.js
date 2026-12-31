/**
 * c-floatdate — the day of the messages at the top of a log, while the user scrolls it.
 * Mount INSIDE .c-chat-canvas (the positioning context), beside the scroller, and pass the scroller as `target`.
 *
 * createFloatDate({ target }) → div (hidden from a screen reader, takes no tap)
 *
 * It says what the last date pill above the top says, in the same words. It comes with a scroll that a finger, a wheel,
 * a key or the scroll bar started, and goes FLOAT_QUIET_MS after the last event of that scroll. A scroll of the page's
 * own (a new message, an answer that grows, an open chat) does not bring it, and does not keep it for longer than
 * FLOAT_FLING_MS after the last input. While a real date pill stands at its place it is not there.
 *
 * Cost: at most one look for each frame, and only while it is live. Between two date pills a look reads how far the log
 * is scrolled and no more, for at most FLOAT_FRESH_MS behind the last event; at a pill, and each FLOAT_FRESH_MS, it
 * reads the place of the date pills alone, by halves (about seven of a hundred). It writes only when the day changes. No
 * message is read or changed.
 */
const FLOAT_QUIET_MS = 1000;    // from the last scroll event to the fade
const FLOAT_INPUT_MS = 300;     // a scroll event this soon after the user's input is the user's
const FLOAT_RUN_MS = 220;       // … and so is each next one of the run, closer together than this,
const FLOAT_FLING_MS = 5000;    // for this long after the input,
const FLOAT_END_MS = 100;       // and closer than this after a scrollend (a place that the page sets sends one in the middle of a run-out)
const FLOAT_FRESH_MS = 200;     // a row above that changed its height is seen after this
const FLOAT_TOP = 8;            // the place under the upper edge = the inset in float-date.css
const FLOAT_GAP = 4;            // the air between it and a real pill

export function createFloatDate({ target }) {
  const el = document.createElement('div');
  el.className = 'c-floatdate';
  el.setAttribute('aria-hidden', 'true');
  const pill = document.createElement('span');
  pill.className = 'c-datesep__pill';
  el.append(pill);

  let seps = null;                                           // the date pills in order; read again after rows came or went
  let inputAt = -Infinity, held = false;                     // the user's hand on the log
  let run = false, eventAt = 0;                              // the scroll that goes on is the user's, its run-out too
  let live = false, lastAt = 0, frame = 0, timer = 0;
  let from = 0, to = 0, freshTo = 0;                         // between these places of the log the answer stays, until freshTo

  /* 'on' = shown at once · 'off' = fades out · 'same' = a real pill stands there: gone at once */
  const show = (state) => { if (el.dataset.state !== state) el.dataset.state = state; };

  function look() {
    frame = 0;
    if (!live) return;
    const at = target.scrollTop, now = performance.now();
    /* No date pill came to the place or left it. The next frame asks again, so that a row that changed its height is
       seen behind the last event of a scroll too. */
    if (at > from && at < to && now < freshTo) { lookSoon(); return; }
    if (!seps) seps = [...target.querySelectorAll('.c-datesep')];
    freshTo = now + FLOAT_FRESH_MS;
    const high = seps.length ? seps[0].firstElementChild.offsetHeight : 0;
    const enters = FLOAT_TOP + high + FLOAT_GAP, leaves = high + FLOAT_GAP - FLOAT_TOP;
    let lo = 0, hi = seps.length;                            // the number of pills that begin above the lower edge of the place
    let last = -Infinity, next = Infinity;                   // the last of them, and the first one under it
    while (lo < hi) {
      const mid = (lo + hi) >> 1, top = seps[mid].firstElementChild.offsetTop;
      if (top - at < enters) { lo = mid + 1; last = top; } else { hi = mid; next = top; }
    }
    to = next - enters;
    if (!lo) { from = -Infinity; show('off'); return; }      // above the first day
    if (last - at > -leaves) { from = last - enters; to = Math.min(to, last + leaves); show('same'); return; }
    from = last + leaves;
    const day = seps[lo - 1].textContent;
    if (pill.textContent !== day) pill.textContent = day;
    show('on');
  }
  const again = () => { seps = null; freshTo = 0; };
  const lookSoon = () => { if (!frame) frame = requestAnimationFrame(look); };
  const changed = new MutationObserver(() => { again(); lookSoon(); });

  function rest() {
    const left = lastAt + FLOAT_QUIET_MS - performance.now();
    if (left > 0) { timer = setTimeout(rest, left); return; }
    timer = 0;
    live = false;
    changed.disconnect();
    again();                                                 // holds no row that is gone
    show('off');
  }
  target.addEventListener('scroll', () => {
    const now = performance.now();
    run = held || now - inputAt <= FLOAT_INPUT_MS || (run && now - eventAt <= FLOAT_RUN_MS && now - inputAt <= FLOAT_FLING_MS);
    eventAt = now;
    if (!run) { if (live) lookSoon(); return; }
    if (!live) {
      live = true;
      again();
      changed.observe(target, { childList: true });
    }
    lastAt = now;
    if (!timer) timer = setTimeout(rest, FLOAT_QUIET_MS);
    lookSoon();
  }, { passive: true });
  target.addEventListener('scrollend', () => { eventAt = Math.min(eventAt, performance.now() - FLOAT_RUN_MS + FLOAT_END_MS); }, { passive: true });

  const input = (e) => { if (!e.touches || e.touches.length < 2) inputAt = performance.now(); };   // two fingers change the text size
  for (const type of ['touchmove', 'wheel', 'keydown']) target.addEventListener(type, input, { passive: true });
  /* the scroll bar: the press is seen, its release may not be, so a move without a button ends it too */
  target.addEventListener('pointerdown', (e) => { if (e.pointerType === 'mouse') held = true; }, { passive: true });
  const free = () => { held = false; };
  window.addEventListener('pointerup', free, { passive: true });
  window.addEventListener('pointercancel', free, { passive: true });
  window.addEventListener('blur', free);
  target.addEventListener('pointermove', (e) => { if (held && !e.buttons) free(); }, { passive: true });
  return el;
}
