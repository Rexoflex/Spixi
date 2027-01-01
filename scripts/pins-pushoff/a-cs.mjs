/* ==== pushoff a-cs — the push opt-out reaches OneSignal (Android): a TRIPWIRE over what the C# harness cannot reach.
 * The RULES run in the C# harness (scripts/csh/PushUnsubTests.cs). This module holds the Android caller
 * (Spixi/Platforms/Android/SPushService.cs, compiled by the real Android build only) and the marker (Spixi/Meta/SNotificationPrefs.cs)
 * by two means: a11 holds four whole texts by hash and counts named tokens (some over every .cs file of Spixi/, the others in the
 * Android push file only, as each key says below) — the claim "held" rests on a11 — and a1 … a10 are named checks that say WHICH
 * rule a change broke.
 * Text form: `stripCode` (comments out, string literals and preprocessor lines kept), and for a hash the whitespace runs collapsed
 * to one space and trimmed (the normal form of b-avatar.mjs), SHA-256 hex. The collapse also acts INSIDE a string literal, so a
 * change of white space in a literal of a held text (in practice log text) does not change its hash; a10 holds the counted log
 * statements exactly. A block is found by brace matching from the `{` that follows its anchor; when anything but white space stands
 * between the anchor and that `{` (an expression body `=> …`), the extract is empty and its keys fail.
 *   a11 held texts, each less its one step to the worker (`if (push.toWorker(…)) return;`, held by pins-pushfreeze/a-cs) — (heldApply) the body of `public static void applyPushProviderPreference()`; (heldUnsub) the text from
 *                    `private static readonly object unsubSync` to the end of the body of `private static void
 *                    sendUnsubscribeIfOwed(bool auto)` (the fields of the unsubscribe and the whole method); (heldInit) the body of
 *                    `public static void initialize()`; (heldRegister) the body of `public static void registerEarly()`. The anchors,
 *                    each required exactly once: in the Android push file the four signatures above, `private static readonly object
 *                    unsubSync` and `if (enabled)`; in SNotificationPrefs.cs `public static bool pushUnsubDone` and `public static bool
 *                    pushProviderEnabled`; in sendUnsubscribeIfOwed `ContinueWith(task =>`. An anchor missing or doubled turns EVERY
 *                    row of this module red (its one key `anchors`), and an empty extract is never a pass.
 *                    Counts over every file under Spixi/ whose name ends in `.cs` (any case; comment-stripped; a folder named
 *                    `bin`, `obj` or `node_modules` at any depth is skipped), each an EXACT map of file → count (files with 0 left
 *                    out; P = Spixi/Platforms/<platform>/SPushService.cs):
 *                    consentCount /Consent(Given|Required)/ {P Android: 6}; unsubCount `pushUnsubDone` {SNotificationPrefs.cs: 1,
 *                    P Android: 3}; keyCount `KEY_PUSH_UNSUB_DONE` {SNotificationPrefs.cs: 3}; sendCount `sendUnsubscribeIfOwed`
 *                    {P Android: 7}; hostCount /onesignal\s*\.\s*com|"onesignal\.|onesignal\."/i {PushUnsubRules.cs: 1}; lowerHost
 *                    the case-sensitive lower-case text `onesignal` {PushUnsubRules.cs: 1} (the API class is `OneSignal`, the config
 *                    field `oneSignalAppId`); urlCount /PushUnsubRules\s*\.\s*url\b/ {P Android: 1}; bodyCount
 *                    /PushUnsubRules\s*\.\s*body\b/ {P Android: 1}; optInCount /\bOptIn\b/ {P Android: 1, P iOS: 1}; optOutCount
 *                    /\bOptOut\b/ {P Android: 2, P iOS: 1}; applyCount /\bapplyPushProviderPreference\b/ {SettingsPage.xaml.cs: 1,
 *                    P Android: 4, P MacCatalyst: 1, P Windows: 1, P iOS: 3 (re-based by fixb7: the start rule, and by pushfreeze: the step to the worker)}; pushSubCount the word /\bPushSubscription\b/
 *                    {P Android: 6, P iOS: 4}; providerWrites /\bpushProviderEnabled\s*=(?!=)/ {SettingsPage.xaml.cs: 1}.
 *                    In P Android only: httpClientCount /\bHttpClient\s*\(/ 1 and /\bHttpClient\b/ 3; syncSend no /\bSend\s*\(/;
 *                    httpMethodCount `HttpMethod` 1; asyncCalls the /\b\w+Async\b/ tokens are exactly CheckStatusAsync,
 *                    InvokeOnMainThreadAsync, RequestAsync (the question for the permission), SendAsync; unsubFields the word counts unsubBusy 5,
 *                    unsubLastMs 3, unsubDeferred 4, unsubHooked 3, unsubHttp 2, unsubSync 6; flagWords the word counts oneSignalReady
 *                    6, isInitialized 4, isInitializing 4; flagDecls each of `private static bool isInitializing = false;`, `private
 *                    static bool isInitialized = false;`, `private static bool oneSignalReady = false;` once; noLogcat heldUnsub's text has no
 *                    `Console.`, `Android.Util.Log`, `Debug.Write` or `Trace.`.
 *   a1 off order   — in the Off branch (the `else` block after `if (enabled)` in applyPushProviderPreference): it exists and the
 *                    branch begins with `OneSignal.ConsentGiven = false;`, then `sendUnsubscribeIfOwed(false);`, then
 *                    `OneSignal.User.PushSubscription.OptOut();`, then the Off log statement as the last statement; the branch names
 *                    ConsentGiven once and gives no consent.
 *   a2 consent     — the five `ConsentGiven = …;` writes of the file: `= true;` in the On branch and in signOff(); `= false;` in the Off
 *                    branch and in signOff(); the preference line once, in initialize(); no `OneSignalNative.ConsentGiven`.
 *   a3 marker      — the writes spelled `pushUnsubDone = <v>;` over Spixi/: two, both in SPushService.cs; `= true` once, in the
 *                    lock block of the HTTP continuation under `if (step == …Done)` after `step = …atAnswer(…, switchUses != uses);`;
 *                    `= false` once, in `lock (unsubSync) { switchUses++; … = false; }` right after the preference read at the top
 *                    of applyPushProviderPreference; `switchUses` four times, `uses = switchUses;` in the decision lock, no
 *                    `Interlocked` in the file.
 *   a4 on order    — the On branch begins with `ConsentGiven = true;`, then `if (!isInitialized) { initialize(); }`, then
 *                    `pushSignedOff = true; signOn();` outside that test (no `else`, one `isInitialized` in the branch); OptIn in signOn():
 *                    that statement once and /\bOptIn\s*\(/ once in the file.
 *   a5 one door    — `api.onesignal.com` in one file, PushUnsubRules.cs, once; `HttpMethod.Patch` in one file, SPushService.cs, once; the request
 *                    statement built from `PushUnsubRules.url(SPIXI.Meta.Config.oneSignalAppId, id)` and `PushUnsubRules.body(token)`;
 *                    /\bSendAsync\s*\(/ once in the file; in the method one `.Headers` use,
 *                    `request.Headers.TryAddWithoutValidation("User-Agent", "Spixi");`, before the send, and no `DefaultRequestHeaders`;
 *                    `HttpClientHandler` once in the file, the method building it `{ AllowAutoRedirect = false, UseCookies = false }`.
 *   a6 new logs    — the method has three `Logging` uses: `Logging.info("[NOTIFDIAG] push unsubscribe answer=" + status);` and the
 *                    owed statement `if (go != …Send && !auto && !enabled && !done) Logging.info("[NOTIFDIAG] push unsubscribe owed,
 *                    not sent");`, each alone between `#if SPIXI_DEV_COEXIST` and `#endif` (size rule R5), and in the catch
 *                    `Logging.error("push unsubscribe failed: " + e.GetType().Name);` with no `[` and no `#`; two fences, no `#else`;
 *                    each log argument is one literal followed only by `+ status` or `+ e.GetType().Name`.
 *   a7 the key     — `KEY_PUSH_UNSUB_DONE = "notif_push_unsub_done"` (the string in one file), the property reads getBool(…, false)
 *                    and writes setBool(…, value); the pushProviderEnabled property is the base text.
 *   a8 the method  — the declaration once; no ConsentGiven, OptIn or OptOut in the method; the calls spelled
 *                    `sendUnsubscribeIfOwed(true|false)`: five, two with true; the initialize() call right after the consent line
 *                    and its log; the connectivity hook under `!enabled && !done && !unsubHooked`; /\bDelay\s*\(/ once in the method, three times in the file
 *                    and `unsubDeferred = true` once, in the decision lock the statement word for word: under `go == Later &&
 *                    !unsubDeferred` a `Task.Delay((int)SPIXI.PushUnsubRules.GapMs)` whose continuation clears the flag under the lock
 *                    and calls with true; no Dispose and no `.Exception` read before the continuation's lock; busy freed
 *                    in the continuation lock and in the catch (`if (mine)`); the 15 s client; the rule read as written.
 *   a9 untouched   — Spixi/Platforms/iOS/SPushService.cs, Spixi/Pages/Settings/SettingsPage.xaml.cs and Spixi/Meta/Node.cs are
 *                    byte-equal to the base 279e4c0b, the iOS file and SettingsPage.xaml.cs as re-based by fixb7 (SHA-256 of the text as the harness reads it: UTF-8, CRLF → LF, BOM kept).
 *   a10 kept lines — the three log statements the walk's proof script counts are the BASE statements whole, each once, in the Off
 *                    branch, the On branch and initialize(); `applyPushProviderPreference({0}) failed` once, in that catch.
 * LIMITS: this pin is a tripwire against MISTAKES, not against an author who hides code (the same stand as the size rule). The four
 *   held texts and the a9 values are re-based by READING the diff, never by copying the new hash. A hash holds text, not behaviour:
 *   SPushService.cs and SNotificationPrefs.cs are compiled by the real build only (⚠ UNCOMPILED here; csh compiles
 *   PushUnsubRules.cs). NOT seen: an identifier written with a Unicode escape; a `#define` or another preprocessor trick; a `using`
 *   alias or `using static` that renames a counted token; reflection; a host spelled with an upper-case letter, or built from
 *   pieces none of which holds the lower-case `onesignal`; a key string split in two pieces; another network stack under names
 *   the counts do not hold (`WebClient`, sockets, a handler class elsewhere); code outside Spixi/ (Ixian-Core, generated code,
 *   the OneSignal SDK itself); a folder reached through a symbolic link (not walked) and a folder named `bin`, `obj` or
 *   `node_modules` at any depth (skipped; MSBuild leaves out only the project's own top `bin` and `obj`, so it would still compile
 *   a .cs file in a NESTED `bin` / `obj` folder or in any `node_modules` folder); the OneSignal package version in Spixi.csproj;
 *   what the compiler does with the text (an overload it picks, a partial class elsewhere, a shadow type of the same name).
 *   `stripCode` (the harness helper, older than this batch) loses the text after a comment token inside a quoted interpolation
 *   hole (`$"{"/*"}"`), so "string literals kept" is not true for that construct; no such hole stands in Spixi/ today.
 *   The counts hold the tokens they NAME; a token that no count names is not held. Examples: a new caller of `initialize()`
 *   (a caller that runs AFTER the node start is a no-op at the latch; a caller that runs BEFORE it is then the first call: it sets
 *   consent from the preference and asks for the permission early — WHEN initialize() first runs is not held here), a sync sender
 *   through a method group of another type (`HttpMessageInvoker`), `OneSignal.Login(…)` or a second `OneSignal.Initialize(…)`,
 *   the flags of the display handlers, the STORE of the preference (`KEY_PUSH_PROVIDER`, its string, getBool / setBool: a7 holds
 *   the property line only). providerWrites counts the writes SPELLED `pushProviderEnabled =`: a compound assignment (`&=`,
 *   `|=`, `^=`) or a tuple write of it is not counted. The exact maps are compared in the order the file walk gives (the order
 *   of a Linux file system; on another order a map can turn red with the right counts — it fails closed).
 *   The named checks a1 … a10 hold the order and the place of the named statements, not every path between them.
 * Base hashes (a9): `sha256sum` of the three files of the base tree 279e4c0b (no CR in them). Held texts (a11): made from the tree
 *   of the batch after review round 2 of its C#, by the normal form above.
 * Deliberate breaks (#802): scripts/pins-pushoff/breaks-a.mjs. */
import { createHash } from 'node:crypto';
import { readdirSync as readDir } from 'node:fs';
import { healBack } from '../pins-ag1/undo.mjs';   // the hooks of the pictures after a restore out (exact texts; pins-avatarheal/a-cs holds them)

const BASE = {
  'Spixi/Platforms/iOS/SPushService.cs': 'e01e012adc573e9890e8bfd3f2281f6b7f778ef40d6c4ecd13811f59b87cb450',   /* re-based by revfix15 (P187): the sweep asks SNotificationPrefs.rowGoes for each row; the opt-out code is unchanged (was e17ee9b33099…) */   /* re-based (small2, P180) after its diff: the fetch of a push stands behind Node.fetchMayBegin(); the opt-out code is unchanged; was c5fa7b70a3f2… */   // re-based by pushfix: forgetAccount, setBadge, the in-app pages off; the opt-out code is unchanged; before it adead82b067d…: re-based: the start rule of the OneSignal row switch (fixb7, ruling 2405 (d)); rule unchanged
  'Spixi/Pages/Settings/SettingsPage.xaml.cs': 'ba69e0aa70bba6628e23ef5628cd36e4ba8e0e40fdc71d1244c8c9b44d216127',   /* re-based after its diff: the version of the About page comes through AppEdition */   /* re-based by lean3: downloadNameFromUrl stands in the base class, the calls are the same (was e38587edef64…) */   /* re-based by revfix15 (P187): Delete account empties three folders more (was 20c7b912edb0…) */   /* re-based by train13: three comments; token-equal says EQUAL (was d1b518919dc2…) */   /* re-based by clean8: comments; the work of 8 words of onNavigating in named methods (the tests and the tokens of the work are equal); the caller of the account backup takes one of three words (was b383c68d47bb…) */   /* the file of both sides (train12): re-based by revfix14: Delete account asks WipeRest for the files beside the wallet file, two calls and one comment (was 8557971cf4fa… and 9d352b34c531…) */   /* re-based (small2, P180) after its diff: Account gets the theme when it opens; was 54682b2562a7… */   // re-based by agt: SThreads.forget(null) at the three places that forget every chat, the thread of a jump, loadCleared (was 96c8adc28db1…); before it re-based by pushfix: one call at the end of the last line of wipeEverything (SPushService.forgetAccount), rule unchanged; before it f265edb15e33…: re-based by revfix3 after `git diff 961ab2d4`: the changepass branch reads the result of the one confirmed change, and the wipe's list has the side file (pins-revfix3 r5, r10), rule unchanged; before it:  re-based by macfix2: only the `ixian:share` branch got a Mac leg (pins-macshare/a-share), rule unchanged; before it re-based: the cap, the seed and the verb under PushRowRules (fixb7, ruling 2405); rule unchanged   /* re-based by revfix12 (P172) after `git diff 03c70198`: the wipe lines log a type, the memory and cache steps of SettingsPage.Forget.cs, the voice bar of an open chat; was f23a5bcf9588… */
  'Spixi/Meta/Node.cs': '853f12861dbca0ef2c5311940fbc824b582e275a3005939a588840b41b441f62',   /* made again after its diff: a change of one chat is one push of its row */   /* re-based after its diff: the update check is for Spixi alone (AppEdition) */   /* re-based after its diff: the name of a member comes from SMemberName.orContact */   /* re-based after its diff: the amount, the fee and the other side of a payment come from one rule */   /* the file of both sides (train14): the words of clean13 (token-equal says EQUAL), the two lines of revfix15: the moment of the last push fetch is kept; and the name of a member by SMemberName.ofContact (was 7640a48cad31… and c7b33850163a…) */   /* the file of both sides (train12): re-based by ag4: two calls on two lines (what waited goes out at the start; a new message tells the state of its thread (was 53c87e60a6ac… and a97aff12478d…) */   /* re-based (small2, P180) after its diff: the pause, the resume and the end of the loops, the question before a fetch, a refused add keeps its mark; was e17ad56b0c22… */   // re-based by agt: the hooks of the threads at the count, the notice, the sound and the row and the last-message rule of a new message (was b4c02dbee7c8…); before it re-based by pushfix: the mark of Delete account goes in generateWallet and loadWallet; before it 22bb438d5c2e…: re-based by train8 to the joined file: syncfix (P175: the order inside stop()), revfix3 (one condition of generateWallet: never over a wallet file that is there) and revfix4 (#3054: one line of notificationTextForType, the key and the words for sentFunds)
};

/* the held texts (a11): made once from the tree after review round 2 of the batch's C#; re-base by reading the diff */
const HELD = {
  apply: '34f730a8b38f7cf368e7c01e5d3f706a7e92404fe117f558b18d52bf34403896',   // re-based (pushfix): the On branch ends in signOn(), not in OptIn()
  unsub: '1eab57fa33f55d6e70520b4949964fbbe20f6f1113d76321d9ce6093d06ea1ff',
  init: '06d10d4c62879b7c28debb7ad5ddc917171ec21beadda8ff599033796bff1bf5',   // re-based (pushfix): consent above the latch (each account of a process), our own question for the permission; before it   // re-based: the start rule call after the consent block (fixb7, ruling 2405 (d)); the rest of the held text unchanged
  register: 'e58dc86b7d9d7afd8192352ba21dc8952710e2be59462b7d0251ec3f5a924b31',   // re-based (pushfix): two more handlers, no start with no account, the in-app pages off
};

export default async function (h) {
  const { ok, root, stripCode, readFileSync, join } = h;
  const T = '★ pushoff';
  const raw = (f) => readFileSync(join(root, f), 'utf8');
  const rd = (f) => stripCode(raw(f));
  const sha = (s) => createHash('sha256').update(s, 'utf8').digest('hex');
  const nz = (s) => s.replace(/\s+/g, ' ').trim();
  const count = (t, s) => t.split(s).length - 1;
  const F = (o) => Object.entries(o).filter(([, v]) => v !== true).map(([k]) => k);
  let ANCHORS = true;   // set below: every extraction anchor stands exactly once; when not, every row has the one key `anchors`
  const row = (id, text, keys) => { const k = ANCHORS ? keys : { anchors: false }; ok(F(k).length === 0, T + ' ' + id + ' ' + text + ' — failing: ' + JSON.stringify(F(k))); };

  /* the brace-matched span [open, close+1) of the block that follows `sig`; null when `sig` is absent or anything but white space
     stands between it and the `{` (an expression body `=> …` or a call is no block: fail closed); string and char literals skipped */
  const span = (t, sig, from = 0) => {
    const i = t.indexOf(sig, from); if (i < 0) return null;
    const lead = /^\s*\{/.exec(t.slice(i + sig.length)); if (!lead) return null;
    const o = i + sig.length + lead[0].length - 1;
    let d = 0;
    for (let k = o; k < t.length; k++) {
      const c = t[k];
      if (c === '"' || c === "'") { k++; while (k < t.length && t[k] !== c) { if (t[k] === '\\') k++; k++; } continue; }
      if (c === '{') d++; else if (c === '}' && --d === 0) return [o, k + 1];
    }
    return null;
  };
  const body = (t, sig, from = 0) => { const s = span(t, sig, from); return s ? t.slice(s[0], s[1]) : ''; };
  /* the text between the open paren after `at` and its matching close paren */
  const args = (t, at) => {
    const o = t.indexOf('(', at); if (o < 0) return '';
    let d = 0;
    for (let k = o; k < t.length; k++) {
      const c = t[k];
      if (c === '"') { k++; while (k < t.length && t[k] !== '"') { if (t[k] === '\\') k++; k++; } continue; }
      if (c === '(') d++; else if (c === ')' && --d === 0) return t.slice(o + 1, k);
    }
    return '';
  };
  const csFiles = (dir = 'Spixi') => readDir(join(root, dir), { withFileTypes: true }).flatMap((e) =>
    e.isDirectory() ? (e.name === 'obj' || e.name === 'bin' || e.name === 'node_modules' ? [] : csFiles(dir + '/' + e.name)) : (/\.cs$/i.test(e.name) ? [dir + '/' + e.name] : []));
  const ALL = csFiles();

  const P_AND = 'Spixi/Platforms/Android/SPushService.cs', P_NP = 'Spixi/Meta/SNotificationPrefs.cs', P_RU = 'Spixi/Utils/PushUnsubRules.cs';
  const AND = rd(P_AND), NP = rd(P_NP);
  const UNSUB_FROM = 'private static readonly object unsubSync';
  const P_IOS = 'Spixi/Platforms/iOS/SPushService.cs';
  const UNSUB_FIELDS = ['unsubBusy', 'unsubLastMs', 'unsubDeferred', 'unsubHooked', 'unsubHttp', 'unsubSync'];
  const FLAGS = ['oneSignalReady', 'isInitialized', 'isInitializing'];
  /* the word counts of the names in the Android push file, as one JSON text in the order given */
  const words = (names) => JSON.stringify(Object.fromEntries(names.map((w) => [w, (AND.match(new RegExp('\\b' + w + '\\b', 'g')) || []).length])));
  ANCHORS = ['public static void applyPushProviderPreference()', 'private static void sendUnsubscribeIfOwed(bool auto)', 'public static void initialize()',
    'public static void registerEarly()', UNSUB_FROM, 'if (enabled)'].every((a) => count(AND, a) === 1)
    && count(NP, 'public static bool pushUnsubDone') === 1 && count(NP, 'public static bool pushProviderEnabled') === 1;
  const APPLY_SIG = 'public static void applyPushProviderPreference()', INIT_SIG = 'public static void initialize()';
  const METH_SIG = 'private static void sendUnsubscribeIfOwed(bool auto)';
  const applyS = span(AND, APPLY_SIG);
  const apply = applyS ? AND.slice(applyS[0], applyS[1]) : '';
  const onS = span(apply, 'if (enabled)');
  const onB = onS ? apply.slice(onS[0], onS[1]) : '';
  const elseAt = onS ? apply.indexOf('else', onS[1]) : -1;
  const offB = elseAt >= 0 && /^else\s*\{/.test(apply.slice(elseAt)) ? body(apply, 'else', elseAt) : '';
  const init = body(AND, INIT_SIG), signOff = body(AND, 'private static void signOff()');
  const methS = span(AND, METH_SIG);
  const meth = methS ? AND.slice(methS[0], methS[1]) : '';
  const cont = body(meth, 'ContinueWith(task =>');
  if (count(meth, 'ContinueWith(task =>') !== 1) ANCHORS = false;
  const at = (t, s) => t.indexOf(s);

  const C_FALSE = 'OneSignal.ConsentGiven = false;', C_TRUE = 'OneSignal.ConsentGiven = true;';
  const C_PREF = 'OneSignal.ConsentGiven = SPIXI.Meta.SNotificationPrefs.pushProviderEnabled;';
  const OPT_OUT = 'OneSignal.User.PushSubscription.OptOut();', OPT_IN = 'OneSignal.User.PushSubscription.OptIn();';
  const SIGN_ON = 'SPIXI.Meta.SNotificationPrefs.pushSignedOff = true;\n                    signOn();';   // re-based (pushfix): the opt-in stands in signOn(), which waits for the permission of the system
  const CALL0 = 'sendUnsubscribeIfOwed(false);';
  const W_OFF = 'push provider OFF (P2)', W_ON = 'push provider ON (P2)', W_USER = 'push provider OFF by user choice (P2)';
  const W_FAIL = 'applyPushProviderPreference({0}) failed';
  const L_OFF = 'Logging.info("[NOTIFDIAG] push provider OFF (P2) — subscription opted out, consent withdrawn");';
  const L_ON = 'Logging.info("[NOTIFDIAG] push provider ON (P2) — consent given, subscription opted in");';
  const L_USER = 'Logging.info("[NOTIFDIAG] push provider OFF by user choice (P2) — consent withheld, SDK transmits nothing");';

  /* a1 the Off order */
  {
    const c = at(offB, C_FALSE), o = at(offB, OPT_OUT), l = at(offB, W_OFF), k = at(offB, CALL0);
    const a1 = {
      offFound: offB.length > 0,
      consentFirst: c >= 0 && nz(offB).startsWith('{ ' + C_FALSE),
      callBeforeOptOut: k > c && o > k,
      optOutBeforeLog: o >= 0 && l > o,
      logLast: l >= 0 && count(offB.slice(l), ';') === 1,
      noConsentGiven: offB.length > 0 && !offB.includes(C_TRUE) && count(offB, 'ConsentGiven') === 1,
    };
    row('a1', 'SPushService.cs, the Off branch of applyPushProviderPreference: ConsentGiven = false FIRST, then sendUnsubscribeIfOwed(false), then OptOut(), then the Off log line last; no consent given there', a1);
  }

  /* a2 the consent writes */
  {
    const writes = [...AND.matchAll(/\bConsentGiven\s*=\s*([^;]*);/g)].map((m) => m[1].trim());
    const a2 = {
      fiveWrites: count(AND, 'ConsentGiven') === 5 && writes.length === 5,   // re-based (pushfix): the sign-off at Delete account gives it and takes it back (pins-pushfix/a-cs)
      trueOnlyOn: count(AND, C_TRUE) === 2 && onB.includes(C_TRUE) && signOff.includes(C_TRUE),
      falseOnlyOff: count(AND, C_FALSE) === 2 && offB.includes(C_FALSE) && signOff.includes(C_FALSE),
      prefInInit: count(AND, C_PREF) === 1 && init.includes(C_PREF),
      noNativeConsent: AND.length > 0 && !/OneSignalNative\s*\.\s*ConsentGiven/.test(AND),
    };
    row('a2', 'SPushService.cs: ConsentGiven is written five times — true only in the On branch and the sign-off of Delete account, false only in the Off branch and at the end of that sign-off, the preference line only in initialize()', a2);
  }

  /* a3 the marker writes */
  {
    const sites = ALL.flatMap((f) => [...rd(f).matchAll(/\bpushUnsubDone\s*=\s*([^;]*);/g)].map((m) => f + ':' + m[1].trim()));
    const DONE = 'if (step == SPIXI.PushUnsubStep.Done) SPIXI.Meta.SNotificationPrefs.pushUnsubDone = true;';
    const STEP = 'step = SPIXI.PushUnsubRules.atAnswer(status, SPIXI.Meta.SNotificationPrefs.pushProviderEnabled, switchUses != uses);';
    const TOP = '{ if (push.toWorker("provider switch", applyPushProviderPreference)) return; bool enabled = SPIXI.Meta.SNotificationPrefs.pushProviderEnabled; lock (unsubSync) { switchUses++; SPIXI.Meta.SNotificationPrefs.pushUnsubDone = false; } try {';
    const lockC = body(cont, 'lock (unsubSync)');
    const a3 = {
      twoWrites: sites.length === 2 && sites.every((s) => s.startsWith(P_AND + ':')),
      trueOnce: sites.filter((s) => s.endsWith(':true')).length === 1 && count(AND, 'pushUnsubDone = true') === 1,
      trueInLock: lockC.includes(DONE),
      underAtAnswer: at(lockC, STEP) >= 0 && at(lockC, DONE) > at(lockC, STEP),
      falseAtTop: sites.filter((s) => s.endsWith(':false')).length === 1 && nz(apply).startsWith(TOP) && !onB.includes('pushUnsubDone') && !offB.includes('pushUnsubDone'),
      epoch: count(AND, 'switchUses') === 4 && count(AND, 'switchUses++;') === 1 && body(meth, 'lock (unsubSync)').includes('uses = switchUses;')
        && !AND.includes('Interlocked'),
    };
    row('a3', 'the marker pushUnsubDone is written twice in Spixi/: true once, in the lock of the HTTP continuation under `atAnswer(…, switchUses != uses) == Done`; false once, with the count-up, in the lock at the top of applyPushProviderPreference (every use)', a3);
  }

  /* a4 the On order */
  {
    const c = at(onB, C_TRUE), i = at(onB, 'if (!isInitialized)'), p = at(onB, SIGN_ON);
    const test = body(onB, 'if (!isInitialized)');
    const a4 = {
      consentFirst: nz(onB).startsWith('{ ' + C_TRUE),
      consentBeforeInit: c >= 0 && i > c,
      initWhenNot: nz(test) === '{ initialize(); }',
      optInAfter: p > i && i >= 0,
      optInOutsideTest: !/OptIn|signOn/.test(test) && !/\belse\b/.test(onB) && count(onB, 'isInitialized') === 1,
      optInOnce: body(AND, 'private static void signOn()').includes(OPT_IN) && count(AND, OPT_IN) === 1 && (AND.match(/\bOptIn\s*\(/g) || []).length === 1,
    };
    row('a4', 'SPushService.cs, the On branch: ConsentGiven = true first, initialize() when !isInitialized, then signOn() always (outside the isInitialized test, no else); OptIn once in the file, in signOn()', a4);
  }

  /* a5 one door to OneSignal's server */
  {
    const hostFiles = ALL.filter((f) => count(rd(f), 'api.onesignal.com') > 0);
    const patchFiles = ALL.filter((f) => rd(f).includes('HttpMethod.Patch'));
    const a5 = {
      hostOnlyRules: hostFiles.length === 1 && hostFiles[0] === P_RU,
      hostOnce: count(rd(P_RU), 'api.onesignal.com') === 1,
      patchOnce: patchFiles.length === 1 && patchFiles[0] === P_AND && count(AND, 'HttpMethod.Patch') === 1,
      fromRules: meth.includes('SPIXI.PushUnsubRules.url(SPIXI.Meta.Config.oneSignalAppId, id)') && meth.includes('SPIXI.PushUnsubRules.body(token)')
        && meth.includes('new System.Net.Http.HttpRequestMessage(System.Net.Http.HttpMethod.Patch, url) { Content = new System.Net.Http.StringContent(body!, System.Text.Encoding.UTF8, "application/json") };'),
      oneSend: (AND.match(/\bSendAsync\s*\(/g) || []).length === 1 && meth.includes('http.SendAsync(request).ContinueWith(task =>'),
      fixedAgent: count(meth, '.Headers') === 1 && meth.includes('request.Headers.TryAddWithoutValidation("User-Agent", "Spixi");')
        && !meth.includes('DefaultRequestHeaders') && at(meth, 'request.Headers.') < at(meth, 'http.SendAsync(request)'),
      handler: count(AND, 'HttpClientHandler') === 1 && meth.includes('new System.Net.Http.HttpClient(new System.Net.Http.HttpClientHandler { AllowAutoRedirect = false, UseCookies = false })'),
    };
    row('a5', 'the host api.onesignal.com stands only in PushUnsubRules.cs (once); HttpMethod.Patch once in Spixi/, in SPushService.cs, with the url and the body from PushUnsubRules; one SendAsync; one fixed header, User-Agent: Spixi; no redirect, no cookie', a5);
  }

  /* a6 the two new log lines */
  {
    const calls = [...meth.matchAll(/\bLogging\.(\w+)\s*\(/g)].map((m) => m[1] + '(' + args(meth, m.index) + ')');
    const ANSWER = 'info("[NOTIFDIAG] push unsubscribe answer=" + status)', FAILED = 'error("push unsubscribe failed: " + e.GetType().Name)';
    const OWED = 'if (go != SPIXI.PushUnsubStep.Send && !auto && !enabled && !done) Logging.info("[NOTIFDIAG] push unsubscribe owed, not sent");';
    const catchB = body(meth, 'catch (Exception e)');
    const a6 = {
      logCount: calls.length === 3 && count(meth, 'Logging') === 3,
      owedShape: count(meth, 'owed, not sent') === 1 && body(meth, 'lock (unsubSync)').includes('\n#if SPIXI_DEV_COEXIST\n                    ' + OWED + '\n#endif\n'),
      answerFenced: cont.includes('\n#if SPIXI_DEV_COEXIST\n                    Logging.' + ANSWER + ';\n#endif\n'),
      fences: count(meth, '#if SPIXI_DEV_COEXIST\n') === 2 && count(meth, '#if') === 2 && count(meth, '#endif') === 2 && !meth.includes('#else'),
      failedUntagged: catchB.length > 0 && !catchB.includes('[') && !catchB.includes('#'),
      answerShape: calls.includes(ANSWER) && cont.includes('Logging.' + ANSWER + ';'),
      failedShape: calls.includes(FAILED) && catchB.includes('Logging.' + FAILED + ';'),
      statusInt: cont.includes('int status = task.IsCompletedSuccessfully ? (int)task.Result.StatusCode : 0;'),
      /* a whitelist, whole: a fixed literal, then only `+ status` or `+ e.GetType().Name` */
      noSecretArgs: calls.length > 0 && calls.every((c) => /^\w+\("[^"\\]*"(?: \+ (?:status|e\.GetType\(\)\.Name))*\)$/.test(c)),
    };
    row('a6', 'sendUnsubscribeIfOwed logs exactly `[NOTIFDIAG] push unsubscribe answer=<int status>` and `[NOTIFDIAG] push unsubscribe owed, not sent` (not automatic, owed, not sent), each inside `#if SPIXI_DEV_COEXIST`, and, in its catch, untagged and unfenced, `push unsubscribe failed: <exception TYPE name>`; no argument names the exception, the id, the token, the url, the body', a6);
  }

  /* a7 the marker's key and default */
  {
    const prop = nz(body(NP, 'public static bool pushUnsubDone'));
    const a7 = {
      keyConst: NP.includes('private const string KEY_PUSH_UNSUB_DONE = "notif_push_unsub_done";'),
      keyOnce: ALL.filter((f) => rd(f).includes('notif_push_unsub_done')).length === 1 && count(NP, 'notif_push_unsub_done') === 1,
      defaultFalse: prop === '{ get { return getBool(KEY_PUSH_UNSUB_DONE, false); } set { setBool(KEY_PUSH_UNSUB_DONE, value); } }',
      // re-based (fixb7, ruling 2405): the getter reads the stored value through the OneSignal row switch; the key and its default TRUE are held in pushProviderStored
      providerKept: nz(body(NP, 'public static bool pushProviderEnabled')) === '{ get { return PushRowRules.preference(PushRowFlags.On, pushProviderStored); } set { setBool(KEY_PUSH_PROVIDER, value); } }'
        && nz(body(NP, 'public static bool pushProviderStored')) === '{ get { return getBool(KEY_PUSH_PROVIDER, true); } }',
    };
    row('a7', 'SNotificationPrefs.cs: pushUnsubDone under the key notif_push_unsub_done (once in Spixi/), default FALSE, through getBool / setBool; pushProviderEnabled through PushRowRules.preference, its key and default TRUE in pushProviderStored', a7);
  }

  /* a8 the method */
  {
    const calls = [...AND.matchAll(/sendUnsubscribeIfOwed\((true|false)\)/g)].map((m) => m[1]);
    const catchB = nz(body(meth, 'catch (Exception e)'));
    const a8 = {
      declaredOnce: count(AND, 'sendUnsubscribeIfOwed(bool') === 1 && count(AND, METH_SIG) === 1,
      noConsent: meth.length > 0 && !meth.includes('ConsentGiven'),
      noOptIn: meth.length > 0 && !meth.includes('OptIn'),
      noOptOut: meth.length > 0 && !meth.includes('OptOut'),
      callers: calls.length === 5 && calls.filter((c) => c === 'true').length === 2,
      initCall: /OneSignal\.ConsentGiven = SPIXI\.Meta\.SNotificationPrefs\.pushProviderEnabled;\s*if \(!SPIXI\.Meta\.SNotificationPrefs\.pushProviderEnabled\)\s*\{\s*Logging\.info\("\[NOTIFDIAG\] push provider OFF by user choice \(P2\)[^"]*"\);\s*sendUnsubscribeIfOwed\(false\);\s*\}/.test(init),
      hookOnce: /if \(!enabled && !done && !unsubHooked\)\s*\{\s*Microsoft\.Maui\.Networking\.Connectivity\.Current\.ConnectivityChanged \+= \(o, a\) => sendUnsubscribeIfOwed\(true\);\s*unsubHooked = true;\s*\}/.test(meth)
        && count(AND, 'ConnectivityChanged') === 1,
      contFrees: nz(body(cont, 'lock (unsubSync)')).startsWith('{ unsubBusy = false;'),
      catchFrees: catchB.startsWith('{ if (mine) lock (unsubSync) unsubBusy = false;') && meth.includes('unsubBusy = mine = true;'),
      timeout15: count(AND, 'new System.Net.Http.HttpClient(') === 1 && meth.includes('http = unsubHttp ??= new System.Net.Http.HttpClient(') && meth.includes(') { Timeout = TimeSpan.FromSeconds(15) };'),
      deferred: (AND.match(/\bDelay\s*\(/g) || []).length === 3 && (meth.match(/\bDelay\s*\(/g) || []).length === 1 && count(AND, 'unsubDeferred = true') === 1
        && body(meth, 'lock (unsubSync)').includes('if (go == SPIXI.PushUnsubStep.Later && !unsubDeferred) { unsubDeferred = true; System.Threading.Tasks.Task.Delay((int)SPIXI.PushUnsubRules.GapMs).ContinueWith(t => { lock (unsubSync) unsubDeferred = false; sendUnsubscribeIfOwed(true); }); }'),
      contOrder: at(cont, 'lock (unsubSync)') > 0 && !/Dispose|\.Exception/.test(cont.slice(0, at(cont, 'lock (unsubSync)'))),
      ruleRead: meth.includes('SPIXI.PushUnsubStep go = url == null || body == null ? SPIXI.PushUnsubStep.None : SPIXI.PushUnsubRules.atTrigger(enabled, done, ready, online, unsubBusy, auto, now - unsubLastMs, id, token);')
        && meth.includes('if (go != SPIXI.PushUnsubStep.Send) return;')
        && meth.includes('long now = System.Environment.TickCount64;')
        && body(meth, 'lock (unsubSync)').includes('bool enabled = SPIXI.Meta.SNotificationPrefs.pushProviderEnabled, done = SPIXI.Meta.SNotificationPrefs.pushUnsubDone; uses = switchUses;'),
    };
    row('a8', 'sendUnsubscribeIfOwed: declared once, no ConsentGiven / OptIn / OptOut; called by initialize() (Off, after the consent line), the Off branch, the connectivity hook (once per process, whenever owed), one deferred call (a held automatic trigger, one gap later) and the continuation (nothing disposed before its lock); busy freed on both paths; a 15 s client; the rule read with the live busy flag, the clock and, under the lock, the switch state, the marker and the count', a8);
  }

  /* a11 the held texts and the counts */
  {
    const unsubS = span(AND, METH_SIG), from = AND.indexOf(UNSUB_FROM);
    const unsubText = unsubS && from >= 0 && from < unsubS[0] ? AND.slice(from, unsubS[1]) : '';
    /* pushfreeze (P171): each of the four begins its SDK part with ONE step to the worker; the text without that step is the held text of before */
    const step = (name, call) => 'if (push.toWorker("' + name + '", ' + call + ')) return; ';
    const held = (t, s) => (t && count(nz(t), s) === 1 ? sha(nz(t).replace(s, '')) : '<empty>');
    const per = (re) => Object.fromEntries(ALL.map((f) => [f, (rd(f).match(re) || []).length]).filter(([, n]) => n > 0));
    const is = (o, want) => JSON.stringify(o) === JSON.stringify(want);
    const hostRe = /onesignal\s*\.\s*com|"onesignal\.|onesignal\."/gi;
    const a11 = {
      heldApply: held(apply, step('provider switch', 'applyPushProviderPreference')) === HELD.apply,
      heldUnsub: held(unsubText, step('unsubscribe', '() => sendUnsubscribeIfOwed(auto)')) === HELD.unsub,
      heldInit: held(init, step('consent and permission', 'initialize')) === HELD.init,
      heldRegister: held(body(AND, 'public static void registerEarly()'), step('start', 'registerEarly')) === HELD.register,
      consentCount: is(per(/Consent(Given|Required)/g), { [P_AND]: 6 }),
      unsubCount: is(per(/pushUnsubDone/g), { [P_NP]: 1, [P_AND]: 3 }),
      keyCount: is(per(/KEY_PUSH_UNSUB_DONE/g), { [P_NP]: 3 }),
      sendCount: is(per(/sendUnsubscribeIfOwed/g), { [P_AND]: 7 }),
      hostCount: is(per(hostRe), { [P_RU]: 1 }),
      httpClientCount: (AND.match(/\bHttpClient\s*\(/g) || []).length === 1 && (AND.match(/\bHttpClient\b/g) || []).length === 3,
      syncSend: !/\bSend\s*\(/.test(AND),
      httpMethodCount: count(AND, 'HttpMethod') === 1,
      asyncCalls: JSON.stringify(AND.match(/\b\w+Async\b/g)) === JSON.stringify(['CheckStatusAsync', 'InvokeOnMainThreadAsync', 'RequestAsync', 'SendAsync']),
      urlCount: is(per(/PushUnsubRules\s*\.\s*url\b/g), { [P_AND]: 1 }),
      bodyCount: is(per(/PushUnsubRules\s*\.\s*body\b/g), { [P_AND]: 1 }),
      optInCount: is(per(/\bOptIn\b/g), { [P_AND]: 1, [P_IOS]: 1 }),
      optOutCount: is(per(/\bOptOut\b/g), { [P_AND]: 2, [P_IOS]: 1 }),
      applyCount: is(per(/\bapplyPushProviderPreference\b/g), { 'Spixi/Pages/Settings/SettingsPage.xaml.cs': 1, [P_AND]: 4,   // re-based: + the step to the worker (pushfreeze); + the start rule call on each push platform (fixb7, ruling 2405 (d))
        'Spixi/Platforms/MacCatalyst/SPushService.cs': 1, 'Spixi/Platforms/Windows/SPushService.cs': 1, [P_IOS]: 3 }),
      pushSubCount: is(per(/\bPushSubscription\b/g), { [P_AND]: 6, [P_IOS]: 4 }),
      providerWrites: is(per(/\bpushProviderEnabled\s*=(?!=)/g), { 'Spixi/Pages/Settings/SettingsPage.xaml.cs': 1 }),
      flagWords: words(FLAGS) === JSON.stringify({ oneSignalReady: 6, isInitialized: 4, isInitializing: 4 }),
      flagDecls: ['private static bool isInitializing = false;', 'private static bool isInitialized = false;', 'private static bool oneSignalReady = false;'].every((d) => count(AND, d) === 1),
      lowerHost: is(per(/onesignal/g), { [P_RU]: 1 }),
      unsubFields: words(UNSUB_FIELDS)
        === JSON.stringify({ unsubBusy: 5, unsubLastMs: 3, unsubDeferred: 4, unsubHooked: 3, unsubHttp: 2, unsubSync: 6 }),
      noLogcat: unsubText.length > 0 && !/Console\.|Android\.Util\.Log|Debug\.Write|Trace\./.test(unsubText),
    };
    row('a11', 'the held texts (applyPushProviderPreference, the unsubscribe fields and method, initialize, registerEarly) by SHA-256, and the exact counts over Spixi/ of ConsentGiven/Required, pushUnsubDone, KEY_PUSH_UNSUB_DONE, sendUnsubscribeIfOwed, the OneSignal host (and the lower-case word onesignal), PushUnsubRules.url / .body, OptIn, OptOut, applyPushProviderPreference, the word PushSubscription, the writes of pushProviderEnabled, and in the Android push file HttpClient, HttpMethod, the …Async tokens, no sync Send, the uses of the six unsubscribe fields and of the three SDK flags, the three flag declarations, no logcat write', a11);
  }

  /* a9 the files this batch must not touch */
  {
    const a9 = Object.fromEntries(Object.entries(BASE).map(([f, v]) => [f, sha(healBack(String(raw(f)))) === v]));
    row('a9', 'the iOS SPushService.cs, SettingsPage.xaml.cs and Node.cs are byte-equal to the held bytes (Node.cs: the base 279e4c0b, re-based by revfix3, revfix4 and syncfix; the iOS file and SettingsPage.xaml.cs: re-based by fixb7, SettingsPage.xaml.cs again by macfix2, revfix3 and revfix12) (SHA-256)', a9);
  }

  /* a10 the words the walk's proof script counts */
  {
    const catchA = body(apply, 'catch (Exception e)');
    const a10 = {
      offWord: count(AND, W_OFF) === 1 && offB.includes(L_OFF),
      onWord: count(AND, W_ON) === 1 && onB.includes(L_ON),
      userWord: count(AND, W_USER) === 1 && init.includes(L_USER),
      failWord: count(AND, W_FAIL) === 1 && catchA.includes('Logging.error("' + W_FAIL + ': {1}", enabled, e);'),
    };
    row('a10', 'the kept log lines, the base statements whole: `push provider OFF (P2) — …` in the Off branch, `push provider ON (P2) — …` in the On branch, `push provider OFF by user choice (P2) — …` in initialize(), `applyPushProviderPreference({0}) failed` in its catch — each once in the file', a10);
  }
}
