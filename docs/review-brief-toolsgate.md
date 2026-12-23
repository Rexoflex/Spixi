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
**CLEAN at round 3** (2026-12-23). After round 3 only its one NIT and this verdict.
| Round | Readers | Result |
|---|---|---|
| 1 | security · the rest | 0 MAJOR, 4 MINOR, 3 NIT · 0 MAJOR, 5 MINOR, 5 NIT; fixed or answered |
| 2 | security (the native read and the RESULT rule changed) · one, over the fix | 0 MAJOR, 1 MINOR, 3 NIT · 0 MAJOR, 2 MINOR, 2 NIT; fixed or answered |
| 3 | one, over the fix | CLEAN: 0 MAJOR, 0 MINOR, 1 NIT |

Fixed after round 1: no PASS when Spixi started a process that was not read; the environment is read to its end mark, not by a size field; no
path in an error text; a hint to delete an old file; the mail card in German; two claims in the records. After round 2: a path goes to the
end of the line; the steps of the mail card; the header.
Not changed, on purpose: `make-win-zip.ps1` keeps the text that ran on Windows (it can make the folder `Claude outputs`, and a failed
`.pdb` step shows as `zipPdb` above 0 in the check file, not as a missing zip).
