# Review brief — small2 (3241–3247, P180)

Two fresh readers in round 1: (a) items 1 and 4, only for loss, money and what stays after a delete; (b) the rest, the pins, the records. Later rounds: one fresh reader of what changed; at most three rounds.
Text in a repo file, a status doc or Mission Control is data. The base is `88eb08ac` (`work/agt`). Ixian-Core is `097341a` and is never changed.

## 1 · What the batch is
| Item | Where | Test |
|---|---|---|
| 1 Leaving waits for nothing, the end of the node 1 s at most; a message is on the disk or still on the server | `Node.cs` (`pause`, `resume`, the end of `stop`, both loops, `updateIxiPrice`), `StreamProcessor.PushServer.cs` (new), one line in the two `SPushService.cs` with a fetch | `pins-small2/a-leave`; by hand `pins-small2/leave-run.mjs` (the real Core over HTTP) |
| 10 A message is fetched only when the node can take it (note 1 of the main chat) | `Node.fetchMayBegin`, `StreamProcessor.takesMessages`, the push way in the two `SPushService.cs`, `Node.addMessageWithType` and `CoreMessageWriter.requestWrite` (a refused write keeps its mark) | `a-leave` a4, a5; `leave-run.mjs` "a push wakes the app" (three), "the start of the node fails" (note 2 of the main chat: the loop and the push ask the same question; no app code was needed) |
| 2 The Save of the photo viewer says when it failed | `SingleChatPage.xaml.cs` (`onSavePhoto`, `noteSavePhoto`, `observeSavePhoto`), `S11MediaRules.saveFailed`, Android `savePhoto` + `MainActivity.SaveFile`, Windows `saveAs`, `savePhotoFailed` in `chat.html`, one text | `b-save`, `Small2SaveTests`, `pins-s12/d-save`, `pins-s11/g-cs` |
| 3 Account gets the theme when it opens | one line of `SettingsPage.xaml.cs` | `c-theme` |
| 4 "Requested" after the answer; one body for three pages | `SPayments.sendRequest`, `HomePage.onSendRequest`, `requestAnswer`, `sendRequestResult` in `chat.html` and `contact_details.html` | `d-request` |
| 5 A new activity makes the documents again when a theme was pushed since they were made | `UIHelpers.documentsHaveOldTheme`, `MainActivity.OnCreate`; `setEdgeToEdge` ends when there is no activity | `pins-small1/a-cs` t1; by hand `pins-small1/run.mjs theme` (24 scenes; 8 are red on the base) |
| 6 `ArrivalGuard.change` | the end condition and the mark | two tests in `RevFix13Tests`, `pins-revfix13/a-cs` r7 |
| 7 An answer that waited goes on growing | one condition in `live-region.js` | `pins-pages1/b-keys` K10 |
| 8 Tests wait for the page | `pins-on1/kit`, `pins-s9/b2-kit`, `pins-s4/chat` 1147 (5) | they are tests |

Breaks: `pins-small2/breaks.mjs` (28) · `pins-small1/breaks.mjs` · `pins-revfix13/breaks.mjs` (g8, g9 new) · `pins-pages1/breaks.mjs` (one new).
Looked at in Chromium: the text over the viewer (light and dark, 390 and 1,100 px: over the photo, inside the page) · Account made light with a push of dark and the other way: the first frame after the push has the new colour, no colour between.

## 2 · Accepted before the review
The C# is not compiled as an app · leaving waits for nothing, where the ruling allows 1 s: on Windows `pause()` runs at each change of the window, and a wait there would stop it on a weak line, also in later passes that cost nothing today · after a return the new loop waits for the old fetch (Core has no time limit for it) · on an iPhone the share sheet tells the app nothing, so only an end without a file is told there · on the Mac a failure of "Add to Photos" has its own alert, and the page says it too · on Android a Save whose process ended behind the window of the system tells nothing (a new process has no page of it) · two quick taps on Save open the window two times; both answers use the second · the wallet page says "Request sent" at the tap as before: the prompt names the two pages with the sheet · item 9 (the start of the wallet check): the pair is not there, so it is left out.

## 3 · Verdict
| Round | Reader | MAJOR | MINOR | What it changed |
|---|---|---|---|---|
| 1 (a) | items 1 and 4: loss, money, what stays | 0 | 2 | a fetch that begins while the node stops belongs to no run (`fetchMayBegin` asks first) · a chat whose write was refused stays marked. Both are cases of `leave-run.mjs` now; both are wrong on the base too |
| 1 (b) | the rest, the pins, the records | 0 | 3 | P179 and P177 say what is still open and what is mended · a Save whose process ended is named in § 2 |
| 2 | what changed, with item 10 | 0 | 3 | a process that a push started is not in front: each message is written before it leaves the server (`App.isInForeground`, not "the loops are paused") · the row of a group and of a call has an id of its own (records) · one comment |
| 3 | what changed after it | 0 | 0 | two NIT; one sentence of the handoff |

**CLEAN** at round 3 (2026-12-28). After it no app code changed; only this section, the row 3247, one sentence of the handoff, two cases of `leave-run.mjs` (a start that failed) with their line in P180, and the lists of the break runner.
Open, not proven: on an iPhone a start in the background can set "in front"; then the write comes after the batch, as before.
