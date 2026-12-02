# P129 · ONE FULL COLLECTION WHEN THE APP GOES TO THE BACKGROUND (batch memlean, lever L1)

| Risk | Wallet / keys | Bridge change | Switch | Read |
|---|---|---|---|---|
| LOW (a collection while nothing is on screen; a pause of the managed threads of about 100–300 ms in the background) | none | none | `MemoryFlags.MemCollect` (`flagMemCollect`, absent = ON; a stored 0 acts only in dev mode); OFF = no call, no timer (the base) | 3 min |

**Look here first:** `Spixi/Utils/BackgroundMemory.cs` (Android only): `onPause` (the last statement of MAUI's
`android.OnPause` lambda, `Spixi/MauiProgram.cs`) starts one 3 s wait on the thread pool; `onResume` (the FIRST statement
of Spixi's `android.OnResume` lambda, so nothing of that lambda runs before the refusal; `MainActivity.OnResume` and
MAUI's own delegates run before it) cancels it; `afterTrim` (one line in `MainApplication.OnTrimMemory`, after the TrimHook drops of P115)
collects at BACKGROUND (40) and above. The collection is `GC.Collect(); GC.WaitForPendingFinalizers(); GC.Collect();`. The
gate `MemCollectGate` (`Spixi/Utils/MemCollectRules.cs`, pure, run by csh `MemCollectTests`) gives each entry into the
background ONE collection, only while the app is in the background, only for the newest entry.

**Why:** the memory research of 2026-11-28 (`claude/memory-research-2026-11-28.md` § 1, § 4 L1): the managed heap (Mono SGen)
grows by about a third above its live set between major collections and keeps that in the background — a sawtooth of up to
~110 MB on an aged process. Android 14+ sends no RUNNING_* trim level, so nothing collected on the way out.

## Threat → rule → proof
| What could go wrong | What stops it | Proof |
|---|---|---|
| A collection while the user is in the app (a stall) | the gate refuses a take after a resume; the wait is cancelled at resume; the trim path collects only at ≥ 40 (the app is in the background list) | csh `resume_before_take_refuses`, `trim_collects_at_background_and_above_only`; pin `a-collect` a1 (the order), a3 |
| Two collections for one entry (the timer and the trim) | `take` marks the entry done under one lock | csh `timer_and_trim_of_one_entry_take_once`, `concurrent_takes_of_one_entry_one_wins` |
| A collection on the UI thread | the continuation runs on `TaskScheduler.Default`, the trim one by `Task.Run` | pin `a-collect` a4 |
| The dev memory door of `memtour` (`MemProbe`) mixed in | no shared state, no call | pin `a-collect` a6 |
| A collection during a call that goes on in the background (an audio dropout) | `collect` returns before the gate's take while `VoIPManager.isInitiated()` (read on the pool thread); the entry stays untaken, so a trim of it after the call may still collect; a call that starts just after the check is not waited for | pin `a-collect` a8 |
| Android 7–9 split screen: a pause while Spixi is still visible (unfocused) | not handled: the 3 s wait runs and the managed threads pause while visible (the WebView draws in its own process) — #46 r3 R3-5, recorded | — |
| A throw inside a platform callback | every step in its own try/catch | pin `a-collect` a3 (shape) |

Log: none in a store build. Dev build only (`#if SPIXI_DEV_COEXIST`): `[P1] memgc why=<timer|trim> ms=<n> entry=<n>`.
A collection that started cannot be stopped: a resume during the ~100–300 ms of the collection itself sees that pause.
`GC.WaitForPendingFinalizers` has no time limit (a hung finalizer would hold one pool thread). ⚠ C# UNCOMPILED:
`BackgroundMemory.cs`, `MauiProgram.cs`, `MainApplication.cs` (Android only; Damir's build).
