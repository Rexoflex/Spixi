/** "What's new": one card with pictures to swipe, each with a title and a text. createWhatsNew({ version, slides,
 * host, desktop, onDone, strings }) → the open overlay; onDone('gotit' | 'close' | 'dismiss') runs one time.
 * whatsNewSlides(version) → the pictures of a version, or null. C# stores that it was seen (ixian:whatsnew:done).
 * A scene moves in when its slide shows for the first time; afterwards only its back moves, and only on screen
 * (.wn-paused). That hangs on the slide and never on aria-hidden, which every scene has. With reduced motion
 * everything stands still. */
import { getStrings } from './strings-runtime.js';
import { icon } from './icons.js';
import { createButton } from './button.js';
import { openOverlay, dismissOverlay, setOverlayOpts, overlayId } from './overlay.js';
import { illoWhatsNew, WN_SCENE_IDS } from './illustrations.js';

/* The slides of each version. One without a row shows nothing, and C# only notes it as seen. */
export const WHATS_NEW_SETS = Object.freeze({
  '0.9.22': Object.freeze(['hero', 'reply', 'voice', 'photos', 'privacy', 'apps']),
});
export function whatsNewSlides(version) {
  const v = String(version == null ? '' : version);
  return Object.prototype.hasOwnProperty.call(WHATS_NEW_SETS, v) ? WHATS_NEW_SETS[v].slice() : null;
}

const DEPTH = { bg: -0.42, fg: 0.16 };
const SWIPE_MIN = 40;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

/* The texts, each written out: extract-strings does not find a key that is put together. */
function slideCopy(id, strings) {
  switch (id) {
    case 'hero': return [strings.whatsNewHeroTitle || 'Meet the new Spixi', strings.whatsNewHeroBody || 'Redesigned from top to bottom, with new ways to talk. Your chats, contacts and wallet are all still here.'];
    case 'reply': return [strings.whatsNewReplyTitle || 'React, reply and edit', strings.whatsNewReplyBody || 'Swipe a message to reply, react with one tap, or fix a typo after you send. Works best with contacts on the new Spixi.'];
    case 'voice': return [strings.whatsNewVoiceTitle || 'Voice messages', strings.whatsNewVoiceBody || 'Record a message instead of typing it. Contacts on an older Spixi get it as an audio file.'];
    case 'photos': return [strings.whatsNewPhotosTitle || 'Photos and albums', strings.whatsNewPhotosBody || 'Send up to 10 photos at once and open them full screen. Spixi removes the location from the photos you send.'];
    case 'privacy': return [strings.whatsNewPrivacyTitle || 'Your privacy, your switches', strings.whatsNewPrivacyBody || 'Hide read receipts, typing and your online status. You find all three in Account › Privacy.'];
    case 'apps': return [strings.whatsNewAppsTitle || 'Mini apps, together', strings.whatsNewAppsBody || 'Invite a contact to a game or a tool. They join with one tap, right in the chat.'];
    default: return ['', ''];
  }
}

export function createWhatsNew({
  version = '',
  slides = WN_SCENE_IDS,
  host,
  desktop = false,
  onDone,
  strings = getStrings(),
} = {}) {
  const ids = (slides || []).filter((id) => WN_SCENE_IDS.indexOf(id) >= 0);
  const n = ids.length;
  let i = 0;
  let finished = false;
  const uid = overlayId('c-whatsnew');

  const el = document.createElement('section');
  el.className = 'c-whatsnew';
  el.setAttribute('role', 'dialog');
  el.setAttribute('aria-modal', 'true');
  if (desktop) el.dataset.desktop = '';

  const card = document.createElement('div');
  card.className = 'c-whatsnew__card';
  /* The focus starts on the card: it can open without an input, and then the x would get a ring. */
  card.tabIndex = -1;
  card.dataset.autofocus = '';

  const close = document.createElement('button');
  close.type = 'button';
  close.className = 'c-whatsnew__x u-hover';
  close.setAttribute('aria-label', strings.close || 'Close');
  close.append(icon('x', { size: 22 }));
  close.addEventListener('click', () => done('close'));

  const vp = document.createElement('div');
  vp.className = 'c-whatsnew__vp';
  const track = document.createElement('div');
  track.className = 'c-whatsnew__track';
  vp.append(track);

  const slideEls = ids.map((id, k) => {
    const s = document.createElement('div');
    s.className = 'c-whatsnew__slide';
    s.dataset.slide = id;
    s.setAttribute('role', 'group');
    s.setAttribute('aria-roledescription', 'slide');
    s.setAttribute('aria-label', (k + 1) + ' / ' + n);
    const art = document.createElement('div');
    art.className = 'c-whatsnew__art';
    art.setAttribute('aria-hidden', 'true');
    const text = document.createElement('div');
    text.className = 'c-whatsnew__text';
    if (k === 0) {
      const eb = document.createElement('p');
      eb.className = 'c-whatsnew__eyebrow';
      eb.textContent = (strings.whatsNewEyebrow || 'New in Spixi {0}').split('{0}').join(version);
      text.append(eb);
    }
    const [title, bodyText] = slideCopy(id, strings);
    const h = document.createElement('h2');
    h.className = 'c-whatsnew__title';
    h.id = uid + '-t' + k;
    h.textContent = title;
    const p = document.createElement('p');
    p.className = 'c-whatsnew__body';
    p.textContent = bodyText;
    text.append(h, p);
    s.append(art, text);
    track.append(s);
    return { s, art, id, built: false, layers: [] };
  });

  const foot = document.createElement('div');
  foot.className = 'c-whatsnew__foot';
  const dots = document.createElement('div');
  dots.className = 'c-whatsnew__dots';
  dots.setAttribute('role', 'tablist');
  dots.setAttribute('aria-label', strings.whatsNew || 'What’s new');
  const dotEls = ids.map((id, k) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'c-whatsnew__dot';
    b.setAttribute('role', 'tab');
    b.setAttribute('aria-label', (k + 1) + ' / ' + n);
    b.addEventListener('click', () => go(k));
    dots.append(b);
    return b;
  });
  const primary = createButton({ label: strings.next || 'Next', size: 56, width: 'full' });
  primary.classList.add('c-whatsnew__primary');
  primary.addEventListener('click', () => { if (i < n - 1) go(i + 1); else done('gotit'); });
  foot.append(dots, primary);

  card.append(close, vp, foot);
  let prev = null, next = null;
  if (desktop) {
    /* the arrows of a desktop */
    const row = document.createElement('div');
    row.className = 'c-whatsnew__row';
    prev = document.createElement('button');
    prev.type = 'button';
    prev.className = 'c-whatsnew__side';
    prev.setAttribute('aria-label', strings.previous || 'Previous');
    prev.append(icon('chevron-left', { size: 24 }));
    prev.addEventListener('click', () => go(i - 1));
    next = document.createElement('button');
    next.type = 'button';
    next.className = 'c-whatsnew__side';
    next.setAttribute('aria-label', strings.next || 'Next');
    next.append(icon('chevron-right', { size: 24 }));
    next.addEventListener('click', () => go(i + 1));
    row.append(prev, card, next);
    el.append(row);
  } else {
    el.append(card);
  }
  el.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowRight') { e.preventDefault(); go(i + 1); }
    else if (e.key === 'ArrowLeft') { e.preventDefault(); go(i - 1); }
  });

  /* A scene is built only when its slide is near. */
  function ensureArt(k) {
    const sl = slideEls[k];
    if (!sl || sl.built) return;
    sl.built = true;
    const sc = illoWhatsNew(sl.id);   // the back and the front of the scene
    if (!sc) return;
    for (const [svg, depth] of [[sc.bg, 'bg'], [sc.fg, 'fg']]) {
      const L = document.createElement('div');
      L.className = 'c-whatsnew__layer';
      L.dataset.depth = depth;
      L.append(svg);
      sl.art.append(L);
      sl.layers.push(L);
    }
  }
  const reduced = () => { try { return !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches); } catch (e) { return false; } };
  /* `pos` = the place under the finger, also between two slides; the two layers move at different speeds. */
  function paint(pos) {
    const W = vp.clientWidth || 1;
    track.style.transform = 'translateX(' + (-pos * W * (document.documentElement.dir === 'rtl' ? -1 : 1)) + 'px)';
    const rm = reduced();
    slideEls.forEach((sl, k) => {
      const off = (k - pos) * W;
      for (const L of sl.layers) {
        const d = L.dataset.depth === 'bg' ? DEPTH.bg : DEPTH.fg;
        L.style.transform = (!rm && Math.abs(k - pos) < 1.5) ? 'translateX(' + (off * d).toFixed(1) + 'px)' : '';
      }
    });
  }
  function go(k) {
    if (!n) return;
    i = clamp(k, 0, n - 1);
    ensureArt(i);
    paint(i);
    const last = i === n - 1;
    const lab = primary.querySelector('.c-button__label');
    if (lab) lab.textContent = last ? (strings.whatsNewGotIt || 'Got it') : (strings.next || 'Next');
    dotEls.forEach((d, k2) => { d.setAttribute('aria-selected', String(k2 === i)); d.tabIndex = k2 === i ? 0 : -1; });
    slideEls.forEach((sl, k2) => {
      const on = k2 === i;
      sl.s.setAttribute('aria-hidden', String(!on));
      if (on) sl.s.removeAttribute('inert'); else sl.s.setAttribute('inert', '');
      sl.art.classList.toggle('wn-paused', !on);   // by the slide and not by aria-hidden
    });
    el.setAttribute('aria-labelledby', uid + '-t' + i);
    if (prev) { prev.disabled = i === 0; next.disabled = last; }
  }

  /* The swipe: 40 px turn to the next slide; beyond the ends it springs back. */
  let x0 = null, dx = 0, pid = null;
  vp.addEventListener('pointerdown', (e) => {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    x0 = e.clientX; dx = 0; pid = e.pointerId;
    card.dataset.drag = '';
    ensureArt(i - 1); ensureArt(i + 1);
  });
  vp.addEventListener('pointermove', (e) => {
    if (x0 == null || e.pointerId !== pid) return;
    dx = (e.clientX - x0) * (document.documentElement.dir === 'rtl' ? -1 : 1);
    const W = vp.clientWidth || 1;
    let p = i - dx / W;
    if (p < 0) p = p / 3;
    if (p > n - 1) p = n - 1 + (p - n + 1) / 3;
    paint(p);
  });
  const end = (e) => {
    if (x0 == null || (e && e.pointerId !== pid)) return;
    x0 = null; pid = null;
    delete card.dataset.drag;
    if (Math.abs(dx) >= SWIPE_MIN) go(i + (dx < 0 ? 1 : -1)); else go(i);
  };
  for (const t of ['pointerup', 'pointercancel', 'pointerleave']) vp.addEventListener(t, end);

  /* another width of the window: put it in place again */
  const onResize = () => { try { if (!finished) paint(i); } catch (e) {} };
  window.addEventListener('resize', onResize);
  function done(how) {
    if (finished) return;
    finished = true;
    window.removeEventListener('resize', onResize);
    dismissOverlay(el);
    try { if (onDone) onDone(how); } catch (e) { /* a throw of the page must not stop the end */ }
  }

  go(0);
  setOverlayOpts(el, { host, lightDismiss: false, escDismiss: true, onDismiss: () => done('dismiss') });
  openOverlay(el, { host, lightDismiss: false, escDismiss: true, onDismiss: () => done('dismiss') });
  /* Its own dark layer is darker; a desktop has none, but the layer stays for the click outside. */
  const scrim = el.previousElementSibling;
  if (scrim && scrim.classList.contains('c-scrim')) {
    scrim.dataset.wn = '';
    if (desktop) scrim.dataset.dtClear = '';
  }
  requestAnimationFrame(() => paint(i));   // it has a width only when it is in the page
  return el;
}
