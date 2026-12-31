/* c-settings__ignored: the page "Declined requests" of Account. A file of its own: many modules import settings-shell.js, also those of
 * the chat page, and only this page needs the empty state with its drawings. Styles: soft-sheet.css, settings-shell.css, empty-state.css. */
import { getStrings } from './strings-runtime.js';
import { createTopbar } from './topbar.js';
import { createButton, setLoading } from './button.js';
import { createAvatar, truncateAddressMiddle } from './avatar.js';
import { createEmptyState } from './empty-state.js';
import { cutAtDots } from './soft-sheet.js';

/**
 * The page "Declined requests": the people whose contact requests the user declined, each with "Allow again", or the shared
 * empty state. The addresses come from C# (setIgnoredRequests), never from a contact, and stand as text, cut in the middle;
 * the whole address is in the name of the button. The tap is an intent (`onUnblock(address)`); the row goes when C# pushes
 * the new list.
 */
export function createSettingsIgnored({
  addresses = [], onUnblock, onBack, strings = getStrings(),
} = {}) {
  const el = document.createElement('div');
  el.className = 'c-settings';
  el.append(createTopbar({ variant: 'view', title: strings.declinedRequests || 'Declined requests', onBack }));
  const body = document.createElement('div');
  body.className = 'c-settings__body u-scroll';
  el.append(body);

  const list = (addresses || []).filter((a) => typeof a === 'string' && a.trim());
  if (!list.length) {
    body.append(createEmptyState({
      illustration: 'declinedEmpty',
      title: strings.declinedEmptyTitle || 'No declined requests',
      body: strings.declinedEmptyBody || 'When you decline a contact request, it appears here. You can allow that person again at any time.',
    }));
    return el;
  }

  const note = document.createElement('p');
  note.className = 'c-settings__ignored-note';
  note.textContent = strings.declinedNote || 'New requests from these people are ignored. They are not told.';
  const card = document.createElement('ul');
  card.className = 'c-settings__group c-settings__ignored';
  const again = strings.allowAgain || 'Allow again';
  for (const address of list) {
    const row = document.createElement('li');
    row.className = 'c-settings__ignored-row';
    row.dataset.address = address;
    const name = document.createElement('span');
    name.className = 'c-settings__ignored-addr';
    name.append(...cutAtDots(truncateAddressMiddle(address, 9, 6)));
    const btn = createButton({ label: again, size: 32, type: 'outline' });
    btn.setAttribute('aria-label', again + ' ' + address);
    let sent = false;
    btn.addEventListener('click', () => {
      if (sent || !onUnblock) return;
      sent = true;
      setLoading(btn, true);
      try { onUnblock(address); } catch { sent = false; setLoading(btn, false); }
    });
    row.append(createAvatar({ name: address, address, size: 40 }), name, btn);
    card.append(row);
  }
  body.append(note, card);
  return el;
}
