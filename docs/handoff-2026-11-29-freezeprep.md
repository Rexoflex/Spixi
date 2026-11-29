# Handoff 2026-11-29 freezeprep — Freeze prep: no KNOWN smoke row, the probe census, C-1 / C-2 by #2160, the tag steps

Session `freezeprep` (MC `freezeprep`; prompt `claude/session-freezeprep-prompt.md` with
`claude/session-freezeprep-addendum.md`, the addendum wins). Read this FIRST, then DECISIONS #2190–#2198. Number block:
#2190–#2199 (used #2190–#2198; #2199 stays empty) · lessons L351–L352 (both used) · no packet. Lead Claude Opus;
builders Claude Sonnet at high effort; readers fresh, read-only Claude Opus at high effort (`docs/review-brief-freezeprep.md`).

## 0 · State
- Branch: `work/freezeprep` @ the record commit · base: `redesign/frontend` @ `b812b7a2` ("Merge pull request #33 from
  Rexoflex/work/docsb3") · push: made AFTER this commit, each commit read back through the GitHub API (#1546 (3)) · pull
  request: Damir opens it with the compare link
  `https://github.com/Rexoflex/Spixi/compare/redesign/frontend...work/freezeprep?expand=1` (title and description in
  `claude/session-freezeprep-status.md`); the main chat decides whether it rides train 3 (addendum 10) · merge = Damir.
- CI (`redesign-ci`): not run at the time of this commit — it runs on the pull request.
- Smoke: base `BASELINE OK — 7657 pass / the 2 KNOWN` (cloud twin, `npm ci` → jsdom 29.1.1, `../Ixian-Core` @ `097341a`,
  Node 22.23.5, `TZ=America/Los_Angeles`) · final tree: `smoke test CLEAN — 7669 pass` (0 failures; = 7657 + 12: `pins-freezeprep/<a-receive-cap 4 ·
  b-clear-entries 4 · c-summary 4>`; the two KNOWN rows were failures, so nothing is subtracted; `d-package` 29 rows before
  and after) · CSH: not run (no .NET SDK in this twin; no C# changed; 967 at train 2).
- Checks: `build-shells --check` ✓ · `build-locales --check` ✓ · `node scripts/size-check.mjs --base origin/redesign/frontend
  --head HEAD`: PASS (R2 0 · R5 0 · R6 0; R1 app C# ±0, `src/**` ±0) · `node scripts/pins-freezeprep/breaks.mjs` → `BREAKS: 16/16 red for exactly their reason`.
- Review: CLEAN at r3 (MAJOR 4 · 0 · 0; #2197) · brief `docs/review-brief-freezeprep.md` (§ 5: the rounds, the recorded NITs, the code hashes).
- ⚠ C# UNCOMPILED: none (no C# file changed).
- Definition of done (`docs/release-readiness.md` § S6): H-10 → DONE; C-2a … C-2l → OPEN (C-2k UNKNOWN: no list), moved out of S6 to stage 2
  (#2193); C-1 → at the tag by `loglimit` (#2194); G-1, G-1t → OPEN with the new evidence (#2195, #2196).

## 1 · What this session did
| Item | Result | Evidence | DoD row |
|---|---|---|---|
| 1 | #136 re-based: 51 contacts → 50 rows + "1 more" (the bundle's real component) | `scripts/pins-freezeprep/a-receive-cap.mjs`; breaks a1–a3 | H-10 |
| 2 | B3 re-based: a lone `clearEntries` keeps the card, also through the eye; the buffer reset | `scripts/pins-freezeprep/b-clear-entries.mjs` (built `wallet_sent.html`); breaks b1–b7 | H-10 |
| 3 | `KNOWN_PREEXISTERS` empty; `smoke test CLEAN — <n> pass`; `judgeLean` + `d-package` re-based; the tail executed | `scripts/smoke-test.mjs` (tail, one registration line), `scripts/smoke-packaged.mjs`, `scripts/pins-perflean/d-package.mjs`, `scripts/pins-freezeprep/c-summary.mjs`; breaks c-bare, c-stale, c-undecl, c-base, d-count, d-sep | H-10 |
| 4 | The probe census on `b812b7a2` (= the plan's numbers at `b3e20d04`; three wordings made exact) | `docs/freeze-probe-census.md`; `node scripts/pins-freezeprep/census.mjs --rev <rev>` | C-2* |
| 5 | C-2a … C-2l to stage 2 (#2160 (1)); C-1 at the tag in batch `loglimit` (#2160 (2)) | #2193, #2194; the checklist and § S6 | C-1, C-2* |
| 6 | The tag steps and the baseline record | `docs/freeze-baseline-v1.md` | G-1t |
| — | The checklist and § S6 re-measured; the "2 KNOWN" sentences of the templates, `docs/process.md`, `docs/orchestration.md`, `CLAUDE.md` | #2196, #2192 | — |

## 2 · Walk
None (no app file; the addendum (5): no BUILD row).

## 3 · For the merge train (addendum 7)
- After this merge, a green run of any branch that holds this base ends `smoke test CLEAN — <n> pass` (0 failures);
  `BASELINE OK n / the 2 KNOWN` is no longer printed. A branch's own count = its old count + 12.
- A branch that re-bases `scripts/pins-perflean/d-package.mjs` or parses the summary line (`scripts/smoke-packaged.mjs`)
  takes THIS version.
- Read on `origin` at 2026-11-29 00:50: `work/imgurl` @ `f36c8af9`, `work/fixb6` @ `cf951016`, `work/memtour` @
  `957e7731` (all from `e3d69266`; `work/s1proof` not on origin) — none touches `KNOWN_PREEXISTERS`, the summary code,
  `scripts/smoke-packaged.mjs`, `scripts/pins-perflean/d-package.mjs` or `docs/templates/*`. Each adds ONE registration
  line after the `pins-quotebox2` line, as this batch does: "both sides appended", keep all in number order of the
  batches. imgurl also changes inline rows (`CHAT_KB_CEIL`, the tip cap, `dropCalls`, GATE 42), fixb6 two rows — far
  from the two lines this batch removed (the receive block, the Batch B block).
- Their handoffs and status docs say `BASELINE OK n / the 2 KNOWN`: on the merged tree read that as `smoke test CLEAN —
  n + 12 pass`.
- Train 3 (`work/train3` @ `e88306db`, `claude/session-train3-status.md`) holds those three branches and NOT this one: its
  `BASELINE OK — 7797 pass / the 2 KNOWN` becomes `smoke test CLEAN — 7809 pass` on a tree that holds both (the
  expected sum; the merge of the second one runs it). Its rows #2200–#2207 and L353 do not overlap this block.

## 4 · Open questions and dials
None. For the main chat:
- the new done_when of `n-20261015-freeze-prep` (in its `check` field and #2193);
- the batch `loglimit` (the three lines of `Config.cs`, `docs/freeze-baseline-v1.md` § 1) in the last train — its prompt
  should also add the walk step "copy the log to a file BEFORE any restart of the app" to `docs/templates/walk-sheet.md`
  (`docs/freeze-baseline-v1.md` § 4: no template carries it yet; this batch changed only the "2 KNOWN" sentences of the
  templates, addendum 6);
- the (twin) rows of the baseline record (`docs/freeze-baseline-v1.md` § 3) at the tag: a cloud session or CI.

## 5 · Recorded, not changed
- `.github/workflows/redesign-ci.yml` (near the smoke step) still names "the 2 KNOWN rows" in a comment (outside the
  file areas; its awk reads the FAILED block, whose shape did not change).
- The V table of `docs/release-readiness.md` (outside § S6) still holds stale V-26 / V-32 cells (#1275, #1286).
- The `[CDPERF]` lines and every probe line: stage 2 (#2160 (1)); the whole probe files: `s1devfiles`.

## 6 · Lessons (also appended to docs/lessons.md)
- L351 — a row red "for a known reason" for months is usually a stale assertion: re-base it to the property and execute
  it; find every reader of the list and the summary line first (#2190–#2192).
- L352 — run the final full smoke from a frozen copy of the candidate tree, so the record can be written meanwhile (#2197).

## 7 · Repo commands for Damir (PowerShell, one line at a time, no `&&`)
None needed for this batch (no build, no walk). To read the branch:
```powershell
cd "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Spixi"; git fetch origin
cd "C:\Users\Damir\Claude\Projects\Spixi Rework Of Frontend\Spixi"; git log --oneline origin/redesign/frontend..origin/work/freezeprep
```
At the freeze call: `docs/freeze-baseline-v1.md` § 2.
