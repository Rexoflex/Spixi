# Review brief — merge train 5 (`train5`: idlefix, bgpause)

Branch `work/train5` from `redesign/frontend` @ `a40d7d6f` (the merge of pull request 41, `walkauto`: case B of the
prompt). Two `--no-ff` merges, then the train's own commits (pins, tests, comments, records). No feature of the train itself. Readers: fresh, read-only,
high effort; findings with `file:line`; MAJOR / MINOR / NIT.

| Commit | What |
|---|---|
| `c728796` | Merge work/idlefix (`726247f5`) — conflicts only in record files and the smoke registration |
| `0168cf4` | Merge work/bgpause (`b1afffdb`) — the shared app, shell and test files, the hashed FLAGSFILE pin, the record files |
| `414f048` | Three pins re-based for the eight Developer rows (no git conflict) |
| `9cb8746` | `pins-idlefix/a-spin` closes its two recorded gaps (ruling #2387; pin and breaks only) |
| `398e8fd` | csh: DevPage's reader over the eight merged rows (test code only) |
| `f743ee2` | The head comment of `pins-mediagate/b-page` (security round 1, NIT-1; comment only) |
| `0e47533` | `pins-idlefix/breaks-b` k1 re-based to the merged table (found by the break run after round 1) |
| (round-1 fixes) | Records reader round 1: MINOR-1, NIT-1, NIT-2 (records); NIT-3 (comments of `a-spin` and the why text of break a9) |
| (records) | DECISIONS #2406–#2415, lessons L389–L390, the walk sheet, this brief, the handoff, the status log, `CLAUDE.md` |

## 1 · The resolutions (merge 2 unless named)
- `Spixi/Utils/SwitchRowRules.cs:14-18` — the table `Rows`: the base's six pairs unchanged, then
  `("unobservedlimit", UnobservedFlags.RateLimitKey),` (idlefix), then `("netpause", NetPauseFlags.PauseKey) };` (bgpause):
  eight rows, the text the prompt rules. The head comment and the `positionsArg` comment are bgpause's (git merged them).
- `src/shells/dev.html:277-278` — the rows `unobservedlimit`, then `netpause`, after `invskipblock` (the order of `Rows`).
  `:438-446`: the comment and the length test of `setFlagsDevSafety`'s second argument are idlefix's
  (`parts.length === SWITCH_ROWS.length && parts.every((x) => x === '0' || x === '1')`); bgpause's spelling of the same test
  (`r.length === … && r.every(…)`) is NOT added. Both mean: split at commas, exactly `SWITCH_ROWS.length` values, each `0` or
  `1`, else no row. The built `Spixi/Resources/Raw/html/dev.html` = `build-shells` of this source (179,773 → 179,901 bytes).
- `Spixi/Utils/SpixiFlags.cs` — idlefix's `UnobservedFlags.read();` is the FIRST statement of `init()` (`:298`); the classes at
  the end of the namespace: `MediaWordFlags` (`:1173`) → `UnobservedFlags` (`:1214`, idlefix, 20 lines with the init line) →
  `NetPauseFlags` (`:1231`, bgpause, 24 lines). `git diff 5b12266b -- Spixi/Utils/SpixiFlags.cs`: 44 added, 0 deleted, no `#if`.
- `Spixi/Pages/Dev/DevPage.xaml.cs:429` (bgpause only, byte-identical to its branch): `Get(k, NetPauseFlags.rowAbsent(k))`;
  `rowAbsent` gives 1 for every key but `flagNetPause`, so idlefix's absent row shows ON (csh
  `SwitchRowTests.eight_rows_devpage_reader_absent`, commit `398e8fd`).
- `scripts/csh/csh.csproj:124-128` — bgpause's comment of the `SwitchRowRules.cs` line, idlefix's `UnobservedLogRules.cs`
  line, bgpause's `NetPauseRules.cs` line.
- `scripts/csh/SwitchRowTests.cs` — eight names and keys; bgpause's `devRead` (DevPage's reader); every digit string widened to
  eight digits by its own rule; idlefix's test `unobservedlimit_row` kept whole.
- `scripts/smoke-test.mjs:42697-42700` — `pins-mediagate2` (bgpause's comment), `pins-walkauto` (the base), `pins-idlefix`,
  `pins-bgpause`; bgpause's three re-based inline rows and its one new inline row (git merged them).
- Pins whose rule both batches re-based for "their" seventh row (merge 2): `scripts/pins-mediagate/b-page.mjs` b3 (after
  `MediaWordFlags` exactly `UnobservedFlags`, then exactly `NetPauseFlags`, then the brace) · `scripts/pins-mediagate2/b-cs.mjs`
  (eight names and keys, the pair count 8 — git had merged both sides' `=== 7` silently) · `b-dev.mjs` (eight rows; `DIG` of
  eight digits — the same silent `7`; bad counts 7 and 9) · `breaks-b.mjs` (the `parts` spelling; the red sets of bgpause,
  whose d5 pushes a good argument before each bad one; s8 with eight rows; 24 breaks).
- `scripts/pins-fixb1/g-sparekeep.mjs:124` FLAGSFILE re-based ONCE to the merged file: idlefix `d7000b59…` / bgpause
  `086efd83…` → `f5811049…` (rule unchanged). Named by the prompt, NOT re-based (green with the branch values on the merged
  tree): `pins-histcs/a-path` a8, `pins-defaultsb/a-defaults` d7, `pins-coldstart1/a-lines` `mpCreate`, `pins-lockb/b-csharp` b7.
- The record files: rows and sections in number order (DECISIONS, the index, the lessons, the packet rows P139 · P140 ·
  P142), sections and entries base first, then idlefix, then bgpause (the gate doc, the BE addendum, the status log); the
  "Total" sentence of `docs/be-review-pack/README.md` = the base's + idlefix's + bgpause's.

## 2 · Faults with no git conflict (commit `414f048`)
- `scripts/pins-idlefix/b-dev.mjs` e1–e4 and `scripts/pins-bgpause/a-cs.mjs` a8b / a8c held a seven-row table → eight rows,
  the same rules; a-cs matches the length test in idlefix's spelling; `pins-bgpause/breaks-a.mjs` `SWITCH_PARSE` likewise.
- `scripts/pins-walkauto/a-auto.mjs` w1 (the base): the 20 rows of `$script:AutoRows` in `scripts/device/adb-walk.ps1` must
  equal the card's rows; the card now has 22. The prompt forbids a change under `scripts/device/**` and wants no AUTO card for
  the two rows. Re-base: the closed list `NOT_AUTO = ['unobservedlimit', 'netpause']`, each exactly once in `SWITCH_ROWS`
  and in `SwitchRowRules.Rows`; the 20 = the card without them; any other new row stays red. Five breaks in a scratch copy,
  each red in w1 only (a third new row; netpause off the list; netpause twice; a kept label changed; unobservedlimit missing
  from `Rows`).

## 3 · Byte-identical to their branches (check them)
`Spixi/Utils/UnobservedLogRules.cs`, the handler of unobserved task exceptions in `Spixi/App.xaml.cs`, the function
`restartBootSpinner` with the spinner rule of `src/shells/chat.html` (idlefix); `Spixi/Utils/NetPauseRules.cs`,
`Spixi/Platforms/Android/NetPauseAndroid.cs`, the four lines of `Spixi/MauiProgram.cs` and their places relative to the two
`BackgroundMemory` lines, the three lines of `Spixi/Data/TransferManager.cs` (bgpause; it changes no line of
`Spixi/Meta/Node.cs` and of `Spixi/App.xaml.cs`). Every file that one side changed is byte-identical to that side at the merge commit `0168cf4` (18
idlefix, 66 bgpause, 73 base files; the train's later commits re-base seven of them). The BUILT chat and dev shells are what the generators give from the merged source (both
`--check` gates pass). In `SpixiFlags.cs` each batch's block is whole and no line of another block changed. In
`SwitchRowRules.Rows` and in the row list of `dev.html` the eight rows have the SAME order, and each name maps to its own key.

## 4 · Not in scope
The batches' own code and design (each CLEAN in its own review: idlefix r2, bgpause r5). The question of the payment guard
(#2369, bgpause): Damir's. The size overrun of bgpause (+139 against +120, #2367): reported, Damir rules at the pull request.

## 5 · Verdict
**CLEAN at round 2.** Readers fresh, read-only, high effort, each in its own worktree of the tree it read (#1606).

| Round | Tree | Reader · model | Result |
|---|---|---|---|
| 1 | `398e8fd` | security-only, every merge resolution · Claude Fable 5.2 | CLEAN — MAJOR 0 · MINOR 0 · NIT 3 |
| 1 | `bda5ca8` | the records, the smoke registration, the walk sheet, the pin item · Claude Opus | CLEAN — MAJOR 0 · MINOR 2 · NIT 4 |
| 2 | `577ca4f` | every change after round 1 (fresh) · Claude Opus | CLEAN — MAJOR 0 · MINOR 1 · NIT 2 |

- Security NIT-1 (the head comment of `pins-mediagate/b-page` said the tail was optional) → fixed `f743ee2`. NIT-2 (the key
  names `sevenRows`, `sevenAgain`, `sixEightBadNone` of `pins-bgpause/a-cs` now mean eight rows) → kept, disclosed in the
  pin's head (the breaks name them). NIT-3 (idlefix's gate section keeps its branch line numbers) → kept whole; § 1 gives the
  merged lines.
- Records MINOR-1 (`f743ee2` not named) and NIT-1, NIT-2, NIT-3 → fixed `9415353`; MINOR-2 (results written before the run
  and the verdict) → the verdict commit writes what was observed: the full run on `577ca4f` read 8222 ✓ + the known late-run
  timing row `pins-fixb1/f-scrollbar` 1c, green alone 2 / 2 (#2313, #1827 (4)); NIT-4 (two lines of idlefix's sheet: A-SW
  step 4 has no command; B-LOG-1 reads the DOTNET tag only) → kept word for word, noted in the handoff § 3.
- After round 1 the break run found k1 of `pins-idlefix/breaks-b` (`0e47533`): its `find` held idlefix's text of the table.
- Round 2 MINOR-1 (#2415 named the push before it) → true once pushed; the status doc gives the read-back. NIT-1 ("six" →
  seven re-based files) and NIT-2 (the handoff's "two `=== 7`") → fixed in the verdict commit (docs only).
- After the security reader's tree `398e8fd` no app file, no file of `scripts/device/**` and no security rule changed:
  `git diff 398e8fd` lists only docs and four pin files (comments, the why text of break a9, break k1).

## 5a · A change after CLEAN (the main chat's note on pull request 42, head `d7a69f99`)
CodeQL found two new high alerts `js/incomplete-multi-character-sanitization`: `scripts/pins-bgpause/a-cs.mjs:184` (`off`, row
a2) and `scripts/pins-memlean/a-collect.mjs:91` (`ours`, row a1) — a one-pass replace that takes the guarded network-pause
lines out of C# source text. Fix `1e4dbdd`: each repeats the same replace until nothing changes (the shape of
`scripts/lib/strip-xml-comments.mjs`, #2307); the regexes byte-identical; nothing dismissed; only the two pin files changed.

| Check | Result |
|---|---|
| The same text on the repo's `MauiProgram.cs` | one pass removes the guarded line of each handler body (3 for `off`, 2 for `ours`); a second pass changes nothing |
| Pins | `pins-bgpause/a-cs` + `pins-memlean/a-collect` 19 / 19 |
| Breaks | `pins-bgpause/breaks-a` 76 / 76; the two memlean a1 breaks of its head comment: each `pass=7 fail=1`, only a1 red |
| Full smoke on `1e4dbdd` | `smoke test CLEAN — 8223 pass` (0 failures) |
| Round 3: a fresh read-only Claude Opus | CLEAN — MAJOR 0 · MINOR 0 · NIT 2 |

Round-3 NIT-1 (the record said "all 4" for `off`; it sees 3 handler bodies) → fixed in #2414. NIT-2 (the a-cs loop takes the
regex by a variable, not a literal as the helper does; the flagged call did the same) → kept; the CodeQL run of the push is
the proof. The reader's note on the meaning: the forms differ only on interleaved guard text; there bgpause a2 (`wholeFile`)
and a1 (the call count) stay red, so the set of pins is not looser. No app file differs from `d7a69f99`.
