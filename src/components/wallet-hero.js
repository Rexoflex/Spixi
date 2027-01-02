/** The top of the Wallet: the title, the balance with an eye to hide it, a fiat line when C# sends one, and Send,
 * Receive and Scan. The numbers come as texts from C#.
 * A hidden balance shows dots, and the real text stands nowhere in the page. The eye has the same label in both
 * states; aria-pressed says which. This part also fills the space behind the status bar.
 * createWalletHero({ … }) → header; setWalletBalance(el, { balance, fiat }); setBalanceHidden(el, hidden);
 * setWalletHeroCompact(el, compact). Its colour is the token --gradient-wallet-hero. */
import { getStrings } from './strings-runtime.js';
import { icon } from './icons.js';

const MASK = '••••••';
const store = new WeakMap();   // el → { balance, fiat, hidden, strings }

function renderAmounts(el) {
  const s = store.get(el);
  if (!s) return;
  const amount = el.querySelector('.c-wallet-hero__amountvalue');
  const fiat = el.querySelector('.c-wallet-hero__fiat');
  const compact = el.querySelector('.c-wallet-hero__compactbal');
  if (amount) amount.textContent = s.hidden ? MASK : (s.balance || '');
  if (compact) compact.textContent = s.hidden ? MASK : (s.balance || '');
  if (fiat) {
    fiat.textContent = s.hidden ? '••••' : (s.fiat || '');
    fiat.hidden = !s.fiat;
  }
  const eye = el.querySelector('.c-wallet-hero__eye');
  if (eye) {
    eye.setAttribute('aria-pressed', String(!!s.hidden));   // the label stays the same
    eye.textContent = '';
    eye.append(icon(s.hidden ? 'eye-off' : 'eye', { size: 22 }));   // the sign shows the state
  }
}

function quickAction({ glyph, label, onClick }) {
  const b = document.createElement('button');
  b.type = 'button';
  b.className = 'c-wallet-hero__qa';
  const circle = document.createElement('span');
  circle.className = 'c-wallet-hero__qacircle';
  circle.append(icon(glyph, { size: 24 }));
  b.append(circle, document.createTextNode(label));
  if (onClick) b.addEventListener('click', onClick);
  return b;
}

export function createWalletHero({
  title = 'Wallet', balance = '', unit = 'IXI', fiat = '', hidden = false,
  strings = getStrings(), onSend, onReceive, onScan, onToggleHidden,
} = {}) {
  const el = document.createElement('header');
  el.className = 'c-wallet-hero';

  const trow = document.createElement('div');
  trow.className = 'c-wallet-hero__titlerow';
  const t = document.createElement('h1');
  t.className = 'c-wallet-hero__title';
  t.textContent = strings.walletTitle || title;
  trow.append(t);
  // The small balance beside the title, only while the top is small.
  const toggleHidden = () => {
    const s = store.get(el);
    s.hidden = !s.hidden;
    renderAmounts(el);
    if (onToggleHidden) onToggleHidden(s.hidden);   // the page keeps the choice
  };
  const cb = document.createElement('span');
  cb.className = 'c-wallet-hero__compactbal';
  cb.setAttribute('aria-hidden', 'true');   // a screen reader has the large one
  // a tap on it hides the balance too
  cb.addEventListener('click', toggleHidden);
  trow.append(cb);
  el.append(trow);

  const bal = document.createElement('div');
  bal.className = 'c-wallet-hero__balance';
  const label = document.createElement('div');
  label.className = 'c-wallet-hero__label';
  label.textContent = strings.availableBalance || 'Available balance';
  bal.append(label);

  const row = document.createElement('div');
  row.className = 'c-wallet-hero__amountrow';
  const amount = document.createElement('div');
  amount.className = 'c-wallet-hero__amount';
  const value = document.createElement('span');
  value.className = 'c-wallet-hero__amountvalue';
  const u = document.createElement('span');
  u.className = 'c-wallet-hero__unit';
  u.textContent = unit;
  amount.append(value, u);
  const eye = document.createElement('button');
  eye.type = 'button';
  eye.className = 'c-wallet-hero__eye';
  eye.setAttribute('aria-label', strings.hideBalance || 'Hide balance');
  eye.addEventListener('click', (e) => {
    // Without this the click would go on to the whole area below and change it back: the sign that was tapped is gone
    // by then, so that area cannot tell where the tap came from.
    e.stopPropagation();
    toggleHidden();
  });
  // A tap anywhere on the balance does the same; the eye is the control for the keys and a screen reader.
  bal.addEventListener('click', toggleHidden);
  row.append(amount, eye);
  bal.append(row);

  const f = document.createElement('div');
  f.className = 'c-wallet-hero__fiat';
  bal.append(f);
  /* Balance and buttons in one box: small, it leaves the layout in one step and goes as a transform. */
  const main = document.createElement('div');
  main.className = 'c-wallet-hero__main';
  main.append(bal);
  el.append(main);

  const actions = document.createElement('div');
  actions.className = 'c-wallet-hero__actions';
  actions.append(
    quickAction({ glyph: 'arrow-up-right', label: strings.send || 'Send', onClick: onSend }),
    quickAction({ glyph: 'arrow-down-left', label: strings.receive || 'Receive', onClick: onReceive }),
    quickAction({ glyph: 'scan', label: strings.scan || 'Scan', onClick: onScan }),
  );
  main.append(actions);

  store.set(el, { balance, fiat, hidden: !!hidden, strings });
  renderAmounts(el);
  return el;
}

/** New numbers from C#; fiat '' hides the line. */
export function setWalletBalance(el, { balance, fiat } = {}) {
  const s = store.get(el);
  if (!s) return el;
  if (balance != null) s.balance = balance;
  if (fiat != null) s.fiat = fiat;
  renderAmounts(el);
  return el;
}

/** Hides or shows the balance. */
export function setBalanceHidden(el, hidden) {
  const s = store.get(el);
  if (!s) return el;
  s.hidden = !!hidden;
  renderAmounts(el);
  return el;
}

/** Small or full. Who scrolls decides (attachWalletScroll in wallet-shell.js). */
export function setWalletHeroCompact(el, compact) {
  if (!el) return el;
  if (compact) el.dataset.compact = ''; else delete el.dataset.compact;
  // What is hidden takes no focus and is not read out; for a WebView without `inert` by hand.
  for (const zone of el.querySelectorAll('.c-wallet-hero__balance, .c-wallet-hero__actions')) {
    if (compact) {
      zone.setAttribute('aria-hidden', 'true');
      if ('inert' in zone) zone.inert = true;
      for (const b of zone.querySelectorAll('button')) b.tabIndex = -1;
    } else {
      zone.removeAttribute('aria-hidden');
      if ('inert' in zone) zone.inert = false;
      for (const b of zone.querySelectorAll('button')) b.removeAttribute('tabindex');
    }
  }
  return el;
}
