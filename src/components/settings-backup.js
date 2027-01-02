/** The page "Backup": one button for the whole account (ixian:backupAccount: wallet, name, contacts, photo), and
 * under "Advanced" the wallet alone (ixian:backupWallet). No password is asked here: C# protects the file with the
 * one of the wallet.
 * A tap claims nothing. C# answers the end of each backup with setLastBackup, and only a NEWER date there
 * (setBackupScreenStatus) makes the button say "Backed up"; after Cancel or a failure the date is the same. A second
 * tap within TAP_QUIET_MS does nothing, because the window of the system is on its way. */
import { getStrings } from './strings-runtime.js';
import { icon } from './icons.js';
import { illustrationFor } from './illustrations.js';
import { discGrad, spreadDiscs } from './disc.js';
import { createButton, setSuccess } from './button.js';
import { createTopbar } from './topbar.js';
import { overlayId } from './overlay.js';           // an id for "Advanced"
import { backupStatusParts } from './settings-shell.js';

const TAP_QUIET_MS = 1000;

export function createSettingsBackup({
  status = {},                   // { last, at, dirtyCount }; at = the time of the last backup in seconds
  host,
  illustration = null,           // a name of illustrations.js, a function, or the address of a picture;
                                 // without one, or when it does not load, a shield
  onBack,
  onBackup,                      // ixian:backupAccount
  onExportWallet,                // ixian:backupWallet
  strings = getStrings(),
} = {}) {
  const el = document.createElement('div');
  el.className = 'c-settings-backup';
  el.append(createTopbar({ variant: 'view', title: strings.backupTitle || 'Backup', onBack }));

  const body = document.createElement('div');
  body.className = 'c-settings-backup__body u-scroll';
  el.append(body);

  const live = document.createElement('p');
  live.className = 'c-settings-backup__live';
  live.setAttribute('aria-live', 'polite');
  el.append(live);

  /* ——— the picture and the texts ——— */
  const heroSec = document.createElement('div');
  heroSec.className = 'c-settings-backup__hero';
  const art = document.createElement('div');
  art.className = 'c-settings-backup__art';
  art.setAttribute('aria-hidden', 'true');
  const buildPlaceholderArt = () => {          // the shield
    const disc = document.createElement('span');
    disc.className = 'c-settings-backup__art-disc';
    disc.append(icon('shield-lock', { size: 48 }));
    art.append(disc);
    for (const [glyph, pos] of [['user-circle', 'a'], ['wallet', 'b'], ['users', 'c']]) {
      const sat = document.createElement('span');
      sat.className = 'c-settings-backup__art-sat';
      sat.dataset.pos = pos;
      sat.append(icon(glyph, { size: 16 }));
      art.append(sat);
    }
  };
  const inlineArt = illustrationFor(illustration);
  if (inlineArt) {
    // the drawing of illustrations.js
    art.append(inlineArt({ className: 'c-settings-backup__illustration' }));
  } else if (illustration) {
    // decoration; the shield when it does not load
    const img = document.createElement('img');
    img.className = 'c-settings-backup__illustration';
    img.src = illustration;
    img.alt = '';
    img.addEventListener('error', () => { art.replaceChildren(); buildPlaceholderArt(); }, { once: true });
    art.append(img);
  } else {
    buildPlaceholderArt();
  }
  heroSec.append(art);
  const heroTitle = document.createElement('h2');
  heroTitle.className = 'c-settings-backup__title';
  heroTitle.textContent = strings.backupHeroTitle || 'One file protects everything';
  const heroBody = document.createElement('p');
  heroBody.className = 'c-settings-backup__copy';
  heroBody.textContent = strings.backupHeroBody ||
    'Your identity, wallet and contacts: encrypted with your password into a single backup file.';
  heroSec.append(heroTitle, heroBody);

  /* the last backup, with the words of the Account page */
  const statusLine = document.createElement('p');
  statusLine.className = 'c-settings-backup__status';
  heroSec.append(statusLine);
  body.append(heroSec);

  /* ——— the button ——— */
  const bits = { strings, live, at: Number(status.at) || 0, tapped: null };   // setBackupScreenStatus reads it
  let tappedAt = -TAP_QUIET_MS;
  /* A tap on either button: the command goes out, and the button waits for the date. */
  const start = (btn, send, failText) => {
    if (Date.now() - tappedAt < TAP_QUIET_MS) return;
    tappedAt = Date.now();
    bits.tapped = btn;
    live.textContent = '';
    try { send(); } catch (ex) { bits.tapped = null; tappedAt = -TAP_QUIET_MS; live.textContent = failText; }
  };
  const cta = createButton({
    label: strings.backupCta || 'Back up now', type: 'fill', size: 56, width: 'full',
    onClick: () => start(cta, onBackup, strings.backupFailed || 'Couldn’t back up.'),
  });
  cta.classList.add('c-settings-backup__cta');
  heroSec.append(cta);

  /* ——— what is inside ——— */
  const inside = document.createElement('div');
  inside.className = 'c-settings-backup__inside';
  const insideTitle = document.createElement('h3');
  insideTitle.className = 'c-settings-backup__label';
  insideTitle.textContent = strings.backupInside || 'What’s inside';
  inside.append(insideTitle);
  const grid = document.createElement('div');
  grid.className = 'c-settings-backup__inside-grid';
  inside.append(grid);
  for (const [glyph, hue, titleKey, titleFb, subKey, subFb] of [
    ['user-circle', 'primary', 'backupInsideIdentity', 'Identity', 'backupInsideIdentitySub', 'Your account and its keys'],
    ['wallet', 'success', 'backupInsideWallet', 'Wallet', 'backupInsideWalletSub', 'Your funds stay yours'],
    ['users', 'info', 'backupInsideContacts', 'Contacts', 'backupInsideContactsSub', 'Everyone you’ve connected with'],
    ['photo', 'accent', 'backupInsideAvatar', 'Avatar', 'backupInsideAvatarSub', 'Your profile photo'],
  ]) {
    const tile = document.createElement('div');
    tile.className = 'c-settings-backup__inside-tile';
    const disc = document.createElement('span');
    disc.className = 'c-disc';
    disc.dataset.hue = hue;
    disc.dataset.grad = String(discGrad(glyph));
    disc.append(icon(glyph, { size: 16 }));
    const tt = document.createElement('span');
    tt.className = 'c-settings-backup__inside-title';
    tt.textContent = strings[titleKey] || titleFb;
    const ts = document.createElement('span');
    ts.className = 'c-settings-backup__inside-sub';
    ts.textContent = strings[subKey] || subFb;
    tile.append(disc, tt, ts);
    grid.append(tile);
  }
  spreadDiscs(grid);   // four different colours
  body.append(inside);

  /* what nobody can restore for the user */
  const note = document.createElement('p');
  note.className = 'c-settings-backup__note';
  note.textContent = strings.backupRestoreNote ||
    'Restoring needs this file and your password. Spixi can’t recover either for you.';
  body.append(note);

  /* ——— Advanced: the wallet alone ——— */
  if (onExportWallet) {
    const adv = document.createElement('div');
    adv.className = 'c-settings-backup__advanced';
    const advRow = document.createElement('button');
    advRow.type = 'button';
    advRow.className = 'c-settings-backup__adv-toggle u-hover';
    advRow.setAttribute('aria-expanded', 'false');
    advRow.append(document.createTextNode(strings.advanced || 'Advanced'));
    const chev = icon('chevron-down', { size: 18 });
    chev.classList.add('c-settings-backup__adv-chevron');
    advRow.append(chev);
    const advBox = document.createElement('div');
    advBox.className = 'c-settings-backup__adv-box';
    advBox.setAttribute('aria-hidden', 'true');       // data-open opens it
    advBox.id = overlayId('c-settings-backup-adv');
    advRow.setAttribute('aria-controls', advBox.id);
    const advNote = document.createElement('p');
    advNote.className = 'c-settings-backup__adv-note';
    advNote.textContent = strings.backupAdvancedNote ||
      'The raw wallet file, for cold storage or other Ixian tools. Doesn’t include contacts or your account.';
    const exportBtn = createButton({
      label: strings.backupAdvanced || 'Export wallet file only', type: 'outline', size: 44, width: 'full',
      onClick: () => start(exportBtn, onExportWallet, strings.backupExportFailed || 'Couldn’t export the wallet file.'),
    });
    advBox.append(advNote, exportBtn);
    advRow.addEventListener('click', () => {
      const open = advBox.dataset.open === undefined;
      if (open) advBox.dataset.open = '';
      else delete advBox.dataset.open;
      advBox.setAttribute('aria-hidden', String(!open));
      advRow.setAttribute('aria-expanded', String(open));
    });
    adv.append(advRow, advBox);
    body.append(adv);
  }

  bits.statusLine = statusLine;
  el._statusBits = bits;
  setBackupScreenStatus(el, status);
  return el;
}

/* The line with the last backup, and the answer to a tap: a newer date. */
export function setBackupScreenStatus(el, status = {}) {
  const bits = el._statusBits;
  if (!bits) return;
  bits.statusLine.textContent = backupStatusParts(status, bits.strings).text;
  const at = Number(status.at) || 0, newer = at > bits.at;
  bits.at = at;
  if (!newer || !bits.tapped) return;
  const label = bits.strings.backupDone || 'Backed up';
  setSuccess(bits.tapped, { label });
  bits.live.textContent = label;
  bits.tapped = null;
}
