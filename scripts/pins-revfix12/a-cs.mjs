/* ==== revfix12 a-cs (P172) — a chat counts as read when it was on the screen; what goes with a chat or an account; five small ones
 * SOURCE TEXT, comment-stripped. The gate, the two folders, the recordings and the names run in the C# harness (scripts/csh/RevFix12Tests.cs); this module holds
 * the call sites that the cloud gates cannot compile. One row for each finding:
 *   r1 closed   — a load that waited for a room's information ends when the page is closed: it marks nothing and sends nothing.
 *   r2 seen     — the count, the mark, the receipt, the heart and the notifications wait for SeenGate; the page is on the screen from onPreloadPresented or
 *                 OnAppearing, the 2 s tick asks again; a message that comes before that counts as unread.
 *   r3 lock     — the chat of a notification is not opened while an app lock is up, at both places; userCanLook is the one helper.
 *   r4 photos   — the teardown of every page kind drops the prepared photos and the media grants.
 *   r5 voice    — a removed contact, a left group and the three wipes forget the kept recordings.
 *   r6 memory   — the three wipes empty the lists and the previews in memory, each under its own lock.
 *   r7 copies   — Delete account alone removes two fixed folders below the app's cache folder, on Android alone.
 *   r8 logs     — the log lines that this batch changed hold the type of an exception, never its text, and no full path.
 *   r9 cover    — the 8 s release does nothing but look again while the app is away; a return hides the cover or raises it for a lock.
 *   r10 names   — the questions take their names through cleanDialogText (the rule itself: the harness).
 *   r11 camera  — iPhone (the Mac shares the file, its scanner is native): the WebView that ScanPage registered, then the document, then the camera.
 *   r12 picture — iPhone and Mac: the size in the header is asked before the decode, in makeJpeg too.
 * LIMITS (#1735): text, not compiled code: an alias, a helper with another name, a second partial or a mark by another way is not seen; r8 knows an
 * exception by its usual names and reads only the lines of its table: a new line is for the reader of the change.
 * Deliberate breaks (#802): scripts/pins-revfix12/breaks.mjs. */
import { macUsesPhoneFile } from '../lib/mac-uses-phone-file.mjs';

export default async function (h) {
  const { ok, root, stripCode, readFileSync, join } = h;
  const norm = (t) => t.replace(/\s+/g, ' ').trim();
  const code = (f) => stripCode(readFileSync(join(root, f), 'utf8')), rd = (f) => norm(code(f));
  const count = (t, s) => t.split(s).length - 1;
  const cut = (t, a, b) => { const i = t.indexOf(a); if (i < 0) return ''; const j = t.indexOf(b, i + a.length); return j < 0 ? '' : t.slice(i, j).trim(); };
  const row = (id, text, keys) => { const bad = Object.entries(keys).filter(([, v]) => v !== true).map(([k]) => k); return ok(bad.length === 0, '★ revfix12 ' + id + ' ' + text + ' — failing: ' + JSON.stringify(bad)); };
  const P = 'Spixi/Platforms/', CH = rd('Spixi/Pages/Chat/SingleChatPage.xaml.cs'), SE = rd('Spixi/Pages/Chat/SingleChatPage.Seen.cs'), HP = rd('Spixi/Pages/Home/HomePage.xaml.cs'), MA = rd(P + 'Android/MainActivity.cs'),
    ST = rd('Spixi/Pages/Settings/SettingsPage.xaml.cs'), SF = rd('Spixi/Pages/Settings/SettingsPage.Forget.cs'), CP = rd('Spixi/Utils/SpixiContentPage.cs'), SC = rd('Spixi/Utils/SContacts.cs');

  const wait = cut(CH, 'botReady = Task.Run(() =>', 'loadMessages();');
  row('r1', 'a page that was closed during the wait for a room marks nothing and sends nothing', {
    inTheWait: count(wait, 'if (isDisposed) return false;') === 1 && wait.indexOf('if (isDisposed) return false;') < wait.indexOf('if (sleep_cnt >= 50)'),
    afterTheWait: wait.includes('if (!await botReady) { return; } if (isDisposed) return;'),
  });

  const load = cut(CH, 'public void loadMessages() {', 'private void updateMessageReadStatus('), mark = cut(CH, 'private void updateMessageReadStatus(FriendMessage message, int channel, bool wasSeen = false) {', 'msgRead, message.id, channel)');
  row('r2', 'count, mark, receipt, heart and notifications wait until the page was on the screen', {
    presented: /public override void onPreloadPresented\(\) \{[^}]*cameOnScreen\(\);/.test(CH) || /onPreloadPresented\(\) \{(?:(?!\bvoid\b).)*cameOnScreen\(\);/.test(CH),
    pushed: /protected override void OnAppearing\(\) \{(?:(?!\bvoid\b).)*cameOnScreen\(\);/.test(CH),
    twice: count(CH, 'cameOnScreen();') === 2 && count(SE, 'cameOnScreen(') === 1,
    tick: /public override void updateScreen\(\) \{ base\.updateScreen\(\); seenCheck\(\);/.test(CH) && CH.includes('base.onResume(); bool wasSeen = seenGate.isSeen; seenCheck(); if (wasSeen && !SeenNowFlags.On) updateMessagesReadStatus();') && count(CH, 'seenCheck();') === 2,
    count: load.includes('bool entersLater = !prepend && enterWaits(); if (!prepend && !entersLater && SThreads.unreadOf(friend, readChannel) > 0)') && load.includes('if (!prepend && !entersLater) { clearReactionFlag(); }'),
    receipt: mark.startsWith('private void updateMessageReadStatus(FriendMessage message, int channel, bool wasSeen = false) { if (!wasSeen && readWaits(message, channel)) return; bool front = wasSeen || App.isInForeground; if (front && ') && count(mark, 'App.isInForeground') === 1,
    notes: CH.includes('notesWhenSeen(); UIHelpers.refreshAppRequests = true;') && SE.includes('private void notesWhenSeen() { if (!seenGate.hold("notes", clearSeenNotes, away())) clearSeenNotes(); }') && count(CH, 'SPushService.clearNotifications(') === 1 && CH.indexOf('SPushService.clearNotifications(') > CH.indexOf('public override void onResume()'),
    arrival: CH.includes('public void insertMessage(FriendMessage message, int channel) { countUnseenArrival(message, channel);') && SE.includes('if (SeenNowFlags.On || !shows(channel) || seenGate.isSeen || message.read || friend.addedTimestamp > message.timestamp'),
    open: SE.includes('private void cameOnScreen() { if (isDisposed) return; onTheScreen = true; leftCovered = false; seenCheck(); }') && SE.includes('bool looks = onTheScreen && (closing || !isDisposed) && userCanLook && !covered;') && SE.includes('List<Action> steps = seenGate.open(looks);') && count(SE, 'seenGate.open(') === 1 && count(SE, 'onTheScreen = true;') === 1 && count(CH, 'onTheScreen') === 0,
    badge: count(CH, 'SChatPrefs.unreadTotalForBadge() - ownUnreadWaiting();') === 1,
  });

  row('r3', 'no chat of a notification opens while an app lock is up', {
    android: MA.includes('bool locked = SpixiContentPage.isLockStaging() || (Microsoft.Maui.Controls.Application.Current as App)?.isAppLockActive == true; if (locked || SpixiContentPage.hasModalOverlay()) { if (locked || elapsedMs < NOTIF_NAV_MAX_MS)') && MA.includes('tryNavigateToChat(locked ? elapsedMs : elapsedMs + NOTIF_NAV_RETRY_MS, locked ? underLock + 1 : 0);'),
    home: HP.includes('bool blocked = SpixiContentPage.hasModalOverlay() || SpixiContentPage.isLockStaging() || appLockUp();'),
    helper: SE.includes('internal static bool userCanLook => SeenGate.canLook(App.isInForeground && !App.returning, (Microsoft.Maui.Controls.Application.Current as App)?.isAppLockActive == true);'),
  });

  row('r4', 'every page kind drops its prepared photos when it is torn down', {
    hook: SE.includes('protected override void onTornDown() { seenCheck(closing: true); onMain(dropMediaBatch); onMain(mediaRevoke); }'),
    called: count(CP, 'onTornDown();') === 1 && CP.includes('try { onTornDown(); } catch (Exception ex) { Logging.warn("onTornDown: " + ex.GetType().Name); }'),
    afterGuard: CP.includes('if (force || (!Navigation.NavigationStack.Contains(this) && !Navigation.ModalStack.Contains(this))) { disposed = true; pageLoaded = false; messageQueue.Clear(); try { onTornDown(); }'),
  });

  const SITES = [['wipeEverything', 'void wipeEverything('], ['wipeAccountData', 'void wipeAccountData('], ['onDeleteHistory', 'void onDeleteHistory(']];
  const body = (sig) => { const i = ST.indexOf(sig); return i < 0 ? '' : ST.slice(i, ST.indexOf(' void ', i + sig.length)); };
  const mem = cut(SF, 'private static void forgetChatsInMemory() {', 'private static void forgetCacheCopies()');
  row('r5', 'the kept voice recordings leave with the contact, the group, the history and the account', {
    contact: SC.includes('SPIXI.VoIP.VoiceClips.forget(friend.walletAddress?.ToString() ?? "");') && count(SC, 'VoiceClips.forget(friend.walletAddress') === 2,
    group: SC.includes('SPIXI.VoIP.VoiceClips.forget(group.walletAddress?.ToString() ?? "");'),
    wipes: mem.includes('() => VoIP.VoiceClips.forget(null)'),
    three: SITES.every(([, sig]) => count(body(sig), 'forgetChatsInMemory();') === 1) && count(ST, 'forgetChatsInMemory();') === 3,
  });

  const lock = (f, sig, a) => { const t = rd(f), i = t.indexOf(sig); return i >= 0 && a.test(t.slice(i, i + 400)); };
  row('r6', 'the lists and the previews in memory go with every wipe, under their own locks', {
    list: mem.includes('SharedItems.clear, DownloadsIndex.clear, Meta.SFileOwners.clear, S11MediaRules.offerPreviews.clear, SingleChatPage.dropThumbs, Utils.dropImageUris })'),
    each: mem.includes('try { step(); } catch (Exception ex) { Logging.error("wipe: a memory store threw: " + ex.GetType().Name); }'),
    shared: lock('Spixi/Utils/SharedItems.cs', 'internal static void clear() {', /^internal static void clear\(\) \{ lock \(cacheLock\) \{ lastScan\.Clear\(\); \} dropThumbs\(\); \}/),
    late: rd('Spixi/Utils/SharedItems.cs').includes('if (drops != thumbDrops) { return uri; }'),
    downloads: lock('Spixi/Utils/DownloadsIndex.cs', 'public static void clear() {', /^public static void clear\(\) \{ lock \(indexLock\) \{ generation\+\+; byPath = new Dictionary<string, DownloadSource>\(StringComparer\.Ordinal\); \} \}/),
  });

  const copies = cut(SF, 'private static void forgetCacheCopies() {', '} } }');
  row('r7', 'Delete account removes two fixed folders below the cache folder of the app, nothing else does', {
    one: count(ST, 'forgetCacheCopies();') === 1 && body(SITES[0][1]).includes('forgetChatsInMemory(); forgetCacheCopies();'),
    android: /#if ANDROID foreach \(Func<Java\.IO\.File\?> folder in new Func<Java\.IO\.File\?>\[\] \{ \(\) => Android\.App\.Application\.Context\.CacheDir, \(\) => Android\.App\.Application\.Context\.ExternalCacheDir \}\)/.test(copies),
    names: rd('Spixi/Utils/WipeRest.cs').includes('public const string PickerFolder = "2203693cc04e0be7f4f024d5f9499e13"; private const int BackupKeepMinutes = 60; public static readonly string[] CacheFolders = { PickerFolder, SafetyRules.ShareFolderName };') && rd('Spixi/Utils/SafetyRules.cs').includes('ShareFolderName = "share";'),
    oneDelete: count(cut(rd('Spixi/Utils/WipeRest.cs'), 'public static void cacheCopies(', 'private static bool isFreshBackup('), 'Delete(') === 2 && count(copies, 'WipeRest.cacheCopies(folder()?.AbsolutePath,') === 1 && !/Delete\(/.test(SF),
    version: /<PackageReference Include="Microsoft\.Maui\.Essentials" Version="10\.0\.71"|<MauiVersion>10\.0\.71<|Microsoft\.Maui\.Controls" Version="10\.0\.71"/.test(readFileSync(join(root, 'Spixi/Spixi.csproj'), 'utf8')),
  });

  /* r8: the lines that this batch changed, by their text */
  const LINES = {
    'Lang/SpixiLocalization.cs': ['localizeHtml failed writing ', 'localizeHtml could not remove the partial file '],
    'Meta/SSounds.cs': ['SSounds.play('],
    'MiniApps/MiniAppManager.cs': ['Could not remove mini app directory: {0}'],
    'Network/SpixiPendingMessageProcessor.cs': ['forEachGroupHolding: " + ex'],
    'Network/StreamProcessor.cs': ['#574: could not post the missed-call row: ', 'Deferred VoIP accept failed: ', 'Deferred VoIP reject failed: ', 'Deferred VoIP hangup failed: ', 'safeString: ', 'resolveMessageChannel: '],
    'Pages/Chat/SingleChatPage.Seen.cs': ['chat seen: a step failed (', 'onLoad: could not clear the call row: '],
    'Pages/Chat/SingleChatPage.xaml.cs': ['setGroupOwner: ', 'setChatNotifications failed: ', 'Context action received a malformed message id: ', 'reverseResolveSenderByNick: '],
    'Pages/Contacts/ContactNewPage.xaml.cs': ['viewcontact failed: '],
    'Pages/Dev/DevPage.xaml.cs': ['Exception in onSendLog: '],
    'Pages/Home/HomePage.xaml.cs': ['ixian:mutechat echo failed: ', 'reloadDefaultDetail: ', 'clearGroupAvatarTemp: ', 'onGroupAvatarAsync: ', 'account warm-boot failed: ', 'Exception occurred in loadTransactions: ', 'Exception while testing for a backup-worthy asset: ', 'startappwith failed: ', 'Could not write the request-sent marker: ', 'Could not write the connected line: '],
    'Platforms/Android/MainActivity.cs': ['tryNavigateToChat failed: '],
    'Platforms/MacCatalyst/SFilePicker.cs': ['Mac image pick: re-encode to JPEG failed: '],
    'Platforms/Windows/SFilePicker.cs': ['SFilePicker: the WinUI picker failed (#568), the Win32 dialog takes over: ', 'SFilePicker: no window handle for the Win32 dialog: '],
    'Platforms/iOS/iOSWebViewHandler.cs': ["Exception occured in DecidePolicy for '{0}': {1}"],
    'Utils/SpixiContentPage.cs': ['generatePage: the stream fallback for ', 'onTornDown: ', 'contactRelationFor: ', 'representParkedOverlay updateScreen: ', 'Preload staging failed, falling back to plain push: ', 'Modal preload staging failed, falling back to plain modal push: ', 'onPreloadPresented failed: ', 'onOverlayPresented failed: ', 'Overlay updateScreen failed: ', 'Preload present failed: '],
    'Utils/UIHelpers.cs': ['ownReactionAddresses: the own address is not resolved. '],
    'VoIP/VoIPManager.cs': ['Exception occured in endVoIPSession (call card): '],
  };
  const bad = [], TYPE = /\b\w+(?:\.InnerException)?\??\.GetType\(\)\??\.Name\b/, EXC = /\b(?:e|ex|ex2|e2|exc|exception|rex|idEx|err|inner)\b/;
  const typeOnly = (s) => TYPE.test(s) && !EXC.test(s.replace(/"(?:\\.|[^"\\])*"/g, '""').replace(new RegExp(TYPE, 'g'), ''));
  const calls = (t, lit) => t.split('"' + lit).slice(1).map((r) => '"' + lit + r.slice(0, r.indexOf(';')));
  for (const [f, lits] of Object.entries(LINES)) { const t = rd('Spixi/' + f); for (const lit of lits) { const c = calls(t, lit); if (!c.length || !c.every(typeOnly)) bad.push(f.split('/').pop() + ': ' + lit); } }
  const wipe = [...ST.matchAll(/Logging\.error\("(wipe: [^"]*|W14: account wipe threw: )"[^;]*;/g)].map((m) => m[0]);
  row('r8', 'a log line of the redesign names the type of an exception, not its text, and no full path' + (bad.length ? ' ' + JSON.stringify(bad) : ''), {
    typeOnly: bad.length === 0, wipes: wipe.length >= 22 && wipe.every((s) => typeOnly(s) || s === 'Logging.error("wipe: deleteWallet returned false");' || /^Logging\.error\("wipe: [^"]*" \+ type\)+;$/.test(s))   // `type`: WipeRest gives the type of an exception and nothing else (re-based, revfix14)
     ,
    noPath: !/DID NOT WRITE " \+ localized_file_path|the source " \+ assets_file_path/.test(CP) && CP.includes('"generatePage: localization DID NOT WRITE " + html_file_name'),
  });

  const belt = cut(CP, 'private static void armPrivacyShieldSafety() {', 'public static bool hasPrivacyShield('), APP = rd('Spixi/App.xaml.cs'), res = cut(APP, 'protected override void OnResume() {', 'protected override void');
  row('r9', 'the cover stays while the app is away, and never for good', {
    away: belt.includes('if (privacyShields.Count == 0) return; if (!App.isInForeground) { armPrivacyShieldSafety(); return; }') && belt.indexOf('!App.isInForeground') < belt.indexOf('holdLockCover()'),
    looksAgain: count(belt, 'armPrivacyShieldSafety(); return;') === 2 && belt.includes('Task.Delay(8000)') && count(belt, 'hidePrivacyShield();') === 1,
    back: res.indexOf('isInForeground = true;') > 0 && res.includes('showAppLock("resume-lock"); return; } if (relockIfLost()) return; if (!isLockScreenActive) { SpixiContentPage.hidePrivacyShield(); }'),
  });

  const SR = rd('Spixi/Utils/SafetyRules.cs');
  row('r10', 'the native questions clean their names, and an empty one gives the fallback', {
    fallback: SR.includes('{ string s = cleanDialogText(raw); return s.Length > 0 ? s : cleanDialogText(fallback); }'),
    runes: SR.includes('Rune[] all = (raw ?? "").EnumerateRunes().ToArray();'),
  });

  const IOS = rd(P + 'iOS/iOSWebViewHandler.cs'), first = IOS.indexOf('if (!SPIXI.ScanPage.isScanWebView(_owner.mediaOwner())) return "not-the-scan-page";');
  row('r11', 'the camera goes to the WebView of the scan page alone (iPhone)', {
    asks: first > 0 && count(IOS, 'ScanPage.isScanWebView(') === 1,
    before: first > 0 && /^if \(!SPIXI\.ScanPage\.isScanWebView\(_owner\.mediaOwner\(\)\)\) return "not-the-scan-page"; if \(!isScanDocument\(/.test(IOS.slice(first)),
    registered: /scanWebView = new WeakReference<WebView>\(/.test(rd('Spixi/Pages/Scan/ScanPage.xaml.cs')),
  });

  const thumb = (p) => { const b = cut(rd(P + p + '/SThumbnail.cs'), 'makeJpeg(', 'CreateThumbnail('); const g = 'props = src.GetProperties(0); if (props != null && !SPIXI.PhotoRules.pixelsOk(props.PixelWidth ?? 0, props.PixelHeight ?? 0)) { return null; }'; return count(b, g) === 1; };
  row('r12', 'a picture that is too large is not decoded for a preview (iPhone, Mac)', { ios: thumb('iOS'), mac: macUsesPhoneFile(root, 'SThumbnail.cs') });
}
