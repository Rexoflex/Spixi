/**
 * The channels of a bot room on the chat page: which one is here, and the rows of the list under the title (title-panel.js).
 * C# names the channel (setSelectedChannel), says if something waits (setChannelSelectorStatus) and gives the rows one by one
 * when the list asks for them (addChannelToSelector). The names and the text of the room come from its server: text nodes only.
 *
 * createChatChannels({ getStrings, send, panel, getNote, onTitle, onSwitch }) → {
 *   has      C# has named a channel
 *   index    the channel on the page, also one that was tapped and that C# has not answered yet
 *   said     the one that C# named last
 *   name, unread
 *   open(e)  the title was tapped: the list, with the rows asked for anew; again = it closes
 * }
 * onSwitch() runs when C# names a channel, before its messages.
 */
import { markTitlePanelRow, titlePanelRow } from './title-panel.js';

const CHANNEL_ROWS_MS = 40;    // the rows come one by one: the list shows after the last one

export function createChatChannels({ getStrings, send, panel, getNote, onTitle, onSwitch }) {
  const at = { has: false, index: 0, said: 0, name: '', unread: false };
  let list = null, empty = true;     // the list in the open panel, and if it still says that it loads

  return {
    get has() { return at.has; },
    get index() { return at.index; },
    get said() { return at.said; },
    get name() { return at.name; },
    get unread() { return at.unread; },
    open(e) {
      if (panel.close()) return;
      const strings = getStrings() || {};
      list = panel.open({ label: strings.channels || 'Channels', note: getNote(), byKeys: !!e && e.detail === 0, onClosed: () => { list = null; } });
      empty = true;
      send('ixian:populateChannelSelector');
    },
    setSelectedChannel(index, sign, name) {
      at.has = true;
      at.index = at.said = Number(index) || 0;
      at.name = name || '';
      onSwitch();
      onTitle();
    },
    /* "true" = all read; every other word = something waits */
    setChannelSelectorStatus(status) { at.unread = String(status) !== 'true'; onTitle(); },
    addChannelToSelector(index, name, sign, unread) {
      if (!list) return;
      const n = Number(index) || 0, strings = getStrings() || {};
      const row = titlePanelRow({
        sign: '#', name: name || '', dot: unread === 'True' || unread === 'true' || unread === true, waits: strings.unreadElsewhere || 'Unread messages',
        onPick() {
          at.index = n; at.name = name || ''; at.unread = false;   // C# answers with setSelectedChannel and the messages
          onTitle();
          send('ixian:selectChannel:' + n);
          panel.close();
        },
      });
      markTitlePanelRow(row, n === at.index);
      row.dataset.n = n;
      if (empty) { list.replaceChildren(); empty = false; }
      const was = list.querySelector('[data-n="' + n + '"]');   // the answer to an open that was closed at once can still come
      const had = was && was === document.activeElement;
      if (was) was.replaceWith(row); else list.append(row);
      if (had) row.focus({ preventScroll: true });
      panel.rowsCame(CHANNEL_ROWS_MS);
    },
  };
}
