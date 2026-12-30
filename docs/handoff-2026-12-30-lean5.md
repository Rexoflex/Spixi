# Handoff — lean5, 2026-12-30

## 0 · State
- `work/lean5` on `redesign/frontend` @ `a1bc6b2c`. DECISIONS #3541–#3542 (#3543–#3550 stay empty) · L496 · no packet · no switch, no verb, no text of the app.
- ⚠ **C# UNCOMPILED for the Mac and the iPhone:** `Spixi/Spixi.csproj`, `Spixi/Platforms/iOS/SAudioPlayer.cs`, `SClipboardImage.cs`, `SThumbnail.cs`.
- Numbers on the last tree: 8843 rows: one full run, alone, 8842 pass and one red, `pins-fixb5/f-opus-managed` f4, which counted the files with an Opus coder (nine, now eight); its number is mended, that module alone is green (5 of 5), and the full suite was not run a second time · CSH `pass=1604 fail=0` · app C# code lines 69,057 → 68,579 · switches 78 · verbs 202 · MSBuild harness 127 held · `size-check` PASS · `gate-diff` OK.
- Review: one round, 0 MAJOR; 2 MINOR and 3 NIT mended (`docs/review-brief-lean5.md` § 6).

## 1 · For whoever comes next
- A change of one of the three files changes the iPhone and the Mac.
- One more file for both: add its line to the target in `Spixi.csproj`, delete the Mac file, then `pins-imgurl/a-handler` (the list) and `pins-macsign/a-sign` (the hash of the project file) need their new value. A pair whose code differs stays two files.
- A check for the Mac asks `macUsesPhoneFile(root, name)` (`scripts/lib/mac-uses-phone-file.mjs`) and reads the iPhone file.

## 2 · Owed
The compile for the Mac and the iPhone, before the join · on the Apple day one Mac card: play a voice message, see a photo in a chat, copy a photo and paste it.
