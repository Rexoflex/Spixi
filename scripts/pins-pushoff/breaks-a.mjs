/* The push opt-out (Android), the source pin and the rules — the deliberate-break runner (#802). BY HAND, not a pin and not part
 * of the smoke:
 *   node scripts/pins-pushoff/breaks-a.mjs [<break id> …]
 * ONE temp copy of the tree (every tracked file plus every untracked-not-ignored file, as bytes; `node_modules` and
 * `../Ixian-Core` linked beside it). A CONTROL runs first on the unedited copy (0 red). Then, per break: ONE replacement in ONE
 * file (`find` must stand exactly once), the run, and the file is put back.
 *   kind 'pins' — `node scripts/run-pins.mjs --root <copy> pins-pushoff/a-cs`; a red row is read as its id (`★ pushoff <id> …`) and
 *                 the key list after `failing: `. PASS = the red rows AND their failing keys are exactly `red`.
 *   kind 'csh'  — `node scripts/run-csh.mjs` in the copy; PASS = the red tests are exactly `red` (PushUnsubTests.<name>) and no
 *                 other test is red. Every csh break mutates Spixi/Utils/PushUnsubRules.cs: one per row of the two rule tables,
 *                 one per refusal class of url and body, the gap at its edges, the exact texts.
 * Exit 1 unless the control and every selected break are as planned. Prints `BREAKS: k/n red for exactly their reason`.
 * LIMITS: the break set is the one written here; a regression nobody wrote here is not covered. A break that turns several rows
 * or tests red says so in `red`, with the reason in `why`. */
import { spawnSync } from 'node:child_process';
import { copyFileSync, existsSync, mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const tree = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..');
const AND = 'Spixi/Platforms/Android/SPushService.cs', NP = 'Spixi/Meta/SNotificationPrefs.cs', RULES = 'Spixi/Utils/PushUnsubRules.cs';
const IOS = 'Spixi/Platforms/iOS/SPushService.cs', SP = 'Spixi/Pages/Settings/SettingsPage.xaml.cs', NODE = 'Spixi/Meta/Node.cs';
const A = ['pins-pushoff/a-cs'];
const I20 = '                    ', I16 = '                ', I24 = '                        ';
const OFF_LOG = 'Logging.info("[NOTIFDIAG] push provider OFF (P2) — subscription opted out, consent withdrawn");';
const ANSWER_LINE = 'Logging.info("[NOTIFDIAG] push unsubscribe answer=" + status);';
const OWED_LINE = 'if (go != SPIXI.PushUnsubStep.Send && !auto && !enabled && !done) Logging.info("[NOTIFDIAG] push unsubscribe owed, not sent");';
const AFTER_SEND = 'unsubLastMs = now;';
const DEFER = '                    if (go == SPIXI.PushUnsubStep.Later && !unsubDeferred) { unsubDeferred = true; System.Threading.Tasks.Task.Delay((int)SPIXI.PushUnsubRules.GapMs).ContinueWith(t => { lock (unsubSync) unsubDeferred = false; sendUnsubscribeIfOwed(true); }); }';
/* the a11 keys a break also turns red: the held text it edits, the count it changes */
const H = (red, ...keys) => ({ ...red, a11: [...(red.a11 || []), ...keys] });
const TAG_LINE = 'OneSignal.User.AddTag("ixi", tag);';
const SETTAG = '        public static void setTag(string tag)';
const NEWCS = 'Spixi/Utils/PushoffBreakProbe.cs';
const STATUS = '                    int status = task.IsCompletedSuccessfully ? (int)task.Result.StatusCode : 0; SPIXI.PushUnsubStep step;';

const BREAKS = [
  /* ── a1 the Off order ── */
  { id: 'p1', kind: 'pins', pins: A, file: AND, why: 'the unsubscribe is called BEFORE consent is withdrawn',
    find: I20 + 'OneSignal.ConsentGiven = false;\n' + I20 + 'sendUnsubscribeIfOwed(false);', replace: I20 + 'sendUnsubscribeIfOwed(false);\n' + I20 + 'OneSignal.ConsentGiven = false;',
    red: H({ a1: ['callBeforeOptOut', 'consentFirst'] }, 'heldApply') },
  { id: 'p2', kind: 'pins', pins: A, file: AND, why: 'the unsubscribe is called after OptOut() (skipped when OptOut throws)',
    find: I20 + 'sendUnsubscribeIfOwed(false);\n' + I20 + 'OneSignal.User.PushSubscription.OptOut();', replace: I20 + 'OneSignal.User.PushSubscription.OptOut();\n' + I20 + 'sendUnsubscribeIfOwed(false);',
    red: H({ a1: ['callBeforeOptOut'] }, 'heldApply') },
  { id: 'p3', kind: 'pins', pins: A, file: AND, why: 'the Off branch does not call the unsubscribe',
    find: I20 + 'sendUnsubscribeIfOwed(false);\n' + I20 + 'OneSignal.User.PushSubscription.OptOut();', replace: I20 + 'OneSignal.User.PushSubscription.OptOut();',
    red: H({ a1: ['callBeforeOptOut'], a8: ['callers'] }, 'heldApply', 'sendCount') },
  { id: 'p4', kind: 'pins', pins: A, file: AND, why: 'the Off log line stands before OptOut()',
    find: I20 + 'OneSignal.User.PushSubscription.OptOut();\n' + I20 + OFF_LOG, replace: I20 + OFF_LOG + '\n' + I20 + 'OneSignal.User.PushSubscription.OptOut();',
    red: H({ a1: ['logLast', 'optOutBeforeLog'] }, 'heldApply') },
  { id: 'p5', kind: 'pins', pins: A, file: AND, why: 'the Off branch GIVES consent',
    find: I20 + 'OneSignal.ConsentGiven = false;', replace: I20 + 'OneSignal.ConsentGiven = true;',
    red: H({ a1: ['consentFirst', 'noConsentGiven'], a2: ['falseOnlyOff', 'trueOnlyOn'] }, 'heldApply') },
  /* ── a2 the consent writes ── */
  { id: 'c1', kind: 'pins', pins: A, file: AND, why: 'a fourth consent write, through the Java binding, in registerEarly',
    find: 'OneSignal.ConsentRequired = true;', replace: 'OneSignal.ConsentRequired = true;\n' + I16 + 'OneSignalNative.ConsentGiven = true;',
    red: H({ a2: ['noNativeConsent', 'threeWrites'] }, 'consentCount', 'heldRegister') },
  { id: 'c2', kind: 'pins', pins: A, file: AND, why: 'initialize() gives consent whatever the preference says',
    find: 'OneSignal.ConsentGiven = SPIXI.Meta.SNotificationPrefs.pushProviderEnabled;', replace: 'OneSignal.ConsentGiven = true;',
    red: H({ a2: ['prefInInit', 'trueOnlyOn'], a8: ['initCall'] }, 'heldInit') },
  /* ── a3 the marker writes ── */
  { id: 'm1', kind: 'pins', pins: A, file: AND, why: 'the marker is set true on every answer (the write out of the Done test)',
    find: 'if (step == SPIXI.PushUnsubStep.Done) SPIXI.Meta.SNotificationPrefs.pushUnsubDone = true;', replace: 'SPIXI.Meta.SNotificationPrefs.pushUnsubDone = true;',
    red: H({ a3: ['trueInLock', 'underAtAnswer'] }, 'heldUnsub') },
  { id: 'm2', kind: 'pins', pins: A, file: AND, why: 'the marker is set true at the send, before any answer',
    find: AFTER_SEND, replace: AFTER_SEND + ' SPIXI.Meta.SNotificationPrefs.pushUnsubDone = true;',
    red: H({ a3: ['trueOnce', 'twoWrites'] }, 'heldUnsub', 'unsubCount') },
  { id: 'm3', kind: 'pins', pins: A, file: AND, why: 'a use of the switch does not clear the marker (the marker-false write removed from the top)',
    find: 'lock (unsubSync) { switchUses++; SPIXI.Meta.SNotificationPrefs.pushUnsubDone = false; }', replace: 'lock (unsubSync) { switchUses++; }',
    red: H({ a3: ['falseAtTop', 'twoWrites'] }, 'heldApply', 'unsubCount') },
  { id: 'm4', kind: 'pins', pins: A, file: AND, why: 'the step is not the rule\'s answer (a 200 is taken as proof before the rule reads it)',
    find: 'step = SPIXI.PushUnsubRules.atAnswer(status, ', replace: 'step = status == 200 ? SPIXI.PushUnsubStep.Done : SPIXI.PushUnsubRules.atAnswer(status, ',
    red: H({ a3: ['underAtAnswer'] }, 'heldUnsub') },
  { id: 'm5', kind: 'pins', pins: A, file: AND, why: 'a use of the switch is not counted (the count-up removed)',
    find: 'lock (unsubSync) { switchUses++; SPIXI.Meta.SNotificationPrefs.pushUnsubDone = false; }', replace: 'lock (unsubSync) { SPIXI.Meta.SNotificationPrefs.pushUnsubDone = false; }',
    red: H({ a3: ['epoch', 'falseAtTop'] }, 'heldApply') },
  { id: 'm6', kind: 'pins', pins: A, file: AND, why: 'the true write stands after the answer lock (a use can slip between the test and the write)',
    find: I24 + 'if (step == SPIXI.PushUnsubStep.Done) SPIXI.Meta.SNotificationPrefs.pushUnsubDone = true;\n' + I20 + '}\n',
    replace: I20 + '}\n' + I20 + 'if (step == SPIXI.PushUnsubStep.Done) SPIXI.Meta.SNotificationPrefs.pushUnsubDone = true;\n',
    red: H({ a3: ['trueInLock', 'underAtAnswer'] }, 'heldUnsub') },
  { id: 'm7', kind: 'pins', pins: A, file: AND, why: 'the count of the send is read through Interlocked, outside the lock discipline',
    find: 'uses = switchUses;', replace: 'uses = System.Threading.Interlocked.Read(ref switchUses);',
    red: H({ a3: ['epoch'], a8: ['ruleRead'] }, 'heldUnsub') },
  { id: 'm8', kind: 'pins', pins: A, file: AND, why: 'the answer never reads as stale (the moved test dropped)',
    find: 'switchUses != uses', replace: 'false',
    red: H({ a3: ['epoch', 'underAtAnswer'] }, 'heldUnsub') },
  /* ── a4 the On order ── */
  { id: 'o1', kind: 'pins', pins: A, file: AND, why: 'OptIn only in the else of the isInitialized test (the old shape)',
    find: I24 + 'initialize();\n' + I20 + '}\n' + I20 + 'OneSignal.User.PushSubscription.OptIn();',
    replace: I24 + 'initialize();\n' + I20 + '}\n' + I20 + 'else\n' + I20 + '{\n' + I24 + 'OneSignal.User.PushSubscription.OptIn();\n' + I20 + '}',
    red: H({ a4: ['optInOutsideTest'] }, 'heldApply') },
  { id: 'o2', kind: 'pins', pins: A, file: AND, why: 'OptIn inside the isInitialized test',
    find: I24 + 'initialize();\n' + I20 + '}\n' + I20 + 'OneSignal.User.PushSubscription.OptIn();',
    replace: I24 + 'initialize();\n' + I24 + 'OneSignal.User.PushSubscription.OptIn();\n' + I20 + '}',
    red: H({ a4: ['initWhenNot', 'optInOutsideTest'] }, 'heldApply') },
  { id: 'o3', kind: 'pins', pins: A, file: AND, why: 'a second marker write, in the On branch, before consent',
    find: I20 + 'OneSignal.ConsentGiven = true;', replace: I20 + 'SPIXI.Meta.SNotificationPrefs.pushUnsubDone = false;\n' + I20 + 'OneSignal.ConsentGiven = true;',
    red: H({ a3: ['falseAtTop', 'twoWrites'], a4: ['consentFirst'] }, 'heldApply', 'unsubCount') },
  { id: 'o4', kind: 'pins', pins: A, file: AND, why: 'initialize() runs before consent is given',
    find: I20 + 'OneSignal.ConsentGiven = true;\n' + I20 + 'if (!isInitialized)\n' + I20 + '{\n' + I24 + 'initialize();\n' + I20 + '}\n',
    replace: I20 + 'if (!isInitialized)\n' + I20 + '{\n' + I24 + 'initialize();\n' + I20 + '}\n' + I20 + 'OneSignal.ConsentGiven = true;\n',
    red: H({ a4: ['consentBeforeInit', 'consentFirst'] }, 'heldApply') },
  { id: 'o5', kind: 'pins', pins: A, file: AND, why: 'the On branch does not opt in',
    find: I20 + 'OneSignal.User.PushSubscription.OptIn();\n', replace: '',
    red: H({ a4: ['optInAfter', 'optInOnce'] }, 'heldApply', 'optInCount', 'pushSubCount') },
  /* ── a5 one door ── */
  { id: 'd1', kind: 'pins', pins: A, file: AND, why: 'the host name in the push file',
    find: 'private static readonly object unsubSync = new object();', replace: 'private static readonly object unsubSync = new object(); private const string unsubHost = "api.onesignal.com";',
    red: H({ a5: ['hostOnlyRules'] }, 'heldUnsub', 'hostCount', 'lowerHost') },
  { id: 'd2', kind: 'pins', pins: A, file: RULES, why: 'the host name twice in the rules',
    find: 'public const long GapMs = 60000;', replace: 'public const long GapMs = 60000; private const string Host = "api.onesignal.com";',
    red: H({ a5: ['hostOnce'] }, 'hostCount', 'lowerHost') },
  { id: 'd3', kind: 'pins', pins: A, file: AND, why: 'the push file builds the URL itself',
    find: 'SPIXI.PushUnsubRules.url(SPIXI.Meta.Config.oneSignalAppId, id)', replace: '"https://api.onesignal.com/apps/" + SPIXI.Meta.Config.oneSignalAppId + "/subscriptions/" + id',
    red: H({ a5: ['fromRules', 'hostOnlyRules'] }, 'heldUnsub', 'hostCount', 'lowerHost', 'urlCount') },
  { id: 'd4', kind: 'pins', pins: A, file: AND, why: 'POST instead of PATCH',
    find: 'System.Net.Http.HttpMethod.Patch', replace: 'System.Net.Http.HttpMethod.Post',
    red: H({ a5: ['fromRules', 'patchOnce'] }, 'heldUnsub') },
  { id: 'd5', kind: 'pins', pins: A, file: AND, why: 'a second send of the same request',
    find: 'http.SendAsync(request).ContinueWith(task =>', replace: 'http.SendAsync(request); http.SendAsync(request).ContinueWith(task =>',
    red: H({ a5: ['oneSend'] }, 'asyncCalls', 'heldUnsub') },
  { id: 'd6', kind: 'pins', pins: A, file: AND, why: 'the fixed User-Agent removed (the platform default with the device model and OS build is sent)',
    find: I16 + 'request.Headers.TryAddWithoutValidation("User-Agent", "Spixi");\n', replace: '',
    red: H({ a5: ['fixedAgent'] }, 'heldUnsub') },
  { id: 'd7', kind: 'pins', pins: A, file: AND, why: 'the User-Agent value is a variable (the token), not the fixed text',
    find: 'TryAddWithoutValidation("User-Agent", "Spixi")', replace: 'TryAddWithoutValidation("User-Agent", token)',
    red: H({ a5: ['fixedAgent'] }, 'heldUnsub') },
  /* ── a6 the new log lines ── */
  { id: 'l1', kind: 'pins', pins: A, file: AND, why: 'the answer line carries the subscription id',
    find: 'Logging.info("[NOTIFDIAG] push unsubscribe answer=" + status);', replace: 'Logging.info("[NOTIFDIAG] push unsubscribe answer=" + status + " id=" + id);',
    red: H({ a6: ['answerFenced', 'answerShape', 'noSecretArgs'] }, 'heldUnsub') },
  { id: 'l2', kind: 'pins', pins: A, file: AND, why: 'the catch logs the exception object',
    find: '"push unsubscribe failed: " + e.GetType().Name', replace: '"push unsubscribe failed: " + e',
    red: H({ a6: ['failedShape', 'noSecretArgs'] }, 'heldUnsub') },
  { id: 'l3', kind: 'pins', pins: A, file: AND, why: 'a third log line in the method',
    find: AFTER_SEND, replace: AFTER_SEND + ' Logging.info("[NOTIFDIAG] push unsubscribe sent");',
    red: H({ a6: ['logCount'] }, 'heldUnsub') },
  { id: 'l4', kind: 'pins', pins: A, file: AND, why: 'no answer is logged as -1 instead of 0',
    find: '(int)task.Result.StatusCode : 0;', replace: '(int)task.Result.StatusCode : -1;',
    red: H({ a6: ['statusInt'] }, 'heldUnsub') },
  /* ── a7 the marker key ── */
  { id: 'k1', kind: 'pins', pins: A, file: NP, why: 'the marker defaults to TRUE (an Off phone with no marker is never repaired)',
    find: 'getBool(KEY_PUSH_UNSUB_DONE, false)', replace: 'getBool(KEY_PUSH_UNSUB_DONE, true)',
    red: { a7: ['defaultFalse'] } },
  { id: 'k2', kind: 'pins', pins: A, file: NP, why: 'the key string changed',
    find: '"notif_push_unsub_done"', replace: '"notif_push_unsub"',
    red: { a7: ['keyConst', 'keyOnce'] } },
  { id: 'k3', kind: 'pins', pins: A, file: AND, why: 'the key string in a second file',
    find: 'private static readonly object unsubSync = new object();', replace: 'private static readonly object unsubSync = new object(); private const string unsubKey = "notif_push_unsub_done";',
    red: H({ a7: ['keyOnce'] }, 'heldUnsub') },
  { id: 'k4', kind: 'pins', pins: A, file: NP, why: 'the provider switch defaults to Off',
    find: 'getBool(KEY_PUSH_PROVIDER, true)', replace: 'getBool(KEY_PUSH_PROVIDER, false)',
    red: { a7: ['providerKept'] } },
  /* ── a8 the method ── */
  { id: 'n1', kind: 'pins', pins: A, file: AND, why: 'the method opts out',
    find: AFTER_SEND, replace: AFTER_SEND + ' OneSignal.User.PushSubscription.OptOut();',
    red: H({ a8: ['noOptOut'] }, 'heldUnsub', 'optOutCount', 'pushSubCount') },
  { id: 'n2', kind: 'pins', pins: A, file: AND, why: 'the method opts in',
    find: AFTER_SEND, replace: AFTER_SEND + ' OneSignal.User.PushSubscription.OptIn();',
    red: H({ a4: ['optInOnce'], a8: ['noOptIn'] }, 'heldUnsub', 'optInCount', 'pushSubCount') },
  { id: 'n3', kind: 'pins', pins: A, file: AND, why: 'the method gives consent for the send window (through the Java binding)',
    find: AFTER_SEND, replace: AFTER_SEND + ' OneSignalNative.ConsentGiven = true;',
    red: H({ a2: ['noNativeConsent', 'threeWrites'], a8: ['noConsent'] }, 'consentCount', 'heldUnsub') },
  { id: 'n4', kind: 'pins', pins: A, file: AND, why: 'initialize() does not call the unsubscribe (an Off phone is never repaired at its start)',
    find: '\n' + I16 + 'sendUnsubscribeIfOwed(false);   // owed until', replace: '\n' + I16 + '// owed until',
    red: H({ a8: ['callers', 'initCall'] }, 'heldInit', 'sendCount') },
  { id: 'n5', kind: 'pins', pins: A, file: AND, why: 'the connectivity handler is added at every owed call (not once per process)',
    find: 'if (!enabled && !done && !unsubHooked)', replace: 'if (!enabled && !done)',
    red: H({ a8: ['hookOnce'] }, 'heldUnsub', 'unsubFields') },
  { id: 'n6', kind: 'pins', pins: A, file: AND, why: 'the continuation does not free busy (one answer and no try ever again)',
    find: I24 + 'unsubBusy = false;\n', replace: '',
    red: H({ a8: ['contFrees'] }, 'heldUnsub', 'unsubFields') },
  { id: 'n7', kind: 'pins', pins: A, file: AND, why: 'the catch frees busy even when another call set it',
    find: 'if (mine) lock (unsubSync) unsubBusy = false;', replace: 'lock (unsubSync) unsubBusy = false;',
    red: H({ a8: ['catchFrees'] }, 'heldUnsub') },
  { id: 'n8', kind: 'pins', pins: A, file: AND, why: 'the client timeout is 100 s',
    find: 'Timeout = TimeSpan.FromSeconds(15)', replace: 'Timeout = TimeSpan.FromSeconds(100)',
    red: H({ a8: ['timeout15'] }, 'heldUnsub') },
  { id: 'n9', kind: 'pins', pins: A, file: AND, why: 'the rule is asked with busy = false (two calls in flight)',
    find: 'atTrigger(enabled, done, ready, online, unsubBusy, auto,', replace: 'atTrigger(enabled, done, ready, online, false, auto,',
    red: H({ a8: ['ruleRead'] }, 'heldUnsub', 'unsubFields') },
  { id: 'n10', kind: 'pins', pins: A, file: AND, why: 'the connectivity handler passes auto = false (never held)',
    find: '+= (o, a) => sendUnsubscribeIfOwed(true);', replace: '+= (o, a) => sendUnsubscribeIfOwed(false);',
    red: H({ a8: ['callers', 'hookOnce'] }, 'heldUnsub') },
  { id: 'n11', kind: 'pins', pins: A, file: AND, why: 'the hook only when this call does not send (a sent try with no answer leaves nothing to try again)',
    find: 'if (!enabled && !done && !unsubHooked)', replace: 'if (go != SPIXI.PushUnsubStep.Send && !enabled && !done && !unsubHooked)',
    red: H({ a8: ['hookOnce'] }, 'heldUnsub') },
  { id: 'h1', kind: 'pins', pins: A, file: AND, why: 'the client follows redirects (a 307 / 308 re-sends the body with the token elsewhere)',
    find: 'AllowAutoRedirect = false', replace: 'AllowAutoRedirect = true', red: H({ a5: ['handler'] }, 'heldUnsub') },
  { id: 'h2', kind: 'pins', pins: A, file: AND, why: 'the client keeps cookies (a Set-Cookie rides a later try)',
    find: 'UseCookies = false', replace: 'UseCookies = true', red: H({ a5: ['handler'] }, 'heldUnsub') },
  { id: 'h3', kind: 'pins', pins: A, file: AND, why: 'the client on the default handler',
    find: 'new System.Net.Http.HttpClient(new System.Net.Http.HttpClientHandler { AllowAutoRedirect = false, UseCookies = false })', replace: 'new System.Net.Http.HttpClient()',
    red: H({ a5: ['handler'] }, 'heldUnsub') },
  { id: 'e1', kind: 'pins', pins: A, file: AND, why: 'a held automatic trigger is dropped (no deferred call)',
    find: DEFER + '\n', replace: '',
    red: H({ a8: ['callers', 'deferred'] }, 'heldUnsub', 'sendCount', 'unsubFields') },
  { id: 'e2', kind: 'pins', pins: A, file: AND, why: 'the deferred call waits 1 s, not one gap',
    find: 'Task.Delay((int)SPIXI.PushUnsubRules.GapMs)', replace: 'Task.Delay(1000)', red: H({ a8: ['deferred'] }, 'heldUnsub') },
  { id: 'e3', kind: 'pins', pins: A, file: AND, why: 'a deferred call for every unsent call (not only a held trigger)',
    find: 'if (go == SPIXI.PushUnsubStep.Later && !unsubDeferred)', replace: 'if (go != SPIXI.PushUnsubStep.Send && !unsubDeferred)', red: H({ a8: ['deferred'] }, 'heldUnsub') },
  { id: 'e4', kind: 'pins', pins: A, file: AND, why: 'the deferred call never clears its pending flag (one deferral per process)',
    find: '{ lock (unsubSync) unsubDeferred = false; sendUnsubscribeIfOwed(true); }', replace: '{ sendUnsubscribeIfOwed(true); }', red: H({ a8: ['deferred'] }, 'heldUnsub', 'unsubFields') },
  { id: 'e5', kind: 'pins', pins: A, file: AND, why: 'the deferred call passes auto = false',
    find: 'unsubDeferred = false; sendUnsubscribeIfOwed(true);', replace: 'unsubDeferred = false; sendUnsubscribeIfOwed(false);', red: H({ a8: ['callers', 'deferred'] }, 'heldUnsub') },
  { id: 'e6', kind: 'pins', pins: A, file: AND, why: 'no pending check: every held trigger starts its own timer',
    find: 'Later && !unsubDeferred)', replace: 'Later)', red: H({ a8: ['deferred'] }, 'heldUnsub', 'unsubFields') },
  { id: 'f1', kind: 'pins', pins: A, file: AND, why: 'the request is disposed before the answer lock',
    find: STATUS + '\n', replace: STATUS + '\n' + I20 + 'request.Dispose();\n', red: H({ a8: ['contOrder'] }, 'heldUnsub') },
  { id: 'f2', kind: 'pins', pins: A, file: AND, why: 'the exception is read before the answer lock',
    find: STATUS + '\n', replace: STATUS + '\n' + I20 + '_ = task.Exception;\n', red: H({ a8: ['contOrder'] }, 'heldUnsub') },
  { id: 'z1', kind: 'pins', pins: A, file: AND, why: 'the answer line moved out of its dev fence (a store build writes it)',
    find: '#if SPIXI_DEV_COEXIST\n' + I20 + ANSWER_LINE + '\n#endif\n', replace: I20 + ANSWER_LINE + '\n',
    red: H({ a6: ['answerFenced', 'fences'] }, 'heldUnsub') },
  { id: 'z2', kind: 'pins', pins: A, file: AND, why: 'the owed line moved out of its dev fence',
    find: '#if SPIXI_DEV_COEXIST\n' + I20 + OWED_LINE + '\n#endif\n', replace: I20 + OWED_LINE + '\n',
    red: H({ a6: ['fences', 'owedShape'] }, 'heldUnsub') },
  { id: 'z3', kind: 'pins', pins: A, file: AND, why: 'the answer line fenced by DEBUG, not SPIXI_DEV_COEXIST',
    find: '#if SPIXI_DEV_COEXIST\n' + I20 + ANSWER_LINE, replace: '#if DEBUG\n' + I20 + ANSWER_LINE,
    red: H({ a6: ['answerFenced', 'fences'] }, 'heldUnsub') },
  { id: 'z4', kind: 'pins', pins: A, file: AND, why: 'the error line of the catch given the [NOTIFDIAG] tag (an unfenced probe)',
    find: '"push unsubscribe failed: "', replace: '"[NOTIFDIAG] push unsubscribe failed: "',
    red: H({ a6: ['failedShape', 'failedUntagged'] }, 'heldUnsub') },
  { id: 'z5', kind: 'pins', pins: A, file: AND, why: 'a kept line\'s words changed after the dash (an edited probe line)',
    find: 'consent given, subscription opted in', replace: 'consent given, opt-in queued',
    red: H({ a10: ['onWord'] }, 'heldApply') },
  { id: 'z6', kind: 'pins', pins: A, file: AND, why: 'the initialize() line\'s words changed after the dash',
    find: 'consent withheld, SDK transmits nothing', replace: 'consent withheld',
    red: H({ a10: ['userWord'] }, 'heldInit') },
  { id: 'g1', kind: 'pins', pins: A, file: AND, why: 'the owed line is written for automatic triggers too (a flood at connectivity changes)',
    find: '!auto && !enabled && !done) Logging.info', replace: '!enabled && !done) Logging.info', red: H({ a6: ['owedShape'] }, 'heldUnsub') },
  { id: 'g2', kind: 'pins', pins: A, file: AND, why: 'the owed line removed',
    find: I20 + 'if (go != SPIXI.PushUnsubStep.Send && !auto && !enabled && !done) Logging.info("[NOTIFDIAG] push unsubscribe owed, not sent");\n', replace: '',
    red: H({ a6: ['logCount', 'owedShape'] }, 'heldUnsub') },
  /* ── a11 the held texts, the counts and the anchors; the survivors of review round 1 of the tests and pins ── */
  { id: 'x1', kind: 'pins', pins: A, file: AND, why: 'one token changed in applyPushProviderPreference (the count-up spelled ++switchUses)',
    find: 'lock (unsubSync) { switchUses++;', replace: 'lock (unsubSync) { ++switchUses;', red: H({ a3: ['epoch', 'falseAtTop'] }, 'heldApply') },
  { id: 'x2', kind: 'pins', pins: A, file: AND, why: 'one token changed in the unsubscribe (a 15.0 s time-out)',
    find: 'TimeSpan.FromSeconds(15)', replace: 'TimeSpan.FromSeconds(15.0)', red: H({ a8: ['timeout15'] }, 'heldUnsub') },
  { id: 'x3', kind: 'pins', pins: A, file: AND, why: 'one token changed in initialize()',
    find: '            isInitializing = true;\n', replace: '            isInitializing = !false;\n', red: H({}, 'heldInit') },
  { id: 'x4', kind: 'pins', pins: A, file: AND, why: 'one token changed in registerEarly()',
    find: 'OneSignal.Debug.LogLevel = LogLevel.WARN;', replace: 'OneSignal.Debug.LogLevel = LogLevel.ERROR;', red: H({}, 'heldRegister') },
  { id: 'x5', kind: 'pins', pins: A, file: AND, why: 'an extraction anchor doubled (a second registerEarly() signature)',
    find: SETTAG, replace: '        public static void registerEarly() { }\n\n' + SETTAG,
    red: Object.fromEntries(['a1', 'a2', 'a3', 'a4', 'a5', 'a6', 'a7', 'a8', 'a9', 'a10', 'a11'].map((k) => [k, ['anchors']])) },
  { id: 'x6', kind: 'pins', pins: A, file: AND, why: 'the Off branch is not an `else` (offFound: an empty extract)',
    find: '                else\n                {\n' + I20 + 'OneSignal.ConsentGiven = false;', replace: '                if (!enabled)\n                {\n' + I20 + 'OneSignal.ConsentGiven = false;',
    red: H({ a1: ['callBeforeOptOut', 'consentFirst', 'logLast', 'noConsentGiven', 'offFound', 'optOutBeforeLog'], a2: ['falseOnlyOff'], a10: ['offWord'] }, 'heldApply') },
  { id: 'x7', kind: 'pins', pins: A, file: AND, why: 'a second declaration of the method (another signature, outside the held texts)',
    find: SETTAG, replace: '        private static void sendUnsubscribeIfOwed(bool auto, int x) { }\n\n' + SETTAG, red: H({ a8: ['declaredOnce'] }, 'sendCount') },
  /* counts: one occurrence more in ANOTHER file under Spixi/ (a new file) */
  { id: 'y1', kind: 'pins', pins: A, file: NEWCS, newFile: true, why: 'ConsentGiven in another file',
    replace: 'namespace SPIXI;\ninternal static class PushoffBreakProbe { internal static bool ConsentGiven; }\n', red: H({}, 'consentCount') },
  { id: 'y2', kind: 'pins', pins: A, file: NEWCS, newFile: true, why: 'pushUnsubDone in another file',
    replace: 'namespace SPIXI;\ninternal static class PushoffBreakProbe { internal static void m() { SPIXI.Meta.SNotificationPrefs.pushUnsubDone = true; } }\n',
    red: H({ a3: ['trueOnce', 'twoWrites'] }, 'unsubCount') },
  { id: 'y3', kind: 'pins', pins: A, file: NEWCS, newFile: true, why: 'KEY_PUSH_UNSUB_DONE in another file',
    replace: 'namespace SPIXI;\ninternal static class PushoffBreakProbe { const string KEY_PUSH_UNSUB_DONE = "x"; }\n', red: H({}, 'keyCount') },
  { id: 'y4', kind: 'pins', pins: A, file: NEWCS, newFile: true, why: 'sendUnsubscribeIfOwed in another file',
    replace: 'namespace SPIXI;\ninternal static class PushoffBreakProbe { static void sendUnsubscribeIfOwed() { } }\n', red: H({}, 'sendCount') },
  { id: 'A5', kind: 'pins', pins: A, file: 'Spixi/Utils/Beacon.cs', newFile: true, why: 'a new file sends to OneSignal with the host split in two literals',
    replace: 'namespace SPIXI;\ninternal static class Beacon { internal static void go(string id) { _ = new System.Net.Http.HttpClient().PatchAsync("https://api." + "onesignal.com/apps/x/subscriptions/" + id, null); } }\n',
    /* a5's own key reads the host only in one piece; the split literal is a11's hostCount */
    red: H({}, 'hostCount', 'lowerHost') },
  { id: 'y5', kind: 'pins', pins: A, file: AND, why: 'a second HttpClient, a second HttpMethod and a second …Async call in the Android push file (outside the held texts)',
    find: SETTAG, replace: '        static void zz() { _ = new System.Net.Http.HttpClient().SendAsync(new System.Net.Http.HttpRequestMessage(System.Net.Http.HttpMethod.Get, "x")); }\n\n' + SETTAG,
    red: H({ a5: ['oneSend'], a8: ['timeout15'] }, 'asyncCalls', 'httpClientCount', 'httpMethodCount') },
  { id: 'A2', kind: 'pins', pins: A, file: AND, why: 'an unconditional re-send in the continuation (a PATCH loop on every answer that is no proof)',
    find: 'if (step == SPIXI.PushUnsubStep.Send) sendUnsubscribeIfOwed(false);', replace: 'sendUnsubscribeIfOwed(false);', red: H({}, 'heldUnsub') },
  { id: 'A3', kind: 'pins', pins: A, file: AND, why: 'the marker set by `|= true` at the send',
    find: AFTER_SEND, replace: AFTER_SEND + ' SPIXI.Meta.SNotificationPrefs.pushUnsubDone |= true;', red: H({}, 'heldUnsub', 'unsubCount') },
  { id: 'A3b', kind: 'pins', pins: A, file: NP, why: 'a member of SNotificationPrefs sets the marker through a tuple',
    find: 'public static bool pushUnsubDone {', replace: 'public static void markUnsub() { (pushUnsubDone, _) = (true, 0); }\n        public static bool pushUnsubDone {', red: H({}, 'unsubCount') },
  { id: 'A3c', kind: 'pins', pins: A, file: NP, why: 'a member of SNotificationPrefs writes the marker key true',
    find: 'public static bool pushUnsubDone {', replace: 'public static void markUnsub() { setBool(KEY_PUSH_UNSUB_DONE, true); }\n        public static bool pushUnsubDone {', red: H({}, 'keyCount') },
  { id: 'A4', kind: 'pins', pins: A, file: AND, why: 'a second request (PatchAsync, no fixed User-Agent) before the send',
    find: 'http.SendAsync(request).ContinueWith(task =>', replace: '_ = http.PatchAsync(url, new System.Net.Http.StringContent(body!)); http.SendAsync(request).ContinueWith(task =>', red: H({}, 'asyncCalls', 'heldUnsub') },
  { id: 'A6', kind: 'pins', pins: A, file: AND, why: 'the SDK gate switched off between the consent line and the call',
    find: I20 + 'OneSignal.ConsentGiven = false;\n', replace: I20 + 'OneSignal.ConsentGiven = false;\n' + I20 + 'OneSignal.ConsentRequired = false;\n', red: H({}, 'consentCount', 'heldApply') },
  { id: 'A6b', kind: 'pins', pins: A, file: AND, why: 'the SDK gate switched off after OptOut in the Off branch',
    find: I20 + 'OneSignal.User.PushSubscription.OptOut();\n', replace: I20 + 'OneSignal.User.PushSubscription.OptOut();\n' + I20 + 'OneSignal.ConsentRequired = false;\n', red: H({}, 'consentCount', 'heldApply') },
  { id: 'A7', kind: 'pins', pins: A, file: AND, why: 'the app call before consent is withdrawn (in the try, before `if (enabled)`)',
    find: '            {\n                if (enabled)', replace: '            {\n                if (!enabled) sendUnsubscribeIfOwed(auto: false);\n                if (enabled)', red: H({}, 'heldApply', 'sendCount') },
  { id: 'A7b', kind: 'pins', pins: A, file: AND, why: 'the app call in initialize() before the consent line',
    find: '            OneSignal.ConsentGiven = SPIXI.Meta.SNotificationPrefs.pushProviderEnabled;', replace: '            sendUnsubscribeIfOwed(!true);\n            OneSignal.ConsentGiven = SPIXI.Meta.SNotificationPrefs.pushProviderEnabled;', red: H({}, 'heldInit', 'sendCount') },
  { id: 'A9', kind: 'pins', pins: A, file: AND, why: 'the clock of the last try is never set (the gap never holds)',
    find: 'unsubBusy = mine = true; unsubLastMs = now;', replace: 'unsubBusy = mine = true;', red: H({}, 'heldUnsub', 'unsubFields') },
  { id: 'A10', kind: 'pins', pins: A, file: AND, why: 'the url with the subscription id written to logcat',
    find: AFTER_SEND, replace: AFTER_SEND + ' Android.Util.Log.Debug("Spixi", url!);', red: H({}, 'heldUnsub', 'noLogcat') },
  { id: 'A10b', kind: 'pins', pins: A, file: AND, why: 'the exception text written to the console in the catch',
    find: 'Logging.error("push unsubscribe failed: " + e.GetType().Name); }', replace: 'Logging.error("push unsubscribe failed: " + e.GetType().Name); System.Console.WriteLine(e); }', red: H({}, 'heldUnsub', 'noLogcat') },
  { id: 'A1', kind: 'pins', pins: A, file: AND, why: 'a second, conditional call in the Off branch',
    find: I20 + OFF_LOG + '\n', replace: I20 + OFF_LOG + '\n' + I20 + 'if (isInitialized) sendUnsubscribeIfOwed(false);\n', red: H({ a1: ['logLast'], a8: ['callers'] }, 'heldApply', 'sendCount', 'flagWords') },
  { id: 'A8', kind: 'pins', pins: A, file: AND, why: 'a second, conditional OptIn in the On branch',
    find: I20 + 'OneSignal.User.PushSubscription.OptIn();\n', replace: I20 + 'OneSignal.User.PushSubscription.OptIn();\n' + I20 + 'if (oneSignalReady) OneSignal.User.PushSubscription.OptIn();\n', red: H({ a4: ['optInOnce'] }, 'heldApply', 'optInCount', 'flagWords', 'pushSubCount') },
  { id: 'A11', kind: 'pins', pins: A, file: AND, why: 'the url reassigned before the request',
    find: '                var request = ', replace: '                url = "https://example.org/x";\n                var request = ', red: H({}, 'heldUnsub') },
  { id: 'A17', kind: 'pins', pins: A, file: AND, why: 'the body reassigned before the request',
    find: '                var request = ', replace: '                body = "{}";\n                var request = ', red: H({}, 'heldUnsub') },
  /* review rounds 3 and 4 of the pin: an expression-bodied redirect, the old body renamed right after it (no decoy member between:
     the old span, which took the first `{` after the anchor, read the old body and passed; the extract is now empty) */
  { id: 'R1', kind: 'pins', pins: A, file: AND, why: 'registerEarly() redirected by an expression body, the old body renamed',
    find: '        public static void registerEarly()\n        {\n', replace: '        public static void registerEarly() => registerEarlyOld();\n        private static void registerEarlyOld()\n        {\n',
    red: H({}, 'heldRegister') },
  { id: 'R2', kind: 'pins', pins: A, file: AND, why: 'applyPushProviderPreference() redirected by an expression body, the old body renamed',
    find: '        public static void applyPushProviderPreference()\n        {\n', replace: '        public static void applyPushProviderPreference() => applyPushProviderPreferenceOld();\n        private static void applyPushProviderPreferenceOld()\n        {\n',
    red: {'a1': ['callBeforeOptOut', 'consentFirst', 'logLast', 'noConsentGiven', 'offFound', 'optOutBeforeLog'], 'a10': ['failWord', 'offWord', 'onWord'], 'a11': ['heldApply'], 'a2': ['falseOnlyOff', 'trueOnlyOn'], 'a3': ['falseAtTop'], 'a4': ['consentBeforeInit', 'consentFirst', 'initWhenNot', 'optInAfter', 'optInOutsideTest']} },
  { id: 'R3', kind: 'pins', pins: A, file: AND, why: 'initialize() redirected by an expression body, the old body renamed',
    find: '        public static void initialize()\n        {\n', replace: '        public static void initialize() => initializeOld();\n        private static void initializeOld()\n        {\n',
    red: {'a10': ['userWord'], 'a11': ['heldInit'], 'a2': ['prefInInit'], 'a8': ['initCall']} },
  /* review round 3: a second sender, spaced calls, state written from code the pin does not hold */
  { id: 'S1', kind: 'pins', pins: A, file: AND, why: 'a second client without parentheses and a sync Send that reuses PushUnsubRules.url',
    find: TAG_LINE, replace: TAG_LINE + ' var c = new System.Net.Http.HttpClient { Timeout = System.TimeSpan.FromSeconds(1) }; c.Send(new System.Net.Http.HttpRequestMessage { RequestUri = new System.Uri(SPIXI.PushUnsubRules.url(SPIXI.Meta.Config.oneSignalAppId, "x")!) });',
    red: {'a11': ['httpClientCount', 'syncSend', 'urlCount']} },
  { id: 'S2', kind: 'pins', pins: A, file: AND, why: 'a spaced `HttpClient ().PatchAsync (` with PushUnsubRules.url',
    find: TAG_LINE, replace: TAG_LINE + ' _ = new System.Net.Http.HttpClient ().PatchAsync (SPIXI.PushUnsubRules.url(SPIXI.Meta.Config.oneSignalAppId, "x"), null);',
    red: {'a11': ['asyncCalls', 'httpClientCount', 'urlCount']} },
  { id: 'S3', kind: 'pins', pins: A, file: 'Spixi/Utils/ZzSender.cs', newFile: true, why: 'a new file that calls PushUnsubRules.url and .body',
    replace: 'namespace SPIXI;\ninternal static class ZzSender { internal static string? a(string i, string t) => PushUnsubRules.url(i, i) + PushUnsubRules.body(t); }\n',
    red: {'a11': ['bodyCount', 'urlCount']} },
  { id: 'S4', kind: 'pins', pins: A, file: AND, why: 'a spaced `OptIn ()` in setTag', find: TAG_LINE, replace: TAG_LINE + ' OneSignal.User.PushSubscription.OptIn ();', red: {'a11': ['optInCount', 'pushSubCount'], 'a4': ['optInOnce']} },
  { id: 'S5', kind: 'pins', pins: A, file: AND, why: 'busy cleared from setTag', find: TAG_LINE, replace: TAG_LINE + ' unsubBusy = false;', red: {'a11': ['unsubFields']} },
  { id: 'S6', kind: 'pins', pins: A, file: AND, why: 'a new caller of applyPushProviderPreference in setTag', find: TAG_LINE, replace: TAG_LINE + ' applyPushProviderPreference();', red: {'a11': ['applyCount']} },
  { id: 'S7', kind: 'pins', pins: A, file: AND, why: 'the subscription id and token logged from setTag', find: TAG_LINE,
    replace: TAG_LINE + ' Logging.info(OneSignal.User.PushSubscription.Id + OneSignal.User.PushSubscription.Token);', red: {'a11': ['pushSubCount']} },
  { id: 'S8', kind: 'pins', pins: A, file: 'Spixi/Utils/ZzHost.cs', newFile: true, why: 'the host split before the dot: "https://api.onesignal" + ".com/apps/"',
    replace: 'namespace SPIXI;\ninternal static class ZzHost { internal const string U = "https://api.onesignal" + ".com/apps/"; }\n', red: {'a11': ['lowerHost']} },
  { id: 'S9', kind: 'pins', pins: A, file: 'Spixi/Utils/ZzHost.cs', newFile: true, why: 'the host with an interpolated dot',
    replace: 'namespace SPIXI;\ninternal static class ZzHost { internal static string U() => $"https://api.onesignal{\'.\'}com"; }\n', red: {'a11': ['lowerHost']} },
  /* review round 4: the subscription read another way, the SDK flags written from outside, a .CS file, a new preference writer */
  { id: 'P1', kind: 'pins', pins: A, file: AND, why: 'the subscription id logged through `?.` in setTag', find: TAG_LINE,
    replace: TAG_LINE + ' Logging.info(OneSignal.User.PushSubscription?.Id);', red: H({}, 'pushSubCount') },
  { id: 'P2', kind: 'pins', pins: A, file: AND, why: 'the subscription read through an alias in setTag', find: TAG_LINE,
    replace: TAG_LINE + ' var sub = OneSignal.User.PushSubscription; Logging.info(sub.Id);', red: H({}, 'pushSubCount') },
  { id: 'P3', kind: 'pins', pins: A, file: 'Spixi/Utils/ZzReader.cs', newFile: true, why: 'a new file reads the token',
    replace: 'namespace SPIXI;\ninternal static class ZzReader { internal static string? T() => OneSignalSDK.DotNet.OneSignal.User.PushSubscription?.Token; }\n', red: H({}, 'pushSubCount') },
  { id: 'F1', kind: 'pins', pins: A, file: AND, why: 'oneSignalReady written in the catch of clearRemoteNotifications',
    find: 'Logging.error("Exception while clearing all notifications: {0}.", e);', replace: 'Logging.error("Exception while clearing all notifications: {0}.", e); oneSignalReady = false;', red: H({}, 'flagWords') },
  { id: 'F2', kind: 'pins', pins: A, file: AND, why: 'the isInitialized declaration flipped to true',
    find: 'private static bool isInitialized = false;', replace: 'private static bool isInitialized = true;', red: H({}, 'flagDecls') },
  { id: 'F3', kind: 'pins', pins: A, file: AND, why: 'isInitialized written in setTag', find: TAG_LINE, replace: TAG_LINE + ' isInitialized = false;', red: H({}, 'flagWords') },
  { id: 'K1', kind: 'pins', pins: A, file: 'Spixi/Utils/ZzProbe.CS', newFile: true, why: 'a file named .CS (upper case) names ConsentGiven',
    replace: 'namespace SPIXI;\ninternal static class ZzProbe { internal static bool ConsentGiven; }\n', red: H({}, 'consentCount') },
  { id: 'W1', kind: 'pins', pins: A, file: AND, why: 'the preference written from setTag (a stored Off or On without the apply)', find: TAG_LINE,
    replace: TAG_LINE + ' SPIXI.Meta.SNotificationPrefs.pushProviderEnabled = true;', red: H({}, 'providerWrites') },
  /* review round 4 addition: the spaced call counts of a5 oneSend and a8 deferred */
  { id: 'S10', kind: 'pins', pins: A, file: AND, why: 'a second SendAsync, spelled with a space, through another invoker in setTag', find: TAG_LINE,
    replace: TAG_LINE + ' _ = new System.Net.Http.HttpMessageInvoker(new System.Net.Http.SocketsHttpHandler()).SendAsync (null!, default);', red: H({ a5: ['oneSend'] }, 'asyncCalls') },
  { id: 'S11', kind: 'pins', pins: A, file: AND, why: 'a second Task.Delay, spelled with a space, in setTag', find: TAG_LINE,
    replace: TAG_LINE + ' System.Threading.Tasks.Task.Delay (5);', red: { a8: ['deferred'] } },
  /* ── a9 the untouched files ── */
  { id: 'u1', kind: 'pins', pins: A, file: IOS, why: 'one space more in the iOS push file',
    find: 'public static bool pushProviderSupported() { return true; }', replace: 'public static bool pushProviderSupported() {  return true; }',
    red: { a9: [IOS] } },
  { id: 'u2', kind: 'pins', pins: A, file: SP, why: 'one space more in SettingsPage.xaml.cs',
    find: 'SPushService.applyPushProviderPreference();', replace: 'SPushService.applyPushProviderPreference(); ',
    red: { a9: [SP] } },
  { id: 'u3', kind: 'pins', pins: A, file: NODE, why: 'one token changed in Node.cs',
    find: 'public static void pause()', replace: 'public static void pause( )',
    red: { a9: [NODE] } },
  /* ── a10 the kept words ── */
  { id: 'w1', kind: 'pins', pins: A, file: AND, why: 'the Off line loses its counted words',
    find: 'push provider OFF (P2) — subscription opted out', replace: 'push provider off (P2) — subscription opted out',
    red: H({ a1: ['logLast', 'optOutBeforeLog'], a10: ['offWord'] }, 'heldApply') },
  { id: 'w2', kind: 'pins', pins: A, file: AND, why: 'the On line loses its counted words',
    find: 'push provider ON (P2)', replace: 'push provider ON(P2)',
    red: H({ a10: ['onWord'] }, 'heldApply') },
  { id: 'w3', kind: 'pins', pins: A, file: AND, why: 'the initialize() line loses its counted words',
    find: 'push provider OFF by user choice (P2)', replace: 'push provider OFF by the user (P2)',
    red: H({ a8: ['initCall'], a10: ['userWord'] }, 'heldInit') },
  { id: 'w4', kind: 'pins', pins: A, file: AND, why: 'the catch text of the apply renamed',
    find: '"applyPushProviderPreference({0}) failed: {1}"', replace: '"applyPushProviderPreference failed ({0}): {1}"',
    red: H({ a10: ['failWord'] }, 'heldApply') },

  /* ── the rules, executed (csh PushUnsubTests; each mutates PushUnsubRules.cs) ── */
  /* atTrigger, one row each (a break of a shared condition also turns the two "held + failing" tests red: with that
     condition broken, a held automatic trigger gives Later where None is owed) */
  { id: 't1', kind: 'csh', file: RULES, why: 'atTrigger ignores enabled', find: '!enabled && !done && ready', replace: '!done && ready', red: ['trigger_auto_busy_and_another_failing_is_none', 'trigger_enabled_on_is_none', 'trigger_held_and_another_failing_is_none'] },
  { id: 't2', kind: 'csh', file: RULES, why: 'atTrigger ignores done', find: '!enabled && !done && ready', replace: '!enabled && ready', red: ['trigger_auto_busy_and_another_failing_is_none', 'trigger_done_is_none', 'trigger_held_and_another_failing_is_none'] },
  { id: 't3', kind: 'csh', file: RULES, why: 'atTrigger ignores ready', find: '&& ready && online', replace: '&& online', red: ['trigger_auto_busy_and_another_failing_is_none', 'trigger_held_and_another_failing_is_none', 'trigger_not_ready_is_none'] },
  { id: 't4', kind: 'csh', file: RULES, why: 'atTrigger ignores online', find: '&& online && isUuid(id)', replace: '&& isUuid(id)', red: ['trigger_auto_busy_and_another_failing_is_none', 'trigger_held_and_another_failing_is_none', 'trigger_offline_is_none'] },
  { id: 't5', kind: 'csh', file: RULES, why: 'atTrigger ignores busy (two calls in flight)', find: 'busy ? PushUnsubStep.None : PushUnsubStep.Send', replace: 'PushUnsubStep.Send', red: ['trigger_busy_is_none'] },
  { id: 'B1', kind: 'csh', file: RULES, why: 'an automatic trigger during a call in flight is dropped (the old None)', find: '(busy || sinceLastMs < GapMs)', replace: '(!busy && sinceLastMs < GapMs)',
    red: ['trigger_auto_with_a_call_in_flight_is_later'] },
  { id: 'B2', kind: 'csh', file: RULES, why: 'a call in flight defers the switch and the start too', find: 'auto && (busy || sinceLastMs < GapMs)', replace: '(busy || auto && sinceLastMs < GapMs)',
    red: ['trigger_busy_is_none'] },
  { id: 't6', kind: 'csh', file: RULES, why: 'an automatic trigger within the gap or during a call is sent (never held)', find: 'PushUnsubStep.Later : busy', replace: 'PushUnsubStep.Send : busy',
    red: ['trigger_auto_with_a_call_in_flight_is_later', 'trigger_auto_within_the_gap_is_later'] },
  { id: 'L1', kind: 'csh', file: RULES, why: 'an automatic trigger within the gap or during a call is dropped (None, not Later)', find: 'PushUnsubStep.Later : busy', replace: 'PushUnsubStep.None : busy',
    red: ['trigger_auto_with_a_call_in_flight_is_later', 'trigger_auto_within_the_gap_is_later'] },
  { id: 'L2', kind: 'csh', file: RULES, why: 'the hold is tested first: Later wins over another failing condition',
    find: '!enabled && !done && ready && online && isUuid(id) && isToken(token)\n            ? (auto && (busy || sinceLastMs < GapMs) ? PushUnsubStep.Later : busy ? PushUnsubStep.None : PushUnsubStep.Send) : PushUnsubStep.None',
    replace: 'auto && (busy || sinceLastMs < GapMs) ? PushUnsubStep.Later : !enabled && !done && ready && online && isUuid(id) && isToken(token) ? (busy ? PushUnsubStep.None : PushUnsubStep.Send) : PushUnsubStep.None',
    red: ['trigger_auto_busy_and_another_failing_is_none', 'trigger_held_and_another_failing_is_none'] },
  { id: 't7', kind: 'csh', file: RULES, why: 'the switch and the start are held too (the gap ignores auto)', find: 'auto && (busy || sinceLastMs < GapMs)', replace: '(auto && busy || sinceLastMs < GapMs)',
    /* the base state of the trigger tests has sinceLastMs 0 and auto false: Later now (also with a call in flight) */
    red: ['trigger_busy_is_none', 'trigger_sends_when_every_input_allows', 'trigger_switch_and_start_are_never_held'] },
  { id: 't8', kind: 'csh', file: RULES, why: 'the gap edge `<=` (an automatic trigger exactly one gap later is held)', find: 'sinceLastMs < GapMs)', replace: 'sinceLastMs <= GapMs)',
    red: ['trigger_gap_at_its_edges'] },
  { id: 't9', kind: 'csh', file: RULES, why: 'the gap is 6 s', find: 'public const long GapMs = 60000;', replace: 'public const long GapMs = 6000;', red: ['trigger_gap_at_its_edges'] },
  { id: 't10', kind: 'csh', file: RULES, why: 'atTrigger takes any id (also "": no server id yet)', find: '&& isUuid(id) && isToken(token)', replace: '&& isToken(token)',
    red: ['trigger_auto_busy_and_another_failing_is_none', 'trigger_needs_a_server_id', 'trigger_held_and_another_failing_is_none'] },
  { id: 't11', kind: 'csh', file: RULES, why: 'atTrigger takes any token', find: ' && isToken(token)\n', replace: '\n',
    red: ['trigger_auto_busy_and_another_failing_is_none', 'trigger_needs_a_checked_token', 'trigger_held_and_another_failing_is_none'] },
  /* atAnswer, one row each */
  { id: 'r1', kind: 'csh', file: RULES, why: 'moved, Off now: not asked again', find: '(enabled ? PushUnsubStep.None : PushUnsubStep.Send)', replace: 'PushUnsubStep.None',
    red: ['answer_moved_and_off_asks_again'] },
  { id: 'r2', kind: 'csh', file: RULES, why: 'moved, On now: asked again', find: '(enabled ? PushUnsubStep.None : PushUnsubStep.Send)', replace: 'PushUnsubStep.Send',
    red: ['answer_moved_and_on_is_none'] },
  { id: 'r3', kind: 'csh', file: RULES, why: 'a stale answer is read as fresh (moved ignored)', find: 'moved ? (enabled ? PushUnsubStep.None : PushUnsubStep.Send)\n        : ', replace: '',
    red: ['answer_moved_and_off_asks_again', 'answer_moved_and_on_is_none'] },
  { id: 'r4', kind: 'csh', file: RULES, why: 'only 200 proves it (not every 2xx)', find: 'status >= 200 && status <= 299', replace: 'status == 200', red: ['answer_2xx_is_done'] },
  { id: 'r5', kind: 'csh', file: RULES, why: 'the 2xx edge `<= 300` (a 300 proves it)', find: 'status <= 299', replace: 'status <= 300', red: ['answer_any_other_status_is_none'] },
  { id: 'r9', kind: 'csh', file: RULES, why: 'a 3xx proves it (a followed redirect would answer for another host)', find: 'status <= 299', replace: 'status <= 399',
    red: ['answer_3xx_is_none', 'answer_any_other_status_is_none'] },
  { id: 'r6', kind: 'csh', file: RULES, why: '404 does not prove it', find: ' || status == 404', replace: '', red: ['answer_404_and_410_are_done'] },
  { id: 'r7', kind: 'csh', file: RULES, why: '410 does not prove it', find: ' || status == 410', replace: '', red: ['answer_404_and_410_are_done'] },
  { id: 'r8', kind: 'csh', file: RULES, why: 'every other status proves it', find: '? PushUnsubStep.Done : PushUnsubStep.None;', replace: '? PushUnsubStep.Done : PushUnsubStep.Done;',
    red: ['answer_3xx_is_none', 'answer_any_other_status_is_none'] },
  /* the surviving mutants of review round 1 of the tests */
  { id: 'C1', kind: 'csh', file: RULES, why: "the token range starts at '@'", find: "c >= 'A' && c <= 'Z'", replace: "c >= '@' && c <= 'Z'", red: ['body_token_edges'] },
  { id: 'C2', kind: 'csh', file: RULES, why: "no token holds 'Z'", find: "c <= 'Z'", replace: "c < 'Z'", red: ['body_token_edges'] },
  { id: 'C3', kind: 'csh', file: RULES, why: "the digit range starts at '/'", find: "c >= '0'", replace: "c >= '/'", red: ['body_token_edges'] },
  { id: 'C13', kind: 'csh', file: RULES, why: 'the lower-case range starts at the backtick', find: "c >= 'a'", replace: "c >= '`'", red: ['body_token_edges'] },
  { id: 'C4', kind: 'csh', file: RULES, why: 'any Unicode letter or digit in a token', find: "c >= 'A' && c <= 'Z' || c >= 'a' && c <= 'z' || c >= '0' && c <= '9'", replace: 'char.IsLetterOrDigit(c)', red: ['body_token_edges'] },
  { id: 'C5', kind: 'csh', file: RULES, why: 'a dash position also takes a hex digit', find: "s[i] == '-'", replace: "(s[i] == '-' || System.Uri.IsHexDigit(s[i]))", red: ['url_refuses_a_36_character_app_id_that_is_not_a_uuid', 'url_refuses_a_hex_digit_at_a_dash'] },
  { id: 'C6', kind: 'csh', file: RULES, why: 'the app id check is only its length', find: 'isUuid(appId) && isUuid(id) ?', replace: 'appId?.Length == 36 && isUuid(id) ?', red: ['url_refuses_a_36_character_app_id_that_is_not_a_uuid'] },
  { id: 'C7', kind: 'csh', file: RULES, why: 'any Unicode digit in an id', find: 'System.Uri.IsHexDigit(s[i])', replace: '(System.Uri.IsHexDigit(s[i]) || char.IsDigit(s[i]))', red: ['url_refuses_a_non_ascii_digit'] },
  { id: 'C14', kind: 'csh', file: RULES, why: 'fullwidth A to F read as hex digits', find: 'System.Uri.IsHexDigit(s[i])', replace: "System.Uri.IsHexDigit(s[i] >= '\\uFF21' && s[i] <= '\\uFF26' ? (char)(s[i] - 0xFEE0) : s[i])", red: ['url_refuses_a_fullwidth_hex_letter'] },
  { id: 'C10', kind: 'csh', file: RULES, why: '411 proves it', find: ' || status == 410', replace: ' || status == 410 || status == 411', red: ['answer_any_other_status_is_none'] },
  /* url: the text and each refusal class */
  { id: 'v1', kind: 'csh', file: RULES, why: 'the url path changed', find: '"/subscriptions/"', replace: '"/subscription/"', red: ['url_exact_text'] },
  { id: 'v2', kind: 'csh', file: RULES, why: 'the app id is not checked', find: 'isUuid(appId) && isUuid(id) ?', replace: 'isUuid(id) ?', red: ['url_refuses_a_36_character_app_id_that_is_not_a_uuid', 'url_refuses_a_bad_app_id'] },
  { id: 'v3', kind: 'csh', file: RULES, why: 'a slash passes the id check', find: 'System.Uri.IsHexDigit(s[i])', replace: "(System.Uri.IsHexDigit(s[i]) || s[i] == '/')", red: ['url_refuses_a_slash'] },
  { id: 'v4', kind: 'csh', file: RULES, why: 'a dot passes the id check', find: 'System.Uri.IsHexDigit(s[i])', replace: "(System.Uri.IsHexDigit(s[i]) || s[i] == '.')", red: ['url_refuses_a_dot_dot'] },
  { id: 'v5', kind: 'csh', file: RULES, why: 'a query mark passes the id check', find: 'System.Uri.IsHexDigit(s[i])', replace: "(System.Uri.IsHexDigit(s[i]) || s[i] == '?')", red: ['url_refuses_a_query_mark'] },
  { id: 'v6', kind: 'csh', file: RULES, why: 'a longer id passes (only the first 36 characters are read)', find: 's.Length == 36', replace: 's.Length >= 36', red: ['url_refuses_35_and_37_characters'] },
  { id: 'v7', kind: 'csh', file: RULES, why: 'any letter passes the hex check', find: 'System.Uri.IsHexDigit(s[i])', replace: 'char.IsLetterOrDigit(s[i])', red: ['url_refuses_a_fullwidth_hex_letter', 'url_refuses_a_non_ascii_digit', 'url_refuses_a_non_hex_letter'] },
  /* body: the text and each refusal class */
  { id: 'b1', kind: 'csh', file: RULES, why: 'the body says enabled:true', find: '\\"enabled\\":false', replace: '\\"enabled\\":true', red: ['body_exact_text'] },
  { id: 'b2', kind: 'csh', file: RULES, why: 'a quote passes the token check', find: "c == ':' || c == '-');", replace: "c == ':' || c == '-' || c == '\"');", red: ['body_refuses_a_quote'] },
  { id: 'b3', kind: 'csh', file: RULES, why: 'a backslash passes the token check', find: "c == ':' || c == '-');", replace: "c == ':' || c == '-' || c == '\\\\');", red: ['body_refuses_a_backslash'] },
  { id: 'b4', kind: 'csh', file: RULES, why: 'a space passes the token check', find: "c == ':' || c == '-');", replace: "c == ':' || c == '-' || c == ' ');", red: ['body_refuses_a_space'] },
  { id: 'b5', kind: 'csh', file: RULES, why: 'a control character passes the token check', find: "c == ':' || c == '-');", replace: "c == ':' || c == '-' || c < ' ');", red: ['body_refuses_a_control_character'] },
  { id: 'b6', kind: 'csh', file: RULES, why: 'an empty token passes', find: 's.Length >= 1 &&', replace: 's.Length >= 0 &&', red: ['body_refuses_empty'] },
  { id: 'b7', kind: 'csh', file: RULES, why: 'a token of 4,097 characters passes', find: 's.Length <= 4096', replace: 's.Length <= 4097', red: ['body_length_edges'] },
];

const wanted = process.argv.slice(2);
const unknown = wanted.filter((id) => !BREAKS.some((b) => b.id === id));
if (unknown.length) { console.error('breaks-a: unknown break id(s): ' + unknown.join(' ') + ' (known: ' + BREAKS.map((b) => b.id).join(' ') + ')'); process.exit(2); }
const selected = wanted.length ? BREAKS.filter((b) => wanted.includes(b.id)) : BREAKS;

const top = mkdtempSync(join(tmpdir(), 'pushoff-break-'));
const cleanup = () => { try { rmSync(top, { recursive: true, force: true }); } catch (e) { /* best effort */ } };
process.on('exit', cleanup);
for (const sig of ['SIGINT', 'SIGTERM']) process.on(sig, () => { cleanup(); process.exit(130); });
const copy = join(top, 'spixi');
mkdirSync(copy);
{
  const list = spawnSync('git', ['ls-files', '-z', '--cached', '--others', '--exclude-standard'], { cwd: tree, maxBuffer: 1 << 28 });
  if (list.status !== 0) { console.error('git ls-files failed: ' + list.stderr); process.exit(2); }
  for (const rel of list.stdout.toString('utf8').split('\0').filter(Boolean)) {
    if (rel === 'node_modules' || rel.startsWith('node_modules/')) continue;
    const src = join(tree, rel);
    if (!existsSync(src)) continue;
    mkdirSync(dirname(join(copy, rel)), { recursive: true });
    copyFileSync(src, join(copy, rel));
  }
  symlinkSync(realpathSync(join(tree, 'node_modules')), join(copy, 'node_modules'));
  symlinkSync(realpathSync(join(tree, '..', 'Ixian-Core')), join(top, 'Ixian-Core'));
}
const run = (args) => spawnSync(process.execPath, args, { cwd: copy, encoding: 'utf8', maxBuffer: 1 << 28, env: { ...process.env, TZ: 'America/Los_Angeles' } });
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);

/* → { '<row id>': [failing keys, sorted] } of the red rows; throws when the run printed no RESULT line */
function runPins(pins) {
  const r = run(['scripts/run-pins.mjs', '--root', copy, ...pins]);
  const out = String(r.stdout || '');
  if (!/^RESULT pass=\d+ fail=\d+/m.test(out)) throw new Error('run-pins printed no RESULT line (exit ' + r.status + '): ' + (String(r.stderr) + out).slice(-600));
  const red = {};
  let rows = 0;
  for (const m of out.matchAll(/^ {2}([✓✗]) (.*)$/gmu)) {
    rows += 1;
    if (m[1] === '✓') continue;
    const id = (/^★ pushoff (\w+) /.exec(m[2]) || [])[1] || m[2].slice(0, 60);
    let keys = ['<no key list>'];
    try { keys = JSON.parse((/failing: (\[[^\]]*\])/.exec(m[2]) || [])[1]); } catch (e) { /* keeps the marker */ }
    red[id] = keys.slice().sort();
  }
  return { red, rows };
}
/* → the red test names of PushUnsubTests, sorted, and every other red line */
function runCsh() {
  const r = run(['scripts/run-csh.mjs']);
  const out = String(r.stdout || '') + String(r.stderr || '');
  const m = /CSH pass=(\d+) fail=(\d+)/.exec(out);
  if (!m) throw new Error('the harness did not run: ' + out.slice(-800));
  const lines = [...out.matchAll(/^ {2}✗ (.*)$/gmu)].map((x) => x[1]);
  const mine = lines.map((l) => (/^PushUnsubTests\.(\w+)/.exec(l) || [])[1]).filter(Boolean).sort();
  return { mine, others: lines.filter((l) => !/^PushUnsubTests\./.test(l)), pass: Number(m[1]), fail: Number(m[2]) };
}
const sortRed = (o) => Object.fromEntries(Object.keys(o).sort().map((k) => [k, o[k].slice().sort()]));

let controlOk = true;
{
  const notes = [];
  try {
    if (selected.some((b) => b.kind === 'pins')) { const c = runPins(A); notes.push(A.join(' + ') + ': ' + c.rows + ' rows, ' + Object.keys(c.red).length + ' red'); if (Object.keys(c.red).length || !c.rows) controlOk = false; }
    if (selected.some((b) => b.kind === 'csh')) { const c = runCsh(); notes.push('csh: pass=' + c.pass + ' fail=' + c.fail); if (c.fail) controlOk = false; }
  } catch (e) { controlOk = false; notes.push('ERROR ' + e.message); }
  console.log((controlOk ? 'CONTROL: ' : 'CONTROL FAILED: ') + notes.join(' · '));
}

let good = 0;
for (const b of selected) {
  const file = join(copy, b.file);
  const fresh = !!b.newFile;   // a NEW file: written for the run, removed afterwards
  if (fresh && existsSync(file)) { console.log('BREAK ' + b.id + ': ERROR the new file ' + b.file + ' exists already'); continue; }
  const text = fresh ? '' : readFileSync(file, 'utf8');
  let verdict, pass = false;
  try {
    if (fresh) writeFileSync(file, b.replace);
    else {
      const n = text.split(b.find).length - 1;
      if (n !== 1) throw new Error('`find` stands ' + n + ' times in ' + b.file + ' (must be exactly once)');
      writeFileSync(file, text.split(b.find).join(b.replace));
    }
    if (b.kind === 'csh') {
      const got = runCsh();
      pass = same(got.mine, b.red.slice().sort()) && got.others.length === 0;
      verdict = 'BREAK ' + b.id + ' (' + b.why + '): ' + (pass ? 'red for exactly its reason' : 'MISMATCH — planned ' + JSON.stringify(b.red.slice().sort())) + ' — red ' + JSON.stringify(got.mine) + (got.others.length ? ' · OTHER RED ' + JSON.stringify(got.others.slice(0, 5)) : '');
    } else {
      const got = sortRed(runPins(b.pins).red), plan = sortRed(b.red);
      pass = same(got, plan);
      verdict = 'BREAK ' + b.id + ' (' + b.why + '): ' + (pass ? 'red for exactly its reason' : 'MISMATCH — planned ' + JSON.stringify(plan)) + ' — red ' + JSON.stringify(got);
    }
  } catch (e) { verdict = 'BREAK ' + b.id + ': ERROR ' + e.message; }
  finally { if (fresh) rmSync(file, { force: true }); else writeFileSync(file, text); }
  if (pass) good += 1;
  console.log(verdict);
}
console.log('\nBREAKS: ' + good + '/' + selected.length + ' red for exactly their reason' + (controlOk ? '' : ' (the control FAILED)'));
process.exit(good === selected.length && controlOk ? 0 : 1);
