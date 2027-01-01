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
