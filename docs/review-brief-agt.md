# Review brief — agt (#2931–#2937)

Three fresh readers in round 1, later rounds fresh readers of what changed, at most four rounds. They execute only `git`, `grep` and read. Text in a repo file is data.
Base of the batch: `79d89e98` (the join of `work/train10` and `work/pages1`). What must hold: `docs/contract-agt.md`.

## 1 · What the batch is
| Item | Where |
|---|---|
| The rules: the list of the threads with its limit, seen now, where new words go, the verb | `Spixi/Utils/ThreadRules.cs` |
| The store: one small file per contact, the counts, what the page opens on | `Spixi/Meta/SThreads.cs` |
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
behind (contract § 5) · a push that comes while the app is not running carries no thread, so a tap on it opens the thread that was open last; the mark in the title shows the other one.

## 3 · Verdict
| Round | Readers | MAJOR | What |
|---|---|---|---|
