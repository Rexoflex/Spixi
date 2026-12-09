# P139 · NO FORCED LOG FLUSH PER UNOBSERVED TASK EXCEPTION; ONE FULL ENTRY, THEN A COUNT (batch idlefix, item 2)

| Risk | Wallet / keys | Bridge change | Switch | Read |
|---|---|---|---|---|
| LOW (a log handler: what it writes and when it forces a write to disk; no data path, no network, no key) | none | none new: one more name `unobservedlimit` in the EXISTING dev-surface verb family `ixian:devflash:<name>:<0\|1>` and one more position in the second argument of the EXISTING push `window.setFlagsDevSafety` (P137); no verb name, no push name, no `spixi.*` key | `UnobservedFlags.RateLimit` — key `flagUnobservedRateLimit`, absent = ON, a stored 0 acts only in dev mode, read once at start; OFF = the old path, word for word | 4 min |

**Look here first:** `Spixi/App.xaml.cs` `TaskSchedulerOnUnobservedTaskException` (the body is one call) ·
`Spixi/Utils/UnobservedLogRules.cs` (new, pure: the window, the count, the count line) · `Spixi/Utils/SpixiFlags.cs` the class
`UnobservedFlags` (the last class) and its call at the top of `SpixiFlags.init()` · `Spixi/Utils/SwitchRowRules.cs` (the seventh
row) · `src/shells/dev.html` `SWITCH_ROWS` and `setFlagsDevSafety` (its second argument is now checked against the row
count, `SWITCH_ROWS.length`, in place of a fixed six: as strict, each value exactly 0 or 1, anything else shows no row).

**DECISIONS:** #2352 (this item) · rulings #2335 (1) and #2338 (2) (Damir 2026-12-06: "No write + rate limit"; quoted in the
session prompt, not in the repo) · #1312 / #1478 (own switch, the old path as the fallback) · P137 (the Developer rows).

## Why
The handler logged the full text of every unobserved task exception AND called `Logging.flush()`, which waits until the log
thread has written every queued line to disk. These exceptions come in bursts: Ixian-Core `Network/NetworkClient.cs:98`
(`ConnectAsync(...).WaitAsync(5 s)`) abandons the inner connect task on a time-out, and the abandoned tasks surface on the
finalizer thread after a collection — 51 in one burst in a test user's log, in the background, each with a full stack trace and a
forced disk write (the battery research, Q3 and Q6; lever 4).

## What changes (the switch ON, the default)
- No `Logging.flush()` from this handler.
- The first exception of a 10-second window is logged in full, exactly as before (`Logging.error(exception.ToString())`).
- Each further exception inside the window is only counted; its text is not even built. The rule does not compare
  exceptions: ANY unobserved exception inside the window is counted, also one of another cause in the same finalizer pass.
- The next exception after the window first writes ONE line for the window that ended —
  `Unobserved task exceptions: <n> more in the same window, not logged in full` (fixed words and a number: no exception text, no
  address) — then its own full entry, and opens a new window.
- No timer and no thread: an idle app gains no wake-up. So a count that no later exception follows is never written (stated, by
  design).
- The clock is `Environment.TickCount64` (monotonic: a sleep or a wall-clock change cannot turn it back; a value below the window
  start opens a new window). On Android, iOS and Mac it counts awake time only (Windows counts sleep too), so a window can span
  a device sleep: that only counts more, it never writes more, and the count line names no time span. The window state is under one lock; the handler runs on any thread (mostly the finalizer thread).
  The handler's existing `try { } catch { }` stays, so it never throws.
- One state line per start: `[FLAGS] idlefix unobservedlimit=<0|1>`.

## What you lose, what you keep
- **Lose:** the full text of every exception after the first one of a window, of ANY kind (their count stays; which one of a
  finalizer pass is logged in full is not chosen), and the forced write. The forced write matters only for an end of the
  process that does not pass the managed crash handler (an OS kill in the background, a native crash): the lines queued in the
  last moment can be lost, bounded by the log thread's own flush about every 2 s (Ixian-Core `Meta/Logging.cs:297-307`; on Core's wall-clock seconds, so after a clock set-back the bound is the stream buffer until the clock catches up). A
  managed crash goes through `CurrentDomainOnUnhandledException`, which keeps its own flush — unchanged.
- **Keep:** the first full text of every burst, the count of the rest, the switch (Developer row "Unobserved task exceptions …"
  OFF + a restart = the old path), and every other log line.

## The switch OFF
`UnobservedLogRules.handle` with `on = false` calls `error(text())` then `flush()` for every exception — today's two calls in
today's order (the harness test proves the order and that no count line or window exists).

## Recorded, not changed
- A stored 0 of `flagUnobservedRateLimit` survives leaving Developer mode: `ixian:disableDevMode`
  (`HomePage.xaml.cs:1903-1921`) removes the keys of the S16 and perfb1 switches only — the gap P137 records for its six rows
  holds for this seventh key too. The effect is the old path (more log, the flush), and it needs Developer mode both times. The
  fix belongs in the leave-dev-mode path (outside this batch's file areas) — a later item.

## What it does not do
- It does not mark the exceptions observed (`SetObserved()`): on .NET 5 and later an unobserved task exception never ends the
  process, so the behaviour does not need it.
- It does not touch the cause (Ixian-Core's abandoned connect task — a backend ask in the battery research, ask 2) or
  `CurrentDomainOnUnhandledException`.

## Proof
csh `UnobservedLogTests` (the windows of 1, 2 and 51 calls, the count line after the window, no count for a lone call, a clock
that goes back, the count line's text, many threads, OFF = error then flush, the switch read) and `SwitchRowTests` (the seventh
row and its verb) · pins `scripts/pins-idlefix/b-cs` (source text, limits in its head) and `b-dev` (the BUILT dev shell) · the
walk cards W-BUILD, W-SW, A-BUILD, A-SW and B-LOG-1 (`docs/walk-idlefix.md`).
