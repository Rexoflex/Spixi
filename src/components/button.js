/** The button. createButton({ label, type: 'fill' | 'tonal' | 'outline' | 'text', size: 32 | 44 | 56, intent:
 * 'default' | 'destructive', width: 'hug' | 'full', icon, iconPosition, ariaLabel, loading, disabled, onClick }).
 * Without a label it needs an ariaLabel. setLoading and setSuccess change it later. */
export function createButton({
  label,
  type = 'fill',
  size = 44,
  intent = 'default',
  width = 'hug',
  icon = null,
  iconPosition = 'leading',
  ariaLabel,
  loading = false,
  disabled = false,
  onClick,
} = {}) {
  const el = document.createElement('button');
  el.type = 'button';
  el.className = 'c-button';
  el.dataset.type = type;
  el.dataset.size = String(size);
  el.dataset.intent = intent;
  el.dataset.width = width;

  const hasLabel = label != null && label !== '';
  if (!hasLabel) {
    el.dataset.iconOnly = '';
    if (ariaLabel) el.setAttribute('aria-label', ariaLabel);
    // a button that nobody can name
    else console.warn('c-button: icon-only button requires ariaLabel');
  }

  if (icon) icon.classList.add('c-button__icon');
  if (icon && iconPosition === 'leading') el.append(icon);

  if (hasLabel) {
    const text = document.createElement('span');
    text.className = 'c-button__label';
    text.textContent = label;
    el.append(text);
  }

  if (icon && iconPosition === 'trailing') el.append(icon);

  if (onClick) el.addEventListener('click', onClick);

  // before setLoading, which remembers it
  el.disabled = disabled;
  setLoading(el, loading);
  return el;
}

/** Changes the content and lets the width go along, for a button as wide as its text: measure, change, measure, move.
 * Then the width is free again; a timer does that when the end of the motion is never told. */
const pendingMorph = new WeakMap(); // el → ends a motion that still runs

function morphWidth(el, mutate) {
  if (el.dataset.width === 'full' || !el.isConnected) { mutate(); return; }
  const cancelPrev = pendingMorph.get(el);
  if (cancelPrev) cancelPrev(); // from the width of now
  const w0 = el.offsetWidth;
  mutate();
  el.style.width = 'auto';
  const w1 = el.offsetWidth;
  el.style.width = w0 + 'px';
  el.dataset.morphing = '';
  void el.offsetWidth; // a layout in between, so that the motion has a start
  el.style.width = w1 + 'px';

  let fallback;
  const cancel = () => {
    clearTimeout(fallback);
    el.removeEventListener('transitionend', onEnd);
    pendingMorph.delete(el);
  };
  const release = () => {
    cancel();
    el.style.width = '';
    delete el.dataset.morphing;
  };
  const onEnd = (e) => {
    if (e.target === el && e.propertyName === 'width') release();
  };
  el.addEventListener('transitionend', onEnd);
  // longer than --duration-200; with reduced motion the end never comes
  fallback = setTimeout(release, 400);
  pendingMorph.set(el, cancel);
}

/** The ring, for every kind of button. */
export function setLoading(el, loading) {
  morphWidth(el, () => {
    const existing = el.querySelector('.c-button__spinner');
    if (loading) {
      if (!existing) {
        const spinner = document.createElement('span');
        spinner.className = 'c-button__spinner';
        spinner.setAttribute('aria-hidden', 'true');
        el.prepend(spinner);
      }
      el.dataset.loading = '';
      el.setAttribute('aria-busy', 'true');
      // Really off, not only for the pointer: the keys would press it again, which on Pay means twice. Only what was
      // switched off here is switched on again.
      if (!el.disabled) { el.dataset.loadingDisabled = ''; el.disabled = true; }
    } else {
      existing?.remove();
      delete el.dataset.loading;
      el.removeAttribute('aria-busy');
      if (el.dataset.loadingDisabled !== undefined) {
        delete el.dataset.loadingDisabled;
        el.disabled = false;
      }
    }
  });
}

const CHECK_PATH = 'M5 12l5 5L20 7'; // tabler check

/** A tick for a moment, with another label if given. Only where nothing else says that it worked. */
export function setSuccess(el, { label = null, duration = 1400 } = {}) {
  if (el.dataset.success !== undefined) return;

  const original = [...el.childNodes].filter(n => !n.classList?.contains('c-button__spinner'));
  const originalDisabled = el.disabled;

  morphWidth(el, () => {
    el.textContent = '';
    el.dataset.success = '';
    el.disabled = true;
    delete el.dataset.loading;
    el.removeAttribute('aria-busy');

    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('viewBox', '0 0 24 24');
    svg.setAttribute('fill', 'none');
    svg.setAttribute('aria-hidden', 'true');
    svg.classList.add('c-button__icon');
    const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    path.setAttribute('d', CHECK_PATH);
    path.setAttribute('stroke', 'currentColor');
    path.setAttribute('stroke-width', '2.5');
    path.setAttribute('stroke-linecap', 'round');
    path.setAttribute('stroke-linejoin', 'round');
    svg.append(path);
    el.append(svg);

    const text = document.createElement('span');
    text.className = 'c-button__label';
    text.setAttribute('role', 'status'); // a screen reader hears it
    if (label) text.textContent = label;
    el.append(text);
  });

  setTimeout(() => {
    morphWidth(el, () => {
      el.textContent = '';
      el.append(...original);
      delete el.dataset.success;
      el.disabled = originalDisabled;
    });
  }, duration);
}
