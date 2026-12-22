# Handoff — docsb5, 2026-12-22 (docs batch 5: the row batch before the handover)

## 0 · State
- `work/docsb5` on `redesign/frontend` @ `eafcbb6f` (pull request 50, citools). DECISIONS #2651–#2655 · L421 · no packet. Documents and the two row tools only: no file under `Spixi/`, `src/` or `.github/`, no built file, no walk.
- Numbers: **`smoke test CLEAN — 8347 pass`** on `f517e2df` (2026-12-22 12:24–13:35 UTC; = the base, no row added; docs only after it) · no CSH run (no C# changed) · `build-shells`, `build-locales` and `build-legal-docs` `--check` · `size-check` PASS · `gate-diff` 0 items · the checker: `ALL EQUAL: 124 rows (blocks: H 94, W 11, T 11, L 9), 28 cells, the rest = eafcbb6f` · 30 breaks killed. Cloud: Node 22.24.0, .NET SDK 10.0.116, `../Ixian-Core` @ `097341a`.
- Size: app C# code +0 (65,832), `src/**` +0, switches 67.

## 1 · What is in
| Item | Files | Row |
|---|---|---|
| The main chat's 124 rows (#1979 to #2604) word for word | `DECISIONS.md`, NEW `scripts/docs/main-chat-rows-2026-12-22.json`, `docs/decisions-index.md` | #2651 |
| The tools know the forms W, T and L | `scripts/docs/insert-main-chat-rows.mjs`, `scripts/docs/compare-main-chat-rows.mjs` | #2652 |
| 28 status cells | `DECISIONS.md` (the manifest lists them), their index lines | #2653 |
| The readiness rows, "Where we are now", § 7 | `docs/release-readiness.md`, `CLAUDE.md`, `docs/orchestration.md` | #2654 |

## 2 · How to run the proof on a later tree
The folder = the project docs as files (the prefix `claude_` is accepted):
```
node scripts/docs/compare-main-chat-rows.mjs <folder> --manifest scripts/docs/main-chat-rows-2026-12-22.json
```
→ `ALL EQUAL: 124 rows (blocks: H 94, W 11, T 11, L 9), 28 cells`. Without the folder the same line comes from the SHA-256 of the manifest. On the branch of this batch add `--base eafcbb6f --own 2651-2660`: `the rest = eafcbb6f`. On a tree with later rows that part is not expected to hold: leave `--base` out.
A later status suffix on a T row (#2481 to #2491) turns this proof red: they are held byte for byte, as the heading rows are.
The older manifests: run them without the folder (all source docs of the first two and a part of those of the third have left the project). 2026-11-23 and 2026-11-28: ALL EQUAL; 2026-11-22: one miss, #1741 (its block was changed by `docsb4`), the same as on the base.

## 3 · Changes that the copied rows name and that no cell carries
Found by a search for the words of change and for every row number in the copied text. It is a help for the reader, not a proof that no other point of a heading row was touched: the newer row always says it itself.
- **The target is a heading row (never changed, L328); the newer row says it:** 1979 (1) on 1963 (7) · 1979 (2) on 1970 · 1979 (3) on 1844 (8) · 2164 (2) on 2162 (1) · 2166 on 2164 (1) · 2170 (3) on 2169 (2) · 2179 on 2177 · 2335 on 2332 (1) · 2341 on 2337 · 2348 on 2336 (1) and 1963 (6) · 2349 (1) and 2386 (3), (4) on 2333 (2) · 2389 on 2386 · 2405 on 2402 (3) · 2477 on 2476 (3) · 2555 on 2477 · 2548 on 2547 (4) · 2545 (1) on 1753 (2) · 2558 on pick S1 of 1750 · 2592 on 2557 · 2598 on 2592 · 2600 on 2595 (2) · 2602 on 2601 · 2519 on WALK 2517.
- **The target is a T row (it stays equal to its record):** 2489 on text (2) of 2486 · 2490 on 2488.
- **The words do not say what a cell must say:** 2183 (2164 and 2166: "stays not ruled") · 2257 (2174: `run-as` is refused; nothing about the row) · 1472 (1979 (2): the batches of one merge train may be unwalked together; 2601: an exception, "the row is not changed") · 1239, 1360, 1379, 1403, 1409 and the heading row 1644 (2600 (3): replaced only when Damir merges the art; 2604: the art is done again).
- **"Walk owed" in a status cell of a session row** is the state at its delivery: the result stands in the WALK row and in `docs/release-readiness.md`.

## 4 · R4 — what a later clean-up removes
The three older manifests and `docs/process-archive.md` stay as evidence. When the log is closed for the handover, the two tools and the four manifests can go together; no app code and no pin uses them.

## 5 · Seen, not changed
- The evidence for WALK #2603 (the log lines) stands in `claude/talk-rulings-2026-12-20-b.md` in a section after the row, so it is not in `DECISIONS.md`; row WK-APPLOCKOFF names it. The row itself says "Every mark stands on his word".
- `docs/release-readiness.md` row TL-S1PROOF still says OPEN; pull request 36 is merged. No WALK row: outside this batch.
- `docs/security-handover-gate.md` (the row of `Utils.openExternal`, session `winstore`, and the count "OPEN 6" after it) and packet P132 (lines 75, 108) still say OPEN until W-8 and W-9 pass; they are P, and WALK 2175 closes the question (cell of #2271). Both are outside this batch: owed to the next batch that writes them.
- #2571 to #2573: the Mac walk is owed (row WK-MACFIX2 unchanged).
- The copied rows name project docs, artifact pages and models: they are records, copied as they are. A copied row can point to a section of its record doc that is not copied (2333: "the draft is below").

## 6 · Review and checks
`docs/review-brief-docsb5.md` § 3.
