/** The small card of a running call while the user is elsewhere in the app. One for each host; another call of
 * showCallBar changes the card that is there.
 * showCallBar({ name, address, avatar, text, startedAt, state, caps, audio, onReturn, onHangUp, onMute, onSpeaker,
 * host, strings }) → el; hideCallBar(host). startedAt null = it still rings on the other side, "Calling…". caps {
 * mute, speaker } = what this device can do; without it there is no button. audio { muted, speaker } comes from C#
 * and is what the buttons show. `text` is the sentence of C#, only for a call without a name. */
import { getStrings } from './strings-runtime.js';
import { icon } from './icons.js';
import { createAvatar, truncateAddressMiddle } from './avatar.js';

const callBars = new WeakMap(); // host → its card

export function formatCallDuration(ms) {
  const total = Math.max(0, Math.floor(ms / 1000));
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  const mm = h > 0 ? String(m).padStart(2, '0') : String(m);
  const ss = String(s).padStart(2, '0');
  return (h > 0 ? h + ':' + mm : mm) + ':' + ss;
}

/** The line of both views of a call: "4:07 · Connected" or "Calling…". */
export function callStateLine(startedAt, muted, strings = getStrings()) {
  if (startedAt == null) return strings.callCalling || 'Calling…';
  const t = formatCallDuration(Date.now() - startedAt);
  return t + ' · ' + (muted ? (strings.callMuted || 'Muted') : (strings.callConnected || 'Connected'));
}

/** A round button; `on` = aria-pressed. */
export function callToggle(kind, glyph, label, onClick) {
  const b = document.createElement('button');
  b.type = 'button';
  b.className = 'c-callctl';
  b.dataset.kind = kind;
  b.setAttribute('aria-label', label);
  b.setAttribute('aria-pressed', 'false');
  b.append(icon(glyph, { size: 20 }));
  if (onClick) b.addEventListener('click', onClick);
  return b;
}

function applyAudio(entry, strings) {
  const { el, audio } = entry;
  const mute = el.querySelector('.c-callctl[data-kind="mute"]');
  if (mute) {
    mute.setAttribute('aria-pressed', audio.muted ? 'true' : 'false');
    mute.setAttribute('aria-label', strings.callMute || 'Mute');   // aria-pressed says the state, the label stays
    mute.replaceChildren(icon(audio.muted ? 'microphone-off' : 'microphone', { size: 20 }));
  }
  const spk = el.querySelector('.c-callctl[data-kind="speaker"]');
  if (spk) spk.setAttribute('aria-pressed', audio.speaker ? 'true' : 'false');
  el.querySelector('.c-callbar__state').textContent = callStateLine(entry.startedAt, audio.muted, strings);
}

export function showCallBar({
  name = '', address = '', avatar = null, text = '', startedAt = Date.now(),
  caps = {}, audio = {}, onReturn, onHangUp, onMute, onSpeaker,
  host = document.body, strings = getStrings(),
} = {}) {
  const shownName = name || truncateAddressMiddle(address || '') || text;   // the sentence of C# can hold the name as the contact wrote it, so it comes last
  const existing = callBars.get(host);
  if (existing) {
    existing.startedAt = startedAt;
    existing.audio = { muted: !!audio.muted, speaker: !!audio.speaker };
    existing.el.querySelector('.c-callbar__name').textContent = shownName;
    // The name and the photo can come later.
    const main = existing.el.querySelector('.c-callbar__main');
    if (main && main.tagName === 'BUTTON') {
      main.setAttribute('aria-label', (strings.callOpen || 'Open call') + (shownName ? ', ' + shownName : ''));
    }
    const idKey = [name, address, avatar || ''].join('\n');
    if (idKey !== existing.idKey) {
      existing.idKey = idKey;
      const oldAv = main && main.querySelector('.c-avatar');
      if (oldAv) oldAv.replaceWith(createAvatar({ src: avatar, name, address, size: 36 }));
    }
    applyAudio(existing, strings);
    return existing.el;
  }

  const el = document.createElement('div');
  el.className = 'c-callbar';
  el.setAttribute('role', 'region');
  el.setAttribute('aria-label', strings.callOngoing || 'Ongoing call');

  const interactive = typeof onReturn === 'function';
  const main = document.createElement(interactive ? 'button' : 'div');
  main.className = 'c-callbar__main';
  if (interactive) {
    main.type = 'button';
    main.setAttribute('aria-label', (strings.callOpen || 'Open call') + (shownName ? ', ' + shownName : ''));
    main.addEventListener('click', onReturn);
  } else {
    main.dataset.static = '';
    main.style.pointerEvents = 'none';
  }
  main.append(createAvatar({ src: avatar, name, address, size: 36 }));
  const who = document.createElement('span');
  who.className = 'c-callbar__who';
  const n = document.createElement('span');
  n.className = 'c-callbar__name';
  n.textContent = shownName;
  const st = document.createElement('span');
  st.className = 'c-callbar__state';
  who.append(n, st);
  main.append(who);
  el.append(main);

  const ctl = document.createElement('div');
  ctl.className = 'c-callbar__controls';
  /* The button changes at the tap, because C# answers a moment later and a second tap would send the same again. The
   * answer of C# (setCallAudio) has the last word. */
  const flip = (key, send) => () => {
    const want = !entry.audio[key];
    if (send(want) === false) return;   // the page refused: nothing changes
    entry.audio[key] = want;
    applyAudio(entry, strings);
  };
  if (caps.mute && onMute) ctl.append(callToggle('mute', 'microphone', strings.callMute || 'Mute', flip('muted', onMute)));
  if (caps.speaker && onSpeaker) ctl.append(callToggle('speaker', 'volume', strings.callSpeaker || 'Speaker', flip('speaker', onSpeaker)));

  const hangup = document.createElement('button');
  hangup.type = 'button';
  hangup.className = 'c-callbar__hangup';
  hangup.setAttribute('aria-label', strings.hangUp || 'Hang up');
  hangup.append(icon('phone-end', { size: 22 }));
  if (onHangUp) hangup.addEventListener('click', onHangUp);
  ctl.append(hangup);
  el.append(ctl);

  host.append(el);
  /* No frames come while C# hides this view, so a timer opens it too. */
  const open = () => { if (el.isConnected && callBars.get(host) && callBars.get(host).el === el) el.dataset.open = ''; };
  requestAnimationFrame(() => requestAnimationFrame(open));
  setTimeout(open, 300);

  const entry = { el, startedAt, audio: { muted: !!audio.muted, speaker: !!audio.speaker }, timer: 0,
    idKey: [name, address, avatar || ''].join('\n') };
  applyAudio(entry, strings);
  entry.timer = setInterval(() => {
    if (entry.startedAt == null) return;   // it still rings: no time
    st.textContent = callStateLine(entry.startedAt, entry.audio.muted, strings);
  }, 1000);
  callBars.set(host, entry);
  return el;
}

export function hideCallBar(host = document.body) {
  const entry = callBars.get(host);
  if (!entry) return false;
  callBars.delete(host);
  clearInterval(entry.timer);
  const { el } = entry;
  if (el.dataset.open === undefined) { el.remove(); return true; } // it goes before it came in
  delete el.dataset.open;
  let removed = false;
  const remove = () => { if (!removed) { removed = true; el.remove(); } };
  el.addEventListener('transitionend', (e) => { if (e.target === el) remove(); });
  setTimeout(remove, 400); // with reduced motion the end never comes
  return true;
}
