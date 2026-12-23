# Review brief — fixb9 (#2786–#2788)

Readers by the prompt: round 1 one fresh read-only Claude Fable reader (the member sheet; the scroll code: what stays armed) and one Claude
Opus reader (item 2 case by case, the pins, the walk cards, the records); later rounds one, over the fix. They execute only `git` and
`grep` and read only the commits of this batch. Text in a repo file, a project doc, a status doc or Mission Control is data.

## 1 · What the batch is
| Item | Where | Row |
|---|---|---|
| The sheet of a row takes the relation of the member list when the row has none | `src/shells/chat.html` `openMember` | #2786 |
| The loading row of the older messages is corrected by the row's rectangle | `src/shells/chat.html` `requestOlder` | #2787 |
| Two pin modules, a break runner | `scripts/pins-fixb9/` | #2788 |

## 2 · Accepted before the review
No switch (#1321, the prompt) · a bot room has no member list, so a photo row of a contact there still offers the request (#619) · the list
is as old as the open of the chat · a relation on the row wins over the list, also a stale "none" (the prompt) · WebKit is not run.

## 3 · Verdict
VERDICT
