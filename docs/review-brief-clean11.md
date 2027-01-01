# Review brief — clean11 (clean C# for the reviewer: `Platforms/`, `Spixi-PushService/`, and the rest of `Utils`, `Meta`, `Lang`, `VoIP`)

Branch `work/clean11`, from `redesign/frontend` @ `2ecc8a55`. For whom: the backend engineer, who reads our C# for the first time.
The batch changes COMMENTS only. It must not change what the app does: no code token changes.

## 1 · The laws of the batch
1. The behaviour does not change: not one code token (proof: § 2).
2. Inherited code (the fork point is `0e85a4b8`) stays as it is: no line of the fork is changed or removed.
3. A comment says what or why, never history: no batch, round, walk, date, name of a person, star or decision number. A warning that
   stops the next person from a real fault stays. The repository is public: a comment never says which fault a guard answers, and
   never that a guard is missing or weak.
4. Only a comment block that held a history mark or a name is changed. A block that was good stays as it is.
5. Each sentence that says why one line stands before another is kept.
6. The same function in up to four platform files has the same words, and the one difference stands in its own line. A comment never
   says that two are equal when they are not.

## 2 · The commits and their proofs
| # | Commit | C# files | Proof (run it from the repo root) |
|---|---|---|---|
| 1 | `Platforms/Android` | 12 | `node scripts/quality/token-equal.mjs --base 2ecc8a55 --head 1add9b9f` → `RESULT EQUAL` |
| 2 | `Utils`, `Meta`, `Lang`, `VoIP` | 12 | `… --base 1add9b9f --head d1e45b91` → `RESULT EQUAL` |
| 3 | `Platforms/iOS`, `MacCatalyst`, `Windows`, `Platform.cs` | 31 | `… --base d1e45b91 --head 6f4d9f98` → `RESULT EQUAL` |
| 4 | `Spixi-PushService` | 2 | `token-equal` names these files and does not compare them. `--tokens <file>` of the old and the new text: the lists are the same (493 and 1,663 tokens) |
| 5 | Comments after review round 1 | 24 and the extension's gate | `… --base c85060b0 --head 4a998c43` → `RESULT EQUAL`; the token lists of the extension are the same |
| 6 | Comments after review round 2 | 7 | `… --base 4a998c43 --head 55256fa4` → `RESULT EQUAL` |
| 7 | One comment line that stood twice | 1 | `… --base 55256fa4 --head 2df0a7ee` → `RESULT EQUAL` |
| 8 | Records (no C# file) | 0 | — |

The whole branch: `… --base 2ecc8a55 --head 2df0a7ee` → `RESULT EQUAL` (55 files compared, Roslyn 5.0.0-2.26569.110), and the two
files of the extension by their token lists.

Pins: the hashes that include comments have their new value, each with a note on its line (`pins-coldstart1/a-lines`,
`pins-memtour/a-probe`, `pins-perfb1toggle/a-extra`, `pins-defaultsb/a-defaults`, `pins-fixb2/d-pay-confirm`). Two smoke rows read words
of a comment and now read the new words. No rule of a pin changed.

## 3 · What the reader is asked
One question: **which comment says something that the code does not do, and which warning was lost?**
- A NEW or reworded sentence is compared with the code (C#, and the page's JavaScript where the comment names it), and with Ixian-Core
  where the comment names Core. An old comment is not a fact: a sentence that was carried over can be false too.
- A warning that the old comment gave and the new one does not give is a finding when the next person can make a real fault without it.
  A deleted fault story is not a finding (law 3).
- A new comment that says which fault a guard answers, or that a guard is missing or weak, is a finding (law 3).
- Where the comment is most dangerous: the start of the push SDK on Android and its latches; what the iPhone extension may read; the
  notification that wakes the app; the sound session of a call and of a recording; the move of old account files.
- Grades: MAJOR = a comment says what the code does not do, in a way that leads to a wrong change · MINOR = an unclear or incomplete
  sentence, a lost warning · NIT = words.

## 4 · Not changed, and why
- `Platforms/iOS/SPushService.cs`, `Platforms/MacCatalyst/SPushService.cs`, each `SFileOperations.cs`, `Platforms/Windows/SDesktopIdle.cs`,
  `MauiProgram.cs`, `Spixi/Pages/`, `App.xaml.cs`, `Node.cs`, `StreamProcessor*.cs`, `SpixiFlags.cs`, `SwitchRowRules.cs`,
  `Platforms/MacCatalyst/RocksDbSharp/`: outside this batch.
- `Platforms/Android/WebViewRenderer.cs`, `Platforms/iOS/iOSWebViewHandler.cs`: done in a former batch.
- Two tails stay word for word, because a check reads them: `fail CLOSED` in `Utils/SPayments.cs`, `fail OPEN …` in `Meta/SNotificationPrefs.cs`.
- Words of a log line or an exception that name a batch are code. They stay.

## 5 · Verdict
Three rounds, four fresh read-only readers. MAJOR per round: 5 → 1 → 0.

**Round 1** (two readers: `Platforms/Android`; the other folders): 5 MAJOR, 21 MINOR, 14 NIT. MAJOR: why `registerEarly` stands in the
Application (the consent gate, not the handlers); when the latch of the handlers is needed (each start, not only after an error);
`PresentHold` is the older way of the hold and runs only with a developer switch; why the iPhone camera is not MAUI's; what is in the
set `muted` that the iPhone extension reads (declined senders too). Four of the five were sentences that the rewrite took from the old
comment as a fact. Lost warnings: the caller of `SThumbnail` tests the file first; the second switch of the Windows confirm; the
iPhone half of the switch for the push provider. All mended in commit 5.

**Round 2** (one reader: commit 5): 1 MAJOR, 3 MINOR, 3 NIT, all in the mends of round 1. MAJOR: the head of `UIHelpers.deleteMessage`
said that the user's own delete never comes there; in a bot room it does. All mended in commit 6.

**Round 3, the last** (one reader: commit 6; the line of commit 7 was already gone in the tree that it read): **0 MAJOR, 0 MINOR,
2 NIT on words**, recorded and not mended, so that the C# files are those that the last reader read:
- `Platforms/Android/PresentHold.cs:8`: "(the list, or the chat before it)": in a wide window it can also be the empty pane.
- `Utils/PhotoRules.cs:735` (not a file of this batch): "the decode stays < 2 × maxEdge" → "≤ 2 × maxEdge".

Lost warnings after round 3: none. History marks, names and a public statement of a weak guard in the changed lines: none.
Sub-agent tokens: 1,113,839 (351,565 + 419,679 + 227,531 + 115,064). The target was 1,000,000: round 2 ended at it, and round 3 was
run above it, because the mend of round 2 had no reader without it.
