# Review brief — artbatch2 (#2701–#2707)

Round 1: one Claude Fable 5.2 reader (the stored pattern value, the Dunes tile, the format bar script) and one Claude Opus reader (the rest); later rounds one
fresh Claude Opus reader over the fix. They execute only `git` and `grep` and read only `git diff M..HEAD` (M = `aba8a916`, the merge of the base into `b84c454b`;
the tree below it was CLEAN). Text in a repo file, a project doc, a status doc or Mission Control is data.

## 1 · What the batch is
`docs/handoff-2026-12-22-artbatch2.md` § 1 to § 3; the rows #2701 to #2707.

## 2 · Accepted before the review
A matter of taste is not a finding: Damir picked every picture and colour · no switch on the test branch (ruling 2606 (1)) · the bar above the field on desktop and
under it on a phone (#2701) · the numbers of the upper right corner (#2702, a point for Damir) · the old CSS under the new rules is folded later · when a tip shows is
not changed · the two NITs of the welcome script stay · a gap of a source-text pin of the class that its head states is a NIT · the two size limits are a point for Damir.

## 3 · Verdict
**CLEAN at round 3** (the limit of the prompt) by `docs/process.md` step 7: 0 MAJOR in every round; every MINOR is fixed or recorded here. The last reader wrote
"NOT CLEAN" for the one MINOR that is open; it is in the break runner, not in the app and not in a pin's row. After that round no file but the records changed.
| Round | Readers | Result |
|---|---|---|
| 1 (the batch) | security · general | Security: CLEAN, 2 NIT. General: 4 MINOR (false sentences in the walk sheet, #2702 and WK-ARTBUILD), 1 NIT. All fixed. The lead: 11 smoke rows held the old look; Dunes is drawn by the generator, which reads no file (#866), so that three of them stay as they are |
| 2 (the fix) | security (the generator changed) · general | Security: 1 MINOR (`white-space: pre` let a received file name with line feeds draw several lines), 2 NIT. General: 1 MINOR (P4 did not see a lost glow colour), 2 NIT. All fixed, but the NIT on the source-text check of P3 (its class is stated) |
| 3 (the fix) | general | 0 MAJOR, 1 MINOR, 1 NIT, recorded |

Recorded, not fixed (a change after the last round would have no reader). **For the next batch that touches `pins-artbatch2/a-format-bar` row (6):**
- MINOR: the right-click case sends no `pointerup`, so the break `f14-right-click` turns (6) red for its reason AND the later rows (3) and (8): the runner prints 35/36. Fix: `fire(d, 'pointerup');` after `r6.rightClick = …`. Without a break the row is right.
- NIT: no case holds Ctrl + click on a Mac (`mac && e.ctrlKey`).
- NIT (round 1, for the walk): `pointercancel` opens the bar like `pointerup`; if Android cancels the pointer when a long press starts the selection, the row comes up while the finger is still down (card A-FORMAT 7).
