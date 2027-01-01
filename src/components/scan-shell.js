/** The view of the scanner: the card that asks for the camera, the frame, the light. The camera itself is in
 * src/bridge/scan-page.js.
 * createScanView({ state, onRequestPermission(ctrl), onDecode(text), onTorch(on, ctrl), onCancel, strings });
 * setScanState(el, state) with 'starting' | 'prompt' | 'denied' | 'scanning'; deliverScanResult(el, text) brings a
 * code. 'starting' = the camera was allowed before: no card, a dark view, and after START_WAIT_MS without an answer
 * the card.
 * One code for each view. An empty text is not sent, and neither is one that holds 'ixian:qrresult:': a code is a
 * text of a stranger and must not look like a command. */
import { getStrings } from './strings-runtime.js';
import { icon } from './icons.js';
import { createTopbar } from './topbar.js';
import { createButton, setLoading } from './button.js';
import { onceCtrl } from './once-ctrl.js';

const scanState = new WeakMap(); // el → { state, delivered, requesting, opts, els }

const STATES = ['starting', 'prompt', 'denied', 'scanning'];
const START_WAIT_MS = 2000;                      // a camera that is allowed opens well within this time

function sync(st) {
  const { root, frame, hint, torch, card, disc, cardTitle, cardCopy, cta } = st.els;
  const { strings } = st.opts;
  const scanning = st.state === 'scanning';
  const starting = st.state === 'starting';
  root.dataset.state = st.state;

  frame.hidden = !scanning;
  hint.hidden = !scanning;
  if (torch) torch.hidden = !scanning || !st.hasTorch;
  card.hidden = scanning || starting;
  if (scanning) {
    hint.textContent = strings.scanHint || 'Point your camera at a Spixi QR code';
    return;
  }
  if (starting) return;

  const denied = st.state === 'denied';
  disc.dataset.hue = denied ? 'warning' : 'primary';
  disc.textContent = '';
  // the sign for "no camera"
  disc.append(icon(denied ? 'eye-off' : 'scan', { size: 20 }));
  cardTitle.textContent = denied
    ? (strings.scanDeniedTitle || 'Camera access is off')
    : (strings.scanPromptTitle || 'Scan a QR code');
  cardCopy.textContent = denied
    ? (strings.scanDeniedCopy
      || 'Spixi can’t use the camera right now. Allow camera access for Spixi in your device settings, then try again.')
    : (strings.scanPromptCopy
      || 'Spixi needs the camera to scan a contact’s QR code. Nothing is captured until you allow it.');
  const label = cta.querySelector('.c-button__label');
  if (label) {
    label.textContent = denied
      ? (strings.tryAgain || 'Try again')
      : (strings.allowCamera || 'Allow camera');
  }
}

export function createScanView({
  state = 'prompt', onRequestPermission, onDecode, onTorch, hasTorch = true, onCancel, strings = getStrings(),
} = {}) {
  const el = document.createElement('section');
  el.className = 'c-scan';
  el.append(createTopbar({
    variant: 'view',
    title: strings.scanTitle || 'Scan QR code',
    onBack: onCancel,                            // ixian:back
    backLabel: strings.back || 'Back',
  }));

  const cam = document.createElement('div');
  cam.className = 'c-scan__camera';

  // html5-qrcode puts its <video> here
  const feed = document.createElement('div');
  feed.className = 'c-scan__feed';
  feed.setAttribute('aria-hidden', 'true');
  cam.append(feed);

  const frame = document.createElement('div');
  frame.className = 'c-scan__frame';
  frame.setAttribute('aria-hidden', 'true');
  for (const pos of ['tl', 'tr', 'bl', 'br']) {
    const c = document.createElement('span');
    c.className = 'c-scan__corner';
    c.dataset.pos = pos;
    frame.append(c);
  }
  cam.append(frame);

  const hint = document.createElement('p');
  hint.className = 'c-scan__hint';
  hint.setAttribute('role', 'status');
  cam.append(hint);

  let torch = null;
  if (onTorch) {                                 // only with a light
    torch = document.createElement('button');
    torch.type = 'button';
    torch.className = 'c-scan__torch';
    torch.setAttribute('aria-pressed', 'false');
    torch.setAttribute('aria-label', strings.torch || 'Torch');
    torch.append(icon('torch', { size: 24 }));   // its last path is the light: seen only when it is on (scan-shell.css)
    let torchBusy = false;
    torch.addEventListener('click', () => {
      if (torchBusy) return;
      const on = torch.getAttribute('aria-pressed') !== 'true';
      torch.setAttribute('aria-pressed', String(on));   // shown at once, taken back when it fails
      torchBusy = true;
      const ctrl = onceCtrl(
        () => { torchBusy = false; },
        () => { torchBusy = false; torch.setAttribute('aria-pressed', String(!on)); },
      );
      try { onTorch(on, ctrl); } catch { ctrl.fail(); } // a throw counts as a failure
    });
    cam.append(torch);
  }

  // the card
  const card = document.createElement('div');
  card.className = 'c-scan__card';
  const disc = document.createElement('span');
  disc.className = 'c-disc';
  const cardTitle = document.createElement('p');
  cardTitle.className = 'c-scan__card-title';
  const cardCopy = document.createElement('p');
  cardCopy.className = 'c-scan__copy';
  const cta = createButton({ label: strings.allowCamera || 'Allow camera', size: 44, width: 'full' });
  card.append(disc, cardTitle, cardCopy, cta);
  cam.append(card);

  // The flash after a code; a screen reader hears the line below it.
  const success = document.createElement('div');
  success.className = 'c-scan__success';
  success.hidden = true;
  success.setAttribute('aria-hidden', 'true');
  const successDisc = document.createElement('span');
  successDisc.className = 'c-scan__success-disc';
  successDisc.append(icon('check', { size: 32 }));
  success.append(successDisc);
  cam.append(success);

  el.append(cam);

  const st = {
    state: STATES.includes(state) ? state : 'prompt',
    delivered: false,
    requesting: false,
    hasTorch,
    opts: { onRequestPermission, onDecode, onTorch, onCancel, strings },
    els: { root: el, frame, hint, torch, card, disc, cardTitle, cardCopy, cta, success },
  };
  scanState.set(el, st);

  function beginRequest() {                      // "Allow camera" and "Try again" do the same
    if (st.requesting) return;
    st.requesting = true;
    setLoading(cta, true);
    const ctrl = onceCtrl(
      () => { st.requesting = false; setLoading(cta, false); setScanState(el, 'scanning'); },
      () => { st.requesting = false; setLoading(cta, false); setScanState(el, 'denied'); },
    );
    try {
      if (onRequestPermission) onRequestPermission(ctrl); else ctrl.done();
    } catch { ctrl.fail(); }                     // a throw counts as a failure
  }
  st.beginRequest = beginRequest;                // for startScanRequest()
  cta.addEventListener('click', beginRequest);

  sync(st);
  return el;
}

/** The same as a tap on the card, for a camera that was allowed before. Only from 'prompt' or 'starting'; a failure
 * shows the card "no permission". */
export function startScanRequest(el) {
  const st = scanState.get(el);
  if (!st || (st.state !== 'prompt' && st.state !== 'starting') || !st.beginRequest) return;
  st.beginRequest();
  if (st.state === 'starting') {                 // no answer in time: the card asks
    setTimeout(() => { if (st.state === 'starting') setScanState(el, 'prompt'); }, START_WAIT_MS);
  }
}

/** Whether the camera has a light: the button is there only then. */
export function setScanTorch(el, has) {
  const st = scanState.get(el);
  if (!st) return;
  st.hasTorch = !!has;
  sync(st);
}

/** Changes the state; 'scanning' shows the frame, the line and the light. */
export function setScanState(el, state) {
  const st = scanState.get(el);
  if (!st || !STATES.includes(state) || st.state === state) return;
  st.state = state;
  sync(st);
}

/** A code was read. Only the first one counts; after the flash it goes to onDecode. */
export function deliverScanResult(el, text) {
  const st = scanState.get(el);
  if (!st || st.state !== 'scanning' || st.delivered) return;
  const payload = String(text == null ? '' : text).trim();
  if (!payload) return;
  if (payload.includes('ixian:qrresult:')) return;   // a code that looks like a command: not sent
  st.delivered = true;
  st.els.success.hidden = false;
  st.els.hint.textContent = st.opts.strings.scanned || 'Code scanned';
  setTimeout(() => {                             // after the flash
    if (st.opts.onDecode) st.opts.onDecode(payload);
  }, 350);
}
