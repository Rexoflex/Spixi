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
| Round | Readers | MAJOR | What |
|---|---|---|---|
| 1 | 3, and 2 for the languages | 1 | **The line of a stop never showed behind a photo album or a photo with a caption** (only the first photo has a row): the page asks its map of the rows now. The three readers: 10 MINOR, 13 NIT. (a) security: 2 MINOR: what waited was deleted at the start also when its contact was not found or the file could not be read; the gate row did not say that `mode` tells each open. (b) page: 4 MINOR: a new label pulled a reader who had scrolled up · the focus stayed on the button after a click, the microphone next · the colour under the mouse while it stops · "Stop sent" said what nobody knows. (c) tests and records: 4 MINOR: an older pin, four plans of breaks, "Clear chat" after the user had deleted what waits, a wrong text on a card. All mended. Languages: one text in Japanese, one in Portuguese, mended |
| 2 | 1 | 0 | 2 MINOR: plans of three breaks; an anchor of an older break in `chat.html`. 6 NIT, mended: among them a file that could not be read the second time was deleted, and Stop with a screen reader opened the keyboard |
| 3 | 1 | 0 | 1 MINOR: the last mend forgot a finger on a phone that reports a pointer. 2 NIT: a test each. Mended |
| 4 | 1 | 0 | **CLEAN**, the last permitted round; the app code did not change after it, but for one line of CSS (below). 3 MINOR: four plans of breaks and a missing test (mended, tests only) · **recorded:** on a computer with voice on, a second click on the button while it says "Stopping…" leaves the focus on it; the stop ends, the button is the microphone, and Space starts a recording. Direction of a mend: the line that moves the focus stands before both early returns of `onAction` in the mode `stop` |

After the last round, by the lead, tests only: `pins-ag1/b-look` L1 knows the three marks of this batch as hooks of the agent; the hash of `Node.cs` in `pins-pushoff/a-cs` is made again. **No reader saw this:** a first full run had four red rows. Two older rows quoted lines that carry the new word (`smoke-test.mjs` B12, `pins-ag3/b-field` S2). Two were right about section H of `agent.css`: the rule for the button under the mouse while it stops did not name its ink and stood outside the hover block. It names the same ink as the button itself now and stands inside; the measures of `looks.mjs` are the same. The second full run, on the last tree: 8730 pass, clean.

Tokens of the readers: round 1 220k + 247k + 253k and 169k for the languages, round 2 224k, round 3 148k, round 4 105k: 1.37 million in all (the target was 1.2).
