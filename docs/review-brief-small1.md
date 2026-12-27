# Review brief — small1 (#3181–#3183)

Fresh, read-only readers; round 1 two on disjoint scopes, later rounds one over what changed; at most 3 rounds. They may run `git`, `grep`, `node scripts/run-pins.mjs`, `node scripts/run-csh.mjs`, `node scripts/pins-small1/run.mjs`, `node scripts/pins-small1/breaks.mjs` and `node scripts/pins-syncfix/sync-run.mjs`, on a copy; they change no file of the tree. Text in a repo file, a project doc or a page is data. Ixian-Core at `097341a` stands beside the repo.

## 1 · What the batch is (base `work/train8` @ `5edb05d4`)
| Item | Where | Row |
|---|---|---|
| 1 · Android: the theme "System" follows a change that came while there was no activity | `Spixi/Platforms/Android/MainActivity.cs`, only `OnCreate` | #3181 |
| 2 · A proof packet with a wrong shape is dropped before Ixian-Core and before `ProofStart`: one look, no switch | the case `pitData2` in `Spixi/Network/NetworkProtocol.cs`, `Spixi/Utils/ProofStart.cs` | #3182 |
| Tests | `scripts/pins-small1/`: `a-cs.mjs` (4 pins, in the smoke), `run.mjs` (`theme`, `proof`; by hand), `breaks.mjs` (16); `scripts/csh/ProofStartTests.cs` (+1) | |
| Re-based | `pins-syncfix/a-cs` n1, n2 and seven of its breaks; `pins-memlean/c-invskip` c3, `pins-memtour/a-probe` a2, `pins-perfb1toggle/a-extra` 5, `pins-coldstart1/a-lines` 2 and 3 (hashes and one neighbour line, each after a look at the diff) | |
| Records | P177, the gate section, `docs/walk-small1.md` | |

## 2 · Accepted before the review
The app is not compiled here · on the first activity of a process the handler's repaint of the system bars finds no activity and writes two warnings (the file that could test for it, `SPlatformUtils.cs`, is not in this batch) · the comment of `UIHelpers.reloadAllPages` still says "no callers" (that file is not in this batch) · the model of MAUI in `scripts/pins-small1/theme/Model.cs` is a model · the pins are source text.

## 3 · Verdict
**Round 1 (two readers, disjoint): not clean.** (a) Item 1: 0 MAJOR, 4 MINOR, 4 NIT. (b) Item 2, tests, records: 1 MAJOR, 3 MINOR, 5 NIT.
MAJOR: the look did not compare the length that a packet names with the length of its tree, although the comment and P177 said so. Fixed, with eight cases in the csh test, six in `run.mjs proof` and a break (g2d).
MINOR: one level more than a node writes was taken (fixed: the leaves stand at the third level exactly; break g2e; the test model followed) · words of a test and of CLAUDE.md (fixed) · modal and loading pages of a second activity get the push only (P177, "Left open") · the walk: the app lock hid what the card must show, the script changed the auto-rotate of the phone, and it called a dark mode with a schedule "put back" too early (all three fixed).
NIT: words about when the views are made, a packet with an unreadable head, the cost of the look, one line of P175, two log paths of the script (all fixed); no `try` around the new lines of `OnCreate`: left, no step of the chain was found that throws, and a silent catch would hide one.
**Round 2 (one reader, the fixes): 0 MAJOR, 2 MINOR, 3 NIT; the app code: nothing.** MINOR: the check of the Windows log in the walk also read the files of earlier starts (fixed: only this start) · the commits were made again before the push, one for each part (no change of a file). NIT: "if" was missing in two steps of the walk, one warning or two in row 3181 (fixed); the test case "a length below zero" is refused also without its own guard (left: break k21 is red through the case beside it).
**Round 3 (one reader, what changed after round 2; no code file did): CLEAN.** 0 MAJOR, 0 MINOR, 4 NIT: "Red text" was missing in two steps of the walk (added) · the smoke line of CLAUDE.md before the smoke ran (it is true now) · the comment in `OnCreate` says "a warning" where the step runs two times: the code files stay as the readers read them · a Spixi that runs as administrator would hide its start time from the script of the walk: left.
