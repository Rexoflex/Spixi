# Review brief — cleancss (clean styles for the reviewer: comments only, `src/styles`)

Branch `work/cleancss`, from `work/train13` @ `209d6fa5`. For whom: the backend engineer, who reads our styles for the first time. He does not know our batches, rounds, walks or decision numbers.
The batch changes WORDS only: the comments of the CSS files. Not one selector, property, value, at-rule or their order changes.

## 1 · The laws of the batch
1. The styles do not change. `scripts/quality/css-equal.mjs` proves it for each commit (§ 2). A rule that no page uses stays.
2. A comment says what the rule is for, why, and the ONE warning that stops the next person from a real fault; at most 6 lines. No history: no batch, round, walk, date, name, star or decision number. A comment about a rule that is gone goes out. A comment that only repeats the rule goes.
3. These sentences stay: why one rule stands before another one, why a value is not a token, which platform needs a line, which contrast or size a value holds.
4. An old comment is not a fact. Each number, colour, contrast, file and function name that stays is compared with the rule and with the script of the page.
5. A comment never says which fault was behind a line (the repository is public).
6. Words that a tool or a pin reads stay, or the pin moves with its rule unchanged (§ 3): licence and source notes, the ART PACK markers, `sanctioned` marks, the head of the generated `chat-pattern.css` (its words are in `scripts/generate-chat-pattern.mjs`).

## 2 · The commits and their proofs
Run from the repo root (after `npm ci`): `node scripts/quality/css-equal.mjs --base <commit>~1 --head <commit>` → `RESULT EQUAL`. It reads each changed CSS file and each changed built page with a CSS tokenizer, comments left out; the page outside its styles byte for byte. `--self-test`: 13 rows (a changed value, a moved rule, a comment inside a value and more).

| Commit | What |
|---|---|
| `5fb34549` | the check itself |
| `89fc400c` | `tokens.css`: 1,583 → 737 comment lines |
| `3dd523ce` | the chat styles (and the words in `scripts/generate-chat-pattern.mjs`) |
| `c0fbbfe3` | `base.css` and the home pages: wallet, contacts, lists, scan |
| `6a28a14c` | settings, launch, lock, What's new, the drawings |
| `7c256bac` | shared parts (sheets, buttons, chips, avatars) and the mini app pages |
| `524ef304`, `4da9ab9b` | the comments after review rounds 1 and 2 |
| `a298427c` | values of three pins (§ 3) |
| `800133d4` | `css-equal` starts through a linked path too, like the other checks |

The whole branch: `--base 209d6fa5 --head HEAD` → `RESULT EQUAL`. All 80 files: 22,562 → 19,686 lines; comment lines 6,767 → 3,768. A new CSS comment is wrapped at 112 characters.

## 3 · Pins that read comment words
| Check | Before | Now |
|---|---|---|
| `smoke-test.mjs`, seven rows: the stronger blue; the tick on the select disc; the release rule; the place of the QR geometry; the face of a swatch; the role of the notice card; the scrim over a cover | a phrase of the old comment | the phrase of the new comment that holds the same fact; the rule of each row is unchanged. On the old styles three of them are red in a run of their block; the other blocks do not run alone |
| `pins-fixb2/g-aurora-ring` (5) | the hash of `moment-sheet.css` with its comments | the new value |
| `pins-on1/ring-geometry.json` | the marks of the launch sources | captured again in Chromium: every measured value is equal, only the marks changed |
| `pins-perflean/b-css` (4) | the lean package is at least 25 % smaller than the tree | at least 15 %: the package takes comments out, and the tree has fewer now. The packaged size did not grow |

## 4 · The question for a reader
One question: **which comment says something that the rule does not do, and which warning was lost?**
A reader is read-only. Grades: MAJOR = a comment that would lead the next person into a real fault, or a lost warning whose rule can now be broken unseen; MINOR = a false or misleading statement, or a lost reason that matters; NIT = words. History that is left, or a sentence that tells which fault was behind a line, is a MINOR.

## 5 · Verdict
| Round | Readers | Scope | MAJOR | MINOR | NIT |
|---|---|---|---|---|---|
| 1 | 2 | every changed comment beside its old text: A = tokens, base and the chat files; B = the other files | 0 | 28 | 16 |
| 2, the last | 1 | the mends of round 1 | 0 | 3 | 6 |

**Round 1.** No MAJOR. Most points were statements of the OLD text that the rewrite had kept and that later rules or scripts had made false: a base rule that the end of the same file replaces; a header that no longer folds; readers of a token that are gone; a contrast at full strength for an ink that is shown at 0.7. One lost warning (the prefix of the rule that takes the taps off a closing sheet) is back. All mended.
**Round 2.** Three MINOR (one token's reader, one canvas mark, the cap of a tile on desktop) and six NIT, mended in the words of the reader. No reader read these ten comments again: a third round would have gone further over the cost target. So the branch says "0 MAJOR in both rounds, the last points mended", not "clean".
Not checked by a reader: the numbers of the sender names on Iris and Mist, statements on WebView behaviour, pixel sizes of old measurements.
Cost: sub-agents 840,581 tokens (323,766 + 365,359 + 151,456); the target was 800,000.
Smoke 8843 → 8843, `smoke test CLEAN` · CSH 1604 → 1604 · `size-check` PASS · `gate-diff` OK.
