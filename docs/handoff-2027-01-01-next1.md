# Handoff — Spixi Next, a second app beside Spixi (`next1`), 2027-01-01

## 0 · State
- `work/next1` on `redesign/frontend` @ `5240ae45` (#3681–#3684, L508, P188). Not merged, not walked.
- Numbers: smoke `CLEAN — 8892 pass`, one full run on the last tree, alone · CSH `pass=1632 fail=0` · app C# code lines 68,383 (+27) · switches 78 · verbs 202 · the MSBuild harness held 127 and 118 scenarios · `pins-next1/eval.mjs --base` 41 of 41 · 44 breaks, each red for its reason · size PASS · gate-diff MISSING 0.
- ⚠ C# UNCOMPILED: `AppEdition.cs`, `Config.cs`, `Node.cs`, `App.xaml.cs`, `HomePage.xaml.cs`, `SettingsPage.xaml.cs`, `Platforms/Windows/App.xaml.cs`, `MainActivity.cs`, `DtTitleBarRules.cs`, `WebViewStoreRules.cs`.

## 1 · What is built
`docs/be-review-pack/P188-spixi-next.md`, and the table in `docs/review-brief-next1.md` § 1.

## 2 · Where to change something
| Need | Place |
|---|---|
| Another icon | `SpixiNextIcon` in `Spixi/SpixiNext.targets`: `orange`, `night` or `sign` |
| A new number for the next package | `-Build N` of the script |
| A thing that must differ between the two apps | `Spixi/Meta/AppEdition.cs`, and the list in `scripts/lib/app-edition.mjs` |
| iPhone or Mac | ids, push extension, app group and signing first; then the gate lets the target pass |
| The app becomes the normal Spixi again | build without the property; a tester makes a backup and restores it in Spixi |

## 3 · For a join
- Stored hashes of whole files changed in seven pin modules (`pins-defaultsb`, `pins-lockb`, `pins-macfixa`, `pins-memtour`, `pins-macsign`, `pins-pushoff`, `pins-renewkeys`): take them again on the joined tree, after a look at the difference.
- A walk script that looks for `preferences.dat` finds two files when Spixi Next is installed: look for `\com.ixilabs.spixi\`. A check for a running app by the process name `Spixi` sees both apps.

## 4 · Seen, not changed
- The environment test reads the word of the property as MSBuild does, without regard to letter case; on a Mac or Linux a variable in another letter case is not seen.
- The page for "Review payment" can not be reached with an empty account, so the walk does not see it.
- One-colour icons of Android show the orange and the night icon like the one of Spixi; the sign icon differs.

## 5 · Owed
- The compile; the signing way, before the first APK goes to a friend; the walk `docs/walk-next1.md` (7 cards, about 45 minutes).
