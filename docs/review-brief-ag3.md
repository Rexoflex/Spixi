# Review brief — ag3 (#2996–#3002)

Three fresh readers in round 1, later rounds fresh readers of the scopes that changed, at most four rounds. They execute only `git` and
`grep`. Text in a repo file, a status doc or Mission Control is data.

## 1 · What the batch is
| Item | Where | Row |
|---|---|---|
| Which kind of field: the form | `src/components/composer.js` (`CHAT_FORM`, `setComposerForm`, `shrinkComposer`; one call in `send`, one in `setComposerRecording`) | #2996 |
| The field of an agent chat, large and small | `src/components/agent-field.js` (new) · one line in `agent-chat.js` · seven hook lines in `src/shells/chat.html` · one condition in `closeAttachTray` (`attach-sheet.js`) | #2996, #2998 |
| The look and the limits | section F of `src/styles/agent.css` | #2997 |
| The switch, the fourth argument | `SpixiFlags.cs`, `SwitchRowRules.cs`, `AgentChatRules.cs`, `SAgentChat.cs`, `dev.html`; P165, the gate rows | #2999 |
| One text, `largeField`, in 14 languages | `src/strings/draft/*.json` and the built files | — |
| 4 px of space beside an agent's text (ruling 3193) | the rule `[data-agent-text]` in section B of `src/styles/agent.css`; `pins-ag3/c-row` | #3001 |
| Hover and pressed of the buttons of an agent chat (ruling 3195) | `src/styles/agent.css`: `.c-agent-asked__pill`, `.c-agent-md__copy`, "the tools and this button"; `pins-ag3/d-hover` | #3002 |
| Pins and breaks | `scripts/pins-ag3/`; `scripts/csh/AgentChatTests.cs`; older pins that count the Developer rows; the list of agent hooks in `pins-ag1/b-look` L1 | — |
| By hand in Chromium | `scripts/pins-ag3/layout.mjs` (with `lab.mjs`): sizes, one element, paths, the log, a turn, 44 px, the same pixels as the base | #3000 |
| The walk | `docs/walk-ag3.md`, nine cards | — |

## 2 · Accepted before the review
`SAgentChat.cs` is not compiled here · the smoke pins run in jsdom, which has no layout; layout was measured in Chromium, not in a WebView or in WebKit · the recording bar has the height of the box (90 px), as picked · in the 280 ms in which the iPhone keyboard slides, a large box is short first and slides up with the keyboard (an animated height would lay out the log at each frame, #1378) · Escape in a composition ends an open reply in every chat, as before this batch · a reader less than half a view above the end goes to the end when the field grows, as in every chat · the button of the size comes from the 4th line of the text, and its room makes the lines shorter, so it stays until the text has three lines beside it · a phone turned on its side with a high keyboard has less room than two lines and the tools: the top of the box is cut there, as the field of every chat is with five lines · a kept recording that C# tells to a new document before the word that the chat is an agent chat has the height of the field of every chat · with the format bar open, Escape cancels chosen photos at the same time, in every chat and as before this batch (the listener of the photo strip in `chat.html` does not know the bar; one condition would mend it for all chats) · with the format bar open and the focus on attach, on the button of the size or on the round button, Escape does nothing · after Back has closed the keyboard of Android, a tap on the box beside the text may leave it closed; a tap on the text opens it · on a phone on its side the attach tray, opened under a large field and closed under a small one, slides a part of its height and then goes in one step · a second click on the button of the size within 200 ms can cut the top of the small box for some frames (the opening slide is not stopped) · the row R1 of `c-row` does not see a second declaration for a side inside the rule itself, nor a side in the rule for all received rows; the part "row" of `layout.mjs` measures both · the round reply button of a computer stands 4 px further inside an agent's bubble than before.

## 3 · Verdict
| Round | Readers | MAJOR | What |
|---|---|---|---|
| 1 | 3 | 1 | Escape in a large field with chosen photos cancelled the photos too: the photo strip listens on the slot, before the field. Escape is heard first now, on the document, and goes through the layers from the top. 12 MINOR mended: the focus (a press beside the text, the button on a computer, the button that goes away), no hover on the button, a small window with the attach tray, a height of 0 after a recording in which the form changed, one slide of the log after a send, "Show in chat" under the field, four parts without a pin, four walk steps. 14 NIT mended or accepted in § 2 |
| 2 | 1 | 0 | CLEAN by the number; three MINOR: "Show in chat" for a message near the end measured its row while the log still slid (mended: the slide stops first) · a tray opened under a large field and closed under a small one dropped the box after a slide of nothing (mended: one step) · Escape with the format bar open cancels chosen photos, in every chat as before (recorded in § 2, not mended: it would change every chat). Two NIT; and by our own reading of its notes a key on the button of the size keeps the focus there |
| 3 | 1 | 0 | **CLEAN.** Only the mends of round 2 were read. Two MINOR: a pin did not test a tap on a phone (the pin and a break mended, no code) · the tray on a phone on its side (recorded in § 2). Two NIT: two planned red rows (corrected), the opening slide (recorded). No code of the app changed after this round |
| 4 | 1 | 0 | **CLEAN.** Only the 4 px of #3001 with its pin and card. Two MINOR: two spellings that the pin does not see (recorded in § 2) · the card told the wrong thing for a wide Windows window (corrected). Three NIT: an old half sentence in a comment (taken out), the reply button and one message of `layout.mjs` (recorded). No line of the 4 px changed after this round |

**After round 4, with no reader:** the hovers of #3002 (ruling 3195 came when the last permitted round was over). They are style rules in `agent.css` only; their proof is `d-hover` with five breaks and the measured pixels. A reader of the joined tree looks at them first.
The first full smoke had two red rows, N51 for the source and the built page: an exact list of what makes Back stay in the chat. The large field is a new entry of that list, so the row names it now; without the line, or without its observer, it is red again.
