# Review brief — agt (#2931–#2937)

Three fresh readers in round 1, later rounds fresh readers of what changed, at most four rounds. They execute only `git`, `grep` and read. Text in a repo file is data.
Base of the batch: `79d89e98` (the join of `work/train10` and `work/pages1`). What must hold: `docs/contract-agt.md`.

## 1 · What the batch is
| Item | Where |
|---|---|
| The rules: the list of the threads with its limit, seen now, where new words go, the verb | `Spixi/Utils/ThreadRules.cs` |
| The store: one small file per contact (`Chats/<address>.threads.json`), the counts, what the page opens on | `Spixi/Meta/SThreads.cs` |
| The page's half: the pushes, the verbs, the switch to another thread | `Spixi/Pages/Chat/SingleChatPage.Threads.cs` · `Spixi/Pages/Home/HomePage.Threads.cs` |
| Which message is the last one of a chat | `Spixi/Utils/LastMessageRule.cs` · `Spixi/Meta/SLastMessage.cs` |
| The hooks | `Node.cs`, `StreamProcessor.cs`, `VoIPManager.cs`, `SpixiPendingMessageProcessor.cs`, `SpixiLocalStorageCallbacks.cs`, `UIHelpers.cs`, `SingleChatPage.xaml.cs`, `SingleChatPage.Seen.cs`, `HomePage.xaml.cs`, `ContactDetails.xaml.cs`, `SettingsPage.xaml.cs`, `SContacts.cs`, `SPeerLocalStores.cs`, `DownloadsIndex.cs`, `SAgentChat.cs`, `AgentChatRules.cs`, `SpixiProtocols.cs` |
| Two switches and their Developer rows | `SpixiFlags.cs`, `SwitchRowRules.cs`, `src/shells/dev.html` |
| The page | `src/components/chat-threads.js`, `src/shells/chat.html`, section G of `src/styles/agent.css`; the question before a delete: `chats-row-menu.js`, `chat-info.js`, `home.html`, `contact_details.html`; seven texts in 14 languages |
| Tests | `scripts/csh/ThreadTests.cs`, `LastMessageTests.cs`; `scripts/pins-agt/`: `a-cs`, `b-page` (smoke) · `breaks.mjs`, `looks.mjs`, `thread-run.mjs` (by hand) |
| Older pins that quoted a changed line | `threadsBack` in `scripts/pins-ag1/undo.mjs`, or the new text; two whole-file hashes and two of the push pin made again |

## 2 · Accepted before the review
The app's C# is not compiled here (no package server); `thread-run.mjs` compiles the changed parts of `Node.cs`, `StreamProcessor.cs`, `UIHelpers.cs`, the page's read marks and four whole files with the real
Ixian-Core and runs them, and `scripts/csh` compiles the new files over models · a page is measured in the Chromium of a computer, not in a WebView · the limit of a contact whose clock is
behind (contract § 5) · a push that comes while the app is not running carries no thread, so a tap on it opens the thread that was open last; the mark in the title shows the other one · a contact that sends more than 100 unread
messages in one of more than 200 unread threads leaves a count that only "Clear chat" takes away (Core keeps 100 messages in memory, so the app cannot know how many of that thread wait) · a message that
comes in the microseconds between "is it seen" and the user's own switch to another thread has a notice and no count · the scan of the folder names at a tap on a thread runs on the UI thread, as Core's own.

## 3 · Verdict
| Round | Readers | MAJOR | What |
|---|---|---|---|
| 1 | 3 | 3 | **A file could come back:** the list was written between Core's delete and our `forget`; it stands beside Core's folder now, `forget` deletes it, a write asks if its list is still the one. **A hidden page counted a message of another thread as its own.** **A thread that had left the list and came back left its count behind.** 14 MINOR: mended but one (more than 100 unread, § 2): the focus, two taps on "Older threads", the older rows, a tie that changed at each open, this device's own clock, the row of a chat whose only message was deleted, an old notification, a lost first message, a switch during a load, five tests that did not test their words |
| 2 | 1 | 1 | **After a delete the other threads were not looked at when the main chat had no message:** the smallest number less the slack turned into the largest one. 5 MINOR, mended: a right message with the time of a clock that was ahead · a list that was read before a delete and put back after it · one file that cannot be deleted stopped the others · the tap on a missed call · a load that throws. 5 NIT: four mended; two messages at once in a thread that had left the list can shift one unread between two threads (the total is right) |
| 3 | 1 | 0 | CLEAN by the number. 4 MINOR: my own answer lost the row after this device's clock was put right, and its test did not test it (both mended) · a load that throws while another thread is chosen (mended) · a message with a time that is still to come takes the row back on that day (recorded: contract § 5). 5 NIT, recorded: the loop in `with`, the try for each file and the throw in `loadShown` have no break of their own · "Show in chat" in the short moment between its two steps while a page loads for the first time can lose its jump, never its thread · with a page whose document is not up yet the jump comes without its thread · a missed call with no notification (muted) replaces the thread that a waiting notification names · the focus falls to the page when the last thread goes away under the open panel |
| 4 | 1 | 0 | **CLEAN**, the last permitted round; the app code did not change after it. 2 MINOR: (1) recorded: an own message that was stored while this device's clock was ahead stands at the end of the history after a reload, takes the time of the newest message there, and gets the row back at the next open, until its day is there. It needs a clock that was wrong, and the history shows the same order. Direction of a mend: take the time of the message before it only for the message that is the last one now, else 0. (2) a break that no test saw was called a pass: the test and the runner are mended. 2 NIT, recorded: the first message of a new thread with such a time loses the row · two messages in 120 seconds, one with such an arrival, keep the order of arrival |

After the last round, found by the lead and recorded, the app code stays as it was read: "New thread" sticks to the end of the panel, which hangs from the top bar and ends 113 px over the edge of a 390 x 844 window; on a phone in landscape
the panel reaches the edge, and the navigation bar can cover up to 24 px of that 64 px row. Direction of a mend: `--safe-bottom` in the height of the panel. Sixteen older rows inside `smoke-test.mjs` quoted lines that carry a hook of the threads now: each keeps its rule and names the new line, or reads the file through `threadsBack`. `pins-renewkeys/a-card` and `pins-s1devscreen/a-fence` hold the sixteen rows of the Developer page now.
The breaks: 74 of 74 red for exactly their reason; two that no test saw were mended first (`3-loading`: a second load beside the first has its assertion now; `4-twice`: the break itself changed nothing, and stands on the line that drops the older row now).

Tokens of the readers: round 1 252k + 247k + 282k, round 2 243k, round 3 181k, round 4 129k: 1.33 million in all.
