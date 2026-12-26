# Agent contract — ag2 (agent mode, batch 3: formatting, and an answer that grows)

Tree: `work/ag2` on `work/ag1` @ `e399cf0b`. Two authors: the lead (pages, module, styles, pins `b-*`, records) and one builder for C# (A).
A file outside the own row: stop and ask the lead.

Holds for both: the chat stays in its own WebView · no network · no signing, payment, key or password code · no change of an existing
verb, push or argument · edit `src/`, never `Spixi/Resources/Raw/html` by hand · nothing in Ixian-Core · a comment says what or why,
never history (no session name, batch name, ruling number, "was before" in an added comment) · files over 1,500 lines do not grow by a
physical line · **not touched:** `LaunchPage`, `RestoreMoves`, `Node`, `SettingsPage`, `EncryptionPassword`, `BackupPage`, `Spixi/Resources/Raw/lang`,
the platform WebView handlers, `MiniAppPage`, `composer.js`, `msg-format.js`, `link-rule.js`, `EditRules`, `StreamProcessor`.

## 1 · Interfaces
| Name | Shape | Provider | Consumer |
|---|---|---|---|
| The switch | `AgentFormatFlags.On`, key `flagAgentFormat`, Developer row `agentformat`; absent = ON; a stored 0 acts only in dev mode; a store that throws keeps it ON (the form of `AgentLookFlags`) | A | A |
| The switch on the page | the push `setAgentChat(state, offline)` of the chat page gets a THIRD argument `"1"` only when state is `"1"` and the switch is ON. In every other case the push is the one of today: two arguments, same values. The chat info push does not change. No cap word: `setCaps` goes to every chat, and every other chat keeps its pushes | A | lead |
| `createAgentChat(…)` | `.textOf()` → the renderer for a received row or null, `.grow(row, text)` → true when the row was updated in place | lead | `chat.html` |
| `src/components/agent-format.js` | `parseAgentText(text)` → blocks · `renderAgentText(text, { onText, onCopyFail })` → one node `div.c-agent-md` · `growAgentText(node, text)` → true; in the same node only the changed blocks are replaced | lead | `agent-chat.js`, pins |
| `createMessageBubble({ renderText })` | an optional renderer of the text; absent = `renderFormat`, as today | lead | `chat.html` |

## 2 · Ownership
| Who | Owns | Owes |
|---|---|---|
| **A · C#** | `Spixi/Utils/SpixiFlags.cs`, `SwitchRowRules.cs`, `SAgentChat.cs`, `AgentChatRules.cs` · `scripts/csh/**` · one row in `src/shells/dev.html` · packet P164 with its README row, the gate section · the older pins that count the Developer rows or freeze these files · `scripts/pins-ag2/a-cs.mjs`, `breaks-a.mjs` | tests and pins with their breaks |
| **Lead** | everything else | the module, the look, growth, the measures, the walk, the records |

Size: app C# at most +25 code lines.

## 3 · Decisions of the lead
- "edited" goes away under the agent look itself (item 1 has no switch of its own); the formatting and the update in place go with `AgentFormat`.
- A number of a list is shown as the agent wrote it (text, not an attribute).
- Rows deeper than one level inside a list stand on the second level. A newline inside a paragraph stays a new line, as in every chat.
- `edited` is decided on the page only.
