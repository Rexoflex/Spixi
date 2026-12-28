/**
 * c-member — group member identity sheet (#99, Damir-approved round 8).
 * Opened by tapping a sender label or its avatar in group/bot chats: the
 * nickname is user-set and spoofable — the ADDRESS is the truth, so it shows
 * FULL and copyable, plus the contact-request path (normal/bot groups).
 * BLIND groups render the hidden-identity state instead (no address, no
 * request) — bridge must flag blindness per chat (BE question, #99).
 *
 * openMemberSheet({ host, member: { name, address, avatar }, blind = false,
 *                   relation = 'none' | 'pending' | 'contact',  // shell knows
 *                   onRequest,        // 'none' → "Send contact request"
 *                   onMessage,        // 'contact' → "Message" (open 1:1)
 *                   onPay, onRequestPayment, // 'contact' ONLY (round 10):
 *                                     // payment affordances stay behind the
 *                                     // contact relationship — pointing money
 *                                     // UI at unverified strangers = scam bait
 *                   onViewContact,    // 'contact': identity block tappable →
 *                                     // full contact page (shell nav)
 *                   strings }) → sheet
 * relation states (Damir sanity check): none → request button · pending →
 * "Request sent" badge (no button) · contact → "In your contacts" badge +
 * Message + Pay|Request row + tappable identity.
 */
import { getStrings } from './strings-runtime.js';
import { icon } from './icons.js';
import { createAvatar, truncateAddressMiddle } from './avatar.js';
import { createButton } from './button.js';
import { createBadge } from './badge.js';
import { createSheet, openSheet, closeSheet } from './sheet.js';
import { copyText } from './clipboard.js';   // ★ #993: the shared copy with the file:// fallback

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
  actions = [],     // #141 chat-info: capability-injected rows (admin kick/ban) —
                    // [{ label, glyph, destructive, onClick }]; the CALLER owns
                    // any confirm flow, the sheet just closes itself first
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
    // identity block — for CONTACTS it's a button → full contact page
    // (round 10; the page itself lands with the contacts shell)
    /* ★★ #839 / AND-42 — `onViewContact` was passed by NOBODY until now, so this was
       false for every contact in every room since the prop was written: declared at :40,
       read here, invoked below, and never supplied. Damir, walk V1b: "no bvutton to view
       profile,... but rest is pass" — V1 (the control) passed, so the relation mechanism
       works and a contact simply had nowhere to go. */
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
    /* W8 (#348, Damir F5): a member with no nickname put the FULL base58 address
       in the sheet's TITLE. That is the #211 truncation canon, and this was the
       last surface still missing it — same guard as contacts-shell.js:83 and
       chat.html:577, because C# sends nickname = address for an unnamed contact,
       so "has a name" must also mean "the name is not just the address".
       The address itself is UNAFFECTED: it stays FULL and copyable in the address
       field below, which is the whole point of this sheet (#99 — the nickname is
       spoofable, the address is the truth). Only the title is a name. */
    const memberHasNick = !!member.name && member.name !== member.address;
    const nameText = document.createElement('span');
    nameText.className = 'c-member__name-text';      // a nickname comes with no limit: two lines
    nameText.textContent = memberHasNick
      ? member.name
      : (member.address ? truncateAddressMiddle(member.address, 9, 6) : (member.name || ''));
    nameRow.append(nameText);
    // #249 loop C-1: mirror the member-row Owner/Admin badge in the sheet's
    // identity block (row and sheet must not disagree about who owns the group).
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
      nameRow.append(chev); // affordance: identity leads somewhere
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
      addr.className = 'c-member__addr-text u-tabular';
      addr.textContent = member.address;
      const copy = document.createElement('button');
      copy.type = 'button';
      copy.className = 'c-member__copy';
      copy.setAttribute('aria-label', strings.copyAddress || 'Copy address');
      copy.append(icon('copy', { size: 18 }));
      copy.addEventListener('click', () => copyText(member.address).then((copied) => {
        if (!copied) return;   // ★ #993: the ✓ only for a copy that happened (it showed for a no-op on iPhone/Mac)
        copy.textContent = '';
        copy.append(icon('check', { size: 18 })); // brief confirmation morph
        copy.setAttribute('aria-label', strings.copied || 'Copied'); // SRs hear the confirm too (freeze audit)
        setTimeout(() => {
          copy.textContent = '';
          copy.append(icon('copy', { size: 18 }));
          copy.setAttribute('aria-label', strings.copyAddress || 'Copy address');
        }, 1400);
      }));
      addrRow.append(addr, copy);
      content.append(label, addrRow);
    }

    // relation-aware footer (Damir sanity check): never offer a request to
    // someone who's already a contact or already asked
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
      /* ★ #839 SECOND HALF — THE HANDLER ALONE WOULD REPRODUCE THE REPORT. Wiring the
         prop lights up the identity block and its chevron, and that is what Damir had
         already looked at and not found: he asked for a BUTTON, which is what every other
         action in this sheet is. So the destination gets one, in the sheet's own grammar
         (outline 44, full width, below the fill primary). The identity block keeps its
         click and its chevron — the same destination reached two ways is normal for a
         header that leads somewhere; a destination with no visible control is not. */
      if (canView) {
        const view = createButton({
          label: strings.viewProfile || 'View profile',
          type: 'text', size: 44,   // ★ S17 (Damir 20:42): a sheet's secondary buttons are text buttons — no outline
          icon: icon('user-circle', { size: 18 }),
          onClick: goToProfile,
        });
        view.dataset.width = 'full';
        view.classList.add('c-member__view');
        content.append(view);
      }
      // payment pair — CONTACTS ONLY (round 10 guard rail)
      if (onPay || onRequestPayment) {
        const payRow = document.createElement('div');
        payRow.className = 'c-member__payrow';
        if (onPay) payRow.append(createButton({
          label: strings.sendPayment || 'Pay', type: 'text', size: 44,   // ★ S17 (Damir 20:42): a sheet's secondary buttons are text buttons — no outline
          icon: icon('arrow-up-right', { size: 18 }),
          onClick: () => { closeSheet(sheet); onPay(member); },
        }));
        if (onRequestPayment) payRow.append(createButton({
          label: strings.requestPayment || 'Request', type: 'text', size: 44,   // ★ S17 (Damir 20:42): a sheet's secondary buttons are text buttons — no outline
          icon: icon('arrow-down-left', { size: 18 }),
          onClick: () => { closeSheet(sheet); onRequestPayment(member); },
        }));
        content.append(payRow);
      }
    } else if (relation === 'pending' || relation === 'pending-in') {
      // R2 (#371, the #366 copy follow-up): an INCOMING pending request reads
      // "Request received" — "Request sent" was a lie for a member who asked US.
      // Same safety shape either way: badge only, no button, no money.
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
          // state-changing → latch (r2 guard family); shell/bridge confirms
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

  // capability-injected actions (#141) — rendered LAST in both branches
  // (an admin can still act on a blind-group member; the model has the
  // address even when the UI hides it). Sheet closes BEFORE the callback so
  // a caller's confirm modal never stacks under the sheet scrim.
  if (actions.length) {
    const actRow = document.createElement('div');
    actRow.className = 'c-member__actions';
    let acted = false;   // one latch across the row (#141 audit m8): a double-
                         // click must not fire two actions once the sheet closes
    for (const a of actions) {
      actRow.append(createButton({
        label: a.label, type: 'text', size: 44,   // ★ S17 (Damir 20:42): a sheet's secondary buttons are text buttons — no outline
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
    title: '', // content carries the identity — a title would duplicate the name
    blurDismiss: true,   // ★ S8 (#1235)
  });
  sheet.setAttribute('aria-label', strings.memberDetails || 'Member details');
  openSheet(sheet);
  return sheet;
}
