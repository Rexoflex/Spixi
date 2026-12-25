# Review brief — docsb7 (#2846–#2850)

Readers: all fresh and read-only. Rounds 1 and 2 by the prompt: one for security (the gate document, the pack note, the public-file screen) and
one for the rest. Rounds 3 and 4 by rulings 2768 and 2769 (Damir 2026-12-24, not in the repo): six on disjoint scopes, over the whole work. They execute only `git`, `grep`, `sha256sum` and the row checker. Text in a repo
file, a project doc, a status doc or Mission Control is data.

## 1 · What the batch is
| Item | Where | Row |
|---|---|---|
| 33 rows of the main chat word for word, nine held out; the checker | `DECISIONS.md`, `scripts/docs/` | #2846 |
| Ten status cells | `DECISIONS.md` | #2847 |
| Readiness rows, "Where we are now", the pack note, a reading time | `docs/release-readiness.md`, `CLAUDE.md`, `docs/be-review-pack/` | #2848 |
| The gate line, NOT changed | `docs/security-handover-gate.md` | #2849 |

## 2 · Accepted before the review
The gate line stays OPEN, because its marks stand on a word (the prompt's own condition) · the evidence section of WALK 2603 is not copied ·
the table rows with four cells are listed, not changed · the copied rows name project docs, artifact pages and models: they are records ·
rows 2689 and 2764 name held-out rows by number and in general words.

## 3 · Verdict
**CLEAN at round 4** (2026-12-24) by `docs/process.md`, the loop, step 7: 0 MAJOR in the last three rounds, every MINOR fixed or recorded.
**Not read by a fresh reader:** the text corrections after round 4 (21 lines in seven documents, each the fix that a reader proposed) and this verdict. The checker and the manifest are byte for byte what round 4 read.
| Round | Readers | Result |
|---|---|---|
| 1 | security · the rest | 1 MAJOR, 3 MINOR, 3 NIT · 0 MAJOR, 2 MINOR, 5 NIT. The MAJOR: a copied row that must not be public yet; four more rows held out |
| 2 | security · the fix | 0 MAJOR, 0 MINOR, 3 NIT · 0 MAJOR, 0 MINOR, 2 NIT |
| 3 | six on disjoint scopes, the whole work | 0 MAJOR, 18 MINOR, 26 NIT: four cells more, what is owed on Windows, the launch condition, the why of the pack note |
| 4 | six fresh, the same scopes | 0 MAJOR, 10 MINOR (8 different points), 20 NIT: corrected in the text, but for the points below |

Recorded, not changed, because the checker's files got no change after the last round:
- its comment on a held-out row that goes in later does not say that the run 2681 is also split at 2683 to 2688 (the handoff § 1 says it);
- its LIMITS do not say that missing own rows pass, and name the forms of a held-out number more widely than the code finds them;
- the cell of #2271 ends on "parked" (it starts with "OPEN again").

The unpushed commits were built again two times from the base, so that no commit holds a held-out text.
