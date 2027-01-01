/** The settings screens Downloads, Developer (log), Contributors, About and How to use.
 * The names of files and senders and the text of the log are not ours: textContent only, never markup, never a
 * selector.
 * An async callback gets (payload, ctrl) with a one-shot ctrl, and a throw of the host counts as its fail. */
import { getStrings } from './strings-runtime.js';
import { icon } from './icons.js';
import { discGrad } from './disc.js';
import { formatTxTimestamp, dayBucketLabel, docLocale, timeOpts } from './timestamp.js';   // a time in seconds becomes a date in the language of the page
import { openLegalDoc } from './launch-shell.js';   // the one source of the legal documents
import { createButton, setLoading, setSuccess } from './button.js';
import { createSearchField } from './search-field.js';
import { settingsConfirm, settingsOptionSheet } from './settings-shell.js';
import { copyText } from './clipboard.js';
import { fillFileName, fileKind } from './typed-bubbles.js';   // a long file name keeps its extension
import { formatFileSize } from './timestamp.js';            // one form of a file size for the whole app
import { unfold, keepInPlace } from './unfold.js';
import { createKindTile } from './file-tile.js';   // the tile for a kind of file, also in chat info
import { createAvatar, safeImageSrc } from './avatar.js';                 // the photos in the sheet "From"
import { illoChatsEmpty, illoAddContact, illoSendIxi, illoAppsEmpty, illoBackup, illoPriv, illoAboutGlass, illoContribHeart } from './illustrations.js';   // the drawings of How to use and of the two headers
import { screenShell } from './settings-screens.js';
import { onceCtrl } from './once-ctrl.js';

/** What the app uses of others. They stand apart from CONTRIBUTORS: a licence is another fact than a person who
 * worked on Spixi. The source and the licence are names and stay the same in every language. They are text and no
 * link: C# has no command that opens one from here.
 * The label comes from a switch and not from `strings[c.key]`: extract-strings reads the source, and a computed key
 * would never reach the translators. A new credit needs its entry and its case here. */
function creditLabel(credit, strings) {
  switch (credit.key) {
    case 'creditSounds': return strings.creditSounds || 'Interface sounds';
    case 'creditIcons': return strings.creditIcons || 'Interface icons';
    case 'creditFlags': return strings.creditFlags || 'Country flags';
    default: return credit.fallback;   // a credit without a case still shows
  }
}

export const ASSET_CREDITS = [
  {
    key: 'creditSounds',
    fallback: 'Interface sounds',
    source: 'UI SFX — uisfx.com',
    licence: 'CC0 1.0',
  },
  /* MIT asks for the copyright notice and the licence text with the software: docs/legal/third-party-notices.md has
   * them, this row names them. */
  {
    key: 'creditIcons',
    fallback: 'Interface icons',
    source: 'Tabler Icons — tabler.io/icons, © Paweł Kuna',
    licence: 'MIT',
  },
  /* The flag font for Windows, where the system font has no flags (flags.js). CC-BY 4.0 asks for this attribution. */
  {
    key: 'creditFlags',
    fallback: 'Country flags',
    /* CC-BY also asks for the link to the licence and a word about changes, where the user gets the work. */
    source: 'Twemoji — © Twitter, Inc. and other contributors; the Mozilla twemoji-colr build, subset to country flags by TalkJS — creativecommons.org/licenses/by/4.0',
    licence: 'CC-BY 4.0 (subset)',
  },
];

// the names of the contributors page
export const CONTRIBUTORS = [
  'Lex Scalp', 'w4r3z4s', '#Zinsi', '¥0_brkz', 'YT', 'Serg',
  'hau Nguyen Dinh', 'Spoony', 'Sam', 'Chris45', 'Ayze LYC', 'Dilaks',
];

const SEARCH_MIN = 8;            // the search shows from this many files
const SENDER_SEARCH_MIN = 8;     // the same in the sheet "From"

/** Downloads. files: [{ name, time, size?, sender?, senderKey? }], time in seconds (an older app sends a text, shown
 * as it is). The list always comes whole: setDownloads(el, files, { sendersKnown }).
 * It comes in two parts: the files, then the same files with their senders. `waiting` holds back "no files" until
 * the first part. `awaitSenders` keeps a free row for the filter "From", so that the second part moves nothing; if
 * it never comes, the row goes after DL_SENDERS_BACKSTOP_MS.
 * A file opens at a tap. Delete and "Show in chat" stand in select mode: the button in the bar, a long press or a
 * right click. */
const DL_LONG_PRESS_MS = 500;
const DL_LEGEND_MAX = 4;          // the kinds with a name of their own in the legend; the rest is "Other"
const DL_SENDERS_BACKSTOP_MS = 12000;   // by then the senders will not come any more
/* the name of a kind in the legend when its files have more than one format; with one format it is that format (PDF,
 * ZIP) */
function dlKindLabel(family, strings) {
  switch (family) {
    case 'image': return strings.photos || 'Photos';
    case 'pdf': return 'PDF';                                      // i18n-lint-ok:proper-noun
    case 'doc': return strings.downloadsKindDocs || 'Documents';
    case 'archive': return strings.downloadsKindArchives || 'Archives';
    case 'audio': return strings.downloadsKindAudio || 'Audio';
    case 'video': return strings.downloadsKindVideo || 'Videos';
    case 'code': return strings.downloadsKindCode || 'Code';
    default: return strings.downloadsKindOther || 'Other';
  }
}
/* a quiet colour for the tile of a photo; the name picks it, so a file keeps its colour */
function dlTone(name) {
  let h = 0;
  for (let i = 0; i < name.length; i++) h = (h * 31 + name.charCodeAt(i)) >>> 0;
  return String(h % 8);
}
/* The formatters and labels of the list, kept between calls: a new one for each row costs too much while the list
 * scrolls. The key holds the language, the hour form and the words that go in, so a change of the language never
 * reads an old label. */
const dlFmt = { key: '', clock: null, size: new Map(), day: new Map() };
function dlFormats(strings) {
  const loc = docLocale() || '';
  const key = [loc, document.documentElement.dataset.hourCycle || '', strings.today, strings.yesterday, strings.unitB, strings.unitKB, strings.unitMB, strings.unitGB].join('|');
  if (dlFmt.key !== key) { dlFmt.key = key; dlFmt.clock = null; dlFmt.size.clear(); dlFmt.day.clear(); }
  return dlFmt;
}
function dlClock(ms, strings) {
  const F = dlFormats(strings);
  if (!F.clock) {
    try { F.clock = new Intl.DateTimeFormat(docLocale(), timeOpts()); }   // the same as toLocaleTimeString, built one time
    catch (e) { F.clock = { format: (d) => d.toLocaleTimeString(docLocale(), timeOpts()) }; }
  }
  return F.clock.format(new Date(ms));
}
function dlSize(bytes, strings) {
  const F = dlFormats(strings);
  const k = dlBytes(bytes);
  let v = F.size.get(k);
  if (v === undefined) { v = formatFileSize(k, strings); F.size.set(k, v); }
  return v;
}
/* The name of a day, made once for a group. The date of today is in the key, because "Today" and "Yesterday" move. */
function dlDayLabel(ep, dayKey, now, strings) {
  const F = dlFormats(strings);
  const n = new Date(now);
  const k = dayKey + '@' + n.getFullYear() + '-' + n.getMonth() + '-' + n.getDate();
  let v = F.day.get(k);
  if (v === undefined) { v = dayBucketLabel(ep * 1000, strings, now, strings.today || 'Today'); F.day.set(k, v); }
  return v;
}
const dlEpoch = (time) => { const s = String(time == null ? '' : time).trim(); return (/^\d{1,12}$/.test(s) && Number(s) > 0) ? Number(s) : 0; };
const dlBytes = (size) => { const b = Number(size); return Number.isFinite(b) && b > 0 ? b : 0; };

export function createSettingsDownloads({
  files = [],
  host,
  onBack,
  onOpenFile,                    // (name) → ixian:open:<name>, no answer
  onDeleteFile,                  // (name, ctrl) → ixian:delete:<name>; C# sends the list again
  onClearAll,                    // (ctrl) → ixian:deleted; the host asks for the list again
  onShowInChat,                  // (name) → ixian:showDownloadInChat:<name>; only for a file with a known sender
  waiting = false,               // the list is on its way: no "no files" before the first setDownloads
  awaitSenders = false,          // the senders come later: keep their row free
  strings = getStrings(),
} = {}) {
  const { el, body, live } = screenShell(
    'c-settings-dl', strings.downloads || 'Downloads', onBack);
  let sendersPending = !!awaitSenders;
  let sendersBackstop = 0;
  let senderKey = '';                  // '' = all
  let kindFilter = 'all';              // 'all' | 'photo' | 'file'
  let current = [];
  let query = '';
  let selecting = false;
  const sel = new Set();               // the names of the picked files; a name stands for one file in this list
  const hostFor = () => host || el.closest('.demo-phone') || undefined;
  const canSelect = !!(onDeleteFile || onShowInChat);

  /* —— Select and Cancel in the bar —— */
  const bar = el.querySelector('.c-topbar');
  const selBtn = document.createElement('button');
  selBtn.type = 'button';
  selBtn.className = 'c-settings-dl__selbtn u-hover';
  selBtn.addEventListener('click', () => setSelecting(!selecting));
  if (bar && canSelect) {
    const acts = document.createElement('div');
    acts.className = 'c-topbar__actions';   // the place for actions in a top bar
    acts.append(selBtn);
    bar.append(acts);
  }

  /* a filter over the names, in the page only */
  const search = createSearchField({
    placeholder: strings.searchDownloads || 'Search files',
    ariaLabel: strings.searchDownloads || 'Search files',
    strings,
    onInput: (v) => { query = v.trim().toLowerCase(); paintList(); },
  });
  const searchWrap = document.createElement('div');
  searchWrap.className = 'c-settings-dl__search';
  searchWrap.append(search);
  body.append(searchWrap);

  /* —— the summary card —— */
  const sum = document.createElement('section');
  sum.className = 'c-settings-dl__sum';
  const sumTop = document.createElement('div');
  sumTop.className = 'c-settings-dl__sum-top';
  const countEl = document.createElement('span');
  countEl.className = 'c-settings-dl__count';
  const totalEl = document.createElement('span');
  totalEl.className = 'c-settings-dl__total';
  sumTop.append(countEl, totalEl);
  const barEl = document.createElement('div');
  barEl.className = 'c-settings-dl__bar';
  barEl.setAttribute('aria-hidden', 'true');   // the legend says the same in words
  const legend = document.createElement('div');
  legend.className = 'c-settings-dl__legend';
  sum.append(sumTop, barEl, legend);
  if (onClearAll) {
    const clear = document.createElement('button');
    clear.type = 'button';
    clear.className = 'c-settings-dl__clear u-hover';   // the one red action of this screen
    clear.textContent = strings.clearDownloads || 'Delete all downloads';
    clear.addEventListener('click', () => settingsConfirm({
      title: strings.clearDownloadsTitle || 'Delete all downloads?',
      bodyText: strings.deleteDownloadsBody || 'Received files are removed from this device. Senders keep theirs.',
      confirmLabel: strings.deleteConfirm || 'Delete',
      host: hostFor(), strings,
      run: (ctrl) => onClearAll(ctrl),     // settingsConfirm takes a throw
    }));
    sum.append(clear);
  }
  body.append(sum);
  let barGrown = false;                  // the bar grows one time, not at each new list
  function paintSummary() {
    const n = current.length;
    countEl.textContent = n === 1 ? (strings.downloadsCountOne || '1 file')
      : (strings.downloadsCount || '{n} files').split('{n}').join(String(n));
    const total = current.reduce((a, f) => a + dlBytes(f.size), 0);
    const tsz = formatFileSize(total);
    totalEl.textContent = tsz ? '· ' + tsz : '';
    /* The name of a kind is its format when it has only one (PDF, ZIP), else the name of the kind. */
    const by = new Map();
    for (const f of current) {
      const { family, label } = fileKind(f.name);
      const k = by.get(family) || { family, bytes: 0, labels: new Set() };
      k.bytes += dlBytes(f.size);
      k.labels.add(label || '');
      by.set(family, k);
    }
    let kinds = [...by.values()].filter((k) => k.bytes > 0).sort((a, b) => (b.family === 'image') - (a.family === 'image') || b.bytes - a.bytes);   // photos first, then by size
    if (kinds.length > DL_LEGEND_MAX) {
      const rest = kinds.slice(DL_LEGEND_MAX - 1);
      kinds = kinds.slice(0, DL_LEGEND_MAX - 1).concat([{ family: 'other', bytes: rest.reduce((a, k) => a + k.bytes, 0), labels: new Set(['', '?']) }]);
    }
    const segs = [];
    const items = [];
    kinds.forEach((k, i) => {
      const seg = document.createElement('i');
      seg.dataset.kind = k.family;
      seg.style.flexGrow = String(k.bytes);
      if (!barGrown) seg.style.animationDelay = (i * 0.12) + 's';
      segs.push(seg);
      const one = k.labels.size === 1 ? [...k.labels][0] : '';
      const lab = (k.family === 'image' || !one) ? dlKindLabel(k.family, strings) : one;
      const it = document.createElement('span');
      it.dataset.kind = k.family;
      it.textContent = lab + ' · ' + formatFileSize(k.bytes);
      items.push(it);
    });
    barEl.replaceChildren(...segs);
    barEl.hidden = segs.length === 0;   // no sizes from an older app: no bar and no legend, the count stays
    legend.replaceChildren(...items);
    legend.hidden = items.length === 0;
    if (segs.length) { if (barGrown) barEl.dataset.grown = ''; barGrown = true; }   // a new list does not play it again
  }

  /* —— the filters: All, Photos, Files, and "From" —— */
  const controls = document.createElement('div');
  controls.className = 'c-settings-dl__controls';
  const kindWrap = document.createElement('div');
  kindWrap.className = 'c-settings-dl__kinds';
  const kindChips = [['all', strings.all || 'All'], ['photo', strings.photos || 'Photos'], ['file', strings.sharedFiles || 'Files']].map(([id, lab]) => {
    const c = document.createElement('button');
    c.type = 'button';
    c.className = 'c-settings-dl__chip';
    c.dataset.kind = id;
    c.textContent = lab;
    c.addEventListener('click', () => { kindFilter = id; paintList(); });
    kindWrap.append(c);
    return [id, c];
  });
  let senders = new Map();             // key → name, from the list
  let avatars = new Map();             // key → data:image; the host has tested it
  const fromChip = document.createElement('button');
  fromChip.type = 'button';
  fromChip.className = 'c-settings-dl__chip c-settings-dl__from-btn';
  fromChip.setAttribute('aria-haspopup', 'dialog');
  const fromLab = document.createElement('span');
  fromLab.className = 'c-settings-dl__from-label';
  fromChip.append(fromLab, icon('chevron-down', { size: 16 }));
  fromChip.addEventListener('click', () => openSenderSheet());
  controls.append(kindWrap, fromChip);
  body.append(controls);
  const fromLabel = () => (strings.downloadsFromChip || 'From: {name}').split('{name}').join(
    senderKey ? (senders.get(senderKey) || '') : (strings.downloadsAllSenders || 'Everyone'));
  function paintFromChip() {
    fromLab.textContent = fromLabel();
    fromChip.title = fromLab.textContent;   // the label can be cut, the title has the whole text
    if (senderKey) fromChip.dataset.active = ''; else delete fromChip.dataset.active;
  }
  /* Each row of the sheet says how many files and when the last one came, from the whole list. A time that is only a
   * text gives no "last". */
  const filesLabel = (n) => (n === 1 ? (strings.downloadsSenderFilesOne || '1 file')
    : (strings.downloadsSenderFiles || '{n} files').split('{n}').join(String(n)));
  function senderStats() {
    const stats = new Map();
    for (const f of current) {
      if (!f.senderKey) continue;
      const st = stats.get(f.senderKey) || { n: 0, newest: 0 };
      st.n++;
      const t = dlEpoch(f.time);
      if (t > st.newest) st.newest = t;
      stats.set(f.senderKey, st);
    }
    return stats;
  }
  function openSenderSheet() {
    const stats = senderStats();
    const everyone = document.createElement('span');
    everyone.className = 'c-settings__opt-glyph';
    everyone.append(icon('users', { size: 20 }));
    const options = [{ value: '', label: strings.downloadsAllSenders || 'Everyone', avatar: everyone, sub: filesLabel(current.length) }]
      .concat([...senders.entries()].sort((a, b) => a[1].localeCompare(b[1])).map(([k, l]) => {
        const st = stats.get(k) || { n: 0, newest: 0 };
        let sub = filesLabel(st.n);
        if (st.newest > 0) {
          sub += ' · ' + (strings.downloadsSenderLast || 'last {when}').split('{when}').join(formatTxTimestamp(st.newest * 1000));
        }
        return { value: k, label: l, sub, avatar: createAvatar({ src: avatars.get(k) || null, name: l, address: k, size: 40 }) };
      }));
    const sheet = settingsOptionSheet({
      title: strings.downloadsFilterSender || 'From',
      options, current: senderKey, host: hostFor(), strings,
      commit: (value, ctrl) => { senderKey = value; paintFromChip(); paintList(); ctrl.done(); },
    });
    const list = sheet && sheet.querySelector('.c-settings__opts');
    if (list && options.length > SENDER_SEARCH_MIN) {
      const f = createSearchField({
        placeholder: strings.downloadsSearchSenders || 'Search people',
        ariaLabel: strings.downloadsSearchSenders || 'Search people',
        strings,
        onInput: (v) => {
          const q = v.trim().toLowerCase();
          for (const o of list.querySelectorAll('.c-settings__opt')) {
            const t = (o.querySelector('.c-settings__opt-label') || {}).textContent || '';
            o.hidden = !!q && !t.toLowerCase().includes(q);
          }
        },
      });
      f.classList.add('c-settings-dl__sender-search');
      list.parentNode.insertBefore(f, list);
    }
  }

  /* —— the list, in days —— */
  const listEl = document.createElement('div');
  listEl.className = 'c-settings-dl__list';
  body.append(listEl);

  /* no files */
  const empty = document.createElement('div');
  empty.className = 'c-settings-dl__empty';
  const emptyDisc = document.createElement('span');
  emptyDisc.className = 'c-disc';
  emptyDisc.dataset.hue = 'info';
  emptyDisc.dataset.grad = String(discGrad('download'));
  emptyDisc.append(icon('download', { size: 16 }));
  const emptyText = document.createElement('p');
  emptyText.className = 'c-settings__note';
  emptyText.textContent = strings.downloadsEmpty || 'Files you receive in chats appear here.';
  empty.append(emptyDisc, emptyText);
  body.append(empty);

  /* a search or a filter that finds nothing */
  const noMatch = document.createElement('p');
  noMatch.className = 'c-settings__note c-settings-dl__nomatch';
  noMatch.textContent = strings.downloadsNoMatch || 'No files match your search.';
  noMatch.hidden = true;
  body.append(noMatch);

  /* —— select mode: the bar that floats at the foot —— */
  const selbar = document.createElement('div');
  selbar.className = 'c-settings-dl__selbar';
  const selN = document.createElement('b');
  selN.className = 'c-settings-dl__selcount';
  const goBtn = document.createElement('button');
  goBtn.type = 'button';
  goBtn.className = 'c-settings-dl__go u-hover';
  goBtn.append(icon('message', { size: 18 }));
  const goLab = document.createElement('span');
  goLab.textContent = strings.showInChat || 'Show in chat';
  goBtn.append(goLab);
  goBtn.addEventListener('click', () => {
    const name = [...sel][0];
    const f = current.find((x) => x.name === name);
    if (sel.size !== 1 || !f || !f.senderKey || !onShowInChat) return;
    setSelecting(false);
    onShowInChat(name);
  });
  const delBtn = document.createElement('button');
  delBtn.type = 'button';
  delBtn.className = 'c-settings-dl__del u-hover';
  delBtn.append(icon('trash', { size: 18 }));
  const delLab = document.createElement('span');
  delLab.textContent = strings.delete || 'Delete';
  delBtn.append(delLab);
  delBtn.addEventListener('click', () => {
    const names = [...sel];
    if (!names.length || !onDeleteFile) return;
    const one = names.length === 1;
    settingsConfirm({
      title: one ? (strings.deleteFileTitle || 'Delete this file?')
        : (strings.deleteFilesTitle || 'Delete {n} files?').split('{n}').join(String(names.length)),
      bodyText: one ? (strings.deleteFileBody || '“{name}” is removed from this device.').split('{name}').join(names[0])
        : (strings.deleteFilesBody || 'The files are removed from this device. Senders keep theirs.'),
      confirmLabel: strings.deleteConfirm || 'Delete',
      host: hostFor(), strings,
      run: (ctrl) => {
        /* one command for each file; the confirm closes when every one has its answer */
        let left = names.length;
        const sub = { done: () => { if (--left === 0) { setSelecting(false); ctrl.done(); } }, fail: (m) => ctrl.fail(m) };
        for (const n of names) onDeleteFile(n, sub);
      },
    });
  });
  if (onShowInChat) selbar.append(selN, goBtn); else selbar.append(selN);
  if (onDeleteFile) selbar.append(delBtn);
  if (canSelect) el.append(selbar);

  /* Select mode changes the marks in place and never builds the list, so a long press does not take the row away
   * from under the finger. */
  function paintMarks() {
    for (const b of listEl.querySelectorAll('.c-settings-dl__open')) {
      const row = b.closest('.c-settings-dl__row');
      markSelected(b, row ? row.dataset.name : '');
    }
    paintSelbar();
  }
  function setSelecting(on) {
    selecting = !!on && current.length > 0;
    if (!selecting) sel.clear();
    paintMarks();
  }
  function toggle(name) {
    if (!selecting) selecting = true;
    if (sel.has(name)) sel.delete(name); else sel.add(name);
    paintMarks();
  }
  function paintSelbar() {
    if (selecting) el.dataset.selecting = ''; else delete el.dataset.selecting;
    selBtn.textContent = selecting ? (strings.cancel || 'Cancel') : (strings.select || 'Select');
    selBtn.hidden = current.length === 0;
    selN.textContent = (strings.selectedCount || '{n} selected').split('{n}').join(String(sel.size));
    const on = selecting && sel.size > 0;
    if (on) selbar.dataset.on = ''; else delete selbar.dataset.on;
    selbar.setAttribute('aria-hidden', on ? 'false' : 'true');
    for (const b of selbar.querySelectorAll('button')) b.tabIndex = on ? 0 : -1;
    const only = sel.size === 1 ? current.find((x) => x.name === [...sel][0]) : null;
    goBtn.hidden = !(only && only.senderKey);
    if (only) goBtn.setAttribute('aria-label', (strings.downloadsShowInChat || 'Show {name} in chat').split('{name}').join(only.name));
    else goBtn.removeAttribute('aria-label');
  }

  /* A tap opens, or picks in select mode. A long press or a right click picks. */
  let firedAt = 0;                       // the last long press on this screen: its release is no tap
  function wirePress(btn, name) {
    let timer = 0, x0 = 0, y0 = 0;
    const clear = () => { if (timer) { clearTimeout(timer); timer = 0; } };
    btn.addEventListener('pointerdown', (e) => {
      if (!canSelect || (e.pointerType === 'mouse' && e.button !== 0)) return;
      x0 = e.clientX; y0 = e.clientY;
      clear();
      timer = setTimeout(() => { timer = 0; firedAt = Date.now(); toggle(name); }, DL_LONG_PRESS_MS);
    });
    btn.addEventListener('pointermove', (e) => { if (timer && (Math.abs(e.clientX - x0) > 10 || Math.abs(e.clientY - y0) > 10)) clear(); });
    for (const t of ['pointerup', 'pointercancel', 'pointerleave']) btn.addEventListener(t, clear);
    btn.addEventListener('contextmenu', (e) => {
      if (!canSelect) return;
      e.preventDefault();                                       // no menu of the browser over a file
      if (Date.now() - firedAt < 900) return;                  // the long press did it already; Android sends both
      toggle(name);
    });
    btn.addEventListener('click', (e) => {
      if (Date.now() - firedAt < 900) { e.preventDefault(); return; }   // the release after a long press
      if (selecting) { toggle(name); return; }
      if (onOpenFile) onOpenFile(name);
    });
  }
  function check() {
    const ck = document.createElement('span');
    ck.className = 'c-settings-dl__ck';
    ck.setAttribute('aria-hidden', 'true');
    ck.append(icon('check', { size: 14 }));
    return ck;
  }
  function markSelected(btn, name) {
    if (selecting) btn.setAttribute('aria-pressed', sel.has(name) ? 'true' : 'false');
    else btn.removeAttribute('aria-pressed');
  }

  /* a photo: a cell in the grid of three, with a tile for its kind and its size */
  function photoCell(f) {
    const row = document.createElement('div');
    row.className = 'c-settings-dl__row c-settings-dl__row--th';
    row.dataset.name = f.name;
    if (f.senderKey) row.dataset.sender = f.senderKey;   // for the filter "From"
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'c-settings-dl__open c-settings-dl__th';
    const sz = dlSize(f.size, strings);
    b.setAttribute('aria-label', sz ? f.name + ', ' + sz : f.name);   // a name from outside: as an attribute value, never as markup
    /* the picture is a layer of its own: it gets smaller when the photo is picked */
    const img = document.createElement('span');
    img.className = 'c-settings-dl__th-img';
    img.dataset.tone = dlTone(f.name);
    img.setAttribute('aria-hidden', 'true');
    const glyph = icon('photo', { size: 30 });
    glyph.classList.add('c-settings-dl__th-glyph');
    img.append(glyph);
    b.append(img, check());
    const lab = fileKind(f.name).label;
    if (lab) {
      const tag = document.createElement('span');
      tag.className = 'c-settings-dl__th-tag';
      tag.setAttribute('aria-hidden', 'true');
      tag.textContent = lab;
      b.append(tag);
    }
    if (sz) {
      const s = document.createElement('span');
      s.className = 'c-settings-dl__sz';
      s.setAttribute('aria-hidden', 'true');
      s.textContent = sz;
      b.append(s);
    }
    markSelected(b, f.name);
    wirePress(b, f.name);
    row.append(b);
    return row;
  }
  /* another file: a row with its tile, its name and "from {name} · size · time" */
  function fileRow(f, timeOfDay) {
    const row = document.createElement('div');
    row.className = 'c-settings-dl__row';
    row.dataset.name = f.name;
    if (f.senderKey) row.dataset.sender = f.senderKey;
    const open = document.createElement('button');
    open.type = 'button';
    open.className = 'c-settings-dl__open';
    const tile = createKindTile(f.name);   // decoration, hidden for a screen reader
    const meta = document.createElement('span');
    meta.className = 'c-settings-dl__meta';
    const nm = document.createElement('span');
    nm.className = 'c-settings-dl__name c-file-name';
    fillFileName(nm, f.name);              // text only; the end of the name stays in sight
    meta.append(nm);
    row._dlParts = rowParts(f, timeOfDay);   // kept on the row: when the senders come, only what changed is written
    fillTimeLine(row, meta, f.sender || '');
    open.append(check(), tile, meta);
    markSelected(open, f.name);
    wirePress(open, f.name);
    row.append(open);
    return row;
  }

  /* "size · time", for a new row and for the change when the senders come */
  function rowParts(f, timeOfDay) {
    const parts = [];
    const sz = dlSize(f.size, strings);
    if (sz) parts.push(sz);
    const ep = dlEpoch(f.time);
    if (ep) {
      parts.push(timeOfDay ? dlClock(ep * 1000, strings) : formatTxTimestamp(ep * 1000));
    } else if (f.time) {
      parts.push(String(f.time));          // a text of an older app, never parsed
    }
    return parts.join(' · ');
  }
  /* "from {name} · size · time": built with the row, changed in place when the senders come */
  function fillTimeLine(row, meta, sender) {
    row._dlSender = sender;
    let tm = meta.querySelector(':scope > .c-settings-dl__time');
    if (!sender && !row._dlParts) { if (tm) tm.remove(); return; }
    if (!tm) { tm = document.createElement('span'); tm.className = 'c-settings-dl__time c-file-meta'; meta.append(tm); }
    tm.textContent = '';
    if (sender) {
      const from = document.createElement('span');
      from.className = 'c-settings-dl__from';
      from.textContent = (strings.downloadsFrom || 'from {name}').split('{name}').join(sender);   // a name from outside: text only
      tm.append(from);
    }
    if (row._dlParts) tm.append(document.createTextNode((sender ? ' · ' : '') + row._dlParts));
  }

  const isPhoto = (f) => fileKind(f.name).family === 'image';
  /* the filters: the kinds when the list has both, and "From" */
  let fromKept = false;                  // once its row was on screen it stays, so that the list does not jump
  function paintControls() {
    const hasPhoto = current.some(isPhoto);
    const hasFile = current.some((f) => !isPhoto(f));
    const mixed = hasPhoto && hasFile;
    if (!mixed) kindFilter = 'all';        // a kind that is not in the list now: its filter goes with the chips
    kindWrap.hidden = !mixed;
    const pending = sendersPending && senders.size === 0 && current.length > 0;   // the free row that the senders will fill
    if (pending && !sendersBackstop) sendersBackstop = setTimeout(() => { sendersPending = false; fromKept = false; if (el.isConnected) paintList(); }, DL_SENDERS_BACKSTOP_MS);
    if (pending) fromKept = true;
    /* The senders came and no file has one: the row stays free, else the list would jump up. Only the time limit
     * takes it away. */
    const reserve = (pending || fromKept) && senders.size === 0 && current.length > 0;
    controls.hidden = !mixed && senders.size === 0 && !reserve;
    fromChip.hidden = senders.size === 0 && !reserve;
    if (reserve) { fromChip.dataset.reserved = ''; fromChip.disabled = true; fromChip.setAttribute('aria-hidden', 'true'); }
    else if ('reserved' in fromChip.dataset) { delete fromChip.dataset.reserved; fromChip.disabled = false; fromChip.removeAttribute('aria-hidden'); }
    for (const [id, c] of kindChips) c.setAttribute('aria-pressed', String(id === kindFilter));
  }
  function paintList() {
    for (const n of [...sel]) if (!current.some((f) => f.name === n)) sel.delete(n);   // a picked file that is gone
    if (selecting && current.length === 0) selecting = false;
    paintControls();

    /* newest first; files without a time in seconds keep the order of C# */
    const shown = current.slice().sort((a, b) => dlEpoch(b.time) - dlEpoch(a.time)).filter((f) =>
      (!query || f.name.toLowerCase().includes(query))
      && (!senderKey || f.senderKey === senderKey)
      && (kindFilter === 'all' || (kindFilter === 'photo' ? isPhoto(f) : !isPhoto(f))));
    /* The days in the order of the list. Files without a time in seconds stand together without a label. */
    const now = Date.now();
    const groups = [];
    const byKey = new Map();
    for (const f of shown) {
      const ep = dlEpoch(f.time);
      let key = '~';
      if (ep) { const d = new Date(ep * 1000); key = d.getFullYear() + '-' + d.getMonth() + '-' + d.getDate(); }
      let g = byKey.get(key);
      if (!g) { g = { ep, key, label: ep ? dlDayLabel(ep, key, now, strings) : '', files: [] }; byKey.set(key, g); groups.push(g); }   // the label once for a group
      g.files.push(f);
    }
    const out = [];
    for (const g of groups) {
      const sec = document.createElement('section');
      sec.className = 'c-settings-dl__group';
      const h = document.createElement('h3');
      h.className = 'c-settings-dl__day';
      const hl = document.createElement('span');
      hl.className = 'c-settings-dl__day-label';
      hl.textContent = g.label;
      sec._dlTod = !!g.label;              // for the change in place: "Today" can become "Yesterday"
      if (g.ep) { sec._dlEp = g.ep; sec._dlKey = g.key; }
      const hs = document.createElement('span');
      hs.className = 'c-settings-dl__day-size';
      hs.textContent = dlSize(g.files.reduce((a, f) => a + dlBytes(f.size), 0), strings);
      h.append(hl, hs);
      if (g.label || hs.textContent) sec.append(h);
      const ph = g.files.filter(isPhoto);
      const fl = g.files.filter((f) => !isPhoto(f));
      if (ph.length) {
        const grid = document.createElement('div');
        grid.className = 'c-settings-dl__grid';
        grid.append(...ph.map(photoCell));
        sec.append(grid);
      }
      if (fl.length) {
        const box = document.createElement('div');
        box.className = 'c-settings-dl__files';
        box.append(...fl.map((f) => fileRow(f, !!g.label)));
        sec.append(box);
      }
      out.push(sec);
    }
    listEl.replaceChildren(...out);
    const has = current.length > 0;
    listEl.hidden = !has;
    noMatch.hidden = !(has && shown.length === 0);
    live.textContent = (query || senderKey || kindFilter !== 'all')
      ? (strings.downloadsMatches || '{n} files match').split('{n}').join(String(shown.length))
      : '';
    paintSelbar();
  }

  function renderSenders(list) {
    senders = new Map();
    for (const f of list) if (f.senderKey && f.sender && !senders.has(f.senderKey)) senders.set(f.senderKey, f.sender);
    if (senderKey && !senders.has(senderKey)) senderKey = '';   // a sender who is not in the list now
    paintFromChip();
  }

  /* When the senders come, the list has the same rows. Then only the sender and the line of a row change in place;
   * to build everything again would cost most in the middle of a scroll. With other rows, or with a filter "From",
   * the list is built anew. */
  let rowSig = null;
  const sigOf = (list) => list.map((f) => f.name + '\u0000' + f.time + '\u0000' + f.size).join('\u0001');
  /* The labels of the days and the times are made again too, and only what differs is written: after midnight, or
   * with another language or hour form, nothing old stays. */
  function patchSenders() {
    const by = new Map(current.map((f) => [f.name, f]));
    const now = Date.now();
    for (const sec of listEl.children) {
      if (!sec._dlEp) continue;
      const hl = sec.querySelector(':scope > .c-settings-dl__day > .c-settings-dl__day-label');
      const lab = dlDayLabel(sec._dlEp, sec._dlKey, now, strings);
      if (hl && hl.textContent !== lab) hl.textContent = lab;
    }
    for (const row of listEl.querySelectorAll('.c-settings-dl__row')) {
      const f = by.get(row.dataset.name);
      if (!f) continue;
      if (f.senderKey) { if (row.dataset.sender !== f.senderKey) row.dataset.sender = f.senderKey; }
      else if ('sender' in row.dataset) delete row.dataset.sender;
      const meta = row.querySelector('.c-settings-dl__meta');
      if (!meta) continue;                 // a photo has no such line
      const sec = row.closest('.c-settings-dl__group');
      const parts = rowParts(f, !!(sec && sec._dlTod));
      if (row._dlSender !== (f.sender || '') || row._dlParts !== parts) { row._dlParts = parts; fillTimeLine(row, meta, f.sender || ''); }
    }
  }
  function render(list, opts) {
    if (opts && opts.sendersKnown) { sendersPending = false; clearTimeout(sendersBackstop); }
    current = (list || []).map((f) => Object.assign({}, f, { name: String(f && f.name != null ? f.name : '') }));
    const was = senderKey;
    renderSenders(current);
    const sig = sigOf(current);
    const has = current.length > 0;
    sum.hidden = !has;
    empty.hidden = has || waitingFirst;
    waitingFirst = false;
    searchWrap.hidden = current.length < SEARCH_MIN;
    if (sig === rowSig && !was && !senderKey) {   // the same rows and no filter "From": change in place
      paintControls();
      patchSenders();
      paintSelbar();
      return;
    }
    rowSig = sig;
    paintSummary();
    paintList();
  }
  let waitingFirst = !!waiting;            // the first drawing is not an answer of C#
  render(files);

  el._dlRender = render;                   // for setDownloads
  /* The photos come by themselves after the senders and are read when the sheet opens. Only a local data:image
   * passes here too. */
  el._dlAvatars = (entries) => {
    avatars = new Map();
    for (const [k, v] of entries || []) {
      const src = safeImageSrc(v);
      if (typeof k === 'string' && src) avatars.set(k, src);
    }
  };
  return el;
}

/** The photos for the sheet "From": [[senderKey, dataUri], …]. */
export function setDownloadsAvatars(el, entries = []) {
  if (el && el._dlAvatars) el._dlAvatars(entries);
}

/** The whole list again, as C# sends it. */
export function setDownloads(el, files = [], opts) {
  if (el._dlRender) el._dlRender(files, opts);
}

/** Developer: the log to read, to copy and to send. setDevLog(el, text) puts the whole text in again; C# can send it
 * two times. The log is ONE text node, because it can be very long.
 * Send shows only with onSendLog: C# opens the share sheet of the system with the log. A mailto: link could not hold
 * it. */
export function createSettingsDev({
  log = '',
  onBack,
  onSendLog,                     // (ctrl); C# opens the share sheet
  strings = getStrings(),
} = {}) {
  const { el, body, live } = screenShell(
    'c-settings-dev', strings.developer || 'Developer', onBack);

  const note = document.createElement('p');
  note.className = 'c-settings__note';
  note.textContent = strings.devNote || 'The Spixi log on this device. Read-only.';
  body.append(note);

  const pane = document.createElement('pre');
  pane.className = 'c-settings-dev__log u-scroll';
  pane.setAttribute('tabindex', '0');      // the keyboard can scroll it
  pane.setAttribute('aria-label', strings.devLog || 'Application log');
  body.append(pane);

  const waiting = document.createElement('p');
  waiting.className = 'c-settings__note c-settings-dev__waiting';
  waiting.textContent = strings.devWaiting || 'Waiting for the log…';
  body.append(waiting);

  const actions = document.createElement('div');
  actions.className = 'c-settings-dev__actions';

  const copyBtn = createButton({
    label: strings.copyLog || 'Copy log', type: 'outline', size: 44,
    icon: icon('copy', { size: 18 }),
    onClick: () => {
      const text = pane.textContent;
      if (!text) return;
      // The copy can fail: then the line says to select the text.
      copyText(text).then((copied) => {
        if (copied) setSuccess(copyBtn, { label: strings.copied || 'Copied' });
        else live.textContent = strings.copyLogFailed || 'Couldn’t copy. Select the log text instead.';
      });
    },
  });
  copyBtn.classList.add('c-settings-dev__copy');
  actions.append(copyBtn);

  /* C# does not say how the share ended, so the button shows for a second that it works and never says "Sent": the
   * user can cancel it. */
  if (onSendLog) {
    let sending = false;                   // one at a time
    const sendBtn = createButton({
      label: strings.sendLog || 'Send log', type: 'outline', size: 44,
      icon: icon('share-3', { size: 18 }),
      onClick: () => {
        if (sending || !pane.textContent) return;
        sending = true;
        setLoading(sendBtn, true);
        const ctrl = onceCtrl(
          () => setTimeout(() => { sending = false; setLoading(sendBtn, false); }, 1000),
          (msg) => {
            sending = false;
            setLoading(sendBtn, false);
            live.textContent = msg || strings.sendLogFailed || 'Couldn’t send the log.';
          },
        );
        try {
          onSendLog(ctrl);
        } catch (ex) {
          ctrl.fail();                     // a throw of the host counts as a fail
        }
      },
    });
    sendBtn.classList.add('c-settings-dev__send');
    actions.append(sendBtn);
  }
  body.append(actions);

  const apply = (text) => {
    pane.textContent = text || '';         // text only
    const has = !!text;
    pane.hidden = !has;
    waiting.hidden = has;
    actions.hidden = !has;
    if (has) pane.scrollTop = pane.scrollHeight;   // the newest lines stand at the end
  };
  apply(log);

  el._devApply = apply;                    // for setDevLog
  return el;
}

/** Puts the whole log in again. */
export function setDevLog(el, text) {
  if (el._devApply) el._devApply(text);
}

/* A screen with a coloured header under its top bar: the bar turns solid once most of the header is scrolled away.
 * onHeader(over) hears each change and the start. */
function watchHeader(el, body, onHeader) {
  const bar = el.querySelector('.c-topbar');
  let over = null;
  const say = (v) => { if (onHeader && over !== v) { over = v; try { onHeader(v); } catch (e) { /* only the look */ } } };
  body.addEventListener('scroll', () => {
    const solid = body.scrollTop > Math.max(0, (body.firstElementChild ? body.firstElementChild.offsetHeight : 0) * 0.55);
    if (bar) bar.toggleAttribute('data-solid', solid);
    say(!solid);
  }, { passive: true });
  say(true);
}

/** Contributors: a header with a glass heart, the thanks, a chip for each name, and the credits. A tap on a chip
 * throws small sparkles, with reduced motion none.
 * The text of a credit is never cut: CC-BY asks for the whole attribution where the user gets the work. */
const CONTRIB_SPARKS = 8;
const CREDIT_GLYPH = { creditSounds: 'volume', creditIcons: 'icons', creditFlags: 'flag' };
export function createSettingsContributors({
  contributors = CONTRIBUTORS,
  credits = ASSET_CREDITS,        // another list, for a demo
  onHeader,                       // (over): whether the coloured header stands under the status bar
  onBack,
  strings = getStrings(),
} = {}) {
  const { el, body } = screenShell(
    'c-settings-contrib', strings.contributors || 'Contributors', onBack);
  el.classList.add('c-settings-contrib--hdr');
  watchHeader(el, body, onHeader);

  /* the header is decoration; "Thank you" below is the heading */
  const band = document.createElement('div');
  band.className = 'c-settings-contrib__band';
  band.setAttribute('aria-hidden', 'true');
  const art = illoContribHeart();
  band.append(art.bg, art.fg);
  body.append(band);

  const lead = document.createElement('div');
  lead.className = 'c-settings-contrib__head';
  const thanks = document.createElement('h2');
  thanks.className = 'c-settings-contrib__thanks';
  thanks.textContent = strings.thanks || 'Thank you';
  const p = document.createElement('p');
  p.className = 'c-settings-contrib__lead';
  p.textContent = strings.contributorsLead ||
    'Spixi is better because these people cared. Special thanks to:';
  lead.append(thanks, p);
  body.append(lead);

  const reduce = () => { try { return window.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { return false; } };
  const card = document.createElement('div');
  card.className = 'c-settings-contrib__card';
  const list = document.createElement('ul');
  list.className = 'c-settings-contrib__list';
  contributors.forEach((name, k) => {
    const li = document.createElement('li');
    li.className = 'c-settings-contrib__chip';
    li.style.setProperty('--d', (0.25 + Math.min(k, 12) * 0.05).toFixed(2) + 's');   // one after the other, .85 s at most
    const disc = document.createElement('i');
    disc.className = 'c-settings-contrib__initial';
    disc.dataset.tone = String(k % 6);
    disc.setAttribute('aria-hidden', 'true');
    const letter = [...String(name).replace(/[^\p{L}\p{N}]/gu, '')][0] || [...String(name)][0] || '?';   // a whole character, never half of a pair
    disc.textContent = letter.toLocaleUpperCase();
    const nm = document.createElement('span');
    nm.className = 'c-settings-contrib__name';
    nm.textContent = name;
    li.append(disc, nm);
    /* only for the look */
    li.addEventListener('click', () => {
      li.classList.remove('is-burst');
      void li.offsetWidth;                 // starts the animation again
      li.classList.add('is-burst');
      if (reduce()) return;
      for (let i = 0; i < CONTRIB_SPARKS; i++) {
        const s = document.createElement('span');
        s.className = 'c-settings-contrib__spark';
        s.dataset.tone = String(i % 4);
        s.setAttribute('aria-hidden', 'true');
        const an = i / CONTRIB_SPARKS * Math.PI * 2;
        s.style.setProperty('--x', (Math.cos(an) * 34).toFixed(1) + 'px');
        s.style.setProperty('--y', (Math.sin(an) * 24).toFixed(1) + 'px');
        s.addEventListener('animationend', () => s.remove());
        setTimeout(() => s.remove(), 900);   // without an animation they would stay
        li.append(s);
      }
    });
    list.append(li);
  });
  card.append(list);
  body.append(card);

  /* the credits, with a heading and a card of their own */
  if (credits.length) {
    const h = document.createElement('h3');
    h.className = 'c-settings__label c-settings-contrib__credits-title';   // the look of a section label
    h.textContent = strings.creditsTitle || 'Credits';
    body.append(h);
    const creditsCard = document.createElement('div');
    creditsCard.className = 'c-settings-contrib__card c-settings-contrib__card--credits';
    const creditsList = document.createElement('ul');
    creditsList.className = 'c-settings-contrib__credits';
    for (const c of credits) {
      const li = document.createElement('li');
      li.className = 'c-settings-contrib__credit';
      const tile = document.createElement('span');
      tile.className = 'c-settings-contrib__tile';
      tile.dataset.credit = CREDIT_GLYPH[c.key] ? c.key : 'other';
      tile.setAttribute('aria-hidden', 'true');
      tile.append(icon(CREDIT_GLYPH[c.key] || 'heart-handshake', { size: 20 }));
      const tx = document.createElement('span');
      tx.className = 'c-settings-contrib__credit-text';
      const what = document.createElement('span');
      what.className = 'c-settings-contrib__credit-what';
      what.textContent = creditLabel(c, strings);
      const who = document.createElement('span');
      who.className = 'c-settings-contrib__credit-who';
      // Proper nouns — deliberately NOT localized. i18n-lint-ok:proper-noun
      who.textContent = c.source;
      const lic = document.createElement('span');
      lic.className = 'c-settings-contrib__licence';
      lic.textContent = c.licence;   // i18n-lint-ok:proper-noun (an SPDX identifier)
      tx.append(what, who, lic);
      li.append(tile, tx);
      creditsList.append(li);
    }
    creditsCard.append(creditsList);
    body.append(creditsCard);
  }

  return el;
}

/* A row with a link. With onOpenLink(url, id) a tap tells the host, which sends the `id` (ixian:aboutLink:<id>): C#
 * has the address and opens it. Without it the address is text that can be selected, because the WebView must not
 * leave the page.
 * `glyph` and `grad` put a tile in front, `sub` a second line. */
function linkRow({ id, label, url, sub, glyph, grad, onOpenLink, strings }) {
  if (onOpenLink) {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'c-settings-links__row';
    if (glyph) b.append(aboutTile(glyph, grad));
    const lab = rowText(label, sub);
    b.append(lab, icon('external-link', { size: 18 }));   // this glyph means "opens outside the app"; the arrow up right stands for money
    b.addEventListener('click', () => onOpenLink(url, id));
    return b;
  }
  const wrap = document.createElement('div');
  wrap.className = 'c-settings-links__row c-settings-links__row--static';
  const lab = document.createElement('span');
  lab.className = 'c-settings-links__label';
  lab.textContent = label;
  const u = document.createElement('span');
  u.className = 'c-settings-links__url';
  u.textContent = url;                       // text, no navigation
  wrap.append(lab, u);
  return wrap;
}

/* The parts that About and How to use share. */
/* A tile with a colour of the settings (--disc-hub-N), chosen for each row. */
function aboutTile(glyph, grad) {
  const t = document.createElement('span');
  t.className = 'c-disc c-settings-links__tile';
  t.dataset.grad = String(grad || discGrad(glyph));
  t.setAttribute('aria-hidden', 'true');
  t.append(icon(glyph, { size: 20 }));
  return t;
}
/* a title and, if given, a second line */
function rowText(label, sub) {
  const col = document.createElement('span');
  col.className = 'c-settings-links__text';
  const lab = document.createElement('span');
  lab.className = 'c-settings-links__label';
  lab.textContent = label;
  col.append(lab);
  if (sub) {
    const s = document.createElement('span');
    s.className = 'c-settings-links__sub';
    s.textContent = sub;
    col.append(s);
  }
  return col;
}
/* a heading over its card */
function aboutGroup(body, title, cls) {
  const wrap = document.createElement('section');
  wrap.className = 'c-settings__groupwrap c-settings-about__group' + (cls ? ' ' + cls : '');
  const h = document.createElement('h3');
  h.className = 'c-settings__label';
  h.textContent = title;
  const card = document.createElement('div');
  card.className = 'c-settings__group c-settings-links';
  wrap.append(h, card);
  body.append(wrap);
  return card;
}

/* C# sends "spixi-0.9.22"; the chip shows "0.9.22". Anything that is not a plain version gives no chip. */
export function aboutVersionText(version) {
  const v = String(version == null ? '' : version).trim().replace(/^spixi-/i, '');
  return /^[0-9A-Za-z.+-]{1,32}$/.test(v) ? v : '';
}

/* The header plays its entrance one time; `data-held` then stops it (settings-app.css): at the end of the icon's
 * animation, or after this time when none runs. */
const ABOUT_HOLD_MS = 2500;
function holdAboutEntrance(hero, target) {
  let t = 0;
  const hold = () => {
    clearTimeout(t);
    target.removeEventListener('animationend', onEnd);
    hero.setAttribute('data-held', '');
  };
  const onEnd = (e) => { if (e.target === target) hold(); };
  target.addEventListener('animationend', onEnd);
  t = setTimeout(hold, ABOUT_HOLD_MS);
}

/** About: a header with name, line and version · What's new · Why Spixi · Links · Legal and support · © Ixian. The
 * rows What's new, Licences and Rate show only when the host passes their handler. */
export function createSettingsAbout({
  appName = 'Spixi',
  version = '',
  tagline,
  links,
  onOpenLink,                    // (url, id) → ixian:aboutLink:<id>
  host,                          // where the legal documents open
  onLicences,                    // opens the page of the contributors
  onRate,                        // only when C# has the command (the cap 'rate')
  devSeed,                       // { onSeed, onUnseed, status }: test contacts, in a development build only
  whatsNew,                      // { version, isNew, onOpen }; without it no row
  onHeader,                      // (over): true while the coloured header stands under the status bar; the host tells C# the colour of the bar
  onBack,
  strings = getStrings(),
} = {}) {
  const { el, body } = screenShell(
    'c-settings-about', strings.about || 'About', onBack);
  /* The header fills the top of the page, under the status bar and the top bar. The bar is white on it and turns
   * solid when the header is scrolled away, else white words would stand on white cards. */
  el.classList.add('c-settings-about--hdr');
  watchHeader(el, body, onHeader);

  /* hero card */
  const hero = document.createElement('div');
  hero.className = 'c-settings__group c-settings-about__hero';   // the card of the settings, with a look of its own
  const nameEl = document.createElement('h2');
  nameEl.className = 'c-settings-about__app-name';
  nameEl.textContent = appName;
  const tag = document.createElement('p');
  tag.className = 'c-settings-about__tagline';
  tag.textContent = tagline || strings.aboutTagline2
    || 'Private messaging and payments on the Ixian network.';
  /* A band with the icon of the app over its lower edge. Both are decoration: the name below is the heading. */
  const band = document.createElement('div');
  band.className = 'c-settings-about__band';
  band.setAttribute('aria-hidden', 'true');
  /* Two layers: the ground with its light, and the glass objects in front. */
  const glass = illoAboutGlass({ className: 'c-settings-about__art' });
  band.append(glass.bg, glass.fg);
  const appIcon = document.createElement('div');
  appIcon.className = 'c-settings-about__appicon';
  appIcon.setAttribute('aria-hidden', 'true');
  appIcon.append(icon('logo', { size: 44 }));
  hero.append(band, appIcon, nameEl, tag);
  holdAboutEntrance(hero, appIcon);
  const v = aboutVersionText(version);
  if (v) {
    const ver = document.createElement('p');
    ver.className = 'c-settings-about__version';
    const vl = document.createElement('span');
    vl.textContent = strings.aboutVersion || 'Version';
    const vn = document.createElement('span');
    vn.className = 'c-settings-about__version-num';
    vn.textContent = v;
    ver.append(vl, ' ', vn);
    hero.append(ver);
  }
  body.append(hero);

  /* Opens the card What's new. "New" stays until the user has opened it in this version; C# keeps which version was
   * seen. */
  if (whatsNew && typeof whatsNew.onOpen === 'function') {
    const card = document.createElement('div');
    card.className = 'c-settings__group c-settings-links c-settings-about__wn';
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'c-settings-links__row c-settings-about__wn-row';
    const ver = aboutVersionText(whatsNew.version || version);
    const sub = (strings.whatsNewSub || 'Spixi {0} · 6 new things').split('{0}').join(ver || '');
    b.append(aboutTile('rocket', 8), rowText(strings.whatsNew || 'What’s new', sub));
    if (whatsNew.isNew) {
      const badge = document.createElement('span');
      badge.className = 'c-settings-about__new';
      badge.textContent = strings.whatsNewBadge || 'New';
      b.append(badge);
    }
    b.append(icon('chevron-right', { size: 18 }));
    b.addEventListener('click', () => {
      const nb = b.querySelector('.c-settings-about__new');
      if (nb) nb.remove();   // C# notes it, the badge goes at once
      try { whatsNew.onOpen(); } catch { /* a throw stays in here */ }
    });
    card.append(b);
    body.append(card);
  }

  /* Three facts, no rows to tap. The words say nothing about servers. */
  const why = aboutGroup(body, strings.aboutWhy || 'Why Spixi', 'c-settings-about__why');
  for (const f of [
    { glyph: 'topology-star', grad: 5, title: strings.aboutWhyNetworkTitle || 'Decentralized',
      text: strings.aboutWhyNetworkBody || 'Runs on the Ixian network, peer to peer.' },
    /* one line only: a second one about "the person you write to" would be wrong for a group */
    { glyph: 'lock', grad: 8, title: strings.aboutWhyE2eTitle || 'End-to-end encrypted' },
    /* "device": the text is for phones and computers */
    { glyph: 'key', grad: 2, title: strings.aboutWhyKeysTitle2 || 'Your keys, your device',
      text: strings.aboutWhyKeysBody || 'Keys are made and kept on this device.' },
  ]) {
    const r = document.createElement('div');
    r.className = 'c-settings-links__row c-settings-about__fact';
    r.append(aboutTile(f.glyph, f.grad), rowText(f.title, f.text));
    why.append(r);
  }

  /* Each row has a fixed id. C# turns it into its own address (SettingsPage.aboutLinkUrl). */
  const list = links || [
    { id: 'website', label: strings.aboutLinkWebsite || 'Website', url: 'https://www.spixi.io', glyph: 'world', grad: 8 },
    { id: 'network', label: strings.aboutLinkNetwork || 'Ixian network', url: 'https://www.ixian.io', glyph: 'topology-star', grad: 5 },
    { id: 'source', label: strings.aboutLinkSource || 'Source code', url: 'https://github.com/ixian-platform/Spixi', glyph: 'code', grad: 3 },
  ];
  if (list.length) {
    const card = aboutGroup(body, strings.aboutLinks || 'Links');
    for (const l of list) card.append(linkRow({ ...l, onOpenLink, strings }));
  }

  /* The legal documents open inside the app, as in the first start (openLegalDoc): they work without a network. */
  const legalCard = aboutGroup(body, strings.aboutLegalSupport || 'Legal and support');
  const navRow = (glyph, grad, label, onClick, cls) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'c-settings-links__row' + (cls ? ' ' + cls : '');
    b.append(aboutTile(glyph, grad), rowText(label), icon('chevron-right', { size: 18 }));
    b.addEventListener('click', onClick);
    return b;
  };
  legalCard.append(
    navRow('shield-lock', 1, strings.privacyLink || 'Privacy Policy', () => openLegalDoc({ doc: 'privacy', host, strings })),
    navRow('file-text', 6, strings.termsLink || 'Terms of Use', () => openLegalDoc({ doc: 'terms', host, strings })),
  );
  if (onLicences) {
    legalCard.append(navRow('heart-handshake', 2, strings.aboutLicences || 'Licenses',
      () => { try { onLicences(); } catch { /* a throw stays in here */ } }, 'c-settings-about__licences'));
  }
  /* Rate Spixi: ixian:rating:yes; C# knows the address of the store. */
  if (onRate) {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'c-settings-links__row c-settings-about__rate';
    b.append(aboutTile('star', 9), rowText(strings.aboutRate || 'Rate Spixi', strings.aboutRateBody || 'Tell others what you think'),
      icon('external-link', { size: 18 }));
    b.addEventListener('click', () => { try { onRate(); } catch { /* a throw stays in here */ } });
    legalCard.append(b);
  }

  const legal = document.createElement('p');
  legal.className = 'c-settings__note c-settings-about__legal';
  /* the copyright alone; the licence stands with the source code */
  legal.textContent = strings.aboutLegal2 || '© Ixian';
  body.append(legal);

  /* Test contacts, for development builds only. settings.html passes `devSeed` only after C# sent setDevSeed, and
   * SettingsPage sends that only under `#if SPIXI_DEV_COEXIST`: a store build has no such card and no such commands.
   * The contacts and messages go through the real storage, so the lists can be measured with many of them. English
   * only. */
  if (devSeed && (devSeed.onSeed || devSeed.onSeedHeavy || devSeed.onUnseed)) {
    const wrap = document.createElement('div');
    wrap.className = 'c-settings__groupwrap c-settings-about__devseed';
    const head = document.createElement('p');
    head.className = 'c-settings__note';
    head.textContent = 'Dev build (SpixiDevCoexist) — seed harness. Fifty test contacts with history, through the real message store. Light = 2–40 messages each (Seed 12 has 40). Heavy = Seed 01–10 with 1000 each, the rest 40; heavy tops light up in place. Remove before measuring anything else.';   // i18n-lint-ok:dev (a development build only)
    wrap.append(head);
    const card = document.createElement('div');
    card.className = 'c-settings__group c-settings-links';
    const row = (label, onClick) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'c-settings-links__row';
      const lab = document.createElement('span');
      lab.className = 'c-settings-links__label';
      lab.textContent = label;
      b.append(lab, icon('chevron-right', { size: 18 }));
      b.addEventListener('click', () => { if (onClick) onClick(); });
      return b;
    };
    if (devSeed.onSeed) card.append(row('Seed 50 · light (2–40 messages)', devSeed.onSeed));         // i18n-lint-ok:dev (a development build only)
    if (devSeed.onSeedHeavy) card.append(row('Seed 50 · heavy (10 × 1000 + 40 × 40)', devSeed.onSeedHeavy));   // i18n-lint-ok:dev (a development build only)
    if (devSeed.onUnseed) card.append(row('Remove seeded contacts', devSeed.onUnseed));   // i18n-lint-ok:dev (a development build only)
    wrap.append(card);
    const status = document.createElement('p');
    status.className = 'c-settings__note c-settings-about__devseed-status';
    status.textContent = devSeed.status || '';
    wrap.append(status);
    body.append(wrap);
  }

  return el;
}

/* Which steps of How to use were opened on this device: a JSON list of the numbers 1 to 6. Anything else counts as
 * none. Each access is fenced, because the storage can be closed or full. */
export const HOWTO_SEEN_KEY = 'spixi.howtoSeen';
export const HOWTO_STEPS = 6;
export function readHowToSeen(storage) {
  try {
    const raw = storage && storage.getItem(HOWTO_SEEN_KEY);
    if (typeof raw !== 'string' || raw.length > 64) return [];
    const a = JSON.parse(raw);
    if (!Array.isArray(a) || a.length > HOWTO_STEPS) return [];
    if (!a.every((n) => Number.isInteger(n) && n >= 1 && n <= HOWTO_STEPS)) return [];
    return [...new Set(a)].sort((x, y) => x - y);
  } catch { return []; }
}
function writeHowToSeen(storage, seen) {
  try { if (storage) storage.setItem(HOWTO_SEEN_KEY, JSON.stringify([...seen].sort((x, y) => x - y))); } catch { /* not kept; the screen still works */ }
}
function howToStorage() {
  try { return window.localStorage; } catch { return null; }
}
let howToSeq = 0;

/** How to use: an intro, "2 of 6 seen" with a bar, six rows that open one at a time (aria-expanded) to a drawing and
 * two lines, then "Need more help?" with the community and the help centre. It needs no C#. */
export function createSettingsHowTo({
  steps,
  links,
  onOpenLink,
  /* Optional: the way into the Spixi community that is always there. The empty chats list offers it too, but only
   * until the user has a contact. Without the hook there is no row; nothing is added before a tap. */
  onJoinCommunity,
  storage = howToStorage(),      // where the opened steps are kept; null = nowhere
  onBack,
  strings = getStrings(),
} = {}) {
  const { el, body } = screenShell(
    'c-settings-howto', strings.howToUse || 'How to use Spixi', onBack);

  const intro = document.createElement('p');
  intro.className = 'c-settings__note c-settings-howto__intro';
  intro.textContent = strings.howToIntro2 || 'Six things worth knowing. Tap one to see how it works.';
  body.append(intro);

  const list = steps || [
    { glyph: 'message', grad: 8, art: illoChatsEmpty, title: strings.howTo2Step1 || 'Start a chat',
      body: strings.howTo2Step1Body || 'Tap the new-chat button on Chats and pick a contact.' },
    { glyph: 'qrcode', grad: 1, art: illoAddContact, title: strings.howTo2Step2 || 'Add a contact by QR',
      body: strings.howTo2Step2Body || 'Show your QR from Account, or scan a friend’s in Contacts › Add contact.' },
    { glyph: 'wallet', grad: 4, art: illoSendIxi, title: strings.howTo2Step3 || 'Send IXI in a chat',
      body: strings.howTo2Step3Body || 'Tap + in a chat to send or request IXI. You confirm every payment on your device.' },
    { glyph: 'apps', grad: 5, art: illoAppsEmpty, title: strings.howTo2Step4 || 'Use mini apps',
      body: strings.howTo2Step4Body || 'Open Apps to find mini apps you can use together in a chat.' },
    { glyph: 'shield-lock', grad: 2, art: illoBackup, title: strings.howTo2Step5 || 'Back up your account',
      body: strings.howTo2Step5Body || 'Save one encrypted backup file from Account › Backup. Without it and your password, nothing can be recovered.' },
    { glyph: 'eye-off', grad: 6, art: illoPriv, title: strings.howTo2Step6 || 'Stay private',
      body: strings.howTo2Step6Body || 'Your messages are end-to-end encrypted. Keep your password to yourself.' },
  ];
  const total = list.length;
  const seen = new Set(readHowToSeen(storage).filter((n) => n <= total));

  /* the line has the number, the bar is decoration */
  const prog = document.createElement('div');
  prog.className = 'c-settings-howto__progress';
  const progText = document.createElement('span');
  progText.className = 'c-settings-howto__seen';
  /* a screen reader hears the number when a step opens for the first time */
  progText.setAttribute('aria-live', 'polite');
  progText.setAttribute('aria-atomic', 'true');
  const bar = document.createElement('span');
  bar.className = 'c-settings-howto__bar';
  bar.setAttribute('aria-hidden', 'true');
  const fill = document.createElement('span');
  fill.className = 'c-settings-howto__bar-fill';
  bar.append(fill);
  prog.append(progText, bar);
  body.append(prog);
  const paintProgress = () => {
    progText.textContent = (strings.howToSeen || '{0} of 6 seen').split('{0}').join(String(seen.size));
    fill.style.inlineSize = (total ? Math.round((seen.size / total) * 100) : 0) + '%';
  };
  paintProgress();

  const groupWrap = document.createElement('div');
  groupWrap.className = 'c-settings__groupwrap';
  const card = document.createElement('div');
  card.className = 'c-settings__group c-settings-howto__steps';
  howToSeq += 1;
  const items = [];
  const setOpen = (it, open, swap = false) => {
    it.head.setAttribute('aria-expanded', String(open));
    if (open) it.item.setAttribute('data-open', '');
    if (open && !it.region.firstChild) {
      /* the drawing is made when its row opens and goes when it closes */
      if (typeof it.s.art === 'function') it.region.append(it.s.art({ className: 'c-settings-howto__art' }));
      const t = document.createElement('p');
      t.className = 'c-settings-howto__text';
      t.textContent = it.s.body;
      it.region.append(t);
    }
    unfold(it.region, open, { swap, done: () => { if (!open) { it.item.removeAttribute('data-open'); it.region.replaceChildren(); } } });
  };
  list.forEach((s, idx) => {
    const n = idx + 1;
    const item = document.createElement('div');
    item.className = 'c-settings-howto__item';
    const head = document.createElement('button');
    head.type = 'button';
    head.className = 'c-settings-links__row c-settings-howto__head';
    head.id = 'howto-h' + howToSeq + '-' + n;
    const region = document.createElement('div');
    region.className = 'c-settings-howto__panel';
    region.id = 'howto-p' + howToSeq + '-' + n;
    region.setAttribute('role', 'region');
    region.setAttribute('aria-labelledby', head.id);
    head.setAttribute('aria-controls', region.id);
    const tile = document.createElement('span');
    tile.className = 'c-settings-howto__tile';
    tile.append(aboutTile(s.glyph || 'info-circle', s.grad));
    const badge = document.createElement('span');
    badge.className = 'c-settings-howto__check';
    badge.setAttribute('aria-hidden', 'true');
    badge.append(icon('check', { size: 10 }));
    tile.append(badge);
    head.append(tile, rowText(s.title), icon('chevron-down', { size: 18 }));
    item.append(head, region);
    card.append(item);
    const it = { n, s, item, head, region, badge };
    const markSeen = () => { badge.hidden = !seen.has(n); item.toggleAttribute('data-seen', seen.has(n)); };
    it.markSeen = markSeen;
    markSeen();
    items.push(it);
    region.hidden = true;
    head.setAttribute('aria-expanded', 'false');
    head.addEventListener('click', () => {
      const opening = head.getAttribute('aria-expanded') !== 'true';
      keepInPlace(head, () => {
        for (const o of items) if (o !== it && o.head.getAttribute('aria-expanded') === 'true') setOpen(o, false, opening);   // one open at a time
        setOpen(it, opening);
      });
      if (opening && !seen.has(n)) {
        seen.add(n);
        writeHowToSeen(storage, seen);
        markSeen();
        paintProgress();
      }
    });
  });
  groupWrap.append(card);
  body.append(groupWrap);

  /* the community and the help centre */
  const linkList = links || [
    // The page for "how to use", not the home page of the website; C# has its address as Config.guideUrl (the id
    // 'help').
    { id: 'help', label: strings.howToHelpCentre || 'Help Center', url: 'https://www.spixi.io/help-center.html', glyph: 'world', grad: 8 },
  ];
  if (onJoinCommunity || linkList.length) {
    const more = aboutGroup(body, strings.howToMoreHelp || 'Need more help?', 'c-settings-howto__more');
    /* One tap for each time the screen is open. The row says that it is done in its own place. A second request in
     * another visit does no harm: addFriend finds the contact that is there. */
    if (onJoinCommunity) {
      const jb = document.createElement('button');
      jb.type = 'button';
      jb.className = 'c-settings-links__row c-settings-howto__join';
      const jtext = rowText(strings.howToJoinCta || 'Join the Spixi community',
        strings.howToJoinBody || 'Adds the Spixi group chat to your chats, where you can ask questions and follow updates.');
      const jlab = jtext.querySelector('.c-settings-links__label');
      const jglyph = icon('chevron-right', { size: 18 });
      jb.append(aboutTile('users', 5), jtext, jglyph);
      jb.addEventListener('click', () => {
        if (jb.disabled) return;
        jb.disabled = true;
        try { onJoinCommunity(); } catch { /* a throw stays in here */ }
        /* Not "Added": for a user who has the chat already nothing is added. The words say where the chat is, and
         * that is true in both cases. */
        jlab.textContent = strings.howToJoinDone || 'Spixi group chat is in your chats';
        jglyph.replaceWith(icon('check', { size: 18 }));
      });
      more.append(jb);
    }
    for (const l of linkList) more.append(linkRow({ ...l, onOpenLink, strings }));
  }

  return el;
}
