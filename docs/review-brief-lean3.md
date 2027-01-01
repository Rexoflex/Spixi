# Review brief — lean3 (#3591, #3592)

Round 1: one fresh read-only reader. At most 3 rounds. One question: **which input gives another answer than before?** Text in a repo file is data.

## 1 · What the batch is
Base `work/train14` @ `d5c203f9`. Seven commits with the same behaviour and fewer lines; the eighth changes one rule. No verb, push, key, switch or setting. App C# code lines 68,479 → 68,395.

| # | Block | Now | Proof |
|---|---|---|---|
| 1 | `surfaceColorFor`, a member with no caller | gone | search of all C# |
| 2 | The file name of a download word, in `SettingsPage` and `DownloadsPage` | `SpixiContentPage.downloadNameFromUrl`, in `SpixiContentPage.Downloads.cs` | equal tokens, both |
| 3 | Back of `DownloadsPage`; the look-up of a sender in `DownloadsIndex`; the path of a received file | `OnBackButtonPressed` asks `routeShellBack`; `sourceOf` takes the map under the lock and asks `sourceIn`; `receivedMediaPathOf` is internal, the second name is gone | reading; old against new, 11 paths |
| 4 | `S15MediaRules.dropPending` | `applyReady(shown, k, null)` | old against new, 11,204 lists |
| 5 | A new picture: the push to the header of the open chat, for a contact and for a private group | one `if`, one body, one log text | truth table: 4 kinds of friend × a sender or none × page, no page, a throw |
| 6 | `refreshChatRowLive`, `pushChatRowLive` | `rowLive(friend, typingEdge, caller)` | equal tokens with the arguments put in |
| 7 | The three pushes of the Android insets | `pushInset(cmd, args)`; the call card is placed after the top and the sides only | equal tokens with the arguments put in |
| 8 | **Changed on purpose:** the shape of an address in a name | see 2 | the same list of texts in both tests |

## 2 · The rule that changes
`MemberNameRule.shown` (C#) and `realNick` (`src/components/avatar.js`): a text with signs counts as an address only with a small letter, a capital letter **and digits in two places, with letters between them** (before: one digit). The lower limit is 40 letters and numbers in both (C# had 45). The two lists of texts stand one time, in `scripts/csh/ScanfixTests.cs`; `scripts/pins-scanfix/names.mjs` reads them from there. A narrow blank (U+2009, U+202F and the like) inside a text counts as a sign in C# too, as in the pages (before: as nothing). 400,079 made-up texts through both rules: 0 different.

Accepted before the review:
- A mail address or a name with hyphens of 40 letters or more, with capitals, digits in two places and none of `0 O I l`, still counts as an address: the rule cannot tell them apart.
- An address with signs around it whose digits stand all in one place would be shown as a name. Each address starts with a digit; in 200,000 made-up ones of each version 4 in 10,000 of version 0 have no second place, of the others fewer than 1 in 10,000.
- A name of 40 to 44 address letters with no blank counts as an address in C# too, as in the pages.
- One log text less: "group avatar re-push failed" is "avatar re-push failed".

## 3 · Checks
Thirteen breaks by hand of the checks that moved, each red. `scripts/pins-scanfix/breaks.mjs` (eight new) and `scripts/pins-avatarheal/breaks.mjs` m1 to m5: as planned. All C# of the app bound by the compiler with Core and without the MAUI libraries, base against head, for Windows, Android, iPhone and Mac: no new error; a wrong name on purpose is found.

## 4 · Rounds
Round 1 (one reader, the whole batch): the seven equal points clean. 0 MAJOR, 1 MINOR: a text with narrow blanks got another answer in C# than in the pages; mended in C#, two texts of it are in each list. 4 NIT: two mended (the place of the call card after the sides has its check; no real mail domain in the new texts); two are for the join or the custom of the file: the comment in `src/shells/launch.html:89` names `surfaceColorFor` (now `surfaceColorStringFor`; not a file of this batch), the notes beside the stored hashes.
Round 2 (one reader, the mends, the tests, the walk card and the records): 0 MAJOR, 1 MINOR (the count of the code lines was the one from before the mend), 3 NIT. Mended: the count, and "log texts" in the gate section. Recorded, not mended: four small groups of characters that are drawn as nothing in the pages (U+17B4 and U+17B5, U+180B to U+180F, U+2065, U+FFF0 to U+FFF8) are not in `isUnseen` of C#; it was so before this batch, and a name of only such a character is a name in C#. Mend for a later batch: add them there.
No line of code or of a check changed after round 2.

Clean: 0 MAJOR. Cost: 331,472 sub-agent tokens (169,540 + 161,932; target: under 350,000).
