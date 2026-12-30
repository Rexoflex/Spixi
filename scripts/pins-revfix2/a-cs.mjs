/* ==== revfix2 a-cs — the app lock's key cover and the new try of a lock that was not shown (SOURCE TEXT; comment-stripped) ====
 * The rules run in the C# harness (scripts/csh/LockGuardTests.cs). This module holds the call sites that the cloud cannot compile:
 *   c1 staging  — pushModalLoaded: syncKeyCover() directly after the pointer freeze, after activePreload is set; again in its failure branch
 *                 after activePreload is null again.
 *   c2 shown    — presentPreload, in place: syncKeyCover() BEFORE the stage gets Opacity 1; then modalOverlayOp set and activePreload
 *                 dropped under one lock, then syncKeyCover() (the lock takes the focus); the finally ends every other way with one.
 *   c3 closed   — closeModalOverlay: syncKeyCover() after Opacity 0, before the 100 ms wait and before the stage leaves the tree; one in the catch.
 *   c4 cover    — showPrivacyShield calls it only for a cover that waits for a lock; hidePrivacyShield after the views are removed.
 *   c5 body     — syncKeyCover: the state is read under the lock; the lock's own stage and the opaque covers are left out; the lock gets the
 *                 focus only when it is shown and none stages; the views are given back before the focus goes back; no focus goes back under a
 *                 modal; the platform arms set exactly the values below; it calls nothing that unlocks, pops, shows or hides.
 *   c6 result   — every presentAppLock( call in App reads the result; the idle and the resume caller go through showAppLock (a new count, a false
 *                 one to retryAppLock).
 *   c7 bounded  — retryAppLock asks showAgain first, counts before it waits, tries only while locked, in the foreground and with no lock in reach;
 *                 it never clears the latch and never drops the cover.
 *   c8 belt     — the 8 s release asks holdLockCover() before hidePrivacyShield(); holdLockCover is false only when the latch is down.
 *   c9 relock   — OnResume: relockIfLost stands after the resume lock and before the guarded uncover, not on Windows; there the window that becomes active asks for the keys.
 *   c10 whole   — by SHA-256 over the code (comments and white space free): SpixiContentPage.KeyCover.cs is what keycover-run.mjs executed and the
 *                 review read, App.LockGuard.cs what the review read (it runs nowhere here). Any edit: run keycover-run.mjs and breaks.mjs again, look
 *                 at the diff, then re-base.
 * LIMITS (#1735): text, not compiled code and not a device: that WinUI, Android and UIKit do what these properties say is the walk's proof
 *   (W-LOCK, A-LOCK, the two Apple cards). An alias, reflection, a second partial or a helper with another name is not seen.
 * Deliberate breaks (#802): scripts/pins-revfix2/breaks.mjs. */
import { createHash } from 'node:crypto';

export default async function (h) {
  const { ok, root, stripCode, readFileSync, join } = h;
  const sha = (t) => createHash('sha256').update(t).digest('hex');
  const T = '★ revfix2 ';
  const norm = (t) => t.replace(/\s+/g, ' ').trim();
  const count = (t, s) => t.split(s).length - 1;
  const rd = (f) => norm(stripCode(readFileSync(join(root, f), 'utf8')));
  const row = (id, text, keys) => { const bad = Object.entries(keys).filter(([, v]) => v !== true).map(([k]) => k); return ok(bad.length === 0, T + id + ' ' + text + ' — failing: ' + JSON.stringify(bad)); };
  const cut = (t, a, b) => { const i = t.indexOf(a); if (i < 0) return ''; const j = t.indexOf(b, i + a.length); return j < 0 ? '' : t.slice(i, j); };
  const page = rd('Spixi/Utils/SpixiContentPage.cs'), kc = rd('Spixi/Utils/SpixiContentPage.KeyCover.cs'), app = rd('Spixi/App.xaml.cs'), guard = rd('Spixi/App.LockGuard.cs');
  const S = 'syncKeyCover();';

  const WHOLE = { keyCover: 'be47bea330188d64ba8551137e22d027fdb9c279058491299d17e6ace5e13b02', lockGuard: '943bec8f2b7a369854ce5882072114ce54766ef0fee75754ef92c8eb65817dba' };
  row('c10', 'KeyCover.cs is the code that was run and read, LockGuard.cs the code that was read (else: run keycover-run.mjs and breaks.mjs, look at the diff, re-base) ' + sha(kc) + ' ' + sha(guard), { keyCover: sha(kc) === WHOLE.keyCover, lockGuard: sha(guard) === WHOLE.lockGuard });

  const push = cut(page, 'public void pushModalLoaded(', 'private void presentPlainModal(');
  row('c1', 'the keys stop when a lock starts to stage, and a failed staging gives them back', {
    afterFreeze: push.includes('hostGrid.InputTransparent = true; hostGrid.CascadeInputTransparent = true; ' + S + ' } catch'),
    stateFirst: push.indexOf('activePreload = op;') > 0 && push.indexOf('activePreload = op;') < push.indexOf(S),
    failure: /activePreload = null;.*stage\.Content = null; \} catch \{ \} syncKeyCover\(\); try \{ target\.Content = targetContent;/.test(push),
    two: count(push, S) === 2,
  });

  const present = cut(page, 'private static void presentPreload(PreloadOp op, string reason)', 'private const uint ScreenSlideInMs');
  row('c2', 'shown in place: the pages are covered before the lock is seen, and the lock has the focus after', {
    order: present.includes('op.stage.InputTransparent = false; ' + S + ' op.stage.Opacity = 1; lock (preloadLock) { modalOverlayOp = op; if (activePreload == op) activePreload = null; } ' + S + ' hidePrivacyShield();'),
    everyEnd: present.includes('finally { if (op.modalMode) { try { op.hostGrid.InputTransparent = false; } catch { } lock (preloadLock) { if (activePreload == op) activePreload = null; } ' + S + ' }'),
    three: count(present, S) === 3,
  });

  const close = cut(page, 'public static bool closeModalOverlay(', 'public static void setOverlayHost(');
  row('c3', 'closed: the page gets its keys back after the lock is out of sight and before its view leaves the tree', {
    order: close.includes('op.stage.Opacity = 0; op.stage.InputTransparent = true; ' + S + ' await Task.Delay(100); op.hostGrid.Children.Remove(op.stage);'),
    stateFirst: close.indexOf('modalOverlayOp = null;') > 0 && close.indexOf('modalOverlayOp = null;') < close.indexOf(S),
    onThrow: /catch \(Exception ex\) \{ Logging\.error\([^;]*\); syncKeyCover\(\); \}/.test(close),
    staleHost: cut(page, 'public static void setOverlayHost(', 'public static SpixiContentPage? getTopOverlay(').includes('if (staleModal != null) { ' + S),
  });

  const show = cut(page, 'public static void showPrivacyShield(', 'private static void armPrivacyShieldSafety(');
  const hide = cut(page, 'public static void hidePrivacyShield(', 'public static SpixiContentPage? getParkedOverlay(');
  row('c4', 'the opaque cover stops the keys only while it waits for a lock, and gives them back when it is gone', {
    show: count(show, S) === 1 && show.includes('armPrivacyShieldSafety(); if (expectingLock) ' + S),
    hide: count(hide, S) === 1 && hide.includes('putBack = true; } ' + S + ' if (!putBack)'),
  });

  const body = cut(kc, 'internal static void syncKeyCover(bool again = false)', 'private static void holdKeys(');
  const arm = (a, b) => cut(kc, a, b);
  const win = arm('#if WINDOWS private static void coverKeysOf(', '#else #if ANDROID'), droid = arm('#else #if ANDROID', '#else private'), apple = kc.slice(kc.indexOf('#else private'));
  row('c5', 'syncKeyCover: one state, one way to cover and to give back, per platform', {
    state: body.includes('lock (preloadLock) { shown = modalOverlayOp; staging = activePreload?.modalMode == true ? activePreload : null; }')
      && body.includes('bool covered = LockGuardRules.keysCovered(shown != null || modal != null, staging != null, lockCoverWaits()), whole = true;')
      && kc.includes('private static bool lockCoverWaits() => privacyShieldForeground && privacyShields.Count > 0;') && count(page, 'if (lockCoverWaits() || modalOverlayOp != null)') === 4,
    leftOut: body.includes('View? top = staging?.stage ?? (modal == null ? shown?.stage : null);') && body.includes('if (child == top || privacyShields.Exists(s => s.view == child)) continue; try { coverKeysOf(child, keep); }'),
    focus: body.includes('if (covered || owner != null) { moveFocus(Enumerable.Reverse(grids), owner, keep, again); return; }') && body.includes('SpixiContentPage? owner = keysBelongTo(shown, staging);'),
    giveBack: body.indexOf('keyCoverHeld[view]()') > 0 && body.indexOf('keyCoverHeld[view]()') < body.indexOf('if (covered || owner != null) {') && body.includes('.ModalStack.LastOrDefault() is not LockPage) back?.Invoke();'),
    windows: win.includes('el.IsTabStop = false; return () => el.IsTabStop = true;') && win.includes('if (keyCoverBack == null && el.Equals(focused)) keyCoverBack = () => el.Focus(Microsoft.UI.Xaml.FocusState.Programmatic);')
      && win.includes('bool taken = web.Focus(Microsoft.UI.Xaml.FocusState.Programmatic); if (rest != null) rest.IsTabStop = false; if (taken) return;') && win.includes('holdKeys(panel, keep, () => { panel.IsTabStop = true; return () => panel.IsTabStop = false; });'),
    android: droid.includes('v.ImportantForAccessibility = Android.Views.ImportantForAccessibility.NoHideDescendants; v.Focusable = false;') && droid.includes('v.ImportantForAccessibility = reads; v.Focusable = focusable; v.FocusableInTouchMode = touch;'),
    apple: apple.includes('root.AccessibilityElementsHidden = true; return () => root.AccessibilityElementsHidden = hidden;') && apple.includes('}); UIKit.UIView_UITextField.EndEditing(root, true);') && apple.includes('=> owner?._webView?.Focus();'),
    nothingElse: kc.length > 0 && !/hidePrivacyShield\(|closeModalOverlay|onUnlock|isLockScreenActive|PopModalAsync|Opacity|IsVisible|sendUiCommand|EvaluateJavaScript/.test(kc),
  });

  const calls = (t) => (t.match(/[^"]presentAppLock\(/g) || []).length;
  const idle = cut(app, 'public void lockOnIdle()', 'private void sweepStrandedCover()'), resume = cut(app, 'protected override void OnResume()', 'protected override void OnSleep()');
  row('c6', 'the result of presentAppLock is read by every caller, and a false one is tried again', {
    allRead: calls(app) === 2 && count(app, 'else if (!presentAppLock("sweep-relock"))') === 1 && count(app, 'private bool presentAppLock(string cycleName)') === 1
      && calls(guard) === 2 && count(guard, '!presentAppLock(cycleName)) retryAppLock(cycleName);') === 2,
    show: guard.includes('private void showAppLock(string cycleName) { lockShowTries = 0; if (!presentAppLock(cycleName)) retryAppLock(cycleName); }'),
    idle: idle.includes(' showAppLock("idle-lock");'),
    resume: resume.includes('SLockDiag.startCycle("resume-lock"); showAppLock("resume-lock"); return; }'),
    failed: cut(app, 'private bool presentAppLock(', 'public void lockOnIdle()').includes('lastLockPresentAt = DateTime.MinValue; UIHelpers.refreshAppRequests = true; return false;'),
  });

  const retry = cut(guard, 'private void retryAppLock(', 'public bool holdLockCover('), hold = cut(guard, 'public bool holdLockCover(', 'private bool relockIfLost(');
  row('c7', 'the new try is bounded and unlocks nothing', {
    asksFirst: /^private void retryAppLock\(string cycleName\) \{ if \(!LockGuardRules\.showAgain\(lockShowTries, isLockScreenActive\)\) \{ Logging\.error\([^;]*\); return; \} lockShowTries\+\+; Task\.Delay\(LockGuardRules\.ShowAgainMs\)/.test(retry),
    guard: retry.includes('if (isLockScreenActive && isInForeground && !lockInReach() && !presentAppLock(cycleName)) retryAppLock(cycleName);'),
    noUnlock: guard.length > 0 && !/isLockScreenActive = |hidePrivacyShield|onLockPresentFailed|onUnlock|PopModal/.test(guard) && count(guard, 'lockShowTries = 0') === 2,
    reach: guard.includes('private static bool lockInReach() => SpixiContentPage.liveLockPage() != null || SpixiContentPage.isLockStaging();'),
  });

  const belt = cut(page, 'private static void armPrivacyShieldSafety(', 'public static bool hasPrivacyShield(');
  row('c8', 'the 8 s release never drops the cover while the app counts as locked', {
    asks: belt.includes('if (privacyShields.Count == 0) return; if (!App.isInForeground) { armPrivacyShieldSafety(); return; } if ((Application.Current as App)?.holdLockCover() == true) { armPrivacyShieldSafety(); return; }') && belt.indexOf('holdLockCover()') < belt.indexOf('hidePrivacyShield();') && count(belt, 'hidePrivacyShield();') === 1,
    answer: hold.trim() === 'public bool holdLockCover() { if (!lockInReach() && LockGuardRules.showAgain(lockShowTries, isLockScreenActive)) retryAppLock("cover-relock"); return isLockScreenActive; }',
  });

  const at = resume.indexOf('if (relockIfLost()) return;');
  row('c9', 'a return to an app that counts as locked with no lock there shows one', {
    rule: guard.includes('if (!locksOnBackground || !LockGuardRules.lockLost(isLockScreenActive, lockInReach(), (DateTime.Now - lastLockPresentAt).TotalSeconds, LOCK_PRESENT_GRACE_SECONDS)) return false; showAppLock("resume-relock"); return true;'),
    place: at > resume.indexOf('showAppLock("resume-lock")') && at < resume.indexOf('if (!isLockScreenActive) { SpixiContentPage.hidePrivacyShield(); }') && count(resume, 'relockIfLost()') === 1,
    windowsFocus: app.includes('window.Activated += (s, e) => Dispatcher.Dispatch(() => SpixiContentPage.syncKeyCover(true));'),
  });
}
