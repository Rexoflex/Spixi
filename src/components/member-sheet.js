/** Who is this member of a group? Opened by a tap on a name or a photo. A nickname can be chosen freely, so the whole
 * ADDRESS stands there too, to be copied. In a blind group neither is known, and there is no request.
 * openMemberSheet({ host, member: { name, address, avatar }, blind, relation, onRequest, onMessage, onPay,
 * onRequestPayment, onViewContact, actions, strings }). relation: 'none' → a button for a contact request; 'pending'
 * (sent) or 'pending-in' (received) → only a word; 'contact' → Message, Pay, Request and the way to the details. IXI
 * only for a contact: never beside a stranger. */
import { getStrings } from './strings-runtime.js';
import { icon } from './icons.js';
import { createAvatar, realNick, truncateAddressMiddle } from './avatar.js';
import { createButton } from './button.js';
import { createBadge } from './badge.js';
import { createSheet, openSheet, closeSheet } from './sheet.js';
import { copyText } from './clipboard.js';

export function openMemberSheet({
  host,
  member = {},
  blind = false,
  relation = 'none',
  onRequest,
  onMessage,
  onPay,
  onRequestPayment,
  onViewContact,
  actions = [],     // more lines, such as "Remove from group": [{ label, glyph, destructive, onClick }]
                    // the caller asks the user; the sheet closes first
  strings = getStrings(),
} = {}) {
  const content = document.createElement('div');
  content.className = 'c-member';

  if (blind) {
    const med = document.createElement('span');
    med.className = 'c-member__blind-medallion';
    med.setAttribute('aria-hidden', 'true');
    med.append(icon('eye-off', { size: 22 }));
    const t = document.createElement('span');
    t.className = 'c-member__blind-title';
    t.textContent = strings.blindTitle || 'Identities are hidden in this group';
    const sub = document.createElement('span');
    sub.className = 'c-member__blind-sub';
    sub.textContent = strings.blindSub ||
      'Members of a blind group can’t be viewed or added to contacts.';
    content.append(med, t, sub);
  } else {
    // For a contact the name is a button to the details.
    const canView = relation === 'contact' && !!onViewContact;
    const goToProfile = () => { closeSheet(sheet); onViewContact(member); };
    const id = document.createElement(canView ? 'button' : 'div');
    id.className = 'c-member__id';
    if (canView) {
      id.type = 'button';
      id.addEventListener('click', goToProfile);
    }
    id.append(createAvatar({
      src: member.avatar, name: member.name, address: member.address, size: 48,
    }));
    const nameRow = document.createElement('span');
    nameRow.className = 'c-member__name';
    /* A name, else the short address. The field below has the whole one. */
    const nameText = document.createElement('span');
    nameText.className = 'c-member__name-text';      // a nickname can be very long: two lines
    nameText.textContent = realNick(member.name, member.address)
      || (member.address ? truncateAddressMiddle(member.address, 9, 6) : (member.name || ''));
    nameRow.append(nameText);
    // the same "Owner" or "Admin" as in the row of the member
    if (member.owner || member.admin) {
      const roleBadge = createBadge({
        type: 'info', weight: 'tonal',
        label: member.owner ? (strings.owner || 'Owner') : (strings.admin || 'Admin'),
      });
      roleBadge.classList.add('c-member__role-badge');
      nameRow.append(roleBadge);
    }
    if (canView) {
      const chev = icon('chevron-right', { size: 18 });
      chev.classList.add('c-member__chevron');
      nameRow.append(chev); // it leads somewhere
    }
    id.append(nameRow);
    content.append(id);

    if (member.address) {
      const label = document.createElement('span');
      label.className = 'c-member__addr-label';
      label.textContent = strings.ixianAddress || 'Ixian address';
      const addrRow = document.createElement('div');
      addrRow.className = 'c-member__addr';
      const addr = document.createElement('span');
      addr.className = 'c-member__addr-text';
      addr.textContent = member.address;
      const copy = document.createElement('button');
      copy.type = 'button';
      copy.className = 'c-member__copy';
      copy.setAttribute('aria-label', strings.copyAddress || 'Copy address');
      copy.append(icon('copy', { size: 18 }));
      copy.addEventListener('click', () => copyText(member.address).then((copied) => {
        if (!copied) return;   // the tick only when it was really copied
        copy.textContent = '';
        copy.append(icon('check', { size: 18 })); // for a moment
        copy.setAttribute('aria-label', strings.copied || 'Copied'); // a screen reader hears it too
        setTimeout(() => {
          copy.textContent = '';
          copy.append(icon('copy', { size: 18 }));
          copy.setAttribute('aria-label', strings.copyAddress || 'Copy address');
        }, 1400);
      }));
      addrRow.append(addr, copy);
      content.append(label, addrRow);
    }

    // No request to somebody who is a contact or was asked already.
    if (relation === 'contact') {
      const badge = createBadge({
        type: 'success', weight: 'tonal',
        label: strings.inContacts || 'In your contacts', icon: 'check',
      });
      badge.classList.add('c-member__relation');
      content.append(badge);
      if (onMessage) {
        const msg = createButton({
          label: strings.message || 'Message',
          type: 'fill', size: 44,
          icon: icon('messages', { size: 18 }),
          onClick: () => { closeSheet(sheet); onMessage(member); },
        });
        msg.dataset.width = 'full';
        msg.classList.add('c-member__request');
        content.append(msg);
      }
      /* The same way as a button: not everybody finds that the name can be tapped. */
      if (canView) {
        const view = createButton({
          label: strings.viewProfile || 'View profile',
          type: 'text', size: 44,
          icon: icon('user-circle', { size: 18 }),
          onClick: goToProfile,
        });
        view.dataset.width = 'full';
        view.classList.add('c-member__view');
        content.append(view);
      }
      // only for a contact
      if (onPay || onRequestPayment) {
        const payRow = document.createElement('div');
        payRow.className = 'c-member__payrow';
        if (onPay) payRow.append(createButton({
          label: strings.sendPayment || 'Pay', type: 'text', size: 44,
          icon: icon('arrow-up-right', { size: 18 }),
          onClick: () => { closeSheet(sheet); onPay(member); },
        }));
        if (onRequestPayment) payRow.append(createButton({
          label: strings.requestPayment || 'Request', type: 'text', size: 44,
          icon: icon('arrow-down-left', { size: 18 }),
          onClick: () => { closeSheet(sheet); onRequestPayment(member); },
        }));
        content.append(payRow);
      }
    } else if (relation === 'pending' || relation === 'pending-in') {
      // "Request received" when the member has asked us.
      const badge = createBadge({
        type: 'info', weight: 'tonal',
        label: relation === 'pending-in'
          ? (strings.requestReceived || 'Request received')
          : (strings.requestSent || 'Request sent'),
        icon: 'clock-hour-10',
      });
      badge.classList.add('c-member__relation');
      content.append(badge);
    } else if (onRequest) {
      const req = createButton({
        label: strings.sendContactRequest || 'Send contact request',
        type: 'fill', size: 44,
        icon: icon('heart-handshake', { size: 18 }),
        onClick: (e) => {
          // one tap only
          if (e.currentTarget.dataset.acted !== undefined) return;
          e.currentTarget.dataset.acted = '';
          e.currentTarget.disabled = true;
          closeSheet(sheet);
          onRequest(member);
        },
      });
      req.dataset.width = 'full';
      req.classList.add('c-member__request');
      content.append(req);
    }
  }

  // The lines of the caller come last, in a blind group too. The sheet closes BEFORE the callback, so that a question
  // does not open below it.
  if (actions.length) {
    const actRow = document.createElement('div');
    actRow.className = 'c-member__actions';
    let acted = false;   // one of them only:
                         // a double click must not do two things
    for (const a of actions) {
      actRow.append(createButton({
        label: a.label, type: 'text', size: 44,
        intent: a.destructive ? 'destructive' : 'default',
        icon: a.glyph ? icon(a.glyph, { size: 18 }) : null,
        onClick: () => {
          if (acted) return;
          acted = true;
          closeSheet(sheet);
          if (a.onClick) a.onClick(member);
        },
      }));
    }
    content.append(actRow);
  }

  const sheet = createSheet({
    content, host, strings,
    title: '', // the content has the name
    blurDismiss: true,   // a click in another pane of the desktop closes it
  });
  sheet.setAttribute('aria-label', strings.memberDetails || 'Member details');
  openSheet(sheet);
  return sheet;
}
