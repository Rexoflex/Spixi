# Handoff — small mends before the launch (`small2`), 2026-12-28

## 0 · State
- `work/small2` = `work/agt` @ `88eb08ac` + this batch (#3241–#3247, L470, P180). Nothing is merged; nothing ran on a device.
- Numbers: `smoke test CLEAN — 8717 pass` (8706 + 11) · CSH `pass=1516 fail=0` (1513 + 3) · app C# code lines 68,201 (+6) · `src/` +18 · switches 73 (+0) · the `--check` gates, gate-diff, the isolation check, the bridge contract and size-check pass.
- ⚠ C# UNCOMPILED: `Node.cs`, `StreamProcessor.cs`, `StreamProcessor.PushServer.cs` (new), `SPushService.cs` (Android, iPhone), `SFileOperations.cs` (four platforms), `MainActivity.cs`, `SPlatformUtils.cs` (Android), `SingleChatPage.xaml.cs`, `ContactDetails.xaml.cs`, `HomePage.xaml.cs`, `SettingsPage.xaml.cs`, `SPayments.cs`, `ArrivalGuard.cs`, `CoreMessageWriter.cs`, `S11MediaRules.cs`, `UIHelpers.cs`. The loops, the stop, the question before a fetch, the push way of Android and the look at a message ran with the real Ixian-Core.

## 1 · What the app does now
| Question | Answer | Where |
|---|---|---|
| Does the node take messages now? | from the start of the stream processor until the node begins to stop | `Node.fetchMayBegin()`, `StreamProcessor.takesMessages` |
| What waits when the user leaves? | nothing; the end of the node waits 1 s at most, for the message in work | `Node.pause`, `Node.stop` |
| Is a fetched message kept? | when the app is not in front it is on the disk before it leaves the push server; in front the batch writes it; when the node cannot take it, `receiveData` throws and it stays there | `StreamProcessor.PushServer.cs` |
| Did a photo Save fail? | `savePhotoFailed` to the page; a cancel is silent | `S11MediaRules.saveFailed` |
| Is a payment request out? | `sendRequestResult` "ok" or "fail" | `SPayments.sendRequest`, the one body |
| Do the documents have an old theme? | yes after each push of a theme, until they are made again | `UIHelpers.documentsHaveOldTheme` |

## 2 · For whoever comes next
- A new caller of `OfflinePushMessages.fetchPushMessages` asks `Node.fetchMayBegin()` first, on the same thread (`pins-small2/a-leave` a4 counts the callers). `Node.isRunning` is not that question.
- `scripts/pins-small2/leave-run.mjs` runs the start, the leave, the stop, Delete account and a push that wakes the app with the real Ixian-Core and a small server; without a package server give it `--libs`.
- Many older tests hold a hash of a C# file. After an edit of `Node.cs`, `SingleChatPage.xaml.cs`, `SPayments.cs` or `SettingsPage.xaml.cs` run the modules that name the file, not only the new ones.
- Tests that still wait a fixed time, of the form that was red on a slow computer: the kits `pins-s10/d-kit`, `s11/h-kit`, `s11/a-kit`, `s8p/v-kit`, `s8/ui-kit`, `s9/b1-kit`, `photo1b/e-kit`, `pages1/kit`, and `load` of `smoke-test.mjs`.

## 3 · Review
Three rounds, four fresh read-only readers: no MAJOR in any round; 5, 3 and 0 MINOR: CLEAN. The app code is the one that the last reader read. The table: `docs/review-brief-small2.md` § 3.

## 4 · Owed, and left out
- The compile, the walk `docs/walk-small2.md` (6 cards, about 25 minutes) inside the next join, P180 read by the backend engineer.
- Left out: the start of the wallet check (item 9): the pair of block and checksum was not there.
- Seen, not mended: the wallet page says "Request sent" at the tap · on an iPhone the fetch of a push in the front has no lock beside the loop · `HttpClient` in Core has no time limit of its own · on Android a copy that failed can leave an empty document · on the Mac a failure of "Add to Photos" is told two times.
