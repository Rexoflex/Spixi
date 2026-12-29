# Handoff — clean6, 2026-12-29

## 0 · State
- `work/clean6` on `work/train12` @ `d9fc1a71` (the base did not move). Seven commits of work and review, then the records. DECISIONS #3431–#3432 (#3433–#3440 stay empty) · L485 · no packet. Comments only: no code token, no verb, no key, no text of the app, no switch, no new pin, no new smoke row.
- **C# UNCOMPILED: comments only.** The proof is the token stream: `node scripts/quality/token-equal.mjs --base d9fc1a71 --head 5c9fda4` → `RESULT EQUAL` (100 files compared, Roslyn 5.0.0-2.26569.110). Lines of the fork that changed: 0.
- Numbers on the last tree (`5c9fda4`): smoke `smoke test CLEAN — 8781 pass`, one full run, alone · CSH `pass=1575 fail=0` · app C# code lines 68,627 → 68,627 · comment lines of the app 22,458 → 22,058 · switches 76 → 76 · `size-check` PASS · `gate-diff` 0 items, OK · `bridge-contract --check` 200 verbs equal · `isolation-check` OK · `cs-syntax-check` 362 files parse · the MSBuild harness: every scenario held (127 run, 4 skipped) · the 146 pin modules that name a changed file: pass=1542 fail=0 · inserted lines of all C# against the fork 116,904 → 116,505 (it does not grow).
- Review: four rounds, MAJOR 2 → 1 → 0 → 0; of the last round 2 MINOR and 2 NIT are recorded, and one MINOR of round 3 stays on purpose (#3432; `docs/review-brief-clean6.md` § 5). Cost: 1,057,827 sub-agent tokens (target 900,000).

## 1 · What is in
| Folder | Files | Comment lines (before → after) |
|---|---|---|
| `Utils` (`SContacts.cs` first: 181 → 105) | 73 | 3,158 → 2,980 |
| `Meta` | 16 | 596 → 498 |
| `Network` (`SpixiPendingMessageProcessor.cs`) | 1 | 146 → 66 |
| `Data` (`TransferManager.cs`) | 1 | 133 → 102 |
| `MiniApps` | 4 | 186 → 136 |
| `VoIP` | 4 | 174 → 173 |
| `Interfaces` | 1 | 2 → 2 |
| **Sum** | **100** | **4,395 → 3,957** |

Only a comment block that held a history mark was changed (a batch, a round, a date, a decision number, a name, a star). The counts of this table are those of a scratch scanner (each line that holds comment text); `scripts/size-count.mjs` counts the app as a whole.

## 2 · For whoever comes next
- **Three ways in which a comment breaks a check** (L485): a pin holds a hash of the whole file (nine C# files, eleven places in five pin scripts: the new value, with a note on the line); a pin holds the exact tail of a line; a smoke row or a pin asks for a word of a comment, or forbids one (`pins-agt` a8 forbids the class names of the thread store in three files, in a comment too). Run the pin modules that name each changed file and the full smoke BEFORE the first review round.
- **A carried-over sentence is not a fact.** Two of the three MAJOR findings were old sentences that the new comment kept.
- **Not done, each with its reason** (#3431): three lines of `SContacts.cs` with two statements (pins and the tool `pins-ag1/undo.mjs` read their exact text) · `P1Perf.cs`, `ColdStartRules.cs`, `MauiProgram.cs` (frozen by `pins-coldstart1`) · `NetworkProtocol.cs` (a hash in `pins-memlean`) · `Lang/SpixiLocalization.cs` (a smoke row reads its comment words) · the note above `Config.maxLogCount` (a smoke row reads its marker) · the word "today" in six blocks that the batch did not change, and the sentence above `TransferManager.cs:893`.
- **Not started:** `Platforms/` (41 files, about 1,130 comment lines with a mark) and `Spixi-PushService/` (2 files, about 120). The token target of the review was reached at the end of the third folder group.
- **Comment words to mend in the next cleaning batch:** `docs/review-brief-clean6.md` § 5 (the words are there).

## 3 · Questions for Damir (through the main chat)
1. The smoke row "#567: the mechanism comment cites BE §1e-6" asks for the name of a Core member in a comment of `SContacts.cs`. (a) keep the row and the name; (b) the row asks for the section alone, and the name goes out in the next cleaning batch.
2. `Platforms/` and `Spixi-PushService/`: their own batch, with its own review target.

## 4 · Owed
The compile (comments only, so by the token proof no risk is known) · the comment words of the review brief § 5 · `Platforms/` and `Spixi-PushService/`.
