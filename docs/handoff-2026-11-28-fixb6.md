# Handoff 2026-11-28 fixb6 — Fix batch 6: the scanned QR amount, the known-contact photo, the dev seed gate, four CodeQL alerts, fixb5 leftovers

Read this FIRST, then DECISIONS #2130–#2141. Number block of this session: #2130–#2149 (used: #2130–#2141; #2142–#2149
stay empty) · lessons L343–L346 (all used) · packets P127–P128 (both used). The main chat gives the next block; it writes
the next prompt.

## 0 · State
- Branch: `work/fixb6` @ "fixb6: the record" · base: `redesign/frontend` @ `e3d69266` "Merge pull request #32 from
  Rexoflex/work/train2" · push: made AFTER this commit, each commit read back through the GitHub API (#1546 (3)) · pull
  request: Damir opens it with the compare link
  `https://github.com/Rexoflex/Spixi/compare/redesign/frontend...work/fixb6?expand=1` (the title and the description to
  paste are in `claude/session-fixb6-status.md` and in Mission Control; the session does not open it, #1546) · merge =
  Damir (a merge commit, #1505). By #2160 this batch rides train 3 (with `memtour`, `docsb3`, …).
- CI (`redesign-ci`): not run yet at the time of this commit — it runs on the pull request that Damir opens.
- Smoke: `BASELINE OK — 7690 / the 2 KNOWN (#136 · B3)` · environment: cloud twin, Ixian-Core @ `097341a`, `npm ci`
  (jsdom 29.1.1), .NET SDK 10.0.115, Node 22.23.5, `TZ=America/Los_Angeles` · delta +33 = `pins-fixb6/<a-qr-amount 16 ·
  b-known-photo 8 · c-seed-guard 4 · e-leftovers 2>` + `pins-qtools/e-props` +3 (M5 + 4 breaks − the 2 rows of the held
  M1-mangle) · the base read 7657 here · CSH `pass=995 fail=0` (= 967 + 28: `Fixb6FlagsTests` 8 · `QrAmountTests` 9 ·
  `DevSeedGuardTests` 11).
- Checks: `build-shells --check` ✓ · `build-locales --check` ✓ · `cs-syntax-check` (299 files) ✓ · `i18n-lint` ✓ ·
  `isolation-check` OK · `bridge-contract --check` OK (197 verbs; `checkAddress` gets the mark `path`) · `gate-diff`
  OK (7 items, 7 rows) · `size-check` PASS (R2 0, R5 0, R6 0).
- Review: CLEAN at r3 (MAJOR 1 · 0 · 0; the round-3 Fable 5.2 reader waited for the account's Fable usage limit to reset, no fallback) · brief `docs/review-brief-fixb6.md` (verdict § 5) · models: lead Claude Opus; builders Claude
  Fable 5.2 (item 1), Claude Opus (items 2, 3), Claude Sonnet (items 4, 5; the round-1 fixer); readers fresh and
  read-only: Claude Fable 5.2 (security, every round) and Claude Opus (the others).
- ⚠ C# UNCOMPILED (no MAUI workloads in the cloud): `Spixi/Pages/Home/HomePage.xaml.cs` (three lines in place),
  `Spixi/Pages/Contacts/ContactNewPage.xaml.cs`, `Spixi/Pages/Settings/SettingsPage.xaml.cs` (dev lines in place); the
  new `Fixb6Flags.cs`, `QrAmountRule.cs`, `SDevSeedGuard.cs` compile and run in CSH. `SDevSeed.cs`: a comment only.
- Definition of done: `docs/release-readiness.md` row WK-FIXB6 added (OPEN — built, walk owed).
- Still owed: the walk (Windows + Android; Apple rows listed for later) · the first compile (CI's Windows job) · the
  question of § 4 · the dismissal of CodeQL alert 4 in GitHub (the text is in `docs/codeql-baseline.md`).

## 1 · What this session did
| Item | Result | Evidence | DoD row |
|---|---|---|---|
| 1 QR amount (`n-20261127-qr-amount-sanitize`) | built behind `QrAmountStrict` / cap `qrAmountStrict` | #2130, #2131; `pins-fixb6/a-qr-amount`; CSH `QrAmountTests`; property `QTOOLS M5`; P127 | WK-FIXB6 |
| 2 known-contact photo (`n-20261016-known-contact-photo`) | built behind `KnownContactPhoto` | #2133; `pins-fixb6/b-known-photo`; P128 | WK-FIXB6 |
| 3 dev seed one at a time (`n-20261128-seed57-stored-rows-lost`) | built (developer builds only, no switch); the third run's path not proven, the gate covers every path | #2134; CSH `DevSeedGuardTests`; `pins-fixb6/c-seed-guard`; CORE-19 | WK-FIXB6 |
| 4 CodeQL alerts (`n-20261128-codeql-four-alerts-quality-scripts`) | 3 fixed, 1 false (the text to paste) | #2135; `docs/codeql-baseline.md` § "The first CI run (pull request 32)"; `pins-qtools` 230 rows equal | — |
| 5 fixb5 leftovers (`n-20261126-fixb5-owed-leftovers`, code) | the voicefix probe builds (0 errors with a stub Concentus), GATE 54 comment, W-n2 done, Z-n1 done, `LEGACY_G3` checked (gone) | #2136; `pins-fixb6/e-leftovers` | — |
| switches, size | `Fixb6Flags.cs` (two own switches); R1 app C# +134 (+72 in a store build; over +70: 62 are the dev-only gate), src +35 | #2137, #2138 | — |

## 2 · Walk
Sheet: `docs/walk-fixb6.md` = the Artifact "Spixi walk — fixb6" (https://claude.ai/artifact/3VNuAsPAjFnPJTyNqb7UJY;
17 cards: set-up F-0 … F-4, Windows W-BUILD, W-1 … W-5, Android A-0, A-BUILD, A-1 … A-4; the QR codes are drawn on the
page from the address Damir pastes once; Apple rows listed for later). Result: owed.

## 3 · Proposed next steps (the main chat decides)
Outcome: Damir scans a payment QR and sees exactly its amount or none with the sentence; the dev seed fills Seed 57 with
1000 rows on one press.
1. Damir opens the pull request; the main chat reads `redesign-ci` (the first compile of the three C# files).
2. The walk (train 3 by #2160); the question of § 4.

## 4 · Open questions and dials
| For | Question (with its options) | Blocks |
|---|---|---|
| Damir | Q-1 (#2132) The two other outside amounts: a peer's payment request and a mini app's `sendPayment`. (a) recommended — record only: for the peer request the native confirm and the payment use one `IxiNumber`, so the confirm shows what is paid; the mini app is legacy (P61 (3)) and its parse is in Ixian-Core (a BE ask) · (b) the strict rule also for the peer request in a follow-up batch after `imgurl` merges (it needs a cap on the chat page, `SingleChatPage.xaml.cs`, and one line in `SPayments.handlePayRequest`) · (c) both (b) and a BE ask for the mini-app confirm | nothing of this batch |
| Damir | 🟡 #2131 the two grammar choices (leading zeros refused; 15 integer digits) — overrule if wanted | nothing |

## 5 · Recorded, not changed
- The two `HomePage.xaml.cs` comments above the scan pushes (`:2452-2454`, `:2482-2486`) do not name the strict step;
  they are not false (they describe `safeScanPayload`), and the file is at its R6 cap (#46 r1 A NIT, r2 R2 NIT).
- `contact_new.html`: `knownPhoto` is set before a stale answer is rejected, so a stale answer that arrives AFTER the
  current one could make a later re-render draw initials (cosmetic; #46 r2 R2 NIT).
- A Settings page that loads at the very end of a seed run can end on "Seeding…" with the gate free: `watch` answers under the lock, onLoad pushes after it (developer builds only; direction: `watch` pushes the text itself; #46 r3 S3 N1, R3).
- The starter page of a seed run gets no result when another page asked during the run (by design: the result goes to
  the newest page; #46 r2 S2 n3).
- A new exe with an old built shell (an incremental build, #320) seeds `0.` into the keypad (visible; P127 Limits).
- `run-ci-checks.mjs` passes the fixed name `<tmpdir>/a11y-report.json` when `RUNNER_TEMP` is unset (a local run only).
- The restore and retry password fields of `launch-shell.js` take a held Enter (outside W-n2; a first press is deliberate).
