# Review brief — macfix2 (#2571–#2574)

Readers by `docs/orchestration.md` § 2: round 1 one Claude Fable 5.2 reader (security only, the risky file `SMacQrScanner.cs`) and one
Claude Opus reader (the rest); later rounds one fresh reader over the fix. They execute only `git` and `grep`.

## 1 · What the batch is
| Item | Where | Row |
|---|---|---|
| 1 share + status word | `Spixi/Platforms/MacCatalyst/SFileOperations.cs`, `DevPage.xaml.cs`, `HomePage.xaml.cs`, `SettingsPage.xaml.cs`, `S16PassRules.cs`, `WalletPassStore.cs`, `SpixiFlags.cs` | #2571, P149 |
| 2 signing | `Spixi/Spixi.csproj`, `Spixi/Platforms/MacCatalyst/Entitlements.Dev.plist` | #2572, P150 |
| 3 scan view | NEW `Spixi/Platforms/MacCatalyst/SMacQrScanner.cs`, `ScanPage.xaml.cs`, `SpixiFlags.cs` | #2573, P151 |
| tests | `scripts/pins-macshare`, `pins-macsign`, `pins-macscan`; csh `MacShareFlagsTests`, `AddStatusWordTests`, `MacScanFlagsTests`; nine pin modules re-based | |
| walk | `docs/walk-macfix2.md` = the page "Spixi walk — macfix2" | |

## 2 · Accepted before the review
The Mac C# is not compiled (no Mac SDK here) · no Developer row for the two switches (as `macfixa`) · signing has no app switch (ruling 2546
(1)) · the card text of a Mac with no camera stays (ruling 2551 (2)) · a gap of a source-text pin of the class that its head states is a NIT.

## 3 · Verdict
INTERIM, 2026-12-17: **NOT CLEAN at round 3, the last round of the prompt; nothing pushed.**
| Round | Readers | Result |
|---|---|---|
| 1 | Fable 5.2 (security) · Opus (the rest) | 0 MAJOR, 8 MINOR, 12 NIT. In the code: a code was taken while Spixi was hidden, before the lock of the return; the text was not trimmed as on the page. The others: one planned red, the `#elif` leg of a pin reader, four walk cards. All fixed in `476a226b` |
| 2 | Fable 5.2 over the fix: CLEAN, 4 NIT · Opus over the fix | 0 MAJOR, 1 MINOR, 5 NIT: the Mac has no Share address button, so C4-2 could not be walked and P149 was not true. Fixed in `a347c170` |
| 3 | Opus over the fix | 0 MAJOR, 1 MINOR, 3 NIT, all text: C4-2 stops one click before the address sheet; old names in its step 2; the README line; one clause in C2-6. Fixed in the next commit, which NO reader has read |

Open: one round over that commit (four lines of text; no C#, no pin). Then the heavy runs, once. Not done yet: the full smoke, the three break suites.
