# Review brief — clean14 (clean comments for the reviewer: `src/components`, `src/bridge`)

Branch `work/clean14`, from `work/lean4` @ `7931538f`. For whom: the backend engineer, who reads our page code for the first time. He does not know our batches, rounds, walks or decision numbers.
The batch changes WORDS only: the comments of the components and of the bridge. Not one name, string, import, order or token of code changes.

## 1 · The laws of the batch
1. The code does not change. `scripts/quality/js-equal.mjs` proves it for each commit (§ 2). Dead code stays.
2. A comment says what the code is for, why, and the ONE warning that stops the next person from a real fault; at most 6 lines. No history: no batch, round, walk, date, name, star or decision number. A comment that tells what the next line plainly says goes out, and so does one about code that is gone.
3. These sentences stay: why an order matters, which platform or browser needs a line, a limit and where it comes from, what C# sends or expects at a bridge word, what a screen reader needs, and each warning about text of other people that comes into a page.
4. An old comment is not a fact. Each name, number and claim that stays is compared with the code: the page, the styles, the C#.
5. A comment never says which fault was behind a line, and names no missing guard (the repository is public).
6. Words that a tool or a pin reads stay, or the pin moves with its rule unchanged (§ 3): licence and source notes (`qr.js` byte for byte), `*SL{…}` marks, `i18n-lint-ok`, `eslint-disable`, the heads of generated files (`icons.js`, `icons.iife.js`, `legal-docs.js`).

## 2 · The commits and their proofs
Run from the repo root (after `npm ci`): `node scripts/quality/js-equal.mjs --base <commit>~1 --head <commit>` → `RESULT EQUAL`. It reads each changed script and each changed built page with the JavaScript parser (acorn) and compares the token list and the syntax tree, comments left out; a page outside its scripts byte for byte. `--self-test`: 24 rows (a changed string, a moved line, a lost `await`, a comment inside a template text and more).

| Commit | What |
|---|---|
| `6fe6148a` | the check itself |
| `6c4ea60b`, `7a4a2881`, `3a0df4ed`, `69028924` | the files, the largest first |
| `0c092266` | the heads of the files fit in six lines |
| `2fb5e880`, `c5c49800` | the pins that read a comment (§ 3) |
| `f0080d09`, `fd104e97`, `ab4158c6` | the comments after review rounds 1, 2 and 3 |
| `142353f4` | the fixture of the launch rings (§ 3) |

The whole branch: `--base 7931538f --head HEAD` → `RESULT EQUAL`. 117 of 121 files. 38,444 → 32,122 lines of the bundle lines; comment lines 12,083 → 5,616 (of all 121 files). The bundle of the pages: 2,430,108 → 1,907,319 bytes; its packed form 1,535,443 → 1,501,984.

## 3 · Pins that read comment words
| Check | Before | Now |
|---|---|---|
| `smoke-test.mjs`: the members gate; the note at the header of the Account page | a phrase of the old comment | the phrase of the new one that holds the same fact |
| `smoke-test.mjs`: `stop()` of the scanner; the fit at `loadedmetadata`; the latch of the press; the sign of the Language row; the rows of a development build | the code with a comment in the middle | the same code, whatever the comment says |
| `smoke-test.mjs`: lines without a translation in the card of a development build | 5 marks, one of them in prose | 4 marks, one on each line with a text |
| `pins-perflean/c-js`: what the package keeps | 31 comments of the bundle | 20: the licence and source notes, the marks and the addresses that are still there |
| `pins-perflean/c-js`: the packed bundle | at least 30 % smaller than the tree | at most 1,550,000 bytes, and never more than the tree: a share falls each time a comment leaves the tree. Its own break: a package one byte over the limit |
| `pins-fixb2/g-aurora-ring` (5), `pins-on1/ring-geometry.json` | the hash of a file with its comments | the new value; the measured rings are equal number for number |
| eight `find` texts of deliberate breaks (`ag3`, `bub1`, `fixb7`, `qtools`, `renewkeys`, `revfix4`) | the old comment at the end of a line | the new one; the breaks that changed were run: each red for its own reason |

## 4 · The question for a reader
One question: **which comment says something that the code does not do, and which warning was lost?**
A reader is read-only. Grades: MAJOR = a comment that would lead the next person into a real fault, or a lost warning whose rule can now be broken unseen; MINOR = a false or misleading statement, or a lost reason that matters; NIT = words. History that is left, or a sentence that tells which fault was behind a line, is a MINOR.

## 5 · Verdict
| Round | Readers | Scope | MAJOR | MINOR | NIT |
|---|---|---|---|---|---|
| 1 | 2 | every changed comment beside its old text and its code line, the files split between them | 0 | 21 | 9 |
| 2 | 1 | the mends of round 1 | 0 | 5 | 1 |
| 3, the last | 1 | the mends of round 2 | 0 | 1 | 0 |

**Round 1.** No MAJOR. Most points were statements of the OLD text that the rewrite had kept and that the C# or the pages had made false: a bridge word that no page sends, a sign of C# that exists and was said to be missing, one that does not exist and was said to come, a reason for a button that does not ask. Two lost warnings are back: a rule that the head of `chat.html` has a second time, and the two pages that must not attach the back swipe. All mended.
**Round 2.** Five MINOR and one NIT in the mended comments, all about being exact. All mended in the words of the reader or close to them.
**Round 3.** One MINOR: one more sheet that does not count in a comment of `moment-sheet.js`. Mended in the words of the reader; no reader read that one comment again.
Cost: sub-agents 1,200,430 tokens (453,311 + 434,709 + 198,925 + 113,485); the target was under 1,300,000.
Smoke 8884 → 8884 `smoke test CLEAN` · CSH 1629 → 1629 · `size-check` PASS · `isolation-check` OK, 202 verbs.
