# Review brief — imgurlfix (2026-11-28)

Session `imgurlfix` (DECISIONS #2122–#2126 of the block #2122–#2129, L341–L342; prompt `claude/session-imgurlfix-prompt.md`, re-run
`claude/session-imgurlfix-rerun.md`). Branch `work/imgurl`; base `redesign/frontend` @ `e3d69266`.

## 1 · What changed
1. `031cb1a6` — ONE `--no-ff` merge of `redesign/frontend` @ `e3d69266` (train 1 + train 2) into `work/imgurl` @ `86eb39d6`,
   resolved by § 2 of `docs/handoff-2026-11-28-train2.md`. Conflicts: `Spixi/Utils/SpixiFlags.cs`, the pins
   `pins-fixb1/g-sparekeep`, `pins-histcs/a-path`, `pins-photo1a/a-open`, `scripts/smoke-test.mjs`, the record files; one more
   re-base: `pins-imgurl/b-page` `revertPage` (quotebox2's two in-place callees).
2. `0ea37885` — the allow-list: one census row in `docs/security-handover-gate.md` (`SetUrlSchemeHandler` · iOSWebViewHandler.cs ·
   `scheme, SPIXI.MediaGrants.Scheme`), one `PLATFORM_VIEWS` entry in `scripts/quality/isolation-check.mjs`
   (`iOSWebViewHandler.createMediaView` · `MauiWKWebView` · n 1), two breaks in `scripts/pins-qtools/c-isolation.mjs`, the new pin
   `scripts/pins-imgurlfix/a-nogrant.mjs` and its smoke registration.
3. The records (a later commit): DECISIONS #2122–#2126, L341–L342, the index, the status log, CLAUDE.md, the handoff, P113's line,
   the walk sheet `docs/walk-imgurlfix.md`, this brief.
No app file changes in this session (`git diff 031cb1a6 HEAD -- Spixi/` is empty).

## 2 · The criteria (the entry is right only if ALL hold; ruling #2161 (a), re-run § 2)
- **(a)** the scheme handler serves ONLY the revocable grants of `SPIXI.MediaGrants`, per owner; else 404 with no body.
- **(b')** the view gets no bridge beyond MAUI's own shell view: the same delegates as the view it replaces, no script message
  handler, MAUI's own configuration + exactly ONE scheme handler. Compare `createMediaView` with the path the handler takes when
  `MediaOrigin` is OFF, line by line. MAUI 10.0.71 (the version in `Spixi/Spixi.csproj`) source, fetched from the tag:
  `/tmp/maui/WebViewHandler.iOS.cs`, `/tmp/maui/MauiWKWebView.cs`, `/tmp/maui/MauiWebViewNavigationDelegate.cs`
  (https://raw.githubusercontent.com/dotnet/maui/10.0.71/src/Core/src/…).
- **(c')** the view loads nothing remote beyond MAUI's own shell view: the same top-level navigation cancel, the same anchored
  content rule list + exactly ONE added exception, for a scheme that has no network (`^spixi-media://m/[0-9a-f]+$`). The last rung
  with no rule list (`iOSWebViewHandler.cs:845`): is it the same for the view with the switch OFF? Can the media view end with FEWER
  rules than MAUI's own view?
- **(d)** a page that made no grant gets nothing: a request to `spixi-media://` from a shell that is not the grant's owner (home,
  wallet, settings) is a 404 with no body, and a mini-app view never gets the scheme handler (`createIsolatedMiniAppView`).

## 3 · Rounds
At most 3 (the prompt). Round 1: one fresh read-only Claude Fable 5.2 reader, security only (the two entries, the site they admit,
the criteria against the code, the merge resolutions of `SpixiFlags.cs`, the gate doc and the isolation check); one fresh
read-only Claude Opus reader (the records and the re-based pins). CLEAN = 0 MAJOR, every MINOR fixed or recorded.

## 4 · Findings and fixes
(filled per round)

## 5 · Verdict
(filled at the end)
