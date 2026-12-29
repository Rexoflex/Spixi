/**
 * c-toast — transient feedback card (docs/overlays-spec.md). NOT a modal
 * overlay: no scrim, no focus trap, never steals focus. One visible per host;
 * later toasts queue. One confirmation per action (#29) — never toast an
 * action that already confirms via button morph, navigation, or alert.
 *
 * showToast({ text, tone = 'info'|'success'|'error', duration,
 *             host = document.body, strings, whenSeen = false }) → dismiss()
 * whenSeen: another page can come over this one at any moment (a mini app). The toast waits until this page has been drawn for a
 *   while without a break, and a break starts its time anew: so it is there for its full time after the return. A page that is
 *   covered or left is not drawn, and its frames stop; where a page is drawn also behind another one, this is a toast like the others.
 * ★ S10 F5 (#1254): duration = max(3500, 55 ms × the text length) — a long sentence stays long enough to read;
 *   a caller's own `duration` is the floor instead of 3500; never more than TOAST_MAX_MS (12 s, #46 m-8).
 */
import { icon } from './icons.js';

const TONE_GLYPHS = { info: 'info-circle', success: 'check', error: 'alert-square-rounded' };

const toastHostState = new WeakMap(); // host → { current, queue }
const TOAST_MAX_MS = 12000;   // ★ S10 #46 m-8: a very long text never holds the queue past 12 s

export function showToast(opts = {}) {
  if (opts.whenSeen) {
    let dismiss = afterSeen(TOAST_CALM_MS, () => { dismiss = putToast(opts); });
    return () => dismiss();
  }
  return putToast(opts);
}

function putToast(opts) {
  const host = opts.host || document.body;
  let state = toastHostState.get(host);
  if (!state) { state = { current: null, queue: [] }; toastHostState.set(host, state); }
  if (state.current) {
    // queue discipline: collapse identical consecutive toasts, cap backlog at 2
    // (stale confirmations replaying for minutes help nobody — review finding)
    const last = state.queue[state.queue.length - 1];
    const dup = last && last.text === opts.text && last.tone === opts.tone;
    if (!dup) {
      state.queue.push(opts);
      if (state.queue.length > 2) state.queue.shift();
    }
    return () => { // dismiss handle for a queued toast: drop it from the queue
      const i = state.queue.indexOf(opts);
      if (i !== -1) state.queue.splice(i, 1);
    };
  }
  return presentToast(host, state, opts);
}

const TOAST_CALM_MS = 1000;    // drawn that long without a break: no page is about to come over it
const TOAST_BREAK_MS = 400;    // two frames that far apart: the page was away
/* runs `done` after `ms` of frames without a break → stop() */
function afterSeen(ms, done) {
  let left = ms, last = performance.now(), frame = 0;
  const step = () => {
    const now = performance.now(), gap = now - last;
    last = now;
    left = gap > TOAST_BREAK_MS || document.hidden ? ms : left - gap;
    if (left <= 0) done(); else frame = requestAnimationFrame(step);
  };
  frame = requestAnimationFrame(step);
  return () => cancelAnimationFrame(frame);
}

function presentToast(host, state, { text = '', tone = 'info', duration = 3500, whenSeen = false } = {}) {
  const shownMs = Math.min(TOAST_MAX_MS, Math.max(Number(duration) || 3500, 55 * String(text).length));   // ★ S10 F5 · #46 m-8 cap
  const el = document.createElement('div');
  el.className = 'c-toast';
  el.dataset.tone = tone;
  el.setAttribute('role', 'status');

  el.append(icon(TONE_GLYPHS[tone] || TONE_GLYPHS.info, { size: 20 }));
  const t = document.createElement('span');
  t.className = 'c-toast__text';
  t.textContent = text;
  el.append(t);

  host.append(el);
  state.current = el;

  // enter (double rAF so initial styles paint first — same as overlay.js)
  requestAnimationFrame(() => requestAnimationFrame(() => { el.dataset.open = ''; }));

  let removed = false;
  let exitFallback;
  const remove = () => {
    if (removed) return;
    removed = true;
    clearTimeout(exitFallback);
    el.remove();
    state.current = null;
    const next = state.queue.shift();
    if (next) presentToast(host, state, next);
  };
  const dismiss = () => {
    if (removed) return;
    stopTimer();
    if (el.dataset.open === undefined) { remove(); return; } // dismissed before it entered
    delete el.dataset.open;
    // reduced motion: durations are 0, transitionend may never fire — remove now
    // so the next queued toast isn't stuck behind the 400ms fallback
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) { remove(); return; }
    el.addEventListener('transitionend', (e) => { if (e.target === el) remove(); });
    exitFallback = setTimeout(remove, 400); // fallback if transitionend is lost
  };

  el.addEventListener('click', dismiss);
  const autoTimer = whenSeen ? 0 : setTimeout(dismiss, shownMs);
  const stopTimer = whenSeen ? afterSeen(shownMs, dismiss) : () => clearTimeout(autoTimer);
  return dismiss;
}
