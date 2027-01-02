/** An incoming call: who calls, Accept and Decline, and the two quiet ways Silence (only here; the other side still
 * hears it ring) and Message (declines with a short text). On a desktop a card.
 * showIncomingCall({ host, caller, sub, onAccept, onDecline, onIgnore, ignore, onSilence, onDeclineMessage, strings
 * }) → el; a button without its function is not there. The app passes ignore: false: nothing but the buttons ends
 * the call, because C# goes on ringing. updateIncomingCall(el, { silenced }) is the answer of C#;
 * hideIncomingCall(el) when the other side hung up. */
import { getStrings } from './strings-runtime.js';
import { icon } from './icons.js';
import { createAvatar, truncateAddressMiddle } from './avatar.js';
import { openOverlay, dismissOverlay, setOverlayOpts, isOverlayOpen } from './overlay.js';
import { createSheet } from './sheet.js';
import { createCallBackdrop, createE2eChip } from './call-screen.js';

const sheets = new WeakMap();   // the call → its open sheet with the message

export function showIncomingCall({
  host,
  caller = {},
  sub = '',
  onAccept,
  onDecline,
  onIgnore,
  ignore = true,
  onSilence,
  onDeclineMessage,
  strings = getStrings(),
} = {}) {
  const el = document.createElement('section');
  el.className = 'c-callin';
  el.setAttribute('role', 'alertdialog');
  el.setAttribute('aria-modal', 'true');
  el.setAttribute('aria-label',
    (strings.incomingCall || 'Incoming voice call')
    + ((caller.name || caller.address) ? ', ' + (caller.name || truncateAddressMiddle(caller.address)) : ''));
  el.tabIndex = -1;

  const card = document.createElement('div');
  card.className = 'c-callin__card';
  card.append(createCallBackdrop({ avatar: caller.avatar, name: caller.name, address: caller.address }));

  const top = document.createElement('div');
  top.className = 'c-callin__top';
  top.append(createE2eChip(strings));
  card.append(top);

  const id = document.createElement('div');
  id.className = 'c-callin__identity';
  const avatarWrap = document.createElement('span');
  avatarWrap.className = 'c-callin__avatar'; // the rings move here
  avatarWrap.append(createAvatar({
    src: caller.avatar, name: caller.name, address: caller.address, size: 112,
  }));
  const name = document.createElement('span');
  name.className = 'c-callin__name';
  name.textContent = caller.name || truncateAddressMiddle(caller.address || '');
  const subEl = document.createElement('span');
  subEl.className = 'c-callin__sub';
  subEl.textContent = sub || strings.incomingCall || 'Incoming voice call';
  id.append(avatarWrap, name, subEl);
  card.append(id);

  let acted = false; // one answer for each call
  const act = (fn) => () => {
    if (acted) return;
    acted = true;
    closeDeclineSheet(el);
    dismissOverlay(el);
    if (fn) fn();
  };

  // the quiet row
  const quick = document.createElement('div');
  quick.className = 'c-callin__quick';
  if (typeof onSilence === 'function') {
    const s = document.createElement('button');
    s.type = 'button';
    s.className = 'c-callin__pill';
    s.dataset.kind = 'silence';
    s.append(icon('bell-off', { size: 18 }));
    const t = document.createElement('span');
    t.textContent = strings.callSilence || 'Silence';
    s.append(t);
    s.addEventListener('click', () => {
      if (acted || s.disabled) return;
      // The focus goes to Accept first: a button that is off would drop it out of the dialog.
      const acc = el.querySelector('.c-callin__circle[data-kind="accept"]');
      if (acc && document.activeElement === s) acc.focus({ preventScroll: true });
      s.disabled = true;           // one tap; C# answers with updateIncomingCall
      onSilence();
    });
    quick.append(s);
  }
  if (typeof onDeclineMessage === 'function') {
    const m = document.createElement('button');
    m.type = 'button';
    m.className = 'c-callin__pill';
    m.dataset.kind = 'message';
    m.setAttribute('aria-haspopup', 'dialog');
    m.append(icon('message', { size: 18 }));
    const t = document.createElement('span');
    t.textContent = strings.callMessage || 'Message';
    m.append(t);
    m.addEventListener('click', () => {
      if (acted) return;
      openDeclineSheet(el, {
        host,
        name: caller.name || truncateAddressMiddle(caller.address || ''),
        strings,
        onSend: (text) => {
          if (acted) return;
          acted = true;
          closeDeclineSheet(el);
          dismissOverlay(el);
          onDeclineMessage(text);
        },
      });
    });
    quick.append(m);
  }
  if (quick.childElementCount) card.append(quick);

  const actions = document.createElement('div');
  actions.className = 'c-callin__actions';
  const action = (kind, glyph, label, fn) => {
    const wrap = document.createElement('span');
    wrap.className = 'c-callin__action';
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'c-callin__circle';
    b.dataset.kind = kind;
    b.setAttribute('aria-label', label);
    b.append(icon(glyph, { size: 30 }));
    b.addEventListener('click', act(fn));
    const l = document.createElement('span');
    l.className = 'c-callin__label';
    l.setAttribute('aria-hidden', 'true');
    l.textContent = label;
    wrap.append(b, l);
    actions.append(wrap);
  };
  action('decline', 'phone-end', strings.decline || 'Decline', onDecline);
  if (ignore) action('ignore', 'bell-off', strings.ignore || 'Ignore', onIgnore);
  action('accept', 'phone', strings.accept || 'Accept', onAccept);
  // The focus starts on Accept: with Decline an Enter by habit would end the call.
  actions.querySelector('[data-kind="accept"]').dataset.autofocus = '';
  card.append(actions);
  el.append(card);
  // While the sheet is open, a tap on the call closes the sheet. Only while it is really open, not while it fades.
  el.addEventListener('click', (e) => {
    const sh = sheets.get(el);
    if (!sh || !isOverlayOpen(sh)) return;
    e.preventDefault();
    e.stopPropagation();
    closeDeclineSheet(el);
  }, true);

  // Esc and a tap outside do the quietest thing (ignore) and never decline; without `ignore` they do nothing.
  // data-silent: the other side hung up, which is not "ignore".
  setOverlayOpts(el, { host, lightDismiss: ignore, escDismiss: ignore, onDismiss: () => {
    if (!acted && el.dataset.silent === undefined) {
      acted = true;
      if (onIgnore) onIgnore();
    }
  } });
  openOverlay(el);
  return el;
}

/** The answer of C# to Silence. */
export function updateIncomingCall(el, { silenced = false, strings = getStrings() } = {}) {
  if (!el) return;
  const s = el.querySelector('.c-callin__pill[data-kind="silence"]');
  if (!s) return;
  if (silenced) {
    s.disabled = true;
    s.dataset.done = '';
    s.replaceChildren(icon('bell-off', { size: 18 }));
    const t = document.createElement('span');
    t.textContent = strings.callSilenced || 'Silenced';
    s.append(t);
  }
}

/** The other side hung up: closes without onIgnore, and the sheet with it. */
export function hideIncomingCall(el) {
  closeDeclineSheet(el);
  el.dataset.silent = '';
  dismissOverlay(el);
}

/* ——— declining with a message ——— Three texts, or one of your own. C# sends it as a normal chat message. The
 * longest one is the same as VoIPManager.DECLINE_MESSAGE_MAX. */
export const DECLINE_MESSAGE_MAX = 500;

function closeDeclineSheet(ringEl) {
  const sh = sheets.get(ringEl);
  if (!sh) return;
  sheets.delete(ringEl);
  delete ringEl.dataset.sheet;
  dismissOverlay(sh);
}

export function declinePresets(strings = getStrings()) {
  return [
    strings.declineMsgPreset1 || 'Can’t talk now. I’ll call you back.',
    strings.declineMsgPreset2 || 'I’m in a meeting.',
    strings.declineMsgPreset3 || 'Please text me.',
  ];
}

function openDeclineSheet(ringEl, { host, name, strings, onSend }) {
  const prev = sheets.get(ringEl);
  if (prev && isOverlayOpen(prev)) return;   // a sheet that still closes does not stop a new one
  if (prev) sheets.delete(ringEl);
  const content = document.createElement('div');
  content.className = 'c-declinemsg';

  const sub = document.createElement('p');
  sub.className = 'c-declinemsg__sub';
  // split and join: a "$&" in a name would be read as a command by replace()
  sub.textContent = (strings.declineMsgSub || '{name} gets it as a normal chat message.').split('{name}').join(name);
  content.append(sub);

  const list = document.createElement('div');
  list.className = 'c-declinemsg__list';
  let sent = false;
  const send = (text) => {
    const v = String(text || '').trim();
    if (sent || !v || v.length > DECLINE_MESSAGE_MAX) return;
    sent = true;
    onSend(v);
  };
  declinePresets(strings).forEach((p) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'c-declinemsg__opt';
    b.append(icon('message', { size: 20 }));
    const t = document.createElement('span');
    t.textContent = p;
    b.append(t);
    b.addEventListener('click', () => send(p));
    list.append(b);
  });

  // your own text: the row becomes a field
  const write = document.createElement('button');
  write.type = 'button';
  write.className = 'c-declinemsg__opt c-declinemsg__write';
  write.append(icon('pencil', { size: 20 }));
  const wt = document.createElement('span');
  wt.textContent = strings.declineMsgWrite || 'Write a message…';
  write.append(wt);
  list.append(write);
  content.append(list);

  const form = document.createElement('form');
  form.className = 'c-declinemsg__form';
  form.hidden = true;
  const input = document.createElement('input');
  input.type = 'text';
  input.className = 'c-declinemsg__input';
  input.maxLength = DECLINE_MESSAGE_MAX;
  input.setAttribute('aria-label', strings.declineMsgWrite || 'Write a message…');
  input.placeholder = strings.declineMsgWrite || 'Write a message…';
  input.autocomplete = 'off';
  const go = document.createElement('button');
  go.type = 'submit';
  go.className = 'c-declinemsg__send';
  go.setAttribute('aria-label', strings.declineMsgSend || 'Send and decline');
  go.append(icon('send-2', { size: 20 }));
  form.append(input, go);
  form.addEventListener('submit', (e) => { e.preventDefault(); send(input.value); });
  content.append(form);
  write.addEventListener('click', () => {
    write.hidden = true;
    form.hidden = false;
    input.focus();
  });

  const sh = createSheet({
    title: strings.declineMsgTitle || 'Decline with a message',
    content,
    host,
    onDismiss: () => {
      // only the newest sheet counts: an older one that still fades must not touch the call
      if (sheets.get(ringEl) === sh) {
        sheets.delete(ringEl);
        delete ringEl.dataset.sheet;
      }
    },
    strings,
  });
  sh.classList.add('c-declinemsg-sheet');
  sheets.set(ringEl, sh);
  /* The call stands above the usual dark layer, so the sheet stands above the call and the call darkens itself; a
   * tap on it closes the sheet. */
  ringEl.dataset.sheet = '';
  openOverlay(sh);
}
