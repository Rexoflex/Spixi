/** The cards above the chats list: a new version of the app (createUpdateCard), and a tip, "Did you know?"
 * (createHintCard). Both are made by createGlassCard. A card moves in one time; then `data-held` keeps it, so that
 * it does not do it again when its tab shows again.
 * Which tip and when: pickHint(state, { now, blocked }), from what C# sends (parseHintsState). updateVersionOf finds
 * the version in the notice of C#. The ids of the tips must stand in C# too (S11HintRules.TipIds), which refuses any
 * other. */
import { getStrings } from './strings-runtime.js';
import { icon } from './icons.js';

export const HINT_SETUP_GRACE_MS = 3 * 24 * 60 * 60 * 1000;   // no tip in the first 3 days
export const HINT_GAP_MS = 7 * 24 * 60 * 60 * 1000;           // and one in 7 days at most

/* The tips, in their order. `learn` says what "Learn more" opens: a page of the app, or 'web:<id>', for which C#
 * opens an address of its own (S11HintRules.helpUrlFor). An address never comes from this page. '' = no link. */
export const HINT_TIPS = [
  { id: 'backup', glyph: 'shield-lock', learn: 'backup' },
  { id: 'wallet', glyph: 'wallet', learn: 'wallet' },
  { id: 'apps', glyph: 'apps', learn: 'apps' },
  { id: 'addcontact', glyph: 'qrcode', learn: 'addcontact' },
  { id: 'tip', glyph: 'heart-handshake', learn: '' },
  { id: 'network', glyph: 'topology-star', learn: 'web:network' },
  { id: 'quantum', glyph: 'shield-lock', learn: '' },
  { id: 'nophone', glyph: 'square-asterisk', learn: '' },
];
export const HINT_IDS = HINT_TIPS.map((t) => t.id);

/** The texts of a tip; each written out, so that extract-strings finds it. */
export function hintCopy(id, strings = getStrings()) {
  switch (id) {
    case 'backup': return { title: strings.hintBackupTitle || 'Your backup is your account', text: strings.hintBackupBody || 'Only your backup can restore a lost phone.' };
    /* a contact, because a group cannot be paid */
    case 'wallet': return { title: strings.hintWalletTitle || 'Send IXI like a message', text: strings.hintWalletBody2 || 'Open a chat with a contact and pay from there.' };
    case 'apps': return { title: strings.hintAppsTitle || 'Mini apps in chats', text: strings.hintAppsBody || 'Play or work together inside a chat.' };
    case 'addcontact': return { title: strings.hintAddContactTitle || 'Add people in person', text: strings.hintAddContactBody || 'Scan a QR code when you meet.' };
    /* no "long press": a desktop has a right click */
    case 'tip': return { title: strings.hintTipTitle || 'Say thanks with a tip', text: strings.hintTipBody2 || 'Open a message’s menu and choose Tip.' };
    case 'network': return { title: strings.hintNetworkTitle || 'Decentralized', text: strings.hintNetworkBody || 'Spixi runs on the Ixian network of independent nodes.' };
    case 'quantum': return { title: strings.hintQuantumTitle || 'Post-quantum chat encryption', text: strings.hintQuantumBody || 'Current Spixi apps use post-quantum encryption.' };
    /* no "phone": a desktop is none */
    case 'nophone': return { title: strings.hintNoPhoneTitle || 'No phone number', text: strings.hintNoPhoneBody2 || 'Your account is a key on your device.' };
    default: return null;
  }
}

const finiteMs = (v) => {
  const n = typeof v === 'number' ? v : (typeof v === 'string' && /^\d{1,16}$/.test(v) ? Number(v) : NaN);
  return Number.isFinite(n) && n >= 0 ? n : NaN;
};

/** What C# sends → the state, or null when anything in it is wrong. */
export function parseHintsState(raw) {
  let o = raw;
  if (typeof raw === 'string') {
    if (raw.length > 4096) return null;
    try { o = JSON.parse(raw); } catch (e) { return null; }
  }
  if (!o || typeof o !== 'object' || Array.isArray(o)) return null;
  const firstSeen = finiteMs(o.firstSeen);
  const lastShown = o.lastShown == null || o.lastShown === '' ? 0 : finiteMs(o.lastShown);
  const now = finiteMs(o.now);
  if (Number.isNaN(firstSeen) || Number.isNaN(lastShown) || Number.isNaN(now)) return null;
  const done = Array.isArray(o.done) ? o.done.filter((x) => HINT_IDS.includes(x)) : [];
  return { firstSeen, lastShown, done: [...new Set(done)], off: o.off === true, now };
}

/** The tip that may show now, or null. */
export function pickHint(state, { now, blocked = false } = {}) {
  if (!state || state.off || blocked) return null;
  const t = Number.isFinite(now) ? now : state.now;
  if (!Number.isFinite(t)) return null;
  if (!(state.firstSeen > 0) || t - state.firstSeen < HINT_SETUP_GRACE_MS) return null;   // a start in the future counts as too early
  if (state.lastShown > 0) {
    const since = t - state.lastShown;
    if (since >= 0 && since < HINT_GAP_MS) return null;   // a clock that was set back must not stop the tips for ever
  }
  const done = new Set(state.done || []);
  const tip = HINT_TIPS.find((x) => !done.has(x.id));
  return tip ? tip.id : null;
}

const VERSION_RE = /^[0-9A-Za-z][0-9A-Za-z.+-]{0,31}$/;
/** The version in a notice of C#, found with the given texts (the language of the app, and English); null when it is
 * another notice. Only a text in the form of a version counts. */
export function updateVersionOf(text, templates = []) {
  const t = String(text == null ? '' : text).trim();
  if (!t || t.length > 600) return null;
  for (const tpl of templates) {
    const s = String(tpl == null ? '' : tpl).trim();
    const at = s.indexOf('{0}');
    if (at < 0 || s.indexOf('{0}', at + 3) >= 0) continue;   // exactly one place for the version
    const pre = s.slice(0, at), post = s.slice(at + 3);
    if (t.length <= pre.length + post.length || !t.startsWith(pre) || !t.endsWith(post)) continue;
    const mid = t.slice(pre.length, t.length - post.length);
    if (VERSION_RE.test(mid)) return mid;
  }
  return null;
}

/** The card. `art` is decoration. */
export function createGlassCard({ variant = 'hint', art = null, eyebrow = '', title = '', text = '', linkLabel = '', onLink, onDismiss, strings = getStrings() } = {}) {
  const el = document.createElement('div');
  el.className = 'c-glass-card';
  el.dataset.variant = variant;
  // No live region: an element that is put in is not read out reliably. So it is a group or a note with a name.
  el.setAttribute('role', variant === 'update' ? 'group' : 'note');
  if (title) el.setAttribute('aria-label', title);
  holdEntrance(el);

  if (art) {
    const a = document.createElement('div');
    a.className = 'c-glass-card__art';
    a.setAttribute('aria-hidden', 'true');
    a.append(art);
    el.append(a);
  }
  const body = document.createElement('div');
  body.className = 'c-glass-card__body';
  if (eyebrow) {
    const e = document.createElement('p');
    e.className = 'c-glass-card__eyebrow';
    e.textContent = eyebrow;
    body.append(e);
  }
  const ti = document.createElement('p');
  ti.className = 'c-glass-card__title';
  ti.textContent = title;
  body.append(ti);
  if (text) {
    const tx = document.createElement('p');
    tx.className = 'c-glass-card__text';
    tx.textContent = text;
    body.append(tx);
  }
  if (linkLabel && typeof onLink === 'function') {
    const l = document.createElement('button');
    l.type = 'button';
    l.className = 'c-glass-card__link';
    const lab = document.createElement('span');
    lab.textContent = linkLabel;
    l.append(lab, icon('chevron-right', { size: 16 }));
    l.addEventListener('click', () => { try { onLink(); } catch (e) { /* a throw of the page changes nothing */ } });
    body.append(l);
  }
  el.append(body);
  if (typeof onDismiss === 'function') {
    const x = document.createElement('button');
    x.type = 'button';
    x.className = 'c-glass-card__close';
    x.setAttribute('aria-label', strings.dismiss || 'Dismiss');
    x.append(icon('x', { size: 20 }));
    x.addEventListener('click', () => {
      try { x.blur(); } catch (e) {}   // the focus leaves before the card goes
      try { onDismiss(); } catch (e) { /* a throw of the page changes nothing */ }
    });
    el.append(x);
  }
  return el;
}

/* `data-held` after the first motion, or after this time when there is none. */
export const GLASS_HOLD_MS = 2500;
function holdEntrance(el) {
  let t = 0;
  const hold = () => {
    clearTimeout(t);
    el.removeEventListener('animationend', onEnd);
    el.setAttribute('data-held', '');
  };
  const onEnd = (e) => { if (e.target === el) hold(); };
  el.addEventListener('animationend', onEnd);
  t = setTimeout(hold, GLASS_HOLD_MS);
}

function artTile(cls, glyph, size) {
  const t = document.createElement('span');
  t.className = cls;
  t.append(icon(glyph, { size }));
  return t;
}

/** The card for a new version. Without onHowTo it has no link. */
export function createUpdateCard({ version = '', onHowTo, onDismiss, strings = getStrings() } = {}) {
  const v = VERSION_RE.test(String(version)) ? String(version) : '';
  const card = createGlassCard({
    variant: 'update',
    art: artTile('c-glass-card__appicon', 'logo', 26),   // the sign of the app
    title: (strings.updateCardTitle || 'Spixi {version} is available').split('{version}').join(v),
    text: strings.updateCardBody || 'Update it where you got Spixi.',
    linkLabel: strings.updateCardLink || 'How to update',
    onLink: onHowTo,
    onDismiss,
    strings,
  });
  card.dataset.version = v;
  return card;
}

/** The card for one tip, null for an unknown id. canLearn(def) says whether the page can open its "Learn more"; no =
 * no link. */
export function createHintCard({ tip, onLearnMore, onDismiss, canLearn = null, strings = getStrings() } = {}) {
  const def = HINT_TIPS.find((t) => t.id === tip);
  const copy = def && hintCopy(def.id, strings);
  if (!copy) return null;
  const learn = !!def.learn && (typeof canLearn !== 'function' || canLearn(def) === true);
  const card = createGlassCard({
    variant: 'hint',
    art: artTile('c-glass-card__tipart', def.glyph, 26),
    eyebrow: strings.hintEyebrow || 'Did you know?',
    title: copy.title,
    text: copy.text,
    linkLabel: learn ? (strings.hintLearnMore || 'Learn more') : '',
    onLink: learn ? () => { if (onLearnMore) onLearnMore(def.learn); } : null,
    onDismiss,
    strings,
  });
  card.dataset.tip = def.id;
  return card;
}
