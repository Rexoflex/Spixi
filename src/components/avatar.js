/** The round picture of a contact or a group: a photo, or a gradient that the address picks, always the same one. On
 * it: the first letters of a name, the glyph of a person for a contact without a name, the glyph of a group for a
 * group, or the emoji in the name of the group (the flag `groupavatars`). A group never shows letters or a person.
 * createAvatar({ src, name, address, size = 48, online, group, agent }); setAvatarBadge(el, { online, agent })
 * changes the small sign in its corner in place.
 * Also here, because many components need them: how an address is shortened and how it is told from a name. */
import { icon } from './icons.js';
import { createAgentMark } from './agent-mark.js';
import { v1Flag } from './v1-flags.js';

/* Twelve colours and no free hue: two colours close together could not be told apart. The place in this list is
 * data-hue in avatar.css: keep the order. */
/* Each number is the middle of the two colours of its gradient, so the name of a sender in a group
 * (message-bubble.css) has the colour of his picture. */
export const IDENTITY_HUES = [6, 25, 41, 87, 133, 171, 192, 209, 245, 276, 322, 347];

function hashRaw(str) {
  let h = 0;
  for (let i = 0; i < str.length; i++) h = (h * 31 + str.charCodeAt(i)) >>> 0;
  // mixes the bits: without it names that look alike would get the same colour
  h ^= h >>> 16;
  h = Math.imul(h, 0x45d9f3b);
  h = (h ^ (h >>> 16)) >>> 0;
  return h;
}

/** The place 0 to 11 for a text; one source for the picture and the name. */
export function identityIndex(str) {
  return hashRaw(String(str == null ? '' : str)) % IDENTITY_HUES.length;
}

export function hashHue(str) { // the colour for the name of a sender
  return IDENTITY_HUES[identityIndex(str)];
}

/* An address with its middle left out. Every chat surface uses this; the whole address stands only in the contact
 * details and in the wallet. */
export function truncateAddressMiddle(s, head = 6, tail = 6) {
  s = String(s == null ? '' : s);
  return s.length <= head + tail + 1 ? s : s.slice(0, head) + '…' + s.slice(-tail);
}

/* Is the "name" of a member really his address? In a blind group C# hides the address, but the name can still carry
 * it: "x" and the address, or the address itself. The pages test the names of such rows when they come in, and show
 * none. */
/* The shortest text that can be an address. A real one has 48 characters or more (Base58 with a checksum), so 40
 * leaves room and no nickname gets there by chance. This matters, because a text that counts as an address is cut in
 * its middle, and a name must be cut at its end.
 * Not for the field "Add a contact": that one takes more and lets C# decide. */
export const ADDRESS_MIN_CHARS = 40;

/* Does a text look like an address and not like a name? Base58, 40 to 128 characters, with a digit: a long word has
 * none. isPseudoAddressNick below is another rule: it also takes an "x" in front and needs no digit. Only the limit
 * is the same. */
export function isAddressShaped(s) {
  const v = String(s == null ? '' : s);
  return v.length >= ADDRESS_MIN_CHARS && v.length <= 128
    && /^[1-9A-HJ-NP-Za-km-z]+$/.test(v) && /\d/.test(v);
}

/* built one time: it runs for each row of a list */
const PSEUDO_ADDRESS_RE = new RegExp('^x?[1-9A-HJ-NP-Za-km-z]{' + ADDRESS_MIN_CHARS + ',}$');

export function isPseudoAddressNick(name) {
  return PSEUDO_ADDRESS_RE.test(String(name == null ? '' : name));
}

/* what a reader does not see: marks of direction, joiners, fillers, control characters */
const UNSEEN_RE = /[\p{Default_Ignorable_Code_Point}\p{Cc}\p{Cf}\p{Zl}\p{Zp}\u2800]/gu;
/* what is no letter, no number and no plain blank: signs, accents that stand alone, emoji, thin blanks */
const SIGNS_RE = /[^\p{L}\p{N} \u00A0\u3000]/gu;

/** THE rule for the shown name of a contact: the name as it is, or '' when it may not stand as one. No name: nothing to see, the
 *  contact's own address, or a text in the shape of an address (it would show another person's address as this contact's). Unseen
 *  characters, blanks at the ends and signs do not hide the shape; a word beside it does ("Mia" and an address), and a plain blank
 *  inside. A text with signs needs a small and a capital letter too, and digits in two places (letters between them): a mail address
 *  or a name with hyphens that has no digit, or one number, stays a name.
 *  With '' the caller shows the contact's own address, cut in the middle. MemberNameRule.shown is the same rule in C#, with the same limit. */
export function realNick(name, address = '') {
  const n = String(name == null ? '' : name);
  const seen = n.replace(UNSEEN_RE, '').trim(), word = seen.replace(SIGNS_RE, '').trim();
  const shaped = (isAddressShaped(word) || isPseudoAddressNick(word)) && (word === seen || /\d\D+\d/.test(word) && /[a-z]/.test(word) && /[A-Z]/.test(word));
  return !seen || seen === address || shaped ? '' : n;
}

function initials(name) {
  const trimmed = name.trim();
  // the name must start with a letter, of any script; anything else gets the glyph
  if (!/^\p{L}/u.test(trimmed)) return null;
  // a whole character, never half of one
  return trimmed.split(/\s+/).slice(0, 2).map(p => [...p][0].toLocaleUpperCase()).join('');
}

/* The emoji at the edge of a group's name ("Weekend in Bled 🏔️"), whole, or ''. The last one counts before the
 * first. Blanks and the marks of direction at both ends do not count, and neither does punctuation at the end.
 * What counts: a flag, a keycap, or a pictogram with its usual additions, shown as an emoji. Not "™" or "©", and not
 * an emoji with a pile of accents: the name comes from other people. AV_EMOJI_MAX_UNITS limits its length.
 * Intl.Segmenter cuts the text, or a small cutter of our own where there is none. The results are kept,
 * AV_EMOJI_CACHE_MAX of them; of a very long name only the two ends are looked at. */
const AV_EMOJI_CACHE_MAX = 256;
const AV_EMOJI_CACHE = new Map();
let avSegmenter = null;          // the one Intl.Segmenter, or false when there is none
const AV_RI_PAIR = /^[\u{1F1E6}-\u{1F1FF}]{2}$/u;
const AV_KEYCAP = /^[0-9#*]\uFE0F?\u20E3$/u;
const AV_PICTO_ONE = /^\p{Extended_Pictographic}$/u;
const AV_EMOJI_MAX_UNITS = 32;
const AV_EDGE_CTRL = /^[\s\u200B-\u200F\u202A-\u202E\u2060\u2066-\u2069\uFEFF]$/u;
const AV_EDGE_PUNCT = /^\p{P}$/u;
const AV_PRESENTED = /[\u{1F000}-\u{1FFFF}\uFE0F\u200D\u{1F3FB}-\u{1F3FF}]|\p{Emoji_Presentation}/u;
const AV_EXTEND = /^(?:\p{M}|[\u200D\uFE0E\uFE0F\u{1F3FB}-\u{1F3FF}\u{E0020}-\u{E007F}])$/u;
/* The sizes that have a rule in avatar.css; any other size is set on the element. Keep the two lists equal. */
const AV_EMOJI_SIZES = new Set([24, 28, 32, 36, 40, 44, 48, 56, 64, 80, 96]);

function avGetSegmenter() {
  if (avSegmenter === null) {
    try {
      avSegmenter = (typeof Intl !== 'undefined' && typeof Intl.Segmenter === 'function')
        ? new Intl.Segmenter(undefined, { granularity: 'grapheme' }) : false;
    } catch (e) { avSegmenter = false; }
  }
  return avSegmenter;
}

/** Cuts a text where there is no Intl.Segmenter: right for emoji, which is all that is needed. */
function avSplitGraphemes(s) {
  const out = [];
  let cur = '', ri = 0, afterZwj = false, curPicto = false;
  for (const ch of s) {
    const cp = ch.codePointAt(0);
    const isRi = cp >= 0x1F1E6 && cp <= 0x1F1FF;
    const join = cur !== '' && ((afterZwj && curPicto) || AV_EXTEND.test(ch) || (isRi && ri % 2 === 1));
    if (join) cur += ch;
    else { if (cur) out.push(cur); cur = ch; ri = 0; curPicto = AV_PICTO_ONE.test(ch); }
    ri = isRi ? ri + 1 : 0;
    afterZwj = cp === 0x200D;
  }
  if (cur) out.push(cur);
  return out;
}

function avIsEmojiGrapheme(g) {
  if (!g || g.length > AV_EMOJI_MAX_UNITS) return false;
  if (AV_RI_PAIR.test(g) || AV_KEYCAP.test(g)) return true;
  const cps = Array.from(g);
  if (!AV_PICTO_ONE.test(cps[0])) return false;              // the first character must be the pictogram
  for (let i = 1; i < cps.length; i++) {
    const cp = cps[i].codePointAt(0);
    if (cp === 0xFE0F || (cp >= 0x1F3FB && cp <= 0x1F3FF) || (cp >= 0xE0020 && cp <= 0xE007F)) continue;
    if (cp === 0x200D && i + 1 < cps.length && AV_PICTO_ONE.test(cps[i + 1])) { i++; continue; }
    return false;                                            // anything else: no
  }
  return AV_PRESENTED.test(g);
}

/* Blanks and marks off both ends, punctuation off the end. Loops and no pattern: a name can be very long, and this
 * must stay quick. */
function avStripEdges(s) {
  let a = 0, b = s.length;
  while (a < b && AV_EDGE_CTRL.test(s[a])) a++;
  while (b > a && (AV_EDGE_CTRL.test(s[b - 1]) || AV_EDGE_PUNCT.test(s[b - 1]))) b--;
  return a === 0 && b === s.length ? s : s.slice(a, b);
}

function avEdgeGraphemes(s) {
  const head = s.length > 256 ? s.slice(0, 64) : s;
  const tail = s.length > 256 ? s.slice(-64) : s;
  const seg = avGetSegmenter();
  if (seg) {
    const first = seg.segment(head)[Symbol.iterator]().next().value;
    const last = seg.segment(tail).containing(tail.length - 1);
    return [first ? first.segment : '', last ? last.segment : ''];
  }
  const h = avSplitGraphemes(head);
  const t = tail === head ? h : avSplitGraphemes(tail);
  return [h[0] || '', t[t.length - 1] || ''];
}

/** The emoji a GROUP name starts or ends with (LAST wins), whole grapheme; '' when neither edge is one. */
export function groupEmojiOf(name) {
  const s = typeof name === 'string' ? avStripEdges(name) : '';
  if (!s || !/[^\x00-\x7F]/.test(s)) return '';          // every emoji has a character that is not ASCII
  const hit = AV_EMOJI_CACHE.get(s);
  if (hit !== undefined) return hit;
  const [first, last] = avEdgeGraphemes(s);
  const v = avIsEmojiGrapheme(last) ? last : (avIsEmojiGrapheme(first) ? first : '');
  if (AV_EMOJI_CACHE.size >= AV_EMOJI_CACHE_MAX) AV_EMOJI_CACHE.delete(AV_EMOJI_CACHE.keys().next().value);
  AV_EMOJI_CACHE.set(s, v);
  return v;
}

/** The gradient with its letters, glyph or emoji; also in place of a photo that does not load. */
function renderPlaceholder(el, { name, address, size, group }) {
  // Only the number of the colour comes from here, the colours are in avatar.css, for both themes.
  el.dataset.placeholder = '';
  el.dataset.hue = String(identityIndex(address || name));
  // A group always has the glyph of a group, so that it is seen at once.
  const ini = group ? null : initials(realNick(name, address));   // an address has no initials
  // The emoji in its name takes the place of the glyph, with the flag `groupavatars`.
  const emo = (group && name && v1Flag('groupavatars')) ? groupEmojiOf(name) : '';
  if (ini) {
    const t = document.createElement('span');
    t.className = 'c-avatar__initials';
    t.setAttribute('aria-hidden', 'true'); // a screen reader would say "HS Han Solo"
    t.textContent = ini;
    el.append(t);
  } else if (emo) {
    const t = document.createElement('span');
    t.className = 'c-avatar__emoji';
    t.setAttribute('aria-hidden', 'true'); // decoration: the row has the name
    t.textContent = emo;
    // a size without a rule in avatar.css
    if (!AV_EMOJI_SIZES.has(size)) t.style.setProperty('--c-avatar-px', size + 'px');
    el.append(t);
  } else {
    el.append(icon(group ? 'users' : 'user-circle', { size: Math.round(size * 0.55) }));
  }
}

/* The one test for a picture whose address came from another person. Every component asks here, so that none can
 * forget it. A data:image/ is local and always allowed. An http(s) address tells the other server the IP address and
 * the moment of reading: only when the caller allows it. Anything else gives '': no relative path, no '//host/x', no
 * 'javascript:', 'blob:' or 'file:'. The browser's own parser reads the address, so this test and the request cannot
 * differ.
 * createAvatar does not ask here: its photo comes from C#. */
export function safeImageSrc(value, { allowRemote = false } = {}) {
  const v = typeof value === 'string' ? value.trim() : '';
  if (!v) return '';
  if (/^data:image\//i.test(v)) return v;                  // local, no request
  let proto = '';
  try { proto = new URL(v).protocol; } catch (e) { return ''; }   // cannot be read: no
  if (proto !== 'http:' && proto !== 'https:') return '';   // no other kind
  return allowRemote ? v : '';                              // only when the caller allows it
}

/** The one badge in the corner of an avatar: the agent mark, else the presence dot, else none. An agent never wears the dot. */
export function setAvatarBadge(el, { online = false, agent = false } = {}) {
  const has = el.querySelector('.c-agent-mark, .c-avatar__dot');
  const want = agent ? 'c-agent-mark' : (online ? 'c-avatar__dot' : '');
  el.toggleAttribute('data-agent', !!agent);
  if (has && has.classList.contains(want)) return;
  if (has) has.remove();
  if (!want) return;
  const badge = agent ? createAgentMark() : document.createElement('span');
  badge.className = want;
  el.append(badge);
}

/** A face (or an app's sign) with the small circle on its corner that says what happened: an arrow in or out, a clock, a
 *  cross, a telephone, a microphone. One for the transaction list and the bubbles. `mark` = the icon node. */
export function markFace(face, mark, tone = '') {
  const el = document.createElement('span');
  el.className = 'c-marked';
  const dot = document.createElement('span');
  dot.className = 'c-marked__dot';
  if (tone) dot.dataset.tone = tone;
  dot.append(mark);
  el.append(face, dot);
  return el;
}

export function createAvatar({ src = null, name = '', address = '', size = 48, online = false, group = false, agent = false } = {}) {
  const el = document.createElement('span');
  el.className = 'c-avatar';
  el.dataset.size = String(size);
  if (size !== 24 && size !== 40 && size !== 48) {
    // 24, 40 and 48 have a size in avatar.css, any other is set here
    el.style.width = size + 'px';
    el.style.height = size + 'px';
  }

  if (src) {
    const img = document.createElement('img');
    img.className = 'c-avatar__img';
    img.alt = '';
    // A photo that does not load must not show a broken picture: it goes out and the gradient comes. The listener is
    // set BEFORE src, because a picture from the cache can fail at once.
    img.addEventListener('error', () => {
      img.remove();
      renderPlaceholder(el, { name, address, size, group });
    }, { once: true });
    img.src = src;
    el.append(img);
  } else {
    renderPlaceholder(el, { name, address, size, group });
  }

  setAvatarBadge(el, { online, agent });
  return el;
}
