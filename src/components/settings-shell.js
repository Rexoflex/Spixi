/** The Account page: the photo and the name, the rows of the settings, and the page "Delete data". The pages behind
 * the rows are in settings-screens.js and settings-app.js; a row that needs a command of C# shows only with its
 * capability. Each row saves by itself, there is no need for Save: a name or a photo → ixian:save:<nickname> · the
 * theme → ixian:appearance:<0 system | 1 light | 2 dark> · the language → ixian:language:<code>. To switch the lock
 * off takes the password: the switch waits until C# has asked for it.
 * An async callback gets (payload, ctrl) with a one-shot ctrl. */
import { getStrings } from './strings-runtime.js';
import { icon } from './icons.js';
import { discGrad, spreadDiscs } from './disc.js';
import { createFlag } from './flags.js';
import { createAvatar } from './avatar.js';
import { createButton, setLoading } from './button.js';
import { createTopbar } from './topbar.js';
import { createBadge } from './badge.js';
// The code and the address are drawn by openAddressSheet, not here.
import { createModal, openModal } from './modal.js';
import { setOverlayOpts, dismissOverlay } from './overlay.js';
import { openAddressSheet } from './wallet-receive.js';
import { createSheet, openSheet, closeSheet } from './sheet.js';
import { onceCtrl } from './once-ctrl.js';

export const THEME_OPTIONS = [           // the numbers of ThemeAppearance (ThemeManager.cs)
  { value: 0, key: 'themeSystem', label: 'System' },
  { value: 1, key: 'themeLight', label: 'Light' },
  { value: 2, key: 'themeDark', label: 'Dark' },
];

function settingsLabel(text) {
  const l = document.createElement('h3');
  l.className = 'c-settings__label';
  l.textContent = text;
  return l;
}

/* the coloured tile of a row */
function settingsDisc(glyph, hue, grad) {
  const d = document.createElement('span');
  d.className = 'c-disc';
  /* The colours come from the order of the rows (spreadDiscs) or are set by hand; `hue` only where it means
   * something, 'error' for Delete data. */
  if (hue) d.dataset.hue = hue;
  d.dataset.glyph = glyph;   // small corrections for some glyphs (settings-shell.css)
  d.dataset.grad = String(grad || discGrad(glyph));
  /* A colour that is set by hand stays; spreadDiscs counts it and gives the others around it. */
  if (grad) d.dataset.gradPin = String(grad);
  d.append(icon(glyph, { size: 16 }));
  return d;
}

/* The state of the backup in words, for the row and for its page: { last: a finished date or null, dirtyCount:
 * number }. */
export function backupStatusParts(status = {}, strings = getStrings()) {
  const { last = null, dirtyCount = 0 } = status;
  if (!last) {
    return {
      text: strings.backupStatusNever || 'Not backed up yet',
      badgeType: 'warning', badgeLabel: strings.backupActionNeeded || 'Action needed',
    };
  }
  if (dirtyCount > 0) {
    return {
      text: (strings.backupStatusDirty || '{n} new contacts since last backup')
        .split('{n}').join(String(dirtyCount)),
      badgeType: 'info', badgeLabel: strings.backupUpdate || 'Update',
    };
  }
  return {
    text: (strings.backupStatusDate || 'Backed up · {date}').split('{date}').join(last),
    badgeType: null, badgeLabel: '',
  };
}

/* The note over a list of languages: the translations are partly made by machine, with a link to report a fault.
 * Returns the `note` for settingsOptionSheet, or undefined for English, for no known language, and with `hidden` (a
 * language whose pages are still English says that already).
 * onReport(code) → ixian:reportTranslation:<code>; without it there is no link. The code is the one that the page
 * holds, never text of a user. */
export const ENGLISH_LANG = 'en-us';
export function languageNote({ code, hidden = false, strings = getStrings(), onReport } = {}) {
  const c = String(code || '');
  if (!/^[a-z]{2}-[a-z]{2}$/.test(c) || c === ENGLISH_LANG || hidden) return undefined;
  return {
    text: strings.languageAiNote
      || 'Some text in this language was translated with AI and can contain errors. Tell us if you find one.',
    linkLabel: strings.languageReport || 'Report a translation problem',
    onLink: typeof onReport === 'function' ? () => onReport(c) : undefined,
  };
}

function buildOptsNote(note) {
  const box = document.createElement('div');
  box.className = 'c-settings__opts-note';
  box.setAttribute('role', 'note');
  const t = document.createElement('p');
  t.className = 'c-settings__opts-note-text';
  t.textContent = note.text;
  box.append(t);
  if (note.onLink && note.linkLabel) {
    const a = document.createElement('button');
    a.type = 'button';
    a.className = 'c-settings__opts-note-link';
    a.textContent = note.linkLabel;
    let busy = false;                             // two quick taps = one mail
    a.addEventListener('click', () => {
      if (busy) return;
      busy = true;
      setTimeout(() => { busy = false; }, 800);
      try { note.onLink(); } catch { /* a throw of the host stays in here */ }
    });
    box.append(a);
  }
  return box;
}

/* A sheet with one choice out of a list, used for the language also in the first start. Each pick is committed at
 * once, one at a time; a ring shows in the place of the check. */
export function settingsOptionSheet({ title, hint, note, options, current, host, strings = getStrings(), commit, onPicked, inline = false }) {
  const wrap = document.createElement('div');
  wrap.className = 'c-settings__opts';
  // A long list scrolls inside a sheet of limited height, with an indicator that is always seen. `inline` in a page it
  // does not scroll by itself: the page does.
  const longList = !inline && options.length > 6;
  if (longList) wrap.classList.add('c-settings__opts--scroll');
  wrap.setAttribute('role', 'radiogroup');
  wrap.setAttribute('aria-label', title);
  if (hint) {
    const h = document.createElement('p');
    h.className = 'c-settings__opts-hint';
    h.textContent = hint;
    wrap.append(h);
  }
  let inFlight = false;
  // `inline` stays on screen after a pick, so the check has to move.
  const optEls = new Map();
  const paintChecks = () => {
    for (const [v, el] of optEls) el.setAttribute('aria-checked', String(v === current));
  };
  for (const o of options) {
    const opt = document.createElement('button');
    opt.type = 'button';
    opt.className = 'c-settings__opt';
    opt.setAttribute('role', 'radio');
    opt.setAttribute('aria-checked', String(o.value === current));
    /* The place for a flag. createFlag decides between the emoji and a picture, because Windows has no flags in its
     * font. The place is there also when the flag is missing, else this one label would stand further left. A list
     * without flags (`o.flag` undefined) has no such place. */
    if (o.flag !== undefined && o.flag !== null) {
      const fl = document.createElement('span');
      fl.className = 'c-settings__opt-flag';
      fl.setAttribute('aria-hidden', 'true');
      const flagEl = createFlag(o.flag);
      if (flagEl) fl.append(flagEl);
      opt.append(fl);
    }
    /* `o.avatar` (an element) in front and `o.sub` (a second line) are optional; with one of them the row is higher. */
    const rich = o.avatar instanceof Element || (typeof o.sub === 'string' && o.sub !== '');
    if (rich) opt.classList.add('c-settings__opt--rich');
    if (o.avatar instanceof Element) {
      const av = document.createElement('span');
      av.className = 'c-settings__opt-avatar';
      av.setAttribute('aria-hidden', 'true');
      av.append(o.avatar);
      opt.append(av);
    }
    const lab = document.createElement('span');
    lab.className = 'c-settings__opt-label';
    lab.textContent = o.label;
    const status = document.createElement('span');
    status.className = 'c-settings__opt-status';
    const tick = icon('check', { size: 18 });
    tick.classList.add('c-settings__opt-check');
    status.append(tick);
    if (typeof o.sub === 'string' && o.sub !== '') {
      const text = document.createElement('span');
      text.className = 'c-settings__opt-text';
      const sub = document.createElement('span');
      sub.className = 'c-settings__opt-sub';
      sub.textContent = o.sub;                // text only
      text.append(lab, sub);
      opt.append(text, status);
    } else {
      opt.append(lab, status);
    }
    opt.addEventListener('click', () => {
      if (inFlight || o.value === current) return;
      inFlight = true;
      opt.dataset.loading = '';
      opt.setAttribute('aria-busy', 'true');
      const spinner = document.createElement('span');
      spinner.className = 'c-button__spinner';
      spinner.setAttribute('aria-hidden', 'true');
      status.append(spinner);
      const ctrl = onceCtrl(
        () => {
          if (inline) {
            // no sheet to close: move the check
            inFlight = false;
            opt.removeAttribute('aria-busy');
            delete opt.dataset.loading;
            spinner.remove();
            current = o.value;
            paintChecks();
          } else {
            closeSheet(sheet);
          }
          if (onPicked) onPicked(o);
        },
        (msg) => {
          inFlight = false;
          opt.removeAttribute('aria-busy');
          delete opt.dataset.loading;
          spinner.remove();
          if (onPicked) onPicked(null, msg);
        },
      );
      try {
        commit(o.value, ctrl);
      } catch (ex) {
        ctrl.fail();                          // a throw of the host counts as a fail: the ring and the latch go
      }
    });
    optEls.set(o.value, opt);
    wrap.append(opt);
  }
  /* The note stands above the list and not in it: a link is no radio button. The focus still goes to the chosen row
   * ([data-autofocus] in overlay.js). */
  const noteEl = note && note.text ? buildOptsNote(note) : null;
  if (noteEl) {
    const cur = optEls.get(current);
    if (cur) cur.dataset.autofocus = '';
  }
  const withNote = (el) => {
    if (!noteEl) return el;
    const box = document.createElement('div');
    box.className = 'c-settings__opts-box';
    box.append(noteEl, el);
    return box;
  };
  if (inline) return withNote(wrap);          // inside a page
  let content = wrap;
  if (longList) {
    content = document.createElement('div');
    content.className = 'c-settings__opts-frame';
    content.append(wrap);
    attachScrollIndicator(content, wrap);
  }
  content = withNote(content);
  const sheet = createSheet({ content, host, title, strings });
  if (longList) sheet.dataset.tall = '';
  openSheet(sheet);
  return sheet;
}

/* An indicator for a long list that is always seen and can be dragged: a browser shows its own only while it
 * scrolls. */
export function attachScrollIndicator(frame, scroller) {
  const track = document.createElement('span');
  track.className = 'c-scrollind';
  track.setAttribute('aria-hidden', 'true');
  const thumb = document.createElement('span');
  thumb.className = 'c-scrollind__thumb';
  track.append(thumb);
  frame.append(track);
  let thumbH = 0;
  const paint = () => {
    const ch = scroller.clientHeight;
    const sh = scroller.scrollHeight;
    const over = sh - ch > 1;
    if (over) frame.setAttribute('data-overflow', '');
    else frame.removeAttribute('data-overflow');
    if (!over) return;
    const th = track.clientHeight;
    thumbH = Math.min(th, Math.max(32, Math.round((th * ch) / sh)));
    const y = Math.round(((th - thumbH) * scroller.scrollTop) / (sh - ch));
    thumb.style.height = thumbH + 'px';
    thumb.style.transform = 'translateY(' + y + 'px)';
  };
  scroller.addEventListener('scroll', paint, { passive: true });
  if (typeof ResizeObserver === 'function') {
    const ro = new ResizeObserver(paint);
    ro.observe(scroller);
    ro.observe(track);
  }
  requestAnimationFrame(() => requestAnimationFrame(paint));
  setTimeout(paint, 320);
  let drag = null;
  thumb.addEventListener('pointerdown', (e) => {
    drag = { y: e.clientY, top: scroller.scrollTop };
    try { thumb.setPointerCapture(e.pointerId); } catch { /* an older engine */ }
    thumb.setAttribute('data-drag', '');
    e.preventDefault();
  });
  thumb.addEventListener('pointermove', (e) => {
    if (!drag) return;
    const room = track.clientHeight - thumbH;
    if (room <= 0) return;
    scroller.scrollTop = drag.top + ((e.clientY - drag.y) * (scroller.scrollHeight - scroller.clientHeight)) / room;
  });
  const end = () => { drag = null; thumb.removeAttribute('data-drag'); };
  thumb.addEventListener('pointerup', end);
  thumb.addEventListener('pointercancel', end);
  return { paint };
}

/* The keyboard of a group of pictures to choose from: the arrows move and select, Home and End, round the end,
 * mirrored in RTL. Only the chosen one is in the order of the Tab key. */
export function radioArrows(group) {
  group.addEventListener('keydown', (e) => {
    const kids = [...group.children];
    const i = kids.indexOf(e.target);
    if (i < 0 || e.altKey || e.ctrlKey || e.metaKey) return;
    const rtl = (group.closest('[dir]') || document.documentElement).getAttribute('dir') === 'rtl';
    const fwd = rtl ? 'ArrowLeft' : 'ArrowRight', back = rtl ? 'ArrowRight' : 'ArrowLeft';
    let n = -1;
    if (e.key === fwd || e.key === 'ArrowDown') n = (i + 1) % kids.length;
    else if (e.key === back || e.key === 'ArrowUp') n = (i - 1 + kids.length) % kids.length;
    else if (e.key === 'Home') n = 0;
    else if (e.key === 'End') n = kids.length - 1;
    if (n < 0) return;
    e.preventDefault();
    kids[n].focus();
    kids[n].click();
  });
}

/* The theme picker, one for Account → Theme and for Chat appearance: three small phones with a chat in them; System
 * shows light and dark along a diagonal. Their colours are fixed (--preview-*), because a picture of "dark" must be
 * dark in the light theme too.
 * commit(value, ctrl) at each pick, one at a time; the check moves on done(), and the picker stays open. */
function themeFace(mode) {
  const f = document.createElement('span');
  f.className = 'c-theme-pick__face';
  f.dataset.face = mode;
  for (const k of ['hd', 'r', 'r r2', 's', 's s2', 'cp']) {
    const x = document.createElement('i');
    x.className = k.split(' ').map((c) => 'c-theme-pick__' + c).join(' ');
    if (k === 'hd') { const a = document.createElement('b'); const t = document.createElement('i'); x.append(a, t); }
    f.append(x);
  }
  return f;
}
export function createThemePicker({ current, strings = getStrings(), commit, onPicked, labelledBy }) {
  const wrap = document.createElement('div');
  wrap.className = 'c-theme-pick';
  wrap.setAttribute('role', 'radiogroup');
  if (labelledBy) wrap.setAttribute('aria-labelledby', labelledBy);
  else wrap.setAttribute('aria-label', strings.theme || 'Theme');
  let inFlight = false;
  const tiles = [];
  const paint = () => {
    for (const t of tiles) {
      const on = t.dataset.value === String(current);
      t.setAttribute('aria-checked', String(on));
      t.tabIndex = on ? 0 : -1;
    }
  };
  for (const o of THEME_OPTIONS) {
    const mode = ['system', 'light', 'dark'][o.value];
    const tile = document.createElement('button');
    tile.type = 'button';
    tile.className = 'c-theme-pick__tile';
    tile.setAttribute('role', 'radio');
    tile.dataset.mode = mode;
    tile.dataset.value = String(o.value);
    const mini = document.createElement('span');
    mini.className = 'c-theme-pick__mini';
    mini.setAttribute('aria-hidden', 'true');
    if (mode === 'system') mini.append(themeFace('light'), themeFace('dark'));
    else mini.append(themeFace(mode));
    const check = document.createElement('span');
    check.className = 'c-theme-pick__check';
    check.append(icon('check', { size: 14 }));
    mini.append(check);
    const foot = document.createElement('span');
    foot.className = 'c-theme-pick__foot';
    const name = document.createElement('span');
    name.className = 'c-theme-pick__name';
    name.textContent = strings[o.key] || o.label;
    const status = document.createElement('span');
    status.className = 'c-theme-pick__status';
    foot.append(name, status);
    tile.append(mini, foot);
    tile.addEventListener('click', () => {
      if (inFlight || String(o.value) === String(current)) return;
      inFlight = true;
      tile.dataset.loading = '';
      tile.setAttribute('aria-busy', 'true');
      const spinner = document.createElement('span');
      spinner.className = 'c-button__spinner';
      spinner.setAttribute('aria-hidden', 'true');
      status.append(spinner);
      const settle = () => {
        inFlight = false;
        tile.removeAttribute('aria-busy');
        delete tile.dataset.loading;
        spinner.remove();
      };
      const ctrl = onceCtrl(
        () => { settle(); current = o.value; paint(); if (onPicked) onPicked(o); },
        (msg) => { settle(); if (onPicked) onPicked(null, msg); },
      );
      try {
        commit(o.value, ctrl);
      } catch (ex) {
        ctrl.fail();                           // a throw of the host counts as a fail
      }
    });
    tiles.push(tile);
    wrap.append(tile);
  }
  paint();
  radioArrows(wrap);
  /* The host sets the value without a commit: settings.html does it at each change of the theme, so that all pickers
   * show the same. */
  wrap.setThemeValue = (v) => { current = Number(v) === 1 || Number(v) === 2 ? Number(v) : 0; paint(); };
  return wrap;
}

export function settingsThemeSheet({ current, host, strings = getStrings(), commit, onPicked, inline = false }) {
  /* One line of explanation and the picker. The sheet is higher, because the phones are. */
  const wrap = document.createElement('div');
  wrap.className = 'c-theme-sheet';
  const lead = document.createElement('p');
  lead.className = 'c-theme-sheet__lead';
  lead.textContent = strings.themeLead || 'System follows your device’s light or dark setting.';   // shown on desktop too
  wrap.append(lead, createThemePicker({ current, strings, commit, onPicked }));
  if (inline) return wrap;                    // inside a page
  const sheet = createSheet({ content: wrap, host, title: strings.theme || 'Theme', strings });
  sheet.classList.add('c-sheet--theme');
  openSheet(sheet);
  return sheet;
}

export function createSettingsHub({
  name = '',                     // from C# (setNickname)
  address = '',                  // the own address
  avatarSrc = null,              // the own photo, from C# (loadAvatar)
  hasCustomAvatar = false,       // whether there is one to remove
  theme = 0,                     // a value of THEME_OPTIONS
  languages = [],                // [{ code, label, flag }]
  language = '',                 // the code of the language in use
  lockEnabled = false,
  paymentAuth = false,           // "Confirm payments"; only with its capability
  backup = {},                   // { last, dirtyCount } — see backupStatusParts
  version = '',                  // for the row About
  capabilities = {},             // { dev, downloads, contributors, changePassword, globalNotifications, securityTiers, readReceipts, typing, paymentAuth }
  host,
  onNickname,                    // (nick, ctrl) → ixian:save:<nick>
  onShare,                       // ({ address }): the host opens the share sheet
  onAddressInfo,                 // not used; some hosts still pass it
  onContacts,                    // opens the contacts
  onAvatarChange,                // (ctrl) — ixian:avatar picker; ctrl.done({ src })
  onAvatarRemove,                // (ctrl) — ixian:remove
  onTheme,                       // (index, ctrl) → ixian:appearance:<index>
  onLanguage,                    // (code, ctrl) — ixian:language:<code>
  onThemeNav,                    // optional; returns true when the host opens the theme itself,
                                 // as a page beside the list instead of a sheet
  onLanguageNav,                 // the same for the language
  onReportTranslation,           // (code) → ixian:reportTranslation:<code>
  onLock,                        // (next, ctrl); on = at once, off = after the password
  onPaymentAuth,                 // (next, ctrl); as the lock
  onChangePassword,              // opens the page for the password
  onChatAppearance,              // opens Chat appearance
  onNotifications,               // opens Notifications
  onSecurity,                    // opens Security level; its row needs the cap securityTiers, set by the demo only
  onPrivacy,                     // opens Privacy
  onIgnored,                     // opens Declined requests, where a user can allow a person again
  onBackup,                      // opens Backup
  onDownloads, onContributors, onDev,   // open their pages; each with its capability
  onAbout,                       // opens About
  onHowTo,                       // opens How to use
  onDanger,                      // opens Delete data
  onSave,                        // optional: a check in the top bar that saves all and leaves
                                 // (ixian:save). Without it each row saves by itself.
  onBack,                        // optional: the way back. As a tab the page has none; as a page
                                 // of its own it needs one, above all on a desktop, which has no back button. Without a
                                 // handler there is no button.
  strings = getStrings(),
} = {}) {
  const el = document.createElement('div');
  el.className = 'c-settings c-settings--hub c-account';   // .c-account sets the sizes of tiles and rows; the pages behind the rows have it too

  const topbar = createTopbar({
    // Without onBack the page is a tab, and its bar must look like the ones of the other tabs; 'view' is for a page
    // with a way back.
    variant: onBack ? 'view' : 'root', title: strings.account || 'Account', onBack,
    // An action of the bar is a glyph, so the word Save is its label.
    actions: onSave ? [{ icon: 'check', label: strings.save || 'Save', onClick: () => onSave() }] : [],
  });
  el.append(topbar);
  // setSettingsSaveVisible finds it by this mark
  const saveAct = topbar.querySelector('.c-topbar__actions button');
  if (saveAct) saveAct.dataset.save = '';

  // After a save that does not leave the page: the check says "Saved" for a moment and the live region tells it.
  el.showSaved = () => {
    live.textContent = strings.saved || 'Saved';
    const act = topbar.querySelector('.c-topbar__actions button');
    if (act) {
      act.setAttribute('data-saved', '');
      act.setAttribute('aria-label', strings.saved || 'Saved');
    }
    clearTimeout(el._savedTimer);
    el._savedTimer = setTimeout(() => {
      if (act) { act.removeAttribute('data-saved'); act.setAttribute('aria-label', strings.save || 'Save'); }
      live.textContent = '';
    }, 1600);
  };

  const body = document.createElement('div');
  body.className = 'c-settings__body u-scroll';
  el.append(body);

  const live = document.createElement('p');
  live.className = 'c-settings__live';
  live.setAttribute('aria-live', 'polite');
  el.append(live);

  const hostFor = () => host || el.closest('.demo-phone') || undefined;

  /* ——— the photo and the name ——— */
  const hero = document.createElement('div');
  hero.className = 'c-settings__hero';

  const avatarBtn = document.createElement('button');
  avatarBtn.type = 'button';
  avatarBtn.className = 'c-settings__avatar';
  avatarBtn.setAttribute('aria-label', strings.changePhoto || 'Change photo');
  let avatarEl = createAvatar({ src: avatarSrc, name, address, size: 80 });
  avatarBtn.append(avatarEl);
  const avatarEditDot = document.createElement('span');
  avatarEditDot.className = 'c-settings__avatar-edit';
  avatarEditDot.setAttribute('aria-hidden', 'true');
  avatarEditDot.append(icon('pencil', { size: 12 }));
  avatarBtn.append(avatarEditDot);
  const renderAvatar = () => {
    const next = createAvatar({ src: avatarSrc, name, address, size: 80 });
    avatarEl.replaceWith(next);
    avatarEl = next;
  };

  if (onAvatarChange || onAvatarRemove) {
    avatarBtn.addEventListener('click', () => {
      const wrap = document.createElement('div');
      wrap.className = 'c-settings__avatar-sheet';
      let inFlight = false;
      const option = (label, glyph, destructive, run) => {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'c-settings__avatar-option';
        if (destructive) b.dataset.destructive = '';
        b.append(icon(glyph, { size: 20 }), document.createTextNode(label));
        b.addEventListener('click', () => {
          if (inFlight) return;
          inFlight = true;
          b.setAttribute('aria-busy', 'true');
          const ctrl = onceCtrl(
            (payload) => {
              if (payload && 'src' in payload) { avatarSrc = payload.src; hasCustomAvatar = !!payload.src; }
              else { avatarSrc = null; hasCustomAvatar = false; }
              renderAvatar();
              closeSheet(sheet);
            },
            (msg) => {
              inFlight = false;
              b.removeAttribute('aria-busy');
              live.textContent = msg || strings.avatarFailed || 'Couldn’t update the photo.';
            },
          );
          try {
            run(ctrl);
          } catch (ex) {
            ctrl.fail();                       // a throw of the host counts as a fail
          }
        });
        wrap.append(b);
      };
      if (onAvatarChange) option(strings.choosePhoto || 'Choose photo', 'photo', false, onAvatarChange);
      // only when there is an own photo
      if (onAvatarRemove && hasCustomAvatar) option(strings.removePhoto || 'Remove photo', 'trash', true, onAvatarRemove);
      const sheet = createSheet({
        content: wrap, host: hostFor(),
        title: strings.profilePhoto || 'Profile photo', strings,
      });
      openSheet(sheet);
    });
  } else {
    avatarBtn.disabled = true;
  }
  hero.append(avatarBtn);

  const nameRow = document.createElement('div');
  nameRow.className = 'c-settings__name-row';
  const nameEl = document.createElement('span');
  nameEl.className = 'c-settings__name';
  nameEl.textContent = name;
  nameRow.append(nameEl);
  hero.append(nameRow);

  /* The nickname: an empty one gives an error and is not sent. */
  if (onNickname) {
    const pencil = createButton({
      type: 'text', size: 44, icon: icon('pencil', { size: 18 }),
      ariaLabel: strings.editNickname || 'Edit nickname',
      onClick: startNickEdit,
    });
    pencil.classList.add('c-settings__nick-edit');
    /* An empty block as wide as the pencil stands before the name, so that the name is in the middle and not the
     * pair. It shows and hides with the pencil. */
    const ghost = document.createElement('span');
    ghost.className = 'c-settings__nick-ghost';
    ghost.setAttribute('aria-hidden', 'true');
    nameRow.insertBefore(ghost, nameEl);
    nameRow.append(pencil);

    const nickErr = document.createElement('span');
    nickErr.className = 'c-settings__nick-error';
    nickErr.setAttribute('role', 'alert');
    nickErr.hidden = true;
    hero.append(nickErr);

    function startNickEdit() {
      if (nameRow.querySelector('.c-settings__nick-input')) return;
      nickErr.hidden = true;
      const input = document.createElement('input');
      input.className = 'c-settings__nick-input';
      input.type = 'text';
      input.value = name;
      input.setAttribute('aria-label', strings.nickname || 'Nickname');
      nameEl.hidden = true;
      pencil.hidden = true;
      ghost.hidden = true;
      nameRow.insertBefore(input, nameEl);
      input.focus();
      let closed = false;
      let committing = false;                 // Enter disables the field, blur follows and would save again
      const closeEdit = () => {
        if (closed) return;
        closed = true;
        input.remove();
        nameEl.hidden = false;
        pencil.hidden = false;
        ghost.hidden = false;
      };
      const showErr = (msg) => {
        committing = false;
        input.disabled = false;
        nickErr.textContent = msg;
        nickErr.hidden = false;
        input.focus();
      };
      const commit = () => {
        if (closed || committing) return;
        const nick = input.value.trim();
        if (nick === name) { closeEdit(); return; }
        if (!nick) {                          // a nickname cannot be empty
          showErr(strings.nicknameEmpty || 'Enter a nickname. It’s how contacts see you.');
          return;
        }
        committing = true;
        input.disabled = true;
        const ctrl = onceCtrl(
          () => {
            name = nick;
            nameEl.textContent = name;
            closeEdit();
            pencil.focus();                   // the focus stays in the page
          },
          (msg) => showErr(msg || strings.nicknameFailed || 'Couldn’t save the nickname.'),
        );
        try {
          onNickname(nick, ctrl);
        } catch (ex) {
          ctrl.fail();                        // a throw of the host counts as a fail
        }
      };
      input.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') { e.preventDefault(); commit(); }
        else if (e.key === 'Escape') {
          e.stopPropagation();
          if (committing) return;             // no way out while the answer is open
          closeEdit();
          pencil.focus();
        }
      });
      input.addEventListener('blur', commit);
    }
  }

  /* The header has the photo and the name only. The address stands in its own row below, "My address", which opens
   * the sheet with the code, the address, Copy and Share. */
  body.append(hero);

  /* ——— a row: tile and label · value · chevron ——— */
  const settingRow = ({ glyph, hue, grad, label, value = '', sub = '', badgeSlot = false, onClick, cls, key }) => {
    const section = document.createElement('div');
    section.className = 'c-settings__section';
    const row = document.createElement(onClick ? 'button' : 'div');
    if (onClick) row.type = 'button';
    row.className = 'c-settings__row' + (onClick ? '' : ' c-settings__row--static') + (cls ? ' ' + cls : '');
    if (key) row.dataset.settingKey = key;
    /* A row with a second line is higher (data-row="stacked", --row-h-stacked). The row for the backup has a class
     * with its own height. */
    if (sub && !cls) row.dataset.row = 'stacked';
    const lab = document.createElement('span');
    lab.className = 'c-settings__row-label' + (sub ? ' c-settings__row-label--stack' : '');
    if (sub) {
      const top = document.createElement('span');
      top.className = 'c-settings__row-top';
      top.append(settingsDisc(glyph, hue, grad), document.createTextNode(label));
      const s = document.createElement('span');
      s.className = 'c-settings__row-sub';
      s.textContent = sub;
      lab.append(top, s);
    } else {
      lab.append(settingsDisc(glyph, hue, grad), document.createTextNode(label));
    }
    row.append(lab);
    const val = document.createElement('span');
    val.className = 'c-settings__row-value';
    val.textContent = value;
    row.append(val);
    let badge = null;
    if (badgeSlot) {
      badge = document.createElement('span');
      badge.className = 'c-settings__backup-badge';
      row.append(badge);
    }
    if (onClick) {
      row.append(icon('chevron-right', { size: 18 }));
      row.addEventListener('click', onClick);
    }
    section.append(row);
    return { section, row, val, sub: lab.querySelector('.c-settings__row-sub'), badge };
  };

  const group = (labelText) => {
    const wrap = document.createElement('div');
    wrap.className = 'c-settings__groupwrap';
    if (labelText) wrap.append(settingsLabel(labelText));
    const card = document.createElement('div');
    card.className = 'c-settings__group';
    wrap.append(card);
    return { wrap, card };
  };

  /* A switch that guards something: the lock, and "Confirm payments". On counts at once and goes back on fail. Off
   * waits, still on and aria-busy, until C# has asked for the password: nobody may weaken the protection without it.
   * A throw of the host counts as a fail. */
  const authSwitchRow = ({ glyph, hue, label, sub, checked, failMsg, onToggle }) => {
    const section = document.createElement('div');
    section.className = 'c-settings__section';
    const row = document.createElement('div');
    row.className = 'c-settings__row c-settings__row--static';
    row.dataset.row = 'switch';   // a row with a switch is 56 px high, one that opens a page 48 px
    if (sub) row.dataset.stack = '';   // a second line makes it higher (settings-shell.css)
    const lab = document.createElement('span');
    lab.className = 'c-settings__row-label' + (sub ? ' c-settings__row-label--stack' : '');
    if (sub) {
      const top = document.createElement('span');
      top.className = 'c-settings__row-top';
      top.append(settingsDisc(glyph, hue), document.createTextNode(label));
      const s = document.createElement('span');
      s.className = 'c-settings__row-sub';
      s.textContent = sub;
      lab.append(top, s);
    } else {
      lab.append(settingsDisc(glyph, hue), document.createTextNode(label));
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
      let ctrl;
      if (next) {
        toggle.setAttribute('aria-checked', 'true');         // on at once
        ctrl = onceCtrl(
          () => { inFlight = false; },
          (msg) => {
            toggle.setAttribute('aria-checked', 'false');    // back
            live.textContent = msg || failMsg;
            inFlight = false;
          },
        );
      } else {
        toggle.setAttribute('aria-busy', 'true');            // waits for the password
        ctrl = onceCtrl(
          () => {
            toggle.removeAttribute('aria-busy');
            toggle.setAttribute('aria-checked', 'false');    // C# says that the lock is off
            inFlight = false;
          },
          (msg) => {
            toggle.removeAttribute('aria-busy');             // no password: it stays on
            if (msg) live.textContent = msg;
            inFlight = false;
          },
        );
      }
      try {
        onToggle(next, ctrl);
      } catch (ex) {
        ctrl.fail();                                         // a throw of the host counts as a fail
      }
    });
    row.append(lab, toggle);
    section.append(row);
    return section;
  };

  /* ——— the first group, without a title: my address and my contacts are no settings ——— */
  const me = group();
  /* A second line only where it says more than the title. No row may need three lines in a column of 360 px. */

  /* "My address" stands above Contacts and says what it is for. It is the only way from this page to the sheet with
   * the address. */
  if (address) {
    const ar = settingRow({
      glyph: 'qrcode',
      label: strings.myAddressRow || 'My address',
      sub: strings.myAddressRowSub || 'How people add you',   // short enough for one line
      key: 'address',
      onClick: () => openAddressSheet({
        address, strings, host: hostFor(),
        name, avatar: avatarSrc,
        onShare: onShare ? (p) => onShare({ address: p.address }) : undefined,
      }),
    });
    const arBtn = ar.section.querySelector('.c-settings__row');
    if (arBtn) arBtn.setAttribute('aria-haspopup', 'dialog');   // it opens a dialog
    me.card.append(ar.section);
  }

  /* The contacts, also from here. Without a handler there is no row. */
  if (onContacts) me.card.append(settingRow({
    glyph: 'users',
    label: strings.contacts || 'Contacts', key: 'contacts',
    onClick: () => onContacts(),
  }).section);

  if (me.card.childElementCount) body.append(me.wrap);

  /* ——— preferences ——— */
  const prefs = group(strings.preferences || 'Preferences');

  if (onTheme) {
    const themeLabelFor = (v) => {
      const o = THEME_OPTIONS.find((x) => x.value === v) || THEME_OPTIONS[0];
      return strings[o.key] || o.label;
    };
    const t = settingRow({
      glyph: 'sun-moon', label: strings.theme || 'Theme', key: 'theme',
      value: themeLabelFor(theme),
      onClick: () => { if (onThemeNav && onThemeNav()) return; settingsThemeSheet({
        current: theme, host: hostFor(), strings,
        commit: (v, ctrl) => onTheme(v, ctrl),
        onPicked: (o, msg) => {
          if (!o) { live.textContent = msg || strings.themeFailed || 'Couldn’t change the theme.'; return; }
          theme = o.value;
          t.val.textContent = strings[o.key] || o.label;
          live.textContent = (strings.theme || 'Theme') + ': ' + (strings[o.key] || o.label);
        },
      }); },
    });
    prefs.card.append(t.section);
  }

  if (onLanguage && languages.length) {
    const langLabelFor = (code) => (languages.find((l) => l.code === code) || {}).label || code;
    const lg = settingRow({
      glyph: 'world',
      label: strings.language || 'Language', key: 'language',
      value: langLabelFor(language),
      onClick: () => { if (onLanguageNav && onLanguageNav()) return; settingsOptionSheet({
        title: strings.language || 'Language',
        note: languageNote({ code: language, strings, onReport: onReportTranslation }),
        options: languages.map((l) => ({ value: l.code, label: l.label, flag: l.flag })),
        current: language, host: hostFor(), strings,
        commit: (code, ctrl) => onLanguage(code, ctrl),
        onPicked: (o, msg) => {
          if (!o) { live.textContent = msg || strings.languageFailed || 'Couldn’t change the language.'; return; }
          language = o.value;
          lg.val.textContent = o.label;
          live.textContent = (strings.language || 'Language') + ': ' + o.label;
        },
      }); },
    });
    prefs.card.append(lg.section);
  }

  if (onChatAppearance) prefs.card.append(settingRow({
    glyph: 'palette',
    label: strings.chatAppearance || 'Chat appearance', key: 'chatappearance',
    // A second line only where the title does not say what is inside.
    sub: strings.chatAppearanceSub || 'Background and text size',   // says what both themes have
    onClick: () => onChatAppearance(),
  }).section);

  if (capabilities.globalNotifications && onNotifications) prefs.card.append(settingRow({
    glyph: 'bell',
    label: strings.notifications || 'Notifications', key: 'notifications',
    sub: strings.notificationsSub || 'Sounds and ringtone',
    onClick: () => onNotifications(),
  }).section);

  if (prefs.card.childElementCount) body.append(prefs.wrap);

  /* ——— security & privacy (lock · tiers · privacy · backup nudge) ——— */
  const sec = group(strings.securityPrivacy || 'Security & privacy');

  /* The lock: on at once, off after the password. */
  if (onLock) sec.card.append(authSwitchRow({
    glyph: 'lock',
    label: strings.appLock || 'App lock',
    sub: strings.appLockSub || 'Password on app open',
    checked: lockEnabled,
    failMsg: strings.lockFailed || 'Couldn’t turn on the app lock.',
    onToggle: onLock,
  }));

  /* "Confirm payments": ask for the password or the finger before a payment goes out. Only with its capability. The
   * switch is a wish of the user; C# must hold to it, the page only sends an intent. */
  if (capabilities.paymentAuth && onPaymentAuth) sec.card.append(authSwitchRow({
    glyph: 'wallet',
    label: strings.paymentAuth || 'Confirm payments',
    sub: strings.paymentAuthSub || 'Verify each payment',
    checked: paymentAuth,
    failMsg: strings.paymentAuthFailed || 'Couldn’t turn on payment confirmation.',
    onToggle: onPaymentAuth,
  }));

  /* The password of Spixi. An app that does not know the command sends no capability, and the row is not there. */
  // `key` lets the page mark the row whose page stands beside the list.
  if (capabilities.changePassword && onChangePassword) sec.card.append(settingRow({
    glyph: 'key', key: 'encpass',
    label: strings.changePassword || 'Change Spixi password',
    sub: strings.changePasswordSub || 'Unlocks Spixi and your wallet',
    onClick: () => onChangePassword(),
  }).section);

  if (capabilities.securityTiers && onSecurity) sec.card.append(settingRow({
    glyph: 'user-cog',
    label: strings.securityLevel || 'Security level',
    onClick: () => onSecurity(),
  }).section);

  /* `mediaAutoload` is a capability of the page itself: that switch needs no C#. The test names every row that the
   * Privacy page can have, so that it never opens empty. */
  if ((capabilities.readReceipts || capabilities.typing || capabilities.mediaAutoload) && onPrivacy) sec.card.append(settingRow({
    glyph: 'eye-off', key: 'privacy',
    label: strings.privacy || 'Privacy',
    sub: strings.privacySub || 'Read receipts, typing, online status and media',
    onClick: () => onPrivacy(),
  }).section);

  /* Declined requests: C# drops a request from a person whom the user declined (SRequestIgnore), and here he can
   * allow it again. Without the capability no row. */
  if (capabilities.ignoredRequests && onIgnored) sec.card.append(settingRow({
    glyph: 'user-cancel', key: 'ignored',
    label: strings.declinedRequests || 'Declined requests',
    onClick: () => onIgnored(),
  }).section);

  /* the backup: its second line and its badge remind the user */
  if (onBackup) {
    const b = settingRow({
      glyph: 'file-export',
      label: strings.backup || 'Backup',
      sub: ' ', badgeSlot: true, cls: 'c-settings__row--backup', key: 'backup',
      onClick: () => onBackup(),
    });
    // setBackupStatus and the stylesheet find the line by this class
    b.sub.classList.add('c-settings__backup-sub');
    sec.card.append(b.section);
    el._backupBits = { subEl: b.sub, badgeSlot: b.badge, strings };   // for setBackupStatus
    setBackupStatus(el, backup);
  }

  if (sec.card.childElementCount) body.append(sec.wrap);

  /* ——— app ——— */
  const app = group(strings.app || 'App');
  /* How to use and About need no C#, so they are always there. */
  if (onHowTo) app.card.append(settingRow({
    glyph: 'book', grad: 2, label: strings.howToUse || 'How to use Spixi',   /* colour set by hand */
    key: 'howto', sub: strings.howToUseSub || 'Chats, payments and apps',
    onClick: () => onHowTo(),
  }).section);
  if (onAbout) app.card.append(settingRow({
    glyph: 'info-circle', grad: 7, label: strings.about || 'About', key: 'about',   /* the blue of its own header */
    sub: strings.aboutSub || 'Links and legal',
    onClick: () => onAbout(),
  }).section);
  /* Downloads and Contributors: each with its capability, which the page sets itself. C# sends only downloadsInline,
   * which says where Downloads opens. */
  if (capabilities.downloads && onDownloads) app.card.append(settingRow({
    glyph: 'download', grad: 4, label: strings.downloads || 'Downloads', key: 'downloads',   /* colour set by hand */
    onClick: () => onDownloads(),
  }).section);
  if (capabilities.contributors && onContributors) app.card.append(settingRow({
    glyph: 'award', grad: 9, label: strings.contributors || 'Contributors',   /* the violet of its own header */
    key: 'contributors',
    onClick: () => onContributors(),
  }).section);
  if (capabilities.dev && onDev) app.card.append(settingRow({
    glyph: 'code', label: strings.developer || 'Developer', key: 'dev',
    onClick: () => onDev(),
  }).section);
  if (version) app.card.append(settingRow({
    glyph: 'versions', label: strings.version || 'Version', value: version,
  }).section);
  if (app.card.childElementCount) body.append(app.wrap);

  /* ——— Delete data: the one row with a red tile ——— */
  if (onDanger) {
    const dz = group();
    dz.card.append(settingRow({
      glyph: 'trash', hue: 'error', label: strings.deleteData || 'Delete data…',
      key: 'danger', sub: strings.deleteDataSub || 'Chats, contacts or account',
      onClick: () => onDanger(),
    }).section);
    body.append(dz.wrap);
  }

  spreadDiscs(el);   // two tiles side by side never have the same colour
  return el;
}

/* Shows Save only while something is not saved. The page knows when, and calls this at each change. Nothing happens
 * without onSave. */
export function setSettingsSaveVisible(hub, visible) {
  const b = hub.querySelector('.c-topbar__actions button[data-save]');
  if (b) b.hidden = !visible;
}

/* The state of the backup in its row; the badge is the reminder. */
export function setBackupStatus(hub, status = {}) {
  const bits = hub._backupBits;
  if (!bits) return;
  const parts = backupStatusParts(status, bits.strings);
  bits.subEl.textContent = parts.text;
  bits.badgeSlot.replaceChildren();
  if (parts.badgeType) {
    bits.badgeSlot.append(createBadge({ type: parts.badgeType, weight: 'tonal', label: parts.badgeLabel }));
  }
}

/** Delete data. "Free up space" has quiet rows (the chats, the downloads), "Danger zone" a card with a red edge (the
 * whole account). Each asks in a dialog that locks while it works. The password for the account is asked by C#: the
 * dialog here only keeps the user from doing it by accident. */
/** The question before something is deleted: Cancel has the focus, nothing closes the dialog while it works, Confirm
 * works once, a throw of the host counts as a fail. Downloads uses it too. */
export function settingsConfirm({ title, bodyText, confirmLabel, host, strings = getStrings(), run }) {
  let inFlight = false;
  const extra = document.createElement('div');
  // Each such question says in a line of its own that it cannot be undone.
  const warn = document.createElement('p');
  warn.className = 'c-settings-danger__confirm-warn';
  warn.append(icon('alert-square-rounded', { size: 18 }),
    document.createTextNode(strings.cannotUndo || 'This action cannot be undone.'));
  const err = document.createElement('p');
  err.className = 'c-settings-danger__confirm-error';
  err.setAttribute('role', 'alert');
  err.hidden = true;
  extra.append(warn, err);
  const modal = createModal({
    title, body: bodyText, content: extra, role: 'alertdialog', host,
    actions: [
      { label: strings.cancel || 'Cancel', type: 'text', autofocus: true,
        onClick: () => (inFlight ? false : undefined) },
      {
        label: confirmLabel, type: 'fill', intent: 'destructive',
        onClick: () => {
          if (inFlight) return false;
          inFlight = true;
          err.hidden = true;
          const btns = modal.querySelectorAll('.c-modal__actions .c-button');
          const confirmBtn = btns[btns.length - 1];
          setLoading(confirmBtn, true);
          setOverlayOpts(modal, { escDismiss: false, lightDismiss: false });
          const fail = (msg) => {
            inFlight = false;
            setLoading(confirmBtn, false);
            setOverlayOpts(modal, { escDismiss: true });
            err.textContent = msg || strings.actionFailed || 'Something went wrong. Try again.';
            err.hidden = false;
            confirmBtn.focus();
          };
          try {
            run(onceCtrl(() => dismissOverlay(modal), fail));
          } catch (ex) {
            fail();
          }
          return false;                    // only ctrl.done closes it
        },
      },
    ],
    strings,
  });
  openModal(modal);
  return modal;
}

export function createSettingsDanger({
  host,
  onBack,
  onDeleteHistory,               // (ctrl) → ixian:deleteh; C# asks for the password
  onDeleteDownloads,             // (ctrl) — ixian:deleted
  onDeleteAccount,               // (ctrl) → ixian:deletea; C# asks for the password
  onDeleteWallet,                // (ctrl) → ixian:delete; no card uses it today, see below
  strings = getStrings(),
} = {}) {
  const el = document.createElement('div');
  el.className = 'c-settings-danger';
  el.append(createTopbar({ variant: 'view', title: strings.deleteData || 'Delete data…', onBack }));

  const body = document.createElement('div');
  body.className = 'c-settings-danger__body u-scroll';
  el.append(body);

  const hostFor = () => host || el.closest('.demo-phone') || undefined;

  const confirmAction = (opts) => settingsConfirm({ ...opts, host: hostFor(), strings });

  /* the quiet rows */
  const quietWrap = document.createElement('div');
  quietWrap.className = 'c-settings__groupwrap';
  quietWrap.append(settingsLabel(strings.freeUpSpace || 'Free up space'));
  const quiet = document.createElement('div');
  quiet.className = 'c-settings__group';
  quietWrap.append(quiet);
  /* The glyph says WHAT goes, the title says "Delete": messages on blue for the chats, an arrow on green for the
   * downloads (--dd-tile-*). */
  const quietRow = (label, sub, buildOpts, glyph = 'trash', tile = '') => {
    const section = document.createElement('div');
    section.className = 'c-settings__section';
    const row = document.createElement('button');
    row.type = 'button';
    row.className = 'c-settings__row';
    const lab = document.createElement('span');
    lab.className = 'c-settings__row-label c-settings__row-label--stack';
    const top = document.createElement('span');
    top.className = 'c-settings__row-top';
    const disc = document.createElement('span');
    disc.className = 'c-disc';
    if (tile) disc.dataset.ddTile = tile;   // the colour for this kind of data
    else disc.dataset.hue = 'neutral';      // a row without a kind
    disc.append(icon(glyph, { size: 16 }));
    top.append(disc, document.createTextNode(label));
    const s = document.createElement('span');
    s.className = 'c-settings__row-sub';
    s.textContent = sub;
    lab.append(top, s);
    row.append(lab, icon('chevron-right', { size: 18 }));
    row.addEventListener('click', () => confirmAction(buildOpts()));
    section.append(row);
    quiet.append(section);
  };

  if (onDeleteHistory) quietRow(
    strings.deleteAllHistory || 'Delete all chat history',
    strings.deleteHistorySub || 'Messages go from this device. Contacts keep theirs.',
    () => ({
      title: strings.deleteAllHistoryTitle || 'Delete all chat history?',
      bodyText: strings.deleteAllHistoryBody || 'Every conversation is removed from this device.',
      confirmLabel: strings.deleteConfirm || 'Delete',
      run: (ctrl) => onDeleteHistory(ctrl),
    }),
    'messages', 'history',
  );
  if (onDeleteDownloads) quietRow(
    strings.deleteDownloads || 'Delete downloads',
    strings.deleteDownloadsSub || 'Files received in chats go from this device.',
    () => ({
      title: strings.deleteDownloadsTitle || 'Delete downloads?',
      bodyText: strings.deleteDownloadsBody || 'Received files are removed from this device. Senders keep theirs.',
      confirmLabel: strings.deleteConfirm || 'Delete',
      run: (ctrl) => onDeleteDownloads(ctrl),
    }),
    'download', 'downloads',
  );
  if (quiet.childElementCount) body.append(quietWrap);

  /* the card with the red edge */
  const heavyWrap = document.createElement('div');
  heavyWrap.className = 'c-settings__groupwrap';
  heavyWrap.append(settingsLabel(strings.dangerZone || 'Danger zone'));
  body.append(heavyWrap);
  const heavy = document.createElement('div');
  heavy.className = 'c-settings-danger__cards';
  heavyWrap.append(heavy);
  const card = (title, sub, buildOpts) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'c-settings-danger__card';
    const t = document.createElement('span');
    t.className = 'c-settings-danger__card-title';
    /* what goes: the account */
    t.append(icon('user-circle', { size: 20 }), document.createTextNode(title));
    const s = document.createElement('span');
    s.className = 'c-settings-danger__card-sub';
    s.textContent = sub;
    b.append(t, s);
    b.addEventListener('click', () => confirmAction(buildOpts()));
    heavy.append(b);
  };

  /* One way to delete everything: "Delete account" also removes the wallet and opens the first page. The words list
   * what goes, and say that without the backup file AND the password nobody can bring it back. onDeleteWallet has no
   * card; older callers still pass it. */
  if (onDeleteAccount) card(
    strings.deleteAccount || 'Delete account',
    strings.deleteAccountSub || 'Removes everything from this device: wallet, contacts, chats, files and settings.',
    () => ({
      title: strings.deleteAccountTitle || 'Delete this account?',
      bodyText: strings.deleteAccountBody || 'Your wallet, contacts, chat history, files and settings are removed from this device. Without your backup file AND your password nobody can recover the account. Spixi asks you to confirm with your PIN, then shows the welcome screen.',
      confirmLabel: strings.deleteAccountConfirm || 'Delete account',
      run: (ctrl) => onDeleteAccount(ctrl),
    }),
  );

  return el;
}
