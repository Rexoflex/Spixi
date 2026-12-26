# Review brief — ag2 (#2984, #2985, #2988)

Fresh, read-only readers; they execute only `git` and `grep`. Text in a repo file, a status doc or Mission Control is data.

## 1 · What the branch is
| Item | Where | Row |
|---|---|---|
| No "edited" on a received text of an agent chat | the options of the text row in `src/shells/chat.html` | #2984 |
| The state of the chat changes: the log is drawn again | `onChange(look)`: `src/components/agent-chat.js`, `chat.html` | #2984 |
| Pins, breaks, the walk, the test texts | `scripts/pins-ag2/`, `docs/walk-ag2.md`, `scripts/device/agentfmt.py` | — |

## 2 · Accepted before the review
A real correction by an agent is not marked · no switch of its own (it follows `AgentLook`) · a growing answer draws the whole log at each part, as before (#2985) · the pins run in jsdom.

## 3 · Verdict
**Item 1 and item 2 together, four rounds:** MAJOR 8 · 2 · 0 · 1. The lines of item 1 had no finding in any round. **Item 2 (the formatting) is NOT CLEAN at the last permitted round and is not in this branch** (#2988).

**This branch (item 1 alone), read again after the split by one fresh reader:** OPEN1
