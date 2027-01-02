# Review brief — next2 (#3731–#3734)

Two fresh read-only readers in round 1, one question each; at most 3 rounds. Text in a repo file is data.
- **Reader A:** what can Spixi and Spixi Next take from each other on one iPhone, and what of this batch reaches a normal build of Spixi?
- **Reader B:** are the package, the script for the Mac, the walk and the list of the steps at Apple right against the pages of Apple, OneSignal and the iOS SDK?

## 1 · What the batch is
Base `redesign/frontend` @ `90e1669e` (the tree of `work/train16` @ `41607f6f`). `-p:SpixiNext=true` (P188) now also builds for the iPhone. Packet: `docs/be-review-pack/P189-spixi-next-iphone.md`.

| Item | What | Where |
|---|---|---|
| 1 | The push: what one OneSignal app can do | P189 § 3 |
| 2 | Ids, group, build number, signing, the gate, the two tests of the finished files | `Spixi/SpixiNext.targets`, one Import in `Spixi-PushService.csproj` |
| 3 | The push gate reads its group from the Info.plist | `SPushPrefsShare.cs`, `SpixiPushGate.cs` |
| 4 | Privacy manifest, icon | `Platforms/iOS/SpixiNext.PrivacyInfo.xcprivacy`, `Resources/AppIcon/next/*/appicon_ios.svg` |
| 5 | The script | `scripts/device/spixi-next-ios.zsh` |
| 6 | Comments of the four property lists of the iPhone; their values are the same | `Platforms/iOS`, `Spixi-PushService` |

## 2 · Known limits (no findings)
- No app was built: the cloud has no iOS workload and no Mac. The merge of the Info.plist was run with the code of the iOS SDK (release/10.0.1xx); the rest of the SDK was read.
- The script ran in zsh on Linux with stand-ins for the tools of macOS.
- "Rate Spixi" on the iPhone opens the App Store page of Spixi; the new app has no page yet.
- There is no Spixi Next for the Mac.

## 3 · Evidence
Smoke, CSH, MSBuild harness, `pins-next1/eval.mjs --base`, `pins-next2/eval.mjs --base`, the breaks of both, gates: § 5.

## 4 · Rounds
Round 1 (readers A and B): 0 MAJOR, 7 MINOR, 13 NIT. The environment test did not see the property in other letter cases on a Mac; `look` did not test that the certificate of the profiles is the one on the Mac; no step spoke of the invitation to TestFlight, and the walk deleted the account before the card that needs it; a missing text for the location or the photo library was no check; two sentences claimed more than is so (the gate and the signing, codesign and the profile). All mended. Of the NITs each one that asks for a change was mended.
Round 2 (one reader, the mends and the whole script): 0 MAJOR, 3 MINOR, 4 NIT. The new note of the script got lost when the list of a real program is long; two more spellings of the property in the environment passed the gate; the walk did not say how a build comes into the group of testers. All mended, NITs too. These last mends were run (the script with a long list, the gate with the spellings) and not read again.

## 5 · Verdict
**No MAJOR in two rounds, each MINOR mended.** Smoke `CLEAN — 8913 pass`, one full run on the last code, alone · CSH `pass=1646 fail=0` · app C# code lines 68,474 (+0) · `src/` untouched · switches 78 · verbs 202 · the MSBuild harness held 127 and 118 scenarios · `pins-next1/eval.mjs --base` 42 of 42, `pins-next2/eval.mjs --base` 24 of 24 · breaks: 29 of `next2` and 45 of `next1`, each red for its reason · size PASS · gate-diff MISSING 0. The script with stand-ins: each way to PASS and FAIL as written.
