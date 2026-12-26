/* ==== pushfreeze a-cs (P171) — a start never waits for push (Android); "Send log" gives all parts
 * SOURCE TEXT, comment-stripped. The worker and the zip run in the C# harness (scripts/csh/PushWorkerTests.cs, LogPartsTests.cs); SPushService.cs runs with the real
 * managed source of the OneSignal package in scripts/pins-pushfreeze/push-run.mjs, by hand. This module holds the call sites that the cloud gates cannot compile:
 *   w1 worker   — Android: each method that names the SDK begins with the step to the worker; only registerEarly names it before that step.
 *   w2 early    — registerEarly: the handlers, then ConsentRequired, then the step to the worker, then Initialize, one time.
 *   w3 lock     — in Node.start nothing of push stands inside startLock but the two calls that are left with the worker, consent before the tag.
 *   w4 consent  — initialize(): consent before the permission question; one question.
 *   w5 waits    — SPushService.cs waits for nothing: no Wait, Join, GetResult, Sleep, and no task.Result but in the answer of the unsubscribe.
 *   w6 sweep    — the sweep of a tick is the only call that may be dropped.
 *   v1 version  — one version of the package in both projects and in the list of third-party parts; not one that lacks a class (6.2.4) or waits inside its start; the manifest lets it build.
 *   l1 sendlog  — the dev-mode test is the first statement; the zip of LogParts is what each platform gets; one at a time; no other file makes a copy of the log
 *                 but the old branch `ixian:sendLog` of the home page, which no page calls (it stays: pins-macfixa a6 and two hashes of that file hold it).
 * LIMITS (#1735): text, not compiled code: an alias, a helper with another name, reflection or a second partial is not seen; the iPhone file is not looked at.
 * Deliberate breaks (#802): scripts/pins-pushfreeze/breaks.mjs. */
import { readdirSync as list } from 'node:fs';
import { stripXmlComments } from '../lib/strip-xml-comments.mjs';

export default async function (h) {
  const { ok, root, stripCode, readFileSync, join } = h;
  const norm = (t) => t.replace(/\s+/g, ' ').trim();
  const raw = (f) => readFileSync(join(root, f), 'utf8'), rd = (f) => norm(stripCode(raw(f)));
  const count = (t, s) => t.split(s).length - 1;
  const row = (id, text, keys) => { const bad = Object.entries(keys).filter(([, v]) => v !== true).map(([k]) => k); return ok(bad.length === 0, '★ pushfreeze ' + id + ' ' + text + ' — failing: ' + JSON.stringify(bad)); };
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
  const ALL = cs('Spixi'), P = 'Spixi/Platforms/Android/SPushService.cs', S = rd(P);

  const early = block(S, 'public static void registerEarly()');
  const STEP = {
    'public static void initialize()': 'if (push.toWorker("consent and permission", initialize)) return;',
    'public static void applyPushProviderPreference()': 'if (push.toWorker("provider switch", applyPushProviderPreference)) return;',
    'private static void sendUnsubscribeIfOwed(bool auto)': 'if (push.toWorker("unsubscribe", () => sendUnsubscribeIfOwed(auto))) return;',
    'public static void setTag(string tag)': 'if (push.toWorker("tag", () => setTag(tag))) return;',
    'public static void clearRemoteNotifications(int unreadCount)': 'if (push.toWorker("clear", () => clearRemoteNotifications(unreadCount), SweepFreshMs)) return;',
  };
  const bodies = Object.keys(STEP).map((k) => block(S, k)), SDK = /\bOneSignal(?:Native)?\s*\./g, uses = (t) => (t.match(SDK) || []).length;
  const own = S.replace(/using [^;]*;/g, '');
  row('w1', 'Android: a call into the push SDK is left with the worker', {
    first: Object.entries(STEP).every(([k, v], i) => bodies[i].startsWith(k + ' { ' + v)),
    nowhereElse: uses(own) > 0 && uses(own) === uses(early) + bodies.reduce((n, b) => n + uses(b), 0),
    noOtherFile: ALL.filter((f) => f !== P && !/\/Platforms\/(iOS|MacCatalyst)\//.test(f)).every((f) => { const t = rd(f).replace(/using [^;]*;|\[Register\([^)]*\)\]/g, ''); return uses(t) === 0 && !/\bCom\.OneSignal\b/.test(t); }),
    oneWorker: count(S, 'new(line => Logging.warn(line));') === 1 && S.includes('private static readonly SPIXI.PushWorker push = ') && count(S, 'push.toWorker(') === 6,
  });

  const at = (t, s) => { const i = t.indexOf(s); return i < 0 ? NaN : i; };
  const eStep = at(early, 'if (push.toWorker("start", registerEarly)) return;');
  row('w2', 'the handlers and the consent gate stand before the start of the SDK, and that start is left with the worker', {
    order: at(early, 'OneSignal.Notifications.Clicked += handleNotificationOpened;') < at(early, 'OneSignal.Notifications.WillDisplay += handleNotificationReceived;')
      && at(early, 'WillDisplay +=') < at(early, 'OneSignal.ConsentRequired = true;') && at(early, 'OneSignal.ConsentRequired = true;') < eStep && eStep < at(early, 'OneSignal.Initialize(SPIXI.Meta.Config.oneSignalAppId);'),
    readyAfter: early.includes('OneSignal.Initialize(SPIXI.Meta.Config.oneSignalAppId); oneSignalReady = true;') && count(S, 'oneSignalReady = true') === 1,
    once: count(S, 'OneSignal.Initialize(') === 1 && count(S, 'handlersAttached = true;') === 1,
    early: uses(early.slice(0, eStep)) === 5,
    application: ALL.filter((f) => rd(f).includes('SPushService.registerEarly')).join() === 'Spixi/Platforms/Android/MainApplication.cs' && count(rd('Spixi/Platforms/Android/MainApplication.cs'), 'SPushService.') === 1 && block(rd('Spixi/Platforms/Android/MainApplication.cs'), 'public override void OnCreate()').includes('base.OnCreate(); SPIXI.P1Perf.cold(SPIXI.ColdMark.BaseOut); try { SPushService.registerEarly(); }'),
  });

  const start = block(block(rd('Spixi/Meta/Node.cs'), 'static public bool start('), 'lock (startLock)');
  row('w3', 'the start of the node leaves push with the worker', {
    found: start.length > 0,
    two: JSON.stringify(start.match(/SPushService\.\w+\([^)]*\)/g)) === JSON.stringify(['SPushService.initialize()', 'SPushService.setTag(tag)']),
    noSdk: uses(start) === 0,
  });

  const init = bodies[0];
  row('w4', 'consent before the permission question', {
    order: at(init, 'registerEarly();') < at(init, 'OneSignal.ConsentGiven = SPIXI.Meta.SNotificationPrefs.pushProviderEnabled;') && at(init, 'OneSignal.ConsentGiven =') < at(init, 'OneSignal.Notifications.RequestPermissionAsync(true)'),
    one: count(S, 'RequestPermissionAsync(') === 1,
  });

  row('w5', 'SPushService.cs waits for nothing', {
    none: !/\.Wait(All|Any)?\s*\(|\bJoin\s*\(|GetResult|Thread\.Sleep|\bWaitOne\b|Monitor\.(Enter|Wait)/.test(S),
    results: (S.match(/\.Result\b/g) || []).length === 2 && count(block(S, 'private static void sendUnsubscribeIfOwed(bool auto)'), 'task.Result') === 2,
  });

  row('w6', 'only the sweep of a tick may be dropped', { fresh: S.includes('private const long SweepFreshMs = 5000;') && count(S, 'SweepFreshMs') === 2 });

  const ver = ['Spixi/Spixi.csproj', 'Spixi-PushService/Spixi-PushService.csproj'].map((f) => [...raw(f).matchAll(/Include="OneSignalSDK\.DotNet" Version="([^"]+)"/g)].map((m) => m[1]).join('+'));
  const MF = stripXmlComments(raw('Spixi/Platforms/Android/AndroidManifest.xml'));
  const num = (ver[0].match(/^(\d+)\.(\d+)\.(\d+)$/) || []).slice(1).map(Number);
  row('v1', 'one version of the push package, and not one that waits or lacks a class', {
    one: ver[0] !== '' && ver[0] === ver[1],
    mended: num.length === 3 && num[0] * 1e6 + num[1] * 1e3 + num[2] >= 6002005,
    builds: /<manifest [^>]*xmlns:tools="http:\/\/schemas\.android\.com\/tools"/.test(MF) && count(MF, '<uses-sdk') === 1 && MF.includes('<uses-sdk tools:overrideLibrary="com.onesignal.logger" />'),   // a part of the package names Android 8 as its lowest version; without this line the Android build stops
    listed: JSON.parse(raw('docs/legal/third-party-inventory.json')).components['onesignal-dotnet'].version === ver[0] && raw('Spixi/Resources/Raw/licenses/onesignal-dotnet.MIT.txt').startsWith('Component: OneSignalSDK.DotNet ' + ver[0] + '\n'),
  });

  const page = rd('Spixi/Pages/Dev/DevPage.xaml.cs'), send = block(page, 'private async void onSendLog()');
  row('l1', '"Send log" gives the zip with every part', {
    devFirst: send.startsWith('private async void onSendLog() { bool mine = false; try { if (!S15SecRules.devLogExportAllowed(Preferences.Default.Get("devMode", false))) { Logging.warn("DevPage: sendlog refused, dev mode is off"); return; } if (logBusy) return; logBusy = mine = true;'),
    zip: send.includes('string? shareLogPath = await Task.Run(() => LogParts.zip(Config.spixiUserFolder, (name, why) => Logging.warn("DevPage: " + name + " is not in the zip: " + why))); if (shareLogPath == null) return;'),
    each: send.includes('SFileOperations.share(shareLogPath, "Spixi log");') && send.includes('SFileOperations.saveAs(shareLogPath);') && send.includes('File = new ShareFile(shareLogPath)'),
    share: rd('Spixi/Utils/LogParts.cs').includes('FileMode.Open, FileAccess.Read, FileShare.ReadWrite | FileShare.Delete); part.CopyTo(whole);'),   // the logger holds the file open for writing; Linux does not enforce the share mode, so no test can
    free: send.endsWith('finally { if (mine) logBusy = false; } }'),
    noOtherWay: ALL.filter((f) => rd(f).includes('LogParts.zip(')).join() === 'Spixi/Pages/Dev/DevPage.xaml.cs'
      && ALL.filter((f) => /"spixi\.log\.zip"|"spixi-log\.(txt|zip)"/.test(rd(f))).sort().join() === ['Spixi/Pages/Home/HomePage.xaml.cs', 'Spixi/Utils/LogParts.cs', 'Spixi/Utils/SystemBackupList.cs'].join(),
  });
}
