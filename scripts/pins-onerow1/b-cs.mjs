/* ==== ONE ROW OR THE WHOLE LIST, AND CHAT INFO THAT SENDS ONLY WHAT CHANGED — the C# that needs MAUI, read as text ====
 * The rules themselves are executed: scripts/csh/ChatRowRuleTests.cs, SentValuesTests.cs. Here: that the places ask them.
 *   b1  one place pushes a row of the chats list (UIHelpers.rowLive), and every change of one chat goes through it
 *   b2  the places that ask for the whole list, counted for each file: a new place shows here, so that somebody decides "one row or all"
 *   b3  the flag is cleared before the lists are read, and set again when they were not sent
 *   b4  Chat info: each push of the tick stands behind a question to the memory of this document, and a new document has an empty one
 *   b5  each change of a payment raises the number that Chat info compares, after the storage has it
 * LIMITS: source text, comments taken out. Not seen: a change that reaches the page on another way, and what Ixian-Core does before it calls. */
export default async function ({ ok, root, readFileSync, readdirSync, join, stripCode }) {
  const cs = (p) => stripCode(readFileSync(join(root, 'Spixi', p), 'utf8')).replace(/\s+/g, ' ');
  const say = (id, text, r) => ok(Object.values(r).every((v) => v === true), 'onerow1 ' + id + ': ' + text + ' — ' + JSON.stringify(r));
  const files = []; (function walk(d) { for (const e of readdirSync(join(root, 'Spixi', d), { withFileTypes: true })) { const p = d ? d + '/' + e.name : e.name; if (e.isDirectory()) { if (!/^(obj|bin|Resources)$/.test(e.name)) walk(p); } else if (p.endsWith('.cs')) files.push(p); } })('');
  const ui = cs('Utils/UIHelpers.cs'), home = cs('Pages/Home/HomePage.xaml.cs'), node = cs('Meta/Node.cs'), info = cs('Pages/Contacts/ContactDetails.xaml.cs');
  const body = (src, from, to) => { const a = src.indexOf(from), b = src.indexOf(to, a + from.length); return a < 0 || b < 0 ? '' : src.slice(a, b); };

  const pushers = files.filter((p) => /\.updateChat\(/.test(cs(p)));
  say('b1', 'a change of one chat is one push of its row, from one place', {
    onePlace: pushers.length === 1 && pushers[0] === 'Utils/UIHelpers.cs' && ui.split('.updateChat(').length === 2,
    offTheMainThread: /string caller\) \{ if \(MainThread\.IsMainThread\) \{ System\.Threading\.Tasks\.Task\.Run\(\(\) => rowLive\(friend, typingEdge, caller\)\); return; \} try \{/.test(ui),
    rule: /bool taken = home != null && home\.updateChat\(friend, typingEdge\); if \(ChatRowRule\.isDone\(home != null, taken, typingEdge, App\.isInForeground\)\) \{ return; \} \} catch \(Exception ex\) \{ Logging\.warn\(caller \+ ": " \+ ex\.GetType\(\)\.Name\); \} shouldRefreshContacts = true; \}/.test(ui),
    message: /\?\.updateMessage\(msg, channel\); pushChatRowLive\(friend\); \}/.test(ui) && /\?\.insertMessage\(msg, channel\); pushChatRowLive\(friend\); \}/.test(ui),
    reactions: /\?\.updateReactions\(msgId, channel\); pushChatRowLive\(friend\); \}/.test(ui),
    answers: /if \(friend\.pendingDeletion\) \{ return true; \} var fmh = getFriendMessageHelper\(friend, out string excerptKind, out string excerptSender\); if \(fmh == null\) \{ return false; \}/.test(home)
      && /"addRequest", fmh\.walletAddress,[^;]*; return false; \}/.test(home) && /typingEdge \? "1" : ""\); return true; \} \}/.test(home),
    stored: /SAgentWork\.answered\(friend, channel, friend_message\); \} if \(ChatRowRule\.changesDirectory\(type, UnreadRule\.isSystemLineId\(friend_message\.id\), friend\.approved && \(friend\.bot \|\| friend\.state == FriendState\.Approved\)\)\) \{ UIHelpers\.shouldRefreshContacts = true; \}/.test(node),
  });

  /* file → how many places ask for the whole list. Why each of them does: docs/handoff-2027-01-01-onerow1.md */
  const ALL = { 'Meta/Node.cs': 1, 'Network/StreamProcessor.cs': 10, 'Pages/Chat/SingleChatPage.xaml.cs': 7, 'Pages/Contacts/ContactDetails.xaml.cs': 5, 'Pages/Contacts/ContactNewPage.xaml.cs': 2, 'Pages/Home/HomePage.xaml.cs': 19,
    'Pages/Settings/SettingsPage.xaml.cs': 3, 'Utils/SContacts.cs': 3, 'Utils/SDevSeed.cs': 5, 'Utils/SpixiContentPage.cs': 2, 'Utils/UIHelpers.cs': 3, 'VoIP/VoIPManager.cs': 1 };
  const now = Object.fromEntries(files.map((p) => [p, cs(p).split('shouldRefreshContacts = true').length - 1]).filter(([, n]) => n > 0));
  const off = [...new Set([...Object.keys(ALL), ...Object.keys(now)])].filter((p) => ALL[p] !== now[p]).map((p) => p + ' ' + ALL[p] + ' → ' + now[p]);
  const receipt = body(cs('Network/StreamProcessor.cs'), 'case SpixiMessageCode.msgReceived:', 'case SpixiMessageCode.msgDelete:');
  say('b2', 'the places that ask for the whole list are the known ones; a message, a receipt and a hand-off are not among them', { receiptWithoutAMessage: receipt.length > 0 && /UIHelpers\.updateReactions\(friend, ch, fm\.id\); \} \} break;/.test(receipt), places: off.length === 0 || off.join(', '), handOff: !/shouldRefreshContacts/.test(cs('Network/SpixiPendingMessageProcessor.cs')) });

  say('b3', 'a change that comes while the lists are read asks for the next ones, lists that were not sent are sent at the next tick, and a status goes out with the count of now', {
    order: /if \(UIHelpers\.shouldRefreshContacts\) \{ UIHelpers\.shouldRefreshContacts = false; try \{ loadChats\(\); loadContacts\(\); \} catch \(Exception\) \{ UIHelpers\.shouldRefreshContacts = true; throw; \} \}/.test(home),
    dotsWhileItIsOpen: /contactStatusCache\.Add\(cacheItem\); \} \} if \(homeShellTakeoverOpen\) \{ UIHelpers\.shouldRefreshContacts = true; \}/.test(home),
    countOfNow: /lock \(refreshLock\) \{ int unread = friend\?\.metaData\.unreadMessageCount \?\? item\.unread; Utils\.sendUiCommand\(this, "setContactStatus", item\.address\.ToString\(\), item\.online\.ToString\(\), unread\.ToString\(\)/.test(home),
    directoryOpens: /if \(!wasTakeover && homeShellTakeoverOpen\) \{ UIHelpers\.shouldRefreshContacts = true; \}/.test(home),
  });

  const tick = body(info, 'public override void updateScreen()', 'private void pushPhoto()'), photo = body(info, 'private void pushPhoto()', 'protected override bool OnBackButtonPressed()'), pays = body(info, 'public void loadTransactions()', 'private int groupPhotoBusy');
  const pushes = [...(tick + photo + pays).matchAll(/Utils\.sendUiCommand\(this, "(\w+)"/g)].map((m) => m[1]);
  say('b4', 'Chat info sends the name, the photo, the presence and the payments only when this document has another value', {
    allKnown: JSON.stringify(pushes) === JSON.stringify(['setThreads', 'setNickname', 'showIndicator', 'showIndicator', 'setAvatar', 'clearRecentActivity', 'addPaymentActivity']),
    oneStep: /lock \(pageHas\) \{ try \{ pushChanges\(\); \} finally \{ if \(!MainThread\.IsMainThread\) \{ ticked = true; \} else if \(ticked\) \{ ticked = false; pageHas\.clear\(\); \} \} \}/.test(tick) && (info.match(/pushChanges\(\)/g) || []).length === 2,
    name: /private void pushChanges\(\) \{ if \(pageHas\.changed\("name", friend\.nickname\)\) \{ Utils\.sendUiCommand\(this, "setNickname", friend\.nickname\); \} pushPhoto\(\); if \(isGroup\) \{ return; \}/.test(tick),
    online: /if \(pageHas\.changed\("presence", "online"\)\) \{ Utils\.sendUiCommand\(this, "showIndicator", "true", "0"\); \}/.test(tick),
    lastSeen: /long minute = PresenceDisplay\.lastSeenEpoch\(friend\) \/ 60; if \(minute == 0 \? pageHas\.changed\("presence", "not known"\) : pageHas\.due\("presence", "seen " \+ minute, LastSeenAgainMs, DateTimeOffset\.UtcNow\.ToUnixTimeMilliseconds\(\)\)\) \{ Utils\.sendUiCommand\(this, "showIndicator", "false", PresenceDisplay\.lastSeenArg\(friend\)\); \}/.test(tick) && /LastSeenAgainMs = 31000;/.test(info),
    photo: /getAvatarPath\(friend\.walletAddress\.ToString\(\), false, false\) \?\? "";/.test(photo) && /string photo = file\?\.Exists == true \? avatar \+ "\?" \+ file\.LastWriteTimeUtc\.Ticks \+ "\?" \+ file\.Length : ""; if \(pageHas\.holds\("photo", photo\)\) \{ return; \} avatar = photo == "" \? "" : Utils\.imageToDataUri\(avatar\); Utils\.sendUiCommand\(this, "setAvatar", avatar\); if \(avatar == "" \|\| avatar\.StartsWith\("data:", StringComparison\.Ordinal\)\) \{ pageHas\.note\("photo", photo\); \}/.test(photo),
    groupPhoto: (info.match(/"setAvatar"/g) || []).length === 1 && /try \{ updateScreen\(\); Utils\.getChatPage\(group\)/.test(info),
    payments: /string changes = UIHelpers\.transactionChanges \+ SpixiLocalization\._SL\("global-sent"\); if \(pageHas\.holds\("payments read", changes\)\) \{ return; \}/.test(pays) && /getActivitiesByAddress\(friend\.walletAddress, null, null, 0, true\)\) \{/.test(pays) && /ActivityStatus\.Final\) \{ confirmed = "true"; \} else if \(activity\.status == IXICore\.Activity\.ActivityStatus\.Pending\) \{ confirmed = "false"; \}/.test(pays)
      && /rows\.Add\(new\[\] \{ transaction\.getTxIdString\(\), tx_type, time, amount\.ToString\(\), confirmed, outgoing \? "out" : "in" \}\); \} if \(pageHas\.changed\("payments", string\.Join\("\\n", rows\.Select\(row => string\.Join\("\\t", row\)\)\)\)\) \{ Utils\.sendUiCommand\(this, "clearRecentActivity"\);/.test(pays) && /\} pageHas\.note\("payments read", changes\); \}/.test(pays),
    newDocument: /lock \(pageHas\) \{ pageHas\.clear\(\); \} updateScreen\(\); \}/.test(info) && info.indexOf('"setAddress"') < info.indexOf('pageHas.clear()'),
    ownName: /friend\.setUserDefinedNick\(nick\); UIHelpers\.shouldRefreshContacts = true; lock \(pageHas\) \{ pageHas\.forget\("name"\); \}/.test(info),
  });

  const blocks = cs('Meta/SpixiTransactionInclusionCallbacks.cs'), storeFirst = (src, store) => { const parts = src.split(store); return parts.length > 1 && parts.slice(1).every((p) => /^[^}]*?(refreshTransactionPages\(|shouldRefreshTransactions = true)/.test(p.replace(/foreach \([^)]*\) \{/g, ''))); };
  say('b5', 'every place that changes the payments raises the number after the storage has the change', {
    counts: /set \{ refreshTransactions = value; if \(value\) \{ System\.Threading\.Interlocked\.Increment\(ref transactionChangeCount\); \} \}/.test(ui) && /transactionChanges => System\.Threading\.Volatile\.Read\(ref transactionChangeCount\);/.test(ui),
    pages: /private void refreshTransactionPages\(Transaction tx, bool verified\) \{ UIHelpers\.shouldRefreshTransactions = true;/.test(blocks),
    states: storeFirst(blocks, 'activityStorage.updateStatus(') && storeFirst(blocks, 'activityStorage.revertTransactionsByBlockHeight('),
    added: node.split('if (IxianHandler.addTransactionToActivityStorage(activityStorage, tx)) { UIHelpers.shouldRefreshTransactions = true;').length === 3 && files.filter((p) => /addTransactionToActivityStorage\(|activityStorage\.(insertActivity|updateValue)\(/.test(cs(p))).join() === 'Meta/Node.cs',
  });
}
