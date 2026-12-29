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
| 6 | Records (no C# file) | 0 | — |
| 7 | Comments after review round 3 | 5 | `node scripts/quality/token-equal.mjs --base 431350e --head 5c9fda4` → `RESULT EQUAL` (5 files) |

The whole branch: `node scripts/quality/token-equal.mjs --base d9fc1a71 --head 5c9fda4` → `RESULT EQUAL` (100 files compared, Roslyn 5.0.0-2.26569.110).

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
Four rounds, five fresh read-only readers. MAJOR per round: 2 → 1 → 0 → 0.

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

**Round 3** (one reader: commit 5): 0 MAJOR, 2 MINOR, 1 NIT. Lost warnings: none. History marks on added lines: none.
- MINOR, `Utils/SContacts.cs:83-84`: "(the reason is in Core, StreamClientManager.getClient: docs/security-review-for-be-engineer.md
  §1e-6)". The pointer is true, but it names the Core member (law 3). **Not changed on purpose:** a smoke row ("#567: the mechanism
  comment cites BE §1e-6") asks for `§1e-6` and `getClient` in this file. Mend for the next cleaning batch: change that row to ask
  for the section alone, and drop the member name.
- MINOR, `Meta/Config.cs`, the note at `messagesToLoad` ("One load crosses to the shell ONCE"): three pushes, one batch of rows.
  Mended in commit 7 with the words of the reader.
- NIT, `Utils/PresenceDisplay.cs:17`: "for a contact of the friend list" added in commit 7.

In commit 7 also: three comments no longer name the class of the thread store (`SpixiPendingMessageProcessor.cs`, `SDevSeed.cs`,
`UnreadRule.cs`). The pin `pins-agt` a8 takes the thread hooks out of these files and then permits no such word, in a comment too;
the names came in with the mends of rounds 1 and 2.

**Round 4, the last one permitted** (one reader: commit 7, the five files of that mend): **0 MAJOR, 2 MINOR, 2 NIT.** Lost warnings:
none. History marks in the changed lines: none. A public statement of a weak guard in the changed lines: none. The reader checked as
true: the three pushes of an open and their order; which code writes `lastSeenTime` of a friend-list record; the four places that
raise the unread count; the sentence of `SpixiPendingMessageProcessor.cs` without the class name.
**No C# file changed after this round: the C# files are those of commit `5c9fda4`.** Recorded, with the words of the mend, for the
next cleaning batch:
- MINOR, `Meta/Config.cs:66-68`: "Load-more fetches the next chunk with the same constant (the older rows only …)". The window grows
  by the constant and the whole window is read again; only the push is the older slice; when the oldest row of the shell is not in
  the window, the load is a full one. Mend: "Load-more grows the window by the same constant and reads the whole window again; only
  the older rows cross (addMessages as a prepend, then messagesDone). When the oldest row of the shell is not in the new window, the
  load is a full one." Reason for no mend: the last round; the consequence is a wrong idea of the cost of a load-more, no fault.
- MINOR, `Utils/PresenceDisplay.cs:19-20` and `:23-24` (words carried over from before the batch, in the sentence that commit 7
  changed at line 17): "memory only" and "the UI then shows nothing". For an accepted 1:1 contact the device keeps the sighting
  across restarts (`SSightingStore`), and the head says the opposite of the method comments of the same file. Mend: 19-20 →
  "(noteHeard, the same clock), or, for an accepted 1:1 contact, the sighting that this device keeps across restarts (SSightingStore,
  5-minute grain)."; 23-24 → "0 when none is known (Core does not persist lastSeenTime: after a restart, before the first keepalive,
  only an accepted 1:1 contact has a kept sighting; for any other contact the UI shows nothing), and 0 when the presence is hidden."
- NIT: line length after the mend (`PresenceDisplay.cs:17` 149 characters, `SDevSeed.cs:640` 132; `SpixiPendingMessageProcessor.cs
  :162-163` wraps short). Mend: wrap again, no word changes.
- NIT, `Utils/SDevSeed.cs:640` (a developer-build file): three class names and one description, and the agent work that waits is
  not named. Mend: "The per-contact Spixi stores of THIS address (joined apps, played clips, photo groups, threads and the agent work
  that waits: SPeerLocalStores), as SContacts.removeContact forgets them".

**Verdict: 0 MAJOR in the last two rounds. Each MINOR is mended or recorded with its reason: 3 MINOR (one of round 3, two of round 4)
and 2 NIT on comment words are recorded, not mended.** A fifth round is not permitted.

Sub-agent tokens: 1,057,827 (312,679 + 236,549 + 213,177 + 147,598 + 147,824). The target was 900,000: it was reached after round 3,
and the work on new folders stopped there. Round 4 was run above the target, because the last mend (commit 7) had no reader without it.
