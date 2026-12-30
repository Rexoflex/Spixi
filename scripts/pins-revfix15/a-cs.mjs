/* revfix15 (P187) — the call sites that the cloud gates cannot compile (SOURCE TEXT, comment-stripped, white space collapsed). The rules run in csh
 * (RevFix15Tests.cs, PeerRowsTests.cs, MemberNameTests.cs), the key cover over stand-ins (pins-revfix2/keycover-run.mjs, by hand).
 *   k1 owner   — one function says who has the keys: on Windows the lock in front, when its page is there; elsewhere the lock shown in place. The pages under a
 *                modal lock come from the same list as the pages under the opaque cover, and the harness has a copy of that list.
 *   k2 moments — the window became active and a modal page went are heard one time each, on Windows only, posted, and for the keys only; the lock page asks when it
 *                is on the screen and has its page. Nobody else asks for the keys anew.
 *   w1 wipe    — Delete account: the storage of the mini apps in memory, then the three folders; after the node stopped and the contacts are cleared, before the wallet.
 *   w2 loop    — the write loop of that storage writes nothing that waits no more; forget() takes both locks in the order of the reads.
 *   w3 network — Delete account pauses the two client managers, each in its own try, before the node stops; `only`: the app has no other call of this kind;
 *                each connect resumes. The end of the process after it runs with the real Core: wipe-net-run.mjs, by hand.
 *   n1 notices — the iPhone and the Mac ask the one function for each row; only Delete account removes all; no call with a fixed count.
 *   n2 fetch   — the moment of the last fetch is taken before the fetch and stored after its messages are written, only when it ran; one writer.
 *   d1 local   — each set of chat rows stands in the local-only file.
 * LIMITS (#1735): text, not compiled code: an alias or a helper with another name is not seen. Breaks: breaks.mjs. */
import { readdirSync } from 'node:fs';

export default async function ({ ok, root, stripCode, readFileSync, join }) {
  const raw = (f) => readFileSync(join(root, f), 'utf8'), rd = (f) => stripCode(raw(f)).replace(/\s+/g, ' ');
  const count = (t, s) => (s instanceof RegExp ? (t.match(s) || []).length : t.split(s).length - 1);
  const cut = (t, a, b) => { const i = t.indexOf(a); if (i < 0) return ''; const j = t.indexOf(b, i + a.length); return j < 0 ? '' : t.slice(i, j); };
  const row = (id, text, keys) => { const bad = Object.keys(keys).filter((k) => keys[k] !== true); ok(bad.length === 0, '★ revfix15 ' + id + ' ' + text + ' — failing: ' + JSON.stringify(bad)); };
  const files = readdirSync(join(root, 'Spixi'), { recursive: true }).map((f) => 'Spixi/' + String(f).replace(/\\/g, '/')).filter((f) => f.endsWith('.cs') && !/\/(?:bin|obj)\//.test(f));
  const where = (re) => files.flatMap((f) => (new RegExp(re.source).test(raw(f)) ? Array(count(rd(f), new RegExp(re.source, 'g'))).fill(f.split('/').pop()) : [])).sort().join();
  const KC = rd('Spixi/Utils/SpixiContentPage.KeyCover.cs'), CP = rd('Spixi/Utils/SpixiContentPage.cs'), APP = rd('Spixi/App.xaml.cs'), LP = rd('Spixi/Pages/Launch/LockPage.xaml.cs');
  const ST = rd('Spixi/Pages/Settings/SettingsPage.xaml.cs'), MS = rd('Spixi/MiniApps/MiniAppStorage.cs'), ND = rd('Spixi/Meta/Node.cs');
  const IOS = rd('Spixi/Platforms/iOS/SPushService.cs'), MAC = rd('Spixi/Platforms/MacCatalyst/SPushService.cs');

  const LIST = 'new Page?[] { nav.NavigationStack.LastOrDefault(), ';
  row('k1', 'one function says who has the keys', {
    windows: cut(KC, '#if WINDOWS private static LockPage? modalLock()', '#else').endsWith('private static SpixiContentPage? keysBelongTo(PreloadOp? shown, PreloadOp? staging) { Page? front = rootNavigation?.ModalStack.LastOrDefault() ?? shown?.target ?? rootNavigation?.NavigationStack.LastOrDefault(); return staging == null && front is LockPage lockPage && lockPage.hasWebUi() ? lockPage : null; } '),
    others: KC.includes('#else private static LockPage? modalLock() => null; private static SpixiContentPage? keysBelongTo(PreloadOp? shown, PreloadOp? staging) => staging == null ? shown?.target : null; #endif'),
    once: count(KC, 'keysBelongTo(') === 3 && count(KC, 'moveFocus(Enumerable') === 1 && where(/keysBelongTo\(/) === 'SpixiContentPage.KeyCover.cs,SpixiContentPage.KeyCover.cs,SpixiContentPage.KeyCover.cs',
    pages: CP.includes('lock (preloadLock) { oh = overlayHost; } return ' + LIST + 'oh }.Concat(nav.ModalStack).OfType<Page>().Distinct().ToList();') && count(CP, 'pagesOnScreen(') === 2 && count(KC, 'pagesOnScreen(rootNavigation!).Where(p => p != modal)') === 1,
    copy: rd('scripts/pins-revfix2/keycover/Program.cs').includes(LIST + 'overlayHost }.Concat(nav.ModalStack).OfType<Page>().Distinct().ToList();'),
  });

  row('k2', 'the moments at which the keys are given anew', {
    window: APP.includes('#if WINDOWS SPIXI.DtTitleBar.onCreateWindow(window); window.Activated += (s, e) => Dispatcher.Dispatch(() => SpixiContentPage.syncKeyCover(true)); window.ModalPopped += (s, e) => Dispatcher.Dispatch(() => SpixiContentPage.syncKeyCover()); #endif'),
    keysOnly: where(/\bwindow\.Activated \+=|\.Deactivated \+=|OnActivated\(\(window|IsActivated\b/) === 'App.xaml.cs' && where(/\.ModalPopped \+=/) === 'App.xaml.cs',
    lock: LP.includes('if (Device.RuntimePlatform == Device.WinUI) { SPIXI.Meta.SLockDiag.authGates("maybeAuthenticate", uiReady, pageVisible, authAttempted, authDeferred, "SKIP: WinUI"); syncKeyCover(true); return; }'),
    askers: where(/syncKeyCover\(true\)/) === 'App.xaml.cs,LockPage.xaml.cs' && count(APP, 'syncKeyCover(') === 2,
  });

  const wipe = cut(ST, 'private void wipeEverything()', 'private void pushPrivacySwitches()'), at = (s) => wipe.indexOf(s);
  const FORGET = 'try { Node.MiniAppStorage.forget(); } catch (Exception ex) { Logging.error("wipe: mini app storage threw: " + ex.GetType().Name); }';
  const FOLDERS = 'WipeRest.accountFolders(Config.spixiUserFolder, type => Logging.error("wipe: an account folder threw: " + type));';
  row('w1', 'Delete account empties the three folders', {
    order: at('IxianHandler.shutdown();') > 0 && at('IxianHandler.shutdown();') < at('FriendList.clear();') && at('FriendList.clear();') < at(FORGET) && at(FORGET) < at(FOLDERS) && at(FOLDERS) < at('ws.deleteWallet()'),
    once: count(ST, 'WipeRest.accountFolders(') === 1 && where(/accountFolders\(|MiniAppStorage\.forget\(/) === 'SettingsPage.xaml.cs,SettingsPage.xaml.cs,WipeRest.cs',
    names: rd('Spixi/Utils/WipeRest.cs').includes('AccountFolders = { "Chats", "Voice", "AppsStorage" };'),
  });

  const write = cut(MS, 'private void writeStorageData(', 'public void forget()'), forget = cut(MS, 'public void forget()', 'public byte[]? getStorageData(');
  row('w2', 'the write loop of the mini apps puts nothing back', {
    asks: write.includes('lock (madc) { if (madc.firstRequestWrite == 0) { return; } madc.firstRequestWrite = 0;'),
    forget: forget.includes('lock (appDataCache) { foreach (MiniAppDataCache madc in appDataCache.Values.SelectMany(tables => tables.Values)) { lock (madc) { madc.firstRequestWrite = 0; } } appDataCache.Clear(); }'),
  });

  const PAUSE = (m, word) => 'try { ' + m + '.pause(); } catch (Exception ex) { Logging.error("wipe: ' + word + ' pause threw: " + ex.GetType().Name); } ';
  row('w3', 'Delete account pauses the two client managers', {
    pause: wipe.includes(PAUSE('NetworkClientManager', 'network') + PAUSE('StreamClientManager', 'stream') + 'try { IxianHandler.shutdown(); }'),
    only: where(/NetworkUtils\.(?:isolate|reconnect)\b|\bNetworkServer\./) === '',
    resume: /static public void connectToNetwork\(\) \{ NetworkUtils\.resumeNetworkOperations\(\); StreamClientManager\.start\(\);/.test(ND),
  });

  const sweep = (t) => cut(t, 'public static void clearNotifications(int unreadCount)', 'public static void showLocalNotification(');
  const call = 'SPIXI.Meta.SNotificationPrefs.rowGoes(id.StartsWith(CALL_PREFIX, StringComparison.Ordinal), from, ';
  row('n1', 'the iPhone and the Mac ask one function for each row', {
    iphone: sweep(IOS).includes('foreach (var n in delivered ?? Array.Empty<UNNotification>()) { string id = n?.Request?.Identifier ?? ""; NSDictionary? info = n?.Request?.Content?.UserInfo, pushed = info?["custom"] as NSDictionary; string? from = ((pushed?["a"] as NSDictionary)?["fa"] ?? info?["fa"])?.ToString(); if (id.Length > 0 && '
      + call + 'pushed == null ? null : (DateTime)n!.Date)) ids.Add(id); }'),
    mac: sweep(MAC).includes('if (id.Length > 0 && ' + call + 'null)) ids.Add(id);'),
    rule: where(/\bnoticeGoes\(/) === 'SNotificationPrefs.cs,SeenGate.cs' && where(/\browGoes\(/) === 'SNotificationPrefs.cs,SPushService.cs,SPushService.cs',
    all: [IOS, MAC].every((t) => count(t, 'RemoveAllDeliveredNotifications()') === 1 && !sweep(t).includes('RemoveAll') && count(t, 'RemoveDeliveredNotifications(') === 2),
    first: IOS.includes('if (clearNotificationsAfterInit) { clearNotificationsAfterInit = false; clearNotifications(FriendList.getUnreadMessageCount()); }') && !/clearNotifications\(\d/.test(IOS + MAC),
    posted: IOS.includes('{ (NSString) "fa", (NSString) data }') && !/"custom"/.test(cut(IOS, 'public static void showLocalNotification(', 'static void handleNotificationReceived(')),
  });
  row('n2', 'a push counts as read into the chats only when a later fetch ran', {
    order: ND.includes('DateTime fetchBegan = DateTime.UtcNow; bool p1Ran = OfflinePushMessages.fetchPushMessages(false, fireLocalNotification, false); CoreMessageWriter.arrivals.afterPushBatch(CoreMessageWriter.instance); if (p1Ran) SNotificationPrefs.fetchedAt = fetchBegan;'),
    one: where(/\bfetchedAt = /) === 'Node.cs,SNotificationPrefs.cs',
  });

  row('d1', 'each set of chat rows stands in the local-only file', {
    declines: rd('Spixi/Meta/SAppDeclines.cs').includes('new SPeerRows("app_declines", nameof(SAppDeclines), CAP, localOnly: true);'),
    none: where(/localOnly: false/) === '' && where(/new SPeerRows\(/) === 'SAppDeclines.cs,SAppJoins.cs,SVoicePlayed.cs',
  });
}
