# Handoff — Spixi Next on the iPhone (`next2`), 2027-01-02

## 0 · State
- `work/next2` on `redesign/frontend` @ `90e1669e`, the merge of `work/train16` @ `41607f6f` with the same tree (#3731–#3734, L513, P189). Not merged, not walked.
- Numbers: smoke `CLEAN — 8913 pass`, one full run on the last code, alone · CSH `pass=1646 fail=0` · app C# code lines 68,474 (+0) · `src/` untouched · switches 78 · verbs 202 · the MSBuild harness held 127 and 118 scenarios · `pins-next1/eval.mjs --base` 42 of 42, `pins-next2/eval.mjs --base` 24 of 24 · breaks: 29 of `next2` and 45 of `next1`, each red for its reason · size PASS · gate-diff MISSING 0.
- ⚠ C# UNCOMPILED: `SpixiPushGate.cs` (compiled in the C# harness with stand-ins for Apple's types), `SPushPrefsShare.cs`; comments only: `AppEdition.cs`.

## 1 · What is built
`docs/be-review-pack/P189-spixi-next-iphone.md`, and the table in `docs/review-brief-next2.md` § 1.

## 2 · Where to change something
| Need | Place |
|---|---|
| Another id, group or name of a profile | `SpixiNextId`, `SpixiNextProfile` in `Spixi/SpixiNext.targets`; the gate tests the id against its own text |
| A value of the Info.plist only for Spixi Next | `SpixiNextInfoPlistText` in the same file |
| The answer to the export question, when it is sure | the key `ITSAppUsesNonExemptEncryption` in `SpixiNextInfoPlistText`, only for the app |
| A push for Spixi Next on the iPhone | a second OneSignal app; its id in `Config.oneSignalAppId` for this build (`AppEdition`); the push server sends to both |
| The page for "Rate Spixi" on the iPhone | `Config.ratingiOSUrl`, when the new app has a page in the App Store |
| A new number for the next package | nothing: the script takes the next one. It keeps the last one in `last-build.txt` beside the packages; on another Mac, or when that file is gone, give the number by hand |

## 3 · For a join
- `Spixi.csproj` is not changed. A batch that renames `SpixiStoreRelease`, `CodesignEntitlements` or `Entitlements.Release.plist` must follow in the gate of `SpixiNext.targets`.
- `spixi-next-ios.zsh` looks for the same four developer words as `spixi-next.ps1` (pin i5 holds the two lists equal) and for the line of the store gate in the log. It lets one style sheet differ from the repo (the one that a Release build strips): with no strip any more, take that exception out.

## 4 · Seen, not changed
- Spixi has no privacy manifest; the file of Spixi Next fits it too (one `BundleResource` line, G-9f).
- The two texts about the location that the app once had are out of the Info.plist. If a library still names the location, Apple can refuse the package (ITMS-90683); the first package of Spixi Next shows it, for Spixi too (`OW-H-LOC` in `docs/office-walk-sheet-v1.md`).
- The log of both push extensions has one subsystem name, `com.ixilabs.spixi.push`, and one process name: their `[SPUSH]` lines cannot be told apart. Without effect until Spixi Next gets a push on the iPhone.

## 5 · Owed
The steps at Apple; the first build on the Mac; the walk `docs/walk-next2.md` (5 cards, about 30 minutes).
