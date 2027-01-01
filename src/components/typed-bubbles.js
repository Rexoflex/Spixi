/** The cards of a chat: a payment or a request for one, an app invite, a call, a file, a photo, and the line "Unread
 * messages".
 * C# sends the words of a state in the language of the user: the state itself is read from its glyph or its mark,
 * and the words come from `strings`. Names, titles and file names are text of another person: textContent only. */
import { getStrings } from './strings-runtime.js';
import { icon } from './icons.js';
import { safeImageSrc, identityIndex, createAvatar, markFace } from './avatar.js';
import { createBubbleRow, createClock, createTick, createRound, loadCta, paintRing } from './bubble-parts.js';
import { createButton } from './button.js';
import { formatFileSize } from './timestamp.js';   // the size of a file in words
import { formatIxiAmount } from './money.js';
import { createMediaBubble, setMediaSrc } from './media-bubble.js';   // a photo that came as a file stands on the tile of a picture

let tcardNoteUid = 0; // ids for the reason why Pay is off (aria-describedby)

/* The options of each payment card, so that setPaymentStatus can build it again in its place. New buttons also free
 * the latch of the old ones. */
const paymentOpts = new WeakMap();

function actionsRow(...buttons) {
  const r = document.createElement('div');
  r.className = 'c-tcard__actions';
  for (const b of buttons) if (b) { b.dataset.width = 'full'; r.append(b); }
  return r;
}

/* Two kinds of buttons. One that changes something (Pay, Join) works one time: a second tap could pay two times; the
 * next state from C# builds the card again. One that can be repeated (Retry, Open, Details, Call back) only ignores
 * a second tap right after the first. */
function oneShot(fn) {
  if (!fn) return undefined;
  return (e) => {
    const btn = e.currentTarget;
    if (btn.disabled || btn.dataset.acted !== undefined) return;
    btn.dataset.acted = '';
    btn.disabled = true;
    fn(e);
  };
}
function reentryGuard(fn) {
  if (!fn) return undefined;
  let last = 0;
  return (e) => {
    const now = Date.now();
    if (now - last < 500) return;
    last = now;
    fn(e);
  };
}

function amountTone(status, amount) {
  return status === 'completed' ? (String(amount).startsWith('+') ? 'positive' : 'neutral')
    : (status === 'declined' || status === 'canceled' || status === 'failed') ? 'void'
    : 'pending';
}
/* The row and the card in it. `gutter`: in a group the received messages stand beside a column for the photo, and a
 * card takes the same free column. */
function cardShell(direction, kind, gutter) {
  const row = createBubbleRow(direction, gutter);
  const el = document.createElement('div');
  el.className = 'c-tcard';
  el.dataset.kind = kind;
  row.append(el);
  return { row, el };
}
function part(cls, text = '') {
  const n = document.createElement('span');
  n.className = cls;
  n.textContent = text;   // names and titles come from the other person: text only
  return n;
}
/* the lead of a payment or a call: the face of the other person with the small circle; a person the page does not know = the plain disc */
function personLead(who, plain, glyph, tone) {
  let face;
  if (who) face = createAvatar({ src: who.src || null, name: who.name || '', address: who.address || '', size: 40 });
  else { face = part('c-tcard__medallion'); face.append(icon(plain, { size: 20 })); }
  const lead = markFace(face, icon(glyph, { size: 12 }), tone);
  lead.setAttribute('aria-hidden', 'true');   // the words say it
  return lead;
}
function cardCol(words) {
  const col = document.createElement('span');
  col.className = 'c-tcard__col';
  col.append(...words);
  return col;
}
/* one card row: the lead · the words · the round button, if there is one */
function cardRow(lead, words, round) {
  const r = document.createElement('div');
  r.className = 'c-tcard__row';
  r.append(lead, cardCol(words));
  if (round) r.append(round);
  return r;
}
/* the last line of the words: the text, and the time (and the tick) at its end; `inline` = one short run, "4:12 · 2:31 PM" */
function cardSub(text, timestamp, inline, tick) {
  const t = createClock(timestamp, 'c-tcard__time');
  if (inline) return part('c-tcard__sub', [text, t && t.textContent].filter(Boolean).join(' · '));
  const s = part('c-tcard__sub');
  s.dataset.spread = '';
  if (text) s.append(part('c-tcard__subtext', text));
  if (t) s.append(t);
  if (tick) s.append(tick);
  return s;
}

/* The payment card, one build for every state: the photo with a small circle (arrow, clock, cross, or the wallet on
 * a request that waits for the user) · the label · the amount · the fiat value, the time and a small tick when it is
 * done · the buttons.
 * The label comes from the role, the flow and the status; the `title` of C# is only for a role that is not known.
 * {name} is the name of the other person when the page knows it, which it does in a group; without a name the label
 * says it without one. */
function payWord(status, strings) {
  return {
    pending: strings.pending || 'Pending',
    failed: strings.failed || 'Failed',
    completed: strings.completed || 'Completed',
    declined: strings.declined || 'Declined',
    canceled: strings.canceled || 'Canceled',
  }[status] || '';
}
/** A nickname inside a sentence of ours: the signs that steer the direction of text, control signs and line breaks go
 * out, so that it cannot break out of the isolate that named() puts around it. Joiners, emoji tags and variation
 * signs stay: they belong to the name. */
export function cleanName(name) {
  return String(name || '').replace(/[\p{Cc}\u2028\u2029\u202A-\u202E\u2066-\u2069\u200E\u200F\u061C]/gu, '').trim();
}
function named(name, withName, bare) {
  /* A function as the replacement, because "$'" in a nickname is text. The isolate around the name keeps a
   * right-to-left name from changing the order of the label. */
  const n = cleanName(name);
  return n ? String(withName).replace('{name}', () => '\u2068' + n + '\u2069') : bare;
}
/* What a payment says. `said`: the label names the state itself. A request that is paid comes as role sent or
 * received with the `flow` of the money against it: my request paid = sent + in, the other's paid = received + out. */
function paymentFace(role, flow, status, name, strings) {
  const X = 'x';
  if (role !== 'request-in' && role !== 'request-out' && role !== 'sent' && role !== 'received') return null;
  const request = role === 'request-in' || role === 'request-out' || (role === 'received' && flow === 'out') || (role === 'sent' && flow === 'in');
  const mine = role === 'request-out' || role === 'sent';
  if (status === 'canceled') return { label: strings.payYouCanceled || 'You canceled', glyph: X, said: true };
  if (!request) {
    if (mine) return status === 'failed' ? { label: strings.paymentFailed || 'Payment failed', glyph: X, said: true } : { label: strings.payYouSent || 'You sent', glyph: 'arrow-up-right' };
    return { label: named(name, strings.payNameSentYou || '{name} sent you', strings.paySentYou || 'Sent you'), glyph: status === 'failed' ? X : 'arrow-down-left', plus: true };
  }
  if (mine) {
    if (status === 'completed') return { label: named(name, strings.payNamePaidYou || '{name} paid you', strings.payPaidYou || 'Paid you'), glyph: 'arrow-down-left', plus: true };
    if (status === 'declined') return { label: named(name, strings.payNameDeclined || '{name} declined', strings.payRequestDeclined || 'Request declined'), glyph: X, said: true };
    return { label: strings.youRequested || 'You requested', glyph: status === 'failed' ? X : 'wallet' };
  }
  if (status === 'completed') return { label: named(name, strings.payYouPaidName || 'You paid {name}', strings.payYouPaid || 'You paid'), glyph: 'arrow-up-right' };
  if (status === 'declined') return { label: strings.payYouDeclined || 'You declined', glyph: X, said: true };
  return { label: named(name, strings.payNameRequested || '{name} requested', strings.requested || 'Requested'), glyph: status === 'failed' ? X : 'wallet' };
}
/* below one cent, zero or no number: no line */
function fiatShown(fiat) {
  const f = String(fiat == null ? '' : fiat).trim();
  return !!f && !/^</.test(f) && /[1-9]/.test(f);
}

/** A payment or a request for one.
 * role: 'request-in' (Pay, Decline) · 'request-out' (Cancel request) · 'sent' · 'received'
 * status: 'actionable' | 'pending' | 'processing' | 'failed' | 'completed' | 'declined' | 'canceled' */
export function createPaymentBubble({
  role = 'request-in',
  title = '',             // the words of C#, only for a role that is not known
  who = null,             // { src, name, address } of the other person; null = not known, a wallet
  name = '',              // the name of the other person when the page knows it
  amount = '',            // as finished text
  fiat = '',
  status = 'actionable',
  insufficient = false,   // too little IXI: Pay is off and the reason stands below
  timestamp = null,
  gutter = false,         // a group: leave the column for the photo free
  celebrate = false,      // it was completed just now: the tick is drawn one time
  flow = '',              // 'in' | 'out': which way the MONEY went; for a request
                          // the other way than its message. It picks the arrow and the label
  onPay, onDecline, onCancel, onRetry, onDetails,
  strings = getStrings(),
} = {}) {
  // what the other person starts stands on the received side
  const direction = (role === 'request-in' || role === 'received') ? 'received' : 'sent';
  const face = paymentFace(role, flow, status, String(name || '').trim(), strings) || { label: title || '', glyph: 'wallet' };
  const { row, el } = cardShell(direction, 'payment', gutter);
  row.dataset.status = status;
  if (celebrate && status === 'completed') el.dataset.liveComplete = '';

  /* A "+" only for money that has arrived. Only a plain number gets a sign, never '?'. */
  const bare = String(amount == null ? '' : amount).trim().replace(/^\+/, '');
  const shownAmount = face.plus && status === 'completed' && /^[\d,]+(\.\d+)?$/.test(bare) ? '+' + bare : bare;
  const tone = amountTone(status, shownAmount);
  const strike = status === 'declined' || status === 'canceled';   // a failed one stays readable: Retry can still send it

  /* the buttons; while it works there is ONE, with a ring */
  let actions = null, pay = null;
  if (role === 'request-in' && (status === 'actionable' || status === 'processing' || status === 'failed')) {
    if (status === 'processing') {
      actions = actionsRow(createButton({ label: strings.paying || 'Paying…', type: 'fill', size: 32, loading: true }));
    } else {
      // Decline only when the host has a way to do it
      const decline = onDecline ? createButton({ label: strings.decline || 'Decline', type: 'outline', size: 32, onClick: oneShot(onDecline) }) : null;
      pay = status === 'failed'
        ? createButton({ label: strings.retry || 'Retry', type: 'fill', size: 32, icon: icon('rotate-clockwise-2', { size: 16 }), onClick: reentryGuard(onRetry) })
        : createButton({ label: String(strings.payAmountIxi || 'Pay {amount} IXI').replace('{amount}', () => formatIxiAmount(bare)), type: 'fill', size: 32, icon: icon('check', { size: 16 }), onClick: oneShot(onPay), disabled: insufficient });
      actions = actionsRow(decline, pay);
    }
  } else if (role === 'request-out' && status === 'pending') {
    actions = actionsRow(createButton({ label: strings.cancelRequest || 'Cancel request', type: 'outline', size: 32, onClick: oneShot(onCancel) }));
  } else if (role === 'sent' && status === 'failed') {
    actions = actionsRow(createButton({ label: strings.retry || 'Retry', type: 'fill', size: 32, icon: icon('rotate-clockwise-2', { size: 16 }), onClick: reentryGuard(onRetry) }));
  }
  if (actions) el.dataset.acts = '';

  /* The whole card opens the details, by a layer under the buttons: when it is done, when a direct payment is
   * pending, or when the host gives a target. Without a target there is no layer. */
  const details = onDetails && (status === 'completed' || ((role === 'sent' || role === 'received') && status === 'pending') || !!actions)
    ? reentryGuard(onDetails) : null;
  const word = payWord(status, strings);
  const money = fiatShown(fiat) ? String(fiat) : '';
  const num = formatIxiAmount(shownAmount);
  const words = [face.label, num + ' IXI', money, face.said ? '' : word, details ? (strings.details || 'Details') : ''].filter(Boolean).join(', ');
  if (details) {
    const hit = document.createElement('button');
    hit.type = 'button';
    hit.className = 'c-tcard__hit';
    hit.setAttribute('aria-label', words);
    hit.addEventListener('click', details);
    el.append(hit);   // the first child, under everything else
  } else {
    el.setAttribute('role', 'group');
    el.setAttribute('aria-label', words);
  }

  const done = status === 'completed', open = status === 'pending' || status === 'processing', bad = !done && !open && word && !face.said;
  const lab = part('c-tcard__label', face.label);
  if (word && !done && !face.said) {
    const st = part('c-tcard__state', word);
    st.dataset.tone = bad ? 'bad' : 'wait';
    lab.append(' · ', st);
  }
  const amt = document.createElement('span');
  amt.className = 'c-tcard__amount';
  amt.dataset.tone = tone;
  if (strike) amt.dataset.strike = '';
  amt.dataset.long = num.length > 11 ? '1' : '0';
  amt.append(part('c-tcard__num', num), ' ', part('c-tcard__unit', 'IXI'));
  let tick = null;
  if (done) {
    tick = part('c-tcard__tick');
    tick.setAttribute('role', 'img');
    tick.setAttribute('aria-label', word);
    tick.append(icon('check', { size: 14 }));
  }
  const lead = personLead(who, 'wallet', open ? 'clock-hour-10' : bad ? 'x' : face.glyph,
    open ? 'wait' : bad || status === 'failed' ? 'bad' : done && face.plus ? 'in' : '');
  el.append(cardRow(lead, [lab, amt, cardSub(money, timestamp, false, tick)]));
  if (actions) el.append(actions);
  if (pay && insufficient && status === 'actionable') {
    const note = document.createElement('div');
    note.className = 'c-tcard__note';
    note.textContent = strings.insufficient || 'Not enough IXI to cover this amount plus the network fee.';
    note.id = 'c-tcard-note-' + (++tcardNoteUid);   // Pay that is off points at the reason
    pay.setAttribute('aria-describedby', note.id);
    el.append(note);
  }
  paymentOpts.set(row, {
    role, flow, title, who, name, amount, fiat, status, insufficient, timestamp, gutter,
    onPay, onDecline, onCancel, onRetry, onDetails, strings,
  });
  return row;
}

/** Builds the card again from its options and the `patch`, in the same place. Returns the NEW row: who keeps the old
 * one must take it. */
export function setPaymentStatus(row, patch = {}) {
  const opts = paymentOpts.get(row);
  if (!opts) {
    console.warn('setPaymentStatus: row was not created by createPaymentBubble');
    return row;
  }
  const next = createPaymentBubble({ ...opts, ...patch });
  row.replaceWith(next);
  return next;
}

/** An app invite. An open one (invite, missing) has a cover in the colours of the app, then the name, what happened
 * and the buttons. Every other state is small: the icon with a small circle, and one action as a round button or two
 * under it. An action without a handler has no button.
 * 'joined': C# remembers it; "Open again" goes the same way as Join. */
export function createAppBubble({
  name = '',
  iconUrl = null,
  state = 'invite',        // invite (to me) | invited (from me) | missing | declined | canceled | in-session | ended | joined
  direction = null,        // the page knows who sent it
  timestamp = null,
  gutter = false,          // a group: leave the column for the photo free
  onJoin, onDecline, onLaunch, onCancel, onGet, onEnd, onResume,
  onOpenAgain,             // the action of 'joined'; without it onJoin
  strings = getStrings(),
} = {}) {
  const dir = direction || (state === 'invited' ? 'sent' : 'received');
  const { row, el } = cardShell(dir, 'app', gutter);
  /* what happened · the glyph and tone of the circle · the actions: [label, glyph, handler, once]; once = works one
   * time until the next state comes */
  const decline = [strings.decline || 'Decline', '', onDecline, true];
  const invited = strings.invitedYou || 'Invited you to join';
  const [sub, glyph, tone, acts] = {
    invite: [invited, '', '', [decline, [strings.join || 'Join', 'check', onJoin, true]]],
    missing: [invited, '', '', [decline, [strings.getApp || 'Get app', 'download', onGet, true]]],
    invited: [strings.inviteSent || 'Invite sent', 'clock-hour-10', 'wait', [[strings.cancel || 'Cancel', '', onCancel, true], [strings.launchApp || 'Launch app', 'rocket', onLaunch]]],
    joined: [strings.youJoinedApp || 'You joined this app', 'check', 'in', [[strings.openAgain || 'Open again', 'rocket', onOpenAgain || onJoin]]],
    'in-session': [strings.inSession || 'In session', 'player-play', 'in', [[strings.endSession || 'End session', '', onEnd, true], [strings.resume || 'Resume', 'player-play', onResume]]],
    ended: [strings.sessionEnded || 'Session ended', 'check', '', []],
    /* my invite, declined by the other: "You declined" would be wrong */
    declined: [dir === 'sent' ? (strings.inviteDeclined || 'Your invite was declined') : (strings.declinedInvite || 'You declined this invite'), 'x', '', []],
    canceled: [strings.canceledInvite || 'You canceled this invite', 'x', '', []],   // taken back by the one who sent it
  }[state] || ['', '', '', []];
  el.dataset.state = state;
  const live = acts.filter((a) => a[2]).map(([label, ico, fn, once]) => ({ label, ico, run: once ? oneShot(fn) : reentryGuard(fn) }));
  const open = state === 'invite' || state === 'missing';
  const round = !open && live.length === 1 ? createRound({ glyph: live[0].ico || 'x', label: live[0].label, onClick: live[0].run }) : null;
  const sign = appIconEl(iconUrl, name, open);
  const nm = part('c-tcard__app-name'), own = document.createElement('bdi');   // the name in its own direction, its line in the page's
  own.textContent = name;
  nm.append(own);
  if (open) {
    el.dataset.cover = '';
    const cover = document.createElement('div');
    cover.className = 'c-tcard__cover c-idhue';
    cover.dataset.hue = String(identityIndex(String(name || '?')));   // the colour of the name; tintCover takes the colours of the picture
    cover.setAttribute('aria-hidden', 'true');
    cover.append(sign);
    el.append(cover, cardCol([nm, cardSub(sub, timestamp)]));
  } else {
    if (!live.length && state !== 'joined') el.dataset.void = '';
    const lead = markFace(sign, icon(glyph || 'x', { size: 12 }), tone);
    lead.setAttribute('aria-hidden', 'true');
    el.append(cardRow(lead, [nm, cardSub(sub, timestamp)], round));
  }
  if (live.length && !round) {
    el.dataset.acts = '';
    el.append(actionsRow(...live.map((a) => createButton({ label: a.label, type: a.ico ? 'fill' : 'outline', size: 32, icon: a.ico ? icon(a.ico, { size: 16 }) : undefined, onClick: a.run }))));
  }
  el.setAttribute('role', 'group');
  el.setAttribute('aria-label', [name, sub].filter(Boolean).join(', '));
  return row;
}

/* The icon comes from the person who invites. The test for its address is here and not only in the page, so that no
 * other caller can leave it out: no relative path, no '//host', no 'javascript:', no 'blob:'.
 * The listener for an error is set before `src`: a picture from the cache can fail at once. */
/* An app without an icon, or with one that does not load, gets its first letter on a colour that its name picks. */
const APP_NOICON = /(^|\/)app-noicon\.[a-z]+$/i;
function appMonogram(ic, name) {
  ic.classList.add('c-idhue', 'c-tcard__app-icon--mono');
  ic.dataset.hue = String(identityIndex(String(name || '?')));
  const t = document.createElement('span');
  t.className = 'c-tcard__app-initial';
  t.setAttribute('aria-hidden', 'true');
  t.textContent = (Array.from(String(name || '').trim())[0] || '?').toUpperCase();
  ic.append(t);
}
/* The cover takes its colours from the icon that is loaded already, drawn into 8 × 8 points: no second request. An
 * icon of another site cannot be read, and a grey one says nothing: then the colour of the name stays. */
function tintCover(ic, img) {
  const cover = ic.closest('.c-tcard__cover');
  if (!cover) return;
  try {
    const c = document.createElement('canvas');
    c.width = c.height = 8;
    const g = c.getContext('2d');
    g.drawImage(img, 0, 0, 8, 8);
    const px = g.getImageData(0, 0, 8, 8).data, sum = [0, 0, 0];
    let all = 0;
    for (let i = 0; i < px.length; i += 4) {
      const w = (Math.max(px[i], px[i + 1], px[i + 2]) - Math.min(px[i], px[i + 1], px[i + 2])) * px[i + 3];   // how much colour the point has
      for (let k = 0; k < 3; k++) sum[k] += px[i + k] * w;
      all += w;
    }
    if (all < 64 * 24 * 255) return;
    const rgb = (f) => 'rgb(' + sum.map((v) => Math.round(v / all * f)).join(',') + ')';
    cover.style.setProperty('--av-c1', rgb(1));
    cover.style.setProperty('--av-c2', rgb(0.62));
  } catch (e) { /* cannot be read: the colour of the name stays */ }
}
function appIconEl(iconUrl, name, tint) {
  const ic = document.createElement('span');
  ic.className = 'c-tcard__app-icon';
  const iconSrc = safeImageSrc(APP_NOICON.test(String(iconUrl || '')) ? '' : iconUrl, { allowRemote: true });   // the value comes straight out of safeImageSrc
  if (iconSrc) {
    const img = document.createElement('img');
    img.alt = '';
    img.addEventListener('error', () => { img.remove(); appMonogram(ic, name); }, { once: true });
    if (tint) img.addEventListener('load', () => tintCover(ic, img), { once: true });
    img.src = iconSrc;
    ic.append(img);
  } else {
    appMonogram(ic, name);
  }
  return ic;
}
/** A call: the photo with a small telephone · the title of C# · how long and when · one round button that calls. The
 * card itself is no button.
 * ok = answered, or it still rings · missed = it came in and nobody answered, the only red one · noanswer = it went
 * out and nobody answered · declined = this device declined, no button · rejected = the other person declined, the
 * button stays.
 * The glyphs are the ones of the chats list. While a call runs the page passes no onCallBack. */
export function createCallBubble({
  missed = false,          // nobody answered: missed when it came in, no answer when it went out
  declined = false,        // this device declined; counts before `missed`
  rejected = false,        // the other person declined; counts before `missed` and after `declined`
  who = null,              // the other person's face { src, name, address }
  title = '',              // the words of C#, as they are
  direction = 'received',  // the page knows who called
  directionLabel = '',     // not used; the title names the direction
  duration = '',           // "4:12"
  timestamp = null,
  gutter = false,          // a group: leave the column for the photo free
  onCallBack,
  strings = getStrings(),
} = {}) {
  const outgoing = direction === 'sent';
  const outcome = declined ? 'declined' : rejected ? 'rejected' : missed ? (outgoing ? 'noanswer' : 'missed') : 'ok';
  const { row, el } = cardShell(direction, 'call', gutter);
  if (outcome === 'missed') row.dataset.missed = '';
  row.dataset.callOutcome = outcome;
  const glyph = (outcome === 'declined' || outcome === 'rejected') ? 'phone-off'
    : outcome === 'ok' ? (outgoing ? 'phone-outgoing' : 'phone-incoming')
    : 'phone-x';
  const heading = outcome === 'declined'
    ? (strings.youDeclinedCall || 'You declined')
    : (title || (outcome === 'rejected' ? (strings.callDeclined || 'Call declined')
      : outcome === 'missed' ? (strings.missedCall || 'Missed voice call')
      : outcome === 'noanswer' ? (strings.noAnswer || 'No answer')
      : (strings.voiceCall || 'Voice call')));

  const t = createClock(timestamp, 'c-tcard__time');
  const dur = outcome === 'ok' ? duration : '';
  const round = onCallBack && outcome !== 'declined'
    ? createRound({ glyph: 'phone', tone: 'tonal', label: strings.callBack || 'Call back', onClick: reentryGuard(onCallBack) }) : null;
  el.append(cardRow(personLead(who, 'phone', glyph, outcome === 'missed' ? 'bad' : outcome === 'ok' && !outgoing ? 'in' : ''),
    [part('c-tcard__title', heading), cardSub(dur, timestamp, true)], round));
  el.setAttribute('role', 'group');
  el.setAttribute('aria-label', [heading, dur, t && t.textContent].filter(Boolean).join(', '));
  return row;
}

/* A long file name is cut in the middle: the beginning gets the dots, the last 4 letters and the ending stay
 * ("Quarterly_re…ort.pdf"). Together the two parts are the whole name, which other code reads back from textContent;
 * `title` has it too.
 * No cut for a name without an ending, with an ending of more than 8 letters, or a short one. dir="auto" keeps a
 * name of another direction apart. */
export function fillFileName(el, name) {
  const full = String(name == null ? '' : name);
  el.textContent = '';
  el.title = full;
  el.classList.remove('c-fname');   // a name that is not cut keeps the dots of its own element
  el.setAttribute('dir', 'auto');
  const dot = full.lastIndexOf('.');
  const ext = dot > 0 ? full.slice(dot) : '';
  const stem = dot > 0 ? full.slice(0, dot) : full;
  if (!ext || ext.length > 9 || Array.from(stem).length <= 8) { el.textContent = full; return el; }
  /* Cut between whole characters, never inside one, and never in front of an accent that belongs to the letter
   * before. */
  const cps = Array.from(stem);
  let cut = cps.length - 4;
  while (cut > 0 && /\p{M}/u.test(cps[cut])) cut -= 1;
  const head = document.createElement('span');
  head.className = 'c-fname__stem';
  head.textContent = cps.slice(0, cut).join('');
  const tail = document.createElement('span');
  tail.className = 'c-fname__tail';
  tail.textContent = cps.slice(cut).join('') + ext;
  el.classList.add('c-fname');      // only for a name that is cut: text inside a flex box gets no dots
  el.append(head, tail);
  return el;
}

/* The state of a file in words for a screen reader, one rule for the card and for each change of it. */
/* My own file is "Sending <name>", a received one "Downloading <name>". */
/* With a known size: "Download report.pdf, 2.4 MB". */
function fileAria(state, name, strings, direction = 'received', bytes = 0, waits = false) {
  const size = formatFileSize(bytes, strings);
  return (state === 'offer' ? (strings.download || 'Download')
    : state === 'failed' ? (strings.retry || 'Retry')
    : state === 'progress' ? tileProgressWord(direction, strings)
    : (strings.open || 'Open'))
    + ' ' + name + (size ? ', ' + size : '') + (waits ? ', ' + (strings.fileWaiting || 'Waiting') : '');
}
/* the size that C# sent; not known = 0 */
function fileBytes(v) {
  const n = Number(v);
  return Number.isFinite(n) && n > 0 ? n : 0;
}
function fileExtUpper(name) {
  const s = String(name == null ? '' : name);
  const dot = s.lastIndexOf('.');
  const ext = dot > 0 && dot < s.length - 1 ? s.slice(dot + 1) : '';
  return ext && ext.length <= 8 && !/\s/.test(ext) ? ext.toUpperCase() : '';   // a longer ending is no ending
}
function pctInt(v) { return Math.max(0, Math.min(100, Math.round(Number(v) || 0))); }
/* The ONE line under the name (textContent only: the name is peer data):
 *   an offer                 "2.4 MB · Tap to load", the action in the action ink (no size known: the action alone)
 *   my file, not taken yet   "Waiting · keep Spixi open"
 *   running                  "42% · keep Spixi open": the bytes go from device to device, so the app must stay open
 *   failed                   "Transfer failed · Tap to retry"
 *   here / sent              "PDF · 2.4 MB" */
function fillFileLine(el, { state, waits, pct, bytes, name, strings }) {
  const size = formatFileSize(bytes, strings);
  el.textContent = '';
  if (state === 'offer') {
    if (size) el.append(part('c-fbubble__size', size + ' ·'), ' ');   // two units: a narrow card breaks between them, never inside the action
    el.append(part('c-fbubble__go', loadCta(strings)));
  } else if (state === 'failed') el.textContent = strings.transferFailed || 'Transfer failed · Tap to retry';
  else if (state === 'progress') el.textContent = String(strings.keepOpenShort || '{0} · keep Spixi open').replace('{0}', () => (waits ? (strings.fileWaiting || 'Waiting') : pctInt(pct) + '%'));
  else el.textContent = [size && fileExtUpper(name), size].filter(Boolean).join(' · ');
}
/* The lead of a file card: the round button while the file is on its way (offered ↓ · running = the ring, ↓ in, ↗ out, ✕
   while I can still take it back · failed = again), the file's own sign when it is here or sent. The card is the button. */
function paintFileLead(card, { state, sent, waits, pct, name, strings }) {
  const old = card.querySelector('.c-fbubble__lead');
  const run = state === 'progress';
  const look = state === 'complete' ? 'tile' : waits ? 'x' : state === 'offer' ? 'download' : state === 'failed' ? 'rotate-clockwise-2' : sent ? 'arrow-up-right' : 'download';
  let lead = old;
  if (!old || old.dataset.look !== look + state) {
    lead = look === 'tile' ? fileTile(name) : createRound({ glyph: look, tone: run ? 'tonal' : state === 'failed' ? 'error' : 'fill' });
    lead.classList.add('c-fbubble__lead');
    lead.dataset.look = look + state;
    if (run) {
      for (const [k, v] of [['role', 'progressbar'], ['aria-valuemin', '0'], ['aria-valuemax', '100'], ['aria-label', tileProgressWord(sent ? 'sent' : 'received', strings)]]) lead.setAttribute(k, v);
    } else lead.setAttribute('aria-hidden', 'true');
    if (old) old.replaceWith(lead); else card.prepend(lead);
  }
  if (run) { paintRing(lead, 'pct', pct); lead.setAttribute('aria-valuenow', String(pctInt(pct))); }
}
/* The tile of a file: its ending on a colour that stands for its kind, so a PDF, an archive and a photo look
 * different at once. */
const FILE_FAMILIES = [
  ['pdf', /^(pdf)$/],
  ['doc', /^(docx?|odt|rtf|pages|md|txt|csv|xlsx?|ods|numbers|pptx?|odp|key)$/],
  ['archive', /^(zip|rar|7z|tar|gz|tgz|bz2|xz|ixi|wal)$/],
  ['image', /^(jpe?g|png|gif|webp|heic|svg|bmp|tiff?)$/],
  ['audio', /^(mp3|m4a|aac|wav|flac|ogg|opus)$/],
  ['video', /^(mp4|mov|m4v|webm|mkv|avi)$/],
  ['code', /^(js|ts|json|html?|css|xml|py|cs|java|c|cpp|h|sh|yml|yaml)$/],
];
export function fileKind(name) {
  const s = String(name || '');
  const dot = s.lastIndexOf('.');
  const ext = dot > 0 && dot < s.length - 1 ? s.slice(dot + 1).toLowerCase() : '';
  const fam = (FILE_FAMILIES.find(([, re]) => re.test(ext)) || ['other'])[0];
  const label = ext && ext.length <= 4 ? ext.toUpperCase() : (ext ? ext.slice(0, 3).toUpperCase() : '');
  return { family: fam, label };
}
function fileTile(name) {
  const { family, label } = fileKind(name);
  const ic = document.createElement('span');
  ic.className = 'c-fbubble__icon';
  ic.dataset.kind = family;
  if (label) {
    const t = document.createElement('span');
    t.className = 'c-fbubble__ext';
    t.textContent = label;
    ic.append(t);
  } else {
    ic.append(icon('file-isr', { size: 20 }));
  }
  return ic;
}
/** The same tile for other lists of files. */
export function createFileTile(name) {
  const tile = fileTile(name);
  tile.setAttribute('aria-hidden', 'true');   // decoration: the row says the name already
  return tile;
}
/* My file waits for this device; a received one comes straight from the device of the sender, no server has a copy.
 * So each direction has its own words. */
function keepOpenText(direction, strings) {
  return direction === 'sent'
    ? (strings.keepOpenSent || 'Keep Spixi open until it’s sent.')
    : (strings.keepOpenReceived || 'Comes directly from the sender’s device. Keep Spixi open.');
}

const fileCtl = new WeakMap();   // card el → what paintFileLead and fillFileLine read
/** File transfer bubble: the lead · the name over ONE line · the time (paintFileLead, fillFileLine). The same height in every state.
 *  state: 'offer' (incoming, accept) | 'progress' (0-100) | 'complete' | 'failed' */
export function createFileBubble({
  direction = 'received',
  name = '',
  meta = '',               // "PDF · 2.4 MB", from the page
  state = 'complete',
  progress = 0,
  timestamp = null,
  gutter = false,          // a group: leave the column for the photo free
  onAccept, onOpen, onRetry,
  onCancel,                // take the offer back, while the other has not accepted it
  status = null,           // the state of a SENT file: 'sending'|'sent'|'delivered'|'read'; null = none
  unavailable = false,     // a complete file that is not on this device (C# says so in addFile)
  size = 0,                // in bytes; 0 = not known
  strings = getStrings(),
} = {}) {
  const bytes = fileBytes(size);
  const row = createBubbleRow(direction, gutter);
  /* The file is gone from this device: a small card that says so, with no "Open" and no tap. aria-disabled tells a
   * screen reader. */
  const gone = !!unavailable && state === 'complete';
  if (gone) { onOpen = undefined; onAccept = undefined; onRetry = undefined; meta = strings.fileUnavailable || 'Not available on this device'; }
  const el = document.createElement('button');
  el.type = 'button';
  el.className = 'c-fbubble';
  el.dataset.state = state;
  if (gone) { el.dataset.unavailable = ''; el.setAttribute('aria-disabled', 'true'); }
  const waits = !!onCancel;
  // One listener that reads the state at the tap, because setFileProgress can change it later. While the file is on its
  // way a tap does nothing.
  const handlers = {
    offer: oneShot(onAccept),          // one time, then C# sends the next state
    failed: reentryGuard(onRetry),     // can be repeated
    complete: reentryGuard(onOpen),    // can be repeated
  };
  el.addEventListener('click', (e) => {
    const h = handlers[el.dataset.state];
    if (h) h(e);
  });
  if (state === 'progress') el.disabled = true;
  /* The label without the state of the message stands in data-aria-base: the label of a button hides its content, so
   * the state is added to it here and at each change (syncFileTickAria in message-bubble.js). */
  el.dataset.ariaBase = gone ? name + ', ' + meta : fileAria(state, name, strings, direction, bytes, waits);   // never "Open" on a card that opens nothing
  el.setAttribute('aria-label', el.dataset.ariaBase);

  const look = { state, sent: direction === 'sent', waits, pct: progress, bytes, name, strings };
  paintFileLead(el, look);
  if (!gone) fileCtl.set(el, look);   // setFileProgress draws from it

  const col = document.createElement('span');
  col.className = 'c-fbubble__info';
  const nm = document.createElement('span');
  nm.className = 'c-fbubble__name';
  fillFileName(nm, name);   // the ending of the name stays
  const foot = part('c-fbubble__foot');
  const mt = part('c-fbubble__meta', meta);
  if (!meta || state === 'failed') fillFileLine(mt, look);
  foot.append(mt);
  col.append(nm, foot);
  el.append(col);

  /* The time and the state stand together, as in a text message. Only a sent file has a state, and it changes the
   * same way (setMessageStatus). */
  const tick = direction === 'sent' && status ? createTick(status, strings) : null;
  const stampTime = createClock(timestamp, 'c-fbubble__time');
  if (tick) {
    const stamp = document.createElement('span');
    stamp.className = 'c-fbubble__stamp';
    if (stampTime) stamp.append(stampTime);
    stamp.append(tick);
    foot.append(stamp);
    el.setAttribute('aria-label', fileNameAria(el));   // one rule for the card, the tile and each change
  } else if (stampTime) {
    foot.append(stampTime);
  }
  /* Cancel, while the other has not accepted the file. It stands BESIDE the card, because the card is a button and
   * cannot hold another one; the stylesheet lays it over the round button with the cross. It goes as soon as data
   * moves or a last state comes: after that C# has no way to take it back. */
  if (waits) {
    const pair = document.createElement('span');
    pair.className = 'c-fbubble__pair';
    const cancelBtn = document.createElement('button');
    cancelBtn.type = 'button';
    cancelBtn.className = 'c-fbubble__cancel';
    cancelBtn.dataset.onTile = '';
    cancelBtn.setAttribute('aria-label', (strings.cancelTransfer || 'Cancel sending') + ' ' + name);
    cancelBtn.addEventListener('click', oneShot(onCancel));
    pair.append(el, cancelBtn);
    row.append(pair);
    return row;
  }
  row.append(el);
  return row;
}

/** A received file that was deleted from this device: one grey line that says so, and the time. No tap, because there
 * is nothing to open; the long press still works, so the message can be deleted. The name is not shown. */
export function createFileGoneBubble({
  direction = 'received',
  photo = false,
  timestamp = null,
  gutter = false,
  strings = getStrings(),
} = {}) {
  const row = createBubbleRow(direction, gutter);
  const el = document.createElement('div');
  el.className = 'c-fbubble c-fbubble--gone';
  el.dataset.state = 'gone';
  const t = document.createElement('span');
  t.className = 'c-fbubble__gone';
  t.textContent = photo ? (strings.photoDeletedLocal || 'Photo deleted from this device')
    : (strings.fileDeletedLocal || 'File deleted from this device');
  el.append(t);
  const time = createClock(timestamp, 'c-fbubble__time');
  if (time) el.append(time);
  row.append(el);
  return row;
}

/* A PHOTO that came as a file stands on the tile of a picture (media-bubble.js) when previews are on. Offered: a
 * round button and the size, on the preview of the sender or a calm ground. On its way: a ring, the percent and a
 * line. Here: the preview that C# made; a tap opens the photo.
 * The actions, the state and the words for a screen reader are the ones of the file card. The endings below are
 * exactly those of which C# can make a preview (SharedItems.imageExts); any other file stays a card. */
const PHOTO_EXT = /\.(jpe?g|png|gif|webp|bmp|heic|avif)$/i;
export function isPhotoFileName(name) {
  return PHOTO_EXT.test(String(name == null ? '' : name));
}
const fileTileCtl = new WeakMap();                   // tile → { name, strings, direction, … }: for the change to the last state
/* When a chat opens, a local photo that waits for its preview shows only the ground (data-quiet), and the picture
 * fades in. Without that the user would see the glyph first and then a change. After PHOTO_QUIET_MS without a
 * preview the face fades in.
 * The wait belongs to the message (quietKey), so a new drawing does not start it again. A tile without a key was
 * just sent or received and never waits. */
const PHOTO_QUIET_MS = 600;
const quietSince = new Map();   // quietKey → when its tile was built first
const QUIET_KEEP = 256;
function quietLeft(key) {
  const now = (typeof performance !== 'undefined' && performance.now) ? performance.now() : Date.now();
  if (key == null || key === '') return 0;   // no key: no wait
  const k = String(key);
  if (!quietSince.has(k)) {
    quietSince.set(k, now);
    while (quietSince.size > QUIET_KEEP) quietSince.delete(quietSince.keys().next().value);
  }
  return PHOTO_QUIET_MS - (now - quietSince.get(k));
}
/** For each chat anew: on desktop one page shows one chat after the other, and a chat that is opened again must wait
 * again. */
export function resetPhotoQuiet() {
  quietSince.clear();
}
const pctText = (p) => Math.max(0, Math.min(100, Math.round(Number(p) || 0))) + '%';
/* my own file is "Sending" */
const tileProgressWord = (direction, strings) => (direction === 'sent'
  ? (strings['status-sending'] || 'Sending') : (strings.downloading || 'Downloading'));
/* Which tile shows its picture: a received photo only when it is complete; my own from the start, because it is on
 * this device. A failed one keeps its words. */
export function tileShowsPicture(state, direction) {
  return state === 'complete' || (direction === 'sent' && state === 'progress');
}
const tileAria = fileAria;
/* The preview of C# is a square of 320 px, cut from the middle (SThumbnail.makeJpeg). The tile has this size from
 * the first frame, so nothing moves when the picture comes; it covers the tile (media-bubble.css). */
const PHOTO_TILE_PX = 320;

/** The size of a JPEG in a data: URI, read from its header without decoding it; null = none. Used before the picture
 * is there, so that the tile does not change its form. */
export function jpegSize(uri) {
  try {
    const u = String(uri || '');
    const body = u.slice(u.indexOf(',') + 1);
    /* Only the head: the size stands in the first hundred bytes. When it is not there, twice as much is read. */
    for (let n = JPEG_HEAD_CHARS; ; n *= 2) {
      const all = n >= body.length;
      const r = jpegSizeOf(atob(all ? body : body.slice(0, n)));
      if (r !== undefined || all) return r || null;
    }
  } catch (e) { /* not base64: no size */ }
  return null;
}
const JPEG_HEAD_CHARS = 4096;   // a multiple of 4 (whole base64 quads) → 3 KB of JPEG
/* The size in a piece of a JPEG: {w,h} · null = no JPEG or no size in it · undefined = more bytes needed. */
function jpegSizeOf(b) {
  if (b.length < 2) return undefined;
  if (b.charCodeAt(0) !== 0xFF || b.charCodeAt(1) !== 0xD8) return null;
  let i = 2;
  while (i + 8 < b.length) {
    if (b.charCodeAt(i) !== 0xFF) return null;
    const m = b.charCodeAt(i + 1);
    if (m === 0xFF) { i += 1; continue; }                                  // fill byte
    if (m === 0x01 || (m >= 0xD0 && m <= 0xD8)) { i += 2; continue; }       // a marker without a length
    if (m >= 0xC0 && m <= 0xCF && m !== 0xC4 && m !== 0xC8 && m !== 0xCC) {   // SOF0…SOF15 (not DHT · JPG · DAC)
      const h = (b.charCodeAt(i + 5) << 8) | b.charCodeAt(i + 6);
      const w = (b.charCodeAt(i + 7) << 8) | b.charCodeAt(i + 8);
      return w > 0 && h > 0 ? { w, h } : null;
    }
    if (m === 0xDA || m === 0xD9) return null;                              // scan data / end before any frame header
    const len = (b.charCodeAt(i + 2) << 8) | b.charCodeAt(i + 3);
    if (len < 2) return null;
    i += 2 + len;
  }
  return undefined;
}

function fileFace(state, name, progress, strings, direction) {
  const face = document.createElement('span');
  face.className = 'c-mbubble__file';
  const glyph = fileTile(name);
  glyph.setAttribute('aria-hidden', 'true');
  if (state === 'progress') {
    const wrap = document.createElement('span');
    wrap.className = 'c-mbubble__ring';
    wrap.setAttribute('role', 'progressbar');
    wrap.setAttribute('aria-valuemin', '0');
    wrap.setAttribute('aria-valuemax', '100');
    wrap.setAttribute('aria-label', tileProgressWord(direction, strings));
    const p = Math.max(0, Math.min(100, Number(progress) || 0));
    wrap.setAttribute('aria-valuenow', String(p));
    wrap.append(glyph);
    paintRing(wrap, 'pct', p);
    face.append(wrap);
  } else {
    face.append(glyph);
  }
  const cap = document.createElement('span');
  cap.className = 'c-mbubble__cap';
  if (state === 'progress') { cap.textContent = pctText(progress); cap.dataset.pct = ''; }
  else fillFileName(cap, name);                      // the ending of the name stays
  face.append(cap);
  const line = document.createElement('span');
  if (state === 'progress') {
    line.className = 'c-mbubble__hint';
    line.textContent = keepOpenText(direction, strings);   // in words for the direction
  } else {
    line.className = 'c-mbubble__cta';
    line.textContent = state === 'failed' ? (strings.transferFailed || 'Transfer failed · Tap to retry') : (strings.openFile || 'Open file');
  }
  face.append(line);
  return face;
}

/** The words for a screen reader, for a card and for a photo tile, from the element itself: its state, its base
 * label, its tick. While my file is still on its way, the tick says something about the message and not about the
 * file, so the name is "Sending IMG.jpg" alone; "delivered" and "read" join at once. */
export function fileNameAria(fileEl) {
  const base = (fileEl && fileEl.dataset.ariaBase) || '';
  if (!fileEl) return base;
  const tk = fileEl.querySelector('.c-fbubble__stamp .c-status-icon:not([data-exit]), .c-mbubble__stamp .c-status-icon:not([data-exit])');
  const t = tk && tk.getAttribute('aria-label');
  if (!t) return base;
  const sending = fileEl.matches('.c-mbubble[data-file="progress"], .c-fbubble[data-state="progress"]');
  return sending && tk.dataset.tone === 'neutral' ? base : base + ', ' + t;
}

/** A photo as a tile. The options of createFileBubble and: `thumb` = a data:image/jpeg that the page has tested,
 * `onLoad` = the tile has its picture. */
export function createImageFileBubble({
  direction = 'received',
  name = '',
  state = 'complete',
  progress = 0,
  thumb = null,
  timestamp = null,
  gutter = false,
  status = null,
  onAccept, onOpen, onRetry, onCancel,
  onLoad,
  onThumbError,        // the preview cannot be drawn: the page forgets it too
  quietKey = null,     // the id of the message: the quiet wait belongs to it
  size = 0,            // in bytes, for the line of an offer and for the name
  lite = false,        // builds less: see ensureFace
  strings = getStrings(),
} = {}) {
  const bytes = fileBytes(size);
  const pic = tileShowsPicture(state, direction) && thumb ? String(thumb) : '';
  let tileEl = null;
  /* With `lite` the face of the tile is made only when it is needed: the picture failed, or the wait ended without
   * one. It goes in while the tile is still quiet and its style is read once, so that it can fade in. */
  const ensureFace = () => {
    if (!tileEl || tileEl.querySelector(':scope > .c-mbubble__file')) return;
    const f = fileFace(tileEl.dataset.file || state, name, progress, strings, direction);
    /* the order in the tile: picture, overlay, badge, time, face, then the stamp or "+N" */
    const after = tileEl.querySelector(':scope > .c-mbubble__stamp, :scope > .c-mgrid__more');
    if (after) tileEl.insertBefore(f, after); else tileEl.append(f);
    try { void getComputedStyle(f).opacity; } catch (_) {}
  };
  /* the face fades in */
  const unquiet = () => { if (!tileEl) return; if (lite) ensureFace(); delete tileEl.dataset.quiet; };
  const row = createMediaBubble({
    direction, kind: 'image', src: pic, alt: name, autoload: !!pic, timestamp, gutter, strings,
    /* Each photo tile is square from its first frame, so a download that ends does not change its size. */
    width: PHOTO_TILE_PX, height: PHOTO_TILE_PX,   // fixed: it never changes its size
    /* on my own photo that goes out, the ring fades in with the picture */
    onLoad: () => { if (tileEl && tileEl.dataset.file === 'progress') unquiet(); if (onLoad) onLoad(); },
    /* The size from the JPEG, before the picture is there. A `lite` tile has a fixed size and does not need it. */
    sizeHint: pic && !lite ? jpegSize(pic) : null,
    /* `lite` leaves out the overlay of a complete tile, which is hidden anyway. Every other state is built in full. */
    lite: lite && state === 'complete',
    note: formatFileSize(bytes, strings),   // the size, under the round button of a photo that waits
    /* A preview that cannot be drawn is dropped: the tile shows its face and a tap opens the file. */
    onSrcError: () => { unquiet(); if (onThumbError) { try { onThumbError(); } catch (_) {} } },
    instantIfShown: true,   // a picture that was shown before does not fade in again
    ariaFor: (s, tile) => fileNameAria(tile),
  });
  const el = row.querySelector('.c-mbubble');
  tileEl = el;
  el.dataset.file = state;
  el.dataset.ariaBase = tileAria(state, name, strings, direction, bytes);
  /* A local photo without its picture waits quiet; one that is shown at once does not. After the wait the face fades
   * in, except when the picture is just being drawn. */
  if (tileShowsPicture(state, direction) && el.dataset.state !== 'loaded') {
    const left = quietLeft(quietKey);
    if (left > 0) {
      el.dataset.quiet = '';
      setTimeout(() => { if (el.dataset.state === 'idle') unquiet(); }, left);
    }
  }
  fileTileCtl.set(el, { name, strings, direction, bytes, lite, ensureFace });   // setImageFileThumb makes the face before another picture is drawn
  // One listener that reads the state at the tap. While the picture loads, a tap does nothing.
  const handlers = {
    offer: oneShot(onAccept),
    failed: reentryGuard(onRetry),
    complete: reentryGuard(onOpen),
  };
  el.addEventListener('click', (e) => {
    if (el.dataset.state === 'loading') return;
    const h = handlers[el.dataset.file];
    if (h) h(e);
  });
  if (state === 'progress') el.disabled = true;
  /* No face yet for a complete `lite` tile that waits quiet or shows its picture: it would not be seen. ensureFace()
   * makes it when it is needed. Every other tile has one from the start. */
  const lazyFace = lite && state === 'complete' && (el.hasAttribute('data-quiet') || el.dataset.state === 'loaded');
  /* A photo that is not here yet: the preview of the sender, or a calm ground. */
  if (direction === 'received' && state !== 'complete') el.dataset.pv = '';
  if (state !== 'offer' && !lazyFace) el.append(fileFace(state, name, progress, strings, direction));
  const tick = direction === 'sent' && status ? createTick(status, strings) : null;
  if (tick) {
    const stamp = document.createElement('span');
    stamp.className = 'c-mbubble__stamp';
    const time = el.querySelector('.c-mbubble__time');
    if (time) stamp.append(time);
    stamp.append(tick);
    el.append(stamp);
  }
  el.setAttribute('aria-label', fileNameAria(el));
  if (onCancel) {   // beside the tile, because the tile is a button
    const cancelBtn = document.createElement('button');
    cancelBtn.type = 'button';
    cancelBtn.className = 'c-fbubble__cancel';
    cancelBtn.textContent = strings.cancel || 'Cancel';
    cancelBtn.setAttribute('aria-label', (strings.cancelTransfer || 'Cancel sending') + ' ' + name);
    cancelBtn.addEventListener('click', oneShot(onCancel));
    row.insertBefore(cancelBtn, row.querySelector('.c-mbubble-anchor'));
  }
  return row;
}

/* The part of setFileProgress for a photo: the ring and the percent change in place; a last state builds the face
 * again and lets the tile be tapped. The page then gives the preview, if it has one. */
function setImageFileProgress(rowEl, tile, p, opts) {
  const ring = tile.querySelector('.c-mbubble__ring');
  if (ring) { paintRing(ring, 'pct', p); ring.setAttribute('aria-valuenow', String(p)); }
  const cap = tile.querySelector('.c-mbubble__cap[data-pct]');
  if (cap) cap.textContent = pctText(p);
  const finalState = opts.state || (p >= 100 ? 'complete' : null);
  if (p > 0 || finalState) {
    const cancelBtn = rowEl.querySelector('.c-fbubble__cancel');
    if (cancelBtn) cancelBtn.remove();
  }
  if (!finalState || tile.dataset.file === finalState) return;
  const ctl = fileTileCtl.get(tile) || { name: '', strings: getStrings(), direction: 'received' };
  const strings = opts.strings || ctl.strings;
  tile.dataset.file = finalState;
  if (finalState === 'complete' && !tile.querySelector(':scope > .c-mbubble__preview')) delete tile.dataset.pv;
  tile.disabled = false;
  delete tile.dataset.acted;   // it can be tapped again
  const face = tile.querySelector('.c-mbubble__file');
  const next = fileFace(finalState, ctl.name, p, strings, ctl.direction);
  if (face) face.replaceWith(next); else tile.append(next);
  tile.dataset.ariaBase = tileAria(finalState, ctl.name, strings, ctl.direction, ctl.bytes || 0);
  tile.setAttribute('aria-label', fileNameAria(tile));
}

/** A preview that comes later (setFileThumb). Only a tile that shows a picture takes it, and not the one that it
 * shows already. */
export function setImageFileThumb(rowEl, uri) {
  const tile = rowEl && rowEl.querySelector('.c-mbubble[data-file]');
  const ctl = tile && fileTileCtl.get(tile);
  if (!tile || !uri || !tileShowsPicture(tile.dataset.file, ctl ? ctl.direction : 'received')) return;
  const img = tile.querySelector('.c-mbubble__img');
  if (img && tile.dataset.state === 'loaded' && img.getAttribute('src') === String(uri)) return;
  /* A `lite` tile without a face gets another picture: while that one is drawn the face must be seen, so it is made
   * now. */
  if (ctl && ctl.lite && ctl.ensureFace && !tile.hasAttribute('data-quiet')) ctl.ensureFace();
  /* a `lite` tile has a fixed size */
  setMediaSrc(rowEl, String(uri), ctl && ctl.lite ? null : jpegSize(uri));
}

/** A change of a file that is on its way (updateFile). 100 or opts.state brings the card to its last state; the
 * listener from the start then does what fits the new state, for example open. opts.strings has the words. */
export function setFileProgress(rowEl, progress, opts = {}) {
  const p = Math.max(0, Math.min(100, Number(progress) || 0)); // no number counts as 0
  const imgTile = rowEl.querySelector('.c-mbubble[data-file]');   // a photo
  if (imgTile) { setImageFileProgress(rowEl, imgTile, p, opts); return; }
  const card = rowEl.querySelector('.c-fbubble');
  const look = card && fileCtl.get(card);
  if (!look) return;
  const strings = opts.strings || look.strings;
  const finalState = opts.state || (p >= 100 ? 'complete' : null);
  const flip = !!finalState && card.dataset.state !== finalState, waited = look.waits;
  // The first data or a last state takes Cancel away.
  if (p > 0 || finalState) {
    const cancelBtn = rowEl.querySelector('.c-fbubble__cancel');
    if (cancelBtn) cancelBtn.remove();
    look.waits = false;
  }
  Object.assign(look, { pct: p, state: finalState || look.state, strings });
  paintFileLead(card, look);
  const line = card.querySelector('.c-fbubble__meta');
  if (opts.meta && look.state !== 'failed') line.textContent = opts.meta; else fillFileLine(line, look);
  if (!flip && look.waits === waited) return;
  if (flip) {
    card.dataset.state = finalState;
    card.disabled = finalState === 'progress';
    delete card.dataset.acted; // it can be tapped again
  }
  card.dataset.ariaBase = fileAria(look.state, look.name, strings, look.sent ? 'sent' : 'received', look.bytes);
  card.setAttribute('aria-label', fileNameAria(card));   // the state of the message stays in the name
}

/** The line "Unread messages", a pill in the middle like the one of a day. */
export function createUnreadDivider(strings = getStrings()) {
  const el = document.createElement('div');
  el.className = 'c-unread-divider';
  el.setAttribute('role', 'separator');
  const label = document.createElement('span');
  label.textContent = strings.unreadMessages || 'Unread messages';
  el.append(label);
  return el;
}
