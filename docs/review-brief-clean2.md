# Review brief — clean2 (clean C# for the reviewer: the comments of `SpixiContentPage.cs`)

Branch `work/clean2`, from `work/train12` @ `d9fc1a71`. For whom: the backend engineer, who reads our C# for the first time.
The batch changes only how one file READS: `Spixi/Utils/SpixiContentPage.cs`. Not one code token changes.

## 1 · The laws of the batch
1. The behaviour does not change. Comments and the layout of comments only.
2. Inherited lines (the fork point is `0e85a4b8`) stay as they are. In this file that is one comment line (`}// TODO else error?`).
3. A comment says what the code does, why, and the one warning that stops the next person from a real fault; at most 6 lines
   (a section head with a list of steps can be longer). No batch, round, walk, date, name, star or decision number.
   The repo is public: a comment never says which fault a guard answers, and never that a guard is missing or weak.
4. A comment that repeats the code, or that tells of code that is gone, goes out.
5. Where the ORDER of effects is the behaviour (`presentPreload`, the Android hold, the spare chat page, the privacy shield and
   the staging of a lock, the shared words of `onNavigatingGlobal`), each sentence that says why one line stands before another
   stays, in short words.

## 2 · The commits and their proofs
| # | Commit | Kind | Proof (run it from the repo root) |
|---|---|---|---|
| 1 | Smoke: five rows find their place by code, not by a comment | scripts only | § 3; the rows pass on the old and on the new C# text |
| 2 | `SpixiContentPage`: comments, part 1 of 3 (to the spare chat page), and the map at the class head | WORDS | `node scripts/quality/token-equal.mjs --base dfa0a8d8 --head 6ccc6e70` → `RESULT EQUAL` |
| 3 | part 2 of 3 (the lock in place, close, open, present) | WORDS | `… --base 6ccc6e70 --head 36b894c6` → `RESULT EQUAL` |
| 4 | part 3 of 3 (the slide, the hold, the document, the shared words) | WORDS | `… --base 36b894c6 --head b34d7b88` → `RESULT EQUAL` |
| 5 | Smoke: the row about comment sentences of this file reads the new words | scripts only | § 3; red between commit 2 and this one |
| 6 | comments after review round 1 | WORDS | `… --base 2503da65 --head 018c9cb0` → `RESULT EQUAL` |
| 7 | comments after review round 2 | WORDS | `… --base 018c9cb0 --head 283dc82e` → `RESULT EQUAL` |
| 8 | comments after review round 3 | WORDS | `… --base dfadcf61 --head 6f6ec3c6` → `RESULT EQUAL` |

The whole branch: `node scripts/quality/token-equal.mjs --base d9fc1a71 --head HEAD` → `RESULT EQUAL` (1 file compared, 27,056 tokens;
Roslyn 5.0.0-2.26569.110). 

Numbers, base → head: comment lines of the file 2,498 → 1,148 · lines of the file 7,728 → 6,374 · app C# code lines 68,627 → 68,627 ·
switches 76 → 76 · CSH 1575 → 1575 · MSBuild harness 127 held · `size-check` PASS · `gate-diff` 0 items · `bridge-contract` 200 verbs equal ·
`isolation-check` OK · app C# lines changed against the fork +78,792 / −4,968 → +77,438 / −4,969.

## 3 · Checks that read the words of a comment
55 pin modules name the file: all pass on the new text with no change. Six smoke rows used a comment as an anchor:

| Row (its message starts with) | Before | Now | Deliberate break → the row is red |
|---|---|---|---|
| `★ AND-7c (#408): the bar surface is resolved LIVE …` | the slice ended at a comment line | it ends at the head of the next method | `systemBarSurfaceColorString` returns the cached field |
| `iOS-29 r2: observers detach …` | `detach…();   // iOS-29 r2` | the call, by the `onTornDown` line and `#if IOS` before it | the call in `Dispose` is removed |
| `★ #438: the shield is dropped …` | `hidePrivacyShield();` + a comment line | `hidePrivacyShield();` just before the `onPresentedInPlace` call | the uncover of the in-place present is removed |
| `★★ ITEM 6 + L8: the translation is ALWAYS reset` | `TranslationX = 0;   // #326 belt` | the reset, by the two statements behind it | the reset of the dispose branch is removed |
| `★ Session K (#755): WebView2's DefaultBackgroundColor …` | `#if WINDOWS` + a comment head | `#if WINDOWS`, comment lines, then the code; and the place inside `applyPageSurfaceColor` | the setting line is removed |
| `★★ #46 A6 (⑧) … the FALSE INVARIANTS …` | history paragraphs of this file (a retired sentence inside its correction, a grep instruction, line citations) | the true facts in their new words; each retired sentence zero times; no line citation, no grep instruction | (a) the retired sentence stands again · (b) the three places that give the input back are not named · (c) a line citation comes back |

All eight breaks are red (a scratch script of the session on a copy of the tree; each break changes the C# file, runs the smoke block of
the row, and looks for that row among the failures). The parts of the last row for `SpixiLocalization.cs` and `App.xaml.cs` are unchanged.
Two lines keep their old tail comment (`// ★ #1093`): `gate-diff` reads a changed line that names a WebView setting as a new setting.

## 4 · What a reader does
One question: **which comment says something that the code does not do, and which warning was lost?**
Read the code first, then the comment. Compare with both sides: the C# of the other files and the JavaScript of the page where a comment
names them. A finding has `file:line`, a grade (MAJOR: a false statement, or a lost warning that leads to a real fault · MINOR · NIT) and
the words of the mend. A finding about the code itself (not about a comment) is one line for the private status doc; it is not mended here.
Do not write, in a finding that goes into the repo, which fault a guard answers.

## 5 · Verdict
**Round 1** (two fresh read-only readers, the file split at the end of `relayoutInsetOverlays`): **1 MAJOR, 11 MINOR, 13 NIT**; all
mended in the commit "comments after review round 1" (`token-equal` → `RESULT EQUAL`), but the points under "Recorded".
- MAJOR: a comment said that the attach of a spare chat page that was taken while warming is posted and so runs after the Navigating
  event. `MainThread.BeginInvokeOnMainThread` runs its action at once when the caller is on the main thread, so the attach runs inside
  the event. The old comment had the same sentence. The same reason stood in seven more comments ("the next dispatcher turn", "posted"):
  each now says what holds on the main thread and what holds from another thread.
- MINOR: a timeout presents the staged page, it does not fall back to a plain push · the chrome pass also paints the Android bars and
  pushes insets, and it runs at more places than the comment named · the cover has two uses (the background, and a lock on its way) ·
  a lost warning is back (a change that a sweep pushes to the live pages must drop the spare chat page) · on the default path the
  grounds of a held chat come back after the draw of the WebView, not at the end of the hold · a lock that is shown in place is above
  the other stages by its ZIndex, not because its stage was added last · `call.html` has no keyboard code of its own · the limit of
  64 000 chars is that of the decoded text.
- NIT: blocks of 7 lines made shorter or split; the map names the page life, the call words and `cancelPreload`; rule 2 of the map
  says which statics have no lock; four sentences made exact.
Recorded, not changed: the log strings of `popPageAsync` keep "(V-5 / #328)" (a string literal is a code token) · two tail comments
keep `// ★ #1093` (§ 3) · the list of the ride (`RideAlong`) and the list of the fallback ladder are longer than 6 lines (lists).
Faults of the code that the readers saw are in the session's private status doc; none is mended here.

**Round 2** (one fresh read-only reader, over the commit of round 1): **0 MAJOR, 2 MINOR, 5 NIT**; all mended in the commit "comments
after review round 2". MINOR: the comment of the retry in `pushPageLoaded` gave only the case of a caller from another thread · the
chrome pass runs after a present that PUSHES the page, not after a present in place. The reader searched the whole file and found no
comment that still says that a post always runs later.

**Round 3** (one fresh read-only reader, over the commit of round 2): **0 MAJOR, 1 MINOR, 2 NIT.** No warning was lost. The findings,
with the words of the mend that the reader gave (all three are mended in the commit "comments after review round 3"; see round 4):
- MINOR (the reader: "low end"), `popPageAsync`, the comment before `if (disposed)`: "has left its stack" is not exact; a page that was
  never pushed (a dropped target, a staged page, an overlay page) has the flag too. The conclusion of the comment is true in every
  case. Mend: "A page that is already DISPOSED is on no stack (a forced Dispose is the one exception), so PopAsync here would take the
  screen that the user sees."
- NIT, the head of `applyPlatformPageChrome`: "a present that pushes the page" can also be read as `presentPlain` and
  `presentPlainModal`, which run no pass after their push. Mend: "after the present of a preloaded page that pushes it (PushAsync or
  PushModalAsync: the page loads staged off-screen, where the iOS safe area reads zero)".
- NIT, the rule line of `ixian:copytext`: "Fully tested first" names the token and the length, not the base64url test (the head of the
  same comment and the summary of `decodeCopyPayload` name it). Mend: "a token of at most 16 ASCII digits; a base64url payload of at
  most NATIVE_COPY_MAX chars."
Recorded also: the rule list of `ixian:copytext` has 8 lines (a list).

**Round 4** (Damir permitted one more round in the work session: "Do another round if needed"; one fresh read-only reader, over the
commit "comments after review round 3", which mends the three sentences of round 3): **0 MAJOR, 0 MINOR, 1 NIT. CLEAN.** Each clause
of the three comments was checked against the code and is true; nothing was lost. The rule line of `ixian:copytext` did not take the
words that round 3 gave (they made the limit of the text a limit of the payload again): it names the token, the payload (base64url
that decodes to strict UTF-8) and the length of the decoded text. The C# file did not change after this round (SHA-256 below).
- NIT, recorded with the words of the mend, not mended: in the head of `applyPlatformPageChrome`, "the present of a preloaded page
  that pushes it" is true but the words can be read wrongly ("pushes" has another sense one sentence before). Mend: "after a preloaded
  page is presented by a push (PushAsync or PushModalAsync: the page loads staged off-screen, where the iOS safe area reads zero)".
- Not provable from the code, said by the reader and not a finding: "so PopAsync here would take the screen that the user sees"
  (`popPageAsync`) is a statement about MAUI at run time; the guard is correct in each case.

**Verdict: CLEAN at round 4. MAJOR per round: 1, 0, 0, 0. MINOR open: 0. One NIT on words is recorded, not mended. No reader found a
warning that is lost in the text of now.**

| File, as the last reader read it | SHA-256 |
|---|---|
| `Spixi/Utils/SpixiContentPage.cs` | `f32b0948805489f2837389df3b2db829bcc36490f0a92367e6b7b41ec901a371` |

Sub-agent tokens: 1,027,178 (round 1: 295,003 + 299,218 · round 2: 196,844 · round 3: 121,655 · round 4: 114,458); the target of the
prompt was 900,000 for three rounds.
