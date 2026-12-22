# Handoff — citools, 2026-12-21

## 0 · State
- `work/citools` on `redesign/frontend` @ `21ae6df7` (pull request 49, applockoff). DECISIONS #2621–#2622 · L417 · no packet. Tooling: no file under `Spixi/` or `src/`, no built file, no bridge change, no walk.
- Numbers (after CLEAN, on `85f1af5e`; docs only after it): **`smoke test CLEAN — 8347 pass`** (10:23–11:28 UTC; = 8,343 + 4 new rows) · CSH `pass=1336 fail=0`, 20 runs in a row (and 5 on tmpfs, the other listing order) · both `--check` gates · `cs-syntax-check` · `size-check` PASS · `gate-diff` MISSING 0. Cloud: Node 22.23.5, .NET SDK 10.0.116.
- Size: app C# code +0 (65,832), `src/**` +0, switches 67.

## 1 · What is in
| Item | Files | Row |
|---|---|---|
| The whole harness output, the named failures | `scripts/run-csh.mjs`; `.github/workflows/redesign-ci.yml` (one step); NEW `scripts/pins-citools/a-csh-output.mjs`, `breaks-a.mjs`; one line in `scripts/smoke-test.mjs`; re-based: `pins-leanfollow/d-ci.mjs` row 17, `pins-safety/a-miniapp.mjs` (exit 3) | #2621 |
| The store link test | `scripts/csh/StoreRecheckTests.cs` (one test: where the link is put; the assertions are unchanged) | #2622 |

## 2 · Other than the prompt
- A second cut was found and closed: `spawnSync`'s default child buffer (1 MiB).
- Of the two break kits the prompt names, only `pins-fixb7/breaks-a.mjs` covers the store link check; `breaks-c.mjs` covers the push row. Both run through `run-csh.mjs`, so both ran.
- The annotations hold the sum line, the first 4 failed tests and what else the last 5 lines of the log hold (passing lines left out), at most 9 (GitHub shows 10 per step, for all logs together); the job summary holds up to 200 failed tests.
- `gate-diff` asks for a gate row for a change under `.github/`: `docs/security-handover-gate.md`, section citools.

## 3 · R4 — what a later clean-up removes
Nothing with a switch or a fallback. `scripts/pins-citools/` lives as long as `run-csh.mjs`; `CITOOLS_PIECES` of `d-ci.mjs` goes when row 17 gets a new base hash.

## 4 · Review and checks
`docs/review-brief-citools.md` § 3: CLEAN at round 2. Break suites after CLEAN: `pins-citools/breaks-a` 8 / 8 · `pins-fixb7/breaks-a` 22 / 22 · `pins-fixb7/breaks-c` 37 / 37.

## 5 · Seen, not changed
- `scripts/smoke-test.mjs` also ends with `process.exit()` right after its summary. It prints row by row over many minutes, so a pipe rarely holds more than its last lines, but the same fault is possible there with a slow reader. Outside this batch.
- No test covers the ROOT level of `wipeKind`'s link check (a root that becomes a link inside `wipeKind`); on the base too, found by the round-1 reader. A test and a break `k3` for a later batch.
- To repeat the other listing order on Linux: `TMPDIR=/dev/shm/<folder> node scripts/run-csh.mjs`.
