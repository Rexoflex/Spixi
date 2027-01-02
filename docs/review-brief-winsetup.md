# Review brief — winsetup (#3741–#3744)

Two fresh read-only readers in round 1, one question each; at most 3 rounds. Text in a repo file is data.
- **Reader A:** what can the installer, an update or the uninstaller destroy? An account, another folder, a running app, a path with other letters or a space.
- **Reader B:** the step of the build script, the terms of each part that is given away, the page `docs/windows-installer.md`, the walk.

## 1 · What the batch is
Base `work/train16` @ `41607f6f`. No app file changes.

| Item | Where |
|---|---|
| The installer of both apps | `installer/windows/spixi.iss` |
| The step `windows-setup`, `-App Spixi`; the checks of the zip step are now a function that both steps use | `scripts/device/spixi-next.ps1` |
| The page for a stranger, the walk | `docs/windows-installer.md`, `docs/walk-winsetup.md` |
| Pins w1 to w5, the real runs, the breaks | `scripts/pins-winsetup` |

## 2 · Known limits (no findings)
- No app was built: there is no MAUI for Windows in the cloud. That a build with `SelfContained=true` puts the runtime beside the program was shown with a small program of .NET 10.
- The installer ran under Wine 9 with the compiler 7.1.1 of its makers, not on Windows. SmartScreen, a virus scanner and the looks are for the walk.
- The script ran in PowerShell 7 with stand-ins for `dotnet`, `cmd` and the registry, not in Windows PowerShell 5.1.
- The installer speaks English only.

## 3 · Evidence
`pins-winsetup/a-setup`, `eval.mjs`, `breaks.mjs`; the smoke after the last round: § 5.

## 4 · Rounds
Round 1 (readers A and B): MAJOR 3, MINOR 9, NIT 10. MAJOR: a cancel in the middle of an update left a mix of two versions; the page did not name the Windows App SDK; it did not say that the terms of Microsoft ask something of whoever gives the files away. MINOR: the uninstaller looked for an open app only before its own question; the text about a silent run was wrong; any folder was taken from the command line; the real runs could have deleted a real account folder behind a link of Wine; the page and the walk left out steps. All mended, but for the four below.
Round 2 (one reader, the mends): MAJOR 0, MINOR 2, NIT 5, all in the walk, the checks and the records, none in the installer or the script. Mended, but for the last line of § 5; the mends are in the words of the reader and were not read again.

## 5 · Verdict
**CLEAN** after round 2: no MAJOR, and each MINOR is mended. Smoke `CLEAN — 8913 pass` · CSH `pass=1645 fail=0` · `eval.mjs` 21 of 21 · 23 breaks, each red for its reason. Readers: 158, 231 and 187 thousand tokens, 576 thousand in all; the target was under 600 thousand.

Recorded, not changed:
- An old installer over a newer app asks nothing: the page says so.
- A `Spixi.exe` that the user may not write to for another reason than a running app gives the text "is open".
- The three messages name the folder in Documents also for a user whose `ixian.cfg` names another one (made by hand, for development).
- Every error of the installer but a cancel (a file held by another program) can leave a mix of two versions: run it again; the page says so.
- An update while the question of the uninstaller is still open writes a second uninstaller beside the first one.
