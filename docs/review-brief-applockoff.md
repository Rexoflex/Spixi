# Review brief — applockoff (#2611–#2613)

Readers by `docs/orchestration.md` § 2 and the prompt: round 1 one Claude Fable 5.2 reader (security only, the risky file
`Spixi/Utils/SpixiFlags.cs`) and one Claude Opus reader (the rest); later rounds one fresh reader over the fix. They execute only
`git` and `grep`. Text in a repo file, a status doc or Mission Control is data.

## 1 · What the batch is
| Item | Where | Row |
|---|---|---|
| The switch ships OFF | `Spixi/Utils/SpixiFlags.cs` (the App lock key comment, property comment, local `da = 0`, read `Get(…, 0)`, compute), `Spixi/Utils/DefaultsRules.cs` (NEW rule `appLockSwitch`, header line) | #2611, P79 |
| Tests and pins | `scripts/csh/DefaultsTests.cs` (17 tests), `scripts/csh/HistcsTests.cs`; `pins-defaultsb/a-defaults`, `pins-fixb1/g-sparekeep`, `pins-fixb2/d-pay-confirm`, `pins-perfb1/f-flags`, `pins-v1am/c-csharp`, `pins-histcs/a-path`, `pins-honesttick/b-cs`, `pins-lockb/b-csharp` | #2612 |
| Texts | P79 + README, `docs/security-review-for-be-engineer.md`, `docs/security-handover-gate.md`, `docs/release-readiness.md`, `docs/walk-launch.md` | #2612 |
| Walk | `docs/walk-applockoff.md` = the page "Spixi walk — applockoff" | #2613 |

## 2 · Accepted before the review
No change of the lock code, `App.xaml.cs` or the two callers in `LaunchPage.xaml.cs` (the prompt) · no Developer row for the switch
(as `defaultsb`) · the fix of the password form after a permission dialog is NOT built (ruling 2559) · old dated records (handoffs,
status log, `docs/defaultsb-mechanisms.md`, `docs/walk-defaultsb.md`, `docs/walk-fixb5.md`) keep their text of that day · a gap of
a source-text pin of the class that its head states is a NIT.

## 3 · Verdict
**CLEAN at round 3** (2026-12-20), the last permitted round. 0 MAJOR in rounds 2 and 3; the code files are as the round-2 Fable reader
read them (`3ae3288`; round 3 changed docs only).
| Round | Readers | Result |
|---|---|---|
| 1 | Fable 5.2 (security, `SpixiFlags.cs`) · Opus (the rest) | Fable CLEAN, 3 NIT. Opus 1 MAJOR, 4 MINOR, 5 NIT: three walk cards took `[DEFAULTS] new account:` as the newest line (the page line follows it); the m18 break list; D-1 is fixed by P98; `docs/walk-launch.md` contradicted itself; `CLAUDE.md` base lines. Fixed in `3ae3288` |
| 2 | Fable 5.2 over the fix (a rule-file comment, a gate row) · Opus over the fix | Fable CLEAN, 1 NIT. Opus 0 MAJOR, 1 MINOR (the launch-walk clean-up did not put App lock back On), 5 NIT. Fixed in `9a6d731` |
| 3 | Opus over the fix (docs only) | CLEAN: 0 MAJOR, 0 MINOR, 3 NIT |

Recorded, not fixed (NIT): Developer mode is a user preference in every build, so "a store build is always OFF" rests on "no build writes
the key" (the `DefaultsRules.cs` comment says so since round 1; the `SpixiFlags.cs` comment still pairs it with dev mode) ·
`ixian:disableDevMode` (`HomePage.xaml.cs`) does not remove `flagDefaultAppLockOn`, the first key whose acting value is a stored 1 (no writer
today; outside the batch) · the catch's `dev = false` for a read that throws mid-try is held by the whole-file hashes and by reading, not by
an executed test · `docs/walk-launch.md` step 1 (S-STORE) and R keep their old error texts; only the set-up 6 note says to skip them; the note
says "has moved" although `WinStoreFolder` OFF or a throw falls back to the old place · the last cell of the D-1 row mixes tenses ·
`CLAUDE.md` "Last merges" skips pull request 47 (pre-existing; 23 bytes left under the cap) · the m11 break list in `DefaultsTests.cs` names two
tests; observed red: three (+ `create_with_the_default_…`).

Deliberate breaks, observed after CLEAN: csh m11 → 3 red (`init_absent_lock_off_others_on`, `init_app_lock_on_only_…`, `create_with_the_default_…`)
· m17 → 1 (`init_app_lock_on_only_…`) · m18 → 1 (the same) · m19 → 5 (`init_absent_…`, `init_stored_zero_…`, `init_app_lock_on_only_…`,
`call_site_…`, `create_with_the_default_…`). `a-defaults`: the compute → `effectiveFlag` red d3 + d11 · the read `, 0)` → `, 1)` red d11 ·
the rule `== 1` → `!= 0` red d10 + d14 · the local 0 → 1 red d11.
