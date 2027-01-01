/** The message field: attach, the text that grows to five lines, and one round button at the end. That button is
 * Send, or Save while a message is edited, the microphone with an empty field (when the page allows voice), Stop
 * while an agent works, or Send of a recording.
 * No sound runs here: C# records, and the recording bar shows what C# says. The setters below change the field from
 * outside.
 * maxLength (0 = no limit) is held HERE and not in the page: send() empties the field after onSend, so a page that
 * says no would lose the text. Over the limit nothing is sent, the text stays, and onTooLong(length, max) tells the
 * page. */
import { getStrings } from './strings-runtime.js';
import { icon } from './icons.js';
import { createAvatar, safeImageSrc } from './avatar.js';
import { formatVoiceClock, fillVoiceSlots } from './message-bubble.js';   // the same m:ss as in the bubble
import { fileKind } from './typed-bubbles.js';   // the tile of a quoted file
import { mountFormatBar } from './format-bar.js';   // the bar for bold, italic and so on
import { isMediaUrl } from './media-bubble.js';   // a picture that C# serves by itself

/* The menu of a message can be open while the field keeps the focus (overlay.js sets data-keep-editable). Keys then
 * belong to the menu and not to the text. */
export const menuOverField = () => !!(typeof document !== 'undefined' && document.querySelector('[data-keep-editable]'));

/* WHICH KIND OF FIELD a chat has is ONE answer, its form. fit(input) sets the height of the text field for the text in it;
   shrink() makes a field small that the user made large, and says if it did. Every chat has CHAT_FORM: at most 5 lines, never
   large. An agent chat has the form of agent-field.js. */
const CHAT_FORM = {
  fit(input) {
    input.style.height = 'auto';
    const cs = getComputedStyle(input);
    const line = parseInt(cs.lineHeight, 10) || 24;
    // border-box: the padding belongs to the limit, else the fifth line would be cut
    const pad = (parseInt(cs.paddingTop, 10) || 0) + (parseInt(cs.paddingBottom, 10) || 0);
    if (input.scrollHeight) input.style.height = Math.min(input.scrollHeight, line * 5 + pad) + 'px';   // 0 = it is not on screen now
  },
  shrink: () => false,
};
const composerForm = new WeakMap();   // composer el → its form; none = CHAT_FORM
const formOf = (el) => composerForm.get(el) || CHAT_FORM;
/** setComposerForm(el, form | null) — another kind of field, also in an open chat with a text in it. */
export function setComposerForm(el, form) {
  if (form) composerForm.set(el, form); else composerForm.delete(el);
  formOf(el).fit(el.querySelector('.c-composer__input'));
}
/** shrinkComposer(el) → true when a large field became small. */
export function shrinkComposer(el) { return !!el && formOf(el).shrink(); }

const MENTION_MAX = 8;   // rows in the list for "@"

export function createComposer({
  placeholder = 'Message',
  voice = false,
  onSend,
  onAttach,
  onTyping,
  onRecord,
  onVoiceCancel = null,   // the cross of the recording bar → ixian:voicerec:cancel
  onVoiceSend = null,     // Send of the recording bar → ixian:voicerec:send
  mentionSource = null,   // () => [{ name, address, avatar }]: the members for "@"; null = no list
  maxLength = 0,          // counted on the text without the spaces around it, in UTF-16 units
  onTooLong = null,       // (length, max); the field itself shows that it is too long
  strings = getStrings(),
} = {}) {
  const el = document.createElement('div');
  el.className = 'c-composer';

  const field = document.createElement('div');
  field.className = 'c-composer__field';

  /* Attach stands inside the field. aria-expanded says that its tray is open (attach-sheet.js sets it), and the
   * glyph then turns into a cross. */
  const attach = document.createElement('button');
  attach.type = 'button';
  attach.className = 'c-composer__attach';
  attach.setAttribute('aria-label', strings.attach || 'Attach');
  attach.append(icon('circle-plus', { size: 24 }));
  if (onAttach) attach.addEventListener('click', onAttach);
  field.append(attach);

  const input = document.createElement('textarea');
  input.className = 'c-composer__input';
  input.rows = 1;
  input.placeholder = placeholder;
  input.setAttribute('aria-label', placeholder);
  field.append(input);
  el.append(field);

  const action = document.createElement('button');
  action.type = 'button';
  action.className = 'c-composer__action';
  el.append(action);

  const sendIcon = () => { action.textContent = ''; action.append(icon('send-2', { size: 20 })); };
  const micIcon = () => { action.textContent = ''; action.append(icon('microphone', { size: 20 })); };

  const hasText = () => input.value.trim().length > 0;

  /* Without the spaces around it, because C# cuts them before it sends and counts the price. */
  const textLen = () => input.value.trim().length;
  /* with photos ready to send the text is their caption, which has a limit of its own */
  const mediaN = () => (composerMedia.get(el) || { n: 0 }).n;
  /* C# still prepares a photo: Send waits */
  const mediaBusy = () => !!(composerMedia.get(el) || {}).busy;
  const capMax = () => {
    const m = composerMedia.get(el);
    return m && m.n > 0 && m.maxLength > 0 ? (maxLength > 0 ? Math.min(maxLength, m.maxLength) : m.maxLength) : maxLength;
  };
  const overLimit = () => capMax() > 0 && textLen() > capMax();

  /* The number of letters, from 90 % of the limit on: the user sees it before he tries to send, for example after a
   * long paste. */
  let counter = null;
  const syncCounter = () => {
    const max = capMax();
    if (!max) { if (counter) { counter.remove(); counter = null; } return; }
    const len = textLen();
    const show = len > max * 0.9;
    if (!show) { if (counter) { counter.remove(); counter = null; } return; }
    if (!counter) {
      counter = document.createElement('span');
      counter.className = 'c-composer__counter t-body-xs';
      counter.setAttribute('aria-hidden', 'true');   // a screen reader hears it from the page when the send is refused
      field.append(counter);
    }
    const over = len > max;
    counter.textContent = (over ? '−' : '') + Math.abs(max - len).toLocaleString();
    if (over) counter.setAttribute('data-over', ''); else counter.removeAttribute('data-over');
  };

  /* Stop has the place of Send while the field is empty. The button never changes under a finger, and a tap in the first moment
     after Stop came, or went by itself, does nothing: it was meant for the button of before. */
  let pressed = false, stopFlipAt = -STOP_GUARD_MS;
  const wantsStop = () => composerStop.has(el) && !composerRec.has(el) && !composerCtx.has(el) && !hasText() && !mediaN();
  const syncAction = () => {
    const stopHere = action.dataset.mode === 'stop', stopNext = wantsStop();
    if (pressed && stopHere !== stopNext) return;
    if (stopHere !== stopNext && !hasText()) stopFlipAt = performance.now();
    paintAction(stopNext);
  };
  const release = () => { if (pressed) { pressed = false; syncAction(); } };
  const paintAction = (stopNext) => {
    action.removeAttribute('aria-busy');   // only the branch for photos below sets it
    action.removeAttribute('aria-disabled');
    if (stopNext) {
      const busy = composerStop.get(el).state === '2';   // stopping: the tap went out, the agent has not answered yet
      delete action.dataset.ctx;
      action.replaceChildren(icon('player-stop-filled', { size: 24 }));
      action.dataset.mode = 'stop';
      action.disabled = false;
      action.toggleAttribute('data-stopping', busy);
      if (busy) action.setAttribute('aria-disabled', 'true');
      action.setAttribute('aria-label', busy ? strings.agentStopping || 'Stopping…' : strings.agentStop || 'Stop');
      return;
    }
    action.removeAttribute('data-stopping');
    /* While the recording bar is up, this button sends the recording, in the same place. It counts before every
     * other state: the bar hides the field. */
    if (composerRec.has(el)) {
      delete action.dataset.ctx;
      action.textContent = '';
      action.append(icon('send-2', { size: 20 }));
      action.dataset.mode = 'voicesend';
      action.disabled = false;
      action.setAttribute('aria-label', strings.sendVoice || 'Send voice message');
      return;
    }
    /* While a message is edited the button is Save, off for an empty or too long text. The context is read each
     * time, so a change from outside gives the button another name. The page sees the context in onSend and sends
     * ixian:chatedit:. */
    const ctxNow = composerCtx.get(el);
    if (ctxNow && ctxNow.kind === 'edit') {
      action.textContent = '';
      action.append(icon('check', { size: 20 }));
      action.dataset.mode = 'send';
      action.dataset.ctx = 'edit';
      /* the same text as before is no edit */
      const unchanged = ctxNow.prefillText != null && input.value.trim() === String(ctxNow.prefillText).trim();
      action.disabled = !hasText() || overLimit() || unchanged;
      action.setAttribute('aria-label', strings.saveEdit || 'Save');
      return;
    }
    delete action.dataset.ctx;
    /* The microphone only when the page allows voice, the field is empty and there is no reply and no edit: a voice
     * message is neither. */
    if (composerVoice.get(el) && !ctxNow && !hasText() && !mediaN()) {   // with photos the button is Send
      micIcon();
      action.dataset.mode = 'mic';
      action.disabled = false;
      action.setAttribute('aria-label', strings.record || 'Record voice message');
    } else {
      sendIcon();
      action.dataset.mode = 'send';
      action.disabled = (!hasText() && !mediaN()) || overLimit() || mediaBusy();   // photos can go without a text
      if (mediaBusy()) action.setAttribute('aria-busy', 'true');   // C# still prepares a photo
      action.setAttribute('aria-label', strings.send || 'Send');
    }
  };

  const grow = () => formOf(el).fit(input);

  const send = (byTouch) => {
    const text = input.value.trim();
    if (!text && !mediaN()) return;   // photos can go without a text
    // Leave before onSend and before the field is emptied: the text stays. Enter and the button both come through here.
    /* the same for a caption that is too long, with its own message */
    const media = composerMedia.get(el);
    if (media && media.n > 0 && media.busy) return;   // a photo is not ready: nothing happens, the caption stays
    if (media && media.n > 0 && media.maxLength > 0 && text.length > media.maxLength) {
      const cb = media.onTooLong || onTooLong;
      if (cb) { try { cb(text.length, media.maxLength); } catch (_) {} }
      syncCounter();
      syncAction();
      return;
    }
    if (maxLength > 0 && text.length > maxLength) {
      if (onTooLong) { try { onTooLong(text.length, maxLength); } catch (_) {} }
      syncCounter();
      syncAction();
      return;
    }
    /* An edit ends inside onSend, and that puts the text from before the edit back into the field. So the field is
     * not emptied after an edit. */
    const ctxBefore = composerCtx.get(el);
    // Enter on a text without a change does nothing, like Save
    if (ctxBefore && ctxBefore.kind === 'edit' && ctxBefore.prefillText != null && text === String(ctxBefore.prefillText).trim()) return;
    const hadMedia = mediaN() > 0;   // read before onSend, which sets the number of photos to 0
    if (onSend) onSend(text);
    const editClosed = !!ctxBefore && ctxBefore.kind === 'edit' && composerCtx.get(el) !== ctxBefore;
    if (!editClosed) input.value = '';
    shrinkComposer(el);   // after the text is out, so that the messages move one time
    grow();
    syncCounter();
    syncAction();
    /* After photos and a tap the field gets no focus: on Android the keyboard would open over them. After a mouse
     * click or a key it does, else the focus would stay on this button, which is the microphone now, and the space
     * bar would start a recording. */
    if (!(hadMedia && byTouch)) input.focus();
    else if (document.activeElement === action) action.blur();   // the button is the microphone now: a space bar must not reach it
  };

  input.addEventListener('input', (e) => {
    grow();
    syncCounter();     // a paste comes here too
    syncAction();
    // an event made by code is no typing
    if (onTyping && e.isTrusted) onTyping(); // the page limits how often ixian:typing goes out
  });
  // Enter sends with a real keyboard, Shift+Enter is a new line. On a touch keyboard Enter is a new line.
  input.addEventListener('keydown', (e) => {
    // an Enter that ends an IME composition does not send
    if (e.isComposing || e.keyCode === 229) return;
    if (e.key === 'Enter' && !e.shiftKey && matchMedia('(hover: hover)').matches) {
      e.preventDefault();
      if (menuOverField()) return;   // not under an open message menu
      send();
    }
  });
  /* One tap, one start: C# needs a moment to answer, and a second tap in it would start again. */
  let micAt = 0;
  /* What the press before this click was. A click from the keyboard has no pointerdown, so an old press counts only
   * for 1.5 s. */
  let downType = '', downAt = 0;
  action.addEventListener('pointerdown', (e) => {
    downType = e.pointerType || ''; downAt = performance.now();
    pressed = true;
    for (const t of ['pointerup', 'pointercancel']) window.addEventListener(t, () => setTimeout(release, STOP_RELEASE_MS), { once: true });   // the click comes first
  });   // performance.now: the clock of the device can jump
  action.addEventListener('click', (e) => { onAction(e); release(); });
  function onAction(e) {
    const byTouch = e.detail > 0 && (downType === 'touch' || downType === 'pen') && performance.now() - downAt < 1500;
    downType = '';
    const mode = action.dataset.mode;
    if (performance.now() - stopFlipAt < STOP_GUARD_MS) return;
    if (mode === 'stop') {
      const s = composerStop.get(el);
      if (!s || s.state !== '1') return;
      s.onStop();
      if (!byTouch && matchMedia('(hover: hover)').matches) input.focus(); else action.blur();   // this button is the microphone next, and a space bar would start a recording
      return;
    }
    if (mode === 'mic') {
      const t = Date.now();
      if (t - micAt < MIC_GUARD_MS) return;
      micAt = t;
      if (onRecord) onRecord();
      return;
    }
    if (mode === 'voicesend') {
      const rec = composerRec.get(el);
      /* A double tap on the microphone ends on this same button, which now sends: a tap right after the bar opened
       * does not count. */
      if (!rec || rec.pending || Date.now() - rec.openedAt < SEND_GUARD_MS) return;
      markRecPending(el);
      if (onVoiceSend) onVoiceSend();
      return;
    }
    send(byTouch);
  }

  if (mentionSource) wireMentions(el, input, mentionSource, strings);
  mountFormatBar(el, { field, input, strings });   // the button Aa and its bar

  /* Escape in this area ends a recording, like its cross */
  el.addEventListener('keydown', (e) => {
    const r = composerRec.get(el);
    if (e.key !== 'Escape' || !r || menuOverField()) return;
    e.preventDefault();
    e.stopPropagation();
    r.cancelNow();
  });

  composerVoice.set(el, !!voice);
  composerParts.set(el, { field, input, action, strings, onVoiceCancel });
  composerSync.set(el, () => { syncCounter(); syncAction(); });   // setComposerContext gives the button its name through this
  syncCounter();
  syncAction();
  return el;
}

/* —— "@" opens a list of members ——
 * At the start of a line or after a space. It gets shorter while the user types; arrows, Enter, Tab, Esc or a tap;
 * "@Name " goes in. A blind group gives no members. Names as text only. */
const MENTION_FRAG_RE = /(?:^|[\s\n])@([\p{L}\p{N}_]*)$/u;
function wireMentions(el, input, mentionSource, strings) {
  let box = null, options = [], active = -1;

  const close = () => {
    if (box) { box.remove(); box = null; }
    options = []; active = -1;
    input.removeAttribute('aria-activedescendant');
    input.removeAttribute('aria-expanded');
  };

  // the "@word" that ends at the cursor, or null
  const fragment = () => {
    const pos = input.selectionStart;
    if (pos == null || pos !== input.selectionEnd) return null;   // none while text is marked
    const m = MENTION_FRAG_RE.exec(input.value.slice(0, pos));
    if (!m) return null;
    return { query: m[1], at: pos - m[1].length - 1 };            // where the "@" stands
  };

  const matches = (query) => {
    let list = [];
    try { list = mentionSource() || []; } catch (_) { list = []; }
    const seen = new Set(); const uniq = [];
    for (const m of list) {                                       // each name once, none without a name
      if (!m || !m.name) continue;
      const k = m.name.toLowerCase();
      if (seen.has(k)) continue; seen.add(k); uniq.push(m);
    }
    const q = query.toLowerCase();
    if (!q) return uniq.slice(0, MENTION_MAX);
    const starts = uniq.filter((m) => m.name.toLowerCase().startsWith(q));
    const rest = uniq.filter((m) => !m.name.toLowerCase().startsWith(q) && m.name.toLowerCase().includes(q));
    return starts.concat(rest).slice(0, MENTION_MAX);
  };

  const setActive = (i) => {
    active = i;
    const rows = box ? box.querySelectorAll('.c-composer__mention') : [];
    rows.forEach((r, idx) => {
      const on = idx === active;
      r.classList.toggle('is-active', on);
      r.setAttribute('aria-selected', on ? 'true' : 'false');
      if (on) { input.setAttribute('aria-activedescendant', r.id); r.scrollIntoView({ block: 'nearest' }); }
    });
  };

  const insert = (member) => {
    const frag = fragment(); if (!frag) { close(); return; }
    const before = input.value.slice(0, frag.at);
    const after = input.value.slice(input.selectionStart);
    const ins = '@' + member.name + ' ';
    input.value = before + ins + after;
    const caret = (before + ins).length;
    close();
    input.dispatchEvent(new Event('input'));       // grows and sets the button; an event made by code sends no ixian:typing
    input.focus();
    try { input.setSelectionRange(caret, caret); } catch (_) {}
  };

  const open = (list) => {
    if (!box) {
      box = document.createElement('div');
      box.className = 'c-composer__mentions u-scroll';
      box.setAttribute('role', 'listbox');
      box.setAttribute('aria-label', strings.mentionMembers || 'Members');
      el.append(box);                              // stands over the field (bottom: 100% of el)
      input.setAttribute('aria-expanded', 'true');
    }
    box.textContent = '';
    options = list;
    list.forEach((m, idx) => {
      const row = document.createElement('button');
      row.type = 'button';
      row.className = 'c-composer__mention';
      row.id = 'c-mention-opt-' + idx;
      row.setAttribute('role', 'option');
      row.append(createAvatar({ src: m.avatar || null, name: m.name, address: m.address || '', size: 24 }));
      const nm = document.createElement('span');
      nm.className = 'c-composer__mention-name';
      nm.textContent = m.name;
      row.append(nm);
      // mousedown, so that the field keeps the focus until the name is in
      row.addEventListener('mousedown', (e) => { e.preventDefault(); insert(m); });
      box.append(row);
    });
    setActive(0);
  };

  const refresh = () => {
    const frag = fragment();
    if (!frag) { close(); return; }
    const list = matches(frag.query);
    if (!list.length) { close(); return; }
    open(list);
  };

  input.addEventListener('input', refresh);
  input.addEventListener('click', refresh);
  // In the capture phase, so before Enter sends and Esc ends a reply: while the list is open the keys belong to it.
  input.addEventListener('keydown', (e) => {
    if (!box) return;
    // a key that belongs to an IME composition does not pick
    if (e.isComposing || e.keyCode === 229) return;
    if (e.key === 'ArrowDown') { e.preventDefault(); e.stopImmediatePropagation(); setActive((active + 1) % options.length); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); e.stopImmediatePropagation(); setActive((active - 1 + options.length) % options.length); }
    else if (e.key === 'Enter' || e.key === 'Tab') { e.preventDefault(); e.stopImmediatePropagation(); if (options[active]) insert(options[active]); }
    else if (e.key === 'Escape') { e.preventDefault(); e.stopImmediatePropagation(); close(); }
  }, true);
  input.addEventListener('blur', () => { setTimeout(close, 120); });   // a tap on a row comes first
}

/* —— the strip over the text: the message that is answered or edited —— */
const composerCtx = new WeakMap(); // composer el → what is answered or edited now
const composerSync = new WeakMap(); // composer el → sets its button and its counter again
const resyncComposer = (el) => { const f = composerSync.get(el); if (f) f(); };

/* An edit has put the old message into the field: to cancel it must bring back what the user had typed before, else
 * the old text would be sent once more. */
/* The Back of the page calls this with refocus: false, so that no keyboard opens. True when there was a strip. */
export function cancelComposerContext(el, { refocus = true } = {}) {
  const c = el ? composerCtx.get(el) : null;
  if (!c) return false;
  setComposerContext(el, null); // an edit brings the text back in there
  if (c.onCancel) c.onCancel();
  /* the cross had the focus and is gone: the field takes it */
  const input = el.querySelector('.c-composer__input');
  if (input && refocus) { try { input.focus({ preventScroll: true }); } catch (e) { input.focus(); } }
  if (input && !refocus && document.activeElement === input) input.blur();
  return true;
}

/* The picture at the end of the strip: a data: image or a picture that C# serves, the tile of a file, a microphone.
 * Anything else = none. Decoration: the words name the message. */
const CTX_TILE_SRC_RE = /^data:image\/(?:jpeg|jpg|png|gif|webp);base64,[A-Za-z0-9+/]+=*$/i;
function ctxTile(tile) {
  if (!tile || typeof tile !== 'object') return null;
  let t = null;
  if (tile.type === 'image') {
    const originSrc = isMediaUrl(tile.src) ? tile.src : '';   // served by C#; only this property takes it
    const src = safeImageSrc(String(tile.src || ''));   // a local image only
    if (!originSrc && (!src || !CTX_TILE_SRC_RE.test(src))) return null;
    t = document.createElement('img');
    t.alt = '';
    t.decoding = 'async';
    if (originSrc) {   // a picture that does not load: none
      const im = t;
      im.addEventListener('error', () => im.remove(), { once: true });
      t.src = originSrc;
    } else t.src = src;
  } else if (tile.type === 'file') {
    const ext = String(tile.ext || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 4);
    t = document.createElement('span');
    t.dataset.file = '';
    t.className = 'c-fbubble__icon';   // the look of the file card, smaller (composer.css)
    t.dataset.kind = ext ? fileKind('f.' + ext.toLowerCase()).family : 'other';
    if (ext) { const lab = document.createElement('span'); lab.className = 'c-fbubble__ext'; lab.textContent = ext; t.append(lab); }
    else t.append(icon('file-isr', { size: 20 }));
  } else if (tile.type === 'voice') {
    t = document.createElement('span');
    t.dataset.voice = '';
    t.append(icon('microphone', { size: 20 }));
  } else return null;
  t.classList.add('c-composer__ctx-tile');
  t.setAttribute('aria-hidden', 'true');
  return t;
}

/* ══ How the field moves ══ A change of its height lands in the layout in ONE frame, and the page moves the messages
 * one time, at the event `c-composer-shift`. detail.phase: 'open' = it has grown, slide the rows · 'close' = it will
 * get lower by detail.dy, hold the room · 'end' and 'set' = it has changed, no slide.
 * What moves does so by transform and clip: a moving height would lay out all messages in every frame. Never a
 * transform on #chat-composer itself. */
const COMPOSER_SHIFT = 'c-composer-shift';   // chat.html listens for it
function ctxToken(name, fallback) {
  try { return getComputedStyle(document.documentElement).getPropertyValue(name).trim() || fallback; } catch (e) { return fallback; }
}
/* to close is faster than to open */
export function composerMotion(kind) {
  const base = parseFloat(ctxToken('--duration-200', '200ms'));
  const shut = kind !== 'open';
  const ms = Number.isFinite(base) ? Math.round(shut ? base * 0.75 : base) : 0;
  const easing = shut ? ctxToken('--easing-accelerate', 'cubic-bezier(0.3, 0, 1, 1)') : ctxToken('--easing-standard', 'cubic-bezier(0.2, 0, 0, 1)');
  return { ms, easing };
}
export function emitComposerShift(el, phase, detail = {}) {
  if (!el) return;
  try { el.dispatchEvent(new CustomEvent(COMPOSER_SHIFT, { bubbles: true, detail: { ...detail, phase } })); } catch (e) {}
}
const bandAnims = new WeakMap();   // element → its slide that runs
/* where it stands on screen now, in the middle of a slide too */
export function bandY(el) {
  try {
    const t = getComputedStyle(el).transform;
    if (!t || t === 'none') return 0;
    const m = /^matrix(3d)?\(([^)]*)\)$/.exec(t);
    if (!m) return 0;
    const v = m[2].split(',').map(parseFloat);
    const y = m[1] ? v[13] : v[5];
    return Number.isFinite(y) ? y : 0;
  } catch (e) { return 0; }
}
export function canSlide(el) { return !!el && typeof el.animate === 'function'; }
/* hold: the end stays until the caller has changed the layout, in the same frame */
export function slideBand(els, from, to, ms, easing, hold = false) {
  const out = [];
  for (const el of els) {
    if (!el) continue;
    const run = bandAnims.get(el);
    if (run) { try { run.cancel(); } catch (e) {} bandAnims.delete(el); }
    if (!(ms > 0) || !canSlide(el) || (!hold && Math.abs(from - to) < 0.5)) continue;
    try {
      const a = el.animate([{ transform: 'translateY(' + from + 'px)' }, { transform: 'translateY(' + to + 'px)' }], { duration: ms, easing, fill: hold ? 'forwards' : 'none' });
      bandAnims.set(el, a);
      out.push(a);
    } catch (e) {}
  }
  return out;
}
export function stopBand(els) {
  for (const el of els) {
    const run = el && bandAnims.get(el);
    if (run) { try { run.cancel(); } catch (e) {} bandAnims.delete(el); }
  }
}
/* what stands above the field (the photos, the price) moves with its upper edge */
function bandAbove(el, stop) {
  const out = [];
  const slot = el.parentElement;
  if (slot) for (const c of slot.children) { if (c === el) break; out.push(c); }
  for (const c of el.children) { if (c === stop) break; out.push(c); }
  return out;
}

/* The strip is in the layout at its full height at once; the upper edge of the field is a clip that opens, and the
 * content fades in. To close is the same backwards, and its end removes the strip. A strip that opens again in the
 * middle of closing starts from where it stands. */
const ctxRuns = new WeakMap();   // composer el → { strip, open, anims, clip: [from, to], at, ms, done }
function ctxClipNow(el) {   // how many px of the upper edge are hidden right now
  const r = ctxRuns.get(el);
  if (!r) return 0;
  let p = 1;
  try { const t = r.anims[0] && r.anims[0].effect && r.anims[0].effect.getComputedTiming(); if (t && t.progress != null) p = t.progress; } catch (e) {}
  return r.clip[0] + (r.clip[1] - r.clip[0]) * p;
}
function stopCtxRun(el) {
  const r = ctxRuns.get(el);
  if (!r) return;
  ctxRuns.delete(el);
  r.done = true;
  clearTimeout(r.timer);
  for (const a of r.anims) { try { a.cancel(); } catch (e) {} }
  stopBand(r.band);
}
function ctxStripMotion(el, field, strip, open, clipFrom, clipTo, done) {
  const { ms, easing } = composerMotion(open ? 'open' : 'strip-close');
  /* A close in the middle of an open ends that run here: a late end of it would stop the close and leave an empty
   * strip. */
  let op0 = '1';
  try { op0 = getComputedStyle(strip).opacity || '1'; } catch (e) {}   // read before the fade is stopped
  stopCtxRun(el);
  let r = null;
  const finish = () => {
    if (r) { if (r.done) return; if (ctxRuns.get(el) === r) stopCtxRun(el); else r.done = true; }
    if (done) done();
  };
  if (!open) { strip.dataset.closing = ''; strip.setAttribute('inert', ''); }
  if (!(ms > 0) || !canSlide(field) || Math.abs(clipFrom - clipTo) < 0.5) { finish(); return false; }
  const rad = (() => { try { return getComputedStyle(field).borderTopLeftRadius || '0px'; } catch (e) { return '0px'; } })();
  const clip = (px) => 'inset(' + Math.max(0, px) + 'px 0px 0px 0px round ' + rad + ')';
  const band = bandAbove(el, field);
  r = { strip, open, anims: [], band, clip: [clipFrom, clipTo], ms, done: false, timer: 0 };
  ctxRuns.set(el, r);
  strip.style.animation = 'none';   // the animation in the stylesheet is only for an engine without Web Animations
  try {
    r.anims.push(field.animate([{ clipPath: clip(clipFrom) }, { clipPath: clip(clipTo) }], { duration: ms, easing, fill: open ? 'none' : 'forwards' }));
    const fade = open
      ? [{ opacity: 0, offset: 0 }, { opacity: 0, offset: 0.3 }, { opacity: 1, offset: 1 }]
      : [{ opacity: op0, offset: 0 }, { opacity: 0, offset: 0.5 }, { opacity: 0, offset: 1 }];
    r.anims.push(strip.animate(fade, { duration: ms, easing, fill: open ? 'none' : 'forwards' }));
  } catch (e) { finish(); return false; }
  slideBand(band, clipFrom, clipTo, ms, easing, !open);
  r.anims[0].onfinish = finish;
  const a0 = r.anims[0];   // ends also when no frame comes; an animation that is paused is left alone
  r.timer = setTimeout(() => { if (!r.done && ctxRuns.get(el) === r && a0.playState !== 'paused') finish(); }, ms + 120);
  return true;
}

/** setComposerContext(el, ctx | null). ctx = { kind: 'reply' | 'edit', title, text, prefill, prefillText, tile,
 * onCancel, strings }; tile = { type: 'image', src } | { type: 'file', ext } | { type: 'voice' }.
 * The strip is the first line inside the field. An edit puts the message into the field. Esc ends it.
 * getComposerContext(el) gives it to the page when a message goes out. */
export function setComposerContext(el, ctx) {
  const input = el.querySelector('.c-composer__input');
  const field = el.querySelector('.c-composer__field');
  const vis = el.offsetHeight - ctxClipNow(el);   // the upper edge on screen now
  /* A strip that is just closing is dropped. An open one is changed in place (Reply to Edit), or closes below. */
  let droppedClosing = false;
  for (const old of el.querySelectorAll('.c-composer__ctx[data-closing]')) {
    const r = ctxRuns.get(el);
    if (r && r.strip === old) stopCtxRun(el);
    old.remove();
    droppedClosing = true;
  }
  const prev = el.querySelector('.c-composer__ctx');
  const closing = !!prev && !ctx;
  if (prev && !closing) { const r = ctxRuns.get(el); if (r && r.strip === prev) stopCtxRun(el); prev.remove(); }
  if (field && !closing) delete field.dataset.ctx;
  // Another strip over an edit: first bring back what the user had typed, else the old message would be sent as the new
  // one.
  const prevCtx = composerCtx.get(el);
  if (prevCtx && prevCtx.kind === 'edit' && input) {
    input.value = prevCtx._draft || '';
    input.dispatchEvent(new Event('input'));
  }
  if (!ctx) {
    composerCtx.delete(el);
    if (closing) {
      /* The field keeps its two lines while the strip closes. 'closing' at once: chat.html watches data-ctx and must
       * know now that nothing is open. */
      if (field) field.dataset.ctx = 'closing';
      /* The layout is held while the edge moves. The height without the strip is read one time, with nothing painted
       * between; the strip goes at the end. */
      const full = el.offsetHeight;
      prev.style.display = 'none';
      const shut = el.offsetHeight;
      prev.style.display = '';
      const clipNow = Math.max(0, full - vis);   // a close in the middle of an open starts there
      const end = () => {
        prev.remove();
        if (field && !field.querySelector(':scope > .c-composer__ctx')) delete field.dataset.ctx;
        emitComposerShift(el, 'end');
      };
      const m = composerMotion('strip-close');
      if (ctxStripMotion(el, field, prev, false, clipNow, full - shut, end)) emitComposerShift(el, 'close', { dy: full - shut, ms: m.ms, easing: m.easing });
    } else if (droppedClosing) emitComposerShift(el, 'end');
    resyncComposer(el);
    return;
  }
  composerCtx.set(el, ctx);
  const strings = ctx.strings || getStrings();

  const strip = document.createElement('div');
  strip.className = 'c-composer__ctx';
  strip.dataset.kind = ctx.kind;
  if (ctx.quoteKind) strip.dataset.quoteKind = String(ctx.quoteKind);   // what is quoted ('voice', 'file', …), for the stylesheet
  strip.append(icon(ctx.kind === 'edit' ? 'pencil' : 'share-3', { size: 18 }));
  const col = document.createElement('span');
  col.className = 'c-composer__ctx-info';
  const title = document.createElement('span');
  title.className = 'c-composer__ctx-title';
  title.textContent = ctx.title ||
    (ctx.kind === 'edit' ? (strings.editMessage || 'Edit message') : (strings.reply || 'Reply'));
  const text = document.createElement('span');
  text.className = 'c-composer__ctx-text';
  text.textContent = ctx.text || '';
  col.append(title, text);
  strip.append(col);
  /* a screen reader hears "Reply to Bob" or "Edit message", not only a name */
  strip.setAttribute('role', 'group');
  strip.setAttribute('aria-label', ctx.kind === 'edit' ? (strings.editMessage || 'Edit message')
    : (ctx.title ? (strings.replyingTo || 'Reply to') + ' ' + ctx.title : (strings.reply || 'Reply')));
  const tile = ctx.kind === 'reply' ? ctxTile(ctx.tile) : null;   // an edit has none
  if (tile) strip.append(tile);
  const x = document.createElement('button');
  x.type = 'button';
  x.className = 'c-composer__ctx-cancel';
  x.setAttribute('aria-label', strings.cancel || 'Cancel');
  x.append(icon('x', { size: 20 }));   // a cross of 20 px in a target of 32
  x.addEventListener('click', () => cancelComposerContext(el));
  strip.append(x);
  /* The strip is the first line of the field; data-ctx makes the field wrap. The line with the price stands above
   * the field. */
  if (field) { field.dataset.ctx = ctx.kind; field.prepend(strip); }
  else el.prepend(strip);

  if (input) {
    if (ctx.kind === 'edit' && ctx.prefill !== false) {
      /* what the user had typed before ANY edit; an edit over an edit has brought it back above */
      ctx._draft = input.value; // comes back on cancel
      /* The whole message when the page gives it (prefillText), else the short text of the strip. */
      input.value = ctx.prefillText != null ? String(ctx.prefillText) : (ctx.text || '');
      input.dispatchEvent(new Event('input')); // grows and sets the button, sends no typing
      try { input.setSelectionRange(input.value.length, input.value.length); } catch (_) {}   // the cursor at the end
    }
    // Esc ends what is open now; one listener for each field
    if (el.dataset.ctxWired === undefined) {
      el.dataset.ctxWired = '';
      input.addEventListener('keydown', (e) => {
        // with a message menu open, Esc belongs to the menu
        /* With a recording bar up, Escape belongs to the recording: a kept clip can come back while a reply is open,
         * and one key must not end both. */
        if (e.key === 'Escape' && composerCtx.has(el) && !composerRec.has(el) && !menuOverField()) cancelComposerContext(el);
      });
    }
    if (ctx.focus !== false) try { input.focus({ preventScroll: true }); } catch (e) { input.focus(); }   // preventScroll: the page keeps the message in view. focus: false = the user is somewhere else
  }
  /* A new strip has its full height now: one move of the messages, and the edge opens. Reply over Edit stays where
   * it is. */
  if (!prev && field) {
    const clipFrom = Math.max(0, el.offsetHeight - vis);
    const m = composerMotion('open');
    const ran = ctxStripMotion(el, field, strip, true, clipFrom, 0, null);
    emitComposerShift(el, 'open', { ms: ran ? m.ms : 0, easing: m.easing, dy: clipFrom });
  }
  resyncComposer(el);   // Save or Send
}

export function getComposerContext(el) { return composerCtx.get(el) || null; }

/* —— The recording ——
 * A tap on the microphone starts, 30 s at most. The bar takes the place of the field: a dot, the time, the wave,
 * discard and send. C# records and says what happens (voiceRec): 'recording' about each second, 'stopped' = the time
 * is up or something came between, and the clip is kept until the user decides; anything else closes the bar.
 * For a screen reader one line speaks at the start and at the stop; the time that runs is hidden. */
const composerVoice = new WeakMap();   // composer el → whether the page allows voice
const composerRec = new WeakMap();     // composer el → { state, baseMs, baseAt, openedAt, pending, bar, timer, … }
const composerParts = new WeakMap();   // composer el → { field, input, action, strings, onVoiceCancel }
const composerStop = new WeakMap();    // composer el → { state: '1' can be stopped | '2' stops now, onStop }
const STOP_GUARD_MS = 500;             // a double tap on Send does not stop the agent
const STOP_RELEASE_MS = 60;
const MIC_GUARD_MS = 800;              // one start for a double tap
const SEND_GUARD_MS = 400;             // the second tap on the microphone must not send
const REC_PENDING_MS = 4000;           // how long discard and send wait for C#; then they work again
const VOICE_REC_MAX_MS = 30000;        // = VoiceCodec.MaxDurationMs

/* The photos that wait above the field. With one or more the button is Send, also without a text, and the text is
 * the caption with a limit of its own (`maxLength`, onTooLong). */
const composerMedia = new WeakMap();   // composer el → { n, maxLength, onTooLong, busy }
/** setComposerMedia(el, n, { maxLength, onTooLong, busy }): n = 0 means no photos; busy = C# still prepares one, Send
 * waits. */
export function setComposerMedia(el, n, { maxLength = 0, onTooLong = null, busy = false } = {}) {
  if (!el) return;
  const c = Math.max(0, Number(n) || 0);
  if (c) composerMedia.set(el, { n: c, maxLength: Number(maxLength) || 0, onTooLong, busy: !!busy });
  else composerMedia.delete(el);
  resyncComposer(el);
}

/** setComposerStop(el, state, onStop) — '1' = the agent can be stopped, '2' = it stops now, '' = it does not work. */
export function setComposerStop(el, state, onStop) {
  const was = composerStop.get(el);
  if ((was ? was.state : '') === state) return;
  if (state) composerStop.set(el, { state, onStop }); else composerStop.delete(el);
  resyncComposer(el);
}

/** setComposerVoice(el, on): whether this chat may record. */
export function setComposerVoice(el, on) {
  if (!el || composerVoice.get(el) === !!on) return;   // no change, no drawing: the page calls this after every message of C#
  composerVoice.set(el, !!on);
  resyncComposer(el);
}

/** getComposerRecording(el) → 'recording' | 'stopped' | null */
export function getComposerRecording(el) {
  const r = el ? composerRec.get(el) : null;
  return r ? r.state : null;
}

function markRecPending(el) {
  const r = composerRec.get(el);
  if (!r) return;
  r.pending = true;
  r.bar.dataset.pending = '';
  clearTimeout(r.pendingTimer);
  r.pendingTimer = setTimeout(() => {
    const now = composerRec.get(el);
    if (now !== r) return;
    r.pending = false;
    delete r.bar.dataset.pending;
  }, REC_PENDING_MS);
}

/** C# has answered discard or send without a change of the state (voiceRec sendfail): both work again. */
export function releaseComposerRecording(el) {
  const r = el ? composerRec.get(el) : null;
  if (!r) return;
  r.pending = false;
  clearTimeout(r.pendingTimer);
  delete r.bar.dataset.pending;
}

function recElapsed(r) {
  const ms = r.state === 'recording' ? r.baseMs + (Date.now() - r.baseAt) : r.baseMs;
  return Math.min(VOICE_REC_MAX_MS, Math.max(0, ms));
}
/* The last 5 s: the time takes the warning colour and "{n} s left" lies over the start of the wave, without taking
 * room from it. The seconds are rounded up. The time keeps "0:07 / 0:30", so the limit is always seen. The dot stays
 * red. */
const REC_NEAR_MS = VOICE_REC_MAX_MS - 5000;
function paintRecTime(r) {
  const ms = recElapsed(r);
  r.time.textContent = fillVoiceSlots(r.strings.recordingTime || '{0} / {1}', formatVoiceClock(ms), formatVoiceClock(VOICE_REC_MAX_MS));
  const near = r.state === 'recording' && ms >= REC_NEAR_MS;
  if (near) r.bar.dataset.near = ''; else delete r.bar.dataset.near;
  const hint = near ? fillVoiceSlots(r.strings.voiceSecondsLeft || '{0} s left', String(Math.max(0, Math.ceil((VOICE_REC_MAX_MS - ms) / 1000)))) : '';
  if (r.hint.textContent !== hint) r.hint.textContent = hint;
  /* in one line beside 48 px of wave, or not at all */
  const cramped = !!hint && r.hint.scrollWidth > r.hint.clientWidth + 1;
  if (cramped !== r.hint.hasAttribute('data-cramped')) { if (cramped) r.hint.dataset.cramped = ''; else delete r.hint.dataset.cramped; }   // written only when it changes
}

/* The wave while it records. C# sends voiceRecLevel(0..100) about ten times a second: how loud, never the sound.
 * Each one is a new bar at the end, and the oldest leaves at the start. Dropped when the bar is closed or has
 * stopped, and when it is no number. 180 bars fill a wide desktop field; the colour comes from the place
 * (composer.css). */
const REC_WAVE_BARS = 180;
export function setComposerRecLevel(el, level) {
  const r = el ? composerRec.get(el) : null;
  if (!r || r.state !== 'recording') return;
  const n = Number(level);
  if (level === null || level === '' || typeof level === 'boolean' || !Number.isFinite(n)) return;
  const b = r.wave.firstElementChild;
  if (!b) return;
  b.style.setProperty('--rec-h', String(Math.max(0, Math.min(100, Math.round(n)))));
  r.wave.append(b);   // the oldest bar becomes the newest
}

/** setComposerRecording(el, state, elapsedMs): 'recording' | 'stopped' show the bar, anything else closes it.
 * elapsedMs = the clock of C#, 0 to 30 000. */
export function setComposerRecording(el, state, elapsedMs) {
  const parts = el ? composerParts.get(el) : null;
  if (!parts) return;
  const { field, action, strings, onVoiceCancel } = parts;
  const ms = Math.min(VOICE_REC_MAX_MS, Math.max(0, parseInt(elapsedMs, 10) || 0));
  let r = composerRec.get(el);
  if (state !== 'recording' && state !== 'stopped') {
    if (!r) return;
    clearInterval(r.timer);
    clearTimeout(r.pendingTimer);
    const hadFocus = r.bar.contains(document.activeElement);
    r.bar.remove();
    composerRec.delete(el);
    delete el.dataset.rec;
    formOf(el).fit(field.querySelector('.c-composer__input'));   // the field is on screen again: its form or its text can have changed
    resyncComposer(el);
    /* The button of the bar is gone with its focus: the microphone takes it, never the field, which would open the
     * keyboard. */
    if (hadFocus) { try { action.focus({ preventScroll: true }); } catch (e) { action.focus(); } }
    return;
  }
  if (!r) {
    shrinkComposer(el);   // the bar has the height of the small field
    const bar = document.createElement('div');
    bar.className = 'c-composer__rec';
    /* The bar is at least as high as the field is now, so nothing moves. */
    const ctxStrip = field.querySelector(':scope > .c-composer__ctx');   // the strip does not belong to the height of the line
    const h = field.offsetHeight - (ctxStrip ? ctxStrip.offsetHeight : 0);
    if (h > 0) bar.style.minHeight = h + 'px';
    const cancel = document.createElement('button');
    cancel.type = 'button';
    cancel.className = 'c-composer__rec-cancel';
    /* a bin, not a cross: the clip is thrown away */
    cancel.setAttribute('aria-label', strings.discardRecording || 'Discard recording');
    cancel.append(icon('trash', { size: 20 }));
    const dot = document.createElement('span');
    dot.className = 'c-composer__rec-dot';
    dot.setAttribute('aria-hidden', 'true');
    const time = document.createElement('span');
    time.className = 'c-composer__rec-time';
    time.setAttribute('aria-hidden', 'true');   // the line below speaks; a number each second would be too much
    const live = document.createElement('span');
    live.className = 'c-composer__rec-live';
    live.setAttribute('role', 'status');
    live.setAttribute('aria-live', 'polite');
    /* the wave is decoration, and the words near the limit */
    const wave = document.createElement('span');
    wave.className = 'c-composer__rec-wave';
    wave.setAttribute('aria-hidden', 'true');
    for (let i = 0; i < REC_WAVE_BARS; i++) {
      const b = document.createElement('span');
      b.className = 'c-composer__rec-bar';
      wave.append(b);
    }
    const hint = document.createElement('span');
    hint.className = 'c-composer__rec-hint';
    hint.setAttribute('aria-hidden', 'true');
    /* One track for both: the words lie over the wave and never take room from it. */
    const track = document.createElement('span');
    track.className = 'c-composer__rec-track';
    track.append(wave, hint);
    bar.append(cancel, dot, time, track, live);
    r = { state: '', baseMs: 0, baseAt: Date.now(), openedAt: Date.now(), pending: false, pendingTimer: 0, timer: 0, bar, time, live, strings, wave, hint };
    const cancelNow = () => {
      const cur = composerRec.get(el);
      if (!cur || cur.pending) return;
      markRecPending(el);
      if (onVoiceCancel) onVoiceCancel();
    };
    cancel.addEventListener('click', cancelNow);
    r.cancelNow = cancelNow;
    field.after(bar);
    composerRec.set(el, r);
    el.dataset.rec = '';
    resyncComposer(el);   // the button sends now
  }
  const prev = r.state;
  /* the time never runs backwards: this clock can be a little ahead of C# */
  const shown = prev === 'recording' && state === 'recording' ? recElapsed(r) : 0;
  r.state = state;
  r.baseMs = Math.max(ms, shown);
  r.baseAt = Date.now();
  /* Only another state is an answer to discard or send. */
  if (prev !== state && r.pending) { r.pending = false; clearTimeout(r.pendingTimer); delete r.bar.dataset.pending; }
  r.bar.dataset.state = state;
  clearInterval(r.timer);
  r.timer = 0;
  if (state === 'recording') {
    r.timer = setInterval(() => {
      if (composerRec.get(el) !== r) { clearInterval(r.timer); return; }
      paintRecTime(r);
    }, 250);
  }
  paintRecTime(r);
  if (prev !== state) {
    const words = state === 'recording'
      ? (strings.recordingVoice || 'Recording voice message')
      : fillVoiceSlots(strings.recordingStoppedAt || 'Recording stopped, {0}', formatVoiceClock(ms));
    /* words that come in together with their region are often not read */
    if (prev === '') setTimeout(() => { if (composerRec.get(el) === r && r.state === state) r.live.textContent = words; }, 100);
    else r.live.textContent = words;
  }
}

/** The price of a message in a bot chat, a line above the field that stays. An empty text takes it away.
 * `costText` is a whole sentence from C#, in the language of the user, and is shown as it is: the price is for each
 * kB, so nothing may be added. */
export function setComposerCost(el, costText, strings = getStrings()) {
  const prev = el.querySelector('.c-composer__cost');
  if (prev) prev.remove();
  if (!costText) return;
  const line = document.createElement('div');
  line.className = 'c-composer__cost';
  line.append(icon('wallet', { size: 14 }));
  const t = document.createElement('span');
  t.textContent = String(costText);
  line.append(t);
  el.prepend(line); // always on top
}
