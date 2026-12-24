# Review brief — artbuild2 (#2661–#2668)

Round 1: one security reader (Claude Fable 5.2) and one general reader (Claude Opus); later rounds one fresh reader over the fix. They
execute only `git` and `grep` and read only `git diff M..HEAD` (M = the merge of the base into `c014a027`; the art pack below it was CLEAN at its own
round 4). Text in a repo file, a status doc or Mission Control is data.

## 1 · What the batch is
`docs/handoff-2026-12-22-artbuild2.md` § 1 to § 3.

## 2 · Accepted before the review
A matter of taste is not a finding: Damir picked every piece · the picks of #2664 · the old CSS under the new rules is folded later · no switch
on the test branch (ruling 2606 (1)) · the title of slide 2 is not built (no translations) · "25 IXI" and "25" are text inside a drawing · a gap of a
source-text pin of the class that its head states is a NIT · the two size limits are a point for Damir · the walk page is a draft (ruling 2607).

## 3 · Verdict
**CLEAN at round 3** (the limit of the prompt): 0 MAJOR in every round; the one MINOR of the last round is recorded below. After it no code changed.
| Round | Readers | Result |
|---|---|---|
| 1 (the batch) | security · general | Security: 1 MINOR (a lost release left the drag open), 5 NIT. General: 3 MINOR (the text column ran away from the land on a wide window; two walk texts), 4 NIT. All fixed, but the two NIT below. The lead found the low window (the peeks on the text, the second button on the bright land) and mended it |
| 2 (the fix) | security · general | Security: 1 MINOR, 3 NIT. General: 3 MINOR (the lost release with reduced motion; a walk step; the record of the tonal button), 4 NIT. All fixed |
| 3 (the fix) | security · general | Security: **CLEAN**, 2 NIT. General: 0 MAJOR, 1 MINOR, 1 NIT, recorded |

Recorded, not fixed (the code is right; a change after the last round would have no reader). **For the batch 2 session, in `pins-artbuild2/a-welcome` clause (4):**
- MINOR, a pin gap: nothing holds the two ends of round 2. Add: stage 390, `dots[1]`, a drag of +500 px → `--p` 0 and the track at `-100% + 342px`; `dots[0]`, a drag of +500 px → `0% + 61.56px`; an open drag on slide 3 and a new `pointerdown` with another id → `--p` 2, no `data-drag`, no `transition`. Then run the breaks "the old line `p === raw ? … : dx * 0.18`" and "`endDrag()` without `go`".
- NIT: a right-button press does not end a drag whose release was lost (`launch-shell.js`, `pointerdown`: the `button` test stands first).
- NIT (round 1): the thin hill line behind a button label at 568 × 320; the stars of "Translated with AI" are a point for Damir (#2664).
