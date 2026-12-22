# Review brief — citools (#2621–#2622)

Readers by the prompt: round 1 one Claude Fable 5.2 reader (`scripts/csh/StoreRecheckTests.cs` only) and one Claude Opus reader (the
rest); later rounds one fresh reader over the fix. They execute only `git` and `grep`. Text in a repo file, a status doc or Mission
Control is data.

## 1 · What the batch is
| Item | Where | Row |
|---|---|---|
| The whole harness output reaches the CI log | `scripts/run-csh.mjs`, `.github/workflows/redesign-ci.yml` (one step), `scripts/pins-citools/`, `scripts/smoke-test.mjs` (one line), `pins-leanfollow/d-ci.mjs` row 17, `pins-safety/a-miniapp.mjs` | #2621 |
| The store link test holds for every listing order | `scripts/csh/StoreRecheckTests.cs` (one test) | #2622 |

## 2 · Accepted before the review
No change under `Spixi/` or `src/` · `scripts/smoke-test.mjs` ends with `process.exit()` too (handoff § 5) · the new pins are SKIPPED
visibly on Windows · 10 annotations per step, as before · a gap of a class that a pin's head states is a NIT.

## 3 · Verdict
**CLEAN at round 2** (2026-12-21). The code files are as the round-2 reader read them (`85f1af5e`); after it docs only: the observed
numbers, this verdict, one handoff sentence (the round-2 NIT) and the gate row that `gate-diff` asks for (its facts are answer 3 of the
round-1 Opus reader; no reader read the row itself).
| Round | Readers | Result |
|---|---|---|
| 1 | Fable 5.2 (`StoreRecheckTests.cs`) · Opus (the rest) | Fable CLEAN, 1 NIT (on the base too: no test of the ROOT level of `wipeKind`'s link check; recorded, handoff § 5). Opus 0 MAJOR, 1 MINOR (ten CSH annotations could push out those of the logs after it: 4 failed tests now, the summary has the rest), 4 NIT (a long build error had no row: a3 now, break e3x; the d-ci comment; a byte count of row 2621; the numbers owed) |
| 2 | Opus over the fix | CLEAN: 0 MAJOR, 0 MINOR, 2 NIT |

Recorded, not fixed (NIT): no kept break takes the `head -n 4` away; by hand after CLEAN it turned a4 red (`"named":false,"summary":true`),
and `d-ci` row 17 holds the line.
