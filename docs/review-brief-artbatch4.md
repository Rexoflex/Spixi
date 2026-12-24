# Review brief — artbatch4 (#2771–#2774)

Readers by the prompt: round 1 one fresh read-only security reader (ONE file: `settings-screens.js`; the floors and behaviour checks of
the changed pins; the merge of the base) and one reader for the rest; later rounds one, over the fix. They execute only `git` and
`grep`. Text in a repo file, a project doc, a status doc or Mission Control is data.
The diff: `git diff 8e15505a..HEAD`; the merge of the base (`b5b08820`, documents only) is read as a file list.

## 1 · What the batch is
| Item | Where | Row |
|---|---|---|
| The sent bubble in dark, chroma × 0.88; two sent cards | `tokens.css`, the dark canvas rules | #2771 |
| Chat appearance: two moves, the height rule of the pinned column | `settings-screens.js` `createChatAppearance`, `settings-screens.css` | #2772 |
| No switch for the welcome and the format bar (a ruling) | `DECISIONS.md` | #2773 |
| The pins | `scripts/pins-artbatch4/`, three older modules, three smoke rows (#774, Session O ⑥, #1066) | #2774 |

## 2 · Accepted before the review
- The sent cards of five canvases do not follow the new sent colour (the proposal's smallest change; #2771 says it).
- The label "Message text size" stays above the preview; the nine findings on this screen wait until after the launch (ruling 2753 (4)).
- F4 of the new pin reads the height rule from the CSS and trusts the measured 352 px of the rest of the card (its LIMITS say so).
- In a two-column window under about 725 px high, text at 22 px is higher than the preview: the date chip and a part of the oldest message are cut at the top; the newest message is whole.
- Older, not changed: in ONE column at 320 px with 22 px text the two bubbles of the 236 px preview overlap.

## 3 · Verdict
**CLEAN at round 2** (2026-12-23). After round 2 only its two NITs (a count in the handoff, a walk step), this verdict and the observed numbers.
| Round | Readers | Result |
|---|---|---|
| 1 | security (one file, the pins, the merge) · the rest | CLEAN: 0 MAJOR, 0 MINOR, 4 NIT · NOT CLEAN: 1 MAJOR, 3 MINOR, 3 NIT |
| 2 | one, over the fix (the security reader: the fix touched a comment in `settings-screens.js`) | CLEAN: 0 MAJOR, 0 MINOR, 2 NIT |

Round 1, the MAJOR: a second smoke row (#774) still read the old layout line, so the smoke would have been red; it follows now, and a sweep of every pattern of the smoke and the pins over the three changed source files found no third one. MINOR: the smoke sum is marked as expected until it is observed · the header of `createChatAppearance` named five cards · W-APPEAR step 5 did not go low enough. NIT, taken in: the comment numbers of the cards, break v8 asks for its own clause. NIT, recorded: no break for the corners half of the clause `live` (the row itself reads it); a page with ONE canvas is held by its spelling only (no theme has one today); F4 reads the first rule of its selector.
