# Agent contract — idlefix

File name: `docs/contract-idlefix.md`. Written by the lead (Claude Opus) before any agent started (`docs/orchestration.md` § 4).
Scope: rulings #2335 (1) and #2338 (quoted in the prompt `claude/session-idlefix-prompt.md` and its addendum
`claude/session-train5-builds-addendum.md`; the rows are not in the repo). Mission Control item `n-20261206-battery-idle-cpu`.
TWO items. Item 1 is the batch's one risky thing (#1972 (3)): the first paint of the chat page.

## 0 · Mechanism (read in the tree at `5b12266b`)
**Item 1 — the spinner.** `src/shells/chat.html:337-342` `.chat-boot__spinner { … animation: chat-boot-spin 0.8s linear infinite; }`,
`:343` the keyframes, `:344` `@media (prefers-reduced-motion: reduce) { .chat-boot__spinner { animation: none; } }`. The node is
static markup only (`:647`, the one child of `#messages`); no script creates a `.chat-boot` node (`grep -n "chat-boot" chat.html`:
the CSS and `:647` only). The first full render removes it: `renderLogNow` (`:5904`) builds a fragment and swaps it into `box`
(the comment at `:5920-5923`); `firstRenderDone = true` at `:6023` and `:6303`; the flag is never set back to false (declared at
`:6334`). A reload of the document (theme / language flip, `reloadAllPages`) is a NEW document with a new node.
`armFirstPaintFallback` (`:6339-6341`): a 500 ms timer that paints only when `identity.address` is known — a blank pre-warmed
document keeps its spinner on purpose (#802 r3). `onChatScreenReady` (`:7579`): calls `armFirstPaintFallback()` at `:7581`
when the first render is not done, sets `identity.address` at `:7587`.
**Who sends `onChatScreenReady`:** only `SingleChatPage.onLoad` (`Spixi/Pages/Chat/SingleChatPage.xaml.cs:1784`). `onLoad` runs
from `attach` (`:326`, the spare taken by a tap, a friend attached) and from `ixian:onload` only when `friend != null`
(`:496-512`: the spare's own `ixian:onload` with `friend == null` marks READY and returns). **So C# never sends
`onChatScreenReady` to a blank spare** — the restart cannot run in the hidden page. The prompt's stop condition does not apply.
**Why it costs:** the spare (`SpixiContentPage.cs` "THE PRE-WARMED BLANK CHAT", `:1680`) is staged at opacity 0; Chromium keeps
the page visible, so the endless transform animation makes a compositor frame at the display rate for ever (card M-1,
2026-12-06: page `Compositor` 17.9 % of one core on Chats, 0.2 % with the spare in use).

**Item 2 — the handler.** `Spixi/App.xaml.cs:293` subscribes `TaskSchedulerOnUnobservedTaskException`; the body `:1594-1605`
is `try { Logging.error(unobservedTaskExceptionEventArgs.Exception.ToString()); Logging.flush(); } catch { }`.
`Logging.flush()` (Ixian-Core `Meta/Logging.cs:456`) waits until the log thread wrote every queued statement to disk.
`Logging.error(string)` (`:500`) queues one statement, no format. The exceptions come from Ixian-Core
`Network/NetworkClient.cs:98` (`ConnectAsync(...).WaitAsync(5 s)` abandons the inner task on a time-out) and arrive on the
finalizer thread after a collection, in bursts (51 in one test user's log). `CurrentDomainOnUnhandledException` (`:1607`) keeps
its flush (before a crash) — out of scope. `App.xaml.cs` has 1,878 lines: R6 forbids one more.

## 1 · Base
- Tree: `work/idlefix` from `redesign/frontend` @ `5b12266b` (the merge of pull request 40, `work/mediagate2`) · baseline:
  `smoke test CLEAN — 8181 pass` (0 failures, #2192) · CSH 1142 · tools: jsdom 29.1.1 (from `npm ci`, the committed lock;
  never `npm audit fix`) · .NET SDK 10.0.115 · `../Ixian-Core` @ `097341a`.
- Must hold for everyone: the PARAMOUNT isolation invariant · C# touches no risky parts · the frozen bridge (#1312,
  #1478: own switch, old path = the fallback) · the security handover gate triggers · edit `src/`, never
  `Spixi/Resources/Raw/html` by hand (the generators write it) · no commit, no push, no full smoke, nothing in Ixian-Core ·
  a comment says what or why, never history (R2); no probe outside the dev fence (R5); no app C# file grows past 1,500
  lines, and a file already over it must not grow (R6) (#1963 (8)).
- Out for everyone: `Spixi/Utils/SpixiContentPage.cs`, `Spixi/Pages/Home/HomePage.xaml.cs`, `Spixi/Pages/Chat/**`,
  `src/shells/settings.html`, `illo.css` and every shell but `chat.html` and `dev.html`, `CurrentDomainOnUnhandledException`,
  `Spixi/Platforms/**`, `.github/**`, `scripts/device/**`, `scripts/quality/**`. No new `ixian:` verb name, push name or
  `spixi.*` key.

## 2 · Items and ownership (file scopes are disjoint)
Each builder works in its OWN git worktree (`/home/claude/wt-a`, `/home/claude/wt-b`, branch-less, at the base; `node_modules`
a link to the main tree's), so the two generators never race. The lead copies back the changed files.

| Item | Agent | Model (effort high) | Owns (files / folders) | Reads only | Owes | Scratch |
|---|---|---|---|---|---|---|
| 1 · the boot spinner: 8 turns, and 8 more at attach | builder-a | Opus (the risky thing) | `src/shells/chat.html` (ONLY the rule `:337-342`, one call line after `:7581` in `onChatScreenReady`, one helper beside `armFirstPaintFallback`) · the generated `Spixi/Resources/Raw/html/**` from `build-shells` · NEW `scripts/pins-idlefix/a-*.mjs`, `scripts/pins-idlefix/breaks-a.mjs` · the hashed pins that hold the built or source chat shell (name each, re-base with a note, rule unchanged) | everything else | pins (a)–(d) of § 4, each with a deliberate break; the render pair | `/home/claude/scratch/a/` |
| 2 · no forced log flush per unobserved task exception; one full entry, then a count | builder-b | Opus (C# reviewed by the BE engineer; a handler on any thread) | `Spixi/App.xaml.cs` (ONLY the body of `TaskSchedulerOnUnobservedTaskException`) · NEW `Spixi/Utils/UnobservedLogRules.cs` · `Spixi/Utils/SpixiFlags.cs` (a NEW last class `UnobservedFlags` + ONE call line in `init()`) · `Spixi/Utils/SwitchRowRules.cs` (one pair on a NEW line after `invskipblock`; only the closing `};` moves) · `src/shells/dev.html` (one row on a NEW line after `invskipblock`) · the generated dev shell from `build-shells` · `scripts/csh/**` (NEW `UnobservedLogTests.cs`, `UnobservedFlagsTests.cs` or one file; `csh.csproj` lines; `SwitchRowTests.cs` where the row count changes) · NEW `scripts/pins-idlefix/b-*.mjs`, `breaks-b.mjs` · the pins that hold `App.xaml.cs`, `SpixiFlags.cs`, `SwitchRowRules.cs` or `dev.html` (`pins-fixb1/g-sparekeep` FLAGSFILE, `pins-memlean/d-flags`, `pins-mediagate2/b-dev`, `b-cs`, and any other that goes red: name each, re-base with a note, rule unchanged) | everything else | csh tests and pins of § 4, each with a deliberate break | `/home/claude/scratch/b/` |

The lead alone writes: the ONE registration line in `scripts/smoke-test.mjs`, `docs/**` (this contract, the brief, P139, the
gate rows, the walk sheet, the records). Model by the cost of a wrong result (`docs/orchestration.md` § 2).

## 3 · Interfaces between items
None. The items share no file. Both builders run `node scripts/build-shells.mjs` in their own worktree; each copies back
only its own shell source and the built files that its shell produces (builder-a: `chat.html` and what `build-shells` changes
for it; builder-b: `dev.html` and what changes for it). The lead runs `build-shells` once on the merged tree and checks
`--check`.

## 4 · The design (decided by #2338; the restart mechanism is the lead's pick)
### Item 1
- The rule: `animation: chat-boot-spin 0.8s linear 8;` (8 turns, 6.4 s). Nothing else in the rule, the keyframes or the
  reduced-motion line changes; the ring's look, size and place stay.
- **The restart mechanism (picked by the lead): a fresh copy of the spinner node.** In `onChatScreenReady`, when the first
  render is not done AND the address is not empty, the spinner `<span>` is replaced by `span.cloneNode(false)`
  (`replaceWith`). Why: a newly inserted element starts its CSS animations from their start in every engine of the
  conservative baseline (Chromium WebView, WKWebView, WebView2 — CSS Animations Level 1: an animation starts when the style
  that names it first applies to the element); it needs no second `@keyframes`, no class or attribute that a later rule could
  outweigh, no forced reflow, no timer and no `requestAnimationFrame`. The span has no id, no listener and no reference held by
  any script (`grep -n "chat-boot__spinner" src/shells/chat.html`: the CSS and `:647` only), so a copy loses nothing. Rejected:
  toggling an attribute between two identical keyframe names (works, but two names to keep in step and a cascade to reason
  about); removing and re-adding the animation through a forced reflow (`offsetWidth`; an engine-specific idiom).
- The helper (`restartBootSpinner`) sits beside `armFirstPaintFallback`; its call is ONE new line right after the
  existing line `:7581` (which stays byte for byte, so the inline smoke pin `★★ Session P L1·12` holds without an edit; the first
  plan joined the call into that line and turned that pin red — changed by the lead, the helper checks `firstRenderDone` and the
  address itself). Nothing restarts it in a document
  with no peer: the helper does nothing for an empty address; the spare never gets the push (§ 0).
- `src/**` budget: +15 lines for the batch (item 1 + the dev row).
### Item 2
- `Spixi/Utils/UnobservedLogRules.cs` (pure: no MAUI, no Core type; the harness compiles it): one shared instance and
  `handle(bool on, long nowMs, Func<string> text, Action<string> error, Action flush)`.
  OFF: `error(text()); flush();` — today's two calls, in today's order.
  ON: under a lock — no window open, or `nowMs` outside `[start, start + 10 000)` → remember the count of the window that ended,
  open a new window at `nowMs` with count 0; else count + 1 and return. Outside the lock: a count > 0 of the ended window →
  ONE `error(countLine(n))`; then `error(text())` (the full entry, as today). Never `flush`. No timer, no thread: an idle app
  gains no wake-up; a count that no later exception follows is not written (accepted, stated in the packet).
  `countLine(n)`: fixed words and the number only — no exception text, no address.
- The clock: `Environment.TickCount64` (milliseconds; monotonic on every target — a sleep or a wall-clock change cannot turn
  it back; the report, Q3: Core's 10-second rule fails on wall-clock time). A value below the window start opens a new window. On Android, iOS and Mac it counts awake time only (review round 1):
  a window can span a device sleep, so the count line names no time span (`… more in the same window, not logged in full`).
- The handler body: ONE statement in the existing `try` — `UnobservedLogRules.Shared.handle(UnobservedFlags.RateLimit,
  Environment.TickCount64, () => unobservedTaskExceptionEventArgs.Exception.ToString(), s => Logging.error(s), Logging.flush);`
  — the line `Logging.flush();` goes, so `App.xaml.cs` shrinks by one line (R6). The existing `try { } catch { }` stays: the
  handler never throws. `SetObserved()`: not added (the behaviour does not need it: on .NET 5 and later an unobserved task exception
  never ends the process, so marking it observed changes nothing that this batch needs).
- The switch: `UnobservedFlags` — the LAST class of `SpixiFlags.cs`; key `flagUnobservedRateLimit`; absent = ON; a stored 0
  acts only in dev mode (`S16PassRules.effectiveFlag`); read ONCE by one call in `SpixiFlags.init()` (it runs at
  `App.xaml.cs:288`, before the subscription at `:293`), so the state line is in every start's log; a store that throws keeps it
  ON. The state line `[FLAGS] idlefix unobservedlimit=<0|1>` (fixed words and 0|1). The builder puts the call where the fewest
  pins of `init()`'s shape go red and names each pin it re-bases.
- The Developer row: `("unobservedlimit", UnobservedFlags.RateLimitKey)` on a new line after the `invskipblock` pair in
  `SwitchRowRules.Rows`; the row `['unobservedlimit', '<label> — flagUnobservedRateLimit (next start)']` on a new line after the
  `invskipblock` row of `dev.html`. `DevPage.xaml.cs` needs no change (the verb map and the positions argument are built from
  `Rows`).
- R1 budget: +30 app C# code lines for the batch (all of it is item 2).

## 5 · Pins owed (each with a deliberate break, #802; a source-text pin states its limits in its first version, #1735)
| Item | Pin | Proves |
|---|---|---|
| 1 | `pins-idlefix/a-spin` (a) | no CSS rule of the BUILT chat shell that an element of a blank document (booted, no peer) matches runs `infinite` (CSSOM of the built document, `@media` blocks included; the limits in its head) — and the spinner rule runs exactly 8 turns of 0.8 s |
| 1 | `pins-idlefix/a-spin` (b) | `onChatScreenReady(<address>)` with the first render not done replaces the spinner node by a new node of the same class in the same place, synchronously; with the first render done it touches no child of the log; with an empty address it does nothing |
| 1 | `pins-idlefix/a-spin` (c) | the first render still removes the `.chat-boot` node (C#'s order of pushes) — also after a restart |
| 1 | `pins-idlefix/a-spin` (d) | the reduced-motion rule is present and names the spinner with `animation: none` |
| 1 | the render pair | the boot state of the BUILT shell, base and new, both themes, pixel-equal (headless Chrome, animations paused at 0) |
| 2 | csh `UnobservedLogTests` | 1, 2 and 51 calls inside one window → 1 full entry, 0 flush, no count line yet; a call after the window → the count line once (n − 1), then its own full entry, a new window; the count line has fixed words and the number only; a clock below the start opens a new window; OFF → `error(text)` then `flush()` per call, no count; the text is not built for a counted call |
| 2 | csh `UnobservedFlags` / `SwitchRowTests` | absent = ON, a stored 0 acts in dev mode only, a store that throws = ON, the state line; the seventh row and its verb |
| 2 | `pins-idlefix/b-cs` | the handler body is the one call, holds no `Logging.flush(` call, `App.xaml.cs` did not grow; `CurrentDomainOnUnhandledException` still calls `Logging.flush()`; `init()` reads the switch once (source text, limits in its head) |
| 2 | `pins-idlefix/b-dev` | the BUILT dev shell shows the seventh row and a tap sends `ixian:devflash:unobservedlimit:<0|1>` |

## 6 · What each agent returns
The files it CHANGED (the lead copies back only these) · per pin the command (`node scripts/run-pins.mjs --root <worktree>
<dir/mod>`), the green line, the break and the red line with the failing key · what it could not prove (⚠ C# UNCOMPILED for
anything the harness does not compile; not rendered) · every hashed or structural pin it re-based, with the old and new
value · anything outside its scope: a note, not a fix.

## 7 · Integration order and checks (the lead)
1. Copy back per agent, changed files only → `build-shells` → the `--check` gates → `size-check` and `size-count`.
2. The ONE registration line in `scripts/smoke-test.mjs` (`pins-idlefix`), its scope checked; grep the smoke for the tokens
   of every edited line (the INLINE pins, L84).
3. The full smoke (one at a time, nothing beside it, L153) + CSH → the #46 loop (Fable 5.2: the security-only pass and the
   boot and first-paint path of `chat.html`; Opus: every other reader) → the export docs → commits, ONE push of
   `work/idlefix`, each commit read back. No pull request of its own (the addendum § 4: merge train 5).

## 8 · Stage 2 (R4, #1963 (8))
| Switch | Old path (file:line ranges) | Plumbing | Pins |
|---|---|---|---|
| `UnobservedFlags.RateLimit` (`flagUnobservedRateLimit`) | the OFF branch of `UnobservedLogRules.handle` (`error(text()); flush();`) | the `on` argument and the `flush` delegate of `handle`; `UnobservedFlags` in `SpixiFlags.cs` and its call in `init()`; the row in `SwitchRowRules.Rows` and in `dev.html` | the OFF tests of `UnobservedLogTests`; the switch tests; `pins-idlefix/b-dev`; the row in `SwitchRowTests` |
Item 1 has no switch (#2338 (3)): nothing for stage 2.

## 9 · Escalation log
| Item | Attempt | Model | Result | Next |
|---|---|---|---|---|
| 1 | 1 | Opus | built; the joined call line turned the inline pin L1·12 red | the lead: the call on its own line (attempt 1, same agent) → green |
| 2 | 1 | Opus | built; R1 +32 against +30 | the lead folded the `lock` block onto one line → +28 (`size-count --base 5b12266b`) |
