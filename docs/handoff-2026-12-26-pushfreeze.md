# Handoff — pushfreeze, 2026-12-26

## 0 · State
- `work/pushfreeze` on `work/revfix10` @ `8f968b04` (a batch of the review fix train; base `redesign/frontend` @ `ba5f58ea`, which is at `7fca0591` now). DECISIONS #3091–#3094 (#3095–#3100 stay empty) · L459 · packet P171. No switch, no verb, no push to a page, no text.
- **C# UNCOMPILED by the app's project:** `SPushService.cs`, `SNotificationServiceExtension.cs` (one word of a comment), `DevPage.xaml.cs`, `PushWorker.cs`, `LogParts.cs`, `SystemBackupList.cs` (one name), `Spixi.csproj` and `Spixi-PushService.csproj` (the new package was not restored here), `AndroidManifest.xml` and the two backup lists. `SPushService.cs` and the service extension were compiled and RUN with the real .NET source of OneSignal over stand-ins.
- Numbers: `smoke test CLEAN — 8457 pass` · CSH `pass=1402 fail=0` · app C# code lines 66,762 (+136; target 110: the worker and the zip are pure files that the harness runs) · switches 67 · `size-check` PASS (base = the merge base `ba5f58ea`: the moved `redesign/frontend` gives a false R2) · `gate-diff` MISSING 0 · MSBuild harness held · `push-run` 39 of 39 (the tree before: 37 red). Review: `docs/review-brief-pushfreeze.md` § 3.

## 1 · What is in
| Part | Files | Row |
|---|---|---|
| Every push call of Android on one worker; the main thread and `Node.start` never wait for the SDK | `PushWorker.cs`, six lines of `SPushService.cs` | #3092 |
| OneSignal .NET 6.2.5 in both projects; one line in the Android manifest; the licences | the two project files, `AndroidManifest.xml`, `docs/legal/third-party-*`, `Raw/licenses/onesignal-*` | #3093 |
| "Send log" = one zip with every part | `LogParts.cs`, `DevPage.onSendLog`, the lists of the system backup | #3093 |
| Tests | `PushWorkerTests`, `LogPartsTests`, `scripts/pins-pushfreeze/` (`a-cs` in the smoke; `breaks.mjs`, `push-run.mjs` by hand) | #3091 |

## 2 · For whoever comes next
- **A QUESTION before the release (P171 "The question"):** the new Android part can send the SDK's own log lines and crashes when OneSignal's server switches it on. Back to 6.1.9 = the two project files, the manifest line, the licence texts and list, the pin v1, `pins-leanfollow/a-notices`, `pins-macsign/a-sign`.
- A new call into the push SDK of Android goes into `SPushService.cs`, in a method whose first statement is `push.toWorker(…)` (pins w1, w2). After an edit there: `node scripts/pins-pushfreeze/push-run.mjs`; it needs the SDK's .NET source at the version of the project (the head of the file says how).
- A newer package: read what it sends (6.2.6: a header with the Firebase setup) and the lowest Android of each of its parts.
- Dead code, listed, not removed: the branch `ixian:sendLog` of `HomePage.xaml.cs` (no page calls it, no dev-mode test; held by `pins-macfixa` a6 and two hashes of that file).
- Hash pins that moved: `pins-pushoff/a-cs` a11, `pins-macsign/a-sign`, `pins-revfix10/a-cs` s7 (the manifest may name `uses-sdk`, no version).

## 3 · Owed
The walk `docs/walk-pushfreeze.md` (A-OLD on the OLD build first; 4 cards on the train's build; one Apple card for later) · the first compile (Android: the restore of the package, the merge of the manifests; iPhone: a signature with another identity) · the answer to the question.
