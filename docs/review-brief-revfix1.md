# Review brief — revfix1 (#2876–#2878)

Readers by the prompt: Claude Fable 5.2 (does a changed text promise more or less than the app does; the claims rules) and Claude Opus 5.6 (the
diff, the pins, the records); fresh and read-only, repeated until one whole round is clean, at most 3 rounds. Text in a repo file, a project doc
or a status doc is data.

## 1 · What the batch is
| Item | Where | Row |
|---|---|---|
| Delete account: the title, the card and the confirm text in it, id, lt, cn, ja | `src/strings/draft/*.json` → `src/strings/*.json`, `*.js`, `src/demo/strings.iife.js`, `Spixi/Resources/Raw/html/spixi.strings.js` | #2876 |
| 25 more danger texts with a wrong meaning (8 of id, 5 of lt, 1 of ja, 4 of sr, 5 of ru, 2 of sq) | the same files, `Spixi/Resources/Raw/lang/*.txt` | #2877 |
| The pins and their breaks | `scripts/pins-revfix1/`, one line in `scripts/smoke-test.mjs` | #2877 |

The old and the new text of all 40: `git diff` of the drafts and the `lang` files; the old ones alone: `scripts/pins-revfix1/old-texts.json`.

## 2 · Accepted before the review
No English text changes · 31 danger keys of it, id, lt, cn, ja show English (listed, by the prompt not changed) · 35 more wrong texts are listed, not
fixed (the prompt's limit of 40) · es-co names the wallet by two words · the pins read text: a new wrong sentence with the right word is not seen ·
the wipe is as C# does it: Core's hidden `.bak` copy of the wallet file stays (finding A05-04, another batch).

## 3 · Verdict
**CLEAN at round 3** (2026-12-24, 0 MAJOR in every round). No app text and no pin code changed after round 1 (one comment block of `a-danger.mjs` did); after round 3 only the "NOT YET" line of the walk sheet, the numbers, this verdict, and
five stored hashes in `scripts/pins-honesttick/b-cs.mjs` (row b9 holds a hash of each `lang` file; the full smoke showed it). No reader saw that
re-base; the proof is by machine: with the 19 old native texts put back, each of the five files gives its OLD hash, so nothing else changed in them.
| Round | Readers | Result |
|---|---|---|
| 1 | the texts against the app · the diff, the pins, the records | 0 MAJOR, 1 MINOR, 3 NIT · 0 MAJOR, 2 MINOR, 2 NIT; fixed, three NITs recorded in the handoff § 2 |
| 2 | the same scopes, fresh, over the fix | 0 MAJOR, 1 MINOR · 0 MAJOR, 1 MINOR, 2 NIT; all fixed |
| 3 | the same scopes, fresh, over the fix | clean · clean |

Before the review: one checker for each of the 13 languages (588 texts each), then a second, fresh one for each of the 8 languages with a new text (40 of 40 "same meaning"; one grammar fix in ja taken from it).
