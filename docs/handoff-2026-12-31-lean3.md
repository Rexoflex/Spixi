# Handoff — double blocks outside the chat became one (`lean3`), 2026-12-31

## 0 · State
- `work/lean3` on `work/train14` @ `d5c203f9` (#3591–#3593, no lesson, no packet). Not merged, not walked.
- Numbers: `smoke test CLEAN — 8870 pass` (one full run, alone, on the last code and tests; no new row) · CSH `pass=1618 fail=0` (1617 + 1) · app C# code lines 68,395 (−84) · switches 78 · verbs 202 · the `--check` gates, `cs-syntax-check`, the bridge contract, the isolation check, size PASS, gate-diff MISSING 0 · MSBuild harness: every scenario held, `--fake` 127 and `--real` 118.
- ⚠ C# UNCOMPILED: `SpixiContentPage.cs`, `SpixiContentPage.Downloads.cs` (new), `SettingsPage.xaml.cs`, `DownloadsPage.xaml.cs`, `DownloadsIndex.cs`, `SContacts.cs`, `SharedItems.cs`, `StreamProcessor.cs`, `UIHelpers.cs`. `S15MediaRules.cs` and `MemberNameRule.cs` compile in the C# harness. All C# of the app was bound by the compiler with Core and without the MAUI libraries, base against head, for Windows, Android, iPhone and Mac: no new error.

## 1 · What is built
`docs/review-brief-lean3.md` parts 1 and 2.

## 2 · For the join
- Made again, each after a look at the diff: the hash of `SettingsPage.xaml.cs` (`pins-defaultsb/a-defaults`, `pins-pushoff/a-cs`); `spCode` and `SP_LINES` 1503 (`pins-honesttick/b-cs`). A join that changes one of these files makes them again.
- `MemberNameRule.Shortest` and `ADDRESS_MIN_CHARS` are one number, 40. The texts of both name tests stand in `scripts/csh/ScanfixTests.cs`.
- The bundle and the demo bundle are built again (one line of `avatar.js`): build the pages once more after the join.
- `src/shells/launch.html:89` names `SpixiContentPage.surfaceColorFor` in a comment: it is `surfaceColorStringFor` now.

## 3 · Owed
- The compile, and the walk `docs/walk-lean3.md` (1 card, about 3 minutes) with the next join.
