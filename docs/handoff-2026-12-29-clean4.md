# Handoff — clean4, 2026-12-29

## 0 · State
- `work/clean4` on `work/clean1` @ `c778ec6d`. WORDS only: comments and their place; not one code token changes. DECISIONS #3381
  (#3382–#3390 stay empty) · L480 · no packet. No verb, no switch, no text of the app, no store, no new pin.
- **C# UNCOMPILED by the app's project** (comments only): the 14 files of § 1. The Windows job of the CI is the first compile.
- Numbers, base → head: app C# code lines 68,160 → 68,160 · switches 74 → 74 · CSH 1524 → 1524 · comment lines of the 15 files
  2,098 → 1,025 (of the app 22,407 → 21,334) · `size-check` PASS · `gate-diff` 0 items, OK · `bridge-contract --check` 199 verbs equal ·
  `isolation-check` OK · the MSBuild harness: every scenario held · lines of app C# changed against the fork: +78,112 → about +77,040.
  The full smoke: 8716 rows, all green, in one full run, alone (the number of the base: no new row).
- Review: three rounds, CLEAN (0 MAJOR in rounds 2 and 3; 2 NIT of the last round are recorded: `docs/review-brief-clean4.md` § 5).

## 1 · What is in
| File | Comment lines before → after |
|---|---|
| `Spixi/Utils/Utils.cs` | 357 → 105 |
| `Spixi/Platforms/iOS/iOSWebViewHandler.cs` | 377 → 145 |
| `Spixi/Platforms/Android/WebViewRenderer.cs` | 119 → 55 |
| `Spixi/VoIP/VoIPManager.cs` | 264 → 141 |
| `Spixi/Pages/Wallet/WalletSentPage.xaml.cs` | 166 → 74 |
| `Spixi/Pages/MiniApps/AppDetailsPage.xaml.cs` | 120 → 40 |
| `Spixi/Pages/MiniApps/AppNewPage.xaml.cs` | 43 → 23 |
| `Spixi/Pages/MiniApps/MiniAppPage.xaml.cs` | 51 → 49 |
| `Spixi/Pages/Call/CallPage.xaml.cs` | 367 → 229 |
| `Spixi/Pages/Downloads/DownloadsPage.xaml.cs` | 71 → 48 |
| `Spixi/Pages/Contacts/ContactNewPage.xaml.cs` | 75 → 44 |
| `Spixi/Pages/Settings/EncryptionPassword.xaml.cs` | 26 → 14 |
| `Spixi/Pages/Scan/ScanPage.xaml.cs` | 18 → 18 |
| `Spixi/Pages/Dev/DevPage.xaml.cs` | 27 → 23 |
| `Spixi/Pages/Dev/DevPage.Dev.cs` (not changed: no history mark) | 17 → 17 |

Proof for each commit: `node scripts/quality/token-equal.mjs --base <commit>~1 --head <commit>` → `RESULT EQUAL` (the table of the
commits: `docs/review-brief-clean4.md` § 2).

## 2 · For whoever comes next
- **A comment-only batch still meets checks that read comments** (L480). Four pins hold a hash of file text with its comments; each has
  one new value here, with a note at the hash: `pins-coldstart1/a-lines` (`wvClient`), `pins-fixb2/d-pay-confirm` (`APP_BASE_BYTES`),
  `pins-fixb3/a-miniapp-guard` (`BASE_FILE`), `pins-macscan/a-scan` (`BASE_PAGE`). A later change of a comment in `MiniAppPage.xaml.cs`,
  `ScanPage.xaml.cs` or the class `SpixiWebViewClient` needs the new value again.
- **Words that stay because a check reads them:** the tail `// ★ coldstart1 (#1680)` of each cold-start mark and the comment of the
  `OnPageStarted` block (`WebViewRenderer.cs`); `// #265: the incoming overlay auto-clears` (`VoIPManager.cs`); "The GATE still refuses
  the unknown case" (`iOSWebViewHandler.cs`); the comment of the line `platformView.UIDelegate = _uiDelegate;` (`gate-diff`).
- **Not touched, though the plan names them:** `Platforms/Android/SPlatformUtils.cs` (another session changed it) and the two comment
  sentences of `ContactDetails` and `BackupPage` (the join puts them in).
- **Two NIT of the last review round** on two comments of `CallPage.xaml.cs` (`showBar`, `setExpanded`): the words of the mend are in the
  review brief § 5; they go into the next batch that has the file.
- `CLAUDE.md` "Where we are now" is not changed on this branch: its numbers are the same, and the join writes the line.

## 3 · Owed
The first compile (the Windows job of the CI) · nothing to walk (no code token changes).
