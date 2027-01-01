/* The row above the transactions that tells how far the app has looked for the user's transactions. It reads the
 * heads of the blocks and does not download the chain, so its texts never say "sync".
 * The start of this run comes from C#, which keeps it: after a new start of the app the percent goes on. A 0 from C#
 * means "not known" and never 0 %: then the ring only turns. A tap opens the sheet "Missing a transaction?".
 * createScanProgress({ strings, onOpen }) → hidden until setScanProgress(el, { current, target, origin, strings });
 * scanProgressState(el) → { state, percent }; createScanRing / setScanRing make the ring. */
import { getStrings } from './strings-runtime.js';
import { icon } from './icons.js';
import { docLocale } from './timestamp.js';

/** A number from C#; '' , null, no number or below 0 give 0 = not known. */
function num(v) {
  const n = Number(v);
  return Number.isFinite(n) && n > 0 ? Math.floor(n) : 0;
}

/* ——— the ring, for the row and for the sheet ——— In the row it only shows that something moves, the number stands
 * beside it; in the sheet the number stands inside. */
export function createScanRing({ size = 20, stroke = 3, showPercent = false } = {}) {
  const NS = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(NS, 'svg');
  svg.setAttribute('viewBox', '0 0 ' + size + ' ' + size);
  svg.setAttribute('width', String(size));
  svg.setAttribute('height', String(size));
  svg.setAttribute('aria-hidden', 'true');
  svg.classList.add('c-scanring');

  const r = size / 2 - stroke / 2;
  const circumference = 2 * Math.PI * r;

  const track = document.createElementNS(NS, 'circle');
  track.setAttribute('class', 'c-scanring__track');
  track.setAttribute('cx', String(size / 2));
  track.setAttribute('cy', String(size / 2));
  track.setAttribute('r', String(r));
  track.setAttribute('fill', 'none');
  track.setAttribute('stroke-width', String(stroke));

  const arc = document.createElementNS(NS, 'circle');
  arc.setAttribute('class', 'c-scanring__arc');
  arc.setAttribute('cx', String(size / 2));
  arc.setAttribute('cy', String(size / 2));
  arc.setAttribute('r', String(r));
  arc.setAttribute('fill', 'none');
  arc.setAttribute('stroke-width', String(stroke));
  arc.setAttribute('stroke-linecap', 'round');
  arc.setAttribute('stroke-dasharray', String(circumference));
  arc.setAttribute('stroke-dashoffset', String(circumference));
  arc.setAttribute('transform', 'rotate(-90 ' + (size / 2) + ' ' + (size / 2) + ')');

  svg.append(track, arc);

  let label = null;
  if (showPercent) {
    label = document.createElementNS(NS, 'text');
    label.setAttribute('class', 'c-scanring__label');
    label.setAttribute('x', '50%');
    label.setAttribute('y', '50%');
    label.setAttribute('text-anchor', 'middle');
    label.setAttribute('dominant-baseline', 'central');
    svg.append(label);
  }
  svg._ring = { circumference, arc, label };
  return svg;
}

export function setScanRing(svg, { percent = 0, indeterminate = false } = {}) {
  if (!svg || !svg._ring) return svg;
  const { circumference, arc, label } = svg._ring;
  if (indeterminate) {
    svg.dataset.indeterminate = '';
    // a quarter of the ring; the stylesheet turns it
    arc.setAttribute('stroke-dashoffset', String(circumference * 0.75));
    if (label) label.textContent = '';
    return svg;
  }
  delete svg.dataset.indeterminate;
  const p = Math.max(0, Math.min(100, Number(percent) || 0));
  arc.setAttribute('stroke-dashoffset', String(circumference * (1 - p / 100)));
  if (label) label.textContent = p + '%';
  return svg;
}

/* ——— the row ——— */
export function createScanProgress({ strings = getStrings(), onOpen } = {}) {
  const el = document.createElement('section');
  el.className = 'c-scanprog';
  el.hidden = true;

  const btn = document.createElement('button');
  btn.type = 'button';
  btn.className = 'c-scanprog__row';
  if (onOpen) btn.addEventListener('click', onOpen);

  const ring = createScanRing({ size: 20, stroke: 3 });

  const text = document.createElement('span');
  text.className = 'c-scanprog__text';
  /* Only the TEXT is announced: C# sends a number each second, and a screen reader would read the whole row each
   * time. */
  text.setAttribute('aria-live', 'polite');
  text.textContent = strings.chainScanTitle || 'Checking for your transactions';

  /* A second line: that the app can be slower meanwhile, and how long it will take, when that can be told. It is not
   * announced, because it changes often. */
  const col = document.createElement('span');
  col.className = 'c-scanprog__col';
  const sub = document.createElement('span');
  sub.className = 'c-scanprog__sub';
  sub.hidden = true;
  col.append(text, sub);

  const pct = document.createElement('span');
  pct.className = 'c-scanprog__pct';
  pct.setAttribute('role', 'progressbar');
  pct.setAttribute('aria-valuemin', '0');
  pct.setAttribute('aria-valuemax', '100');
  pct.setAttribute('aria-label', strings.chainScanTitle || 'Checking for your transactions');

  const chev = document.createElement('span');
  chev.className = 'c-scanprog__chev';
  chev.setAttribute('aria-hidden', 'true');
  chev.append(icon('chevron-right', { size: 16 }));

  btn.append(ring, col, pct, chev);
  el.append(btn);
  el._parts = { btn, ring, text, pct, sub };
  el._eta = null;
  return el;
}

/* ——— the time that is left ——— The blocks come in groups with pauses, so the speed is taken over ETA_WINDOW_MS at
 * least; before that there is no time, and none below ETA_MIN_MS. From one hour on in whole hours, below that in
 * steps of 5 minutes, rounded up. */
export const ETA_WINDOW_MS = 5 * 60 * 1000;
const ETA_MIN_MS = 5 * 60 * 1000;
/* A target that grows slowly (new blocks) belongs to the same run; one that goes back or jumps further than this is
 * a new run, and so is a new start. */
const ETA_TARGET_JUMP = 1000;
const ETA_GAP_MS = 2 * 60 * 1000;   // C# sends when the height has changed; a longer pause means that the app slept

function unitText(n, unit) {
  try {
    return new Intl.NumberFormat(docLocale(), { style: 'unit', unit, unitDisplay: 'short' }).format(n);
  } catch {
    return n + (unit === 'hour' ? ' h' : ' min');
  }
}

/** The text for the time left, or '' when none is shown. */
export function formatScanEta(ms) {
  if (!(ms >= ETA_MIN_MS) || !Number.isFinite(ms)) return '';
  const min = ms / 60000;
  if (min < 60) {
    const m5 = Math.ceil(min / 5) * 5;
    if (m5 < 60) return unitText(m5, 'minute');
  }
  return unitText(Math.max(1, Math.round(min / 60)), 'hour');
}

/** Notes one step and gives the ms left, or null when that cannot be told yet. */
function etaSample(el, cur, tgt, org) {
  const now = Date.now();
  let e = el._eta;
  const last = e && e.samples[e.samples.length - 1];
  if (!e || e.org !== org || tgt < e.tgt || tgt - e.tgt > ETA_TARGET_JUMP || (last && now - last[0] > ETA_GAP_MS)) {
    e = el._eta = { org, tgt, samples: [] };   // a new run, or the app slept: the speed before says nothing
  }
  e.tgt = tgt;
  const s = e.samples;
  s.push([now, cur]);
  while (s.length > 1 && now - s[1][0] >= ETA_WINDOW_MS) s.shift();
  const [t0, c0] = s[0];
  const elapsed = now - t0;
  if (elapsed < ETA_WINDOW_MS || cur <= c0) return null;
  const rate = (cur - c0) / elapsed;            // blocks for each ms
  return (tgt - cur) / rate;
}

function setSlowLine(el, msLeft, strings) {
  const sub = el._parts && el._parts.sub;
  if (!sub) return;
  if (msLeft === undefined) {                   // not looking: no second line
    sub.hidden = true;
    sub.textContent = '';
    return;
  }
  const t = msLeft === null ? '' : formatScanEta(msLeft);
  sub.textContent = t
    ? (strings.chainScanSlowEta || 'About {t} left · Spixi may feel slower until this is done').split('{t}').join(t)
    : (strings.chainScanSlow || 'Spixi may feel slower until this is done');
  sub.hidden = false;
}

/** What the row shows, for the sheet. */
export function scanProgressState(el) {
  if (!el) return { state: 'done', percent: 100 };
  if (el.hidden) return { state: 'done', percent: 100 };
  return {
    state: el.dataset.state === 'unknown' ? 'unknown' : 'scanning',
    percent: Number(el.dataset.percent) || 0,
  };
}

export function setScanProgress(el, { current, target, origin, strings = getStrings() } = {}) {
  if (!el || !el._parts) return el;
  const { ring, text, pct } = el._parts;

  const cur = num(current);
  let tgt = num(target);
  const org = num(origin);

  /* The other devices can report a height far below our own. That is no target: it counts as not known. C# does the
   * same (SCAN_TARGET_STALE_MARGIN). */
  const TARGET_STALE_MARGIN = 16;
  /* our own "not known", to be told from the one of C# (below) */
  let clamped = false;
  if (tgt > 0 && cur > tgt + TARGET_STALE_MARGIN) { tgt = 0; clamped = true; }

  /* When is the app up to date? A device that has everything still reads one or two blocks less than the target for
   * some seconds, again and again. So the row comes at more than SHOW_LAG blocks and goes at HIDE_LAG. Which of the
   * two counts depends on whether it was LOOKING before, not on whether the row is seen: the row also shows while
   * nothing is known. */
  const SHOW_LAG = 20;
  const HIDE_LAG = 2;
  /* `wasScanning` stays through a moment in which the target is not known: with the state alone the next number
   * would be tested against SHOW_LAG, and the row would vanish while the app still looks. */
  const showing = el.dataset.state === 'scanning' || el.dataset.wasScanning !== undefined;
  if (cur > 0 && tgt > 0) {
    const lag = tgt - cur;
    if (lag <= (showing ? HIDE_LAG : SHOW_LAG)) {
      el.hidden = true;
      delete el.dataset.state;
      delete el.dataset.percent;
      delete el.dataset.wasScanning;   // up to date: the mark goes with the row
      el._eta = null;
      setSlowLine(el, undefined, strings);
      return el;
    }
  }

  // Not known: one of the two is 0.
  if (cur === 0 || tgt === 0) {
    el.hidden = false;
    el.dataset.state = 'unknown';
    /* A real "not known" from C# comes at each start of the app, before any number: it clears the mark. Our own (a
     * target that is not believed) comes in the middle of a run and keeps it. */
    if (!clamped) delete el.dataset.wasScanning;
    delete el.dataset.percent;
    setScanRing(ring, { indeterminate: true });
    /* Not "Connecting": this also shows while the app is connected. */
    text.textContent = strings.chainScanStarting || 'Starting the check';
    pct.textContent = '';
    pct.removeAttribute('aria-valuenow');
    setSlowLine(el, undefined, strings);         // no second line; the steps that were noted stay
    return el;
  }

  /* The height at which this run began, from C#. Without a possible one the height of now: then it starts at 0 %. */
  const base = (org > 0 && org < cur) ? org : cur;
  const span = tgt - base;
  const done = cur - base;
  const p = span > 0 ? Math.max(0, Math.min(99, Math.round((done / span) * 100))) : 0;

  el.hidden = false;
  el.dataset.state = 'scanning';
  el.dataset.wasScanning = '';        // stays while the target is not known (see `showing`)
  el.dataset.percent = String(p);
  setScanRing(ring, { percent: p });
  text.textContent = strings.chainScanTitle || 'Checking for your transactions';
  pct.textContent = p + '%';
  pct.setAttribute('aria-valuenow', String(p));
  setSlowLine(el, etaSample(el, cur, tgt, org), strings);
  return el;
}
