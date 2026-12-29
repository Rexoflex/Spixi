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
| 4 | Comments after review round 1 | 42 | `node scripts/quality/token-equal.mjs --base c601a1a --head badb1f9` → `RESULT EQUAL` |
| 5 | Comments after review round 2 | 10 | `node scripts/quality/token-equal.mjs --base badb1f9 --head 93fe8ea` → `RESULT EQUAL` |

The whole branch: `node scripts/quality/token-equal.mjs --base d9fc1a71 --head 93fe8ea` → `RESULT EQUAL` (100 files compared, Roslyn 5.0.0-2.26569.110).

Pins: the whole-file hashes of nine C# files (eleven places in five pin scripts) have their new value, each with a note on its line (`pins-defaultsb/a-defaults`,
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
Three rounds, four fresh read-only readers. MAJOR per round: 2 → 1 → 0.

**Round 1** (two readers: `Utils`; the other folders): 2 MAJOR, 16 MINOR, 21 NIT. MAJOR: the head of `SpareKeepRules.cs` said "opt-in"
for a switch that is on by default; `SpixiPendingMessageProcessor.cs` said that a 1:1 chat is always on channel 0 (a thread is not).
MINOR: warnings that the shorter comments no longer gave (the order of `leaveGroup`; a sent file is never listed for the purge; no
sound behind a once-per-transaction guard), sentences that were carried over and are not true (the callers of `startCycle`, where
the photo groups are stored, the snapshot in `removeAllApps`), comments that said what a guard does not cover. All mended in commit 4,
but: the word "today" in six blocks that the batch did not change, and the sentence above `TransferManager.cs:893` (a block that the
batch did not change).

**Round 2** (one reader: commit 4, and five heads that name Ixian-Core): 1 MAJOR, 4 MINOR, 7 NIT. MAJOR: the note at
`Config.messagesToLoad` said that a chat open sends one call for each message (the base text, carried over); a load is one batch.
MINOR: a sent row can also name the app's own copy in `Sent/`; four sites raise the unread count, not three; Core sets `lastSeenTime`
too; the cases in which Core's group send throws. All mended in commit 5. In commit 5 also: `SContacts.leaveGroup` names the section
of the backend ask and the Core member (a smoke row asks for both words).

**Round 3, the last** (one reader: commit 5): **0 MAJOR, 2 MINOR, 1 NIT.** Lost warnings: none. History marks on added lines: none.
No C# file changed after this round: the C# files are those of commit `93fe8ea`. The findings are recorded here, with the words of
the mend, for the next cleaning batch:
- MINOR, `Utils/SContacts.cs:83-84`: "(the reason is in Core, StreamClientManager.getClient: docs/security-review-for-be-engineer.md
  §1e-6)". The pointer is true, but it names the Core member, and so the fault that the order answers (law 3). Not changed on
  purpose: a smoke row ("#567: the mechanism comment cites BE §1e-6") asks for `§1e-6` and `getClient` in this file. Mend: change
  that row to ask for the section alone, and drop the member name.
- MINOR, `Meta/Config.cs:62-64`: "One load crosses to the shell ONCE: clearMessages, addMessages … and messagesDone". These are three
  pushes; only the rows cross in one batch; a load-more sends no `clearMessages`. Mend: "An open sends all its rows to the shell in
  ONE batch, between two more pushes: clearMessages, addMessages (one JSON batch with every row), messagesDone. … Load-more fetches
  the next chunk with the same constant (the older rows only: addMessages as a prepend, then messagesDone)."
- NIT, `Utils/PresenceDisplay.cs:17-18`: add "for a contact of the friend list" (Core also sets `lastSeenTime` on its temporary
  record of an incoming connection, which is never shown).

**Verdict: 0 MAJOR in the last round. The last round is not clean in the strict sense: 2 MINOR and 1 NIT on comment words are
recorded, not mended.** A fourth round was permitted; it was not run, because the token target was reached.

Sub-agent tokens: 910,003 (312,679 + 236,549 + 213,177 + 147,598). The target was 900,000.
