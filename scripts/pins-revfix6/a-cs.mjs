/* ==== revfix6 a-cs (P184) — a chat is read when the user looks at it, again after a return and after the lock; an edited file is still his; the page files of the start; the Mac's notices
 * SOURCE TEXT, comment-stripped. The gate, the page half, the table, the files and the rule of the notices run in the C# harness (scripts/csh/RevFix6Tests.cs); this module holds the call
 * sites that the cloud gates cannot compile. One row for each point:
 *   s1 look    — one answer (`away`) for the rows of the page and for Node, StreamProcessor and VoIPManager (UIHelpers.isMessageSeenNow; its call sites: pins-agt a1); it asks the lists of
 *                pages, onTheScreen and the one helper of front and lock; the 2 s tick is what looks again.
 *   s2 covered — SpixiContentPage.isCovered: the last page of the stack, then the overlays above this one; a page that leaves takes the answer along (leaveStack); the window mode comes from relayoutPinnedOverlays.
 *   s3 return  — OnResume says that it decides before the app counts as in front, and the end of that is posted, never run in place.
 *   s4 mark    — a row is marked by one caller, and the receipt stands behind that mark; no other place of the app marks a row (but the return of a pushed page with the switch OFF).
 *   s5 switch  — read once at the start; its Developer row stands behind phonefont with its key in the label.
 *   f1 owner   — a transfer that ends says which message wrote the name, before the row gets its path; the two places that open a received file from a chat ask FileMatch.opened first; the
 *                three wipes empty the store.
 *   p1 pages   — Windows, the start: each page file is read and compared, one that is not ours is put back, one that fails stops no other; the time is in a line of the dev build only.
 *   m1 mac     — the notices: a tick removes what SeenGate.noticeGoes says and nothing else; a call row has the prefix of the iPhone, at the post and at the cancel; only Delete account
 *                removes all.
 * LIMITS (#1735): text, not compiled code: an alias, a helper with another name or a mark by another way is not seen.
 * Deliberate breaks (#802): scripts/pins-revfix6/breaks.mjs. */
export default async function (h) {
  const { ok, root, stripCode, readFileSync, readdirSync, join } = h;
  const raw = (f) => readFileSync(join(root, f), 'utf8'), rd = (f) => stripCode(raw(f)).replace(/\s+/g, ' ').trim();
  const count = (t, s) => t.split(s).length - 1;
  const cut = (t, a, b) => { const i = t.indexOf(a); if (i < 0) return ''; const j = t.indexOf(b, i + a.length); return j < 0 ? '' : t.slice(i, j).trim(); };
  const row = (id, text, keys) => { const bad = Object.keys(keys).filter((k) => keys[k] !== true); ok(bad.length === 0, '★ revfix6 ' + id + ' ' + text + ' — failing: ' + JSON.stringify(bad)); };
  const files = readdirSync(join(root, 'Spixi'), { recursive: true }).map((f) => 'Spixi/' + String(f).replace(/\\/g, '/')).filter((f) => f.endsWith('.cs') && !/\/(?:bin|obj)\//.test(f));
  const where = (s) => files.filter((f) => raw(f).includes(s)).flatMap((f) => Array(count(rd(f), s)).fill(f.split('/').pop())).sort().join();
  const SE = rd('Spixi/Pages/Chat/SingleChatPage.Seen.cs'), CH = rd('Spixi/Pages/Chat/SingleChatPage.xaml.cs'), LF = rd('Spixi/Utils/SpixiContentPage.Life.cs'), CP = rd('Spixi/Utils/SpixiContentPage.cs');
  const APP = rd('Spixi/App.xaml.cs'), LG = rd('Spixi/App.LockGuard.cs'), MAC = rd('Spixi/Platforms/MacCatalyst/SPushService.cs'), IOS = rd('Spixi/Platforms/iOS/SPushService.cs');

  row('s1', 'one answer to "can the user look at it now"; the rows, the count, the notice, the sound and the heart ask it', {
    away: SE.includes('private bool away() => SeenNowFlags.On && (!onTheScreen || !userCanLook || SpixiContentPage.isCovered(this));'),
    outside: SE.includes('internal bool seesNow(int channel) { if (!shows(channel)) return false; bool sees = !away(); if (!sees) missed = true; return sees; }') && where('.seesNow(') === 'UIHelpers.cs' && where('SpixiContentPage.isCovered(') === 'SingleChatPage.Seen.cs,SingleChatPage.Seen.cs',
    held: ['bool gone = away(); if (seenGate.isSeen && !gone) return false;', '}, gone); }', 'seenGate.hold("enter", enteredChat, away())', 'seenGate.hold("notes", clearSeenNotes, away())'].every((s) => count(SE, s) === 1) && count(SE, 'seenGate.hold(') === 3 && where('seenGate.hold(').replace(/SingleChatPage\.Seen\.cs,?/g, '') === '',
    notes: where('notesWhenSeen();') === 'SingleChatPage.Threads.cs,SingleChatPage.xaml.cs',
    again: SE.includes('bool again = seenGate.isSeen; if (again && !SeenNowFlags.On) return;') && SE.includes('bool more = looks && again && (missed || (friend.metaData.unreadMessageCount > 0 && SThreads.unreadOf(friend, selectedChannel) > 0)); if (looks) missed = false; List<Action> steps = seenGate.open(looks); if (more) steps.InsertRange(0, new Action[] { enteredChat, clearSeenNotes });') && /public override void updateScreen\(\) \{ base\.updateScreen\(\); seenCheck\(\);/.test(CH),
    closing: SE.includes('bool covered = SeenNowFlags.On && (closing ? leftCovered : SpixiContentPage.isCovered(this));') && where('leftCovered = ') === 'SingleChatPage.Seen.cs,SingleChatPage.xaml.cs,SpixiContentPage.Life.cs,SpixiContentPage.Life.cs,SpixiContentPage.cs' && CP.includes('foreach (PreloadOp op in stale) { try { op.target.leftCovered = true; op.target.Dispose(); } catch { }') && CH.includes('base.OnDisappearing(); leftCovered = !isDisposed;'),
  });

  row('s2', 'a page that lies over the chat, and chat info beside it', {
    body: LF.includes('internal static bool isCovered(SpixiContentPage page) { var top = Utils.navigationStackSnapshot().LastOrDefault(); lock (preloadLock) { int at = overlayStack.FindLastIndex(o => o.target == page); return SeenGate.covered(top != null && top != page && top != overlayHost, pinnedWide, overlayStack.Skip(at < 0 ? overlayStack.Count : at + 1).Select(o => (o.closing, o.column))); } }'),
    leave: LF.includes('bool covered = isCovered(op.target) || Environment.TickCount64 - lastLeft < 500; if (!overlayStack.Remove(op)) return false; lastLeft = Environment.TickCount64; op.target.leftCovered = covered; return true;') && CP.includes('if (!leaveStack(op)) { return; }') && where('overlayStack.Remove(') === 'SpixiContentPage.Life.cs',
    wide: LF.includes('private static volatile bool pinnedWide = true;') && CP.includes('public static void relayoutPinnedOverlays(bool wide) { pinnedWide = wide;') && where('pinnedWide = ') === 'SpixiContentPage.Life.cs,SpixiContentPage.cs',
    column: rd('Spixi/Pages/Home/HomePage.xaml.cs').includes('SpixiContentPage.rehomeOverlay(overlay, 2);'),
  });

  row('s3', 'no message is read between the return and the decision about the lock', {
    first: APP.includes('protected override void OnResume() { base.OnResume(); returnBegins(); isInForeground = true;') && count(APP, 'returnBegins();') === 1,
    posted: LG.includes('private void returnBegins() { returning = true; if (!Dispatcher.Dispatch(() => returning = false)) returning = false; }') && LG.includes('public static volatile bool returning = false;'),
    asked: SE.includes('SeenGate.canLook(App.isInForeground && !App.returning, ') && where('App.returning') === 'SingleChatPage.Seen.cs',
  });

  const mark = cut(CH, 'private void updateMessageReadStatus(', 'public void updateMessagesReadStatus()');
  row('s4', 'one caller marks a row and sends its receipt', {
    claim: SE.includes('private static bool claimRead(FriendMessage message) { lock (readGate) { if (message.read) return false; return message.read = true; } }'),
    receipt: mark.includes('if (!message.localSender && front && message.type != FriendMessageType.requestAdd && claimRead(message)) {') && mark.indexOf('claimRead(message)') < mark.indexOf('SpixiMessageCode.msgRead') && where('SpixiMessageCode.msgRead,') === 'SingleChatPage.xaml.cs',
    nobodyElse: where('.read = true') === 'SingleChatPage.Seen.cs,SingleChatPage.xaml.cs',
    pushed: CH.includes('if (wasSeen && !SeenNowFlags.On) updateMessagesReadStatus();') && count(CH, 'updateMessagesReadStatus();') === 1,
  });

  const SR = rd('Spixi/Utils/SwitchRowRules.cs'), dev = [...(/const SWITCH_ROWS = \[([\s\S]*?)\n {2}\];/.exec(raw('src/shells/dev.html')) || ['', ''])[1].matchAll(/\['([a-z0-9]+)', '([^']*)'\]/g)], at = dev.findIndex((m) => m[1] === 'seennow');
  row('s5', 'the switch: ON without a stored value, read once, its Developer row', {
    flag: rd('Spixi/Utils/SeenGate.cs').includes('public const string Key = "flagSeenNow"; public static bool On { get; private set; } = true;'),
    init: count(rd('Spixi/Utils/SpixiFlags.cs'), 'PhoneFontFlags.read(); SeenNowFlags.read();') === 1 && where('SeenNowFlags.read(') === 'SpixiFlags.cs',
    row: SR.includes('("phonefont", PhoneFontFlags.OnKey), ("seennow", SeenNowFlags.Key)') && at > 0 && dev[at - 1][1] === 'phonefont' && dev[at][2].includes('— flagSeenNow (next start)'),
  });

  const TM = rd('Spixi/Data/TransferManager.cs');
  row('f1', 'the message that wrote a file owns its name', {
    end: TM.includes('if (incoming) SFileOwners.wrote(Path.GetFileName(transfer.filePath), Crypto.hashToString(fm.id), true); fm.completed = true; fm.filePath = transfer.filePath;'),
    first: TM.includes('File.Move(transfer.filePath, final_file_path); SFileOwners.wrote(Path.GetFileName(final_file_path), "", true);'),
    open: CH.includes('FileMatch.opened(fm, path); SFileOperations.open(path);') && CH.includes('if (File.Exists(fm.filePath)) { FileMatch.opened(fm, fm.filePath); SFileOperations.open(fm.filePath); }') && rd('Spixi/Pages/Contacts/ContactDetails.xaml.cs').includes('if (item.message != null) FileMatch.opened(item.message, item.path); SFileOperations.open(item.path);'),
    writers: where('SFileOwners.wrote(') === 'FileMatch.cs,TransferManager.cs,TransferManager.cs' && where('SFileOwners.owns(') === 'FileMatch.cs',
    wipe: rd('Spixi/Pages/Settings/SettingsPage.Forget.cs').includes('DownloadsIndex.clear, Meta.SFileOwners.clear,'),
    noAddress: !/walletAddress|Preferences/.test(rd('Spixi/Meta/SFileOwners.cs')),
  });

  const copy = cut(APP, 'private void copyContents(', 'foreach (string subdir');
  const line = /#if SPIXI_DEV_COEXIST\n[^\n]*\[START\] page files[^\n]*\n#endif\n/;
  row('p1', 'after a start on Windows the page files are ours, byte for byte', {
    each: copy.includes('htmlRead.Start(); bool same = PageFiles.same(file, destFile); htmlRead.Stop(); if (same) { htmlUnchanged++; continue; } try { PageFiles.put(file, destFile); htmlCopied++; } catch (Exception ex) { htmlFailed = ex; } }'),
    put: rd('Spixi/Utils/PageFiles.cs').includes('File.Delete(fresh); File.Copy(ours, fresh); File.SetAttributes(fresh, FileAttributes.Normal); FileInfo old = new FileInfo(there); if (old.LinkTarget != null) old.Delete(); else if (old.Exists) old.Attributes = FileAttributes.Normal; File.Move(fresh, there, true);'),
    folder: cut(APP, 'foreach (string subdir in Directory.GetDirectories(sourceDirectory))', 'htmlFailed = ex; }').includes('try { copyContents(subdir, destSubdir); } catch (Exception ex) {'),
    noStat: !/LastWriteTime/.test(copy) && !/LastWriteTime/.test(rd('Spixi/Utils/PageFiles.cs')),
    said: APP.includes('htmlTime.Start(); copyContents(sourceDirectory, targetDirectory); htmlTime.Stop(); if (htmlFailed != null) throw htmlFailed; } catch (Exception ex) { recordStartupDiagnostic('),
    time: line.test(raw('Spixi/App.xaml.cs')) && count(APP, '[START] page files') === 1,
  });

  const sweep = cut(MAC, 'public static void clearNotifications(int unreadCount)', 'public static void showLocalNotification(');
  row('m1', 'the Mac removes the notices of the chats that were read, not all of them', {
    sweep: sweep.includes('GetDeliveredNotifications((delivered) =>') && sweep.includes('SPIXI.SeenGate.noticeGoes(id.StartsWith(CALL_PREFIX, StringComparison.Ordinal), f != null, f?.approved == true, f?.metaData.unreadMessageCount ?? 0)) ids.Add(id);') && sweep.includes('if (ids.Count > 0) UNUserNotificationCenter.Current.RemoveDeliveredNotifications(ids.ToArray());'),
    all: count(MAC, 'RemoveAllDeliveredNotifications()') === 1 && cut(MAC, 'public static void forgetAccount()', 'public const string CALL_PREFIX').includes('RemoveAllDeliveredNotifications()'),
    call: MAC.includes('FromIdentifier((kind == "call" ? CALL_PREFIX : "") + messageId.ToString(), content, trigger)') && count(MAC, 'new string[] { messageId.ToString(), CALL_PREFIX + messageId.ToString() }') === 2,
    asTheIphone: /public const string CALL_PREFIX = "call-";/.test(MAC) && /public const string CALL_PREFIX = "call-";/.test(IOS),
    from: MAC.includes('{ (NSString) "fa", (NSString) (data ?? "") }') && sweep.includes('UserInfo?["fa"]'),
  });
}
