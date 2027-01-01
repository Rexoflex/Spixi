/** The large view of a running call; on a desktop a card in the middle. Small again it is the card of callbar.js. One
 * for each host. showCallScreen({ name, address, avatar, startedAt, caps, audio, onMinimise, onMute, onSpeaker,
 * onHangUp, host, strings }) → el; hideCallScreen(host).
 * The line about the encryption says only what is true for EVERY call between two people. */
import { getStrings } from './strings-runtime.js';
import { icon } from './icons.js';
import { createAvatar, identityIndex, safeImageSrc, truncateAddressMiddle } from './avatar.js';
import { callStateLine, callToggle } from './callbar.js';

const screens = new WeakMap(); // host → its view

/** The colour behind a call: the photo, blurred, or the colour of the address. */
export function createCallBackdrop({ avatar = null, name = '', address = '' } = {}) {
  const bd = document.createElement('div');
  bd.className = 'c-callbg c-idhue';
  bd.dataset.hue = String(identityIndex(address || name));
  bd.setAttribute('aria-hidden', 'true');
  const src = safeImageSrc(avatar);
  if (src) {
    const img = document.createElement('img');
    img.className = 'c-callbg__img';
    img.alt = '';
    img.addEventListener('error', () => img.remove(), { once: true });
    img.src = src;
    bd.append(img);
  }
  return bd;
}

/** "End-to-end encrypted", the one line about it. */
export function createE2eChip(strings = getStrings()) {
  const c = document.createElement('span');
  c.className = 'c-calle2e';
  c.append(icon('lock', { size: 16 }));
  const t = document.createElement('span');
  t.textContent = strings.callE2e || 'End-to-end encrypted';
  c.append(t);
  return c;
}

function labelled(btn, label) {
  const wrap = document.createElement('span');
  wrap.className = 'c-callscreen__ctl';
  const l = document.createElement('span');
  l.className = 'c-callscreen__ctl-label';
  l.setAttribute('aria-hidden', 'true');
  l.textContent = label;
  wrap.append(btn, l);
  return wrap;
}

function apply(entry, strings) {
  const { el, audio } = entry;
  const mute = el.querySelector('.c-callctl[data-kind="mute"]');
  if (mute) {
    // aria-pressed says the state, the label stays
    mute.setAttribute('aria-pressed', audio.muted ? 'true' : 'false');
    mute.setAttribute('aria-label', strings.callMute || 'Mute');
    mute.replaceChildren(icon(audio.muted ? 'microphone-off' : 'microphone', { size: 26 }));
    const l = mute.parentElement && mute.parentElement.querySelector('.c-callscreen__ctl-label');
    // the word below is the label, so it stays too
    if (l) l.textContent = strings.callMute || 'Mute';
  }
  const spk = el.querySelector('.c-callctl[data-kind="speaker"]');
  if (spk) spk.setAttribute('aria-pressed', audio.speaker ? 'true' : 'false');
  el.querySelector('.c-callscreen__state').textContent = callStateLine(entry.startedAt, audio.muted, strings);
}

export function showCallScreen({
  name = '', address = '', avatar = null, startedAt = null,
  caps = {}, audio = {}, onMinimise, onMute, onSpeaker, onHangUp,
  host = document.body, strings = getStrings(),
} = {}) {
  const existing = screens.get(host);
  if (existing) {
    existing.startedAt = startedAt;
    existing.audio = { muted: !!audio.muted, speaker: !!audio.speaker };
    existing.el.querySelector('.c-callscreen__name').textContent = name || truncateAddressMiddle(address || '');
    // The name and the photo can come later.
    const idKey = [name, address, avatar || ''].join('\n');
    if (idKey !== existing.idKey) {
      existing.idKey = idKey;
      const card = existing.el.querySelector('.c-callscreen__card');
      const oldBg = card.querySelector('.c-callbg');
      if (oldBg) oldBg.replaceWith(createCallBackdrop({ avatar, name, address }));
      const oldAv = existing.el.querySelector('.c-callscreen__avatar');
      if (oldAv) {
        const av = createAvatar({ src: avatar, name, address, size: 112 });
        av.classList.add('c-callscreen__avatar');
        oldAv.replaceWith(av);
      }
    }
    apply(existing, strings);
    return existing.el;
  }

  const el = document.createElement('section');
  el.className = 'c-callscreen';
  el.setAttribute('role', 'region');
  el.setAttribute('aria-label', strings.callOngoing || 'Ongoing call');

  const card = document.createElement('div');
  card.className = 'c-callscreen__card';
  card.append(createCallBackdrop({ avatar, name, address }));   // inside the card: the whole screen on a phone, the card on a desktop

  const top = document.createElement('div');
  top.className = 'c-callscreen__top';
  if (onMinimise) {
    const min = document.createElement('button');
    min.type = 'button';
    min.className = 'c-callctl c-callscreen__min';
    min.setAttribute('aria-label', strings.callMinimise || 'Minimise');
    min.append(icon('arrows-minimize', { size: 20 }));
    min.addEventListener('click', onMinimise);
    top.append(min);
  }
  top.append(createE2eChip(strings));
  card.append(top);

  const who = document.createElement('div');
  who.className = 'c-callscreen__who';
  const av = createAvatar({ src: avatar, name, address, size: 112 });
  av.classList.add('c-callscreen__avatar');
  const n = document.createElement('h2');
  n.className = 'c-callscreen__name';
  n.textContent = name || truncateAddressMiddle(address || '');
  const st = document.createElement('p');
  st.className = 'c-callscreen__state';
  st.setAttribute('aria-live', 'off');
  who.append(av, n, st);
  card.append(who);

  const ctl = document.createElement('div');
  ctl.className = 'c-callscreen__controls';
  /* The button changes at the tap, see callbar.js. */
  const flip = (key, send) => () => {
    const want = !entry.audio[key];
    if (send(want) === false) return;   // the page refused: nothing changes
    entry.audio[key] = want;
    apply(entry, strings);
  };
  if (caps.mute && onMute) {
    ctl.append(labelled(callToggle('mute', 'microphone', strings.callMute || 'Mute', flip('muted', onMute)), strings.callMute || 'Mute'));
  }
  if (caps.speaker && onSpeaker) {
    ctl.append(labelled(callToggle('speaker', 'volume', strings.callSpeaker || 'Speaker', flip('speaker', onSpeaker)), strings.callSpeaker || 'Speaker'));
  }
  const end = document.createElement('button');
  end.type = 'button';
  end.className = 'c-callscreen__end';
  end.setAttribute('aria-label', strings.hangUp || 'Hang up');
  end.append(icon('phone-end', { size: 28 }));
  if (onHangUp) end.addEventListener('click', onHangUp);
  ctl.append(labelled(end, strings.callEnd || 'End'));
  card.append(ctl);
  el.append(card);

  host.append(el);
  /* data-open fades it in. No frames come while C# hides this view, so a timer does it too; the first one counts. */
  const open = () => { if (el.isConnected && screens.get(host) && screens.get(host).el === el) el.dataset.open = ''; };
  requestAnimationFrame(() => requestAnimationFrame(open));
  setTimeout(open, 300);

  const entry = { el, startedAt, audio: { muted: !!audio.muted, speaker: !!audio.speaker }, timer: 0,
    idKey: [name, address, avatar || ''].join('\n') };
  apply(entry, strings);
  entry.timer = setInterval(() => {
    if (entry.startedAt == null) return;
    st.textContent = callStateLine(entry.startedAt, entry.audio.muted, strings);
  }, 1000);
  screens.set(host, entry);
  return el;
}

export function hideCallScreen(host = document.body) {
  const entry = screens.get(host);
  if (!entry) return false;
  screens.delete(host);
  clearInterval(entry.timer);
  entry.el.remove();   // C# changes the size of the view: no fade
  return true;
}
