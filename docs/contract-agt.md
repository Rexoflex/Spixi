# Contract — agt (every message of a 1:1 chat has a place; threads in an agent chat)

Tree: `work/agt` = `work/train10` @ `13b9352f` joined with `work/pages1` @ `4063b85d`. The lead writes the batch alone; readers are fresh and read-only.
A thread is the channel number that every Spixi message has; 0 is the main chat. No change in Ixian-Core.

Must hold: the chat stays in its own WebView · no wallet, key, payment, signing or push code · no change of an existing verb, push or argument · no file over
1,500 lines grows (R6) · a name or a line of a thread is a text node · with a switch OFF the pages get the pushes and paint the pixels of the join; so does a 1:1 chat with
only the main chat, except where the row of the chats list was wrong (§ 5).

## 1 · One rule for each question
| Question | The one place | Who asks |
|---|---|---|
| Which thread does the page open on? | `SThreads.openOn` (rule: `ThreadList.openOn`): what was asked for (a tap on a notification, "Show in chat"), else the one that was open last, else the main chat. Never the last message | the two places that give a page its contact |
| Is this message seen now? | `UIHelpers.isMessageSeenNow(friend, channel)` (rule: `ThreadRules.seenNow`): the page is up AND shows this thread | the count, the notice, the sound (`Node`), the reaction heart (`StreamProcessor`), a missed call (`VoIPManager`, `StreamProcessor`) |
| What is unread in this thread? | `SThreads.unreadOf` / `count` / `seen`. Core's count of the contact stays the total; the main chat has what the others do not have | every place that raised or emptied the count of an open chat |
| Which message is the last one of the chat? | `SLastMessage` (rule: `LastMessageRule`, § 5): over ALL threads | a new message (`Node`), a reaction (`StreamProcessor`), both delete paths, the open of a chat |
| Which thread holds this message of mine? | `SThreads.holding`: by the message id, in the threads in which the user wrote | "sent", "failed", and each mark that names a wrong thread |
| Where do new words go? | `ThreadRules.wordsTo` through `toWords()`: a number above 0 only to an agent chat whose contact said `spixi.agent.threads.1`; else the main chat, and the page goes there | text, file, photo, voice |

## 2 · The nine conditions
| # | Condition | Item | Test (`scripts/csh/ThreadTests.cs`) | With the real Core (`pins-agt/thread-run`) |
|---|---|---|---|---|
| 1 | No message without a place | 1 | `c1_…` (4) | `count`, `notice`, `sound` |
| 2 | The main chat is always reachable | 1 | `c2_…` | `main` |
| 3 | The page does not choose its thread by the last message | 1 | `c3_…` (3) | `opens` |
| 4 | The app keeps list, names and counts; never `friend.channels` | 2 | `c4_…` (3) | `restart` |
| 5 | An unknown number is shown; the app sets limits; never below 0 | 1 | `c5_…` (3) | `count` |
| 6 | After a delete the last message is chosen over all threads | 1 | `c6_…`; the rule: `LastMessageTests.cs` (9) | `delete`, `last` |
| 7 | "Failed" and "sent" are found by the message id | 1 | `c7_…` | `failed`, `sent` |
| 8 | A number other than 0 only to a contact that knows threads | 2 | `c8_…` | — |
| 9 | The app's own rows in the main chat get a place; an unfinished file keeps its thread | 2 (the file: 1) | `c9_…` | `file` |

## 3 · The list
- `Chats/<address>.threads.json`, beside Core's folder of the contact: no backup takes this folder. Not in Core's folder: Core removes that one whole, and a file that is
  made in it at that moment stops the removal. `SThreads.forget` takes the file away where the messages go: "Clear chat", the contact, both wipes; a write that comes in between
  is taken away too.
- **Limit: 200 threads per contact.** Past it the one that was quiet for longest leaves the list: first one with nothing unread, last one in which the user wrote.
  Its messages stay in Core's files, its unread ones stay in the count of the contact (`rest`), and the panel still shows it by its number, 100 rows for each push,
  behind "Older threads". So a message past the limit is counted, has a notice and can be reached.
- A new thread gets a number from the clock (seconds since 2026), above each number that is known here: it is never used twice with a contact, also after "Clear chat".
- The name is the user's first text message in the thread: one line, 60 characters, no control or direction characters. A thread that the contact began is "Thread {n}" until then.

## 4 · Bridge (new; the verbs of the bot rooms are unchanged)
| Name | Shape | Switch |
|---|---|---|
| `ixian:threads:list:<from>` · `open:<number>` · `new` | whole numbers only; `open` only for a thread that exists; `new` only for a contact that knows threads; else one fixed log line | `flagEveryThread`; `new`: `flagAgentThreads` too |
| `setThreads(kind, number, name, waiting, own)` → chat page | kind `0` none · `1` the list · `2` the list with "New thread". On a change only; never for a chat with only the main chat | same |
| `addThreads(json, from, more)` → chat page | `[{ n, name, unread, own, ts, kind, text }]`, the main chat first; the line of the first 40 rows | same |
| `threadRowElsewhere(number)` → chat page | the user's own new row went into another thread: a toast | `flagEveryThread` |
| `setThreads("1" / "0")` → chat info page · 16th argument of `addChat`, `"1"` | the chat has more than the main chat: the question before a delete says that all threads go | `flagEveryThread` |

## 5 · The last message of a chat (ruling 3269; part of `flagEveryThread`)
Core takes each message that it stores as the last one, so one that arrives late put its old text and its old day into the row of the chats list.
- **Written** = the time of the sender, never after the arrival here: a clock that is ahead does not hold the row. An arrival time that is still to come says nothing (the clock of
  this device was ahead): then the time of the sender counts, and
  for a message of my own (both times are wrong) the time of the message before it.
- **The last message** = the one that was stored last of those that were written at most 120 seconds before the newest one. The same second: the one that is the last now.
  The 120 seconds are the lead's: with none, a fast answer from a device whose clock is one second behind would lose the row to its question.
- Four places ask: behind Core's store of a new message (only when it was written before the former last one), behind a reaction, after a delete, at the open of a chat (a saved
  one that is wrong is mended, own messages too, and the row is pushed). The unread count of a late message stays.

| Kind | What the rule does |
|---|---|
| Reaction | Core makes it the last message though it stands in no list. It stays so, by its copy; one that comes late does not take the row |
| Call, app invite | as a message; a missed call that is reported late counts as unread and does not take the row |
| Payment, payment request | have the time of their arrival: as before |
| A message that the history lost | stays in the row by its copy, as before (`ChatHeal` puts it back into the history) |
| Deleted (a row with no text) | is never the last one; with no other message left the row stays as Core leaves it |
| Private group | the same rule over its one list |
| Bot room | no rule: its history comes in parts from its server; Core's way, as before |

Which writer put an older copy back: each `setLastMessage` and `saveMetaData` was read. Core's marks write only the message that is the last one already; the app's four other writers
too. An older message gets into the row in three ways: a late message, a late reaction, a delete that chose by the order of arrival. All three go through the rule now.
**Limit:** a contact whose clock is behind by more than two minutes looks like one whose messages come late: its row shows my newer message until that is older than the answer. The
count and the notice are right. **And this device's own clock:** a message that was stored while it was days ahead stands at the end of the history after a reload, and can come back into the row at an open until that day is over.

## 6 · Decisions of the lead (the prompt left them open)
- In the main chat the title stays the name of the contact, with the chevron; in a thread it is the name of the thread and the contact stands in the line under it.
- "New thread" stands last in the panel, as drawn, and stays in view over a long list.
- **Search:** the chat page has no search today, so no "nothing found" can be false. The search of the chats list reads names and last messages, as before.
- A row that the user makes in the main chat from a thread (a payment, an app invite, a call) does not move the page: a toast says where it is. A page that moved by itself would send
  the next words into another thread.
- Item 1 alone (`flagAgentThreads` OFF): new words go into the shown thread, as before the batch, but never below 0.
- A message that was sent while the page showed another thread: the sound and the notice are those of a closed chat.

## 7 · Size
App C# budget: +700 code lines (the prompt's guess was +300: the list with its limit, the store and the page half are three new files; § 5 came during the build with two more). No page limit is raised.
