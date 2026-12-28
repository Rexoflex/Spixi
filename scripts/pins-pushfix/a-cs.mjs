/* ==== pushfix a-cs (P176) — the push package with our own fixes; Delete account signs the phone off (Android) and locks the pushes (Android, iPhone)
 * SOURCE TEXT, comment-stripped. The behaviour runs elsewhere: the rule of the sign-off and the iPhone's gate in the C# harness (scripts/csh/PushFixTests.cs), the real SPushService.cs,
 * service extension and SNotificationPrefs.cs over a stand-in SDK in scripts/pins-pushfix/account-run.mjs, by hand. This module holds the call sites that no cloud gate compiles:
 *   p1 start    — the SDK starts only with an account (loaded, or its file) or with a sign-off that is open; the test stands before the step to the worker.
 *   p2 pages    — the provider's own pages are off at each start on both platforms, and one that shows all the same is closed.
 *   p3 manifest — the two lines of the Android manifest and the one of the iPhone's Info.plist.
 *   p4 ask      — the question for the permission is our own; the SDK's own call and an opt-in without the permission (it opens the SDK's screen) stand nowhere.
 *   p5 wipe     — Delete account: the last statement of wipeEverything, after the preferences are emptied; each platform has the method.
 *   p6 mark     — "the account was deleted": set in forgetAccount only, taken away before every IxianHandler.addWallet, and read as "no" when it is missing or an account file is there.
 *   p7 signoff  — the sign-off goes through the SDK's own list; the names of that list belong to the version of the package.
 *   p8 iphone   — the extension's copy of the mark; its order against the app's own; no opt-out in the iPhone's forgetAccount.
 *   p9 policy   — the privacy policy says what p1 to p8 do; its old sentences are gone from the source and from both bundles. The words are Damir's: a new wording re-bases the constants.
 * LIMITS (#1735): text, not compiled code: an alias, a helper with another name, reflection or a second partial is not seen.
 * Deliberate breaks (#802): scripts/pins-pushfix/breaks.mjs. */
import { readdirSync as list } from 'node:fs';
import { stripXmlComments } from '../lib/strip-xml-comments.mjs';

export default async function (h) {
  const { ok, root, stripCode, readFileSync, join } = h;
  const norm = (t) => t.replace(/\s+/g, ' ').trim();
  const raw = (f) => readFileSync(join(root, f), 'utf8'), rd = (f) => norm(stripCode(raw(f)));
  const count = (t, s) => t.split(s).length - 1;
  const row = (id, text, keys) => { const bad = Object.entries(keys).filter(([, v]) => v !== true).map(([k]) => k); return ok(bad.length === 0, '★ pushfix ' + id + ' ' + text + ' — failing: ' + JSON.stringify(bad)); };
  /* the text from the signature to its closing brace; string and char literals are skipped */
  const block = (t, sig) => {
    const i = t.indexOf(sig); if (i < 0 || count(t, sig) !== 1) return '';
    let d = 0;
    for (let k = t.indexOf('{', i); k > 0 && k < t.length; k++) {
      const c = t[k];
      if (c === '"' || c === "'") { k++; while (k < t.length && t[k] !== c) { if (t[k] === '\\') k++; k++; } continue; }
      if (c === '{') d++; else if (c === '}' && --d === 0) return t.slice(i, k + 1);
    }
    return '';
  };
  const cs = (d) => list(join(root, d), { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? (/^(obj|bin|node_modules)$/.test(e.name) ? [] : cs(d + '/' + e.name)) : /\.cs$/i.test(e.name) ? [d + '/' + e.name] : []));
  const ALL = cs('Spixi'), AND = 'Spixi/Platforms/Android/SPushService.cs', IOS = 'Spixi/Platforms/iOS/SPushService.cs', PREFS = 'Spixi/Meta/SNotificationPrefs.cs';
  const A = rd(AND), I = rd(IOS), P = rd(PREFS), N = 'SPIXI.Meta.SNotificationPrefs.', early = block(A, 'public static void registerEarly()');
  const uses = (re) => ALL.flatMap((f) => Array((rd(f).match(re) || []).length).fill(f));

  row('p1', 'the push SDK starts only with an account or an open sign-off', {
    test: A.includes('private static bool startWanted() => IxianHandler.wallets.Count > 0 || ' + N + 'accountFileThere() || (' + N + 'accountDeleted && ' + N + 'pushSignOffOpen);'),
    before: early.includes('OneSignal.ConsentRequired = true; if (!startWanted()) { Logging.info("push: no account on this phone, the SDK is not started"); return; } if (push.toWorker("start", registerEarly)) return;'),
    file: P.includes('public static bool accountFileThere() { return File.Exists(Path.Combine(Config.spixiUserFolder, Config.walletFile)); }'),
    again: block(A, 'public static void initialize()').startsWith('public static void initialize() { if (push.toWorker("consent and permission", initialize)) return; registerEarly(); OneSignal.ConsentGiven = '),
  });

  row('p2', 'no page of the provider on top of Spixi', {
    android: early.includes('OneSignal.Initialize(SPIXI.Meta.Config.oneSignalAppId); OneSignal.InAppMessages.Paused = true;') && early.includes('OneSignal.InAppMessages.DidDisplay += (o, a) => push.toWorker("in-app page", () => OneSignal.InAppMessages.Paused = true);'),
    iphone: I.includes('OneSignal.InAppMessages.WillDisplay += (o, a) => OneSignal.InAppMessages.Paused = true; OneSignal.Initialize(SPIXI.Meta.Config.oneSignalAppId); OneSignal.InAppMessages.Paused = true;'),
    never: uses(/InAppMessages\s*\.\s*Paused\s*=(?!\s*true[;)])/g).length === 0,
  });

  const man = stripXmlComments(raw('Spixi/Platforms/Android/AndroidManifest.xml')), app = (/<application[\s\S]*<\/application>/.exec(man) || [''])[0];
  row('p3', 'the number of the SDK is off, and a tap never opens a link of a push', {
    badge: /<meta-data android:name="com\.onesignal\.BadgeCount" android:value="DISABLE" \/>/.test(app),
    links: /<meta-data android:name="com\.onesignal\.suppressLaunchURLs" android:value="true" \/>/.test(app),
    plist: /<key>OneSignal_suppress_launch_urls<\/key>\s*<true\/>/.test(stripXmlComments(raw('Spixi/Platforms/iOS/Info.plist'))),
  });

  const ask = block(A, 'private static async void askPermission()'), on = block(A, 'private static void signOn()');
  row('p4', 'Android: Spixi asks for the notification permission itself, one time in a process, and the screen of the SDK never comes', {
    own: ask.includes('if (await Permissions.CheckStatusAsync<Permissions.PostNotifications>() != PermissionStatus.Granted) { while (ActivityStateManager.Default.GetCurrentActivity()?.HasWindowFocus != true) await System.Threading.Tasks.Task.Delay(1000); await MainThread.InvokeOnMainThreadAsync(() => Permissions.RequestAsync<Permissions.PostNotifications>()); } isInitialized = true;'),
    once: A.includes('if (isInitializing || isInitialized) { return; } isInitializing = true;') && count(A, 'askPermission()') === 2,
    noSdkAsk: !/RequestPermission/.test(A),
    optIn: on.includes(' || !OneSignal.Notifications.Permission) return; bool isIn = ') && count(A, 'OptIn()') === 1 && count(on, 'OptIn()') === 1,
    comesBack: early.includes('OneSignal.Notifications.PermissionChanged += (o, a) => signOn();'),
  });

  const page = rd('Spixi/Pages/Settings/SettingsPage.xaml.cs'), wipe = block(page, 'private void wipeEverything()');
  row('p5', 'Delete account ends with the push', {
    last: wipe.endsWith('SPushService.forgetAccount(); }') && wipe.indexOf('Preferences.Default.Clear();') > 0 && wipe.indexOf('ws.deleteWallet()') > 0,
    one: uses(/SPushService\.forgetAccount\(\)/g).join() === 'Spixi/Pages/Settings/SettingsPage.xaml.cs',
    each: ['Android', 'iOS', 'MacCatalyst', 'Windows'].every((p) => count(rd('Spixi/Platforms/' + p + '/SPushService.cs'), 'public static void forgetAccount() {') === 1),
  });

  const prop = block(P, 'public static bool accountDeleted'), forgetA = block(A, 'public static void forgetAccount()'), forgetI = block(I, 'public static void forgetAccount()');
  const adds = ALL.flatMap((f) => [...rd(f).matchAll(/IxianHandler\.addWallet\(/g)].map((m) => rd(f).slice(0, m.index)));
  row('p6', 'the mark "the account was deleted" is positive, and an account takes it away first', {
    set: uses(/\baccountDeleted = true;/g).sort().join() === [AND, IOS].join() && forgetA.includes(N + 'accountDeleted = true;') && forgetI.startsWith('public static void forgetAccount() { ' + N + 'accountDeleted = true;'),
    taken: adds.length === 3 && adds.every((t) => /SNotificationPrefs\.accountDeleted = false;\s*(?:return )?$/.test(t)) && uses(/\baccountDeleted = false;/g).length === 3,
    read: prop.includes('get { return getBool(KEY_ACCOUNT_DELETED, false) && !accountFileThere(); }'),
    lock: P.includes('if (!notificationsEnabled || accountDeleted) { return false; }'),
  });

  const off = block(A, 'private static void signOff()'), R = rd('Spixi/Utils/PushSignOffRules.cs');
  row('p7', 'Android: the sign-off goes through the list of the SDK, and consent goes when nothing of it waits', {
    marks: forgetA.startsWith('public static void forgetAccount() { ' + N + 'pushSignedOff = true; ' + N + 'pushSignOffOpen = true; ' + N + 'accountDeleted = true;'),
    worker: forgetA.includes('push.toWorker("sign-off", () => { signOffAt = 0; registerEarly(); signOff(); }); clearRemoteNotifications(0);'),
    guard: off.startsWith('private static void signOff() { if (push.toWorker("sign-off", signOff)) return; if (!' + N + 'accountDeleted || !' + N + 'pushSignOffOpen) return;'),
    order: off.includes('signOffAt = now; OneSignal.ConsentGiven = true; OneSignal.User.RemoveTag("ixi"); OneSignal.User.PushSubscription.OptOut();'),
    end: off.includes('SPIXI.PushSignOffRules.SdkRequests, null))) { OneSignal.ConsentGiven = false; ' + N + 'pushSignOffOpen = false;'),
    goesOn: early.endsWith('return; } signOff(); }'),
    next: on.endsWith('bool isIn = OneSignal.User.PushSubscription.OptedIn; if (!isIn || ' + N + 'pushSignedOff) OneSignal.User.PushSubscription.OptIn(); if (isIn) ' + N + 'pushSignedOff = ' + N + 'pushSignOffOpen = false; }') && block(A, 'public static void setTag(string tag)').includes('if (' + N + 'pushSignedOff) OneSignal.User.RemoveTag("ixi"); OneSignal.User.AddTag("ixi", tag); signOn();'),
    names: R.includes('SdkStore = "OneSignal", SdkRequests = "MODEL_STORE_operations";'),
    version: raw('Spixi/Utils/PushSignOffRules.cs').includes('OneSignal-Android-SDK ' + (/^Component: OneSignal-Android-SDK (\S+)/.exec(raw('Spixi/Resources/Raw/licenses/onesignal-android-sdk.Modified-MIT.txt')) || [])[1] + ':'),   // another package: read the names in its source again, then this line
  });

  const S = rd('Spixi/Platforms/iOS/SPushPrefsShare.cs'), share = block(S, 'public static void setAccountDeleted(bool deleted)'), svc = rd('Spixi-PushService/NotificationService.cs');
  row('p8', 'the iPhone: the extension has its own copy of the mark; no opt-out there', {
    order: prop.includes('if (!value && !getBool(KEY_ACCOUNT_DELETED, false)) return; if (value) setBool(KEY_ACCOUNT_DELETED, true); #if IOS Spixi.SPushPrefsShare.setAccountDeleted(value); #endif if (!value) setBool(KEY_ACCOUNT_DELETED, false);'),
    copy: share.includes('if (!deleted) { clear(); return; }') && share.includes('lock (writeLock) { write(path, new Store { deleted = true,'),
    neutral: svc.includes('if (verdict.action != SpixiPushGate.Action.Show) { if (verdict.action == SpixiPushGate.Action.Suppress) SpixiPushGate.empty(BestAttemptContent); else SpixiPushGate.neutral(BestAttemptContent); ContentHandler = null; contentHandler(BestAttemptContent); return; }'),
    noOptOut: forgetI !== '' && !/OneSignal|OptOut|RemoveTag/.test(forgetI) && forgetI.includes('UNUserNotificationCenter.Current.RemoveAllDeliveredNotifications(); setBadge(0);'),
  });

  const NEW = ['On Android and iPhone the push component starts only after you have accepted these documents and there is an account on the device.', 'OneSignal, Google and Apple receive the address that it comes from.', 'does count how often and how long the app is open.', 'On iPhone the app does not ask this: '];
  const OLD = ['does not initialise until', 'we run no analytics', 'No analytics or telemetry', "given through your device's notification permission", 'necessarily holds a push token'];
  const texts = ['docs/legal/privacy-policy.md', 'Spixi/Resources/Raw/html/spixi.bundle.js', 'src/demo/spixi.iife.js'].map(raw);
  row('p9', 'the privacy policy says what the push code does, in the source and in both bundles', {
    said: texts.every((t) => NEW.every((x) => count(t, x) === 1)),
    gone: texts.every((t) => OLD.every((x) => !t.includes(x))),
  });
}
