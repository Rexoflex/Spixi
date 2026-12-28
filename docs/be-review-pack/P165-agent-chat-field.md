# P165 · AN AGENT CHAT HAS ITS OWN MESSAGE FIELD (switch `AgentFieldFlags.On`, `flagAgentField`)

| Risk | Wallet / keys | Bridge change | Switch | Read |
|---|---|---|---|---|
| LOW: one fixed character more in one push, nothing of the contact and nothing of the message. No new state but one switch key | none: no payment, key, password, signing or network code | an OPTIONAL fourth argument `"1"` of `setAgentChat` on the chat page; with it the third argument can be `"0"`. No new verb, push or cap word; every other push keeps its arguments | `AgentFieldFlags.On` (`flagAgentField`; this pack calls it `SpixiFlags.AgentField`), absent = ON; a stored 0 acts only in dev mode | 4 min |

**Look here first:** `AgentChatRules.chatArgs` in `Spixi/Utils/AgentChatRules.cs` (the rule of the arguments) · one line of
`SAgentChat.args` in `Spixi/Utils/SAgentChat.cs` · the class `AgentFieldFlags`, the last one of `Spixi/Utils/SpixiFlags.cs`.

**Contract:** `docs/contract-ag3.md`. The agent chat itself: [P161](P161-agent-chat-look.md). The third argument:
[P164](P164-agent-chat-formatting.md).

## Why
A task for an agent is often longer than a chat message. In a chat that the user has accepted as an agent chat, the message field gives
the text more room. Every other chat keeps its field.

## What is new
1. **The switch** `AgentFieldFlags`: the form of `AgentFormatFlags`. Read once at the start; a store that throws keeps it ON; one line
   `[FLAGS] agentfield on=0|1`. The Developer row `agentfield` is the 14th row and the 14th position of the second argument of
   `setFlagsDevSafety`.
2. **The fourth argument** of the push to the chat page. The list ends with the last of the two switches that is ON; the page reads a
   missing argument as OFF:

| State | Formatting (`AgentFormatFlags`) | Field (`AgentFieldFlags`) | `setAgentChat` |
|---|---|---|---|
| `"1"` = an agent chat | ON | ON | `(state, offline, "1", "1")` |
| `"1"` | OFF | ON | `(state, offline, "0", "1")` |
| `"1"` | ON | OFF | `(state, offline, "1")`, as in P164 |
| `"1"` | OFF | OFF | `(state, offline)`, as in P161 |
| `"ask"` or `"0"` | ON or OFF | ON or OFF | `(state, offline)`, as in P161 |

   The push still goes out on a change only: the latch holds the whole list. A first `"0"` is never sent. The push to the chat info
   page does not change. There is no new cap word, because `setCaps` goes to every chat.
3. **The page half** (`src/components/agent-field.js`): the text stands on top, a row of tools under it, and a button makes the field large.
   It is the same text element in both forms, so the text, the cursor and the draft stay. The module sends nothing: the send button and
   its verb are the ones of every chat.

## What OFF does
C# sends the list without the fourth argument, argument for argument the push of P164, and the page shows the field of every chat.
With the switch `AgentLook` OFF no chat has the state `"1"`, so there is no fourth argument either. The switch acts at the next start.
Nothing is stored but the switch key.

## Risk
- The arguments are the fixed words `"0"` and `"1"`. They go only to the page of a chat that the user has accepted as an agent chat; the
  contact alone cannot cause them.
- The one new value for the page is a third argument `"0"`: before, the third argument was `"1"` or missing. The page compares with `"1"`,
  so `"0"` is OFF.
- ⚠ C# UNCOMPILED here: `SAgentChat.cs`. The harness compiles `AgentChatRules.cs`, `SwitchRowRules.cs`, `SpixiFlags.cs`.

## How to check
- `node scripts/run-csh.mjs`: `scripts/csh/AgentChatTests.cs`, `the_fourth_argument_only_for_an_agent_chat_with_its_field` (every state,
  label and position of both switches, and the latch) and `the_field_switch_and_its_row`; `scripts/csh/SwitchRowTests.cs` (fourteen rows).
- `node scripts/run-pins.mjs pins-ag3/a-cs`: the push line, the one reader of the switch, the Developer row, as source text.
  `node scripts/pins-ag3/breaks-a.mjs`: the deliberate breaks.
- On a device: the Developer row `agentfield`; the start line `[FLAGS] agentfield on=0|1`.

## Your read
Is a fourth argument by position fine for you, or do you want one word list in its place before a fifth one comes?
