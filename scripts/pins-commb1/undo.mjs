/* The hooks of the community rooms taken out of the C# files that other pins hold as "the rest of the file = the base" by a
 * SHA-256. Each text is exact: a changed hook stays in and the reader's hash is red; a-ground holds the hooks at their places.
 * The smoke's readFileSync gives every pin these files WITHOUT the hooks; a pin that reads with node:fs calls groundBack itself.
 * Takes the raw text (LF) or the text with its comments out. Not a pin. By hand: node scripts/pins-commb1/undo.mjs <base commit>
 * compares every hooked file, with its hooks out, with the file of that commit, byte for byte. */
import { execFileSync } from 'node:child_process';
import { readFileSync, realpathSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

export const FILES = ['App.xaml.cs', 'MauiProgram.cs', 'Meta/Node.cs', 'Network/NetworkProtocol.cs', 'Network/StreamProcessor.cs', 'Pages/Chat/SingleChatPage.xaml.cs', 'Pages/Contacts/ContactDetails.xaml.cs', 'Pages/Contacts/ContactNewPage.xaml.cs',
  'Pages/Home/HomePage.xaml.cs', 'Pages/Settings/SettingsPage.xaml.cs', 'Utils/SContacts.cs', 'Utils/SPayments.cs', 'Utils/SpixiContentPage.cs'].map((f) => 'Spixi/' + f);
const FAIL = 'Utils\\.sendUiCommand\\(page, "signSendResult", "fail", SpixiLocalization\\._SL\\("global-invalid-address-text"\\)\\);';
const NOTICED = 'friend, FriendMessageType type, int channel, FriendMessage friend_message, (FriendMessage? message, bool updated) friend_message_with_status, bool local_sender, Address? sender_address, bool fire_local_notification, bool alert'
  .replace(/^/, 'Friend ').replace(/[()?]/g, '\\$&');
const NOTICE = 'friend, type, channel, friend_message, friend_message_with_status, local_sender, sender_address, fire_local_notification, alert';

const TEXTS = [
  /* the comments of the hooks, for a raw text */
  [/ {3}\/\/ (?:ignores a presence for a local room|the first user of a room is no owner|the list of a room is its mark|nothing is stored or sent from a read-only room)(?=\n)/g, ''],
  /* the parts that hold more than the question */
  ['(friend.metaData.botInfo.admin && !CommunityGuard.isCommunity(friend)).ToString()', 'friend.metaData.botInfo.admin.ToString()'],
  ['(friend.metaData.botInfo.hideParticipantAddresses || CommunityGuard.isCommunity(friend)).ToString()', 'friend.metaData.botInfo.hideParticipantAddresses.ToString()'],
  ['rdr == null || CommunityGuard.dropsMessage(rdr.friend)', 'rdr == null'], [/(if \(rdr == null\)\s+\{\s+return )null;/, '$1rdr;'],
  [' || CommunityGuard.dropsPacket(bytes)', ''], ['CommunityRules.received(data.protocolIds)!', 'data.protocolIds'],
  [' || (!offUi && CommunityGuard.isCommunity(friend))', ''], ['if (loadsInTheGate()) { return; } ', ''],
  ['CommunityGuard.isCommunity(friend) ? null : ', ''], ['CommunityGuard.isCommunity(friend) ? CommunityRules.readOnlyAction(action) : ', ''],
  [/if \(CommunityRooms\.mayAdd\(friend, current_url\.Substring\("ixian:sendContactRequest:"\.Length\)\)\) /g, ''], ['if (!SPayments.refusesGroup(this, friend)) ', ''],
  [' || CommunityGuard.isNoPerson(req_msg.senderAddress)', ''], ['if (CommunityGuard.isNoPerson(address)) { return; } ', ''], [' if (CommunityGuard.isNoPerson(recipient_address)) { return AddContactOutcome.InvalidAddress; }', ''],
  [' && !addresses.Exists(x => CommunityGuard.isNoPerson(x.PaymentAddress) || CommunityGuard.isNoPerson(x.RoutingAddress))', ''], [/if \(!CommunityGuard\.isNoPerson\((?:p\.wallet|address)\)\) /g, ''],
  ['friend.getMessages(readChannel, roomWindow(window))', 'friend.getMessages(readChannel, window)'], ['CommunityGuard.isCommunity(friend) ? readChannel : selectedChannel', 'selectedChannel'],
  ['CommunityRooms.shownCount(friend)', 'friend.users.contacts.Count'], ['var contacts = CommunityRooms.shown(friend);', 'var contacts = friend.users.contacts;'], ['in CommunityRooms.shown(friend))', 'in contacts)'],
  /* the question itself */
  [/CommunityGuard\.isOpenRoom\((friend|f)\)/g, '$1.bot'],
  [/ if \(CommunityGuard\.isCommunity\(friend\)\) \{ return(?: null)?; \}/g, ''], ['if (CommunityGuard.isCommunity(friend)) { return false; } ', ''],
  [/if \(!CommunityGuard\.isCommunity\((?:friend|mf|group)\)\) /g, ''], ['!CommunityGuard.isCommunity(f) && ', ''],
  [/ (?:&& !|\|\| )CommunityGuard\.isCommunity\((?:friend|f|targets\[0\])\)/g, ''],
  /* the node, the background, the settings */
  [/CommunityStore\.rowChanged = _ => UIHelpers\.shouldRefreshContacts = true; CommunityStore\.isShown = room => Utils\.getChatPage\(room\) != null; CommunityApp\.start\(\); /, ''],
  [/\n {16}CommunityApp\.stop\(\); {3}\/\/ [^\n]*(?=\n)/, '\n'], [' CommunityApp.stop();', ''],
  ['CommunityApp.lowMemory(excludeAddresses); ', ''], ['SPIXI.CommunityApp.background(); ', ''], ['CommunityApp.background(); ', ''],
  ['CommunityApp.broadcastNickname();', 'FriendList.broadcastNicknameChange();'], ['CommunityApp.deleteEntireHistory(room => SContacts.removeHistory(room));', 'FriendList.deleteEntireHistory();'],
  /* the notice part of a stored message: a method of its own */
  [/(friend_message_with_status\.updated\);\n\n)( {16}Friend friend = FriendList)/, '$1                bool oldMessage = false;\n\n$2'], ['friend_message_with_status.updated); Friend friend = FriendList', 'friend_message_with_status.updated); bool oldMessage = false; Friend friend = FriendList'],
  [new RegExp('\\n {16}return noticeMessage\\(' + NOTICE + '\\);\\n {12}\\} return null; \\}\\n(?: {8}/\\*\\* The notice part[^\\n]*\\n)? {8}internal static FriendMessage noticeMessage\\(' + NOTICED + '\\) \\{ \\{ bool oldMessage = false;\\n'), '\n\n'],
  [new RegExp(' return noticeMessage\\(' + NOTICE + '\\); \\} return null; \\} internal static FriendMessage noticeMessage\\(' + NOTICED + '\\) \\{ \\{ bool oldMessage = false;'), ''],
  [/(oldMessage = true;\n {16}\}\n)( {16}\/\* ★★ #1148 \(3\))/, '$1                \n$2'],
  /* a room that leaves, and "delete history" on its queue */
  [/\s+if \(removed && CommunityGuard\.isCommunity\(group\)\) CommunityGuard\.forget\(group\);/, ''],
  [/\s+if \(CommunityGuard\.isCommunity\(friend\)\)\s+\{\s+CommunityStore store = CommunityStore\.of\(friend\);(?: {3}\/\/ [^\n]*)?\s+store\.post\(\(\) => store\.deleteHistory\(\(\) => afterHistory\(friend\), \(\) => showHistory\(friend\)\), true\);\s+return true;\s+\}/, ''],
  [/\n {8}\}\n\n(?: {8}\/\*\* The open page of the chat shows[^\n]*)?\n {8}private static void showHistory\(Friend friend\)\n {8}\{(?=\n)/, ''], [' } private static void showHistory(Friend friend) {', ''],
  [/\s+afterHistory\(friend\); showHistory\(friend\);\s+return true;\s+\}\s+(?:\/\*\* What leaves with the messages[^\n]*\s+)?private static void afterHistory\(Friend friend\)\s+\{([\s\S]*?chat_page\.loadMessages\(\);)(\s+)\}/, '$1$2}@RETURN'],
  /* the payments */
  [new RegExp('(?: {8}/\\*\\* A group is no payee[^\\n]*\\n {8}| )?public static bool refusesGroup\\(SpixiContentPage page, Friend friend\\)\\s+\\{\\s+if \\(friend\\.type != FriendType\\.Group\\)\\s+\\{\\s+return false;\\s+\\}\\s+' + FAIL + '\\s+return true;\\s+\\}(?:\\n\\n)?'), ''],
  [new RegExp('\\s+if \\(CommunityGuard\\.paysGroup\\((?:to|new ExtendedAddress\\(addr\\))\\)\\)(?: {3}//[^\\n]*)?\\s+\\{\\s+' + FAIL + '\\s+return;\\s+\\}', 'g'), ''],
];
/* Is this path (relative or whole, any slash) one of the hooked files? */
export const hooked = (path) => { const p = String(path).replace(/\\/g, '/'); return FILES.some((f) => p === f || p.endsWith('/' + f)); };
export const groundBack = (text) => TEXTS.reduce((t, [now, was]) => (typeof now === 'string' ? t.split(now).join(was) : t.replace(now, was)), text)
  .replace('}@RETURN', () => (text.includes('\n') ? '}\n            return true;' : '} return true;'));

const isMain = () => { try { return !!process.argv[1] && realpathSync(fileURLToPath(import.meta.url)) === realpathSync(process.argv[1]); } catch { return false; } };
if (isMain()) {
  const root = join(dirname(fileURLToPath(import.meta.url)), '..', '..'), base = process.argv[2];
  if (!/^[0-9a-f]{7,40}$/.test(base || '')) { console.error('usage: node scripts/pins-commb1/undo.mjs <base commit>'); process.exit(2); }
  let bad = 0;
  for (const f of FILES) {
    const was = execFileSync('git', ['show', base + ':' + f], { cwd: root, encoding: 'utf8', maxBuffer: 1 << 26 }), now = groundBack(readFileSync(join(root, f), 'utf8'));
    let i = 0; while (i < was.length && was[i] === now[i]) i++;
    console.log((was === now ? 'SAME   ' : 'DIFFERS') + ' ' + f + (was === now ? '' : ' at line ' + was.slice(0, i).split('\n').length + ': ' + JSON.stringify(now.slice(i - 30, i + 90)) + ' <> ' + JSON.stringify(was.slice(i - 30, i + 90))));
    bad += was === now ? 0 : 1;
  }
  process.exit(bad ? 1 : 0);
}
