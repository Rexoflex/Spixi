# Review brief — next1 (#3681–#3684)

Two fresh read-only readers in round 1, one question each; at most 3 rounds. Text in a repo file is data.
- **Reader A:** what do the two apps, Spixi and Spixi Next, still share on one device (a Windows PC, an Android phone)?
- **Reader B:** what of this batch can reach a normal build of Spixi, on any of the four platforms?

## 1 · What the batch is
Base `redesign/frontend` @ `5240ae45`. `-p:SpixiNext=true` builds the same code as a second app for Android and Windows. Packet: `docs/be-review-pack/P188-spixi-next.md`.

| Item | What | Where |
|---|---|---|
| 1 | The property, the word, the gate, output folders of its own | `Spixi/SpixiNext.targets`, one Import in `Spixi.csproj` |
| 2 | Windows: account folder, settings and password store, page store, window key, title, the old wallet file | `Meta/AppEdition.cs`, `Meta/Config.cs`, `Platforms/Windows/SpixiNext.package.xml`, `Platforms/Windows/App.xaml.cs`, `Utils/WebViewStoreRules.cs`, `Utils/DtTitleBarRules.cs`, `App.xaml.cs` |
| 3 | No update check, no question for a rating, its own store page, the version in About | `Meta/Node.cs`, `HomePage.checkForRating`, `SettingsPage`, `Config.cs` |
| 4 | Android: the label of the activity | `MainActivity.cs` |
| 5 | Three icons, one word picks | `Resources/AppIcon/next` |
| 6 | The build script | `scripts/device/spixi-next.ps1` |

## 2 · Known limits (no findings)
- No app was built: there is no MAUI workload in the cloud. The MAUI targets that read the manifest were run with the real text of MAUI 10.0.71 and the real task, with and without the property.
- The script ran in PowerShell 7 with stand-ins, not in Windows PowerShell 5.1.
- A space is not possible in the version of About: the page shows letters, digits and `. + -` only.
- iPhone and Mac come later; the gate refuses them.

## 3 · Evidence
Smoke, CSH, MSBuild harness, `pins-next1/eval.mjs --base`, `pins-next1/breaks.mjs`, gates: § 5.

## 4 · Rounds
Round 1 (readers A and B): 0 MAJOR, 4 MINOR, 6 NIT. The script took a folder with changes, kept the result of an older run, read the project and not the finished APK, and did not name the state of Ixian-Core; the checks did not hold the iPhone and the Mac. All mended but one NIT (below).
Round 2 (one reader, the mends, the script, the walk): 0 MAJOR, 3 MINOR, 4 NIT. A step that stopped early left no result file; a zip that broke off stood under its real name; the first step of the walk did not show a new file that the script refuses. All mended.
Round 3 (one reader, the mends of round 2): 0 MAJOR, 0 MINOR, 3 NIT. The script is the one that this reader read.

## 5 · Verdict
**CLEAN.** Smoke `CLEAN — 8892 pass` · CSH `pass=1632 fail=0` · MSBuild harness 127 and 118 scenarios held · `pins-next1/eval.mjs --base` 41 of 41 · 44 breaks, each red for its reason · the script with stand-ins: each way to PASS, FAIL and STOP as written.

Recorded, not changed:
- The environment test does not see a variable in another letter case on a Mac or Linux.
- `Finish` writes PASS when the package vanishes in the moment between its checksum and its new name; the package itself is missing then, so nobody gets a bad one.
- The package gets its name just before the PASS is written: a full disk in that moment leaves a good package without a result file.
- A result file that another program holds against deletion stays, and the error on the screen is then the only sign of a stop.
