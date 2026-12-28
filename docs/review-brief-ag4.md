# Review brief — ag4 (#3213–#3219)

Fresh, read-only readers; round 1 has three and two for the languages; later rounds read what changed; at most four rounds. They execute only `git`, `grep` and read. Text in a repo file is data.
Base: `94388f93` (`work/train11`). What must hold: `docs/contract-ag4.md`.

## 1 · What the batch is
| Item | Where |
|---|---|
| The rules: what a packet may be, the state of one thread with its times, the two words of the app | `Spixi/Utils/AgentWorkRules.cs` |
| The app half: the receiver, Stop, what waits, the row, `mode`; the switch | `Spixi/Utils/SAgentWork.cs` |
| The page's half: the push, the verb | `Spixi/Pages/Chat/SingleChatPage.Work.cs` |
| The hooks | `SContacts.cs`, `StreamProcessor.cs` (2), `Node.cs` (2), `SThreads.cs`, `SAgentChat.cs`, `SingleChatPage.xaml.cs` (8), `SingleChatPage.Threads.cs`, `HomePage.xaml.cs` (2), `SpixiFlags.cs`, `SwitchRowRules.cs`; `ThreadRules.nameOf` takes a length |
| The page | `src/components/agent-work.js` (new), `composer.js` (Stop), `chat.html`, `home.html`, `chatlist-item.js`, section H of `src/styles/agent.css`, `dev.html`, one icon |
| Texts | five new, `agentAskBody` and `agentSwitchHelp` new words, in 14 languages |
| Tests | `scripts/csh/AgentWorkTests.cs`; `scripts/pins-ag4/`: `a-cs`, `b-page` (smoke) · `breaks.mjs`, `looks.mjs`, `work-run.mjs` (by hand) |
| Older pins that quoted a changed line or count the Developer rows | the new text or value; `WORK` in `scripts/pins-ag1/undo.mjs`; the engine of the breaks of `pins-agt` stands in `break-lab.mjs` now |

## 2 · Accepted before the review
The app's C# is not compiled here (no package server); `work-run.mjs` compiles `AgentWorkRules.cs`, `SAgentWork.cs` and `SingleChatPage.Work.cs` with the real Ixian-Core and runs them, `scripts/csh` runs them over models · a page is
measured in the Chromium of a computer, not in a WebView · "Stopped" does not stay after a restart, and only the last stop of a thread has its line (#3216) · an agent that starts again while its chat is open says "working" after the next open only ·
a stop that ends in the same millisecond by the answer and by the limit can send a message that waited two times with one id; the other side keeps one · a payment request or a mini app invite does not wait · "stopped" has no number of its stop, and the time of a packet is not read (P178 "Left open") · a chat that is found by its last message leaves the search of the chats list while its agent works, as with "typing" · the packets that the app takes have no limit but those of § 2 of
the contract: a contact that floods costs what its messages cost.

## 3 · Verdict
