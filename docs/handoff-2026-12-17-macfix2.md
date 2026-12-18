# Handoff — macfix2, 2026-12-17

## 0 · State
- `work/macfix2` on `redesign/frontend` @ `1e55b66d` (pull request 47, docsb4). DECISIONS #2571–#2575 · L413–L414 · P149–P151. No bridge change, no change under `src/**`, no built file, no Developer row.
- Numbers: **`smoke test CLEAN — 8343 pass`** on `de40d770` (19:53–20:58 UTC; = 8,328 + 6 `a-share` + 3 `a-sign` + 6 `a-scan`) · CSH `pass=1334 fail=0` (= 1,321 + 5 + 5 + 3) · both `--check` gates · `cs-syntax-check` · `size-check` PASS · `gate-diff` MISSING 0 · `bridge-contract --check` and `isolation-check` OK.
- Size: app C# code **+209 → 65,831** (budget +260), `src/**` +0, switches 65 → 67 (the count of `size-check`: one `flag…` key per class).
- ⚠ C# UNCOMPILED (Mac): `SMacQrScanner.cs`, `SFileOperations.cs` (Mac), the Mac legs of `ScanPage`, `DevPage`, `HomePage`, `SettingsPage` (`.xaml.cs`) and `WalletPassStore.cs`. The first three compiled here only against hand-written stubs. First real compile: card PC-COMPILE (Damir's PC), or the check `Mac Catalyst (compile only)` if it gets a runner.

## 1 · What is in
| Item | Files | Row |
|---|---|---|
| 1 share + status word | `SFileOperations.cs` (Mac), `DevPage`, `HomePage`, `SettingsPage`, `S16PassRules.cs`, `WalletPassStore.cs`, `SpixiFlags.cs` (`MacShareFlags`) | #2571 |
| 2 signing | `Spixi.csproj`, NEW `Entitlements.Dev.plist` | #2572 |
| 3 scan | NEW `SMacQrScanner.cs`, `ScanPage`, `SpixiFlags.cs` (`MacScanFlags`) | #2573 |
| pins | `scripts/pins-macshare` (6 rows, 24 breaks), `pins-macsign` (3, 11; `eval.mjs` by hand), `pins-macscan` (6, 22); csh +13 | |

## 2 · Other than the prompt or the research
- The scanner is a subview of the scan page, not a presented controller (#2573): the app lock and a ring are presented from the same root controller.
- Send log: the Mac leg stands before `#if WINDOWS`, not inside `#else`: two pins read the `#else` leg up to the first `#endif`.
- Home and Settings: the base statement of `ixian:share` stands on one line, because both files may not grow (R6 caps 7,323 and 2,286).
- The two `[FLAGS]` lines come at the first share and the first scan page, not at the start: the cards C4-1 and C2-1 read them.
- K-6 turns the password switch OFF again: with it ON the old build makes no backup, and K-11 needs one.
- Share address has no button on the Mac (the desktop presentation, N38 / W9): the two C# branches are a guard, and the card C4-2 proves only that. The research and the prompt named them as walkable sites.

## 3 · R4 — what stage 2 removes
`MacShareFlags` and `MacScanFlags` with their tests; in `shareAndWait` the handler line and its test; the old `Share.RequestAsync` calls have to stay (iPhone, Android); `macScanAsked` stays.

## 4 · The bindings, read (macios tag `dotnet-10.0.1xx-xcode26.5-10318`, maui tag `10.0.71`)
- `src/avfoundation.cs`: `RequestAccessForMediaType` 17933 · `GetDefaultDevice(AVMediaTypes)` 17621 · `AVCaptureSession` `CanAddInput` … `StopRunning` 14721–14748 · `AVCaptureMetadataOutput` 16215, `SetDelegate` 16230 · the delegate and its export 16251–16258 · `AVCaptureVideoPreviewLayer.FromSession` 15769 · `StringValue` 12446 · `QRCode` 12331.
- `src/AVFoundation/AVCaptureDeviceInput.cs` 41 (`FromDevice`) · `AVCaptureMetadataOutput.cs` 40–52 (inside `#if IOS`; Catalyst has that symbol, `src/Makefile` 182, 205) · `src/bgen/Enums.cs` 469–494 (`ToFlags` ignores unknown types).
- `src/uikit.cs`: `MovedToWindow` 21729 · `SafeAreaLayoutGuide` 22288 · `AccessibilityViewIsModal` 873 · `UIButton.FromType` 12161 · the items handler 308, 2260. `src/Security/Enums.cs` 8–128 (the 11 names).
- maui: `SecureStorage.ios.tvos.watchos.macos.cs` (`Error adding record: …`) · `ModalNavigationManager.iOS.cs` (`PresentModal`, `WindowViewController`) · `PageHandler.iOS.cs` (the platform view = the page's `ContentView`) · `msbuild/Xamarin.Shared/Xamarin.Shared.props` 71 in macios (`EnableCodeSigning` true by default).

## 5 · Review and breaks
- Four rounds, **CLEAN at round 4** (0 MAJOR in each; the table: `docs/review-brief-macfix2.md` § 3). Round 3 was the last one of the prompt and not CLEAN (a text of a walk card): the session stopped; Damir permitted round 4. The first full smoke then had 2 red rows of this batch (gate 19; codeqlfix 3a): fixed, read by two fresh readers, CLEAN.
- Breaks: `pins-macshare` 24/24 · `pins-macsign` 11/11 · `pins-macscan` 22/22, red for exactly their reason; `pins-macsign/eval.mjs` 15/15.

## 6 · Owed
- Damir: open the pull request with the compare link; merge when CI is green; PC-COMPILE; make the Mac profile (P-PROFILE); walk `docs/walk-macfix2.md` = the page "Spixi walk — macfix2" (https://claude.ai/artifact/WQcw363CyZBKgqoQ7ZCiSV) at the Mac.
- To know, not of this batch (LIKELY, read in MAUI, not run): the other native panels of the Mac (the share menu, Choose Action, the save panel) ARE presented from the root controller. If the app lock comes while one is open, UIKit can refuse the lock page. A question for the main chat.
- Not known: if the camera stops while Spixi is hidden (C2-6 looks at the light).
