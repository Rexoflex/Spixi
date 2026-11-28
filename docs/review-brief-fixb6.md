# Review brief — fixb6 (#2130–#2149)

File name: `docs/review-brief-fixb6.md`. Work order for the #46 adversarial loop (`docs/process.md`). Written BEFORE
round 1. The verdict goes into § 5 when the loop closes (#660). At most 4 rounds for the batch; an item not CLEAN at
round 3 leaves the batch (the prompt).

## 1 · What the batch is
| Item | What landed | Where (files) | Commit |
|---|---|---|---|
| — | the two switches `Fixb6Flags.QrAmountStrict`, `Fixb6Flags.KnownContactPhoto`; the agent contract | `Spixi/Utils/Fixb6Flags.cs`, `scripts/csh/Fixb6FlagsTests.cs`, `docs/contract-fixb6.md` | `17e2973` |
| 1 (the risky one) | a scanned payment QR amount is taken whole or not at all; else no amount + one sentence (`qrAmountUnread`) | `src/components/money.js` (`foreignAmount`), `src/components/wallet-send.js` (`_seedForeign`, the two seed sites, the note), `src/shells/home.html` (`_strictSeed` from the cap), `Spixi/Utils/QrAmountRule.cs` (new), `Spixi/Pages/Home/HomePage.xaml.cs` (3 lines in place: the two `quickScanResult` pushes, the `setCaps` word), `src/strings/draft/*.json` (13 drafts), `scripts/pins-fixb6/a-qr-amount.mjs`, `scripts/csh/QrAmountTests.cs`, `scripts/pins-qtools/e-props.mjs` (M1-mangle → property M5), four re-based pins (`pins-s11/a-cs`, `pins-s12/a-cs`, `pins-v1am/c-csharp`, `pins-macfixa/b-icon`), packet `docs/be-review-pack/P127-qr-amount.md` | `e8f2cb2` |
| 2 | the "Already in your contacts" card of `contact_new.html` shows the contact row's photo | `Spixi/Pages/Contacts/ContactNewPage.xaml.cs` (`answerCheckAddress`), `src/shells/contact_new.html`, `src/components/contacts-shell.js` (a comment), `docs/bridge-contract.json` (`checkAddress` mark `path`), `scripts/pins-fixb6/b-known-photo.mjs`, packet P128 | `e9708c6` |
| 3 | the dev seed runs one request at a time; the card says "Seeding…" / "Removing…" | `Spixi/Utils/SDevSeedGuard.cs` (new, `#if SPIXI_DEV_COEXIST`), `Spixi/Pages/Settings/SettingsPage.xaml.cs` (in place), `scripts/csh/DevSeedGuardTests.cs`, `scripts/pins-fixb6/c-seed-guard.mjs` | `c1c320d` |
| 4 | the 4 CodeQL alerts: 3 fixed in the scripts, 1 false (the reason in the doc) | `scripts/pins-qtools/e-props.mjs` (the anchor), `scripts/quality/a11y-scan.mjs`, `scripts/quality/bridge-contract.mjs`, `docs/codeql-baseline.md` § "The first CI run (pull request 32)" | `5f72f56` |
| 5 | fixb5 leftovers: the voicefix probe compiles (stub), the GATE 54 (a4) comment, a held Enter (W-n2), a pin row for the iPhone reveal guard (Z-n1); gate 18's `LEGACY_G3` entry already gone | `src/components/launch-shell.js` (2 lines in place), `scripts/voicefix/**`, `scripts/smoke-test.mjs` (the comment), `scripts/pins-fixb6/e-leftovers.mjs`, `scripts/pins-on1/ring-geometry.json` (`_hash`, `_inputs` re-stamped) | `bec9210` |
| — | the smoke registration of `pins-fixb6` | `scripts/smoke-test.mjs` (one line) | `e53374f` |

Not built, and why: the payment request of a peer (`chat.html` sheet + `SPayments.handlePayRequest`) and a mini app's
`sendPayment` (the parse is in Ixian-Core) take an outside amount too; see P127 § "Open" and the status doc question.

## 2 · How to run
- Tree: the lead's cloud twin `/home/claude/spixi` (branch `work/fixb6`), range `e3d69266..HEAD`. READ ONLY.
- Pipeline: FULL (the built files under `Spixi/Resources/Raw/html` and `src/demo/*.iife.js` are generated; read `src/`).
- Smoke before: `BASELINE OK 7657 / the 2 KNOWN` at `e3d69266` (2026-11-28); the full smoke of HEAD runs beside round 1:
  you RUN NOTHING (no `node`, no `dotnet`, no pins: read and grep only). CSH at HEAD: `pass=992 fail=0` (= 967 + 25).
  Each builder's breaks: the pin files' head comments; the builders' notes: `/home/claude/agents/<a…e>/` (REPORT.md where present).
- Known failures: the 2 KNOWN (#136 · B3).

## 3 · Auditor scopes (disjoint)
| Reader | Model | Scope | Focus |
|---|---|---|---|
| S | Claude Fable 5.2 | items 1 and 3, security only (the whole tree for reach) | can any outside text change the amount the pad shows, the native confirm shows or the value signed; can the switch OFF path or a missing cap leave a changed amount; the C# step before `Utils.safeScanPayload` and GATE 30's pair; the `0.` marker; R5 / dev fence of item 3; the gate doc triggers |
| A | Claude Opus | item 1 correctness + its pins | `foreignAmount` grammar (= the prompt's grammar), the seed sites, the note's life, the string path pad = confirm = sent, `a-qr-amount` rows and breaks, e-props M5, the four re-based pins (each still red for its own reason), the locale key and the 13 drafts, P127 |
| B | Claude Opus | items 2 and 3 correctness + their pins | item 2: same avatar source and cache as the row, no new cache, initials fallback, stale answers, the 5th argument's grammar, the `path` mark, P128; item 3: why two presses gave three runs, the gate's atomicity and release, the card texts, CSH and `c-seed-guard` breaks |
| C | Claude Opus | items 4 and 5, the switches file, the records of the contract | the CodeQL fixes change nothing a script checks; the false-finding reason; the voicefix stub; the GATE 54 comment; the two `!e.repeat`; the re-stamped ring fixture; `Fixb6Flags` and its CSH; R2 (no history in an added comment of app C# / `src/**`), R6, the R1 numbers (app C# +108 / +72 in a store build, `src/**` +24) |

## 4 · Non-negotiables and accepted dials
- Must hold: the PARAMOUNT isolation invariant (#220/#221) · WebView composes, C# signs, the native confirm re-reads ·
  no WebView path into a file op · no URL / address / name / text in logs · bundle BEFORE shells · each change its own
  switch, OFF = the base (#1312, #1478) · `sanitizeAmount` byte for byte · no claim words.
- Accepted (do not re-open): the prompt's grammar of item 1 (#1973 (3)); one sentence, no repair; item 3 adds no switch
  (dev-only code); the batch's model plan (#1972 (3)).
- Findings: MAJOR (a defect a user or Damir hits, a broken ★ rule, a pin that does not catch its break) · MINOR (fix or
  record with a reason) · NIT. Each with `file:line` and the failure scenario.

## 5 · Verdict
**CLEAN at round 3** (MAJOR per round 1 · 0 · 0; at most 4 rounds; no item left the batch). The code files are committed exactly as the round-3 readers read them (`845209c`); after round 3 only docs changed (the record, and P127's per-item count). The full smoke of the final tree: `BASELINE OK 7690 / the 2 KNOWN` (= 7657 + 33); CSH 995.

### Round 1 (readers S Fable 5.2 · A, B, C Opus; tree `e53374f`) — MAJOR 1
| Reader | MAJOR | MINOR | Fixed in `ebc1d81` / `e6ccfd9`, or recorded |
|---|---|---|---|
| S | 0 | 3 | M1 gate rows → written (section "Session Fix batch 6") · M2 the `Fixb6Flags.cs` comment → the scanned QR only · M3 P127's mini-app sentence → corrected, P61 named; NITs: N1 stale shell + `0.` → P127 Limits; N2 the push set → P127; N3 → P127 row; N4 recorded (not reachable with Task.Run) |
| A | 0 | 4 | m1 b3 second seed site → `'1:2'`, `'5:1'` rows · m2 the alert note written while hidden → written when its section shows (pin b8) · m3 the grammar stricter than § 3b (leading zeros refused) → a DECISIONS row · m4 `parsers.md` → updated; NITs: P127 `12.50`, `v1am` stale text, the cn / ja terms, es / pt neutral → fixed; the two `HomePage.xaml.cs` comments → NOT changed (`pins-macfixa/b-icon` holds the file by hash; recorded) ; the second import line → kept |
| B | 0 | 3 | I2-m1 the gate doc's `checkAddress` "no I/O" → the fixb6 row supersedes it for that branch (no edit of the old row: parallel sessions append) · I2-m2 b2 / b3 own breaks → done · I3-m1 a page loaded during a run → onLoad pushes the in-progress text, a refused press takes the result (a page that only LOADED gets the text, not the result: recorded); NITs I3-n2 the `SDevSeed.cs` comment → fixed, I3-n3 the stub's lock → fixed, I2-n1/n2, I3-n1 recorded |
| C | **1** | 3 | **M1 `VoiceFixProbe.csproj` NETSDK1022 (the stub listed AND globbed) → the explicit line removed; the head build fails NETSDK1022 and the fixed folder builds with 0 errors against a stub Concentus DLL (`-p:ConcentusDll`; the real package needs NuGet)** · m1 the dismissal text → a 223-character text · m2 = S M2 · m3 = S M1; NITs n1 / n2 / n3 → notes in `codeql-baseline.md`, n4 recorded |
Also found by the lead's smoke of `e53374f`: `pins-defaultsb/a-defaults` d8 holds `SettingsPage.xaml.cs` by hash → re-based (the 4 dev-only lines).

### Round 2 (readers S2 Fable 5.2 · R2 Opus, fresh; tree `e6ccfd9`) — MAJOR 0
| Reader | MAJOR | MINOR | Fixed in `09373a0` / `845209c`, or recorded |
|---|---|---|---|
| S2 | 0 | 2 | m1 `SDevSeedGuard` target and current not changed together (a press at the end of a run) → ONE lock over the state steps; the result is pushed under it · m2 P127 stale src count and the b8 clause → fixed; NITs n1 the gate doc counted dev push values unevenly → counted with the build named · n2 the item 3 row names the newest page → added · n3 the starter page gets no result when another page asked → by design, recorded here · n4, n5 recorded (base behaviour) |
| R2 | 0 | 2 | m1 no row held `pendingNote = ''` of `toStep1`, a stale break line → b8 `noTailDropsIt` + its break (red), the break list's live line (red b1 b2 b3 b4 b7 b8 c2) · m2 a page that LOADED during a run kept "Seeding…" → `watch()` (onLoad, in place) makes it the page that gets the result (CSH `a_page_load_watch_…`); NITs: the HomePage comment reason was wrong — `pins-macfixa/b-icon` hashes `stripCode` text, so a comment edit would not move it; the comments are not false, so they stay (recorded with the right reason) · the d8 text now names the re-based files · the two guard races → closed by the lock · item 2 `knownPhoto` set before a stale answer is rejected (a later re-render could draw initials; cosmetic) → recorded · the CSH test name → the test now calls `watch` itself |
Lead checks after the fixes: CSH 995 (= 994 − 1 replaced + 2) · the five guard breaks g1 g2 g4 g5 g6 red for their reason · the two wallet breaks and the c3 lock break red · pins of the touched modules green · size PASS (app C# +134, +72 in a store build; src +35).

### Round 3 (readers S3 Fable 5.2 · R3 Opus, fresh; tree `845209c`) — MAJOR 0, MINOR 0
The Fable 5.2 reader stopped once on the account's Fable usage limit and resumed after its reset (no fallback model).
| Reader | MAJOR | MINOR | NITs — recorded, no code change |
|---|---|---|---|
| S3 | 0 | 0 | N1 `watch()` returns the in-progress text under the lock but onLoad pushes it after the lock: a page that loads at the very end of a run can end on "Seeding…" with the gate free (developer builds only; fixed words; the next press works) — direction: `watch` pushes the text itself under the lock · N2 P127's item-1 src count → corrected to +30 (a doc fix) |
| R3 | 0 | 0 | the same ordering gap as S3 N1 (and the claim "the two guard races closed by the lock" is slightly too strong: that one stays) · `watch`'s `if (current != null)` is held by no pin (a page reference while free; harmless) · two test wordings (`DevSeedGuardTests` "under the same lock", the break list skips g3) · the full smoke after the last fix → run: 7690 · an unused `using System.Threading;` in `SDevSeedGuard.cs` |

### The code files as the round-3 readers read them (SHA-256, first 16 hex)
```
e85d8e1c574335d5… Spixi/Pages/Contacts/ContactNewPage.xaml.cs
3b9fca3099a3e643… Spixi/Pages/Home/HomePage.xaml.cs
bd2192a754d01c82… Spixi/Pages/Settings/SettingsPage.xaml.cs
a799706e7ae3051c… Spixi/Utils/Fixb6Flags.cs
4a1a716c747a6162… Spixi/Utils/QrAmountRule.cs
33397341dce16ecc… Spixi/Utils/SDevSeed.cs
280ce862798e189b… Spixi/Utils/SDevSeedGuard.cs
0c396e233276198d… scripts/csh/DevSeedGuardTests.cs
a86d6ed28703a705… scripts/csh/Fixb6FlagsTests.cs
ef711c33790bffd7… scripts/csh/QrAmountTests.cs
81b46dff318de9c7… scripts/csh/Stubs.cs
769f9c9584e3703b… scripts/csh/csh.csproj
64d261eb117d32fb… scripts/pins-defaultsb/a-defaults.mjs
5693f3542a26e7d5… scripts/pins-fixb6/a-qr-amount.mjs
d9874de65e58f33b… scripts/pins-fixb6/b-known-photo.mjs
e212f30885b3759d… scripts/pins-fixb6/c-seed-guard.mjs
09d864d87e3ea2ed… scripts/pins-fixb6/e-leftovers.mjs
b7cfbda7e4bb056a… scripts/pins-macfixa/b-icon.mjs
f7eca9413c5be376… scripts/pins-qtools/e-props.mjs
34dfd707dc196647… scripts/pins-s11/a-cs.mjs
d96a607f5c33f3c2… scripts/pins-s12/a-cs.mjs
1fcf1ff02b0e62be… scripts/pins-v1am/c-csharp.mjs
2bbcfd091f654210… scripts/quality/a11y-scan.mjs
f58f7dbbf50aa24b… scripts/quality/bridge-contract.mjs
92ad5dc4ac0dc7b6… scripts/smoke-test.mjs
e2c1d5aa9f5d63ea… scripts/voicefix/SmallFixFlagsStub.cs
4fe600ff8cc9966b… scripts/voicefix/VoiceFixProbe.csproj
cceb1b8eda83cc7f… src/components/contacts-shell.js
f6029d811f36ed5e… src/components/launch-shell.js
bdbf023dbd387fe0… src/components/money.js
80e47fbd7d74a595… src/components/wallet-send.js
80f60ae0e507ed33… src/shells/contact_new.html
ac4befb8cf051d42… src/shells/home.html
```
