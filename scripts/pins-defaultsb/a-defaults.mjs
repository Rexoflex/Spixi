/* ==== defaultsb · A — the Defaults batch (Damir's ruling 1750; App lock by ruling 2558): a NEW account starts with Confirm payments On
 * and App lock Off (the switch DefaultAppLockOn is OFF unless dev mode holds a stored 1); the no-auth window after leaving the app is
 * one minute. Contract docs/contract-defaultsb.md § 3 / § 5.
 *
 * LIMITS — read first (DECISIONS 1735 / 1627: the limits of a source pin are stated, not hidden). This is a SOURCE pin. The
 * behaviour of the rules RUNS in the C# harness (scripts/csh/DefaultsTests.cs, over the REAL DefaultsRules.cs and the REAL
 * SpixiFlags.init); the MAUI-bound sites (LaunchPage.xaml.cs, App.xaml.cs) cannot be compiled in the cloud, so this module reads
 * their TEXT. What it does NOT catch:
 *   · deliberately hidden code: a masked `#define` / `#if` trick, a `using X = …;` alias, a type that shadows DefaultsRules /
 *     SpixiFlags / SPayments / Preferences, a second partial of a class, reflection by a name built from pieces, a csproj
 *     `Compile Remove`, an identifier written with a `\u` escape or with a Unicode format character;
 *   · a C# 11 raw string literal (`"""…"""`) — the comment mask does not know it. `Spixi/Platforms/iOS/iOSWebViewHandler.cs` HAS raw
 *     string literals and d3 reads it (d3 scans every C# file of Spixi/): that is a file where a caller of writeNewAccount /
 *     stampAfterUnlock / a switch hidden inside a raw string (or behind a comment mark inside one) would not be seen; none of the
 *     files read by the other keys has one;
 *   · a key name built from pieces (e.g. `"lock" + "enabled"`) or a write from a `[ModuleInitializer]` in another file is not seen by
 *     d3 (reader P MINOR-2: d3 counts whole words and strings, not what a program builds at run time);
 *   · anything a device does: that OnResume is reached, that the lock is drawn, that 61 s away asks and 59 s does not — the walk
 *     rows of docs/walk-defaultsb.md prove those;
 *   · the Ixian-Core files and the platform SDK (Preferences itself);
 *   · files outside Spixi/ (.cs), src/ and Spixi/Resources/Raw/html.
 * What it holds is the text of the tree: the pull request's diff review and the platform compiles hold the rest.
 * Comments are masked first (comments → spaces, newlines kept, strings kept — the coldstart1 / photo1a mask, copied here so that
 * this module stands alone); brace walks use a second mask that also blanks string contents.
 * BASE = 14ae57f2 ("Merge pull request #16 from Rexoflex/work/photo1a"). The SHA-256 values below are FROZEN CONSTANTS, computed
 * from `git show 14ae57f2:<path>` when this pin was written (the pin runs in CI and on tree copies with no git): the five whole
 * files and LaunchPage.xaml.cs by `sha256sum` of the exact bytes; the two App.xaml.cs values by this module's own `appViews`
 * (exported for that) over the base text. ★ fixb4 re-base (#1634, after a look at the diff): the LaunchPage value is no longer the
 * 14ae57f2 bytes — it is 14ae57f2 + the fixb4 helper `pushNewAccountPageDefaults` (with its review-round-1 mirror write) and its
 * three call lines (pins-fixb4/b-defaults b1 / b3 / b5 hold those).
 *   d1 sites        — the two call sites: ONE statement each, the exact text, on its own line directly after the
 *                     `Preferences.Default.Remove("lockenabled");` line — in the create body (`if (Node.generateWallet(pass))`, before
 *                     `Remove("walletpass")`) and as the second statement of applyRestorePrefs; outside every `#if`
 *   d2 sitesRest    — LaunchPage.xaml.cs with those two LINES taken out is the base file BYTE FOR BYTE (nothing moved, nothing else);
 *                     ★ fixb4 re-base: the base = 14ae57f2 + the fixb4 helper and its three call lines (#1634)
 *   d3 names        — an exact table name → file → count over every C# file of Spixi/ (comments masked): writeNewAccount has TWO
 *                     callers and no other; lockEnabledStored / withinGrace / stampAfterUnlock ONE each (App.xaml.cs); each switch
 *                     is read only at its site(s) (LockDelayOneMinute: the grace statement and the unlock statement); the three keys and their strings only in SpixiFlags.cs (declared + read: nothing stores them);
 *                     LOCK_GRACE_SECONDS is gone; `lockenabled` / PAYMENT_AUTH_PREF / `paymentauth` have NO new writer or reader
 *                     (no start, update or migration path writes a default); the three key strings are in no file of src/ or
 *                     Spixi/Resources/Raw/html (C#-only preferences)
 *   d4 isLockEnabled — App.isLockEnabled()'s body is the ONE delegating statement; the signature stays
 *   d5 grace        — OnResume holds the ONE statement `bool withinGrace = DefaultsRules.withinGrace(sinceBackground.TotalSeconds,
 *                     SpixiFlags.LockDelayOneMinute);`, outside every `#if`; `withinGrace` is assigned nowhere else
 *   d6 onResumeRest — OnResume's body with that one statement taken out equals the base body with ITS one statement taken out
 *                     (comments masked, whitespace collapsed; SHA-256): the stamp, the negative-age input, dismissPauseLock, the #500
 *                     re-stamp, the deferred prompt, presentAppLock — all the base's
 *   d7 appRest      — the WHOLE App.xaml.cs with isLockEnabled's body, the one grace statement, the ONE unlock statement (d13)
 *                     and the LOCK_GRACE_SECONDS declaration taken out equals the base the same way: App() and every other
 *                     method are the base's
 *   d8 untouched    — SPayments.cs, SConfirm.cs, SDesktopIdle.cs, LockPage.xaml.cs, SettingsPage.xaml.cs are byte-identical to the base
 *   d9 rulesClean   — DefaultsRules.cs (the RAW text, comments included) holds no `ixian:`, sendUiCommand, SecureStorage,
 *                     WalletPassStore, walletpass, timer, Task, Thread; its code holds no bridge / clock / wait word (`DateTime`
 *                     only as the TYPE, twice, in the ONE signature of stampAfterUnlock — no member of it is read); its usings are
 *                     exactly System, IXICore.Meta, Microsoft.Maui.Storage; it calls Preferences ONLY as ContainsKey(LockKey),
 *                     Get(LockKey, false), Set(LockKey, true), Set(payKey, true) — no Remove, no Clear, no other key
 *   d10 rulesBodies — the six members and three constants of DefaultsRules are the expected text (lockEnabledStored = the old body
 *                     of App.isLockEnabled; withinGrace = `>= 0 && <= graceSeconds(…)`; 60 / 5; stampAfterUnlock = `oneMinute ? null
 *                     : stamp`; each write in its own try; the two fixed log lines; a failed write logs the exception TYPE only)
 *   d11 flags       — SpixiFlags: the three keys, the three properties with the start value `false`, the reads inside init's try with
 *                     absent = 1 (★ applockoff: DefaultAppLockOn absent = 0, its local starts 0, DefaultsRules.appLockSwitch),
 *                     S16PassRules.effectiveFlag after the catch, ONE Logging.info(DefaultsRules.flagsLine(…)) directly
 *                     after the photo1a group as the LAST statement of init, outside every `#if`; no Developer-screen control
 *   d12 harness     — csh.csproj compiles DefaultsRules.cs and DefaultsTests.cs holds its 17 tests (★ applockoff: init_absent_is_on renamed
 *                     init_absent_lock_off_others_on; + init_app_lock_on_only_in_dev_mode_with_a_stored_one, create_with_the_default_lock_absent_pay_written) (the module's row count is now 14: d14 is
 *                     the one added row)
 *   d13 unlock      — ★ #46 round 1 (R1-2): App.onUnlock holds the ONE inserted statement `backgroundedDate =
 *                     DefaultsRules.stampAfterUnlock(backgroundedDate, SpixiFlags.LockDelayOneMinute);` on its own line directly
 *                     after `unlockedDate = DateTime.Now;` — AFTER the `S16SecRules.unlockReleases(e)` guard (only a verified unlock
 *                     clears the leaving stamp), outside every `#if`; the whole body is the base's eight statements plus that one;
 *                     `backgroundedDate` is written at five sites and no other (the field, markBackgrounded, OnResume's clear and
 *                     its #500 re-stamp, this one)
 * Deliberate breaks (#802; builder B1, each ONE mutation in a full copy of the tree, run with --root, then restored and compared):
 * the create call line moved below `Remove("walletpass")` → red d1 only; the restore call's second argument → `true` → red d1 + d2 +
 * d3; `Remove("walletCreatedHere")` → `…Here2` in applyRestorePrefs → red d2 only; a NEW Spixi/Utils file that reads
 * SpixiFlags.LockDelayOneMinute, and one that calls writeNewAccount → red d3 only; `// flagDefaultAppLockOn` in src/bridge/native.js →
 * red d3 only (keysNotInTheWebView); isLockEnabled `return` → `return !` → red d4 only; the grace statement's `sinceBackground` →
 * `sinceUnlock` → red d5 only; OnResume `!dismissPauseLock(held)` → `dismissPauseLock(held)` → red d6 + d7 (the file holds the body);
 * App()'s `if (isLockEnabled())` → `if (!isLockEnabled())` → red d7 only; SPayments `Get(PAYMENT_AUTH_PREF, false)` → `true` → red d8
 * only; a comment line `// timer` in DefaultsRules.cs → red d9 only; a fourth using there → red d9 only; withinGrace `>= 0` → `> 0` →
 * red d10 only (+ CSH); GraceSecondsNew 60 → 600 → red d10 only (+ CSH); the read `Get(LockDelayOneMinuteKey, 1)` → `, 0)` → red d11
 * only (+ CSH, + pins-fixb1/g-sparekeep FLAGSFILE); the start value of DefaultAppLockOn `false` → `true` → red d11 only; a test of
 * DefaultsTests renamed → red d12 only.
 * ★ merge defaultsb x photo1b (2026-11-22): d11 `oneLineLast` TAIL now ends `… flagsLine(…)); readPhoto1b(); }` — swap the defaultsb group and `readPhoto1b();`, or an extra `dev = true;` between them → red d11 (+ pins-fixb1/g-sparekeep, pins-fixb2/d-pay-confirm, pins-perfb1/f-flags, pins-v1am/c-csharp, CSH).
 * ★ #46 round 1 (R1-2, the fix builder; the same method): the unlock statement's `SpixiFlags.LockDelayOneMinute` → `true` → red d3 +
 * d13; the unlock line moved ABOVE the guard (the first line of onUnlock) → red d13 only; the unlock line moved below
 * `SpixiContentPage.hidePrivacyShield();` → red d13 only; the unlock line wrapped in `#if ANDROID` … `#endif` → red d7 + d13;
 * a second `backgroundedDate = null;` in dismissPauseLock → red d7 + d13; onUnlock `pauseLock = null;` → `pauseLock = pauseLock;` →
 * red d7 + d13 (the file holds the body); a NEW Spixi/Utils file that calls DefaultsRules.stampAfterUnlock → red d3 only;
 * stampAfterUnlock `oneMinute ? null : stamp` → `oneMinute ? stamp : null` → red d10 only (+ CSH stamp_after_unlock); a statement
 * `DateTime now = DateTime.Now;` in stampAfterUnlock → red d9 + d10; `[TestMethod]` taken off stamp_after_unlock → red d12 only;
 * the unlock line deleted (the fix reverted) → red d3 + d13; its first argument → `null` → red d13 only; its comment `(#1750)` →
 * `(#1751)` → red d13 only; a SECOND unlock statement — in lockOnPause (after onUnlock in the file) or in markBackgrounded (before
 * it: the cut then takes the wrong one and the real one stays in the hash) → red d3 + d7 + d13 both times.
 *   d14 rulesWhole  — ★ #46 round 2 (reader P MAJOR-1 / MINOR-1): Spixi/Utils/DefaultsRules.cs is held WHOLE: the SHA-256 of its exact bytes
 *                     (the file has no BOM and no CR, so the raw bytes and the BOM-stripped, CRLF → LF text are the same — the module's
 *                     other whole-file hashes, d2 / d8, use the raw bytes; so does this one) equals a FROZEN constant, the hash of the
 *                     file as it stood when this key was written (`sha256sum Spixi/Utils/DefaultsRules.cs`). Any edit of the file —
 *                     also a comment — re-bases this hash after a look at its diff (the #1653 precedent). It closes what the text
 *                     patterns of d9 / d10 could not: an attribute inserted above a member (`[System.Diagnostics.Conditional("SPIXI_CSH")]`
 *                     above writeNewAccount compiles both call sites to nothing in a store build, and the harness, which defines the
 *                     symbol, would not notice) and any change of a catch (the App-lock write's catch is not run by the harness).
 *                     d9 ALSO forbids any `[` in the string-blanked code of the file (no attribute at all): a second, independent net.
 * ★ #46 round 2 deliberate breaks (#802; each ONE mutation in a copy of the tree, run with --root): the line
 * `[System.Diagnostics.Conditional("SPIXI_DEV_COEXIST")]` above writeNewAccount in DefaultsRules.cs → red d9 + d14 (every other key
 * and the CSH tests stay green: that was the hole); the first `catch (Exception ex)` → `catch (ArgumentNullException ex)` → red d14
 * + d10; a comment-only edit of DefaultsRules.cs → red d14 only.
 * ★ lockb re-base (2026-11-23, #1634, after a look at `git diff 462ba3e4 -- Spixi/App.xaml.cs Spixi/Pages/Launch/LockPage.xaml.cs`; the lines are held by pins-lockb/b-csharp b1–b7 by place and shape): the merged lock batch
 * adds to App.xaml.cs the second-clock twins and the one `if (secondClock && withinGrace) { withinGrace = LockClockRules.withinGrace(…); }` after the grace statement, and to LockPage.xaml.cs the hold pushes, the
 * un-animated pop, promptWindowOpens() and the R4 alert rule. What changed here: d3 (withinGraceCall / DefaultsRules: + the two wall-rule calls inside LockClockRules.cs; LockDelayOneMinute: App 2 → 3); d5 (`assignedOnce`: the base
 * assignment + EXACTLY the one lockb `if` directly after the grace statement and its three locals; the base statement and its place are unchanged); d6 / d7 (resumeRest / appRest: the two frozen values = the view functions over the lockb App.xaml.cs,
 * the base values 4c4e5345… / 31be087b… are superseded); d13 (the body: + the two twin statements after the stampAfterUnlock statement); d8 (the LockPage hash: 20e6d1f3… → 462f1e5b…).
 * Breaks run 2026-11-23 in a tree copy (red exactly as listed): `return DefaultsRules.withinGrace((now - stamp) / 1000.0, oneMinute);` + `&& DefaultsRules.withinGrace(0, oneMinute)` in LockClockRules → d3 only; `if (secondClock && withinGrace)` → `||` → d5 + d6 + d7;
 * `withinGrace = false;` after `bool secondClock = …;` → d5 + d6 + d7; the stampMono operands swapped → d5 + d6 + d7; markBackgrounded's `backgroundedMono = LockClockRules.nowMs();` → `= null;` → d7 only; onUnlock's `unlockedMono = …` line deleted → d7 + d13;
 * LockPage `private bool builtDeferred = false;` → `= true;` → d8 only. */
import { createHash } from 'node:crypto';
import { readFileSync as readBytes } from 'node:fs';   // the file as it is on disk (no CRLF normalisation; a BOM kept)
import { healBack } from '../pins-ag1/undo.mjs';   // the hooks of the pictures after a restore out (exact texts; pins-avatarheal/a-cs holds them)

const count = (t, s) => t.split(s).length - 1;
const norm = (x) => x.replace(/\s+/g, ' ').trim();
const sha = (s) => createHash('sha256').update(s).digest('hex');
const esc = (x) => x.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const words = (t, name) => (t.match(new RegExp('(?<![A-Za-z0-9_])' + esc(name) + '(?![A-Za-z0-9_])', 'g')) || []).length;

/* comments -> spaces (newlines kept); strings and char literals kept (strings = false) or their CONTENTS blanked too (strings = true) */
export const mask = (t, strings = false) => {
  const out = t.split('');
  const n = t.length;
  const blank = (a, b) => { for (let k = a; k < b; k++) if (out[k] !== '\n') out[k] = ' '; };
  const str = (i, verbatim, interp) => {
    const open = i;
    i++;
    const done = (e) => { if (strings) blank(open + 1, Math.max(open + 1, e - 1)); return e; };
    while (i < n) {
      const c = t[i];
      if (verbatim) {
        if (c === '"') { if (t[i + 1] === '"') { i += 2; continue; } return done(i + 1); }
      } else {
        if (c === '\\') { i += 2; continue; }
        if (c === '"') return done(i + 1);
        if (c === '\n') return done(i);
      }
      if (interp && c === '{') { if (t[i + 1] === '{') { i += 2; continue; } i = code(i + 1, true); continue; }
      i++;
    }
    return done(i);
  };
  const code = (i, hole) => {
    let depth = 0;
    while (i < n) {
      const c = t[i], d = t[i + 1];
      if (c === '/' && d === '/') { let e = t.indexOf('\n', i); if (e < 0) e = n; blank(i, e); i = e; continue; }
      if (c === '/' && d === '*') { let e = t.indexOf('*/', i + 2); e = e < 0 ? n : e + 2; blank(i, e); i = e; continue; }
      if (c === '\'') { const m = /^'(?:\\.[^']*|[^'\\\n])'/.exec(t.slice(i, i + 12)); if (m && strings) blank(i + 1, i + m[0].length - 1); i += m ? m[0].length : 1; continue; }
      if (c === '"') { i = str(i, false, false); continue; }
      if (c === '@' && d === '"') { i = str(i + 1, true, false); continue; }
      if (c === '$' && d === '"') { i = str(i + 1, false, true); continue; }
      if ((c === '$' && d === '@' || c === '@' && d === '$') && t[i + 2] === '"') { i = str(i + 2, true, true); continue; }
      if (hole) { if (c === '{') depth++; else if (c === '}') { if (depth === 0) return i + 1; depth--; } }
      i++;
    }
    return i;
  };
  code(0, false);
  return out.join('');
};
/* the open preprocessor regions at a position: a stack of #if conditions (read on the comment-masked text) */
const regionsAt = (src, pos) => {
  const st = [];
  for (const m of src.slice(0, pos).matchAll(/^[^\S\r\n]*#[^\S\r\n]*(if|elif|else|endif)\b(.*)$/gm)) {
    if (m[1] === 'if') st.push(m[2].trim());
    else if (m[1] === 'endif') st.pop();
    else { st.pop(); st.push('#' + m[1] + ' ' + m[2].trim()); }
  }
  return st;
};
/* the brace-matched block that follows `sig`: found on the string-blanked mask, returned from the comment mask (same length) */
const span = (code, bare, sig, from = 0) => {
  const at = bare.indexOf(sig, from); if (at < 0) return { at: -1, end: -1, text: '' };
  const o = bare.indexOf('{', at + sig.length); if (o < 0) return { at, end: -1, text: '' };
  let d = 0;
  for (let k = o; k < bare.length; k++) { if (bare[k] === '{') d++; else if (bare[k] === '}' && --d === 0) return { at, open: o, end: k + 1, text: code.slice(o, k + 1) }; }
  return { at, end: -1, text: '' };
};

const LAUNCH_F = 'Spixi/Pages/Launch/LaunchPage.xaml.cs', APP_F = 'Spixi/App.xaml.cs', RULES_F = 'Spixi/Utils/DefaultsRules.cs',
  FLAGS_F = 'Spixi/Utils/SpixiFlags.cs';

/* the texts of the change */
const CALL = 'DefaultsRules.writeNewAccount(SpixiFlags.DefaultAppLockOn, SpixiFlags.DefaultPayConfirmOn, SPayments.paymentAuthSupported(), SPayments.PAYMENT_AUTH_PREF);';
const CALL_LINE = CALL + '   // ★ defaultsb (#1750)';
const REMOVE_LOCK = 'Preferences.Default.Remove("lockenabled");';
const LOCK_SIG = 'public bool isLockEnabled()';
const LOCK_NEW = '{ return DefaultsRules.lockEnabledStored(); }';
const LOCK_OLD = '{ bool locked = false; if (Preferences.Default.ContainsKey("lockenabled")) { locked = (bool)Preferences.Default.Get("lockenabled", false); } return locked; }';   // the base's body (the scratch check of the frozen hashes read it; d10 compares it with DefaultsRules)
const GRACE_NEW = 'bool withinGrace = DefaultsRules.withinGrace(sinceBackground.TotalSeconds, SpixiFlags.LockDelayOneMinute);';
const CONST_OLD = 'private const double LOCK_GRACE_SECONDS = 5;';
const RESUME_SIG = 'protected override void OnResume()';
/* ★ #46 round 1 (R1-2): the ONE statement of App.onUnlock — a verified unlock clears the leaving stamp (d13) */
const UNLOCK_SIG = 'public void onUnlock(object sender, EventArgs e)';
const UNLOCK_NEW = 'backgroundedDate = DefaultsRules.stampAfterUnlock(backgroundedDate, SpixiFlags.LockDelayOneMinute);';
const UNLOCK_LINE = UNLOCK_NEW + '   // ★ defaultsb (#1750): a verified unlock clears the leaving stamp';
const UNLOCK_PREV = 'unlockedDate = DateTime.Now;';
const UNLOCK_GUARD = '{ if (!S16SecRules.unlockReleases(e)) { Logging.error("onUnlock: not a verified unlock - the lock stays"); return; } isLockScreenActive = false; ';
const UNLOCK_BODY = UNLOCK_GUARD + UNLOCK_PREV + ' ' + UNLOCK_NEW + ' unlockedMono = LockClockRules.nowMs(); backgroundedMono = LockClockRules.keepTwin(backgroundedDate, backgroundedMono); SpixiContentPage.hidePrivacyShield(); pauseLock = null; pendingForegroundAuth = null; UIHelpers.refreshAppRequests = true; }';   // ★ lockb re-base (2026-11-23): + the two twin statements directly after the stampAfterUnlock statement (after the verified-unlock guard); the base's eight statements + the defaultsb one are unchanged and in their order
const STAMP_SIG = 'public static DateTime? stampAfterUnlock(DateTime? stamp, bool oneMinute)';

/* App.xaml.cs reduced to "everything but the four edits". The body of isLockEnabled, the ONE `bool withinGrace = …;` statement and
   the FIRST `backgroundedDate = DefaultsRules.stampAfterUnlock(…);` statement (★ #46 round 1, R1-2; the base has none, so the cut
   changes nothing there) are cut out WHATEVER they say (d4 / d5 / d13 hold what they say and where), so that a change inside them
   is red on its own key and a change anywhere else is red on d6 / d7; `now` = false also takes the base's LOCK_GRACE_SECONDS
   declaration out. Exported: the two frozen
   APP hashes below are this function over `git show 14ae57f2:Spixi/App.xaml.cs` (now = false). */
const GRACE_CUT = /bool withinGrace = [^;]*;/g;
const UNLOCK_CUT = /backgroundedDate = DefaultsRules\.stampAfterUnlock\([^;]*; /;   // not global: ONE statement goes, a second one stays in the hash
export const appViews = (text, now) => {
  const code = mask(text.replace(/^\uFEFF/, '')), bare = mask(text.replace(/^\uFEFF/, ''), true);
  const resume = span(code, bare, RESUME_SIG);
  const lock = span(code, bare, LOCK_SIG);
  const unlock = span(code, bare, UNLOCK_SIG);
  const resumeN = norm(resume.text);
  const fileN = norm(code);
  const one = (t, x) => count(t, x) === 1;
  const lockOk = lock.end > 0 && one(bare, LOCK_SIG);
  let rest = lockOk ? norm(code.slice(0, lock.open) + '<LOCK>' + code.slice(lock.end)).replace(GRACE_CUT, '<GRACE>').replace(UNLOCK_CUT, '') : '<<NO isLockEnabled>>';
  if (!now) rest = rest.replace(CONST_OLD + ' ', '');
  return {
    found: resume.text.length > 0 && one(fileN, RESUME_SIG) && lockOk,
    lockBody: norm(lock.text),
    graceCuts: (fileN.match(GRACE_CUT) || []).length,
    graceCutsInResume: (resumeN.match(GRACE_CUT) || []).length,
    oneConst: now ? count(fileN, 'LOCK_GRACE_SECONDS') === 0 : one(fileN, CONST_OLD),
    resumeRest: sha(resumeN.replace(GRACE_CUT, '<GRACE>')),
    fileRest: sha(rest),
    lockAt: lock.at, resumeAt: resume.at, code, bare, fileN, resumeN,
    unlockFound: unlock.end > 0 && one(bare, UNLOCK_SIG),
    unlockN: norm(unlock.text),
    unlockCuts: (fileN.match(new RegExp(UNLOCK_CUT.source, 'g')) || []).length,
  };
};

/* FROZEN from the base 14ae57f2 (see the header; launchBytes: 14ae57f2 + fixb4, re-based) */
const BASE = {
  launchBytes: '6620c6012a1912317b612fb6b8e7951f06fc6cd9a5305e90b86301a6ffb2cb54',   /* re-based after its diff: the picked file is read by AuditRules.readAll */   /* re-based after its diff: a new or restored account starts with the automatic download of photos Off; one comment */   /* re-based by train13: the comments behind the three ChatMediaStore.wipe(); token-equal says EQUAL (was d823fe6af6f9…) */   /* re-based by clean3: comments only in LaunchPage.xaml.cs, no code token (`node scripts/quality/token-equal.mjs` says RESULT EQUAL); before it: */   /* re-based by revfix8 after its diff: the two English texts beside the restore question, one comment */   /* re-based by revfix10 after `git diff 6a5da47d`: one call, BackupPage.forgetDate(), on the line of the wallet file's move */   /* re-based by revfix3 after `git diff 961ab2d4 -- Spixi/Pages/Launch/LaunchPage.xaml.cs`: the old-account question and its calls, goHome, the retry view's second try (pins-revfix3); applyRestorePrefs and the create body's preference lines unchanged; before it: */   /* ★ fixb4 review round 1 re-base (2026-11-22): d51b3eb4… → 0cd5610a… after a look at the diff (+5 lines, 0 deleted, all in pushNewAccountPageDefaults: the mirror write behind PageDefaultsRules.mirrorLoadPicturesOff and its comment; pins-fixb4/b-defaults b3 / b5) */   // LaunchPage.xaml.cs, the exact bytes (a BOM) — ★ fixb4 re-base (2026-11-22): a8e3754b… (14ae57f2) → d51b3eb4… after a look at `git diff -- Spixi/Pages/Launch/LaunchPage.xaml.cs` (30 lines added, 0 deleted: the three `pushNewAccountPageDefaults();` call lines and the one helper method; pins-fixb4/b-defaults b1–b3 hold them)
  resumeRest: '9d5af55e982ab9af73b01239cc87b0bd26017aae96dbc8dba0b46087ea2c3ad0',   // re-based by revfix6 after `git diff 94388f93 -- Spixi/App.xaml.cs` read: OnResume starts with returnBegins(); the start copy reads each page file (PageFiles) and its dev line; pins-revfix6/a-cs holds them (was 6e510f821c8c…); before it: re-based by revfix2 after a look at `git diff ba5f58ea -- Spixi/App.xaml.cs` (5 code lines: the idle and the resume caller go through showAppLock, `if (relockIfLost()) return;` after the resume lock, the sweep ends with syncKeyCover, the failed show resets its stamp; pins-revfix2/a-cs c6, c9 hold them); previous: 121eda08bf1cf39290d7e1f013be07b9aaf2dad2aa33eacbe735aa8bd98d1378 — appViews(base, false).resumeRest — ★ lockb re-base (2026-11-23): 4c4e5345… (the base 462ba3e4) → 121eda08… = appViews(the lockb App.xaml.cs, true).resumeRest, after a look at `git diff 462ba3e4 -- Spixi/App.xaml.cs` (OnResume: + 2 read/clear statements `long? wentAwayMono = backgroundedMono; backgroundedMono = null;` after the wall read/clear, + the 4 second-clock statements after the grace statement (`bool secondClock …; long? nowMono …; long? stampMono …; if (secondClock && withinGrace) { withinGrace = LockClockRules.withinGrace(…); }`), the diag operand `+ LockClockRules.diagSuffix(secondClock, nowMono, stampMono)`, `backgroundedMono = wentAwayMono;` before the #500 re-stamp and `held.promptWindowOpens();` before `pendingForegroundAuth = held;` (inside #if ANDROID); the rest of OnResume = the base; comments masked) — pins-lockb/b-csharp b1 / b2 / b3 / b7 hold the same lines by their place and shape
  appRest: 'a885928b5d51431e8577b87da1b80b25fc61f77486f3621814bff54196a123b0',   /* re-based after its diff: the move of an old wallet file is for Spixi alone (AppEdition) */   /* re-based by revfix15 (P187): the key focus is asked at two events of the window and no more at the end of the sweep; pins-revfix15 k2 holds the lines (was fcfef911062e…) */   // re-based by revfix6 after `git diff 94388f93 -- Spixi/App.xaml.cs` read: OnResume starts with returnBegins(); the start copy reads each page file (PageFiles) and its dev line; pins-revfix6/a-cs holds them (was 84103906b397…); before it: re-based by revfix2, the same look; previous: 8cf316ab4d98962ed19c290ce9e0d9829f83fd6a404d3e001b6ca4c6e9d34d95 — re-based by idlefix item 2: the body of TaskSchedulerOnUnobservedTaskException is ONE call `UnobservedLogRules.Shared.handle(…);` in place of `Logging.error(…); Logging.flush();`; rule unchanged — after a look at `git diff 5b12266b -- Spixi/App.xaml.cs` (1 line added, 2 deleted, all inside that handler's try; pins-idlefix/b-cs c1 holds it). Previous: 689945694728993b186fe0a5489c6301467e843b57acbd7dbe10ab487160299e — ★ lockb review r2 re-base (2026-11-23, after a look at `diff -u` of the r2 tree against this one: App.xaml.cs + 3 code statements in lockOnPause — `lockPage.releaseHold("not-presented");` last in the ContinueWith handler, `LockPage? failed = pauseLock;` after the catch's log line (before `pauseLock = null;`), `failed?.releaseHold("not-presented");` last in the catch; the rest comments, masked; pins-lockb/b-csharp b10 holds them by place): 6e993fad… → 68994569…; previous: ★ lockb review r1 re-base (2026-11-23, after a look at `diff -u` of the r1 tree against this one: App.xaml.cs + 2 code statements in releaseDeferredAuth's `if (held == null)` block before its `return;` (`LockPage? up = pauseLock; if (up != null) { up.releaseHold("post-resume"); }`) and 1 in dismissPauseLock's pop-failed catch (`lp.releaseHold("pop-failed");`); the rest comments, masked; pins-lockb/b-csharp b10 holds both by place): 68545a66… → 6e993fad…; previous: appViews(base, false).fileRest — ★ lockb re-base (2026-11-23): 31be087b… (the base 462ba3e4) → 68545a66… = appViews(the lockb App.xaml.cs, true).fileRest, after a look at `git diff 462ba3e4 -- Spixi/App.xaml.cs` (57 lines added, 0 code lines deleted: the two twin field initialisers, markBackgrounded's `backgroundedMono = LockClockRules.nowMs();`, onUnlock's two twin statements after the stampAfterUnlock line, the OnResume lines of resumeRest above; one line changed: the diag operand `+ " withinGrace=" + withinGrace);` lost its `);` to the lockb suffix) — every other member = the base
  whole: {
    /* SPayments.cs: re-based by revfix13 (P179) after its diff: the answer to a request (answerRequest) and the words after a throw in a send (textAfterThrow); paymentAuthEnabled, paymentAuthSupported and confirmAndAuth unchanged; was a43f7fa14336… */
    'Spixi/Utils/SPayments.cs': '50c251fc50ae7e9f4e15c513e6734a1fa2924995ca09ebda19fd618e23d2f1cb',   /* the file of both sides (train14): the name of the payee by MemberNameRule.shown (scanfix), the words of clean11 */   /* re-based by clean11: comments only (token-equal says RESULT EQUAL, no code line moved); was a173137dba3c… */   /* re-based (small2, P180) after its diff: the answer to the sheet of a request, one body for the chat, the contact page and the wallet; paymentAuthEnabled, paymentAuthSupported and confirmAndAuth unchanged; was 38df5a8f7681… */
    'Spixi/Utils/SConfirm.cs': 'e98515ae1622e2bb6223e6e21f12dae5fe5b4bef8a61f26206fd4afe643d4ae7',   /* re-based after its diff: textsFor asks MemberNameRule.shown for the name */   // re-based by revfix8 after its diff: the owner parameter of the leave text   // re-based by clean6: comments only (token-equal says EQUAL)
    'Spixi/Platforms/Windows/SDesktopIdle.cs': '32c1fa01c17d7d561935b995487041dc6df724214b73e987c234048f89447587',   /* re-based by train13: one comment (when Windows raises OnSleep); token-equal says EQUAL (was 008747db82b5…) */
    'Spixi/Pages/Launch/LockPage.xaml.cs': '3be68b4d1add4c42a400fa4138e28d5919c99655dd49a7b591d33eb31f60c655',   /* re-based by revfix15 (P187): one line of the Windows branch of maybeAuthenticate; pins-revfix15 k2 holds it (was afd5c7ba3122…) */   /* re-based by train13: one comment; token-equal says EQUAL (was 51249e00607b…) */   // re-based by clean3: comments only in LockPage.xaml.cs, no code token (`node scripts/quality/token-equal.mjs` says RESULT EQUAL); 3656f1b5… → 51249e00…; before it: ★ lockb review r2 re-base (2026-11-23, after a look at `diff -u` of the r2 tree against this one: releaseHold's R5 call takes a third argument `authDeferred`, the fixed `why` set gains "not-presented"; the rest comments; pins-lockb/b-csharp b10 holds both): cc1d7c0f… → 3656f1b5…; previous: ★ lockb review r1 re-base (2026-11-23, after a look at `diff -u` of the r1 tree against this one: + the field `holdReleased`, R1's argument `promptWindowOpened || holdReleased`, the method `releaseHold(string why)` (R5 gate, holdReleased, revealPasswordForm, the fixed `why` set, one diag line, its own catch); pins-lockb/b-csharp b4 / b10 hold them by place): 462f1e5b… → cc1d7c0f…; previous: ★ lockb re-base (2026-11-23): 20e6d1f3… (the base 462ba3e4) → 462f1e5b… after a look at `git diff 462ba3e4 -- Spixi/Pages/Launch/LockPage.xaml.cs` (72 added, 6 deleted: the two fields, the R1 push in onLoad, the R2 push at the PROMPT, popOwnModal's R3 if/else, builtDeferred in deferAuthentication, promptWindowOpens(), sendAuthPending(), SetResultAsync's R4 if around the unchanged alert line; the deleted lines are the one `Navigation.PopModalAsync();` and the alert line + its closing brace re-indented); pins-lockb/b-csharp b4 / b5 / b7 hold the lines by their place; d8 now names the file as the lockb base, byte for byte
    'Spixi/Pages/Settings/SettingsPage.xaml.cs': '8a3294c9d30b006cb6ed0b293a1c8c1d0f99958ad94fb50e47137002764eec07',   /* re-based after its diff: the version of the About page comes through AppEdition */   /* re-based by lean3: downloadNameFromUrl stands in the base class, the calls are the same (was e38587edef64…) */   /* re-based by revfix15 (P187): Delete account empties three folders more (was 20c7b912edb0…) */   /* re-based by train13: three comments; token-equal says EQUAL (was d1b518919dc2…) */   /* re-based by clean8: comments; the work of 8 words of onNavigating in named methods (the tests and the tokens of the work are equal); the caller of the account backup takes one of three words (was b383c68d47bb…) */   /* the file of both sides (train12): re-based by revfix14: Delete account asks WipeRest for the files beside the wallet file, two calls and one comment (was 8557971cf4fa… and 9d352b34c531…) */   /* re-based (small2, P180) after its diff: Account gets the theme when it opens; was 54682b2562a7… */   // re-based by agt: SThreads.forget(null) at the three places that forget every chat, the thread of a jump, loadCleared (was 96c8adc28db1…); before it re-based by pushfix: one call at the end of the last line of wipeEverything (SPushService.forgetAccount), rule unchanged; before it f265edb15e33…: re-based by revfix3 after `git diff 961ab2d4`: the changepass branch reads the result of the one confirmed change, and the wipe's list has the side file (pins-revfix3 r5, r10), rule unchanged; before it:  macfix2 re-base: after `git diff 1e55b66d -- Spixi/Pages/Settings/SettingsPage.xaml.cs`: only the `ixian:share` branch (its statement on one line and a Mac leg before it, pins-macshare/a-share), the rule unchanged; before it: ★ fixb7 re-base (item 3, the OneSignal row out of v1): after a look at `git diff 0152059d -- Spixi/Pages/Settings/SettingsPage.xaml.cs` — 8 lines changed in place, 0 added: the cap and the seed of `pushProvider` test PushRowRules.capGiven(…, PushRowFlags.On), the ixian:notifPushProvider: branch refuses first with the switch OFF, and their comments; no reader of `lockenabled` / `paymentauth` and no other Settings row changed — the rule of d8 is unchanged; was a4bb7c0e2693…, whose note follows, word for word: ★ re-based for the Settings word on a re-present (2026-12-06, review round 2 of mediagate2): after a look at `git diff b425848b -- Spixi/Pages/Settings/SettingsPage.xaml.cs` — 1 code line changed in place, 0 lines added: onRepresentedNative's `pushIgnoredRequests();` line gains ` resendSettingsWord();` and a longer trailing comment (pins-mediagate2/a-cs k6 holds the call by its place); no reader of `lockenabled` / `paymentauth` and no Settings row changed — the rule of d8 is unchanged. Superseded 661fda2f…, whose note follows, word for word: ★ re-based for the fail-closed media word (2026-12-06): after a look at `git diff c95bba3d afa7d054 -- Spixi/Pages/Settings/SettingsPage.xaml.cs` — 4 comment lines rewritten in place (the comment above the `ixian:photoAutoDl:` branch, :1123-1126: the verb's `:0|1` bit is the user's flip or C#'s own word sent back), 0 code lines changed, 0 lines added; no reader of `lockenabled` / `paymentauth` and no Settings row changed — the rule of d8 is unchanged. Superseded f6429144…, whose note follows, word for word: ★ re-based for the media word in the Settings page (2026-12-03, base a522c5c6): re-based after a look at `git diff a522c5c6 -- Spixi/Pages/Settings/SettingsPage.xaml.cs` — 2 code lines changed in place, 0 lines added: onLoad's push line gains `caps += mediaWordCap();` before the unchanged `Utils.sendUiCommand(this, "setCaps", caps);` and a trailing comment; the `ixian:photoAutoDl:` branch's `SAutoDownload.loadPictures = autoDlPictures;` is the call `writeLoadPictures(autoDlPictures);` with a trailing comment (pins-mediagate2/a-cs k1 holds both lines by their place); no reader of `lockenabled` / `paymentauth` and no lock or payment row changed — the rule of d8 is unchanged. Superseded 827a5ad7… (winstore). Previous: ★ winstore re-base (2026-12-02, after review round 1: the call moved from step 0 to step 4; 4e9645b5… superseded): re-based after a look at `git diff origin/redesign/frontend -- Spixi/Pages/Settings/SettingsPage.xaml.cs` — 1 code line changed in place (wipeEverything's step-4 line `IxianHandler.balances.Clear()` gains ` WebViewStoreWipe.run();` and a trailing comment at its end), 8 comment lines rewritten (the Windows paragraph of the step-6 comment), 0 lines added; no reader of `lockenabled` / `paymentauth` and no Settings row changed — the rule of d8 is unchanged (pins-winstore/a-store w7 holds the new line by its place). Superseded bd2192a7… (fixb6). Previous: ★ fixb6 re-base (item 3): re-based after a look at `git diff e3d69266 -- Spixi/Pages/Settings/SettingsPage.xaml.cs` — 4 lines changed in place, 0 added, all inside `#if SPIXI_DEV_COEXIST` (the dev seed: handleDevSeedVerb's Task.Run → SDevSeedGuard.Shared.tryStart, the result returned to the guard, the failure word, and the onLoad setDevSeed push → `SDevSeedGuard.Shared.watch(s => Utils.sendUiCommand(this, "setDevSeed", s)) ?? SDevSeed.status()`); no reader of `lockenabled` / `paymentauth` and no Settings row changed. Superseded 1a4a7b06… (the base) and 94b7cec4… (before review round 2)   /* re-based by revfix12 (P172) after `git diff 03c70198`: the wipe lines log a type, the memory and cache steps of SettingsPage.Forget.cs, the voice bar of an open chat; was f23a5bcf9588… */
  },
};

/* ★ #46 round 2 (d14): FROZEN — `sha256sum Spixi/Utils/DefaultsRules.cs` of the file as it stood when d14 was written (no BOM, no CR: raw bytes). A new
   value goes in only after a look at the diff of the file. */
const RULES_WHOLE = '8317febc26f26808e9967110d030fa32e1b54a378651218ceac11ab483add3cf';   // ★ applockoff re-base (ruling 2558), after a look at `git diff e8b9ac15 -- Spixi/Utils/DefaultsRules.cs`: + appLockSwitch (one expression line, its three comment lines), the header line of DefaultAppLockOn; was 3184bb273b18…   // re-based by clean6: comments only (token-equal says EQUAL)

/* name → file → count, over the comment-masked code of every C# file of Spixi/ (whole words; a name inside a string counts) */
const NAMES = {
  writeNewAccount: { [LAUNCH_F]: 2, [RULES_F]: 1 },                       // the two call sites; the declaration
  lockEnabledStored: { [APP_F]: 1, [RULES_F]: 1 },
  withinGraceCall: { [APP_F]: 1, 'Spixi/Utils/LockClockRules.cs': 2 },    // `DefaultsRules.withinGrace(` (counted as text); ★ lockb re-base (2026-11-23): + the two calls of LockClockRules.withinGrace (step 1, the wall rule; step 5, the second-clock difference) — pins-lockb/b-csharp b8 holds the file
  stampAfterUnlock: { [APP_F]: 1, [RULES_F]: 1 },                         // ★ #46 r1 (R1-2): ONE caller (App.onUnlock); the declaration
  DefaultsRules: { [APP_F]: 3, [LAUNCH_F]: 2, [FLAGS_F]: 2, [RULES_F]: 1, 'Spixi/Utils/LockClockRules.cs': 2 },   // ★ applockoff: + the one call of DefaultsRules.appLockSwitch in SpixiFlags.init   // ★ lockb re-base (2026-11-23): + the same two calls in LockClockRules.cs
  DefaultAppLockOn: { [LAUNCH_F]: 2, [FLAGS_F]: 3 },                      // the two reads; the property, its compute, the [FLAGS] argument
  appLockSwitch: { [FLAGS_F]: 1, [RULES_F]: 1 },                          // ★ applockoff: ONE caller (SpixiFlags.init); the declaration
  DefaultPayConfirmOn: { [LAUNCH_F]: 2, [FLAGS_F]: 3 },
  LockDelayOneMinute: { [APP_F]: 3, [FLAGS_F]: 3 },                       // the grace statement (d5) and the unlock statement (d13); ★ lockb re-base (2026-11-23): + the argument of the second-clock `LockClockRules.withinGrace(…, SpixiFlags.LockDelayOneMinute)` call in OnResume (d5)
  DefaultAppLockOnKey: { [FLAGS_F]: 2 },                                  // declared + read; nothing stores it
  DefaultPayConfirmOnKey: { [FLAGS_F]: 2 },
  LockDelayOneMinuteKey: { [FLAGS_F]: 2 },
  flagDefaultAppLockOn: { [FLAGS_F]: 1 },
  flagDefaultPayConfirmOn: { [FLAGS_F]: 1 },
  flagLockDelayOneMinute: { [FLAGS_F]: 1 },
  LOCK_GRACE_SECONDS: {},
  GraceSecondsOld: { [RULES_F]: 2 },
  GraceSecondsNew: { [RULES_F]: 2 },
  graceSeconds: { [RULES_F]: 2 },
  LockKey: { [RULES_F]: 4 },                                              // the constant, ContainsKey, Get, Set
  lockenabled: { [LAUNCH_F]: 2, 'Spixi/Pages/Settings/SettingsPage.xaml.cs': 3, [RULES_F]: 1 },   // the base's five + the ONE constant
  PAYMENT_AUTH_PREF: { [LAUNCH_F]: 2, 'Spixi/Pages/Settings/SettingsPage.xaml.cs': 2, 'Spixi/Utils/SPayments.cs': 2 },   // the base's four + the two call sites
  paymentauth: { 'Spixi/Utils/SPayments.cs': 1 },
};
const KEY_STRINGS = ['flagDefaultAppLockOn', 'flagDefaultPayConfirmOn', 'flagLockDelayOneMinute'];

export default async function (h) {
  const { ok, root, readdirSync, existsSync, join } = h;
  const exact = (f) => (existsSync(join(root, f)) ? readBytes(join(root, f)) : Buffer.alloc(0));
  const text = (f) => exact(f).toString('utf8').replace(/^﻿/, '');
  const F = (o) => Object.entries(o).filter(([, v]) => v !== true).map(([k]) => k);
  const walk = (dir, keep, skipTop, out = [], top = true) => {
    if (!existsSync(join(root, dir))) return out;
    for (const e of readdirSync(join(root, dir), { withFileTypes: true })) {
      const rel = dir + '/' + e.name;
      if (e.isDirectory()) { if (!(top && skipTop.includes(e.name.toLowerCase()))) walk(rel, keep, skipTop, out, false); }
      else if (keep.test(e.name)) out.push(rel);
    }
    return out;
  };

  /* ───────────────────────── d1 · d2 — the two call sites ───────────────────────── */
  const launchRaw = text(LAUNCH_F);
  const lCode = mask(launchRaw), lBare = mask(launchRaw, true);
  const lN = norm(lCode);
  const MADE = 'if (makeWallet(replaceOld, pass, out bool nothingChanged))';   // re-based (revfix3): the new account can also go over an old one (LaunchPage.OldAccount.cs)
  const create = span(lCode, lBare, MADE);
  const restore = span(lCode, lBare, 'private static void applyRestorePrefs(string pass)');
  const createN = norm(create.text), restoreN = norm(restore.text);
  const rawLines = launchRaw.split('\n');
  const callLines = rawLines.map((l, i) => [l, i]).filter(([l]) => l.includes('writeNewAccount'));
  const siteAt = [lCode.indexOf(CALL), lCode.lastIndexOf(CALL)];
  const d1 = {
    found: launchRaw.length > 0 && create.text.length > 0 && restore.text.length > 0
      && count(lBare, MADE) === 1 && count(lBare, 'private static void applyRestorePrefs(string pass)') === 1,
    twoStatements: count(lN, CALL) === 2 && words(lCode, 'writeNewAccount') === 2,
    exactLines: callLines.length === 2 && callLines.every(([l]) => l.trim() === CALL_LINE),
    rightAfterTheRemove: callLines.length === 2 && callLines.every(([, i]) => i > 0 && rawLines[i - 1].trim() === REMOVE_LOCK)
      && count(lN, REMOVE_LOCK + ' ' + CALL) === 2 && count(lN, REMOVE_LOCK) === 2,
    inCreate: count(createN, CALL) === 1 && (createN.includes(REMOVE_LOCK + ' ' + CALL + ' Preferences.Default.Remove("walletpass");')
      || createN.includes(REMOVE_LOCK + ' ' + CALL + ' pushNewAccountPageDefaults(); Preferences.Default.Remove("walletpass");')),   // ★ fixb4 re-base (2026-11-22): fixb4's ONE call may follow directly (pins-fixb4/b-defaults b1)
    inRestore: count(restoreN, CALL) === 1 && restoreN.startsWith('{ ' + REMOVE_LOCK + ' ' + CALL + ' Preferences.Default.Set("backupReminderTimestamp", Clock.getTimestamp().ToString());'),
    fixedArguments: !/writeNewAccount\((?!SpixiFlags\.DefaultAppLockOn, SpixiFlags\.DefaultPayConfirmOn, SPayments\.paymentAuthSupported\(\), SPayments\.PAYMENT_AUTH_PREF\);)/.test(lN),
    outsideEveryIf: siteAt[0] > 0 && siteAt[1] > siteAt[0] && regionsAt(lCode, siteAt[0]).length === 0 && regionsAt(lCode, siteAt[1]).length === 0,
  };
  ok(F(d1).length === 0,
    '★ defaultsb d1 sites: LaunchPage.xaml.cs holds the call `' + CALL + '` exactly TWICE, each ONE statement on its own line directly after the `Preferences.Default.Remove("lockenabled");` line — in the create body (`if (Node.generateWallet(pass))`, before `Remove("walletpass")`) and as the second statement of applyRestorePrefs (the A-13 boundary: after the wallet verified); the four arguments are the two switches, SPayments.paymentAuthSupported() and the constant SPayments.PAYMENT_AUTH_PREF — no WebView value, no password; outside every `#if` — failing: ' + JSON.stringify(F(d1)));

  const cutLines = healBack(rawLines.join('\n')).split('\n').filter((l) => l.trim() !== CALL_LINE);   // avatarheal re-base: its three lines, one behind each ChatMediaStore.wipe(), go out first (pins-avatarheal/a-cs h1 holds it)
  const launchBack = Buffer.concat([exact(LAUNCH_F).subarray(0, 3).equals(Buffer.from([0xEF, 0xBB, 0xBF])) ? Buffer.from([0xEF, 0xBB, 0xBF]) : Buffer.alloc(0), Buffer.from(cutLines.join('\n'), 'utf8')]);
  const d2 = {
    twoLinesOut: rawLines.length - cutLines.length === 5,
    sameBytesAsBase: sha(launchBack) === BASE.launchBytes,
  };
  ok(F(d2).length === 0,
    '★ defaultsb d2 sitesRest: Spixi/Pages/Launch/LaunchPage.xaml.cs with its two inserted lines (and the three of avatarheal) taken out is the base file BYTE FOR BYTE (SHA-256 of the exact bytes at 14ae57f2 + the fixb4 helper and its three call lines, the #1634 re-base): nothing moved, nothing else changed — the wipe of the old keys, the password store, the verify-before-write order of both restore paths — failing: ' + JSON.stringify(F(d2)) + ' got ' + sha(launchBack));

  /* ───────────────────────── d3 — who names what ───────────────────────── */
  const csFiles = walk('Spixi', /\.cs$/i, ['bin', 'obj']);
  const got = {};
  for (const n of Object.keys(NAMES)) got[n] = {};
  for (const f of csFiles) {
    const c = mask(text(f));
    for (const n of Object.keys(NAMES)) {
      const k = n === 'withinGraceCall' ? count(c, 'DefaultsRules.withinGrace(') : words(c, n);
      if (k) got[n][f] = k;
    }
  }
  const same = (a, b) => JSON.stringify(Object.entries(a).sort()) === JSON.stringify(Object.entries(b).sort());
  const wrongNames = Object.keys(NAMES).filter((n) => !same(NAMES[n], got[n]));
  const webFiles = [...walk('src', /\.(html|js|mjs|css|json)$/i, ['node_modules']), ...walk('Spixi/Resources/Raw/html', /\.(html|js|mjs|css|json)$/i, [])];
  const leaked = webFiles.filter((f) => { const t = exact(f).toString('utf8'); return KEY_STRINGS.some((k) => t.includes(k)); });
  const d3 = {
    walked: csFiles.length > 100 && csFiles.includes(LAUNCH_F) && csFiles.includes(APP_F) && csFiles.includes(RULES_F) && csFiles.includes(FLAGS_F),
    exactTable: wrongNames.length === 0,
    webWalked: webFiles.length > 20,
    keysNotInTheWebView: leaked.length === 0,
  };
  ok(F(d3).length === 0,
    '★ defaultsb d3 names: over every C# file of Spixi/ (comments masked, whole words) the names match the exact table — DefaultsRules.writeNewAccount has TWO callers (the create body, applyRestorePrefs) and no other; lockEnabledStored, DefaultsRules.withinGrace( and stampAfterUnlock are called once each (App.xaml.cs); each switch is read only at its site(s) (LockDelayOneMinute: the grace statement and the unlock statement); the three keys and their strings live only in SpixiFlags.cs (declared + read: nothing stores them); LOCK_GRACE_SECONDS is gone; `lockenabled`, PAYMENT_AUTH_PREF and `paymentauth` have no new reader or writer (no start, update or migration path writes a default); the three key strings are in no file of src/ or Spixi/Resources/Raw/html — failing: ' + JSON.stringify(F(d3))
    + ' ' + JSON.stringify(Object.fromEntries(wrongNames.map((n) => [n, got[n]]))) + (leaked.length ? ' web: ' + JSON.stringify(leaked.slice(0, 5)) : ''));

  /* ───────────────────────── d4 – d7 — App.xaml.cs ───────────────────────── */
  const appRaw = text(APP_F);
  const av = appViews(appRaw, true);
  const d4 = {
    found: av.found,
    oneDelegatingStatement: av.lockBody === LOCK_NEW && count(av.fileN, LOCK_SIG + ' ' + LOCK_NEW) === 1,
    noStoreReadLeftInApp: !/Preferences\.Default\.(ContainsKey|Get|Set|Remove)\("lockenabled"/.test(av.fileN) && !/lockenabled/.test(av.fileN),
    outsideEveryIf: av.lockAt > 0 && regionsAt(av.code, av.lockAt).length === 0,
  };
  ok(F(d4).length === 0,
    '★ defaultsb d4 isLockEnabled: `public bool isLockEnabled()` in App.xaml.cs is the ONE statement `return DefaultsRules.lockEnabledStored();` (the old body moved to DefaultsRules unchanged — the harness runs it: absent = Off); the signature its nine callers use stays; App.xaml.cs names `lockenabled` nowhere else — failing: ' + JSON.stringify(F(d4)) + ' ' + JSON.stringify(av.lockBody.slice(0, 200)));

  const graceAt = av.code.indexOf('bool withinGrace =');
  const d5 = {
    found: av.found,
    oneStatement: count(av.fileN, GRACE_NEW) === 1 && count(av.resumeN, GRACE_NEW) === 1 && av.graceCuts === 1 && av.graceCutsInResume === 1,
    assignedOnce: (norm(av.bare).match(/(?<![A-Za-z0-9_.])withinGrace\s*(?:[-+*/|&^]?=)(?!=)/g) || []).length === 2   // string contents blanked: the log text `" withinGrace="` is no assignment
      && count(av.resumeN, 'if (secondClock && withinGrace) { withinGrace = LockClockRules.withinGrace(sinceBackground.TotalSeconds, nowMono, stampMono, SpixiFlags.LockDelayOneMinute); }') === 1
      && count(av.resumeN, GRACE_NEW + ' bool secondClock = LockbFlags.SecondClock; long? nowMono = secondClock ? LockClockRules.nowMs() : null; long? stampMono = wentAway.HasValue ? wentAwayMono : unlockedMono; if (secondClock && withinGrace) {') === 1,   // ★ lockb re-base (2026-11-23): the key is `assignedOnce` still, now "the base's one assignment + the ONE lockb `if` directly after it" (it can only keep a true or turn it false; pins-lockb/b-csharp b1 holds the shape; LockClockRules.withinGrace repeats the wall rule as its first step)
    inOnResume: graceAt > av.resumeAt && av.resumeAt > 0,
    outsideEveryIf: graceAt > 0 && regionsAt(av.code, graceAt).length === 0,
    constGone: av.oneConst,
    measuredFromTheBackground: av.resumeN.includes('TimeSpan sinceBackground = wentAway.HasValue ? (DateTime.Now - wentAway.Value) : sinceUnlock; ' + GRACE_NEW),
  };
  ok(F(d5).length === 0,
    '★ defaultsb d5 grace: OnResume holds the ONE statement `' + GRACE_NEW + '` right after `sinceBackground` is read (the absence since the app LEFT, #496), outside every `#if`; withinGrace is assigned nowhere else and LOCK_GRACE_SECONDS is gone — the bound (60 s with the switch, 5 s without, never a negative absence) is DefaultsRules.withinGrace, run by the harness; it only says whether a lock that is already up needs an auth (L157) — failing: ' + JSON.stringify(F(d5)));

  const d6 = { found: av.found && av.graceCutsInResume === 1, restOfOnResume: av.resumeRest === BASE.resumeRest };
  ok(F(d6).length === 0,
    '★ defaultsb d6 onResumeRest: the body of App.OnResume with the one grace statement taken out equals the base body with ITS one statement taken out (comments masked, whitespace collapsed; SHA-256 against 14ae57f2) — the stamp read once and cleared, the fall back to sinceUnlock, dismissPauseLock only within the grace or an own-intent return, the #500 re-stamp when the lock stays up, the deferred prompt, presentAppLock: all the base\'s — failing: ' + JSON.stringify(F(d6)) + ' got ' + av.resumeRest);

  const d7 = { found: av.found && av.graceCuts === 1, restOfTheFile: av.fileRest === BASE.appRest };
  ok(F(d7).length === 0,
    '★ defaultsb d7 appRest: the WHOLE App.xaml.cs with isLockEnabled\'s body, the one grace statement, the ONE unlock statement of d13 and the LOCK_GRACE_SECONDS declaration taken out equals the base the same way (comments masked, whitespace collapsed; SHA-256 against 14ae57f2) — App() (the cold start always locks when the lock is on), markBackgrounded, the rest of onUnlock, lockOnPause, lockOnIdle, dismissPauseLock, OnSleep and every other member are the base\'s — failing: ' + JSON.stringify(F(d7)) + ' got ' + av.fileRest);

  /* ───────────────────────── d13 — ★ #46 round 1 (R1-2): the ONE statement of App.onUnlock ───────────────────────── */
  const unlockAt = av.code.indexOf(UNLOCK_NEW);
  const appLines = appRaw.split('\n');
  const stampLines = appLines.map((l, i) => [l, i]).filter(([l]) => l.includes('stampAfterUnlock'));
  const stampWrites = (norm(av.bare).match(/(?<![A-Za-z0-9_])backgroundedDate\s*(?:[-+*/|&^?]{0,2}=)(?!=)/g) || []).length;
  const d13 = {
    found: av.found && av.unlockFound,
    oneStatement: count(av.fileN, UNLOCK_NEW) === 1 && count(av.unlockN, UNLOCK_NEW) === 1 && av.unlockCuts === 1 && words(av.code, 'stampAfterUnlock') === 1,
    exactLine: stampLines.length === 1 && stampLines[0][0].trim() === UNLOCK_LINE,
    directlyAfterTheUnlockTime: stampLines.length === 1 && stampLines[0][1] > 0 && appLines[stampLines[0][1] - 1].trim() === UNLOCK_PREV
      && count(av.unlockN, UNLOCK_PREV + ' ' + UNLOCK_NEW) === 1 && count(av.unlockN, UNLOCK_PREV) === 1,
    afterTheVerifiedGuard: av.unlockN.startsWith(UNLOCK_GUARD + UNLOCK_PREV + ' ' + UNLOCK_NEW) && count(av.unlockN, 'return;') === 1
      && av.unlockN.indexOf('S16SecRules.unlockReleases(e)') > 0 && av.unlockN.indexOf('S16SecRules.unlockReleases(e)') < av.unlockN.indexOf(UNLOCK_NEW),
    wholeBody: av.unlockN === UNLOCK_BODY,
    outsideEveryIf: unlockAt > 0 && regionsAt(av.code, unlockAt).length === 0,
    stampWrittenAtFiveSites: stampWrites === 5,
  };
  ok(F(d13).length === 0,
    '★ defaultsb d13 unlock (#46 round 1, R1-2): App.onUnlock holds the ONE inserted statement `' + UNLOCK_NEW + '` on its own line directly after `unlockedDate = DateTime.Now;` — AFTER the `if (!S16SecRules.unlockReleases(e)) { … return; }` guard, so only a VERIFIED unlock clears the leaving stamp (a lock that stays up keeps it: the #500 re-stamp of OnResume, d6); outside every `#if`; the whole body is the base\'s eight statements plus that one; `backgroundedDate` is written at five sites and no other (the field, markBackgrounded, OnResume\'s clear and re-stamp, this one); the rule itself (`oneMinute ? null : stamp`: switch off = the stamp is kept, the old path) is d10 and the harness — failing: ' + JSON.stringify(F(d13)) + ' writes=' + stampWrites + ' ' + JSON.stringify(av.unlockN.slice(0, 420)));

  /* ───────────────────────── d8 — the files this batch must not touch ───────────────────────── */
  const moved = Object.keys(BASE.whole).filter((f) => sha(exact(f)) !== BASE.whole[f]);
  ok(moved.length === 0,
    '★ defaultsb d8 untouched: SPayments.cs, SConfirm.cs, SDesktopIdle.cs, LockPage.xaml.cs and SettingsPage.xaml.cs are byte-identical to the base (SHA-256 of the exact bytes at 14ae57f2, or of a re-based copy whose reason the pin names: LockPage.xaml.cs, SettingsPage.xaml.cs): no reader of `lockenabled` / `paymentauth`, no lock page, no payment confirm and no Settings row changed — an existing account keeps its behaviour — changed: ' + JSON.stringify(moved.map((f) => f + ' ' + sha(exact(f)))));

  /* ───────────────────────── d9 · d10 — DefaultsRules.cs ───────────────────────── */
  const rulesRaw = text(RULES_F);
  const rCode = mask(rulesRaw), rBare = mask(rulesRaw, true);
  const rN = norm(rCode);
  const prefCalls = (rN.match(/Preferences\.Default\.\w+\([^;]*;/g) || []).sort();
  const d9 = {
    found: rulesRaw.length > 0,
    noRiskyWordAnywhere: !/ixian:|sendUiCommand|SecureStorage|WalletPassStore|walletpass|timer|Task|Thread/i.test(rulesRaw),
    noBridgeClockOrWaitInCode: !/executeUiCommand|EvaluateJavaScript|WebView|\bawait\b|\basync\b|Delay|Sleep|Stopwatch|DateTime|Clock|Environment\.|File\.|Directory\.|System\.IO|Reflection|typeof|dynamic\b/.test(rN.replace(STAMP_SIG, '<STAMP>')),
    dateTimeOnlyAsTheStampType: count(rN, STAMP_SIG) === 1 && count(rN, 'DateTime') === 2 && !/DateTime\s*\./.test(rN),   // ★ #46 r1 (R1-2): the TYPE in the one signature; no member (Now, UtcNow …) is read
    usings: JSON.stringify((rCode.match(/^\s*using\s+[^;]+;/gm) || []).map((u) => norm(u)).sort()) === JSON.stringify(['using IXICore.Meta;', 'using Microsoft.Maui.Storage;', 'using System;']),
    onlyTheFourPreferenceCalls: JSON.stringify(prefCalls) === JSON.stringify([
      'Preferences.Default.ContainsKey(LockKey)) { locked = (bool)Preferences.Default.Get(LockKey, false);',
      'Preferences.Default.Set(LockKey, true);',
      'Preferences.Default.Set(payKey, true);']) && count(rN, 'Preferences.') === 4,
    noDirective: !/^\s*#/m.test(rCode),
    noAttribute: !rBare.includes('['),   // ★ #46 r2 (MAJOR-1): no `[` in the code (strings blanked) = no attribute, e.g. [Conditional(…)] above a member; a second net beside d14
    oneClass: count(rN, 'public static class DefaultsRules') === 1 && count(rN, 'class ') === 1 && /^using IXICore\.Meta; using Microsoft\.Maui\.Storage; using System; namespace SPIXI \{ public static class DefaultsRules \{/.test(rN),
  };
  ok(F(d9).length === 0,
    '★ defaultsb d9 rulesClean: Spixi/Utils/DefaultsRules.cs — its RAW text (comments included) holds no `ixian:`, sendUiCommand, SecureStorage, WalletPassStore, walletpass, timer, Task or Thread; its code holds no bridge, clock, wait, file or reflection word, no preprocessor line and no `[` at all (no attribute: a `[Conditional(…)]` above a member would compile its calls away — #46 round 2) (`DateTime` only as the type, twice, in the one signature of stampAfterUnlock — no member of it is read); the usings are exactly System, IXICore.Meta, Microsoft.Maui.Storage; it calls Preferences only as ContainsKey(LockKey) / Get(LockKey, false) (the reader) and Set(LockKey, true) / Set(payKey, true) (the two FIXED defaults) — no Remove, no Clear, no other key, nothing from a WebView — failing: ' + JSON.stringify(F(d9)) + ' ' + JSON.stringify(prefCalls));

  const body = (sig) => norm(span(rCode, rBare, sig).text);
  const WRITE = '{ bool lockWritten = false; bool payWritten = false; '
    + 'if (appLockOn) { try { Preferences.Default.Set(LockKey, true); lockWritten = true; } catch (Exception ex) { Logging.warn("[DEFAULTS] applock write failed (" + ex.GetType().Name + ")"); } } '
    + 'if (payConfirmOn && paySupported) { try { Preferences.Default.Set(payKey, true); payWritten = true; } catch (Exception ex) { Logging.warn("[DEFAULTS] pay write failed (" + ex.GetType().Name + ")"); } } '
    + 'Logging.info("[DEFAULTS] new account: applock=" + (lockWritten ? "1" : "0") + " pay=" + (payWritten ? "1" : "0")); }';
  const d10 = {
    constants: count(rN, 'public const string LockKey = "lockenabled";') === 1 && count(rN, 'public const double GraceSecondsOld = 5;') === 1 && count(rN, 'public const double GraceSecondsNew = 60;') === 1,
    lockEnabledStored: body('public static bool lockEnabledStored()') === '{ bool locked = false; if (Preferences.Default.ContainsKey(LockKey)) { locked = (bool)Preferences.Default.Get(LockKey, false); } return locked; }',
    theOldBodyOfApp: LOCK_OLD.split('"lockenabled"').join('LockKey') === '{ bool locked = false; if (Preferences.Default.ContainsKey(LockKey)) { locked = (bool)Preferences.Default.Get(LockKey, false); } return locked; }',
    graceSeconds: body('public static double graceSeconds(bool oneMinute)') === '{ return oneMinute ? GraceSecondsNew : GraceSecondsOld; }',
    withinGrace: body('public static bool withinGrace(double secondsAway, bool oneMinute)') === '{ return secondsAway >= 0 && secondsAway <= graceSeconds(oneMinute); }',
    writeNewAccount: body('public static void writeNewAccount(bool appLockOn, bool payConfirmOn, bool paySupported, string payKey)') === WRITE,
    stampAfterUnlock: body(STAMP_SIG) === '{ return oneMinute ? null : stamp; }' && count(rN, STAMP_SIG) === 1,
    appLockSwitch: count(rN, 'public static bool appLockSwitch(bool devMode, int stored) => devMode && stored == 1;') === 1 && count(rN, 'appLockSwitch') === 1,   // ★ applockoff (ruling 2558): ON only in dev mode with a stored 1
    flagsLine: body('public static string flagsLine(bool appLock, bool pay, bool delay)') === '{ return "[FLAGS] defaultsb applock=" + (appLock ? "1" : "0") + " paydefault=" + (pay ? "1" : "0") + " lockdelay=" + (delay ? "60" : "5"); }',
    sixMembers: (rN.match(/public static [\w?]+ \w+\(/g) || []).length === 7 && count(rN, 'static ') === 8,   // the class + the seven (★ applockoff: + appLockSwitch); `DateTime?` is the one return type with a `?`
    twoInfoTwoWarn: count(rN, 'Logging.') === 3 && count(rN, 'Logging.info(') === 1 && count(rN, 'Logging.warn(') === 2,
  };
  ok(F(d10).length === 0,
    '★ defaultsb d10 rulesBodies: DefaultsRules — LockKey = "lockenabled", GraceSecondsOld = 5, GraceSecondsNew = 60; lockEnabledStored() is the old body of App.isLockEnabled() (ContainsKey, then Get(…, false): absent = Off); graceSeconds = 60 with the switch, 5 without; withinGrace = `secondsAway >= 0 && secondsAway <= graceSeconds(oneMinute)` (the old expression, the bound the only variable); stampAfterUnlock = `return oneMinute ? null : stamp;` (the switch clears the stamp, off keeps the same one — it lays none, reads no clock, unlocks nothing); writeNewAccount writes `lockenabled = true` behind appLockOn and `payKey = true` behind payConfirmOn && paySupported, each in its own try (a throw logs the exception TYPE only), then ONE fixed line of what was written; flagsLine = fixed words; six members, no other — failing: ' + JSON.stringify(F(d10)));

  /* ───────────────────────── d14 — ★ #46 round 2: DefaultsRules.cs held whole ───────────────────────── */
  const rulesHash = sha(exact(RULES_F));
  const d14 = { found: rulesRaw.length > 0, sameBytesAsFrozen: rulesHash === RULES_WHOLE };
  ok(F(d14).length === 0,
    '★ defaultsb d14 rulesWhole (#46 round 2): Spixi/Utils/DefaultsRules.cs equals the FROZEN SHA-256 of its exact bytes — any edit of the file, a comment too, re-bases this hash after a look at the diff (#1653). It closes what the text patterns of d9 / d10 could not hold: an attribute inserted above a member such as `[System.Diagnostics.Conditional("SPIXI_CSH")]` (a store build would compile the writes away, the harness defines the symbol and would not see it) and any change of a catch (the App-lock write\'s catch is not run by the harness) — failing: ' + JSON.stringify(F(d14)) + ' got ' + rulesHash);

  /* ───────────────────────── d11 — the three switches ───────────────────────── */
  const flagsRaw = text(FLAGS_F);
  const fCode = mask(flagsRaw), fBare = mask(flagsRaw, true);
  const fN = norm(fCode);
  const initS = span(fCode, fBare, 'public static void init()');
  const init = norm(initS.text);
  const iTry = init.search(/\btry \{/), iCatch = init.indexOf('catch (Exception ex)');
  const iCatchEnd = iCatch < 0 ? -1 : init.indexOf('}', iCatch) + 1;
  const inTry = (s) => count(init, s) === 1 && init.indexOf(s) > iTry && init.indexOf(s) < iCatch;
  const afterCatch = (s) => count(init, s) === 1 && iCatchEnd > 0 && init.indexOf(s) > iCatchEnd;
  const PHOTO_LINE = 'Logging.info(PhotoOpenRules.flagsLine(PhotoMediaAfterPaint, PhotoFewerFileChecks, PhotoThumbStore, VoicePeaksStore));';
  const TAIL = PHOTO_LINE + ' DefaultAppLockOn = DefaultsRules.appLockSwitch(dev, da); DefaultPayConfirmOn = S16PassRules.effectiveFlag(dev, dp); '
    + 'LockDelayOneMinute = S16PassRules.effectiveFlag(dev, dl); Logging.info(DefaultsRules.flagsLine(DefaultAppLockOn, DefaultPayConfirmOn, LockDelayOneMinute)); readPhoto1b(); readFixb4(); }';   // ★ fixb4 re-base (2026-11-22): + `readFixb4();` directly after `readPhoto1b();` (pins-fixb4/b-defaults d1)
  /* ★ merge defaultsb x photo1b (2026-11-22): the defaultsb group is now followed by EXACTLY the one statement `readPhoto1b();` (photo1b's own block call; its comment is masked) — the very last statement of init; nothing between, nothing after */
  const devPage = mask(text('Spixi/Pages/Dev/DevPage.xaml.cs')) + mask(text('Spixi/Pages/Dev/DevPage.Dev.cs'));
  const lineAt = fCode.indexOf('Logging.info(DefaultsRules.flagsLine(');
  const d11 = {
    found: init.length > 0 && iTry > 0 && iCatch > iTry,
    keys: count(fN, 'public const string DefaultAppLockOnKey = "flagDefaultAppLockOn";') === 1 && count(fN, 'public const string DefaultPayConfirmOnKey = "flagDefaultPayConfirmOn";') === 1
      && count(fN, 'public const string LockDelayOneMinuteKey = "flagLockDelayOneMinute";') === 1,
    startValueFalse: count(fN, 'public static bool DefaultAppLockOn { get; private set; } = false;') === 1 && count(fN, 'public static bool DefaultPayConfirmOn { get; private set; } = false;') === 1
      && count(fN, 'public static bool LockDelayOneMinute { get; private set; } = false;') === 1,
    localsOn: count(init, 'int da = 0, dp = 1, dl = 1;') === 1 && init.indexOf('int da = 0, dp = 1, dl = 1;') < iTry,   // ★ applockoff: da starts 0 (OFF)
    absentIsOne: inTry('da = Preferences.Default.Get(DefaultAppLockOnKey, 0);') && inTry('dp = Preferences.Default.Get(DefaultPayConfirmOnKey, 1);') && inTry('dl = Preferences.Default.Get(LockDelayOneMinuteKey, 1);'),
    computeRule: afterCatch('DefaultAppLockOn = DefaultsRules.appLockSwitch(dev, da);') && afterCatch('DefaultPayConfirmOn = S16PassRules.effectiveFlag(dev, dp);')
      && afterCatch('LockDelayOneMinute = S16PassRules.effectiveFlag(dev, dl);')
      && count(fN, 'DefaultAppLockOn = ') === 1 && count(fN, 'DefaultPayConfirmOn = ') === 1 && count(fN, 'LockDelayOneMinute = ') === 1,
    localsNotWrittenAgain: (init.match(/\b(?:da|dp|dl) = /g) || []).length === 6,   // the declaration and the read, three times
    oneLineLast: words(fN, 'DefaultsRules.flagsLine') === 1 && init.endsWith(TAIL),   // ★ fixb4 re-base (2026-11-22): a WHOLE-word count — `PageDefaultsRules.flagsLine(` (readFixb4's line) holds the old substring
    outsideEveryIf: lineAt > 0 && regionsAt(fCode, lineAt).length === 0,
    noDevControl: devPage.length > 0 && !/DefaultAppLockOn|DefaultPayConfirmOn|LockDelayOneMinute|defaultsb|paydefault|lockdelay/.test(devPage),
  };
  ok(F(d11).length === 0,
    '★ defaultsb d11 flags: SpixiFlags — flagDefaultAppLockOn / flagDefaultPayConfirmOn / flagLockDelayOneMinute (int prefs) read in init\'s try (DefaultAppLockOn: absent = 0, its local starts 0, set through DefaultsRules.appLockSwitch — ON only in dev mode with a stored 1; the other two: absent = 1, through S16PassRules.effectiveFlag — absent = ON, a stored 0 acts only in dev mode); the three start `false` (before init: the old path) and are set once after the catch, each from its own local; ONE Logging.info(DefaultsRules.flagsLine(…)) directly after the photo1a group, the LAST statement of init, outside every `#if`; no Developer-screen control — failing: ' + JSON.stringify(F(d11)) + ' …' + JSON.stringify(init.slice(-330)));

  /* ───────────────────────── d12 — the harness ───────────────────────── */
  const csproj = text('scripts/csh/csh.csproj');
  const tests = mask(text('scripts/csh/DefaultsTests.cs'));
  const TESTS = ['lock_absent_reads_off', 'lock_stored_reads_back', 'new_account_writes_both', 'switch_off_leaves_the_key_absent', 'pay_not_supported_writes_no_paymentauth',
    'writes_touch_no_other_key', 'a_failed_write_does_not_escape', 'create_after_a_wipe_writes_again', 'within_grace_bounds', 'stamp_after_unlock', 'flags_line_text', 'init_absent_lock_off_others_on',
    'init_stored_zero_acts_only_in_dev_mode', 'init_app_lock_on_only_in_dev_mode_with_a_stored_one', 'init_each_switch_its_own_key', 'call_site_arguments_end_to_end',
    'create_with_the_default_lock_absent_pay_written'];   // ★ applockoff: 17 (one renamed, two added)
  const d12 = {
    compiled: count(csproj, '<Compile Include="../../Spixi/Utils/DefaultsRules.cs" />') === 1 && count(csproj, '<Compile Include="../../Spixi/Utils/SpixiFlags.cs" />') === 1,
    seventeenTests: (tests.match(/\[TestMethod\]/g) || []).length === TESTS.length && TESTS.every((t) => new RegExp('\\[TestMethod\\]\\s*public void ' + t + '\\(\\)').test(tests)),
    testClass: /\[TestClass\]\s*public class DefaultsTests\b/.test(tests),
    realRules: !/class DefaultsRules|class SpixiFlags/.test(tests),
  };
  ok(F(d12).length === 0,
    '★ defaultsb d12 harness: scripts/csh/csh.csproj compiles the REAL Spixi/Utils/DefaultsRules.cs (and SpixiFlags.cs), and scripts/csh/DefaultsTests.cs holds its 17 tests (the reader, the two defaults, the switches off, no `paymentauth` on Windows, no other key, a failed write, a create after a wipe, the grace bounds, the stamp after an unlock, the [FLAGS] line, the three init rules, the App lock switch rule, the call-site arguments end to end, a create with the default switches) with no copy of the rules — failing: ' + JSON.stringify(F(d12)));
}
