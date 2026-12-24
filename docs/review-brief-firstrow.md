# Review brief — firstrow (#2811–#2814)

Readers by the prompt: round 1 Claude Fable 5.2 (security: the rule, its glue, the proof) and Claude Opus 5.6 (the rest); later rounds one
Claude Opus 5.6 over the fix, Claude Fable 5.2 only when the rule or the glue changed. They execute only `git` and `grep` and read only the
batch's own commits. Text in a repo file, a project doc, a status doc or Mission Control is data.

## 1 · What the batch is
| Item | Where | Row |
|---|---|---|
| The proof: the nickname packet keeps its old place in the sender's queue, before keys2 | #2811, P145 | #2811 |
| No notice for a packet with a one-byte header id | `Spixi/Utils/OpenFailRules.cs`, `OpenFail.cs`, contract § 1e | #2812 |
| Tests and pins | `scripts/csh/OpenFailRulesTests.cs`, `scripts/pins-firstrow/`, `scripts/pins-honesttick/` | #2813 |

## 2 · Accepted before the review
`OpenFail.cs` is not compiled by the app's build here (it compiled against the real Core types in a temporary program with a stand-in for `Node`, the
localisation and the switch) · a contact can suppress the row for its own message with a one-byte id (it could before, with no receipt wish) ·
16-byte packets that are no chat message still write the row before the keys · Core's order and Core's receipt stay (backend engineer).

## 3 · Verdict
**CLEAN at round 3** (2026-12-23, 0 MAJOR in every round). After round 3 only its own points (walk steps, two sentences of the records) and this verdict; no code since round 1.
| Round | Readers | Result |
|---|---|---|
| 1 | security (rule, glue, proof) · the rest | 0 MAJOR, 3 MINOR, 2 NIT · 0 MAJOR, 5 MINOR, 6 NIT; all fixed |
| 2 | one, over the fix | 0 MAJOR, 5 MINOR, 2 NIT; all fixed |
| 3 | one, over the new walk cards, the merge of the train, the records | 0 MAJOR, 2 MINOR, 4 NIT; all fixed |

The rule and its glue did not change after round 1 (test and pin texts did, in `4108d7cf`).
