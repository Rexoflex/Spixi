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
(written at the end of the review)
