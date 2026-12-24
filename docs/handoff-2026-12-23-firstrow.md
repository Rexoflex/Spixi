# Handoff — firstrow, 2026-12-23

## 0 · State
- `work/firstrow`: `work/artbatch4` @ `8308296e`, the base `redesign/frontend` @ `ea7f12e3`, the batch, then the train `work/fixb9` @ `12efd83c`. DECISIONS #2811–#2814 · L436–L437 · P145 updated · Core ask OPENFAIL-6. No new switch, no page, no bridge change, no new log line.
- **C# UNCOMPILED by the app's project: `Spixi/Utils/OpenFail.cs`.** It compiled in the cloud against the real Core types (`097341a`) in a temporary program with stand-ins for `Node`, the localisation and the switch. The CI of the pull request is its first real build.
- Numbers: `smoke test CLEAN — 8415 pass` (8411 + 4) · CSH `pass=1339 fail=0` · app C# code lines 65,833 (+1) · switches 67 · `size-check` PASS · both `--check` gates · `gate-diff` MISSING 0. Review: `docs/review-brief-firstrow.md` § 3.

## 1 · What is in
| Part | Files | Row |
|---|---|---|
| The proof | P145 "The first packets of a new contact" | #2811 |
| The rule: a one-byte header id gets no notice row | `OpenFailRules.cs` (`coreOwnId`, the last input of `decide`), `OpenFail.cs` (one argument), contract § 1e | #2812 |
| Tests and pins | `OpenFailRulesTests.cs`, `pins-firstrow/`, `pins-honesttick/b-cs`, `breaks-b` | #2813 |

## 2 · For whoever comes next
- Why not "no keys yet": an early chat message is really lost in up to about half of the cases, because Core confirms the packet that it could not open. Its row is true.
- Still a row before the keys: 16-byte packets that are no chat message (a file, a reaction, a read mark, the ask for protocols).
- **"Add again" (`n-20261215-notice-row-after-repair`):** the same queue order (what waits goes out before keys2), but other packets: in the tester's log of 2026-12-18 six packets came before keys2, and two chat messages stand in that queue in every pass (LIKELY among the six; the receiver had them already). The new rule takes only the nickname and the picture out. A mend for the rest (no row when a message with this id is already in the chat) is not built.
- The nickname itself can be lost the same way: the contact shows its address or its old name until the next change. Core's (OPENFAIL-6).
- How the proof ran: L437. The program is not in the repo.

## 3 · Owed
The walk `docs/walk-firstrow.md` (Windows, A52s) · one Apple card · the CI build of `OpenFail.cs`.
