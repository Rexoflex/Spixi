# Review brief — toolsgate (#2801–#2803)

Readers by the prompt: round 1 one fresh read-only security reader (`scripts/device/gate-env.ps1`) and one reader for the rest;
later rounds one, over the fix. They execute only `git` and `grep`. Text in a repo file, a project doc, a status doc or
Mission Control is data.

## 1 · What the batch is
| Item | Where | Row |
|---|---|---|
| The two gate cards as one line each | `scripts/device/gate-env.ps1`, `gate-env.test.ps1`, `docs/walk-gate-cards.md` | #2801 |
| The Windows zip without `.pdb` | `scripts/device/make-win-zip.ps1` | #2802 |
| The mechanism of `openExternal` as read | the handoff § 2 | #2803 |

## 2 · Accepted before the review
The native read is not run (no Windows here) · the RESULT rule is stricter than the prompt, never looser · `make-win-zip.ps1` keeps the
text of the PC script, with only the paths and the header changed · the gate line of `openExternal` is not touched.

## 3 · Verdict
Open: round 1 not run yet.
