# Review brief — clean9 (clean C# for the reviewer: the comments of the home page)

Branch `work/clean9`, from `work/bub2` @ `75752018`. For whom: the backend engineer, who reads our C# for the first time. He knows his own old code; he does not know our batches, rounds and walks.
The batch changes how `Spixi/Pages/Home/HomePage.xaml.cs` READS. It changes no code token.

## 1 · The laws of the batch
1. The behaviour does not change. Only comments and blank lines change; `node scripts/quality/token-equal.mjs` proves it for each commit.
2. Inherited code and inherited comments (the fork point is `0e85a4b8`) stay as they are.
3. A comment says what or why, never history: no batch, round, walk, date, name, star or decision number. The repo is public: a comment does not say which fault a guard answers, and not that a guard is missing or weak.
4. Each block: what the code does, why it is so, and the one warning that stops the next person from a real fault; at most 6 lines. A block about code that is gone is removed. A sentence that says why one line stands before another one stays.
5. An old comment is not a fact. Each new comment is compared with the code, also with the code of the page (`src/shells/home.html`, `src/components/`) and of Ixian-Core at its pin.

## 2 · The commits and their proofs
| # | Commit | Kind | Proof (run it from the repo root) |
|---|---|---|---|
| 1–7 | `bafc95eb` … `78fea3f6`: `HomePage`, comments by line band, in the order of the file | WORDS | `node scripts/quality/token-equal.mjs --base <parent> --head <commit>` → `RESULT EQUAL` for each |
| 8 | `72d4070f`: a map of the file at the class head; `EmptyDetail`: one comment | WORDS | the same |
| 9–11 | `a65d18ea`, `c62b2e0a`, `7f0dbf55`: the comments after review rounds 1, 2 and 3 | WORDS | the same |
| 12 | Two checks find their place by the code beside it (a comment word was the anchor); one stored hash of the file with its comments | scripts only | the rows and pins that name the file; the breaks of § 4 |

The whole branch: `node scripts/quality/token-equal.mjs --base 75752018 --head HEAD` → `RESULT EQUAL` (2 files; `HomePage.xaml.cs` 25,599 tokens, `EmptyDetail.xaml.cs` 204).
`HomePage.xaml.cs`: 7,208 → 5,878 lines; comment lines 2,509 → 1,178; code lines 4,368 before and after.

## 3 · What was not touched, and why
- The nine lines that hold a hook of the agent chat, of the threads or of "working" (a statement at the end or at the start of an older line): `scripts/pins-ag1/undo.mjs` takes these hooks out by their exact text. These lines keep their comments; three of them keep a history mark at their end.
- Three comments keep their old words, because a check of `scripts/smoke-test.mjs` reads them: `// and fall through: the rest of this tick still runs while we wait` (the end of a slice), `// never answered yet — keep the edge, re-check next tick`, and the measured numbers in the comment of `CHAT_SPARE_ENABLED`.
- `HomePage.Threads.cs` has one comment with no history: not changed.
- The line numbers of `docs/be-review-pack` for this file are those of an older tree: not changed.
- The file is not compiled in the cloud. Its first compile is the Windows job of the CI at the next join.

## 4 · Checks moved, rules unchanged
| Check | Before | Now | Break by hand (in a copy of the tree) |
|---|---|---|---|
| `smoke-test.mjs`, the row of the spare chat switch | the comment was found by a word in it | the comment is the one block comment that stands directly before the constant | one number of the trade taken out → red; a second comment between the block and the constant → red |
| `pins-fixb1/d-divider`, key `d1Block` | the block started at its comment | the block starts behind the statement before it in the constructor | a statement put in before the block → red (a statement there was not seen before) |
| `pins-renewkeys/b-cs`, key `b2` | the hash and the line count of the file with its comments | the new values | `node scripts/pins-renewkeys/breaks-a.mjs p1 p2 p3 p4` → 4 of 4; `p2` edits the new comment |

The break suites that edit this file, with the ids of those breaks, all as planned: `pins-ag1/breaks-a` (s2, s15–s18), `pins-ag2/breaks-a` (s4, s7), `pins-ag3/breaks-a` (s5, s8), `pins-ag4/breaks` (c-row), `pins-bub2/breaks` (a-space-before-the-code), `pins-macshare/breaks` (o4, f1), `pins-pushfreeze/breaks` (w1g), `pins-revfix12/breaks` (r3b).

## 5 · Verdict
Readers: fresh, read-only; one question: "which comment says something that the code does not do, and which warning was lost?" They had the tree, the old text of each comment beside the new one, and Ixian-Core at its pin.

| Round | Readers | Scope | MAJOR | MINOR | NIT |
|---|---|---|---|---|---|
| 1 | 2 | the whole file, split at `getFriendMessageHelper` | 1 | 18 | 10 |
| 2 | 1 | the mend of round 1; the old texts of lines 1858–2702 again; six statements that round 1 had not compared with their source | 0 | 8 | 6 |
| 3 | 1 | the mend of round 2 | 0 | 1 | 3 |
| 4, the last | 1 | the mend of round 3 | 0 | 0 | 3 |

**Round 1.** MAJOR: a sentence of the new map at the class head gave a rule on the order of the branches of `onNavigating` for ALL our words that carry data. It holds for six of them; the sentence now names the six. MINOR, mended: sentences that the rewrite took from the old comment as a fact (a language change "builds a second HomePage": it reloads the shell; `LaunchPage` "writes the preference at the restore": it removes it; "nothing writes the copy of the last message again when a reaction arrives"; the pushes "are dropped" for a page that is not loaded: they wait in a queue); sentences that said more than a test gives (which ticks of a notification link are "blocked"; what the two unread totals share; "two callers" of `loadApps`: four); one warning that was lost with a comment that stood at the wrong place ("do NOT pop" at `onShellContactRequest`), now at its function. No other warning of weight was lost.
**Round 2.** No MAJOR. Six of the eight MINOR points stood in the mends of round 1 (the rule of the map still covered two words more than it holds for; the map had lost "scripts read some of these lines"; "read one time for each process" for a field of the instance; the copy of the last message; the unread totals; the answer of the cover hand-off). Two more: `pushPageLoaded` does not refuse a second target, it replaces the one that is staging; the mute test is "has botInfo", not the kind of the friend. Mended.
**Round 3.** No MAJOR. One MINOR in the mend of round 2 (the cover hand-off: a land on a tab sends its own answer, so the backstop is not the common case) and three NIT. Mended.
**Round 4, the last.** 0 MAJOR, 0 MINOR, 3 NIT: **CLEAN.** No file changed after this round. The two C# files are as the reader read them (SHA-256): `HomePage.xaml.cs` `99014317aec2ef56980ca33d650761e88fe4be2b218b7991e8e4e9177424fbbd` · `EmptyDetail.xaml.cs` `271aea46f12cc2447bee48072438724f644a50d860f0623595a3ce89486a4de0`.
Recorded, not mended, with the words of the mend (for the next cleaning batch or the join):
- NIT, `landOnTab`: "(the three tab ids of the shell and `contacts`)". The id map of the shell has four ids; `account` is not in the set. Words: "`id` is one word of a FIXED set (`chats`, `wallet`, `apps`, `contacts`; not `account`)".
- NIT, `landOnTab`: "the warning says only "other"". The warning is a fixed text that holds "other" in the place of the value. Words: "the warning has fixed words ("other" in the place of the value)".
- NIT, the map, item 1: "(rows, avatars)" is true and less full than it can be. Words: "the latches of what this document got (app/wallet rows, avatars), pane widths."

What the readers did not do: compile or run the app; check the platform statements (the display record of WinUI, the gesture events) against a device.
Cost: sub-agents 1,024,898 tokens (243,970 + 284,677 + 230,001 + 170,621 + 95,629); the target was 1,000,000.
