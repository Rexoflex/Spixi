# Handoff — revfix7, 2026-12-26

## 0 · State
- `work/revfix7` on `work/revfix2` @ `961ab2d4`. DECISIONS #3031–#3033 (#3034–#3040 stay empty) · L455 · packet P167. No switch, no verb, no text. `revfix3` runs beside it from the same base with other source files.
- **C# UNCOMPILED: `Spixi/Platforms/Android/WebViewRenderer.cs`, `Spixi/Platforms/iOS/iOSWebViewHandler.cs`.** The two changed classes were compiled and EXECUTED over stand-ins (`scripts/pins-revfix7/bridge-run.mjs`). The CI has no Android job: the card A-BUILD is the first Android compile.
- Numbers: smoke 8434 of 8435 rows (8430 + 5) green in one run; the red one is the timing row #1147 (5) of `pins-s4/chat`, green alone two times · CSH `pass=1349 fail=0` · app C# code lines 66,037 (+32) · switches 67 · `size-check` PASS · `gate-diff` MISSING 0. Review: five rounds, no open finding, `docs/review-brief-revfix7.md` § 3.

## 1 · What is in
| Part | Files | Row |
|---|---|---|
| The mini app bridge listens to the main page only | `MiniAppBridgeRules.cs`; `WebViewRenderer.cs`, `iOSWebViewHandler.cs` | #3032 |
| Tests, pins | `scripts/csh/MiniAppBridgeTests.cs`, `scripts/pins-revfix7/` | |

## 2 · For whoever comes next
- **Android:** new code for every navigation goes into the address form of `ShouldOverrideUrlLoading`, as before.
- An edit inside `SpixiWebViewClient` moves one body hash of `pins-coldstart1/a-lines` (3): look at the diff, then re-base.
- `bridge-run.mjs` compares with the code at `961ab2d4`; a clone without that commit: `--no-base`.
- A new platform or a new WebView handler for mini apps asks `MiniAppBridgeRules.refuse` before it raises `Navigating`.

## 3 · Owed
The walk `docs/walk-revfix7.md` (A-BUILD first; it is the first Android compile) · the Apple card · the Windows and Apple compiles by the CI of a draft pull request.
