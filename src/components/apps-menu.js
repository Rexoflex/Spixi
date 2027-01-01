/** The menu of an installed app: App details, Uninstall (asks first), and for some "Invite a contact". openAppMenu({
 * app, host, onAction(action, app), allowInvite, strings, row, anchor }) → sheet. */
import { getStrings } from './strings-runtime.js';
import { icon } from './icons.js';
import { createSheet, openSheet, closeSheet } from './sheet.js';
import { createModal, openModal } from './modal.js';
import { anchorSheetToRow, clearScrimFor } from './desktop-anchors.js';

/* On a phone it stands at its row (`row`), in line with the button (`anchor`); without a row it comes from the foot. */
export function openAppMenu({ app = {}, host, onAction, allowInvite = false, strings = getStrings(), row = null, anchor = null } = {}) {
  const content = document.createElement('div');
  content.className = 'c-msgmenu';
  const list = document.createElement('div');
  list.className = 'c-msgmenu__list';

  const act = (action) => { closeSheet(sheet); if (onAction) onAction(action, app); };
  const item = (glyph, label, onClick, destructive = false) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'c-msgmenu__item';
    if (destructive) b.dataset.destructive = '';
    b.append(icon(glyph, { size: 20 }), document.createTextNode(label));
    b.addEventListener('click', onClick);
    list.append(b);
  };

  /* An app for one and for several users: a tap on it starts it alone, and this line starts it with a contact. */
  if (app.isMultiUser && app.isSingleUser && allowInvite) {
    item('user-plus', strings.launchInvite || 'Invite a contact', () => act('invite'));
  }
  item('info-circle', strings.appDetails || 'App details', () => act('details'));
  item('trash', strings.uninstall || 'Uninstall', () => {
    closeSheet(sheet);
    openModal(createModal({
      title: strings.uninstallTitle || 'Uninstall app?',
      body: (strings.uninstallBody || 'This removes {name} from your device.')
        .split('{name}').join(app.name || strings.thisApp || 'this app'),
      role: 'alertdialog', host,
      actions: [
        { label: strings.cancel || 'Cancel', type: 'text', autofocus: true },
        { label: strings.uninstall || 'Uninstall', type: 'fill', intent: 'destructive', onClick: () => { if (onAction) onAction('uninstall', app); } },
      ],
    }));
  }, true);

  content.append(list);
  const sheet = createSheet({ content, host, strings, blurDismiss: true });   // a click in another pane of the desktop closes it
  openSheet(sheet);
  anchorSheetToRow(sheet, row, { host, align: anchor || row });
  /* No dark layer when it stands at its row. */
  if (sheet.dataset.mAnchor !== undefined) clearScrimFor(sheet);
  return sheet;
}
