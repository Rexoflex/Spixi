# Handoff — small1, 2026-12-27

## 0 · State
- `work/small1` on `work/train8` @ `5edb05d4`. DECISIONS #3181–#3183 (#3184–#3190 stay empty) · L466 · packet P177. No switch, no verb, no push to a page, no text. No change in Ixian-Core. Pull request 60 (`work/train8`) was merged while this batch ran (`redesign/frontend` @ `3bc28d1d`, the same tree as the base).
- **C# UNCOMPILED by the app's project:** `MainActivity.cs` (`OnCreate`), `NetworkProtocol.cs` (the case `pitData2`), `ProofStart.cs`. Details: P177, last line.
- Numbers: `smoke test CLEAN — 8595 pass` (8591 + 4) · CSH `pass=1458 fail=0` (1457 + 1) · app C# code lines 67,361 (+19) · switches 70 · breaks: 16 of 16 here, 42 of 42 of `syncfix` · gate-diff MISSING 0. Review: `docs/review-brief-small1.md` § 3.

## 1 · What is in
| Part | Files | Row |
|---|---|---|
| The theme of the phone is read again when an activity is made | `MainActivity.OnCreate` | #3181 |
| One look at the shape of a proof packet, before both readers | the case `pitData2`, `ProofStart.treeAt` | #3182 |

## 2 · For whoever comes next
- `UIHelpers.reloadAllPages` has a caller again; its long comment ("NO callers at all", "do not read this method as live code") is out of date. `SPlatformUtils.setEdgeToEdge` throws when there is no activity (caught, two warnings on this path): one test for `Instance == null` there makes it quiet. Both files were not in this batch.
- Found, not mended: a theme that changes while the app is in front is pushed to the pages, but their documents stay those of before. When Android then destroys the activity and makes a new one in the same process, the new views load the old documents: a page in the wrong theme until the next change. The place is the same: `if (Instance != null || the theme changed)`. It needs its own look at the cost, because then each new activity makes the documents again.
- With a new version of MAUI: read again who calls `IApplication.ThemeChanged()`.
- Hash pins that moved: § 1 of the review brief. A change of the head of `OnCreate` meets four of them.
- `scripts/pins-small1/run.mjs theme` cuts the handler out of `App.xaml.cs` and the head out of `OnCreate`: use it for each later change of the theme on Android.

## 3 · Owed
The walk `docs/walk-small1.md` (THEME, SYNC) · the first compile · P177 read by the backend engineer, with P175.
