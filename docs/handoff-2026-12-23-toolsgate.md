# Handoff — toolsgate, 2026-12-23

## 0 · State
- `work/toolsgate` on `redesign/frontend` @ `24323996` (pull request 52, docsb6). DECISIONS #2801–#2803 · L435 · no packet. Tooling: no file under `Spixi/` or `src/`, no built file, no pin, no walk.
- **NOT run: the native read of `gate-env.ps1` (it needs Windows) and `make-win-zip.ps1` from the repo.** Their first runs are Damir's.

## 1 · What is in
| Item | Files | Row |
|---|---|---|
| The two gate cards as one line each | NEW `scripts/device/gate-env.ps1`, `gate-env.test.ps1`; `docs/walk-gate-cards.md` | #2801 |
| The Windows zip without `.pdb` | NEW `scripts/device/make-win-zip.ps1` | #2802 |

## 2 · The mechanism of `openExternal` (#2803)
- **PROVED (source):** web and mail both end in `Windows.System.Launcher.LaunchUriAsync` (MAUI 10.0.71). **NOT KNOWN:** the parent of the new process and its environment; the vendor page names neither. The script measures it; its file names the parent.

## 3 · How a Windows zip is made (no other doc says it)
- Close Spixi and Visual Studio, then run `powershell -NoProfile -ExecutionPolicy Bypass -File scripts\device\make-win-zip.ps1`: a store Release build of the checked-out tree, its checks, then `Claude outputs\_transfer\Spixi-redesign-COMMIT-Win.zip` and `spixi-win-zip-check.txt` (it must say `zipPdb=0`).

## 4 · Checks
- `gate-env.test.ps1` 54 pass, 16 deliberate breaks caught · both `--check` gates · `cs-syntax-check` · `size-check` PASS · `gate-diff` MISSING 0. No smoke and no CSH run: no row of `scripts/smoke-test.mjs` or `scripts/pins-*` names a script or a sheet of this batch; one row reads `DECISIONS.md`, for a row that is not changed. The CI of the pull request runs both.
- Review: `docs/review-brief-toolsgate.md` § 3.

## 5 · Limits
- Account › Language shows the report link only when Spixi is NOT in English: card W-GATE9 sets Deutsch first (the old cards W-9 and W-GATE9 did not say it).
- "variable: yes" says that it is there, not who set it: an app that sets the name itself, or a value in the user's own Windows settings, gives a FAIL to look at.
- A mail app of the Microsoft Store can start with no link in its command line (a 32-bit app is not read): NOT PROVED each time; the file still shows its line.
- Security software can stop a script that reads other processes before its first line: then no RESULT line and no file.
- The PC script `_transfer\spixi-win-zip.ps1` stays where it is; two copies until Damir uses the one of the repo.
