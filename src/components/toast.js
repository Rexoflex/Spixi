/** A short message at the edge of the page. It takes no focus; one shows at a time and the others wait. Never for
 * something that the page shows already. showToast({ text, tone: 'info' | 'success' | 'error', duration, host,
 * strings, whenSeen }) → a function that closes it.
 * A long text stays longer, TOAST_MAX_MS at most. whenSeen: another page can come over this one at any moment; the
 * message waits until this page was drawn for a while without a break, and starts anew after one. */
import { icon } from './icons.js';

const TONE_GLYPHS = { info: 'info-circle', success: 'check', error: 'alert-square-rounded' };

const toastHostState = new WeakMap(); // host → { current, queue }
const TOAST_MAX_MS = 12000;   // and never longer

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
    // The same text twice in a row is one; only two wait: an old message helps nobody.
    const last = state.queue[state.queue.length - 1];
    const dup = last && last.text === opts.text && last.tone === opts.tone;
    if (!dup) {
      state.queue.push(opts);
      if (state.queue.length > 2) state.queue.shift();
    }
    return () => { // one that still waits leaves the queue
      const i = state.queue.indexOf(opts);
      if (i !== -1) state.queue.splice(i, 1);
    };
  }
  return presentToast(host, state, opts);
}

const TOAST_CALM_MS = 1000;    // drawn for so long: nothing comes over it
const TOAST_BREAK_MS = 400;    // two frames so far apart: the page was away
/* Runs `done` after `ms` of frames without a break; returns a function that stops it. */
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
  const shownMs = Math.min(TOAST_MAX_MS, Math.max(Number(duration) || 3500, 55 * String(text).length));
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

  // two frames, so that the start is painted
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
    if (el.dataset.open === undefined) { remove(); return; } // closed before it came in
    delete el.dataset.open;
    // with reduced motion the end never comes
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) { remove(); return; }
    el.addEventListener('transitionend', (e) => { if (e.target === el) remove(); });
    exitFallback = setTimeout(remove, 400); // in case the end is not told
  };

  el.addEventListener('click', dismiss);
  const autoTimer = whenSeen ? 0 : setTimeout(dismiss, shownMs);
  const stopTimer = whenSeen ? afterSeen(shownMs, dismiss) : () => clearTimeout(autoTimer);
  return dismiss;
}
