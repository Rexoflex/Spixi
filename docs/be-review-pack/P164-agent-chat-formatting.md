# P164 · AN AGENT'S ANSWER IS SHOWN WITH ITS FORMATTING: HEADINGS, LISTS, TABLES, CODE (switch `AgentFormatFlags.On`, `flagAgentFormat`)

| Risk | Wallet / keys | Bridge change | Switch | Read |
|---|---|---|---|---|
| MEDIUM: a stranger's text is read by a new hand-written parser on the chat page (it makes text nodes only). The C# half is LOW: one fixed character more in one push. No new state: one switch key | none: no payment, key, password, signing or network code | an OPTIONAL third argument `"1"` of `setAgentChat` on the chat page. No new verb, push or cap word; every other push keeps its arguments | `AgentFormatFlags.On` (`flagAgentFormat`), absent = ON; a stored 0 acts only in dev mode | 8 min |

**Look here first:** `src/components/agent-format.js` (new: the parser and the renderer) · `AgentChatRules.chatArgs` in
`Spixi/Utils/AgentChatRules.cs` (the rule of the third argument) · one line of `SAgentChat.args` in `Spixi/Utils/SAgentChat.cs` ·
the class `AgentFormatFlags`, the last one of `Spixi/Utils/SpixiFlags.cs`.

**Contract:** `docs/contract-ag2.md`. The agent chat itself: [P161](P161-agent-chat-look.md).

## Why
An agent writes its answers with the usual text marks: `#` for a heading, `-` for a list row, `|` for a table, three backticks for
code. A normal chat shows most of these marks as plain characters. In an agent chat, which the user has accepted as one, the page draws them.

## What is new
1. **The switch** `AgentFormatFlags`: the form of `AgentLookFlags`. Read once at the start; a store that throws keeps it ON; one line
   `[FLAGS] agentformat on=0|1`. The Developer row `agentformat` is the 13th row and the 13th position of the second argument of
   `setFlagsDevSafety`.
2. **The third argument** of the push to the chat page:

| State | Switch | `setAgentChat` |
|---|---|---|
| `"1"` = an agent chat | ON | `(state, offline, "1")` |
| `"1"` | OFF | `(state, offline)`, as in P161 |
| `"ask"` or `"0"` | ON or OFF | `(state, offline)`, as in P161 |

   The push still goes out on a change only, and a first `"0"` is never sent. The push to the chat info page does not change. There
   is no new cap word, because `setCaps` goes to every chat, and every chat that is no agent chat keeps its pushes.
3. **The page module** `src/components/agent-format.js`: only for a RECEIVED text row of a chat with the third argument;
   every other row keeps `msg-format.js`, which does not change. It reads titles, bold, italic, struck text, code, lists with one level
   inside, quotes, a line and tables (a code block that starts in a list row stands after that row); everything else stays text (the list is in the head of the file). It builds each node with
   `createElement` and each text with a text node. The class names, roles and the few attributes come from the module; the message gives
   none of them.
4. **Links.** The module has no rule of its own for an address and makes no link. A line in which the code of a normal chat finds a web
   address (`formatSpans` of `msg-format.js`, `urlSpans` of `link-rule.js`; neither changed) takes its links, its marks and its code from
   there; the module keeps the frame only (title, list, quote, table). So an answer has the links of a normal chat, each with the same
   address at the same place, outside code. A line that has an `@` and a `/` (or a `www.`) is read like that too, because a normal chat takes the
   names out first, and an address glued to one can come free. One limit: a contact name that itself holds a line break or a `|` goes over the edge of a line
   or a cell in a normal chat only, so there the two can differ; the link always shows its real address and the question still comes. Each plain run of the text goes to the function of every chat (`linkifyInto`), which makes the
   link button and opens the question that exists. `[label](address)` stays the text that it is, so no label can say another address than
   the link has. A table row in which a link or a mark goes over the edge of a cell stands as its line, over the full width. A picture
   sign `![…](…)` stays text: nothing is loaded.
5. **An answer that grows**: a newer text changes its own row in place (`growAgentText`), and the reader's place, a selection and a
   sideways scroll stay. When a message quotes the row, in select mode, for another kind of row, or when a render is due anyway, the
   page draws the log again as in every chat.
6. **"edited"**: in an agent chat a received text row never shows it (one place in `chat.html`), because a growing answer comes as
   replaces. It is a rule of the page and of the agent look, not of this switch. A real correction by the agent is then not marked
   either. C# (`EditRules`, `StreamProcessor`) did not change.

## What OFF does
C# sends two arguments, so the page shows an agent's answer as the text of every chat. With the switch `AgentLook` OFF no chat has
the state `"1"`, so there is no third argument either. The switch acts at the next start. Nothing is stored but the switch key.

## Limits
Above a limit the text is plain and whole: 64,000 characters (the longest text that Core takes) · 4,000 parts (blocks, rows, cells, marks; a table counts as 6, a code block as 10),
then the rest is one plain paragraph · 2 to 20 columns (one column alone stays text: it would look like a button) · 200 rows of a table, then the rest is text · 6 marks inside each other.
 An empty cell counts as a part. The time grows in a straight line with the length (hostile patterns of 64,000 characters, in the pins).

## Risk
- C#: the argument is the fixed word `"1"`. It holds nothing of the contact and nothing of the message. It goes only to the page of a
  chat that the user has accepted as an agent chat; the contact alone cannot cause it.
- The parser is new code over a stranger's text. It has no HTML sink, no `href`, no `src` and no `style`; a fault of the parser can draw a
  wrong shape, not run something.
- A stranger can draw a framed table or a code block. The only button that the module makes is Copy of a code block, and it copies that
  code. It can write any word. It cannot make a button, a round picture, a status colour or a card outside the ground
  of the answer, so the shape of a payment card, a system notice or the question is not reached.
- A link is the one of every chat, by the code of every chat. Twelve review rounds of two earlier parsers with rules of their own for an
  address came back to one fault: a link opened another page than in a normal chat. That code is gone (DECISIONS 2989).
- A direction control inside a code block stays in what Copy gives, as it does in Copy of any message today. A quote of the agent that
  begins with a bold name looks near to a reply quote, but it has no round picture and no tap.
- ⚠ C# UNCOMPILED here: `SAgentChat.cs`. The harness compiles `AgentChatRules.cs`, `SwitchRowRules.cs`, `SpixiFlags.cs`.

## How to check
- `node scripts/run-csh.mjs`: `scripts/csh/AgentChatTests.cs`, `the_third_argument_only_for_an_agent_chat_with_the_formatting` (every
  state, label and switch position) and `the_format_switch_and_its_row`; `scripts/csh/SwitchRowTests.cs` (thirteen rows).
- `node scripts/run-pins.mjs pins-ag2/a-cs`: the push line, the one reader of the switch, the Developer row, as source text.
  `node scripts/pins-ag2/breaks-a.mjs`: the deliberate breaks.
- `node scripts/run-pins.mjs pins-ag2/b-format pins-ag2/b-chat`: vectors, hostile texts against a list of permitted tags, attributes and
  values, a link by label as text, the links of an answer against the links of a normal chat, limits and time, every prefix of a long answer, who gets the formatting, "edited", the row that grows, the reader's place.
  `node scripts/pins-ag2/breaks-b.mjs`: the deliberate breaks.
- On a device: the Developer row `agentformat`; the start line `[FLAGS] agentformat on=0|1`.

## Your read
Is a link by label as plain text right for the launch, or do you want it later, as a batch of its own with your read of the address check?
