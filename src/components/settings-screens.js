/** The settings screens Chat appearance, Privacy, Notifications and Security level. This file writes no storage: the
 * host keeps what a callback gives it (src/shells/settings.html), inside try/catch, because a WebView can have
 * localStorage switched off.
 * Chat appearance needs no C#, but for its theme (ixian:appearance). A row of Privacy or Notifications shows only
 * when the host passes its handler and, for some rows, its capability.
 * An async callback gets (payload, ctrl) with a one-shot ctrl. */
import { getStrings } from './strings-runtime.js';
import { icon } from './icons.js';
import { discGrad } from './disc.js';
import { createTopbar } from './topbar.js';
import { settingsOptionSheet, createThemePicker, radioArrows } from './settings-shell.js';   // the sheet with the choices, the theme picker and the keyboard of a radio group
import { onceCtrl } from './once-ctrl.js';
/* This file imports from settings-shell.js, never the other way round: the bundle puts settings-shell.js first. */

/* The drawings of the background, in the order of the tiles; the level below is its strength, and "None" is level 0,
 * so it is not in this list. A stored name that is not here counts as 'dunes' in each place that reads it (the head
 * script and the live reader of chat.html, readChatPrefs in settings.html); the stored text stays. */
export const PATTERN_STYLES = [
  { id: 'dunes', key: 'patternDunes', label: 'Dunes' },
  { id: 'rings', key: 'patternRings', label: 'Contours' },
];
/* The stored strength is a LEVEL, not an alpha: 0 = off, 1 = on. The stylesheet has the alpha for each theme and
 * ground (--chat-pattern-alpha-1 in tokens.css), so a change of the theme needs no script. */
/* The canvases. tokens.css has the ground, the ink and the bubble colour of each, in both themes. */
export const CHAT_GROUNDS = [
  /* 'flat' is the default and the fallback for an unknown stored id. The row shows only when there is more than one
   * canvas: a choice of one looks broken. */
  { id: 'flat', key: 'groundFlat', label: 'Mist' }   ,
  /* a key of its own: older translations of "Gradient" name another look */
  { id: 'gradient', key: 'groundBrandGradient', label: 'Iris' },
  /* `lightOnly: true` on an entry would hide it in dark; none has it today. */
  { id: 'blue', key: 'groundBlueGradient', label: 'Spixi' },
  { id: 'green', key: 'groundGreenGradient', label: 'Meadow' },
  { id: 'aurora', key: 'groundAurora', label: 'Aurora' },
  { id: 'dusk', key: 'groundDusk', label: 'Dusk' },
  { id: 'ocean', key: 'groundOcean', label: 'Ocean' },
];

/** Level → the value for --chat-pattern-opacity.
 * `boost` is for the small tiles of the picker only: at the real alpha a tile looks empty. The preview and the chat
 * always get the real alpha. */
export function patternLevelVar(level, boost) {
  const n = Number(level);
  if (n <= 0) return '0';
  /* --chat-pattern-alpha-2 is a stronger level that no picker offers; a stored 2 counts as 1 (readPatternLevel). */
  const tok = '--chat-pattern-alpha-1';
  /* A boosted tile stops at --chat-pattern-tile-max (tokens.css): on a ground with strong lines alpha × boost would
   * go above 1, and every tile would look the same. */
  return boost && boost !== 1
    ? 'min(var(--chat-pattern-tile-max, 1), calc(var(' + tok + ') * ' + boost + '))'
    : 'var(' + tok + ')';
}

/* How much stronger a tile paints than the chat. One number cannot serve every drawing: what is right for thin lines
 * is too loud for wide folds, so a style can have its own number below. */
export const PATTERN_SWATCH_BOOST = 6;

/* By the id in PATTERN_STYLES; a style that is not here takes PATTERN_SWATCH_BOOST. */
const PATTERN_SWATCH_BOOSTS = {
  rings: 4.5,
  dunes: 3,   // wide folds, not lines
};

function swatchBoost(id) {
  return Object.prototype.hasOwnProperty.call(PATTERN_SWATCH_BOOSTS, id)
    ? PATTERN_SWATCH_BOOSTS[id]
    : PATTERN_SWATCH_BOOST;
}

/** The stored strength → a level. Older versions stored the alpha itself (0, 0.3, 0.5, 0.7); only 0 is in both sets,
 * and it means off in both.
 * `fallback` is for a value that is missing or no number. The head of chat.html runs before this file and has the
 * same rule: change both, or the pattern flashes in another strength. */
export function readPatternLevel(raw, fallback = 1) {
  const n = parseFloat(raw);
  if (!isFinite(n)) return fallback;
  if (n <= 0) return 0;
  /* Everything above 0 is the one level there is. */
  if (n === 1 || n === 2) return 1;          // a level; 2 is the strong one, which is not offered now
  return 1;                                  // an alpha of an older version
}
export const SECURITY_TIERS = [        // a proposal: C# has no command for it
  { id: 'basic', key: 'tierBasic', label: 'Basic',
    descKey: 'tierBasicDesc', desc: 'Convenience first. Lock optional, previews on, receipts on.' },
  { id: 'moderate', key: 'tierModerate', label: 'Moderate',
    descKey: 'tierModerateDesc', desc: 'Balanced. Lock required, auto-lock after 5 minutes, sender-only previews.' },
  { id: 'strict', key: 'tierStrict', label: 'Strict',
    descKey: 'tierStrictDesc', desc: 'Privacy first. Immediate auto-lock, no previews, receipts and typing off.' },
  { id: 'custom', key: 'tierCustom', label: 'Custom',
    descKey: 'tierCustomDesc', desc: 'Your individual Security & privacy settings apply as-is.' },
];

/* The tiles of the background: buttons with role=radio. The label is the accessible name; the visible pill with the
 * same words is hidden for a screen reader.
 * Each face has its OWN data-chat-pattern, because the styles must paint side by side: the attribute sets inherited
 * properties in chat-pattern.css. */

/* `faceAttr`: the dataset name that carries the id. A value that no rule knows would take the look of the page, and
 * all tiles would be the same. */
/* `off`: the tile "None". It paints nothing and has a slash ([data-off]), so that it looks like a choice and not
 * like a broken tile. It gets no faceAttr. */
function styleSwatchGroup({ options, current, ariaLabel, onPick, faceAttr = 'chatPattern' }) {
  const g = document.createElement('div');
  g.className = 'c-settings-swatches c-settings-swatches--style';
  g.setAttribute('role', 'radiogroup');
  g.setAttribute('aria-label', ariaLabel);
  const paint = () => {
    for (const b of g.children) b.setAttribute('aria-checked', String(b.dataset.value === current));
  };
  for (const o of options) {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'c-settings-swatch';
    b.setAttribute('role', 'radio');
    b.dataset.value = o.id;
    b.setAttribute('aria-label', o.label);   // no `title`: the pill shows the name
    const face = document.createElement('span');
    face.className = 'c-chat-canvas c-settings-swatch__canvas';
    face.setAttribute('aria-hidden', 'true');
    if (o.off) b.dataset.off = '';                     // the slash of "None"
    else face.dataset[faceAttr] = o.id;
    /* Every drawing paints at level 1 here, also when the user has none chosen: the tile says which drawing, not how
     * strong. The boost is the one of its style. */
    face.style.setProperty('--chat-pattern-opacity', o.off ? '0' : patternLevelVar(1, swatchBoost(o.id)));
    /* The visible name, a pill at the foot of the tile. Hidden for a screen reader, which reads the label of the
     * button. */
    const cap = document.createElement('span');
    cap.className = 'c-settings-swatch__label';
    cap.setAttribute('aria-hidden', 'true');
    cap.textContent = o.label;
    b.append(face, cap);
    b.addEventListener('click', () => {
      if (o.id === current) return;
      current = o.id;
      paint();
      onPick(o.id);
    });
    g.append(b);
  }
  paint();
  /* The host calls this before it throws the screen away. Nothing runs today; a tile with an animation must stop it
   * here, else it goes on with no page. */
  g.releaseSwatches = () => {};
  return g;
}

/* A row with a switch: it changes at once and goes back on fail. */
function switchRow({ glyph, grad, hue, label, sub, checked, live, failText, onToggle }) {
  const section = document.createElement('div');
  section.className = 'c-settings__section';
  const row = document.createElement('div');
  row.className = 'c-settings__row c-settings__row--static';
  row.dataset.row = 'switch';   // the height of a switch row, 56 px
  if (sub) row.dataset.stack = '';   // a row with a description is higher (settings-shell.css)
  const lab = document.createElement('span');
  lab.className = 'c-settings__row-label' + (sub ? ' c-settings__row-label--stack' : '');
  const disc = document.createElement('span');
  disc.className = 'c-disc';
  disc.dataset.hue = hue;
  disc.dataset.grad = String(grad || discGrad(glyph));   // `grad` sets the colour; without it the glyph decides
  disc.append(icon(glyph, { size: 16 }));
  if (sub) {
    const top = document.createElement('span');
    top.className = 'c-settings__row-top';
    top.append(disc, document.createTextNode(label));
    const s = document.createElement('span');
    s.className = 'c-settings__row-sub';
    s.textContent = sub;
    lab.append(top, s);
  } else {
    lab.append(disc, document.createTextNode(label));
  }
  const toggle = document.createElement('button');
  toggle.type = 'button';
  toggle.className = 'c-settings__switch';
  toggle.setAttribute('role', 'switch');
  toggle.setAttribute('aria-checked', String(!!checked));
  toggle.setAttribute('aria-label', label);
  const knob = document.createElement('span');
  knob.className = 'c-settings__switch-knob';
  toggle.append(knob);
  let inFlight = false;
  toggle.addEventListener('click', () => {
    if (inFlight) return;
    inFlight = true;
    const next = toggle.getAttribute('aria-checked') !== 'true';
    toggle.setAttribute('aria-checked', String(next));       // at once
    const ctrl = onceCtrl(
      () => { inFlight = false; },
      (msg) => {
        toggle.setAttribute('aria-checked', String(!next));  // back
        if (live) live.textContent = msg || failText;
        inFlight = false;
      },
    );
    try {
      onToggle(next, ctrl);
    } catch (ex) {
      ctrl.fail();                                           // a throw of the host counts as a fail
    }
  });
  row.append(lab, toggle);
  section.append(row);
  return section;
}

/* the frame of a settings screen: the bar with Back, the body that scrolls, and a line that only a screen reader gets */
export function screenShell(className, title, onBack) {
  const el = document.createElement('div');
  el.className = className;
  el.append(createTopbar({ variant: 'view', title, onBack }));
  const body = document.createElement('div');
  body.className = 'c-settings__body u-scroll';
  el.append(body);
  const live = document.createElement('p');
  live.className = 'c-settings__live';
  live.setAttribute('aria-live', 'polite');
  el.append(live);
  return { el, body, live };
}

/* The mark of the chosen tile. CSS shows it on [aria-checked="true"]; the role says the same to a screen reader. */
function pickMark() {
  const m = document.createElement('span');
  m.className = 'c-settings-appearance__pick';
  m.setAttribute('aria-hidden', 'true');
  m.append(icon('check', { size: 14 }));
  return m;
}

/** Chat appearance. Each pick shows in the preview at once and goes to the host, which stores it for chat.html. The
 * preview uses the real canvas and bubble tokens of the chat.
 * The cards: the preview with the text size, the bubble colour and the corners · the canvas and the background · the
 * theme (only with `onTheme`) · the chats list (only with its handlers).
 * A new canvas sets the bubble colour back to Auto. The default corner, 18 px, is the value in tokens.css. On a wide
 * desktop window the preview stays in a column on the left. */
export const BUBBLE_COLOURS = [
  { id: 'auto', key: 'bubbleColourAuto', label: 'Auto' },
  { id: 'blue', key: 'colourBlue', label: 'Blue' },
  { id: 'violet', key: 'colourViolet', label: 'Violet' },
  { id: 'teal', key: 'colourTeal', label: 'Teal' },
  { id: 'pink', key: 'colourPink', label: 'Pink' },
  { id: 'orange', key: 'colourOrange', label: 'Orange' },
  { id: 'graphite', key: 'colourGraphite', label: 'Graphite' },
];
export const BUBBLE_CORNERS = { min: 4, max: 22, def: 18 };
export const TEXT_SIZE_PX = { min: 12, max: 24, base: 16 };
/** A text scale inside the limits: for the slider, the two-finger zoom of a chat and a stored value. The head script
 * of chat.html runs before this file and has the same two numbers. */
export function clampTextScale(scale) {
  return Math.min(TEXT_SIZE_PX.max / TEXT_SIZE_PX.base, Math.max(TEXT_SIZE_PX.min / TEXT_SIZE_PX.base, scale));
}
/* "Auto" means no data-chat-sent: each canvas has its own bubble colour in tokens.css. */

export function createChatAppearance({
  patternOpacity = 1,             // a level (0 or 1), not an alpha
  patternStyle = 'dunes',        // an id of PATTERN_STYLES
  chatGround = 'flat',           // an id of CHAT_GROUNDS
  textScale = 1,
  sentColour = 'auto',           // an id of BUBBLE_COLOURS
  corners = BUBBLE_CORNERS.def,  // 4 to 22 px
  theme,                         // 0 System · 1 Light · 2 Dark; used only with onTheme
  isDesktop = typeof document === 'object' && document.documentElement.hasAttribute('data-desktop'),
  host,                          // not used; callers still pass it
  onBack,
  onPattern,                     // (level)
  onPatternStyle,                // (id)
  onChatGround,                  // (id)
  onTextScale,                   // (scale), when the slider is let go
  onSentColour,                  // (id); 'auto' clears the stored key
  onCorners,                     // (px), when the slider is let go
  onTheme,                       // (value, ctrl) → ixian:appearance:<value>; no handler, no card
  previewLines = '1',            // lines of the message under a name in the chats list: '1' | '2'
  onPreviewLines,                // no handler, no row
  listDensity = 'comfortable',   // 'comfortable' | 'compact' | 'dense', desktop only
  onListDensity,                 // no handler, or no desktop, no control
  strings = getStrings(),
} = {}) {
  const { el, body } = screenShell('c-settings-appearance', strings.chatAppearance || 'Chat appearance', onBack);
  body.classList.add('c-settings-appearance__body');
  const card = (cls) => { const c = document.createElement('section'); c.className = 'c-settings__section c-settings-appearance__card ' + cls; return c; };
  const label = (text, id) => { const h = document.createElement('h3'); h.className = 'c-settings__label'; h.textContent = text; if (id) h.id = id; return h; };

  /* ── state ── */
  const styleOpts = PATTERN_STYLES.filter((o) => isDesktop || !o.desktopOnly);
  let styleCurrent = styleOpts.some((o) => o.id === patternStyle) ? patternStyle : 'dunes';
  let levelCurrent = Number(patternOpacity) > 0 ? 1 : 0;
  const groundsHere = CHAT_GROUNDS.filter((o) => !o.lightOnly || document.documentElement.getAttribute('data-theme') !== 'dark');
  let groundCurrent = groundsHere.some((o) => o.id === chatGround) ? chatGround : 'flat';
  let groundStored = chatGround;   // a stored id that is not offered shows as 'flat'; a tap on 'flat' must still write it
  let colourCurrent = BUBBLE_COLOURS.some((o) => o.id === sentColour) ? sentColour : 'auto';
  const clampInt = (v, lo, hi, d) => { const n = Math.round(Number(v)); return Number.isFinite(n) ? Math.min(hi, Math.max(lo, n)) : d; };
  let cornersCurrent = clampInt(corners, BUBBLE_CORNERS.min, BUBBLE_CORNERS.max, BUBBLE_CORNERS.def);
  let sizePx = clampInt(Number(textScale) * TEXT_SIZE_PX.base, TEXT_SIZE_PX.min, TEXT_SIZE_PX.max, TEXT_SIZE_PX.base);
  /* the pick, else nothing: the canvas has its own colour */
  const tileSent = () => (colourCurrent !== 'auto' ? colourCurrent : '');
  const setSent = (node, v) => { if (v) node.setAttribute('data-chat-sent', v); else node.removeAttribute('data-chat-sent'); };

  /* ── the preview and the text size ── */
  const c1 = card('c-settings-appearance__card--preview');
  const preview = document.createElement('div');
  preview.className = 'c-chat-canvas c-settings-appearance__preview';
  preview.setAttribute('aria-hidden', 'true');
  const chip = document.createElement('span');
  chip.className = 'c-settings-appearance__chip';
  chip.textContent = (strings.today || 'Today');
  const bubbleIn = document.createElement('div');
  bubbleIn.className = 'c-settings-appearance__bubble';
  bubbleIn.dataset.side = 'received';
  const who = document.createElement('span');
  who.className = 'c-settings-appearance__who';
  who.textContent = (strings.previewSender || 'Ana Kovač');
  const inText = document.createElement('span');
  inText.textContent = (strings.previewIncoming || 'Pattern, gradient, text size…');
  const inMeta = document.createElement('span');
  inMeta.className = 'c-settings-appearance__meta';
  inMeta.textContent = '13:27';
  bubbleIn.append(who, inText, inMeta);
  const bubbleOut = document.createElement('div');
  bubbleOut.className = 'c-settings-appearance__bubble';
  bubbleOut.dataset.side = 'sent';
  const outText = document.createElement('span');
  outText.textContent = (strings.previewOutgoing || '…exactly how your chats will look.');
  const outMeta = document.createElement('span');
  outMeta.className = 'c-settings-appearance__meta';
  outMeta.append('13:42', icon('checks', { size: 14 }));
  bubbleOut.append(outText, outMeta);
  /* two more messages for the tall preview of a wide desktop window (settings-screens.css) */
  const mkBubble = (side, text, time, ticks) => {
    const b = document.createElement('div');
    b.className = 'c-settings-appearance__bubble c-settings-appearance__bubble--more';
    b.dataset.side = side;
    const t = document.createElement('span');
    t.textContent = text;
    const m = document.createElement('span');
    m.className = 'c-settings-appearance__meta';
    m.append(time);
    if (ticks) m.append(icon('checks', { size: 14 }));
    b.append(t, m);
    return b;
  };
  const moreOut = mkBubble('sent', (strings.previewOutgoing2 || 'Trying a new look.'), '13:31', true);
  const moreIn = mkBubble('received', (strings.previewIncoming2 || 'Looks great!'), '13:35', false);
  preview.append(chip, bubbleIn, moreOut, moreIn, bubbleOut);
  /* one message stands at the top of the preview, one at its foot: with a large text on a narrow screen it grows before they meet.
     The two columns of a wide window have their own rule (settings-screens.css) */
  const makeRoom = () => {
    const foot = preview.clientHeight - bubbleOut.offsetTop;                       // the last message and the space under it
    preview.style.minHeight = body.dataset.cols === undefined ? (bubbleIn.offsetTop + bubbleIn.offsetHeight + 8 + foot) + 'px' : '';
  };
  const roomRo = typeof ResizeObserver === 'function' ? new ResizeObserver(makeRoom) : null;
  if (roomRo) { roomRo.observe(bubbleIn); roomRo.observe(bubbleOut); }

  const sizeRow = document.createElement('div');
  sizeRow.className = 'c-settings-appearance__slider c-settings-appearance__size';
  const sizeId = 'c-settings-size-label';
  const sizeSmall = document.createElement('span');
  sizeSmall.className = 'c-settings-appearance__a c-settings-appearance__a--s';
  sizeSmall.setAttribute('aria-hidden', 'true');
  sizeSmall.textContent = 'A';
  const sizeRange = document.createElement('input');
  sizeRange.type = 'range';
  sizeRange.className = 'c-settings-appearance__range';
  sizeRange.min = String(TEXT_SIZE_PX.min); sizeRange.max = String(TEXT_SIZE_PX.max); sizeRange.step = '1';
  sizeRange.value = String(sizePx);
  sizeRange.setAttribute('aria-labelledby', sizeId);
  const sizeLarge = document.createElement('span');
  sizeLarge.className = 'c-settings-appearance__a c-settings-appearance__a--l';
  sizeLarge.setAttribute('aria-hidden', 'true');
  sizeLarge.textContent = 'A';
  const sizeVal = document.createElement('output');
  sizeVal.className = 'c-settings-appearance__val';
  sizeRow.append(sizeSmall, sizeRange, sizeLarge, sizeVal);
  c1.append(label((strings.textSize || 'Message text size'), sizeId), preview, sizeRow);

  /* ── the canvas: a row of small chats ── */
  let groundSec = null;
  let dots = null;
  if (groundsHere.length > 1) {
    groundSec = card('c-settings-appearance__groundsec');
    const labId = 'c-settings-ground-label';
    const row = document.createElement('div');
    row.className = 'c-settings-appearance__ground';
    dots = document.createElement('div');
    dots.className = 'c-settings-appearance__dots';
    dots.setAttribute('role', 'radiogroup');
    dots.setAttribute('aria-labelledby', labId);
    radioArrows(dots);   // arrows move and select, Home and End, mirrored in RTL
    for (const o of groundsHere) {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'c-settings-appearance__dot';
      b.dataset.value = o.id;
      b.setAttribute('role', 'radio');
      const name = (strings[o.key] || o.label);
      b.setAttribute('aria-label', name);
      const face = document.createElement('span');
      face.className = 'c-chat-canvas c-settings-appearance__dot-face';
      face.setAttribute('aria-hidden', 'true');
      face.setAttribute('data-chat-ground', o.id);
      const r = document.createElement('i'); r.className = 'c-settings-appearance__mini c-settings-appearance__mini--r';
      const sb = document.createElement('i'); sb.className = 'c-settings-appearance__mini c-settings-appearance__mini--s';
      const r2 = document.createElement('i'); r2.className = 'c-settings-appearance__mini c-settings-appearance__mini--r2';
      const ok = document.createElement('span'); ok.className = 'c-settings-appearance__ok'; ok.append(icon('check', { size: 14 }));
      const cap = document.createElement('span');
      cap.className = 'c-settings-appearance__dot-name';   // the name stands inside the tile, at its foot
      cap.setAttribute('aria-hidden', 'true');
      cap.textContent = name;
      face.append(r, sb, r2, ok, cap);
      b.append(face);
      b.addEventListener('click', () => {
        if (groundCurrent === o.id && groundStored === o.id) return;
        groundCurrent = o.id;
        groundStored = o.id;
        if (onChatGround) onChatGround(o.id);
        /* a canvas shows its own bubble colour, so the pick goes back to Auto */
        if (colourCurrent !== 'auto') { colourCurrent = 'auto'; if (onSentColour) onSentColour('auto'); }
        paint();
      });
      dots.append(b);
    }
    row.append(dots);
    groundSec.append(label((strings.chatGround || 'Canvas'), labId), row);
  }

  /* ── the background · the bubble colour and the corners ── */
  const bgOpts = [
    { id: 'none', label: (strings.patternNone || 'None'), off: true },
    ...styleOpts.map((o) => ({ id: o.id, label: (strings[o.key] || o.label) })),
  ];
  const bgValue = () => (levelCurrent > 0 ? styleCurrent : 'none');
  const styleGroup = styleSwatchGroup({
    options: bgOpts,
    current: bgValue(),
    ariaLabel: (strings.patternStyle || 'Background'),
    onPick: (id) => {
      if (id === 'none') {   // "None" changes the strength only; the drawing stays stored
        levelCurrent = 0;
        if (onPattern) onPattern(0);
        paint();
        return;
      }
      styleCurrent = id;
      if (levelCurrent === 0) { levelCurrent = 1; if (onPattern) onPattern(1); }
      if (onPatternStyle) onPatternStyle(id);
      paint();
    },
  });
  const colours = document.createElement('div');
  colours.className = 'c-settings-appearance__colours';
  colours.setAttribute('role', 'radiogroup');
  const colLab = 'c-settings-colour-label';
  colours.setAttribute('aria-labelledby', colLab);
  for (const o of BUBBLE_COLOURS) {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'c-settings-appearance__colour';
    b.dataset.value = o.id;
    b.setAttribute('role', 'radio');
    b.setAttribute('aria-label', (strings[o.key] || o.label));
    const face = document.createElement('span');
    face.className = 'c-settings-appearance__colour-face';
    face.setAttribute('aria-hidden', 'true');
    if (o.id === 'auto') { face.dataset.auto = ''; face.textContent = 'A'; }
    b.append(face);
    b.addEventListener('click', () => {
      if (colourCurrent === o.id) return;
      colourCurrent = o.id;
      if (onSentColour) onSentColour(o.id);
      paint();
    });
    colours.append(b);
  }
  radioArrows(colours);
  const cornersRow = document.createElement('div');
  cornersRow.className = 'c-settings-appearance__slider c-settings-appearance__corners';
  const cornersId = 'c-settings-corners-label';
  const cnS = document.createElement('span'); cnS.className = 'c-settings-appearance__cn c-settings-appearance__cn--s'; cnS.setAttribute('aria-hidden', 'true');
  const cornersRange = document.createElement('input');
  cornersRange.type = 'range';
  cornersRange.className = 'c-settings-appearance__range';
  cornersRange.min = String(BUBBLE_CORNERS.min); cornersRange.max = String(BUBBLE_CORNERS.max); cornersRange.step = '1';
  cornersRange.value = String(cornersCurrent);
  cornersRange.setAttribute('aria-labelledby', cornersId);
  const cnL = document.createElement('span'); cnL.className = 'c-settings-appearance__cn c-settings-appearance__cn--l'; cnL.setAttribute('aria-hidden', 'true');
  const cornersVal = document.createElement('output');
  cornersVal.className = 'c-settings-appearance__val';
  cornersRow.append(cnS, cornersRange, cnL, cornersVal);
  /* the bubble controls stand under the preview, the background in the card of the canvas */
  c1.append(label((strings.bubbleColour || 'Bubble colour'), colLab), colours,
    label((strings.bubbleCorners || 'Bubble corners'), cornersId), cornersRow);
  const c2 = groundSec || card('');
  c2.append(label((strings.patternStyle || 'Background')), styleGroup);

  /* ── the theme ── */
  let c4 = null;
  let themePick = null;
  if (onTheme) {
    c4 = card('c-settings-appearance__card--theme');
    const tId = 'c-settings-theme-label';
    /* The same picker as in Account → Theme (createThemePicker), and the same commit in the host. */
    themePick = createThemePicker({
      current: theme, strings, labelledBy: tId,
      commit: (v, ctrl) => { onTheme(v, ctrl); if (onTheme.length < 2) ctrl.done(); },   // a host that takes no ctrl counts as done at once
    });
    c4.append(label((strings.theme || 'Theme'), tId), themePick);
  }

  /* ── the chats list ── */
  let c5 = null;
  let lineBtns = [];
  let linesCurrent = previewLines === '2' ? '2' : '1';
  /* How dense the chats list is, desktop only: three small lists as radio buttons. It stands first: Dense shows one
   * line and hides the row "Message preview" below it, so nothing above the pointer moves. The stored number of
   * lines stays. */
  const DENSITIES = [['comfortable', strings.listDensityComfortable || 'Comfortable', 3], ['compact', strings.listDensityCompact || 'Compact', 4], ['dense', strings.listDensityDense || 'Dense', 5]];
  let densityCurrent = DENSITIES.some((o) => o[0] === listDensity) ? listDensity : 'comfortable';
  let densityBtns = [];
  let linesWrap = null;
  const densityOn = !!onListDensity && isDesktop;
  if (onPreviewLines || densityOn) {
    c5 = card('c-settings-appearance__card--list c-settings-appearance__previewsec');
    if (densityOn) {
      const dId = 'c-settings-density-label';
      const g = document.createElement('div');
      g.className = 'c-settings-appearance__lines c-settings-appearance__density';
      g.setAttribute('role', 'radiogroup');
      g.setAttribute('aria-labelledby', dId);
      densityBtns = DENSITIES.map(([v, name, rows]) => {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'c-settings-appearance__line';
        b.dataset.value = v;
        b.setAttribute('role', 'radio');
        const list = document.createElement('span');
        list.className = 'c-settings-appearance__minilist';
        list.dataset.density = v;
        list.setAttribute('aria-hidden', 'true');
        for (let n = 0; n < rows; n++) {
          const it = document.createElement('span'); it.className = 'c-settings-appearance__minirow';
          const av = document.createElement('i'); av.className = 'c-settings-appearance__miniav';
          const tx = document.createElement('span'); tx.className = 'c-settings-appearance__minitx';
          const t0 = document.createElement('i'); t0.className = 'c-settings-appearance__minit'; tx.append(t0);
          const l = document.createElement('i'); l.className = 'c-settings-appearance__minil'; tx.append(l);
          it.append(av, tx); list.append(it);
        }
        const t = document.createElement('span');
        t.className = 'c-settings-appearance__line-name';
        t.textContent = name;
        b.append(list, t, pickMark());
        b.addEventListener('click', () => {
          if (densityCurrent === v) return;
          densityCurrent = v;
          paint();
          onListDensity(v);
        });
        g.append(b);
        return b;
      });
      radioArrows(g);
      c5.append(label((strings.listDensity || 'List density'), dId), g);
    }
    if (onPreviewLines) {
      const lId = 'c-settings-lines-label';
      const g = document.createElement('div');
      g.className = 'c-settings-appearance__lines c-settings-appearance__preview-lines';
      g.setAttribute('role', 'radiogroup');
      g.setAttribute('aria-labelledby', lId);
      lineBtns = [['1', strings.previewLinesOne || '1 line'], ['2', strings.previewLinesTwo || '2 lines']].map(([v, name]) => {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'c-settings-appearance__line';
        b.dataset.value = v;
        b.setAttribute('role', 'radio');
        const list = document.createElement('span');
        list.className = 'c-settings-appearance__minilist';
        list.setAttribute('aria-hidden', 'true');
        for (let n = 0; n < 2; n++) {
          const it = document.createElement('span'); it.className = 'c-settings-appearance__minirow';
          const av = document.createElement('i'); av.className = 'c-settings-appearance__miniav';
          const tx = document.createElement('span'); tx.className = 'c-settings-appearance__minitx';
          const t0 = document.createElement('i'); t0.className = 'c-settings-appearance__minit'; tx.append(t0);
          for (let m = 0; m < Number(v); m++) { const l = document.createElement('i'); l.className = 'c-settings-appearance__minil'; tx.append(l); }
          it.append(av, tx); list.append(it);
        }
        const t = document.createElement('span');
        t.className = 'c-settings-appearance__line-name';
        t.textContent = name;
        b.append(list, t, pickMark());
        b.addEventListener('click', () => {
          if (linesCurrent === v) return;
          linesCurrent = v;
          paint();
          onPreviewLines(v);
        });
        g.append(b);
        return b;
      });
      radioArrows(g);
      if (densityOn) {   // the wrapper exists only beside the density control, which can hide it
        linesWrap = document.createElement('div');
        linesWrap.className = 'c-settings-appearance__lines-wrap';
        linesWrap.append(label((strings.chatPreviewLines || 'Message preview'), lId), g);
        c5.append(linesWrap);
      } else {
        c5.append(label((strings.chatPreviewLines || 'Message preview'), lId), g);
      }
    }
  }

  /* ── paint: every look from the chosen values ── */
  function paint() {
    preview.setAttribute('data-chat-ground', groundCurrent);
    preview.dataset.chatPattern = styleCurrent;
    preview.style.setProperty('--chat-pattern-opacity', patternLevelVar(levelCurrent));
    preview.style.setProperty('--chat-text-scale', String(sizePx / TEXT_SIZE_PX.base));
    preview.style.setProperty('--bubble-radius', cornersCurrent + 'px');
    for (const n of ['--bubble-radius-group', '--bubble-radius-origin']) preview.style.setProperty(n, Math.max(2, Math.round(cornersCurrent * 0.22)) + 'px');   // the small corners of a group and of the tail: 18 px gives 4, as in the chat
    setSent(preview, colourCurrent !== 'auto' ? colourCurrent : '');
    sizeVal.textContent = String(sizePx);
    sizeRange.setAttribute('aria-valuetext', sizePx + ' px');
    sizeRange.style.setProperty('--p', ((sizePx - TEXT_SIZE_PX.min) / (TEXT_SIZE_PX.max - TEXT_SIZE_PX.min) * 100) + '%');
    cornersVal.textContent = String(cornersCurrent);
    cornersRange.setAttribute('aria-valuetext', cornersCurrent + ' px');
    cornersRange.style.setProperty('--p', ((cornersCurrent - BUBBLE_CORNERS.min) / (BUBBLE_CORNERS.max - BUBBLE_CORNERS.min) * 100) + '%');
    if (dots) {
      for (const b of dots.children) {
        const on = b.dataset.value === groundCurrent;
        b.setAttribute('aria-checked', String(on));
        b.tabIndex = on ? 0 : -1;
        const f = b.querySelector('.c-settings-appearance__dot-face');
        f.dataset.chatPattern = styleCurrent;
        f.style.setProperty('--chat-pattern-opacity', patternLevelVar(levelCurrent));   // a small chat: the real alpha, no boost
        setSent(f, '');   // a canvas tile shows its own bubble colour
      }
    }
    /* the background tiles sit on the picked canvas */
    styleGroup.setAttribute('data-chat-ground', groundCurrent);
    setSent(styleGroup, tileSent());
    for (const b of styleGroup.children) b.setAttribute('aria-checked', String(b.dataset.value === bgValue()));
    /* the colour discs: each its own colour; Auto = the canvas's own */
    colours.setAttribute('data-chat-ground', groundCurrent);
    for (const b of colours.children) {
      const on = b.dataset.value === colourCurrent;
      b.setAttribute('aria-checked', String(on));
      b.tabIndex = on ? 0 : -1;
      /* Auto takes the colour of the canvas through data-chat-ground of the group */
      setSent(b.firstElementChild, b.dataset.value === 'auto' ? '' : b.dataset.value);
    }
    for (const b of lineBtns) {
      const on = b.dataset.value === linesCurrent;
      b.setAttribute('aria-checked', String(on));
      b.tabIndex = on ? 0 : -1;
    }
    for (const b of densityBtns) {
      const on = b.dataset.value === densityCurrent;
      b.setAttribute('aria-checked', String(on));
      b.tabIndex = on ? 0 : -1;
    }
    if (linesWrap) linesWrap.hidden = densityOn && densityCurrent === 'dense';   // Dense has one line
  }

  sizeRange.addEventListener('input', () => { sizePx = clampInt(sizeRange.value, TEXT_SIZE_PX.min, TEXT_SIZE_PX.max, sizePx); paint(); });
  sizeRange.addEventListener('change', () => { if (onTextScale) onTextScale(Math.round((sizePx / TEXT_SIZE_PX.base) * 10000) / 10000); });
  cornersRange.addEventListener('input', () => { cornersCurrent = clampInt(cornersRange.value, BUBBLE_CORNERS.min, BUBBLE_CORNERS.max, cornersCurrent); paint(); });
  cornersRange.addEventListener('change', () => { if (onCorners) onCorners(cornersCurrent); });

  /* ── the columns: on a wide desktop window the preview stays on the left ── */
  const left = document.createElement('div');
  left.className = 'c-settings-appearance__col c-settings-appearance__col--a';
  left.append(c1);
  const right = document.createElement('div');
  right.className = 'c-settings-appearance__col c-settings-appearance__col--b';
  for (const c of [c2, c4, c5]) if (c) right.append(c);
  body.append(left, right);
  let ro = null;
  if (isDesktop && typeof ResizeObserver === 'function') {
    ro = new ResizeObserver((ents) => {
      const w = ents[0] && ents[0].contentRect ? ents[0].contentRect.width : 0;
      body.toggleAttribute('data-cols', w >= 720);
    });
    ro.observe(body);
  }
  paint();
  /* bring the chosen canvas into view, once there is a layout */
  if (dots && typeof requestAnimationFrame === 'function') {
    requestAnimationFrame(() => {
      const on = dots.querySelector('[aria-checked="true"]');
      if (!on || !dots.clientWidth) return;
      const l = on.offsetLeft - dots.offsetLeft, r = l + on.offsetWidth;
      if (l < dots.scrollLeft || r > dots.scrollLeft + dots.clientWidth) dots.scrollLeft = Math.max(0, l - 18);
    });
  }

  /* The host calls this before it throws the screen away: the observers stop here. */
  el.release = () => {
    if (styleGroup.releaseSwatches) styleGroup.releaseSwatches();
    if (ro) { ro.disconnect(); ro = null; }
    if (roomRo) roomRo.disconnect();
  };
  return el;
}

/** Privacy. "Load pictures and GIFs" needs no C#: the host writes `spixi.media.autoload`, and the chat page, another
 * WebView on the same storage, reads it when it draws; a chat on screen keeps its pictures.
 * Every other row has its value in C# and shows only when the host passes its handler, which it does when C# says
 * that it knows the command. */
export function createPrivacy({
  readReceipts = true,
  typingIndicators = true,
  mediaAutoload = true,          // spixi.media.autoload
  photoPreviews = true,          // held by C# (SChatPrefs.photoPreviews)
  hideOnline = false,            // held by C# (SPrivacyPrefs.hideOnline)
  capabilities = {},             // { readReceipts, typing, hideOnline }
  onBack,
  onReadReceipts,                // (next, ctrl) → ixian:readReceipts:on|off; the answer of C# resolves it
  onTyping,                      // (next, ctrl) → ixian:typingIndicators:on|off
  onHideOnline,                  // (next, ctrl) → ixian:hideOnline:on|off
  onMediaAutoload,               // (next, ctrl); the host writes localStorage
  onPhotoPreviews,               // (next, ctrl) → ixian:photoPreviews:on|off
  photoAutoDl = 'off',           // held by C# (SAutoDownload): 'off' | 'wifi' | 'always'
  onPhotoAutoDl,                 // (value, ctrl) → ixian:photoAutoDl:<value>:<load pictures 0|1>
  host = document.body,          // where the sheet with the choices mounts
  strings = getStrings(),
} = {}) {
  const { el, body, live } = screenShell('c-settings-privacy', strings.privacy || 'Privacy', onBack);

  if (onMediaAutoload) body.append(switchRow({
    // The row is about a download from the host of the sender. `grad` is set by hand, because the glyph alone would
    // give another colour.
    glyph: 'world-download', grad: discGrad('photo'), hue: 'info',
    label: strings.loadMedia || 'Load pictures and GIFs',
    // the sub says what it costs, which is the reason for this row
    sub: strings.loadMediaSub || 'Loading tells the sender’s host that you opened the chat',
    checked: mediaAutoload, live,
    failText: strings.privacyFailed || 'Couldn’t update. Try again.',
    onToggle: onMediaAutoload,
  }));

  /* "Download photos automatically": a row that opens the sheet with the choices; the sub says the size limit. It is
   * about the photos of a contact, the row above about pictures from the web. setAutoDl changes the row in place
   * when C# answers. */
  if (onPhotoAutoDl) {
    const autoOpts = [
      { value: 'off', label: strings.photoAutoDlOff || 'Off' },
      { value: 'wifi', label: strings.photoAutoDlWifi || 'Wi-Fi only' },
      { value: 'always', label: strings.photoAutoDlAlways || 'Always' },
    ];
    const autoTitle = strings.photoAutoDlTitle || 'Download photos automatically';
    let autoCur = (photoAutoDl === 'wifi' || photoAutoDl === 'always') ? photoAutoDl : 'off';
    const autoLabel = (v) => (autoOpts.find((o) => o.value === v) || autoOpts[0]).label;
    const sec = document.createElement('div');
    sec.className = 'c-settings__section';
    sec.dataset.pref = 'photoAutoDl';
    const row = document.createElement('button');
    row.type = 'button';
    row.className = 'c-settings__row c-settings-privacy__autodl';
    row.dataset.row = 'stacked';
    row.setAttribute('aria-haspopup', 'dialog');
    const lab = document.createElement('span');
    lab.className = 'c-settings__row-label c-settings__row-label--stack';
    const disc = document.createElement('span');
    disc.className = 'c-disc';
    disc.dataset.hue = 'info';
    disc.dataset.grad = String(discGrad('download'));
    disc.append(icon('download', { size: 16 }));
    const top = document.createElement('span');
    top.className = 'c-settings__row-top';
    top.append(disc, document.createTextNode(autoTitle));
    const sub = document.createElement('span');
    sub.className = 'c-settings__row-sub';
    sub.textContent = strings.photoAutoDlHint || 'Photos up to 10 MB.';
    lab.append(top, sub);
    const val = document.createElement('span');
    val.className = 'c-settings__row-value';
    val.textContent = autoLabel(autoCur);
    row.append(lab, val, icon('chevron-right', { size: 18 }));
    const paintAuto = (v) => { autoCur = v; val.textContent = autoLabel(v); };
    row.addEventListener('click', () => settingsOptionSheet({
      title: autoTitle,
      options: autoOpts, current: autoCur, host, strings,
      commit: (v, ctrl) => {
        const wrapped = {
          done: () => { paintAuto(v); ctrl.done(); },
          fail: (msg) => { ctrl.fail(msg); if (live) live.textContent = strings.privacyFailed || 'Couldn’t update. Try again.'; },
        };
        try { onPhotoAutoDl(v, wrapped); } catch (ex) { wrapped.fail(); }
      },
    }));
    sec.setAutoDl = (v) => paintAuto((v === 'wifi' || v === 'always') ? v : 'off');
    sec.append(row);
    body.append(sec);
  }

  // data-pref: the host finds the row by it and changes it in place when C# answers
  if (onPhotoPreviews) {
    const pv = switchRow({
      glyph: 'photo', grad: discGrad('eye'), hue: 'accent',   // `grad` by hand, as above
      label: strings.photoPreviewsTitle || 'Show photo previews in chats',
      sub: strings.photoPreviewsHint || 'Photos you sent or downloaded show as a picture in the chat. Off: every photo stays a file card.',
      checked: photoPreviews, live,
      failText: strings.privacyFailed || 'Couldn’t update. Try again.',
      onToggle: onPhotoPreviews,
    });
    pv.dataset.pref = 'photoPreviews';
    body.append(pv);
  }

  /* Three switches that C# holds. Each sub says both directions, because each works both ways: what the user hides
   * he does not see of others. data-pref: as above. */
  const privacyRow = (pref, opts) => {
    const r = switchRow({ ...opts, live, failText: strings.privacyFailed || 'Couldn’t update. Try again.' });
    r.dataset.pref = pref;
    /* the name of the switch is its label; the rule below it is its description */
    const hint = r.querySelector('.c-settings__row-sub');
    const sw = r.querySelector('[role="switch"]');
    if (hint && sw) {
      hint.id = 'c-privacy-hint-' + pref;
      sw.setAttribute('aria-describedby', hint.id);
    }
    body.append(r);
  };
  if (capabilities.readReceipts && onReadReceipts) privacyRow('readReceipts', {
    glyph: 'checks', hue: 'info',
    label: strings.readReceipts || 'Read receipts',
    sub: strings.readReceiptsHint || 'When off, others don’t see when you read their messages, and you don’t see when they read yours.',
    checked: readReceipts, onToggle: onReadReceipts,
  });
  if (capabilities.typing && onTyping) privacyRow('typingIndicators', {
    glyph: 'dots', hue: 'accent',
    label: strings.typingIndicators || 'Typing indicators',
    sub: strings.typingIndicatorsHint || 'When off, others don’t see when you type, and you don’t see when they type.',
    checked: typingIndicators, onToggle: onTyping,
  });
  if (capabilities.hideOnline && onHideOnline) privacyRow('hideOnline', {
    glyph: 'eye-off', hue: 'info',
    label: strings.hideOnlineTitle || 'Hide my online status',
    sub: strings.hideOnlineHint || 'When on, Spixi asks others’ apps to hide your online status and last seen, and you don’t see theirs. Older apps and the network can still see when you are online.',
    checked: hideOnline, onToggle: onHideOnline,
  });
  return el;
}

/** Notifications: allow · sender name (phones only) · sounds · ringtone · push provider · tips. C# holds every value. */
export function createNotificationsScreen({
  enabled = true,
  previews = false,              // the value before C# has answered; the default of C# is on
  sounds = true,
  callRingtone = true,           // the default of C# too
  isDesktop = typeof document === 'object' && document.documentElement.hasAttribute('data-desktop'),
  pushProvider = true,           // the default of C# too
  platform = '',                 // 'android' | 'ios' | ''
  capabilities = {},             // { globalNotifications, callRingtone, pushProvider }
  onBack,
  onEnabled, onPreviews, onSounds,   // (next, ctrl)
  onCallRingtone,                // (next, ctrl) → ixian:callRingtone:on|off
  onPushProvider,                // (next, ctrl) → ixian:notifPushProvider:on|off
  hintsOn = true,                // held by C# (SHints)
  onHints,                       // (next, ctrl) → ixian:hintsoff:<0|1>; no handler, no card
  strings = getStrings(),
} = {}) {
  const { el, body: screenBody, live } = screenShell('c-settings-notifs', strings.notifications || 'Notifications', onBack);
  const failText = strings.notifFailed || 'Couldn’t update notifications.';
  /* One card for all rows: switchRow gives a section, and sections inside .c-settings__group get the dividers
   * between them. */
  const groupWrap = document.createElement('div');
  groupWrap.className = 'c-settings__groupwrap';
  const body = document.createElement('div');
  body.className = 'c-settings__group';
  groupWrap.append(body);
  screenBody.append(groupWrap);
  if (capabilities.globalNotifications) {
    if (onEnabled) body.append(switchRow({
      glyph: 'bell', hue: 'warning',
      label: strings.notifAll || 'Allow notifications',
      checked: enabled, live, failText, onToggle: onEnabled,
    }));
    /* Phones only: there the notification is all that the user sees; on a desktop the window is usually open.
     * `data-desktop` is set from the user agent before the first paint and does not change with the window size.
     * The sub says that the text of a message never stands in a notification: C# writes a line for the kind of event
     * only. */
    if (onPreviews && !isDesktop) body.append(switchRow({
      glyph: 'eye', hue: 'info',
      label: strings.notifSender || 'Show sender name',
      sub: strings.notifSenderSub || 'Message text is never shown in notifications',
      checked: previews, live, failText, onToggle: onPreviews,
    }));
    if (onSounds) body.append(switchRow({
      glyph: 'volume', hue: 'accent',   // each glyph has one meaning in the settings
      label: strings.notifSounds || 'In-app sounds',
      checked: sounds, live, failText, onToggle: onSounds,
    }));
    /* Off: an incoming call shows its card and makes no sound. */
    if (onCallRingtone && capabilities.callRingtone) body.append(switchRow({
      glyph: 'phone-incoming', hue: 'success',
      label: strings.notifCallRingtone || 'Call ringtone',
      checked: callRingtone, live, failText, onToggle: onCallRingtone,
    }));
    /* The switch for the push service of a third party. "Allow notifications" decides only what is shown; this one
     * decides whether the device talks to OneSignal at all. Off has a price on each phone system, and the note says
     * it: new messages may show only when the app is opened.
     * C# sends the capability only where there is such a service. */
    if (capabilities.pushProvider && onPushProvider) {
      /* a card of its own, with its note right under it: the note is about this switch only */
      const pushWrap = document.createElement('div');
      pushWrap.className = 'c-settings__groupwrap c-settings-notifs__push';
      const pushGroup = document.createElement('div');
      pushGroup.className = 'c-settings__group';
      pushWrap.append(pushGroup);
      screenBody.append(pushWrap);
      pushGroup.append(switchRow({
        glyph: 'cloud-bolt', hue: 'info',   // a cloud: the bell means "Allow notifications" in this screen
        label: strings.notifPushProvider || 'Instant delivery via OneSignal',
        /* No sub: the label says who, and the note below says what happens in each state. */
        checked: pushProvider, live, failText, onToggle: onPushProvider,
      }));
      /* The note says what is true now, for on and for off; the screen is built again at each answer of C#. Off
       * stops every further contact; it does not delete what OneSignal has already. */
      const note = document.createElement('p');
      note.className = 'c-settings__note c-settings-notifs__push-note';
      note.setAttribute('aria-live', 'polite');
      pushWrap.append(note);   // under the card, not inside it
      note.textContent = pushProvider
        ? (strings.notifPushProviderOn || 'On: OneSignal wakes this device the moment a message arrives. OneSignal receives a push token for this device and sees its IP address. It never sees your messages or your contacts.')
        : (strings.notifPushProviderOffIos || 'Off: nothing more is sent to OneSignal and this device is unsubscribed there. New messages appear when you open Spixi. The record OneSignal already holds is not deleted by this switch.');
    }
  }
  if (!body.children.length) groupWrap.remove();   // no empty card
  /* The tips on the Chats screen: a card of its own, with its own capability, so it can show where no row about
   * notifications does. */
  if (onHints) {
    const tipsWrap = document.createElement('div');
    tipsWrap.className = 'c-settings__groupwrap c-settings-notifs__tips';
    const tipsGroup = document.createElement('div');
    tipsGroup.className = 'c-settings__group';
    const hintsSec = switchRow({
      glyph: 'info-circle', hue: 'accent',
      label: strings.hintsSwitch || 'Tips on the Chats screen',
      checked: hintsOn, live, onToggle: onHints,
      failText: strings.privacyFailed || 'Couldn’t update. Try again.',   // the words for a setting, not the words for notifications
    });
    hintsSec.dataset.pref = 'hintsOn';
    tipsGroup.append(hintsSec);
    tipsWrap.append(tipsGroup);
    screenBody.append(tipsWrap);
  }
  return el;
}

/** Security level: three presets and Custom. A pick gives the host the id of the tier (onSecurityTier); what a tier
 * means for the lock, the privacy and the notifications would be decided by C#. No page opens this screen today: C#
 * has no command for it. */
export function createSecurityLevel({
  tier = 'basic',
  capabilities = {},             // { securityTiers }
  onBack,
  onSecurityTier,                // (tierId, ctrl)
  strings = getStrings(),
} = {}) {
  const { el, body, live } = screenShell('c-settings-security', strings.securityLevel || 'Security level', onBack);
  if (!capabilities.securityTiers || !onSecurityTier) return el;

  const note = document.createElement('p');
  note.className = 'c-settings__note';
  note.textContent = strings.securityNote ||
    'A level sets lock, privacy and notification policy together. You can switch anytime.';
  body.append(note);

  const group = document.createElement('div');
  group.className = 'c-settings-security__tiers';
  group.setAttribute('role', 'radiogroup');
  group.setAttribute('aria-label', strings.securityLevel || 'Security level');
  body.append(group);

  let current = tier;
  let inFlight = false;
  const cards = new Map();
  const paint = () => {
    for (const [id, c] of cards) c.setAttribute('aria-checked', String(id === current));
  };
  for (const t of SECURITY_TIERS) {
    const card = document.createElement('button');
    card.type = 'button';
    card.className = 'c-settings-security__tier';
    card.setAttribute('role', 'radio');
    card.dataset.tier = t.id;
    const head = document.createElement('span');
    head.className = 'c-settings-security__tier-head';
    const nm = document.createElement('span');
    nm.className = 'c-settings-security__tier-name';
    nm.textContent = strings[t.key] || t.label;
    const status = document.createElement('span');
    status.className = 'c-settings__opt-status';
    const tick = icon('check', { size: 18 });
    tick.classList.add('c-settings__opt-check');
    status.append(tick);
    head.append(nm, status);
    const desc = document.createElement('span');
    desc.className = 'c-settings-security__tier-desc';
    desc.textContent = strings[t.descKey] || t.desc;
    card.append(head, desc);
    card.addEventListener('click', () => {
      if (inFlight || t.id === current) return;
      inFlight = true;
      card.dataset.loading = '';
      card.setAttribute('aria-busy', 'true');
      const spinner = document.createElement('span');
      spinner.className = 'c-button__spinner';
      spinner.setAttribute('aria-hidden', 'true');
      status.append(spinner);
      const ctrl = onceCtrl(
        () => {
          inFlight = false;
          delete card.dataset.loading;
          card.removeAttribute('aria-busy');
          spinner.remove();
          current = t.id;
          paint();
          live.textContent = (strings.securityLevel || 'Security level') + ': ' + (strings[t.key] || t.label);
        },
        (msg) => {
          inFlight = false;
          delete card.dataset.loading;
          card.removeAttribute('aria-busy');
          spinner.remove();
          live.textContent = msg || strings.securityFailed || 'Couldn’t change the security level.';
        },
      );
      try {
        onSecurityTier(t.id, ctrl);
      } catch (ex) {
        ctrl.fail();                                         // a throw of the host counts as a fail: the ring and the latch go
      }
    });
    cards.set(t.id, card);
    group.append(card);
  }
  paint();
  return el;
}
