/** The channels of a bot room: which one is on the page, and the list under the title (title-panel.js). C# names the
 * channel (setSelectedChannel), says whether something waits (setChannelSelectorStatus) and sends the rows when the
 * list asks (addChannelToSelector). The names come from the server of the room: text nodes only.
 * createChatChannels({ getStrings, send, panel, getNote, onTitle, onSwitch }) → { has, index, said, name, unread,
 * open(e), … }. index = the channel on the page, also one that was just tapped; said = the last one that C# named.
 * onSwitch() runs before its messages come. */
import { markTitlePanelRow, titlePanelRow } from './title-panel.js';

const CHANNEL_ROWS_MS = 40;    // the rows come one by one: the list shows after the last one

export function createChatChannels({ getStrings, send, panel, getNote, onTitle, onSwitch }) {
  const at = { has: false, index: 0, said: 0, name: '', unread: false };
  let list = null, empty = true;     // the open list, and whether it still says that it loads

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
    /* "true" = all read; any other word = something waits */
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
      const was = list.querySelector('[data-n="' + n + '"]');   // an answer to a list that was closed can still come
      const had = was && was === document.activeElement;
      if (was) was.replaceWith(row); else list.append(row);
      if (had) row.focus({ preventScroll: true });
      panel.rowsCame(CHANNEL_ROWS_MS);
    },
  };
}
