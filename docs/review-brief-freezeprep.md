# Review brief — freezeprep (Freeze prep, #2190–#2198)

Work order for the #46 loop (`docs/process.md`). Written BEFORE round 1. The verdict goes into § 5.
Readers by the prompt: fresh, read-only Claude Opus for every reader (no app behaviour change, no wallet / key /
bridge code; `Config.cs` is not changed, so no Fable 5.2 reader).

## 1 · What the batch is
| Item | What landed | Where (files) | DECISIONS |
|---|---|---|---|
| 1 | #136 re-based to its property: 51 contacts → 50 rows + the "1 more" note, executed on the bundle's component | `scripts/pins-freezeprep/a-receive-cap.mjs`; the inline row removed in `scripts/smoke-test.mjs` (receive block) | #2190 |
| 2 | B3 re-based to its property: a lone `clearEntries` keeps the card (also through the eye's re-render) and resets the buffer, executed on the BUILT shell | `scripts/pins-freezeprep/b-clear-entries.mjs`; the inline row removed (Batch B block) | #2191 |
| 3 | `KNOWN_PREEXISTERS` empty; `smoke test CLEAN — <n> pass`; `judgeLean` reads it; `d-package` rows 12–23 on a synthetic KNOWN list, row 20 = the real list empty; the tail executed | `scripts/smoke-test.mjs` (the tail, one registration line), `scripts/smoke-packaged.mjs` (`judgeLean`), `scripts/pins-perflean/d-package.mjs`, `scripts/pins-freezeprep/c-summary.mjs` | #2192 |
| — | The deliberate breaks of items 1–3 (by hand) | `scripts/pins-freezeprep/breaks.mjs`, `breaks-ab.mjs`, `breaks-cd.mjs` | #2190–#2192 |
| 4 | The probe census on `b812b7a2` (a read-only report) | `scripts/pins-freezeprep/census.mjs`, `docs/freeze-probe-census.md` | #2193 |
| 5 | C-2a … C-2l to stage 2 (Q3 (a)); C-1 at the tag by batch `loglimit` (Q4 (b)) | `docs/freeze-checklist-v1.md`, `docs/release-readiness.md` § S6 | #2193, #2194 |
| 6 | The tag steps and the baseline record | `docs/freeze-baseline-v1.md` | #2195 |
| — | The checklist and § S6 re-measured; the "2 KNOWN" sentences | the two docs above; `docs/templates/*`, `docs/process.md`, `docs/orchestration.md` | #2196 |
| export | The record | `DECISIONS.md` #2190–#2198, `docs/decisions-index.md`, `docs/lessons.md` L351–L352, `docs/status-log.md`, `docs/handoff-2026-11-29-freezeprep.md`, `docs/contract-freezeprep.md`, `CLAUDE.md`, this file | #2197, #2198 |

Not built, and why: the `maxLogCount` flip (`Config.cs`) — batch `loglimit`, last train (#2160 (2)); no `[CDPERF]` line
changes (#2160 (1)); no app file at all.

## 2 · How to run
- Tree: the review copy named in your prompt (a plain copy of the work tree of `work/freezeprep`; the base is
  `b812b7a2` "Merge pull request #33 from Rexoflex/work/docsb3"). `git diff b812b7a2` in it shows every change
  (the new files are untracked: `git status --short`).
- Sources: `/home/claude/srcdocs/` — the prompt `claude_session-freezeprep-prompt.md`, its addendum
  `claude_session-freezeprep-addendum.md` (the addendum wins), the rulings `claude_talk-rulings-2026-11-28-e.md` (#2160),
  the endgame plan `claude_endgame-plan-2026-11-28.md` (§ 1b, § 1d, § 1e).
- You may run: `TZ=America/Los_Angeles node scripts/run-pins.mjs pins-freezeprep/a-receive-cap pins-freezeprep/b-clear-entries pins-freezeprep/c-summary pins-perflean/d-package`
  (about 30 s), `node scripts/pins-freezeprep/breaks.mjs [<id> …]` (about 2 min; temp copies under /tmp, deleted),
  `node scripts/pins-freezeprep/census.mjs --rev b812b7a2`, `git` commands, and your own mutation in a COPY of the review
  tree (`cp -a`, then `run-pins --root <copy>`). Do NOT run `scripts/smoke-test.mjs` (the full suite) and do not edit
  the review tree.
- Smoke: base `BASELINE OK — 7657 pass / the 2 KNOWN`; the candidate tree's full run: § 5.

## 3 · Reader scopes (disjoint)
| Reader | Scope (files) | Focus |
|---|---|---|
| P (pins) | `scripts/pins-freezeprep/{a-receive-cap,b-clear-entries,c-summary,breaks,breaks-ab,breaks-cd}.mjs`; the `scripts/smoke-test.mjs` diff | does each row prove its property, and fail when the behaviour breaks (derive your own breaks, not only the listed ones)? can a row pass vacuously (a mount that never renders, a push that never lands, a regex on the wrong text)? is the old row's property fully carried (#136: the cap AND the note; B3: the card kept AND the buffer reset)? the tail cut of c-summary — does it execute the code that really runs at the end of the suite? the break runner: can it report "red for exactly its reason" wrongly (a label prefix that matches two rows, a rebuild that fails silently, a copy that misses a file)? |
| J (judge) | `scripts/smoke-packaged.mjs` diff, `scripts/pins-perflean/d-package.mjs` diff | is every rule of `judgeLean` and of rows 12–23 unchanged except the CLEAN parse? does the synthetic KNOWN list keep every KNOWN rule exercised (a row that went vacuous)? is row 20's removed loop safe? the CLEAN regex — the exact characters the suite prints (em dash, spaces, the count); a CLEAN line that another stream or a row can forge; the plain packaged run (`:149`) and `pins-leanfollow/c-plain-packaged` |
| D (docs) | `docs/freeze-probe-census.md`, `scripts/pins-freezeprep/census.mjs` (as a report), `docs/freeze-baseline-v1.md`, `docs/freeze-checklist-v1.md`, `docs/release-readiness.md` § S6 (and its path row), `docs/templates/*`, `docs/process.md`, `docs/orchestration.md`, `DECISIONS.md` #2190–#2198, `docs/decisions-index.md`, `docs/lessons.md`, `docs/status-log.md`, the handoff, `CLAUDE.md` | each fact against the tree and the sources: the census numbers (re-run it), the tag commands (PowerShell, one line each, the expected output of `git ls-remote`), the `Config.cs` edit against gate 23 (`scripts/smoke-test.mjs`, the row `★★ gate 23 THE CONTRACT AS A PAIR` and its two neighbours) — would the edit pass, would it break any other pin?, the checklist cells (each "(fp)" cell true at `b812b7a2`; the DECISIONS rows they cite say that), Q3 / Q4 / Q5 as #2160 rules them, no box ticked, the page's state set |

## 4 · Non-negotiables and accepted dials
- Must hold: no app file changed (`Spixi/**`, `src/**`, built html) · no `[CDPERF]` line changed (#2160 (1)) · `Config.cs`
  untouched (#2160 (2)) · the BASELINE OK and ABSENT branches of the summary unchanged · the d-package rules unchanged ·
  a comment says what or why · no attribution line · rows only in the block #2190–#2199, lessons L351–L352.
- Accepted (do not re-open): Q3 (a), Q4 (b) with the main chat's order (the flip in the last train), Q5 (a) — #2160.

## 5 · Verdict
**CLEAN at r3** (MAJOR 4 · 0 · 0; MINOR 12 · 4 · 0; NIT 19 · 12 · 6). Readers by the prompt: fresh, read-only Claude Opus
at high effort, each round new instances (r1 P, J, D · r2 X, Y · r3 Z); no Fable reader (no app file, `Config.cs`
untouched). Every MAJOR and MINOR fixed, except two recorded with their reason (r1 J-m2: the plain run's verdict-line
filter has no pin of its own — the pin that would hold it is `pins-leanfollow/c-plain-packaged`, outside the file
areas, and GATE 2 is decided by the exit status; r2 X-NIT 1: a `bridge.send` inside a lone `clearEntries` — the
`#288` source-text row catches it). Round 3's NITs: N2, N4, N6 and the handoff part of N1 fixed in the docs (rule 8
permits doc corrections); recorded, not changed (code files stay byte-identical to what r3 read): N1 the break lists
in the head comments of `b-clear-entries.mjs` and `breaks-ab.mjs` stop at b6 · N3 the row-17 message of
`d-package` prints the `xtra` / `plur` values only · N5 `breaks.mjs` drops the breaks of a renamed export or a missing
module silently (direction: fail when a break file exists without its export).
Code files at the verdict = as r3 read them (SHA-256): `a-receive-cap.mjs` d38097e2… · `b-clear-entries.mjs` 67a959da… ·
`breaks-ab.mjs` 91e7f0a3… · `breaks-cd.mjs` 9d6c510f… · `breaks.mjs` ab049a80… · `c-summary.mjs` d1f5d697… ·
`census.mjs` b3371d01… · `scripts/smoke-test.mjs` 8ad5ed14… · `scripts/smoke-packaged.mjs` dc0ebd0b… ·
`scripts/pins-perflean/d-package.mjs` 814c43ab… (the full hashes: `claude/session-freezeprep-status.md`).
The full smoke ONCE after the last fix, on a frozen copy of `e687af38` with these hashes: `smoke test CLEAN — 7669 pass` (0 failures, about 55 minutes).

### Round 1 (`ee2f9dd5`; readers P, J, D — fresh Claude Opus, read-only, high effort)
| Reader | MAJOR | MINOR | NIT | The MAJORs | Fixed in |
|---|---:|---:|---:|---|---|
| P (pins) | 3 | 5 | 6 | M1 B3 half carried (the `received` reset not held) · M2 `c-summary` ran the tail in sloppy mode (an undeclared variable passed) · M3 the break runner's control ran only the default modules (a single-id run could pass falsely) | `04ea3255` |
| J (judge) | 0 | 2 | 4 | — (m1 the end anchor and the under-count unpinned; m2 the plain run's verdict line picked a row label) | `04ea3255` |
| D (docs) | 1 | 5 | 9 | M1 `git ls-remote --tags origin freeze-v1` prints ONE line (the `^{}` ref does not end in the pattern) | `c121ec52` |

Every MINOR fixed, except, recorded: J-m2 — the row-line filter of the plain run's verdict line has no pin of its own
(`pins-leanfollow/c-plain-packaged` is outside the file areas; the line is printed only, GATE 2 is decided by the exit
status). NITs fixed but: `.github/workflows/redesign-ci.yml` still says "the 2 KNOWN rows" in a comment (outside the file
areas; #2192); the handoff keeps its own § 3 name (the merge-train notes the addendum asks for). New rows after round 1: 12
(a 4 · b 4 · c 4); breaks 14 / 14.

### Round 2 (`c121ec52`; readers X (code) and Y (docs) — fresh Claude Opus break-my-verdict readers, read-only)
| Reader | MAJOR | MINOR | NIT | Findings | Fixed in |
|---|---:|---:|---:|---|---|
| X (code) | 0 | 1 | 3 | m1 the page-error guard of `b-clear-entries` missed the errors the native dispatcher catches and only logs (a throwing pushed command passed); NIT the CLEAN separator unpinned; NIT an unknown break id was dropped silently; NIT a bridge send inside a lone `clearEntries` passes the b rows | `b3333f4b` |
| Y (docs) | 0 | 3 | 9 | m1 `docs/process.md` "+ 9"; m2 C-2j: the `SPlatformUtils.cs` hit is a comment, `SLockDiag.cs` is the only emitter; m3 the `Get-FileHash … \| Format-Table` line loses the names in a normal console (and the `\|` in a table cell); NITs: wordings of #2192 / #2196, C-2k UNKNOWN in the handoff, "store probe line", the size roll of the log, "(expected)" for gate 23, the push run of CI first, the owed placeholders and #2197 / #2198, the final count not yet observed | `e687af38` |

Recorded, not changed: X-NIT 1 (a `bridge.send` inside a lone `clearEntries`) — the jsdom navigation notice of every
bridge send is filtered, so the b rows cannot see it; the untouched `#288` source-text row of `scripts/smoke-test.mjs`
(the exact `clearEntries` body) is red on such an edit, so the suite still catches it. New breaks: b7 (a throwing
`clearEntries`), d-sep (any separator); breaks 16 / 16. Rows unchanged in number (12 new rows).

### Round 3 (`e687af38`; reader Z — a fresh Claude Opus break-my-verdict reader, read-only)
MAJOR 0 · MINOR 0 · NIT 6. The round-2 fixes held (the dispatcher's logged errors fail a b row — also the "not a
function" branch; b7, d-sep, the unknown-id refusal; the § 3b PowerShell lines valid in 5.1; the size-roll sentence true
against Ixian-Core `Meta/Logging.cs`); no MAJOR over the whole batch. NITs: § 5 above.

## 6 · Second run: the merge of train 3 (2026-11-29, #2210)
Scope: the merge commit (`git show --cc`), the record files, the smoke registration and the summary code, the CI comment
and the `d-ci` re-base. Checks of the brief: no hunk of the first run lost (`git diff c9f696de HEAD` = what train 3
brought + the resolutions); no hunk of train 3 lost (`git diff origin/redesign/frontend HEAD` = the first run's change +
the resolutions); the imgurlfix allow-list entries and every app file byte-identical to `origin/redesign/frontend`.

### Round 1 (`a1421ee` = the same trees as `3ef60c39`; one fresh read-only Claude Opus reader at high effort, git reads only)
MAJOR 1 · MINOR 2 · NIT 2. Checks A–G PASS (file sets, blobs, the smoke tail byte-identical, rows in number order, the
nine word-for-word copies of the status log, the allow-list entries, the d-ci swap fail-closed). MAJOR: the two new
commits carried another e-mail address than the branch's (L355) — fixed: both commits re-created with Damir's identity on
the same trees (`5fa828a3`, `3ef60c39`). Recorded, not changed: MINOR the bullet "Running beside it" of `CLAUDE.md` is
stale (kept whole by the rule "both sides' bullets"; the next docs batch or the main chat replaces it); MINOR #2210 and
7809 cited before they existed (true since the record commit and the smoke run); NIT no permanent break row for the d-ci
swap (two breaks run by hand, #2210); NIT the Mac line no longer names P129 (the old line is in the status log).

### Round 2 (`d0daf930`; a fresh read-only Claude Opus break-my-verdict reader at high effort, git reads only)
MAJOR 1 · MINOR 3 · NIT 2. The round-1 fix held: author and committer of `5fa828a3`, `3ef60c39` and the record are the
branch's identity, unsigned; the trees equal the round-1 trees (`aa239a1d`, `50a53b43`); the merge re-checked file by
file (`git merge-file` of the seven shared files; every one-side file byte-identical to its side; the smoke tail the same
SHA-256; no app file differs). MAJOR: the hash `3ef60c33` in row 2210 and in this section named no commit (`3ef60c39`) —
fixed in the record. MINOR, fixed in the record: row 2210 had no source and status cells; the gate-diff item of the CI
comment (`check-changed .github/workflows/redesign-ci.yml:161 .github/workflows/redesign-ci.yml → row: MISSING`, a warning only) was not recorded — now
🟡 in row 2210, owed: one gate row; the ledger sentence of `CLAUDE.md` lacked L355. NIT: L355 had its decision in the
text, not in its column (fixed); the round-1 NITs agreed.

### Round 3 (`c9330018`; a fresh read-only Claude Opus break-my-verdict reader at high effort, git reads only) — the last permitted round
MAJOR 0 · MINOR 1 · NIT 3. Every round-2 fix verified (the hash, the two cells of row 2210, the 🟡 gate-diff item, the
ledger with L355, the column of L355); every cited hash resolves; the trees of the merge and the CI commit unchanged; the
column shapes of row 2210 and L355 match their neighbours; the identity the same on all four commits, unsigned; no pin
reads a changed record line. MINOR: row 2210 pointed to this round before it was written (true with this section). NIT:
the gate-diff line was quoted without its token (corrected); two true number-block sentences beyond the named fixes;
the round-2 NITs named only in part. **Verdict: CLEAN at round 3** (MAJOR 1 · 1 · 0). After this round only documents
changed: this section and the gate-diff quote in row 2210 and § 6; commits 1 and 2 are as the three readers read them.
