# Agent contract — ag1 (agent mode, batch 1)

Tree: `work/ag1` @ "ag1: contract and scaffold" on `94209ed3`. Every builder has its own git
worktree. A builder that needs a file outside its row stops and asks the lead.

Must hold for everyone: the chat stays in its own WebView · no network · no signing, payment, key or password code · no
change of an existing verb, push or argument · edit `src/`, never `Spixi/Resources/Raw/html` by hand · nothing in
Ixian-Core · a comment says what or why, never history (R2: no session name, batch name, ruling number or "was before" in
an added comment) · no probe outside the dev fence (R5) · **`HomePage.xaml.cs`, `SingleChatPage.xaml.cs` and
`ContactDetails.xaml.cs` are over 1,500 lines and must not grow by one physical line (R6)**: new code goes into a new
partial file; a hook goes on an existing line. App C# in total: at most +140 code lines.

**The five rules (a reader checks each):** (1) the claim is the contact's own word: it changes the look only, gives no
right, no other message path, no trust · (2) the mark and the label do not look like "verified", "safe" or "online" ·
(3) an agent's text and name are a stranger's text: DOM text nodes only · (4) with the switch OFF, and for every chat that
is not an agent chat, the pages get the same pushes (same count, same arguments) and paint the same pixels as on the base ·
(5) nothing here can start, show or approve a payment.

## 1 · Interfaces
| Name | Shape | Provider | Consumer |
|---|---|---|---|
| Who can be one | an approved contact (`approved` and `FriendState.Approved`) of `FriendType.Normal` that is not a bot | A | all |
| The claim | the stored answer `friend.supportedProtocols` holds `spixi.agent.1` (`SpixiProtocols.AgentId`). `ids()` does NOT list it | A | A |
| Stored values | two Preferences per contact, stored only when true: `agentchat.<address>` (shown as agent chat), `agentasked.<address>` (the question was answered). Any verb that is accepted sets "asked" | A | A |
| The verb | `ixian:agentchat:on` / `ixian:agentchat:off`, exact, ordinal, no other tail. Accepted by the chat page and the chat info page for THEIR contact only (the verb carries no address). `on` needs the claim; `off` is always accepted for a contact that can be one. Refused (one fixed-word log line, no address): switch OFF · cannot be an agent chat · any other tail · `on` with no claim | B, C send | A |
| Push to the chat page | `setAgentChat(state, offline)`: state `"1"` = agent chat · `"ask"` = show the question · `"0"` = neither; offline `"1"` / `"0"`. Sent on a CHANGE only, before the first message of a load; a first `"0"` is never sent (rule 4). The latch resets with the document | A | B |
| Push to the chat info page | `setAgentChat(on)`: `"1"` / `"0"` = the row shows with this position; `""` = no row (sent only after a row was shown). On a change only. `"1"` for an agent chat, also when the claim is gone (so it can be switched off); `"0"` only for a contact with the claim. Never sent when the contact has no claim and is no agent chat, cannot be one, or the switch is OFF | A | C |
| Push to the chat list | `addChat` gets a 15th argument ONLY for an agent chat: `"agent"` or `"agent-offline"` (the 14th is then sent as `""` where it was absent). Absent = not an agent chat. `setContactStatus` is unchanged | A | C |
| "Offline" is known (C#, pure) | the own app has had a connection for at least 150 s without a break AND presence is not hidden (`PresenceDisplay.presenceHidden`) AND `PresenceDisplay.shownOnline` is false AND a last sighting is known AND it is older than `PresenceDisplay.OnlineWindowSec` (150 s, the time of a person's green dot). In every other case: no label | A | B, C |
| Live row | when an agent chat's list value changes with time alone, C# pushes that one row again (`UIHelpers.pushChatRowLive`), once per change; it walks only the agent rows it already pushed, never all contacts | A | C |
| The page attribute | `<html data-agent-chat>` on the chat page only, present only while state is `"1"`. All look rules hang on it | B | later batches |
| `createAgentMark()` in `src/components/agent-mark.js` | returns the mark element (`span.c-agent-mark`, inline SVG, DOM built, `role="img"`, `aria-label` = strings.agentLabel) | C | C |
| `createAvatar({ …, agent })` | `agent: true` → `data-agent` on the avatar and the mark in the place of the dot; the dot is never made. Default false = unchanged | C | B, C |
| `createTopbar({ identity: { …, agent } })` | passes `agent` to the avatar | C | B |
| `src/components/agent-chat.js` | the chat page logic (state, attribute, question card, line after yes, sub-line text) | B | `chat.html` hooks |
| Style file | `src/styles/agent.css`, built as `spixi.agent.css`, linked by `chat.html`, `home.html`, `contact_details.html` (scaffold is in place). Section B = chat page, section C = mark, label, list, info, section D = Calm: the colours of an agent chat when the canvas is the default (`data-chat-ground="flat"`) and no bubble colour is picked (no `data-chat-sent`); set on the canvas and on the message log, never on the root. The token `--surface-agent-answer` is defined there | B, C | — |

### Strings (the inline English fallback must be EXACTLY this text; C owns every file of `src/strings` and `lang/`)
| Key | English | Used by |
|---|---|---|
| `agentAskTitle` | {name} says it is an agent | B |
| `agentAskBody` | Show this as an agent chat? The chat gets a new look, and {name} can show you its steps, documents and questions. {name} gets no other rights. | B |
| `agentShow` | Show as agent chat | B (yes button), C (switch row) |
| `agentAskNo` | Keep as normal chat | B |
| `agentNow` | Now an agent chat. | B |
| `agentNowLink` | Change it in chat info | B |
| `agentSwitchHelp` | Changes how this chat looks and shows steps, documents and questions. | C |
| `agentLabel` | Agent | C |
| `agentOnline` | Online | C |
| `agentOffline` | Offline | B, C |
| `agentOfflineSeen` | Offline, {seen} | B ({seen} = the existing `formatLastSeen` text) |
| `chatsFilter_agents` | Agents | C |

`{name}` is filled with split/join (a name can hold `$&`), as DOM text.

## 2 · Ownership
| Builder | Owns | Owes |
|---|---|---|
| **A · C#** | `Spixi/**/*.cs` · `scripts/csh/**` · `src/shells/dev.html` (ONE row for the switch) · `docs/be-review-pack/P161-agent-chat-look.md` and its README row · the gate rows in `docs/security-handover-gate.md` · `scripts/pins-ag1/a-*.mjs`, `breaks-a.mjs` | the C# tests with breaks; the pins with the developer row count |
| **B · the chat page** | `src/shells/chat.html` · `src/components/agent-chat.js` · section B of `src/styles/agent.css` · `src/styles/components/illo-moment.css` (new) · `scripts/pins-ag1/b-*.mjs`, `breaks-b.mjs` | the look, the question, "Offline, last seen …", the art sheet cut with its proof |
| **C · list, info, shared parts** | `src/shells/home.html`, `src/shells/contact_details.html` · `src/components/agent-mark.js`, `avatar.js`, `topbar.js`, `chatlist-item.js`, `chats-header.js`, `chats-shell.js`, `chat-info.js` · section C of `src/styles/agent.css` · `src/strings/**`, `Spixi/Resources/Raw/lang/**` · `scripts/pins-ag1/c-*.mjs`, `breaks-c.mjs` | the mark, the label, the filter, the switch row, 12 keys in 14 languages |
The lead owns: `scripts/build-shells.mjs`, `scripts/build-demo-bundle.mjs`, `scripts/smoke-test.mjs`, the built files, the records.

## 3 · Decisions of the lead (the prompt left them open)
- The user's own messages keep today's look on every picked canvas and bubble colour; on the default colours they are soft blue (section D of the style file).
- Only a received TEXT row becomes a soft bubble. Payment cards, files, media, calls and app cards keep their own look.
- The line after "yes" of the picked drawing is built ("Now an agent chat. Change it in chat info"); it is not stored and leaves with the page.
- In the chat info the line under the name reads "Agent · Online", else "Agent · last seen …" (the text of today), else "Agent".
- The switch in the chat info also counts as an answer: the question does not come after it.
- When the last agent chat goes, the chosen filter "Agents" falls back to "All" as "Requests" does.

## 4 · What each builder returns
The list of changed files · per pin: the command, the green line, the break and its red line · what is not proved · what it
saw outside its scope (a note, not a fix). Commit your work in your worktree branch; never push.

## 5 · Stage 2 (what a later deletion of the switch removes)
| Switch | Old path | Plumbing | Pins |
|---|---|---|---|
| `AgentLook` (`flagAgentLook`) | none is kept twice: OFF sends no push and refuses the verb | the flag class, its developer row | the OFF rows of the C# tests and pins |
