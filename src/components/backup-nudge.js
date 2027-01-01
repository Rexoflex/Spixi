/** The reminder to make a backup, in a sheet. C# decides when it comes, once in Config.backupReminder at most;
 * nothing is counted or stored here. showBackupNudge({ host, illustration, onBackup, onDismiss, strings }) → the
 * open sheet. "Back up now" calls onBackup, and the page sends ixian:backup; any other way out is onDismiss. */
import { getStrings } from './strings-runtime.js';
import { icon } from './icons.js';
import { illustrationFor, illoBackup, illoBackupSheet } from './illustrations.js';
import { createButton } from './button.js';
import { createSheet, openSheet, closeSheet } from './sheet.js';

export function showBackupNudge({ host, illustration = '', onBackup, onDismiss, strings = getStrings() } = {}) {
  const content = document.createElement('div');
  content.className = 'c-backup-nudge';

  const disc = document.createElement('div');
  disc.className = 'c-backup-nudge__disc';
  disc.setAttribute('aria-hidden', 'true');
  disc.append(icon('shield-lock'));

  let art = null;
  const named = illustrationFor(illustration);
  const inlineArt = named === illoBackup ? illoBackupSheet : named;   // a picture of its own for this sheet
  if (inlineArt) {
    /* a drawing of illustrations.js: nothing can fail, so the shield is not needed */
    art = inlineArt({ className: 'c-backup-nudge__illo' });
    disc.hidden = true;
  } else if (illustration) {
    /* The address of a picture; the shield takes its place when it does not load. No page uses it now. */
    art = document.createElement('img');
    art.className = 'c-backup-nudge__illo';
    art.src = illustration;
    art.alt = '';                                // decoration
    art.draggable = false;
    disc.hidden = true;                          // the shield only in its place
    art.addEventListener('error', () => { art.remove(); disc.hidden = false; }, { once: true });
  }

  const title = document.createElement('h3');
  title.className = 'c-backup-nudge__title t-heading-xs';
  title.textContent = strings.backupNudgeTitle || 'Don’t forget to back up';

  const body = document.createElement('p');
  body.className = 'c-backup-nudge__body t-body-sm';
  body.textContent = strings.backupNudgeBody
    || 'Spixi is fully decentralized. Your data stays on your device only. '
    + 'To keep your contacts safe and restore everything later, create a backup now.';

  let used = false;                              // one tap only
  const cta = createButton({ label: strings.backupNudgeCta || 'Back up now', size: 56, width: 'full' });
  cta.addEventListener('click', () => {
    if (used) return;
    used = true;
    closeSheet(sheet);
    try { if (onBackup) onBackup(); } catch { /* the page sends ixian:backup */ }
  });

  const skip = createButton({ label: strings.backupNudgeSkip || 'Not now', type: 'text', size: 56, width: 'full' });
  skip.addEventListener('click', () => closeSheet(sheet));

  const note = document.createElement('p');
  note.className = 'c-backup-nudge__note t-body-xs';
  note.textContent = strings.backupNudgeNote
    || 'It’s recommended to back up every time you add a new contact.';

  if (art) content.append(art);
  content.append(disc, title, body, cta, skip, note);

  const sheet = createSheet({ content, host, onDismiss, strings });
  sheet.classList.add('c-backup-nudge__sheet');
  // there is no title, so the name stands here
  sheet.setAttribute('aria-label', strings.backupNudgeTitle || 'Don’t forget to back up');
  openSheet(sheet);
  return sheet;
}
