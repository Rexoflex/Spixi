# Review brief — idlefix (#2351–#2360)

File name: `docs/review-brief-idlefix.md`. Work order for the #46 adversarial loop (`docs/process.md`). Written BEFORE
round 1. The VERDICT is written back into § 5 when the loop closes (#660).

## 1 · What the batch is
| Item | What landed | Where (files) | DECISIONS |
|---|---|---|---|
| 1 · the boot spinner (the batch's ONE risky thing: the first paint of the chat page) | the spinner of the chat page turns 8 times (6.4 s) and stops; `onChatScreenReady` with a peer and the first render not done puts a fresh copy of the spinner node in place, so a slow open after attach shows a moving ring again; no switch (#2338 (3)) | `src/shells/chat.html` (the rule `:333-338`, the helper `restartBootSpinner` `:6338-6342` beside `armFirstPaintFallback`, one call line `:7583` in `onChatScreenReady` after the unchanged base line) + the built shell | #2351 |
| 2 · no disk write per unobserved task exception | behind its own switch `UnobservedFlags.RateLimit` (`flagUnobservedRateLimit`, default ON, a stored 0 acts in dev mode only): the first exception of a 10 s window is logged in full as before, each further one is only counted, the next call after the window writes ONE count line; never `Logging.flush()`; OFF = today's two calls; a Developer row | `Spixi/Utils/UnobservedLogRules.cs` (new), `Spixi/App.xaml.cs` (the handler body only), `Spixi/Utils/SpixiFlags.cs` (a new last class + one call in `init()`), `Spixi/Utils/SwitchRowRules.cs` (one row), `src/shells/dev.html` (one row; the second argument of `setFlagsDevSafety` is checked against `SWITCH_ROWS.length` in place of a fixed six — it also governs the six rows of `mediagate2`) + the built shell | #2352 |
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
(written when the loop closes)
