/* The community rooms, C#: the hooks in the files that the harness cannot compile, as SOURCE TEXT (comments out, white space
 * collapsed). The pure rules run in scripts/csh/CommunityTests.cs. Each row names what a guard does and where it stands.
 *   g1 hooks  — the old files hold the hooks of undo.mjs and no other word of the community; with them out no such word is left.
 *   g2 drop   — the check of a packet stands before the base call, the check of a message after it; the two presence places; the
 *               received list goes through the rule; the list of a room is not written.
 *   g3 calls  — EVERY send and pay call of the app, by file and method, with the reason why it does not reach a room. A new call
 *               without a reason is red here.
 *   g4 off    — each place that is off or read-only stops before its first local change.
 *   g5 money  — the three doors of a payment, the two refusals before the dialog, the tip of the message menu.
 *   g6 loads  — the callers of loadMessages; its first statement is the gate of a room; the UI thread hands the load over.
 *   g7 node   — the start, the stop before the storage stops, the background before the flush, low memory, "delete history".
 *   g8 logs   — a log line of Spixi/Community/ is a fixed text and, at most, the name of an exception type.
 *   g9 alone  — Spixi/Community/ knows no page, no switch and no library of the service.
 *   g10 same  — the questions that decide for EVERY chat, word for word (the older pins read the files without the hooks), and how often
 *               each hook stands in each file: a lost one is red here.
 *   g11 bots  — every other test of `.bot` in the app, counted by file, with the decision for a community.
 * LIMITS: text, not behaviour (the breaks of g10 prove an exact compare, no more); the pure rules run in the harness.
 * Breaks: in this module, on the text in memory (row "breaks"): each one turns its own key red. */
import { readFileSync, readdirSync } from 'node:fs';   // the real text: the smoke's reader takes the hooks out
import { FILES, groundBack } from './undo.mjs';

const P = 'Spixi/Pages/', CHAT = P + 'Chat/SingleChatPage.xaml.cs', PART = P + 'Chat/SingleChatPage.Community.cs', INFO = P + 'Contacts/ContactDetails.xaml.cs', HOME = P + 'Home/HomePage.xaml.cs', SET = P + 'Settings/SettingsPage.xaml.cs';
const SP = 'Spixi/Network/StreamProcessor.cs', NP = 'Spixi/Network/NetworkProtocol.cs', NODE = 'Spixi/Meta/Node.cs', PAY = 'Spixi/Utils/SPayments.cs', CON = 'Spixi/Utils/SContacts.cs', APP = 'Spixi/App.xaml.cs', MAUI = 'Spixi/MauiProgram.cs';

/* the reasons of g3 */
const OFF = 'refused for a room before it (g4, g5)', NORMAL = 'only to a contact that is no group', FRESH = 'to a contact that was made just now as Normal, or to a new private group', BOT = 'only to a bot',
  FILE = 'a file transfer: a room has none, its rows hold no file', CALL = 'a call or an app session: canPlaceCall refuses every group, an app does not start in a room (g4), and none comes in for one (g2)', IN = 'an answer to a message that came in: none comes in for a room (g2)',
  NOSEND = 'sends nothing: it makes an address, or asks for a fee', ANY = 'every chat; the room has no search and no capabilities, and its first user is the anchor', LEFT = 'the loop leaves the rooms out', LOW = 'the handshake value of a room stays at 0', TX = 'the send of a payment, below the refusals of g5 or of a page that refuses a group', PAID = 'announces a transaction that is made already';
const CALLS = {
  'Spixi/Community/CommunityApp.cs': { 'FriendList.broadcastNicknameChange': [1, 'runs only with no room on the device (g10)'], 'CoreStreamProcessor.sendNickname': [1, LEFT] },
  'Spixi/Community/CommunityGuard.cs': { 'GroupChat.DeriveGroupAddress': [1, NOSEND] }, 'Spixi/Community/CommunityRooms.cs': { 'GroupChat.DeriveGroupAddress': [1, NOSEND] },
  'Spixi/Data/TransferManager.cs': { 'CoreStreamProcessor.sendMessage': [4, FILE] },
  [NODE]: { 'CoreStreamProcessor.fetchFriendsPresence': [1, BOT], 'StreamProcessor.fetchFriendsPresence': [1, 'a stored row of another chat: the rows of a room do not go through addMessageWithType; and a room is not searched for'], 'CoreStreamProcessor.transactionSend': [1, PAID], 'IxianHandler.addTransaction': [1, TX], addTransaction: [1, PAID] },
  'Spixi/MiniApps/MiniAppActionHandler.cs': { 'StreamProcessor.sendAppProtocolData': [1, ANY], 'StreamProcessor.sendAppData': [1, ANY] },
  'Spixi/MiniApps/MiniAppManager.cs': { 'StreamProcessor.sendAppRequestAccept': [1, CALL], 'StreamProcessor.sendAppRequestReject': [1, CALL] },
  [NP]: { 'CoreStreamProcessor.sendGetBotInfo': [1, BOT], 'StreamProcessor.fetchAllFriendsPresencesInSector': [1, 'a room is not searched for'] },
  [SP]: { 'CoreStreamProcessor.fetchFriendsPresence': [3, IN], 'CoreStreamProcessor.sendAppProtocols': [1, IN], 'GroupChat.DeriveGroupAddress': [1, NOSEND], sendReceivedConfirmation: [5, IN], sendAppRequest: [2, OFF] },
  [CON]: { 'CoreStreamProcessor.sendLeave': [1, OFF] },
  [PAY]: { 'CoreStreamProcessor.transactionRequest': [1, NORMAL], 'Node.sendTransactionFrom': [2, 'handleSignSend: below g5; handlePayRequest: the page refuses a group before it'], 'CoreStreamProcessor.sendMessage': [2, NORMAL] },
  'Spixi/Utils/SpixiContentPage.cs': { 'StreamProcessor.sendContactRequest': [1, FRESH] }, 'Spixi/Utils/UIHelpers.cs': { 'GroupChat.DeriveGroupAddress': [1, NOSEND] },
  'Spixi/VoIP/VoIPManager.cs': { 'StreamProcessor.sendAppRequest': [1, CALL], 'StreamProcessor.sendAppRequestReject': [2, CALL], 'StreamProcessor.sendAppData': [1, CALL], 'StreamProcessor.sendAppRequestAccept': [1, CALL], 'StreamProcessor.sendAppEndSession': [1, CALL], 'CoreStreamProcessor.sendChatMessage': [1, CALL] },
  [CHAT]: { 'StreamProcessor.fetchFriendsPresence': [2, ANY], 'SPayments.handleSignSend': [1, OFF], 'SPayments.handleFeeQuery': [1, NOSEND], 'SPayments.handleSendRequest': [1, NORMAL], 'SPayments.handlePayRequest': [1, NORMAL], 'StreamProcessor.sendTyping': [1, OFF],
    'CoreStreamProcessor.sendChatMessage': [3, OFF], 'CoreStreamProcessor.sendSpixiMessage': [1, OFF], 'StreamProcessor.sendSpixiMessage': [5, OFF], 'StreamProcessor.sendAcceptAdd': [1, OFF], 'StreamProcessor.sendAppRequest': [1, OFF], 'StreamProcessor.sendAppRequestAccept': [1, OFF],
    'StreamProcessor.sendBotAction': [3, OFF], 'IxianHandler.addTransaction': [1, OFF], 'StreamProcessor.sendContactRequest': [1, FRESH], 'StreamProcessor.sendMsgReport': [1, OFF], 'GroupChat.DeriveGroupAddress': [2, NOSEND], 'CoreStreamProcessor.sendGetAppProtocols': [1, NORMAL] },
  [INFO]: { 'SPayments.handleSignSend': [1, OFF], 'SPayments.handleFeeQuery': [1, NOSEND], 'SPayments.handleSendRequest': [1, NORMAL], 'StreamProcessor.sendBotAction': [4, OFF], 'StreamProcessor.sendAvatar': [1, OFF] },
  [P + 'Contacts/ContactNewPage.xaml.cs']: { 'StreamProcessor.sendContactRequest': [1, FRESH] },
  [HOME]: { 'SPayments.handleSignSend': [1, 'the wallet: the refusals are inside the call (g5)'], 'SPayments.handleFeeQuery': [1, NOSEND], 'StreamProcessor.sendBotAction': [1, OFF], 'StreamProcessor.transactionRequest': [1, NORMAL], 'GroupChat.CreateGroup': [1, 'a new private group; a room as a member is refused before it (g4)'], 'CoreStreamProcessor.sendSpixiMessage': [1, FRESH],
    'CoreStreamProcessor.sendContactRequest': [1, FRESH], 'StreamProcessor.sendAppRequest': [1, OFF], 'StreamProcessor.sendAcceptAdd': [1, OFF] },
  [P + 'MiniApps/MiniAppPage.xaml.cs']: { 'StreamProcessor.fetchFriendsPresence': [2, ANY], 'IxianHandler.addTransaction': [1, 'a mini app payment: its own flow'], 'StreamProcessor.sendAppData': [1, CALL], 'StreamProcessor.sendAppProtocolData': [1, CALL], 'StreamProcessor.sendAppEndSession': [1, CALL], 'GroupChat.DeriveGroupAddress': [2, NOSEND] },
  [SET]: { 'FriendList.broadcastAvatarChange': [1, LOW] },
};
const CALL_RE = /(?<![\w.])((?:Core)?StreamProcessor\.(?:send\w+|fetch\w+|request\w+)|FriendList\.broadcast\w+|(?:\w+\.)*transaction(?:Request|Send)|(?:\w+\.)*addTransaction|Node\.sendTransaction\w*|SPayments\.handle\w+|GroupChat\.\w+)\s*[(),;]/g;
const BARE_RE = /(?<![\w.])(send[A-Z]\w*|fetchFriendsPresence|requestBotUser|requestAvatar)\s*\(/g;

const Q = 'CommunityGuard.isCommunity(friend)', OPEN = 'CommunityGuard.isOpenRoom(friend)', STOP = 'if (' + Q + ') { return; }';
/* g4: file, the head of the method, the stop, the first local change or send after it */
const PLACES = {
  typing: [CHAT, null, 'sendsTyping(SPrivacyPrefs.typingIndicators) && !' + Q, 'StreamProcessor.sendTyping(friend);'],
  accept: [CHAT, 'public void onAcceptFriendRequest()', STOP, 'friend.approved = true;'],
  send: [CHAT, 'public void onSend(string str, string reply_to_id_hex = "")', 'if (str.Length < 1 || ' + Q + ')', 'composeReply('],
  edit: [CHAT, 'private void onEditMessage(string idHex, string newText)', OPEN + ', Clock.getTimestamp()', 'Node.addMessageWithType('],
  file: [CHAT, 'public async Task onSendFile(bool media = true)', 'if (' + OPEN, 'await '],
  prepared: [CHAT, 'private FriendMessage? sendPreparedFile(string fileName, Stream stream, string filePath)', 'if (' + Q + ') { return null; }', 'TransferManager.'],
  media: [CHAT, 'private bool mediaAllowed()', '!' + OPEN, 'Utils.hidesParticipants(friend)'],
  caption: [CHAT, 'private void sendCaption(string caption, byte[] captionId)', '|| ' + Q + ')', 'Node.addMessageWithType('],
  app: [CHAT, 'public void onApp(string app_id)', 'if (' + OPEN + ')', 'homePage.onJoinApp('],
  join: [CHAT, 'public void onJoinApp(string app_id)', STOP, 'findJoinRow('],
  joinAccept: [CHAT, 'private void sendJoinAccept(string? app_id)', OPEN, 'StreamProcessor.sendAppRequestAccept('],
  decline: [CHAT, 'private void onAppDecline(string msgIdHex)', OPEN, 'StreamProcessor.sendSpixiMessage('],
  install: [CHAT, 'public async void onInstallApp(string app_url)', '&& !' + Q + ')', 'homePage.onInstallApp('],
  installFetch: [CHAT, 'public async void onInstallApp(string app_url)', Q + ' ? null : ', 'await Node.MiniAppManager.fetch('],
  kick: [CHAT, 'private void onKickUser(Address address)', STOP, 'StreamProcessor.sendBotAction('],
  ban: [CHAT, 'private void onBanUser(Address address)', STOP, 'StreamProcessor.sendBotAction('],
  mute: [CHAT, 'private void setChatNotifications(bool enabled)', 'if (!' + Q + ') ', 'StreamProcessor.sendBotAction('],
  menu: [CHAT, 'private void onContextAction(string action, string msg_id_hex)', 'switch(' + Q + ' ? CommunityRules.readOnlyAction(action) : action)', 'case "'],
  tip: [CHAT, 'private void onContextAction(string action, string msg_id_hex)', 'hideParticipantAddresses || ' + Q + ')', 'friend.addReaction('],
  request: [CHAT, 'private void onContextAction(string action, string msg_id_hex)', 'CommunityGuard.isNoPerson(req_msg.senderAddress)', 'FriendList.addFriend('],
  cancelInvite: [CHAT, 'private void onContextAction(string action, string msg_id_hex)', 'inv_msg.type == FriendMessageType.appSession && inv_msg.localSender && !' + OPEN + ')', 'case "deleteMessage"'],
  chatType: [CHAT, null, 'if (' + OPEN + ') { chat_type', '"setChatMode"'],
  autoDownload: [CHAT, null, 'S11ChatRules.contactOkForAuto(isRoom, ' + OPEN + ',', 'senderOk);'],
  silentDelete: [CHAT, 'private static void sendSilentMsgDelete(Friend friend, byte[] msg_id, int channel)', 'if (!' + Q + ') ', 'StreamProcessor.sendSpixiMessage('],
  silentReaction: [CHAT, 'private static void sendSilentReaction(Friend friend, byte[] msg_id, string reaction, int channel)', 'if (!' + Q + ') ', 'StreamProcessor.sendSpixiMessage('],
  receipt: [CHAT, null, 'sendsReadReceipt(SPrivacyPrefs.readReceipts, ' + OPEN, 'new SpixiMessage(SpixiMessageCode.msgRead,'],
  voiceCap: [CHAT, 'public static bool voiceCapFor(Friend? f)', '!CommunityGuard.isOpenRoom(f)', 'FriendState.Approved'],
  voice: [CHAT, 'private bool sendVoiceInline(string text, ref bool stored)', 'if (' + Q + ') { return false; }', 'Node.addMessageWithType('],
  voiceFile: [CHAT, 'private bool sendVoiceFile(List<byte[]> packets, ref bool stored)', 'if (' + OPEN, 'Directory.'],
  verbAdd: [CHAT, null, 'if (CommunityRooms.mayAdd(friend, current_url.Substring("ixian:sendContactRequest:".Length))) ', 'sendContactRequestGuarded('],
  infoAdd: [INFO, null, 'if (CommunityRooms.mayAdd(friend, current_url.Substring("ixian:sendContactRequest:".Length))) ', 'sendContactRequestGuarded('],
  infoKick: [INFO, 'private void kickNow(', STOP, 'StreamProcessor.sendBotAction('], infoBan: [INFO, 'private void banNow(', STOP, 'StreamProcessor.sendBotAction('],
  photo: [INFO, 'private bool amGroupOwner()', '|| ' + Q + ')', 'friend.users.getOwner()'],
  homeApp: [HOME, 'onStartAppWith(', '|| CommunityGuard.isCommunity(targets[0]))', 'onJoinApp('],
  homeAccept: [HOME, 'private void onAcceptRequest(string address)', '|| ' + Q + ')', 'friend.approved = true;'],
  homeMute: [HOME, null, 'if (!CommunityGuard.isCommunity(mf)) ', 'StreamProcessor.sendBotAction(mf,'],
  askKick: [CHAT, 'private async void confirmMemberAction(SafetyRules.ConfirmVerb verb, string str_address)', STOP, 'new Address(str_address)'],
  infoAsk: [INFO, 'private void confirmMember(SafetyRules.ConfirmVerb verb, string strAddress, Action act)', STOP, 'new Address(strAddress)'],
  byName: [CHAT, 'private Address? reverseResolveSenderByNick(string nick)', '|| ' + Q + ')', 'friend.users'],
  heal: [CHAT, null, 'CoreMessageWriter.healLast(messages, last, friend.metaData.lastMessageChannel, readChannel, ' + OPEN + ');', 'if (at >= 0)'],
  addNew: [P + 'Contacts/ContactNewPage.xaml.cs', 'public static AddContactOutcome addContactCore(string recipient_address_string, out string? contactName, Friend? addAgain = null)', 'if (CommunityGuard.isNoPerson(recipient_address)) { return AddContactOutcome.InvalidAddress; }', 'FriendList.getFriend(recipient_address)'],
  addGuarded: ['Spixi/Utils/SpixiContentPage.cs', 'public void sendContactRequestGuarded(string str_address)', 'if (CommunityGuard.isNoPerson(address)) { return; }', 'FriendList.addFriend('],
  newGroup: [HOME, null, 'if (addresses.Count > 1 && !addresses.Exists(x => CommunityGuard.isNoPerson(x.PaymentAddress) || CommunityGuard.isNoPerson(x.RoutingAddress)))', 'HandlePickSucceeded(this, addresses, groupName, blindMode, false);'],
  links: [INFO, 'private void pushSharedItems()', 'if (!' + OPEN + ')', 'Friend scanned = friend;'],
  leave: [CON, 'leaveGroup(Friend group)', 'if (!CommunityGuard.isCommunity(group)) ', 'CoreStreamProcessor.sendLeave('],
};
/* g10: how often each question stands in the hooked files, and the texts that decide for every chat */
const HOOKS = {
  [NODE]: { isOpenRoom: 2 }, [NP]: { isNoPerson: 2, isCommunity: 2 }, [SP]: { dropsPacket: 1, dropsMessage: 1, isCommunity: 1, received: 1 }, [CON]: { isCommunity: 4, forget: 1 }, [PAY]: { paysGroup: 2 }, 'Spixi/Utils/SpixiContentPage.cs': { isNoPerson: 1 },
  [CHAT]: { mayAdd: 1, isCommunity: 24, isOpenRoom: 20, shown: 1, readOnlyAction: 1, isNoPerson: 1, shownCount: 1 }, [INFO]: { isCommunity: 9, shownCount: 1, shown: 1, mayAdd: 1, isOpenRoom: 1 },
  [P + 'Contacts/ContactNewPage.xaml.cs']: { isNoPerson: 1 }, [HOME]: { isNoPerson: 2, isCommunity: 3, isOpenRoom: 2 },
};
const GUARD = 'Spixi/Community/CommunityGuard.cs', ROOMS = 'Spixi/Community/CommunityRooms.cs', CAPP = 'Spixi/Community/CommunityApp.cs';
const SAME = {
  isCommunity: [GUARD, 'public static bool isCommunity(Friend? friend) => friend != null && friend.type == FriendType.Group && CommunityRules.hasMark(friend.supportedProtocols);'],
  isOpenRoom: [GUARD, 'public static bool isOpenRoom(Friend friend) => friend.bot || isCommunity(friend);'],
  isGroup: [GUARD, 'private static bool isGroup(Address? address) => findFriend(address)?.type == FriendType.Group || isNoPerson(address);'],
  isNoPerson: [GUARD, 'public static bool isNoPerson(Address? address) => address != null && CommunityRules.holds(address.addressNoChecksum, addresses);'],
  packet: [GUARD, 'public static bool dropsPacket(byte[]? bytes) { byte[][] own = addresses; if (own.Length == 0) { return false; } bool drop = CommunityRules.holds(bytes, own); try { drop = drop || CommunityRules.holds(contentOf(bytes!), own); } catch (Exception) { } if (drop) { Logging.warn("Community: a packet that names a local room was dropped."); } return drop; }'],
  message: [GUARD, 'public static bool dropsMessage(Friend? friend) { bool drop = isCommunity(friend); if (drop) { Logging.warn("Community: a message for a local room was dropped."); } return drop; }'],
  quiet: [GUARD, 'private static void quiet(Friend room) { room.requestedPresence = NoSearch; room.updatedSectorNodes = NoSearch; room.streamCapabilities = 0; }'],
  amAdmin: [INFO, 'bool amAdmin = friend.metaData.botInfo != null && friend.metaData.botInfo.admin && !CommunityGuard.isCommunity(friend);'],
  noOwner: [INFO, 'bool blindGroup = friend.type != FriendType.Group || blind || CommunityGuard.isCommunity(friend);'],
  amOwner: [INFO, 'bool amOwner = false; if (friend.type == FriendType.Group && !CommunityGuard.isCommunity(friend))'],
  noOwnerChat: [CHAT, 'bool blindGroup = friend.type != FriendType.Group || Utils.hidesParticipants(friend) || CommunityGuard.isCommunity(friend);'],
  chatMode: [CHAT, '(friend.metaData.botInfo.admin && !CommunityGuard.isCommunity(friend)).ToString(), friend.metaData.botInfo.serverDescription, send_notification.ToString(), (friend.metaData.botInfo.hideParticipantAddresses || CommunityGuard.isCommunity(friend)).ToString());'],
  shown: [ROOMS, 'shown(Friend chat) { if (!CommunityGuard.isCommunity(chat)) { return chat.users!.contacts; }'],
  shownCount: [ROOMS, 'public static int shownCount(Friend chat) => chat.users!.contacts.Count - (CommunityGuard.isCommunity(chat) && sound(chat) ? 1 : 0);'],
  mayAdd: [ROOMS, 'public static bool mayAdd(Friend chat, string address) { if (!CommunityGuard.isCommunity(chat)) { return true; }'],
  nickname: [CAPP, 'public static void broadcastNickname() { if (CommunityGuard.rooms().Count == 0) { FriendList.broadcastNicknameChange(); return; }'],
  history: [CAPP, 'public static void deleteEntireHistory(Action<Friend> room) { if (CommunityGuard.rooms().Count == 0) { FriendList.deleteEntireHistory(); return; }'],
  pageRead: [PART, 'private int roomWindow(int window) => CommunityGuard.isCommunity(friend) && CommunityStore.of(friend).keepsList ? 100 : window;'],
};
/* g11: the tests of `.bot` that stay, by file. A community is no bot: "bot or group" already takes it, "only a bot" leaves it out. */
const BOTS = {
  [GUARD]: [2, 'the question itself; the keys of a message that came over a bot'], [NODE]: [4, 'two for a bot only, one "bot or group", and the old-row test of the notice, which a room takes as a group does'], 'Spixi/Meta/SNotificationPrefs.cs': [3, 'the data of the room decides before them'],
  'Spixi/Meta/SpixiLocalStorageCallbacks.cs': [1, 'bot or group'], [NP]: [1, 'a bot only'], [SP]: [10, 'below the two drops: nothing for a room comes there'], 'Spixi/Utils/DownloadsIndex.cs': [1, 'a room holds no file'], 'Spixi/Utils/OpenFail.cs': [1, 'below the first drop'],
  'Spixi/Utils/SAddAgain.cs': [1, 'the type is asked too'], 'Spixi/Utils/SAgentChat.cs': [1, 'the type is asked too: a room is no agent chat'], [CON]: [2, 'bot or group'], [PAY]: [1, 'the type is asked too'],
  [CHAT]: [31, 'bot or group, a bot only, the sign "edited" (a room shows it as a group does), or a place that a room does not reach (g4)'], [INFO]: [5, 'bot or group, a bot only, or a log word'], [P + 'Contacts/ContactNewPage.xaml.cs']: [1, 'the type is asked too'],
  [HOME]: [11, 'the kind of the row is "group", as for a group; the rest asks the type or the state too'], 'Spixi/Platforms/iOS/SPushPrefsShare.cs': [1, 'the type is asked too'],
};
/* g6: the callers of loadMessages() by file */
const LOADS = { [CHAT]: 10, [CON]: 1, [SET]: 1 };

export default async function ({ ok, root, stripCode, join }) {
  const files = readdirSync(join(root, 'Spixi'), { recursive: true }).map((f) => 'Spixi/' + String(f).replace(/\\/g, '/')).filter((f) => f.endsWith('.cs') && !/\/(?:bin|obj)\//.test(f));
  const tree = Object.fromEntries(files.map((f) => [f, stripCode(readFileSync(join(root, f), 'utf8').replace(/\r\n/g, '\n')).replace(/\s+/g, ' ')]));
  const count = (t, s) => t.split(s).length - 1;
  const order = (t, ...parts) => { let at = -1; for (const p of parts) { at = t.indexOf(p, at + 1); if (at < 0) return false; } return true; };
  /* the block after `sig` (the one place where a block follows it), by brace matching outside literals; '' = not found */
  const body = (t, sig) => {
    const at = t.search(new RegExp(sig.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + (sig.endsWith(')') ? '' : '[^;{]*\\)') + ' \\{'));
    if (at < 0) return '';
    const open = t.indexOf('{', at + sig.length);
    for (let i = open, d = 0; i < t.length; i++) {
      if (t[i] === '"' || t[i] === "'") { const q = t[i]; for (i++; i < t.length && t[i] !== q; i++) if (t[i] === '\\') i++; continue; }
      if (t[i] === '{') d++; else if (t[i] === '}' && --d === 0) return t.slice(open, i + 1);
    }
    return '';
  };

  const look = (src) => {
    const r = {}, set = (row, key, good, why = '') => { if (!good) (r[row] ||= []).push(key + (why ? ' (' + why + ')' : '')); };
    /* g1 */
    const WORD = /\bCommunity(?!Toolkit)[A-Z]\w*|\bloadsInTheGate\b|\brefusesGroup\b|\bafterHistory\b|\bnoticeMessage\b/;
    for (const f of files) {
      if (f.startsWith('Spixi/Community/') || f === PART) continue;
      const left = groundBack(src[f]).match(WORD);
      set('g1', FILES.includes(f) ? 'changed' : 'elsewhere', !left, left ? f.split('/').pop() + ': ' + left[0] : '');
      set('g1', 'place', !/(?:\)|\belse) (?:if \(!?Community|if \(loadsInTheGate)/.test(src[f]), f.split('/').pop());
      set('g1', 'hooked', FILES.includes(f) === WORD.test(src[f]), f.split('/').pop());
    }
    /* g2 */
    const rcv = body(src[SP], 'receiveData('), prs = body(src[SP], 'handleAppProtocols(');
    set('g2', 'packet', order(rcv, 'if (isIgnoredRequest(bytes) || CommunityGuard.dropsPacket(bytes)) { return null; }', 'base.receiveData('));
    set('g2', 'message', order(rcv, 'base.receiveData(', 'if (rdr == null || CommunityGuard.dropsMessage(rdr.friend)) { return null; }', '.online'));
    set('g2', 'list', order(prs, 'if (friend == null || ' + Q + ')', 'return;', 'friend.supportedProtocols = CommunityRules.received(data.protocolIds)!;') && count(src[SP], '.supportedProtocols =') === 1);
    for (const m of ['handleUpdatePresence(', 'handleKeepAlivePresence(']) set('g2', 'presence', order(body(src[NP], m), 'if (f != null && !CommunityGuard.isCommunity(f))', 'f.relayNode'), m);
    /* g3 */
    for (const f of files) {
      const have = {};
      const t = src[f].replace(/\b(?:SPIXI|IXICore)\.(?:\w+\.)*(?=(?:Core)?StreamProcessor\.|Node\.|SPayments\.|FriendList\.|GroupChat\.|IxianHandler\.)/g, '');   // a call with its namespace
      for (const re of f === SP ? [CALL_RE, BARE_RE] : [CALL_RE]) for (const m of t.matchAll(re)) have[m[1]] = (have[m[1]] || 0) + 1;
      const want = CALLS[f] || {};
      for (const c of new Set([...Object.keys(have), ...Object.keys(want)])) set('g3', 'reason', (have[c] || 0) === (want[c]?.[0] || 0), f.split('/').pop() + ' ' + c + ' ' + (have[c] || 0) + ' calls, ' + (want[c]?.[0] || 0) + ' with a reason');
    }
    /* g4 */
    for (const [k, [f, sig, stop, first]] of Object.entries(PLACES)) { const t = sig ? body(src[f], sig) : src[f], at = t.indexOf(stop); set('g4', k, at >= 0 && t.indexOf(first) > at && (sig || count(t, stop) === 1)); }
    set('g4', 'infoMute', count(src[INFO], 'if (!' + Q + ') StreamProcessor.sendBotAction(friend, SpixiBotActionCode.enableNotifications') === 2);
    set('g4', 'photoOwner', order(src[INFO], 'if (!amGroupOwner()', '_ = changeGroupPhotoAsync();') && count(src[INFO], 'changeGroupPhotoAsync();') === 1);
    set('g4', 'undo', src[CHAT].includes('if (friend == null || ' + Q + ') { return; } bool declinedIncoming'));
    set('g4', 'shared', body(src[CON], 'sharedGroups(Friend friend)').includes('f.type == FriendType.Group && !CommunityGuard.isCommunity(f) && f.users'));
    /* g5 */
    const sign = body(src[PAY], 'public static async void handleSignSend('), FAILS = '{ Utils.sendUiCommand(page, "signSendResult", "fail", SpixiLocalization._SL("global-invalid-address-text")); return; }';
    set('g5', 'before', order(sign, 'ExtendedAddress.Validate(addr)', 'if (CommunityGuard.paysGroup(new ExtendedAddress(addr))) ' + FAILS, 'resolveExtendedAddress(', 'confirmAndAuth('));
    set('g5', 'after', order(sign, 'resolveExtendedAddress(', 'if (CommunityGuard.paysGroup(to)) ' + FAILS, 'confirmAndAuth(', 'Node.sendTransactionFrom('));
    for (const f of [CHAT, INFO]) set('g5', 'page', count(src[f], 'if (!SPayments.refusesGroup(this, friend)) SPayments.handleSignSend(') === 1 && count(src[f], 'SPayments.handleSignSend(') === 1, f.split('/').pop());
    set('g5', 'request', order(body(src[CHAT], 'private void onPayRequest(string msg_id)'), 'if (friend.bot || friend.type == FriendType.Group) { Utils.sendUiCommand(this, "payRequestResult", msg_id, "gone", ""); return; }', 'SPayments.handlePayRequest('));
    set('g5', 'answer', order(body(src[PAY], 'public static bool refusesGroup('), 'if (friend.type != FriendType.Group) { return false; }', 'Utils.sendUiCommand(page, "signSendResult", "fail"', 'return true;'));
    set('g5', 'both', src['Spixi/Community/CommunityGuard.cs'].includes('paysGroup(ExtendedAddress to) => isGroup(to.PaymentAddress) || isGroup(to.RoutingAddress);'));
    /* g6 */
    const have = {}; for (const f of files) { const n = count(src[f].replace('public void loadMessages()', ''), 'loadMessages();') ; if (n && f !== PART) have[f] = n; }
    set('g6', 'callers', JSON.stringify(Object.entries(have).sort()) === JSON.stringify(Object.entries(LOADS).sort()), JSON.stringify(have));
    set('g6', 'first', body(src[CHAT], 'public void loadMessages()').startsWith('{ if (loadsInTheGate()) { return; } '));
    set('g6', 'one', count(src[CHAT], 'friend.getMessages(readChannel, roomWindow(window))') === 1 && !/getMessages\((?:\w+|0), (?!roomWindow\(window\)\))/.test(src[CHAT]));
    set('g6', 'hands', order(body(src[PART], 'private bool loadsInTheGate()'), 'if (friend == null || !' + Q + ' || CommunityStore.of(friend).held) { return false; }', 'if (!MainThread.IsMainThread) { store.run(loadMessages); return true; }', 'store.post(() =>', 'store.run(loadMessages);', 'return true;'));
    /* g7 */
    set('g7', 'start', order(body(src[NODE], 'preStart()'), 'FriendList.loadContacts()', 'CommunityApp.start();') && count(src[NODE], 'CommunityApp.start();') === 1);
    set('g7', 'stop', order(body(src[NODE], 'static private void stop()'), 'CommunityApp.stop();', 'IxianHandler.localStorage.stop();'));
    set('g7', 'low', order(body(src[NODE], 'onLowMemory()'), 'CommunityApp.lowMemory(excludeAddresses); FriendList.onLowMemory(excludeAddresses);'));
    for (const [f, n] of [[APP, ''], [MAUI, 'SPIXI.']]) set('g7', 'background', count(src[f], n + 'CommunityApp.background(); ' + n + 'CoreMessageWriter.writeArrivalsNow();') === 1 && count(src[f], 'CommunityApp.') === 1, f.split('/').pop());
    set('g7', 'history', order(body(src[CON], 'removeHistory(Friend friend)'), 'if (' + Q + ')', 'store.post(() => store.deleteHistory(() => afterHistory(friend), () => showHistory(friend)), true); return true;', 'if (!friend.deleteHistory())', 'afterHistory(friend); showHistory(friend); return true;') && src[SET].includes('CommunityApp.deleteEntireHistory(room => SContacts.removeHistory(room));'));
    set('g7', 'notice', count(src[NODE], 'return noticeMessage(') === 1 && count(src[NODE], 'noticeMessage(') === 2);
    /* g8, g9 */
    const own = files.filter((f) => f.startsWith('Spixi/Community/'));
    set('g9', 'files', own.length === 7);
    for (const f of own) {
      set('g8', 'all', count(src[f], 'Logging.') === [...src[f].matchAll(/Logging\.\w+\(([^;]*)\);/g)].length, f);
      for (const m of src[f].matchAll(/Logging\.\w+\(([^;]*)\);/g)) set('g8', 'fixed', /^"[^"]*"(?: \+ e\.GetType\(\)\.Name \+ "[^"]*")?$/.test(m[1]), m[1]);
      set('g8', 'only', !/Console\.|Debug\.|Trace\./.test(src[f]), f);
      set('g9', 'noPage', !/Microsoft\.Maui|MainThread|Utils\.|UIHelpers|\bHomePage\b|SingleChatPage/.test(src[f]), f);
      set('g9', 'noSwitch', !/Flags\b|Preferences/.test(src[f]), f);
      set('g9', 'noLibrary', !/Community\.(?:Client|Engine)/.test(src[f]), f);
    }
    /* g10, g11 */
    for (const f of FILES) {
      const have = {}; for (const m of src[f].matchAll(/\bCommunity(?:Guard|Rooms|Rules)\.(\w+)/g)) have[m[1]] = (have[m[1]] || 0) + 1;
      const want = HOOKS[f] || {};
      for (const c of new Set([...Object.keys(have), ...Object.keys(want)])) set('g10', 'count', have[c] === want[c], f.split('/').pop() + ' ' + c + ' ' + (have[c] || 0) + ', planned ' + (want[c] || 0));
    }
    for (const [k, [f, text]] of Object.entries(SAME)) set('g10', k, count(src[f], text) === 1);
    for (const f of files) set('g11', 'decided', (src[f].match(/\.bot\b/g) || []).length === (BOTS[f]?.[0] || 0), f.split('/').pop() + ' ' + (src[f].match(/\.bot\b/g) || []).length);
    return r;
  };

  const ROWS = {
    g1: 'the hooks of the community rooms stand only in the ' + FILES.length + ' files of undo.mjs; with them out no word of the community is left in any other C# file',
    g2: 'a packet that names a local room is dropped before the base call, a message for one after it; no presence for one; a received list goes through the rule and never into a room',
    g3: 'every send and pay call of the app is in the list with a reason',
    g4: 'each place that is off or read-only in a community stops before its first local change',
    g5: 'a payment to a group is refused with an answer at each of the three doors, before the dialog, for the payment and the routing address, also after the resolve',
    g6: 'each caller of loadMessages is in the list, and the load of a room runs in its gate, never on the UI thread',
    g7: 'the start, the stop, the background, low memory and "delete history" of a room stand at their places',
    g8: 'no log line of Spixi/Community/ holds an address or a text',
    g9: 'Spixi/Community/ knows no page, no switch and no library of the service',
    g10: 'the questions that decide for every chat are the planned text, and each hook stands as often as planned',
    g11: 'every other test of a bot in the app has a decision for a community',
  };
  const now = look(tree);
  for (const [k, text] of Object.entries(ROWS)) ok(!now[k], '★ commb1 ' + k + ' ' + text + ' — failing: ' + JSON.stringify(now[k] || []));

  /* the breaks: one replacement in one file, in memory; the planned key must be red, and no other one but
   * the counts over whole files (g1.changed, g10.count, g11) and, for a place of g4, the rows that hold the same call */
  const B = [
    [HOME, 'if (targets.Count < 1', 'if (CommunityGuard.isCommunity(null) || targets.Count < 1', ['g1.changed']], ['Spixi/Utils/UIHelpers.cs', 'namespace SPIXI', 'namespace CommunityX', ['g1.elsewhere', 'g1.hooked']],
    [SP, ' || CommunityGuard.dropsPacket(bytes)', '', ['g2.packet']], [SP, ' || CommunityGuard.dropsMessage(rdr.friend)', '', ['g2.message']], [SP, 'CommunityRules.received(data.protocolIds)!', 'data.protocolIds', ['g2.list']], [NP, 'if (f != null && !CommunityGuard.isCommunity(f))', 'if (f != null)', ['g2.presence']],
    [CHAT, 'private bool mediaAllowed() {', 'private bool mediaAllowed() { StreamProcessor.sendTyping(friend);', ['g3.reason']], [CHAT, 'private bool mediaAllowed() {', 'private bool mediaAllowed() { SPIXI.Meta.Node.sendTransactionFrom(a, b, c, null);', ['g3.reason']], [CHAT, 'public void onAcceptFriendRequest() { ' + STOP, 'public void onAcceptFriendRequest() { friend.approved = true; ' + STOP, ['g4.accept']], [HOME, 'public static void joinCommunity() {', 'public static void joinCommunity() { FriendList.broadcastAvatarChange();', ['g3.reason']],
    ...Object.entries(SAME).map(([k, [f, text]]) => [f, text, text.slice(0, -1) + ' ' + text.slice(-1), ['g10.' + k]]),
    [CHAT, 'CommunityRooms.shown(friend)', 'friend.users.contacts', ['g10.count']], [HOME, 'private void onAcceptRequest(string address) {', 'private void onAcceptRequest(string address) { bool b = mf.bot;', ['g11.decided']], [HOME, 'if (!CommunityGuard.isCommunity(mf)) ', 'if (mute) if (!CommunityGuard.isCommunity(mf)) ', ['g1.place']],
    ...Object.entries(PLACES).map(([k, [f, sig, stop]]) => [f, sig ? [sig, stop] : stop, null, ['g4.' + k]]),
    [INFO, 'if (!' + Q + ') StreamProcessor.sendBotAction(', 'StreamProcessor.sendBotAction(', ['g4.infoMute']], [CON, '!CommunityGuard.isCommunity(f) && ', '', ['g4.shared']], [CHAT, '|| ' + Q + ') { return; } bool declinedIncoming', ') { return; } bool declinedIncoming', ['g4.undo']],
    [PAY, 'if (CommunityGuard.paysGroup(new ExtendedAddress(addr)))', 'if (false)', ['g5.before']], [PAY, 'if (CommunityGuard.paysGroup(to))', 'if (false)', ['g5.after']], [INFO, 'if (!SPayments.refusesGroup(this, friend)) ', '', ['g5.page']], [CHAT, 'if (!SPayments.refusesGroup(this, friend)) ', '', ['g5.page']], [CHAT, ['private void onPayRequest(string msg_id)', ' || friend.type == FriendType.Group'], '', ['g5.request']], [PAY, 'if (friend.type != FriendType.Group) { return false; }', 'if (true) { return false; }', ['g1.changed', 'g5.answer']],
    ['Spixi/Community/CommunityGuard.cs', ' || isGroup(to.RoutingAddress)', '', ['g5.both']],
    [CHAT, 'private bool mediaAllowed() {', 'private bool mediaAllowed() { loadMessages();', ['g6.callers']], [CHAT, 'if (loadsInTheGate()) { return; } ', '', ['g6.first']], [CHAT, 'friend.getMessages(readChannel, roomWindow(window))', 'friend.getMessages(readChannel, window)', ['g6.one']], [PART, 'if (!MainThread.IsMainThread) { store.run(loadMessages); return true; }', 'store.run(loadMessages); return true;', ['g6.hands']],
    [NODE, ' CommunityApp.start();', '', ['g1.changed', 'g7.start']], [NODE, ' CommunityApp.stop();', '', ['g7.stop']], [NODE, 'CommunityApp.lowMemory(excludeAddresses); ', '', ['g7.low']], [APP, 'CommunityApp.background(); ', '', ['g1.hooked', 'g7.background']], [CON, 'store.deleteHistory(() => afterHistory(friend), () => showHistory(friend))', 'friend.deleteHistory()', ['g1.changed', 'g7.history']],
    ['Spixi/Community/CommunityApp.cs', '"Community: a room is not whole, it stays read-only."', '"Community: " + room.walletAddress', ['g8.fixed']], ['Spixi/Community/CommunityApp.cs', 'static class CommunityApp {', 'static class CommunityApp { static bool on = CommunityFlags.On;', ['g9.noSwitch']], ['Spixi/Community/CommunityQueue.cs', 'namespace SPIXI;', 'using Microsoft.Maui; namespace SPIXI;', ['g9.noPage']],
  ];
  const wrong = [];
  for (const [f, find, to, want] of B) {
    let t = tree[f], text = Array.isArray(find) ? find[1] : find, from = 0;
    if (Array.isArray(find)) { const b = body(t, find[0]); from = b ? t.indexOf(b) : -1; }
    const at = from < 0 ? -1 : t.indexOf(text, from);
    if (at < 0) { wrong.push(want + ': its text is not there'); continue; }
    /* null = the question becomes another word, so that the text around it stays whole */
    const red = look({ ...tree, [f]: t.slice(0, at) + (to ?? text.replace(/Community(?:Guard|Rooms|Rules)\.\w+/g, 'Other.word')) + t.slice(at + text.length) });
    const keys = [...new Set(Object.entries(red).flatMap(([r, k]) => k.map((x) => r + '.' + x.split(' ')[0])))].sort();
    if (!want.every((w) => keys.includes(w)) || keys.some((k) => !want.includes(k) && !/^g1\.changed|^g10\.count|^g11\./.test(k) && !(want[0].startsWith('g4') && /^g[1345]\./.test(k)))) wrong.push(want + ' got ' + JSON.stringify(keys));
  }
  ok(wrong.length === 0, '★ commb1 breaks: ' + B.length + ' deliberate breaks in memory, each red at its own key — wrong: ' + JSON.stringify(wrong));
}
