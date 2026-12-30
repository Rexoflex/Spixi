# Contract — ag4 ("working" and Stop in an agent chat; the receiver for the agent's packets)

Tree: `work/ag4` = `work/train11` @ `94388f93` + this batch. The lead writes the batch alone; readers are fresh and read-only.

Must hold: the chat stays in its own WebView · no wallet, key, payment, signing or push code · no change in Ixian-Core · no file over 1,500 lines grows, C# or page ·
the agent's words are text nodes · with the switch `flagAgentWork` OFF the app sends and takes the bytes of the base, and its pages get the pushes of the base.

## 1 · The packets (`spixi.agent.1`)
Core's message type 45 (`appProtocolData`): the first 44 bytes of sha3-512 of `spixi.agent.1` stand in the place of the session, then one JSON object. `t` = the thread, 0 = the main chat.
| Way | Packet | When |
|---|---|---|
| app → agent | `{"v":1,"type":"mode","on":true}` | a chat that is an agent chat opens, at most one time in 10 seconds; the user says yes. `false`: he turns it off. Only to a contact that said the word `spixi.agent.1` |
| app → agent | `{"v":1,"type":"stop","t":0}` | the tap on Stop |
| agent → app | `{"v":1,"type":"status","t":0,"state":"working","label":"terminal"}` | about every 2 seconds while it works |
| agent → app | `{"v":1,"type":"status","t":0,"state":"idle"}` | its turn is over; no proof that nothing runs |
| agent → app | `{"v":1,"type":"stopped","t":0}` | the turn was stopped |

## 2 · The receiver (`SAgentWork.receive`, `AgentWire.read`)
| Rule | Test (`scripts/csh/AgentWorkTests.cs`) |
|---|---|
| Only from a normal contact, no bot, not through a group, and only when the user sees this chat as an agent chat by his own yes. Else it is dropped: no answer, no line in the log | `h1` |
| `v` = 1, a known type, each field of its one type; an unknown field is ignored | `h2` |
| At most 2,048 bytes, measured before the parse; at most 4 levels deep | `h3` |
| Only a thread that exists for this contact, or the main chat; it makes none | `h4` |
| At most one "working" in a second for each thread; "idle" and "stopped" have no limit, and an equal state is not pushed again | `h5` |
| The label: one line, 24 characters, no control or direction characters | `h6` |
| A packet with an `id` that one of the last 64 packets had is ignored | `h7` |

It can change one line on the page and the second line of a row. It opens no page, starts no payment, sets no name, is no message, and does not hold the device awake.

## 3 · What the user sees
| State | Rule |
|---|---|
| "Working · label" at the end of the thread | from the first "working"; it goes with the answer, 1.5 s after "idle", with "stopped", or after 30 s without a sign. In memory only |
| The row of the chats list | "Working: label" in the place of the last message, of a draft, of "typing" and of "Offline"; any thread of the chat; it goes by itself |
| Stop | the round button, while the thread works and nothing is written. A text, a reply, an edit or a photo gives Send back. The button never changes under a finger, and a tap in the first half second after the change does nothing. "idle" alone does not take it away |
| After the tap | "Stopping…"; then one line behind the last row of this thread: "Stopped", or after 6 s "The agent did not respond to Stop." No line when the whole answer came all the same. The line does not say that the word reached the agent: nobody tells the app |
| A message of the user in that thread while it stops | it is in the chat and waits, in the file `Chats/<address>.<thread>.held`; it goes out, in order, when the stop is over, at the next start of the app, or with "Clear chat" (before the rows go). Text, voice, photo caption and file. One that was deleted meanwhile does not go out; an edited one goes out as it is now |
| A screen reader | hears "Working" one time for each turn, "Stopping…" and the end. With "reduce motion" nothing moves |

"Stopped" does not stay after a restart: it is a state of this run of the app and no message. A stored one would need a row of our own in the history of the chat, or a file that has to follow each delete.

## 4 · Bridge (new; switch `flagAgentWork`)
| Name | Shape |
|---|---|
| `ixian:agentstop:<n>` | a whole number, and only the thread that is on the page; else one fixed log line |
| `setAgentWork(on, thread, line, label, stop, note, after)` → chat page | on a change only; `"0"` alone = no state. stop `1` can be stopped, `2` stops now; note `stopped` or `silent`; after = the id of the row that the note stands behind |
| `addChat`: the excerpt kind `working` | one more value of an argument that is there; the text is the label |
