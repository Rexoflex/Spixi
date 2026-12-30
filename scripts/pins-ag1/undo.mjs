/* The agent chat's texts, and the hooks of the threads of a 1:1 chat, taken out of the C# files that other pins hold as "the rest of the file = the base" by a SHA-256. Each text
 * is exact (a changed hook stays in and the reader's hash is red), and pins-ag1/a-cs holds the hooks at their places. Takes the raw
 * text (LF) or the text with its comments out. The hooks of avatarheal go first (pins-avatarheal/a-cs), then those of the switch SeenNow (its class is in SeenGate.cs) and of an edited file (pins-revfix6/a-cs), then the phone's font (pins-look1/a-font), then the two of the threads and
 * their hooks (pins-agt/a-cs), before them the two texts of revfix8 and the hooks of "working" (pins-ag4/a-cs), then the texts of the switch of the message field, then those of the formatting switch: the classes stand in the order look,
 * formatting, field, threads, font (pins-ag2/a-cs and pins-ag3/a-cs hold the first three). A class block is taken
 * out only while no other commented block stands behind it. Not a pin. */
const PUSH = 'SAgentChat.push(this, friend, ref agentPushed);';
const lastClass = (head) => new RegExp('\\n\\n {4}/\\* ' + head + '(?:(?!\\n\\n {4}/\\*)[\\s\\S])*?\\n {4}\\}(?=\\n\\}\\n$)');
const COUNT = 'friend.metaData.unreadMessageCount', NOW = 'UIHelpers.isMessageSeenNow(friend, channel)';
/* the pictures after a restore and the name of a member in a private group (pins-avatarheal/a-cs holds them at their places) */
const HEAL = [
  ['            AvatarHealFlags.read();\n', ''], [',\n        ("avatarheal", AvatarHealFlags.OnKey)', ''],
  [/\s+SAvatarHeal\.(?:restored\(\)|clear\(\)|step\(\)|chatOpened\(friend\));/g, ''], ['            if (peer != null) SAvatarHeal.forget(peer);\n', ''], [/\s+SAvatarHeal\.answered\(friend, group_sender_address\);/, ''],
  ['resolveNick(SMemberName.of(friend, contact.Value.getNick()), contactAddress)', 'resolveNick(contact.Value.getNick(), contactAddress)'], ['string nick = SMemberName.of(friend, contact.Value.getNick());', 'string nick = contact.Value.getNick();'],
  [/((?:return|nick =) )SMemberName\.of\(friend, (who|address|a)\);/g, '$1friend.users.getUser($2)?.getNick() ?? "";'], ['var tmp_nick = SMemberName.of(friend, senderAddress);', 'var tmp_nick = friend.users.getUser(senderAddress)?.getNick();'],
  ['var rosterNick = SMemberName.of(friend, addr);', 'var rosterNick = friend.users?.getUser(addr)?.getNick();'], [/if \(SMemberName\.of\(friend, (typist|reactor_address|who)\) != ""\)/g, 'if (friend.users.hasUser($1) && friend.users.getUser($1).getNick() != "")'],
  ['(string?)MemberNameRule.orNone(FriendList.getFriend(x.RoutingAddress)?.nickname)', 'FriendList.getFriend(x.RoutingAddress)?.nickname'], ['partial class StreamProcessor : CoreStreamProcessor', 'class StreamProcessor : CoreStreamProcessor'],
];
const SEEN = [
  ['            SeenNowFlags.read();\n', ''], [',\n        ("seennow", SeenNowFlags.Key)', ''],
  ['notesWhenSeen();', 'if (!seenGate.hold("notes", clearSeenNotes)) clearSeenNotes();'],
  [/if \(!wasSeen && readWaits\(message, channel\)\) return;(?: {3}\/\/ the user cannot see it yet[^\n]*)?/, (m) => 'if (readWaits(message, channel)) return;' + (m.includes('//') ? '   // the page is still hidden: the mark and the receipt wait' : '')],
  [/if \(!message\.localSender && front && message\.type != FriendMessageType\.requestAdd && claimRead\(message\)\)(\s*\{\s*message\.sent = true;)(\s*)message\.confirmed = true;/, 'if (!message.read && !message.localSender && front && message.type != FriendMessageType.requestAdd)$1$2message.confirmed = true;$2message.read = true;'],
  ['if (wasSeen && !SeenNowFlags.On) updateMessagesReadStatus();', 'if (wasSeen) updateMessagesReadStatus();'],
  [/ {8}\/\*\* Is a message of this channel seen now: the chat's page shows its thread[^\n]*\n[^\n]*\n/, "        /** Is a message of this channel seen now: the chat's page is up and shows its thread. Whether the app is in front is the caller's question. */\n"],
  ['Utils.getChatPage(friend)?.seesNow(channel) == true;', 'Utils.getChatPage(friend)?.shows(channel) == true;'],
  ['pinnedWide = wide; ', ''], ['try { op.target.leftCovered = true; op.target.Dispose(); } catch { }', 'try { op.target.Dispose(); } catch { }'], ['if (!leaveStack(op))', 'if (!overlayStack.Remove(op))'], [/ leftCovered = !isDisposed;(?: {3}\/\/ still on the stack[^\n]*)?/, ''], ['FileMatch.opened(fm, path); ', ''], [/ {20}FileMatch\.opened\(fm, fm\.filePath\);\n/, ''], ['if (item.message != null) FileMatch.opened(item.message, item.path); ', ''],
  ['            if (incoming) SFileOwners.wrote(Path.GetFileName(transfer.filePath), Crypto.hashToString(fm.id), true);\n', ''], [/ {16}SFileOwners\.wrote\(Path\.GetFileName\(final_file_path\), "", true\);[^\n]*\n/, ''],
];
const THREADS = [
  /* small2: the body of receiveData has a name of its own, for the look of StreamProcessor.PushServer.cs (pins-small2/a-leave holds both) */
  ['private ReceiveDataResponse? receive(byte[] bytes, RemoteEndpoint endpoint, bool fireLocalNotification, bool alert)', 'public override ReceiveDataResponse? receiveData(byte[] bytes, RemoteEndpoint endpoint, bool fireLocalNotification = true, bool alert = true)'], ['partial class StreamProcessor : CoreStreamProcessor', 'class StreamProcessor : CoreStreamProcessor'],
  ...SEEN,
  /* the two switches of the threads */
  ['            EveryThreadFlags.read();\n            AgentThreadFlags.read();\n', ''],
  [',\n        ("everythread", EveryThreadFlags.OnKey),\n        ("agentthreads", AgentThreadFlags.OnKey)', ''],
  [lastClass('One switch; OFF = no new threads'), ''], [lastClass('One switch; OFF = a 1:1 chat as Core keeps it'), ''],
  /* the chat page: which thread it opens on, its verbs, its pushes, where new words go, the jump */
  ['selectedChannel = SThreads.openOn(friend);', 'selectedChannel = friend.metaData.lastMessageChannel;'],
  ['if (onThreadsVerb(current_url)) { } else ', ''], [' threadsPushed = ThreadsNone;', ''], [' pushThreads();', ''], ['loadShown();', 'loadMessages();'], ['toWords(); ', ''],
  [', int? channel = null)', ')'], [' if (channel != null) SThreads.want(friend, channel);', ''], ['{ if (!open.openWanted()) open.applyPendingJumpWindow(true); }', 'open.applyPendingJumpWindow(true)'],
  [' int rowChannel = selectedChannel;', ''], ['refreshAppRow(row, rowChannel)', 'refreshAppRow(row, selectedChannel)'],
  ['countUnseenArrival(message, channel);', 'countUnseenArrival(message);'], ['SThreads.on(friend) ? readChannel : selectedChannel, batch', 'selectedChannel, batch'], ['|| (msgs.Count == 0 && !SThreads.any(friend)))', '|| msgs.Count == 0)'],
  /* what is unread, and the last message after a delete */
  [/SThreads\.unreadOf\(friend, (?:channel|readChannel|selectedChannel)\)/g, COUNT], [/SThreads\.seen\(friend, (?:channel|readChannel|selectedChannel)\);/g, COUNT + ' = 0;'],
  [/(zeroedUnread = true;(?:(?!UIHelpers\.setContactStatus)[\s\S])*UIHelpers\.setContactStatus\(friend\.walletAddress, friend\.online, )friend\.metaData\.unreadMessageCount/, (_, a) => a + '0'],
  [/friend\.metaData\.unreadMessageCount(, "", 0\);\s*pushZeroedChatRow\(\);)/g, (_, a) => '0' + a],
  [/SLastMessage\.afterDelete\(/g, 'CoreMessageWriter.clearDeletedLast('],
  /* a new message, a reaction, a missed call: is it seen now, the count, the notice */
  ['var formerLast = SLastMessage.before(wallet_address); ', ''], [' if (!friend_message_with_status.updated) { SThreads.arrived(friend, channel, friend_message); SLastMessage.stored(friend, friend_message, formerLast); }', ''],
  [/ SLastMessage\.settle\(friend\);(?: {3}\/\/ one that comes late is not the last message)?/, ''], [' if (SLastMessage.settle(friend)) UIHelpers.pushChatRowLive(friend);', ''], [' Utils.getChatPage(friend)?.rowElsewhere(friend_message, channel);', ''],
  ['App.isInForeground == false || !' + NOW, 'App.isInForeground == false || Utils.getChatPage(friend) == null'], ['App.isInForeground && ' + NOW, 'App.isInForeground && Utils.getChatPage(friend) != null'],
  [NOW, 'UIHelpers.isChatScreenDisplayed(friend)'], [/UIHelpers\.isMessageSeenNow\((friend|currentCallContact), (?:0|resolveMessageChannel\(friend, reaction\.msgId, channel\))\)/g, 'UIHelpers.isChatScreenDisplayed($1)'],
  [' if (UnreadRule.missedCallCounts(currentCallInitiator, callAccepted, currentCallDeclinedLocally, false)) SThreads.noticed(currentCallContact, 0);', ''],
  [/ SThreads\.noticed\((?:friend, (?:channel|0)|currentCallContact, 0)\);/g, ''], [/SThreads\.count\((friend|currentCallContact), (?:channel|selectedChannel|0)\);/g, '$1.metaData.unreadMessageCount++;'],
  ['return SThreads.holding(friend, msgId, fallback);', 'return fallback;'], [/ {12}channel = SPIXI\.Meta\.SThreads\.holding\(friend, msg\.id, channel\);(?: {3}\/\/ Core names 0 for each message of a 1:1 chat| *)\n/, ''],
  [/\n {32}else if \(EveryThreadFlags\.On\) ft\.channel = channel;(?: {3}\/\/ the marks of the transfer look for the row in this thread)?/, ''],
  [/ {8}(?:\/\*\* Is a message of this channel seen now[^\n]*\n {8})?public static bool isMessageSeenNow\(Friend friend, int channel\) => Utils\.getChatPage\(friend\)\?\.shows\(channel\) == true;\n\n(?: {8}\/\*\* The chat's page is up; [^\n]*\n)?/, ''],
  /* a tap on a notification, "Show in chat", the info page, the deletes of whole chats */
  ['onNoticeTap(new Address(startingScreen));', 'onChat(new Address(startingScreen), null);'], [', item.channel);', ');'], [', src.channel);', ');'],
  [' private bool threadsTold = false;', ''], [' threadsTold = false;', ''], ['setAgentChat and setThreads of this document', 'setAgentChat of this document'], [' if (threadsTold != SThreads.any(friend)) Utils.sendUiCommand(this, "setThreads", (threadsTold = !threadsTold) ? "1" : "0");', ''],
  ['SThreads.forget(null); ', ''], ['            if (peer != null) SThreads.forget(peer);\n', ''], ['chat_page.loadCleared();', 'chat_page.loadMessages();'],
];
/* "working" and Stop (pins-ag4/a-cs holds them): their switch stands behind the phone's font, and each hook on a line beside those of the threads */
const WORK = [
  ['            AgentWorkFlags.read();\n', ''], [',\n        ("agentwork", AgentWorkFlags.WorkKey)', ''], [lastClass('One switch; OFF = the app says nothing to an agent'), ''],
  [' workPushed = "0";', ''], ['if (onWorkVerb(current_url)) { } else ', ''], [' pushWork();', ''], ['SAgentWork.opened(friend); ', ''],
  [/if \(!SAgentWork\.hold\(friend, spixi_message, (?:friend_message|cm|fm)\.id\)\) /g, ''],
  ['if (!SAgentWork.receive(friend, spixi_message.data, group_sender_address)) ', ''], ['if (!SAgentWork.speaks(friend)) ', ''],
  [' SAgentWork.sendLeft();', ''], ['SAgentWork.forget(friend.walletAddress.ToString()); ', ''], [' SAgentWork.answered(friend, channel, friend_message);', ''], ['SAgentWork.tickRows(); ', ''],
  ['if (SAgentWork.rowOf(friend) is string work) { excerpt = work; excerptSender = ""; excerptKind = "working"; } else ', ''],
];
const TEXTS = [
  ...HEAL,
  /* who owns a private group (revfix8, pins-revfix8/a-texts u7): the leave dialog of the chat page, the kind of a chats row */
  [', owner: SContacts.amOwner(friend));', ');'], ['SContacts.rowKind(friend)', 'friend.bot ? "bot" : (friend.type == FriendType.Group ? "group" : "")'],
  ...WORK,
  /* the switch of the phone's font (look1): it stands behind them */
  ['            PhoneFontFlags.read();\n', ''], [',\n        ("phonefont", PhoneFontFlags.OnKey)', ''],
  [lastClass('One switch; OFF = Android\'s pages show Roboto'), ''],
  ...THREADS,
  /* the switch of the message field */
  ['            AgentFieldFlags.read();\n', ''], [',\n        ("agentfield", AgentFieldFlags.OnKey)', ''],
  [lastClass('One switch; OFF = an agent chat has the message field'), ''],
  /* the formatting switch */
  ['            AgentFormatFlags.read();\n', ''], [',\n        ("agentformat", AgentFormatFlags.OnKey)', ''],
  [lastClass('One switch; OFF = an agent\'s answer is shown'), ''],
  /* the pages */
  ['            ' + PUSH + '\n', '\n'], [' ' + PUSH, ''],
  ['SAgentChat.onVerb(current_url, this, friend, ref agentPushed)) { } else if (', ''],
  [/ private string agentPushed = AgentChatRules\.(?:Chat|Info)Unsent;(?: {3}\/\/ the last setAgentChat of this document)?/, ''],
  [/ agentPushed = AgentChatRules\.(?:Chat|Info)Unsent;/, ''],
  /* the removals and the chats rows */
  [/SChatPrefs\.forgetAgent\((?:friend|group)\.walletAddress\??\.ToString\(\)\); /g, ''],
  ['SAgentChat.noteRow(friend, fmh.walletAddress); SAgentChat.sendUiCommand(this, "addChat"', 'Utils.sendUiCommand(this, "addChat"'],
  [' SAgentChat.noteRow(friend, helper_msg.walletAddress);', ''], [' SAgentChat.extendRow(chatsBatch, helper_msg.walletAddress);', ''], ['SAgentChat.tickRows(); ', ''],
  /* the switch */
  ['            AgentLookFlags.read();\n', ''], [',\n        ("agentlook", AgentLookFlags.OnKey)', ''],
  [lastClass('One switch; OFF = no agent chat anywhere'), ''],
];
const back = (texts) => (text) => texts.reduce((t, [now, was]) => (typeof now === 'string' ? t.split(now).join(was) : t.replace(now, was)), text);
export const agentBack = back(TEXTS);
/* only the hooks of the threads, for a pin that quotes the line that a hook stands on (for SpixiFlags.cs take agentBack: the class of the phone's font stands behind the two of the threads) */
export const threadsBack = back([...HEAL, ...WORK.slice(3), ...THREADS]);
export const healBack = back(HEAL);
