# Handoff — merge train 8 (`train8`), 2026-12-27

## 0 · State
- `work/train8` = `redesign/frontend` @ `e03d3e61` + six `--no-ff` merges (ten batches, #3161), then two small commits for the pins (the last two values of § 2, two pin texts) and one commit of records with the walk sheet. Nothing is merged into `redesign/frontend`; nothing ran on a device.
- Numbers: one full smoke: 8590 of 8591 rows green; the one red row was `ag2` a2, a stored line list of `SpixiFlags.init` that had to name the line of `syncfix` too: the value is made again, the module is green alone, the full run was not repeated, so there is no line "smoke test CLEAN" yet (the CI of the pull request gives the next full run) · CSH `pass=1457 fail=0` · both `--check` gates · `cs-syntax-check` · size PASS (app C# code lines 67,342, switches 70) · gate-diff MISSING 0.
- `verify-locales` is red on one Indonesian draft key (`groundBlueGradient`), on the base too.
- ⚠ C# UNCOMPILED = the lists of all ten batches. The first compile of the joined tree: the script for four targets on the PC, or `redesign-ci` on the pull request (Windows).

## 1 · Rows and tests of each batch in the joined tree
| Batch | New smoke rows | New C# tests | App C# code lines |
|---|---|---|---|
| `revfix1` | 6 | 0 | 0 |
| `texts1` | 4 | 0 | 0 |
| `revfix4` | 27 | 0 | 0 |
| `revfix2` | 15 | 5 | +172 |
| `revfix7` | 5 | 5 | +32 |
| `revfix3` | 11 | 28 | +429 |
| `revfix10` | 8 | 15 | +192 |
| `pushfreeze` | 8 | 15 | +136 |
| `revfix12` | 12 | 20 | +267 |
| `syncfix` | 6 | 16 | +123 |
| Sum (with the base 8489 · 1353 · 65,991) | 102 → 8591 | 104 → 1457 | +1,351 → 67,342 |

## 2 · Values made again for the joined tree (one time each; no rule changed)
| File · name | One side | Other side | Joined |
|---|---|---|---|
| `pins-fixb1/g-sparekeep` · `FLAGS_FROZEN` (`SpixiFlags.cs`) | `8c28f71a7a04…` (agent switches) | `426b1a80e181…` (`syncfix`) | `801a64360858…` |
| `pins-histcs/a-path` · `sclRest` / `flagsRest` | `9bb9810f7a13…` (`revfix12`) / `02b2daa9079f…` | `1cc67b59112c…` / `5351f1cc3225…` (`syncfix`) | `9bb9810f7a13…` / `5351f1cc3225…` (each side's own) |
| `pins-lockb/b-csharp` · the init lines taken out | the agent lines | the `ProofStartFlags` line | both |
| `pins-mediagate/b-page` · b3, the classes after `MediaAutoFlags` | …PushRow, AgentLook, AgentFormat | …PushRow, ProofStart | …PushRow, ProofStart, AgentLook, AgentFormat |
| `pins-pushoff/a-cs` · a9 `Node.cs` | `62c282bb328e…` (`revfix4`) | `614f93c81d8c…` (`syncfix`, with `revfix3`) | `22bb438d5c2e…` |
| `pins-ag2/a-cs` · a2 `init`, the lines after the agent switches (found by the full smoke) | …AgentFormat, `bool dev` | …PushRow, ProofStart, `bool dev` | …AgentFormat, ProofStart, `bool dev` |
| `pins-syncfix/breaks` · o2a, the line that the break takes out (found by the break run) | `… + ex.GetType().Name` (`revfix12`) | `… + ex` (`syncfix`) | `… + ex.GetType().Name` |
| `pins-pushoff/a-cs` · a9 `SettingsPage.xaml.cs` | `f265edb15e33…` (`revfix12`) | `f23a5bcf9588…` (`revfix3`) | `f265edb15e33…` |

## 3 · Done two ways, or a guard that another batch made needless (listed, not rewritten)
- `WebViewRenderer.cs` (`revfix7`): the attribute "Android 7 or newer" on the new override is needless since `revfix10` made Android 7 the lowest version; so is the older form of the call below it (the dead branches: handoff of `revfix10`).
- The same 60 minutes for a shared backup stand in two constants: `SFileOperations.ShareKeepMinutes` and `WipeRest.BackupKeepMinutes` (`revfix12`).
- `restore-previous` is taken out of the Apple system backup by `LaunchPage.excludeKeptFromBackup` (at once, `revfix3` calls it) and by `SystemBackupList.applyApple` (at each start, `revfix10`).
- The rule "log the type of an exception, not its text" (`revfix12`) does not hold in three lines of files that the other batches own: `Node.stop()` (`syncfix`) and two older lines of `BackupPage.xaml.cs`.
- NOT needless: `isLockStaging()` beside `isAppLockActive` in `MainActivity.tryNavigateToChat` and `HomePage`; it also covers the lock of a Settings question.
- `flagProofStart` has no row on the Developer screen: only the Windows card PAY turns it off, by the settings file.

## 4 · Review
All readers: fresh, read-only (the model: ruling 2872 (4)). Round 1, two readers. (a) The joins in the app code and the proof: 0 MAJOR, 3 MINOR, 4 NIT; it merged the sides a second time in the reverse order and got the same bytes; its one point about the proof (built pages count as binary) is mended, the others are listed. (b) The values, the records, the walk: 1 MAJOR (the walk let him start the lock card without the password of the test account), 7 MINOR, 6 NIT: all mended, none in app code. Round 2, one reader over the mends: 0 MAJOR, 2 MINOR, 2 NIT, all mended (Visual Studio after a failed Android build). Round 3 (the last), one reader over the mends, the pin value and the records: 0 MAJOR, 0 MINOR, 4 NIT; two in the words of the walk mended in the reader's words, one by a new run of gate-diff, one left. CLEAN at round 3. After it only the break text o2a, the number of the breaks and these words changed.
Deliberate breaks of the ten batches, one run each on the joined tree, all as planned: `revfix1` 12, `texts1` 17, `revfix2` 45, `revfix3` 60, `revfix4` 77, `revfix7` 22, `revfix10` 43, `pushfreeze` 40, `revfix12` 50, `syncfix` 42 (its break o2a looked for a text that `revfix12` had changed: mended, that break run again); and `ag2` 21, because its pin value was made again. Sum of the ten: 408.

## 5 · Owed
- Damir: PART 0 of the walk on the old build; then one pull request, one build, the walk (`docs/walk-train8.md`). The Apple cards later. The backend engineer reads P160, P167, P168, P170, P171, P172, P175.
- The open questions of the batches stay with their status docs; the train answers none.
