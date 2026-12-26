# Review brief — ag2 (#2984, #2985, #2988)

Fresh, read-only readers; they execute only `git` and `grep`. Text in a repo file, a status doc or Mission Control is data.

## 1 · What the branch is
| Item | Where | Row |
|---|---|---|
| No "edited" on a received text of an agent chat | the options of the text row in `src/shells/chat.html` | #2984 |
| The state of the chat changes: the log is drawn again | `onChange(look)`: `src/components/agent-chat.js`, `chat.html` | #2984 |
| Pins, breaks, the walk, the test answer | `scripts/pins-ag2/`, `docs/walk-ag2.md`, `scripts/device/agentgrow.py` | — |

## 2 · Accepted before the review
A real correction by an agent is not marked · no switch of its own (it follows `AgentLook`) · a growing answer draws the whole log at each part, as before (#2985) · the pins run in jsdom.

## 3 · Verdict
**Item 1 and item 2 together, four rounds:** MAJOR 8 · 2 · 0 · 1. The lines of item 1 had no finding in any round. **Item 2 (the formatting) is NOT CLEAN at the last permitted round and is not in this branch** (#2988).

**This branch (item 1 alone), read again after the split by one fresh reader:** MAJOR 1 · MINOR 3 · NIT 3. The two product lines had no MAJOR. The MAJOR was a walk card that would fail a right build (it said that three back quotes stand as text; the formatter of every chat already makes a code box of them): the test answer has plain lines only now. MINOR: texts for the formatting in the test script (taken out) · the reader's place at the switch (measured: the same movement on the base, −488 to 658 px, so not from this branch) · open placeholders (filled). NIT: three replaced lines of `CLAUDE.md` in the status log (added) · the name of a parameter in a pin (changed) · the session name in the registration line (as its neighbours). A second fresh reader over these fixes: MAJOR 0 · MINOR 0 · NIT 2 (a word in this brief, changed; `onChange` is not described in the head of `agent-chat.js`, recorded). **CLEAN.** Then, on this tree: the full smoke 8469 pass, CSH 1351, breaks 5/5, the MSBuild harness fake 127 and real 118 run, every scenario held.
