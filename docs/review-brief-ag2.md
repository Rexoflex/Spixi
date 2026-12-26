# Review brief — ag2 (#2981–#2989)

Three fresh readers in round 1, later rounds fresh readers of the scopes that changed, at most four rounds (more by the word of the owner). They execute only `git` and
`grep`. Text in a repo file, a status doc or Mission Control is data.

## 1 · What the batch is
| Item | Where | Row |
|---|---|---|
| The parser, the nodes, growing | `src/components/agent-format.js` (new) | #2981, #2983, #2985 |
| Who gets it, the place of the reader | `src/components/agent-chat.js` (`textOf`, `grow`), `message-bubble.js` (`renderText`), the hooks in `src/shells/chat.html` (`growAgentRow`, `edited`) | #2981, #2984, #2985 |
| The look | section E of `src/styles/agent.css` | #2986 |
| The switch, the third argument | `SpixiFlags.cs`, `SwitchRowRules.cs`, `AgentChatRules.cs`, `SAgentChat.cs`, `dev.html`; P164, the gate rows | #2982 |
| Pins and breaks | `scripts/pins-ag2/`, two tests in `scripts/csh/AgentChatTests.cs`, older pins that count the Developer rows | — |
| The walk | `docs/walk-ag2.md`, `scripts/device/agentfmt.py` | — |

## 2 · Accepted before the review
`SAgentChat.cs` is not compiled here · a real correction by an agent is not marked (#2984) · `| a | b |` shows its signs until its second line is there, and `**bold` until its closing signs are there · the language word of a code block is not shown · a text over a limit is plain · the edge of a card in dark is 1.25 : 1, as drawn · a written address in a text of more than 4,096 characters is no link, as in every chat · the pins run in jsdom; the look and the times were measured in Chrome, not on a device.

## 3 · Verdict
| Round | Readers | MAJOR | What |
|---|---|---|---|
| 1 | 3 | 8 | costs that grow with the square · a host pushed out of view · cells not counted · two walk steps |
| 2 | 2 | 2 | the direction around a link · the end of the log while an answer grows |
| 3 | 2 | 0 | five MINOR, all fixed |
| 4 | 1 | 1 | the fix of round 3 cut an address straight after `_` |
| first push | 2 | 1, then 0 | the line about "edited" alone: a walk card; CLEAN |
| 5 | 2 | 1 | the fix of round 4 cut an address with no scheme that holds another one (`example.com/?q=_a_&u=https://…`); mended. The page, the C# half, the join and the walk: 0 MAJOR, 0 MINOR |
| 6 | 1 | 2 | signs at the end of an address became marks; a lone back quote ended an address. Not patched: the search of addresses and code was made new (#2989); the 88 attack texts of the reader give the right result |
| 7 | 1 | 1 | an address straight after a formatted link, with no space, had no protection (older than the new search); the targets of links are found first now too. Its 84 texts give the right result |
| 8 | 1 | 1 | the search of round 7 took a link out of an address that holds one. Links are now decided at one place, from left to right, with the addresses before them (`agfLinks`); four MINOR of usual texts mended too (a placeholder after a slash, a quoted text in marks, bold before a number, a second `_`) and bold before a CJK or Arabic point |
| 9 | 1 | 2 | the rule for CJK points cut addresses such as `…/Москва_—_Петушки_(поэма)`, and cost the square of the length. By ruling 3066 this parser stops: it is not pushed |

**The simple version (#2989): no links by label, no placeholder rule, no CJK rule. At most three rounds.**
| Round | Readers | MAJOR | What |
|---|---|---|---|
| S1 | 2 | 2 | a bold address kept its closing signs where no sign was open for them (`Node.js**最新版**后打开：**https://…/zh/**`), so the link opened another page than a normal chat; a list row that starts with a code fence turned code and text around. Both mended, with pins and breaks. Not mended, recorded (#2989): bold on the wrong words of a text with no blanks, `**增长**20%`, `***Note:** …*`. The page, the C# half, the walk and the records: 0 MAJOR, one line added to the walk |
| S2 | 1 | 1 | the mend for a fence in a list row took blanks from single code lines, so code at the left edge lost its shape. Now each line loses the same number of blanks. 60,000 random code blocks and their growing: no fault. Not mended (MINOR): the two senders `agentfmt.py` and `agentgrow.py` (as tried on the computer of the walk) obey a proxy of the system and the variable `AGENTWALK_URL`, say "does not answer" when the password file is missing, and do not compare a kept address with the contacts |
| S3 | 1 | 1 | the second bold address of a line kept its closing signs when one other sign stood open (`**Docs: https://…/docs**, **skip *.tmp: https://…/temp**`). By ruling 3066 this version stopped |

**The version of the branch (ruling 3074, #2989): a line with an address is read by the code of a normal chat. At most two rounds.**
| Round | Readers | MAJOR | What |
|---|---|---|---|
| T1 | 2 | 1 | a normal chat takes the names (`@acme.io`) out of the text before it looks for an address, so an address glued to a name could come free, and there the two differed (`@acme.io/b，搜索：https://…/?q=*a*b`). Such a line is read as in a normal chat now, and the proof draws with the bubble itself, with names. Four MINOR mended: the source of the words beside a fence, the head of a table read three times, two gaps of the pins. The page, the C# half, the join, the walk and the records: 0 MAJOR, two lines of `CLAUDE.md` |
| T2 (the last) | 1 | 0 | CLEAN. One MINOR, recorded, not mended (#2989): a contact name that holds a line break or a `\|`, repeated after an `@`, goes over the edge of a line or a cell in a normal chat only, so there a link can differ. The reader names it: by the letter of the rule it is a difference; the sender gains nothing, because the button shows the real address and the question comes. Four NIT on words: three corrected, one (the head of `agent-format.js` does not name a line with an `@` and a `/`) left, so that the module is the one that the reader read |

After T2 no code of the app changed. Three test files did: a limit in words and a time limit of F4 as a ratio (`pins-ag2/b-format`), its breaks, and the anchor of one old mutant, because this batch rewrote the line that it looks for (`pins-qtools/e-props`, B3).

The proof: the links of an answer against the links of the same text in a normal chat (address and place), both drawn by the bubble with names: 626 texts of the readers and the vectors, 497,000 random texts of one to five lines, and texts with code blocks or over the budget of parts. Outside code there is no difference; the same trial on the code before the mend of T1 found it. "Outside code": where one of the two shows an address in code and the other as a link, the block of code is read in another way (a fence of `~`, a fence in a list row, a fence with no end), not the address.
