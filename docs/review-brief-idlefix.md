# Review brief — idlefix (#2351–#2356; block #2351–#2360)

File name: `docs/review-brief-idlefix.md`. Work order for the #46 adversarial loop (`docs/process.md`). Written BEFORE
round 1. The VERDICT is written back into § 5 when the loop closes (#660).

## 1 · What the batch is
| Item | What landed | Where (files) | DECISIONS |
|---|---|---|---|
| 1 · the boot spinner (the batch's ONE risky thing: the first paint of the chat page) | the spinner of the chat page turns 8 times (6.4 s) and stops; `onChatScreenReady` with a peer and the first render not done puts a fresh copy of the spinner node in place, so a slow open after attach shows a moving ring again; no switch (#2338 (3)) | `src/shells/chat.html` (the rule `:333-338`, the helper `restartBootSpinner` `:6338-6342` beside `armFirstPaintFallback`, one call line `:7583` in `onChatScreenReady` after the unchanged base line) + the built shell | #2351 |
| 2 · no forced log flush per unobserved task exception | behind its own switch `UnobservedFlags.RateLimit` (`flagUnobservedRateLimit`, default ON, a stored 0 acts in dev mode only): the first exception of a 10 s window is logged in full as before, each further one is only counted, the next call after the window writes ONE count line; never `Logging.flush()`; OFF = today's two calls; a Developer row | `Spixi/Utils/UnobservedLogRules.cs` (new), `Spixi/App.xaml.cs` (the handler body only), `Spixi/Utils/SpixiFlags.cs` (a new last class + one call in `init()`), `Spixi/Utils/SwitchRowRules.cs` (one row), `src/shells/dev.html` (one row; the second argument of `setFlagsDevSafety` is checked against `SWITCH_ROWS.length` in place of a fixed six — it also governs the six rows of `mediagate2`) + the built shell | #2352 |
| proofs | pins `scripts/pins-idlefix/**`, csh tests, re-based pins | `scripts/**` | #2353 |

Not built, and why: the parked Account page that can animate while hidden (#2338 (4): measure only; `settings.html` is out of
scope) · `SetObserved()` (not needed for the behaviour) · any change of the spare page, its stage or its switches (the
research rejects `IsVisible` and `CHAT_SPARE_ENABLED`).

## 2 · How to run
- Tree: the cloud twin of `work/idlefix` (each reader gets its own read-only worktree and the range `5b12266b..HEAD`).
- Pipeline: `build-shells` only (shell-only change + C#) · smoke before: `smoke test CLEAN — 8181 pass` on the base ·
  Ixian-Core @ `097341a` present (sibling) · .NET SDK 10.0.115 · jsdom 29.1.1.
- Known failures: none — 0 failures.

## 3 · Reader scopes (disjoint; fresh, read-only, high effort; #1606)
| Reader | Model | Scope (files) | Focus |
|---|---|---|---|
| S · security-only | Claude Fable 5.2 | the whole diff | the security handover gate (`docs/security-handover-gate.md`): verbs, keys, sinks, fetches, WebView settings, log lines (the count line, the [FLAGS] line); "C# touches no risky parts"; the isolation invariant; what the BE engineer loses with the switch ON (P139) |
| F · the boot and first-paint path | Claude Fable 5.2 | `src/shells/chat.html` (the spinner rule, the helper, `onChatScreenReady`, `armFirstPaintFallback`, `renderLogNow`, `firstRenderDone`, every path that can show or remove `.chat-boot`) + the built shell | can any chat open now show an empty box, a still ring when it should move, a stuck ring, a throw, or a different first paint? does any blank document still animate for ever? reduced motion; the desktop reparent (a second `onChatScreenReady`); a reload |
| C · the C# rule and the switch | Claude Opus | `UnobservedLogRules.cs`, the handler, `UnobservedFlags`, `init()`, `SwitchRowRules.cs`, `dev.html` row, csh tests | correctness on any thread, the window and clock, the count line, OFF = word for word, never throws, R6, the switch pattern (#1312 / #1478), the Developer row |
| P · pins and records | Claude Opus | `scripts/pins-idlefix/**`, the breaks, every re-based pin, the smoke registration line, `docs/**` of the batch | does each pin fail when the behaviour breaks (each break red for exactly its reason); do the re-bases keep each rule as strict; is a source-text pin's limit stated in its head (#1735); are the records true to the tree |

## 4 · Non-negotiables and accepted dials
- Must hold: the PARAMOUNT isolation invariant (#220 / #221) · C# touches no risky parts · no URL / address / name / text in
  logs (the count line: fixed words and a number) · bundle BEFORE shells · R2 / R5 / R6 · the old path is the fallback of the
  switch (#1312 / #1478) · the `@media (prefers-reduced-motion: reduce)` rule stays and wins · the ring's look, size and place
  do not change · no timer and no `requestAnimationFrame` restarts the spinner · nothing restarts it in a document with no peer ·
  `CurrentDomainOnUnhandledException` keeps its flush · `App.xaml.cs` does not grow.
- Accepted (do not re-open; rulings quoted in the prompt): "8 turns + restart" (#2338 (1)) · "No write + rate limit" (#2338 (2)) ·
  no switch for the spinner (#2338 (3)) · hidden pages: measure only (#2338 (4)) · a spare that warms right after a chat closes
  spins 6.4 s each time (prompt, item 1 step 4) · jsdom runs no CSS animation: the frame cost is proven only by the walk card
  A-IDLE · a count with no later exception is not written (no timer, by design) · the comments that still say "six" rows in
  files of earlier batches (`SwitchRowRules.cs` head, `DevPage.xaml.cs:280`, `:427`, `csh.csproj`): left unchanged so that
  the shared lines of merge train 5 stay as small as possible (the addendum § 3); a later docs batch can word them without a
  count — also the `positionsArg` doc comment of `SwitchRowRules.cs` (`"a,b,c,d,e,f"`), the `pins-mediagate2` registration
  comment of `scripts/smoke-test.mjs` ("the six Developer rows") and the texts of P137 ("six digits", "all six") (review
  round 1) · the restart is unconditional: a ring that still turns jumps back to angle 0 once (invisible on a staged open;
  #2351) · the three commits before `c13aad56` are red on the size row of the built `chat.html` (no history rewrite; #2354).

## 5 · Verdict
**CLEAN at round 2** (0 MAJOR in both rounds: round 1 four readers, round 2 two fresh readers). The full smoke ran on each tree before its round: `939d6103` and `d13a3202`, both `smoke test CLEAN — 8196 pass`. Readers by #1606, each fresh and read-only at high effort in its own worktree of the tree it read.

| Round | Tree (smoke before it) | Reader · model | Result |
|---|---|---|---|
| 1 | `939d6103` (`smoke test CLEAN — 8196 pass`) | S security-only · Claude Fable 5.2 | CLEAN — 0 MAJOR · 3 MINOR · 3 NIT |
| 1 | same | F the boot and first-paint path of `chat.html` · Claude Fable 5.2 (with a real Chrome 158 run through CDP: the blank page has no animation after 7.2 s, a restart at attach starts at `currentTime` 0, reduced motion = a still ring) | CLEAN — 0 MAJOR · 2 MINOR · 5 NIT |
| 1 | same | C the C# rule and the switch · Claude Opus | CLEAN — 0 MAJOR · 1 MINOR · 2 NIT |
| 1 | same | P the pins, the re-bases and the records · Claude Opus | CLEAN — 0 MAJOR · 5 MINOR · 6 NIT |
| 2 | `d13a3202` (`smoke test CLEAN — 8196 pass`) | S security-only (fresh) · Claude Fable 5.2 | CLEAN — 0 MAJOR · 1 MINOR · 3 NIT |
| 2 | same | X the fixes of round 1 (fresh) · Claude Opus | CLEAN — 0 MAJOR · 2 MINOR · 2 NIT |

**Round 1 — fixed** (`ae8e4d4c`, `185228be`, `d13a3202`):
- F MINOR-1 = P MINOR-1: a timer that restarts the spinner in a blank page passed `a-spin` → row sa keeps the boot node, watches `#messages` for 7 s and counts the call sites of `restartBootSpinner(`; breaks a6, a6b, a7.
- F MINOR-2 = P NIT-1: row sd proved the reduced-motion rule present, not winning → the same selector, after the spinner rule, no `!important`; breaks d2, d3.
- F NIT-1: another rule could set an animation on the spinner → refused in sa; break a8. F NIT-2: the `!firstRenderDone` guard has no possible break → stated in the pin's head.
- C MINOR-1 = S NIT-1: `Environment.TickCount64` counts awake time only on Android, iOS and Mac → the count line names no time span (`… more in the same window, not logged in full`), the comment and P139 say it.
- C NIT-2: the row label said "no disk write" → "no log flush per exception".
- S MINOR-1: P139 and the gate under-stated the loss → ANY later exception of a window, of any kind. S MINOR-2 = P MINOR-3: "four" changed C# files → three. S MINOR-3: the stored 0 survives leaving Developer mode → recorded in P139 and the gate row (the gap of P137). S NIT-2: the forced-write wording, with the log thread's ~2 s bound. S NIT-3: the gate heading's numbers.
- P MINOR-2: B-LOG-1 read the logcat time (up to ~2.4 s late) with the current culture → Spixi's own stamp, the invariant culture.
- P MINOR-4: #2352 is 🟡 (BE reviews at handover). P MINOR-5 = F NIT-4: the numbers (+16, +28, 20 lines, the 625 characters were code and comments).
- P NIT-4: the walk's "never a ring that stands still" → a ring that stops after ~6 s of a very slow open is expected. P NIT-5: A-IDLE's copy line checks its source first (the script's folder `…\Spixi\Claude outputs\_transfer` was checked on Damir's PC). P NIT-3: the brief names the shell's second-argument check. P NIT-6: the handoff's doubled word.

**Round 1 — recorded, not changed:**
- F NIT-3: the restart is unconditional, so a ring that still turns jumps back to angle 0 once (invisible on a staged open) — #2351 "known and accepted" (a guard would cost bytes of the 138 left).
- F NIT-5: the three commits before `c13aad56` are red on the size row of the built `chat.html` — #2354 (no history rewrite).
- C NIT-3, P NIT-2, S NIT-3 (P137): the "six" in comments and texts of earlier batches — brief § 4 (the shared lines of merge train 5 stay small).
- F, outside the scope: the blank page keeps the base's 2 s `setInterval` of `refreshPatternPrefsIfChanged` (`chat.html:913`, guarded by `!document.hidden`): a script wake-up with no frame — a note for the battery records, not this batch.

**Round 2 — fixed (records only):** S MINOR-1: the gate row said a crash keeps its flush → the end of a process that bypasses the managed handler, with the ~2 s bound. S NIT-2: the bound is on Core's wall-clock seconds (P139). S NIT-3: the restart call stands before the per-peer resets and cannot throw → said in gate row 1 (no code change). S NIT-4 = X NIT-2: the brief's heading numbers. X NIT-1: the titles said "no disk write" → "no forced log flush" (the ruling's name "No write + rate limit" stays where it is quoted).

**Round 2 — recorded, not fixed (the review rule for a source-scanning pin: two rounds in a row found a NEW class of silent gap in `pins-idlefix/a-spin`, so no third fix round on it):**
- X MINOR-1: the restart watch of row sa observes `childList` only, so an IN-PLACE restart in a blank page (a class toggle or an inline-style toggle with a forced reflow) passes. Fix direction (tested by the reader in a copy: the correct tree stays green, both toggles go red): add `attributes: true` to the observer, and a break.
- X MINOR-2: row sd checks `!important` only on the `animation` shorthand of the spinner rule, so `-webkit-animation: … !important` in that rule (Chromium: an alias that would beat the reduced-motion rule) passes. Fix direction: no animation-family declaration of the spinner rule has priority important, and a break.
- Neither is a fault of the code (the built shell has neither form; reader F's real-engine run showed reduced motion = a still ring). The choice is Damir's (the status doc): add the two checks as a small pin item in merge train 5 or a later batch, or keep them as stated limits.

Code files as the last reader read them (SHA-256 of the tree `d13a3202`): `src/shells/chat.html` `cfb8c839…` · built `chat.html` `fc0f7b43…` · `src/shells/dev.html` `7b5b7830…` · built `dev.html` `d4f73fdf…` · `Spixi/App.xaml.cs` `8e8f558c…` · `Spixi/Utils/UnobservedLogRules.cs` `1cdcfc52…` · `Spixi/Utils/SpixiFlags.cs` `d7000b59…` · `Spixi/Utils/SwitchRowRules.cs` `be7550a6…`; no code, pin or test file changed after round 2 (`git diff d13a3202 --name-only` holds only `docs/**` and `DECISIONS.md`).
