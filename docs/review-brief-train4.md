# Review brief — merge train 4 (`work/train4`), round 1

Repo clone: `/home/claude/spixi` (branch `work/train4`, local, NOT pushed). READ-ONLY: use only `git show`, `git diff`,
`git log`, `git merge-base`, `git cat-file`, and file reads (Read / grep). Do NOT run node, dotnet, pwsh, npm or any
script of the repo, do not edit, do not checkout, do not create branches: a full smoke test runs on this tree right now
and nothing else may execute or change in it.

## What the train is
Base `origin/redesign/frontend` = `135f2127` (pull request 36 merged). Six `--no-ff` merges, in this order, then one
re-base commit:

| Commit | What | Branch head merged | Branch's own base |
|---|---|---|---|
| `2861cf34` | Merge work/tourfix | `f5dd8248` | `135f2127` (no conflict; tree = tourfix tree) |
| `f1427067` | Merge work/s1devfiles | `b69f965c` | `97fd1459` (pull request 35; NOT 36) |
| `50871cdd` | Merge work/s1leanmedia | `8fd1515e` | `97fd1459` |
| `b374d35a` | Merge work/memlean | `63be0d86` | `135f2127` |
| `55dc7e67` | Merge work/winstore | `b0f0f392` | `135f2127` |
| `1a64202f` | Merge work/mediagate | `9ad1f3a7` | `135f2127` |
| `f7f8f013` | the ONE re-base of the FLAGSFILE pin (`scripts/pins-fixb1/g-sparekeep.mjs`) to the merged `SpixiFlags.cs` | — | — |

Remote refs are fetched: `origin/work/<name>` for the six names and `origin/redesign/frontend`.

## The resolution rules the lead had to follow
- Record files (`DECISIONS.md`, `docs/decisions-index.md`, `docs/lessons.md`, `docs/status-log.md`,
  `docs/release-readiness.md`): both sides, rows in number order, no row changed. `CLAUDE.md` "Where we are now": both
  sides' bullets (a bullet that one side deleted or folded stays deleted); ONE Smoke line. The lead folds the bullets to
  ≤ 10 lines LATER, in a record commit that is not written yet — so `CLAUDE.md` is over its line limit now on purpose.
- `scripts/smoke-test.mjs` registration lines, `Spixi/Utils/SpixiFlags.cs` switch blocks, `docs/security-handover-gate.md`
  sections, `docs/be-review-pack/README.md` rows: both blocks whole, the earlier branch's first.
- A one-line "Total ≈ …" sentence in `docs/be-review-pack/README.md` that two branches each extended: base text + the
  memlean sentence + the winstore sentence.
- The FLAGSFILE pin (SHA-256 of the whole `SpixiFlags.cs`): in the merges the branch-side `const` lines were kept as
  comment lines `// (winstore side) …`, `// (mediagate side) …`; then ONE re-base commit sets the hash of the merged file,
  rule unchanged, and keeps memlean's line as `// (memlean side) …`.
- Built files (`Spixi/Resources/Raw/html/**`, bundles): never by hand. Only `mediagate` changed them; they did not conflict.
- Any other conflict: both hunks whole, or the branch OUT. A security rule is never changed by a resolution.

## What the lead measured (check, do not trust)
- Every file that only ONE branch changed is byte-identical to that branch (`git diff --quiet origin/work/<b> HEAD -- <file>`).
- Files more than one branch changed: `CLAUDE.md`, `DECISIONS.md`, `docs/lessons.md`, `docs/status-log.md`,
  `docs/decisions-index.md`, `docs/release-readiness.md`, `docs/security-handover-gate.md`, `docs/be-review-pack/README.md`,
  `scripts/smoke-test.mjs`, `scripts/csh/csh.csproj`, `scripts/pins-fixb1/g-sparekeep.mjs`, `Spixi/Utils/SpixiFlags.cs`.
- `SpixiFlags.cs` on HEAD = the base file with exactly three blocks inserted before the final `}`: memlean 54 lines,
  winstore 26, mediagate 35 (each byte-identical to its branch's block).

## 5 · Verdict (written by the lead after the last round)
- **Round 1** (on `f7f8f013`, readers fresh and read-only at high effort, git and file reads only while the full smoke ran):
  - S1 — Claude Fable 5.2, security only, over every merge resolution: **NOT CLEAN** — MAJOR 2 · MINOR 1 · NIT 2.
    - MAJOR 1: `scripts/pins-memlean/d-flags.mjs` took MemoryFlags' block to the end of `SpixiFlags.cs`; on the merged file
      the WinStoreFlags and MediaAutoFlags blocks follow it: d1 (one class) and d2 (no `Logging.` outside the dev fence) red.
    - MAJOR 2: `docs/review-scope-dev-only.md` had no row for memlean's wholly fenced `Spixi/Utils/MemoryFlagsLine.cs`:
      `pins-s1devfiles/b-devonly` b1 red.
    - MINOR: d3's `catch (Exception) { dev = false; }` was also met by MediaAutoFlags (fixed by the bound of MAJOR 1).
    - NITs: the winstore gate row "OPEN until mediagate" stays as written (no row changed); the FLAGSFILE pin is red on
      `55dc7e67` and `1a64202f` until `f7f8f013` (by design; bisect only).
    - Clean: no resolution dropped, changed or reordered a security line; every file of item 5 byte-identical to its branch
      (the built `chat.html` blob `2b263f6b` on both); each switch block whole; no line that no branch has, except the
      FLAGSFILE `const` and the "(… side)" comment prefixes.
    - The full smoke of `f7f8f013` confirmed it: 8110 pass, 3 fail (`memlean d1`, `memlean d2`, `s1devfiles B (b1 the set)`).
  - R1 — Claude Opus, records and smoke registration: **CLEAN** — MAJOR 0 · MINOR 2 · NIT 4. MINOR: the FLAGSFILE note
    did not name the superseded branch hashes (fixed); `docs/decisions-index.md` has no `tourfix` / `memlean` section
    (inherited, recorded, DECISIONS #2300). NITs recorded (#2300) or applied (the pointer of the mediagate side line).
    Its fold advice for `CLAUDE.md` applied in the record commit.
- **Fix** `c4339a8a`: `pins-memlean/d-flags` reads MemoryFlags up to its own closing brace (rule unchanged; breaks re-run:
  d2, d3, d1 each red alone, the clean copy 4 / 4); the `MemoryFlagsLine.cs` row (7 / 2); the superseded hashes in the note.
- **Round 2** (on `c4339a8a`): S2 — a fresh Claude Fable 5.2, security only, on the fix and on every other source pin that
  reads a region of a file another batch changed: **CLEAN** — MAJOR 0 · MINOR 1 · NIT 3.
  - MINOR (recorded, 🟡 DECISIONS #2298): the bound is textual (the first raw `\n    }\n`); a 4-space `}` inside a comment of
    MemoryFlags would end the block early. FLAGSFILE holds the bytes meanwhile. Direction: brace-match as `pins-winstore`
    (`body`) and `pins-mediagate` (`bodyOf`) do.
  - NITs: the first header line of `d-flags.mjs` still says "the last block"; its break list names d2 and d3 (the d1 re-run is
    in DECISIONS #2298); #2234 / #2253 read older than the tree (DECISIONS #2298 states the new facts).
  - No code changed after round 2. The full smoke ran ONCE after the fix: see DECISIONS #2299.
- Then a fresh Claude Opus fact check of the record commit and the walk sheet (documents only): **CORRECT** — MAJOR 0 ·
  MINOR 4 · NIT 7, all wording, applied before the push (the install step number of T4-ABUILD; Visual Studio opened again in
  mediagate W-BUILD; the re-walk sentences of winstore S-1 and mediagate S-3 in T4-COPY and T4-WIN; the WALK numbers of
  the first "Where we are now" line; the log rule sentence, T4-OFF Ctrl+F5, the T4-SEED condition, blank lines, #2297 "at
  `1a64202f`"). Every hash, sum, conflict place (re-run with `git merge-tree`) and quote checked out; 41 cards identical to
  their source rows, the rest differ only by the named changes.
