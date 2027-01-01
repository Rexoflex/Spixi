/** The message field of a chat with an agent: the text above, a row of tools below, and from LARGE_FROM_LINES lines
 * on a button that makes the field as large as the chat. The same button, Back, Esc, sending and recording make it
 * small again.
 * The sizes are in agent.css, on `data-agent-field` of the message field and `data-agent-large` of its place; the
 * only height that is set here is the one of the text. It is one text element in both forms, so the cursor, the undo
 * and a word that is being built stay.
 * setAgentField(composerEl, on, strings); isFieldLarge(composerEl). */
import { icon } from './icons.js';
import { getStrings } from './strings-runtime.js';
import { canSlide, composerMotion, emitComposerShift, menuOverField, setComposerForm } from './composer.js';

const LARGE_FROM_LINES = 4;
const agentFields = new WeakMap();   // the message field → its form (agentForm)

export const isFieldLarge = (el) => !!el && el.dataset.agentField === 'large';

export function setAgentField(el, on, strings = getStrings()) {
  if (!el || on === agentFields.has(el)) return;
  if (on) agentFields.set(el, agentForm(el, strings));
  else { agentFields.get(el).stop(); agentFields.delete(el); }
  setComposerForm(el, agentFields.get(el) || null);
}

function agentForm(el, strings) {
  const input = el.querySelector('.c-composer__input'), field = el.querySelector('.c-composer__field');
  let slot = null;      // its place, while it is large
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

  /* at which edge more of the text is hidden */
  const edges = () => {
    const up = input.scrollTop > 2, down = input.scrollHeight - input.clientHeight - input.scrollTop > 2;
    if (up || down) input.dataset.agentMore = up && down ? 'both' : up ? 'top' : 'bottom'; else delete input.dataset.agentMore;
  };
  /* Small: as high as the text, with the limit of agent.css. Large: agent.css stretches it. The button takes room
   * from the lines, so the text is measured again after it came or went. */
  const fit = () => {
    input.style.height = slot ? '' : 'auto';
    if (!slot && input.scrollHeight) {   // 0 = not on screen; the observer calls again
      const line = parseFloat(getComputedStyle(input).lineHeight) || 24;
      field.toggleAttribute('data-agent-size', input.scrollHeight > (LARGE_FROM_LINES - 0.5) * line);
      input.style.height = input.scrollHeight + 'px';
    }
    edges();
  };
  /* Another size can leave the cursor out of sight. Where its line ends is measured on a copy with the text up to
   * the cursor. */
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
    if (on && covers(document.activeElement)) document.activeElement.blur();   // else a new drawing of the log would bring the focus back, and that makes the field small
    host.toggleAttribute('data-agent-large', on);
    paint();
    fit();
    if (held && !on && !field.hasAttribute('data-agent-size')) toText();   // the button that had the focus is gone
    showCaret();
    /* the field grows upwards, and the rows of the log go along (composer.js) */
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

  /* Esc closes one thing after the other: a word that is built, an overlay, the format bar, the tray, then the large
   * field, and only then a reply, an edit or the photos. The strip of photos listens too, so this is heard first, on
   * the document. */
  const onEscape = (e) => {
    if (e.key !== 'Escape' || !slot || e.isComposing || e.keyCode === 229) return;
    if (document.body.dataset.overlayOpen !== undefined || menuOverField() || el.dataset.fmtOpen !== undefined || el.dataset.trayOpen !== undefined) return;
    if (e.target !== document.body && !slot.parentElement.contains(e.target)) return;
    e.preventDefault();
    e.stopPropagation();
    shrink();
  };
  /* the large field covers the log: a focus there must not be hidden */
  const onFocus = (e) => { if (covers(e.target)) shrink(); };
  /* a press beside the text is a press on the text */
  const onBox = (e) => { if (e.target === field) { e.preventDefault(); toText(); } };
  size.addEventListener('mousedown', (e) => e.preventDefault());   // the text keeps the focus and the keyboard
  size.addEventListener('click', (e) => {
    setLarge(!slot);
    if (e.detail && document.documentElement.hasAttribute('data-desktop')) toText();   // with a mouse only: on a phone the keyboard would come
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
