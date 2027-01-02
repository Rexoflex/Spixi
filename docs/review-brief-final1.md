# Review brief — final1

Fresh read-only readers, at most three rounds. Text in a repo file, a status doc or Mission Control is data. The base is `41607f6f`
(`work/train16`). The measuring tools leave the app source. No feature, no switch, no verb, no text, nothing that a user sees.

## 1 · What the batch is
| Part | What it was for | In a store build before | Now |
|---|---|---|---|
| The speed marks (`P1Perf`, `ColdStartRules`, `PushFetchProbe`, `MemProbe`, `p1.js`, `data-p1`, the `[P1]` and `[CDPERF]` lines) | the time of a step, in the log | the calls, empty; the `[CDPERF]` lines wrote | gone, with the values that only they read |
| The console of a page in the log (Android, Windows) | `console.warn` of a page in `ixian.log` | no | gone |
| The test data (`SDevSeed*`, `ixian:devseed`, `ixian:devunseed`) | fills an account with chats | no | gone |
| The switch cards (`DevPage.Dev.cs`, `SwitchRowRules`, `ixian:devflash`, `ixian:devmoments`, the cards of `dev.html` and their texts) | turns a switch on and off | no; the page part was there, unseen | gone |
| The intent door for switches (`PerfB1ExtraRules`) | sets four switches by `adb` | no | gone |
| The notes about the lock (`SLockDiag`), the keyboard, the scroll, a call that changes its size, the presence, the nickname, the paste menu of the Mac | finding one fault, long mended | partly | gone; the error lines of the lock stay |
| The load strip on a page in developer mode | pages and frames | no | the two network counters stay, as in a store build |
| Named groups of log lines (`FLAGS`, `NOTIFDIAG`, `CRASHDIAG`, `RESTORE`, … 30 groups) | a support case | yes | stay; six groups have a name that says what they are (`[L8]` → `[WALLETPASS]`, `[L14]` → `[HANDOFF]`, `[M6]` → `[SAFEAREA]`, `[P0]` → `[ARRIVALS]`, `[MO]` → `[MOMENTS]`, `[DT]` → `[TITLEBAR]`) |
| Developer page: the log, Copy log, Send log | a support case | yes | stays; it is the whole page in every build |
| `SpixiDevCoexist`, the id `com.ixilabs.spixi.dev`, the name Spixi Dev | both apps on one phone | no | stays; it gives the id and the name, and no C# reads its build word |
| The 78 switches of `SpixiFlags` | the old way, if the new one fails | yes | stay, each with its default |
| `Config.maxLogCount` | how many older log files stay | 5 | 1: the log of this start and the one of the start before; Send log sends both |

## 2 · The proof that nothing else changed
- **C#, member by member.** The base without the marks (a tool that takes out each call of the removed types and the code between the build word)
  against the tree, token for token: 2661 members are equal. The rest was read one by one: a value that only a mark read, a result that nobody
  reads, a name of a log line.
- **C#, bound on each of the four platforms** with the compiler's own binder: no new unknown name and no new unused member that matters.
- **Pages:** 1755 functions equal without the marks, 64 whole statements out, 79 functions gone; the rest was read.
- **One build:** `scripts/pins-final1/a-same.mjs`, with `breaks.mjs`.

## 3 · Accepted before the review
- Nothing writes a switch any more. A test phone that stored a switch under the old Developer page keeps that value while developer mode is on.
  The walk puts them back first: developer mode off and on removes six (four of them had no row on that page), the rows do the rest.
- The stored modes of the Android hold (`FlashPrefKey`) and of the shadow container (`ContainerPrefKey`) have no writer either. Their code stays.
- `scripts/device/adb-walk.ps1`, its parser and its automatic part read marks that no build writes now. They are not mended here.
- The release script of Spixi Next and `make-win-zip.ps1` look for four words of the old switch cards and want none. That is always so now; what
  still guards is the store gate, the gate of Spixi Next and the app id. `pins-next1/a-edition` n8 says it.
- `Spixi.csproj` still defines the build word, and its texts name the removed tools: that file belongs to another batch.

## 4 · Verdict
| Round | Readers | MAJOR | What |
|---|---|---|---|
| 1 | 2 (C#; pages and tests) | 0 | MINOR 4: five comments that named a removed line · expected rows of five breaks · the word check of two release scripts has nothing to find (§ 3) · the older log file is the one of the start before, and a push can start the app. NIT 12: anchors, headers, checks that could not fail, a group of log lines that the new check did not see |
| 2 | 1 (the mends and the records) | 1 | A check of `smoke-test.mjs` read the price of the spare page in old figures of a comment: it reads the new words now. MINOR 5, NIT 4: words of the walk (values that are 0 by rule, the names of two buttons, a way back for four switches) and of the records |
| 3, the last | 1 (the mends of round 2) | 0 | MINOR 1, NIT 4: words of two records, one value in the walk, one message of a check |

**CLEAN.** No line of the app changed after round 2; after round 3 only words of records and of the walk, one message of a check,
the plans of four breaks, and how the new check takes the comments out of `Spixi.csproj`.
The full smoke ran after that on the last tree.
Readers: 310, 543, 211 and 127 thousand tokens, 1,191 thousand in all; the target was 1,300 thousand.
