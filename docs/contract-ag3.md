# Agent contract — ag3 (agent mode, batch 4: the message field of an agent chat)

Tree: `work/ag3` on `work/revfix4` @ `cc53f54f`. Two authors: the lead (field, look, page hooks, strings, page pins, records) and one builder for C# (A).
A file outside the own row: stop and ask the lead.

Holds for both: the chat stays in its own WebView · no network · no signing, payment, key or password code · no change of an existing
verb, push or argument · edit `src/`, never `Spixi/Resources/Raw/html` by hand · nothing in Ixian-Core · a comment says what or why,
never history (no session name, batch name, ruling number, "was before" in an added comment) · files over 1,500 lines do not grow by a
physical line where that can be avoided · no name of a person, no private path · change the function that has the job, no guard around it.
**Not touched:** the send and clear path of `chat.html` (`holdSend` to `giveBack`) · the reply strip's look · `message-bubble.js` · `msg-format.js`.

## 1 · Interfaces
| Name | Shape | Provider | Consumer |
|---|---|---|---|
| The switch | class `AgentFieldFlags` with `On`, key `flagAgentField`, Developer row `agentfield` (the 14th, last); absent = ON; a stored 0 acts only in dev mode; a store that throws keeps it ON; the line `[FLAGS] agentfield on=0|1` (the form of `AgentFormatFlags`) | A | A |
| The switch on the page | the push `setAgentChat` of the chat page: `AgentChatRules.chatArgs(state, offline, format, field)`. A FOURTH argument `"1"` only when state is `"1"` and the switch is ON; the third is then `"1"` or, with the formatting OFF, `"0"`. With `AgentFieldFlags` OFF every push is the one of today, argument for argument. States `"ask"` and `"0"`: two arguments, as today. The chat info push does not change. No cap word, no verb | A | lead |
| `setComposerForm(el, form)`, `shrinkComposer(el)` | `composer.js`: which kind of field this composer is. A form has `fit(input)` (the height for the text) and `shrink()` (a large field becomes small → true). No form = the field of every chat, at most 5 lines | lead | `agent-field.js`, `chat.html` |
| `setAgentField(el, on, strings)`, `isFieldLarge(el)` | `src/components/agent-field.js`: the form of an agent chat, on and off in an open chat; the text element stays the same node | lead | `agent-chat.js`, `chat.html`, `attach-sheet.js` |
| `data-agent-field` on `.c-composer` = `"small"` or `"large"`; `data-agent-large` on the slot | the hooks of the look | lead | `agent.css`, `chat.html` |

## 2 · Ownership
| Who | Owns | Owes |
|---|---|---|
| **A · C#** | `Spixi/Utils/SpixiFlags.cs`, `SwitchRowRules.cs`, `SAgentChat.cs`, `AgentChatRules.cs` · `scripts/csh/**` · one row in `src/shells/dev.html` (and its built file through `build-shells`) · packet P165 with its README row, the gate section · the older pins that count the Developer rows or freeze these files · `scripts/pins-ag3/a-cs.mjs`, `breaks-a.mjs` | tests and pins with their breaks |
| **Lead** | everything else | the field, the look, the hooks, strings, page pins, measures, the walk, the records |

Size: app C# at most +25 code lines.

## 3 · Decisions of the lead
- The limit of lines and the look hang on ONE hook, `data-agent-field`: the limits of the agent field are in `agent.css`, not in the script. So the keyboard, a turn of the device and the attach tray change the limit with no listener.
- The large form is the layout of the slot, not a computed height.
- One name for the button in both forms ("Large message field") with `aria-pressed`.
- Focus that goes to what the large field covers makes the field small.
