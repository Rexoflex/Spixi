/** The row of a contact for Send and Receive, with the same sizes as the one of the contacts (contacts-shell.js):
 * photo, name, short address. createContactRow({ contact, strings, select: false | 'checkbox', checked, className,
 * onClick }) → button; setContactRowChecked(row, on); contactDisplayName(c). */
import { getStrings } from './strings-runtime.js';
import { createAvatar, realNick, truncateAddressMiddle } from './avatar.js';
import { createBadge } from './badge.js';
import { icon } from './icons.js';

function rowHasNick(c) { return !!realNick(c.name, c.address); }

/** The name, else the address with its middle left out. */
export function contactDisplayName(c) {
  if (!c) return '';
  if (rowHasNick(c)) return c.name;
  return c.address ? truncateAddressMiddle(c.address, 9, 6) : (c.name || '');
}

/** The second line: the short address, or that there is no name. */
export function contactSubLine(c, strings = getStrings()) {
  if (!c) return '';
  if (rowHasNick(c)) return truncateAddressMiddle(c.address, 9, 6);
  return strings.addressOnly || 'Address-only contact';
}

export function createContactRow({
  contact = {}, strings = getStrings(), select = false, checked = false, className = '', onClick,
} = {}) {
  const c = contact || {};
  const row = document.createElement('button');
  row.type = 'button';
  row.className = 'c-contact-row' + (className ? ' ' + className : '');
  if (c.pending) row.dataset.pending = '';
  // In the list with ticks a row that cannot be asked is off and says why: a contact without an address, or one that
  // has not accepted yet. In Send such a contact can be chosen, because IXI goes to the address.
  const blocked = !c.address || (select === 'checkbox' && c.pending);   // without an address it is off in both
  if (blocked) { row.disabled = true; row.dataset.blocked = ''; }

  row.append(createAvatar({
    src: c.avatar || null, name: c.name || '', address: c.address || '', size: 48,
    online: !!c.online, group: !!c.isGroup,
  }));

  const col = document.createElement('span');
  col.className = 'c-contact-row__col';
  const name = document.createElement('span');
  name.className = 'c-contact-row__name';
  name.textContent = contactDisplayName(c);
  const sub = document.createElement('span');
  sub.className = 'c-contact-row__sub';
  sub.textContent = (blocked && c.pending) ? (strings.noGroupPending || 'Can’t be added until they accept')
    : (blocked && !c.address) ? (strings.noAddressYet || 'No address yet')          // it says why
      : contactSubLine(c, strings);
  col.append(name, sub);
  row.append(col);

  if (c.pending) {
    // "Request sent": still possible in Send.
    const badge = createBadge({ label: strings.requestSent || 'Request sent', type: 'warning', weight: 'tonal' });
    badge.classList.add('c-contact-row__badge');
    row.append(badge);
    row.setAttribute('aria-label', contactDisplayName(c) + ', ' + (strings.contactPendingLabel || 'request sent')
      + (blocked ? ', ' + (strings.noGroupPending || 'Can’t be added until they accept') : ''));
  }

  if (select === 'checkbox') {
    row.setAttribute('role', 'checkbox');
    row.setAttribute('aria-checked', String(!!checked && !blocked));
    const check = document.createElement('span');
    check.className = 'c-contact-row__check';
    check.setAttribute('aria-hidden', 'true');
    check.append(icon('check', { size: 16 }));
    row.append(check);
  }

  if (onClick && !blocked) row.addEventListener('click', onClick);
  return row;
}

/** Changes the tick in place, so the row keeps the focus. */
export function setContactRowChecked(row, on) {
  if (row) row.setAttribute('aria-checked', String(!!on));
  return row;
}

/** "Send to an address": the same row with a sign in place of the photo. */
export function createGlyphRow({ glyph = 'qrcode', label = '', className = '', onClick } = {}) {
  const row = document.createElement('button');
  row.type = 'button';
  row.className = 'c-contact-row' + (className ? ' ' + className : '');
  const disc = document.createElement('span');
  disc.className = 'c-contact-row__glyph';
  disc.append(icon(glyph, { size: 22 }));
  const col = document.createElement('span');
  col.className = 'c-contact-row__col';
  const name = document.createElement('span');
  name.className = 'c-contact-row__name';
  name.textContent = label;
  col.append(name);
  row.append(disc, col);
  if (onClick) row.addEventListener('click', onClick);
  return row;
}
