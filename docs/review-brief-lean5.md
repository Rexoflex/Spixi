# Review brief — lean5 (one file for the iPhone and the Mac: the player, the clipboard image, the thumbnail)

Branch `work/lean5`, from `redesign/frontend` @ `a1bc6b2c`. For whom: the next person who changes one of these files, and changes it one time.
The app must do on each platform what it did before.

## 1 · What is in
- `Spixi/Platforms/MacCatalyst/SAudioPlayer.cs`, `SClipboardImage.cs`, `SThumbnail.cs` are gone.
- `Spixi/Spixi.csproj`, target `SpixiMacUsesAppleWebViewHandler`: three lines more; its comment says what the target does. The target keeps its name, because the security records name it.
- The three files of `Spixi/Platforms/iOS`: one comment line at the head.
- `scripts/lib/mac-uses-phone-file.mjs`: "the Mac compiles the iPhone file" for the checks. Checks that use it: four smoke rows, `pins-hk1/a-thumb-type`, `pins-s5/viewer`, `pins-s7/cs`, `pins-s9/a1-wiring`, `pins-revfix12/a-cs`, `pins-imgurl/a-handler`. `pins-macsign/a-sign` holds a new hash of the project file; `pins-fixb5/f-opus-managed` counts eight files with an Opus coder.

## 2 · The proofs
| Claim | Proof |
|---|---|
| The pairs had the same code | `token-equal.mjs --tokens` of each file, without the line numbers: 1,415 / 300 / 478 tokens, equal; on `work/clean11` too. No preprocessor line in the six files |
| Windows, Android, iPhone compile the same files | the whole `Spixi.csproj` evaluated by MSBuild after `_MauiRemovePlatformCompileItems`, with the two real targets files of MAUI 10.0.71: 404 / 407 / 404 paths, before = after |
| The Mac compiles the same code | the same run: 447 paths before and after, none two times; the difference is the three names, `Platforms/iOS` in the place of `Platforms/MacCatalyst` |
| The code of the iPhone files did not change | `token-equal.mjs --base a1bc6b2c --head HEAD`: the three files EQUAL (its result line says DIFFERENT, because three files are deleted) |
| No comment of a Mac file is lost that is true for the Mac alone | the comments were the same but for three lines at the head of the Mac player; they said that the two copies must be equal and what the file did before |

## 3 · The deliberate breaks (each red for its reason, the control green)
For each of the three files: its line out of the target · its line in a comment · a file of that name back in `Platforms/MacCatalyst`. And the target for the iPhone in the place of the Mac: 10 of 10 in the pin modules; the line out of the target also in the smoke rows. The runners: `pins-revfix12/breaks` r12a, r12b · `pins-imgurl/a-handler-breaks` c1 · `pins-macsign/breaks` 11 of 11.

## 4 · What the reader is asked
**What does the Mac do now that it did not do before?** And: does another platform get one file more or less; does a check pass now that would have been red before; does a comment say what is not so?

## 5 · Limits
No Apple SDK here: the compile for the Mac and the iPhone is owed. The checks read text. The evaluation uses the MAUI targets from the source of the tag 10.0.71, not from the package.

## 6 · Verdict
One round, one fresh read-only reader: **0 MAJOR, 2 MINOR, 3 NIT. Nothing was found that the Mac does now and did not do before.** The reader ran the compile lists on a copy of its own, compared each changed check with its old text (no lost condition for the iPhone, Android or Windows), and broke the guard of the size in one of the files for the Mac alone (red).
- MINOR, mended: two counts of row 3541 in the wrong order; packet P103 counted the old files.
- NIT, mended: the helper says now that it does not see a `Remove` (the hash in `pins-macsign/a-sign` does); the check in `pins-s7/cs` prints the Mac part of its reason; the count in the lesson.

The mends are words and one more name in a printed text; no second round was run over them. After the round the full smoke showed one more reader, a count of files in `pins-fixb5/f-opus-managed` (at least nine, now eight); no reader has read that mend; two breaks of it are red for their reason. Cost: 185,818 sub-agent tokens.
