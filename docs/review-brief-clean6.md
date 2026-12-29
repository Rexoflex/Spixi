# Review brief — clean6 (clean C# for the reviewer: comments of the small files)

Branch `work/clean6`, from `work/train12` @ `d9fc1a71`. For whom: the backend engineer, who reads our C# for the first time.
The batch changes COMMENTS only. It must not change what the app does: no code token changes.

## 1 · The laws of the batch
1. The behaviour does not change: not one code token (proof: § 2).
2. Inherited code (the fork point is `0e85a4b8`) stays as it is: no line of the fork is changed or removed.
3. A comment says what or why, never history: no batch, round, walk, date, name, star or decision number. A warning that stops
   the next person from a real fault stays. The repository is public: a comment never says which fault a guard answers, and
   never that a guard is missing or weak.
4. Only a comment block that held a history mark is changed. A block that was good stays as it is.
5. Every step has a proof.

## 2 · The commits and their proofs
| # | Commit | Files | Proof (run it from the repo root) |
|---|---|---|---|
| 1 | `Utils` | 73 | `node scripts/quality/token-equal.mjs --base d9fc1a71 --head 7c9c7c1` → `RESULT EQUAL` (73 files) |
| 2 | `Meta` | 16 | `node scripts/quality/token-equal.mjs --base 7c9c7c1 --head e1f86dc` → `RESULT EQUAL` (16 files) |
| 3 | `Network`, `Data`, `MiniApps`, `VoIP`, `Interfaces` | 12 (11 after commit 4) | `node scripts/quality/token-equal.mjs --base e1f86dc --head c601a1a` → `RESULT EQUAL` (12 files) |

Pins: eleven whole-file hashes in five pin scripts have their new value, each with a note on its line (`pins-defaultsb/a-defaults`,
`pins-fixb1/a-confirm`, `pins-fixb1/d-divider`, `pins-fixb2/g-aurora-ring`, `pins-honesttick/b-cs`). No pin rule changed.

## 3 · What the reader is asked
One question: **which comment says something that the code does not do, and which warning was lost?**
- A NEW or reworded sentence is compared with the code of both sides (C#, and the page's JavaScript where the comment names it),
  and with Ixian-Core where the comment names Core. An old comment is not a fact: a sentence that was carried over can be false too.
- A warning that the old comment gave and the new one does not give is a finding when the next person can make a real fault
  without it. A deleted fault story is not a finding (law 3).
- A new comment that says which fault a guard answers, or that a guard is missing or weak, is a finding (law 3).
- Grades: MAJOR = a comment says what the code does not do, in a way that leads to a wrong change · MINOR = an unclear or
  incomplete sentence, a lost warning · NIT = words.

## 4 · Not changed, and why
- `SContacts.cs`: three lines keep two statements (`SChatPrefs.forgetAgent(…); SChatPrefs.setFavorite(…);` two times, and
  `SAgentWork.forget(…); if (…)`). `scripts/pins-ag1/a-cs.mjs`, `scripts/pins-ag4/breaks.mjs` and the tool `scripts/pins-ag1/undo.mjs`
  read these lines by their exact text.
- `Utils/P1Perf.cs`, `Utils/ColdStartRules.cs`, `MauiProgram.cs`: `pins-coldstart1/a-lines` freezes their text and the exact
  tail of each cold-start mark.
- `Lang/SpixiLocalization.cs`: a smoke row reads the words of its comments.
- `Network/NetworkProtocol.cs`: `pins-memlean/c-invskip` holds a hash of the file; its two marked lines stay (the file is at its base text).
- `Meta/Config.cs`: the note above `maxLogCount` stays (a smoke row reads its marker).
- `Platforms/` and `Spixi-PushService/`: not done in this batch.

## 5 · Verdict
(written after the last round)
