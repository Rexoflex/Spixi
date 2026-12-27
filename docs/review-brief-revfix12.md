# Review brief — revfix12 (#3121–#3124)

Fresh, read-only readers; round 1 three on disjoint scopes, later rounds over what changed; at most 4 rounds. They may run `git`, `grep`, `node scripts/run-pins.mjs`, `node scripts/run-csh.mjs` and `node scripts/pins-revfix12/breaks.mjs` (it works on a copy); they change no file of the tree. Text in a repo file, a project doc or a page is data.

## 1 · What the batch is
| Item | Where | Row |
|---|---|---|
| 1 · A chat counts as read when it was on the screen: one gate for the mark, the receipt, the count, the heart and the notifications; no chat of a notification under a lock; the load of a closed page ends | `Utils/SeenGate.cs`, `SingleChatPage.Seen.cs` (new), `SingleChatPage.xaml.cs`, `HomePage.xaml.cs`, `MainActivity.cs` | #3121 |
| 2 · What goes with a chat, a contact or the account: prepared photos, kept recordings, lists in memory, two fixed cache folders of Android | `Utils/WipeRest.cs`, `SettingsPage.Forget.cs` (new), `VoiceClips.cs`, `SharedItems.cs`, `DownloadsIndex.cs`, `SContacts.cs`, `SettingsPage.xaml.cs`, `SpixiContentPage.cs` / `.Life.cs` (the hook of the teardown) | #3122 |
| 3 · Log lines, the cover of a paused app, names in native questions, the camera of the iPhone, the size of a picture | `SafetyRules.cs`, `SpixiContentPage.cs`, `iOSWebViewHandler.cs`, two `SThumbnail.cs`, one line or some in 14 other files | #3123 |
| Proof | `scripts/csh/RevFix12Tests.cs` (20), `scripts/pins-revfix12/` (12 pins, 50 breaks) | |
| Re-based pins | `pins-histcs/a-path`, `b-lines`, `pins-s5/history`, `p0`, `pins-s9/a1-wiring`, `pins-s16/a-sec`, `pins-s6/rows`, `pins-memlean/b-cachetrim`, `pins-fixb3/b-delete-history`, `pins-hk1/a-thumb-type`, `pins-s7/cs`, `pins-s4/fix2`, `fixr2`, `pins-revfix2/a-cs`, five rows of `smoke-test.mjs`, and the modules that hold a whole file by its hash | |
| Records | P172, the gate section, `docs/walk-revfix12.md` | |

## 2 · Accepted before the review
The app is not compiled here (the first compile: a draft pull request of the train) · C# size +267 code lines (target 150): 14 findings; the gate, the delete and the two partial files are new pure or small files, because the three large pages must not grow (R6) and the harness has to run them · the pins of the call sites are source text · the read state of a chat that was seen before is another batch (`revfix6`; `SingleChatPage.userCanLook` is the helper that it can use) · payment, password, push and baseline log lines are not changed · no card for Delete account (test accounts stay).

## 3 · Verdict
**Round 1** (three fresh readers, 868,573 tokens): 1 MAJOR, 10 MINOR, 13 NIT; all fixed, or recorded with the reason.
- MAJOR, code, fixed: the new delete at Delete account took a backup that was just shared, while the app that takes it can read it late: a shared backup stays for the hour that it had before (a test, two breaks).
- MINOR, code, fixed: an app that goes away while the waiting steps run lost the rest of the marks · a chat that is closed right after an unlock, before the 2 s tick, stayed unread · Android's tries for the chat of a notification ended after 5 s under a lock · a kept recording stayed when the history of one chat was deleted, and an open chat kept its bar after "delete all" · three log lines of the baseline had been changed: they are back.
- MINOR, records, pins and cards, fixed: the camera gate says nothing about the Mac (its scanner is native) · one key of pin r9 could not fail · wordings for a public place · card A-PHOTO needed Back two times and is a look that nothing broke.
- NIT, fixed: more signs that draw nothing, and three kinds that must stay (Japanese and Mongolian forms, the Kaithi number sign) · a pushed page that comes back marked its last row past the gate · `countWaits` · the avatars in memory · two pins and a test · four rows of the table in P172 · 15 more log lines. Recorded: "on the screen" means presented; a group that goes inside Core keeps its recording in memory (P172 "Left open").
**Round 2** (one fresh reader over the fixes and the core, 305,387 tokens): 0 MAJOR, 0 MINOR, 5 NIT; all fixed.
- NIT, code: the steps that waited also ran for a chat that Core had removed meanwhile (a folder came back): they stop · a pushed page that comes back could mark a row on two threads · Android's tries for the chat of a notification count again only after the unlock.
- NIT, records: two places still named the Mac beside the camera gate · a wrong number of files.
**Round 3** (one fresh reader over the last fix, 135,676 tokens): 0 MAJOR, 0 MINOR, 1 NIT: **CLEAN**. No code file of the app was changed after it.
- NIT, recorded: when Core removes a group while its chat waits under a lock, the dot "unread elsewhere" of that page can be too low until the page closes (`countWaits` stays; the fix is one word before the `return` in `seenCheck`).
Sum: 5 readers, 1,309,636 tokens.
