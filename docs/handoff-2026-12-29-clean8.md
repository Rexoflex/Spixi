# Handoff — clean8, 2026-12-29

## 0 · State
- `work/clean8` on `work/train12` @ `d9fc1a71` (the base did not move). Seven commits of work, each one kind only, then the records. DECISIONS #3421–#3423 (#3424–#3430 stay empty) · L484 · no packet. No verb, no push, no key, no log line, no switch, no text is new.
- **C# UNCOMPILED by the app's project:** `SettingsPage.xaml.cs`, `BackupPage.xaml.cs` (`BackupPage` compiles in the flow project of `pins-revfix3`, over stand-ins for MAUI). The Windows job of the CI is the first compile.
- Numbers: smoke 8782 rows (8781 + 1, the pin `pins-clean8/a-chain`), all green, in one full run, alone · CSH 1575 · app C# code lines 68,655 (+28) · comment lines of the app 22,458 → 21,847 · switches 76 · `size-check` PASS · `gate-diff` OK · `bridge-contract --check` 200 verbs equal · `isolation-check` OK · MSBuild harness 127 held · app C# lines changed against the fork: +78,792 → +78,202.
- Review: three rounds; MAJOR 3 → 1 → 0; two MINOR on comment words are recorded, not mended (#3423; `docs/review-brief-clean8.md` § 5).

## 1 · What is in
| Part | Files | Kind and proof |
|---|---|---|
| Comments say what, why and the one warning | `SettingsPage.xaml.cs`, `SettingsPage.MediaWord.cs`; four comments of `BackupPage.xaml.cs` | WORDS: `scripts/quality/token-equal.mjs` (three commits) |
| The work of 8 words in named methods; the chain of 46 tests stays | `SettingsPage.onNavigating` | CODE: `pins-clean1/dispatch-run.mjs --file … --class SettingsPage`; pin `pins-clean8/a-chain`, `pins-clean8/breaks.mjs` |
| The account backup answers one of three words; the flag goes | `BackupPage.backupAccount`, `alertBackupNotMade`, both callers | CODE: `pins-clean8/backup-run.mjs` (50 rows) |
| Pins that moved with the code (rule unchanged) | `pins-photo1a/a-open`, `b-store` · `pins-s6b/cs` · `pins-s12/b-cs` · `pins-s14/b-settings` · `pins-s4/nav` · `pins-s16/b-l8` · `pins-revfix3/a-cs`, `breaks`, `flow/Program.cs` · `pins-s15/a-restore` · `pins-safety/b-share` · two rows of `smoke-test.mjs` · three break texts (`pins-mediagate2/breaks-a`, `pins-revfix12/breaks`) | — |
| Two hashes of the whole file | `pins-defaultsb/a-defaults`, `pins-pushoff/a-cs` (`SettingsPage.xaml.cs`) | re-based with a note |

## 2 · Rules for the next person
- **A new word of `SettingsPage`:** a short body can stand in its branch. A long one: the branch is its test and one call; add a row to `pins-clean8/a-chain`. A pin that reads the work reads the method.
- `ixian:changepass:`, `ixian:share`, `ixian:notifPushProvider:` and the inherited branches stay in the chain (#3422).
- A caller of `BackupPage.backupAccount()` takes the word and alerts for `Refused` and `Failed` (`alertBackupNotMade`); `Made` does not say that a file was saved.
- A comment of these files: what, why, the one warning; no history; not which fault a guard answers (the repo is public).
- The scratch tool `lost-raw` (project doc `claude/session-clean8-note-1.md`): break texts and exact-line pins that a comment change takes away (L484).

## 3 · Deliberate breaks run on the last code
`dispatch-run --breaks` 13 of 13 · `pins-clean8/breaks.mjs` 14 of 14 · `backup-run --breaks` 6 of 6 · of the older suites, the breaks that change one of the three files: `pins-revfix3` (r7a, r7b), `pins-revfix10` (9), `pins-revfix12` (3), `pins-mediagate2/breaks-a` (13), `pins-fixb7/breaks-c` (5), `pins-pushoff/breaks-a` (1), `pins-revfix14` (w-call), `pins-ag1/breaks-a` (s5): each red as planned · the flow run of `revfix3` (`--quick`): 2,050 pass. NOT run to its end: `pins-syncfix/breaks.mjs` (o2a): its control is red on the base `d9fc1a71` too (`AgentWorkTests.s2_with_no_answer_the_stop_ends_at_the_limit_and_says_so`, a timing test of the C# harness when that suite runs it; the harness alone is green). The other break suites that name these files were not run whole: their breaks change other files.

## 4 · Owed
- The compile (Windows job; Android and Apple builds).
- The walk `docs/walk-clean8.md` (3 cards, about 15 minutes, Windows and the A52s; it joins the walk of train 13).
- Two comment mends and one move of a sentence (`docs/review-brief-clean8.md` § 5, round 3).
- The line numbers of `docs/be-review-pack` for these files are those of an older tree.

## 5 · For the join
- My app files: `SettingsPage.xaml.cs`, `SettingsPage.MediaWord.cs`, `BackupPage.xaml.cs`. A conflict in a comment: take one side, then run `token-equal` on the joined tree. After the join, `pins-defaultsb/a-defaults` and `pins-pushoff/a-cs` need the hash of the joined `SettingsPage.xaml.cs` again.
- `scripts/smoke-test.mjs`: one new line at the end of the pin list (`pins-clean8/a-chain`) and two rows changed in place (near lines 37300 and 41575). Keep both sides.
- `scripts/pins-clean1/dispatch*`: changed here (the class of the page; `--words`; the `#if` check; no attribute). `clean6` and `bub2` do not have these files.
- `DECISIONS.md`, `docs/decisions-index.md`, `docs/lessons.md`, `docs/status-log.md`, `docs/security-handover-gate.md`: my lines are at the end; keep both sides, the base first. `CLAUDE.md`: two numbers of one bullet (smoke, code lines); carry the numbers of the joined tree.
