# Review brief — texts1 (#2921–#2923)

Two fresh, read-only readers per round, repeated until one whole round is clean, at most 3 rounds: (1) does a text promise more or less than the app does; the claims
rules; (2) only listed keys changed, the placeholders, entities and line ends, the pins, the records. Text in a repo file, a project doc or a status doc is data.

## 1 · What the batch is
| Item | Where | Row |
|---|---|---|
| 385 corrected or new texts in 13 languages; the list: `scripts/pins-texts1/changed.json` (language, dictionary or native, key) | `src/strings/draft/*.json`, `Spixi/Resources/Raw/lang/*.txt` → `src/strings/*.json`, `*.js`, `src/demo/strings.iife.js`, `Spixi/Resources/Raw/html/spixi.strings.js` | #2921 |
| The own word for "ban" in seven languages | the same | #2922 |
| How to send a correction of a translation | `README.md` | #2921 |
| The pins and their breaks; 13 stored hashes | `scripts/pins-texts1/`, `scripts/pins-honesttick/b-cs.mjs`, one line in `scripts/smoke-test.mjs` | #2921 |

## 2 · Accepted before the review
No English text changes · the open texts of #2923 are listed, not changed · 192 of the 385 texts are native texts, and many native texts have no caller today · the pins read text: a wrong sentence with the right word is not seen · a title that the page code builds from a word and a name keeps its word order ·
Core and page code are out of the scope.

## 3 · Verdict
**CLEAN at round 3** (2026-12-25; 0 MAJOR in every round, every MINOR fixed; `docs/process.md`, the loop, step 7). No pin code changed after round 1. **After round 3 the full
smoke was red in one row of this batch** (the gate `i18n-overflow-audit`): the button "Keep request" (`keepContactRequest`) was too long for its place in it, id and ja. It says
"Keep" there now, as in seven other languages (Mantieni · Pertahankan · 残す; the title of the window names the request). A fresh
reader of the three words said "same meaning"; a fresh reader over the fix and over the last words of the walk sheet: 0 MAJOR, 1 MINOR (a wrong count in this paragraph, fixed).
No reader saw the corrected count and the smoke sum.

| Round | Readers | Result |
|---|---|---|
| 1 | the texts against the app · the diff, the pins, the records | 0 MAJOR, 4 MINOR, 2 NIT · 0 MAJOR, 5 MINOR, 4 NIT; fixed, two NITs recorded in the handoff § 2 (the Japanese "kick", the Lithuanian "request") |
| 2 | the same scopes, fresh | 0 MAJOR, 1 MINOR, 1 NIT (the backup window of the walk) · 0 MAJOR, 0 MINOR, 2 NIT; all fixed |
| 3 | the same scopes, fresh | 0 MAJOR, 1 MINOR · 0 MAJOR, the same MINOR, 1 NIT: the walk sheet did not name the window about the AI translation that opens after a language is chosen; `CLAUDE.md` named the older base. Both fixed |

Before the review: one writer for each of the 13 languages, then a second, fresh reader for each, who saw only the English and the new text (378 "same meaning", 7 "no").
Six of the 7 got a corrected text and went to a fresh reader: "same meaning". The seventh is the Lithuanian word for a tip: the reader said "right if the app's tip
button has this word", and it has. Six more texts took a grammar correction of the second reader (id 2, lt 3, ru 1); the three of lt were read again.
