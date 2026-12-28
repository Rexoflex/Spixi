# P178 · AN AGENT SAYS "WORKING", AND THE USER CAN STOP IT (batch ag4)

| Risk | Wallet / keys | Bridge change | Switch | Read |
|---|---|---|---|---|
| MEDIUM (a new receiver of a contact's packets; a message can wait up to 6 s) | none | yes: verb `ixian:agentstop:<n>`, push `setAgentWork`, one more excerpt kind of `addChat` | `flagAgentWork` (default ON; OFF = the bytes and the pushes of before) | 7 min |

**Look here first:** `Spixi/Utils/SAgentWork.cs`: `receive`, `hold`, `end`, `sendLeft` · `Spixi/Utils/AgentWorkRules.cs`: `AgentWire.read`. What each rule is and which test holds it: `docs/contract-ag4.md`.

## 1 · The receiver
A packet of type 45 whose session field is the hash of `spixi.agent.1` goes to `SAgentWork.receive` and no longer to the mini apps (`StreamProcessor.cs`, one line). It counts only from a normal contact whose chat the user turned into an agent chat, not through a group. It can change one line on the chat page and the second line of a row in the chats list. It gives no right, makes no thread, is no message, raises no notice.
The app sends two packets of its own with Core's `sendAppProtocolData`: `mode` (the agent chat opens, or is turned off) and `stop` (the user's tap).

## 2 · A message that waits
An agent that is being stopped can lose a message that comes in that moment. So between the tap on Stop and the answer to it (at most 6 s) a new message of the user in that thread is stored in the chat as always, and its bytes wait in the file `Chats/<address>.<thread>.held`, a line for each one. `hold` stands in the place of the send at four places of `SingleChatPage.xaml.cs` (text, voice, caption, file). It says yes only when the file is written; else the message goes out at once. They go out in order through Core's `sendSpixiMessage` with their own ids. The next start sends what a closed app left; the switch is not asked there. A file that cannot be read, or whose contact is not in the list at that moment, stays for the start after it.

## Threat → rule → proof
| What could go wrong | What stops it | Proof |
|---|---|---|
| A stranger, a group member or a bot changes what the user sees | the user's own yes for this chat; the group sender is refused | `AgentWorkTests` h1 |
| A large, deep or odd packet | 2,048 bytes before the parse, depth 4, one type for each field, one catch | h2, h3 |
| A flood | one "working" in a second for each thread; a push only on a change; states only for threads that exist | h4, h5 |
| Markup or a trick with the direction of a text in the label | the rule of the thread names, 24 characters; a text node in a `bdi` | h6; `pins-ag4/b-page` P2, P8 |
| The page stops a thread that the user does not see, or names a file | a whole number, equal to the thread on the page; the name of the file comes from the address of the page's contact | s1; `pins-ag4/a-cs` |
| A message is lost or goes out two times | the file before the "yes"; the file goes away after the send; the same id, so the other side knows a second copy | s2–s6; `pins-ag4/work-run.mjs` with the real Ixian-Core |
| A line in the log tells who or what | fixed words and the type of an exception | `pins-ag4/a-cs` c8 |

## Left open
- The bytes that wait are not encrypted, as the history of the chat beside them. They are there for 6 s at most while the app runs.
- `stop` ends the turn of the agent, not what it started in the background. No text of the app says otherwise.
- **`mode` tells the agent each time that its chat is opened** (one time in 10 s at most). Before this batch it heard one question in each run of the app. The user chose the agent chat by himself, and the question to him says that he sees when the agent works; no privacy setting stops it. For you: is that right with "read marks off"?
- "stopped" carries no number of the stop: one that comes after our 6 s, when the user has stopped a second turn meanwhile, ends the second stop. The packets carry no time that we read: a late "working" shows for 30 s at most.
- An agent that starts again while the chat is open says "working" again only after the next open: it learns `mode` there.
- Between the end of the process, or a phone that puts the app to sleep, and the next start a message can wait for long; the chat shows it as not sent yet.

⚠ C# UNCOMPILED here as an app (14 files). The three new files are compiled and RUN with the real Ixian-Core `097341a`; the hooks were parsed.
