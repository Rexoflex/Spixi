# Review brief — clean15 (clean pages for the reviewer: comments only, `src/shells`)

Branch `work/clean15`, from `work/lean4` @ `7931538f`. For whom: the backend engineer, who reads our pages for the first time. He does not know our batches, rounds, walks or decision numbers.
The batch changes WORDS only: the comments of the 18 pages. Not one tag, attribute, text, style, string, name or order changes.

## 1 · The laws of the batch
1. The pages do not change; § 2 proves it for each commit. Code that nothing uses stays.
2. A comment says what the part is for, why, and the ONE warning that stops the next person from a real fault; at most 6 lines. No history. A comment that only repeats the line goes.
3. These sentences stay: why an order matters, what a platform or a browser needs, a limit and where it comes from, what C# sends and expects at a bridge word, what a screen reader needs, each warning about text of other people.
4. An old comment is not a fact: what stays is compared with the code of the page and with the C# that sends it.
5. A comment never says which fault was behind a line (the repository is public).
6. Words that a tool reads stay: `*SL{…}` carriers, `sanctioned` marks, the exemption marks of the word check.

## 2 · The commits and their proofs
After `npm ci`: `node scripts/quality/html-equal.mjs --base <commit>~1 --head <commit>` → `RESULT EQUAL`. It reads each changed page, source and built, with an HTML parser, comments left out; each script goes through `js-equal.mjs`, each style through the rule of `css-equal.mjs`. Both have a `--self-test`.

| Commit | What |
|---|---|
| `6cfda294` | Two checks that say that only comments changed: js-equal for scripts, html-equal for pages |
| `db536c4c` | Comments of chat.html in plain words: what each part is for, why, and the one warning; no code changes |
| `67f7af31` | Comments of home.html in plain words; no code changes |
| `16cbea23` | Comments of settings.html in plain words; no code changes |
| `7cae5354` | Comments of contact_details.html in plain words; no code changes |
| `e903f616` | Comments of the fourteen small pages in plain words; no code changes |
| `f5d36e30` | The sweep of chat.html and contact_details.html has the same comments again, the row of the tip reads the code and no distance |
| `41992b67` | Review round 1: comments of the pages that said more or less than the code does |
| `a72230b0` | Review round 2: four small points in comments |
| `f2d618d2` | The pin of the start values of a new account reads the new words of the same handler |

The whole branch: `--base 7931538f --head HEAD` → `RESULT EQUAL`. Comment lines 11,338 → 5,100. `scripts/pixel-gate.mjs` with the built pages of both trees: 50 shots, all 18 pages, 0 pixels different, no error of a page.

## 3 · Checks that read comment words
15 rows of `smoke-test.mjs` and the pins `pins-fixb4/b-defaults` (e1), `pins-lockb/a-shell` (a9), `pins-s5/history`, the breaks `pins-mediagate2/breaks-a` (t23) and `pins-ag3/breaks-b`. The rule of each is the same; it reads the code beside the comment, or the new words of the same fact. The three breaks were run again: each is red for exactly its reason. `pins-on1/ring-geometry.json` is captured again in Chromium: each measured value is equal, only the mark of `launch.html` changed.

## 4 · The question for a reader
**Which comment says something that the code does not do, and which warning was lost?** Verdict: round 1 6 MAJOR, 31 MINOR, 17 NIT; round 2, over the mend, 0 MAJOR, 0 MINOR, 4 NIT; all mended in words.
