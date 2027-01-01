/** Contacts over the home page: the picker with its callbacks as commands for C#. The home page gives { host, bridge,
 * strings, getRoster, onClose }; nothing else of it is known here.
 * Open a chat → ixian:chat:<address> · details → ixian:details:<address> · make a group, in this page →
 * ixian:creategroup:<1|0 for blind><name>:|address|address… and ixian:groupavatar for the photo · mini app →
 * ixian:startappwith:<appId>:|<address>, with one address, because C# starts a session with one friend or group.
 * It is a layer over the page, not a page of its own: Back never sends a command. To open a chat or make a group
 * closes it. Contact details and the page for a new contact leave it open below, so the user comes back to it. */
// The bundler (build-demo-bundle) takes an import out by its one line and knows no `as`: each import here must stand on
// ONE line with plain names, or the build stops.
import { createContactsPicker, setPickerContacts, createGroupSetup, setGroupAvatar, setPickerMode, createAddContact, setAddContactAddress, setAddContactKnown, createAddContactSheet } from '../components/contacts-shell.js';
import { openSheet, closeSheet } from '../components/sheet.js';
import { isOverlayOpen, coverPage } from '../components/overlay.js';   // the page under a layer takes no focus and no key
import { slideSubscreenIn, slideSubscreenOut } from '../components/subscreen-slide.js';
import { clearPressFeedback } from '../components/pressable.js';

// so that the object that is returned can have a method of the same name
const paintGroupAvatar = setGroupAvatar;

export function mountContacts({
  host = document.body, bridge, strings, purpose = 'start', appId = '', getRoster, onClose, onExitSettled,
  /* A function, not a value: the window can change its size while this is open. true = there is a second column, and
   * C# opens the page for a new contact in it. Without it the form opens here. */
  paneAvailable,
  /* From the Account page: no slide. C# takes that page away two frames after this one is on screen, and in a slide
   * the chats list would be seen for a moment. */
  enterInstant = false,
  /* Back to a page of C#: holdBackExit(release) keeps this layer until that page is on screen, and release() then
   * takes it away. Without it the page below would be seen in between. Without holdBackExit it slides away. */
  holdBackExit = null,
  /* The same for a chat that is opened from here: it stays until C# says that the chat is on screen. */
  holdChatExit = null,
} = {}) {
  /* This layer covers the list and does not hide the page, so no event ends a press below: it is ended here. */
  clearPressFeedback();

  const overlay = document.createElement('div');
  overlay.className = 'contacts-takeover';

  let closed = false;
  /* onClose gets the reason: 'back' = the user went back, anything else = the page closed it. */
  /* The sheet "Add contact" stands on the page and not in this layer, so closing the layer must close it too. */
  let addSheet = null;
  const closeAddSheet = (opts) => { if (addSheet) { const s = addSheet; addSheet = null; closeSheet(s, opts); } };

  const close = (reason) => {
    if (closed) return;
    closed = true;
    closeAddSheet();
    /* Back slides the layer away. Closed by the page it goes at once, because what comes next has a motion of its
     * own. onClose runs now and not after the slide; `closed` keeps it from running twice. */
    const settled = () => { if (onExitSettled) { try { onExitSettled(); } catch (e) {} } };
    const hold = reason === 'back' ? holdBackExit : (reason === 'chat' ? holdChatExit : null);
    if (typeof hold === 'function') {
      let released = false;
      const release = () => { if (released) return; released = true; overlay.remove(); settled(); };
      /* A layer that is held takes no tap and no focus, but it must still catch the clicks: an inert element lets
       * them through to the page below. So its CHILDREN are inert, and the layer itself takes the focus. */
      for (const c of overlay.children) c.inert = true;
      overlay.tabIndex = -1;
      try { overlay.focus({ preventScroll: true }); } catch (e) {}
      try { hold(release); } catch (e) { release(); }
    } else if (reason === 'back') slideSubscreenOut(host, overlay, () => { overlay.remove(); settled(); }, { positioned: false });
    else overlay.remove();
    if (onClose) onClose(reason === 'back' ? 'back' : 'auto');
  };

  /* The second step for a group: name, photo, blind. The photo goes through C# (ixian:groupavatar →
   * loadGroupAvatar). */
  let groupCtrl = null;         // waits for the photo; one at a time
  let groupPanel = null;
  const openGroupSetup = (members) => {
    // C# refuses a group with fewer, and only logs it
    if (!members || members.length < 2) return;
    bridge.send('ixian:groupreset');          // C# drops a photo of a group that was not made
    groupPanel = createGroupSetup({
      members,
      strings,
      onBack: () => {                         // back to the picker; what was picked stays
        groupPanel.remove();
        groupPanel = null;
        if (groupCtrl) { groupCtrl.fail(); groupCtrl = null; }   // a photo that still waits
        picker.hidden = false;
      },
      onPickAvatar: (ctrl) => { groupCtrl = ctrl; bridge.send('ixian:groupavatar'); },
      onCreate: ({ name, blind, addresses }, ctrl) => {
        if (addresses.length < 2) { ctrl.fail(strings.groupNeedsTwo || 'Select at least 2 people to create a group.'); return; }
        // C# reads it in HomePage
        bridge.send('ixian:creategroup:' + (blind ? '1' : '0') + encodeURIComponent(name) + ':|' + addresses.join('|'));
        ctrl.done();
        // Close: C# opens the chat of the group over this page, and a setup that stays below could make the same group
        // again.
        close();
      },
    });
    picker.hidden = true;                     // it stays, with what was picked
    overlay.append(groupPanel);
    coverPage(groupPanel);
  };

  /* The target of a mini app. Close first, then send: a picker that stays below could start the app a second time. */
  const startAppWith = (selected) => {
    // One target: C# starts one session.
    const addresses = (selected || []).map((c) => c && c.address).filter(Boolean).slice(0, 1);
    // without an app or a target C# would only log it
    if (!appId || addresses.length < 1) return;
    close();
    bridge.send('ixian:startappwith:' + appId + ':|' + addresses.join('|'));
  };

  /* Add a contact, in this page: a page of C# would need a WebView of its own, which takes long to start. The form
   * lies over the picker, which stays as it is. C# answers the same commands in HomePage as in ContactNewPage, and
   * that page still exists for a scan and for a desktop with two columns. */
  let addPanel = null;
  let addValidCtrl = null;     // waits for the answer about an address
  let addValidFor = '';        // the address that it asked for
  let addSendCtrl = null;      // waits for the answer to a request

  const closeAddContact = () => {
    if (addSendCtrl) { try { addSendCtrl.fail(); } catch (e) {} addSendCtrl = null; }
    addValidCtrl = null;
    if (addPanel) { addPanel.remove(); addPanel = null; }
    picker.hidden = false;
  };

  /* First a sheet asks HOW to add: scan or type. Scan opens the form and the scanner, so the result has a field to
   * land in and the user sees it before he sends. Type opens the form with the focus in the field. With a second
   * column there is no sheet, see openAddContact. */
  const mountAddContact = () => {
    if (addPanel) return addPanel;
    addPanel = createAddContact({
      strings,
      onBack: closeAddContact,
      // C# answers with onValidAddress or onKnownAddress
      onCheckAddress: (addr, ctrl) => { addValidCtrl = ctrl; addValidFor = addr; bridge.send('ixian:checkAddress:' + addr); },
      /* C# answers each request here (onRequestResult), so no time limit is needed. */
      onSendRequest: (addr, ctrl) => { addSendCtrl = ctrl; bridge.send('ixian:request:' + addr); },
      // "Add again": the same command and the same answer; an empty text only frees the button
      onAddAgain: (addr, ctrl) => { addSendCtrl = ctrl; bridge.send('ixian:request:' + addr); },
      onScan: () => bridge.send('ixian:contactscan'),
      /* Close the form and this layer; C# opens the details. */
      onViewContact: (addr) => { if (addr) { closeAddContact(); close(); bridge.send('ixian:details:' + addr); } },
      /* The photo from the contacts that the page holds, read at the answer; null = the placeholder. */
      avatarFor: (addr) => {
        const roster = getRoster ? getRoster() : [];
        const hit = (roster || []).find((c) => c && c.address === addr);
        return hit && hit.avatar ? hit.avatar : null;
      },
    });
    picker.hidden = true;
    overlay.append(addPanel);
    coverPage(addPanel);
    return addPanel;
  };

  const openAddContact = () => {
    /* With a second column C# opens the form beside this list, which stays open. */
    if (paneAvailable && paneAvailable()) { bridge.send('ixian:newcontact'); return; }
    if (addPanel) return;
    /* Asked of the overlays and not of the variable: a sheet that slides out is still in the variable and would
     * block the next tap. */
    if (addSheet && isOverlayOpen(addSheet)) return;
    const sheet = createAddContactSheet({
      strings, host,
      onScan: () => { closeAddSheet(); mountAddContact(); bridge.send('ixian:contactscan'); },
      onEnter: () => {
        /* The sheet goes without a slide: the keyboard makes the window smaller, and a sheet that slides at its foot
         * would jump up. */
        closeAddSheet({ instant: true });
        const panel = mountAddContact();
        // inside the tap, or the system does not open the keyboard
        const input = panel.querySelector('.c-contacts-add__input');
        if (input) { try { input.focus({ preventScroll: true }); } catch (e) {} }
      },
      onDismiss: () => { if (addSheet === sheet) addSheet = null; },   // an older sheet must not clear the newer one
    });
    addSheet = sheet;
    openSheet(sheet);
  };

  const picker = createContactsPicker({
    contacts: getRoster ? getRoster() : [],
    purpose,
    strings,
    onBack: () => close('back'),           // the user's own Back; no command
    onAddContact: openAddContact,
    // The picker goes into select mode by itself, then onNext.
    onCreateGroup: () => {},
    onNext: (selected) => {
      if (purpose === 'app') { startAppWith(selected); return; }
      openGroupSetup(selected);
    },
    // opens the chat
    onOpenChat: (c) => { if (c && c.address) { close('chat'); bridge.send('ixian:chat:' + c.address); } },   // held until the chat is on screen
    // Opens the details and leaves this list open below, so that Back comes back to it.
    onViewContact: (c) => { if (c && c.address) bridge.send('ixian:details:' + c.address); },
  });
  overlay.append(picker);
  host.append(overlay);
  if (!enterInstant) slideSubscreenIn(host, overlay, null, { positioned: false, append: false });   // the stylesheet decides whether it slides
  coverPage(overlay);

  return {
    el: overlay,
    close,
    /** The contacts came again from C#. */
    setContacts(contacts) { setPickerContacts(picker, contacts); },
    /** loadGroupAvatar: the photo for the group is there. */
    setGroupAvatar(src) {
      if (groupPanel && src) paintGroupAvatar(groupPanel, src);
      if (groupCtrl) { groupCtrl.done(src); groupCtrl = null; }
    },
    /** Back to the plain list. */
    resetMode() { setPickerMode(picker, 'browse'); },

    /* The answers of C# for the form. Without an open form they do nothing, so an answer that comes late does no
     * harm. */
    /* C# sends the address back that it looked at: an answer for another one does not count. An older app sends
     * none, which counts for now. */
    addValidAddress(checked) {
      if (!addValidCtrl) return;
      if (checked != null && String(checked) !== '' && String(checked) !== addValidFor) return;
      try { addValidCtrl.done(); } catch (e) {}
      addValidCtrl = null;
    },
    addKnownAddress(kind, address, nick, checked, offer) {
      if (!addPanel) return;
      // 'contact' and 'self' are answers and no failure: the form shows them, and the question is over.
      addValidCtrl = null;
      setAddContactKnown(addPanel, kind, address, nick, checked, offer);
    },
    /** True when the request of a user who still waits here went out: the page then shows the chats list. */
    addRequestResult(ok, message) {
      if (!addSendCtrl) return false;
      const ctrl = addSendCtrl;
      addSendCtrl = null;
      if (String(ok) === '1') {
        try { ctrl.done(); } catch (e) {}
        closeAddContact();
        return true;
      }
      try { ctrl.fail(message || ''); } catch (e) {}
      return false;
    },
    addScanResult(address) {
      if (!addPanel || !address) return;
      setAddContactAddress(addPanel, address);
    },
  };
}
