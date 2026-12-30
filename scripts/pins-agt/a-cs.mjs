/* The threads of the 1:1 chats, C#: the places that ask the two rules, as SOURCE TEXT (comments out, white space collapsed). The rules
 * run in scripts/csh/ThreadTests.cs; the whole way of a message, with the real Ixian-Core, runs in thread-run.mjs by hand.
 *   a1 seen     — ONE function says whether a message is seen now, and the count, the notice, the sound, the reaction and the two missed
 *                 calls ask it; "the page is up" alone is asked only by the network code, which does not decide what is seen.
 *   a2 open     — ONE function says which thread a page opens on; both ways to make a page ask it, and a tap on a notification asks for
 *                 the thread of that message.
 *   a3 count    — Core's count of a contact is raised and lowered by SThreads only (the home page may put it back or set all of it to 0); the zero of an open is the zero of the shown thread.
 *   a4 words    — every text and file of the user goes through toWords() first: the main chat for a contact that does not know threads.
 *   a5 gone     — the list goes with the messages: "Clear chat", the contact, both wipes and "Delete all history".
 *   a6 last     — SLastMessage chooses the last message of the chat: behind Core's store of a new one, a reaction, both deletes, the open.
 *   a7 switches — two, read once, in this order; the second one never acts without the first; the two Developer rows stand before the row of the phone's font.
 *   a8 undo     — pins-ag1/undo.mjs takes each hook out: older pins hold the rest of these files by a hash.
 *   a9 log      — a log line of the new files holds fixed words and the type of an exception: no address, no name, no number, no text.
 * LIMITS: text, not behaviour. A second place that decides the same under another name is seen by a1 and a3 only when it uses
 * getChatPage(…) == null / != null in Node.cs or writes unreadMessageCount. The Developer rows' verbs run in SwitchRowTests.cs.
 * Breaks: breaks.mjs. */
import { readdirSync } from 'node:fs';
import { agentBack } from '../pins-ag1/undo.mjs';

export default async function ({ ok, root, stripCode, readFileSync, join }) {
  const raw = (f) => readFileSync(join(root, f), 'utf8'), code = (f) => stripCode(raw(f)), rd = (f) => code(f).replace(/\s+/g, ' ');
  const count = (t, s) => (s instanceof RegExp ? (t.match(s) || []).length : t.split(s).length - 1);
  const row = (id, text, keys) => { const bad = Object.keys(keys).filter((k) => keys[k] !== true); ok(bad.length === 0, '★ agt ' + id + ' ' + text + ' — failing: ' + JSON.stringify(bad)); };
  const files = readdirSync(join(root, 'Spixi'), { recursive: true }).map((f) => 'Spixi/' + String(f).replace(/\\/g, '/')).filter((f) => f.endsWith('.cs') && !/\/(?:bin|obj)\//.test(f));
  const where = (re) => files.flatMap((f) => (re.test(raw(f)) ? Array(count(rd(f), new RegExp(re.source, 'g'))).fill(f.split('/').pop()) : [])).sort().join();
  const TH = rd('Spixi/Meta/SThreads.cs'), PG = rd('Spixi/Pages/Chat/SingleChatPage.xaml.cs'), PT = rd('Spixi/Pages/Chat/SingleChatPage.Threads.cs'), SEEN = rd('Spixi/Pages/Chat/SingleChatPage.Seen.cs');
  const NODE = rd('Spixi/Meta/Node.cs'), SP = rd('Spixi/Network/StreamProcessor.cs'), UI = rd('Spixi/Utils/UIHelpers.cs'), SF = rd('Spixi/Utils/SpixiFlags.cs'), HOME = rd('Spixi/Pages/Home/HomePage.xaml.cs');

  row('a1', 'one function says whether a message is seen now; each place that counts, notifies or sounds asks it', {
    one: UI.includes('public static bool isMessageSeenNow(Friend friend, int channel) => Utils.getChatPage(friend)?.seesNow(channel) == true;') && SEEN.includes('internal bool seesNow(int channel) { if (!shows(channel)) return false; bool sees = !away();')
      && PT.includes('internal bool shows(int channel) => ThreadRules.seenNow(true, SThreads.on(friend), selectedChannel, channel);') && where(/ThreadRules\.seenNow\(/) === 'SingleChatPage.Threads.cs',
    hiddenPage: PG.includes('public void insertMessage(FriendMessage message, int channel) { countUnseenArrival(message, channel);') && SEEN.includes('if (SeenNowFlags.On || !shows(channel) || seenGate.isSeen ||') && SEEN.includes('() => { if (shows(channel)) updateMessageReadStatus('),
    sites: where(/isMessageSeenNow\(/) === 'Node.cs,Node.cs,Node.cs,StreamProcessor.cs,StreamProcessor.cs,UIHelpers.cs,VoIPManager.cs',
    count: NODE.includes('if (!UIHelpers.isMessageSeenNow(friend, channel) &&!friend_message.read)'),
    notice: NODE.includes('if (App.isInForeground == false || !UIHelpers.isMessageSeenNow(friend, channel))'),
    sound: NODE.includes('&& App.isInForeground && UIHelpers.isMessageSeenNow(friend, channel)'),
    pageUp: where(/isChatScreenDisplayed\(/) === 'NetworkProtocol.cs,NetworkProtocol.cs,UIHelpers.cs' && !/getChatPage\(friend\) [!=]= null/.test(NODE),
    reaction: SP.includes('UIHelpers.isMessageSeenNow(friend, resolveMessageChannel(friend, reaction.msgId, channel))'),
    calls: SP.includes('UnreadRule.missedCallCounts(false, false, false, UIHelpers.isMessageSeenNow(friend, 0))) { SThreads.count(friend, 0); friend.saveMetaData();') && count(SP, 'SThreads.noticed(friend, 0);') === 1   /* a call card stands in the main chat */
      && rd('Spixi/VoIP/VoIPManager.cs').includes('UIHelpers.isMessageSeenNow(currentCallContact, 0))) { SThreads.count(currentCallContact, 0);') && rd('Spixi/VoIP/VoIPManager.cs').includes('if (UnreadRule.missedCallCounts(currentCallInitiator, callAccepted, currentCallDeclinedLocally, false)) SThreads.noticed(currentCallContact, 0);'),
  });

  row('a2', 'one function says which thread a page opens on; a tap on a notification asks for the thread of its message', {
    both: count(PG, 'selectedChannel = SThreads.openOn(friend);') === 2 && where(/SThreads\.openOn\(/) === 'SingleChatPage.xaml.cs,SingleChatPage.xaml.cs',
    noOther: !/selectedChannel = friend\.metaData\.lastMessageChannel/.test(PG),
    tap: HOME.includes('onNoticeTap(new Address(startingScreen));') && rd('Spixi/Pages/Home/HomePage.Threads.cs').includes('SThreads.want(friend, null); if (Utils.getChatPage(friend) is SingleChatPage open) MainThread.BeginInvokeOnMainThread(() => open.openWanted()); } onChat(address, null);'),
    noticed: NODE.includes('int chatUnread = friend.getUnreadMessageCount(); SThreads.noticed(friend, channel);'),
    jump: PG.includes('if (channel != null) SThreads.want(friend, channel);') && PG.includes('if (!open.openWanted()) open.applyPendingJumpWindow(true);'),
    load: count(PG, 'loadShown();') === 1 && PT.includes('again = SThreads.on(friend) && channel != selectedChannel && !isDisposed; firstLoadDone = !again;') && PG.includes('insertMessage(message, SThreads.on(friend) ? readChannel : selectedChannel, batch);'),
  });

  row('a3', 'the count of a contact is written by the lists of its threads only, and an open takes the unread messages of its own thread away', {
    writers: where(/unreadMessageCount(?:\+\+|\s*=[^=])/) === 'HomePage.xaml.cs,HomePage.xaml.cs,HomePage.xaml.cs,HomePage.xaml.cs,SDevSeed.cs,SThreads.cs,SThreads.cs,SThreads.cs,SThreads.cs',   // the home page puts a count back, or takes all of it away
    open: SEEN.includes('if (SThreads.unreadOf(friend, selectedChannel) > 0) { SThreads.seen(friend, selectedChannel); friend.saveMetaData();') && PG.includes('SThreads.unreadOf(friend, readChannel) > 0) { SThreads.seen(friend, readChannel);'),
    hidden: SEEN.includes('friend.getUnreadMessageCount()') === false && SEEN.includes('? 0 : SThreads.unreadOf(friend, selectedChannel);') && SEEN.includes('SThreads.count(friend, channel); friend.saveMetaData();'),
    allRows: PG.includes('var messages = friend.getMessages(selectedChannel);') && /if \(SThreads\.unreadOf\(friend, selectedChannel\) > 0\) \{ SThreads\.seen\(friend, selectedChannel\); friend\.saveMetaData\(\);/.test(PG),
    front: PG.includes('if (front && SThreads.unreadOf(friend, channel) > 0) {') && PG.includes('SThreads.seen(friend, channel);'),
    list: count(PG + SEEN, 'UIHelpers.setContactStatus(friend.walletAddress, friend.online, friend.metaData.unreadMessageCount, "", 0);') === 4,
    arrival: NODE.includes('if (!friend_message_with_status.updated) { SThreads.arrived(friend, channel, friend_message);') && NODE.includes('SThreads.count(friend, channel);'),
  });

  const chatSends = [...PG.matchAll(/(.{0,11})(?:SpixiMessage \w+ = )new SpixiMessage\(SpixiMessageCode\.chat,/g)].map((m) => m[1]);
  row('a4', 'each text and each file of the user asks first in which thread it goes', {
    text: chatSends.length === 3 && chatSends.filter((x) => x.endsWith('toWords(); ')).length === 2,
    caption: /sendCaption\(caption, captionId\);/.test(PG) && count(PG, 'sendCaption(caption, captionId);') === 1,   // the third: a caption goes after its files, and these asked
    file: count(PG, 'toWords(); transfer.channel = selectedChannel;') === 1 && count(PG, 'TransferManager.prepareFileTransfer(') === 1,
    rule: PT.includes('if (SThreads.on(friend)) openThread(ThreadRules.wordsTo(AgentThreadFlags.On, SAgentChat.knowsThreads(friend), selectedChannel));') && where(/ThreadRules\.wordsTo\(/) === 'SingleChatPage.Threads.cs',
    knows: rd('Spixi/Utils/SAgentChat.cs').includes('AgentThreadFlags.On && shown(f) && SpixiProtocols.supports(f.supportedProtocols, SpixiProtocols.ThreadsId)'),
    make: PT.includes('else if (!SAgentChat.knowsThreads(friend)) pushThreads(); else if (freshThread == 0'),
  });

  const SET = rd('Spixi/Pages/Settings/SettingsPage.xaml.cs');
  row('a5', 'the list of the threads goes with the messages', {
    file: TH.includes('Path.Combine(Config.spixiUserFolder, "Chats", address)') && TH.includes('FileEnd = ".threads.json"') && !TH.includes('CreateDirectory('),
    peer: rd('Spixi/Meta/SPeerLocalStores.cs').includes('if (peer != null) SThreads.forget(peer);'),
    wipes: count(SET, 'SThreads.forget(null);') === 3 && where(/SThreads\.forget\(/) === 'SPeerLocalStores.cs,SettingsPage.xaml.cs,SettingsPage.xaml.cs,SettingsPage.xaml.cs',
    page: count(SET, 'loadCleared();') === 1 && count(rd('Spixi/Utils/SContacts.cs'), 'chat_page.loadCleared();') === 1 && PT.includes('if (SThreads.on(friend)) selectedChannel = 0; loadMessages(); pushThreads();'),
    info: rd('Spixi/Pages/Contacts/ContactDetails.xaml.cs').includes('if (threadsTold != SThreads.any(friend)) Utils.sendUiCommand(this, "setThreads", (threadsTold = !threadsTold) ? "1" : "0");') && rd('Spixi/Pages/Contacts/ContactDetails.xaml.cs').includes('agentPushed = AgentChatRules.InfoUnsent; threadsTold = false;'),
    notBack: TH.includes('if (!write || gone(f)) return;'),
  });

  row('a6', 'one place decides which message is the last one of a chat: at a new message, a reaction, a delete and the open; a mark finds the thread of its message', {
    sites: where(/SLastMessage\.afterDelete\(/) === 'SingleChatPage.xaml.cs,SingleChatPage.xaml.cs,UIHelpers.cs' && where(/CoreMessageWriter\.clearDeletedLast\(/) === 'SLastMessage.cs,SLastMessage.cs',   // a bot room; a chat with no message left
    stored: NODE.includes('var formerLast = SLastMessage.before(wallet_address); (FriendMessage? message, bool updated) friend_message_with_status; try { friend_message_with_status = FriendList.addMessageWithType(')   /* re-based (small2): a refused add keeps its mark (pins-small2 a5) */ && NODE.includes('{ SThreads.arrived(friend, channel, friend_message); SLastMessage.stored(friend, friend_message, formerLast); }'),
    reaction: SP.includes('var reaction = new ReactionMessage(spixi_message.data); SLastMessage.settle(friend);'),
    open: PG.includes('healLastMessage(arrivalKey, readChannel, messages); if (SLastMessage.settle(friend)) UIHelpers.pushChatRowLive(friend);'),
    writers: where(/\.setLastMessage\(/) === 'CoreMessageWriter.cs,HomePage.xaml.cs,Node.cs,SLastMessage.cs,StreamProcessor.cs,VoIPManager.cs',   // the others write the same message again (its marks, its text), or what a delete left
    marks: SP.includes('return SThreads.holding(friend, msgId, fallback);') && rd('Spixi/Network/SpixiPendingMessageProcessor.cs').includes('channel = SPIXI.Meta.SThreads.holding(friend, msg.id, channel); friend.setMessageSent(channel, msg.id);'),
    transfer: rd('Spixi/Meta/SpixiLocalStorageCallbacks.cs').includes('else if (EveryThreadFlags.On) ft.channel = channel;'),
  });

  const names = [...(/Rows = \{([\s\S]*?)\};/.exec(rd('Spixi/Utils/SwitchRowRules.cs')) || ['', ''])[1].matchAll(/\("([a-z0-9]+)", (\w+)\.OnKey\)/g)].map((m) => m[1] + ':' + m[2]);
  const dev = [...(/const SWITCH_ROWS = \[([\s\S]*?)\n {2}\];/.exec(raw('src/shells/dev.html')) || ['', ''])[1].matchAll(/\['([a-z0-9]+)', '([^']*)'\]/g)].filter((m, i, all) => (all[i + 1] || [])[1] === 'agentthreads' || (m[1] === 'agentthreads' && (all[i + 1] || [])[1] === 'phonefont'));   // by the neighbours: more rows follow
  row('a7', 'two switches, both ON without a stored value, read once, the second one only with the first', {
    init: count(SF, 'AgentFieldFlags.read(); EveryThreadFlags.read(); AgentThreadFlags.read(); PhoneFontFlags.read(); SeenNowFlags.read(); AgentWorkFlags.read(); AlbumGeoFlags.read(); AvatarHealFlags.read(); bool dev = false;') === 1 && where(/(?:EveryThread|AgentThread)Flags\.read\(/) === 'SpixiFlags.cs,SpixiFlags.cs',
    on: count(SF, /public const string OnKey = "flag(?:EveryThread|AgentThreads)"; public static bool On \{ get; private set; \} = true;/g) === 2,
    needs: SF.includes('On &= EveryThreadFlags.On;'),
    off: TH.includes('public static bool on(Friend? f) => EveryThreadFlags.On && f != null && f.type == FriendType.Normal && !f.bot;') && where(/\bEveryThreadFlags\.On\b/) === 'SLastMessage.cs,SThreads.cs,SThreads.cs,SpixiFlags.cs,SpixiLocalStorageCallbacks.cs',
    rows: names.join().includes('everythread:EveryThreadFlags,agentthreads:AgentThreadFlags,phonefont:PhoneFontFlags') && dev.map((m) => m[1]).join() === 'everythread,agentthreads' && dev[0][2].includes('— flagEveryThread (next start)') && dev[1][2].includes('— flagAgentThreads (next start)'),
  });

  const hooked = files.filter((f) => /SThreads|SLastMessage|EveryThread|AgentThread|isMessageSeenNow|Threads\(|toWords|loadShown|loadCleared|onNoticeTap/.test(raw(f)) && !/\/(?:SThreads|SLastMessage|LastMessageRule|ThreadRules|AgentWorkRules|SAgentWork|SAgentChat|AgentChatRules|SpixiProtocols|DownloadsIndex|(?:SingleChat|Home)Page\.Threads|SingleChatPage\.Work)\.cs$/.test(f));
  const left = hooked.filter((f) => /SThreads|SLastMessage|formerLast|EveryThread|AgentThread|isMessageSeenNow|[sS]etThreads|threadsTold|pushThreads|toWords|loadShown|loadCleared|onNoticeTap|openWanted|rowElsewhere/.test(agentBack(raw(f)).replace(/SThreads\.cs/g, '')));
  row('a8', 'the undo of the older pins takes every hook out: ' + JSON.stringify(left), { read: hooked.length >= 13, left: left.length === 0 });

  const logs = ['Spixi/Meta/SThreads.cs', 'Spixi/Meta/SLastMessage.cs', 'Spixi/Utils/LastMessageRule.cs', 'Spixi/Pages/Chat/SingleChatPage.Threads.cs', 'Spixi/Pages/Home/HomePage.Threads.cs', 'Spixi/Utils/ThreadRules.cs'].flatMap((f) => [...rd(f).matchAll(/Logging\.\w+\((.*?)\);/g)].map((m) => m[1]));
  row('a9', 'a log line of the threads holds fixed words and the type of an exception', { some: logs.length === 8, plain: logs.every((l) => /^"[^"]*"(?: \+ e\.GetType\(\)\.Name \+ "\)")?$/.test(l)) });
}
