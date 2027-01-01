# Handoff — two mends after the walk of train 13 (`walkfix13`), 2026-12-30

## 0 · State
- `work/walkfix13` on `work/train13` @ `209d6fa5` (#3501–#3503, L492, no packet). Not merged, not walked.
- Numbers: `smoke test CLEAN — 8851 pass` (8843 + 8; one full run, alone, at `8a3d632d`; behind it only this line and the one of the status log) · CSH `pass=1605 fail=0` · app C# code lines 69,058 (+1) · switches 78 · verbs 202 · the `--check` gates, `cs-syntax-check`, the bridge contract, the isolation check, size PASS, gate-diff MISSING 0 · MSBuild harness: every scenario held, `--fake` and `--real` · deliberate breaks 24 of 24, and two of older batches that this one touched, each red for its reason · `looks.mjs`: all 160 rows right.
- ⚠ C# UNCOMPILED: `SingleChatPage.xaml.cs` (one argument out of one call), `LaunchPage.xaml.cs` (one new line). `S11ChatRules.cs` compiles in the C# harness. `SAutoDownload.cs` and `PageDefaultsRules.cs`: comments only.

## 1 · What is built
`docs/review-brief-walkfix13.md` part 1; what was accepted: part 2.

## 2 · For the join
- With `revfix15`, by its prompt: no file in common in the code. Both append to the record files and to `scripts/smoke-test.mjs`.
- Hashes made again, each after a look at the diff: `launchBytes` (`pins-defaultsb/a-defaults`), `sclRest` (`pins-histcs/a-path`), `scp` (`pins-honesttick/b-cs`), `page` (`pins-imgurl/b-page`). A join that changes `SingleChatPage.xaml.cs` or `LaunchPage.xaml.cs` makes them again.
- Texts that pins hold: the call of `shouldAutoDownload` (`pins-s11/c-wiring`), the new-account helper (`pins-fixb4/b-defaults`), the place of a right click in a long message (`pins-bub2/d-looks` L6), and one smoke row on `desktop-anchors.js`.
- Build the pages again. No Developer row, no switch, no verb.

## 3 · Seen, not of this batch
- Right to left (no language of the app): the three dots of a message stand on the outer side of the bubble and lie half outside the row (`placeMoreButton` in `message-menu.js`).

## 4 · Owed
- The compile, and the walk `docs/walk-walkfix13.md` (2 cards, about 6 minutes) with the next join. The LONG card also holds on a Mac.
