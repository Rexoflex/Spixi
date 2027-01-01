/** What a page shows when it has nothing: a drawing, a headline, a line, one button and perhaps a second, quieter
 * one. Two at most.
 * createEmptyState({ illustration, glyph, title, body, actionLabel, onAction, actionIcon, actionType, actionSize,
 * secondaryLabel, onSecondary, secondaryIcon, compact }). `illustration` is a name of illustrations.js or the
 * address of a picture; `glyph` takes its place when the picture does not load. Without both there is no place for a
 * picture at all. The words say everything; the picture is decoration. */
import { createButton } from './button.js';
import { icon } from './icons.js';
import { illustrationFor } from './illustrations.js';

/* Only for a picture with an address of its own. It is loaded late (`loading="lazy"`), so it would appear a moment
 * after its page. So the file is fetched when the browser has nothing to do, and the real <img> finds it in the
 * cache. One time for each file; a failure changes nothing. */
const warmedIllustrations = new Set();
function warmIllustration(src) {
  if (!src || warmedIllustrations.has(src)) return;
  warmedIllustrations.add(src);
  const warm = () => {
    try {
      const pre = new Image();
      pre.decoding = 'async';
      pre.src = src;
    } catch { /* not fetched before: it comes a moment later */ }
  };
  /* No time limit here: it would run in the middle of the start. Where there is no requestIdleCallback (older
   * WebKit) a late timer does it. */
  try {
    if (typeof requestIdleCallback === 'function') requestIdleCallback(warm);
    else setTimeout(warm, 1500);
  } catch {
    try { setTimeout(warm, 1500); } catch { /* nothing to do */ }
  }
}

export function createEmptyState({
  illustration = null,
  glyph = null,
  title = '',
  body = '',
  actionLabel = '',
  onAction = null,
  actionIcon = null,
  actionType = 'tonal',
  actionSize = 44,
  secondaryLabel = '',
  onSecondary = null,
  secondaryIcon = null,
  compact = false,
} = {}) {
  const el = document.createElement('section');
  el.className = 'c-empty-state';
  if (compact) el.dataset.compact = '';

  /* ——— the picture ——— */
  const slot = document.createElement('div');
  slot.className = 'c-empty-state__illo';
  slot.setAttribute('aria-hidden', 'true');
  /* In the page before the lines below: drawGlyph() takes it out again when there is nothing to draw. */
  el.append(slot);
  const drawGlyph = () => {
    /* Without a drawing and without a glyph the whole place goes, else a grey square would stay. */
    if (!glyph) { slot.remove(); return; }
    slot.dataset.placeholder = '';
    slot.append(icon(glyph, { size: 48 }));
  };
  const art = illustrationFor(illustration);
  if (art) {
    /* the drawing from illustrations.js: it is in the bundle, nothing is loaded */
    slot.append(art({ className: 'c-empty-state__illo-img' }));
  } else if (illustration) {
    /* The address of a picture. No page of the app uses it now. */
    const img = document.createElement('img');
    img.className = 'c-empty-state__illo-img';
    img.alt = '';
    img.draggable = false;
    img.decoding = 'async';                      // the words do not wait for it
    // Often built in a tab that is hidden: loaded when it is on screen.
    img.loading = 'lazy';
    // the handler before src, because a failure can come at once
    img.addEventListener('error', () => { img.remove(); drawGlyph(); }, { once: true });
    img.src = illustration;
    slot.append(img);
    warmIllustration(illustration);
  } else {
    drawGlyph();
  }

  /* ——— the words ——— */
  const h = document.createElement('h2');
  h.className = 'c-empty-state__title';
  h.textContent = title;
  el.append(h);

  if (body) {
    const p = document.createElement('p');
    p.className = 'c-empty-state__body';
    p.textContent = body;
    el.append(p);
  }

  /* ——— the buttons ——— */
  if (actionLabel && onAction) {
    const wrap = document.createElement('div');
    wrap.className = 'c-empty-state__action';
    wrap.append(createButton({
      label: actionLabel,
      type: actionType,
      size: actionSize,
      icon: actionIcon ? icon(actionIcon, { size: 20 }) : null,
      onClick: onAction,
    }));
    el.append(wrap);
  }

  /* The second button stands alone too, when there is no first. */
  if (secondaryLabel && onSecondary) {
    const wrap2 = document.createElement('div');
    wrap2.className = 'c-empty-state__action c-empty-state__action--secondary';
    wrap2.append(createButton({
      label: secondaryLabel,
      type: 'text',
      size: actionSize,
      icon: secondaryIcon ? icon(secondaryIcon, { size: 20 }) : null,
      onClick: onSecondary,
    }));
    el.append(wrap2);
  }

  return el;
}
