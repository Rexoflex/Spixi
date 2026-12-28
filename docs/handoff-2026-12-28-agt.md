# Handoff — threads of a 1:1 chat, and the join of `pages1` (`agt`), 2026-12-28

## 0 · State
- `work/agt` = `work/train10` @ `13b9352f` + one `--no-ff` merge of `work/pages1` @ `4063b85d` (#2931), then this batch (#2932–#2938). Nothing is merged into `redesign/frontend`; nothing ran on a device.
- Numbers: @@NUMBERS@@
- The full run on the join alone: 8353 rows, then a page did not load in time while other work ran beside it, and the run ended; the 50 modules that were left ran alone on the join: 334 rows, no red one. One row of the first part was red for the same
  reason (`pins-fixb1/f-scrollbar`, item 6: the page had not loaded); alone it was green two times.
- ⚠ C# UNCOMPILED: `SThreads.cs`, `SLastMessage.cs`, `ThreadRules.cs`, `LastMessageRule.cs`, `SingleChatPage.Threads.cs`, `HomePage.Threads.cs` (new) · `SingleChatPage.xaml.cs`, `SingleChatPage.Seen.cs`, `HomePage.xaml.cs`, `ContactDetails.xaml.cs`,
  `SettingsPage.xaml.cs`, `Node.cs`, `StreamProcessor.cs`, `SpixiPendingMessageProcessor.cs`, `SpixiLocalStorageCallbacks.cs`, `VoIPManager.cs`, `UIHelpers.cs`, `SContacts.cs`, `SPeerLocalStores.cs`, `DownloadsIndex.cs`, `SAgentChat.cs`, `AgentChatRules.cs`,
  `SpixiProtocols.cs`, `SpixiFlags.cs`, `SwitchRowRules.cs`. The new ones compile over models and, but for `HomePage.Threads.cs`, with the real Ixian-Core.

## 1 · What the app does now
| Question | Answer | Where |
|---|---|---|
| Is a message seen now? | the page is up and shows its thread | `UIHelpers.isMessageSeenNow` |
| Which thread opens? | the notification that was tapped, else the one that was open last | `SThreads.openOn` |
| Where do new words go? | the shown thread, for an agent that knows threads; else the main chat | `ThreadRules.wordsTo`, `toWords()` |
| Which message does the row show? | the last one that was written, 120 seconds of tolerance | `LastMessageRule`, `SLastMessage` |

## 2 · For whoever comes next
- **For the receiver of agent data ("working", Stop):** the thread on the page is `selectedChannel` of a `SingleChatPage`; `shows(channel)` says if a number is on it; the page side has `threads.title` and `setThreads`. The packets of the agent name the thread as `t`, 0 = the main chat.
- A new write of `unreadMessageCount` or `setLastMessage` in the app: only through `SThreads` or `SLastMessage` (`pins-agt/a-cs` a3 and a6 count them).
- A new hook on a line of a big file goes into `THREADS` of `pins-ag1/undo.mjs`, by its exact text.
- The panel of the bot rooms and that of the threads are one function now (`openTitlePanel` in `chat.html`).
- `scripts/pins-agt/thread-run.mjs` runs the app's text of a message with the real Ixian-Core; without a package server give it `--libs`.

## 3 · Review
Four rounds, six fresh read-only readers: 3 MAJOR, 1, 0, 0: CLEAN. The table with each point: `docs/review-brief-agt.md` § 3. The app code is the one that the last reader read (`a8a2aaf2`); after it only a test, the break runner and records changed.
The tests that found most: the run with the real Ixian-Core (16 faults of the base by name) and the page pins (the texts of the new component were not read by the extractor, so 13 languages would have had English).

## 4 · Owed
- The compile for four targets, then the walk `docs/walk-agt.md` (15 cards, about 92 minutes), after the walk of `train10`. Two Apple cards later.
- P162 with its two questions, read by the backend engineer.
- Left open, by choice: more than 100 unread messages in one of more than 200 unread threads (`docs/review-brief-agt.md` § 2) · a contact whose clock is behind (contract § 5).
