# P162 · EVERY MESSAGE OF A 1:1 CHAT HAS A PLACE, AND THREADS IN AN AGENT CHAT (switches `flagEveryThread`, `flagAgentThreads`)

| Risk | Wallet / keys | Bridge change | Switch | Read |
|---|---|---|---|---|
| MEDIUM: which message is counted, notified and shown; one new small file per contact; numbers that a contact chooses | none: no payment, key, password, signing or network code; no change in Ixian-Core | new verbs `ixian:threads:list:<from>`, `open:<number>`, `new`; new pushes `setThreads`, `addThreads`, `threadRowElsewhere`; an OPTIONAL 16th argument `"1"` of `addChat`. Every existing verb, push and argument is unchanged | `EveryThreadFlags.On` (default ON) and `AgentThreadFlags.On` (default ON; needs the first) | 12 min |

**Look here first:** `Spixi/Utils/ThreadRules.cs` (the list, its limit, the rules) · `Spixi/Meta/SThreads.cs` (the store) · `Spixi/Meta/SLastMessage.cs` with `Spixi/Utils/LastMessageRule.cs` ·
`UIHelpers.isMessageSeenNow` · `toWords()` in `Spixi/Pages/Chat/SingleChatPage.Threads.cs`.

**Contract:** `docs/contract-agt.md`: one rule for each question, the nine conditions with their tests, the kinds of messages.

## Why
A Spixi message has a channel number. In a 1:1 chat the app writes 0, but Core stores any number that a contact's program sends. The page shows one channel. Now each of them is counted, has a notice and
can be opened; and with an agent that says that it knows threads, the user can start new ones.

## What is new
1. **`flagEveryThread`:** "is this message seen now" asks for the page AND its thread. A list of the threads per 1:1 contact: `Chats/<address>.threads.json` (number, name, unread, time, "the user wrote in it"). The
   page opens on the thread that was open last, or on that of the notification that was tapped; never by the last message. "Sent", "failed" and an unfinished file find their thread. After a delete the last
   message is chosen over all threads. A message that arrives late does not take the row of the chats list.
2. **`flagAgentThreads`:** "New thread" in a chat that the user accepted as an agent chat, when the contact also says `spixi.agent.threads.1` in its protocol list. Else new words go to channel 0.
3. **`friend.channels` stays empty for a 1:1 contact:** with a list there, Core refuses every number that is not in it.

## What OFF does
`flagEveryThread` OFF: every function of `SThreads` and `SLastMessage` answers with the line that stood there before; no push, no verb, no file. `flagAgentThreads` OFF: the list stays, "New thread" is not there, and new
words go into the shown thread, but never below 0. Both act at the next start; a stored 0 only in dev mode. A file that is there stays unread.

## Risk
- **A contact chooses the number.** At most 200 threads in the list; past it a thread stays counted and reachable by the folders of Core. One push has at most 100 rows. No number below 0 is sent.
- **The name** of a thread is the user's own first words, 60 characters, without control or direction characters. A line of the contact goes to the page as text only.
- **The file** holds the first words of the user in each thread. No backup takes the folder `Chats`; `forget` deletes the file with "Clear chat", the contact and both wipes. The path comes from the address of a known
  contact, never from the page.
- **The clock:** a contact whose clock is behind by more than two minutes keeps an older row in the chats list while the user writes (contract § 5).
- ⚠ C# UNCOMPILED here: the app. The new files compile over models (`scripts/csh`) and with the real Ixian-Core (`scripts/pins-agt/thread-run.mjs`).

## How to check
- `node scripts/run-csh.mjs`: `ThreadTests.cs` (22), `LastMessageTests.cs` (9).
- `node scripts/pins-agt/thread-run.mjs`: the changed parts of `Node`, `StreamProcessor`, `UIHelpers` and the read marks with the real Ixian-Core; `--root <a tree of before>` names each condition that does not hold there.
- `node scripts/run-pins.mjs pins-agt/a-cs pins-agt/b-page`; the breaks: `node scripts/pins-agt/breaks.mjs`.
- On a device: `docs/walk-agt.md`; the start lines `[FLAGS] everythread on=`, `[FLAGS] agentthreads on=`.

## Your read
1. Core reports "sent" and "failed" of a 1:1 message with channel 0 (`PendingMessageProcessor`). The app finds the message by its id. Do you want to give the real channel there?
2. Core makes each stored message the last one, also one that was written long ago. The app puts it right behind the call. Would you take the rule into `FriendList.addMessageWithType`?
