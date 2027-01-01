/** The page of one mini app, before and after it is installed: picture, name, screenshots, description, what it may
 * do, details, and the button at the foot. An installed app has its Open button at the top and Uninstall at the end.
 * createAppDetails({ app, strings, host, onInstall, onUninstall, onLaunch, onReport, onInstalled, onCopyUrl,
 * beforeInstall }). onInstall(app, { done, fail }) runs the install and then calls one of the two.
 * beforeInstall(app, { install, confirm, settle }) comes first when it is given: install() goes on, confirm() asks
 * the user, settle() ends the wait without either.
 * Names, texts and pictures come from the maker of the app. */
import { getStrings } from './strings-runtime.js';
import { createAppIcon } from './apps-icon.js';
import { hashHue, safeImageSrc } from './avatar.js';
import { createButton, setLoading, setSuccess } from './button.js';
import { createChip } from './chip.js';
import { createBadge } from './badge.js';
import { createModal, openModal } from './modal.js';
import { showToast } from './toast.js';
import { unfold } from './unfold.js';
import { icon } from './icons.js';

const APP_CAP_LABELS = {
  MultiUser: 'Multi-user',
  Authentication: 'Sign in as you',
  TransactionSigning: 'Sign transactions',
  RegisteredNamesManagement: 'Manage names',
  Storage: 'Local storage',
};
const APP_CAP_EXPLAIN = {
  MultiUser: 'Runs shared sessions so you can use this app together with friends.',
  Authentication: 'Can prove who you are to this app using your Spixi identity, without a password.',
  TransactionSigning: 'Can ask you to approve IXI payments. You always confirm each one yourself.',
  RegisteredNamesManagement: 'Can read and manage your registered Ixian names.',
  Storage: 'Can save data on your device so it remembers things between sessions.',
};

function normalizeCaps(caps) {
  let arr = [];
  if (Array.isArray(caps)) arr = caps.slice();
  else if (typeof caps === 'string') arr = caps.split(',').map((s) => s.trim());
  else if (caps && typeof caps === 'object') arr = Object.keys(caps).filter((k) => caps[k]);
  return arr.filter((c) => c && c !== 'SingleUser');
}
function capLabel(c, strings) { return strings['cap_' + c] || APP_CAP_LABELS[c] || c; }
function capExplain(c, strings) { return strings['capx_' + c] || APP_CAP_EXPLAIN[c] || ''; }

/** The large picture at the top; without one the icon of the app, blurred, on its own colour. */
function appHero(app) {
  const hero = document.createElement('div');
  hero.className = 'c-app-hero';
  /* The address of the picture comes from a list of apps. safeImageSrc lets a web address through and nothing else
   * that is odd; a refused one shows the colour. */
  const coverSrc = safeImageSrc(app.cover, { allowRemote: true });
  if (coverSrc) {
    const art = document.createElement('img');
    art.className = 'c-app-hero__art';
    art.src = coverSrc; art.alt = '';
    hero.append(art);
  } else {
    const hue = hashHue(app.name || 'app');
    hero.dataset.placeholder = '';
    hero.style.setProperty('--ai-h1', hue);
    hero.style.setProperty('--ai-h2', (hue + 40) % 360);
    if (app.icon) {                              // the icon over the colour
      const art = document.createElement('img');
      art.className = 'c-app-hero__art';
      art.dataset.blur = '';
      art.src = app.icon; art.alt = '';
      hero.append(art);
    }
  }
  const scrim = document.createElement('div');
  scrim.className = 'c-app-hero__scrim';
  hero.append(scrim);
  return hero;
}

/** A part with its title. */
function detailsSection(title) {
  const sec = document.createElement('section');
  sec.className = 'c-app-details__section';
  if (title) {
    const h = document.createElement('h2');
    h.className = 'c-app-details__sectiontitle';
    h.textContent = title;
    sec.append(h);
  }
  return sec;
}

/** The screenshots, to scroll sideways. Null when none is left after the test of their addresses. */
function screenshotStrip(shots, strings) {
  /* First refuse, then count, so that "Screenshot 2 / 3" is right. */
  const ok = (Array.isArray(shots) ? shots : [])
    .map((src) => safeImageSrc(src, { allowRemote: true }))
    .filter(Boolean);
  if (!ok.length) return null;
  const sec = detailsSection(strings.preview || 'Preview');
  const strip = document.createElement('div');
  strip.className = 'c-app-shots';
  strip.setAttribute('role', 'region');                  // a name for a screen reader
  strip.tabIndex = 0;                                    // so that the arrow keys scroll it
  strip.setAttribute('aria-label', strings.preview || 'Preview');
  ok.forEach((src, i) => {
    const img = document.createElement('img');
    img.className = 'c-app-shots__item';
    img.loading = 'lazy';
    img.src = src;
    img.alt = (strings.screenshot || 'Screenshot') + ' ' + (i + 1) + ' / ' + ok.length;
    strip.append(img);
  });
  sec.append(strip);
  return sec;
}

/** "More mini apps": small tiles that open the page of another app. */
function relatedStrip(related, strings, onOpen) {
  const sec = detailsSection(strings.moreApps || 'More mini apps');
  const strip = document.createElement('div');
  strip.className = 'c-app-related';
  for (const rel of related) {
    // plain buttons: another role would hide that they can be pressed
    const tile = document.createElement('button');
    tile.type = 'button';
    tile.className = 'c-app-related__item';
    tile.append(createAppIcon({ src: rel.icon, name: rel.name, size: 56 }));
    const nm = document.createElement('span');
    nm.className = 'c-app-related__name';
    nm.textContent = rel.name || '';
    tile.append(nm);
    if (onOpen) tile.addEventListener('click', () => onOpen(rel));
    strip.append(tile);
  }
  sec.append(strip);
  return sec;
}

/** What the app may do, as chips. With `explain` a tap shows a line that says it in plain words. */
function capChips(caps, strings, { explain = false, reserve = false } = {}) {
  const wrap = document.createElement('div');
  wrap.className = 'c-app-caps';
  const row = document.createElement('div');
  row.className = 'c-app-caps__row';
  let line;
  // In a dialog the line has its place from the start (`reserve`), so that the dialog does not change its size.
  if (explain) {
    line = document.createElement('p');
    line.className = 'c-app-caps__explain';
    line.setAttribute('role', 'status');                 // a screen reader hears the line
    if (reserve) line.dataset.reserve = '';
  }
  for (const c of caps) {
    if (explain) {
      row.append(createChip({
        label: capLabel(c, strings), icon: 'shield-lock', size: 'small',
        onClick: () => { line.textContent = capExplain(c, strings); },
      }));
    } else {
      row.append(createChip({ label: capLabel(c, strings), icon: 'shield-lock', size: 'small', readonly: true }));
    }
  }
  wrap.append(row);
  if (explain) wrap.append(line);
  return wrap;
}

export function createAppDetails({ app = {}, strings = getStrings(), host, onInstall, onUninstall, onLaunch, onLaunchMulti, onReport, onInstalled, onCopyUrl, onOpen, beforeInstall = null } = {}) {
  const el = document.createElement('div');
  el.className = 'c-app-details';
  const caps = normalizeCaps(app.capabilities);

  /* the picture and the name over its edge */
  el.append(appHero(app));
  const header = document.createElement('div');
  header.className = 'c-app-details__header';
  header.append(createAppIcon({ src: app.icon, name: app.name, size: 72 }));
  const htext = document.createElement('div');
  htext.className = 'c-app-details__heading';
  const name = document.createElement('h1');
  name.className = 'c-app-details__name';
  name.textContent = app.name || '';
  htext.append(name);
  const pubrow = document.createElement('div');
  pubrow.className = 'c-app-details__pubrow';
  const publisher = app.publisher || app.creator;   // a list calls it `creator`, the page of an installed app `publisher`
  if (publisher) {
    const pub = document.createElement('span');
    pub.className = 'c-app-details__publisher';
    pub.textContent = publisher;
    pubrow.append(pub);
  }
  if (app.verified) pubrow.append(createBadge({ label: strings.verified || 'Verified', type: 'accent', icon: 'checks' }));
  htext.append(pubrow);
  header.append(htext);
  if (app.installed) {
    // installed: Open at the top, no bar at the foot
    const openPill = createButton({ label: strings.openApp || 'Open', type: 'fill', size: 44,
      icon: icon('player-play', { size: 18 }), onClick: () => { if (onLaunch) onLaunch(app); } });
    openPill.classList.add('c-app-details__openpill');
    header.append(openPill);
    /* An app for one and for several users has a second button: start it with a contact. */
    if (app.hasMultiUser && app.hasSingleUser && onLaunchMulti) {
      /* Only an icon: a second button with a text would leave no room for the name on a phone. Its label has the
       * words. */
      const invitePill = createButton({ type: 'outline', size: 44,
        icon: icon('user-plus', { size: 18 }),
        ariaLabel: strings.launchInvite || 'Invite a contact',
        onClick: () => onLaunchMulti(app) });
      invitePill.title = strings.launchInvite || 'Invite a contact';
      invitePill.classList.add('c-app-details__openpill');
      header.append(invitePill);
    }
  }
  el.append(header);

  /* screenshots */
  if (Array.isArray(app.screenshots) && app.screenshots.length) {
    // null when every address was refused
    const shotSec = screenshotStrip(app.screenshots, strings);
    if (shotSec) el.append(shotSec);
  }

  /* the description, cut to some lines */
  if (app.description) {
    const desc = document.createElement('p');
    desc.className = 'c-app-details__desc';
    desc.dataset.clamped = '';
    desc.textContent = app.description;
    const more = document.createElement('button');
    more.type = 'button';
    more.className = 'c-app-details__more u-hover';
    more.textContent = strings.readMore || 'Read more';
    more.setAttribute('aria-expanded', 'false');
    more.addEventListener('click', () => {
      const open = more.getAttribute('aria-expanded') !== 'true';
      unfold(desc, open, { shut: (on) => desc.toggleAttribute('data-clamped', on) });
      more.textContent = open ? (strings.readLess || 'Read less') : (strings.readMore || 'Read more');
      more.setAttribute('aria-expanded', String(open));
    });
    // "Read more" only when something is cut; that is known after the layout.
    more.hidden = true;
    const revealIfClamped = () => { more.hidden = !(desc.scrollHeight > desc.clientHeight + 1); };
    if (typeof ResizeObserver !== 'undefined') {
      // Goes on watching, because a turn of the phone changes it; but not while the text is open.
      const ro = new ResizeObserver(() => {
        if (desc.clientHeight > 0 && desc.dataset.clamped !== undefined) revealIfClamped();
      });
      ro.observe(desc);
    } else if (typeof requestAnimationFrame !== 'undefined') {
      requestAnimationFrame(revealIfClamped);
    }
    el.append(desc, more);
  }

  /* what it may do */
  if (caps.length) {
    const sec = document.createElement('section');
    sec.className = 'c-app-details__section';
    const h = document.createElement('h2');
    h.className = 'c-app-details__sectiontitle';
    h.textContent = strings.permissions || 'Permissions';
    sec.append(h, capChips(caps, strings, { explain: true }));
    el.append(sec);
  }

  /* details */
  const meta = document.createElement('div');
  meta.className = 'c-app-details__meta';
  const metaRow = (label, value) => {
    if (value == null || value === '') return;
    const r = document.createElement('div');
    r.className = 'c-app-details__metarow';
    const l = document.createElement('span');
    l.className = 'c-app-details__metalabel';
    l.textContent = label;
    const v = document.createElement('span');
    v.className = 'c-app-details__metavalue';
    v.textContent = String(value);
    r.append(l, v);
    meta.append(r);
  };
  metaRow(strings.developer || 'Developer', publisher);
  metaRow(strings.version || 'Version', app.version);
  metaRow(strings.size || 'Size', app.size);
  if (meta.childNodes.length) el.append(meta);

  /* a line about trust */
  const trust = document.createElement('p');
  trust.className = 'c-app-details__trust';
  trust.append(icon('shield-lock', { size: 16 }));
  const tt = document.createElement('span');
  tt.textContent = strings.runsSecurely || 'Runs inside Spixi. It can send data to other people and services. It cannot pay without your OK.';
  trust.append(tt);
  el.append(trust);

  /* more mini apps */
  if (Array.isArray(app.related) && app.related.length) {
    el.append(relatedStrip(app.related, strings, onOpen));
  }

  /* For developers: the address and the id. */
  if (app.url || app.id) {
    const adv = document.createElement('details');
    adv.className = 'c-app-details__advanced';
    const sum = document.createElement('summary');
    sum.className = 'u-hover';
    sum.textContent = strings.advanced || 'Advanced';
    /* One box that opens. The <details> keeps its keys and its name; `open` goes off after the box has closed. */
    const box = document.createElement('div');
    box.className = 'c-app-details__advbox';
    box.hidden = true;
    let advOpen = false;
    sum.addEventListener('click', (e) => {
      e.preventDefault();
      advOpen = !advOpen;
      unfold(box, advOpen, { shut: (on) => { box.hidden = on; adv.open = !on; } });
    });
    adv.append(sum, box);
    if (app.url) {
      const urlRow = document.createElement('div');
      urlRow.className = 'c-app-details__url';
      const u = document.createElement('span');
      u.className = 'c-app-details__urlvalue';
      u.textContent = app.url;
      const copyBtn = document.createElement('button');
      copyBtn.type = 'button';
      copyBtn.className = 'c-app-details__copy';
      copyBtn.setAttribute('aria-label', strings.copyUrl || 'Copy link');
      copyBtn.append(icon('copy', { size: 18 }));
      copyBtn.addEventListener('click', () => {
        Promise.resolve(onCopyUrl ? onCopyUrl(app.url) : false).then((ok) => showToast(ok
          ? { text: strings.copied || 'Copied', tone: 'success', host }
          : { text: strings.sharedCopyFailed || 'Couldn’t copy', tone: 'error', host }));
      });
      urlRow.append(u, copyBtn);
      box.append(urlRow);
      const shareHint = document.createElement('p');
      shareHint.className = 'c-app-details__sharehint';
      shareHint.textContent = strings.shareHint
        || 'Share this link with anyone. They can add the app in Spixi from it.';
      box.append(shareHint);
    }
    if (app.id) {
      const idRow = document.createElement('div');
      idRow.className = 'c-app-details__metarow';
      const l = document.createElement('span'); l.className = 'c-app-details__metalabel'; l.textContent = strings.appId || 'App ID';
      const v = document.createElement('span'); v.className = 'c-app-details__metavalue'; v.textContent = String(app.id);
      idRow.append(l, v); box.append(idRow);
    }
    el.append(adv);
  }

  /* Installed: Uninstall at the end of the page. Not installed: the button Install in a bar at the foot. */
  if (app.installed) {
    const danger = document.createElement('div');
    danger.className = 'c-app-details__danger';
    danger.append(createButton({ label: strings.uninstall || 'Uninstall', type: 'text', size: 44, width: 'full', intent: 'destructive',
      icon: icon('trash', { size: 20 }), onClick: () => openUninstallConfirm({ app, host, strings, onUninstall }) }));
    el.append(danger);
  } else {
    const actions = document.createElement('div');
    actions.className = 'c-app-details__actions';
    const installBtn = createButton({ label: strings.install || 'Install', type: 'fill', size: 56, width: 'full',
      icon: icon('download', { size: 20 }),
      onClick: () => {
        /* The page can put a step of its own before the install. Without one the question comes. */
        const confirm = () => openInstallConfirm({ app, caps, host, strings, onInstall, installBtn, onInstalled });
        if (typeof beforeInstall === 'function') {
          /* While that step waits for C# the button shows a ring and is off, so that a second tap does not ask
           * twice. Each way out ends the wait first. An answer that comes at once shows no ring. */
          let settled = false, waiting = false;
          const settle = () => { if (settled) return; settled = true; if (waiting) { waiting = false; setLoading(installBtn, false); } };
          beforeInstall(app, {
            install: () => { settled = true; waiting = false; runInstall({ app, host, strings, onInstall, installBtn, onInstalled }); },
            confirm: () => { settle(); confirm(); },
            settle,
          });
          if (!settled) { waiting = true; setLoading(installBtn, true); }
        } else confirm();
      } });
    actions.append(installBtn);
    el.append(actions);
  }
  return el;
}

/* ——— the question before an install ——— */
function openInstallConfirm({ app, caps, host, strings, onInstall, installBtn, onInstalled }) {
  const content = document.createElement('div');
  content.className = 'c-app-install';
  // The icon of the app, so that the question is clearly about this one.
  const idrow = document.createElement('div');
  idrow.className = 'c-app-install__icon';
  idrow.append(createAppIcon({ src: app.icon, name: app.name, size: 48 }));
  content.append(idrow);
  if (caps.length) {
    const lead = document.createElement('p');
    lead.className = 'c-app-install__lead';
    lead.textContent = strings.installLead || 'This app can do the following. Tap any to learn more:';
    content.append(lead, capChips(caps, strings, { explain: true, reserve: true }));
  }
  if (app.url) {
    const src = document.createElement('p');
    src.className = 'c-app-install__src';
    // Only the host of the address: it tells where the app comes from. The whole address stands under "Advanced".
    let from = app.url;
    try { from = new URL(app.url).hostname || app.url; } catch { /* the whole text when it cannot be read */ }
    src.textContent = (strings.source || 'Source: ') + from;
    src.title = app.url;
    content.append(src);
  }
  openModal(createModal({
    title: (strings.installTitle || 'Install {name}?').split('{name}').join(app.name || 'this app'),
    content, role: 'dialog', host,
    actions: [
      { label: strings.cancel || 'Cancel', type: 'text', autofocus: true },
      { label: strings.install || 'Install', type: 'fill', onClick: () => runInstall({ app, host, strings, onInstall, installBtn, onInstalled }) },
    ],
  }));
}

/** The button during the install: a ring, then a tick, then the page of an installed app. */
function runInstall({ app, host, strings, onInstall, installBtn, onInstalled }) {
  if (!installBtn) { if (onInstall) onInstall(app, { done: () => {}, fail: () => {} }); return; }
  setLoading(installBtn, true);
  const done = () => {
    setLoading(installBtn, false);
    setSuccess(installBtn, { label: strings.installed || 'Installed' });
    if (onInstalled) setTimeout(() => onInstalled(app), 1200);   // after the tick
  };
  const fail = () => { setLoading(installBtn, false); showAppInstallFailed({ host, strings }); };
  if (onInstall) onInstall(app, { done, fail }); else done();
}

function openUninstallConfirm({ app, host, strings, onUninstall }) {
  openModal(createModal({
    title: strings.uninstallTitle || 'Uninstall app?',
    body: (strings.uninstallBody || 'This removes {name} from your device.').split('{name}').join(app.name || 'this app'),
    role: 'alertdialog', host,
    actions: [
      { label: strings.cancel || 'Cancel', type: 'text', autofocus: true },
      { label: strings.uninstall || 'Uninstall', type: 'fill', intent: 'destructive', onClick: () => { if (onUninstall) onUninstall(app); } },
    ],
  }));
}

/* ——— for C#: showInstalling and its failures ——— */
export function showAppInstalling({ host, strings = getStrings(), name = '' } = {}) {
  const m = createModal({
    title: strings.installing || 'Installing…',
    body: (strings.installingBody || 'Installing {name}…').split('{name}').join(name || 'the app'),
    host, escDismiss: false,
  });
  openModal(m);
  return m;
}
export function showAppInstalled({ host, strings = getStrings(), onView } = {}) {
  openModal(createModal({
    title: strings.installedTitle || 'Installed', body: strings.installedBody || 'The mini app is ready to use.',
    host, actions: [{ label: strings.viewApp || 'View app', type: 'fill', autofocus: true, onClick: () => { if (onView) onView(); } }],
  }));
}
export function showAppInstallFailed({ host, strings = getStrings() } = {}) {
  openModal(createModal({
    title: strings.failedTitle || 'Install failed', body: strings.failedBody || 'Something went wrong installing this app. Please try again.',
    role: 'alertdialog', host, actions: [{ label: strings.ok || 'OK', type: 'fill', autofocus: true }],
  }));
}
export function showAppRemoved({ host, strings = getStrings() } = {}) {
  openModal(createModal({
    title: strings.removedTitle || 'App removed', body: strings.removedBody || 'The mini app was uninstalled.',
    host, actions: [{ label: strings.ok || 'OK', type: 'fill', autofocus: true }],
  }));
}
