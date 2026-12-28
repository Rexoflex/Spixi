# Handoff — clean1, 2026-12-28

## 0 · State
- `work/clean1` on `work/train11` @ `348f143e` (started on `94388f93`; the mend of train 11 for the compile is merged in, `--no-ff`). Nine commits of work, each one kind only, then the merge, then the records. DECISIONS #3341–#3343 (#3344–#3350 stay empty) · L478 · packet P186. No verb, no push, no key, no text of the app, no switch.
- **C# UNCOMPILED by the app's project:** `BackupPage.xaml.cs`, `ContactDetails.xaml.cs`. `SPeerRows.cs`, `SAppDeclines.cs`, `SAppJoins.cs`, `SVoicePlayed.cs` are compiled by the C# harness (csh) only.
- Numbers: smoke 8716 rows, all green, in one full run, alone (8715 + 1) · CSH 1524 (1521 + 3) · app C# code lines 68,160 (−144) · comment lines of the app −346, of the touched files 689 → 343 · switches 74 · `size-check` PASS · `gate-diff` OK · `bridge-contract --check` 199 verbs equal · the MSBuild harness 127 held.
- Review: three rounds, the last one with 0 MAJOR and 2 MINOR that are recorded (#3343; `docs/review-brief-clean1.md` § 5).

## 1 · What is in
| Part | Files | Kind and proof |
|---|---|---|
| Comments say what or why | `BackupPage.xaml.cs`, `ContactDetails.xaml.cs` | WORDS: `scripts/quality/token-equal.mjs` |
| The alert of a failed backup waits at most 15 minutes (the one change of behaviour) | `BackupPage.alertBackupFailed` | CODE: pin `pins-revfix10/a-cs` (`alertWaits`, `alertEnds`), breaks `s1d`, `s1g` |
| One class behind three sets | `SPeerRows.cs`; `SAppDeclines`, `SAppJoins`, `SVoicePlayed` | CODE: `pins-clean1/storetrace-run.mjs` (330 rows); csh `PeerRowsTests` |
| The work of 18 words in named methods; the chain of 28 tests stays | `ContactDetails.onNavigating` | CODE: `pins-clean1/dispatch-run.mjs`; pin `pins-clean1/a-chain`; `pins-clean1/breaks.mjs` (18) |

## 2 · For whoever comes next
- **The model.** A WORDS commit holds comments only and is proved by the token proof. A CODE commit has its table of before against now, made by a run. Never both in one commit. The plan for the other files is a private project doc of 2026-12-28 (10 batches, 9 of them WORDS).
- **A new word of `ContactDetails`:** its branch is its test and one call; add a row to `pins-clean1/a-chain`. A pin that reads the work reads the method.
- **`dispatch-run.mjs --file <page> --class <name> --old <rev>`** proves the same move for another page (its breaks are written for `ContactDetails` only).
- **Not done:** one answer for a backup that was not made, in place of the static flag `backupThrew`: it needs three lines of `SettingsPage.xaml.cs`. And `SettingsPage.xaml.cs:894` still says that the page says "Backed up" at the tap: not true since `agt`.
- **Four lines of `ContactDetails` hold more than one statement** (the hooks of the agent chat): `scripts/pins-ag1/undo.mjs` takes them out by their exact text, so they stay until that tool can change.
- **Two comment sentences to mend in the next cleaning batch** (round 3; the words: review brief § 5).
- A table of words for the dispatcher is NOT in the tree (#3342). The proved variant is a patch file in the transfer folder of the PC: `clean1-contactdetails-table.patch`.

## 3 · Questions for Damir (through the main chat)
1. The 15 minutes of the alert: after that time a failed save is told by the log line only. (a) keep; (b) show the alert at the next unlock instead: its own small batch, with a walk card.
2. The plan: start the five WORDS batches that touch no file of a running session now, in parallel; or wait for the joins.
3. A WORDS batch has no walk card (no code token changes). Is that in order for you?

## 4 · Owed
The first compile · the walk `docs/walk-clean1.md` (3 cards, about 15 minutes) · P186 read by the backend engineer · the two comment sentences.
