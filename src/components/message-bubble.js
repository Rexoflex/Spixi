/**
 * c-bubble — chat message bubble (Figma message-bubble 11288:4442; DECISIONS
 * #63 grouping, #14 width rule). Core text variant; typed bubbles (payment/
 * file/app/call), reactions and reply rendering arrive in later batches —
 * markup is extension-ready. Bridge: addMe/addThem 11-arg contract (§4).
 *
 * createMessageBubble({
 *   direction: 'sent' | 'received',
 *   position: 'single' | 'first' | 'middle' | 'last',   // grouping (#63)
 *   text, timestamp,
 *   status: 'sending'|'sent'|'delivered'|'read'|'failed',// sent only
 *   sender,                   // group chats: name label on first-of-group
 *   showAvatar, name, address, avatar,                   // received groups: on last-of-group
 *   onSenderClick,            // group chats (#99): label + avatar become BUTTONS
 *                             // → member sheet (identity verification; blind
 *                             // groups simply don't pass it)
 *   onRetry,                  // failed sent messages: retry circle + caption tap
 *   reply: { sender, address, text,    // quoted strip (★ #1198: rendered whenever the
 *            kind, thumb },   // shell resolves a quote — the loaded target, or C#'s
 *                             // quoteName/quoteText fallback; text only, never HTML).
 *                             // kind: 'gif'|'image'|'file'|'payment'|'call'|'voice'
 *                             // → glyph chip in the quote; thumb (data-URI,
 *                             // shell-composed) replaces the glyph for media
 *   onReplyClick,             // tap on the quote → shell scrolls to original
 *   edited: false,            // ★ #1199: the "edited" marker in the meta — shown
 *                             // whenever C# says the message was edited
 *   onLinkClick(url),         // URLs in text render as link BUTTONS (never
 *                             // real <a> — no default-nav/middle-click bypass
 *                             // of the shell's external-link warning)
 *   linkPreview: { url, title, domain, image }, // §8-GATED: P2P has no server
 *                             // to unfurl — the SENDER composes the preview
 *                             // into the message (Signal-style), bridge carries it
 *   voice: { durMs, peaks, state, posMs, onPlay,     // ★ #1208 (S7): a VOICE bubble —
 *            who, heard, sending, sendPct, sendStill,    // ★ S8 (#1239 / #1240): the face + mic badge, the send ring
 *            lite },                                     // ★ photo1b PO-6: true = only changed bars are written (voiceWaveLite); absent / false = old path
 *                             // play / pause + a 40-bar waveform + the time replace
 *                             // the text body (`text` is ignored); live updates via
 *                             // setVoiceBubble(row, voice). No audio here: onPlay
 *                             // asks C# (ixian:voiceplay:), C# pushes the state.
 *   strings
 * })
 */
import { getStrings } from './strings-runtime.js';
import { icon } from './icons.js';
import { createAvatar, hashHue, identityIndex, truncateAddressMiddle, safeImageSrc } from './avatar.js';

/* ★ Session K (walk J2 T1): the group-sender avatar's size is the `--bubble-avatar-size`
   token (tokens.css) — read once from :root and cached; 24 when unreadable (jsdom, a stale
   tokens file), which is exactly the pre-K literal. The gutter's CSS width reads the same
   token, so the disc and its column cannot drift. */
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
import { dayBucketLabel, docLocale, timeOpts } from './timestamp.js';
import { copyText } from './clipboard.js';   // ★ #993: the shared copy with the file:// fallback
import { fileNameAria, createFileTile } from './typed-bubbles.js';   // ★ #1166 r5 NIT-1: the ONE file-name rule (build + live)
import { renderFormat } from './msg-format.js';   // ★ S20 F (#1378): *bold* _italic_ ~strike~ `code` ``` blocks
import { LINKIFY_MAX, urlSpans } from './link-rule.js';   // ★ S20 F (#46 r1): the one link rule (linkify + the format pass)
import { isMediaUrl } from './media-bubble.js';   // the media-origin URL the shell admitted under its cap

function bubbleTime(d) {
  return d.toLocaleTimeString(docLocale(), timeOpts());   // ★ Session I: follows the device's 12/24-hour setting
}

/* linkify (Damir 2026-07-03; EXTENDED 2026-07-10 #231c): URLs become BUTTONS
   routed through onLinkClick (the shell's existing external-link warning) —
   XSS-safe, DOM-built, no innerHTML; trailing sentence punctuation stays text.
   #231c: also matches `www.`-prefixed hosts AND bare domains on a common-TLD
   whitelist (Damir F5: "github.com" must link without https://) — the
   whitelist keeps file.txt / node.js / version tokens plain text. An email
   guard in linkifyInto keeps a@b.com plain. Scheme-less matches get https://
   prefixed for the CLICK; the display stays as the user typed it. OG/thumbnail
   link previews remain §8/BE-gated (sender-composed card, be-cutover §82) —
   client-side unfurl is CORS-blocked + an IP-leak (#232 human-BE-review class). */
/* ★ S20 F (#46 r1 MINOR-1): BARE_TLDS + URL_RE + the #231c guard / trims + LINKIFY_MAX moved to link-rule.js — the ONE link
   rule, read by linkify here AND by the format pass (msg-format.js), which must never split a URL it would link. */
/* #231c: a long URL used to wrap across 3+ bubble lines with a dangling tail
   (Damir screenshot) — display is truncated past 64 chars; the button carries
   the FULL url on click/title and the shell's confirm modal shows it in full
   (never navigate on a hidden target).
   #235 HARDENING: the label must always SURFACE THE REAL HOST. Two spoofs the
   old middle-truncate allowed: (1) userinfo — "https://paypal.com@evil.com"
   reads paypal-leading but navigates to evil.com; (2) a crafted long URL
   pushing "…@evil.com" out of the elided middle. Now: any URL carrying
   userinfo is REBUILT host-first (userinfo dropped from the label), and long
   labels are END-truncated (host is always fully visible at the start; the
   tail — where a path "@domain" could masquerade as a host — is never shown).
   Unparseable input (URL_RE makes this near-impossible) also end-truncates. */
function displayUrl(url) {
  const MAX = 64;
  let u = null;
  try { u = new URL(/^https?:\/\//i.test(url) ? url : 'https://' + url); } catch (_) { u = null; }
  if (!u || !u.host) return url.length <= MAX ? url : url.slice(0, MAX - 1) + '…';
  const hasUserinfo = !!(u.username || u.password);
  if (!hasUserinfo && url.length <= MAX) return url;      // short + honest: as typed
  // rebuild host-first: userinfo stripped, scheme dropped, END-truncated — the
  // real host is always fully visible at the start of the label
  const host = u.host;
  // #235b (Opus review F1): a host LONGER than the budget must NOT end-truncate —
  // that hides the registrable domain ("paypal.com.<64-char-pad>.evil.com" would
  // render "paypal.com.…", eliding the true evil.com). Middle-truncate the HOST so
  // both the leading label AND the trailing registrable domain stay visible.
  if (host.length > MAX) return host.slice(0, MAX - 25) + '…' + host.slice(-24);
  const rest = (u.pathname === '/' && !u.search && !u.hash) ? '' : u.pathname + u.search + u.hash;
  const label = host + rest;
  return label.length <= MAX ? label : label.slice(0, MAX - 1) + '…';
}

/* reply-quote kind identifiers (Damir 2026-07-03): glyph per original type,
   label fallback when the shell sends no excerpt text */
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
    app: strings.app || 'App',
  }[kind] || '';
}

/* ★ 7b (#1215): the quote's right-hand tile. An image takes a data: URI or a media-origin URL ONLY (a src set as a
   property — never a remote fetch, never markup); a file shows its extension on the file card's family tile
   (createFileTile); voice = the mic. */
const QUOTE_TILE_SRC_RE = /^data:image\/(?:jpeg|png|gif|webp);base64,[A-Za-z0-9+/]+=*$/i;
function replyTileEl(tile) {
  if (!tile || typeof tile !== 'object') return null;
  if (tile.type === 'image') {
    const originSrc = isMediaUrl(tile.src) ? tile.src : '';   // C#'s own handler (the shell checked the cap): only this src property
    const tileSrc = safeImageSrc(String(tile.src || ''));   // ★ O-13 gate: local only (no allowRemote) — then the raster test
    if (!originSrc && (!tileSrc || !QUOTE_TILE_SRC_RE.test(tileSrc))) return null;
    const th = document.createElement('img');
    th.className = 'c-bubble__reply-thumb';
    th.alt = '';
    if (originSrc) {   // a URL that does not load → the picture glyph, never a broken picture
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
/** ★ 7b (#1215): swap a built quote's right-hand tile (a preview that landed after the quote was drawn). */
export function setReplyQuoteTile(quoteEl, tile) {
  if (!quoteEl) return;
  const next = replyTileEl(tile);
  if (!next) return;
  const old = quoteEl.querySelector(':scope > .c-bubble__reply-thumb, :scope > .c-bubble__reply-tile, :scope > .c-bubble__reply-glyph');
  if (old && old.tagName === 'IMG' && next.tagName === 'IMG' && old.getAttribute('src') === next.getAttribute('src')) return;
  if (old) old.replaceWith(next); else quoteEl.append(next);
}

/* emoji-only detection (Damir 2026-07-03): 1–3 emoji and nothing else render
   BIG with the meta dropped below. Covers ZWJ sequences, skin tones, VS16. */
/* ★ Session I (#731/#735): FLAGS were missed — a flag is a PAIR of Regional Indicator
   symbols (🇸🇮 = U+1F1F8 U+1F1EE), which \p{Extended_Pictographic} does not match, so
   "🇸🇮" rendered as ordinary text in a bubble. One glyph = a pictographic run (with its
   modifiers / ZWJ chain / an optional tag sequence, the subdivision flags 🏴󠁧󠁢󠁥󠁮󠁧󠁿) OR a regional
   pair OR a keycap. Same 1–3 cap. */
const EMOJI_GLYPH = '(?:\\p{Extended_Pictographic}(?:️|\\p{Emoji_Modifier})*(?:‍\\p{Extended_Pictographic}(?:️|\\p{Emoji_Modifier})*)*(?:[\\u{E0020}-\\u{E007F}]+)?|\\p{Regional_Indicator}{2}|[0-9#*]️?⃣)';
const EMOJI_ONLY_RE = new RegExp('^(?:' + EMOJI_GLYPH + '\\s*){1,3}$', 'u');
/* @-mention highlighting (Damir 2026-07-09, premium mentions, DECISIONS #210).
   A mention token = "@" + a name; rendered as a styled span (color + bold, theme-
   aware, XSS-safe textContent — never innerHTML). When the shell supplies the known
   member `names`, matching is name-anchored + word-boundary-gated so "@bob" never
   lights up inside "@bobby" and an email like "a@b.com" is left alone; otherwise a
   generic `@word` fallback keeps mentions visible in 1:1 chats with no roster.
   `self` keys (lowercased) get the stronger self-mention treatment (`data-self`). */
function escapeRe(s) { return String(s).replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); }
/* #314 (Damir F5 2026-08-07, repro'd before fixing per #215): a URL-looking nick
   with NO roster entry ("@bob.com" in a 1:1) split at the dot — the generic term
   forbade dots, so the pill wrapped only "@bob". Interior dotted segments are now
   allowed (each dot must be FOLLOWED by a word run, so a sentence-ending "@bob."
   still pills only "@bob"). Bounded repetition ({0,3}) keeps the term linear —
   no nested quantifiers, no backtracking blowup (the #235 DoS review class). */
const GENERIC_TERM = '[\\p{L}\\p{N}_]{1,48}(?:\\.[\\p{L}\\p{N}_]{1,48}){0,3}';
const GENERIC_MENTION_RE = () => new RegExp('@(' + GENERIC_TERM + ')(?![\\p{L}\\p{N}_])', 'giu');
/* Match ANY @word (so a mention of the local user highlights even before we know
   their nick — Damir F5 2026-07-09), with known member names as LEADING, longest-
   first alternatives so multi-word nicks ("@John Doe") match fully instead of just
   "@John". The generic term is always the last alternative. */
function buildMentionRe(names) {
  const alts = [];
  if (names && names.length) {
    for (const n of names.map((x) => String(x == null ? '' : x).trim()).filter(Boolean).sort((a, b) => b.length - a.length)) {
      alts.push(escapeRe(n));
    }
  }
  alts.push(GENERIC_TERM);
  // a pathological name (e.g. a lone surrogate) can throw under the `u` flag →
  // fall back to the plain generic matcher rather than aborting the log render (review m2)
  try { return new RegExp('@(' + alts.join('|') + ')(?![\\p{L}\\p{N}_])', 'giu'); }
  catch (_) { return GENERIC_MENTION_RE(); }
}
/* #314: the ONE mention-matching pass, split-callback form. onPlain(run) receives
   every non-mention text run (contiguous — splitting happens ONLY at accepted
   mention matches, so an email guard reading run-internal context stays sound);
   onMention(span) receives a built .c-bubble__mention span. */
function forEachMentionSplit(text, mention, onPlain, onMention) {
  const re = mention._re || (mention._re = buildMentionRe(mention.names));
  const selfSet = mention._self || (mention._self = new Set((mention.self || []).map((s) => String(s).toLowerCase())));
  re.lastIndex = 0;
  // #46 r1 MAJOR-2 (mentions now run BEFORE linkify): the boundary class must also
  // reject an "@" glued to URL-STRUCTURAL chars (/ : = ? & % #), or the mention
  // pass steals "@handle" out of the middle of a profile URL
  // ("mastodon.social/@user", "youtube.com/@channel", "?ref=@bob") — splitting the
  // run so linkifyPlain links only the stump and the real target becomes
  // unreachable. A rejected "@" stays inside its contiguous run, so linkifyPlain
  // still sees (and links) the FULL URL, path-handle included.
  // #46 r2 ACCEPTED RESIDUAL: chars legal in URL paths but NOT in this class
  // (- . ~ + , ; parens) can still let a mention split a link ("site.com/a-b-@user")
  // — closing them would kill natural pills ("ok.@bob", "hi,@bob"). The natural
  // profile-URL grammar is fully covered; the residual needs a path that GLUES
  // one of those chars to an @handle — contrived, accepted (#315 row).
  const WORD_BEFORE = /[\p{L}\p{N}_@\/:=?&%#]/u;
  let last = 0, m;
  while ((m = re.exec(text))) {
    // boundary-BEFORE the "@": if the char preceding it is a word char, another
    // "@" or a URL-structural char, this is not a mention (e.g. an email
    // "a@bob.com" or a profile-URL "/@user") — leave it as plain text (it stays
    // in the run flushed by the next match / the tail append).
    const prev = m.index > 0 ? text[m.index - 1] : '';
    if (prev && WORD_BEFORE.test(prev)) {
      if (re.lastIndex === m.index) re.lastIndex++;
      continue;
    }
    if (m.index > last) onPlain(text.slice(last, m.index));
    const span = document.createElement('span');
    span.className = 'c-bubble__mention';
    span.textContent = m[0];                 // "@Name" verbatim (safe)
    if (selfSet.has(String(m[1]).toLowerCase())) span.dataset.self = '';
    onMention(span);
    last = m.index + m[0].length;
    if (re.lastIndex === m.index) re.lastIndex++;   // zero-width guard (defensive)
  }
  if (last < text.length) onPlain(text.slice(last));
}
function appendWithMentions(parent, text, mention) {
  if (!mention || !text || text.indexOf('@') === -1) { parent.append(text); return; }
  forEachMentionSplit(text, mention, (run) => parent.append(run), (span) => parent.append(span));
}
/* #235 DoS guard: LINKIFY_MAX lives in link-rule.js (oversized text skips linkify; mentions still work). */
/* #314 ORDERING (Damir F5 2026-08-07, repro'd first per #215): linkify used to run
   OUTER and mentions only in its gaps — a multi-word roster nick with a URL-looking
   word ("@Bob site.com") had "site.com" consumed as a LINK BUTTON before the
   mention regex ever saw it, splitting the pill at the text-node boundary. Mentions
   now split FIRST (roster names beat URL detection — a mention is the more specific
   read of the same characters) and each remaining plain run is linkified alone.
   The #231c email guard is unaffected: a rejected "@…" after a word char stays
   INSIDE its plain run, so linkifyPlain still sees "a@bob.com" contiguous. */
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
  for (const { start, url } of urlSpans(text)) {   // link-rule.js: the #231c glued-token guard + the punctuation / paren trims
    if (start > last) parent.append(text.slice(last, start));
    const href = /^https?:\/\//i.test(url) ? url : 'https://' + url;  // #231c: click target for scheme-less links
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'c-bubble__link';
    b.textContent = displayUrl(url);   // #235: host-first label; long labels truncated for display only (full url on title/click)
    b.title = url;
    if (onLinkClick) b.addEventListener('click', () => onLinkClick(href));
    parent.append(b);
    last = start + url.length;
  }
  if (last < text.length) parent.append(text.slice(last));
}

/* Copy the FULL address to the clipboard + brief inline "Copied" feedback.
   truncateAddressMiddle now lives in avatar.js (#211 canon — shared, no cycle). */
function copySenderAddress(btn, address, strings) {
  const revert = truncateAddressMiddle(address);
  const flash = () => {
    btn.textContent = strings.copied || 'Copied';
    setTimeout(() => { if (btn.isConnected) btn.textContent = revert; }, 1200);
  };
  // flash "Copied" ONLY on a real success — never claim a copy that didn't happen
  // (honest-failure parity with wallet-receive). No clipboard API → do nothing.
  copyText(address).then((copied) => { if (copied) flash(); });   // ★ #993: + the file:// fallback
}

export function createMessageBubble({
  direction = 'received',
  position = 'single',
  text = '',
  timestamp = null,
  status = null,
  sender = null,
  senderIsAddress = false,     // nameless group/bot sender → sender IS a raw address
  showAvatar = false,
  name = '',
  address = '',
  avatar = null,
  onSenderClick = null,
  onRetry = null,
  reply = null,
  onReplyClick = null,
  edited = false,
  paid = false,                // A2 (#302): this message cost IXI (C# `paid` = transactionId != "")
  onLinkClick = null,
  linkPreview = null,
  allowRemoteImages = false,   // ★ O-13: a REMOTE http(s) thumb needs the shell's opt-in; a
                               // data:image/ thumb never does. Default = no remote request.
  mention = null,              // { names:[…], self:[…] } → @-mention highlight (#210); null = off
  roleBadge = null,            // N34 (#365): 'Owner' chip label, top-right of the sender row; null = off
  voice = null,                // ★ #1208 (S7): { durMs, peaks, state, posMs, onPlay } → a voice bubble (see the header)
  renderText = null,           // (text, { onText(run, parent, whole) }) → a node: another renderer of the text (an agent's answer); null = renderFormat
  strings = getStrings(),
} = {}) {
  // row wrapper: aligns bubble + optional avatar gutter (received groups)
  const row = document.createElement('div');
  row.className = 'c-bubble-row';
  row.dataset.direction = direction;
  row.dataset.position = position;

  if (direction === 'received' && (showAvatar || sender !== null)) {
    const gutter = document.createElement('span');
    gutter.className = 'c-bubble-row__gutter';
    // avatar renders once per group — ★ Session J (#756, Damir's pick D on the tail sheet:
    // "avatars are not aligned with the tail"): on the FIRST bubble, TOP-aligned beside the
    // tail (WhatsApp's group grammar); it sat bottom-aligned on the LAST bubble while the tail
    // rode the first. Other rows keep the gutter width so bubbles align.
    /* ★ S8 (#1240): a VOICE row that carries its sender's avatar INSIDE the bubble (voice.who) draws none in the gutter —
       one face per row; the gutter keeps its width so the run stays aligned */
    if (showAvatar && (position === 'first' || position === 'single') && !(voice && voice.who)) {
      const av = createAvatar({ src: avatar, name, address, size: bubbleAvatarSize() });   // ★ Session K: the --bubble-avatar-size token, not a literal 24
      if (onSenderClick) { // #99: avatar opens the member sheet too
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
    row.dataset.gutter = '';   // ★ Session K (walk J2 T1): the row takes the composer's inset — message-bubble.css
  }

  const el = document.createElement('div');
  el.className = 'c-bubble';
  if (!voice && text && EMOJI_ONLY_RE.test(text.trim())) el.dataset.emojiOnly = ''; // big emoji, meta below (Damir 2026-07-03)

  // sender label: group chats, first bubble of a group, identity-hued (premium).
  // Hash key mirrors createAvatar's (address || name) so label + avatar agree.
  if (sender && (position === 'first' || position === 'single')) {
    // A nameless sender (no nick — bots / some group members) shows its ADDRESS
    // middle-truncated. Its TAP now opens the member sheet — the SAME pattern as a
    // named sender (Damir F5 2026-07-08): the sheet holds the full address + copy
    // action, so identity/copy is consistent for named and nameless alike. Direct
    // clipboard copy stays ONLY as a fallback when no member sheet is wired (e.g.
    // blind groups). Otherwise a plain span.
    const copyable = senderIsAddress && !!address;             // → truncated + monospace display
    const interactive = copyable || !!onSenderClick;
    const s = document.createElement(interactive ? 'button' : 'span');
    s.className = 'c-bubble__sender';
    if (copyable) s.dataset.address = '';                       // style hook (monospace/copy affordance)
    if (interactive) {
      s.type = 'button';
      if (onSenderClick) {
        // named OR nameless → member sheet (full address + copy live there)
        if (copyable) {
          s.title = address;                                    // full address on hover
          s.setAttribute('aria-label', (strings.viewMember || 'View member') + ', ' + address);
        }
        s.addEventListener('click', onSenderClick);
      } else {
        // no member sheet wired (e.g. blind group) → direct clipboard copy fallback
        s.title = address;                                       // full address on hover
        s.setAttribute('aria-label', (strings.copyAddress || 'Copy address') + ': ' + address);
        s.addEventListener('click', () => copySenderAddress(s, address, strings));
      }
    }
    s.textContent = copyable ? truncateAddressMiddle(sender) : sender;
    s.style.setProperty('--sender-h', hashHue(address || name || sender));
    s.dataset.idhue = String(identityIndex(address || name || sender));   // ★ #1001: per-anchor lightness (≥ 4.5:1)
    /* N34 (#365): Owner chip rides INSIDE the sender label so the grouping
       repair (removeMessage moves the label to the run heir) carries it for
       free. data-has-role flips the label to flex → chip lands top-right. */
    if (roleBadge) {
      s.dataset.hasRole = '';
      const chip = createBadge({ type: 'info', weight: 'tonal', label: roleBadge });
      chip.classList.add('c-bubble__role');
      s.append(chip);
      // the copyable variant sets an explicit aria-label (overrides content) —
      // keep the role audible there too
      if (copyable && s.hasAttribute('aria-label')) {
        s.setAttribute('aria-label', s.getAttribute('aria-label') + ', ' + roleBadge);   // R2 (#371): spoken-punctuation canon
      }
    }
    el.append(s);
  }

  // reply quote (batch 3b; ★ #1198 live): identity-hued strip above the text; the
  // quote itself is shell-supplied (sender + excerpt + kind/thumb) and rendered with
  // textContent ONLY (a peer-composed excerpt is never markup), tap = scroll-to-original
  // or ask C# for it (shell duty via onReplyClick)
  if (reply && (reply.text || reply.sender || reply.kind)) {
    const q = document.createElement(onReplyClick ? 'button' : 'div');
    q.className = 'c-bubble__reply';
    if (onReplyClick) {
      q.type = 'button';
      q.addEventListener('click', onReplyClick);
      q.setAttribute('aria-label',
        (strings.replyTo || 'Show replied message') + (reply.sender ? ', ' + reply.sender : ''));
    }
    q.style.setProperty('--reply-h', hashHue(reply.address || reply.sender || ''));
    q.dataset.idhue = String(identityIndex(reply.address || reply.sender || ''));   // ★ #1001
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
    /* ★ 7b (#1215): the identifier sits on the RIGHT — the target's picture, its file-type tile, the mic, or (not loaded /
       no picture) the kind glyph. reply.thumb is the older name of an image tile. */
    const tile = reply.tile || (reply.thumb ? { type: 'image', src: reply.thumb } : null);
    const tileEl = replyTileEl(tile) || replyGlyphEl(reply.kind);
    if (tileEl) q.append(tileEl);
    el.append(q);
  }

  if (voice) {
    /* ★ #1208: the voice body REPLACES the text — the row's own text (C#'s readable first line for an old app,
       "🎤 0:12 (voice message — update Spixi to play)") is never shown in a voice bubble */
    el.dataset.voice = '';
    el.append(buildVoiceBody({ ...voice, dir: direction }, strings));   // ★ S8 (#1240): the badge reads the direction
  } else {
    const body = document.createElement('span');
    body.className = 'c-bubble__text';
    /* ★ S20 F (#1378): the formatting pass runs FIRST and hands every plain run (never code) to the mention + linkify
       pass, so a mention or a link inside *bold* still works and nothing inside `code` is touched. DOM-built (msg-format.js). */
    /* #235 DoS guard, decided ONCE per message (S20 #46 F2): the format pass splits the text into runs, so a per-run
       check let a 61 KB message of runs just under LINKIFY_MAX linkify every run. Over the cap: mentions only, no links. */
    const onText = (run, parent, whole = text) => (whole.length > LINKIFY_MAX ? appendWithMentions(parent, run, mention) : linkifyInto(parent, run, onLinkClick, mention));   // whole = the text of the message now: another renderer keeps this function while an answer grows
    body.append((el.dataset.emojiOnly === undefined && renderText || renderFormat)(text, { onText })); // URLs → link buttons, @names → mention spans, rest plain
    el.append(body);
  }

  // link preview card (§8-GATED — sender-composed payload, P2P can't unfurl)
  if (linkPreview && (linkPreview.title || linkPreview.domain)) {
    const lp = document.createElement(onLinkClick ? 'button' : 'div');
    lp.className = 'c-bubble__linkpreview';
    if (onLinkClick) {
      lp.type = 'button';
      lp.addEventListener('click', () => onLinkClick(linkPreview.url));
    }
    // ★ O-13: the card's image is peer-composed (the SENDER builds the preview — there
    // is no server to unfurl it). A refused value leaves the card as title + domain,
    // which is text the bubble already renders safely.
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
  meta.className = 'c-bubble__meta u-tabular';
  if (edited) { // ★ #1199: C# says edited (addMe/addThem arg 14, updateMessage arg 8) — "edited" precedes the time, WhatsApp-style
    const ed = document.createElement('span');
    ed.className = 'c-bubble__edited';
    ed.textContent = strings.edited || 'edited';
    meta.append(ed);
  }
  if (timestamp != null) {
    const d = new Date(timestamp);
    if (!isNaN(d)) { // audit r2: one malformed bridge ts crashed the whole render
      const t = document.createElement('time');
      t.setAttribute('datetime', d.toISOString());
      t.textContent = bubbleTime(d);
      meta.append(t);
    }
  }
  if (direction === 'sent' && status) {
    const st = createStatusIcon(status);
    if (st) {
      st.setAttribute('width', 14);
      st.setAttribute('height', 14);
      // announce delivery state (audit: glyphs were aria-hidden = invisible to SRs)
      st.removeAttribute('aria-hidden');
      st.setAttribute('role', 'img');
      st.setAttribute('aria-label', strings['status-' + status] || status);
      meta.append(st);
    }
  }
  /* A2 (#302): paid marker. AFTER the status icon deliberately — setMessageStatus
     finds the tick via `.c-bubble__meta .c-status-icon` and replaceWith()s it, so a
     glyph appended before it would break that lookup; appended after, both survive.
     Legacy's CSS REPLACED the delivery tick with the wallet glyph
     (spixiui-light.css:2544-2550 `.paid .statusIndicator{display:none!important}`) —
     deliberately not copied: that lost delivery state to show cost state.
     Rendered for both directions; legacy only ever set `paid` on own messages, so
     the received case simply never fires today rather than being gated out. */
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
  /* ★ S8 (#1240): a voice bubble carries its time + ticks on the line UNDER the wave (beside the clip time, WhatsApp) — not
     on a line of their own under the face; every meta lookup is a descendant query, so the move is invisible to them */
  const voiceFoot = voice ? el.querySelector('.c-voice__foot') : null;
  if (meta.childNodes.length) (voiceFoot || el).append(meta);

  // failed sent message (Damir 2026-07-03, r2): clean bubble — retry circle
  // hugging it + red "Not delivered" caption carry the error (both retry-able).
  // data-failed drives the width rule in css.
  if (direction === 'sent' && status === 'failed') {
    row.dataset.failed = '';
    const stack = document.createElement('div');
    stack.className = 'c-bubble-stack';
    const note = document.createElement('span');
    note.className = 'c-bubble-failnote';
    if (onRetry) {
      // audit r2: double-activation re-emitted the resend before the shell could
      // swap the row — resend stays repeatable, so guard re-entry (no hard latch);
      // circle + caption share one guard so tapping both can't double-fire either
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
      line.className = 'c-bubble-line'; // retry hugs the bubble (Damir 2026-07-03)
      line.append(retry, el);
      stack.append(line);
      note.textContent = strings.notDelivered || 'Not delivered · Tap to retry';
      note.addEventListener('click', retryGuarded);
    } else {
      // no resend path (BE-gated) — clean bubble + honest caption, no dead affordance
      stack.append(el);
      note.textContent = strings.notDeliveredNoRetry || 'Not delivered';
    }
    stack.append(note);
    row.append(stack);
    return row;
  }

  row.append(el);
  return row;
  // NOTE: mount messages inside a container with role="log" (chat shell duty)
}

/* —— IN-PLACE UPDATERS (DECISIONS #86: bridge updateMessage/deleteMessage get
   surgical DOM updates — no full re-render, no flicker, scroll stays put).
   #44 free-fn convention. —— */

/** Bridge updateMessage → status tick (sending/sent/delivered/read) on a SENT
 *  row. 'failed' restructures the row (retry circle + caption) — the shell
 *  re-creates via createMessageBubble({status:'failed'}) and replaces. */
/* ★ #1010 (item 10b, Damir 2026-09-28): `opts.animate` — a LIVE status change
 * (clock → sent → delivered → read) fades the new glyph in over 160ms instead of snapping.
 * The shell passes it only outside the load burst; history renders never animate. CSS
 * zeroes it under reduced motion. */
export function setMessageStatus(row, status, strings = getStrings(), opts = {}) {
  if (status === 'failed') {
    console.warn('setMessageStatus: "failed" restructures the row — re-create it via createMessageBubble and replace');
    return;
  }
  const st = row.querySelector(TICK_HOST_SEL);
  if (!st) return; // received rows / no meta — nothing to tick
  const next = createStatusIcon(status);
  if (!next) return;
  next.setAttribute('width', 14);
  next.setAttribute('height', 14);
  next.removeAttribute('aria-hidden');
  next.setAttribute('role', 'img');
  next.setAttribute('aria-label', strings['status-' + status] || status);
  const changed = st.getAttribute('aria-label') !== next.getAttribute('aria-label');
  /* ★ #1035 (#46 auditor B, M1): an UNCHANGED status is a no-op. It used to swap the glyph for an identical
     one and drop the ghost — so in a group, where every member's receipt re-pushes the same `delivered`, the
     second push cut the running crossfade within 160 ms (the walk's "the icon swaps, no fade"). */
  if (!changed) return;
  if (opts && opts.animate) crossfadeTick(st, next);
  else { dropTickGhosts(row); st.replaceWith(next); }
  syncFileTickAria(row, next);
}

/* ★ #1035 (#46 auditor B, M3): a sent FILE's tick lives inside the card's <button>, whose explicit
   aria-label replaces its content — the tick's own role=img label was never announced. The card keeps its
   base label in data-aria-base (typed-bubbles.js) and the tick's state is appended here, so a screen reader
   hears "…, Delivered" like a text bubble. No-op for a text bubble. */
function syncFileTickAria(row, tick) {
  const fb = row.querySelector('.c-fbubble[data-aria-base], .c-mbubble[data-aria-base]');   // ★ A5 #1124: …or an image file's tile
  if (!fb) return;
  /* ★ #1166 r5 NIT-1: the build and this live path name the file by ONE rule — typed-bubbles.js fileNameAria (a SENDING
     file of mine is "Sending IMG.jpg" alone; a delivered / read tick joins at once; a final file takes its tick). The new
     tick is already in place here (the crossfade put it after the ghost; the plain swap replaced the old one). */
  void tick;
  fb.setAttribute('aria-label', fileNameAria(fb));
}

/* ★★ #1028 (walk P.13, "the icon swaps, no fade"): a TRUE crossfade. #1010 only faded the NEW glyph in
   from 0 while the old one vanished in the same frame — at 160 ms that reads as a swap (a ✓ disappears,
   then a ✓✓ fades up). Now the OLD glyph stays in place, overlapped by the new one (a negative inline
   margin of its own width + the meta gap, so the layout never shifts), and fades OUT while the new one
   fades IN. The ghost is aria-hidden and removed on animationend, with a timer belt. Reduced motion: no
   ghost, no animation — a plain swap (CSS alone cannot drop a ghost that is already in the DOM). */
const TICK_FADE_MS = 300;   // ★ B10 (#1084): = --duration-300 (message-bubble.css c-tick-in/out)
/* ★ #1028 (P.22): a tick lives in a text bubble's meta OR a sent file card's stamp — ONE selector, so the
   same setMessageStatus / replay path drives both (a second copy would drift, #251/#288). */
/* ★ A5 #1124 (#1133): …or an image file's media tile (typed-bubbles.js createImageFileBubble) — the same tick. */
const TICK_HOST_SEL = '.c-bubble__meta .c-status-icon:not([data-exit]), .c-fbubble__stamp .c-status-icon:not([data-exit]), .c-mbubble__stamp .c-status-icon:not([data-exit])';
function reducedMotion() {
  try { return !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches); } catch (e) { return false; }
}
function dropTickGhosts(scope) {
  for (const g of scope.querySelectorAll('.c-status-icon[data-exit]')) g.remove();
}
function crossfadeTick(oldEl, newEl, elapsedMs = 0) {
  const meta = oldEl.parentNode;
  if (meta) dropTickGhosts(meta);   // a second change inside the fade: only ONE ghost, ever
  if (reducedMotion()) { oldEl.replaceWith(newEl); return; }
  newEl.dataset.enter = '';   // a STATE attribute, not a --tone class (#877's tone-rule sweep)
  oldEl.dataset.exit = '';
  oldEl.removeAttribute('role');
  oldEl.removeAttribute('aria-label');
  oldEl.setAttribute('aria-hidden', 'true');
  /* ★ #1035 (#46 auditor B, M2): a REPLAY continues the fade where it was — a negative delay starts both
     animations `elapsedMs` in — instead of restarting a ghost at full opacity (a blink on a late rebuild). */
  const e = Math.max(0, Math.min(TICK_FADE_MS, Math.round(elapsedMs)));
  /* ALWAYS written (#1036, r2 n1): a replayed glyph that later becomes a ghost must not keep its old
     negative delay and fade out already part-way done */
  const delay = e > 0 ? -e + 'ms' : '';
  oldEl.style.animationDelay = delay; newEl.style.animationDelay = delay;
  oldEl.after(newEl);
  const drop = () => { if (oldEl.isConnected) oldEl.remove(); };
  oldEl.addEventListener('animationend', drop, { once: true });
  setTimeout(drop, TICK_FADE_MS * 3 - e);
}

/** ★ #1028 (P.13): REPLAY a live tick change on a freshly REBUILT row. renderLogNow rebuilds every row
 *  from the model, so a status push that lands next to any full render (the own message's first paint,
 *  a reaction, a re-flush) lost its fade — the new row simply had the new glyph. The shell records the
 *  change (from, at) on the record and calls this for a row built inside the fade window: a ghost of the
 *  PREVIOUS status goes in before the current glyph and the pair crossfades exactly like the live path. */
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

/** Bridge deleteMessage → remove the row AND repair #63 grouping around it:
 *  the group's head passes its sender label down, the tail passes its avatar
 *  up, and neighbor corner radii re-derive from data-position. */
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
      // heir inherits the group head: sender label (group chats) moves down,
      // keeping its identity hue (--sender-h travels with the element)
      const label = row.querySelector('.c-bubble__sender');
      const heir = next.querySelector('.c-bubble');
      if (label && heir && !heir.querySelector('.c-bubble__sender')) heir.prepend(label);
      // ★ Session J (#756): the avatar rides the FIRST bubble now — it moves DOWN to the heir
      // with the label (firstElementChild: may be the bare avatar OR its #99 button wrap)
      const av = row.querySelector('.c-bubble-row__gutter')?.firstElementChild;
      const nextGutter = next.querySelector('.c-bubble-row__gutter');
      if (av && nextGutter && !nextGutter.childNodes.length && !next.querySelector('.c-voice__who')) nextGutter.append(av);   // ★ S8 (#1240): a voice heir already shows its face
    }
  } else if (pos === 'last') {
    const prev = row.previousElementSibling;
    if (isGroupRow(prev, ['first', 'middle'])) {
      prev.dataset.position = prev.dataset.position === 'middle' ? 'last' : 'single';
      // (the avatar lives on the group's FIRST row since #756 — nothing to move here)
    }
  }
  // middle: [first, middle*, last] stays contiguous — no repair needed
  row.remove();
}

/** Day separator (design: centered pill). Shares the day-bucket ladder with
 *  the chat list (timestamp.js) — today → strings.today. */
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

/* —— ★★ #1208 (S7) — THE VOICE BUBBLE ————————————————————————————————————————————————————————————————
 * Damir's picks: a play / pause button, a WAVEFORM of 40 bars (C# decodes the clip once and pushes the peaks —
 * voiceInfo; flat placeholder bars until then), the time (the duration; the position while playing or paused),
 * the states loading / error, 1× only. There is NO audio in this WebView: the button asks C# (the shell sends
 * ixian:voiceplay:<id>) and every state comes back as a voiceState push. The same bubble serves an inline voice
 * row (addMe / addThem arg 17 = durMs) and a voice FILE row (addFile arg 17 = "1", duration unknown until
 * voiceInfo). The waveform is decoration (aria-hidden); the button carries the name ("Play voice message, 0:12" /
 * "Pause voice message"), the time is plain text. Live updates go through setVoiceBubble — in place, so the button
 * keeps keyboard focus across a playing tick. */
export const VOICE_BARS = 40;          // = VoiceCodec.PeakCount
const VOICE_STATES = new Set(['idle', 'loading', 'playing', 'paused', 'stopped', 'error']);
const voiceBodyState = new WeakMap();   // .c-voice → what it shows (merged by setVoiceBubble)
const VOICE_TAP_GUARD_MS = 400;         // #46 r1 (B m-7): a double tap is ONE play / pause
const VOICE_RETAP_LOADING_MS = 2000;    // #46 r1 (B MAJOR-1): a tap on `loading` is ignored this long, then C# re-evaluates (§7)

/** "{0} … {1}" → the values, in order. ★ #46 r1 NIT: a voice line's punctuation lives IN the translated template
 *  ("Voice message ({0})", "Play voice message, {0}", "{0} / {1}") — never a hardcoded ", " or " (" in code. */
export function fillVoiceSlots(template, ...vals) {
  return String(template).replace(/\{(\d)\}/g, (m, i) => (vals[+i] === undefined ? m : String(vals[+i])));
}
/** The ONE quote rendering of a voice message (#46 r1 B m-8): "Voice message (0:12)" with a known length, else the
 *  label — the bubble's quote of a loaded or an unloaded target and the composer's reply strip all call this. */
export function voiceQuoteText(durMs, strings = getStrings()) {
  const label = strings.voiceMessage || 'Voice message';
  return Number(durMs) > 0 ? fillVoiceSlots(strings.voiceMessageLength || 'Voice message ({0})', formatVoiceDuration(durMs)) : label;
}

/** m:ss of a millisecond count, FLOORED — a running clock (the recording timer, the playing position). */
export function formatVoiceClock(ms) {
  const s = Math.max(0, Math.floor((Number(ms) || 0) / 1000));
  return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0');
}
/** m:ss of a clip's LENGTH — VoiceCodec.formatDuration's rule: the nearest second (half up), at least 0:01 when
 *  there is any audio, 0:00 for none. The bubble, C#'s readable first line and the chats-list excerpt agree. */
export function formatVoiceDuration(ms) {
  const n = Math.max(0, Number(ms) || 0);
  if (n <= 0) return '0:00';
  return formatVoiceClock(Math.max(1000, Math.floor(n / 1000 + 0.5) * 1000));
}

/* 40 heights 0..100 from whatever C# sent (bounded by the shell); any other count is resampled, none = flat */
function voiceBarHeights(peaks) {
  const out = new Array(VOICE_BARS).fill(0);
  if (!Array.isArray(peaks) || !peaks.length) return out;
  for (let i = 0; i < VOICE_BARS; i++) {
    const v = Number(peaks[Math.min(peaks.length - 1, Math.floor(i * peaks.length / VOICE_BARS))]) || 0;
    out[i] = Math.max(0, Math.min(100, v));
  }
  return out;
}

/* ★ photo1b PO-6 (`voiceWaveLite`) — what a LITE wave last wrote: the heights (0 = nothing written: `.c-voice__bar` reads
   `var(--voice-h, 0)`, so an unwritten bar IS a height-0 bar, the flat 2 px dot) and how many leading bars carry data-played.
   WHY the 40 bars stay 40 spans (the "one element instead of 40" question, decided here): the played progress marks bars ONE
   BY ONE (data-played, a colour step each) and the bar heights are the clip's own peaks — one element would have to paint 40
   different heights and a played / unplayed colour split by a gradient or a mask, which is NOT what the 40 round-ended 2 px
   spans paint (the gap rhythm, the rounded tips, the 1.5 px floor on a narrow box, the sent / received inks, the forced-colours
   branch), and the pins of S7 / S7b / S8p / S17 hold the 40 bars (their count, --voice-h, data-played). So the DOM keeps its 40
   bars and the saving is in the WRITES: none for a flat placeholder, only the changed bars on a repaint. */
const voiceWaveMemo = new WeakMap();   // .c-voice__wave → { hs: number[40], played: number }

function buildVoiceBody(voice, strings) {
  const wrap = document.createElement('span');
  wrap.className = 'c-voice';
  const play = document.createElement('button');
  play.type = 'button';
  play.className = 'c-voice__play';
  let lastTap = 0;
  play.addEventListener('click', () => {
    const v = voiceBodyState.get(wrap);
    if (!v || v.gone || typeof v.onPlay !== 'function') return;
    const t = Date.now();
    if (t - lastTap < VOICE_TAP_GUARD_MS) return;   // a double tap = one toggle
    /* loading = C# is fetching / decoding: a quick second tap would toggle a clip that is not playing yet — but a
       loading that LASTS is never a dead button: after VOICE_RETAP_LOADING_MS the tap goes to C#, which re-evaluates */
    if (v.state === 'loading' && t - (v.loadingAt || 0) < VOICE_RETAP_LOADING_MS) return;
    lastTap = t;
    v.onPlay();
  });
  /* ★ S8 (#1240): the wave and the time share a column — the time sits UNDER the wave's start (Telegram), so the row
     keeps room for the face at the trailing end */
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
  time.className = 'c-voice__time u-tabular';
  const foot = document.createElement('span');
  foot.className = 'c-voice__foot';
  foot.append(time);
  main.append(wave, foot);
  wrap.append(play, main);
  paintVoice(wrap, voice, strings);
  return wrap;
}

/* ★★ S8 (#1240, Damir's WhatsApp reference) — THE FACE: a round 40 avatar at the trailing end of the voice bubble (the
   sender's; MY own on a sent one) with a small MIC badge over its bottom-start edge. `who` = { src, name, address } —
   no picture = the initials / gradient disc (createAvatar). Decorative (aria-hidden): the row already names its sender
   (the group label, the 1:1 header). Rebuilt only when the face CHANGES (a playing tick never touches it). Badge tone:
   accent = a received clip not played in this document yet; neutral = played, or mine. */
function paintVoiceWho(wrap, v) {
  let whoEl = wrap.querySelector(':scope > .c-voice__who');
  const who = v.who && typeof v.who === 'object' ? v.who : null;
  if (!who) { if (whoEl) whoEl.remove(); return; }
  const key = [who.src || '', who.name || '', who.address || ''].join('\u0001');
  if (!whoEl || whoEl.dataset.key !== key) {
    const fresh = document.createElement('span');
    fresh.className = 'c-voice__who';
    fresh.setAttribute('aria-hidden', 'true');
    fresh.dataset.key = key;
    const badge = document.createElement('span');
    badge.className = 'c-voice__badge';
    badge.append(icon('microphone', { size: 12 }));
    fresh.append(createAvatar({ src: who.src || null, name: who.name || '', address: who.address || '', size: 40 }), badge);
    if (whoEl) whoEl.replaceWith(fresh); else wrap.append(fresh);
    whoEl = fresh;
  }
  whoEl.dataset.tone = v.dir === 'received' && !v.heard && !v.gone ? 'accent' : 'neutral';   // a clip not on this device has nothing to hear
}

/* ★★ S8 (#1239 S-A) — SENDING: a ring INSIDE the play disc, round the glyph (Telegram's download grammar), in the disc's
   own ink. `sending` = 'file' (a voice FILE upload: determinate, `sendPct` 0..100 from updateFile) | 'inline' (an inline
   voice before its sent tick: an indeterminate arc that turns; reduced motion = a still, full ring) | '' = none. SVG
   circles, no conic-gradient / mask (the WebView baseline); pathLength 100 makes the dash a plain percentage. */
const SVG_NS = 'http://www.w3.org/2000/svg';
function paintVoiceRing(play, sending, pct, still) {
  let ring = play.querySelector(':scope > .c-voice__ring');
  if (!sending) { if (ring) ring.remove(); return; }
  if (!ring) {
    ring = document.createElementNS(SVG_NS, 'svg');
    ring.setAttribute('class', 'c-voice__ring');
    ring.setAttribute('viewBox', '0 0 40 40');
    ring.setAttribute('aria-hidden', 'true');
    ring.setAttribute('focusable', 'false');
    for (const cls of ['c-voice__ring-track', 'c-voice__ring-arc']) {
      const c = document.createElementNS(SVG_NS, 'circle');
      c.setAttribute('class', cls);
      c.setAttribute('cx', '20');
      c.setAttribute('cy', '20');
      c.setAttribute('r', '17');
      c.setAttribute('pathLength', '100');
      ring.append(c);
    }
  }
  ring.dataset.mode = sending;
  /* ★ #46 r1 (S8 picks m-6): `still` = an inline send whose tick is long overdue — the arc stops turning and closes into
     a still, full ring (the reduced-motion look): the send is still pending, nothing claims progress */
  const isStill = sending === 'inline' && !!still;
  if (isStill) ring.dataset.still = ''; else delete ring.dataset.still;
  const arc = ring.lastChild;
  const p = sending === 'file' ? Math.max(0, Math.min(100, Math.round(Number(pct) || 0))) : isStill ? 100 : 25;
  arc.setAttribute('stroke-dasharray', p + ' 100');
  if (ring.parentNode !== play) play.append(ring);
}

function paintVoice(wrap, voice, strings = getStrings()) {
  const v = Object.assign({ durMs: null, peaks: null, state: 'idle', posMs: 0, onPlay: null }, voiceBodyState.get(wrap) || {});
  const was = v.state;
  for (const k of Object.keys(voice || {})) if (voice[k] !== undefined) v[k] = voice[k];   // an absent key keeps what is shown
  if (!VOICE_STATES.has(v.state)) v.state = 'idle';
  if (v.state === 'loading' && was !== 'loading' && !(voice && voice.loadingAt)) v.loadingAt = Date.now();
  voiceBodyState.set(wrap, v);
  /* ★ #46 r1 (B m-9): `gone` = the file is not on this device — a disabled bubble with the caller's words, no tap */
  if (v.gone) wrap.dataset.gone = ''; else delete wrap.dataset.gone;
  wrap.dataset.state = v.state;
  const sending = !v.gone && (v.sending === 'file' || v.sending === 'inline') ? v.sending : '';   // ★ S8 (#1239)
  if (sending) wrap.dataset.sending = sending; else delete wrap.dataset.sending;
  const dur = Number(v.durMs) > 0 ? Number(v.durMs) : 0;
  const live = v.state === 'playing' || v.state === 'paused';
  const pos = live ? Math.max(0, Math.min(dur || Infinity, Number(v.posMs) || 0)) : 0;

  const play = wrap.querySelector('.c-voice__play');
  /* ★ S8 (#1239): while SENDING the disc keeps the play glyph (quieted by CSS) and the ring carries the progress — never
     the loading spinner, so the upload and a play's decode never look alike */
  const spin = v.state === 'loading' && !sending;
  const glyph = v.state === 'playing' ? 'player-pause' : v.state === 'error' ? 'exclamation-mark' : 'player-play';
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
  paintVoiceRing(play, sending, v.sendPct, v.sendStill);
  let label;
  if (v.state === 'playing') label = strings.pauseVoice || 'Pause voice message';
  else if (v.state === 'loading' && !sending) label = strings.voiceLoading || 'Loading voice message';
  else if (v.state === 'error') label = strings.voiceUnavailable || 'This voice message can’t be played';
  else label = dur ? fillVoiceSlots(strings.playVoiceLength || 'Play voice message, {0}', formatVoiceDuration(dur))
    : (strings.playVoice || 'Play voice message');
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
    /* ★ photo1b PO-6 (`voiceWaveLite`): write only what CHANGED since this wave's last paint (see voiceWaveMemo). A flat
       placeholder writes nothing (an unwritten bar already reads --voice-h 0); a played tick writes the bars between the old
       and the new played count; a repaint with the same peaks and position writes nothing. The painted result equals the old
       loop's. Old path (lite false): the loop below, 40 setProperty + 40 data-played writes at every paint. */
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
  time.textContent = v.gone ? String(v.gone) : live ? formatVoiceClock(pos) : (dur ? formatVoiceDuration(dur) : '');
  paintVoiceWho(wrap, v);
}

/** setVoiceBubble(row, patch) — the in-place update (voiceInfo / voiceState). `patch` merges into what the row
 *  shows: { durMs, peaks, state, posMs, onPlay, who, heard, sending, sendPct, sendStill } (★ S8 #1239 / #1240). A row without a voice body is left alone. */
export function setVoiceBubble(row, patch, strings = getStrings()) {
  const wrap = row && row.querySelector ? row.querySelector('.c-voice') : null;
  if (!wrap) return false;
  paintVoice(wrap, patch, strings);
  return true;
}
