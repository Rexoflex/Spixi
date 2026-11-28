# Agent contract — fixb6

File name: `docs/contract-fixb6.md`. The lead wrote it BEFORE any agent started (`docs/orchestration.md` § 4).
Prompt: project doc `claude/session-fixb6-prompt.md` (Ready by Damir 2026-11-28 12:36, "docsb3 + small-fix batch").
Number block: DECISIONS #2130–#2149 · lessons L343–L346 · packets P127–P128.

## 1 · Base
- Tree: `work/fixb6` @ `e3d69266` "Merge pull request #32 from Rexoflex/work/train2" · baseline read by the lead in the
  cloud twin before any agent started: `BASELINE OK 7657 / the 2 KNOWN` (observed 2026-11-28, 2 h 05 min) · CSH `pass=967 fail=0` · tools by
  `npm ci` on the committed lock (jsdom 29.1.1) · `../Ixian-Core` @ `097341a` · .NET SDK 10.0.115 · Node 22.23.5 ·
  `TZ=America/Los_Angeles`.
- Must hold for everyone: the PARAMOUNT isolation invariant · C# touches no risky parts (no signing from WebView data
  without the native confirm; nothing of keys / passwords over the bridge) · the frozen bridge (#1312, #1478: each
  change its OWN switch, old path = today's; no new verb, no new push; a changed payload shape is written in the packet
  and in `docs/bridge-contract.json` by `node scripts/quality/bridge-contract.mjs --write` only if `--check` names it) ·
  the security handover gate triggers (a new log line, a `spixi.*` key, an HTML sink, a fetch → tell the lead; the lead
  writes the gate rows) · the size rule (#1963 (8)): batch budget app C# +70 code lines, hand-written `src/**` +60; R2 a
  comment says what or why, never history, no batch / session name in a comment; R5 no probe outside
  `#if SPIXI_DEV_COEXIST`; R6 an app C# file over 1,500 lines must not grow (`HomePage.xaml.cs` 7323,
  `SettingsPage.xaml.cs` 2286: edit lines IN PLACE only) · claims: never "money", "no servers", "anonymous",
  "post-quantum forward secrecy" · edit `src/`, never `Spixi/Resources/Raw/html` by hand (the lead runs the generators) ·
  stay out of `SingleChatPage*.cs`, `SpixiContentPage.cs`, `scripts/quality/isolation-check.mjs`,
  `docs/security-handover-gate.md` (lead), `docs/process.md`, `docs/orchestration.md`, `docs/templates/**` ·
  no commit, no push, no full smoke, nothing in Ixian-Core · `ContactNewPage.xaml.cs`: the `SentSweepOnForget` line stays.

## 2 · Items and ownership (file scopes are disjoint; the lead merges the shared registration files)
| Item | Agent | Model (effort high) | Owns | Owes | Scratch / tree copy |
|---|---|---|---|---|---|
| 1 QR amount (`n-20261127-qr-amount-sanitize`, #1973 (3)) — THE risky item | builder-a | **Fable 5.2** | `src/components/money.js` (a NEW exported function; `sanitizeAmount` unchanged) · `src/components/wallet-send.js` · `src/components/amount-pad.js` and `src/components/wallet-receive.js` only if an outside entry runs there · the home shell's handling of the amount seed and of the `qrAmountStrict` cap (`src/shells/home.html` lines of the scan / request / cap handlers only) · the locale key of the one sentence (the source string where `extract-strings` reads it) · `Spixi/Utils/Utils.cs` (`isPlainAmount` / `safeScanPayload` region only) · `Spixi/Pages/Home/HomePage.xaml.cs` (IN PLACE only: the `setCaps` line 2942 and the two `quickScanResult` lines; no line added) · any other C# site where an outside amount is parsed before the send (name it to the lead first) · `scripts/csh/QrAmountTests.cs` · `scripts/pins-fixb6/a-qr-amount.mjs` · the `M1-mangle` row of `scripts/pins-qtools/e-props.mjs` · `docs/be-review-pack/P127-qr-amount.md` | the mechanism (every outside entry, file:line; where the amount is parsed last before the send) · the fix behind `Fixb6Flags.QrAmountStrict` / cap `qrAmountStrict` · pins with one deliberate break each · the property row · CSH if C# changed · P127 | `/home/claude/agents/a/` |
| 2 known contact photo (`n-20261016-known-contact-photo`) | builder-b | Opus | `src/components/contacts-shell.js` (the known-address card) · `src/bridge/contacts-page.js` · the add-contact shell's glue for the avatar source (name it) · `Spixi/Pages/Contacts/ContactNewPage.xaml.cs` (the `onKnownAddress` push region only) · `scripts/csh/KnownPhotoTests.cs` (if C# changed) · `scripts/pins-fixb6/b-known-photo.mjs` · `docs/be-review-pack/P128-known-contact-photo.md` only if the push shape changes | the mechanism (why the card has no photo today, file:line; Session 20I #1460) · the card uses the SAME avatar source and the SAME bounded cache as the contact-list row (no new cache, no base64 copy beyond the row's) · initials stay the fallback · behind `Fixb6Flags.KnownContactPhoto` · pins with a deliberate break each | `/home/claude/agents/b/` |
| 3 dev seed one at a time (`n-20261128-seed57-stored-rows-lost`, #1976 (4), #1977 (2)) | builder-c | Opus | `Spixi/Utils/SDevSeed.cs` (or a NEW `Spixi/Utils/SDevSeedGuard.cs`, wholly inside `#if SPIXI_DEV_COEXIST`) · `Spixi/Pages/Settings/SettingsPage.xaml.cs` (`handleDevSeedVerb` and the verb dispatch, IN PLACE only) · `src/components/settings-app.js` (the dev-seed card, IN PLACE only: the file is 1614 lines) · the settings shell's `setDevSeed` handler (name it) · `scripts/csh/DevSeedGuardTests.cs` · `scripts/pins-fixb6/c-seed-guard.mjs` | WHY two presses gave three runs (file:line) · one run at a time for light, heavy and remove together (a press during a run does nothing) · the card shows "Seeding…" (resp. "Removing…") and then the result sentence · dev-only (R5) · a CSH test that starts two runs and sees one, with a deliberate break · NO switch (dev-only code, not in a store build: recorded by the lead) | `/home/claude/agents/c/` |
| 4 the 4 CodeQL alerts (`n-20261128-codeql-four-alerts-quality-scripts`) | builder-d | Sonnet | `scripts/quality/a11y-scan.mjs` · `scripts/quality/bridge-contract.mjs` · the ONE line of `scripts/pins-qtools/e-props.mjs` that CodeQL names (returned to the lead as a hunk; builder-a owns the file) · a NEW section "The first CI run (pull request 32)" at the end of `docs/codeql-baseline.md` | for each alert: the fix (small and right) or the reason it is false (the text Damir pastes when he dismisses it) · no change to what the scripts check · every `pins-qtools` pin still green and still red for its own reason | `/home/claude/agents/d/` |
| 5 fixb5 code leftovers (`n-20261126-fixb5-owed-leftovers`, the code part) | builder-e | Sonnet | `scripts/voicefix/**` · `scripts/smoke-test.mjs` (the GATE 54 (a4) comment ONLY, returned as a hunk) · `src/components/launch-shell.js` (the two Enter handlers named by W-n2, IN PLACE) · the fixb5 pin file that holds the reveal rows (`scripts/pins-fixb5/d-protect-keyboard.mjs`) | VoiceFixProbe compiles again (`dotnet build scripts/voicefix/VoiceFixProbe.csproj`) · the stale comment fixed · W-n2 done (`&& !e.repeat`) with a pin row and a break, or parked with a reason · Z-n1 done (a pin row for the `!resizeModel` guard) with a break, or parked · gate 18's `LEGACY_G3`: say whether train 2 removed the entry | `/home/claude/agents/e/` |

Lead-only files: `Spixi/Utils/Fixb6Flags.cs` (written by the lead, § 3a) · `scripts/csh/csh.csproj` (agents add their own
`<Compile Include>` lines in their copy; the lead merges) · the registration line of `pins-fixb6` in
`scripts/smoke-test.mjs` · `docs/security-handover-gate.md` · `docs/be-review-pack/core-asks.md` (the item 3 line) ·
`docs/be-review-pack/README.md` · `DECISIONS.md`, lessons, the index, `docs/release-readiness.md`, the walk, handoff,
status log, `CLAUDE.md` · the generated files (`Spixi/Resources/Raw/html/**`, `src/strings/**` tables by
`build-locales`, `docs/bridge-contract.json`).

## 3 · Interfaces (exact)
### 3a · `Fixb6Flags` (`Spixi/Utils/Fixb6Flags.cs`, new, the lead's; the pattern of `QuoteBox2Flags`)
- `QrAmountStrictKey = "flagQrAmountStrict"` · `public static bool QrAmountStrict` (bit 1).
- `KnownContactPhotoKey = "flagKnownContactPhoto"` · `public static bool KnownContactPhoto` (bit 2).
- Absent = ON; a stored 0 acts only in dev mode (`S16PassRules.effectiveFlag(dev, v)`); read lazily, once per process;
  a throwing store = both ON; the first read logs ONE line `[FLAGS] fixb6 qramount=<0|1> knownphoto=<0|1>`.
- `internal static int read()`, `public static string flagsLine(int b)` (CSH calls them).
- A builder that needs the switch in JS uses a cap on the page's existing `setCaps` push (home: append
  `+ (Fixb6Flags.QrAmountStrict ? ",qrAmountStrict" : "")` IN PLACE on line 2942; the cap absent = the old path). For
  `ContactNewPage` builder-b names the existing push that can carry it, or reads the switch in C# only.

### 3b · Item 1 — the amount grammar (one rule, JS and C# the same)
An amount from OUTSIDE the keypad is accepted only when the WHOLE text matches the app's amount grammar: ASCII digits,
at most one `.` (the separator the app writes in the canonical payload form; no `,`), at least one digit, at most the
app's maximum decimals (8, `money.js`), at most the app's maximum integer digits (read it from the pad / C#; name the
number and its source), not negative, not empty, no exponent, no unit, no space anywhere. Else the send page opens with
NO amount and ONE plain sentence (a locale key; no claim words). Never repair a foreign amount (no truncation of the
decimals, no stripping). The keystroke filter `sanitizeAmount` stays byte for byte. The pad, the native confirm and the
value sent read the same string: a pin proves the path. Switch OFF = today's behaviour exactly.
If C# drops a refused tail before the shell sees it (today `safeScanPayload` forwards the address alone), the shell
cannot say the sentence: the builder chooses the smallest bounded way (e.g. a fixed marker such as `addr:send:` with an
EMPTY amount when the tail was refused) behind the same switch, writes the grammar change in P127, and keeps GATE 30
(it slices `safeScanPayload` + `isPlainAmount` and EXECUTES them in isolation: no call to anything outside that pair,
no flag read inside them — gate in the caller) and GATE 55 green.

### 3c · Item 3 — one run at a time
`SDevSeed` (dev-only) gets ONE gate for seed light, seed heavy and remove: a second request while a run is in progress
returns at once and starts nothing (no second `Task.Run` body); the gate frees in a `finally` of the run (never on a
timer, L157); the card shows "Seeding…" / "Removing…" at the start of an accepted run and the result sentence at its
end (fixed English, `i18n-lint-ok:dev`, the existing `setDevSeed` push). A refused press leaves the in-progress text.

## 4 · What each agent returns
- The list of files it CHANGED (the lead copies back only these) and, per file, the code lines added (R1).
- Per pin: the command (`node scripts/run-pins.mjs pins-fixb6/<mod>` from the agent's tree), the green line, the break
  it made (one-token mutation in a full copy, #802), the red line with the failing key. CSH: `node scripts/run-csh.mjs`
  → `CSH pass=<n> fail=0` in its copy, and the red count with the break.
- The mechanism with file:line (items 1, 2, 3).
- What it could not prove (⚠ C# UNCOMPILED — the cloud has no MAUI workloads; unrun; not rendered).
- Anything it saw outside its scope: a note, not a fix.
- Pins: a source-text pin states its limits in its first comment (#1735); behaviour over source text where jsdom can
  run it (#771/#798); no history comments in a pin either (the house shape of `scripts/pins-quotebox2/a-sweep.mjs`).

## 5 · Integration order and checks (the lead)
1. Copy back per agent, changed files only → the generators (`extract-strings` → `build-locales` → `build-strings-iife` →
   `build-demo-bundle` → `build-shells`; bundle BEFORE shells) → both `--check` gates → `cs-syntax-check` → the quality
   step (isolation check, `bridge-contract --check`, the gate diff) → `size-check`.
2. Pin registration in `scripts/smoke-test.mjs` (one line after `pins-quotebox2`); grep the smoke for the tokens of every
   edited line (L84).
3. The full smoke (one at a time, nothing beside it, L153) + CSH → the #46 loop until CLEAN (at most 4 rounds; an item not
   CLEAN at round 3 leaves the batch) → the export docs → commit per item, ONE push of `work/fixb6`, read each commit
   back, the compare link (#1546).

## 6 · Stage 2 (R4, #1963 (8))
| Switch | Old path | Plumbing | Pins |
|---|---|---|---|
| `QrAmountStrict` | the raw seed path of `setSendAddress` / `setSendRecipient` (and the other entries builder-a names); C# `safeScanPayload` dropping the tail | the key, the property, the `[FLAGS] fixb6` word, the cap `qrAmountStrict` | `pins-fixb6/a-qr-amount` OFF rows |
| `KnownContactPhoto` | the card's initials-only path | the key, the property, the word, the read site | `pins-fixb6/b-known-photo` OFF rows |
Item 3 adds no switch (dev-only). Items 4, 5: scripts, no switch.

## 7 · Escalation log
| Item | Attempt | Model | Result | Next |
|---|---|---|---|---|
