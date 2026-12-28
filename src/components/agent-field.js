/**
 * The message field of an agent chat: the text on top, a row of tools under it, and from the 4th line on a button in the corner
 * that makes the field large, up to the top bar. The same button, Back, Escape, a send and a recording make it small again.
 *
 * The look and every size are in agent.css, on two hooks: `data-agent-field` of the composer ("small" or "large") and
 * `data-agent-large` of its slot. There is no height in this file but the one of the text itself, so the keyboard, a turn of the
 * device and the attach tray change the limit of the small field, and those and the strips the room of the large one, with no
 * listener. One observer is needed: another width makes other lines, so the text is measured again.
 * One text element for both forms: a change of the size writes no text and no selection, so the cursor, the undo steps and a
 * composition (Chinese, Japanese) stay. Only a press on the box, or a click on the button of the size on a computer, gives it the focus.
 *
 * setAgentField(composerEl, on, strings)   the field takes this form, or the one of every chat again; also with a text in it
 * isFieldLarge(composerEl)
 */
import { icon } from './icons.js';
import { getStrings } from './strings-runtime.js';
import { canSlide, composerMotion, emitComposerShift, menuOverField, setComposerForm } from './composer.js';

const LARGE_FROM_LINES = 4;
const agentFields = new WeakMap();   // composer el → its form (agentForm)

export const isFieldLarge = (el) => !!el && el.dataset.agentField === 'large';

export function setAgentField(el, on, strings = getStrings()) {
  if (!el || on === agentFields.has(el)) return;
  if (on) agentFields.set(el, agentForm(el, strings));
  else { agentFields.get(el).stop(); agentFields.delete(el); }
  setComposerForm(el, agentFields.get(el) || null);
}

function agentForm(el, strings) {
  const input = el.querySelector('.c-composer__input'), field = el.querySelector('.c-composer__field');
  let slot = null;      // the slot of the composer while the field is large
  let width = 0;

  const size = document.createElement('button');
  size.type = 'button';
  size.className = 'c-agent-size';
  size.setAttribute('aria-label', strings.largeField || 'Large message field');
  const paint = () => {
    el.dataset.agentField = slot ? 'large' : 'small';
    size.setAttribute('aria-pressed', String(!!slot));
    size.replaceChildren(icon(slot ? 'arrows-minimize' : 'arrows-maximize', { size: 20 }));
  };

  /* which edge of the text hides more of it */
  const edges = () => {
    const up = input.scrollTop > 2, down = input.scrollHeight - input.clientHeight - input.scrollTop > 2;
    if (up || down) input.dataset.agentMore = up && down ? 'both' : up ? 'top' : 'bottom'; else delete input.dataset.agentMore;
  };
  /* small: as high as the text, and agent.css has the limit. large: agent.css stretches it. The room of the button makes the
     lines shorter, so the text is measured again after the button came or went; it never comes and goes in one call. */
  const fit = () => {
    input.style.height = slot ? '' : 'auto';
    if (!slot && input.scrollHeight) {   // 0 = not displayed now; the observer calls again
      const line = parseFloat(getComputedStyle(input).lineHeight) || 24;
      field.toggleAttribute('data-agent-size', input.scrollHeight > (LARGE_FROM_LINES - 0.5) * line);
      input.style.height = input.scrollHeight + 'px';
    }
    edges();
  };
  /* A new size of the box can leave the cursor outside it. Where the line of the cursor ends is measured on a copy of the box
     that holds the text up to the cursor. */
  const showCaret = () => {
    const copy = input.cloneNode(false);
    copy.value = input.value.slice(0, input.selectionEnd);
    copy.removeAttribute('data-agent-more');
    copy.style.cssText = 'position:absolute;visibility:hidden;width:' + input.offsetWidth + 'px;height:0;min-height:0;overflow-y:' + (input.scrollHeight > input.clientHeight ? 'scroll' : 'hidden');
    field.append(copy);
    const end = copy.scrollHeight, line = parseFloat(getComputedStyle(copy).lineHeight) || 24;
    copy.remove();
    if (end > input.scrollTop + input.clientHeight) input.scrollTop = end - input.clientHeight;
    else if (end - line < input.scrollTop) input.scrollTop = end - line;
    edges();
  };

  const covers = (n) => !!slot && !slot.contains(n) && slot.parentElement.contains(n);
  function setLarge(on) {
    if (on === !!slot) return false;
    const was = field.offsetHeight, host = slot || el.parentElement, held = document.activeElement === size;
    slot = on ? host : null;
    if (on && covers(document.activeElement)) document.activeElement.blur();   // a redraw of the log would focus the row again and shrink the field
    host.toggleAttribute('data-agent-large', on);
    paint();
    fit();
    if (held && !on && !field.hasAttribute('data-agent-size')) toText();   // the button is gone, and the focus was on it
    showCaret();
    /* the box opens upwards; the rows of the log slide with it, both ways (the host of `c-composer-shift`) */
    const { ms, easing } = composerMotion(on ? 'open' : 'close'), grown = field.offsetHeight - was;
    if (on && ms > 0 && grown > 0 && canSlide(field)) {
      const clip = (px) => 'inset(' + px + 'px 0px 0px 0px round ' + getComputedStyle(field).borderTopLeftRadius + ')';
      field.animate([{ clipPath: clip(grown) }, { clipPath: clip(0) }], { duration: ms, easing });
    }
    emitComposerShift(el, 'open', { ms, easing });
    return true;
  }
  const shrink = () => setLarge(false);
  const toText = () => input.focus({ preventScroll: true });

  /* Escape goes through the layers from the top: a composition, an overlay or a menu, the format bar, the attach tray, then the
     large field, and only then a reply, an edit or the photos. The photo strip listens on the slot, so this is heard first, on the
     document; the focus can be anywhere in the chat, but not in another surface. */
  const onEscape = (e) => {
    if (e.key !== 'Escape' || !slot || e.isComposing || e.keyCode === 229) return;
    if (document.body.dataset.overlayOpen !== undefined || menuOverField() || el.dataset.fmtOpen !== undefined || el.dataset.trayOpen !== undefined) return;
    if (e.target !== document.body && !slot.parentElement.contains(e.target)) return;
    e.preventDefault();
    e.stopPropagation();
    shrink();
  };
  /* the large field covers the log: a focus that goes there must not be hidden */
  const onFocus = (e) => { if (covers(e.target)) shrink(); };
  /* the text is one part of the box only: a press beside it is a press on the text */
  const onBox = (e) => { if (e.target === field) { e.preventDefault(); toText(); } };
  size.addEventListener('mousedown', (e) => e.preventDefault());   // the text keeps the focus and the keyboard
  size.addEventListener('click', (e) => {
    setLarge(!slot);
    if (e.detail && document.documentElement.hasAttribute('data-desktop')) toText();   // a mouse; on a phone this would call the keyboard
  });
  field.addEventListener('mousedown', onBox);
  input.addEventListener('scroll', edges, { passive: true });
  document.addEventListener('keydown', onEscape, true);
  document.addEventListener('focusin', onFocus);
  const watch = typeof ResizeObserver === 'function' ? new ResizeObserver(() => {
    if (input.offsetWidth !== width) { width = input.offsetWidth; fit(); }
    showCaret();
  }) : null;

  input.after(size);
  paint();
  if (watch) watch.observe(input);
  return {
    fit,
    shrink,
    stop() {
      shrink();
      if (watch) watch.disconnect();
      document.removeEventListener('focusin', onFocus);
      document.removeEventListener('keydown', onEscape, true);
      field.removeEventListener('mousedown', onBox);
      input.removeEventListener('scroll', edges);
      size.remove();
      field.removeAttribute('data-agent-size');
      delete input.dataset.agentMore;
      delete el.dataset.agentField;
    },
  };
}
