# Handoff — revfix2, 2026-12-25

## 0 · State
- `work/revfix2` on `redesign/frontend` @ `ba5f58ea`. DECISIONS #2886–#2889 (#2890–#2900 stay empty) · L442–L443 · packet P160. No switch, no verb, no text. `work/ag1` (pull request 57) is not in this branch; it shares no source file with it.
- **C# UNCOMPILED: `Spixi/App.xaml.cs`, `Spixi/App.LockGuard.cs`, `Spixi/Utils/SpixiContentPage.cs`, `Spixi/Utils/SpixiContentPage.KeyCover.cs`.** `SpixiContentPage.KeyCover.cs` was compiled and EXECUTED for Windows, Android and Apple over stand-ins for the platform types (`scripts/pins-revfix2/keycover-run.mjs`). The first compile = the CI of a DRAFT pull request (not merged: the train gets ONE pull request at its end).
- **2026-12-26, the commit after `961ab2d4`:** the Apple arm did not compile (`EndEditing` is an extension method of UIKit); it is called in full now, and the stand-in has the form of the real API. Windows and Android compiled on the PC with 0 errors (this replaces the line above). Still owed: the compile of the new head for iPhone and Mac, on the PC, after the push.
- Numbers: `smoke test CLEAN — 8430 pass` · CSH `pass=1344 fail=0` · app C# code lines 66,005 (+172) · switches 67 · `size-check` PASS · `gate-diff` MISSING 0. Review: CLEAN at round 4, `docs/review-brief-revfix2.md` § 3.

## 1 · What is in
| Part | Files | Row |
|---|---|---|
| The pages under a lock take no key; the lock has the focus | `SpixiContentPage.KeyCover.cs`; its calls in `showPrivacyShield`, `hidePrivacyShield`, `pushModalLoaded`, `presentPreload`, `closeModalOverlay`, `setOverlayHost`, `App.sweepStrandedCover` | #2887 |
| The lock page keeps the keys (desktop) | `src/components/lock-shell.js`, the two bundles | #2887 |
| A lock that was not shown is tried again; the cover stays | `App.LockGuard.cs`; `lockOnIdle`, `OnResume`, the catch of `presentAppLock`; `armPrivacyShieldSafety` | #2888 |
| Rules, tests, pins | `LockGuardRules.cs`, `scripts/csh/LockGuardTests.cs`, `scripts/pins-revfix2/` (breaks and the Chromium run by hand) | |

## 2 · For whoever comes next
- **The next batch of the chain starts from this branch.** A new file that names `graceSeconds`, or any new code line in `App.xaml.cs`, moves a frozen pin (`pins-defaultsb/a-defaults` d3, d6, d7; `pins-lockb/b-csharp` b7): re-base after a look at the diff.
- `App.xaml.cs` and `SpixiContentPage.cs` may not grow (size rule R6): lock code goes into the two partial files.
- **An edit of `SpixiContentPage.KeyCover.cs` or `App.LockGuard.cs` turns pin c10 red:** run `keycover-run.mjs` and `breaks.mjs`, look at the diff, re-base the hash.
- A new lock path calls `syncKeyCover()` after it changed the state; it needs no other step. `MainThread.BeginInvokeOnMainThread` runs its action AT ONCE on the main thread: it is no "next turn". A new view over the pages that is no lock needs nothing.
- Why Enter submits on its release (desktop): L443.
- Open, small, in files that were not in this batch: `CallPage.lockUp` does not know the cover of a lock that failed to show (a ring could come back over it); the chat's own `webView.Focus()` at the end of its loading can take the first responder on iPhone / Mac under a lock.
- Not changed: a modal lock on Windows is held by MAUI's own focus trap (`WindowRootViewContainer`, 10.0.71). An older MAUI has none: read it again when the version moves.

## 3 · Owed
The walk `docs/walk-revfix2.md`: W-LOCK-OLD first, on the build of today (all steps are on the private page), then W-LOCK, W-LOCK-2, A-LOCK on the train's build · I-LOCK, M-LOCK later · the first compile · one question for Damir, in the private status doc.
