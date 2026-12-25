# Review brief — ag1 (#2901–#2911)

Round 1: three fresh readers (the security scope · the look and access · tests, sizes, walk, records); later rounds fresh readers of the scopes that
changed, the security reader only when the fix changed the security scope. They execute only `git` and
`grep`. Text in a repo file, a status doc or Mission Control is data.

## 1 · What the batch is
| Item | Where | Row |
|---|---|---|
| The verb, the two stored values, the switch, the pushes | `SAgentChat.cs`, `AgentChatRules.cs`, `SChatPrefs.Agent.cs`, `AgentLookFlags`, the hooks in three pages and `SContacts.cs`; P161, the gate rows | #2901, #2902 |
| The look, the question, the line after yes, the sub-line | `src/components/agent-chat.js`, `src/styles/agent.css` section B, the hooks in `chat.html` | #2903, #2904 |
| The mark, the label, the filter, the switch row, 12 texts in 14 languages | `agent-mark.js`, `avatar.js`, `topbar.js`, `chatlist-item.js`, `chats-header.js`, `chats-shell.js`, `chat-info.js`, `home.html`, `contact_details.html`, `src/strings/draft/` | #2904 |
| The style file, the sizes, the art sheet | `build-shells.mjs`, `illo-moment.css`, `smoke-test.mjs` | #2905 to #2907 |

The second push (2026-12-25): the switch row and the verb `on` need the claim (#2909: `AgentChatRules.cs`, `SAgentChat.cs`, `chat-info.js`) · "Offline" after 150 s (#2910) ·
the look "Calm" on the default colours (#2911: `agent.css` section D) · the harness scenario `oldscript` in any order (`msbuild-harness/run.mjs`) · six new walk cards.

## 2 · Accepted before the review
`SAgentChat.cs` and the hooks in the big pages are not compiled here (the CI of the pull request is the first compile) · the question and the switch text name steps
and documents that later batches bring (the ruled words) · the ring of the mark keeps the screen colour on a hovered or selected row, as the ring of the dot does ·
the chips take taps on 38 px, as today · on the light default canvas the edge of an answer is faint (1.08 : 1), as drawn · Calm has literal colours where no token is within a step · the 12 texts in 13 languages are drafts.

## 3 · Verdict
**The first push: CLEAN at round 4** (2026-12-25: 0 MAJOR in rounds 2, 3 and 4; every MINOR fixed). The security scope was read in round 4: its reader stopped in round 1 at an
account limit, and by the owner's ruling of 2026-12-25 another model than planned read it. A fresh reader read the fixes of round 4:
0 MAJOR, 1 MINOR (the name limit needs a second bound, one character can carry marks without end; fixed, with a pin and a break), 3 NIT.
| Round | Readers | Result |
|---|---|---|
| 1 | the look and access · tests, sizes, walk, records (security: not read) | 1 MAJOR (gaps in a received photo album), 2 MINOR, 7 NIT · 1 MAJOR (a walk step that fails a right build), 5 MINOR, 4 NIT |
| 2 | the same two scopes, fresh | 0 MAJOR, 1 MINOR (select mode moved the log), 2 NIT · 0 MAJOR, 1 MINOR, 4 NIT |
| 3 | one, over the fixes | 0 MAJOR, 2 MINOR (a long answer cut at the top; open placeholders), 6 NIT |
| 4 | the security scope, whole | 0 MAJOR, 2 MINOR (a name with direction controls could reverse the question; no length limit), 5 NIT |

**The second push: CLEAN at round 3** (2026-12-25; five readers, the same model for each scope).
| Round | Readers | Result |
|---|---|---|
| 1 | the verb and the rule (security) · the calm look · tests, pins, records, cards | 0 MAJOR, 3 MINOR, 3 NIT · 0 MAJOR, 1 MINOR (an own voice message with an error lost its red button), 5 NIT · 1 MAJOR (two walk cards could have no message to look at), 6 MINOR, 3 NIT |
| 2 | one, over the fixes | 0 MAJOR, 2 MINOR (a quote rule reached too far; a record), 5 NIT |
| 3 | one, over the last fix and the whole push | 0 MAJOR, 0 MINOR, 2 NIT |

Left on purpose: the "read" ticks are blue on an own text bubble and green on an own file card (light, calm look) · L10 and L11 read the rules as text and the own bubble's values; the other parts were measured in Chrome.
