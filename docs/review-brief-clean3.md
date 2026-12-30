# Review brief — clean3 (clean C# for the reviewer: the comments of the start, the lock and `App`)

Branch `work/clean3`, from `work/train12` @ `d9fc1a71`. For whom: the backend engineer, who reads our C# for the first time. He knows his
own old code; he does not know our batches, rounds or walks.
The batch changes how the code READS. It changes no code token: only comments and layout.

## 1 · The laws of the batch
1. The behaviour does not change: not one code token (the proof is in § 2).
2. Inherited code and inherited comments (the fork point is `0e85a4b8`) stay as they are.
3. A comment says what or why, never history: no batch, round, walk, date, name, star or decision number. A warning that stops the next
   person from a real fault stays, in short words. The repo is public: a comment never says which fault a guard answers, and never that a
   guard is missing or weak.
4. The lock, the three password parses and the restore: the order of the steps is the behaviour. Each sentence that says why one step
   stands before another one, and why a case fails closed, stays.
5. Each block stands at its function; each latch or state field says when it is true and when it is cleared; at most about 6 lines a block.

## 2 · The commits and their proofs
| # | Commit | Files | Proof (run it from the repo root) |
|---|---|---|---|
| 1 | Launch pages | `Spixi/Pages/Launch/LaunchPage.xaml.cs`, `LaunchPage.OldAccount.cs`, `LockPage.xaml.cs` | `node scripts/quality/token-equal.mjs --base d9fc1a71 --head e5a51dd5` → `RESULT EQUAL` (4,982 + 1,399 + 2,225 tokens) |
| 2 | `App` | `Spixi/App.xaml.cs` | `node scripts/quality/token-equal.mjs --base e5a51dd5 --head 090edd4a` → `RESULT EQUAL` (4,573 tokens) |

| 3 | After round 1 | the three files of rows 1 and 2 that changed (`LaunchPage.xaml.cs`, `LockPage.xaml.cs`, `App.xaml.cs`) | `node scripts/quality/token-equal.mjs --base 090edd4a --head 316283eb` → `RESULT EQUAL` (3 files) |
| 4 | After round 2 | the same three files | `node scripts/quality/token-equal.mjs --base 316283eb --head a0ac1bf5` → `RESULT EQUAL` (3 files) |

The whole branch: `node scripts/quality/token-equal.mjs --base d9fc1a71 --head a0ac1bf5` → `RESULT EQUAL` (4 files; Roslyn 5.0.0-2.26569.110).
`Spixi/App.LockGuard.cs` is not changed (its comments hold no history).

Comment lines (the counter of `scripts/size-lib.mjs`): `LaunchPage.xaml.cs` 442 → 207 · `LockPage.xaml.cs` 272 → 119 · `App.xaml.cs` 920 → 366 ·
`LaunchPage.OldAccount.cs` 23 → 23 · `App.LockGuard.cs` 9 → 9. Sum 1,666 → 724. Code lines of each file: equal.

**Left as they are, on purpose:** the three lines of `LaunchPage.xaml.cs` with `ChatMediaStore.wipe();` (another branch puts a line under
each of them); the lines that end with `// ★ coldstart1 (…)` and `// ★ defaultsb (…)` (a pin reads each of these lines whole); the
inherited comments.

**Pins.** Four checks keep a hash of file text WITH its comments; each got its new value with a note at the hash: `pins-defaultsb/a-defaults`
(d2: `LaunchPage.xaml.cs`; d8: `LockPage.xaml.cs`), `pins-lockb/b-csharp` (b7: `App.xaml.cs`, `LockPage.xaml.cs`), `pins-coldstart1/a-lines`
(A 3: the body of `App()`). `pins-lockb` finds its regions by neighbour lines; ten of these lines are comment lines and have their new
words. Its break script found some of its texts by comment words; these have the new words. No rule changed:
`node scripts/pins-lockb/b-csharp-breaks.mjs` → `BREAKS: every row as planned (66 mutations)`.

**Two checks of `scripts/smoke-test.mjs` asked for history words in comments of `App.xaml.cs`** (the first full smoke was red in these two
rows only, 8779 of 8781): the note "#496 (#484) CORRECTS WHAT THIS COMMENT USED TO PROMISE" at `dismissPauseLock`, and the quoted old
sentence "copyResources() runs unconditionally above" with its mark. Each check keeps its rule with other words: the stale statement is
not in the file (for the second one: count 0, where it was 1 in quotation marks), and the comment says the true thing ("the grace test
of the caller IS the gate"; "The copy above runs at EVERY construction on Windows (its only gate is the platform)"). Four breaks by
hand on `App.xaml.cs` (the stale sentence put back; the true sentence changed), each red in its row. **This change of the two checks was
made after the last review round; no reader read it.** The second check also holds words of `SpixiContentPage.cs` (not a file of this batch).

## 3 · The one question for a reader
**Which comment says something that the code does not do, and which warning was lost?**
- The OLD text of a file: `git show d9fc1a71:<path>`. The NEW text: the work tree.
- A comment is compared with the code of BOTH sides: the C# that it stands at, and the page script that the C# talks to
  (`src/shells/launch.html`, `src/components/launch-shell.js`, `src/shells/lock.html`). An old comment can be stale; a new comment that
  repeats a stale statement is a finding.
- A lost warning = a sentence of the old text that stops the next person from a real fault (an order of two steps, a case that fails
  closed, a parse that must not change), which the new text does not say any more. History that went is NOT a finding.
- Also a finding: a comment that breaks law 3 (history; a statement that a guard is weak or which fault it answers); a block that stands
  away from its function; a latch with no "true when / cleared when".

Grades: **MAJOR** = a comment that is false about the lock, a password parse, the restore or an order of steps, or a lost warning of that
kind · **MINOR** = another false or lost statement · **NIT** = words. Each finding: `file:line`, the comment, the code that shows it,
the words of a mend.

## 4 · Not done, and why
- The pages are not compiled in the cloud (MAUI). The token proof says that the compiler reads the same tokens; the first compile is the
  Windows job of the CI.
- The line numbers that `docs/be-review-pack` gives for these files are those of an older tree; they are made new one time, at the end
  of the cleaning work.

## 5 · Verdict
**Round 1** (two fresh read-only readers; one: `App.xaml.cs` and `App.LockGuard.cs`; one: `LaunchPage*` and `LockPage`): **1 MAJOR, 16 MINOR,
27 NIT.** The MAJOR: a comment of `LockPage` (and one log note) said that `App` clears the deferral of the prompt from `OnResume`. On Android
`OnResume` hands the lock over, and the clear comes when the activity is really resumed (`App.releaseDeferredAuth`). The old text said it,
and the new text repeated it. The MINOR findings, by kind: statements that a new comment took from an old one and that the code no longer
does (why `reload()` and not `loadPage()`; what the gap of `lastLockPresentAt` is; when MAUI raises `Application.OnResume`; the picture in
the task switcher; who calls `onLockPresentFailed`; what `FailedReported` stands for; what the shell does with a sheet at a view change);
statements that said less than the code (what FALSE of `repairBlankUi` means; when the hold push is null); three warnings that were lost
(a caller clears the latch only on TRUE; the rule gets `TotalSeconds`; the hold exists only with its switch on); one sentence that said
that a guard elsewhere is weak. All mended in commit 3, but these, recorded with the reason: two blocks describe a design at a field and
not at one function (`pauseLock`; the note for `held.promptWindowOpens()`), because the design has no single function; the fence block of
`restoreAccountFile` has 9 lines (law 4 wins over the 6 lines); `App.LockGuard.cs:52` ("TRUE = a lock is on its way again" also covers a
new try) is not a file of this batch; three step comments of `OnResume` / `OnStart` say only what the step does (the prompt of the batch asks for one line at each step).

**Round 2** (one fresh read-only reader, over commit 3): **0 MAJOR, 1 MINOR, 12 NIT.** The MINOR: a mend of round 1 said that the end of a
call pops the top modal; `CallPage.hideSurface` takes a modal down only when it is the top one. Mended in commit 4 with the NITs (words
that were not exact, five long lines). Before round 3: MAJOR per round 1 → 0; one more round was put at 100,000 to 200,000 tokens.

**Round 3, the last** (one fresh read-only reader, over the 14 places of commit 4): **0 MAJOR, 1 MINOR, 3 NIT.** No place lost a warning;
no new word breaks law 3. No C# file changed after this round: the five files are as the reader read them (SHA-256 below). The findings
are recorded here with the words of the mend, for the next join:
- MINOR, `App.xaml.cs`, the comment at `lastLockPresentAt = DateTime.Now;` in `presentAppLock`: "the staging ends with such a hand-over
  … so it covers that hand-over too" over-states the gap. A staged push answers `isLockStaging()` until its modal push is done; the gap
  is the PLAIN modal push (the `else` of `presentAppLock`, each fallback of `pushModalLoaded`). It leads nobody to a wrong order. Mend:
  "A present is ON ITS WAY from here until its lock is staging, shown in place or on a stack. A staged push says so at once
  (isLockStaging), and until its lock is shown in place or its modal push is done. A plain modal push (each fallback of pushModalLoaded
  ends in one) is on no stack until it is done. In that gap the latch is true and no lock is in reach, which is the state that the
  Windows sweep (at a window activation) and relockIfLost (at a resume) look for: without this stamp they would start a SECOND lock.
  LOCK_PRESENT_GRACE_SECONDS is well above the time limit of the staged push."
- NIT, `App.xaml.cs`, `lockOnIdle`: two colons in one sentence and one line of 141 characters. Mend: "…goes ON TOP of it. A second lock
  is never shown in place: it is pushed as a modal, and the modal stack is above the page tree, so it covers an authorise lock that is
  a modal and one that is shown in place."
- NIT, `App.xaml.cs`, `OnResume`: "`sinceUnlock` is read ONE time, here" → "`sinceUnlock` is measured ONE time, here; both branches below
  use the ONE value `withinGrace`."
- NIT, `LockPage.xaml.cs`, the field `promptWindowOpened`: 'A load after that sends "1"' → 'A load after that sends "1" (the hold with
  the 3 s limit) or nothing (the prompt was started), never "True".'

**Verdict: 0 MAJOR in each of the last two rounds. The last permitted round is not clean in the strict sense: 1 MINOR and 3 NIT on
comment words are recorded, not mended (no change after the last reader).**

| File, as the last reader read it | SHA-256 |
|---|---|
| `Spixi/App.xaml.cs` | `206e45a3cc4820c94c5de59ccc665d2eef0315c5ccfc3b063b4b1d7b2e194078` |
| `Spixi/App.LockGuard.cs` | `f4f7cac8ef4681410fd4341a96e5487bd33996e376dbd93b442b011269f4843a` |
| `Spixi/Pages/Launch/LaunchPage.xaml.cs` | `8e620c5024a697127fab828c1a07b114a77b9c41ae9bf07ab648b0083f7cc0ed` |
| `Spixi/Pages/Launch/LaunchPage.OldAccount.cs` | `771bf769e9bc11994f0a97d7ff25139fe299d967498d96baeb93e38e0b0fd813` |
| `Spixi/Pages/Launch/LockPage.xaml.cs` | `51249e00607b7526e16929d06aaacecc17c872e074544ed6b6a879a6f7415086` |

Sub-agent tokens: 850,345 (round 1: 237,829 + 259,417; round 2: 218,416; round 3: 134,683). The target was 800,000.
