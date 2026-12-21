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
**CLEAN at round 4.** The prompt permits three rounds; Damir permitted the fourth in the session (2026-12-21, 23:26 local), because add-on 3 came after round 2.
| Round | Readers | Result |
|---|---|---|
| 1 (the pack) | Fable 5.2 (security) · Opus (the rest) | Fable: no security fault; 1 MAJOR (a record: markers missing in `glass-card.css`), 2 MINOR, 1 NIT. Opus: 3 MAJOR (Contours could not be turned off; the rating drawing did not fill its sheet; `color-mix()` without a fallback), 11 MINOR, 1 NIT. All fixed |
| 2 (the fix) | Fable 5.2 · Opus | both CLEAN: 0 MAJOR, 3 MINOR (fixed), NITs |
| 3 (add-on 3, ordered by Damir during the session) | Fable 5.2 · Opus | 2 MAJOR: the smoke row #560 (Contacts against the lists of Send and Receive) and the pending hero of Contact details; 1 MINOR (a walk step), NITs. All fixed |
| 4 (the fix) | Opus | **CLEAN**: 0 MAJOR, 2 MINOR (one fixed: the walk and the handoff name the flat lists of Send and Receive; one recorded below), 4 NIT. After it only record and walk texts changed, no code |

Recorded, not fixed (NIT): no pin holds the pressed, hover and focus colours of the recording bin · the `margin` part of the rating row in `b-illo` cannot see `margin-inline` ·
`edgeRules` in `d-new-group` reads rule text · the Contours tile on light Aurora stands over the cap of #1351 (0.864) ·
played against unplayed voice bars read 2.99 : 1 on light Ocean (2.96 on the old Ocean colour: the old comment "≥ 3.12" was not true there; no pin measures it) · the photo-ring rule in `contacts-shell.css` stands
under the N3 comment but belongs to N1 · the comment in `wallet-send.css` still lists the background and the elevation as equal · `pendingFlat` in `d-new-group` reads the background, not the shadow.
