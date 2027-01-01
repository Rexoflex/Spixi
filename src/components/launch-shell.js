/** launch-shell: the views before an account is open: welcome, create, restore, retry (the saved password failed).
 * The host (src/shells/launch.html) gives the callbacks and talks to C#; this file knows no bridge word.
 * Passwords stand only in the fields: never trimmed, never logged (no console call in this file), and emptied on
 * every way out of a form: back, success, a switch by C#, window pagehide.
 * A callback gets a one-shot ctrl (once-ctrl.js). Nothing is released by time: fail(text) shows an error, fail('')
 * only frees the form, because a native alert has spoken already. */
import { getStrings } from './strings-runtime.js';
import { icon } from './icons.js';
import { createTopbar } from './topbar.js';
import { createButton, setLoading, setSuccess } from './button.js';
import { createSheet, openSheet, closeSheet } from './sheet.js';
import { createAvatar } from './avatar.js';
import { passwordField, ENC_MIN } from './lock-shell.js';
import { settingsOptionSheet, languageNote } from './settings-shell.js';
import { LANGUAGES, createFlag } from './flags.js';
import { slideSubscreenIn, slideSubscreenOut, settleSubscreenSlide } from './subscreen-slide.js';
import { LEGAL_DOCS } from './legal-docs.js';   // generated from docs/legal by the bundle build
import { illoWelcomeLayer, illoRestore } from './illustrations.js';
import { onceCtrl } from './once-ctrl.js';

const launchState = new WeakMap(); // el → st

const LAUNCH_VIEWS = ['welcome', 'create', 'restore', 'retry'];
let legalSeq = 0;                                // a unique id for the legal line of each shell

/* —— view plumbing ———————————————————————————————————————————— */

/* The one place that changes the view and reports it. C# handles the hardware back button and must know which view
 * is up, so every change is reported from here, whatever caused it.
 * `silent` is for a switch that C# itself asked for. The report goes out after the switch and is fenced: a host that
 * throws must not hold the user on the old view. */
function show(st, view, silent) {
  const changed = st.view !== view;
  const prev = st.view;
  st.view = view;
  st.root.dataset.view = view;
  if (changed && prev === 'welcome') { try { if (st.leaveWelcome) st.leaveWelcome(); } catch { /* decoration only — never block the switch */ } }
  const reveal = () => { for (const [name, node] of Object.entries(st.views)) node.hidden = name !== view; };
  /* On a phone create and restore slide over welcome and back (subscreen-slide.js; desktop and reduced motion get
   * the plain swap from the stylesheet). The first view and a detached root swap at once. Welcome stays visible
   * under a form that enters and is made visible before a form leaves. A new switch first ends the slide that still
   * runs. */
  /* create opens on step 1 each time; the nickname stays, the passwords were emptied on the way out */
  if (changed && view === 'create' && st.createGoStep && st.createStep !== 1) st.createGoStep(1, { animate: false, focus: false });
  const prevNode = prev ? st.views[prev] : null;
  const nextNode = st.views[view];
  if (changed && prevNode && nextNode && st.root.isConnected) {
    settleSubscreenSlide(st.root);
    if (prev === 'welcome') {
      nextNode.hidden = false;
      slideSubscreenIn(st.root, nextNode, reveal, { positioned: 'host', append: false });
    } else if (view === 'welcome') {
      st.views.welcome.hidden = false;
      slideSubscreenOut(st.root, prevNode, reveal, { positioned: 'host' });
    } else {
      reveal();
    }
  } else {
    reveal();
  }
  /* Desktop has no slide. Only welcome → create plays an entrance there: the card fades in and its rows move in
   * (launch-form.css, data-arrive). Restore swaps at once. */
  if (changed && prev === 'welcome' && view === 'create' && nextNode && st.root.isConnected && onDesktop() && nextNode.classList.contains('c-launch__form')) {
    clearTimeout(nextNode._arriveT);   // a quick second entry gets its whole entrance
    nextNode.setAttribute('data-arrive', '');
    nextNode._arriveT = setTimeout(() => nextNode.removeAttribute('data-arrive'), 400);   // > 220 ms
  }
  if (changed && !silent && st.opts && st.opts.onViewChange) {
    try { st.opts.onViewChange(view); } catch { /* report only — never block the switch */ }
  }
  if (changed) {
    /* on desktop the first field takes the focus; a phone would open its keyboard over the art */
    if (prev && onDesktop()) {
      if (view === 'create' && st.focusCreate) st.focusCreate();
      if (view === 'restore' && st.focusRestore) st.focusRestore();
    }
    if (st.rings) guardRingsSoon(st);
  }
}

/* Back from step 2 of create goes to step 1 and keeps the values. C# knows create as ONE level: its back button has
 * already set its own view to welcome, so `create` is reported again, and the next back leaves. Returns true when it
 * used the back. */
function createStepBack(st) {
  if (st.view !== 'create' || st.createStep !== 2 || !st.createGoStep) return false;
  /* while the account is being made the user stays on step 2: the back is used up, nothing moves */
  if (!st.createBusy) st.createGoStep(1);
  if (st.opts && st.opts.onViewChange) {
    try { st.opts.onViewChange('create'); } catch { /* report only */ }
  }
  return true;
}

const errLine = () => {
  const err = document.createElement('p');
  err.className = 'c-lock__error';               // the error look of the lock screen
  err.setAttribute('role', 'alert');
  err.hidden = true;
  return err;
};

/* Small builders. Everything is made with createElement and textContent: the nickname and the name of the backup
 * file are text that a person typed or another app gave. */

const mk = (tag, cls, text) => {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text != null) e.textContent = text;
  return e;
};
/* {name} / {n} / {total} fill — the value lands in a text node, never in markup */
const fillIn = (s, map) => String(s).replace(/\{(\w+)\}/g, (m, k) => (k in map ? String(map[k]) : m));
/* The same fill as nodes: a value that is a Node lands as that node, every other piece as text. Nothing is parsed as
 * markup, and a translation may put {name} anywhere. */
const fillNodes = (s, map) => String(s).split(/(\{\w+\})/).filter(Boolean).map((part) => {
  const k = /^\{(\w+)\}$/.exec(part);
  const val = k && k[1] in map ? map[k[1]] : part;
  return val instanceof Node ? val : document.createTextNode(String(val));
});
/* a phone and a computer have different words: two keys, chosen by data-desktop */
const onDesktop = () => typeof document !== 'undefined' && document.documentElement.hasAttribute('data-desktop');
/* A tablet has the phone layout (no data-desktop) but is no "phone": only the word follows. iPadOS calls itself
 * Macintosh and has touch; an Android tablet has no "Mobile" in its user agent. */
const onTablet = () => {
  if (typeof navigator === 'undefined') return false;
  const u = String(navigator.userAgent || '');
  return /iPad/.test(u) || (/Macintosh/.test(u) && navigator.maxTouchPoints > 1) || (/Android/.test(u) && !/Mobile/.test(u));
};
const deviceWords = () => onDesktop() || onTablet();
/* an Enter that closes an IME composition is not a submit */
const imeBusy = (e) => !!(e && (e.isComposing || e.keyCode === 229));

/* An error line with a glyph. The text has its own span, so that the glyph does not count as text. */
function launchErrLine() {
  const err = errLine();
  err.classList.add('c-launch__ferr');
  const glyph = icon('alert-square-rounded', { size: 16 });   // warnings and field errors have this glyph; the "i" is for information
  glyph.setAttribute('aria-hidden', 'true');
  const msg = mk('span', 'c-launch__ferr-text');
  err.append(glyph, msg);
  err.setMessage = (text) => { msg.textContent = text || ''; err.hidden = !text; };
  return err;
}

/* The field with a floating label. It wraps the shared input (passwordField with its eye, or the nickname) and adds
 * only the look. The label stands in the place of the placeholder and floats up when there is a value or the focus. */
function launchField({ input, label, end = [] }) {
  const field = mk('div', 'c-launch__field');
  const main = mk('label', 'c-launch__field-main');
  const lab = mk('span', 'c-launch__field-label', label);
  input.placeholder = '';
  input.classList.add('c-launch__field-input');
  main.append(lab, input);
  const endEl = mk('div', 'c-launch__field-end');
  const ok = mk('span', 'c-launch__field-ok');
  ok.setAttribute('aria-hidden', 'true');
  ok.hidden = true;
  ok.append(icon('check', { size: 14 }));
  endEl.append(ok, ...end);
  field.append(main, endEl);
  const sync = () => field.toggleAttribute('data-empty', !input.value);
  input.addEventListener('input', sync);
  input.addEventListener('focus', () => field.setAttribute('data-focus', ''));
  input.addEventListener('blur', () => field.removeAttribute('data-focus'));
  sync();
  return {
    field, input, sync,
    setOk: (on) => { ok.hidden = !on; },
    setError: (on) => field.toggleAttribute('data-error', !!on),
  };
}

/* The level of the strength bar: the length, and one more for a long phrase with spaces. It only advises; the
 * minimum length ENC_MIN is what holds the button. */
function launchStrength(pw) {
  const n = String(pw || '').length;
  if (!n) return 0;
  let s = n < ENC_MIN ? 1 : n < 14 ? 2 : n < 18 ? 3 : 4;
  if (n >= 16 && /\s/.test(pw) && s < 4) s += 1;   // a long phrase with spaces
  return s;
}

/* The photo. Step 1: a button that opens the picker of the system. Step 2: the same photo, smaller, with the lock,
 * or the initial avatar when there is no photo. */
function launchPhoto({ small = false }) {
  const b = mk(small ? 'div' : 'button', 'c-launch__photo');
  if (small) b.dataset.size = 'sm';
  else b.type = 'button';
  const ring = mk('span', 'c-launch__photo-ring');
  const img = mk('span', 'c-launch__photo-img');
  ring.append(img);
  const badge = mk('span', 'c-launch__badge');
  badge.setAttribute('aria-hidden', 'true');
  b.append(ring, badge);
  return { el: b, img, badge };
}

/* The rings in two corners: one static layer for the whole shell, drawn by rule and not animated. viewBox 0 0 100
 * 100; `tr` has its centre just outside the top right corner, `bl` outside the bottom left. */
const RINGS = {
  tr: { cx: 107.7, cy: -7.7, radii: [18, 26, 34, 42, 50, 58, 66, 74, 82], a0: 84, a1: 186, seed: 7 },
  bl: { cx: -8, cy: 108, radii: [16, 24, 32, 40, 48, 56, 64, 72], a0: 264, a1: 366, seed: 11 },
};
function ringRand(seed) {
  return function () {
    seed |= 0; seed = (seed + 0x6D2B79F5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
function ringPaths({ cx, cy, radii, a0, a1, seed }) {
  const r = ringRand(seed);
  const p1 = r() * 6.28, p2 = r() * 6.28, p3 = r() * 6.28;
  const rmax = radii[radii.length - 1];
  return radii.map((R, i) => {
    const k = 0.55 + 0.45 * (R / rmax);           // the wobble grows outward; rings never cross
    const drift = i * 0.11;
    let d = '';
    for (let a = a0; a <= a1 + 0.001; a += 2) {
      const t = (a * Math.PI) / 180;
      const w = k * (0.9 * Math.sin(3 * t + p1 + drift) + 0.6 * Math.sin(5 * t + p2 - drift) + 0.35 * Math.sin(9 * t + p3));
      d += (d ? 'L' : 'M') + (cx + (R + w) * Math.cos(t)).toFixed(2) + ' ' + (cy + (R + w) * Math.sin(t)).toFixed(2);
    }
    return d;
  });
}
function ringsSvg(kind) {
  const ns = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(ns, 'svg');
  svg.setAttribute('viewBox', '0 0 100 100');
  svg.setAttribute('preserveAspectRatio', 'none');
  svg.setAttribute('aria-hidden', 'true');
  svg.setAttribute('focusable', 'false');
  svg.setAttribute('class', 'c-launch__rings-' + kind);
  for (const d of ringPaths(RINGS[kind])) {
    const p = document.createElementNS(ns, 'path');
    p.setAttribute('d', d);
    svg.append(p);
  }
  return svg;
}

/* The rings that must hide because their line would cross content. Each ring is tested alone, so the inner rings
 * stay when the outer ones touch a wide button. A ring never moves; a hidden one fades (launch-form.css). Without a
 * layout (jsdom) every box is empty and every ring stays.
 * launchRingQuiet(kind, svgRect, boxes) → the indexes of the rings to hide. */
export function launchRingQuiet(kind, rect, boxes) {
  const g = RINGS[kind];
  if (!g || !rect || !(rect.width > 0)) return [];
  const sx = rect.width / 100, sy = rect.height / 100;
  const cx = rect.left + g.cx * sx, cy = rect.top + g.cy * sy;
  const tol = 1.85 * sx + 0.7 + 3;               // max wobble (ringPaths: 0.9 + 0.6 + 0.35) + half the 1.4 px stroke + 3 px air
  const out = [];
  g.radii.forEach((r, i) => {
    const R = r * sx;
    const crosses = (boxes || []).some((q) => {
      if (!(q.width > 0 && q.height > 0)) return false;
      const near = Math.hypot(Math.max(q.left - cx, 0, cx - q.right), Math.max(q.top - cy, 0, cy - q.bottom));
      const far = Math.hypot(Math.max(Math.abs(q.left - cx), Math.abs(q.right - cx)), Math.max(Math.abs(q.top - cy), Math.abs(q.bottom - cy)));
      return near <= R + tol && far >= R - tol;   // the circle of radius R passes through the box
    });
    if (crosses) out.push(i);
  });
  return out;
}
/* the content boxes the guard keeps the rings off (viewport rects) */
function ringBoxes(st) {
  const root = st.root, rings = st.rings;
  const shown = (e) => { for (let x = e; x && x !== root; x = x.parentElement) if (x.hidden) return false; return true; };
  const boxes = [];
  const tw = document.createTreeWalker(root, 4 /* NodeFilter.SHOW_TEXT */);
  let n;
  while ((n = tw.nextNode())) {
    const p = n.parentElement;
    if (!n.nodeValue.trim() || !p || rings.contains(p) || !shown(p)) continue;
    const r = document.createRange();
    r.selectNodeContents(n);
    for (const q of r.getClientRects ? r.getClientRects() : []) boxes.push(q);
  }
  root.querySelectorAll('button, input, .c-launch__field, .c-launch__tag, .c-launch__banner, .c-launch__photo, .c-launch__hero-illo, .c-launch__progress, .c-launch__pill')
    .forEach((e) => { if (shown(e)) boxes.push(e.getBoundingClientRect()); });
  return boxes.map((q) => ({ left: q.left, top: q.top, right: q.right, bottom: q.bottom, width: q.width, height: q.height }));
}
/** The guard's inputs for one shell, for a render harness: { boxes, tr, bl } (viewport rects). */
export function launchRingGeometry(el) {
  const st = launchState.get(el);
  if (!st || !st.rings) return null;
  const rect = (k) => { const svg = st.rings.querySelector('.c-launch__rings-' + k); if (!svg) return null; const b = svg.getBoundingClientRect(); return { left: b.left, top: b.top, width: b.width, height: b.height }; };
  return { boxes: ringBoxes(st), tr: rect('tr'), bl: rect('bl') };
}
function guardRings(st) {
  const root = st.root;
  const rings = st.rings;
  if (!root || !rings || !root.isConnected) return;
  const boxes = ringBoxes(st);
  const allQuiet = [];
  for (const kind of ['tr', 'bl']) {
    const svg = rings.querySelector('.c-launch__rings-' + kind);
    if (!svg) continue;
    const hide = launchRingQuiet(kind, svg.getBoundingClientRect(), boxes);
    const paths = svg.querySelectorAll('path');
    paths.forEach((p, i) => p.toggleAttribute('data-quiet', hide.includes(i)));
    if (paths.length && hide.length === paths.length) allQuiet.push(kind);
  }
  if (allQuiet.length) rings.dataset.quiet = allQuiet.join(' ');   // every ring of the set is hidden; only for information
  else delete rings.dataset.quiet;
}
/* With two columns (desktop, 900 px and wider) the card of step 1 stands where the centred card of step 2 stands, so
 * the step change moves nothing. Restore and retry are centred without their error lines, so an error lets the card
 * grow downward only.
 * The height of the rows depends on the width and the fonts: it is cached for these, and a change of the window
 * height needs no new measure. On step 1 with no cache, step 2 is laid out out of flow for one read, and step 1 with
 * its focused field is never hidden. The result is --launch-card-top on the view (launch.html). */
const twoColumn = () => onDesktop() && typeof matchMedia === 'function' && matchMedia('(min-width: 900px)').matches;
const isShown = (e, top) => { for (let x = e; x && x !== top; x = x.parentElement) if (x.hidden) return false; return true; };
function quietPx(e) {
  const cs = getComputedStyle(e);
  if (cs.position === 'absolute' || cs.position === 'fixed') return 0;   // the line for screen readers only takes no room
  const par = e.parentElement;
  const sib = par && [...par.children].some((c) => c !== e && !c.hidden);
  const gap = sib ? (parseFloat(getComputedStyle(par).rowGap) || 0) : 0;
  return e.offsetHeight + (parseFloat(cs.marginTop) || 0) + (parseFloat(cs.marginBottom) || 0) + gap;
}
function cardRows(v) {
  const bar = v.querySelector(':scope > .c-topbar');
  const p1 = v.querySelector('.c-launch__step[data-step="1"]'), p2 = v.querySelector('.c-launch__step[data-step="2"]');
  if (!bar) return 0;
  const quiet = (region) => { let q = 0; for (const e of region.querySelectorAll('.c-launch__ferr, .c-launch__honest')) if (isShown(e, v)) q += quietPx(e); return q; };
  if (!p2 || !p2.hidden) {                       // restore / retry, or create with step 2 on screen
    const foot = p2 ? p2.querySelector('.c-launch__footer') : v.querySelector(':scope > .c-launch__footer');
    return foot ? foot.getBoundingClientRect().bottom - bar.getBoundingClientRect().top - quiet(p2 || v) : 0;
  }
  const f1 = p1 && p1.querySelector('.c-launch__fields');
  const parts = [p2.querySelector('.c-launch__fields'), p2.querySelector('.c-launch__footer')];
  if (!f1 || parts.some((x) => !x)) return 0;
  const head = f1.getBoundingClientRect().top - bar.getBoundingClientRect().top;   // rows 2–3 (topbar + progress) are shared
  p2.hidden = false;
  parts.forEach((x) => { x.style.position = 'absolute'; x.style.visibility = 'hidden'; });
  const rows = head + parts[0].offsetHeight + parts[1].offsetHeight - quiet(p2);
  parts.forEach((x) => { x.style.position = ''; x.style.visibility = ''; });
  p2.hidden = true;
  return rows;
}
function fitCard(st) {
  const v = st.views[st.view];
  if (!v || !v.classList.contains('c-launch__form') || !v.clientHeight || !twoColumn()) return;
  const fonts = document.fonts ? document.fonts.status : '';
  const key = [st.view, v.clientWidth, v.clientHeight, fonts].join('|');
  const keys = st.cardKeys || (st.cardKeys = {});
  if (keys[st.view] === key) return;
  const rowKey = [st.view, v.clientWidth, fonts].join('|');
  const cache = st.cardRows || (st.cardRows = {});
  let rows = cache[rowKey];
  if (rows === undefined) {
    rows = cardRows(v);
    if (rows > 0) cache[rowKey] = rows;
  }
  if (!(rows > 0)) return;
  const cs = getComputedStyle(v);
  const room = v.clientHeight - (parseFloat(cs.paddingTop) || 0) - (parseFloat(cs.paddingBottom) || 0);
  v.style.setProperty('--launch-card-top', Math.max(0, Math.floor((room - rows) / 2)) + 'px');
  keys[st.view] = key;
}

/* after a switch: now (static layouts) and once the slide / step motion has settled */
function guardRingsSoon(st) {
  const run = () => {
    try { fitCard(st); } catch { /* layout only */ }   // the card first: the rings read its boxes
    try { if (st.fitWelcome) st.fitWelcome(); } catch { /* the welcome's measure only */ }
    try { guardRings(st); } catch { /* decoration only — never block a switch */ }
  };
  if (typeof requestAnimationFrame === 'function') requestAnimationFrame(run);
  clearTimeout(st.ringsT);
  st.ringsT = setTimeout(run, 320);
}

const textInput = ({ label, name }) => {
  const input = document.createElement('input');
  input.type = 'text';
  input.className = 'c-launch__input';
  input.autocomplete = 'off';
  input.spellcheck = false;
  input.placeholder = label;
  input.setAttribute('aria-label', label);
  if (name) input.dataset.field = name;
  return input;
};

/* —— welcome —— */

function hostEl(st) {
  // root is null when openLegalDoc uses this file with no launch view
  return st.opts.host || (st.root && st.root.closest('.demo-phone')) || undefined;
}

/* One list for both language pickers (flags.js). A language with no dictionary is not listed: the pick would
 * translate only the texts of C#. */
const LAUNCH_LANGS = LANGUAGES;

/* Languages that C# ships and the pages do not have yet. C# takes the language of the system at the first start, so
 * the saved code can be one that the picker does not offer. It then gets a row of its own (here with a label, else
 * the plain code) and the sheet says that the pages stay English. Without the row the first tap would change the
 * language unasked. Empty today. */
const PENDING_LANGS = [];
/* list + the current code when it isn't in `base` (unknown → raw-code label) */
function launchLangList(base, code) {
  if (!code || base.some((l) => l.code === code)) return base;
  return base.concat([PENDING_LANGS.find((l) => l.code === code) || { code, label: code, flag: '' }]);
}

function buildWelcome(st) {
  const { opts } = st;
  const strings = st.strings;
  const v = document.createElement('div');
  v.className = 'c-launch__welcome';
  v.dataset.theme = 'dark';                      // the welcome is dark in both themes

  // The language pill. Its sheet is the one of the settings and stands on the host, outside the dark part.
  const top = document.createElement('div');
  top.className = 'c-launch__top';

  const offered = (opts.languages && opts.languages.length) ? opts.languages : LAUNCH_LANGS;
  st.language = opts.language || offered[0].code;
  // a saved language that is not offered still gets a row, shown as chosen
  const languages = launchLangList(offered, st.language);
  const langHint = () => (offered.some((l) => l.code === st.language)
    ? undefined
    : (strings.languagePending
      || 'Your system language is set for Spixi, but this interface is still shown in English. Its translation is on the way.'));
  const langPill = document.createElement('button');
  langPill.type = 'button';
  langPill.className = 'c-launch__pill';
  langPill.setAttribute('aria-haspopup', 'dialog');
  const langFlag = document.createElement('span');
  langFlag.className = 'c-launch__pill-flag';
  langFlag.setAttribute('aria-hidden', 'true');
  const langLabel = document.createElement('span');
  langLabel.className = 'c-launch__pill-label';
  const syncLang = () => {
    const cur = languages.find((l) => l.code === st.language) || languages[0];
    /* The same function as in the rows of the picker: Windows cannot draw a flag emoji, so a plain emoji here would
     * show letters. */
    const flagEl = cur.flag ? createFlag(cur.flag) : null;
    langFlag.replaceChildren();
    if (flagEl) langFlag.append(flagEl);
    langFlag.hidden = !flagEl;
    langLabel.textContent = cur.label;
    langPill.setAttribute('aria-label', (strings.language || 'Language') + ': ' + cur.label);
  };
  syncLang();
  langPill.append(langFlag, langLabel, icon('chevron-down', { size: 16 }));
  langPill.addEventListener('click', () => {
    settingsOptionSheet({
      title: strings.language || 'Language',
      hint: langHint(),                          // only when the saved language is not offered
      // The note about the machine translation, with its report link; not for English and not for a language that is
      // not offered. A pick loads the page again, so the note is always in the language on screen.
      note: languageNote({
        code: st.language, hidden: !offered.some((l) => l.code === st.language), strings,
        onReport: opts.onReportTranslation,
      }),
      options: languages.map((l) => ({ value: l.code, label: l.label, flag: l.flag })),
      current: st.language,
      host: hostEl(st),
      strings,
      commit: (code, ctrl) => {
        // C# saves the language and loads the page again
        try { if (opts.onLanguage) opts.onLanguage(code); } catch { /* pref */ }
        ctrl.done();
      },
      onPicked: (o) => { if (o) { st.language = o.value; syncLang(); } },
    });
  });

  /* A globe and the word "Language" under the pill, for a user who cannot read the current language. Hidden for a
   * screen reader: the label of the pill says it. */
  const lang = document.createElement('div');
  lang.className = 'c-launch__lang';
  const caption = document.createElement('span');
  caption.className = 'c-launch__lang-caption';
  caption.setAttribute('aria-hidden', 'true');
  caption.append(icon('world', { size: 14 }), mk('span', null, strings.language || 'Language'));
  lang.append(langPill, caption);
  top.append(lang);
  v.append(top);

  /* The scenes: one layer behind the view (illoWelcomeLayer: the sky, the land, the peeks, the things). It follows
   * the slide and the finger by --p (0 … 3); fitWelcome sets its scale and its place. */
  const scenes = illoWelcomeLayer();
  v.prepend(scenes);
  /* At rest --p holds the slide and the sheet moves the layers. --p is inherited, so one write of it makes the engine
     work out the style of the whole drawing again (654 elements) and paint it again: a drag never writes it. The
     finger moves the few layers directly; the sheet has them back at the release. */
  const layers = [...scenes.querySelectorAll('.wl-m')];
  const moveScenes = (p) => {
    for (const el of layers) el.style.transform = '';
    scenes.style.setProperty('--p', String(p));
  };
  const dragScenes = (p) => {
    for (const el of layers) el.style.transform = 'translate3d(calc(var(--w) * ' + -p * (el.style.getPropertyValue('--f') || 1) + '), 0, 0)';
  };

  // — carousel: the text of the four slides;
  //   swipe + dots + arrows + gentle autoplay —
  const car = document.createElement('div');
  car.className = 'c-launch__carousel';
  const track = document.createElement('div');
  track.className = 'c-launch__track';
  car.append(track);

  const defs = [
    {
      title: strings.slide1Title2 || 'Private chat. No phone number.',
      copy: strings.slide1Copy3 || 'Sign up with a nickname. No email, no ID, nothing personal.',
    },
    {
      /* the words speak of the encryption of a chat only and say nothing about servers */
      title: strings.slide2Title4 || 'Encrypted chats.',
      copy: strings.slide2Copy3 || 'Post-quantum encrypted on your device and sent peer to peer.',
    },
    {
      /* the wording rule of the app stores: say IXI, never "money", and do not promise "instant" */
      title: strings.slide3Title || 'Send IXI like a message.',
      copy: strings.slide3Copy || 'A private IXI wallet lives inside every chat. Send and request IXI in a tap.',
    },
    {
      title: strings.slide4Title3 || 'Play together.',
      copy: strings.slide4Copy3 || 'Mini apps like Blitz Chess open right in your chats.',
    },
  ];
  const slides = defs.map((s, i) => {
    const slide = document.createElement('div');
    slide.className = 'c-launch__slide';
    slide.setAttribute('role', 'group');
    slide.setAttribute('aria-label', (i + 1) + ' / ' + defs.length);
    const h = document.createElement('h1');
    h.className = 'c-launch__slide-title';
    h.textContent = s.title;
    const p = document.createElement('p');
    p.className = 'c-launch__slide-copy';
    p.textContent = s.copy;
    slide.append(h, p);
    track.append(slide);
    return slide;
  });

  // dots (tablist; ←/→ keyboard)
  const dots = document.createElement('div');
  dots.className = 'c-launch__dots';
  dots.setAttribute('role', 'tablist');
  dots.setAttribute('aria-label', strings.introPages || 'Introduction');
  const dotBtns = defs.map((s, i) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'c-launch__dot';
    b.setAttribute('role', 'tab');
    b.setAttribute('aria-label', s.title);
    b.addEventListener('click', () => { pauseAuto(); go(i); });
    dots.append(b);
    return b;
  });
  dots.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowRight') { pauseAuto(); go(st.slide + 1); dotBtns[st.slide].focus(); }
    if (e.key === 'ArrowLeft') { pauseAuto(); go(st.slide - 1); dotBtns[st.slide].focus(); }
  });

  st.slide = 0;
  /* The fade at the sides shows only while the track moves: at rest the text is 8 px from the edge and a fade would
   * touch it. data-moving comes with the move and goes at transitionend, or after the time below. None with reduced
   * motion. */
  let movingT = 0;
  const stopMoving = () => { clearTimeout(movingT); car.removeAttribute('data-moving'); };
  track.addEventListener('transitionend', (e) => { if (e.target === track) stopMoving(); });
  const go = (i) => {
    st.slide = Math.max(0, Math.min(defs.length - 1, i));
    const tf = 'translateX(' + (st.slide * -100) + '%)';
    if (track.style.transform !== tf && v.isConnected
      && !(typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches)) {
      car.setAttribute('data-moving', '');
      clearTimeout(movingT);
      movingT = setTimeout(stopMoving, 600);       // transitionend can stay away; longer than --duration-300
    }
    track.style.transform = tf;
    moveScenes(st.slide);
    scenes.dataset.slide = String(st.slide);
    slides.forEach((s, k) => s.setAttribute('aria-hidden', String(k !== st.slide)));
    dotBtns.forEach((b, k) => {
      b.setAttribute('aria-selected', String(k === st.slide));
      b.tabIndex = k === st.slide ? 0 : -1;      // roving tabindex
    });
  };

  // Autoplay: the next slide every 7 s, from the last back to the first. None with reduced motion; it ends when the
  // shell leaves the document.
  /* A dot, an arrow key or a swipe only pauses it: after 15 s without input it goes on. Create and Restore end it. */
  let autoTimer = null, resumeT = 0, autoOn = false;
  const AUTO_MS = 7000, RESUME_MS = 15000;      // reading time · the pause
  const tick = () => {
    if (!v.isConnected) { stopAuto(); return; }
    if (st.view === 'welcome' && !drag) go((st.slide + 1) % defs.length);
  };
  const runAuto = () => { clearInterval(autoTimer); autoTimer = setInterval(tick, AUTO_MS); };
  const stopAuto = () => { autoOn = false; clearInterval(autoTimer); autoTimer = null; clearTimeout(resumeT); resumeT = 0; };
  /* Focus inside the carousel from the keyboard or a screen reader holds the pause with no timer (WCAG 2.2.2); when
   * it leaves, the 15 s start. A tap on a dot also gives focus and does not hold it: the last input tells the two
   * apart. A pointer counts for 1 s only, because a screen reader can make a pointer event too. */
  let ptrAt = 0;
  const ptrNow = () => ptrAt > 0 && performance.now() - ptrAt < 1000;   // performance.now: the clock of the device can jump
  const inCar = (n) => !!n && (car.contains(n) || dots.contains(n));
  const pauseAuto = () => {
    if (!autoOn) return;
    clearInterval(autoTimer); autoTimer = null;
    clearTimeout(resumeT); resumeT = 0;
    if (!ptrNow() && inCar(document.activeElement)) return;   // held: focusout starts the timer
    resumeT = setTimeout(() => { resumeT = 0; if (!autoOn) return; tick(); if (autoOn) runAuto(); }, RESUME_MS);
  };
  const reduced = typeof matchMedia === 'function'
    && matchMedia('(prefers-reduced-motion: reduce)').matches;
  // All views are built at the start, so the timer runs only when the shell starts on welcome.
  if (!reduced && (st.opts.view || 'welcome') === 'welcome') { autoOn = true; runAuto(); }
  /* any further touch / key on the welcome while paused re-arms the one resume timer (not the 7 s run) */
  v.addEventListener('pointerdown', () => { ptrAt = performance.now(); }, true);
  v.addEventListener('keydown', () => { ptrAt = 0; }, true);
  v.addEventListener('pointerdown', () => { if (resumeT) pauseAuto(); });
  v.addEventListener('keydown', () => { if (resumeT) pauseAuto(); });
  const onFocusIn = () => {                        // only a user's focus lands here: go() never moves focus
    if (!autoOn || ptrNow()) return;
    clearInterval(autoTimer); autoTimer = null;
    clearTimeout(resumeT); resumeT = 0;
  };
  const onFocusOut = (e) => { if (autoOn && !autoTimer && !inCar(e.relatedTarget)) pauseAuto(); };
  for (const n of [car, dots]) { n.addEventListener('focusin', onFocusIn); n.addEventListener('focusout', onFocusOut); }
  st.stopAuto = stopAuto;
  st.els.carousel = car;

  /* The one measure of the welcome. The title stands on one line for the four slides (--wl-room = the room above the
   * longest text); the scenes stand on it (--ty) and fill the space up to the pill (--k = px of one scene unit, --w
   * = the width of the stage).
   * With less room: the tighter spacing (data-compact 1), then the sky and the land only (data-bare), then the
   * tightest text (data-compact 2). Under 480 px high the peeks stand beside the text (data-land). When the inputs
   * did not move, nothing is written. */
  const SCENE_FLOOR = 72;                        // sanctioned: px — under this the scene is noise
  let fitKey = '';
  const roomKey = () => [v.dataset.compact || '0', v.clientWidth, v.clientHeight, car.clientWidth, car.clientHeight,
    (typeof document !== 'undefined' && document.fonts) ? document.fonts.status : ''].join('|');
  st.fitWelcome = () => {
    if (!car.clientWidth || roomKey() === fitKey) return;   // not laid out, or nothing moved
    const room = () => car.clientHeight - Math.max(...slides.map((sl) => [...sl.children].reduce((n, x) => n + x.getBoundingClientRect().height, 8)));
    const setLevel = (n) => { if (n) v.dataset.compact = String(n); else delete v.dataset.compact; };
    setLevel(0);
    const r0 = room();
    let left = r0, scene = r0 >= SCENE_FLOOR;
    if (!scene) {
      setLevel(1);
      left = room();
      scene = left >= SCENE_FLOOR;
      if (!scene) { setLevel(r0 >= 0 ? 0 : 2); left = room(); }   // no scene at level 2: it would come back in a window lower than the one that lost it
    }
    const box = v.getBoundingClientRect(), c = car.getBoundingClientRect(), pill = langPill.getBoundingClientRect();
    const W = box.width, H = box.height, wide = W > 760, land = H < 480;   // sanctioned: px — the design's two breaks
    const text = car.clientHeight - left;
    left = Math.max(0, land ? left / 2 : left - 6);   // sanctioned: px — air between the longest text and the dots
    const line = c.top - box.top + left;         // the top of the title
    const ty = land ? Math.max(H * 0.73, wide ? 0 : line + text + 128) : line;   // sanctioned: px — beside a narrow text the two stand under its last line
    let ceil = (wide ? pill.top : top.getBoundingClientRect().bottom) - box.top;   // where the free space begins
    const tight = !land && (wide ? H < 680 : ty - ceil < 260);   // a short window: the caption gives way, the scene goes up to the pill
    if (tight) ceil = pill.bottom - box.top;
    const k = land ? 0.82 : Math.max(0.3, Math.min(W / 390, (ty - ceil - 8) / (wide ? 288 : 276), 1.9));
    const w = land ? W : Math.min(W, Math.max(1300 * k, 1400));
    const side = Math.min(W / 2 - 58, 318) / k;
    car.style.setProperty('--wl-room', Math.floor(left) + 'px');
    for (const [n, x] of [['--k', k.toFixed(3) + 'px'], ['--ty', ty.toFixed(1) + 'px'], ['--w', w + 'px'], ['--lx1', 195 - side], ['--lx2', 195 + side]]) scenes.style.setProperty(n, String(x));
    scenes.toggleAttribute('data-wide', w < W - 1);
    scenes.toggleAttribute('data-land', land);
    scenes.toggleAttribute('data-bare', land ? W < 524 : !scene);   // sanctioned: px — a narrower low window has no place beside the buttons
    v.toggleAttribute('data-tight', tight);
    fitKey = roomKey();                          // read AFTER the decision: the room at the level now on screen
  };

  /* pointer swipe (pan-y stays native — CSS touch-action). The text and the scenes follow the finger 1 : 1; past the
     first and the last slide the text gives a little and the land does not move. Reduced motion: only the release counts. */
  let drag = null;                               // { id, x, on } — one pointer at a time
  const endDrag = () => {
    const was = drag, on = !!was && was.on;
    drag = null;
    try { if (was) car.releasePointerCapture(was.id); } catch { /* released already */ }
    if (on) { track.style.transition = ''; v.removeAttribute('data-drag'); }
    return on;
  };
  car.addEventListener('pointerdown', (e) => {
    if (e.isPrimary === false || e.button) return;
    if (endDrag()) go(st.slide);                 // a press whose release was lost
    drag = { id: e.pointerId, x: e.clientX, on: false };
    try { car.setPointerCapture(e.pointerId); } catch { /* a synthetic pointer */ }
  });
  car.addEventListener('pointermove', (e) => {
    if (!drag || e.pointerId !== drag.id) return;
    if (e.buttons === 0) { dropDrag(e); return; }   // the release did not reach the page
    if (reduced) return;
    const dx = e.clientX - drag.x;
    if (!drag.on) {
      if (Math.abs(dx) < 4) return;              // sanctioned: px — a tap that shakes is not a drag
      drag.on = true;
      pauseAuto();
      v.setAttribute('data-drag', '');
      track.style.transition = 'none';
    }
    const raw = st.slide - dx / (scenes.firstElementChild.clientWidth || 1);
    const p = Math.max(0, Math.min(defs.length - 1, raw));
    dragScenes(p);
    const side = car.clientWidth, past = dx > 0 ? st.slide === 0 : st.slide === defs.length - 1;
    const tx = Math.max(-side, Math.min(side, dx)) * (past ? 0.18 : 1);   // the text column is narrower than a wide stage: never past the next slide
    track.style.transform = 'translateX(calc(' + (st.slide * -100) + '% + ' + tx + 'px))';
  });
  car.addEventListener('pointerup', (e) => {
    if (!drag || e.pointerId !== drag.id) return;
    const dx = e.clientX - drag.x;
    const moved = endDrag();
    if (Math.abs(dx) < 40) { if (moved) go(st.slide); return; }   // sanctioned: swipe threshold
    pauseAuto();
    go(st.slide + (dx < 0 ? 1 : -1));
  });
  const dropDrag = (e) => { if (drag && e.pointerId === drag.id && endDrag()) go(st.slide); };
  car.addEventListener('pointercancel', dropDrag);
  car.addEventListener('lostpointercapture', dropDrag);
  /* the view is left: a drag that is still open ends, and the entrance does not play again on the way back */
  st.leaveWelcome = () => { if (endDrag()) go(st.slide); scenes.setAttribute('data-held', ''); };

  v.append(car, dots);

  // the two buttons are always on
  const ctas = document.createElement('div');
  ctas.className = 'c-launch__ctas';
  const createBtn = createButton({ label: strings.createCta || 'Create new account', size: 56, width: 'full' });
  const restoreBtn = createButton({ label: strings.restoreCta || 'Restore existing account', type: 'outline', size: 56, width: 'full' });
  /* Consent is recorded here and only here. emitAccept sends it one time, if C# asked for it (showTerms →
   * setLaunchTerms); the legal line under the buttons is what the tap agrees to. */
  createBtn.addEventListener('click', () => {
    stopAuto();
    emitAccept(st);
    try { if (opts.onGoCreate) opts.onGoCreate(); } catch { /* notify only */ }
    show(st, 'create');
  });
  restoreBtn.addEventListener('click', () => {
    stopAuto();
    emitAccept(st);
    try { if (opts.onGoRestore) opts.onGoRestore(); } catch { /* notify only */ }
    show(st, 'restore');
  });
  ctas.append(createBtn, restoreBtn);
  v.append(ctas);

  /* One line of text under the buttons, because the tap above records the consent. Both links open the document
   * inside the app. The line is a template, so a translation can order the two links; each piece is a text node or a
   * button. */
  const legal = document.createElement('p');
  legal.className = 'c-launch__legal';
  const legalLink = (text, open) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'c-launch__link';
    b.textContent = text;
    b.addEventListener('click', open);
    return b;
  };
  const tpl = strings.welcomeConsent || 'By continuing, you agree to the {terms} and {privacy}.';
  for (const part of String(tpl).split(/(\{terms\}|\{privacy\})/)) {
    if (part === '{terms}') legal.append(legalLink(strings.termsLink || 'Terms of Use', () => openDocSheet(st, strings.termsTitle || 'Terms of Use', legalDocText('terms'))));
    else if (part === '{privacy}') legal.append(legalLink(strings.privacyLink || 'Privacy Policy', () => openDocSheet(st, strings.privacyTitle || 'Privacy Policy', legalDocText('privacy'))));
    else if (part) legal.append(part);
  }
  v.append(legal);
  /* a screen reader says the legal text with the two buttons that agree to it */
  legal.id = 'c-launch-legal-' + (++legalSeq);
  createBtn.setAttribute('aria-describedby', legal.id);
  restoreBtn.setAttribute('aria-describedby', legal.id);

  /* The height of this line is kept free from the first paint (launch-shell.css): C# sends the version later, and a
   * line that appears would take room from the carousel. Before that it says "Open source" alone. */
  const version = document.createElement('p');
  version.className = 'c-launch__version';
  v.append(version);

  st.els.version = version;
  go(0);
  return v;
}

/* —— legal documents and consent —— */

// The documents are in English only and on purpose have no entry in the dictionary: a translation needs a legal check
// for each country. Their titles are translated. This line stands above each document.
const LEGAL_LEAD_ENGLISH_ONLY = 'This document is provided in English only.';
/** The sheet text for a legal document: the baked full document under the lead line,
 *  or, for a HELD document, the lead line and where to read it. Pure; one source for the
 *  callers. */
function legalDocText(doc) {
  const baked = LEGAL_DOCS[doc];
  if (baked && baked.text) return LEGAL_LEAD_ENGLISH_ONLY + '\n\n' + baked.text;
  // The bake holds back a document that still has an editorial marker. The sheet must open then too. No short version
  // of the facts is kept here: it would go out of date.
  return LEGAL_LEAD_ENGLISH_ONLY + '\n\nThe full document is available at [spixi.io](https://www.spixi.io).';
}

function openDocSheet(st, title, text) {
  const strings = st.strings;
  const bodyEl = document.createElement('div');
  bodyEl.className = 'c-launch__terms-body u-scroll';
  /* The text takes the focus, so that the arrow keys, Page Down and End scroll it. */
  bodyEl.tabIndex = 0;
  bodyEl.setAttribute('role', 'region');
  bodyEl.setAttribute('aria-label', title);
  // [label](https://…) becomes a link, https only; the rest is text nodes. The text is ours, never input of a user.
  const appendRich = (el, s) => {
    const re = /\[([^\]]+)\]\((https:\/\/[^\s)]+)\)/g;
    let last = 0, m;
    while ((m = re.exec(s))) {
      if (m.index > last) el.append(s.slice(last, m.index));
      const a = document.createElement('a');
      a.className = 'c-launch__link';
      a.href = m[2];
      a.target = '_blank';
      a.rel = 'noopener noreferrer';
      a.textContent = m[1];
      el.append(a);
      last = m.index + m[0].length;
    }
    if (last < s.length) el.append(s.slice(last));
  };
  // `**bold**` becomes <strong> around the link pass; the marks do not reach the page.
  const appendInline = (el, s) => {
    const parts = String(s).split(/\*\*([^*\n]+?)\*\*/);   // odd indexes = bold runs
    parts.forEach((part, k) => {
      if (!part) return;
      if (k % 2) { const b = document.createElement('strong'); appendRich(b, part); el.append(b); }
      else appendRich(el, part);
    });
  };
  // "# " heading, "## " sub-heading, "- " list item, "1. " numbered item, else a paragraph. The marks go, the text
  // stays as it is.
  let list = null, listKind = '';
  const openList = (kind) => {
    if (list && listKind === kind) return list;
    list = document.createElement(kind); listKind = kind;
    list.className = 'c-launch__terms-list';
    bodyEl.append(list);
    return list;
  };
  for (const raw of String(text).split('\n')) {
    const line = raw.replace(/\r$/, '');       // only for CRLF: this file has no .trim on a line of text, a check counts them for the passwords
    if (!line) { list = null; continue; }
    const numbered = /^\d+\. /.exec(line);
    if (line.startsWith('## ')) {
      list = null;
      const h = document.createElement('h5');
      h.className = 'c-launch__terms-h c-launch__terms-h--sub';
      h.textContent = line.slice(3);
      bodyEl.append(h);
    } else if (line.startsWith('# ')) {
      list = null;
      const h = document.createElement('h4');
      h.className = 'c-launch__terms-h';
      h.textContent = line.slice(2);
      bodyEl.append(h);
    } else if (line.startsWith('- ') || numbered) {
      const ul = openList(numbered ? 'ol' : 'ul');
      const li = document.createElement('li');
      appendInline(li, numbered ? line.slice(numbered[0].length) : line.slice(2));
      ul.append(li);
    } else {
      list = null;
      const p = document.createElement('p');
      appendInline(p, line);
      bodyEl.append(p);
    }
  }

  const sheet = createSheet({ content: bodyEl, host: st.docHost || hostEl(st), title, strings });
  // a visible way to close; the scrim and Esc work too
  const closeBtn = document.createElement('button');
  closeBtn.type = 'button';
  closeBtn.className = 'c-launch__sheet-close';
  closeBtn.setAttribute('aria-label', strings.close || 'Close');
  closeBtn.append(icon('x', { size: 20 }));
  closeBtn.addEventListener('click', () => closeSheet(sheet));
  sheet.append(closeBtn);
  openSheet(sheet);
}

/** The same legal documents for Account → About: one renderer and one source, so the two cannot differ.
 * openLegalDoc({ doc: 'terms' | 'privacy', host, strings }) */
export function openLegalDoc({ doc = 'terms', host, strings = getStrings() } = {}) {
  const ctx = { strings, docHost: host, opts: { host }, root: null };
  if (doc === 'privacy') {
    openDocSheet(ctx, strings.privacyTitle || 'Privacy Policy', legalDocText('privacy'));
  } else {
    openDocSheet(ctx, strings.termsTitle || 'Terms of Use', legalDocText('terms'));
  }
}

// Sends the consent one time, and only when C# asked for it.
function emitAccept(st) {
  if (!st.termsRequired || st.acceptSent) return;
  st.acceptSent = true;
  try { if (st.opts.onAcceptTerms) st.opts.onAcceptTerms(); } catch { /* pref */ }
}

/* —— the forms ——
 * Create is two steps in one view with one commit to C#; restore is one screen. `.c-launch__body` scrolls,
 * `.c-launch__footer` with the main button goes up with the keyboard (--kb-inset). On a desktop window of 900 px and
 * wider the same elements stand in two columns, by CSS only. */

/* The shared top bar with the step label under the title: on a phone the corner belongs to the rings; on desktop CSS
 * moves the label to the edge of the card. */
function formTopbar(st, title, onBack) {
  const strings = st.strings;
  const bar = createTopbar({ variant: 'view', title: '', backLabel: strings.back || 'Back', onBack });
  const t = bar.querySelector('.c-topbar__title');
  const titleEl = mk('h1', 'c-launch__head-title', title);   // the heading of the view for a screen reader
  const stepEl = mk('span', 'c-launch__head-step');
  stepEl.hidden = true;
  if (t) { t.textContent = ''; t.classList.add('c-launch__head'); t.append(titleEl, stepEl); }
  return { bar, stepEl };
}

function buildCreate(st) {
  const { opts } = st;
  const strings = st.strings;
  const v = document.createElement('div');
  v.className = 'c-launch__view c-launch__form';
  v.dataset.launchView = 'create';
  v.dataset.progress = '';

  /* —— the fields (the shared inputs, wrapped) —— */
  const nickIn = textInput({ label: strings.nickname || 'Nickname', name: 'nick' });
  const nickF = launchField({ input: nickIn, label: strings.nickname || 'Nickname' });
  const pw = passwordField({ label: strings.password || 'Password', strings });               // new-password
  const rp = passwordField({ label: strings.repeatPassword || 'Confirm password', strings });  // new-password
  const pwF = launchField({ input: pw.input, label: strings.password || 'Password', end: [pw.wrap.querySelector('.c-lock__reveal')] });
  const rpF = launchField({ input: rp.input, label: strings.repeatPassword || 'Confirm password', end: [rp.wrap.querySelector('.c-lock__reveal')] });
  const scrub = () => {
    pw.input.value = ''; rp.input.value = ''; pw.mask(); rp.mask();
    pwF.sync(); rpF.sync();
    if (st.createSync) st.createSync();
  };
  st.scrubs.push(scrub);

  /* —— header: back · "Create your account" · "1 of 2" + the two-segment progress —— */
  const { bar, stepEl } = formTopbar(st, strings.createTitle || 'Create your account', () => {
    // step 2 → step 1 keeps the values; step 1 → welcome empties the passwords
    if (st.createBusy && st.createStep === 2) return;   // no back while the account is being made; only on step 2, a step 1 that was opened again must be able to leave
    if (st.createStep === 2) { goStep(1); return; }
    scrub();
    show(st, 'welcome');
    try { if (opts.onBack) opts.onBack('create'); } catch { /* nav */ }
  });
  stepEl.hidden = false;
  const progress = mk('div', 'c-launch__progress');
  progress.setAttribute('role', 'progressbar');
  progress.setAttribute('aria-valuemin', '1');
  progress.setAttribute('aria-valuemax', '2');
  const seg1 = mk('i'), seg2 = mk('i');
  progress.append(seg1, seg2);
  v.append(bar, progress);

  /* —— step 1: photo, title, tags, nickname —— */
  const pane1 = mk('div', 'c-launch__step');
  pane1.dataset.step = '1';
  const body1 = mk('div', 'c-launch__body u-scroll');
  const hero1 = mk('div', 'c-launch__hero');
  const photo1 = launchPhoto({ small: false });
  photo1.el.addEventListener('click', () => {
    // C# opens the picker and answers with loadAvatar → setLaunchAvatar
    try { if (opts.onPickAvatar) opts.onPickAvatar(); } catch { /* picker */ }
  });
  const tags = mk('div', 'c-launch__tags');
  for (const [ic, text] of [
    ['phone-off', strings.hintNoPhoneTitle || 'No phone number'],
    ['at', strings.tagNoEmail || 'No email'],
    ['shield-lock', strings.tagNoId || 'No ID'],
  ]) {
    const tag = mk('span', 'c-launch__tag');
    const g = icon(ic, { size: 15 });
    g.setAttribute('aria-hidden', 'true');
    tag.append(g, mk('span', null, text));
    tags.append(tag);
  }
  hero1.append(photo1.el,
    mk('h2', 'c-launch__hero-title', strings.create1Title || 'Who are you on Spixi?'),
    mk('p', 'c-launch__hero-copy', strings.create1Sub || 'Pick a nickname. A photo is optional.'),
    tags);
  const fields1 = mk('div', 'c-launch__fields');
  const err1 = launchErrLine();
  fields1.append(nickF.field, err1);
  body1.append(hero1, fields1);
  const foot1 = mk('div', 'c-launch__footer');
  const addr = mk('p', 'c-launch__fnote');
  const lockG = icon('lock', { size: 15 });
  lockG.setAttribute('aria-hidden', 'true');
  addr.append(lockG, mk('span', null, deviceWords()
    ? (strings.addressNoteDevice || 'Your Spixi address is made on this device.')
    : (strings.addressNotePhone || 'Your Spixi address is made on this phone.')));
  const next = createButton({ label: strings.continue || 'Continue', size: 56, width: 'full', disabled: true });
  foot1.append(addr, next);
  pane1.append(body1, foot1);

  /* —— step 2: the password —— */
  const pane2 = mk('div', 'c-launch__step');
  pane2.dataset.step = '2';
  pane2.hidden = true;
  const body2 = mk('div', 'c-launch__body u-scroll');
  const hero2 = mk('div', 'c-launch__hero');
  const photo2 = launchPhoto({ small: true });
  photo2.badge.append(icon('lock', { size: 18 }));
  const sub2 = mk('p', 'c-launch__hero-copy');
  hero2.append(photo2.el, mk('h2', 'c-launch__hero-title', strings.create2Title || 'Protect your account'), sub2);
  const fields2 = mk('div', 'c-launch__fields');
  /* The words for "the two passwords differ" stand in the check row below. This line is for a screen reader only and
   * takes no room, so nothing moves when it speaks. */
  const mismatch = launchErrLine();
  mismatch.classList.add('c-launch__mismatch');
  const meter = mk('div', 'c-launch__meter');
  meter.dataset.level = '0';
  for (let i = 0; i < 4; i++) meter.append(mk('i'));
  const meterLabel = mk('span', 'c-launch__meter-label');
  meterLabel.setAttribute('aria-live', 'polite');
  meter.append(meterLabel);
  const LEVELS = [
    strings.strengthWeak || 'Weak',
    strings.strengthFair || 'Fair',
    strings.strengthGood || 'Good',
    strings.strengthStrong || 'Strong',
  ];
  const checks = mk('div', 'c-launch__checks');
  /* A check can have a second label for its bad state. Both labels stand in one grid cell (launch-form.css), so the
   * row is as wide as the longer one and never wraps anew. */
  const check = (text, badText) => {
    const c = mk('span', 'c-launch__check');
    c.dataset.state = 'idle';
    const b = mk('b');
    b.setAttribute('aria-hidden', 'true');
    if (badText) {
      const t = mk('span', 'c-launch__check-text');
      t.append(mk('span', 'c-launch__check-ok', text), mk('span', 'c-launch__check-bad', badText));
      c.append(b, t);
    } else {
      c.append(b, mk('span', null, text));
    }
    checks.append(c);
    return { c, b };
  };
  const chkLen = check(fillIn(strings.checkLength || '{n}+ characters', { n: ENC_MIN }));
  const chkMatch = check(strings.checkMatch || 'Passwords match', strings.checkMismatch || 'Don’t match yet');   // a short second label: a long one would need a second line on a phone
  const setCheck = ({ c, b }, state) => {
    if (c.dataset.state === state) return;
    c.dataset.state = state;
    b.replaceChildren();
    if (state === 'ok') b.append(icon('check', { size: 12 }));
    if (state === 'bad') b.append(icon('x', { size: 11 }));
  };
  const err2 = launchErrLine();
  const banner = mk('div', 'c-launch__banner');
  banner.setAttribute('role', 'note');
  const tile = mk('span', 'c-launch__tile');
  tile.setAttribute('aria-hidden', 'true');
  tile.append(icon('key', { size: 20 }));
  const bannerText = mk('div', 'c-launch__banner-text');
  bannerText.append(
    mk('p', 'c-launch__banner-title', strings.createWarnTitle2 || 'Write this password down'),
    mk('p', 'c-launch__banner-body', deviceWords()
      ? (strings.createWarnBodyDevice || 'It unlocks your account and wallet on this device. Nobody can reset it, not even Spixi.')
      : (strings.createWarnBodyPhone || 'It unlocks your account and wallet on this phone. Nobody can reset it, not even Spixi.')));
  banner.append(tile, bannerText);
  fields2.append(pwF.field, rpF.field, mismatch, meter, checks, err2, banner);
  body2.append(hero2, fields2);
  const foot2 = mk('div', 'c-launch__footer');
  const cta = createButton({ label: strings.createSubmit || 'Create my account', size: 56, width: 'full', disabled: true });
  const ctaLabel = () => cta.querySelector('.c-button__label');
  /* C# makes the keys off the UI thread, so the spinner moves. After 2 s this line says why it can take a while. */
  const honest = mk('p', 'c-launch__honest', deviceWords()
    ? (strings.creatingSlowDevice || 'Making your keys on this device. This can take a few seconds.')
    : (strings.creatingSlowPhone || 'Making your keys on this phone. This can take a few seconds.'));
  honest.setAttribute('role', 'status');
  honest.hidden = true;
  foot2.append(cta, honest);
  pane2.append(body2, foot2);
  v.append(pane1, pane2);

  /* —— live state —— */
  let inFlight = false;
  let honestT = 0;
  let rpBlurred = false;
  const sync = () => {
    const name = nickIn.value.trim();
    next.disabled = !name || inFlight;
    nickF.setOk(!!name && !name.includes(':'));
    const p = pw.input.value, r = rp.input.value;
    const lenOk = p.length >= ENC_MIN;
    const match = !!r && r === p;
    // the confirm field complains only when it is as long as the password, or after it lost the focus
    const shout = !!r && !match && (r.length >= p.length || rpBlurred);
    const lvl = launchStrength(p);
    meter.dataset.level = String(lvl);
    meterLabel.textContent = lvl ? LEVELS[lvl - 1] : '';
    setCheck(chkLen, lenOk ? 'ok' : 'idle');
    setCheck(chkMatch, match ? 'ok' : shout ? 'bad' : 'idle');
    rpF.setOk(match);
    rpF.setError(shout);
    mismatch.setMessage(shout ? (strings.mismatchYet || 'The passwords don’t match yet.') : '');
    if (!inFlight) cta.disabled = !(lenOk && match);
  };
  st.createSync = sync;
  nickIn.addEventListener('input', () => { if (!st.avatarSrc) renderAvatar(); err1.setMessage(''); sync(); });
  pw.input.addEventListener('input', () => { err2.setMessage(''); sync(); });
  rp.input.addEventListener('input', () => { err2.setMessage(''); if (!rp.input.value) rpBlurred = false; sync(); });
  rp.input.addEventListener('blur', () => { if (rp.input.value) { rpBlurred = true; sync(); } });

  /* —— the change of step: the pane slides in on a phone; on desktop the content of the card slides and the hero
   * cross-fades; reduced motion has a short fade (launch-shell.css) —— */
  /* With two columns the card is the ::before of the form and only its bottom moves at a step change. It eases from
   * the old footer to the new one with the slide (220 ms). Only where an animation can reach ::before, else the card
   * has its new size at once; the margin of the view itself is never animated. Reduced motion: at once. */
  let cardAnim = null;
  const easeCard = (oldBottom) => {
    if (!(oldBottom > 0) || !onDesktop() || !twoColumn() || !v.isConnected || typeof v.animate !== 'function') return;
    if (typeof KeyframeEffect === 'undefined' || !('pseudoElement' in KeyframeEffect.prototype)) return;
    if (typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    if (cardAnim) { try { cardAnim.cancel(); } catch { /* gone */ } cardAnim = null; }   // read the margin at rest, not one in the middle of an animation
    const foot = (st.createStep === 1 ? pane1 : pane2).querySelector('.c-launch__footer');
    const end = parseFloat(getComputedStyle(v, '::before').marginBottom);
    if (!foot || !Number.isFinite(end)) return;
    const dh = foot.getBoundingClientRect().bottom - oldBottom;
    if (Math.abs(dh) < 0.5) return;
    const ease = (getComputedStyle(document.documentElement).getPropertyValue('--easing-standard') || '').replace(/^\s+|\s+$/g, '') || 'ease';   // no .trim(): a check counts each one in this file, for the passwords
    try {
      cardAnim = v.animate([{ marginBottom: (end + dh) + 'px' }, { marginBottom: end + 'px' }], { duration: 220, easing: ease, pseudoElement: '::before' });
    } catch { /* decoration only — the card simply has its new size */ }
  };
  const goStep = (n, { animate = true, focus = true } = {}) => {
    const from = st.createStep;
    const oldFoot = animate && from && from !== n ? (from === 1 ? pane1 : pane2).querySelector('.c-launch__footer') : null;
    const oldBottom = oldFoot && oldFoot.getClientRects().length ? oldFoot.getBoundingClientRect().bottom : 0;
    st.createStep = n;
    v.dataset.createStep = String(n);   // the panes carry data-step, the view says which one is up
    pane1.hidden = n !== 1;
    pane2.hidden = n !== 2;
    seg1.toggleAttribute('data-on', true);
    seg2.toggleAttribute('data-on', n === 2);
    progress.setAttribute('aria-valuenow', String(n));
    stepEl.textContent = fillIn(strings.stepOf || '{n} of {total}', { n, total: 2 });
    progress.setAttribute('aria-label', stepEl.textContent);
    if (n === 2) {
      const name = nickIn.value.trim();
      sub2.replaceChildren(...fillNodes(deviceWords()
        ? (strings.create2SubDevice || '{name}, this password locks your chats and your wallet on this device.')
        : (strings.create2SubPhone || '{name}, this password locks your chats and your wallet on this phone.'), { name: mk('b', 'c-launch__nick', name) }));
      renderAvatar();
    }
    const pane = n === 1 ? pane1 : pane2;
    if (animate && from && from !== n && v.isConnected) {
      pane.dataset.enter = n > from ? 'fwd' : 'back';
      easeCard(oldBottom);
      const done = () => { delete pane.dataset.enter; };
      pane.addEventListener('animationend', (e) => { if (e.target === pane || pane.contains(e.target)) done(); }, { once: true });
      setTimeout(done, 480);   // animationend can stay away
    }
    if (focus) {
      try { (n === 1 ? nickIn : pw.input).focus({ preventScroll: true }); } catch { /* focus is a courtesy */ }
    }
    if (st.root) guardRingsSoon(st);
  };
  st.createGoStep = goStep;

  const toStep2 = () => {
    if (inFlight || next.disabled) return;
    const name = nickIn.value.trim();
    if (!name) { err1.setMessage(strings.nickEmpty || 'Pick a nickname.'); return; }
    if (name.includes(':')) {
      // C# cuts create:<nick>:<password> at the first ':'
      err1.setMessage(strings.nickColon || 'Nicknames can’t contain “:”.');
      nickIn.focus();
      return;
    }
    err1.setMessage('');
    goStep(2);
  };
  next.addEventListener('click', toStep2);
  // Enter on the last field runs the main button, and only while that is on
  nickIn.addEventListener('keydown', (e) => { if (e.key === 'Enter' && !e.repeat && !imeBusy(e) && !next.disabled) toStep2(); });

  const submit = () => {
    if (inFlight) return;
    const name = nickIn.value.trim();              // the nickname is trimmed, a password never
    const p = pw.input.value, r = rp.input.value;
    const fail1 = (msg) => { goStep(1); err1.setMessage(msg); nickIn.focus(); };
    if (!name) return fail1(strings.nickEmpty || 'Pick a nickname.');
    if (name.includes(':')) return fail1(strings.nickColon || 'Nicknames can’t contain “:”.');
    const fail2 = (msg, f) => { err2.setMessage(msg); if (f) f.focus(); };
    if (!p) return fail2(strings.passwordEmpty3 || 'Choose a password.', pw.input);
    if (p.length < ENC_MIN) {
      return fail2((strings.newTooShort || 'The password needs at least {n} characters.').replace('{n}', String(ENC_MIN)), pw.input);
    }
    if (p !== r) return fail2(strings.repeatMismatch || 'The passwords don’t match.', rp.input);
    err2.setMessage('');
    inFlight = true;
    /* The user stays on step 2 until C# leaves the page: an error that comes late stands on the step that is on
     * screen. */
    st.createBusy = true;
    nickIn.disabled = true; pw.input.disabled = true; rp.input.disabled = true; photo1.el.disabled = true;
    next.disabled = true;
    const label = ctaLabel();
    if (label) label.textContent = strings.creatingAccount || 'Creating your account…';
    setLoading(cta, true);
    clearTimeout(honestT);
    honestT = setTimeout(() => { if (inFlight) honest.hidden = false; }, 2000);
    const settle = () => {
      inFlight = false;
      clearTimeout(honestT);
      honest.hidden = true;
      setLoading(cta, false);
      const l = ctaLabel();
      if (l) l.textContent = strings.createSubmit || 'Create my account';
    };
    // No release by time: on success C# leaves the page; on failure it shows an alert and sends removeLoadingOverlay (→
    // fail('')).
    const ctrl = onceCtrl(
      () => {
        /* C# opens Home next: the form stays off and the button shows success */
        settle();
        cta.disabled = true;
        setSuccess(cta, { label: strings.created || 'Account created' });
        scrub();
      },
      (msg) => {
        settle();
        st.createBusy = false;
        nickIn.disabled = false; pw.input.disabled = false; rp.input.disabled = false; photo1.el.disabled = false;
        sync();
        if (msg) err2.setMessage(msg);
      },
    );
    try {
      if (opts.onCreateAccount) opts.onCreateAccount(name, p, ctrl); else ctrl.done();
    } catch { ctrl.fail(strings.createFailed || 'Something went wrong creating the account.'); }
  };
  cta.addEventListener('click', submit);
  rp.input.addEventListener('keydown', (e) => { if (e.key === 'Enter' && !e.repeat && !imeBusy(e) && !cta.disabled) submit(); });

  /* The photo on both steps: the picked one; else step 1 asks for one (camera) and step 2 shows the initial avatar. */
  const renderAvatar = () => {
    const name = nickIn.value.trim();
    const has = !!st.avatarSrc;
    photo1.el.toggleAttribute('data-empty', !has);
    photo1.el.setAttribute('aria-label', has ? (strings.changePhoto || 'Change photo') : (strings.addPhoto || 'Add a photo'));
    photo1.img.replaceChildren(has
      ? createAvatar({ src: st.avatarSrc, name: name || '·', size: 148 })
      : icon('camera', { size: 40 }));
    photo1.badge.replaceChildren(icon(has ? 'pencil' : 'camera', { size: 18 }));
    photo2.img.replaceChildren(createAvatar({ src: st.avatarSrc || null, name: name || '·', size: 104 }));
  };
  renderAvatar();
  st.renderAvatar = renderAvatar;
  st.createStep = 0;
  goStep(1, { animate: false, focus: false });
  sync();
  st.focusCreate = () => { try { nickIn.focus({ preventScroll: true }); } catch { /* courtesy */ } };
  return v;
}

/* —— restore: the file card, the password, the note —— */

function buildRestore(st) {
  const { opts } = st;
  const strings = st.strings;
  const v = document.createElement('div');
  v.className = 'c-launch__view c-launch__form';
  v.dataset.launchView = 'restore';

  const pw = passwordField({ label: strings.password || 'Password', current: true, strings }); // a password that exists already
  const pwF = launchField({ input: pw.input, label: strings.password || 'Password', end: [pw.wrap.querySelector('.c-lock__reveal')] });
  const scrub = () => { pw.input.value = ''; pw.mask(); pwF.sync(); if (st.restoreSync) st.restoreSync(); };
  st.scrubs.push(scrub);

  const { bar } = formTopbar(st, strings.restoreTitle || 'Restore your account', () => {
    scrub();
    show(st, 'welcome');
    try { if (opts.onBack) opts.onBack('restore'); } catch { /* nav */ }
  });
  v.append(bar);

  const body = mk('div', 'c-launch__body u-scroll');
  const hero = mk('div', 'c-launch__hero');
  // The art is built anew for this view: a clone would have the same ids for its SVG gradients.
  const heroIllo = illoRestore({ className: 'c-launch__hero-illo' });
  hero.append(heroIllo,
    mk('h2', 'c-launch__hero-title', strings.restoreHeroTitle || 'Welcome back'),
    // the backup holds the account, the contacts and the wallet, NOT the chats
    mk('p', 'c-launch__hero-copy', strings.restoreSub || 'Your backup file and password bring back your account, contacts and wallet.'));

  const fields = mk('div', 'c-launch__fields');
  /* The file card. Empty: "Choose backup file" and a chevron; chosen: green, the name of the file (as text: the name
   * is not ours) and "Change". The dialog is the one of the system. */
  const card = mk('button', 'c-launch__filecard');
  card.type = 'button';
  const fTile = mk('span', 'c-launch__tile');
  fTile.setAttribute('aria-hidden', 'true');
  const fText = mk('span', 'c-launch__filecard-text');
  const fTitle = mk('span', 'c-launch__filecard-title');
  const fSub = mk('span', 'c-launch__filecard-sub');
  fText.append(fTitle, fSub);
  const fEnd = mk('span', 'c-launch__filecard-end');
  fEnd.setAttribute('aria-hidden', 'true');
  card.append(fTile, fText, fEnd);
  card.addEventListener('click', () => {
    try { if (opts.onSelectFile) opts.onSelectFile(); } catch { /* picker */ }
  });
  const err = launchErrLine();
  const note = mk('p', 'c-launch__fnote');
  note.dataset.align = 'start';
  note.dataset.tone = 'key';
  const keyG = icon('key', { size: 15 });
  keyG.setAttribute('aria-hidden', 'true');
  // nobody can recover the file or the password
  note.append(keyG, mk('span', null, strings.restoreNote
    || 'Restoring needs this file and your password. Spixi can’t recover either for you.'));
  const listNote = mk('p', 'c-launch__fnote', strings.restoreListNote
    || 'After a restore, older transactions may not show in the list. That does not change your balance.');
  listNote.dataset.align = 'start';
  fields.append(card, pwF.field, err, note, listNote);
  body.append(hero, fields);
  v.append(body);

  const footer = mk('div', 'c-launch__footer');
  const cta = createButton({ label: strings.restoreSubmit || 'Restore account', size: 56, width: 'full', disabled: true });
  footer.append(cta);
  v.append(footer);

  let inFlight = false;
  const sync = () => { if (!inFlight) cta.disabled = !(st.fileName && pw.input.value); };
  st.restoreSync = sync;
  const setWrong = (on) => {
    pwF.setError(on);
    err.setMessage(on ? (strings.restoreFailed || 'That password didn’t open the backup.') : '');
  };
  pw.input.addEventListener('input', () => { setWrong(false); sync(); });

  const submit = () => {
    if (inFlight) return;
    if (!st.fileName) { err.setMessage(strings.fileEmpty || 'Choose your backup file first.'); return; }
    const p = pw.input.value;                      // never trimmed
    if (!p) { err.setMessage(strings.passwordEmpty || 'Enter your wallet password.'); pw.input.focus(); return; }
    setWrong(false);
    inFlight = true;
    pw.input.disabled = true; card.disabled = true;
    const label = cta.querySelector('.c-button__label');
    if (label) label.textContent = strings.restoringAccount || 'Restoring…';
    setLoading(cta, true);
    const settle = () => {
      inFlight = false;
      setLoading(cta, false);
      const l = cta.querySelector('.c-button__label');
      if (l) l.textContent = strings.restoreSubmit || 'Restore account';
    };
    /* Only showPasswordError of C# means "wrong password"; the host gives it as fail(<a reason>). Every other
     * failure comes as removeLoadingOverlay → fail('') under a native alert that said what is wrong: the form is
     * free again and says nothing. The chosen file stays in both cases. */
    const ctrl = onceCtrl(
      () => {                                      // C# opens Home
        settle();
        cta.disabled = true;
        setSuccess(cta, { label: strings.restored || 'Restored' });
        scrub();
      },
      (reason) => {
        settle();
        pw.input.disabled = false; card.disabled = false;
        sync();
        if (reason) {
          setWrong(true);
          try { pw.input.focus(); pw.input.select(); } catch { /* courtesy */ }
        }
      },
    );
    try {
      if (opts.onRestore) opts.onRestore(p, ctrl); else ctrl.done();
    } catch { ctrl.fail(''); }                     // no text: a fault of the host says nothing about the password
  };
  cta.addEventListener('click', submit);
  pw.input.addEventListener('keydown', (e) => { if (e.key === 'Enter' && !imeBusy(e) && !cta.disabled) submit(); });

  /* the card paints from st.fileName (setLaunchFile) */
  st.renderFile = () => {
    const has = !!st.fileName;
    card.toggleAttribute('data-file-set', has);
    fTile.replaceChildren(icon(has ? 'check' : 'download', { size: 20 }));
    fTitle.textContent = has ? st.fileName : (strings.fileChoose || 'Choose backup file');
    fSub.textContent = has ? (strings.fileChange || 'Change') : (strings.fileSub || 'The file you saved from Spixi');
    fSub.classList.toggle('c-launch__filecard-change', has);
    fEnd.replaceChildren(...(has ? [] : [icon('chevron-right', { size: 20 })]));
    setWrong(false);                             // nobody has tried the password on this file yet
    sync();
  };
  st.renderFile();
  st.focusRestore = () => { try { pw.input.focus({ preventScroll: true }); } catch { /* courtesy */ } };
  st.els.fileCard = card;
  return v;
}

/* —— retry: the password that the device had saved did not open the wallet ——
 * The frame of restore with one field. fail('') frees the form under the native alert of C# and gives the field the
 * focus; fail(text) shows the text here. */

function buildRetry(st) {
  const { opts } = st;
  const strings = st.strings;
  const v = document.createElement('div');
  v.className = 'c-launch__view c-launch__form';
  v.dataset.launchView = 'retry';

  const pw = passwordField({ label: strings.walletPassword || 'Wallet password', current: true, strings });
  const pwF = launchField({ input: pw.input, label: strings.walletPassword || 'Wallet password', end: [pw.wrap.querySelector('.c-lock__reveal')] });
  const scrub = () => { pw.input.value = ''; pw.mask(); pwF.sync(); };
  st.scrubs.push(scrub);

  const { bar } = formTopbar(st, strings.retryTitle || 'Unlock your wallet', () => {
    scrub();
    show(st, 'welcome');
    try { if (opts.onBack) opts.onBack('retry'); } catch { }
  });
  v.append(bar);

  const body = mk('div', 'c-launch__body u-scroll');
  const hero = mk('div', 'c-launch__hero');
  hero.append(illoRestore({ className: 'c-launch__hero-illo' }),   // built anew: a clone has the same gradient ids
    mk('h2', 'c-launch__hero-title', strings.restoreHeroTitle || 'Welcome back'),
    mk('p', 'c-launch__hero-copy', strings.retryCopy
      || 'Your wallet couldn’t be unlocked with the saved password. Enter it to continue.'));
  const fields = mk('div', 'c-launch__fields');
  const err = launchErrLine();
  fields.append(pwF.field, err);
  body.append(hero, fields);
  v.append(body);

  const footer = mk('div', 'c-launch__footer');
  const cta = createButton({ label: strings.proceed || 'Unlock', size: 56, width: 'full' });
  footer.append(cta);
  v.append(footer);

  const setError = (msg, red) => {
    err.setMessage(msg);
    pwF.setError(!!msg && red);
    if (msg) pw.input.focus();
  };
  pw.input.addEventListener('input', () => setError(''));

  let inFlight = false;
  const submit = () => {
    if (inFlight) return;
    const p = pw.input.value;                    // never trimmed
    if (!p) return setError(strings.passwordEmpty || 'Enter your wallet password.', false);
    setError('');
    inFlight = true;
    pw.input.disabled = true;
    setLoading(cta, true);
    const ctrl = onceCtrl(
      () => {                                    // C# loads the wallet and opens Home
        inFlight = false;
        setLoading(cta, false);
        setSuccess(cta, { label: strings.unlocked || 'Unlocked' });
        scrub();
      },
      (msg) => {
        // Today C# says "wrong password" in a native alert and sends removeLoadingOverlay: the host gives fail('') and
        // the value stays.
        inFlight = false;
        pw.input.disabled = false;
        setLoading(cta, false);
        if (msg) setError(msg, true); else pw.input.focus();
      },
    );
    try {
      if (opts.onRetry) opts.onRetry(p, ctrl); else ctrl.done();
    } catch { ctrl.fail(''); }
  };
  cta.addEventListener('click', submit);
  pw.input.addEventListener('keydown', (e) => { if (e.key === 'Enter' && !imeBusy(e)) submit(); });

  return v;
}

/* —— shell ————————————————————————————————————————————————— */

export function createLaunchShell(opts = {}) {
  const { view = 'welcome', termsRequired = false, version = '', strings = getStrings() } = opts;
  const el = document.createElement('section');
  el.className = 'c-launch';
  el.dataset.theme = 'dark';                       // all views are dark in both themes;
  // the sheets stand on the host, outside this part, and follow the theme.

  const st = {
    opts, strings,
    root: el,
    view: null,
    slide: 0,
    termsRequired: !!termsRequired,
    acceptSent: false,
    language: '',
    avatarSrc: null,
    fileName: '',
    views: {},
    els: {},
    scrubs: [],
  };
  launchState.set(el, st);

  st.views.welcome = buildWelcome(st);
  st.views.create = buildCreate(st);
  st.views.restore = buildRestore(st);
  st.views.retry = buildRetry(st);
  el.append(st.views.welcome, st.views.create, st.views.restore, st.views.retry);

  /* The rings: one layer for all views, never made anew at a switch, so nothing flashes in a slide. It stands above
   * the views (a sliding view is opaque and would cover it) and under every sheet. It takes no pointer. */
  const rings = document.createElement('div');
  rings.className = 'c-launch__rings';
  rings.setAttribute('aria-hidden', 'true');
  rings.append(ringsSvg('tr'), ringsSvg('bl'));
  el.append(rings);
  st.rings = rings;
  guardRingsSoon(st);                            // the first fit, as soon as there is a layout
  try { if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => guardRingsSoon(st)); } catch { /* no font API */ }
  if (typeof ResizeObserver === 'function') {
    try {
      /* The fit runs in the next frame, never inside the callback: it changes sizes that are observed, and the
       * browser reports "ResizeObserver loop completed". The carousel is observed too, because an inset can change
       * it while the shell keeps its size. A change by the fit itself calls it once more, and the same room key ends
       * it. */
      const ro = new ResizeObserver(() => guardRingsSoon(st));
      ro.observe(el);
      if (st.els.carousel) ro.observe(st.els.carousel);
    } catch { /* decoration only */ }
  }

  // One listener on pagehide empties every password field (the app goes to the background). It removes itself when the
  // shell is out of the document.
  const onPageHide = () => {
    if (!el.isConnected) { window.removeEventListener('pagehide', onPageHide); return; }
    st.scrubs.forEach((s) => s());
  };
  window.addEventListener('pagehide', onPageHide);

  setLaunchVersion(el, version);
  /* The first view is not reported: C# chose it, and a navigation during the load would meet the first push of C#. */
  show(st, LAUNCH_VIEWS.includes(view) ? view : 'welcome', true);
  return el;
}

/** C# → page: show this view */
export function setLaunchView(el, view) {
  const st = launchState.get(el);
  if (!st || !LAUNCH_VIEWS.includes(view) || st.view === view) return;
  // the hardware back on step 2 of create goes to step 1
  if (view === 'welcome' && createStepBack(st)) return;
  /* C# drives this switch (hardware back, a failed retry). It must empty the passwords like the Back arrow does: the
   * page stays alive, and a typed password would stay in a hidden field. Each scrub clears and masks its own field
   * only, so all of them run. */
  st.scrubs.forEach((s) => { try { s(); } catch { /* a dead field must not block the switch */ } });
  show(st, view, true);      // silent: C# asked for it
}

/** One level back for the swipe of the shell: the same way out as the Back arrow (empty the passwords, show welcome,
 * report). True when a view was left; false on welcome. */
export function launchShellBack(el) {
  const st = launchState.get(el);
  if (!st || st.view === 'welcome') return false;
  if (createStepBack(st)) return true;           // step 2 → step 1 first
  const from = st.view;
  st.scrubs.forEach((s) => { try { s(); } catch { /* a dead field must not block the switch */ } });
  show(st, 'welcome');
  try { if (st.opts && st.opts.onBack) st.opts.onBack(from); } catch { /* nav */ }
  return true;
}

/** Run the fit of the welcome and of the card now. The shell does it itself in the next frame after a resize; a host
 * or a test that changed the layout can call it. */
export function launchWelcomeFit(el) {
  const st = launchState.get(el);
  if (!st) return;
  try { fitCard(st); } catch { /* layout only */ }
  if (st.fitWelcome) st.fitWelcome();
}

/** ← setVersion: C# sends "spixi-0.9.22", the line says "Spixi 0.9.22 · Open source". Another form is shown as it is;
 * no version leaves "Open source" alone. */
export function setLaunchVersion(el, v) {
  const st = launchState.get(el);
  if (!st) return;
  const strings = st.strings || {};
  const oss = strings.welcomeOpenSource || 'Open source';
  // no trim: the version of C# has no spaces around it; a text of spaces only counts as empty
  const raw = v == null || !/\S/.test(String(v)) ? '' : String(v);
  const ver = /^spixi-/i.test(raw) ? 'Spixi ' + raw.slice(6) : raw;
  // never hidden: the line keeps its height
  st.els.version.textContent = ver ? ver + ' · ' + oss : oss;
}

/** ← showTerms: C# sends it only when the terms are not accepted yet. It lets the next tap on Create or Restore send
 * the consent, one time. */
export function setLaunchTerms(el, required) {
  const st = launchState.get(el);
  if (!st) return;
  st.termsRequired = !!required;
  if (st.termsRequired) st.acceptSent = false;
}

/** ← loadAvatar: the picked photo as a data: URL */
export function setLaunchAvatar(el, src) {
  const st = launchState.get(el);
  if (!st) return;
  st.avatarSrc = src || null;
  st.renderAvatar();
}

/** ← setUploadedFileName: the name of the chosen backup file */
export function setLaunchFile(el, name) {
  const st = launchState.get(el);
  if (!st) return;
  st.fileName = name || '';
  /* With a name the card turns green and shows it; an empty name brings back "Choose backup file". The stylesheet
   * reads data-file-set. */
  if (st.renderFile) st.renderFile();
}
