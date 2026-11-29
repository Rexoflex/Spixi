# Agent contract — freezeprep

File name: `docs/contract-freezeprep.md`. The lead wrote it BEFORE any agent started (`docs/orchestration.md` § 4).
Every agent gets this file plus its own row. An agent that needs a file outside its row stops and asks the lead.

## 1 · Base
- Tree: `work/freezeprep` @ "Merge pull request #33 from Rexoflex/work/docsb3" (`b812b7a2`) · baseline:
  `BASELINE OK 7657 / the 2 KNOWN (#136 · B3)` · CSH 967 (train 2; no .NET SDK in this cloud twin, no C# changes) ·
  tools: jsdom 29.1.1 · eslint 10.14.0 · globals 17.14.0 · tree-sitter 0.25.1 · tree-sitter-c-sharp 0.23.5 (L160; they come
  from `npm ci`, the committed lock; never `npm audit fix`) · `../Ixian-Core` @ `097341a` · `TZ=America/Los_Angeles`.
- Must hold for everyone: the PARAMOUNT isolation invariant · C# touches no risky parts · the frozen bridge · the
  security handover gate triggers · **no app file changes in this batch** (no `Spixi/**`, no `src/**`, no built html) ·
  no commit, no push, no full smoke, nothing in Ixian-Core · a comment says what or why, never history (R2) · no probe
  line is added or removed (Q3 (a), #2160: the `[CDPERF]` lines stay).
- Rulings (#2160, `claude/talk-rulings-2026-11-28-e.md`): Q3 (a) the interleaved probes are stage 2 · Q4 (b) the log
  limit at the tag, in the one-line batch `loglimit` of the last train (NOT here; `Config.cs` is not touched) · Q5 (a) the
  2 KNOWN rows re-based to their property.

## 2 · Items and ownership (file scopes are disjoint)
| Item | Agent | Model (effort high) | Owns (files / folders) | Reads only | Owes (pins + one deliberate break each) | Scratch folder |
|---|---|---|---|---|---|---|
| 1 + 2 (#136, B3) | builder-a | Sonnet | `scripts/pins-freezeprep/a-receive-cap.mjs`, `scripts/pins-freezeprep/b-clear-entries.mjs`, `scripts/pins-freezeprep/breaks.mjs` (rows a*, b*) | `src/components/wallet-receive.js`, `src/demo/wallet.html`, `src/shells/wallet_sent.html`, the built `Spixi/Resources/Raw/html/wallet_sent.html`, `scripts/smoke-test.mjs` (the old pins :760-802, :5807-5834; the #903 built-shell harness :15236) | a: the strip shows 50 rows + the "{n} more" note with 51 contacts (breaks: cap 49 · the note removed) · b: a lone `clearEntries` keeps the rendered card, also through a re-render; the buffer is reset (breaks: `clearEntries` empties the card · `clearEntries` resets nothing) | `/home/claude/scratch/a/` |
| 3 (the summary, the judge) | builder-b | Sonnet | `scripts/pins-perflean/d-package.mjs` (the KNOWN rows only: 12–23 where they read the real list or the CLEAN line), `scripts/smoke-packaged.mjs` (`judgeLean` / the CLEAN parse only), `scripts/pins-freezeprep/c-summary.mjs`, `scripts/pins-freezeprep/breaks.mjs` (rows c*, d*) | `scripts/smoke-test.mjs` (the summary code; the lead's new text in § 3) | c: the REAL summary code of `smoke-test.mjs`, executed with synthetic `failures` / `passes`, prints `smoke test CLEAN — <n> pass` (exit 0) on 0 failures and the FAILED block (exit 1) on one; its output is judged `clean` by the real `judgeLean` (breaks: the bare `smoke test CLEAN` line · a stale KNOWN entry) · d-package: the judge rows keep their rule with a SYNTHETIC two-entry KNOWN list; row 20: the real list is EMPTY; the CLEAN line with the count (breaks: the judge accepts a CLEAN line whose count is wrong) | `/home/claude/scratch/b/` |
| 4 (the census) | builder-c | Sonnet | `scripts/pins-freezeprep/census.mjs` (read-only report, by hand, not in smoke) | `scripts/size-lib.mjs`, `scripts/size-check.mjs`, `Spixi/**`, `src/**` | the per-file table of plan § 1b re-measured on the base, the command lines; no pin (a report) | `/home/claude/scratch/c/` |
| — | sweep (a search helper for the lead — NOT a #46 reviewer, #1471) | Sonnet | none (read-only) | the tree, `DECISIONS.md` | the state of each row of `docs/freeze-checklist-v1.md` and `docs/release-readiness.md` § S6 on the base, with `file:line` or the DECISIONS row | `/home/claude/scratch/s/` |
| lead | lead | Opus | `scripts/smoke-test.mjs` (the two old pins → removed; `KNOWN_PREEXISTERS` → empty; the summary line; ONE registration line of `pins-freezeprep`), `docs/**` of this batch | — | the merge, the full smoke | — |

## 3 · Interfaces between items (the only way two items meet)
| Name | Shape | Provider | Consumer |
|---|---|---|---|
| The CLEAN line | the LAST stdout line of a run with 0 failures: `smoke test CLEAN — <passes> pass` (one space, an em dash U+2014, one space, the decimal count of `ok` passes, ` pass`), then exit 0; printed by `console.log('\nsmoke test CLEAN — ' + passes + ' pass');` | lead (`smoke-test.mjs`) | builder-b (`judgeLean` regex `/^smoke test CLEAN — (\d+) pass$/`, the count must equal the ✓ rows; `d-package` mkRun 'clean'; `c-summary`) |
| `KNOWN_PREEXISTERS` | `const KNOWN_PREEXISTERS = [` … `];` — no string entry; only `/* */` comments inside (the reader `knownPreexisters` drops them and reads every `'…'` string) | lead | builder-b |
| The BASELINE OK and ABSENT branches | unchanged text (a future entry re-enables them) | lead | builder-b |
| The pin module signature | `export default async function ({ ok, root, load, stripCode, stripCssComments, readFileSync, readdirSync, existsSync, join, JSDOM, VirtualConsole, sleep })` — the smoke registration line passes these; `node scripts/run-pins.mjs pins-freezeprep/<mod>` runs one alone | lead | builder-a, builder-b |
| The registration | ONE line after the last `pins-*` registration line: `for (const mod of ['a-receive-cap', 'b-clear-entries', 'c-summary']) await (…pins-freezeprep/…)` | lead | — |
| `breaks.mjs` | `node scripts/pins-freezeprep/breaks.mjs [<row id> …]`: for each break, a fresh temp copy of the tree (`git worktree`-free: a plain copy of the tracked files + links to `node_modules` and `../Ixian-Core`), ONE edit, the rebuild the edit needs (bundle → shells), `run-pins` of the freezeprep modules (and `pins-perflean/d-package` for the d rows); PASS when exactly the named rows are red and every other new row is green; prints one line per break and `BREAKS: n/n red for exactly their reason`; deletes its temp copies | builder-a (a*, b*), builder-b (c*, d*); the lead merges the two halves | lead (status doc, brief) |

A change to this table goes through the lead; both sides get the new text.

## 4 · What each agent returns
- The list of files it CHANGED (the lead copies back only these).
- Per pin: the command (`node scripts/run-pins.mjs pins-freezeprep/<mod>`), the green output line, the break it made (one
  edit in a full copy, #802), the red line with the failing key.
- What it could not prove.
- Anything it saw outside its scope: a note, not a fix.

## 5 · Integration order and checks (the lead)
1. Copy back per agent, changed files only. No app file changes, so no pipeline run; the `--check` gates once.
2. The registration line in `scripts/smoke-test.mjs`; grep the smoke for the tokens of every edited line (L84).
3. The full smoke ONCE (nothing that executes beside it, L153) → the #46 loop until CLEAN (between rounds the pins the fix
   touches; the full smoke ONCE after the last fix — #1503) → the export docs → commit, ONE push of `work/freezeprep`, read
   each commit back, the compare link for Damir's pull request (#1546).
- Expected count: 7657 + the new rows of `pins-freezeprep` (the two KNOWN rows were failures, not passes, so they leave
  nothing to subtract) ± the row-count change of `d-package` (none expected: same rows).

## 6 · Stage 2 (R4, #1963 (8))
Stage 2 deletes nothing of this batch: no switch, no app line. `scripts/pins-freezeprep/**` stays with the suite; the
census report (`census.mjs`) is workshop tooling and leaves with the strip (#933) or stays as a check.

| Switch | Old path (file:line ranges) | Plumbing | Pins |
|---|---|---|---|
| none | — | — | — |

## 7 · Escalation log
| Item | Attempt | Model | Result | Next |
|---|---|---|---|---|
