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
- **Round 1, security (Claude Fable 5.2, on `0ea37885`):** NOT RUN — the reader stopped at its start (19:40) on the account's Fable
  limit (it resets at 23:00). No fallback model (#1606). It runs at 23:05 on the final tree (below).
- **Round 1, records and pins (Claude Opus, on `22ee6cbc`):** CLEAN — MAJOR 0 · MINOR 8 · NIT 9. Fixed in `cac6ac4c` (the list:
  its commit message): the n1 break as an identical call; the a-nogrant LIMITS; the smoke registration comment; a status-log
  time; WK-IMGURL; the walk's A-4 count, A-1 texts, A-END restore line; the NITs.
- **Round 2, the round-1 fixes (Claude Opus, on `cac6ac4c`, no execution):** CLEAN — MAJOR 0 · MINOR 1 · NIT 6. MINOR-A: the new n1
  break sat inside `createMediaView`, so the whole-tree count was not proven. Fixed in `61bbccb7`: the census-blind call goes into
  `ConnectHandler` (isolation check green on it, n1 red — observed on the real file); the NITs (LIMITS, #2126, A-1, A-4 buffer,
  A-END guard).
- **Full smoke:** on `22ee6cbc` `BASELINE OK — 7739 pass / the 2 KNOWN`; on `cac6ac4c` the run was killed by the memory group
  (OOM at 6.1 GB, not a test fault); on `61bbccb7` with `node --max-old-space-size=4608` `BASELINE OK — 7739 pass / the 2 KNOWN`.
- **Round 3 (the last permitted):** the Fable 5.2 security reader (criteria (a), (b'), (c'), (d), the two entries, the merge
  resolutions) + one fresh Claude Opus reader of the round-2 fixes, both on the final tree `6685fe2e`. A MAJOR in this round = STOP:
  no push, no round 4, the question to Damir through the status doc and Mission Control (#46, #1606).
- **Round 3, the round-2 fixes (Claude Opus, on `6685fe2e`):** CLEAN — MAJOR 0 · MINOR 1 · NIT 3. Doc corrections after the last round
  (permitted): MINOR-1 the walk's A-6 runs before A-4 (A-4 empties the log buffer); NIT-1 L342 names the place of the break; NIT-3
  this stop line. Recorded, not changed (a code file after the last round): NIT-2 — the n1 break text uses `scheme`, which is not in
  scope in `ConnectHandler`; it would not compile, which a source pin does not need (a compilable form would be census-blind too).

- **Round 3, security (Claude Fable 5.2, on `6685fe2e`):** CLEAN — MAJOR 0 · MINOR 3 · NIT 4. (a), (b'), (c'), (d) HOLD, read against the
  code and MAUI 10.0.71 (`ElementHandler.cs` too). MINOR 1 (gate-diff FAIL: no row names the two changed checks) → doc rows added in the
  gate doc's § Session imgurl, imgurlfix (gate-diff OK). MINOR 2, MINOR 3 (pin gaps: the body of `withMediaRule`; the `ConnectHandler`
  delegates as unconditional), NIT 2 (`_mediaScheme` at disconnect), NIT 3 (gate-diff and `SetUrlSchemeHandler`) → recorded, #2127 (no
  code change after the last round). NIT 1 (the longer window) → half a sentence in the census row; NIT 4 (#2122 wording) → fixed.

## 5 · Verdict
**CLEAN at round 3** (MAJOR per round: r1 0 (records; the security reader did not run) · r2 0 · r3 0). The code files of the push are
byte-identical to what the round-3 readers read (`6685fe2e`): `git diff 6685fe2e HEAD` touches only docs (the gate doc's non-census
section and one census verdict cell, the walk sheet, the records). Recorded, not fixed: #2127.
