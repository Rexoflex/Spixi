# Review brief — clean10 (clean C# for the reviewer: the comments of the chat page)

Branch `work/clean10`, from `work/bub2` @ `75752018`. For whom: the backend engineer, who reads our C# for the first time. He knows his own old code;
he does not know our batches, rounds, walks or decision numbers.
The batch changes only how `Spixi/Pages/Chat/SingleChatPage.xaml.cs` and one block of `SingleChatPage.Seen.cs` READ. Not one code token changes.

## 1 · The laws of the batch
1. The behaviour does not change: every commit that touches a C# file is WORDS only (comments and white space), proved by the token stream.
2. Inherited code (the fork point is `0e85a4b8`) stays as it is: no comment that stands in the fork's file was changed.
3. A comment says what the code does, why, and the one warning that stops the next person from a real fault. No history: no batch, round, walk,
   date, name, star or decision number. A comment about code that is gone goes out. The repo is public: a comment never says which fault a guard answers.
4. A new comment is compared with the code (the page script too where it is named). An old comment is not a fact.
5. The lines that hold a hook of the agent chat, of the threads or of "working" (`SAgentChat.…`, `SThreads.…`, `SAgentWork.…`, `SLastMessage.…`
   and the seen-gate hooks) are not touched, nor the comment at their end: `scripts/pins-ag1/undo.mjs` takes them out by their exact text. The
   line `SAgentWork.opened(friend); askCapabilitiesOnce();` of `onLoad` keeps its comment (another branch changes that line).

## 2 · The commits and their proofs
Proof of a WORDS commit, from the repo root: `node scripts/quality/token-equal.mjs --base <rev> --head <rev>` → `RESULT EQUAL` (Roslyn 5.0.0-2.26569.110).

| # | Commit | Kind | Proof |
|---|---|---|---|
| 1 | `3266a6a9` the open and the verb chain, a map of the file at the class head | WORDS | base `75752018` → `RESULT EQUAL` |
| 2 | `fb1bb9f2` load-more and `onLoad` | WORDS | base `3266a6a9` → `RESULT EQUAL` |
| 3 | `06535a7e` sending, files, photos, the automatic download | WORDS | base `fb1bb9f2` → `RESULT EQUAL` |
| 4 | `a9ca123c` payments, apps, rooms, the message actions | WORDS | base `06535a7e` → `RESULT EQUAL` |
| 5 | `594bc980` the message list, the rows, the status pushes | WORDS | base `a9ca123c` → `RESULT EQUAL` |
| 6 | `373a59b7` previews, the viewer, voice, the tick | WORDS | base `594bc980` → `RESULT EQUAL` |
| 7 | `14265b06` `SingleChatPage.Seen.cs`: one block | WORDS | base `373a59b7` → `RESULT EQUAL` |
| 8 | `c13965d4` the pins that read comment words of the page | scripts only | the pin modules that name the page pass; see § 3 |
| 9 | `c0652062` the mends of review round 1 (70 comments) | WORDS | base `c13965d4` → `RESULT EQUAL` |
| 10 | `92b4b69e` the two hashes and the line count of § 3 | scripts only | the pin modules pass |
| 11 | `b22145a1` the mends of review round 2 (three comments) | WORDS | base `92b4b69e` → `RESULT EQUAL` |
| 12 | `e87a3902` the hash and the line count | scripts only | the pin modules pass |
| 13 | `029ad099` the mends of review round 3 (two comments); one tail put back as it was in the base | WORDS | base `e87a3902` → `RESULT EQUAL` |
| 14 | `c3bae2ff` the hash and the line count | scripts only | the pin modules pass (77 modules, 732 rows) |

The whole branch: `--base 75752018 --head <head>` → `RESULT EQUAL` (2 files: 46,250 and 946 tokens).

## 3 · The pins that read words of a comment (rule unchanged, the anchor is new)
| Pin | Before | Now |
|---|---|---|
| `pins-histcs/a-path`, `b-lines`: the end of the load-more region | the first words of the comment above `HistoryAnchor`, with history marks | the first words of the same comment as it is now |
| `pins-histcs/a-path`: the lines that load-more added to `loadMessages`, `insertMessage` and `UiBatch` | each carried the tail mark `★ histcs` | each tail comment begins with `load-more:` (the same 20 lines; the frozen hash of their code is unchanged) |
| `pins-histcs/a-path` `onLoadMoreBody`; `pins-honesttick/b-cs` `scp` and the line count | hashes of raw text with comments | re-based after a look at the diff (comments only) |
| `pins-s6b/cs` and two rows of `smoke-test.mjs` | asked for the history words of the caps comment and of the argument comment | ask for the true sentence of each comment as it is now; the old markers must still be gone |
| one row of `smoke-test.mjs` (the member count of a group) | found its place by a history word of a comment | finds it by the `else if` of the group branch |
| `pins-honesttick/breaks-b` r2, `pins-revfix4/breaks` `cs-clear-first` | the `find` held old comment words | the `find` holds the words as they are now |

## 4 · Not done, and why
- A line with two statements is not split: the code line count stays equal, and the pins and their deliberate breaks hold many such lines by
  their raw text. The tag at the end of such a line is gone; its reason stays.
- The hook lines of law 5 keep the history marks in their tail comments (six lines). The join of the agent sessions cleans them.
- One more tail keeps its mark: the line with `File.SetLastWriteTimeUtc(dest, …)`. `gate-diff` reads a changed line with a file write as a new
  file write and asks for a gate row; the line is byte-equal to the base, so `gate-diff` says 0 items.
- `SingleChatPage.MediaOrigin.cs` and the other partial files are not cleaned (one history word stays in `MediaOrigin.cs`): the token target.
- Some section heads are longer than six lines (they hold the order of a whole part). No sentence in them is false.
- The page is not compiled in the cloud. No code token changed; the first compile is the Windows job of the CI.
- The line numbers of `docs/be-review-pack` for this file are those of an older tree (not changed, as ordered).

## 5 · Verdict
**CLEAN at round 4, the last permitted round.** Six fresh read-only readers (Claude Fable 5.2, high effort, no other model). The question of each:
which comment says something that the code does not do, and which warning was lost?

| Round | Readers, scope | MAJOR | MINOR | NIT | What was done |
|---|---|---|---|---|---|
| 1 | three, by line band, on `c13965d4` | 0 | 28 | 22 | mended in `c0652062`; the length of some section heads is recorded (§ 4) |
| 2 | one, over the mends, on `92b4b69e` | 1 | 1 | 1 | mended in `b22145a1` |
| 3 | one, over that mend, on `e87a3902` | 0 | 2 | 0 | mended in `029ad099` |
| 4 | one, over that last mend, on `c3bae2ff` | 0 | 0 | 0 | nothing; no file of the app changed after this reader |

- The MAJOR of round 2: a mend of round 1 had cut the reason from the comment above the 1:1 test of `onLoad` (the lock of a pending contact).
  The reason that I put back was the one of an old note in the page script. Round 3 showed that the script does not do that any more from that
  place, so the comment joined two true statements into a cause that is not there. The comment now gives the reason that the code has: the lock
  hides the message field and shows the strip of a contact request, which is for a person; `updateScreen()` has the same test.
- The other finding of round 3: the tail in `pushVoiceRecLevel` named one of three ways in which a recording ends; it names none now.
- The app files as the last reader read them: `git diff c3bae2ff <head> -- Spixi src` is empty.
- Cost: 1,211,527 sub-agent tokens (round 1: 285,719 + 283,318 + 276,622; round 2: 178,491; round 3: 94,557; round 4: 92,820). The target was
  1.0 million. It was passed at the end of round 2; rounds 3 and 4 were run because the comment of round 2 could not stay as it was.
- Checks on the last tree: `token-equal` `RESULT EQUAL` for the whole branch · CSH `pass=1583 fail=0` · app C# code lines 68,803 (equal) ·
  switches 77 · `size-check` PASS · `gate-diff` 0 items · `bridge-contract` 202 verbs equal · `isolation-check` OK · `cs-syntax-check` clean ·
  the MSBuild harness held · the full smoke: see the status log.
