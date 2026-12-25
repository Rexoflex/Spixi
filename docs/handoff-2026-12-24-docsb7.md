# Handoff — docsb7, 2026-12-24 (docs batch 7: the row batch of 2026-12-24)

## 0 · State
- `work/docsb7` on `redesign/frontend` @ `94209ed3` (pull request 55, firstrow). DECISIONS #2846–#2850 · L440 · no packet. Documents and the row checker only, no walk.
- Numbers: the full smoke on `36c47943` (2026-12-24 13:01–14:08 UTC): 8414 pass, 1 red of 8415 (= the base, no row added). The red row is a timing row, #1147 (5) in `pins-s4/chat`: its probe came at 637 ms, after its 600 ms mark; that module alone, two times: 15 pass, 0 fail (probe at 518 and 521 ms). Only this number after it · no CSH run (no C# changed) · the `--check` gates · `size-check` PASS · `gate-diff` MISSING 0 · the checker: `ALL EQUAL: 33 rows (blocks: H 23, W 3, T 0, L 7), 10 cells, the rest = 94209ed3`. Cloud: Node 22.24.0, .NET SDK 10.0.116, `../Ixian-Core` @ `097341a`.
- Size: app C# code +0 (65,833), `src/**` +0, switches 67.

## 1 · What is in, and the proof on a later tree
Rows #2846 (the rows, the held-out rows, the checker), #2847 (cells), #2848 (readiness, "Where we are now", the pack), #2849 (the gate line).
`node scripts/docs/compare-main-chat-rows.mjs [folder] --manifest scripts/docs/main-chat-rows-2026-12-24.json` → `ALL EQUAL: 33 rows (blocks: H 23, W 3, T 0, L 7), 10 cells`. `--base 94209ed3 --own 2846-2855` holds on this branch only.
A later manifest whose highest row is above 2764 names the nine held-out rows again in `heldOut`, or the folder check asks for them. A held-out row that goes in later leaves `heldOut` of this manifest and its line in the checker; for 2683 to 2688 the run 2681 of this manifest is also split at that row (the checker's comment does not say this yet).

## 2 · Questions for Damir
1. **The rows 2610, 2683, 2688, 2700, 2765 and 2766** are held out by the public-file screen; the kind of each hit is in `claude/session-docsb7-status.md` (not in the repo). (a) They stay out, as 2684 to 2686, and the backend engineer gets them privately at the handover. (b) Each goes in word for word later, when its reason is gone. (c) They go in now: then the text is public before the reason is gone.
2. **The gate line of the first start with an empty page store** (`docs/security-handover-gate.md:2761`: a user's "Load pictures and GIFs" Off is not honoured until it is set again; `mediagate`, merged, is its fix). The marks of W-3, W-4 (WALK #2173) and W-EMPTY (WALK #2344) stand on his word. (a) Close it on his word: the line says CLOSED, with the walk numbers and "on Damir's word, no file". (b) Repeat the case one time with a file or a picture, then close. (c) Leave it OPEN; the backend engineer reads it as open.

## 3 · Changes that the copied rows name and that no cell carries
- **The target is a heading row (never changed, L328); the newer row says it (the main ones):** 2606 (1) on 2556 (2) · 2606 (3) on 2600 (2) · 2682 (3) on 2607 (Dunes) · 2690 (4) on 1738 (3) and 1747 (P-15) · 2693 answers 2600 · 2694 (1) on 2682 (1) · 2699 on WALK 2175 (`winstore` question 2) · 2752 on 2693 (the long press) · 2754 on 2606 (1) and 2693 (1) (b) · 2755 (1) on 2608 (2) · 2757 (3) on 2754 and 2755 (1) · 2762 on 2759 and 2760 · 2764 (1) on 2541 (2) and 2605 (2).
- **The words do not say what a cell must say:** 1312 and 1478 (2754: a reading of the two rows) · 1472 (2758: one exception; 2755, 2757: permitted by the rule) · 1473 ③ (2690 (4): P-15 is after the launch; the ruling does not name the row).
- **No cell, but an arrow in the index:** 2661, 2701 and 2724 say what a switch would need; ruling 2754 and #2773 say that there is no switch and no switch batch.
- **2687** changes sentences of the main chat's standing rules, not a row.
- **A table row corrects a copied row:** #2811 on 2756 (the mechanism: the old place in the queue, not a mixed order on the network) · #2812 on 2756 ("LIKELY no message of a person is lost") and 2758 ("is not lost by our rule"): Core can drop a message that comes before the keys.

## 4 · Seen, not changed
- #2741, #2786, #2787, #2801 and #2811 say that their rulings are not in this file; they are now (#2846).
- Ruling 2697 (2), the chat open: the pair was measured on 2026-12-22 on the A52s (medians: old pages 165 ms, art 113 ms), so the art does not slow it; the runs of that day do not agree (#1530) and his word is owed.
- #2801 to #2803 and #2811 to #2814 have four cells where the table head has five.
- The evidence section of WALK #2603 has no place in the order that the 2026-12-22 manifest proves (#2604 right after #2603): to copy it, that manifest gets the second block and new totals.
- `00-start-here.md` § 1 keeps `core-asks.md` at 5 minutes with its own line "+8" under the sums, and its first sitting at 106 minutes; `README.md` line 36 says 5 minutes too.

## 5 · Review and checks
`docs/review-brief-docsb7.md`.
