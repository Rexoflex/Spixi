# Handoff — pushfreeze, 2026-12-26

## 0 · State
- `work/pushfreeze` on `work/revfix10` @ `8f968b04` (a batch of the review fix train; base `redesign/frontend` @ `ba5f58ea`, which is at `7fca0591` now). Two pushes: the second one (2026-12-27, ruling 3105) takes the new push package back. DECISIONS #3091–#3097 (#3098–#3100 stay empty) · L459 · packet P171. No switch, no verb, no push to a page, no text.
- **C# UNCOMPILED by the app's project:** `SPushService.cs`, `DevPage.xaml.cs`, `PushWorker.cs`, `LogParts.cs`, `SystemBackupList.cs` (one name) and the two backup lists of Android. `SPushService.cs` and the service extension were compiled and RUN with the real .NET source of OneSignal over stand-ins.
- Numbers: `smoke test CLEAN — 8457 pass` · CSH `pass=1402 fail=0` · app C# code lines 66,762 (+136; target 110: the worker and the zip are pure files that the harness runs) · switches 67 · `size-check` PASS (base = the merge base `ba5f58ea`: the moved `redesign/frontend` gives a false R2) · `gate-diff` MISSING 0 · MSBuild harness held · `push-run` 47 of 47 (the tree before: 45 red). Review: `docs/review-brief-pushfreeze.md` § 3.

## 1 · What is in
| Part | Files | Row |
|---|---|---|
| Every push call of Android on one worker; the main thread and `Node.start` never wait for the SDK | `PushWorker.cs`, six lines of `SPushService.cs` | #3092 |
| The push package stays OneSignal .NET 6.1.9; what it leaves open is listed | none; P171, pin v1 | #3095, #3096 |
| "Send log" = one zip with every part | `LogParts.cs`, `DevPage.onSendLog`, the lists of the system backup | #3093 |
| Tests | `PushWorkerTests`, `LogPartsTests`, `scripts/pins-pushfreeze/` (`a-cs` in the smoke; `breaks.mjs`, `push-run.mjs` by hand) | #3091 |

## 2 · For whoever comes next
- **OPEN, a question to Damir (#3096, P171):** on Android 13 and newer, for a person who has not allowed notifications, the SDK's own see-through permission screen can cover the app on a dead line for about 60 s, while OneSignal's server has a flag on. Not new; a newer package has it for every app, without that flag. The mend: our own call for the permission.
- **The package is examined in another session.** What 6.1.9 leaves open: P171. The change to 6.2.5 as it was built is commit `20b577e9` (undone by a later commit of this branch): the two project files, a line in the manifest, the licences; with it `pins-leanfollow/a-notices`, `pins-macsign/a-sign`, `pins-revfix10/a-cs` s7 and pin v1 move.
- A new call into the push SDK of Android goes into `SPushService.cs`, in a method whose first statement is `push.toWorker(…)` (pins w1, w2). After an edit there: `node scripts/pins-pushfreeze/push-run.mjs`; it needs the SDK's .NET source at the version of the project (the head of the file says how).
- A newer package: read what it sends (6.2.5: a sender for its own crash reports; 6.2.6: a header with the Firebase setup) and the lowest Android of each of its parts.
- Dead code, listed, not removed: the branch `ixian:sendLog` of `HomePage.xaml.cs` (no page calls it, no dev-mode test; held by `pins-macfixa` a6 and two hashes of that file).
- Hash pins that moved: `pins-pushoff/a-cs` a11.

## 3 · Owed
The walk `docs/walk-pushfreeze.md` (A-OLD on the OLD build first; 4 cards on the train's build; one Apple card for later) · the first compile.
