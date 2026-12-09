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
const STATUS = '                    int status = task.IsCompletedSuccessfully ? (int)task.Result.StatusCode : 0; SPIXI.PushUnsubStep step;';

const BREAKS = [
  /* ── a1 the Off order ── */
  { id: 'p1', kind: 'pins', pins: A, file: AND, why: 'the unsubscribe is called BEFORE consent is withdrawn',
    find: I20 + 'OneSignal.ConsentGiven = false;\n' + I20 + 'sendUnsubscribeIfOwed(false);', replace: I20 + 'sendUnsubscribeIfOwed(false);\n' + I20 + 'OneSignal.ConsentGiven = false;',
    red: { a1: ['callBeforeOptOut', 'consentFirst'] } },
  { id: 'p2', kind: 'pins', pins: A, file: AND, why: 'the unsubscribe is called after OptOut() (skipped when OptOut throws)',
    find: I20 + 'sendUnsubscribeIfOwed(false);\n' + I20 + 'OneSignal.User.PushSubscription.OptOut();', replace: I20 + 'OneSignal.User.PushSubscription.OptOut();\n' + I20 + 'sendUnsubscribeIfOwed(false);',
    red: { a1: ['callBeforeOptOut'] } },
  { id: 'p3', kind: 'pins', pins: A, file: AND, why: 'the Off branch does not call the unsubscribe',
    find: I20 + 'sendUnsubscribeIfOwed(false);\n' + I20 + 'OneSignal.User.PushSubscription.OptOut();', replace: I20 + 'OneSignal.User.PushSubscription.OptOut();',
    red: { a1: ['callBeforeOptOut'], a8: ['callers'] } },
  { id: 'p4', kind: 'pins', pins: A, file: AND, why: 'the Off log line stands before OptOut()',
    find: I20 + 'OneSignal.User.PushSubscription.OptOut();\n' + I20 + OFF_LOG, replace: I20 + OFF_LOG + '\n' + I20 + 'OneSignal.User.PushSubscription.OptOut();',
    red: { a1: ['logLast', 'optOutBeforeLog'] } },
  { id: 'p5', kind: 'pins', pins: A, file: AND, why: 'the Off branch GIVES consent',
    find: I20 + 'OneSignal.ConsentGiven = false;', replace: I20 + 'OneSignal.ConsentGiven = true;',
    red: { a1: ['consentFirst', 'noConsentGiven'], a2: ['falseOnlyOff', 'trueOnlyOn'] } },
  /* ── a2 the consent writes ── */
  { id: 'c1', kind: 'pins', pins: A, file: AND, why: 'a fourth consent write, through the Java binding, in registerEarly',
    find: 'OneSignal.ConsentRequired = true;', replace: 'OneSignal.ConsentRequired = true;\n' + I16 + 'OneSignalNative.ConsentGiven = true;',
    red: { a2: ['noNativeConsent', 'threeWrites'] } },
  { id: 'c2', kind: 'pins', pins: A, file: AND, why: 'initialize() gives consent whatever the preference says',
    find: 'OneSignal.ConsentGiven = SPIXI.Meta.SNotificationPrefs.pushProviderEnabled;', replace: 'OneSignal.ConsentGiven = true;',
    red: { a2: ['prefInInit', 'trueOnlyOn'], a8: ['initCall'] } },
  /* ── a3 the marker writes ── */
  { id: 'm1', kind: 'pins', pins: A, file: AND, why: 'the marker is set true on every answer (the write out of the Done test)',
    find: 'if (step == SPIXI.PushUnsubStep.Done) SPIXI.Meta.SNotificationPrefs.pushUnsubDone = true;', replace: 'SPIXI.Meta.SNotificationPrefs.pushUnsubDone = true;',
    red: { a3: ['trueInLock', 'underAtAnswer'] } },
  { id: 'm2', kind: 'pins', pins: A, file: AND, why: 'the marker is set true at the send, before any answer',
    find: AFTER_SEND, replace: AFTER_SEND + ' SPIXI.Meta.SNotificationPrefs.pushUnsubDone = true;',
    red: { a3: ['trueOnce', 'twoWrites'] } },
  { id: 'm3', kind: 'pins', pins: A, file: AND, why: 'a use of the switch does not clear the marker (the marker-false write removed from the top)',
    find: 'lock (unsubSync) { switchUses++; SPIXI.Meta.SNotificationPrefs.pushUnsubDone = false; }', replace: 'lock (unsubSync) { switchUses++; }',
    red: { a3: ['falseAtTop', 'twoWrites'] } },
  { id: 'm4', kind: 'pins', pins: A, file: AND, why: 'the step is not the rule\'s answer (a 200 is taken as proof before the rule reads it)',
    find: 'step = SPIXI.PushUnsubRules.atAnswer(status, ', replace: 'step = status == 200 ? SPIXI.PushUnsubStep.Done : SPIXI.PushUnsubRules.atAnswer(status, ',
    red: { a3: ['underAtAnswer'] } },
  { id: 'm5', kind: 'pins', pins: A, file: AND, why: 'a use of the switch is not counted (the count-up removed)',
    find: 'lock (unsubSync) { switchUses++; SPIXI.Meta.SNotificationPrefs.pushUnsubDone = false; }', replace: 'lock (unsubSync) { SPIXI.Meta.SNotificationPrefs.pushUnsubDone = false; }',
    red: { a3: ['epoch', 'falseAtTop'] } },
  { id: 'm6', kind: 'pins', pins: A, file: AND, why: 'the true write stands after the answer lock (a use can slip between the test and the write)',
    find: I24 + 'if (step == SPIXI.PushUnsubStep.Done) SPIXI.Meta.SNotificationPrefs.pushUnsubDone = true;\n' + I20 + '}\n',
    replace: I20 + '}\n' + I20 + 'if (step == SPIXI.PushUnsubStep.Done) SPIXI.Meta.SNotificationPrefs.pushUnsubDone = true;\n',
    red: { a3: ['trueInLock', 'underAtAnswer'] } },
  { id: 'm7', kind: 'pins', pins: A, file: AND, why: 'the count of the send is read through Interlocked, outside the lock discipline',
    find: 'uses = switchUses;', replace: 'uses = System.Threading.Interlocked.Read(ref switchUses);',
    red: { a3: ['epoch'], a8: ['ruleRead'] } },
  { id: 'm8', kind: 'pins', pins: A, file: AND, why: 'the answer never reads as stale (the moved test dropped)',
    find: 'switchUses != uses', replace: 'false',
    red: { a3: ['epoch', 'underAtAnswer'] } },
  /* ── a4 the On order ── */
  { id: 'o1', kind: 'pins', pins: A, file: AND, why: 'OptIn only in the else of the isInitialized test (the old shape)',
    find: I24 + 'initialize();\n' + I20 + '}\n' + I20 + 'OneSignal.User.PushSubscription.OptIn();',
    replace: I24 + 'initialize();\n' + I20 + '}\n' + I20 + 'else\n' + I20 + '{\n' + I24 + 'OneSignal.User.PushSubscription.OptIn();\n' + I20 + '}',
    red: { a4: ['optInOutsideTest'] } },
  { id: 'o2', kind: 'pins', pins: A, file: AND, why: 'OptIn inside the isInitialized test',
    find: I24 + 'initialize();\n' + I20 + '}\n' + I20 + 'OneSignal.User.PushSubscription.OptIn();',
    replace: I24 + 'initialize();\n' + I24 + 'OneSignal.User.PushSubscription.OptIn();\n' + I20 + '}',
    red: { a4: ['initWhenNot', 'optInOutsideTest'] } },
  { id: 'o3', kind: 'pins', pins: A, file: AND, why: 'a second marker write, in the On branch, before consent',
    find: I20 + 'OneSignal.ConsentGiven = true;', replace: I20 + 'SPIXI.Meta.SNotificationPrefs.pushUnsubDone = false;\n' + I20 + 'OneSignal.ConsentGiven = true;',
    red: { a3: ['falseAtTop', 'twoWrites'], a4: ['consentFirst'] } },
  { id: 'o4', kind: 'pins', pins: A, file: AND, why: 'initialize() runs before consent is given',
    find: I20 + 'OneSignal.ConsentGiven = true;\n' + I20 + 'if (!isInitialized)\n' + I20 + '{\n' + I24 + 'initialize();\n' + I20 + '}\n',
    replace: I20 + 'if (!isInitialized)\n' + I20 + '{\n' + I24 + 'initialize();\n' + I20 + '}\n' + I20 + 'OneSignal.ConsentGiven = true;\n',
    red: { a4: ['consentBeforeInit', 'consentFirst'] } },
  { id: 'o5', kind: 'pins', pins: A, file: AND, why: 'the On branch does not opt in',
    find: I20 + 'OneSignal.User.PushSubscription.OptIn();\n', replace: '',
    red: { a4: ['optInAfter', 'optInOnce'] } },
  /* ── a5 one door ── */
  { id: 'd1', kind: 'pins', pins: A, file: AND, why: 'the host name in the push file',
    find: 'private static readonly object unsubSync = new object();', replace: 'private static readonly object unsubSync = new object(); private const string unsubHost = "api.onesignal.com";',
    red: { a5: ['hostOnlyRules'] } },
  { id: 'd2', kind: 'pins', pins: A, file: RULES, why: 'the host name twice in the rules',
    find: 'public const long GapMs = 60000;', replace: 'public const long GapMs = 60000; private const string Host = "api.onesignal.com";',
    red: { a5: ['hostOnce'] } },
  { id: 'd3', kind: 'pins', pins: A, file: AND, why: 'the push file builds the URL itself',
    find: 'SPIXI.PushUnsubRules.url(SPIXI.Meta.Config.oneSignalAppId, id)', replace: '"https://api.onesignal.com/apps/" + SPIXI.Meta.Config.oneSignalAppId + "/subscriptions/" + id',
    red: { a5: ['fromRules', 'hostOnlyRules'] } },
  { id: 'd4', kind: 'pins', pins: A, file: AND, why: 'POST instead of PATCH',
    find: 'System.Net.Http.HttpMethod.Patch', replace: 'System.Net.Http.HttpMethod.Post',
    red: { a5: ['fromRules', 'patchOnce'] } },
  { id: 'd5', kind: 'pins', pins: A, file: AND, why: 'a second send of the same request',
    find: 'http.SendAsync(request).ContinueWith(task =>', replace: 'http.SendAsync(request); http.SendAsync(request).ContinueWith(task =>',
    red: { a5: ['oneSend'] } },
  { id: 'd6', kind: 'pins', pins: A, file: AND, why: 'the fixed User-Agent removed (the platform default with the device model and OS build is sent)',
    find: I16 + 'request.Headers.TryAddWithoutValidation("User-Agent", "Spixi");\n', replace: '',
    red: { a5: ['fixedAgent'] } },
  { id: 'd7', kind: 'pins', pins: A, file: AND, why: 'the User-Agent value is a variable (the token), not the fixed text',
    find: 'TryAddWithoutValidation("User-Agent", "Spixi")', replace: 'TryAddWithoutValidation("User-Agent", token)',
    red: { a5: ['fixedAgent'] } },
  /* ── a6 the new log lines ── */
  { id: 'l1', kind: 'pins', pins: A, file: AND, why: 'the answer line carries the subscription id',
    find: 'Logging.info("[NOTIFDIAG] push unsubscribe answer=" + status);', replace: 'Logging.info("[NOTIFDIAG] push unsubscribe answer=" + status + " id=" + id);',
    red: { a6: ['answerFenced', 'answerShape', 'noSecretArgs'] } },
  { id: 'l2', kind: 'pins', pins: A, file: AND, why: 'the catch logs the exception object',
    find: '"push unsubscribe failed: " + e.GetType().Name', replace: '"push unsubscribe failed: " + e',
    red: { a6: ['failedShape', 'noSecretArgs'] } },
  { id: 'l3', kind: 'pins', pins: A, file: AND, why: 'a third log line in the method',
    find: AFTER_SEND, replace: AFTER_SEND + ' Logging.info("[NOTIFDIAG] push unsubscribe sent");',
    red: { a6: ['logCount'] } },
  { id: 'l4', kind: 'pins', pins: A, file: AND, why: 'no answer is logged as -1 instead of 0',
    find: '(int)task.Result.StatusCode : 0;', replace: '(int)task.Result.StatusCode : -1;',
    red: { a6: ['statusInt'] } },
  /* ── a7 the marker key ── */
  { id: 'k1', kind: 'pins', pins: A, file: NP, why: 'the marker defaults to TRUE (an Off phone with no marker is never repaired)',
    find: 'getBool(KEY_PUSH_UNSUB_DONE, false)', replace: 'getBool(KEY_PUSH_UNSUB_DONE, true)',
    red: { a7: ['defaultFalse'] } },
  { id: 'k2', kind: 'pins', pins: A, file: NP, why: 'the key string changed',
    find: '"notif_push_unsub_done"', replace: '"notif_push_unsub"',
    red: { a7: ['keyConst', 'keyOnce'] } },
  { id: 'k3', kind: 'pins', pins: A, file: AND, why: 'the key string in a second file',
    find: 'private static readonly object unsubSync = new object();', replace: 'private static readonly object unsubSync = new object(); private const string unsubKey = "notif_push_unsub_done";',
    red: { a7: ['keyOnce'] } },
  { id: 'k4', kind: 'pins', pins: A, file: NP, why: 'the provider switch defaults to Off',
    find: 'getBool(KEY_PUSH_PROVIDER, true)', replace: 'getBool(KEY_PUSH_PROVIDER, false)',
    red: { a7: ['providerKept'] } },
  /* ── a8 the method ── */
  { id: 'n1', kind: 'pins', pins: A, file: AND, why: 'the method opts out',
    find: AFTER_SEND, replace: AFTER_SEND + ' OneSignal.User.PushSubscription.OptOut();',
    red: { a8: ['noOptOut'] } },
  { id: 'n2', kind: 'pins', pins: A, file: AND, why: 'the method opts in',
    find: AFTER_SEND, replace: AFTER_SEND + ' OneSignal.User.PushSubscription.OptIn();',
    red: { a4: ['optInOnce'], a8: ['noOptIn'] } },
  { id: 'n3', kind: 'pins', pins: A, file: AND, why: 'the method gives consent for the send window (through the Java binding)',
    find: AFTER_SEND, replace: AFTER_SEND + ' OneSignalNative.ConsentGiven = true;',
    red: { a2: ['noNativeConsent', 'threeWrites'], a8: ['noConsent'] } },
  { id: 'n4', kind: 'pins', pins: A, file: AND, why: 'initialize() does not call the unsubscribe (an Off phone is never repaired at its start)',
    find: '\n' + I16 + 'sendUnsubscribeIfOwed(false);   // owed until', replace: '\n' + I16 + '// owed until',
    red: { a8: ['callers', 'initCall'] } },
  { id: 'n5', kind: 'pins', pins: A, file: AND, why: 'the connectivity handler is added at every owed call (not once per process)',
    find: 'if (!enabled && !done && !unsubHooked)', replace: 'if (!enabled && !done)',
    red: { a8: ['hookOnce'] } },
  { id: 'n6', kind: 'pins', pins: A, file: AND, why: 'the continuation does not free busy (one answer and no try ever again)',
    find: I24 + 'unsubBusy = false;\n', replace: '',
    red: { a8: ['contFrees'] } },
  { id: 'n7', kind: 'pins', pins: A, file: AND, why: 'the catch frees busy even when another call set it',
    find: 'if (mine) lock (unsubSync) unsubBusy = false;', replace: 'lock (unsubSync) unsubBusy = false;',
    red: { a8: ['catchFrees'] } },
  { id: 'n8', kind: 'pins', pins: A, file: AND, why: 'the client timeout is 100 s',
    find: 'Timeout = TimeSpan.FromSeconds(15)', replace: 'Timeout = TimeSpan.FromSeconds(100)',
    red: { a8: ['timeout15'] } },
  { id: 'n9', kind: 'pins', pins: A, file: AND, why: 'the rule is asked with busy = false (two calls in flight)',
    find: 'atTrigger(enabled, done, ready, online, unsubBusy, auto,', replace: 'atTrigger(enabled, done, ready, online, false, auto,',
    red: { a8: ['ruleRead'] } },
  { id: 'n10', kind: 'pins', pins: A, file: AND, why: 'the connectivity handler passes auto = false (never held)',
    find: '+= (o, a) => sendUnsubscribeIfOwed(true);', replace: '+= (o, a) => sendUnsubscribeIfOwed(false);',
    red: { a8: ['callers', 'hookOnce'] } },
  { id: 'n11', kind: 'pins', pins: A, file: AND, why: 'the hook only when this call does not send (a sent try with no answer leaves nothing to try again)',
    find: 'if (!enabled && !done && !unsubHooked)', replace: 'if (go != SPIXI.PushUnsubStep.Send && !enabled && !done && !unsubHooked)',
    red: { a8: ['hookOnce'] } },
  { id: 'h1', kind: 'pins', pins: A, file: AND, why: 'the client follows redirects (a 307 / 308 re-sends the body with the token elsewhere)',
    find: 'AllowAutoRedirect = false', replace: 'AllowAutoRedirect = true', red: { a5: ['handler'] } },
  { id: 'h2', kind: 'pins', pins: A, file: AND, why: 'the client keeps cookies (a Set-Cookie rides a later try)',
    find: 'UseCookies = false', replace: 'UseCookies = true', red: { a5: ['handler'] } },
  { id: 'h3', kind: 'pins', pins: A, file: AND, why: 'the client on the default handler',
    find: 'new System.Net.Http.HttpClient(new System.Net.Http.HttpClientHandler { AllowAutoRedirect = false, UseCookies = false })', replace: 'new System.Net.Http.HttpClient()',
    red: { a5: ['handler'] } },
  { id: 'e1', kind: 'pins', pins: A, file: AND, why: 'a held automatic trigger is dropped (no deferred call)',
    find: DEFER + '\n', replace: '',
    red: { a8: ['callers', 'deferred'] } },
  { id: 'e2', kind: 'pins', pins: A, file: AND, why: 'the deferred call waits 1 s, not one gap',
    find: 'Task.Delay((int)SPIXI.PushUnsubRules.GapMs)', replace: 'Task.Delay(1000)', red: { a8: ['deferred'] } },
  { id: 'e3', kind: 'pins', pins: A, file: AND, why: 'a deferred call for every unsent call (not only a held trigger)',
    find: 'if (go == SPIXI.PushUnsubStep.Later && !unsubDeferred)', replace: 'if (go != SPIXI.PushUnsubStep.Send && !unsubDeferred)', red: { a8: ['deferred'] } },
  { id: 'e4', kind: 'pins', pins: A, file: AND, why: 'the deferred call never clears its pending flag (one deferral per process)',
    find: '{ lock (unsubSync) unsubDeferred = false; sendUnsubscribeIfOwed(true); }', replace: '{ sendUnsubscribeIfOwed(true); }', red: { a8: ['deferred'] } },
  { id: 'e5', kind: 'pins', pins: A, file: AND, why: 'the deferred call passes auto = false',
    find: 'unsubDeferred = false; sendUnsubscribeIfOwed(true);', replace: 'unsubDeferred = false; sendUnsubscribeIfOwed(false);', red: { a8: ['callers', 'deferred'] } },
  { id: 'e6', kind: 'pins', pins: A, file: AND, why: 'no pending check: every held trigger starts its own timer',
    find: 'Later && !unsubDeferred)', replace: 'Later)', red: { a8: ['deferred'] } },
  { id: 'f1', kind: 'pins', pins: A, file: AND, why: 'the request is disposed before the answer lock',
    find: STATUS + '\n', replace: STATUS + '\n' + I20 + 'request.Dispose();\n', red: { a8: ['contOrder'] } },
  { id: 'f2', kind: 'pins', pins: A, file: AND, why: 'the exception is read before the answer lock',
    find: STATUS + '\n', replace: STATUS + '\n' + I20 + '_ = task.Exception;\n', red: { a8: ['contOrder'] } },
  { id: 'z1', kind: 'pins', pins: A, file: AND, why: 'the answer line moved out of its dev fence (a store build writes it)',
    find: '#if SPIXI_DEV_COEXIST\n' + I20 + ANSWER_LINE + '\n#endif\n', replace: I20 + ANSWER_LINE + '\n',
    red: { a6: ['answerFenced', 'fences'] } },
  { id: 'z2', kind: 'pins', pins: A, file: AND, why: 'the owed line moved out of its dev fence',
    find: '#if SPIXI_DEV_COEXIST\n' + I20 + OWED_LINE + '\n#endif\n', replace: I20 + OWED_LINE + '\n',
    red: { a6: ['fences', 'owedShape'] } },
  { id: 'z3', kind: 'pins', pins: A, file: AND, why: 'the answer line fenced by DEBUG, not SPIXI_DEV_COEXIST',
    find: '#if SPIXI_DEV_COEXIST\n' + I20 + ANSWER_LINE, replace: '#if DEBUG\n' + I20 + ANSWER_LINE,
    red: { a6: ['answerFenced', 'fences'] } },
  { id: 'z4', kind: 'pins', pins: A, file: AND, why: 'the error line of the catch given the [NOTIFDIAG] tag (an unfenced probe)',
    find: '"push unsubscribe failed: "', replace: '"[NOTIFDIAG] push unsubscribe failed: "',
    red: { a6: ['failedShape', 'failedUntagged'] } },
  { id: 'z5', kind: 'pins', pins: A, file: AND, why: 'a kept line\'s words changed after the dash (an edited probe line)',
    find: 'consent given, subscription opted in', replace: 'consent given, opt-in queued',
    red: { a10: ['onWord'] } },
  { id: 'z6', kind: 'pins', pins: A, file: AND, why: 'the initialize() line\'s words changed after the dash',
    find: 'consent withheld, SDK transmits nothing', replace: 'consent withheld',
    red: { a10: ['userWord'] } },
  { id: 'g1', kind: 'pins', pins: A, file: AND, why: 'the owed line is written for automatic triggers too (a flood at connectivity changes)',
    find: '!auto && !enabled && !done) Logging.info', replace: '!enabled && !done) Logging.info', red: { a6: ['owedShape'] } },
  { id: 'g2', kind: 'pins', pins: A, file: AND, why: 'the owed line removed',
    find: I20 + 'if (go != SPIXI.PushUnsubStep.Send && !auto && !enabled && !done) Logging.info("[NOTIFDIAG] push unsubscribe owed, not sent");\n', replace: '',
    red: { a6: ['logCount', 'owedShape'] } },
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
    red: { a1: ['logLast', 'optOutBeforeLog'], a10: ['offWord'] } },
  { id: 'w2', kind: 'pins', pins: A, file: AND, why: 'the On line loses its counted words',
    find: 'push provider ON (P2)', replace: 'push provider ON(P2)',
    red: { a10: ['onWord'] } },
  { id: 'w3', kind: 'pins', pins: A, file: AND, why: 'the initialize() line loses its counted words',
    find: 'push provider OFF by user choice (P2)', replace: 'push provider OFF by the user (P2)',
    red: { a8: ['initCall'], a10: ['userWord'] } },
  { id: 'w4', kind: 'pins', pins: A, file: AND, why: 'the catch text of the apply renamed',
    find: '"applyPushProviderPreference({0}) failed: {1}"', replace: '"applyPushProviderPreference failed ({0}): {1}"',
    red: { a10: ['failWord'] } },

  /* ── the rules, executed (csh PushUnsubTests; each mutates PushUnsubRules.cs) ── */
  /* atTrigger, one row each */
  { id: 't1', kind: 'csh', file: RULES, why: 'atTrigger ignores enabled', find: '!enabled && !done && ready', replace: '!done && ready', red: ['trigger_enabled_on_is_none', 'trigger_held_and_another_failing_is_none'] },
  { id: 't2', kind: 'csh', file: RULES, why: 'atTrigger ignores done', find: '!enabled && !done && ready', replace: '!enabled && ready', red: ['trigger_done_is_none', 'trigger_held_and_another_failing_is_none'] },
  { id: 't3', kind: 'csh', file: RULES, why: 'atTrigger ignores ready', find: '&& ready && online', replace: '&& online', red: ['trigger_not_ready_is_none', 'trigger_held_and_another_failing_is_none'] },
  { id: 't4', kind: 'csh', file: RULES, why: 'atTrigger ignores online', find: '&& online && !busy', replace: '&& !busy', red: ['trigger_offline_is_none', 'trigger_held_and_another_failing_is_none'] },
  { id: 't5', kind: 'csh', file: RULES, why: 'atTrigger ignores busy', find: '&& !busy && isUuid(id)', replace: '&& isUuid(id)', red: ['trigger_busy_is_none', 'trigger_held_and_another_failing_is_none'] },
  { id: 't6', kind: 'csh', file: RULES, why: 'an automatic trigger within the gap is sent (never held)', find: 'PushUnsubStep.Later : PushUnsubStep.Send', replace: 'PushUnsubStep.Send : PushUnsubStep.Send',
    red: ['trigger_auto_within_the_gap_is_later'] },
  { id: 'L1', kind: 'csh', file: RULES, why: 'an automatic trigger within the gap is dropped (None, not Later)', find: 'PushUnsubStep.Later : PushUnsubStep.Send', replace: 'PushUnsubStep.None : PushUnsubStep.Send',
    red: ['trigger_auto_within_the_gap_is_later'] },
  { id: 'L2', kind: 'csh', file: RULES, why: 'the gap is tested first: Later wins over another failing condition',
    find: '!enabled && !done && ready && online && !busy && isUuid(id) && isToken(token) ? (auto && sinceLastMs < GapMs ? PushUnsubStep.Later : PushUnsubStep.Send) : PushUnsubStep.None',
    replace: 'auto && sinceLastMs < GapMs ? PushUnsubStep.Later : !enabled && !done && ready && online && !busy && isUuid(id) && isToken(token) ? PushUnsubStep.Send : PushUnsubStep.None',
    red: ['trigger_held_and_another_failing_is_none'] },
  { id: 't7', kind: 'csh', file: RULES, why: 'the switch and the start are held too (the gap ignores auto)', find: '(auto && sinceLastMs < GapMs ?', replace: '(sinceLastMs < GapMs ?',
    /* the base state of the trigger tests has sinceLastMs 0 and auto false: Later now */
    red: ['trigger_sends_when_every_input_allows', 'trigger_switch_and_start_are_never_held'] },
  { id: 't8', kind: 'csh', file: RULES, why: 'the gap edge `<=` (an automatic trigger exactly one gap later is held)', find: 'sinceLastMs < GapMs ?', replace: 'sinceLastMs <= GapMs ?',
    red: ['trigger_gap_at_its_edges'] },
  { id: 't9', kind: 'csh', file: RULES, why: 'the gap is 6 s', find: 'public const long GapMs = 60000;', replace: 'public const long GapMs = 6000;', red: ['trigger_gap_at_its_edges'] },
  { id: 't10', kind: 'csh', file: RULES, why: 'atTrigger takes any id (also "": no server id yet)', find: '&& isUuid(id) && isToken(token)', replace: '&& isToken(token)',
    red: ['trigger_needs_a_server_id', 'trigger_held_and_another_failing_is_none'] },
  { id: 't11', kind: 'csh', file: RULES, why: 'atTrigger takes any token', find: ' && isToken(token) ? (auto', replace: ' ? (auto',
    red: ['trigger_needs_a_checked_token', 'trigger_held_and_another_failing_is_none'] },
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
  /* url: the text and each refusal class */
  { id: 'v1', kind: 'csh', file: RULES, why: 'the url path changed', find: '"/subscriptions/"', replace: '"/subscription/"', red: ['url_exact_text'] },
  { id: 'v2', kind: 'csh', file: RULES, why: 'the app id is not checked', find: 'isUuid(appId) && isUuid(id) ?', replace: 'isUuid(id) ?', red: ['url_refuses_a_bad_app_id'] },
  { id: 'v3', kind: 'csh', file: RULES, why: 'a slash passes the id check', find: 'System.Uri.IsHexDigit(s[i])', replace: "(System.Uri.IsHexDigit(s[i]) || s[i] == '/')", red: ['url_refuses_a_slash'] },
  { id: 'v4', kind: 'csh', file: RULES, why: 'a dot passes the id check', find: 'System.Uri.IsHexDigit(s[i])', replace: "(System.Uri.IsHexDigit(s[i]) || s[i] == '.')", red: ['url_refuses_a_dot_dot'] },
  { id: 'v5', kind: 'csh', file: RULES, why: 'a query mark passes the id check', find: 'System.Uri.IsHexDigit(s[i])', replace: "(System.Uri.IsHexDigit(s[i]) || s[i] == '?')", red: ['url_refuses_a_query_mark'] },
  { id: 'v6', kind: 'csh', file: RULES, why: 'a longer id passes (only the first 36 characters are read)', find: 's.Length == 36', replace: 's.Length >= 36', red: ['url_refuses_35_and_37_characters'] },
  { id: 'v7', kind: 'csh', file: RULES, why: 'any letter passes the hex check', find: 'System.Uri.IsHexDigit(s[i])', replace: 'char.IsLetterOrDigit(s[i])', red: ['url_refuses_a_non_hex_letter'] },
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
  const text = readFileSync(file, 'utf8');
  let verdict, pass = false;
  try {
    const n = text.split(b.find).length - 1;
    if (n !== 1) throw new Error('`find` stands ' + n + ' times in ' + b.file + ' (must be exactly once)');
    writeFileSync(file, text.split(b.find).join(b.replace));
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
  finally { writeFileSync(file, text); }
  if (pass) good += 1;
  console.log(verdict);
}
console.log('\nBREAKS: ' + good + '/' + selected.length + ' red for exactly their reason' + (controlOk ? '' : ' (the control FAILED)'));
process.exit(good === selected.length && controlOk ? 0 : 1);
