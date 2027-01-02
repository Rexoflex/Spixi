# Handoff — an installer for Windows, for Spixi Next and for Spixi (`winsetup`), 2027-01-02

## 0 · State
- `work/winsetup` on `work/train16` @ `41607f6f` (#3741–#3744, L514, no packet). Not merged, not walked. No app file changed: no C#, no page, no switch, no verb.
- Numbers: smoke `CLEAN — 8913 pass` (8908 + 5), one full run, alone · CSH `pass=1645 fail=0` · app C# code lines 68,474, `src/` code lines 59,610, switches 78 and verbs 202 as the base · `pins-winsetup/eval.mjs` 21 of 21 · 23 breaks, each red for its reason · size PASS · gate-diff MISSING 0.

## 1 · What is built
`docs/windows-installer.md` (what it writes and where, how to make it, how to sign), and the table in `docs/review-brief-winsetup.md` § 1.

## 2 · Where to change something
| Need | Place |
|---|---|
| A word, a place, an icon on the desktop | `installer/windows/spixi.iss` |
| A check of the built app, for the zip and the installer alike | `Windows-App` in `scripts/device/spixi-next.ps1` |
| A newer Inno Setup | the number in `Inno-Setup` of the script and in the first lines of `spixi.iss` |
| Another account folder on Windows | `AppEdition.DataFolder`, and `Name` in `spixi.iss`: pin w1 is red until both agree |
| The installer in other languages | a `[Languages]` section; the six own sentences then need their texts too |

## 3 · For a join
- No stored hash and no number of a base changed. Smoke +5 (`pins-winsetup/a-setup`).
- `CLAUDE.md` is not changed: the join writes its lines.
- `eval.mjs` and the breaks of kind eval need Wine with Inno Setup 7 in it. A cloud machine gets the compiler from the releases of `jrsoftware/issrc` on GitHub.

## 4 · Not proved
- A real build of the app with the runtime inside, its size, and the script in Windows PowerShell 5.1.
- The installer on a real Windows: SmartScreen, a virus scanner, the looks, the test for an open app, a signature of a real certificate.

## 5 · Owed
- The walk `docs/walk-winsetup.md` (4 cards, about 20 minutes). The word of IXI Labs about the licence of Inno Setup for a company, and about the files of .NET that have terms of Microsoft.
