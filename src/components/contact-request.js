/** A request of a person who wants to be a contact, as a card in the chats list. createContactRequest({ name, nick,
 * address, avatar, timestamp, strings, host, onAccept(row), onDecline }); setRequestAccepting(row) shows
 * "Accepting…" until C# is ready.
 * Either button switches BOTH off before its callback runs: the card can stay a moment, and the other button would
 * then act on a contact that is added or gone. Decline does not ask: in Account → Declined requests the user
 * can allow the person again, who must then send a new request. Until then C# drops each request of that person. */
import { getStrings } from './strings-runtime.js';
import { createAvatar, realNick, truncateAddressMiddle } from './avatar.js';
import { createButton, setLoading } from './button.js';
import { formatChatTimestamp } from './timestamp.js';
import { icon } from './icons.js';

export function createContactRequest({ name = '', nick = '', address = '', avatar = null, timestamp, strings = getStrings(), host, onAccept, onDecline } = {}) {
  // A name, else the address with its middle left out, never the whole one.
  const realName = realNick(nick, address) || realNick(name, address);
  const display = realName || truncateAddressMiddle(address);

  const row = document.createElement('div');
  row.className = 'c-contact-request';
  row.dataset.kind = 'request';

  // The colour comes from the address and stays the same; letters only for a real name.
  row.append(createAvatar({ src: avatar, name: realName, address, size: 48 }));

  const body = document.createElement('div');
  body.className = 'c-contact-request__body';
  const nameEl = document.createElement('span');
  nameEl.className = 'c-contact-request__name';
  // An address in place of the name gets a quieter look (contact-request.css).
  if (!realName) nameEl.dataset.address = '';
  nameEl.textContent = display;                      // from another person: textContent only
  const sub = document.createElement('span');
  sub.className = 'c-contact-request__sub';
  sub.textContent = strings.wantsToConnect || 'Wants to connect';
  body.append(nameEl, sub);

  const actions = document.createElement('div');
  actions.className = 'c-contact-request__actions';
  const declineLabel = strings.decline || 'Decline';
  const acceptLabel = strings.accept || 'Accept';
  // One tap for the whole card, see the top.
  let decline, accept;
  const spend = () => {
    if (decline) decline.disabled = true;
    if (accept) accept.disabled = true;
  };
  decline = createButton({
    label: declineLabel, type: 'outline', size: 32,
    onClick: () => { spend(); if (onDecline) onDecline(); },
  });
  decline.dataset.decline = '';
  decline.setAttribute('aria-label', declineLabel + ' ' + display);
  accept = createButton({
    label: acceptLabel, type: 'fill', size: 32, icon: icon('check', { size: 16 }),
    // Off before the callback: setRequestAccepting can run inside it, and setLoading leaves a button off that was off
    // before.
    onClick: () => { spend(); if (onAccept) onAccept(row); },
  });
  accept.dataset.accept = '';
  accept.setAttribute('aria-label', acceptLabel + ' ' + display);
  actions.append(decline, accept);
  body.append(actions);
  row.append(body);

  const time = document.createElement('span');
  time.className = 'c-contact-request__time';
  if (timestamp) time.dataset.ts = String(timestamp);   // refreshTimestamps writes it anew
  time.textContent = formatChatTimestamp(timestamp, strings);
  row.append(time);

  return row;
}

/** Shows "Accepting…"; the page then makes a chat of the row. */
export function setRequestAccepting(row, strings = getStrings()) {
  const btn = row && row.querySelector('[data-accept]');
  if (!btn) return;
  const accepting = strings.accepting || 'Accepting…';
  const label = btn.querySelector('.c-button__label');
  if (label) label.textContent = accepting;
  btn.setAttribute('aria-label', accepting);       // a screen reader hears the same
  setLoading(btn, true);
  const decline = row.querySelector('[data-decline]');
  if (decline) decline.disabled = true;
}
