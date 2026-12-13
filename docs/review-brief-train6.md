# Review brief — merge train 6 (`train6`: renewkeys, pushoff)

Branch `work/train6` from `redesign/frontend` @ `279e4c0b` ("Merge pull request #42 from Rexoflex/work/train5"). Two
`--no-ff` merges, then the train's own commits (records, the walk page). No feature of the train itself. Readers: fresh,
read-only, high effort; findings with `file:line`; MAJOR / MINOR / NIT.

| Commit | What |
|---|---|
| `ac2fe53` | Merge work/renewkeys (`dbe2f799`) — no conflict (the first merge on the base) |
| `ed9d9ba` | Merge work/pushoff (`91b7905f`) — conflicts only in the eleven files that both branches change (record files, `scripts/csh/csh.csproj`, `scripts/smoke-test.mjs`); `docs/release-readiness.md` merged by git |
| (records) | DECISIONS #2441–#2448, lessons L396–L399, the walk sheet, this brief, the handoff, the status log, `CLAUDE.md`, the break results and the verdict (ONE records commit) |

## 1 · The resolutions (merge 2)
- Every conflict was "both sides appended at the same place": both blocks whole, `renewkeys` first (the order of the
  train), no line of either changed. A line-by-line check: every line that either branch adds against the base stands in
  the merged file, and no line that either branch removes came back — for all eleven files; the only exceptions are the
  four `CLAUDE.md` lines named below.
- `scripts/csh/csh.csproj:129-130` — the `Compile` line of `Spixi/Utils/AddAgainRules.cs` (renewkeys), then of
  `Spixi/Utils/PushUnsubRules.cs` (pushoff).
- `scripts/smoke-test.mjs:42701-42702` — the registration lines `pins-renewkeys` (`a-card`, `b-cs`), then `pins-pushoff`
  (`a-cs`, `b-avatar`). The inline row that `pushoff` re-based (its DECISIONS 2435) and every inline change of
  `renewkeys` stay (git merged them; no conflict there).
- `DECISIONS.md` rows #2416–#2424, then #2431–#2439 · `docs/decisions-index.md` the section of `renewkeys`, a blank line,
  the section of `pushoff` · `docs/lessons.md` L391–L393, then L394–L395 · `docs/be-review-pack/README.md` P143, then
  P144 · `docs/security-handover-gate.md` the section "Session renewkeys", a blank line, "Session pushoff" ·
  `docs/security-review-for-be-engineer.md` the "Add again addendum", a blank line, the "Push opt-out addendum" ·
  `docs/status-log.md` the `renewkeys` entry, then the `pushoff` entry. The three blank lines restore the separator that
  each branch had before its own heading.
- `CLAUDE.md` "Where we are now": renewkeys' fold of the train-4 bullets and pushoff's fold of the `mediagate2` and
  `walkauto` bullets both stay; ONE smoke line with the train's count replaces the two batch smoke lines; ONE train bullet
  replaces the two batch bullets (with the train bullet the section would have 11 lines, its limit is 10). The four
  replaced lines, word for word: `docs/status-log.md`, the `train6` entry.
- Byte-identical to their branch (whole files, `git diff --quiet origin/work/<name> HEAD -- <file>`): renewkeys
  `Spixi/Utils/SAddAgain.cs`, `Spixi/Utils/AddAgainRules.cs`, `Spixi/Pages/Contacts/ContactNewPage.xaml.cs`,
  `Spixi/Pages/Home/HomePage.xaml.cs`, `Spixi/Utils/SpixiFlags.cs`, `Spixi/Utils/SwitchRowRules.cs`; pushoff
  `Spixi/Platforms/Android/SPushService.cs`, `Spixi/Meta/SNotificationPrefs.cs`, `Spixi/Utils/PushUnsubRules.cs`. More:
  every file that only one branch changes is byte-identical to that branch (renewkeys 103 files, pushoff 13), and no file
  that neither branch changes differs from the base.
- The built shells are what the generators give from the merged source: the full pipeline (`extract-strings` →
  `build-locales` → `build-strings-iife` → `build-demo-bundle` → `build-shells`) changes no file; both `--check` gates pass.

## 2 · Faults with no git conflict
None. No pin of one batch is red on the code of the other: the full smoke on `ed9d9ba` (`smoke test CLEAN — 8261 pass`)
and both batches' break runners on the merged tree; no hash and no rule re-based (#2443). The records commit adds one blank
line between the `renewkeys` and the `pushoff` entries of `docs/status-log.md` (each branch had one before its entry).

## 3 · Scopes of the readers
- **Security (Claude Fable 5.2, security-only):** every merge resolution (`git show --cc ed9d9ba`, `git show --cc ac2fe53`),
  the two gate sections and the two BE addenda as merged, that no hunk of a batch was lost (for each branch,
  `git diff origin/work/<name> work/train6 -- <its app files>` shows only the other batch's lines), any re-based pin.
- **Records, smoke registration, walk page (Claude Opus):** the record files, `scripts/smoke-test.mjs` registration,
  `docs/walk-train6.md` against `docs/walk-renewkeys.md` and `docs/walk-pushoff.md` (every changed line is listed in
  `docs/handoff-2026-12-13-train6.md` § 2), item 4 of the prompt (L396–L398 text unchanged).

## 4 · Rounds
| Round | Reader | Scope | MAJOR · MINOR · NIT | Fixed |
|---|---|---|---|---|
| 1 | Claude Fable 5.2, fresh, read-only | security-only: every merge resolution, the gate sections, the BE addenda, no hunk lost, the byte-identical files, the interaction of the two batches' pins | 0 · 0 · 4 — CLEAN | NIT 2 (the csproj line numbers of § 1) fixed; NIT 1 (the merge commit names records that only the records commit adds) holds by the records commit; NIT 3 and 4 inherited from the batches, recorded, not changed (handoff § 4) |
| 1 | Claude Opus, fresh, read-only | the records, the smoke registration, the walk page, item 4 | 1 · 2 · 4 | all: MAJOR 1 R-W-END closes Spixi first (T6-WINUP leaves it open); MINOR 2 three stray section lines of the pushoff sheet left out of the head; MINOR 3 R-BUILD-A → T-ABUILD; NIT 4 R-YES and R-BUILD-W name T6-WINUP; NIT 5 the accounts note; NIT 6 one wording of the preconditions (five) in #2445, the index, the status log, L399; NIT 7 the pushoff tag words kept and explained in handoff § 2, this § 4 added |
| 2 | Claude Opus, fresh, read-only | the round-1 fixes; the whole sheet walked card by card in its order; the record rows of the walk; the handoff | 0 · 1 · 3 | all: MINOR 1 S-BRANCH step 7 (pushoff's script check) says to go on with A-PRE and the Windows cards and to wait for the script before T-ABUILD; NIT 2 the head names pushoff's item 2 (no card); NIT 3 R-BUILD-A: back to T-ABUILD, then to this card; NIT 4 #2445 names the train set-up tags. Seen, not counted (in the source sheet too): R-BUILD-W step 3 "do S-WIN again" also needs S-ACC step 2 again (S-WIN's wipe deletes `ixian.cfg`) — handoff § 4 |
| 3 | Claude Opus, fresh, read-only (the last permitted round) | the round-2 fixes; a last full pass of the sheet in its order; the records of the walk and the train | 0 · 0 · 3 — CLEAN | none changed after the last round: the three NITs are recorded with the direction of a fix in handoff § 4 (T-ABUILD vs Spixi left open by R-HOST1; the redo path of R-BUILD-A vs R-W-END step 3; T-ABUILD's renewkeys compile list) |

## 5 · Verdict
**CLEAN at round 3** (#2447). MAJOR per round 1 → 0 → 0; MINOR 2 → 1 → 0. The security reader (Claude Fable 5.2) was CLEAN in round 1;
no merge resolution changed after it (the fixes of rounds 1 and 2 touch only the walk sheet, the walk page and the records).
The walk sheet `docs/walk-train6.md` and the page "Spixi walk — train 6" (version of round 2's fixes) are what the round-3
reader read; no card changed after it.
