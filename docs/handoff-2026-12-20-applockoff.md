# Handoff — applockoff, 2026-12-20

## 0 · State
- `work/applockoff` on `redesign/frontend` @ `e8b9ac15` (pull request 48, macfix2). DECISIONS #2611–#2613 · L415 · no packet (P79 changed). No bridge change, no change under `src/**`, no built file, no Developer row, no new switch.
- Numbers (after CLEAN, on `9a6d731`): **`smoke test CLEAN — 8343 pass`** (12:14–13:18 UTC; = 8,343, no row added) · CSH `pass=1336 fail=0` (= 1,334 + 2 new tests) · both `--check` gates · `cs-syntax-check` · `size-check` PASS · `gate-diff` MISSING 0. Cloud: Node 22.23.5, .NET SDK 10.0.116, `../Ixian-Core` @ `097341a`, `TZ=America/Los_Angeles`.
- Size: app C# code **+1 → 65,832** (budget +6), `src/**` +0, switches 67 → 67.
- ⚠ C# UNCOMPILED: `Spixi/Utils/SpixiFlags.cs`, `Spixi/Utils/DefaultsRules.cs` (both compile in the C# harness; the Windows compile is the CI job, the Android compile is the walk build).

## 1 · What is in
| Item | Files | Row |
|---|---|---|
| The switch ships OFF | `SpixiFlags.cs` (5 places of the App lock switch, the catch comment), `DefaultsRules.cs` (NEW `appLockSwitch`) | #2611 |
| Tests, pins | `DefaultsTests.cs` (one renamed, two added), `HistcsTests.cs`; 8 pin modules (five hashes re-based: four of `SpixiFlags.cs`, one of `DefaultsRules.cs`) | #2612 |
| Texts | P79 + README, security review, gate, readiness, launch walk | #2612 |
| Walk | `docs/walk-applockoff.md` = https://claude.ai/artifact/DTfuoKDrPgA4n1owgLWk2i (17 cards) | #2613 |

## 2 · Other than the prompt
- The rule is new, in `DefaultsRules.cs` (the home of the three `defaultsb` rules): `NetPauseRules.effective` has the same truth table today, but it is another switch's rule and reads its `DefaultOn`.
- `WK-1835` of `docs/release-readiness.md` is not changed: its "two new-account defaults" are the page defaults of `fixb4`, not App lock.
- The walk sheet takes the Windows commands of `docs/walk-train7.md` (S-COPY, OF-NEW, OF-W-END: `preferences.dat` copied and put back), not the older ones of `docs/walk-defaultsb.md` (its page-store lines point to the old place beside `Spixi.exe`). No wipe on Windows: C# only.
- A-PERM stands between A-NEW and A-RESTORE: the notification dialog comes right after the create.

## 3 · R4 — what stage 2 removes (when the switch goes, the OFF path stays)
`DefaultAppLockOnKey`, `DefaultAppLockOn`, the local `da`, its read and compute, `DefaultsRules.appLockSwitch`; the `appLockOn` parameter of `writeNewAccount` and its write (the `applock=` field of its log line and of the `[FLAGS] defaultsb` line); in `DefaultsTests` the ON cases of the lock; in `pins-defaultsb/a-defaults` the rows of these names. The callers' `Remove("lockenabled")` stays.

## 4 · Sentences changed (the grep of D 4)
- P79: title, the risk and switch cells, "Look here first", DECISIONS, the "What changed and why" bullets (default Off, the ON path, an existing account), one threat row added, one proof cell, the D-1 sentence (fixed by P98), the side-effects line. README: the P79 row.
- `docs/security-review-for-be-engineer.md`: the P79 row (999), the D-1 row (1002: "inherited, not changed … with the lock On by default it becomes common" → fixed by P98, Off by default).
- `docs/security-handover-gate.md`: the new-account write row and the three-int-prefs row of `defaultsb`.
- `docs/release-readiness.md`: WK-DEF; new row WK-APPLOCKOFF.
- `docs/walk-launch.md`: the head row of the Defaults rows, set-up 6 ((a) App lock Off for the test account; the page store moved: skip S-STORE and R), set-up 6 step 3, the clean-up (App lock back as before the walk, either way), LW-BUILD, LW-DEF-W3 (step 0: App lock On by hand), LW-DEF-W4, LW-DEF-A2, LW-DEF-A3 (expected `applock=0` / "App lock is Off"; OWED again).
- Not changed (no such sentence): `docs/legal/**`, `SECURITY.md`, `README.md`, `CLAUDE.md`, `src/strings/en-us.json`. Not changed (dated records): `docs/defaultsb-mechanisms.md` lines 98 and 155, `docs/walk-defaultsb.md`, `docs/walk-fixb5.md` W-3, `docs/review-brief-defaultsb.md`, old handoffs and the status log.

## 5 · Review and checks
`docs/review-brief-applockoff.md` § 3: CLEAN at round 3. Break suites after CLEAN: `pins-lockb/b-csharp-breaks` every row as planned (66), `pins-honesttick/breaks-b` 60 / 60; the deliberate breaks m11, m17–m19 of `DefaultsTests` and four of `a-defaults` (d3 / d10 / d11 / d14): § 3 of the brief.
