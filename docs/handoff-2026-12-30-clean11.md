# Handoff — clean11, 2026-12-30

## 0 · State
- `work/clean11` on `redesign/frontend` @ `2ecc8a55` (the base did not move). Seven commits of work and review, then the records. DECISIONS #3481–#3482 (#3483–#3490 stay empty) · L490 · no packet. Comments only: no code token, no verb, no key, no text of the app, no switch, no new pin, no new smoke row.
- **C# UNCOMPILED: comments only.** The proof is the token stream: `node scripts/quality/token-equal.mjs --base 2ecc8a55 --head 2df0a7ee` → `RESULT EQUAL` (55 files compared); the two files of the iPhone extension by `--tokens` (493 and 1,663 tokens, the same lists).
- Numbers on the last tree: smoke `smoke test CLEAN — 8781 pass`, one full run, alone · CSH `pass=1575 fail=0` · app C# code lines 68,627 → 68,627 · comment lines of the app 22,458 → 20,830 · switches 76 → 76 · `size-check` PASS · `gate-diff` 2 items, each with its row, OK · `bridge-contract` 200 verbs equal · `isolation-check` OK · `cs-syntax-check` clean · MSBuild harness held (127) · lines of C# added against the fork 116,904 → 115,221.
- Review: three rounds, MAJOR 5 → 1 → 0; two NIT are recorded (`docs/review-brief-clean11.md` § 5). Cost: 1,113,839 sub-agent tokens (target 1,000,000).

## 1 · What is in
| Folder | Files | Comment lines (before → after) |
|---|---|---|
| `Platforms/Android` | 12 | 1,422 → 662 |
| `Platforms/iOS` | 9 | 248 → 190 |
| `Platforms/MacCatalyst` | 10 | 184 → 129 |
| `Platforms/Windows`, `Platform.cs` | 12 | 261 → 164 |
| `Utils` | 9 | 1,075 → 632 |
| `Meta`, `Lang`, `VoIP` | 3 | 386 → 146 |
| `Spixi-PushService` | 2 | 164 → 111 |
| **Sum** | **57** | **3,740 → 2,034** |

The counts are those of a scratch scanner (each line that holds comment text); `scripts/size-count.mjs` counts the app as a whole.

## 2 · For whoever comes next
- **The hashes that a comment change of these files breaks:** `MainActivity.cs`, `MainApplication.cs`, `P1Perf.cs` and `ColdStartRules.cs` in `pins-coldstart1/a-lines`, `pins-memtour/a-probe` and `pins-perfb1toggle/a-extra`; `SPayments.cs` in `pins-defaultsb/a-defaults` and `pins-fixb2/d-pay-confirm`. Each new value has a note on its line. A branch that changes one of these files after this one makes them red: look at the diff, then re-base.
- **Words that a check reads:** `fail CLOSED` (`SPayments.cs`), `fail OPEN …` (`SNotificationPrefs.cs`), and in the smoke `native form without an argument` (`SNotificationServiceExtension.cs`) and `It is about KEPT documents only …` (`SpixiLocalization.cs`).
- A reason in an old comment can be out of date while the sentence about the code is right (L490).

## 3 · Owed
The compile at the next join (comments only, so by the token proof no risk is known) · the two NIT of the review brief § 5.
