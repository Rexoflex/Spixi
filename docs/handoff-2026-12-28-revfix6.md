# Handoff — revfix6, 2026-12-28

## 0 · State
- `work/revfix6` on `work/train11` @ `94388f93`, then one merge of its next commit `348f143e` (#3304): the read state, the files with the start and the Mac, the tests, the records. DECISIONS #3321–#3324 (#3325–#3330 stay empty) · L476 · packet P184. No verb, no push to a page, no text of the app, no page limit raised, no change in Ixian-Core. Nothing ran on a device.
- **C# UNCOMPILED by the app's project** (18 files): `SeenGate.cs`, `SingleChatPage.Seen.cs`, `SingleChatPage.Threads.cs`, `SingleChatPage.xaml.cs`, `SpixiContentPage.cs`, `SpixiContentPage.Life.cs`, `UIHelpers.cs`, `SpixiFlags.cs`, `SwitchRowRules.cs`, `App.xaml.cs`, `App.LockGuard.cs`, `FileMatch.cs`, `TransferManager.cs`, `ContactDetails.xaml.cs`, `SettingsPage.Forget.cs`, `SPushService.cs` (Mac) · new: `SFileOwners.cs`, `PageFiles.cs`.
- Numbers: smoke 8723 rows (8715 + 8; alone, on the last code), 1 red: the known `pins-fixb1/f-scrollbar` item 6, a page that had not loaded; alone green two times · CSH `pass=1539 fail=0` (1521 + 18) · app C# code lines 68,454 (68,304 + 150) · `src/` +1 · switches 75 · gate-diff MISSING 0 · size-check PASS · 72 deliberate breaks, each red for its reason · review: 3 rounds, CLEAN (brief § 5).

## 1 · What is in
| Part | Files | Row |
|---|---|---|
| A message is read when the user can look at it, asked each time (`flagSeenNow`, ON) | `SingleChatPage.Seen.cs`, `SeenGate.cs`, `SpixiContentPage.isCovered`, `App.returning` | #3321 |
| A received file that the user edited is still his | `FileMatch.cs`, `SFileOwners.cs` | #3322 |
| Windows: the page files of the start · the Mac: the notices of a chat that was read | `PageFiles.cs` · `Platforms/MacCatalyst/SPushService.cs` | #3323 |

## 2 · For whoever comes next
- "Does the user see this message now" = `UIHelpers.isMessageSeenNow`. A new place that counts, notifies or marks asks it and has no words of its own. A new kind of page over a chat (a modal one) goes into `SpixiContentPage.isCovered`.
- A step that must wait for the look: `seenGate.hold(key, step, away())` in `SingleChatPage.Seen.cs`, nowhere else.
- The real `SpixiContentPage.Life.cs` runs in the C# harness (`scripts/csh/StubsRevFix12.cs` has the stack). Open: one condition in `leaveStack` (brief § 5, round 3).
- When `flagSeenNow` goes, these go with it: `countWaits`, `countUnseenArrival`, `updateMessagesReadStatus` and the second line of `seenCheck`.
- A new writer of a file into the downloads folder calls `SFileOwners.wrote(name, message id, true)` when the file is whole.
- `scripts/pins-agt/thread-run.mjs` has seven lines on the read state with the real Ixian-Core; without a package server give it `--libs`.
- `scripts/pins-revfix12/breaks.mjs` names texts that `agt` and this batch changed; it does not run through any more. Its pins and tests are green. Do not run two C# harnesses at the same time: they share one folder (`csh-spixi`).

## 3 · For the join
Values made again here: `SpixiFlags.cs` and `App.xaml.cs` as whole files (`pins-defaultsb`, `pins-coldstart1`, `pins-fixb1/g-sparekeep`), `App.LockGuard.cs` (`pins-revfix2` c10), the undo list of `pins-ag1/undo.mjs`; the Developer page has 18 rows, the last is `seennow`; `SingleChatPage.xaml.cs` keeps 10,670 lines (`pins-honesttick/b-cs`); `App.xaml.cs` has one line less. A row of another batch goes behind `seennow`.

## 4 · Owed
The first compile · the walk `docs/walk-revfix6.md` (5 cards, about 24 minutes; one Mac card later) · P184 read by the backend engineer.
