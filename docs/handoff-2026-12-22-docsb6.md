# Handoff — docsb6, 2026-12-22 (docs batch 6: the additions to the backend engineer's pack)

## 0 · State
- `work/docsb6` on `redesign/frontend` @ `bdb7d571` (pull request 51, docsb5). DECISIONS #2741–#2744 · L429 · no packet. Documents only, no walk.
- Numbers: **`smoke test CLEAN — 8347 pass`** on `8170d0db` (2026-12-22 20:40–21:49 UTC; = the base, no row added; only this number after it) · no CSH run (no C# changed) · the `--check` gates · `size-check` PASS · `gate-diff` MISSING 0. Cloud: Node 22.24.0, .NET SDK 10.0.116, `../Ixian-Core` @ `097341a`.
- Size: app C# code +0 (65,832), `src/**` +0, switches 67.

## 1 · What is in
| Item | Files | Row |
|---|---|---|
| Asks and questions: CORE-20 (no keys), CORE-21 (add a member), CORE-22 (empty list), CORE-23 (task not observed), CORE-24 (skipped contact file); more evidence after NETPAUSE-3 (1 row) and OPENFAIL-5 (2 rows) | `docs/be-review-pack/core-asks.md` | #2741 |
| The table "Found by a read of the code, your call" (W-08 to W-39, 10 rows) | the same file, at its end | #2741 |
| Three notes: the Apple lock window (OPEN), `Spixi.pdb`, the password after a return to the legacy app | `docs/be-review-pack/00-start-here.md` § 3 | #2741 |
| TL-S1PROOF is DONE | `docs/release-readiness.md` | #2742 |
| Three rules for walk pages | `docs/templates/walk-sheet.md` | #2743 |

The pack grows by 36 lines, about 1,430 words: about 8 minutes of reading. The sums in `00-start-here.md` § 1 are not changed; the addition is its own line.
All Core lines that the draft cites hold what the row says at `097341a`. The numbers of OPENFAIL-5's second case have no Core line in the draft.

## 2 · Open: the gate line of `Utils.openExternal` (question to Damir)
`docs/security-handover-gate.md` (session `winstore`: the ⛔ line and "OPEN **6**") and P132 (the route table, "Limits") still say OPEN until W-8 and W-9 pass.
WALK #2173: both P, "his word (click)": a new process each time, no `WEBVIEW2_USER_DATA_FOLDER` line, the parent not noted; no file. WALK #2175 repeats it and says that no ruling is needed; the status cell of #2271 already says closed, "on Damir's word".
- (a) Close on his word: the line says CLOSED with WALK #2173 and "on Damir's word, no file"; the count of open routes goes from 6 to 5; P132 the same.
- (b) Repeat W-8 and W-9 one time with a screenshot of each Environment tab, then close.
- (c) Leave it OPEN; the backend engineer reads it as open.

The count is of launch routes: `openExternal`; a runtime popup; the file dialogs; `Share`; the runtime's download "Open"; the runtime's own dialogs. The table has three ⛔ lines.

## 3 · Seen, not changed
- CORE-22 says that the Core line was not located (the draft's words). The text of that log line stands at `Streaming/Storage/LocalStorage.cs:236`, which CORE-18 already names; the empty list is LIKELY the `First()` of `writeMessages` (`:688`; read, not run). One more line in CORE-22 would say it.
- The second ⛔ line (`:2761`) of the same gate table says "OPEN until batch `mediagate`"; that batch is merged. Not in this batch's areas.
- The evidence section of WALK #2603 needs the row tools (`scripts/docs/`): not this batch.
- `README.md` of the pack still gives `core-asks.md` 5 minutes, and `00-start-here.md` § 4 counts its rows at an older commit: for the pack refresh.

## 4 · Review and checks
`docs/review-brief-docsb6.md` § 3.
