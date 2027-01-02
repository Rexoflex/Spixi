/** The day of the messages at the top of a log, while the user scrolls. Put it into .c-chat-canvas beside the
 * scroller: createFloatDate({ target }) → div, hidden from a screen reader.
 * It says what the last date above the top says. It comes only with a scroll of the USER and goes FLOAT_QUIET_MS
 * after it; a scroll of the page itself (a new message) does not bring it. Where a real date stands at its place it
 * is not there.
 * It looks at most one time in a frame, and reads only the places of the dates, by halves. */
const FLOAT_QUIET_MS = 1000;    // from the last scroll to the fade
const FLOAT_INPUT_MS = 300;     // a scroll this soon after an input is the user's
const FLOAT_RUN_MS = 220;       // and so is the next one, when it follows within this time
const FLOAT_FLING_MS = 5000;    // for this long after the input
const FLOAT_END_MS = 100;       // and this close after a scrollend: when the page sets a place, one comes in the middle of a run
const FLOAT_FRESH_MS = 200;     // after this time a row above that changed its height is seen
const FLOAT_TOP = 8;            // the same as the inset in float-date.css
const FLOAT_GAP = 4;            // between it and a real date

export function createFloatDate({ target }) {
  const el = document.createElement('div');
  el.className = 'c-floatdate';
  el.setAttribute('aria-hidden', 'true');
  const pill = document.createElement('span');
  pill.className = 'c-datesep__pill';
  el.append(pill);

  let seps = null;                                           // the dates in order; read again when rows come or go
  let inputAt = -Infinity, held = false;                     // a finger or a button is down
  let run = false, eventAt = 0;                              // this scroll is the user's
  let live = false, lastAt = 0, frame = 0, timer = 0;
  let from = 0, to = 0, freshTo = 0;                         // between these two places the answer stays, until freshTo

  /* 'on' = there, 'off' = fades, 'same' = a real date stands there: gone at once */
  const show = (state) => { if (el.dataset.state !== state) el.dataset.state = state; };

  function look() {
    frame = 0;
    if (!live) return;
    const at = target.scrollTop, now = performance.now();
    /* No date came or went: ask again in the next frame, because a row can change its height after the last event. */
    if (at > from && at < to && now < freshTo) { lookSoon(); return; }
    if (!seps) seps = [...target.querySelectorAll('.c-datesep')];
    freshTo = now + FLOAT_FRESH_MS;
    const high = seps.length ? seps[0].firstElementChild.offsetHeight : 0;
    const enters = FLOAT_TOP + high + FLOAT_GAP, leaves = high + FLOAT_GAP - FLOAT_TOP;
    let lo = 0, hi = seps.length;                            // how many dates begin above the lower edge of the place
    let last = -Infinity, next = Infinity;                   // the last of them, and the first one below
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
    again();                                                 // keeps no row that is gone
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

  const input = (e) => { if (!e.touches || e.touches.length < 2) inputAt = performance.now(); };   // two fingers change the size of the text
  for (const type of ['touchmove', 'wheel', 'keydown']) target.addEventListener(type, input, { passive: true });
  /* The scroll bar: its release may not be seen, so a move without a button ends it too. */
  target.addEventListener('pointerdown', (e) => { if (e.pointerType === 'mouse') held = true; }, { passive: true });
  const free = () => { held = false; };
  window.addEventListener('pointerup', free, { passive: true });
  window.addEventListener('pointercancel', free, { passive: true });
  window.addEventListener('blur', free);
  target.addEventListener('pointermove', (e) => { if (held && !e.buttons) free(); }, { passive: true });
  return el;
}
