/* Log lines about the speed, in a developer build only; temporary, to go out as a whole. Without `<html data-p1>`
 * (*SL{SpixiP1} === '1') nothing is installed and every function does nothing. A line goes out with console.warn and
 * holds only fixed words and numbers, never a text, an id or a name: p1Log tests that, and drops a line that does
 * not fit.
 * The logs name that console.warn by its line, spixi.bundle.js:47, and a pin reads the number: keep it there. */

const P1_TOKEN = /^[a-z0-9_.=-]{1,40}$/;
const P1_TAP_WINDOW = 2000;   // a tap longer ago than this is not the reason
const P1_FRAMES_MS = 600;     // how long the frames are counted after a change
const P1_SCROLL_IDLE = 150;   // a scroll is over after this time
const P1_JANK = 24;           // a gap above this is a lost frame

let p1On = null;              // decided one time
let p1Installed = false;
let p1Tap = -1;
let p1ShellName = 'shell';

function p1Enabled() {
  if (p1On === null) {
    try { p1On = typeof document !== 'undefined' && !!document.documentElement && document.documentElement.hasAttribute('data-p1'); } catch (e) { p1On = false; }
  }
  return p1On;
}

function p1Now() { return performance.now(); }

/** ms since the last tap, or -1. */
function p1SinceTap() {
  if (p1Tap < 0) return -1;
  const d = p1Now() - p1Tap;
  return d >= 0 && d <= P1_TAP_WINDOW ? Math.round(d) : -1;
}

/** Tests a line and sends it. */
export function p1Log(body) {
  if (!p1Enabled() || typeof body !== 'string') return;
  const toks = body.split(' ');
  if (toks.length > 16 || !toks.every((t) => P1_TOKEN.test(t))) return;
  console.warn('[P1] ' + body);
}

/** Counts frames for `ms` or until stop(); then done(n, drop, max). */
function p1Frames(ms, stop, done) {
  const t0 = p1Now();
  let last = t0, n = 0, drop = 0, max = 0;
  const tick = () => {
    const t = p1Now();
    const gap = t - last;
    last = t;
    n++;
    if (gap > P1_JANK) drop++;
    if (gap > max) max = gap;
    if (stop ? stop(t) : t - t0 >= ms) done(n, drop, Math.round(max));
    else requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
}

/** Starts the measures, one time. */
export function p1Install() {
  if (p1Installed || !p1Enabled()) return;
  p1Installed = true;
  try {
    const base = String(location.pathname || '').split('/').pop().replace(/\.html?$/i, '').toLowerCase().replace(/^ll_/, '');   // C# loads ll_<name>.html
    if (/^[a-z_]{1,40}$/.test(base)) p1ShellName = base;
  } catch (e) {}
  document.addEventListener('pointerdown', () => { p1Tap = p1Now(); }, true);
  try {
    if (typeof PerformanceObserver === 'function' && (PerformanceObserver.supportedEntryTypes || []).includes('longtask')) {
      new PerformanceObserver((list) => {
        for (const e of list.getEntries()) {
          if (e.duration >= 50) p1Log('shell longtask ' + p1ShellName + ' ms=' + Math.round(e.duration));
        }
      }).observe({ type: 'longtask', buffered: false });
    }
  } catch (e) {}
  let scrolling = false, s0 = 0, sLast = 0;
  document.addEventListener('scroll', () => {
    sLast = p1Now();
    if (scrolling) return;
    scrolling = true;
    s0 = sLast;
    p1Frames(0, (t) => t - sLast >= P1_SCROLL_IDLE, (n, drop, max) => {
      scrolling = false;
      p1Log('shell scroll ' + p1ShellName + ' ms=' + Math.round(sLast - s0) + ' n=' + n + ' drop=' + drop + ' max=' + max);
    });
  }, { capture: true, passive: true });
  const boot = () => p1Log('shell boot ' + p1ShellName + ' load=' + Math.round(p1Now()));
  if (document.readyState === 'complete') {
    let t = 0;
    try { const nav = performance.getEntriesByType('navigation')[0]; t = nav ? nav.loadEventStart : 0; } catch (e) {}
    if (t > 0) p1Log('shell boot ' + p1ShellName + ' load=' + Math.round(t)); else boot();
  } else {
    window.addEventListener('load', boot, { once: true });
  }
}

/** Right after a change on screen. `what` is a fixed word. */
export function p1Shown(what) {
  if (!p1Enabled() || !P1_TOKEN.test(what)) return;
  requestAnimationFrame(() => requestAnimationFrame(() => {
    p1Log('shell ' + what + ' first=' + p1SinceTap());
    p1Frames(P1_FRAMES_MS, null, (n, drop, max) => {
      p1Log('shell frames-' + what + ' n=' + n + ' drop=' + drop + ' max=' + max);
    });
  }));
}

/** For each command to C#: its name and the time since the tap. */
export function p1Sent(command) {
  if (!p1Enabled()) return;
  const m = /^ixian:([A-Za-z]+)/.exec(command);   // only the name, never what follows it
  if (m) p1Log('shell send ' + m[1].toLowerCase() + ' dt=' + p1SinceTap());
}

p1Install();
