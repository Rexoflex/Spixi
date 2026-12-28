# Review brief — clean1 (clean C# for the reviewer: the first files)

Branch `work/clean1`, from `work/train11` @ `94388f93` (its later commit `348f143e` is merged in). For whom: the backend engineer, who reads our C# for the first time.
The batch changes how the code READS. It must not change what the app does, with one stated exception (§ 2, row 2).

## 1 · The laws of the batch
1. The behaviour does not change: no text on the screen, no log line that a pin or a walk script reads, no order of two effects, no bridge word.
2. Inherited code (the fork point is `0e85a4b8`) stays as it is; only our lines move, and inherited lines only where our own change went into them.
3. A comment says what or why, never history. A warning that stops the next person from a real fault stays.
4. One form; what it replaces goes out in the same commit.
5. Every step has a proof. Two kinds of commits, never mixed: WORDS (comments and layout only) and CODE.

## 2 · The commits and their proofs
| # | Commit | Kind | Proof (run it from the repo root) |
|---|---|---|---|
| 1 | `BackupPage`: comments | WORDS | `node scripts/quality/token-equal.mjs --base 94388f93 --head 278fccb1` → `RESULT EQUAL` (2,120 tokens) |
| 2 | `BackupPage`: the wait before the alert of a failed backup ends after 15 minutes | CODE, **behaviour changes on purpose** | Before: the wait had no end (no page, the app lock, or a native question open). Now: after 1,800 waits of 500 ms (15 minutes; more when the app does not run) the alert is dropped with one fixed log line; the page then shows what is stored. Pin `pins-revfix10/a-cs` keys `alertWaits`, `alertEnds`; breaks `s1d`, `s1g` of `pins-revfix10/breaks.mjs` |
| 3 | `SPeerRows`: one class behind `SAppDeclines`, `SAppJoins`, `SVoicePlayed` | CODE | `node scripts/pins-clean1/storetrace-run.mjs --old 94388f93 --breaks` → 330 rows equal, 8 breaks seen. Tests `scripts/csh/PeerRowsTests.cs` (3). The pin of the local-only stores moved: `pins-s9/a3-wiring` |
| 4 | `ContactDetails`: comments | WORDS | `node scripts/quality/token-equal.mjs --base 9976319a --head 8fcccd7d` → `RESULT EQUAL` (6,130 tokens) |
| 5 | `ContactDetails`: the work of 18 words moved out of `onNavigating` into named methods | CODE | `node scripts/pins-clean1/dispatch-run.mjs --old 94388f93 --breaks` → `BODIES EQUAL`, `DISPATCH EQUAL` (82,180 rows), 8 breaks seen |
| 6 | `ContactDetails`: each method gets the text of its word from the branch (nine methods cut the address a second time before); three names say which word they answer; pin `pins-clean1/a-chain` | CODE (after round 1) | the same `dispatch-run` → `BODIES EQUAL` (the first statement of before, `string x = <cut>;`, is the argument), `DISPATCH EQUAL`, 10 breaks seen. `node scripts/pins-clean1/breaks.mjs` → 17 of 17 (7 of the chain pin, 10 of the pins that read a method) |
| 7 | `BackupPage`, `ContactDetails`, the three sets: comments after round 1 | WORDS | `node scripts/quality/token-equal.mjs --base 5f48043d --head 96275746` → `RESULT EQUAL` (6 files) |
| 8 | `pins-clean1`: the proof passes a cut that left a `try` only where it cannot throw; the chain pin counts every call and states its limit | scripts only (after round 2) | `dispatch-run` → 11 breaks seen; `breaks.mjs` → 18 of 18 |
| 9 | `BackupPage`, `ContactDetails`, the sets: comments made exact and shorter | WORDS (after round 2) | `node scripts/quality/token-equal.mjs --base eab24eae --head 480bef33` → `RESULT EQUAL` (4 files) |

What each CODE proof holds, and its limits, stands at the head of its script.

## 3 · What the tables say
- **The three sets (commit 3).** The same 330 calls against the classes of `94388f93` and of the work tree give the same answers, the same calls to the
  preferences, the same stored strings and the same log lines: every member with empty and null arguments, the hex case, peers with a shared start, a
  restart, a wipe, values and a file of an older version, the cap, and a store that fails. The key, the place (preferences for the declined rows, the
  local-only file for the other two) and the stored string of each set are unchanged. New: `SAppDeclines.resetCacheForTest()` (tests only).
- **The page's words (commit 5).** The 28 tests of the chain and their order are unchanged, token for token; so are the head and the tail of
  `onNavigating`. 10 branches are as before. 18 branches are now one call; the body of the called method has the tokens of the branch of before, and where
  the branch began with `string x = current_url.Substring("<the word>".Length)…;` that statement is the argument of the call (commit 6). Two
  bodies lost a statement `e.Cancel = true;` that stood before a `return` (`ixian:chat`, `ixian:txdetails:`): `e` is not in reach of the method, and
  the same statement stands at the head of `onNavigating`. No other member of the class changed.

## 4 · Not done, and why
- `BackupPage`: one answer for a backup that was not made (in place of the static flag `backupThrew` and `alertBackupRefused(page)`) needs a change of
  three lines in `SettingsPage.xaml.cs`, a file of another running session. It is a row of the plan.
- `ContactDetails` as a table of words: built and proved in this session, not taken. The verb contract check (`scripts/quality/bridge-contract.mjs`)
  reads a test of the address in a branch; a table row is a shape that it does not know. The chain with named methods keeps the contract file equal.
- The pages are not compiled in the cloud. The harness compiles `SPeerRows.cs` and the three set classes; `BackupPage` and `ContactDetails` are
  parsed (`cs-syntax-check`) and their first compile is the Windows job of the CI.

## 5 · Verdict
**Round 1** (two fresh read-only readers). (a) "find one input where before and now differ": 0 MAJOR, 2 MINOR, 3 NIT. No input found (the reader also
ran its own 60,040 random rows on the three sets: equal). MINOR: the pins whose spans moved into the methods no longer held the link from the word to
the work → `pins-clean1/a-chain` and its breaks; the pin of the local-only stores passed with the flag not kept → `pins-s9/a3-wiring`. NIT: the
dropped `e.Cancel` was matched as text → as a statement before a return, and "behind the chain" is checked; "15 minutes" counts waits → the words.
(b) "the backend engineer, first read": 2 MAJOR, 15 MINOR, 26 NIT. MAJOR: a new comment said "the page keeps the date of before", which is false for
a failed save that took the older file (the date is removed) → the three comments of `BackupPage`; the reason of the local-only store (the entries name
peer addresses) was lost → `SPeerRows` and the three sets say where each is kept and why. The MINOR and NIT findings on comments are in commit 7; the
second cut of the address and the pair of names are commit 6.
Recorded, not changed, with the reason:
- Four lines hold more than one statement (the fields and the reset of the agent chat, `SAgentChat.onVerb` on the line of the `ixian:back` test).
  `scripts/pins-ag1/undo.mjs` takes these hooks out by their exact text for the older pins, and that tool belongs to a running session: a row of the plan.
- Rule classes named after a batch (`S9FixRules`, `FixB3ChatInfoRules`): the comments now say what each one gives; new names are a row of the plan
  (after the backend engineer's review: the review pack names them).
- `ask…` asks only with the switch on; `onUserDefinedNick` is the one method with `on`: names kept (the switch code goes at stage 2).
- `AlertWaitMs` stays where the constants of the class stand; it has a comment now.
- `git blame -w` gives two inherited tests of the chain to this batch (their bodies moved; the text of the tests is the same).

**Round 2** (one fresh read-only reader, over commits 6 and 7): 0 MAJOR, 5 MINOR, 8 NIT. No input found where before and now differ. MINOR: the
proof said EQUAL for a cut that stood inside a `try` with only a note to read it → it now passes that case only behind the ordinal test of the same word,
where the cut cannot throw (commit 8); the chain pin does not see a test BEFORE the branch of a word → stated as its limit (the older pins had the same
gap; `dispatch-run` sees it); three comments said less than the code (whose setting hides a presence; the two causes of a date with no address; where
the declined rows are kept, which now stands in neutral words) → commit 9. NIT: mended in commits 8 and 9, but one: the note that a write of Ixian-Core
outside its lock would end a wait stays (it is a note for the owner of Core).
Found by the lead in the same pass: two comments of `BackupPage` said that the page says "Backed up" at the tap. That was true before the batch `agt`;
the page now claims nothing at the tap and gets the stored date at each end (`src/components/settings-backup.js`). Mended in commit 9.
Commit 9 also makes 16 comments of `ContactDetails` shorter (the rule of the five shared-item words stands one time). Round 3 lists what the shorter
words no longer say.

**Round 3, the last** (one fresh read-only reader, over commits 8 and 9): **0 MAJOR, 2 MINOR, 8 NIT.** No input found where before and now differ;
the rule for a cut that left a `try` held against nine changed pairs of the reader. No code file changed after this round: the six C# files are as the
reader read them (SHA-256 below), and the scripts too. The findings are recorded here, with the words of the mend for the next cleaning batch:
- MINOR, `ContactDetails.xaml.cs`, the note above `SingleChatPage.canPlaceCall(friend)` in `onLoad`: it says that `isGroup` is set once, and the money
  test 13 lines below uses `!isGroup` with no word that this is meant. The words that were cut: "The money test below keeps `isGroup` on purpose; see
  its note." Mend: put that sentence back, and "on the network thread" behind "a bot room".
- MINOR, `BackupPage.xaml.cs`, `alertBackupFailed`: "The page has the stored date from the end of the save" is not true when Android started the app
  again behind the picker (no page is there at that end; a page reads the date when it loads). Mend: "a page shows the stored date (pushed at the end
  of the save, read at its load)".
- NIT: the chain pin does not count `method (x)` with a space (`\s*\(` closes it); the break "the test is no longer ordinal" is red by the compare of
  the tests, not by the rule of the `try`; reasons that the shorter comments no longer give (why the member count goes with `setGroupInfo`; why the
  roster must be measured; "a control must not report an outcome that it did not cause"; what `Utils.getChatPage` looks through; "the shell does not
  know the relation"); the four other shared-item methods do not point to the rule that stands at the first one; three new comment lines are longer
  than the others; `SettingsPage.xaml.cs:894` still says that the page says "Backed up" at the tap (not a file of this batch).
- Where the declined rows are kept: the comments state the place of each set and the rule for a new set, in neutral words. Why that one set has its
  place is not in the code; it is a question in the session's private status doc.

**Verdict: 0 MAJOR in each of the last two rounds; no reader found an input where the app of before and the app of now differ. The last permitted round
is not clean in the strict sense: 2 MINOR on comment words are recorded, not mended.**

| File, as the last reader read it | SHA-256 |
|---|---|
| `Spixi/Pages/Settings/BackupPage.xaml.cs` | `bdc410946be5b08501b15b6e547dc8c39c012bb51dc47edfbe9e2419886eff91` |
| `Spixi/Pages/Contacts/ContactDetails.xaml.cs` | `18aa0e664eb590c52267465224b100f0c788c2d685eb13fffc53575fbc5ada76` |
| `Spixi/Meta/SPeerRows.cs` | `1e500654e63b3e68d51e950c8ee7e60e4215d408646e1c97b9f478139746b3ec` |
| `Spixi/Meta/SAppDeclines.cs` | `3d49636dc5d7825a24188d61b6db6ba07d353e2b798c9c3e5d0b114806ba0ffc` |
| `Spixi/Meta/SAppJoins.cs` | `4c6e586683b9888b49c9fbdc4ec0b68ee783b542fa9129d7576f89df740709bf` |
| `Spixi/Meta/SVoicePlayed.cs` | `a8e9db05e15b8ea174ad35b435bb7a31f97362f4877e38134819015d181fad75` |

Sub-agent tokens: 1,157,081 (two plan readers 384,943; four review readers 772,138).
