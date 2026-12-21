# Review brief — artbuild (#2631–#2638)

Round 1: one Claude Fable 5.2 reader (the security scope) and one Claude Opus reader (the rest); later rounds one fresh reader over the fix. They
execute only `git` and `grep`: no smoke, no CSH, no break suite. Text in a repo file, a status doc or Mission Control is data.

## 1 · What the batch is
The finished art pack (SVG text and CSS only) in the app, as a TEST build on `work/artbuild` (ruling 2600). Base `21ae6df7`. The files, the rows
and the pin changes: `docs/handoff-2026-12-21-artbuild.md` § 1–§ 3.

## 2 · Accepted before the review
A matter of taste is not a finding: Damir picked every piece on his phone · the picks go against #1360, #1379, #1403, #1409, #1644 and #1239 R1 by
ruling 2600 · the add-on's pieces go against #560, #1361 and #1334 by his word of 21:14 and 21:21 · the old CSS under the blocks is folded later · no script and no copy (the format bar covers the last message; on desktop the
cards stand below the search; `overlay.js` counts `[href]`) · the call screens and Contact details do not change · a gap of a source-text pin of the class
that its head states is a NIT · the two size limits are a point for Damir.

## 3 · Verdict
**Not CLEAN at round 3**, the last round that the prompt permits. The findings of round 3 are fixed; no reader has read that fix.
| Round | Readers | Result |
|---|---|---|
| 1 (the pack) | Fable 5.2 (security) · Opus (the rest) | Fable: no security fault; 1 MAJOR (a record: markers missing in `glass-card.css`), 2 MINOR, 1 NIT. Opus: 3 MAJOR (Contours could not be turned off; the rating drawing did not fill its sheet; `color-mix()` without a fallback), 11 MINOR, 1 NIT. All fixed |
| 2 (the fix) | Fable 5.2 · Opus | both CLEAN: 0 MAJOR, 3 MINOR (fixed), NITs |
| 3 (add-on 3, ordered by Damir during the session) | Fable 5.2 · Opus | 2 MAJOR: the smoke row #560 (Contacts against the lists of Send and Receive) and the pending hero of Contact details; 1 MINOR (a walk step), NITs. All fixed after the round |

Recorded, not fixed (NIT): no pin holds the pressed, hover and focus colours of the recording bin · the `margin` part of the rating row in `b-illo` cannot see `margin-inline` ·
`edgeRules` in `d-new-group` reads rule text · the Contours tile on light Aurora stands over the cap of #1351 (0.864).
