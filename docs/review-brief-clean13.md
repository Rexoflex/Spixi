# Review brief — clean13 (clean C# for the reviewer: `Node`, `SpixiFlags`, `StreamProcessor`)

Branch `work/clean13`, from `redesign/frontend` @ `a1bc6b2c`. For whom: the backend engineer, who reads our C# for the first time. He knows his own
old code; he does not know our batches, rounds, walks or decision numbers.
The batch changes only how three files READ: `Spixi/Meta/Node.cs`, `Spixi/Utils/SpixiFlags.cs`, `Spixi/Network/StreamProcessor.cs`. Not one code token
changes. `StreamProcessor.PushServer.cs` and `StreamProcessor.Avatar.cs` had no history in their comments and are not changed.

## 1 · The laws of the batch
1. The behaviour does not change: each commit that touches a C# file is WORDS only, proved by the token stream.
2. The comments of the fork's files (fork point `0e85a4b8`) stay as they are.
3. A comment says what the code does, why, and the one warning. No history. The repo is public: a comment never says which fault a guard answers.
4. A new comment is compared with the code of both sides, Core and the page script too. An old comment is not a fact.
5. For a switch: what ON does, what OFF does, at most 4 lines. The word in the log and the key do not change.
6. The lines with a hook (`SAgentChat.…`, `SThreads.…`, `SAgentWork.…`, `SLastMessage.…`, `SAvatarHeal.…`) are not touched, nor the comment at their
   end, nor the first words of the class comments that `scripts/pins-ag1/undo.mjs` looks for.

## 2 · The proof
`node scripts/quality/token-equal.mjs --base <rev> --head <rev>` → `RESULT EQUAL` (Roslyn 5.0.0-2.26569.110) for each of the three commits and for the
branch against `a1bc6b2c` (3 files).

| File | Lines | Comment lines (whole lines) |
|---|---|---|
| `Meta/Node.cs` | 1,624 → 1,275 | 526 → 177 |
| `Utils/SpixiFlags.cs` | 1,499 → 1,472 | 300 → 273 (and 29 tails of the keys are gone) |
| `Network/StreamProcessor.cs` | 1,800 → 1,519 | 491 → 209 |

## 3 · The pins (no rule changed)
| Pin | What changed |
|---|---|
| `pins-histcs/a-path` | the first words of the two block comments by which it finds the blocks of `HistcsFlags` and `LockbFlags`; `flagsRest` re-based |
| `pins-lockb/b-csharp` | the first words of the comment of `LockbFlags`; `flags` re-based |
| `pins-fixb1/g-sparekeep`, `pins-honesttick/b-cs`, `pins-pushoff/a-cs` | the hash of raw text with comments re-based (`FLAGS_FROZEN`, `flags`, `Node.cs`); the line count `SP_LINES` |

## 4 · Not done, and why
- History words in log lines and exceptions (`#574`, `#584`, `SND-1`, `F5-1 race`): they are code tokens, and walk scripts read log words.
- Some comments of `Node.cs` (the stop, the pause, the fetch gate) stand in lines of more than 150 characters. They have no history; not wrapped.
- The names of rule files and log words that carry a batch name (`histcs`, `lockb`, `S16PassRules`) stay: pins and docs name them.
- The three files are not compiled in the cloud. No code token changed; the first compile is the Windows job of the CI.

## 5 · Verdict
**CLEAN at round 3.** Fresh read-only readers with one question: which comment says something that the code does not do, and which warning was lost?

| Round | Scope | MAJOR | MINOR | NIT |
|---|---|---|---|---|
| 1 | `Node` with `SpixiFlags` · `StreamProcessor` | 1 | 19 | 9 |
| 2 | the mends of round 1 (32 comments) | 1 | 1 | 0 |
| 3 | the mends of round 2 (two comments) | 0 | 0 | 3 |

- Round 1, MAJOR: a comment said that a bot room keeps its messages on its default channel. A room only opens there; it can have several channels.
- Round 2, MAJOR: a mend had made the sentence about the callers of the push fetch general; it names again the two callers that it is true for.
- Round 3, three NIT on words, recorded and not mended (no change after the last reader): "the two can run at the same time" could stand in the
  comment of `pushFetchLock`; in the comment of `S20G`, "with both" could be "ON or OFF", and "the stash" could name `LaunchPage.putInPlace`.
