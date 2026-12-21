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
Open.
