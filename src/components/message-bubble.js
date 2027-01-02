/** A chat message: text, quote, link preview or voice, with its time and state. createMessageBubble(opts) → the row.
 * Most options stand with their comment below. `position` ('single' | 'first' | 'middle' | 'last') is the place in a
 * run of one sender. `onSenderClick` makes the name and the photo of a sender buttons. `reply` = { sender, address,
 * text, kind, thumb | tile } comes ready from the page. `linkPreview` = { url, title, domain, image } is made by the
 * SENDER: there is no server that could do it. Everything in a message is text of another person: textContent only,
 * never markup. A link is a button and never an <a>, so that no click gets past the question of the page. */
import { getStrings } from './strings-runtime.js';
import { icon } from './icons.js';
import { createAvatar, markFace, hashHue, identityIndex, truncateAddressMiddle, safeImageSrc } from './avatar.js';
import { createClock, createTick, createCodeCopy, createRound, loadCta, paintRing } from './bubble-parts.js';

/* The size of the photo beside a message, the token --bubble-avatar-size, read one time; 24 when it cannot be read.
 * The column beside the bubble uses the same token. */
let bubbleAvatarSizeCache = 0;
function bubbleAvatarSize() {
  if (bubbleAvatarSizeCache) return bubbleAvatarSizeCache;
  let n = 0;
  try { n = parseInt(getComputedStyle(document.documentElement).getPropertyValue('--bubble-avatar-size'), 10); } catch (e) {}
  bubbleAvatarSizeCache = (n >= 16 && n <= 64) ? n : 24;
  return bubbleAvatarSizeCache;
}
import { createStatusIcon } from './chatlist-item.js';
import { createBadge } from './badge.js';
import { dayBucketLabel, formatFileSize } from './timestamp.js';
import { copyText } from './clipboard.js';
import { fileNameAria, createFileTile } from './typed-bubbles.js';   // the one rule for the name of a file to a screen reader
import { renderFormat } from './msg-format.js';   // *bold* _italic_ ~strike~ `code` ``` blocks
import { LINKIFY_MAX, urlSpans } from './link-rule.js';   // the one rule for what is a link
import { isMediaUrl } from './media-bubble.js';   // a picture that C# serves by itself

/* A link in a text becomes a button that asks the page first (onLinkClick). `www.` and plain names with a common
 * ending count too; the click gets https:// in front, the text stays as it was typed. The app loads no preview of
 * its own: it would tell the other server the IP address. */
/* The words on a link button. They must always show the real host, whatever the sender made of the address. User
 * data in front of an "@" is left out. A long label is cut at its END: an "@name" in a path could look like a host.
 * The button has the whole address as its title, and the question of the page shows it. */
function displayUrl(url) {
  const MAX = 64;
  let u = null;
  try { u = new URL(/^https?:\/\//i.test(url) ? url : 'https://' + url); } catch (_) { u = null; }
  if (!u || !u.host) return url.length <= MAX ? url : url.slice(0, MAX - 1) + '…';
  const hasUserinfo = !!(u.username || u.password);
  if (!hasUserinfo && url.length <= MAX) return url;      // short and plain: as typed
  // The host first, without scheme and user data.
  const host = u.host;
  // A host that is too long is cut in the MIDDLE: its end names who owns it, and must stay in sight.
  if (host.length > MAX) return host.slice(0, MAX - 25) + '…' + host.slice(-24);
  const rest = (u.pathname === '/' && !u.search && !u.hash) ? '' : u.pathname + u.search + u.hash;
  const label = host + rest;
  return label.length <= MAX ? label : label.slice(0, MAX - 1) + '…';
}

/* the glyph for the kind of a quoted message, and the word when the page sends no text */
const REPLY_KIND_GLYPHS = {
  gif: 'photo', image: 'photo', file: 'file-isr',
  payment: 'wallet', call: 'phone', voice: 'microphone', app: 'rocket',
};
function REPLY_KIND_LABELS(kind, strings = getStrings()) {
  return {
    gif: 'GIF',
    image: strings.image || 'Image',
    file: strings.file || 'File',
    payment: strings.payment || 'Payment',
    call: strings.call || 'Voice call',
    voice: strings.voiceMessage || 'Voice message',
    app: strings.appInvite || 'App invite',
  }[kind] || '';
}

/* The picture at the right of a quote: only a data: image or a picture that C# serves, set as a property. A file
 * shows its tile, a voice message the microphone. */
const QUOTE_TILE_SRC_RE = /^data:image\/(?:jpeg|png|gif|webp);base64,[A-Za-z0-9+/]+=*$/i;
function replyTileEl(tile) {
  if (!tile || typeof tile !== 'object') return null;
  if (tile.type === 'image') {
    const originSrc = isMediaUrl(tile.src) ? tile.src : '';   // served by C#; only this property takes it
    const tileSrc = safeImageSrc(String(tile.src || ''));   // a local image only
    if (!originSrc && (!tileSrc || !QUOTE_TILE_SRC_RE.test(tileSrc))) return null;
    const th = document.createElement('img');
    th.className = 'c-bubble__reply-thumb';
    th.alt = '';
    if (originSrc) {   // a picture that does not load becomes the glyph
      th.decoding = 'async';
      th.addEventListener('error', () => { const g = replyGlyphEl('image'); if (g && th.parentNode) th.replaceWith(g); else th.remove(); }, { once: true });
      th.src = originSrc;
    } else th.src = tileSrc;
    return th;
  }
  if (tile.type === 'file') {
    const ext = /^[A-Z0-9]{1,4}$/.test(String(tile.ext || '')) ? String(tile.ext) : '';
    const ft = createFileTile(ext ? 'f.' + ext.toLowerCase() : '');
    ft.classList.add('c-bubble__reply-tile');
    return ft;
  }
  if (tile.type === 'voice') return replyGlyphEl('voice');
  return null;
}
function replyGlyphEl(kind) {
  if (!kind || !REPLY_KIND_GLYPHS[kind]) return null;
  const g = document.createElement('span');
  g.className = 'c-bubble__reply-glyph';
  g.setAttribute('aria-hidden', 'true');
  g.append(icon(REPLY_KIND_GLYPHS[kind], { size: 16 }));
  return g;
}
/** Changes the picture of a quote that is on screen: it can come later. */
export function setReplyQuoteTile(quoteEl, tile) {
  if (!quoteEl) return;
  const next = replyTileEl(tile);
  if (!next) return;
  const old = quoteEl.querySelector(':scope > .c-bubble__reply-thumb, :scope > .c-bubble__reply-tile, :scope > .c-bubble__reply-glyph');
  if (old && old.tagName === 'IMG' && next.tagName === 'IMG' && old.getAttribute('src') === next.getAttribute('src')) return;
  if (old) old.replaceWith(next); else quoteEl.append(next);
}

/* One to three emoji and nothing else are shown large. */
/* One sign is a pictogram with its modifiers, or a flag (a PAIR of regional letters, or a tag sequence), or a
 * keycap. */
const EMOJI_GLYPH = '(?:\\p{Extended_Pictographic}(?:️|\\p{Emoji_Modifier})*(?:‍\\p{Extended_Pictographic}(?:️|\\p{Emoji_Modifier})*)*(?:[\\u{E0020}-\\u{E007F}]+)?|\\p{Regional_Indicator}{2}|[0-9#*]️?⃣)';
const EMOJI_ONLY_RE = new RegExp('^(?:' + EMOJI_GLYPH + '\\s*){1,3}$', 'u');
/* Names with "@". With the `names` of the members the whole name must match, so "@bob" does not light up in "@bobby"
 * and an e-mail address stays as it is; without them each @word counts. `self` names the user himself and gets a
 * stronger look. Built as spans with textContent. */
function escapeRe(s) { return String(s).replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); }
/* Dots inside a word are allowed when another word follows, so "@bob.com" is one name and the dot after "@bob." is
 * not. The limit {0,3} keeps the pattern fast for any text. */
const GENERIC_TERM = '[\\p{L}\\p{N}_]{1,48}(?:\\.[\\p{L}\\p{N}_]{1,48}){0,3}';
const GENERIC_MENTION_RE = () => new RegExp('@(' + GENERIC_TERM + ')(?![\\p{L}\\p{N}_])', 'giu');
/* The known names come first, longest first, so that "@John Doe" wins over "@John"; then any word. */
function buildMentionRe(names) {
  const alts = [];
  if (names && names.length) {
    for (const n of names.map((x) => String(x == null ? '' : x).trim()).filter(Boolean).sort((a, b) => b.length - a.length)) {
      alts.push(escapeRe(n));
    }
  }
  alts.push(GENERIC_TERM);
  // a strange name can make the pattern invalid: then only the general one
  try { return new RegExp('@(' + alts.join('|') + ')(?![\\p{L}\\p{N}_])', 'giu'); }
  catch (_) { return GENERIC_MENTION_RE(); }
}
/* The one pass that finds names. onPlain gets each piece between two names, never cut elsewhere, so a later test for
 * an e-mail address still sees its context. onMention gets the finished span. */
function forEachMentionSplit(text, mention, onPlain, onMention) {
  const re = mention._re || (mention._re = buildMentionRe(mention.names));
  const selfSet = mention._self || (mention._self = new Set((mention.self || []).map((s) => String(s).toLowerCase())));
  re.lastIndex = 0;
  // No name starts after a letter or after a sign that belongs to an address (/ : = ? & % #): the "@" in
  // "youtube.com/@channel" is a part of the link and stays in the plain piece. After "-", "." or "," a name may start,
  // as in "hi,@bob"; a link with such a sign before its "@" is cut there.
  const WORD_BEFORE = /[\p{L}\p{N}_@\/:=?&%#]/u;
  let last = 0, m;
  while ((m = re.exec(text))) {
    // part of an e-mail address or of a link
    const prev = m.index > 0 ? text[m.index - 1] : '';
    if (prev && WORD_BEFORE.test(prev)) {
      if (re.lastIndex === m.index) re.lastIndex++;
      continue;
    }
    if (m.index > last) onPlain(text.slice(last, m.index));
    const span = document.createElement('span');
    span.className = 'c-bubble__mention';
    span.textContent = m[0];                 // as typed, text only
    if (selfSet.has(String(m[1]).toLowerCase())) span.dataset.self = '';
    onMention(span);
    last = m.index + m[0].length;
    if (re.lastIndex === m.index) re.lastIndex++;   // never stand still on an empty match
  }
  if (last < text.length) onPlain(text.slice(last));
}
function appendWithMentions(parent, text, mention) {
  if (!mention || !text || text.indexOf('@') === -1) { parent.append(text); return; }
  forEachMentionSplit(text, mention, (run) => parent.append(run), (span) => parent.append(span));
}
/* Names first, then links in the pieces between them: in "@Bob site.com" the whole may be the name of a member. An
 * e-mail address stays in one piece. */
function linkifyInto(parent, text, onLinkClick, mention = null) {
  if (text.length > LINKIFY_MAX) { appendWithMentions(parent, text, mention); return; }
  if (mention && text.indexOf('@') !== -1) {
    forEachMentionSplit(text, mention,
      (run) => linkifyPlain(parent, run, onLinkClick),
      (span) => parent.append(span));
    return;
  }
  linkifyPlain(parent, text, onLinkClick);
}
function linkifyPlain(parent, text, onLinkClick) {
  let last = 0;
  for (const { start, url } of urlSpans(text)) {   // link-rule.js has the rules for what is a link and where it ends
    if (start > last) parent.append(text.slice(last, start));
    const href = /^https?:\/\//i.test(url) ? url : 'https://' + url;  // the address for the click
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'c-bubble__link';
    b.textContent = displayUrl(url);   // the label is cut, title and click have the whole address
    b.title = url;
    if (onLinkClick) b.addEventListener('click', () => onLinkClick(href));
    parent.append(b);
    last = start + url.length;
  }
  if (last < text.length) parent.append(text.slice(last));
}

/* Copies the whole address and says "Copied" in its place for a moment. */
function copySenderAddress(btn, address, strings) {
  const revert = truncateAddressMiddle(address);
  const flash = () => {
    btn.textContent = strings.copied || 'Copied';
    setTimeout(() => { if (btn.isConnected) btn.textContent = revert; }, 1200);
  };
  // Only when the copy worked.
  copyText(address).then((copied) => { if (copied) flash(); });
}

export function createMessageBubble({
  direction = 'received',
  position = 'single',
  text = '',
  timestamp = null,
  status = null,
  sender = null,
  senderIsAddress = false,     // the sender has no name: `sender` is his address
  showAvatar = false,
  name = '',
  address = '',
  avatar = null,
  onSenderClick = null,
  onRetry = null,
  reply = null,
  onReplyClick = null,
  edited = false,
  paid = false,                // the message cost IXI (C# sends `paid`)
  onLinkClick = null,
  linkPreview = null,
  allowRemoteImages = false,   // a remote http(s) picture loads only when the page allows it;
                               // a data:image/ always may
  mention = null,              // { names:[…], self:[…] } → names with "@" are marked; null = not
  roleBadge = null,            // the word of a chip in the line of the sender, such as 'Owner'; null = none
  voice = null,                // { durMs, peaks, state, posMs, onPlay, who, heard, sending, sendPct, sendStill, lite } → a voice message in the place of the text
  onCopyFail = null,           // the copy button of a code block could not copy
  renderText = null,           // (text, { onText(run, parent, whole) }) → a node: another way to draw the text, for the answer of an agent; null = renderFormat
  strings = getStrings(),
} = {}) {
  // The row: the bubble, and in a group the column for the photo.
  const row = document.createElement('div');
  row.className = 'c-bubble-row';
  row.dataset.direction = direction;
  row.dataset.position = position;

  if (direction === 'received' && (showAvatar || sender !== null)) {
    const gutter = document.createElement('span');
    gutter.className = 'c-bubble-row__gutter';
    // One photo for a run, at its first bubble, in line with the tail. The other rows keep the width of the column.
    /* a voice message that shows its sender inside has no second photo here */
    if (showAvatar && (position === 'first' || position === 'single') && !(voice && voice.who)) {
      const av = createAvatar({ src: avatar, name, address, size: bubbleAvatarSize() });
      if (onSenderClick) { // the photo opens the member sheet too
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'c-bubble-row__avatar-btn';
        b.setAttribute('aria-label', (strings.viewMember || 'View member') + (name ? ', ' + name : ''));
        b.addEventListener('click', onSenderClick);
        b.append(av);
        gutter.append(b);
      } else {
        gutter.append(av);
      }
    }
    row.append(gutter);
    row.dataset.gutter = '';   // the row has the inset of the message field (message-bubble.css)
  }

  const el = document.createElement('div');
  el.className = 'c-bubble';
  if (!voice && text && EMOJI_ONLY_RE.test(text.trim())) el.dataset.emojiOnly = ''; // large emoji, the time below

  // The name of the sender, in a group, on the first bubble of a run. The colour comes from the same key as the one of
  // the photo.
  if (sender && (position === 'first' || position === 'single')) {
    // A sender without a name shows his address, cut in the middle. A tap opens the member sheet, which has the whole
    // address. Only where there is no such sheet (a blind group) the tap copies it.
    const copyable = senderIsAddress && !!address;             // cut, in a monospace font
    const interactive = copyable || !!onSenderClick;
    const s = document.createElement(interactive ? 'button' : 'span');
    s.className = 'c-bubble__sender';
    if (copyable) s.dataset.address = '';                       // for the stylesheet
    if (interactive) {
      s.type = 'button';
      if (onSenderClick) {
        // with or without a name: the member sheet
        if (copyable) {
          s.title = address;                                    // the whole address
          s.setAttribute('aria-label', (strings.viewMember || 'View member') + ', ' + address);
        }
        s.addEventListener('click', onSenderClick);
      } else {
        // no member sheet: copy it
        s.title = address;                                       // the whole address
        s.setAttribute('aria-label', (strings.copyAddress || 'Copy address') + ': ' + address);
        s.addEventListener('click', () => copySenderAddress(s, address, strings));
      }
    }
    s.textContent = copyable ? truncateAddressMiddle(sender) : sender;
    s.style.setProperty('--sender-h', hashHue(address || name || sender));
    s.dataset.idhue = String(identityIndex(address || name || sender));   // how light the colour must be to stay readable
    /* The chip stands INSIDE the name, so it moves along when removeMessage gives the name to the next bubble. */
    if (roleBadge) {
      s.dataset.hasRole = '';
      const chip = createBadge({ type: 'info', weight: 'tonal', label: roleBadge });
      chip.classList.add('c-bubble__role');
      s.append(chip);
      // the label for a screen reader takes the place of the content: the role must be in it
      if (copyable && s.hasAttribute('aria-label')) {
        s.setAttribute('aria-label', s.getAttribute('aria-label') + ', ' + roleBadge);
      }
    }
    el.append(s);
  }

  // The quote above the text, as text only. A tap scrolls to the message, or asks C# for it (onReplyClick).
  if (reply && (reply.text || reply.sender || reply.kind)) {
    const q = document.createElement(onReplyClick ? 'button' : 'div');
    q.className = onReplyClick ? 'c-bubble__reply u-hover' : 'c-bubble__reply';
    if (onReplyClick) {
      q.type = 'button';
      q.addEventListener('click', onReplyClick);
      q.setAttribute('aria-label',
        (strings.replyTo || 'Show replied message') + (reply.sender ? ', ' + reply.sender : ''));
    }
    q.style.setProperty('--reply-h', hashHue(reply.address || reply.sender || ''));
    q.dataset.idhue = String(identityIndex(reply.address || reply.sender || ''));
    const info = document.createElement('span');
    info.className = 'c-bubble__reply-info';
    if (reply.sender) {
      const qs = document.createElement('span');
      qs.className = 'c-bubble__reply-sender';
      qs.textContent = reply.sender;
      info.append(qs);
    }
    const qt = document.createElement('span');
    qt.className = 'c-bubble__reply-text';
    qt.textContent = reply.text || REPLY_KIND_LABELS(reply.kind, strings);
    info.append(qt);
    q.append(info);
    /* At the right of the quote: its picture, the tile of its file, the microphone, or the glyph of its kind.
     * `reply.thumb` is the older name for a picture. */
    const tile = reply.tile || (reply.thumb ? { type: 'image', src: reply.thumb } : null);
    const tileEl = replyTileEl(tile) || replyGlyphEl(reply.kind);
    if (tileEl) q.append(tileEl);
    el.append(q);
  }

  if (voice) {
    /* The voice message takes the place of the text. The text of such a row is for an app that cannot play it and is
     * not shown. */
    el.dataset.voice = '';
    el.append(buildVoiceBody({ ...voice, dir: direction }, strings));   // the small mark depends on the direction
  } else {
    const body = document.createElement('span');
    body.className = 'c-bubble__text';
    /* The marks of the format are read first. Each piece that is not code goes on to the names and the links: both
     * work inside *bold*, and nothing changes inside `code`. */
    /* The limit for links is taken from the WHOLE message, not from a piece: many short pieces would get past it. */
    const onText = (run, parent, whole = text) => (whole.length > LINKIFY_MAX ? appendWithMentions(parent, run, mention) : linkifyInto(parent, run, onLinkClick, mention));   // whole = the text of the message now; an answer that still grows calls this again
    body.append((el.dataset.emojiOnly === undefined && renderText || renderFormat)(text, { onText, codeTools: (code) => createCodeCopy(() => code, onCopyFail) })); // links → buttons, names → spans, the rest text
    el.append(body);
  }

  // the preview that the sender made
  if (linkPreview && (linkPreview.title || linkPreview.domain)) {
    const lp = document.createElement(onLinkClick ? 'button' : 'div');
    lp.className = onLinkClick ? 'c-bubble__linkpreview u-hover' : 'c-bubble__linkpreview';
    if (onLinkClick) {
      lp.type = 'button';
      lp.addEventListener('click', () => onLinkClick(linkPreview.url));
    }
    // The picture comes from the other person. When it is refused, title and domain stay.
    const previewSrc = safeImageSrc(linkPreview.image, { allowRemote: allowRemoteImages });
    if (previewSrc) {
      const img = document.createElement('img');
      img.className = 'c-bubble__linkpreview-img';
      img.src = previewSrc;
      img.alt = '';
      lp.append(img);
    }
    const col = document.createElement('span');
    col.className = 'c-bubble__linkpreview-info';
    if (linkPreview.title) {
      const t = document.createElement('span');
      t.className = 'c-bubble__linkpreview-title';
      t.textContent = linkPreview.title;
      col.append(t);
    }
    if (linkPreview.domain) {
      const d2 = document.createElement('span');
      d2.className = 'c-bubble__linkpreview-domain';
      d2.textContent = linkPreview.domain;
      col.append(d2);
    }
    lp.append(col);
    el.append(lp);
  }

  const meta = document.createElement('span');
  meta.className = 'c-bubble__meta';
  if (edited) { // C# says so; the word stands before the time
    const ed = document.createElement('span');
    ed.className = 'c-bubble__edited';
    ed.textContent = strings.edited || 'edited';
    meta.append(ed);
  }
  const clock = createClock(timestamp);
  if (clock) meta.append(clock);
  const tick = direction === 'sent' && status ? createTick(status, strings) : null;
  if (tick) meta.append(tick);
  /* The mark for a message that cost IXI. AFTER the state: setMessageStatus looks for the first glyph in this line
   * and replaces it. Both stay in sight, because the state still matters. */
  if (paid) {
    const pg = icon('wallet', { size: 14 });
    if (pg) {
      pg.classList.add('c-bubble__paid');
      pg.removeAttribute('aria-hidden');
      pg.setAttribute('role', 'img');
      pg.setAttribute('aria-label', strings.paidMessage || 'Paid message');
      meta.append(pg);
    }
  }
  /* a voice message has its time and state in the line under the wave */
  const voiceFoot = voice ? el.querySelector('.c-voice__foot') : null;
  if (meta.childNodes.length) (voiceFoot || el).append(meta);

  // A message that did not go out: a round button beside the bubble and a red line under it. Both send it again.
  if (direction === 'sent' && status === 'failed') {
    row.dataset.failed = '';
    const stack = document.createElement('div');
    stack.className = 'c-bubble-stack';
    const note = document.createElement('span');
    note.className = 'c-bubble-failnote';
    if (onRetry) {
      // Two taps in a row, on either of them, count once; later it can be sent again.
      let lastRetry = 0;
      const retryGuarded = (e) => {
        const t = Date.now();
        if (t - lastRetry < 500) return;
        lastRetry = t;
        onRetry(e);
      };
      const retry = document.createElement('button');
      retry.type = 'button';
      retry.className = 'c-bubble-retry';
      retry.setAttribute('aria-label', strings.retry || 'Retry');
      retry.append(icon('rotate-clockwise-2', { size: 16 }));
      retry.addEventListener('click', retryGuarded);
      const line = document.createElement('div');
      line.className = 'c-bubble-line'; // the button stands close to the bubble
      line.append(retry, el);
      stack.append(line);
      note.textContent = strings.notDelivered || 'Not delivered · Tap to retry';
      note.className = 'c-bubble-failnote u-hover';
      note.addEventListener('click', retryGuarded);
    } else {
      // it cannot be sent again: only the line, no button that does nothing
      stack.append(el);
      note.textContent = strings.notDeliveredNoRetry || 'Not delivered';
    }
    stack.append(note);
    row.append(stack);
    return row;
  }

  row.append(el);
  return row;
  // The list around the messages needs role="log"; the page gives it.
}

/* —— changes in place: one row, no new list, so the scroll position stays —— */

/** The state of a sent message: sending, sent, delivered, read. 'failed' gives the row another build: the page makes
 * it new with createMessageBubble and replaces it. */
/* `opts.animate`: the new glyph fades in. Only for a change that the user sees, not while a chat loads. */
export function setMessageStatus(row, status, strings = getStrings(), opts = {}) {
  if (status === 'failed') {
    console.warn('setMessageStatus: "failed" restructures the row — re-create it via createMessageBubble and replace');
    return;
  }
  const st = row.querySelector(TICK_HOST_SEL);
  if (!st) return; // a received message has no state
  const next = createTick(status, strings);
  if (!next) return;
  const changed = st.getAttribute('aria-label') !== next.getAttribute('aria-label');
  /* The same state again changes nothing: in a group each member's receipt sends it, and a second one would cut the
   * fade. */
  if (!changed) return;
  if (opts && opts.animate) crossfadeTick(st, next);
  else { dropTickGhosts(row); st.replaceWith(next); }
  syncFileTickAria(row, next);
}

/* A sent file has its state inside the button of its card, and the label of a button hides its content for a screen
 * reader. So the state is added to the label here; data-aria-base holds the label without it. */
function syncFileTickAria(row, tick) {
  const fb = row.querySelector('.c-fbubble[data-aria-base], .c-mbubble[data-aria-base]');   // a file, or a picture
  if (!fb) return;
  /* The same rule as when the card is built (fileNameAria). The new glyph is in place already. */
  void tick;
  fb.setAttribute('aria-label', fileNameAria(fb));
}

/* The old glyph fades out while the new one fades in, one over the other, so nothing moves. The old one is hidden
 * for a screen reader and goes at the end. With reduced motion it is a plain change. */
const TICK_FADE_MS = 300;   // = --duration-300 (c-tick-in and c-tick-out in message-bubble.css)
/* The glyph of the state stands in the line of a text, on the card of a file or on a picture: one selector for all. */
const TICK_HOST_SEL = '.c-bubble__meta .c-status-icon:not([data-exit]), .c-fbubble__stamp .c-status-icon:not([data-exit]), .c-mbubble__stamp .c-status-icon:not([data-exit])';
function reducedMotion() {
  try { return !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches); } catch (e) { return false; }
}
function dropTickGhosts(scope) {
  for (const g of scope.querySelectorAll('.c-status-icon[data-exit]')) g.remove();
}
function crossfadeTick(oldEl, newEl, elapsedMs = 0) {
  const meta = oldEl.parentNode;
  if (meta) dropTickGhosts(meta);   // never two old ones
  if (reducedMotion()) { oldEl.replaceWith(newEl); return; }
  newEl.dataset.enter = '';   // an attribute for a state, not a class
  oldEl.dataset.exit = '';
  oldEl.removeAttribute('role');
  oldEl.removeAttribute('aria-label');
  oldEl.setAttribute('aria-hidden', 'true');
  /* A replay goes on where the fade was: a negative delay starts both animations in the middle. */
  const e = Math.max(0, Math.min(TICK_FADE_MS, Math.round(elapsedMs)));
  /* Always written: a glyph that is old later must not keep the delay of before. */
  const delay = e > 0 ? -e + 'ms' : '';
  oldEl.style.animationDelay = delay; newEl.style.animationDelay = delay;
  oldEl.after(newEl);
  const drop = () => { if (oldEl.isConnected) oldEl.remove(); };
  oldEl.addEventListener('animationend', drop, { once: true });
  setTimeout(drop, TICK_FADE_MS * 3 - e);
}

/** The fade again, on a row that was built anew in the middle of it: the page draws the whole list at many events. It
 * remembers the old state and the time, and calls this. */
export function replayStatusChange(row, fromStatus, elapsedMs = 0) {
  const cur = row.querySelector(TICK_HOST_SEL);
  if (!cur || !fromStatus) return;
  const ghost = createStatusIcon(fromStatus);
  if (!ghost) return;
  ghost.setAttribute('width', 14);
  ghost.setAttribute('height', 14);
  cur.before(ghost);
  cur.remove();
  crossfadeTick(ghost, cur, elapsedMs);
}

/** Removes a message and mends the run around it: the name and the photo go to the next bubble, and the corners
 * follow from data-position. */
export function removeMessage(row) {
  const pos = row.dataset.position;
  const dir = row.dataset.direction;
  const isGroupRow = (el, positions) =>
    !!el && el.classList && el.classList.contains('c-bubble-row') &&
    el.dataset.direction === dir && positions.includes(el.dataset.position);

  if (pos === 'first') {
    const next = row.nextElementSibling;
    if (isGroupRow(next, ['middle', 'last'])) {
      next.dataset.position = next.dataset.position === 'middle' ? 'first' : 'single';
      // The next one is the first now: it gets the name, with its colour.
      const label = row.querySelector('.c-bubble__sender');
      const heir = next.querySelector('.c-bubble');
      if (label && heir && !heir.querySelector('.c-bubble__sender')) heir.prepend(label);
      // the photo stands at the first bubble too; it can be in a button
      const av = row.querySelector('.c-bubble-row__gutter')?.firstElementChild;
      const nextGutter = next.querySelector('.c-bubble-row__gutter');
      if (av && nextGutter && !nextGutter.childNodes.length && !next.querySelector('.c-voice__who')) nextGutter.append(av);   // a voice message shows its sender inside
    }
  } else if (pos === 'last') {
    const prev = row.previousElementSibling;
    if (isGroupRow(prev, ['first', 'middle'])) {
      prev.dataset.position = prev.dataset.position === 'middle' ? 'last' : 'single';
      // (the photo stands at the first row, nothing to move)
    }
  }
  // the run stays whole
  row.remove();
}

/** The line between two days; the names of the days are the ones of the chats list (timestamp.js). */
export function createDateSeparator(ts, strings = getStrings(), now = Date.now()) {
  const el = document.createElement('div');
  el.className = 'c-datesep';
  el.setAttribute('role', 'separator');
  const pill = document.createElement('span');
  pill.className = 'c-datesep__pill';
  pill.textContent = dayBucketLabel(ts, strings, now, strings.today || 'Today');
  el.append(pill);
  return el;
}

/* —— A VOICE MESSAGE ——
 * Play or pause, 40 bars, the time (its length, or the position while it plays). No sound runs in this page: the
 * button asks C# (ixian:voiceplay:<id>), and each state comes back (voiceState); the bars come from C# too
 * (voiceInfo). A short one to a person whose app knows voice comes inside the chat message, any other as a file.
 * The bars are decoration, the name is on the button. setVoiceBubble changes the row in place, so the button keeps
 * the focus. */
export const VOICE_BARS = 40;          // = VoiceCodec.PeakCount
const VOICE_STATES = new Set(['idle', 'loading', 'playing', 'paused', 'stopped', 'error']);
const voiceBodyState = new WeakMap();   // what each .c-voice shows; setVoiceBubble merges into it
const VOICE_TAP_GUARD_MS = 400;         // a double tap counts once
const VOICE_RETAP_LOADING_MS = 2000;    // a tap while it loads waits this long, then C# looks again

/** "{0} … {1}" → the values. The punctuation stands in the text that is translated, never in the code. */
export function fillVoiceSlots(template, ...vals) {
  return String(template).replace(/\{(\d)\}/g, (m, i) => (vals[+i] === undefined ? m : String(vals[+i])));
}
/** A voice message in words, "Voice message (0:12)": for a quote in a bubble and above the message field. */
export function voiceQuoteText(durMs, strings = getStrings()) {
  const label = strings.voiceMessage || 'Voice message';
  return Number(durMs) > 0 ? fillVoiceSlots(strings.voiceMessageLength || 'Voice message ({0})', formatVoiceDuration(durMs)) : label;
}

/** m:ss, rounded down: for a clock that runs */
export function formatVoiceClock(ms) {
  const s = Math.max(0, Math.floor((Number(ms) || 0) / 1000));
  return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0');
}
/** m:ss for the length of a clip, as VoiceCodec.formatDuration does: the nearest second, at least 0:01. So the
 * bubble, the text of C# and the chats list say the same. */
export function formatVoiceDuration(ms) {
  const n = Math.max(0, Number(ms) || 0);
  if (n <= 0) return '0:00';
  return formatVoiceClock(Math.max(1000, Math.floor(n / 1000 + 0.5) * 1000));
}

/* 40 heights, 0 to 100, from any number of values; none = flat */
function voiceBarHeights(peaks) {
  const out = new Array(VOICE_BARS).fill(0);
  if (!Array.isArray(peaks) || !peaks.length) return out;
  for (let i = 0; i < VOICE_BARS; i++) {
    const v = Number(peaks[Math.min(peaks.length - 1, Math.floor(i * peaks.length / VOICE_BARS))]) || 0;
    out[i] = Math.max(0, Math.min(100, v));
  }
  return out;
}

/* What the last drawing wrote: the height of each bar and how many are played. With `lite` only what changed is
 * written, because a playing clip draws many times. A bar without a value counts as 0.
 * The 40 bars stay 40 elements: each has its own height, round ends and a colour that changes one by one. */
const voiceWaveMemo = new WeakMap();   // .c-voice__wave → { hs: number[40], played: number }

function buildVoiceBody(voice, strings) {
  const wrap = document.createElement('span');
  wrap.className = 'c-voice';
  let lastTap = 0;
  const play = createRound({ onClick: () => {
    const v = voiceBodyState.get(wrap);
    if (!v || v.gone || typeof v.onPlay !== 'function') return;
    const t = Date.now();
    if (t - lastTap < VOICE_TAP_GUARD_MS) return;   // a double tap counts once
    /* A quick second tap would stop a clip that does not play yet. If it loads for long, the tap goes to C#, which
     * looks again: the button is never dead. */
    if (v.state === 'loading' && t - (v.loadingAt || 0) < VOICE_RETAP_LOADING_MS) return;
    lastTap = t;
    v.onPlay();
  } });
  play.classList.add('c-voice__play');
  /* the time stands under the wave, so the photo has its room at the end */
  const main = document.createElement('span');
  main.className = 'c-voice__main';
  const wave = document.createElement('span');
  wave.className = 'c-voice__wave';
  wave.setAttribute('aria-hidden', 'true');
  for (let i = 0; i < VOICE_BARS; i++) {
    const b = document.createElement('span');
    b.className = 'c-voice__bar';
    wave.append(b);
  }
  const time = document.createElement('span');
  time.className = 'c-voice__time';
  time.addEventListener('click', () => { if (wrap.dataset.away !== undefined) play.click(); });   // the words "Tap to load" can be tapped too
  const foot = document.createElement('span');
  foot.className = 'c-voice__foot';
  foot.append(time);
  main.append(wave, foot);
  wrap.append(play, main);
  paintVoice(wrap, voice, strings);
  return wrap;
}

/* The photo of the sender at the end of the bubble, with a small microphone. Decoration: the row names its sender
 * already. It is built again only when it changes. The microphone has the accent colour for a clip that was not
 * played yet. */
function paintVoiceWho(wrap, v) {
  let whoEl = wrap.querySelector(':scope > .c-voice__who');
  const who = v.who && typeof v.who === 'object' ? v.who : null;
  if (!who) { if (whoEl) whoEl.remove(); return; }
  const key = [who.src || '', who.name || '', who.address || ''].join('\u0001');
  if (!whoEl || whoEl.dataset.key !== key) {
    const fresh = markFace(createAvatar({ src: who.src || null, name: who.name || '', address: who.address || '', size: 40 }), icon('microphone', { size: 12 }));
    fresh.classList.add('c-voice__who');
    fresh.dataset.side = 'start';
    fresh.setAttribute('aria-hidden', 'true');
    fresh.dataset.key = key;
    if (whoEl) whoEl.replaceWith(fresh); else wrap.append(fresh);
    whoEl = fresh;
  }
  whoEl.dataset.tone = v.dir === 'received' && !v.heard && !v.gone ? 'accent' : 'neutral';   // a clip that is not on this device cannot be heard
}

/* While a clip goes out, a ring stands around the button. `sending`: 'file' = it follows `sendPct` · 'inline' = it
 * turns until the message is sent, and with `sendStill`, when that takes too long, it stands still · '' = none. */

function paintVoice(wrap, voice, strings = getStrings()) {
  const v = Object.assign({ durMs: null, peaks: null, state: 'idle', posMs: 0, onPlay: null }, voiceBodyState.get(wrap) || {});
  const was = v.state;
  for (const k of Object.keys(voice || {})) if (voice[k] !== undefined) v[k] = voice[k];   // a key that is not there keeps what is shown
  if (!VOICE_STATES.has(v.state)) v.state = 'idle';
  if (v.state === 'loading' && was !== 'loading' && !(voice && voice.loadingAt)) v.loadingAt = Date.now();
  voiceBodyState.set(wrap, v);
  /* `gone`: the file is not on this device any more. The bubble is off and shows the words of the caller */
  if (v.gone) wrap.dataset.gone = ''; else delete wrap.dataset.gone;
  wrap.dataset.state = v.state;
  const sending = !v.gone && (v.sending === 'file' || v.sending === 'inline') ? v.sending : '';
  if (sending) wrap.dataset.sending = sending; else delete wrap.dataset.sending;
  const dur = Number(v.durMs) > 0 ? Number(v.durMs) : 0;
  const live = v.state === 'playing' || v.state === 'paused';
  const pos = live ? Math.max(0, Math.min(dur || Infinity, Number(v.posMs) || 0)) : 0;

  const play = wrap.querySelector('.c-voice__play');
  /* while it goes out the button keeps its glyph, so that sending and loading never look the same */
  const spin = v.state === 'loading' && !sending;
  /* a file that is not loaded yet: the button loads it and C# then plays it; the line says its size */
  const away = !!v.away && !v.gone && (v.state === 'idle' || v.state === 'stopped');
  if (away) wrap.dataset.away = ''; else delete wrap.dataset.away;
  const awayText = away ? [loadCta(strings), formatFileSize(v.size, strings)].filter(Boolean).join(' · ') : '';
  play.dataset.tone = v.state === 'error' ? 'error' : v.dir === 'sent' ? 'paper' : 'fill';
  const glyph = away ? 'download' : v.state === 'playing' ? 'player-pause' : v.state === 'error' ? 'exclamation-mark' : 'player-play';
  if (play.dataset.glyph !== glyph + (spin ? '-load' : '')) {
    play.dataset.glyph = glyph + (spin ? '-load' : '');
    play.textContent = '';
    if (spin) {
      const sp = document.createElement('span');
      sp.className = 'c-voice__spin';
      sp.setAttribute('aria-hidden', 'true');
      play.append(sp);
    } else {
      play.append(icon(glyph, { size: 20 }));
    }
  }
  paintRing(play, sending === 'file' ? 'pct' : sending ? (v.sendStill ? 'still' : 'turn') : '', v.sendPct);
  let label;
  if (v.state === 'playing') label = strings.pauseVoice || 'Pause voice message';
  else if (v.state === 'loading' && !sending) label = strings.voiceLoading || 'Loading voice message';
  else if (v.state === 'error') label = strings.voiceUnavailable || 'This voice message can’t be played';
  else label = dur ? fillVoiceSlots(strings.playVoiceLength || 'Play voice message, {0}', formatVoiceDuration(dur))
    : (strings.playVoice || 'Play voice message');
  if (away) label += ', ' + awayText;
  play.setAttribute('aria-label', label);
  play.disabled = !!v.gone;
  if (v.state === 'loading' || sending) play.setAttribute('aria-busy', 'true'); else play.removeAttribute('aria-busy');

  const wave = wrap.querySelector('.c-voice__wave');
  const hs = voiceBarHeights(v.peaks);
  const known = Array.isArray(v.peaks) && v.peaks.length > 0;
  if (known) delete wave.dataset.placeholder; else wave.dataset.placeholder = '';
  const played = live && dur ? Math.round(pos / dur * VOICE_BARS) : 0;
  const bars = wave.children;
  if (v.lite) {
    /* Writes only what changed since the last drawing. Without `lite` the loop below writes all bars each time; both
     * look the same. */
    let m = voiceWaveMemo.get(wave);
    if (!m) { m = { hs: new Array(bars.length).fill(0), played: 0 }; voiceWaveMemo.set(wave, m); }
    for (let i = 0; i < bars.length; i++) {
      if (hs[i] !== m.hs[i]) { bars[i].style.setProperty('--voice-h', String(hs[i])); m.hs[i] = hs[i]; }
    }
    if (played !== m.played) {
      const lo = Math.min(played, m.played), hi = Math.min(Math.max(played, m.played), bars.length);
      for (let i = lo; i < hi; i++) { if (i < played) bars[i].dataset.played = ''; else delete bars[i].dataset.played; }
      m.played = played;
    }
  } else {
    for (let i = 0; i < bars.length; i++) {
      bars[i].style.setProperty('--voice-h', String(hs[i]));
      if (i < played) bars[i].dataset.played = ''; else delete bars[i].dataset.played;
    }
  }

  const time = wrap.querySelector('.c-voice__time');
  time.textContent = v.gone ? String(v.gone) : away ? awayText : live ? formatVoiceClock(pos) : (dur ? formatVoiceDuration(dur) : '');
  paintVoiceWho(wrap, v);
}

/** Changes a voice message in place: the keys of `patch` go into what the row shows. A row without a voice message
 * stays as it is. */
export function setVoiceBubble(row, patch, strings = getStrings()) {
  const wrap = row && row.querySelector ? row.querySelector('.c-voice') : null;
  if (!wrap) return false;
  paintVoice(wrap, patch, strings);
  return true;
}
