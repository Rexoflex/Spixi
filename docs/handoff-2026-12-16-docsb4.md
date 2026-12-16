# Handoff — docsb4, 2026-12-16

## 0 · State
- `work/docsb4` on `redesign/frontend` @ `c4619da4` (pull request 46). DECISIONS #2561–#2566 · L411 (free: #2567–#2570, L412) · no packet. Documents only: no file under `src/`, `Spixi/`, `scripts/` or `.github/` changed. No walk.
- Numbers: the full smoke runs after the review (its line comes with it) · both `--check` gates and `build-legal-docs --check` · `size-check` PASS · no C# changed, so no CSH run (1,321 on the base). C# UNCOMPILED: none.

## 1 · What is in
| Item | Files | Row |
|---|---|---|
| 1 The cut of the rule texts | `CLAUDE.md`, `docs/orchestration.md`, `docs/process.md`, `docs/templates/` (3 files), NEW `docs/process-archive.md` | #2561, #2562 |
| 2 Late records of `fixb8` | status cell of #2501, its handoff § 2 and § 5, the index | #2563 |
| 3 Late records of `s1devscreen` | `docs/be-review-pack/` (the pack sentence, the moved lines) | #2563 |
| 4 Cells and readiness rows | cells of #708, #2421, #2432, #2434, #2464, #2465; `docs/release-readiness.md` | #2564 |

| File | Before | After |
|---|---|---|
| `CLAUDE.md` | 29,955 | 9,982 |
| `docs/orchestration.md` | 30,130 | 22,642 |
| `docs/process.md` | 40,202 | 19,976 |
| `docs/templates/session-prompt.md` | 17,709 | 7,025 |
| Sum | 117,996 | 59,625 |

The five security and bridge lines of `CLAUDE.md` (3,094 bytes) are byte for byte the old ones. Where a rule stands now: `docs/process-archive.md` § 0.

## 2 · Corrected against the prompt
- The base is 1,944 bytes smaller in `CLAUDE.md` than the prompt's measure (it was taken on an older tree).
- Row #708 has no status cell (three cells): an empty Rationale cell and the Status cell were added after its text.
- Two sentences of the records were not true any more and are corrected: P137 ("a store build too"), the pointer of E-M2.

## 3 · Open questions and dials
| For | Question (with its options) | Blocks |
|---|---|---|
| Damir | 🟡 #2562: the review loop starts on green gates and pins, and the ONE full smoke stands after the last fix. (a) as written (b) a green full smoke before the loop too = two runs when a fix comes | nothing |

## 4 · Owed
- Damir: open the pull request with the compare link; merge when `redesign-ci` is green.
- Not in this batch; the item `n-20261209-lean-rules-and-records` stays open for them: the note fields of Mission Control · the one entry document over the review packets · the skills and `claude/mission-control-howto.md` (the main chat's).
- The row batch before the handover: the main chat's rows word for word into `DECISIONS.md` (ruling 2541).
- The Windows and Android States of WK-IMGURL, WK-FIXB6, WK-MEMLEAN and the other rows of trains 3 and 4 in `docs/release-readiness.md` still say that the walk is owed: not in the prompt, not changed.
- P21 and `00-refresh-list.md` of the review pack still name `DevPage.xaml.cs` lines of older trees (they say which tree).
